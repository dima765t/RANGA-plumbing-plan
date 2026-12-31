const test = require('node:test'), assert = require('node:assert');
const Plan = require('../site/plan.js');

const pts = [['source', 9, 5], ['heater', 9, 4], ['basin', 3, 1], ['shower', 2, 1], ['wc', 4, 1], ['basin', 6, 1], ['wc', 5.5, 1], ['sink', 2, 7], ['dish', 2.7, 7], ['wash', 8, 4]]
  .map((a, i) => ({ id: 'p' + i, t: a[0], x: a[1], y: a[2] }));
const zones = [{ k: 'c', x: 0, y: 2.4, w: 4.4, h: .2 }, { k: 'c', x: 5.2, y: 2.4, w: 4.8, h: .2 }, { k: 'w', x: 1.5, y: 0, w: 3, h: 2.4 }, { k: 'w', x: 5, y: 0, w: 2, h: 2.4 }];
const run = o => Plan.solve({ Wm: 10, Hm: 8, zones, points: pts, ...o });

test('simultaneous flow matches sample rows for housing', () => {
  for (const [sum, q] of [[.06, .05], [.21, .2], [.38, .3], [.6, .4], [.87, .5], [2.55, .9]]) assert.ok(Math.abs(Plan.flow(sum) - q) < .006);
});
test('diameter is never below the point-count minimum', () => {
  for (const [n, d] of [[1, 16], [2, 20], [3, 20], [4, 25], [9, 25], [10, 32], [16, 32]]) assert.ok(Plan.size(n, .07).d >= d);
});
test('a washing machine needs 20 mm to stay under 1.5 m/s', () => assert.equal(Plan.size(1, .25).d, 20));
test('every fixture is reached and no pipe enters concrete', () => {
  const r = run(); assert.equal(r.missing.length, 0);
  for (const n of r.nets) for (const s of n.segs) for (const c of s.cells) assert.equal(r.block[c], 0);
});
test('no T sits in a wet-room floor, and every T is a catalogue size', () => {
  for (const n of run().nets) for (const t of n.tees) {
    assert.ok(t.cat);
    assert.ok(!zones.some(z => z.k === 'w' && t.x > z.x + .1 && t.x < z.x + z.w - .1 && t.y > z.y + .1 && t.y < z.y + z.h - .1));
  }
});
test('a fixture sealed behind concrete is reported, not routed', () => {
  assert.ok(run({ zones: [{ k: 'c', x: 0, y: 2.4, w: 10, h: .2 }] }).missing.length > 0);
});
test('cold is on the right and hot on the left when facing the fixture', () => {
  for (const [y, wallY, sign] of [[.4, 0, 1], [7.6, 7.8, -1]]) {
    const r = run({ zones: [{ k: 'c', x: 0, y: wallY, w: 10, h: .2 }], points: [{ id: 's', t: 'source', x: 9, y: 4 }, { id: 'h', t: 'heater', x: 8, y: 4 }, { id: 'b', t: 'basin', x: 4, y }] });
    const end = k => { const n = r.nets.find(n => n.kind === k), s = n.segs.find(s => s.ends?.some(e => e.id === 'b')); return s.ends.find(e => e.id === 'b').x; };
    assert.ok((end('cold') - end('hot')) * sign > 0);
  }
});

const pex = o => run({ method: 'pexgol', ...o });
const lines = r => r.nets.filter(n => n.segs.length && n.segs[0].ends[0].level == null);
test('Pexgol: one unbroken line per outlet, no T anywhere', () => {
  const r = pex(); assert.equal(r.missing.length, 0); assert.equal(r.tees.length, 0);
  for (const n of lines(r)) assert.equal(n.segs.length, new Set(n.segs.map(s => s.ends[0].id)).size);
  assert.equal(r.cabinet.outs, 8 + 1 + 4);   // cold outlets, heater feed, hot outlets
  for (const n of r.nets) for (const s of n.segs) for (const c of s.cells) assert.equal(r.block[c], 0);
});
test('Pexgol: the proposed cabinet is outside wet rooms', () => {
  const { cabinet: k } = pex(); assert.ok(k.auto && !zones.some(z => z.k === 'w' && k.x > z.x && k.x < z.x + z.w && k.y > z.y && k.y < z.y + z.h));
});
test('Pexgol: a cabinet the user placed is kept', () => {
  const k = pex({ points: [...pts, { id: 'k', t: 'manifold', x: 7, y: 5 }] }).cabinet; assert.deepEqual([k.x, k.y, !!k.auto], [7, 5, false]);
});
test('manifolds are built from 2, 3 and 4 outlet pieces', () => {
  for (let n = 2; n < 17; n++) assert.equal(Plan.manifolds(n).reduce((a, m) => a + m.outs * m.n, 0), n);
});
test('Pexgol: the proposed cabinet is not squeezed between two bathrooms', () => {
  const k = pex({ zones: [{ k: 'w', x: 1.5, y: 0, w: 3, h: 2.4 }, { k: 'w', x: 4.7, y: 0, w: 2.3, h: 2.4 }] }).cabinet; assert.ok(k.y > 2.4 || k.x < 1.5 || k.x > 7);
});
test('Pexgol: every manifold line is numbered and names its outlet', () => {
  const r = pex(); assert.equal(r.lines.length, r.cabinet.outs); r.lines.forEach((l, i) => { assert.equal(l.no, i + 1); assert.ok(pts.some(p => p.id === l.id)); });
});
