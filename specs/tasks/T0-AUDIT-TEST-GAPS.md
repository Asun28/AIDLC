---
id: T0-AUDIT-TEST-GAPS
title: "Tests pin the worktree of every git call of ship and publish, equal and successive deadline extensions, the grace remainder and the effort ladder's progress and harder-problem checks, and report an unavailable process listing as skipped (issues 1103, 1105, 1106, 1110)"
status: merged
branch: T0-AUDIT-TEST-GAPS
worktree: D:\wt\AIDLC\T0-AUDIT-TEST-GAPS
allow_paths:
  - tests/infra/github-ship.test.ts
  - tests/infra/github-ship-publish.test.ts
  - tests/core/deadlines.test.ts
  - tests/scenarios/extend-reason.test.ts
  - tests/core/effort.test.ts
  - tests/infra/stray-processes.test.ts
  - specs/tasks/T0-AUDIT-TEST-GAPS.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-publish.test.ts tests/core/deadlines.test.ts tests/scenarios/extend-reason.test.ts tests/core/effort.test.ts tests/infra/stray-processes.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test starting `acceptance 1 and 3: remote mode` of `tests/infra/github-ship.test.ts` shall assert that every `git` call of `ship` runs with `cwd` equal to the card worktree.
  - R2. Acceptance 1 of `tests/infra/github-ship-publish.test.ts` shall record the `cwd` of each call and assert that every `git` call of `publish` runs with `cwd` equal to the card worktree.
  - R3. Acceptance 2 of `tests/scenarios/extend-reason.test.ts` shall assert that an extension to the current effective deadline is refused with `extension must move the deadline later` and leaves every state file byte-identical.
  - R4. The test `Q25: extensions are explicit, later, and recorded with a reason` of `tests/core/deadlines.test.ts` shall assert that a second extension governs `effectiveGoalDeadline` and that the record of the first extension still returns the first deadline.
  - R5. The test `Q8: admission phases: open, grace, expired` of `tests/core/deadlines.test.ts` shall assert that `checkAdmission` returns `remainingMs` -1 one millisecond after the deadline.
  - R6. A new test of `tests/core/effort.test.ts` shall assert that two same-cause failures, exactly one with progress, in either order, lead to attempt 3 at the baseline with no escalation.
  - R7. The test starting `Q25: the fourth attempt escalates once` of `tests/core/effort.test.ts` shall assert that `harderProblem` false with `limitsPermit` true stops with reason `exhausted`.
  - R8. If the real process listing ends with exit -2 on a host other than win32 or linux, then the real-listing test of `tests/infra/stray-processes.test.ts` shall report itself skipped with a reason.
acceptance:
  - 1. R1 assertion. Mutants K1, K2 and K3 set `cwd` to `this.options.worktreeRoot` on the push (`src/delivery/github-ship.ts:589`), `git add -A` (:492) and `git commit` (:498). Each passes main and fails this test, which names the call. [R1] [dod arm 2]
  - 2. R2 assertion. Mutants K4 and K5 do the same to the push of `publish` (:418) and the base resolve of `scanCandidate` (:367). Each passes main and fails acceptance 1, which names the call. [R2] [dod arm 2]
  - 3. R3 assertion. Mutant K6, `<=` made `<` in `extendDeadline` (`src/core/deadlines.ts:75`), passes main and fails acceptance 2 with `Missing expected exception`. [R3] [dod arm 2]
  - 4. R4 assertion. Mutant K7, `effectiveGoalDeadline` reading `extensions[0]` (:44), passes main and fails with the second deadline expected and the first actual. [R4] [dod arm 2]
  - 5. R5 assertion. Mutant K8, the grace phase returning `remainingMs` 0 (:69), passes main and fails with -1 expected and 0 actual. [R5] [dod arm 2]
  - 6. R6 test. Mutants K9, `&& !prev.progress` dropped, and K10, `!last.progress &&` dropped (`src/core/effort.ts:79`), each pass main and fail the new test with `same-cause-stop`. [R6] [dod arm 2]
  - 7. R7 assertion. Mutant K11, `!justification.harderProblem ||` dropped (:97), passes main and fails with `exhausted` expected and false actual. [R7] [dod arm 2]
  - 8. R8 skip. On Linux, under a preload that sets `process.platform` to `darwin` and a PATH with no `ps`, main reports the test passed after `exit -2`, and the change reports it skipped with the reason. On Windows and Linux the test runs its assertions as before. [R8] [dod arm 2]
  - 9. Every existing test of the DoD files passes. No existing assertion is removed or weakened (reviewer-verified). [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R8] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 37
tdd: false
sweep: "Main 34684061. `grep -n 'cwd:' src/delivery/github-ship.ts`: in remote mode every git call of `ship` and `publish` passes `cwd: wt`; the local merge (:575) and the `symbolic-ref` read (:823) pass `mainRoot` in local mode only, and `acceptance 1: local mode` asserts both. Every `gh` call passes `--repo`. A grep of `tests/` for an early `return` on `process.platform` finds only `stray-processes.test.ts:573`. The issues' focused selection, `tests/core/{deadlines,effort,types}.test.ts` and `tests/scenarios/{deadline,extend-reason,extend-running-card}.test.ts`, passes 105 of 105 on main under each of K6 to K11. The two github-ship files pass 141 of 141 on main under each of K1 to K5."
diagnosis:
  root_cause: "Each test asserted a neighbour of the fact it guards: the fetch and merge-tree `cwd` but no other git call; an earlier deadline but not an equal one; one extension, not two; the grace phase but not its remainder; same-cause failures with equal progress flags; a missing justification or limit, not a missing harder problem. The real-listing test returned early, and `node:test` reports that as a pass."
  same_class: "`publish` pushes from the worktree too (`src/delivery/github-ship.ts:418`): R2. The `gh` calls pass `--repo`, so their `cwd` selects no repository. No other test file returns early on a platform check."
forbid:
  - network
  - "a change under src/ or bin/"
  - "removing or weakening an existing assertion"
non_goals:
  - "issue 1103 item 2: a real push to a local bare remote from a linked worktree (80 to 130 lines by the issue). The scripted `cwd` assertions kill every mutant the issue names. It stays open on issue 1103."
  - "issue 1110 item 2: skip reasons in the CI summary and a rule that each critical contract runs on at least one platform (30 to 60 lines, CI changes). It stays open on issue 1110."
hygiene: "Issues 1103, 1105, 1106 and 1110, from the audit of 34684061. tdd false: the tests pin what main does, so no RED exists on main. Each mutant K1 to K11 is the RED, one line changed and restored (lesson T0-RELEASE-EXTEND-GUARDS). Item 8 is the RED of R8. Prototype on a worktree detached at 34684061, Windows 11, Node 22.23.1: 29 changed lines outside the card file (26 added, 3 deleted) in 6 files; budget 37, ceil(29 x 1.25). DoD on the prototype: exit 0, typecheck and check:tree 470 of 470, tests 211, pass 210, one POSIX-only skip. WSL Ubuntu, Node 24.3.0: the six files pass 209, with 2 Windows-only skips. Each mutant ran alone and failed only its named test. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-AUDIT-TEST-GAPS

Issues: 1103, 1105, 1106, 1110

## Deliverable
Six test files fail on eleven one-line source mutants that main's tests pass, and the real-listing test reports an unavailable listing as skipped.

## Context
The audit of 34684061 found each gap by a mutant that the focused tests passed. The main checkout holds the audit's draft edits for these files. They are a starting point. R1 and R2 widen the issue's push assertion to every git call, because K2, K3 and K5 pass the issue's push-only assertion.

Item 8 evidence, WSL Ubuntu, Node 24.3.0: `node --import <file setting process.platform to darwin> --test-name-pattern "the real listing shows this process"`, PATH an empty directory. Main: `ok`, `receipt: exit -2`, pass 1, skipped 0. Change: `# SKIP process listing executable unavailable on this host`, pass 0, skipped 1.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-publish.test.ts tests/core/deadlines.test.ts tests/scenarios/extend-reason.test.ts tests/core/effort.test.ts tests/infra/stray-processes.test.ts
```
- Expected exit code: 0
- Assertion: the typecheck is clean and every test of the six files passes; each mutant K1 to K11 fails the test its item names.

## Attempt evidence

Attempt 1, Windows 11, base 0190a1ef. Each mutant was applied alone in the card worktree, run against its test file, and restored with `git checkout -- <file>`.

| Item | Proof | Result |
|---|---|---|
| 1 | K1 (:589), K2 (:492), K3 (:498) on `node --test tests/infra/github-ship.test.ts` | Each fails `acceptance 1 and 3: remote mode`; the message names `git push -u origin T1-A`, `git add -A` and the `git commit` line |
| 2 | K4 (:418), K5 (:367) on `node --test tests/infra/github-ship-publish.test.ts` | Each fails acceptance 1; the message names the push and the `rev-parse` base resolve |
| 3 | K6 (deadlines.ts:75) on `tests/scenarios/extend-reason.test.ts` | Acceptance 2 fails with `Missing expected exception.` |
| 4 | K7 (:44) on `tests/core/deadlines.test.ts` | Q25 fails: expected `2026-09-11T04:00:00.001Z`, actual `2026-09-11T04:00:00.000Z` |
| 5 | K8 (:69) on `tests/core/deadlines.test.ts` | Q8 fails: expected -1, actual 0 |
| 6 | K9, K10 (effort.ts:79) on `tests/core/effort.test.ts` | The new test fails with `reason: 'same-cause-stop'` under each |
| 7 | K11 (:97) on `tests/core/effort.test.ts` | Q25 fourth-attempt test fails |
| 8 | WSL Ubuntu, Node 24.3.0, darwin preload, empty PATH, TAP reporter | Base file: `ok`, receipt exit -2, pass 1, skipped 0. Change: `# SKIP process listing executable unavailable on this host`, pass 0, skipped 1 |
| 9 | DoD | tests 211, pass 210, fail 0, skipped 1 (POSIX-only test on Windows); no assertion removed |
| 10 | DoD arm 1 | typecheck and check:tree clean |

Guard sweep:
- The `git ` filter of the R1 and R2 loops. Loosened to match no call, the loops assert nothing, and K1 to K5 survive. With the filter, K1 to K5 fail as listed.
- The skip condition of the real-listing test is the existing condition; only its `return` became `t.skip`. Item 8 shows the difference.

## PR summary

### What
Six test files gain assertions. They now fail on eleven one-line source mutants that main's tests pass.

### Why / Intent
Issues 1103, 1105, 1106 and 1110 found tests that guarded a neighbour of the fact. The real-listing test also reported an unavailable listing as a pass.

### How / Behaviour
Ship and publish tests assert the worktree of every git call. Deadline and effort tests add equal-extension, second-extension, grace remainder, progress and harder-problem checks. The listing test now skips with a reason.

### System impact
No source file changes. Only tests and the card file change.

### Security
No secrets, network or permissions change.

### Tests and review
Each mutant K1 to K11 fails its named test. The DoD passes: 211 tests, 210 pass, 1 platform skip. R3 reviews the candidate.

### Risk
Low. The new assertions pin what main does today.

### Ownership
The aidlc loop owns this card.

### Docs
No behaviour changes, so no document or changelog change.
