---
id: T1-SHIP-SCAN
title: The github ship path gains an optional local secret scan, github.secretScan { command, timeoutMs, findingExitCode }, run by GitHubShipPath.scanCandidate on the range from origin/<base> to the candidate with a receipt only for exit 0; a remote-mode ship runs it after the base sync and before the push, a finding ends the ship as secrets-blocked and an unavailable scanner as push-failed, nothing pushed; without a command the ship runs as on main
status: merged
branch: T1-SHIP-SCAN
worktree: D:\wt\AIDLC\T1-SHIP-SCAN
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/config.ts
  - src/delivery/github-ship.ts
  - src/loop/card-runner.ts
  - tests/infra/github-ship-scan.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T1-SHIP-SCAN.md
  - specs/tasks/T1-SHIP-SCAN.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-scan.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/templates.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. `GitHubShipConfig` (src/config.ts:107-115) shall accept the optional key `secretScan`, an object of `command` (an array of non-blank strings, default `[]`), `timeoutMs` (a whole number from 1 to 2147483647, default 120000) and `findingExitCode` (a whole number from 1 to 255, default 1); without the key `config.github.secretScan` is undefined.
  - R2. `shipPathFor` (src/loop/card-runner.ts:227-234) shall pass `config.github.secretScan` to `GitHubShipPath` as the new option `secretScan` of `GitHubShipOptions` (src/delivery/github-ship.ts:26-42).
  - R3. `GitHubShipPath.scanCandidate(cardId, base, head)` shall return `{ status: 'none' }` and run no command when the option `secretScan` is absent or its `command` is empty.
  - R4. Otherwise `scanCandidate` shall run `git rev-parse --verify --quiet refs/remotes/origin/<base>^{commit}` in the card worktree (60 s bound, tree kill), then `command[0]` with the other elements, every `{base}` in every element replaced by the commit that call printed and every `{head}` by `head`, in the card worktree with the option's `timeoutMs` and a tree kill, and return `{ status: 'clean', receipt: { base: <that commit>, head } }` when the scan exited 0 and did not time out.
  - R5. WHEN the scan did not time out and exited with `findingExitCode`, `scanCandidate` shall return `{ status: 'finding', detail }` with the text of Acceptance detail 2.
  - R6. IF the base call does not exit 0 with a commit on stdout, or the scan times out, ends without an exit code or exits with any code other than 0 and `findingExitCode`, or a runner call throws, THEN `scanCandidate` shall return `{ status: 'unavailable', detail }` with the texts of Acceptance detail 2 and no receipt, and run no scan after a failed base call.
  - R7. `scanCandidate` shall take no text of the scanner's stdout or stderr into a detail except the rest of a stderr line that starts `[spawn error] `, a line the runner itself writes (src/probes/exec.ts:155, :203, :376).
  - R8. WHEN a remote-mode `ship` has passed its base sync (github-ship.ts:342-343), it shall call `scanCandidate(req.cardId, base, head)` before `git push` (:354) and, for `finding`, end through its `fail` helper (:265-268) with the line `check-secrets: <detail>; nothing pushed`, running no push and no later step.
  - R9. IF that call returns `unavailable`, THEN `ship` shall end through `fail` with the line `[SHIP-PUSH-FAIL] <detail>; nothing pushed`, running no push and no later step.
  - R10. WHEN that call returns `clean`, `ship` shall log the line `secret scan clean: <base>..<head>`, encoded as its other log lines, and go on to the push as on main.
  - R11. WHEN `scanCandidate` returns `none`, `ship` shall run exactly the commands and print exactly the lines it runs and prints on main.
  - R12. The header comment of src/delivery/github-ship.ts, docs/OPERATIONS.md, docs/ARCHITECTURE.md and the new changelog.d/T1-SHIP-SCAN.md shall carry the texts of Acceptance detail 3.
acceptance:
  - 1. tests/infra/github-ship-scan.test.ts (new), test "T1-SHIP-SCAN acceptance 1 - github.secretScan parses with its defaults, is absent without the key, and refuses a blank argument and out-of-range numbers". `ProjectConfig.parse({ github: { secretScan: { command: ['scan'] } } }).github.secretScan` deep-equals `{ command: ['scan'], timeoutMs: 120000, findingExitCode: 1 }`; `ProjectConfig.parse({}).github.secretScan` is undefined; `{ command: [] }` parses; refused are a `command` element `'  '`, `timeoutMs` 0, 2147483648 and 1.5, and `findingExitCode` 0, 256 and 1.5. Fails on main (the key is stripped and nothing is refused). [R1] [dod arm 2]
  - 2. Same file, "T1-SHIP-SCAN acceptance 2 - a card runner built from the config scans before the push; a finding stops the card with reason risk, an unavailable scanner with reason tool, and neither pushes". A `CardRunner` with no injected ship path and a config whose `github` block holds the `secretScan` of Acceptance detail 1, built as `shipThroughConfig` of tests/infra/github-ship.test.ts:320-345 builds it; the scan exiting 2 gives a run in STOP with reason `risk`, exiting 1 a run in STOP with reason `tool`, both with no `git push` recorded; exiting 0 gives one `git push` and no stop. Fails on main (the option never reaches the path, so every row pushes). [R2] [R8] [R9] [dod arm 2]
  - 3. Same file, "T1-SHIP-SCAN acceptance 3 - scanCandidate runs nothing without a command, and on exit 0 returns the receipt of the resolved base and the head". A path without the option and one with `command: []` give `{ status: 'none' }` with no recorded command. With the option of Acceptance detail 1 and the scan exiting 0, the result deep-equals `{ status: 'clean', receipt: { base: <40 d>, head: <40 a> } }`, the recorded calls are exactly `git rev-parse --verify --quiet refs/remotes/origin/main^{commit}` and `scan --range=<40 d>..<40 a> <40 a>`, and the scan call has the worktree as `cwd`, `timeoutMs` 1000 and `killTree` true. Fails on main (no method). [R3] [R4] [dod arm 2]
  - 4. Same file, "T1-SHIP-SCAN acceptance 4 - a finding and every way the scanner fails give the texts of detail 2 and no receipt, and no detail holds the scanner's output". One row per line of the table of Acceptance detail 2; in every row that runs the scan it prints stdout `SECRET-abc` and a stderr line `leak SECRET-abc`, and no detail holds `SECRET`. Each result deep-equals the status and detail of its row. Fails on main (no method). [R5] [R6] [R7] [dod arm 2]
  - 5. Same file, "T1-SHIP-SCAN acceptance 5 - a ship scans after the base sync and before the push; a finding is secrets-blocked and an unavailable scanner push-failed, with nothing pushed". On the fixture of Acceptance detail 1 - the scan exiting 2 gives outcome `secrets-blocked`, a stdout line `check-secrets: secret scan exit 2, the finding exit code, on <40 d>..<40 a>; nothing pushed` followed by `[SAGA-FAIL]`, and no recorded `git push` or `gh pr create`; the scan timing out gives outcome `push-failed`, the line `[SHIP-PUSH-FAIL] secret scan unavailable: timed out after 1000 ms on <40 d>..<40 a>; nothing pushed` and no push; the scan exiting 0 gives outcome `merged` and the line `secret scan clean: <40 d>..<40 a>`. In all three the scan is recorded after `git merge-tree`, and in the last before `git push`. Fails on main (no scan). [R8] [R9] [R10] [dod arm 2]
  - 6. Same file, "T1-SHIP-SCAN acceptance 6 - without a scan command a ship runs the commands and prints the lines of a ship built without the option". Ships of the fixture of Acceptance detail 1 without the option and with `{ command: [], timeoutMs: 1000, findingExitCode: 2 }` give recorded command lists that deep-equal each other and stdout lines that deep-equal each other, with no line holding `secret scan`. The test does not typecheck on main (no option); it goes red when the scan runs with an empty command (hygiene, revert table). [R11] [dod arm 2]
  - 7. tests/infra/github-ship.test.ts (its :1272-1286 pins by regex the header comment of github-ship.ts, `-> push -> PR -> CI check runs green`, and the chain `base sync, push, PR` of docs/ARCHITECTURE.md, all of which stay), tests/infra/github-ship-merge-refused.test.ts, tests/scenarios/ship-effect-unknown.test.ts, tests/scenarios/journal-owed.test.ts and tests/scenarios/review-rule-ship.test.ts (each builds a `GitHubShipPath` without the option), tests/core/config.test.ts and tests/surface/config.test.ts (the github block and the blank-value lists), tests/surface/budget-doc.test.ts (:29 reads github-ship.ts for budget sentinels), tests/infra/update-json.test.ts (:229-231, the one `Atomics.wait` of github-ship.ts), tests/surface/base-sync-jsdoc.test.ts (reads card-runner.ts), the two tests that pin the end of the Ship gates section (tests/scenarios/review-release.test.ts:727 and tests/scenarios/review-resolve.test.ts:950), tests/surface/templates.test.ts (:107 and :109 pin the github config block texts of docs/ARCHITECTURE.md and docs/OPERATIONS.md as substrings, which stay) and tests/surface/prose.test.ts pass with no line changed. [R2] [R11] [R12] [dod arm 2]
  - 8. `git diff` against the base shows no change to `ShipOutcomeClass`, `SENTINEL_MAP` or `classifyShipOutput`, no change in src/loop/card-runner.ts but the `shipPathFor` line, and no change to aidlc.config.json or templates/aidlc.config.json (reviewer-verified against the diff). [R2]
  - 9. The header, OPERATIONS and ARCHITECTURE texts of Acceptance detail 3 are in place, and changelog.d/T1-SHIP-SCAN.md holds the entry of Acceptance detail 3 followed by one line feed (reviewer-verified against the diff); tests/surface/changelog-fragments.test.ts passes with the new file. [R12] [dod arm 2]
depends_on: [T1-CHANGELOG-FRAGMENTS]
budget: 180
size_exception: "approved by Claude and Codex on accepting R5 of T0-CARD-SIZE-150; preserves this pre-existing budget during the limit change"
tdd: true
freeze: true
sweep: "Main at 2ef2bbf4. No local scan exists - `git grep -n -i -e gitleaks -e secret -- src/delivery src/loop/card-runner.ts` finds the class `secrets-blocked` (ship.ts:23, the map entry `检出疑似机密|check-secrets` at ship.ts:90, the runner case at card-runner.ts:3178-3181, STOP/risk) and the CI class `security` of a red gitleaks check (card-runner.ts:3120-3123, STOP/risk), nothing else; the scaffold script that prints `check-secrets` is not in this repository. CI - .github/workflows/security-scanners.yml runs gitleaks 8.30.1 as `gitleaks git --redact --no-banner --report-format=sarif --report-path=gitleaks.sarif .` with the default exit code, and a failure of its install step is no security finding (ci-policy.ts:67-70). gitleaks exit codes (README of github.com/gitleaks/gitleaks, read 2026-11-17) - 0 no leaks, 1 leaks or error, 126 unknown flag; `--exit-code` sets the code for leaks. Spawn failure, measured 2026-11-17 on Windows with node v22.23.1 in a scratch directory - `runSync('no-such-scanner-xyz', ['git'], { timeoutMs: 5000, killTree: true })` gave exitCode -4058, timedOut false and stderr `[spawn error] spawn no-such-scanner-xyz ENOENT`; without `killTree` exitCode was null. So a nonzero exit is not always a finding, and the configuration names the finding code. Stop mapping - `check-secrets` anywhere in a failed ship output classifies as `secrets-blocked` unless an earlier map entry matches (ship.ts:67-94; tests/infra/ship.test.ts:40 and :166 pin it), and the runner stops the card with reason `risk` (card-runner.ts:3178-3181); `[SHIP-PUSH-FAIL]` is `push-failed` (ship.ts:84), which reaches the default case, a `tool` stop that is final for the card (card-runner.ts:3182-3208, the stop at :3208; src/core/stop.ts:17-19), as a failed push does today. `fail` prints its first argument verbatim and the detail flattened and encoded (github-ship.ts:265-268), so the line `check-secrets: ...` needs no new sentinel. Wiring - the `github` block reaches the path only through `shipPathFor` (card-runner.ts:231); the fault-point coverage record (.claude/skills/verify-card-run-writes/SKILL.md) names other CardRunner methods, not `shipPathFor`. Placement - the method sits in github-ship.ts, not in a new file, because tests/surface/module-map.test.ts requires every file under src to be named in docs/ARCHITECTURE.md and the card has no path left for that. Tests that pin what changes - github-ship.test.ts:1272-1286 (header and chain regexes), templates.test.ts:107 and :109 (the config block substrings), budget-doc.test.ts:29 and update-json.test.ts:229-231 (read github-ship.ts), base-sync-jsdoc.test.ts:27 (reads card-runner.ts), review-release.test.ts:727 and review-resolve.test.ts:950 (the end of Ship gates); no test deep-equals the whole parsed `github` block (config.test.ts:12-44 reads keys one by one), and surface/config.test.ts:288 lists the blank-checked lists without this key. `git grep -l GitHubShipPath -- tests` - github-ship.test.ts, github-ship-merge-refused.test.ts, journal-owed.test.ts, review-rule-ship.test.ts, ship-effect-unknown.test.ts and t0-flow.test.ts; none passes `secretScan`, so R11 keeps their commands; t0-flow.test.ts is left out of the DoD for its size and runs in CI. The scripted runner matches by prefix (exec.ts:397), so the scan's base call matches the `RESOLVE_REMOTE` entry of github-ship.test.ts:20 in a copied fixture."
forbid:
  - a new `ShipOutcomeClass`, a new sentinel, or a change to `SENTINEL_MAP` or `classifyShipOutput`
  - a scan in local mode, or before the PR reconciliation or the base sync of `ship`
  - a push after a `finding` or an `unavailable` result, or a result read as clean without exit 0
  - the scanner's stdout or stderr in a detail, a log line or a record, apart from the rest of a `[spawn error] ` line (R7)
  - a shell string; the scan runs as an argv array through the path's injected runner
  - a change to aidlc.config.json or templates/aidlc.config.json
  - changing a line of an existing test file
  - a change to the R3 policy, REVIEW.md, the review allowances or the card state precedence in src/core/card-machine.ts
  - in the new test file `Date.now()`, a real scanner, `git push` or `gh` call, a temporary directory outside the fixture's own, or a process left running
non_goals:
  - setting the key in this repository; gitleaks is not on PATH on the owner's machine (checked 2026-11-17), so aidlc.config.json sets no `github.secretScan`, this repository's ship runs as before, and the early push of T1-SHIP-PUBLISH stays off here until a later change installs a scanner and sets the key
  - the publish step; T1-SHIP-PUBLISH calls `scanCandidate` before its own push
  - local mode; the local merge publishes nothing, so no scan runs
  - the scaffold and dry-run ship paths; the scaffold script runs its own check
  - storing the receipt of a ship; it is in the ship output line only, and the receipt of an early push is stored by T1-SHIP-PUBLISH-WIRE
  - a sentinel of its own for an unavailable scanner; sentinels stay as they are, so it reuses `[SHIP-PUSH-FAIL]`, whose stop detail reads as an unclassified ship outcome, as for a failed push today
  - a cap of the scan by a request `timeoutMs`; the scan keeps its own bound, as the probe calls of the path do
  - reusing the base commit the base sync resolved; the scan resolves the base again (one more `git rev-parse`)
  - a check of what the scanner covers; the command decides that, and the path passes it the two commits
hygiene: "Line numbers are from main at 2ef2bbf4; read them again at PREPARE. Freeze card - the signature `scanCandidate(cardId, base, head)`, its four result shapes and the texts of Acceptance detail 2 are what T1-SHIP-PUBLISH builds on; do not change them after the first review. Paths shared with other cards - src/delivery/github-ship.ts with T1-SHIP-PUBLISH, src/loop/card-runner.ts (the one line of `shipPathFor`) with T1-DOD-GATE and T1-SHIP-PUBLISH-WIRE; this card runs beside none of them. The OPERATIONS paragraph goes directly after the paragraph that starts `Every subprocess call of the GitHub ship path has a timeout (card T0-SHIP-TIMEOUT).` and so directly before the paragraph that starts `aidlc review resolve <key>`, never at the end of Ship gates. The header sentence is appended after the last line of the header comment, so the line `-> push -> PR -> CI check runs green` stays whole. Not verified before the card runs - a real gitleaks argv on a commit range (gitleaks is not installed on this machine); the exit code of a program that cannot be started under the tree kill on Linux (on Windows it measured -4058). Revert table before the first review, each a scratch change restored afterwards - the scan run with an empty command (6 red); the finding exit code read as unavailable (4, 5 red); every nonzero exit read as a finding (4 red on exit 1, 126 and -4058); the timeout checked after the exit code (4 red on the timed-out row); the scan moved before the base sync (5 red); the push run after a finding (2, 5 red); the scanner's stdout put into a detail (4 red); `secretScan` dropped from `shipPathFor` (2 red)."
---

# T1-SHIP-SCAN

## Deliverable
A configured local secret scan on the `github` ship path. `GitHubShipPath.scanCandidate` runs `github.secretScan.command` on the range from the commit `origin/<base>` names to the candidate and returns a receipt `{ base, head }` only for exit 0. A remote-mode ship runs it after the base sync and before its push. Without a command nothing changes.

## Why
Owner decision of 2026-11-17 (approval of the reviewed plan, `intent/execution-gate.md`, Constraints): the early push of T1-SHIP-PUBLISH happens only when a local scan exits 0 on the exact candidate range, with a receipt bound to the candidate and the range; a detected secret blocks publication on both paths; an unavailable scanner gives no receipt. Today the only secret scan of the `github` path is the gitleaks CI job, which runs after the push. This card adds the scan and its use in `ship`; T1-SHIP-PUBLISH uses it before its push.

Exit codes. gitleaks exits 1 for a leak and for an error alike unless `--exit-code` sets the leak code, and a program that cannot be started exits -4058 under the tree kill on Windows (sweep). So the configuration names the finding code, 0 is clean, and every other end of the run is "scanner unavailable". Both push nothing; they differ in the stop reason:

| Scan result | Ship output | Class | Card |
|---|---|---|---|
| exit 0 | `secret scan clean: <base>..<head>`, then the push | as on main | as on main |
| `findingExitCode` | `check-secrets: ...; nothing pushed` (the scaffold's sentinel) | `secrets-blocked` | STOP/risk (card-runner.ts:3178-3181) |
| anything else | `[SHIP-PUSH-FAIL] secret scan unavailable: ...; nothing pushed` | `push-failed` | STOP/tool, final for the card (card-runner.ts:3182-3208) |
| no command | nothing | as on main | as on main |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship-scan.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/templates.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every acceptance test above passes and no existing test line changes.

## Acceptance detail

### 1. The fixture
As `fixture` and `runnerWith` of tests/infra/github-ship.test.ts:33-67, copied into the new file: a worktree root holding `T1-A` with `.review/T1-A.json` a pass verdict for HEAD (40 `a`), `git rev-parse --verify --quiet refs/remotes/origin/main^{commit}` giving 40 `d`, an empty `gh pr list`, and a runner that records each call as the command and its arguments joined by one space, with its options. The option is `secretScan: { command: ['scan', '--range={base}..{head}', '{head}'], timeoutMs: 1000, findingExitCode: 2 }`, and the scripted `scan` entry answers as each test sets.

### 2. The results of `scanCandidate`
With `B` = 40 `d` and `H` = 40 `a`, and `secret scan unavailable: ` written as `U`:

| Row | Status | Detail |
|---|---|---|
| scan exit 2 | `finding` | `secret scan exit 2, the finding exit code, on B..H` |
| scan exit 1 | `unavailable` | `U` + `exit 1 on B..H, neither 0 nor the finding exit code 2` |
| scan exit 126 | `unavailable` | `U` + `exit 126 on B..H, neither 0 nor the finding exit code 2` |
| scan exit -4058, stderr also `[spawn error] spawn scan ENOENT` | `unavailable` | `U` + `exit -4058 on B..H, neither 0 nor the finding exit code 2; spawn scan ENOENT` |
| scan `exitCode` null | `unavailable` | `U` + `no exit code on B..H` |
| scan `timedOut` true, exit 0 | `unavailable` | `U` + `timed out after 1000 ms on B..H` |
| runner throws `new Error('boom')` on the scan | `unavailable` | `U` + `boom` |
| base call exit 128 (scan not run) | `unavailable` | `U` + `refs/remotes/origin/main does not resolve to a commit` |
| base call exit 0, empty stdout (scan not run) | `unavailable` | `U` + `refs/remotes/origin/main does not resolve to a commit` |

The `; <rest>` of a `[spawn error] ` line is appended to the detail of a scan that ran and was not clean whenever its stderr holds such a line.

### 3. The texts
src/delivery/github-ship.ts, a sentence appended after the last line of the header comment: "With `github.secretScan` set, a remote-mode ship runs that scan on `<base>..<head>` after the base sync and before the push, and pushes only on exit 0 (card T1-SHIP-SCAN)."

docs/OPERATIONS.md, the config key list (:23): directly after "`github.requiredChecks|requireVerdict|ciTimeoutMs|ciPollMs` (see Ship gates)" insert ", `github.secretScan.command|timeoutMs|findingExitCode` (see Ship gates)". Ship gates, one new paragraph at the place of the hygiene, with one empty line before and after:

"Secret scan before the push (card T1-SHIP-SCAN). `github.secretScan` holds `command`, an argv array (default empty) in whose arguments `{base}` and `{head}` are replaced, `timeoutMs`, the scan's own bound (default 120000 ms, not capped by a request `timeoutMs`), and `findingExitCode`, the exit code that means a finding (default 1). With a command set, a remote-mode ship runs the scan after the base sync and before `git push`, in the card worktree under a tree kill, on the range from the commit `refs/remotes/origin/<base>` names to the head. Exit 0 lets the push go on and logs `secret scan clean: <base>..<head>`. The finding exit code ends the ship with a `check-secrets:` line, the scaffold's sentinel, class `secrets-blocked`, and the card stops with reason `risk`. A base that does not resolve, a timeout, a run without an exit code, a program that cannot be started (under the tree kill on Windows it ends with a negative exit code such as -4058) and any other exit code end the ship with `[SHIP-PUSH-FAIL]`, class `push-failed`, and the card stops with reason `tool`. Nothing is pushed in either case, and no detail carries the scanner's output, which may hold the secret. gitleaks exits 1 for a leak and for an error alike unless `--exit-code` sets another code for leaks, so a gitleaks command passes `--exit-code` with a code other than 1 and names that code in `findingExitCode`. Without a command the ship runs as before; this repository sets no `github.secretScan`."

docs/ARCHITECTURE.md, appended to the `GitHubShipPath` bullet (:218) after its last sentence: "With `github.secretScan.command` set (card T1-SHIP-SCAN), `GitHubShipPath.scanCandidate` runs that argv on `<base>..<head>` after the base sync and before the push of a remote-mode ship: exit 0 gives a receipt `{ base, head }`, `findingExitCode` is a finding (`check-secrets:`, `secrets-blocked`), and any other end of the run leaves the scanner unavailable (`[SHIP-PUSH-FAIL]`), so nothing is pushed unscanned; the option reaches the path through `shipPathFor` as the other `github` keys do."

changelog.d/T1-SHIP-SCAN.md (new), this one line and one line feed: "- T1-SHIP-SCAN: the `github` ship path can run a local secret scan before its push. `github.secretScan` (`command`, an argv array with `{base}` and `{head}`; `timeoutMs`, default 120000; `findingExitCode`, default 1) runs on the range from `origin/<base>` to the candidate after the base sync of a remote-mode ship; exit 0 lets the push go on, the finding exit code stops the card with reason `risk` as `secrets-blocked`, and a timeout, a program that cannot be started or another exit code stops it with reason `tool` as `push-failed`, with nothing pushed. Without a command nothing changes, and this repository does not set the key."

## PR summary

### What
The `github` ship path can run a local secret scan before its push. `github.secretScan` sets the argv, its bound and the exit code of a finding; `GitHubShipPath.scanCandidate` runs it on `origin/<base>..<head>`.

### Why / Intent
Owner decision of 2026-11-17 (`intent/execution-gate.md`): an early push happens only after a local scan exits 0 on the exact candidate range. Today the only scan is the gitleaks CI job, which runs after the push. Card T1-SHIP-PUBLISH builds on `scanCandidate`.

### How / Behaviour
A remote-mode ship calls `scanCandidate` after the base sync and before `git push`. Exit 0 logs `secret scan clean: <base>..<head>` and the push goes on. The finding exit code ends the ship with `check-secrets:` (`secrets-blocked`, STOP/risk). Any other end, a base that does not resolve, a timeout or a thrown runner call ends it with `[SHIP-PUSH-FAIL]` (`push-failed`, STOP/tool). Nothing is pushed in either case. Without a command the ship runs exactly as before.

### System impact
CLI/API/state compatibility: One new optional config key, `github.secretScan`; without it nothing changes. `check-secrets:` joins `GITHUB_SHIP_FAILURES`; `SENTINEL_MAP`, `classifyShipOutput` and `ShipOutcomeClass` are unchanged.
Performance and resource lifetime: With a command set, one more `git rev-parse` (60 s bound) and the scan (its own bound, default 120 s), each under a tree kill.
Concurrency and locking: Not applicable: no lock or shared state is added.

### Security
Permissions and trust boundaries: The scan is an argv array run through the injected runner, never a shell string.
Untrusted input: No detail or log line carries the scanner's stdout or stderr, which may hold the secret; only the rest of a runner-written `[spawn error] ` line is kept.
Secrets and personal data: A finding or an unavailable scanner pushes nothing.
Dependency changes: Not applicable: no package changes. This repository sets no `github.secretScan`.

### Tests and review
New `tests/infra/github-ship-scan.test.ts`, acceptance 1 to 6, scripted runners only. A guard sweep of 24 loosened forms turned each one red; see Attempt evidence.
Evidence and verification limits: No real gitleaks argv was run (gitleaks is not installed here). The exit code of a program that cannot start under the tree kill on Linux is not measured.

### Risk
Low: the scan runs only when a command is configured, and this repository configures none.
Failure and detection: A misread exit code would push unscanned or block a clean candidate; acceptance 4 and 5 pin each row.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T1-SHIP-SCAN, goal g-20261207070643-27dfdb, plan `plans/execution-gate.md` section 7.

### Docs
`docs/OPERATIONS.md` (config keys, Ship gates), `docs/ARCHITECTURE.md` (`GitHubShipPath` bullet), the header comment of `src/delivery/github-ship.ts`, and `changelog.d/T1-SHIP-SCAN.md`.

## Attempt evidence

RED receipt: commit 27545a49 (test file only, main code), `node --test tests/infra/github-ship-scan.test.ts`: tests 6, pass 1, fail 5. Acceptance 1 failed on the stripped key, 2 on `['CLOSE', undefined, 1]` against `['STOP', 'risk', 0]`, 3 and 4 on `scanCandidate is not a function`, 5 on outcome `merged`. Acceptance 6 passed at run time and fails the typecheck on main (no `secretScan` option), as the card says.

Placement note: the OPERATIONS paragraph is directly after the T0-SHIP-TIMEOUT paragraph, as the hygiene asks. The `Pull request text (card T0-PR-SUMMARY)` paragraph now sits between that paragraph and `aidlc review resolve <key>`, so the new paragraph is not directly before the resolve paragraph. It is not at the end of Ship gates.

Budget: 180 added plus deleted lines outside the card file (budget 180).

R3 decision 1 repair (finding `clean-push-assertion-weakened`, acceptance 5): the clean row's `pushed` flag also accepted `gh pr create`, and the order check allowed a ship with no push. The clean row now asserts on its own that `git push` is recorded after the scan. The failure rows keep their no-push and no-create checks.

Guard sweep (each loosened form applied alone, `node --test tests/infra/github-ship-scan.test.ts`, restored):

| Guard | Loosened form | Result |
|---|---|---|
| G1 empty command runs no scan | `!scan` only | red: acceptance 3, 6 |
| G2 base call exit 0 | exit code ignored | red: acceptance 4 (exit 128 row with a commit on stdout) |
| G3 base stdout not empty | empty stdout accepted | red: acceptance 4 |
| G4 clean needs no timeout | `exitCode === 0` alone | red: acceptance 4, 5 |
| G5 timeout before exit code | timeout checked after null and finding | red: acceptance 5 (timed out with the finding exit code) |
| G6 no exit code | check removed | red: acceptance 4 |
| G7 finding exit code | every nonzero exit a finding | red: acceptance 2, 4 |
| G7b finding exit code | finding read as unavailable | red: acceptance 2, 4, 5 |
| G8 spawn tail | tail dropped | red: acceptance 4 |
| G8b spawn line prefix | any stderr line taken | red: acceptance 4 |
| G8c no scanner output | stdout put in the detail | red: acceptance 4, 5 |
| G9 runner throw caught | rethrown | red: acceptance 4 |
| G10 finding stops the ship | push after a finding | red: acceptance 2, 5 |
| G10b unavailable stops the ship | push after unavailable | red: acceptance 2, 5 |
| G10c clean log line | line dropped | red: acceptance 5 |
| G10d finding sentinel | `[SHIP-PUSH-FAIL]` for a finding | red: acceptance 2, 5 |
| G11 `shipPathFor` passes the option | option dropped | red: acceptance 2 |
| G12a-c `timeoutMs` 1..2147483647, whole | min 0, no max, not int | red: acceptance 1 (each) |
| G12d-f `findingExitCode` 1..255, whole | min 0, no max, not int | red: acceptance 1 (each) |
| G12g non-blank argument | `z.string()` | red: acceptance 1 |

The scan runs inside the existing `resumePr === undefined` branch of the push, so `resumeCi` runs no scan; no acceptance item names `resumeCi`, and it pushes nothing.

DoD (Windows, scripted runners only), `dod_command` exit 0 in 56 s: typecheck clean, `check:tree` 237 tests, 237 pass; node --test files 578 tests, 576 pass, 0 fail, 2 skipped. Outside the DoD, github-ship-sentinels, ship, github-ship-account, module-map, layers, pr-summary, claude-md-size and t0-flow tests: 234 tests, 234 pass.
