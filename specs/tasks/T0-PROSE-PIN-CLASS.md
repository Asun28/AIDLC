---
id: T0-PROSE-PIN-CLASS
title: "The test audit has the class `prose-pin`, a test or test arm that reads only docs, changelog, card or lesson text and calls no `src/` code, with the rule for mixed tests (issue 516, part 1)"
status: merged
branch: T0-PROSE-PIN-CLASS
worktree: D:\wt\AIDLC\T0-PROSE-PIN-CLASS
allow_paths:
  - tests/surface/test-audit.test.ts
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-CLASS.md
  - specs/tasks/T0-PROSE-PIN-CLASS.md
dod_command: npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The row schema of `tests/surface/test-audit.test.ts` shall accept `prose-pin` as a `class`, besides the four classes of main.
  - R2. The audit test shall refuse a row whose `coveredBy` is `none` and whose `action` is `remove` unless the row's class is `prose-pin`.
  - R3. `docs/reliability/test-audit.md` shall define a prose pin, citing issue 516 and the owner decision of 2026-11-27, as a test or test arm whose assertions read only prose files, call no `src/` code, and check that a fixed text is present in a prose file, absent from it or at a stated place in it.
  - R4. The audit doc shall name the prose files as `README.md`, `CHANGELOG.md`, `changelog.d/**`, `docs/**` with `docs/LESSONS.md`, and the files under `specs/`, `intent/` and `plans/`, and exclude `CLAUDE.md`, `REVIEW.md`, `templates/**` and `.claude/**` for this audit.
  - R5. The audit doc shall exclude two checks from the class: a doc check, which applies one size, form, link or rendering rule to any text of a file or file set and checks no fixed text, and a check of a text that `src/` code reads exactly.
  - R6. The audit doc shall state the mixed-test rule: (a) a card field read as text, such as `superseded_by`, is a prose arm unless R5 excludes it; (b) an arm that calls `src/` code, runs the CLI, reads a file that is not a prose file, or falls under R5 is not a prose arm; (c) a test with both kinds of arm gets a `prose-pin` row with action `update`, which removes only the prose arms and keeps every other check; (d) the row's `evidence` names the lines of each prose arm; (e) a test whose prose check and other check share one assertion gets no row.
  - R7. The audit doc shall state that a `prose-pin` row may propose `remove` with `covered by` `none` because the reviewer checks doc text against the diff, and that no test changes until the owner approves the row.
  - R8. The opening paragraph of the audit doc shall name the R2 exception among the checks it lists, and Rows by class shall show `prose-pin` 0.
  - R9. `docs/reliability/test-audit.json` and the table between the two marker lines of `docs/reliability/test-audit.md` shall stay as on main.
  - R10. `changelog.d/T0-PROSE-PIN-CLASS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test "T0-PROSE-PIN-CLASS acceptance 1" in `tests/surface/test-audit.test.ts` asserts three facts. A row of class `prose-pin` parses. A `prose-pin` row with `coveredBy` `none` and `action` `remove` has no problem. A row of each of the four other classes with that pair has one problem. RED on main: the schema refuses `prose-pin`. [R1] [R2] [dod arm 2]
  - 2. "T1-TEST-AUDIT-LIST-2 acceptance 2" applies the R2 rule to the repository rows through the same predicate as the row check, and its title ends `unless its class is prose-pin`. Its other two assertions and every other test of the DoD files pass unchanged. [R2] [dod arm 2]
  - 3. Reviewer-verified against the diff: `docs/reliability/test-audit.md` makes the statements of R3 to R8, and the JSON file and the table are as on main. [R3] [R4] [R5] [R6] [R7] [R8] [R9]
  - 4. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 5. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts` and `tests/surface/prose.test.ts`. [dod arm 1]
depends_on: []
budget: 48
tdd: true
sweep: "Main 817a0511; the prototype base 3f5b4f13 differs from it in none of this card's files. `git grep -n superseded-card` outside specs/tasks: `tests/surface/test-audit.test.ts:27` (R1), `docs/reliability/test-audit.md:9` (search angle 1, unchanged) and `:19` (R8), and `specs/test-time.md:17` (a merged spec record). `docs/reliability/test-audit.json` holds no class list: each row carries a class that the enum of the test allows, so issue item 1 needs no JSON edit. `git grep -n \"acceptance 2: no row proposes\"` outside specs/tasks finds only the test itself; `docs/reliability/test-audit.json` and `docs/reliability/bug-properties.json` name no test of `tests/surface/test-audit.test.ts`, so the new title needs no row change."
forbid: [network, credentials, a change to src/, a change to a test file other than tests/surface/test-audit.test.ts, a change to tests/infra/card-family.ts or scripts/move-check.ts]
non_goals:
  - "the list of prose pins (issue 516, items 2 and 3): later cards, a candidate finder and then one card per file group"
  - "removing or changing any test that pins prose: each needs an owner-approved row first"
  - "the top-level `commit` of `docs/reliability/test-audit.json`: it records the search of T1-TEST-AUDIT-LIST, and this card adds no row"
  - "`specs/test-time.md` R4, which lists the classes of T1-TEST-AUDIT-LIST: a merged spec record"
  - "a check that refuses new prose pins: the issue does not ask for one"
  - "a test that pins the new doc text: the repository adds no new prose pin (cards T0-CARD-CAP-150, T0-CARD-SIZE-150); the reviewer checks it"
hygiene: "Issue 516, owner decision of 2026-11-27. R2 follows from the issue: under the rule of main, a row with `coveredBy` `none` can only propose `update`, so a prose pin would still have no route to removal. Prototype on a scratch worktree detached at 3f5b4f13, then moved to 817a0511, `git diff --numstat` with the fragment: test file 15 added 4 deleted, md 17 and 2, fragment 1: 39 lines; budget 48 adds 23%. Mutants of the predicate and schema, each killed: `prose-pin` removed from the enum, the class exception removed, the exception applied to every class, the exception keyed on `removed-path`. Codex gpt-6-astra round 1: NOT YET; the prose-file set and the doc check were not in the contract, and the mixed-test rule did not keep doc checks and program-read checks; both fixed (R4 to R6). Round 2: AGREE. Optional fixes taken: the doc requirement split into R3 to R8, and the instruction files excluded for this audit, since `.claude/skills/verify-*/` is not installed (CLAUDE.md, Conventions)."
---

# T0-PROSE-PIN-CLASS

Issue: 516 (part 1; the rows come in later cards)

## Deliverable
The test audit accepts rows of class `prose-pin`, and `docs/reliability/test-audit.md` defines the class and the rule for mixed tests.

## Context
Many tests only check that docs, the changelog or a card carry the text a merged card added. Examples are `T1-REVIEW-BENCH-2 acceptance 15` and `T0-HOOK-LAZY-2 acceptance 5`. The audit allows four classes, and none fits these tests. The owner decision of 2026-11-19 requires an approved audit row before any test changes. On 2026-11-27 the owner approved a `prose-pin` class.

A row with `covered by` `none` may propose only `update` on main. For a prose pin no other test covers the text: the reviewer checks doc text against the diff. So a `prose-pin` row may propose `remove` with `covered by` `none`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 pass; item 3 holds on review.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on main 3f5b4f13, `node --test --test-name-pattern T0-PROSE-PIN-CLASS tests/surface/test-audit.test.ts` | exit 1; tests 1, pass 0, fail 1; `expected: true, actual: false` (the schema refuses `prose-pin`) |
| Same file, with the prototype change | exit 0; tests 4, pass 4 |
| Mutants of the change (hygiene) | 4 of 4 killed |
| Prototype on 817a0511, the DoD command with this card in place | exit 0; check:tree tests 460, pass 460; DoD tests 8, pass 8; `_local/issue-cards-2026-12-11c/516/dod-516.txt` |
| Prototype on 817a0511, `cards validate --worktree --card T0-PROSE-PIN-CLASS` | exit 0; `"ok": true`, no blocking finding; one warn `[CARD-TIER] tier=S` |
| Prototype diff | `_local/issue-cards-2026-12-11c/516/proto-516.diff` (39 lines) |
| Codex gpt-6-astra | round 1 NOT YET, two required changes (`answer-1.txt`); round 2 AGREE, no required or optional change (`answer-2.txt`) |

## PR summary
### What
The test audit accepts rows of the class `prose-pin`. `docs/reliability/test-audit.md` defines the class, the prose files and the rule for mixed tests.

### Why / Intent
Part of #516 (part 1; later cards add the rows). Many tests only check that docs, the changelog or a card hold a fixed text. The owner approved a `prose-pin` class on 2026-11-27.

### How / Behaviour
The row schema in `tests/surface/test-audit.test.ts` accepts `prose-pin`. One predicate refuses a row with `covered by` `none` and action `remove`, unless its class is `prose-pin`. The row check and acceptance 2 both use it.

### System impact
No `src/` code changes. The JSON rows and the rendered table stay as on main.
CLI/API/state compatibility: Not applicable: no command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: no runtime code changes.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: no code changes.
Untrusted input: Not applicable: the audit test reads repository files only.
Secrets and personal data: Not applicable: the files hold test code and doc text only.
Dependency changes: Not applicable: no package changes.

### Tests and review
New test "T0-PROSE-PIN-CLASS acceptance 1" failed on main and passes with the change. The reviewer checks the doc text against the diff.
Failure cases: Four mutants of the schema and the predicate each fail a test (Attempt evidence, Guard sweep).
Evidence and verification limits: The DoD and `npm run check:tree` passed in the card worktree on Windows. CI runs the full suite and the build.

### Risk
Low. Only an audit test and its doc change.
Failure and detection: A wrong class rule fails the audit test, or shows in the diff.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T0-PROSE-PIN-CLASS, goal g-20261210191836-7b59c1, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the section Prose pins. The fragment `changelog.d/T0-PROSE-PIN-CLASS.md` records the change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| RED | `node --test --test-name-pattern T0-PROSE-PIN-CLASS tests/surface/test-audit.test.ts` at 9c6cc844 (test only) | Exit 1; tests 1, fail 1; `expected: true, actual: false`: the schema refuses `prose-pin`. |
| 1 | "T0-PROSE-PIN-CLASS acceptance 1" | Pass. |
| 2 | "T1-TEST-AUDIT-LIST-2 acceptance 2: no row proposes remove without a covering test unless its class is prose-pin" | Pass; it filters the repository rows with `removeWithoutCover`, the predicate of `rowProblems`. |
| 3 | Reviewer-verified against the diff | `docs/reliability/test-audit.md`: opening paragraph, section Prose pins, Rows by class. `docs/reliability/test-audit.json` and the table have no diff. |
| 4 | `tests/surface/changelog-fragments.test.ts` | Pass; the fragment is one line. |
| 5 | `npm run typecheck`; `npm run check:tree` | Exit 0; check:tree tests 460, pass 460, fail 0. |
| DoD | `npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts` | Exit 0; DoD tests 8, pass 8, fail 0. |
| Size | `git diff --numstat origin/main` outside this card file | 33 added, 6 deleted: 39 lines; budget 48. |
| Guard sweep | M1: `prose-pin` removed from the class enum | acceptance 1 fails. |
| Guard sweep | M2: the class exception removed from `removeWithoutCover` | acceptance 1 fails. |
| Guard sweep | M3: the exception applied to every class | acceptance 1 and T1-TEST-AUDIT-LIST-2 acceptance 2 fail. |
| Guard sweep | M4: the exception keyed on `removed-path` | acceptance 1 fails. |
