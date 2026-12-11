---
id: T0-GATE-LINE-SHIP
title: "The GitHub ship path prints its check-run and step payloads through the core printers of `src/core/ci-policy.ts`, with the same bytes; its own JSON escape chains go"
status: merged
branch: T0-GATE-LINE-SHIP
worktree: D:\wt\AIDLC\T0-GATE-LINE-SHIP
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - tests/surface/gate-line-once.test.ts
  - changelog.d/T0-GATE-LINE-SHIP.md
  - specs/tasks/T0-GATE-LINE-SHIP.md
dod_command: npm run typecheck && node --test tests/surface/gate-line-once.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/core/ci-policy.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same check runs, job records and `mergeBy`, the GitHub ship path shall print each `[CI-GATE-RED]`, `[CI-GATE-TIMEOUT]`, `[CI-GATE-WAIT]` and `[CI-GATE-STEP]` line with the bytes that it prints on the base.
  - R2. Under `src/delivery/`, no `.ts` file shall hold a string literal whose value is the six characters `\u2028`.
  - R3. `src/delivery/github-ship.ts` shall print check-run payloads through `gateChecksPayload` and step payloads through `gateStepPayload`.
  - R4. `changelog.d/T0-GATE-LINE-SHIP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, new test `T0-GATE-LINE-SHIP acceptance 1`, after `T0-CI-RERUN-STRUCTURED acceptance 2` (:474) and built on its `logged` helper. A red Actions job whose check name and failed step name hold `[`, `%`, U+2028 and `/` prints exact `[CI-GATE-RED]` and `[CI-GATE-STEP]` lines. The test passes on the base. [R1] [dod arm 2]
  - 2. `tests/surface/gate-line-once.test.ts`, new test `T0-GATE-LINE-SHIP acceptance 2`. A syntax-tree reader over every `.ts` file under `src/delivery/` returns `[]`. [R2] [dod arm 2]
  - 3. Same file, new test `T0-GATE-LINE-SHIP acceptance 3`. The reader finds the value in single quotes, double quotes and a template literal with no substitution. It finds none in a regular expression literal, a longer string or a template with a substitution. [R2] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed. `github-ship.test.ts` pins the wait and timeout bytes with `status` (:1968, :1974, :2074), the `mergeBy` timeout (:2101) and encoded step names (:489). [R1] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R4] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of items 1 to 3 on the base. Item 2 fails; items 1 and 3 pass. [R1] [R2]
  - 7. Reviewer-verified against the diff. `checksJson` and the two replace chains leave. `gateStepLine` keeps its first-failed-step choice and its empty-name default. The four check-payload call sites and the step line print through the core printers. [R1] [R3]
depends_on: [T0-GATE-LINE-CORE]
budget: 90
tdd: true
sweep: "Main ebb3326c, read as T0-GATE-LINE-CORE leaves it. `src/delivery/github-ship.ts` prints at `:241-244` (`gateStepLine`, called at `:818`) and `:247-252` (`checksJson`, called at `:540` red, `:543` mergeBy timeout, `:544` timeout, `:545` wait). The six-character literals under `src/delivery/` are `github-ship.ts:244` and `:249`; `web.ts:331` and `web-devtools.ts:24` hold longer class strings. Core imports go beside `:21-22`."
forbid: [network, credentials]
non_goals:
  - "the other `encodeUntrusted` calls of the ship path, for log lines, git lines and failure text"
  - "a change to the printed bytes, the sentinels, the poll loop or the step choice"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Reader fixture per literal form (T0-CONVENTION-CHECKS). U+2028 is a `\\u` escape whose value the test asserts (T1-OUTCOME-HISTORY). TEMP and TMP in a lane directory outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). No verify-card-run-writes file changes. Overlap: T0-SHIP-READ-TIMEOUTS lists `github-ship.ts` and its test; T1-SHIP-PUBLISH and T1-SHIP-SCAN list `github-ship.ts`. Issue 551, audit index 532; second card of two."
---

# T0-GATE-LINE-SHIP

From issue 551 (audit index 532). Second card of two, after T0-GATE-LINE-CORE.

## Deliverable
The GitHub ship path prints its gate payloads through the core printers, with the same bytes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/gate-line-once.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/core/ci-policy.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 2 fails on the base and passes after; every other test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/delivery/github-ship.ts` | 22 |
| `tests/infra/github-ship.test.ts` | 20 |
| `tests/surface/gate-line-once.test.ts` | 35 |
| Changelog fragment | 1 |
| Margin | 12 |
