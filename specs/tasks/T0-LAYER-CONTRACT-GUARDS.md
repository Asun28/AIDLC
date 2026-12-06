---
id: T0-LAYER-CONTRACT-GUARDS
title: "The layers test checks the .ts extension of every relative import and compares its layer lists with the sentence of docs/ARCHITECTURE.md"
status: merged
branch: T0-LAYER-CONTRACT-GUARDS
worktree: D:\wt\AIDLC\T0-LAYER-CONTRACT-GUARDS
allow_paths:
  - tests/surface/layers.test.ts
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-LAYER-CONTRACT-GUARDS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/layers.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-reuse.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/surface/layers.test.ts` shall find every relative module specifier (starting with `./` or `../`) under `src/`, `tests/`, `bench/` and `scripts/` that does not end in `.ts`, read from the syntax tree with its existing `importsOf`, and shall fail naming each such file and specifier. The extension check is its own function, separate from the existing `check` and `findings`, and every existing `.js`, `.jsx` and extensionless resolution fixture of the file stays as it is.
  - R2. The same test file shall read the ranked and the unranked lists from the sentence of `docs/ARCHITECTURE.md` that starts `The ranked order of the directories of \`src/\`` and shall fail when either list differs from `ORDER` or `UNRANKED`, in members or in order.
  - R3. That sentence and the comment above `ORDER` shall no longer say the order is the Layers sentence of `CLAUDE.md`, which no longer lists it; the comment shall name the `docs/ARCHITECTURE.md` sentence as the text the test compares with.
acceptance:
  - 1. `tests/surface/layers.test.ts`, two separate tests on rows built in the test: a row with `'./a.js'` gives one finding, and a row with `'../b'` gives one finding. RED is behavioural: the test scaffolding (the helper returning no finding) is written first, and each test fails on its expected-finding assertion, not on an undefined helper or a compile error; the RED receipt names both. [R1] [dod arm 3]
  - 2. Same file, GREEN baseline checks: rows with `'./c.ts'`, `'node:fs'` and `'typescript'` give no finding, and the extension check over the tree under `src/`, `tests/`, `bench/` and `scripts/` gives no finding. [R1] [dod arm 3]
  - 3. Same file, two separate tests: a copy of the docs sentence with two ranked directories swapped fails the comparison, and a copy with one unranked unit removed fails it. RED is behavioural as in item 1 (scaffolding first; each fails on its mismatch assertion). A GREEN baseline test: the reader gives `ORDER` and `UNRANKED` for the sentence as it stands. [R2] [dod arm 3]
  - 4. Same file, two separate tests assert that the docs sentence and the comment above `ORDER` (read from this file's own text) no longer contain `Layers sentence of`, after `.replace(/\s+/g, ' ')`; a positive control asserts the same check finds the phrase in a test string where it is wrapped across a line break. RED on main for the two absence tests. [R3] [dod arm 3]
  - 4b. The four existing layer rules of the file pass unchanged, and `tests/surface/claude-md-dupes.test.ts` and `claude-md-reuse.test.ts` pass unchanged. [R1] [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 40
tdd: true
sweep: "Issue 577, audit index 532, main at 32526b49. `CLAUDE.md` (Conventions) says relative imports carry an explicit `.ts` extension; `tests/surface/claude-md-dupes.test.ts:36-38` pins that sentence only. `tests/surface/layers.test.ts:10-16` holds `ORDER` and `UNRANKED`, its comment naming `CLAUDE.md`; `docs/ARCHITECTURE.md:48` holds the lists and the same attribution. No test pins the `docs/ARCHITECTURE.md:48` sentence (`grep -rn \"Layers sentence\\|The ranked order of the directories\" tests docs` finds only the two texts this card changes). The issue reports no `.js` relative specifier under the four trees today; acceptance 2 checks it. Not a behaviour change of the product, so there is no changelog fragment."
forbid: [network, changing a layer rule or the layer order, changing src/]
non_goals:
  - "a lint tool or an import-rewrite step"
  - "checking specifiers in files other than `.ts` under the four trees"
---

# T0-LAYER-CONTRACT-GUARDS

## Deliverable
Issue 577: two guards in `tests/surface/layers.test.ts`, the `.ts` extension rule and the comparison of the layer lists with `docs/ARCHITECTURE.md`, and the corrected attribution of the order.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/layers.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-reuse.test.ts
```
- Expected exit code: 0

## PR summary

### What
The layers test now checks the `.ts` extension of every relative import. It also compares its layer lists with `docs/ARCHITECTURE.md`.

### Why / Intent
Issue 577. The `.ts` rule of `CLAUDE.md` and the layer lists in the docs had no test. The docs and a comment named a `CLAUDE.md` sentence that no longer lists the order.

### How / Behaviour
`extensionFindings` reports each `./` or `../` specifier that does not end in `.ts`, over `src/`, `tests/`, `bench/` and `scripts/`. `layerLists` reads the ranked and unranked lists from the docs sentence; the test compares them with `ORDER` and `UNRANKED`.

### System impact
Test and docs only. No change to `src/`, to a layer rule or to the layer order.

### Security
No security impact. The test reads repository files only.

### Tests and review
Six new tests plus three baselines in `tests/surface/layers.test.ts`. RED at 99c5ab32 on the assertions; GREEN with the guard sweep below.

### Risk
Low. A future relative import without `.ts`, or a docs edit to the lists, now fails the test, as intended.

### Ownership
Card T0-LAYER-CONTRACT-GUARDS, goal g-20261129031148-491884.

### Docs
`docs/ARCHITECTURE.md`: the order sentence no longer names `CLAUDE.md`, and the paragraph names the two new checks.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | tests 1 and 2 of `layer contract guards`: `./a.js` (and `./a.mts`) and `../b` each give one finding; RED at 99c5ab32 on the deepEqual assertion | pass |
| 2 | test 3: `./c.ts`, `node:fs`, `typescript` give none; the four trees give none | pass |
| 3 | tests 4 and 5 (swap, removal) RED at 99c5ab32 on notDeepEqual; test 6 baseline gives `ORDER` and `UNRANKED` | pass |
| 4 | tests 8 and 9 RED at 99c5ab32 (`actual: true`); test 7 positive control with a wrapped phrase | pass |
| 4b | the three tests of `layers of src/` unchanged; `claude-md-dupes` and `claude-md-reuse` in the DoD | pass |
| 5 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep (each guard loosened, test file run, restored):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| relative prefix filter | removed | 3 (built-in and package rows) |
| `../` branch | removed | 2 |
| `./` branch | removed | 1 |
| `!endsWith('.ts')` | removed | 3 |
| `!endsWith('.ts')` | `!endsWith('ts')` | 1 (`./a.mts` row, added after the sweep found it) |
| colon slice of the ranked sentence | removed | 6 |
| trailing `/` strip | removed | 6 |
| white space normalisation | removed | 7 |
