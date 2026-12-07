---
id: T1-SHIP-PUBLISH
title: ShipPath gains the optional publish(req); GitHubShipPath.publish pushes the committed candidate only after a clean secret scan of its range (T1-SHIP-SCAN), naming that commit, opens a draft pull request or reuses the open one, and returns a result with the scan receipt without throwing; with no scan command it pushes nothing; nothing calls publish yet
status: merged
branch: T1-SHIP-PUBLISH
worktree: D:\wt\AIDLC\T1-SHIP-PUBLISH
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-publish.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T1-SHIP-PUBLISH.md
  - specs/tasks/T1-SHIP-PUBLISH.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-publish.test.ts tests/infra/github-ship-scan.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/removed-surface.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. `ShipPath` (src/delivery/ship.ts:67) shall gain the optional method `publish?(req: ShipRequest): PublishResult`, with the exported type `PublishResult` `{ ok: boolean; prNumber?: number; detail: string; scan?: { base: string; head: string } }`; `ScaffoldShipPath` and `DryRunShipPath` do not get one, and `ShipOutcomeClass`, `SENTINEL_MAP` and `classifyShipOutput` stay as they are.
  - R2. `GitHubShipPath.publish(req)` shall return `{ ok: false, detail }` and run no command when `req.mode` is not `remote`, the card worktree is absent, or the path's `secretScan` option is absent or has an empty `command` (the detail of Acceptance detail 3), and after that, in this order and stopping at the first that fails, when `GhProbe.login` gives no login (ship reads the account at github-ship.ts:412), when `req.candidateSha` is absent or `git rev-parse --verify HEAD` of the worktree is not `req.candidateSha`, when `GhProbe.resolvePr(repository, cardId, base, undefined, worktree)` (base normalised as at ship :444) throws, reports a `problem`, or gives a pull request whose state is not `OPEN`, and when the scan of R7 gives no clean receipt for `req.candidateSha`; nothing is pushed in any of these cases.
  - R3. After the checks of R2, `publish` shall run `git push origin <req.candidateSha>:refs/heads/<cardId>` in the worktree (300 s bound, tree kill), so the commit pushed is the one the scan covered, and then, when R2 found no pull request, `gh pr create --draft` with the `--repo`, `--base`, `--head` and `--title` values of the create of ship (:527) and the `--body` `prBody(<card file text>, cardId, false, cardsDir).body` (:524, the text ship writes for a candidate with no pass verdict; no card file gives the fixed line) (120 s bound, tree kill), and return `{ ok: true, prNumber, detail }` with the number of the open pull request it found or of the one it created (read from `/pull/<n>` in the create's stdout).
  - R4. IF the push or the create times out, ends without an exit code, exits non-zero, or the create's stdout names no pull request number, or anything `publish` calls throws, THEN `publish` shall return `{ ok: false, detail }` naming the call and what it gave, run no further command, and not throw.
  - R5. `publish` shall run no `git add`, no `git commit`, no fetch, no `git merge-tree` and no check-run read, read no verdict, write no merge token, and return no ship sentinel; it does not read `req.timeoutMs`, `req.skipRed`, `req.noAutoMerge` or `req.mergeBy`.
  - R6. docs/ARCHITECTURE.md (Ship path adapters), docs/OPERATIONS.md (Ship gates) and the new changelog.d/T1-SHIP-PUBLISH.md shall carry the texts of Acceptance detail 2.
  - R7. After the pull request checks of R2, `publish` shall call `this.scanCandidate(req.cardId, base, req.candidateSha)` (card T1-SHIP-SCAN) and go on to the push only on `clean` with a receipt whose `head` is `req.candidateSha`, returning `{ ok: false, detail }` with the scan's detail followed by `; nothing pushed` for `finding` and `unavailable`.
  - R8. Every result `publish` returns after a `clean` scan shall carry `scan`, that receipt `{ base, head }`, the failures of R4 after the scan included, and no other result carries `scan`.
acceptance:
  - 1. tests/infra/github-ship-publish.test.ts (new), test "T1-SHIP-PUBLISH acceptance 1 - publish scans the candidate, pushes that commit and opens a draft pull request with the title and body of ship, and runs nothing else". Fixture of Acceptance detail 1 with an empty listing; the result is `ok` true with `prNumber` 42 and `scan` `{ base: <40 d>, head: <40 a> }`; the recorded commands are exactly the seven of detail 1 in order; the `--title` value is `feat: [T1-A]` and the `--body` value is `Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.`, the fixed line of `prBody` for a worktree with no card file; no file exists under the worktree's `.review`, and no merge token is read back (`readMergeToken` gives undefined). Fails on main (no method). [R1] [R2] [R3] [R5] [R7] [R8] [dod arm 2]
  - 2. Same file, "T1-SHIP-PUBLISH acceptance 2 - an open pull request is reused and none is created". A listing with one `OPEN` entry number 7; `ok` true, `prNumber` 7; the commands end with the push and hold no `gh pr create`. Fails on main. [R3] [dod arm 2]
  - 3. Same file, "T1-SHIP-PUBLISH acceptance 3 - each refusal before the push returns ok false, pushes nothing and does not throw". One row per case of R2 - local mode, an absent worktree, a path without the `secretScan` option and one whose `command` is `[]` (no command recorded; the last two give the detail of Acceptance detail 3); no login; no `candidateSha`; a HEAD that is not `candidateSha`; a `gh pr list` that exits 1; a listing that is not JSON; two open pull requests; one `MERGED` pull request; one `CLOSED` pull request; the scan exiting 2, the finding exit code (detail `secret scan exit 2, the finding exit code, on <40 d>..<40 a>; nothing pushed`); the scan timing out (detail `secret scan unavailable: timed out after 1000 ms on <40 d>..<40 a>; nothing pushed`). Each returns `ok` false with a non-empty `detail` and no `scan` key, and no recorded command starts with `git push` or `gh pr create`. Fails on main. [R2] [R4] [R7] [R8] [dod arm 2]
  - 4. Same file, "T1-SHIP-PUBLISH acceptance 4 - a failed, timed-out or thrown push or create returns ok false, runs nothing after it and does not throw". Rows - push exit 1; push `timedOut`; push `exitCode` null; a runner that throws on the push; create exit 1; create `timedOut`; create stdout without `/pull/<n>`. Each returns `ok` false with a `detail` that names `git push` or `gh pr create` and with `scan` `{ base: <40 d>, head: <40 a> }`; after a failed push no `gh pr create` is recorded. Fails on main. [R4] [R8] [dod arm 2]
  - 5. tests/infra/github-ship-scan.test.ts (the scan and its use in `ship`, card T1-SHIP-SCAN), tests/infra/github-ship.test.ts (its :1288-1300 pins the header comment of github-ship.ts and the chain text of the docs), tests/infra/github-ship-merge-refused.test.ts, tests/scenarios/ship-effect-unknown.test.ts, tests/scenarios/journal-owed.test.ts, tests/scenarios/review-rule-ship.test.ts, the two tests that pin the end of the Ship gates section of docs/OPERATIONS.md (tests/scenarios/review-release.test.ts:798-801 and tests/scenarios/review-resolve.test.ts:995-997), tests/surface/budget-doc.test.ts (:31 reads github-ship.ts for budget sentinels), tests/infra/update-json.test.ts (:230-239, the one `Atomics.wait` of github-ship.ts), tests/surface/removed-surface.test.ts (:103-105 reads ship.ts for `gateChecks` and the decoder sentence), tests/surface/prose.test.ts and tests/surface/templates.test.ts pass with no line changed. [R1] [R6] [R7] [dod arm 2]
  - 6. `git diff` against the base shows no change to `ShipOutcomeClass`, `SENTINEL_MAP` or `classifyShipOutput`, no call of `publish` under src, no `publish` on `ScaffoldShipPath` or `DryRunShipPath`, no change to `scanCandidate` or its texts, and no change to `run`, `ship` or `resumeCi` of `GitHubShipPath` (reviewer-verified against the diff). [R1] [R7]
  - 7. docs/ARCHITECTURE.md and docs/OPERATIONS.md carry the texts of Acceptance detail 2, and changelog.d/T1-SHIP-PUBLISH.md holds the entry of Acceptance detail 2 followed by one line feed (reviewer-verified against the diff); tests/surface/changelog-fragments.test.ts passes with the new file. [R6] [dod arm 2]
depends_on: [T1-SHIP-SCAN, T1-CHANGELOG-FRAGMENTS]
budget: 200
size_exception: "approved by Claude and Codex on accepting R5 of T0-CARD-SIZE-150; preserves this pre-existing budget during the limit change"
tdd: true
freeze: true
amended: "2026-12-07, by the owner: split. The draft ready step of `ship` and the `isDraft` field of the pull request listing (R6 to R8 and acceptance 5 to 7 of the first contract) moved to card T1-SHIP-DRAFT-READY, and R9 to R11 became R6 to R8. Five test lines added after this card was written pin the old `--json` list of `gh pr list` (tests/infra/gh.test.ts:302, tests/infra/github-ship.test.ts:1906, :2089, :2217, :2218), and this card forbids changing an existing test line. The stopped candidate also measured 267 changed lines against the budget of 200. Line references were read again at 14d0be5a."
sweep: "Main at 14d0be5a, after T1-SHIP-SCAN (PR 865) and T1-DOD-GATE (PR 867). `git grep -n -w publish -- src/delivery src/probes src/loop` finds the word only in a prompt string (src/loop/run-driver.ts:81) and no method of that name; `OperationKind` holds `publish` for a release operation (src/core/types.ts:768), which this card does not use. `ShipPath` has three methods and the optional `resumeCi` (ship.ts:67-76), and three implementers - `ScaffoldShipPath` (ship.ts:371), `DryRunShipPath` (ship.ts:446) and `GitHubShipPath` (github-ship.ts:310). `publish` uses `GhProbe.login` (gh.ts:240), `GhProbe.resolvePr` (gh.ts:112), `scanCandidate` (github-ship.ts:341) and `prBody` (github-ship.ts:264) as they are; `PublishResult` is a type, so the runtime export list tests/surface/public-surface.txt does not change. Pins that hold - tests/infra/github-ship.test.ts:1288-1300 pins by regex the header comment of github-ship.ts (`-> push -> PR -> CI check runs green`) and the docs (`base sync, push, PR`, `read-only PR reconciliation`), all of which stay; tests/surface/budget-doc.test.ts:31, tests/infra/update-json.test.ts:230-239 and tests/surface/removed-surface.test.ts:103-105 read github-ship.ts or ship.ts as text, and this card adds no budget sentinel, no `Atomics.wait` and no `gateChecks`. `git grep -l GitHubShipPath -- tests` finds 11 test files (github-ship-account, github-ship-merge-refused, github-ship-scan, github-ship-sentinels, github-ship, pr-summary, journal-owed, review-rule-ship, ship-effect-unknown, ship-failure-text, t0-flow); none calls `publish`, and this card does not change `ship`. Docs position - tests/scenarios/review-release.test.ts:798-801 and tests/scenarios/review-resolve.test.ts:995-997 require the Ship gates section of docs/OPERATIONS.md to end with the `aidlc review resolve` paragraph and then the `aidlc review release` paragraph. Measured before the scan gate and the split (never committed), with the new OPERATIONS paragraph at the end of Ship gates, the whole suite (3737 tests) failed only those two files; T1-SHIP-SCAN placed its paragraph (:861) before `Pull request text` (:863), and this card's paragraph goes directly after the scan paragraph. Scan gate (owner decision of 2026-11-17) - T1-SHIP-SCAN added the option `secretScan` and `GitHubShipPath.scanCandidate`; `publish` refuses before any command without a scan command, so this repository, whose aidlc.config.json sets none, runs nothing in `publish`. The push names the scanned commit, `git push origin <sha>:refs/heads/<cardId>`, which git accepts both for a new remote branch and for an existing one it fast-forwards (measured 2026-11-17 with git 2.56 on a scratch bare repository, exit 0 in both), so a branch that moves after the HEAD check cannot carry an unscanned commit to the remote; the ship's own later push `git push -u origin <cardId>` sets the upstream as before. Split - the draft ready step needs `isDraft` in the `--json` list of `gh pr list`, which five existing test lines pin; card T1-SHIP-DRAFT-READY changes that list and those lines, so acceptance 1 here asserts the `--json` flag of the listing and not its value."
forbid:
  - a call of `publish` from src/loop, src/cli or any other source file (T1-SHIP-PUBLISH-WIRE adds the one call)
  - a new `ShipOutcomeClass`, a new sentinel, or a change to `SENTINEL_MAP` or `classifyShipOutput`
  - a commit, a base sync, a fetch, a verdict read, a merge token or a check-run read in `publish`, or a throw out of it
  - a push in `publish` without a clean scan receipt whose `head` is `req.candidateSha`, a push that names the branch instead of that commit, or any command in `publish` when no scan command is configured
  - a change to `scanCandidate`, its result shapes or its texts (T1-SHIP-SCAN)
  - a change to `run`, `ship` or `resumeCi` of `GitHubShipPath`, to src/probes/gh.ts, or to the `--json` list of a `gh` call (card T1-SHIP-DRAFT-READY)
  - an assertion in the new test file on the `--json` value of `gh pr list`
  - a shell string; every call is an argv array through the path's injected runner
  - a change to src/core/types.ts, `PrInfo` or the stored `CardRun`
  - changing a line of an existing test file
  - a change to the R3 policy, REVIEW.md, the review allowances or the card state precedence in src/core/card-machine.ts
  - `Date.now()` or a temporary directory outside `tmpDir` in the new test file, or a process left running
non_goals:
  - calling `publish` from the card runner, and the record of a publish and its receipt on the card run (T1-SHIP-PUBLISH-WIRE)
  - the `isDraft` field of the pull request listing and the step that marks a draft ready before the merge (card T1-SHIP-DRAFT-READY); T1-SHIP-PUBLISH-WIRE, the first caller of `publish`, depends on that card
  - the scan itself and the scan before the ship's own push (T1-SHIP-SCAN)
  - configuring the scan; this repository's aidlc.config.json sets no `github.secretScan` (gitleaks is not on PATH on the owner's machine, checked 2026-11-17), so here `publish` refuses with nothing run and the push stays after the R3 pass until a later change sets the key
  - the `scaffold` and `dry-run` ship paths; they have no `publish`, and a caller that finds none does nothing
  - local mode; `publish` returns `ok` false and runs nothing
  - a base sync or a fetch before the push; the scan's base is the local `refs/remotes/origin/<base>` as the last fetch left it, which can only widen the scanned range, and a candidate that conflicts with the base is pushed as it is, GitHub runs no pull-request workflow on it, and the ship's base sync handles it as today (plans/execution-gate.md, Risks)
  - closing a draft whose card stops, or deleting the pushed branch
  - the request's `timeoutMs`, `skipRed`, `noAutoMerge` and `mergeBy` in `publish`; they are not read
  - README.md; its chain summary of the github path (README.md:10) stays true for `ship`
hygiene: "Line numbers are from main at 14d0be5a. Freeze card - the signature of `publish` and the shape of `PublishResult`, `scan` included, are the contract T1-SHIP-PUBLISH-WIRE builds on; do not change them after the first review. The new test file has its own fixture (a temporary root with `wt/T1-A/.review`, as `fixture` of tests/infra/github-ship.test.ts:36-44, and a scripted runner with only the entries `publish` calls: login, HEAD, `gh pr list`, the base resolve of the scan, the scan, `git push` and `gh pr create`) and records every command as one string. Budget - the stopped run's candidate (RED 93484033 and its uncommitted GREEN) measured 267 changed lines; its publish part is about 202 (130 test, 57 implementation and imports in github-ship.ts, 10 in ship.ts, 5 docs and changelog), and it fits 200 once the ship-only fixture entries and parameters are removed from the test. If the candidate goes past 200 changed lines, stop and ask before cutting a test. Revert table before the first review, each a scratch change restored afterwards - the push moved above the pull request check (3 red on the merged and closed rows); `--draft` dropped (1 red); the create run although an open pull request exists (2 red); the scan call dropped (1, 3 red); the configuration check moved after the login (3 red on the two no-scan rows); the push of `req.cardId` instead of the commit (1 red); `scan` left out of a failed push result (4 red); the try and catch of `publish` dropped (4 red on the throwing runner)."
---

# T1-SHIP-PUBLISH

## Deliverable
The contract and the `github` implementation of a publish step: after a clean secret scan of the candidate range, push that commit and open a draft pull request, without any other part of the ship; with no scan command, push nothing. No caller yet.

## Why
Intent `intent/execution-gate.md`, proposed outcome 3, owner decision of 2026-11-16: the pull request opens as a draft when R3 is requested, so CI runs while R3 reviews. Today the `github` ship path reads the R3 verdict (github-ship.ts:431) before the push (:509) and the CI gate (:538-581), and CI took 14 to 22 minutes on each of the last 21 pull-request runs. Spec `specs/execution-gate.md` R5, R6 and R9. This card freezes the interface; T1-SHIP-PUBLISH-WIRE calls it.

Owner decision of 2026-11-17 (approval of the reviewed plan): the early push happens only when a local secret-scan command is configured and exits 0 on the exact candidate range, with a receipt bound to the candidate and the range; with no scan configured the push stays after the R3 pass. `publish` therefore refuses before any command without a scan command, calls `scanCandidate` of T1-SHIP-SCAN after its pull request checks, pushes the commit the receipt names, and returns the receipt as `scan` for T1-SHIP-PUBLISH-WIRE to store.

`publish` checks the pull request before it scans and pushes, as `ship` does (:447-490), so it never pushes to a branch whose pull request is merged or closed.

Owner decision of 2026-12-07: the card is split. This card keeps `publish`; card T1-SHIP-DRAFT-READY holds the `isDraft` listing field and the change to `ship`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship-publish.test.ts tests/infra/github-ship-scan.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/removed-surface.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every acceptance test above passes and no existing test line changes.

## Acceptance detail

### 1. The fixture and the commands of acceptance 1
A `GitHubShipPath` with `repository: 'o/r'`, a worktree root holding `T1-A`, the option `secretScan: { command: ['scan', '--range={base}..{head}'], timeoutMs: 1000, findingExitCode: 2 }`, and a runner that records each call as `command` and its arguments joined by one space, then answers from a `scriptedRunner`: `gh api user -q .login` gives `alice`, `git rev-parse --verify HEAD` gives 40 `a`, `gh pr list` gives the listing of the test, `git rev-parse --verify --quiet refs/remotes/origin/main^{commit}` gives 40 `d`, `scan` exits 0, `git push` exits 0, `gh pr create` prints `https://github.com/o/r/pull/42`. The request is `{ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: <40 a> }`.

The recorded commands of acceptance 1 are, in order: `gh api user -q .login`; `git rev-parse --verify HEAD`; one `gh pr list` whose arguments start `pr list --repo o/r --state all --head T1-A --base main --json` (the test asserts the `--json` flag and not the field list after it); `git rev-parse --verify --quiet refs/remotes/origin/main^{commit}`; `scan --range=<40 d>..<40 a>`; `git push origin <40 a>:refs/heads/T1-A`; one `gh pr create --draft --repo o/r --base main --head T1-A --title ... --body ...`.

### 2. The document texts
docs/ARCHITECTURE.md, Ship path adapters: the first sentence at :239, "`ShipPath` (`src/delivery/ship.ts`) has three methods: `ship`, `readVerdict`, `readMergeToken`.", becomes "`ShipPath` (`src/delivery/ship.ts`) has three methods, `ship`, `readVerdict` and `readMergeToken`, and the optional method `publish` (card T1-SHIP-PUBLISH), which only `GitHubShipPath` has: in remote mode, and only after the secret scan of `github.secretScan` (card T1-SHIP-SCAN) exited 0 on the candidate range, it pushes that commit and opens a draft pull request, or reuses the open one, with no commit, base sync, verdict read, CI wait or merge, and returns `{ ok, prNumber, detail, scan }` without throwing or printing a sentinel; with no scan command it pushes nothing." The two sentences on `resumeCi` after it stay as they are.

docs/OPERATIONS.md, Ship gates: one new paragraph directly after the paragraph that starts `Secret scan before the push (card T1-SHIP-SCAN).` (:861), with one empty line before and after: "Draft pull requests (card T1-SHIP-PUBLISH). `GitHubShipPath.publish` pushes a committed candidate and opens a draft pull request for it, or reuses the open one, and only after the secret scan of the paragraph above exited 0 on the range from `refs/remotes/origin/<base>` (as the last fetch left it) to the candidate; it pushes that commit by its sha and returns the receipt `{ base, head }` as `scan`. It refuses, with nothing run, outside remote mode, without the worktree, or when `github.secretScan` has no command, and with nothing pushed without a `gh` login, when the worktree HEAD is not the candidate, when the branch's pull request is merged, closed or cannot be resolved, and when the scan finds a secret or cannot run; a failed or timed-out push or create is returned to the caller, never thrown. Nothing calls `publish` until card T1-SHIP-PUBLISH-WIRE."

changelog.d/T1-SHIP-PUBLISH.md (new), this one line and one line feed: "- T1-SHIP-PUBLISH: the ship path interface gains an optional `publish`, and the `github` path implements it: in remote mode, and only after the secret scan of card T1-SHIP-SCAN exited 0 on the candidate range, it pushes that commit and opens a draft pull request, or reuses the open one, with no commit, base sync, verdict read, CI wait or merge, returns the scan receipt, and returns a failure instead of throwing; with no `github.secretScan` command it pushes nothing. Nothing calls `publish` yet, so no ship changes until card T1-SHIP-PUBLISH-WIRE."

### 3. The refusal without a scan command
`publish` on a path without the `secretScan` option, or with an empty `command`, returns `{ ok: false, detail: 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass' }` and records no command.

## PR summary

### What
`ShipPath` gains the optional method `publish`, and `GitHubShipPath` implements it. It pushes a committed candidate and opens a draft pull request, or reuses the open one. Nothing calls it yet.

### Why / Intent
Owner decision of 2026-11-16 (`intent/execution-gate.md`): open the pull request as a draft when R3 is requested, so CI runs while R3 reviews. Owner decision of 2026-11-17: push early only after a clean local secret scan. The draft ready step moved to card T1-SHIP-DRAFT-READY.

### How / Behaviour
`publish` refuses with no command run outside remote mode, without the worktree, or without a `github.secretScan` command. It then checks the `gh` login, HEAD against the candidate, and the branch pull request, which must parse as a PR record. It calls `scanCandidate` and pushes only on a clean receipt. It pushes the scanned commit by its sha, then runs `gh pr create --draft` when no open pull request exists.

### System impact
CLI/API/state compatibility: One new optional interface method and the exported type `PublishResult`; `run`, `ship`, `resumeCi` and every sentinel are unchanged.
Performance and resource lifetime: Not applicable: no caller runs `publish` yet; each of its calls has a bound and a tree kill.
Concurrency and locking: Not applicable: no lock or stored state is added.

### Security
Permissions and trust boundaries: Every call is an argv array through the injected runner, never a shell string.
Untrusted input: The scan detail comes from `scanCandidate`, which keeps the scanner output out of every detail.
Secrets and personal data: No push happens without a clean scan of the exact candidate range; this repository sets no scan command, so here `publish` pushes nothing.
Dependency changes: Not applicable: no package changes.

### Tests and review
New `tests/infra/github-ship-publish.test.ts`, acceptance 1 to 4, scripted runners only.
Failure cases: Each refusal of R2, a scan finding and a scan timeout, and a failed, timed-out, unfinished or thrown push or create.
Evidence and verification limits: The DoD and the guard sweep are in Attempt evidence. No real `gh` or `git push` ran.

### Risk
Low: no source file calls `publish`, so no ship changes.
Failure and detection: `publish` returns `ok` false with a detail that names the call; it never throws.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T1-SHIP-PUBLISH, goal g-20261207085403-450191, plan `plans/execution-gate.md` section 7.

### Docs
`docs/ARCHITECTURE.md` (Ship path adapters), `docs/OPERATIONS.md` (Ship gates) and `changelog.d/T1-SHIP-PUBLISH.md`.

## Attempt evidence

RED receipt: commit 7d958857 (test file only, code of card revision 1's base), `node --test tests/infra/github-ship-publish.test.ts`: tests 4, fail 4, each on `publish is not a function`. The first run's RED commit 93484033 covered the contract before the split.

Budget: 198 added plus deleted lines outside the card file (budget 200).

R3 decision 1 repair (finding `unvalidated-publish-pr`): an OPEN listing entry without a number passed the pull request check, and `publish` pushed and returned no `prNumber`. `publish` now parses the resolved entry with `PrInfo.safeParse`, as `ship` does, and refuses an entry that does not parse, with nothing pushed. Acceptance 3 has the new row `open entry without a number`; it failed before the repair.

| Acceptance | Proof | Result |
|---|---|---|
| 1 | github-ship-publish.test.ts acceptance 1 | pass (DoD exit 0: tests 531, pass 529, fail 0, skipped 2) |
| 2 | github-ship-publish.test.ts acceptance 2 | pass (DoD exit 0: tests 531, pass 529, fail 0, skipped 2) |
| 3 | github-ship-publish.test.ts acceptance 3 | pass (DoD exit 0: tests 531, pass 529, fail 0, skipped 2) |
| 4 | github-ship-publish.test.ts acceptance 4 | pass (DoD exit 0: tests 531, pass 529, fail 0, skipped 2) |
| 5 | the other DoD test files, no existing test line changed | pass (DoD exit 0: tests 531, pass 529, fail 0, skipped 2) |
| 6 | `git diff origin/main` holds no change to `run`, `ship`, `resumeCi`, `scanCandidate`, the sentinels or src/probes/gh.ts, and no call of `publish` | reviewer-verified |
| 7 | docs and changelog texts compared with Acceptance detail 2 by a script (exact match, position after the scan paragraph); changelog-fragments.test.ts | pass (DoD exit 0: tests 531, pass 529, fail 0, skipped 2) |

Guard sweep (each loosened form applied alone to github-ship.ts, `node --test tests/infra/github-ship-publish.test.ts`, restored):

| Guard | Loosened form | Result |
|---|---|---|
| Pull request checks before the push | problem and state checks dropped | red: acceptance 3 |
| `--draft` | dropped | red: acceptance 1 |
| Reuse an open pull request | create run although one is open | red: acceptance 2 |
| Scan call | replaced by a clean receipt | red: acceptance 1, 3, 4 |
| Scan command check first | moved after the login | red: acceptance 3 |
| Push names the commit | push of `req.cardId` | red: acceptance 1 |
| `scan` on a failed push | left out | red: acceptance 4 |
| try and catch | dropped | red: acceptance 3, 4 |
| Remote mode | check dropped | red: acceptance 3 |
| Worktree exists | check dropped | red: acceptance 3 |
| Empty scan command | `!secretScan` only | red: acceptance 3 |
| Login | check dropped | red: acceptance 1, 3 |
| HEAD is the candidate (absent candidate included) | check dropped | red: acceptance 3 |
| Scan status clean | only `none` refused | red: acceptance 3 |
| Listing entry parses as a PR record | a failed parse accepted | red: acceptance 3 |
| Timed out | branch dropped | red: acceptance 4 |
| No exit code | branch dropped | red: acceptance 4 |
| Non-zero exit | branch dropped | red: acceptance 4 |
| Pull request number in the create output | check dropped | red: acceptance 4 |
| Receipt `head` is the candidate | check dropped | equivalent: `scanCandidate` returns the `head` it was given (github-ship.ts:352), and this card may not change it |
