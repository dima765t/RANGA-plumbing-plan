// Routing and sizing for apartment water piping (Multigol: main line with T branches; Pexgol: manifold with one line per outlet).
// Rules follow SI 1205 parts 0, 1 and 3 and Golan's Multigol installation booklet; see README.md.
// Distances are metres. Works in the browser (window.Plan) and in node (module.exports).
(function (root) {
  // Fixtures: c/h = needs cold/hot, q = minimum design flow in l/s (SI 1205 part 1, table 2)
  const TYPES = {
    source: { he: 'כניסת מים קרים' }, hotin: { he: 'כניסת מים חמים' }, heater: { he: 'דוד' }, manifold: { he: 'ארון מחלקים' },
    basin: { he: 'כיור רחץ', c: 1, h: 1, q: .07 }, shower: { he: 'מקלחת', c: 1, h: 1, q: .15 },
    bath: { he: 'אמבטיה', c: 1, h: 1, q: .15 }, wc: { he: 'אסלה', c: 1, q: .13 },
    sink: { he: 'כיור מטבח', c: 1, h: 1, q: .07 }, dish: { he: 'מדיח כלים', c: 1, q: .15 },
    wash: { he: 'מכונת כביסה', c: 1, q: .25 }, tap: { he: 'ברז', c: 1, q: .3 }
  };
  const DIAS = [16, 20, 25, 32], INNERS = { multigol: { 16: 12, 20: 16, 25: 20, 32: 26 }, pexgol: { 16: 11.6, 20: 14.4, 25: 18, 32: 23.2 } }, VMAX = 1.5;
  // T fittings in Golan's price list (press): "bigger run-branch-smaller run" -> catalogue number
  const TEES = {};
  ('2016166 16 16 16,2020200 20 20 20,2025255 25 25 25,2032322 32 32 32,2020166 20 16 16,2016206 16 20 16,2020206 20 20 16,' +
   '2025166 25 16 16,2020256 20 25 16,2025206 25 20 16,2025256 25 25 16,2020160 20 16 20,2025160 25 16 20,2025200 25 20 20,' +
   '2020250 20 25 20,2025250 25 25 20,2025165 25 16 25,2025205 25 20 25,2032256 32 25 16,2032165 32 16 25,2032250 32 25 20,' +
   '2032205 32 20 25,2032310 32 32 20,2032202 32 20 32,2025325 25 32 25,2032255 32 25 25,2032311 32 32 25,2032252 32 25 32')
    .split(',').forEach(s => { const [k, a, b, c] = s.split(' '); TEES[`${a}-${b}-${c}`] = k + 'MLF'; });
  const tee = (a, b, c) => TEES[`${Math.max(a, c)}-${b}-${Math.min(a, c)}`];

  // Simultaneous flow for housing; reproduces SI 1205 part 1, table A-1 (Qb max < 0.5)
  const flow = s => s <= 0 ? 0 : Math.min(s, Math.max(0, .682 * Math.pow(s, .45) - .14));
  const speed = (q, d, m) => q / 1000 / (Math.PI * (INNERS[m][d] / 2000) ** 2);
  function size(n, sumQ, m = 'multigol') {
    let d = n <= 1 ? 16 : n <= 3 ? 20 : n <= 9 ? 25 : 32;      // table 1 minimum
    const q = flow(sumQ);
    while (d < 32 && speed(q, d, m) > VMAX) d = DIAS[DIAS.indexOf(d) + 1];
    return { d, over: speed(q, d, m) > VMAX };
  }

  // Golan brass manifolds (1 inch, 16 mm outlets) come with 2, 3 or 4 outlets and are joined end to end
  function manifolds(n) {
    const o = {}; let r = n; while (r > 0) { const k = r === 5 ? 3 : r >= 4 ? 4 : Math.max(2, r); o[k] = (o[k] || 0) + 1; r -= k; }
    return Object.entries(o).map(([k, c]) => ({ outs: +k, cat: 'LFA2303161' + k, n: c }));
  }

  function grid(Wm, Hm) {
    const c = Math.max(.06, Math.max(Wm, Hm) / 420);
    return { c, w: Math.ceil(Wm / c), h: Math.ceil(Hm / c) };
  }

  // Finds solidly filled strips (cast concrete as usually drawn). lum: Uint8 luminance, W x H pixels.
  function autoSolid(lum, W, H, mpp, thr, g) {
    const I = new Uint32Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) for (let x = 0, r = 0; x < W; x++) {
      if (lum[y * W + x] < thr) r++;
      I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r;
    }
    const frac = (x0, y0, x1, y1) => {
      x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(W, Math.max(x0 + 1, x1 | 0)); y1 = Math.min(H, Math.max(y0 + 1, y1 | 0));
      if (x1 <= x0 || y1 <= y0) return 0;
      const w = W + 1; return (I[y1 * w + x1] - I[y0 * w + x1] - I[y1 * w + x0] + I[y0 * w + x0]) / ((x1 - x0) * (y1 - y0));
    };
    const m = new Uint8Array(g.w * g.h), k = g.c / mpp, s = Math.max(2, .06 / mpp), big = .55 / mpp;
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const cx = (i + .5) * k, cy = (j + .5) * k;
      let hit = 0;
      for (const dx of [-.25, .25]) for (const dy of [-.25, .25]) {
        const x = cx + dx * k, y = cy + dy * k;
        if (!hit && frac(x - s / 2, y - s / 2, x + s / 2, y + s / 2) > .88) hit = 1;
      }
      if (hit && frac(cx - big, cy - big, cx + big, cy + big) > .8) hit = 0;   // shaded floor, not a wall
      m[j * g.w + i] = hit;
    }
    // drop specks such as bold lettering
    const seen = new Uint8Array(m.length), min = .05 / (g.c * g.c);
    for (let s0 = 0; s0 < m.length; s0++) if (m[s0] && !seen[s0]) {
      const q = [s0]; seen[s0] = 1;
      for (let a = 0; a < q.length; a++) {
        const p = q[a], x = p % g.w, y = p / g.w | 0;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
          const X = x + u, Y = y + v, n = Y * g.w + X;
          if (X >= 0 && Y >= 0 && X < g.w && Y < g.h && m[n] && !seen[n]) { seen[n] = 1; q.push(n); }
        }
      }
      if (q.length < min) q.forEach(p => m[p] = 0);
    }
    return m;
  }

  function heap() {
    const K = [], V = [];
    return {
      get n() { return K.length; },
      push(k, v) { let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; },
      pop() {
        const r = [K[0], V[0]], k = K.pop(), v = V.pop(), n = K.length;
        if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; }
        return r;
      }
    };
  }

  // zones: {k:'c' concrete | 'o' opening | 'w' wet room | 'f' under a fixture or cabinet (avoided), x,y,w,h}; points: {id,t,x,y}. Drawing order matters.
  function solve({ Wm, Hm, solid, zones, points, drop = .6, waste = 7, method = 'multigol' }) {
    const g = grid(Wm, Hm), { c, w, h } = g, N = w * h;
    const block = new Uint8Array(N), wet = new Uint8Array(N), fix = new Uint8Array(N);
    if (solid) block.set(solid);
    for (const z of zones) {
      const x0 = Math.max(0, Math.floor(z.x / c)), y0 = Math.max(0, Math.floor(z.y / c)), x1 = Math.min(w, Math.ceil((z.x + z.w) / c)), y1 = Math.min(h, Math.ceil((z.y + z.h) / c));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * w + x; if (z.k === 'w') wet[i] = 1; else if (z.k === 'f') fix[i] = 1; else block[i] = z.k === 'c' ? 1 : 0; }
    }
    // stay off concrete faces where there is room
    const near = new Float32Array(N), R = Math.round(.24 / c);
    for (let i = 0; i < N; i++) if (block[i]) {
      const x = i % w, y = i / w | 0;
      for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h) near[Y * w + X] = .5; }
    }
    const occ = new Uint8Array(N), side = new Uint8Array(N), DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
    const snap = (x, y) => {
      const cx = Math.floor(x / c), cy = Math.floor(y / c), m = Math.ceil(.7 / c), home = wet[cy * w + cx];
      let best = -1, bd = 1e9;
      for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) {
        const X = cx + u, Y = cy + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const i = Y * w + X; if (block[i]) continue;
        const d = u * u + v * v + (home && !wet[i] ? 40 : 0) + (occ[i] ? 1.5 : 0); if (d < bd) { bd = d; best = i; }
      }
      return best;
    };

    const pex = method === 'pexgol';
    // star: every line runs unbroken from the source; otherwise lines branch with T fittings
    function network(kind, src, terms, star) {
      const S = snap(src.x, src.y), left = new Map(), branches = [], missing = [];
      if (S < 0) return { kind, segs: [], tees: [], missing: terms.map(t => t.id) };
      for (const t of terms) {
        const i = snap(t.x, t.y); if (i < 0) { missing.push(t.id); continue; }
        if (!left.has(i)) left.set(i, []); left.get(i).push(t);
      }
      const dist = new Float64Array(N), from = new Int32Array(N), dir = new Int8Array(N);
      const sx = S % w, sy = S / w | 0, crowd = Math.round(.6 / c);   // lines necessarily bunch up at the cabinet
      const run = () => {
        dist.fill(1e18); from.fill(-1); dir.fill(-1);
        const H = heap(), start = new Map();
        const seed = (cell, b, k, d) => { if (d < dist[cell]) { dist[cell] = d; from[cell] = -1; start.set(cell, [b, k]); H.push(d, cell); } };
        if (!branches.length || star) seed(S, -1, 0, 0);
        if (!star) branches.forEach((b, bi) => b.cells.forEach((cell, k) => {
          if (b.at.some(a => Math.abs(a.k - k) < 3)) return;
          if (bi && k < 3) return;
          if (!bi && k === 0) return seed(cell, 0, 0, 25);       // second outlet at the shaft: last resort
          if (wet[cell]) return;                                 // no T in a bathroom floor
          seed(cell, bi, k, 0);
        }));
        while (H.n) {
          const [d, i] = H.pop(); if (d > dist[i]) continue;
          if (left.has(i)) {
            const cells = [i]; let p = i; while (from[p] >= 0) { p = from[p]; cells.push(p); }
            return { cells: cells.reverse(), start: start.get(p), goal: i };
          }
          const x = i % w, y = i / w | 0;
          for (let k = 0; k < 4; k++) {
            const X = x + DX[k], Y = y + DY[k]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            const j = Y * w + X; if (block[j]) continue;
            const nd = d + 1 + near[j] + (dir[i] >= 0 && dir[i] !== k ? 3 : 0) + (star && Math.abs(X - sx) + Math.abs(Y - sy) < crowd ? (occ[j] ? .5 : 0) : occ[j] ? 7 : side[j] ? (pex ? .2 : 1.5) : 0) + (fix[j] ? 8 : 0);
            if (nd < dist[j]) { dist[j] = nd; from[j] = i; dir[j] = k; H.push(nd, j); }
          }
        }
        return null;
      };
      while (left.size) {
        const r = run();
        if (!r) { for (const l of left.values()) l.forEach(t => missing.push(t.id)); break; }
        const b = { cells: r.cells, end: left.get(r.goal), at: [] }, [pb, pk] = r.start;
        left.delete(r.goal); branches.push(b);
        if (pb >= 0) branches[pb].at.push({ k: pk, b: branches.length - 1 });
        for (const q of r.cells) { occ[q] = 1; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = q % w + u, Y = (q / w | 0) + v; if (X >= 0 && Y >= 0 && X < w && Y < h) side[Y * w + X] = 1; } }
      }
      // loads
      const all = b => b.all || (b.all = new Map([...b.end.flatMap(t => t.loads), ...b.at.flatMap(a => [...all(branches[a.b])])]));
      const need = m => size(m.size, [...m.values()].reduce((a, q) => a + q, 0), method);
      const segs = [], tees = [];
      const xy = q => ({ x: (q % w + .5) * c, y: ((q / w | 0) + .5) * c });
      branches.forEach((b, bi) => {
        b.at.sort((p, q) => p.k - q.k); b.segs = [];
        const cuts = [0, ...b.at.map(a => a.k), b.cells.length - 1];
        for (let s = 0; s < cuts.length - 1; s++) {
          const m = new Map([...b.end.flatMap(t => t.loads), ...b.at.slice(s).flatMap(a => [...all(branches[a.b])])]);
          const z = need(m), sg = { kind, b: bi, d: z.d, over: z.over, n: m.size, cells: b.cells.slice(cuts[s], cuts[s + 1] + 1), len: (cuts[s + 1] - cuts[s]) * c, drop: 0, last: s === cuts.length - 2 };
          if (sg.last) { sg.drop = b.end.reduce((a, t) => a + (t.level != null ? t.level : t.t === 'shower' ? Math.max(drop, 1.15) : drop), 0) + (star ? .3 : 0); sg.ends = b.end; }
          b.segs.push(sg); segs.push(sg);
        }
      });
      // match every T to one that is sold; raise the branch, then the outgoing run
      const up = d => DIAS.filter(q => q >= d);
      branches.forEach(b => b.at.forEach((a, s) => {
        const A = b.segs[s], C = b.segs[s + 1], B = branches[a.b].segs[0]; let ok = 0;
        for (const cd of up(C.d)) { for (const bd of up(B.d)) if (!ok && cd <= A.d && bd <= A.d && tee(A.d, bd, cd)) { ok = 1; if (bd > B.d) B.raised = 1; if (cd > C.d) C.raised = 1; B.d = bd; C.d = cd; } }
        tees.push({ ...xy(b.cells[a.k]), kind, a: A.d, b: B.d, c: C.d, cat: tee(A.d, B.d, C.d) || '', atSource: b === branches[0] && a.k === 0 });
      }));
      for (const s of segs) {
        const p = s.cells.map(xy), o = [p[0]];
        for (let i = 1; i < p.length - 1; i++) if ((p[i].x - p[i - 1].x) * (p[i + 1].y - p[i].y) !== (p[i].y - p[i - 1].y) * (p[i + 1].x - p[i].x) || (p[i + 1].x - p[i].x) * (p[i].x - p[i - 1].x) + (p[i + 1].y - p[i].y) * (p[i].y - p[i - 1].y) <= 0) o.push(p[i]);
        if (p.length > 1) o.push(p[p.length - 1]);
        s.pts = o;
      }
      const reach = (b, from) => { let m = (b.cells.length - 1 - from) * c + b.segs[b.segs.length - 1].drop / b.end.length; for (const a of b.at) if (a.k >= from) m = Math.max(m, (a.k - from) * c + reach(branches[a.b], 0)); return m; };
      return { kind, segs, tees, missing, longest: branches.length ? Math.max(...(star ? branches : [branches[0]]).map(b => reach(b, 0))) : 0 };
    }

    // SI 1205-1, 3.1: seen from the front, cold connects on the right and hot on the left.
    // Which way the user faces: away from the fixture's body, else towards the nearest side of the wet room, else nearest concrete.
    const right = p => {
      const inside = (z, m) => p.x >= z.x - m && p.x <= z.x + z.w + m && p.y >= z.y - m && p.y <= z.y + z.h + m;
      const side = z => [[p.x - z.x, -1, 0], [z.x + z.w - p.x, 1, 0], [p.y - z.y, 0, -1], [z.y + z.h - p.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      const z = zones.find(q => q.k === 'f' && inside(q, .15)) || zones.find(q => q.k === 'w' && inside(q, .15));
      let f = z ? side(z) : null;
      if (!f) { let bd = 1.2; for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let d = 0; d < bd; d += c) { const X = Math.floor((p.x + u * d) / c), Y = Math.floor((p.y + v * d) / c); if (X >= 0 && Y >= 0 && X < w && Y < h && block[Y * w + X]) { bd = d; f = [0, u, v]; } } }
      f ||= [0, 0, -1]; return { x: -f[2] || 0, y: f[1] || 0 };   // facing up means right is +x
    };
    const by = t => points.filter(p => p.t === t), src = by('source')[0], heater = by('heater')[0], hotin = by('hotin')[0];
    const fx = points.filter(p => TYPES[p.t].c), hots = fx.filter(p => TYPES[p.t].h), warn = [], nets = [];
    const load = p => [p.id, TYPES[p.t].q], twin = .08;
    const coldEnds = fx.map(p => { const r = right(p), k = TYPES[p.t].h ? twin : 0; return { id: p.id, t: p.t, x: p.x + r.x * k, y: p.y + r.y * k, loads: [load(p)] }; });
    const hotEnds = hots.map(p => { const r = right(p); return { id: p.id, t: p.t, x: p.x - r.x * twin, y: p.y - r.y * twin, loads: [load(p)] }; });
    const heat = heater && { id: heater.id, x: heater.x + twin, y: heater.y, loads: hots.length ? hots.map(load) : [[heater.id, .1]] };
    const hs = heater || hotin, hx = hs && { x: hs.x - (heater ? twin : 0), y: hs.y };
    if (!src) warn.push('nosource');
    if (hots.length && !hs) warn.push('nohot');
    let parts = [], cabinet = null, big = [];
    if (!pex) {
      const ends = heat ? [...coldEnds, heat] : coldEnds;
      if (src && ends.length) nets.push(network('cold', src, ends));
      if (hs && hots.length) nets.push(network('hot', hx, hotEnds));
    } else if (fx.length) {
      cabinet = by('manifold')[0] || place();
      if (cabinet) {
        const at = k => ({ x: cabinet.x + k * .08, y: cabinet.y }), into = (k, loads) => [{ id: cabinet.id || 'cabinet', ...at(k), loads, level: .3 }];
        if (src) {
          nets.push(network('cold', src, into(1, fx.map(load))));
          nets.push(network('cold', at(1), heat ? [...coldEnds, heat] : coldEnds, true));
        }
        if (hs && hots.length) { nets.push(network('hot', hx, into(-1, hots.map(load)))); nets.push(network('hot', at(-1), hotEnds, true)); }
      }
    }
    // Cabinet: beside a wet room (never in it), where the total length of all lines is shortest
    function place() {
      const sum = new Float64Array(N), pull = [...coldEnds, ...hotEnds, ...(src ? [src] : []), ...(hs ? [hx, ...(heat ? [heat] : [])] : [])];
      for (const t of pull) {
        const s0 = snap(t.x, t.y); if (s0 < 0) continue;
        const d = new Int32Array(N).fill(-1), q = [s0]; d[s0] = 0;
        for (let i = 0; i < q.length; i++) { const p = q[i], x = p % w, y = p / w | 0; for (let k = 0; k < 4; k++) { const X = x + DX[k], Y = y + DY[k], j = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !block[j] && d[j] < 0) { d[j] = d[p] + 1; q.push(j); } } }
        for (let i = 0; i < N; i++) sum[i] += d[i] < 0 ? 1e5 : d[i];
      }
      const m = Math.ceil(.15 / c); let best = -1, any = -1;
      for (let i = 0; i < N; i++) {
        if (block[i] || wet[i] || fix[i]) continue;
        if (any < 0 || sum[i] < sum[any]) any = i;
        const x = i % w, y = i / w | 0; let edge = 0;
        for (let k = 0; k < 4 && !edge; k++) { const X = x + DX[k] * m, Y = y + DY[k] * m; if (X >= 0 && Y >= 0 && X < w && Y < h && wet[Y * w + X]) edge = 1; }
        if (edge) {   // needs open floor around it, so not inside a thin wall between two bathrooms
          const r = Math.round(.4 / c); let open = 0; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h && !block[Y * w + X] && !wet[Y * w + X]) open++; }
          if (open < .55 * (2 * r + 1) ** 2) edge = 0;
        }
        if (edge && (best < 0 || sum[i] < sum[best])) best = i;
      }
      const i = best < 0 ? any : best; return i < 0 ? null : { x: (i % w + .5) * c, y: ((i / w | 0) + .5) * c, auto: true };
    }

    const pipes = {}, teeCount = {};
    for (const n of nets) {
      for (const s of n.segs) { const k = n.kind + s.d, l = s.len + s.drop; (pipes[k] ||= { kind: n.kind, d: s.d, net: 0 }).net += l; }
      for (const t of n.tees) { const k = `${Math.max(t.a, t.c)}×${t.b}×${Math.min(t.a, t.c)}`; (teeCount[k] ||= { size: k, cat: t.cat, n: 0 }).n++; }
    }
    const lineList = [];
    if (pex && cabinet) {
      const lines = k => nets.filter((n, i) => n.kind === k && n.segs.length && n.segs[0].ends[0].level == null).flatMap(n => n.segs);
      for (const k of ['cold', 'hot']) {
        const l = lines(k), small = l.filter(s => s.d === 16).length; big.push(...l.filter(s => s.d > 16).map(s => ({ kind: k, d: s.d, id: s.ends[0].id })));
        for (const m of manifolds(small)) { const o = parts.find(p => p.cat === m.cat); o ? o.n += m.n : parts.push({ size: `מחלק פליז 1״, ${m.outs} יציאות 16`, cat: m.cat, n: m.n }); }
      }
      const outs = lines('cold').length + lines('hot').length, ends = [...lines('cold'), ...lines('hot')].filter(s => s.ends[0].id !== heater?.id);
      parts.push(outs <= 9 ? { size: 'ארון מחלקים 55×65×16 ס״מ', cat: '94202026', n: 1 } : { size: 'ארון מחלקים 86.3×65×16 ס״מ', cat: '94202028', n: Math.ceil(outs / 16) });
      for (const [d, cat] of [[16, 'LFA33031611'], [20, 'LFA33032016']]) { const n = ends.filter(s => s.d === d).length; if (n) parts.push({ size: `זווית 105° פליז ½״×${d}`, cat, n }); }
      cabinet.outs = outs;
      // number every line so the manifold outlets can be labelled: cold first, then hot
      for (const s of [...lines('cold'), ...lines('hot')]) { s.no = lineList.length + 1; lineList.push({ no: s.no, kind: s.kind, id: s.ends[0].id, d: s.d, over: s.over, len: s.len + s.drop }); }
    }
    const P = Object.values(pipes).sort((a, b) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : b.d - a.d).map(p => ({ ...p, order: p.net * (1 + waste / 100) }));
    return {
      g, block, nets, warn, method, cabinet, big, lines: lineList, pipes: P, tees: Object.values(teeCount), parts: pex ? parts : Object.values(teeCount),
      total: P.reduce((a, p) => a + p.net, 0), missing: nets.flatMap(n => n.missing.map(id => ({ id, kind: n.kind }))),
      over: nets.some(n => n.segs.some(s => s.over)), sourceTee: nets.some(n => n.tees.some(t => t.atSource)),
      hotRun: nets.filter(n => n.kind === 'hot').reduce((a, n) => a + n.longest, 0),
      outlets: { cold: fx.length, hot: hots.length }
    };
  }
  const Plan = { TYPES, TEES, grid, autoSolid, solve, flow, size, manifolds };
  if (typeof module === 'object' && module.exports) module.exports = Plan; else root.Plan = Plan;
})(typeof self === 'object' ? self : this);
