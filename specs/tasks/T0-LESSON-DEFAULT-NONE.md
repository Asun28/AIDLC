---
id: T0-LESSON-DEFAULT-NONE
title: "T0-LESSON-DEFAULT-NONE: the lesson closure step records no lesson by default, and --all closes it"
status: todo
branch: T0-LESSON-DEFAULT-NONE
allow_paths:
  - src/loop/card-closure.ts
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/surface/lessons.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/scenarios/lesson-dup.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-LESSON-DEFAULT-NONE.md
  - specs/tasks/T0-LESSON-DEFAULT-NONE.md
dod_command: npm run typecheck && node --test tests/surface/lessons.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/lesson-dup.test.ts tests/surface/changelog-fragments.test.ts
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
depends_on: []
budget: 45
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
hygiene: "From the design review of 2026-12-12 (owner request; Claude Opus 5.5 and Codex gpt-6-astra agreed in round 2, _local/factory-review-consensus/). Lessons checked (docs/LESSONS.md, 2026-12-12)."
---

# T0-LESSON-DEFAULT-NONE

## Deliverable
`aidlc card close <card> --all` closes the lesson step with no lesson. A session adds `--lesson` to that call only when a review finding or an incident gives a reusable rule.

## Context
The design review of 2026-12-12 found that the required lesson disposition makes one lesson line per card. Many lines record batch-specific steps. The owner's agent-text audit then plans claim rows for each lesson line. The lesson stays available; only the default changes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/lessons.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/lesson-dup.test.ts tests/surface/changelog-fragments.test.ts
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

Guard sweep (each loosened form run against the DoD test files, then restored):
