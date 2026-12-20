---
id: T0-RECOVERY-AUTH-EXAMPLE
title: "The recovery authorization example in docs/OPERATIONS.md names the candidate digest and the `recover` operation, and a test runs it against the Q22 BREACH (issue 1299)"
status: todo
branch: T0-RECOVERY-AUTH-EXAMPLE
worktree: D:\wt\AIDLC\T0-RECOVERY-AUTH-EXAMPLE
allow_paths:
  - docs/OPERATIONS.md
  - tests/scenarios/release.test.ts
  - changelog.d/T0-RECOVERY-AUTH-EXAMPLE.md
  - specs/tasks/T0-RECOVERY-AUTH-EXAMPLE.md
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/core/authorization.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. docs/OPERATIONS.md, in the paragraph that begins `A BREACH routes to RECOVER`, shall give the example `aidlc authorize recovery --goal <goalId> --candidate <digest> --env production --ops recover --recovery '<json>'`, whose JSON keeps `"procedure":"rollback"`.
  - R2. The same paragraph shall state: (a) an explicit `--ops` list must include the bound role `recover`, as the example's does; (b) `procedure` names the procedure that role runs; (c) `<digest>` is the `candidateDigest` of `aidlc release packet <attemptId>`; (d) that command prints at CHECKPOINT only, so the authorization is recorded there, before `release next` applies the candidate; (e) a record of another digest stops a BREACH with STOP/rollback-auth and runs no rollback; (f) this card and issue 1299.
  - R3. WHEN the R1 example, run through the CLI with `<digest>` `c1`, records the authority of a goal whose `production` attempt reads a BREACH of candidate `c1`, `release next` shall return `recover` and record one rollback operation.
  - R4. WHEN the R1 example is run with `<digest>` `c0` for that attempt, `release next` shall stop it with STOP/rollback-auth, record no rollback operation and name `candidate digest differs` as the only mismatch.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. New test `T0-RECOVERY-AUTH-EXAMPLE acceptance 1` (release.test.ts) reads the R1 example from docs/OPERATIONS.md and runs it through `src/cli/main.ts` once per row. Row `c1` checks R3, row `c0` checks R4. RED on 198b14de: row `c1` stops with `candidate digest differs; operations not covered: recover`. [R1] [R3] [R4] [dod arm 2]
  - 2. The two Q22 tests, the empty operations list included, and every other DoD test pass with no line changed. [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails acceptance 1. [R1] [R3] [R4]
  - 4. Reviewer-verified against the diff: R2 and R5 hold. [R2] [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
budget: 30
tdd: true
diagnosis:
  root_cause: "The example at docs/OPERATIONS.md:302 on 198b14de has no `--candidate` and names `rollback` in `--ops`. `recoverOrStop` (src/loop/release-runner.ts:445) asks for `recover`. `matchesAuthorization` (src/core/authorization.ts:40, :44-47) requires the digest and, for a non-empty list, `recover`."
  same_class: "`grep -rn 'authorize recovery'` over docs/, README.md, templates/ and .claude/ on 198b14de finds this example only. OPERATIONS.md:310 and :1024 state the rule without a command."
forbid:
  - network
  - "a real deploy, migration, rollback, tag or publish command"
  - "setting RELEASE_APPROVAL or AIDLC_RELEASE_APPROVAL"
non_goals:
  - "a change to the matching rules: `matchesAuthorization` and `recoverOrStop` stay as on 198b14de"
  - "a record with no `--ops`: the empty list still matches, and the second Q22 test keeps that case"
  - "the digest after CHECKPOINT: `aidlc release packet` still fails in any other state"
  - "the owner-only rule of card T0-AUTHORIZE-OWNER-ONLY: it denies a session's own tool call, and the test runs the CLI as a child of `node --test`"
hygiene: "Prototype on 198b14de: 25 lines (doc 2, test 22, fragment 1). Each row spawns the CLI once, about 2 s. The prototype also ran health-op, release-reissue, release-machine, checkpoint-packet, settings-deny, doc-claims, command-lines, readme, loop-evidence-docs and approver: 115 tests, 0 fail. `aidlc cards impact` marks its list incomplete."
doc_sync: "OPERATIONS.md line 302, the paragraph that begins `A BREACH routes to RECOVER`."
---

# T0-RECOVERY-AUTH-EXAMPLE

Issue: 1299

## Deliverable
The documented recovery authorization matches a BREACH of the attempt's candidate, so an operator who copies it gets a recovery.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Issue 1299 was filed at 09:25Z under the owner's account by another session, so it falls under that delegation. Codex's solution (`_local/orch-2026-12-19/solutions/answer-A6.txt`, #1299) is the decision: READY, this card, dispatch 7, no owner question. It corrects the instructions for an existing authority. A human still records the same authority. It authorizes no real release operation.

## Design
The new test takes the first code span of docs/OPERATIONS.md that starts `aidlc authorize recovery`. It splits the span on spaces, keeps a single-quoted argument whole, and fills `<goalId>` and `<digest>`. It runs the arguments as `node src/cli/main.ts`, as the `release packet` test does. The Q22 `observing` attempt and its 7.5 BREACH signal follow. RED needs no stand-in: the CLI, the runner and the fixture exist on 198b14de.

## Mutants
Each is applied alone.

| Id | Change | Fails in acceptance 1 |
|---|---|---|
| M1 | example `--ops rollback` | rows `c1`, `c0` |
| M2 | example without `--candidate <digest>` | row `c1` |
| M3 | example `--env staging` | rows `c1`, `c0` |
| M4 | example JSON without `owner` | rows `c1`, `c0` |
| M5 | no digest check at src/core/authorization.ts:40 | row `c0` |

## Order and size
Codex ordered this card after T0-RELEASE-DEPLOY-ADMISSION and T0-STATUS-LOOKUP-ID-BINDING; both have merged. The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The budget counts the 25 prototype lines outside this file; run records add 35 to 45. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release.test.ts tests/core/authorization.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on 198b14de item 1 fails.

## PR summary
### What
The recovery authorization example in `docs/OPERATIONS.md` names the candidate digest and the `recover` operation. A new test runs the example through the CLI against the Q22 BREACH.
### Why / Intent
Issue 1299: the old example had no `--candidate` and named `rollback` in `--ops`. A record made from it matched no BREACH, so the attempt stopped with STOP/rollback-auth.
### How / Behaviour
Only the example and its paragraph change. `matchesAuthorization` and `recoverOrStop` are unchanged.
### System impact
No code, state or transition changes. An operator who copies the example now records an authority that matches.
### Security
Not applicable: no new input, path, secret or dependency. A human still records the same recovery authority.
### Tests and review
New test `T0-RECOVERY-AUTH-EXAMPLE acceptance 1` in `tests/scenarios/release.test.ts`. Mutants M1 to M5 each fail it. DoD passed on Windows 11, Node 22; Linux runs in CI.
### Risk
Low: text and one test. Rollback: revert the commit; no state is left.
### Ownership
Card T0-RECOVERY-AUTH-EXAMPLE, goal g-20261220225744-0e6a6e, issue 1299.
### Docs
`docs/OPERATIONS.md`: the paragraph that begins `A BREACH routes to RECOVER`.

## Attempt evidence
RED 925feda3: rows `c1` and `c0` fail at the kind and mismatch assertions with `candidate digest differs; operations not covered: recover`. Guard sweep: the change adds no code guard; M1 to M5 applied alone fail as the Mutants table states. DoD: 46 pass, 0 fail. The doc paragraph moved from line 302 to 310; its text was unchanged.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 5 | DoD | pass |
| 3 | M1 to M5 applied alone | pass |
| 4 | Docs and fragment in the diff | for R3 |
