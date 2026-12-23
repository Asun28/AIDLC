---
id: T0-SOURCE-COMMENT-REFERENCE-BUDGET
title: "`npm run check:tree` fails when more `src/**/*.ts` comment lines hold a card, requirement or acceptance reference than the committed `BASELINE` of `tests/surface/source-comment-references.test.ts` (issue 1394)"
status: merged
branch: T0-SOURCE-COMMENT-REFERENCE-BUDGET
worktree: D:\wt\AIDLC\T0-SOURCE-COMMENT-REFERENCE-BUDGET
allow_paths:
  - tests/surface/source-comment-references.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - docs/OPERATIONS.md
  - changelog.d/T0-SOURCE-COMMENT-REFERENCE-BUDGET.md
  - specs/tasks/T0-SOURCE-COMMENT-REFERENCE-BUDGET.md
dod_command: npm run typecheck && node --test tests/surface/source-comment-references.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `budget(files, baseline)` of `tests/surface/source-comment-references.test.ts` shall return as `count` the number of distinct `<file>:<line>` pairs at which `findCardIdComments` finds a reference in a file whose path starts with `src/` and ends with `.ts`.
  - R2. `budget` shall return `ok` true when `count` is at most `baseline`, and false when `count` is greater.
  - R3. IF the `.ts` files under `src/` and its subdirectories give a `count` above `BASELINE`, THEN the test `T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2` shall fail with a message that names both numbers.
  - R4. The test `T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2` shall print `src comment lines with a reference: <count>; BASELINE <BASELINE>` as a test diagnostic.
  - R5. `BASELINE` shall equal the `count` of R3 on the lane's base commit, which the comment above `BASELINE` names.
  - R6. The `check:tree` script of `package.json` and the `FILES` list of `tests/surface/check-tree.test.ts` shall name `tests/surface/source-comment-references.test.ts`.
  - R7. A new paragraph of `docs/OPERATIONS.md`, Ship gates, shall state (a) `check:tree`, so every DoD, runs the test; (b) it counts each reference line once; (c) a count above `BASELINE` fails, others pass; (d) the test prints the count.
  - R8. The paragraph of R7 shall state (e) a person may lower `BASELINE` by hand to the printed count after a removal; (f) no tool changes `BASELINE`; (g) the pull request step still fails on each added reference.
  - R9. `changelog.d/T0-SOURCE-COMMENT-REFERENCE-BUDGET.md` shall hold one line that states the deliverable.
acceptance:
  - 1. The new test `T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 1` passes. RED with the stand-in: it fails at its `deepEqual`. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2` passes. RED with the stand-in: it fails at its budget `assert.ok`. [R3] [R4] [dod arm 2]
  - 3. Attempt evidence: on the lane's base, the diagnostic of acceptance 2 shows a count equal to `BASELINE`, and the comment above `BASELINE` names that base. [R5]
  - 4. Attempt evidence: each row of the two Mutants tables, applied alone to the candidate, gives the result the row names. [R1] [R2] [R3] [R6]
  - 5. Reviewer-verified against the diff: the test imports `findCardIdComments` from `scripts/card-id-comments.ts`, which stays unchanged. The card replaces no code. [R1]
  - 6. Reviewer-verified against the diff: the new paragraph makes all seven statements, R7 (a) to (d) and R8 (e) to (g). [R7] [R8]
  - 7. Reviewer-verified against the diff: the fragment meets R9. `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included, and `tests/surface/check-tree.test.ts` passes in it. [R6] [dod arm 1]
depends_on:
  - T0-CARD-ID-COMMENT-CI-2
budget: 75
tdd: true
sweep: "On 4d1a2f44 the `check:tree` script is at package.json:35, and the `FILES` list of tests/surface/check-tree.test.ts is at lines 11-49, as issue 1394 cites at 6caeb21e (lines 49-66 there). Its acceptance 4 (line 80) requires in `check:tree` each test that holds the recursive `readdirSync` call for `src/` or `tests/`. No test counts comment references. `scripts/card-id-comments.ts` is absent on main; T0-CARD-ID-COMMENT-DETECTOR (registered, not run) adds it. Sixteen open cards hold `docs/OPERATIONS.md`, eight of them T0-OPS-ARCHIVE-* (impact.txt); this card adds one paragraph and edits no existing line. No open card holds another path of this card."
forbid:
  - network
  - "a new dependency"
  - "a change under `src/`, `scripts/` or `.github/`: T0-CARD-ID-COMMENT-DETECTOR owns the detector, and T0-CARD-ID-COMMENT-CI and -CI-2 own the pull request check"
non_goals:
  - "a change to `findCardIdComments` or a narrower matcher: the test counts every reference the registered detector returns"
  - "a script that writes or raises `BASELINE`: a person lowers it by hand"
  - "files outside `src/**/*.ts`: tests, `scripts/`, `bench/`, `.js`, `.tsx` and Markdown give nothing"
  - "a bulk rewrite or removal of existing references"
  - "a check of each added reference: the pull request step of T0-CARD-ID-COMMENT-CI-2 does that, also when the same change removes another"
hygiene: "Prototype on 4d1a2f44 with the prototypes of T0-CARD-ID-COMMENT-DETECTOR, -CI and -CI-2: 41 changed lines outside the card file (test 35, package.json 2, check-tree test 1, docs 2, fragment 1). Budget 75 since the amendment of 2026-12-23: the repairs of four R3 decisions bring the change to about 67 lines. Codex card rounds: see Decision and Draft evidence."
doc_sync: "docs/OPERATIONS.md, Ship gates: one new paragraph directly after the paragraph of T0-CARD-ID-COMMENT-CI-2 (prototype lines 966-967), and no existing line changed. The changelog fragment. The head comment of the test."
---

# T0-SOURCE-COMMENT-REFERENCE-BUDGET

Issue: 1394

## Deliverable
`npm run check:tree` fails when more `src/**/*.ts` comment lines hold a card, requirement or acceptance reference than the committed `BASELINE`. A lower count passes, and a person lowers `BASELINE` by hand.

## Decision
Codex's answer A20 (`_local/orch-2026-12-19/solutions/answer-A20.txt`, "#1394") is the decision under the owner's delegation: READY, one card, forecast 78 lines. A20 orders T0-CARD-ID-COMMENT-DETECTOR, then T0-CARD-ID-COMMENT-CI, then this card. The issue text is unchanged since it was filed at 2026-12-21T04:47:46Z.

One part of A20 is superseded. A20 extends the detector with an opt-in matcher and keeps the CI output card-only. In card round 1 of issue 1385 (`issue-1385/answer-1.txt`, D1), Codex ruled that the CI check reports all three kinds. It also ruled that this card reuses the registered matcher and does not narrow that check. The registered detector already returns card ids, `R<n>` and `acceptance <n>` (its R1, R4 and R5). So this card changes no detector code.

In card round 1 Codex accepted that reading, the `BASELINE` constant, the doc place, the RED, the tests, the cost and the size. It required one fix: the RED file does not typecheck, since the stand-in leaves the import unused. Edits of `docs/OPERATIONS.md` stay serialized with the archive cards of issue 1342.

## Amendment of 2026-12-23
Four R3 decisions blocked the first run. Decisions 1 and 2 asked for a walk that enters no link. That walk no longer matches the pattern of `check-tree.test.ts` acceptance 4, so the lane widened the pattern, and decisions 3 and 4 each found a text that the wider pattern matches by mistake. The orchestrator and Codex decided under the owner's delegation of 2026-12-23: leave the pattern as it is, and let acceptance 1 of that file prove the two pins. A removal of the test from both pins at once is then found by no test.

## Design
- Count: `budget` keys each finding as `<file>:<line>` in a set, so several references on one line count once. Only paths that start with `src/` and end with `.ts` count.
- Tree: acceptance 2 reads each `.ts` file under `src/` and its subdirectories with `readdirSync` and checks that `src/core/types.ts` is among them. It prints the count as a diagnostic, then fails on a count above `BASELINE`.
- Baseline: the constant `BASELINE` in the test file. Its comment names the commit where the lane measured it. The draft count on 4d1a2f44 is 919 (green.txt), as on 07c8a97f (`issue-1384/tree-count.txt`).
- Lowering: after a change removes references, a person may set `BASELINE` to the printed count. No tool writes it.
- Pins: `check:tree` and `FILES` gain the file after `route-reasons-once.test.ts`. `check-tree.test.ts` acceptance 1 compares the two, so a removal from one of them fails. Its acceptance 4 does not find this test: the test has its own walk, which enters no link, and acceptance 4 knows only the recursive `readdirSync` call. This card does not change that pattern.
- Doc: one paragraph in Ship gates, after the paragraph of T0-CARD-ID-COMMENT-CI-2.

Cards merged before T0-CARD-ID-COMMENT-CI-2 can change the count, so the lane measures its own base. After T0-CARD-ID-COMMENT-CI-2 merges, a pull request that adds a reference fails CI. So the count on main does not grow while this card runs.

## Test cases
Both tests are in `tests/surface/source-comment-references.test.ts`.

| Test | Files, baseline 2 for acceptance 1 | Result |
|---|---|---|
| acceptance 1 | `src/a.ts`: `// T0-ONE`; `src/b/c.ts`: `// [R3] of card T0-TWO`, then `'T0-STRING'` in a string | count 2, ok |
| acceptance 1 | `src/a.ts` line 2 gains `// T0-EXAMPLE`; or new `src/d.ts` with `// requirement R2`, `/* acceptance 3 */` or `// T0-EXAMPLE, R4 and acceptance 2` | count 3, not ok |
| acceptance 1 | `src/a.ts` loses `// T0-ONE` | count 1, ok |
| acceptance 1 | new `src/d.ts` with `// rationale: the receipt binds the sha` | count 2, ok |
| acceptance 1 | `tests/e.test.ts`, `scripts/f.ts`, `src/g.js`, `src/h.tsx`, `src/i.md`, each with an id comment | count 2, ok |
| acceptance 2 | the `.ts` files under `src/` | `src/core/types.ts` read; count at most `BASELINE`; the diagnostic |

## RED
Stand-in: `budget(_files, _baseline)` returns `{ count: 0, ok: false }`. Running `node --test tests/surface/source-comment-references.test.ts` loads the file and fails both tests at assertions. The RED commit holds the test with the stand-in and both pins. The fix commit replaces the stand-in.

The RED evidence is the `not ok` line and the first error line of each failing test, verbatim. Draft RED (red.txt):

```text
not ok 1 - T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 1: each src/**/*.ts comment line with a reference counts once, and only a count above the baseline fails [R1] [R2]
Expected values to be strictly deep-equal:
not ok 2 - T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2: the src/**/*.ts comment lines with a reference are at most BASELINE [R3]
'0 src/**/*.ts comment lines hold a card, requirement or acceptance reference, above BASELINE 919: remove the new one'
```

## Mutants
The counts of the rows C1 and S1 to S8 are those of the draft, with `BASELINE` 919. On the base of the lane each count moves by the difference between its `BASELINE` and 919.

Code: each row changes the candidate alone and fails the tests named (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| C1 | findings counted, not distinct lines | acceptance 1, 2 (1067) |
| C2 | lines keyed by line number only | acceptance 1 |
| C3 | lines keyed by file only | acceptance 1 |
| C4 | any `.ts` path, not only under `src/` | acceptance 1 |
| C5 | any path under `src/` | acceptance 1 |
| C6 | a count equal to the baseline fails | acceptance 1, 2 |
| C7 | a count below the baseline fails | acceptance 1 |
| C8 | growth passes | acceptance 1 |
| C9 | the walk without subdirectories | acceptance 2 |
| C10 | the walk keeps `.tsx` files only | acceptance 2 |
| P1 | `check:tree` without the test | check-tree acceptance 1 |
| P2 | `FILES` without the test | check-tree acceptance 1 |

Inputs: each row changes the `src/` tree of the candidate alone and gives the result named.

| Id | Input | Result |
|---|---|---|
| S1 | `src/index.ts` gains a line `// T0-EXAMPLE` | acceptance 2 fails, 920 |
| S2 | `src/index.ts` gains a line `// requirement R2` | acceptance 2 fails, 920 |
| S3 | `src/index.ts` gains a line `// [R3] and acceptance 3` | acceptance 2 fails, 920 |
| S4 | line 1 of `src/artifacts/run-records.ts`, which names two cards, gains `T0-EXAMPLE R4` | passes, 919 |
| S5 | line 1 of `src/artifacts/run-records.ts` loses its references | passes, 918 |
| S6 | `src/index.ts` gains a line `// rationale: the receipt binds the sha` | passes, 919 |
| S7 | new `scripts/x.ts`, `src/x.js` and `src/x.md`, each `// T0-EXAMPLE` | passes, 919 |
| S8 | S5 and S1 in one change | passes, 919: the pull request step fails it |

## Cost
`check:tree` runs the test in its own process, beside the other files. On the draft host, 16 logical CPUs with other lanes running, the test file alone took 2.2 s in each of three runs (timing.txt). The `check:tree` medians of three alternating runs were 61.0 s without it and 65.9 s with it. Single runs spread from 48.8 s to 89.5 s, so the 4.9 s difference is within the noise. The test passes on the current tree, at 919 of 919.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 41 lines outside this file, which leaves 58 for run records and R3 repairs. Keep one line per PR summary label and one Attempt evidence row per item. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/source-comment-references.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 7 and 8 pass; with the stand-in, acceptance 1 fails at its `deepEqual` and acceptance 2 at its budget `assert.ok`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1394/`, on 4d1a2f44 with the prototypes of the three cards it depends on: `red.txt` (excerpt) and `red-full.txt`, `red-stand-in.mjs`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `timing.txt` (by `timing.mjs`), `mention-tests-run.txt` (the tests impact.txt lists, by `mention-tests.mjs`), `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, `evidence.sh`, `issue.md`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
