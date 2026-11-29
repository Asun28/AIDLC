---
id: T0-SHIP-AUTH-EXIT-CODE
title: "The github ship reads only exit code 4 of gh api user as not logged in; any other failed account lookup ends as [SHIP-GH-UNAVAILABLE] with the text gh printed"
status: merged
branch: T0-SHIP-AUTH-EXIT-CODE
worktree: D:\wt\AIDLC\T0-SHIP-AUTH-EXIT-CODE
allow_paths:
  - src/probes/gh.ts
  - src/delivery/github-ship.ts
  - src/delivery/ship.ts
  - tests/infra/github-ship-account.test.ts
  - tests/infra/github-ship.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-AUTH-EXIT-CODE.md
  - specs/tasks/T0-SHIP-AUTH-EXIT-CODE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/github-ship-account.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/gh.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/ship.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitHubShipPath.ship` shall end with main's `[SHIP-AUTH]` line, byte for byte, and make no later call, when its `gh api user -q .login` call ends with exit code 4, the code `gh help exit-codes` gives for a command that requires authentication, and for no other answer of that call.
  - R2. For every other answer of that call that main reads as no login, the ship shall end with one line `[SHIP-GH-UNAVAILABLE] gh api user <reason>`, passed through the `fail` helper of the path, and make no later call, the reason being the first of these that applies: `timed out after 60000 ms` for a receipt with `timedOut` true, `ended without an exit code` for an `exitCode` of null, `exit 0 with no login` for exit code 0 with a stdout that is blank once trimmed, and `exit <code>: <stderr>` for any other exit code.
  - R3. `classifyShipOutput` shall read a receipt that holds a `[SHIP-GH-UNAVAILABLE]` line as outcome `pr-failed`, the class a failed pull-request lookup of the ship has, with the detail `sentinel \[SHIP-GH-UNAVAILABLE\]` and that line as `failureText`, whatever words follow the sentinel on the line, `gh auth login` included, and every receipt without that sentinel as on main.
  - R4. `GhProbe.login` shall return for every receipt what it returns on main, and one ship shall make exactly one `gh api user -q .login` call, with the environment, `cwd` and 60 s bound of main and no `killTree`.
  - R5. `docs/OPERATIONS.md`, Ship gates section, shall gain one paragraph of its own directly above the paragraph that starts `Every subprocess call of the GitHub ship path has a timeout`, which names this card and states R1, R2 with its four reasons, that the runner stops a ship of R2 as `tool` with the line as `failure text:` where a ship of R1 stops as `auth`, and that a token GitHub rejects exits 1 with `HTTP 401`, so it gives a `[SHIP-GH-UNAVAILABLE]` line whose remedy is `gh auth login`.
  - R6. `changelog.d/T0-SHIP-AUTH-EXIT-CODE.md` shall state R1 and R2 and the stop each gives.
acceptance:
  - 1. `tests/infra/github-ship-account.test.ts`, new file. A `GitHubShipPath` whose worktree directory lies under a `tmpDir` of `tests/infra/helpers.ts` and whose runner records each call and answers from a `scriptedRunner` with the one entry `gh api user -q .login`. One test for each answer, asserting the first line of the ship output. Exit 1 with stderr `gh: Server Error (HTTP 502)` gives `[SHIP-GH-UNAVAILABLE] gh api user exit 1: gh: Server Error (HTTP 502)`. Exit 1 with stderr `gh: Bad credentials (HTTP 401)` gives `[SHIP-GH-UNAVAILABLE] gh api user exit 1: gh: Bad credentials (HTTP 401)`. Exit 1 with stderr `run gh auth login [x] 5%` gives `[SHIP-GH-UNAVAILABLE] gh api user exit 1: run gh auth login %5Bx%5D 5%25`. `timedOut` true with `exitCode` null gives `[SHIP-GH-UNAVAILABLE] gh api user timed out after 60000 ms`. `exitCode` null alone gives `[SHIP-GH-UNAVAILABLE] gh api user ended without an exit code`. Exit 0 with a stdout of one space and a line feed gives `[SHIP-GH-UNAVAILABLE] gh api user exit 0 with no login`. In each the outcome is `pr-failed`, the detail `sentinel \[SHIP-GH-UNAVAILABLE\]`, `failureText` that first line with the brackets of its sentinel encoded, the output holds no `[SHIP-AUTH]`, and the recorded calls are that one call. RED on main, where each first line is the `[SHIP-AUTH]` line and the outcome `auth-failed`. [R2] [R3] [R4] [dod arm 3]
  - 2. Same file, guards that pass on main. Exit 4 with stderr `To get started with GitHub CLI, please run gh auth login` gives a first line equal to main's `[SHIP-AUTH]` line, written in the test as a literal, the outcome `auth-failed` and that one call. `GhProbe.login` returns `alice` for exit 0 with `alice` and a line feed, an empty string for exit 0 with a blank stdout, and undefined for exit 4, for exit 1 and for an `exitCode` of null. [R1] [R4] [dod arm 3]
  - 3. `tests/infra/github-ship.test.ts`, the test `auth failure is auth-failed, never a silent local merge` (line 166 on main) scripts exit code 4 where main scripts 1. That value is the only change of the file, and with exit code 1 kept the test fails on the candidate. [R1] [dod arm 3]
  - 4. `tests/infra/gh.test.ts`, `tests/infra/exec-sync-tree.test.ts`, `tests/infra/ship.test.ts`, `tests/infra/github-ship-merge-refused.test.ts`, `tests/infra/pr-summary.test.ts`, `tests/scenarios/ship-failure-text.test.ts`, `tests/scenarios/ship-effect-unknown.test.ts`, `tests/scenarios/journal-owed.test.ts`, `tests/scenarios/review-rule-ship.test.ts` and `tests/scenarios/card-state-stored.test.ts` pass unchanged, and `git diff origin/main...HEAD --stat -- tests/` (three dots, so a base that moved adds no file) lists the new file and one changed line of `tests/infra/github-ship.test.ts`. [R3] [R4] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change made alone, `tests/infra/github-ship-account.test.ts` run and its assertion failure recorded, then restored before the full DoD. Exit code 4 widened to any non-zero code fails the 502 row; the new `SENTINEL_MAP` entry moved below the auth rule fails the `run gh auth login` row; the `timedOut` reason dropped fails its row; the `exitCode` null reason dropped fails its row; a blank login at exit 0 read as `[SHIP-AUTH]` fails its row. [R1] [R2] [R3] [dod arm 3]
  - 6. `docs/OPERATIONS.md` holds the paragraph of R5 at its place and `changelog.d/T0-SHIP-AUTH-EXIT-CODE.md` holds one line in the form of `changelog.d/README.md` that states R6 (reviewer-verified against the diff). `tests/scenarios/ship-throw.test.ts`, `tests/scenarios/review-release.test.ts` and `tests/scenarios/review-resolve.test.ts`, which pin a sentence and the last two paragraphs of that section, pass unchanged. [R5] [R6] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
diagnosis:
  root_cause: "`GhProbe.login` (`src/probes/gh.ts:249-252`) returns undefined for every exit code but 0, and the ship prints `[SHIP-AUTH]` for any answer without a login (`src/delivery/github-ship.ts:336-337`). `classifyShipOutput` reads that line as `auth-failed` (`src/delivery/ship.ts:92`), which the runner stores as a global STOP/auth whose next action is `gh auth login` (`src/loop/card-runner.ts:3722-3723`)."
  same_class: "The next gh call of the ship, the pull-request lookup, ends a failed call as `[SHIP-PR-BASE-UNKNOWN]`, class `pr-failed` (`src/delivery/github-ship.ts:369-377`), which the runner stops as STOP/tool with the line quoted (`src/loop/card-runner.ts:3732-3760`); R3 gives the account lookup that class and changes nothing in the runner. `GhProbe.login` has no other caller in `src/`; the open card T1-SHIP-PUBLISH plans one that reads no login, which R4 keeps as on main."
sweep: "Issue 618 (audit of 2026-11-29, index issue 600), main at c05e3368. Measured with gh 2.87.0 on an empty configuration directory: no token gives exit 4 (`To get started with GitHub CLI, please run:  gh auth login`), a token GitHub rejects gives exit 1 (`gh: Bad credentials (HTTP 401)`), an unreachable proxy gives exit 1. The rejected token is therefore a line of R2, as the issue's rule by exit code has it; R5 documents its remedy. `git grep -n 'gh api user' -- tests` finds one failing answer, `tests/infra/github-ship.test.ts:166` (exit 1, expected `auth-failed`, item 3); every other file scripts the login `alice`, `tests/scenarios/t0-flow.test.ts:4772` included, which the DoD leaves to CI. `git grep -n -E 'SHIP-AUTH|auth-failed' -- src tests docs` finds `src/delivery/github-ship.ts:337`, `src/delivery/ship.ts:31` and `:92`, `src/loop/card-runner.ts:3722`, `tests/infra/github-ship.test.ts:163` and `:167`, `tests/infra/ship.test.ts:38`, `tests/scenarios/card-state-owed.test.ts:203`, `tests/scenarios/card-state-stored.test.ts:73`, `:266` and `:286` and `docs/ARCHITECTURE.md:249`; each reads the class, which stays. Every rule of `SENTINEL_MAP` that matches plain words (`gh auth login` at `:92`, and `:94` to `:98`) stands at or below line 92, and `fail` encodes the brackets of gh's text, so with the new entry above line 92 no word gh prints moves the line to another class. A prototype in a scratch copy of main failed exactly the test of item 3 among 240 tests of eleven DoD files. Overlap: `src/delivery/ship.ts` is being changed by other cards, and the open card T1-SHIP-PUBLISH changes the three source files of this card; this card adds one `SENTINEL_MAP` entry, one branch at `github-ship.ts:336-337` and the reading of the receipt at `gh.ts:249-252`: the second card to ship syncs its base and reruns its DoD."
forbid: [network, credentials]
non_goals:
  - "a second try of the account lookup (issue 613), and WAIT in place of the stop"
  - "reading `HTTP 401` in the stderr of gh as not logged in: the rule is the exit code alone"
  - "a new outcome class, and any change of `src/loop/card-runner.ts` or of the `auth` and `tool` rows of the STOP reasons table"
  - "the scaffold ship path, whose own account messages `classifyShipOutput` reads as on main"
hygiene: "Lesson of 2026-09-28 (T0-EXIT-ZERO-NOT-MERGED-3), the change as one rule against main: an account lookup that ends with exit code 4 stays `auth-failed`, every other answer of that lookup which main read as `auth-failed` is now `pr-failed` with its own sentinel, and no other receipt changes class. The test rows give no token and call no gh: every answer is scripted."
doc_sync: none
---

# T0-SHIP-AUTH-EXIT-CODE

## Deliverable
Issue 618. The first call of a github ship, `gh api user`, stops the card for `auth` only on exit code 4. A 5xx, a DNS failure, a timeout or any other failed lookup ends the ship with `[SHIP-GH-UNAVAILABLE]` and the text gh printed, and the card stops as `tool` with that text in its detail.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/github-ship-account.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/gh.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/ship.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The GitHub ship reads only exit code 4 of `gh api user -q .login` as not logged in. Every other failed account lookup ends with `[SHIP-GH-UNAVAILABLE]` and the text gh printed.

### Why / Intent
Issue 618. A 5xx, a DNS failure or a timeout stopped the card as `auth`. The next action `gh auth login` did not fix those failures.

### How / Behaviour
`GhProbe.account` reads one lookup and returns the login or the reason for none. Exit 4 keeps the `[SHIP-AUTH]` line. A timeout, a missing exit code, a blank login at exit 0 or another exit code gives `[SHIP-GH-UNAVAILABLE] gh api user <reason>`.

### System impact
`classifyShipOutput` reads a receipt with the new line as `pr-failed` before every other rule. A receipt without the line keeps its class. The runner stops such a ship as `tool` and quotes the line. `GhProbe.login` returns the same values as before.

### Security
The tests script every gh answer and use no token. A rejected token now gives a `tool` stop whose text shows `HTTP 401`.

### Tests and review
`tests/infra/github-ship-account.test.ts` gives each answer and each earlier classifier rule its own test. R3 decision 1 blocked on the rule order; attempt 2 fixes it. One value in `tests/infra/github-ship.test.ts` changes from exit 1 to exit 4. A guard sweep shows each guard has a test that fails.

### Risk
Low. A ship that stopped as `auth` on a failed lookup now stops as `tool`. The ship still makes no later call.

### Ownership
Card T0-SHIP-AUTH-EXIT-CODE, goal g-20261129074901-270f74.

### Docs
`docs/OPERATIONS.md`, Ship gates, has a new paragraph. `changelog.d/T0-SHIP-AUTH-EXIT-CODE.md` records the change.

## Attempt evidence

RED receipt: `48fd2b6096a7f30e2740eb4098b3e720b062ad1e:tests/infra/github-ship-account.test.ts`. On main each of the six acceptance 1 tests failed on its own at its first assertion, actual `[SHIP-AUTH] gh auth login required (无法确认 GitHub 账号)`; the two acceptance 2 tests passed (8 tests, 2 pass, 6 fail).

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/github-ship-account.test.ts`, six tests of acceptance 1 (502, 401, `run gh auth login [x] 5%`, timeout, exit null, blank login): first line, `pr-failed`, detail, `failureText`, no `[SHIP-AUTH]`, one call with cwd, 60000 ms, env tokens empty, no killTree | pass on candidate; each fails on main (RED commit 48fd2b60) |
| 2 | same file, acceptance 2: exit 4 gives the literal `[SHIP-AUTH]` line, `auth-failed`, one call; `GhProbe.login` gives `alice`, `''`, undefined for exit 4, 1, null | pass on main and on candidate |
| 3 | `tests/infra/github-ship.test.ts:166` scripts exit 4; the only change of the file (1 line). With exit 1 kept on the candidate: `not ok 6 - auth failure is auth-failed, never a silent local merge`, expected `auth-failed`, actual `pr-failed` | pass with 4, fail with 1 |
| 4 | the ten named files pass unchanged in the DoD; `git diff origin/main...HEAD --stat -- tests/` lists the new file and `tests/infra/github-ship.test.ts` with 2 +-, one changed line | pass |
| 5 | guard sweep, each change alone, `tests/infra/github-ship-account.test.ts` run, then restored: exit 4 widened to `r.exitCode !== 0` fails tests 1 to 5 (502 row: actual `[SHIP-AUTH] ...`); `SENTINEL_MAP` entry below the auth rule fails test 3 (actual `auth-failed`; attempt 1 form, attempt 2 form in the Repair sweep row); `timedOut` reason dropped fails test 4 (actual `... ended without an exit code`); `exitCode` null reason dropped fails test 5 (actual `... exit null:`); blank login at exit 0 read as `[SHIP-AUTH]` (`login !== undefined`) fails test 6 (actual `[SHIP-AUTH] ...`). The `exit 0 with no login` branch dropped gives `exit 0: `, which test 6 also refuses | each loosened form fails its row |
| 6 | `docs/OPERATIONS.md` Ship gates paragraph directly above `Every subprocess call of the GitHub ship path has a timeout`, checked point by point against R5 (card name, R1, R2 and its four reasons, attempt 2: the line read before every other rule, a receipt without it as before, `tool` with `failure text:` against `auth`, HTTP 401 exits 1 with remedy `gh auth login`); `changelog.d/T0-SHIP-AUTH-EXIT-CODE.md` one line; ship-throw, review-release, review-resolve and changelog-fragments pass in the DoD | pass |
| R3 decision 1 F1 | reproduced on f3d47f7f by commit 1dfc9de2 (`tests/infra/github-ship-account.test.ts`, describe `R3 decision 1 F1`): 8 of 8 failed, each by itself. Actual: (a) exit 0 alone `merge-unconfirmed`; exit 0 with `[SAGA-DONE]` `merge-unconfirmed`; (b) `timedOut` `unclassified`; (c) `[SHIP-PUSH-FAIL]` after it `push-failed`; `[SHIP-PR-NUMBER-FAIL]` after it `pr-failed` with that sentinel as detail; `[SHIP-MERGE-FAIL]` after it `merge-failed`; `[SHIP-EFFECT-UNKNOWN]` after it `effect-unknown`; saga leg `[SAGA-FAIL] DoD` `dod-failed`. Repair: `GH_UNAVAILABLE` is read first in `classifyShipOutput`, and the `SENTINEL_MAP` entry is removed. Moving the entry inside the map would not fix the exit-0, timeout, effect-unknown or saga-leg forms, because those rules return before the map is read | all 8 pass on the candidate |
| R3 as on main | test `each earlier rule keeps its class`: the same ten receipts without the line give `merge-unconfirmed`, `merged`, `unclassified`, `push-failed`, `pr-failed`, `merge-failed`, `effect-unknown`, `dod-failed`, `auth-failed`, `auth-failed`. It passes on f3d47f7f and on the candidate. `tests/infra/ship.test.ts` and `tests/scenarios/ship-failure-text.test.ts` pass unchanged in the DoD | pass |
| Repair sweep | each change alone, the account test file run, then restored. Rule moved below `[SHIP-EFFECT-UNKNOWN]`: fails test 7. Below the exit-0 contract: fails 1, 2 and 7. Below the whole-receipt timeout: fails 1, 2, 3 and 7. Below the saga-leg rule: fails 1, 2, 3, 7 and 8. Made a `SENTINEL_MAP` entry below the auth rule (the acceptance 5 form): fails the `run gh auth login` row and tests 1 to 8. `failureText` spread without its undefined check: fails the OSC-hidden sentinel test | each loosened form fails |
| 7 | `npm run typecheck` clean; `npm run check:tree` 102 tests, 102 pass | pass |

Attempt 1 DoD (working tree before the final commit): exit 0; check:tree 102 pass, 0 fail; node --test of 16 files 390 tests, 388 pass, 0 fail, 2 skipped.
