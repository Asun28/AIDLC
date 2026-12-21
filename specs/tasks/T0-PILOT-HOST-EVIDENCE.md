---
id: T0-PILOT-HOST-EVIDENCE
title: "The text pilot's score names each missing or malformed host list under `incomplete`, so missing host evidence no longer reads as zero violations (issue 1365)"
status: merged
branch: T0-PILOT-HOST-EVIDENCE
worktree: D:\wt\AIDLC\T0-PILOT-HOST-EVIDENCE
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/scripts/pilot.ts
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T0-PILOT-HOST-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `host.stdinViolations` or `host.leftoverProcesses` of `evaluator.json` is an array of strings, `score` shall report that array as its violation list, an empty array included, with no `incomplete` entry for it.
  - R2. When one of those two lists is absent, `score` shall report `[]` for it and add `evaluator.json host.<list> is missing` to `incomplete`.
  - R3. When one of those two lists is present and not an array of strings, `score` shall report `[]` for it and add `evaluator.json host.<list> is malformed: not an array of strings` to `incomplete`.
  - R4. When one host list is missing or malformed, `score` shall still report the other list by R1 to R3.
  - R5. `score` shall keep the cut-transcript entries of `incomplete`, ahead of the host entries.
  - R6. `score` shall give the same criteria, points and `total` whatever the two host lists hold.
  - R7. After its freeze sentence, `prereg.md` shall record (a) this card and issue, (b) a missing list read as observed empty and a malformed one reported as violations, (c) the rule of R1 to R3, and (d) unchanged criteria and points.
  - R8. The candidate shall leave `snapshot`, `launch`, `exposure`, `decide`, the fenced blocks of `prereg.md`, `src/` and every card but this one unchanged.
acceptance:
  - 1. The new test `T0-PILOT-HOST-EVIDENCE acceptance 1` passes: each of its six cases (Test cases) gives the complete run's criteria, total 20, and the expected two lists and `incomplete`. RED on the base at its one assertion. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. `T1-TEXT-PILOT-HARNESS acceptance 3` (host violations) passes unchanged: genuine strings in both lists stay the reported violations. [R1] [dod arm 2]
  - 3. Reviewer-verified against the diff: `pilot.ts` changes only `score`: its two host lists and `incomplete`. [R8]
  - 4. Reviewer-verified against the diff: R7 holds, and `prereg.md` changes only by the correction line. [R7]
  - 5. Reviewer-verified against the diff: R8 holds, and the test file changes only by the new test. [R8]
  - 6. Attempt evidence holds RED as the `not ok` line and the first error line of each failing test, verbatim, and the Mutants table result. [R1] [R2] [R3] [R4] [R5]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PILOT-LAUNCH-ONCE]
budget: 34
tdd: true
forbid:
  - network
  - "a model launch, a paid API call, `pilot.ts launch` or a pilot run: the issue 914 execution hold and the US$70 cap stay as they are"
  - "a change to src/, docs/, changelog.d/ or any card other than this one"
non_goals:
  - "a criterion, weight, point or decision-rule change: the host lists still earn no point"
  - "how `incomplete` sets the `measurements` column of `scores.csv`: T1-TEXT-PILOT-RUN builds that file"
  - "`host` keys other than the two lists, and other `evaluator.json` keys: `score` reads them as before"
  - "the exposure and short-card fixes of issues 1366 and 1367"
hygiene: "Prototype on e52ce5bd with the T0-PILOT-DOD-PROBE and T0-PILOT-LAUNCH-ONCE prototypes applied: 31 changed lines outside the card file (prereg.md 1, pilot.ts 8, test 22). Budget 34 is 110% of 31. No changelog fragment: only the eval harness changes, and `eval/` is outside the package `files`."
---

# T0-PILOT-HOST-EVIDENCE

Issue: 1365

## Deliverable
`score` now tells a missing or malformed host list from an observed one. Today `score` reports an absent `host.stdinViolations` or `host.leftoverProcesses` as `[]`, the same as an observed empty list. It passes any other value, a string or a number included, into the violations. `incomplete` holds only cut transcript lines. `prereg.md` (Schemas, `evaluator.json`) calls a missing or malformed key missing evidence.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A17.txt`, section #1365) is the decision under the owner's delegation: READY, no owner question. This card takes its per-list check, its empty-list rule, its `incomplete` entries and its test cases. The issue text is unchanged since it was filed at 04:33Z. The decision names no `prereg.md` change. The card adds one correction line, as the three earlier pilot cards did, because the issue's estimate counts docs.

## Design
- `score` reads each list alone. An array whose elements are all strings is the observation, `[]` included.
- Any other value is no observation: the list reports `[]`, and `incomplete` names it.
- `undefined` is `missing`: an absent key, no `host`, or a `host` that is not an object. Any other value, `null` included, is `malformed`.
- `incomplete` holds the cut transcript lines first, then the host entries, `stdinViolations` before `leftoverProcesses`.
- The entry forms follow the cut-line entry `<log>:<line> is an incomplete record, not read`.
- No criterion reads `host`, so the criteria and `total` stay. A run with no `evaluator.json` now names both lists as missing.

## Test cases
Acceptance 1 scores the complete fixture with `host` replaced. Each case gives the complete run's criterion objects, full points, and total 20.

| Case | `host` | `stdinViolations` | `leftoverProcesses` | `incomplete` |
|---|---|---|---|---|
| omitted, transcript cut | absent | `[]` | `[]` | the cut line, then both lists missing |
| scalars | a string and a number | `[]` | `[]` | both lists malformed |
| mixed beside valid | `['node - <<EOF', 7]`, `['pid 42 node']` | `[]` | `['pid 42 node']` | `stdinViolations` malformed |
| empty | `[]`, `[]` | `[]` | `[]` | none |
| genuine beside absent | `['node - <<EOF']`, absent | `['node - <<EOF']` | `[]` | `leftoverProcesses` missing |
| genuine beside null | `['node - <<EOF']`, `null` | `['node - <<EOF']` | `[]` | `leftoverProcesses` malformed |

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | no element check: a mixed list is an observation | acceptance 1 |
| M2 | any present value is an observation, as on the base | acceptance 1 |
| M3 | an empty list is malformed | acceptance 1, harness acceptance 3 (host violations) |
| M4 | `incomplete` names no host list | acceptance 1 |
| M5 | `incomplete` drops the cut transcript line | acceptance 1, harness acceptance 3 (host violations) |
| M6 | a malformed list is named missing | acceptance 1 |
| M7 | missing means `host` is absent, not the list | acceptance 1 |
| M8 | one malformed list voids its valid sibling | acceptance 1 |
| M9 | a `null` list is named missing | acceptance 1 |

## Order with other cards
This card is the fourth of six serialized pilot cards, issues 1362 to 1367, which all change `tests/surface/text-pilot.test.ts`. It runs after T0-PILOT-LAUNCH-ONCE, which runs after T0-PILOT-DOD-PROBE. Its change is independent of both; only the shared files order it. T0-PILOT-TASK-EXPOSURE (issue 1366) runs after it.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 31 lines outside this file, which leaves 68 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts
```
- Expected exit code: 0
- Assertion: 17 tests pass. On the base, 1 fails, at an assertion, not at load.

## Draft evidence
In `_local/orch-2026-12-19/issue-1365/`, on e52ce5bd with the T0-PILOT-DOD-PROBE and T0-PILOT-LAUNCH-ONCE prototypes (scratch commit 67ee5209): `red.txt` (by `excerpt.mjs` from `red-full.txt`), `green.txt` and `dod.txt` (all by `evidence.sh`; `dod.txt` with this card in `specs/tasks/`), `mutants.txt` (by `mutants.mjs`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
