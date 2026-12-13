---
id: T0-LESSON-DEFAULT-NONE
title: "T0-LESSON-DEFAULT-NONE: the lesson closure step records no lesson by default, and --all closes it"
status: merged
branch: T0-LESSON-DEFAULT-NONE
allow_paths:
  - src/loop/card-closure.ts
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/surface/lessons.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/scenarios/lesson-dup.test.ts
  - tests/scenarios/followup-issue.test.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-LESSON-DEFAULT-NONE.md
  - specs/tasks/T0-LESSON-DEFAULT-NONE.md
dod_command: npm run typecheck && node --test tests/surface/lessons.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `markClosure` records the `lessons` step with both `lessonText` and `skipped` undefined, it shall record the step as done, leave `docs/LESSONS.md` unchanged or absent, and journal `lessonNone: true` in the closure `EVIDENCE_RETAINED` data. An explicitly supplied empty or whitespace-only value is not an omitted disposition.
  - R2. WHEN `aidlc card close <card> --all` runs, it shall request the `lessons` step together with the other six steps; `--lesson` or `--skip-lesson` given in the same call shall keep their current behaviour.
  - R3. Explicit `--lesson` and `--skip-lesson` shall retain their existing behaviour with and without `--all`: valid lesson text is recorded, a nonblank skip reason is recorded without writing the lessons file, malformed or blank lesson text and blank skip reasons are refused, and supplying both flags is refused. Refused input shall not record the lesson step or append a lesson.
  - R4. "The lesson hint of the `close` directive shall read: \"Default to no lesson: `aidlc card close <card> --all` records the lesson step without a lesson or skip explanation. Add `--lesson \"<NEVER|ALWAYS|NOTE> <rule> (source: <ref>)\"` to that call only when a concrete review finding or incident yields a reusable rule missing from current guidance; the command appends the line to docs/LESSONS.md itself (do not write it by hand). `--skip-lesson \"<why>\"` remains available for an explicit skip reason. Keep batch-specific observations in execution evidence. A lesson that supersedes or replaces an earlier line is followed, in the closure commit, by `aidlc lessons retire --line <old> --by <new> --reason \"<why>\"` run in the main checkout.\" Substitute the card id for `<card>`."
  - R5. The `--all`, `--lesson` and `--skip-lesson` option descriptions in `src/cli/main.ts`, the T0 bugfix example in `docs/OPERATIONS.md`, and the closure-predicate text of `docs/ARCHITECTURE.md` shall describe the default no-lesson disposition and the explicit lesson and skip options. The example shall show an optional lesson on the same `--all` call and explain that the next `card next` selects DONE when all predicates hold. The `markClosure` comment shall describe the three dispositions. The raw-patch refusal in `src/loop/controller.ts` shall identify `--all`, `--lesson` and `--skip-lesson` as ways to record the lesson step.
  - R6. `changelog.d/T0-LESSON-DEFAULT-NONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Replace the CLI test that asserts `--all` leaves lessons open. On separate fresh fixtures, verify that `--all` records `lessons: true` without creating `docs/LESSONS.md`; `--all --lesson "<valid text>"` appends exactly one valid line; and `--all --skip-lesson "<reason>"` records the step without creating the file. After each successful close, `card next` returns `done`. The default-no-lesson assertion fails on unchanged main. [R1] [R2] [dod arm 2]
  - 2. In the existing standalone skip test, replace its setup `--all` call with `--metadata --doc-sync --findings --evidence --cleanup --followups`, leaving only lessons open. Preserve the malformed-text refusal, standalone skip and final DONE assertions. Cover blank lesson text, blank skip reasons and both flags together, with and without `--all`, asserting refusal, an unrecorded lesson step and no lessons-file write. [R3] [dod arm 2]
  - 3. In `tests/scenarios/t0-flow.test.ts`, the `assert.throws` that the lesson step needs a disposition becomes an assertion that `{ lessons: true }` alone records the step and journals `lessonNone: true`, run on a copy of the fixture state before the later lesson assertions; the frozen-format refusal stays. On unchanged main it fails. [R1] [R3] [dod arm 2]
  - 4. Set `LESSON_HINT` in `tests/scenarios/lesson-dup.test.ts` to the R4 text. Preserve its duplicate-prevention and documentation assertions, and preserve the existing standalone lesson, format, retry, date-rollover, ownership and terminal-goal assertions in the DoD files. Permit the setup and assertion changes specified by acceptance items 1-3. [R3] [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff: the hint meets R4, including the execution-evidence sentence; the option descriptions, both docs, `markClosure` comment and raw-patch refusal meet R5; the fragment meets R6. The card explicitly supersedes T1-LOOP-LESSONS R6's mandatory lesson-or-skip disposition and exclusion of lessons from `--all`. [R4] [R5] [R6]
  - 6. Two assertions of earlier cards pin the old `--all` result and change with R2. In `tests/scenarios/followup-issue.test.ts` (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 10, CLI), the expected `lessons` of each flag becomes `others`, so `--all` expects `true`. In `tests/scenarios/worktree-reclaim.test.ts` (T0-WORKTREE-RECLAIM-2 acceptance 8), the expected `lessons` becomes `true`. No other line of either file changes. On unchanged main each file passes; with the R2 change and without this edit each fails at that assertion. [R2]
depends_on: []
budget: 95
size_exception: "Owner, 2026-12-13 in session 462b5ede: acceptance 1 to 3 and R5 need 86 lines, and acceptance 6 adds two changed assertions; budget 95."
tdd: true
diagnosis:
  root_cause: "`recordClosure` (`src/loop/card-closure.ts:257`) throws when the lessons step has no disposition, and `--all` (`src/cli/main.ts`, card close) requests the lessons step only when `--lesson` or `--skip-lesson` is given. So every card close ends with a lesson line or a written skip reason. In the 14 days to 2026-12-11, 197 commits touched `docs/LESSONS.md`; it holds 471 lines and 208,856 bytes, and recent lines record steps of one card family (T1-TEXT-CLASSIFY)."
  same_class: "The follow-up step already has a no-issue path (`--skip-followups`), but `--all` runs its lookup. No other closure step requires a written reason."
sweep: "Main ba887be3. This card supersedes T1-LOOP-LESSONS R6's mandatory lesson-or-skip disposition and exclusion of lessons from --all. The affected assertions are in tests/surface/lessons.test.ts:210-238, tests/scenarios/t0-flow.test.ts:100-101 and tests/scenarios/lesson-dup.test.ts:18. Update the close hint, markClosure comment, CLI help, controller raw-patch diagnostic, OPERATIONS example and ARCHITECTURE closure description. README.md's explicit skip example remains valid. templates/docs/LESSONS.md already limits lessons to new reusable rules; installed and template aidlc-loop/card-loop.md defer lessons to repository policy. No production reader of lessonSkipped was found. readLessons and lessons retire remain unchanged."
non_goals:
  - "a size bound on docs/LESSONS.md, a novelty check of finding classes, or automatic folding of lessons (rejected in the design review of 2026-12-12)"
  - "retiring or consolidating existing lesson lines: a separate owner-requested task with `aidlc lessons retire`"
  - "removing closure commits on main (P1 of the design review: follow-up issue)"
  - "changing what `readLessons` puts into directives"
hygiene: "From the design review of 2026-12-12 (owner request; Claude Opus 5.5 and Codex gpt-6-astra agreed in round 2, _local/factory-review-consensus/). Lessons checked (docs/LESSONS.md, 2026-12-12). Owner amendment of 2026-12-13 (session 462b5ede): the lane found two assertions outside allow_paths that pin the old --all result (followup-issue.test.ts:687, worktree-reclaim.test.ts:674); acceptance 6 adds both files to allow_paths and the DoD, and the budget is 95 under a size exception."
---

# T0-LESSON-DEFAULT-NONE

## Deliverable
`aidlc card close <card> --all` closes the lesson step with no lesson. A session adds `--lesson` to that call only when a review finding or an incident gives a reusable rule.

## Context
The design review of 2026-12-12 found that the required lesson disposition makes one lesson line per card. Many lines record batch-specific steps. The owner's agent-text audit then plans claim rows for each lesson line. The lesson stays available; only the default changes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/lessons.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 pass and fail on unchanged main; item 2 passes.

## Attempt evidence
Base b69f201c. The cited lines still hold: `recordClosure` throws at `src/loop/card-closure.ts:257`; the CLI tests start at `tests/surface/lessons.test.ts:210` and 229; the disposition throw is at `tests/scenarios/t0-flow.test.ts:101`; `LESSON_HINT` is at `tests/scenarios/lesson-dup.test.ts:18`. The sweep cited main ba887be3; the statements hold on b69f201c.

RED commit 3a8f0110: acceptance 1 failed on `--all records the lesson step` (lessons false), acceptance 3 failed on the old throw `the lessons closure step needs --lesson`, and lesson-dup acceptance 3 failed on the old hint. Acceptance 2 passed on main, as the card expects.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/lessons.test.ts` T0-LESSON-DEFAULT-NONE acceptance 1: three fresh fixtures for `--all`, `--all --lesson`, `--all --skip-lesson` | pass; failed on main |
| 2 | `tests/surface/lessons.test.ts` standalone skip test: six-flag setup, malformed text, blank text, blank reason, both flags, each with and without `--all` | pass |
| 3 | `tests/scenarios/t0-flow.test.ts` Q1 flow: `{ lessons: true }` on a copy of the state records the step and journals `lessonNone: true` | pass; failed on main |
| 4 | `tests/scenarios/lesson-dup.test.ts` acceptance 3 with the R4 `LESSON_HINT`; other assertions unchanged | pass |
| 5 | Diff: hint, option texts, both docs, `markClosure` comment, raw-patch refusal, fragment | for R3 |
| 6 | `tests/scenarios/followup-issue.test.ts:687` expects `lessons: others`; `tests/scenarios/worktree-reclaim.test.ts:674` expects `lessons: true`; one line each | pass; each failed at that line with the R2 change and the old value |

Guard sweep: each mutant ran `lessons.test.ts` and `t0-flow.test.ts` in its own `git archive` copy of 06a7e658; the worktree was never mutated.
- G1, both flags `lessonText !== undefined && skipped !== undefined`, loosened to truthy `lessonText && skipped`: failed acceptance 2 on `--lesson  --skip-lesson no rule is refused`.
- G2, no disposition `lessonText === undefined && skipped === undefined`, loosened to `!lessonText && !skipped`: failed acceptance 2 on `--lesson  is refused`.
- G3, the same guard loosened to `lessonText === undefined`: failed acceptance 2 on `--skip-lesson  is refused`, and t0-flow `WAIT resumes` on its journaled skip reason.
- G4, `o.all ||` removed from the CLI lesson request: failed acceptance 1 on `--all  records the lesson step`.

Acceptance 6 (revision 1, after merging main 9f663fc3): with the R2 change and the old values, `followup-issue.test.ts` failed at line 687 and `worktree-reclaim.test.ts` failed at line 674, each on `lessons: true` against `false` (127 pass, 2 fail). With the edit both files pass.

Budget: the diff outside this card file is 90 added plus deleted lines against the budget of 95. Acceptance 1-3, 6 and R5 mandate the lines: the replaced CLI test, the refusal matrix, the state copy in t0-flow, two pinned assertions and six doc and help texts.

## PR summary

### What
`aidlc card close <card> --all` now records the lesson step with no lesson. Before, `--all` left the step open until `--lesson` or `--skip-lesson` ran. Now the next `aidlc card next` returns `done` after `--all` alone.

### Why / Intent
The required disposition gave one lesson line or one skip reason for each card, and many lines record batch-specific steps. The design review of 2026-12-12 chose a default of no lesson. A size cap or a novelty check on docs/LESSONS.md was not taken; the card lists them as non-goals.

### How / Behaviour
`recordClosure` in `src/loop/card-closure.ts` records the step with no lesson when neither text nor reason is given, and journals `lessonNone: true`. Given text or a reason keeps the old path, and both flags or a blank value are refused. The CLI in `src/cli/main.ts` requests the lesson step for `--all`. Read order: `src/loop/card-closure.ts`, `src/cli/main.ts`, `src/loop/controller.ts`, then the tests and docs.

### System impact
CLI/API/state compatibility: `--all` now also records `closure.lessons`; `--lesson` and `--skip-lesson` keep their effect. `--lesson ""` with a nonblank `--skip-lesson` is now refused as two flags. Stored runs and older journal records do not change.
Performance and resource lifetime: No new process, file or lock. A close with no lesson reads and writes no lessons file.
Concurrency and locking: Not applicable: the step uses the existing card-run and card-lease locks unchanged.

### Security
Permissions and trust boundaries: Not applicable: no new command, path or permission.
Untrusted input: The lesson text and skip reason are validated as before; blank values are refused.
Secrets and personal data: Not applicable: no new data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/lessons.test.ts` closes three fresh fixtures with `--all`, `--all --lesson` and `--all --skip-lesson`, and checks refusals with and without `--all`. `tests/scenarios/t0-flow.test.ts` checks `{ lessons: true }` alone on a copy of the state. `tests/scenarios/lesson-dup.test.ts` pins the new hint. Two older assertions in `followup-issue.test.ts` and `worktree-reclaim.test.ts` now expect `--all` to record the lesson step.
Failure cases: Blank lesson text, a blank skip reason and both flags together are refused, record no step and write no file.
Evidence and verification limits: The DoD ran in the card worktree on Windows and exited 0. CI runs the full suite and the build.

### Risk
Low: the change removes a required step and keeps the explicit options.
Failure and detection: A wrong default shows as a `close` directive that lists `lessons` after `--all`, or as `done` without a wanted lesson line.
Rollback and state recovery: Revert the commit. Runs closed with no lesson keep `closure.lessons: true` and need no repair.

### Ownership
Card T0-LESSON-DEFAULT-NONE, run by its own goal. It supersedes the mandatory disposition of T1-LOOP-LESSONS R6.

### Docs
`docs/OPERATIONS.md` T0 bugfix example, `docs/ARCHITECTURE.md` closure predicates, and `changelog.d/T0-LESSON-DEFAULT-NONE.md`.
