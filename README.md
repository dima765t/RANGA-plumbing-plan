# Ranga plumbing plan

A Hebrew web page that turns an architect's apartment plan (PDF) into a **draft** cold and hot water-piping plan for Golan **Multigol** or **Pexgol**, with diameters, fittings and quantities. The result is a PDF to download.

> **Not for construction.** Every output is a draft until a plumbing designer reviews and signs it.

| | |
|---|---|
| Product owner | Dima Levin |
| Status | v0.3, working prototype. Not yet tried on a real architect's plan |
| Last updated | 31 December 2026 |

## 1. The problem

On site, a water plan for each apartment is drawn by hand from the architect's PDF. Someone finds the fixtures, works out a route around concrete, counts points to choose diameters, then counts pipe and fittings for the order. A design change means doing it again.

## 2. Who it is for

| User | Needs |
|---|---|
| Work manager | A clear route to discuss with the crew, and a material list to order from |
| Plumbing contractor | Less wasted pipe, and fittings that can actually be bought |
| Plumbing designer | A readable draft, with assumptions stated, to correct and sign |

## 3. Goals and measures

These targets are proposals, to be confirmed after the first pilot apartments.

| Goal | Measure | Proposed target |
|---|---|---|
| Faster drafts | Time from upload to a PDF ready for review | Under 15 minutes |
| Reliable detection | Fixtures placed correctly without manual fixing | 90% |
| Accurate ordering | Pipe length compared with what was installed | Within 10% |
| Safe output | Drafts showing a pipe through concrete | 0 |

**Out of scope for now:** drainage, sewage, pressure-loss calculation, fire systems, solar loops, risers, and permit drawings.

## 4. How it works

1. Fill in עיר, כתובת, קומה, דירה and upload the PDF.
2. Choose the installation method, Multigol or Pexgol. It can be switched at any time.
3. Frame one apartment, including the water shaft.
4. Claude marks fixtures, wet rooms, cabinets, the protected room and the scale.
5. The user corrects points, concrete and scale. The pipes redraw at once.
6. Download a PDF of the chosen method, with the plan, title block, quantities and site checks.

| | Multigol | Pexgol |
|---|---|---|
| Layout | Main line with T branches | Manifold cabinet, one unbroken line per outlet |
| Joints in the floor | T fittings, never in a bathroom floor | None |
| Protection | Insulation on hot pipes | Conduit up to 25 mm |
| Fittings list | T sizes | Manifolds, cabinet, outlet elbows |
| Pressure test | 15 to 20 bar | At least 12 bar for an hour, 0.6 bar drop at most |

If Claude is not available, the points can be placed by hand and the rest works the same.

## 5. Standards basis

The plan is meant to follow **Israeli Standard 1205, parts 1 to 6**, and Golan's installation instructions for the chosen method. This is where that stands:

| Source | Subject | Status |
|---|---|---|
| SI 1205 part 0 | General | Read. Rules on concrete, thin walls and protected rooms applied |
| SI 1205 part 1 | Cold and hot water | Read. Main basis for sizing and routing |
| SI 1205 part 2 | Drains | **Text missing.** Needed for drainage |
| SI 1205 part 3 | Fixtures | Read. Outlet spacing and shower height applied |
| SI 1205 part 4 | Sewage and storm drains | Read. Does not affect water pipes inside an apartment |
| SI 1205 part 5 | Shelters | **Text missing.** Only the general rule in part 0 is applied |
| SI 1205 part 6 | Test methods | **Text missing.** Test pressure comes from Golan |
| Golan Pexgol-Multigol booklet, ed. 12 | Installation | Read. Both chapters applied |
| Golan price list, February 2022 | Fittings | Sizes and catalogue numbers. Prices are not used |

**To confirm with the designer:** which edition is binding. The 2014 parts say that the earlier editions stay in force until the planning and building regulations are updated.

### Rules and where they live

| Rule | Source | How it is handled |
|---|---|---|
| Minimum diameter by number of points | 1205-1, table 1 | Automatic |
| Design flow per fixture, simultaneous flow | 1205-1, tables 2 and 3 | Automatic |
| Flow speed up to 1.5 m/s in homes | 1205-1, table 4 | Automatic, flagged if 32 mm is not enough |
| No pipe in cast concrete | 1205-1, 2.3.7; Golan p. 21 | Automatic for concrete that is marked |
| Straight runs parallel to walls | 1205-1, 3.1.4; Golan p. 21 | Automatic |
| No T in a bathroom floor | Golan p. 21 | Automatic for wet rooms that are marked. A T next to the water source is flagged |
| Not under fixtures or along cabinets | 1205-1, 3.1.2; Golan p. 21 | Avoided where marked, plus a site check |
| Cold on the right, hot on the left | 1205-1, 3.1 | Automatic, from the nearest wall |
| Protected room not crossed | 1205-0, 3.3.4 | Avoided if detected or marked, plus a site check |
| Hot water circulation above 25 m | Regulation 12.2, quoted in 1205-1 | Flagged |
| Shut-off valves and heater fittings | 1205-1, 2.12.2, 4.5 and 4.6 | Site check only, not drawn |
| Hot pipe insulation, 9 mm concealed and 19 mm exposed | 1205-1, 3.6 | Site check only |
| Flexible pipe in a conduit | 1205-1, 3.1.4 | Designer decides. Golan also allows insulated Multigol without one |
| Pexgol: each outlet connected straight to the manifold, no joints | Golan pp. 8, 9 and 13 | Automatic |
| Pexgol: cabinet accessible, 30 cm above the slab, 10 cm between cold and hot | Golan p. 11 | Position proposed, user confirms; rest is a site check |
| Bend radius: Multigol 5 pipe diameters, Pexgol 8 conduit diameters | Golan pp. 9 and 19 | Site check only |
| Each manifold line numbered with the outlet it feeds | Golan p. 11; project instructions | Automatic, on the drawing and in a table |
| Pressure test before covering | Golan pp. 13 and 23 | Site check only |

Rules are paraphrased here. The standard and Golan's PDFs are licensed or copyrighted, so they are not in this repository and `.gitignore` blocks PDFs.

### Project decisions

- Multigol is designed as a main line with T branches. Manifolds are for Pexgol.
- Pexgol manifolds in the price list have 16 mm outlets only. Larger lines, such as the washing machine and the heater, are listed for a separate connection inside the cabinet.
- Pipes never pass through concrete. They take the shortest available detour.
- If a T size is not in Golan's list, the branch or the run goes up one size.
- Defaults: 0.6 m of vertical pipe per outlet, 1.15 m for a shower, 7% waste.

## 6. Roadmap

| Release | Scope | Ready when |
|---|---|---|
| **v0.3, now** | Water plan for one apartment in either method, editing, PDF, tests | Done |
| **v0.4, pilot** | Lamdan 15 floor plans, one apartment at a time; fix what detection gets wrong | A designer has reviewed real drafts |
| **v0.5, complete standard** | Check against parts 2, 5 and 6; draw valves and heater fittings | Every row in section 5 has a status agreed with the designer |
| **v0.6, pressure** | Pressure loss from the meter to the furthest tap | Results match a designer's calculation |
| **v1.0, team use** | Saved projects, revisions, price list with current prices | Used on a full floor |
| **Later** | Drainage plan (parts 2 and 4) | Decided after v1.0 |

## 7. Risks

| Risk | Response |
|---|---|
| A concrete wall drawn light or hatched is missed | Orange overlay, manual marking, check against the structural plan |
| Wrong scale distorts every quantity | Calibrate against one known dimension |
| A fixture is missed or misplaced | Uncertain points carry a question mark; the user reviews before download |
| A draft is used as a final plan | Warning on the page and on every PDF |
| Customer plans are sent to Claude for detection | Get the customer's agreement, or place the points by hand |

## 8. Open questions

- Who is the plumbing designer who will review the pilot drafts?
- Which edition of 1205 do they work to?
- Does concealed Multigol on these sites go in a conduit or in insulation?
- Is there a price list newer than February 2022?

## 9. Development

| File | Purpose |
|---|---|
| `site/index.html` | Page, styles and Hebrew text |
| `site/app.js` | Upload, detection, editing and PDF export |
| `site/plan.js` | Routing, sizing and quantities. No dependencies |
| `test/plan.test.js` | Tests for the rules above |

```sh
npm test        # Node 20 or newer
npm start       # http://localhost:8000, needs Python 3
```

The page is hosted as a Claude artifact, which provides automatic fixture detection. As an ordinary website (GitHub Pages or local), upload, editing and the PDF download work, but fixtures are placed by hand. The root `index.html` only forwards to `site/`. pdf.js and pdf-lib load from cdnjs.
