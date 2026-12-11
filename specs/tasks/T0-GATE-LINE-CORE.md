---
id: T0-GATE-LINE-CORE
title: "The gate-line name encoder and the two gate payload printers live in `src/core/ci-policy.ts`; the gate reader checks payloads against them, and `src/delivery/ship.ts` re-exports `encodeUntrusted`"
status: merged
branch: T0-GATE-LINE-CORE
worktree: D:\wt\AIDLC\T0-GATE-LINE-CORE
allow_paths:
  - src/core/ci-policy.ts
  - src/delivery/ship.ts
  - tests/core/ci-policy.test.ts
  - tests/surface/gate-line-once.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - tests/surface/public-surface.txt
  - changelog.d/T0-GATE-LINE-CORE.md
  - specs/tasks/T0-GATE-LINE-CORE.md
dod_command: npm run typecheck && node --test tests/core/ci-policy.test.ts tests/surface/gate-line-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/ci-policy.ts` shall export `encodeUntrusted(text)`, which writes each `%` as `%25`, each `[` as `%5B` and each `]` as `%5D`, and keeps every other character.
  - R2. `src/core/ci-policy.ts` shall export `gateChecksPayload(runs)`, which returns the JSON array of each run's encoded `name`, its `conclusion` or null, and its `status` when set and not `completed`, with U+2028, U+2029 and `/` escaped.
  - R3. `src/core/ci-policy.ts` shall export `gateStepPayload(check, job, step)`, which returns the JSON of the encoded `check`, `job` and `step` (its `number`, encoded `name` and `conclusion`, or null), with U+2028, U+2029 and `/` escaped.
  - R4. For non-blank names, a job id of digits with no leading zero and a failed step whose number is a positive safe integer, `classifyCiFailure` shall read the red and step lines of the core printers as printed, names decoded.
  - R5. For every input, `classifyCiFailure` shall return the classification that it returns on the base.
  - R6. Under `src/`, the only `.ts` file whose text holds `%5B` shall be `src/core/ci-policy.ts`.
  - R7. `src/delivery/ship.ts` shall export the `encodeUntrusted` of `src/core/ci-policy.ts`.
  - R8. `changelog.d/T0-GATE-LINE-CORE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/ci-policy.test.ts`, new test `T0-GATE-LINE-CORE acceptance 1`, through `import * as ci`. It pins the exact output of the three functions for names with `[`, `]`, `%`, U+2028, U+2029 and `/`. The runs cover a null conclusion, status `in_progress` (printed) and `completed` (left out); the steps cover a record and null. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, new test `T0-GATE-LINE-CORE acceptance 2`. A red scan check line and its step line from the core printers, with those names and the step on `scanSetupSteps`, classify as `unknown`; the last evidence item names the decoded check and step. [R4] [dod arm 2]
  - 3. Same file, new test `T0-GATE-LINE-CORE acceptance 3`, written as literal lines. A red scan check whose step line has an empty step name, with `scanSetupSteps` `['']`, stays `security`; so does one whose step number is `9007199254740992`. The test passes on the base. The existing refusal rows of `ci-policy.test.ts:531-543` (step number `0` and `3.5`, extra or repeated keys, key order, spacing) stay unchanged. [R5] [dod arm 2]
  - 4. `tests/surface/gate-line-once.test.ts`, new, test `T0-GATE-LINE-CORE acceptance 4`. The `.ts` files under `src/` whose text holds `%5B` are `['src/core/ci-policy.ts']`. `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the file. [R6] [dod arm 1] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed. [R5] [R7] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `gateChecksPayload` and `gateStepPayload`; `encodeUntrusted` stays one name) and `tests/surface/layers.test.ts`. [R7] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R2] [R3] [R4] [R6]
  - 9. Reviewer-verified against the diff. `encodeCheckName` and `printedPayload` leave. `isPrintedRed` and `isPrintedStep` compare against the printers and keep every check they make on the base. The `ship.ts` encoder body leaves, and its `failureText` comment no longer spells `%5B`. `github-ship.ts` does not change. [R5] [R7]
depends_on: []
budget: 130
tdd: true
sweep: "Main ebb3326c. The encoder is at `src/delivery/ship.ts:125-127` and `src/core/ci-policy.ts:172-175` (`:172` names the copy). The reader prints at `ci-policy.ts:184` (`printedPayload`) and compares at `:202-211` (`isPrintedRed`) and `:221-232` (`isPrintedStep`); `isPrintedName` (`:178`) refuses a blank name. The writer, `src/delivery/github-ship.ts:241-252`, is card T0-GATE-LINE-SHIP. `%5B` also occurs at `ci-policy.ts:52`, `:177` and the comment `ship.ts:233`; the decoder `ship.ts:240` holds no `%5B`. `src/index.ts:14` and `:37` re-export both modules; one binding through two `export *` paths is one name (tsc checked on a scratch copy). Core may not import delivery (`tests/surface/layers.test.ts`)."
forbid: [network, credentials]
non_goals:
  - "changing `src/delivery/github-ship.ts`: card T0-GATE-LINE-SHIP"
  - "the one-pass decoder of `failureText` (`src/delivery/ship.ts:240`), upper case only, while core `decodeCheckName` also reads lower case; one shared decoder would change one of them"
  - "accepting any payload the base reader refuses, such as a blank name or a step number `0` or `3.5`, or any change to the printed bytes, sentinels or payload keys"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Names with U+2028 or U+2029 are `\\u` escapes whose values the test asserts (T1-OUTCOME-HISTORY). Namespace import. Complete RED TAP, TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). Item 4 reads text. The base DoD test files took 9 s; time the whole DoD before card attempt. No verify-card-run-writes file changes. Overlap: T1-SHIP-PUBLISH lists `src/delivery/ship.ts`. Issue 551, audit index 532; first card of two."
---

# T0-GATE-LINE-CORE

From issue 551 (audit index 532). First card of two; T0-GATE-LINE-SHIP routes the GitHub ship path through the printers.

## Deliverable
The gate-line encoder and payload printers live in `src/core/ci-policy.ts`, and the gate reader compares each payload against them.

## Design
Delivery imports core, never the reverse. `gateChecksPayload` takes the parameter type of `checksJson`; `gateStepPayload` takes the step `gateStepLine` chooses. Neither adds the space after the sentinel. The reader keeps its own checks and then prints the decoded values again.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/ci-policy.test.ts tests/surface/gate-line-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; every other test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/ci-policy.ts` | 40 |
| `src/delivery/ship.ts` | 12 |
| `tests/core/ci-policy.test.ts` | 50 |
| `tests/surface/gate-line-once.test.ts` | 15 |
| `package.json`, `tests/surface/check-tree.test.ts` | 3 |
| `tests/surface/public-surface.txt` | 2 |
| Changelog fragment | 1 |
| Margin | 7 |
