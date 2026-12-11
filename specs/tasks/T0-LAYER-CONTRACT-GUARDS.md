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
