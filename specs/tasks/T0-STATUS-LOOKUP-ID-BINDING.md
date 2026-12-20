---
id: T0-STATUS-LOOKUP-ID-BINDING
title: "A status lookup whose argv holds no `{id}` is not run and reads UNKNOWN, so another deployment's success never settles the operation (issue 1294)"
status: todo
branch: T0-STATUS-LOOKUP-ID-BINDING
worktree: D:\wt\AIDLC\T0-STATUS-LOOKUP-ID-BINDING
allow_paths:
  - src/delivery/ops.ts
  - tests/infra/ops.test.ts
  - tests/scenarios/release-async-no-id.test.ts
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-STATUS-LOOKUP-ID-BINDING.md
  - specs/tasks/T0-STATUS-LOOKUP-ID-BINDING.md
dod_command: npm run typecheck && node --test tests/infra/ops.test.ts tests/infra/exec-cmd-argv.test.ts tests/infra/exec-sync-tree.test.ts tests/scenarios/release-async-no-id.test.ts tests/scenarios/release.test.ts tests/scenarios/ops-cwd.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a bound `statusLookup` is empty or has no argv element holding `{id}`, `lookupOperation` shall return UNKNOWN with the Design section's detail and start no process.
  - R2. WHEN `statusLookup` is absent, or an argv element is `{id}` or holds it, `lookupOperation` shall act as on c5a2d262.
  - R3. docs/DELIVERY-OPS.md and its template copy shall state: (a) a `statusLookup` with no element holding `{id}`, an empty one included, is not run; (b) the operation reads UNKNOWN; (c) this card.
  - R4. docs/OPERATIONS.md, binding Rules, and docs/ARCHITECTURE.md, after the release runner paragraph, shall each state: (a) such a lookup is not run; (b) the operation is recorded UNKNOWN; (c) this card.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `T0-STATUS-LOOKUP-ID-BINDING acceptance 1` (tests/infra/ops.test.ts): `[]` and `['status-cmd', '--latest']` read UNKNOWN with the R1 detail and no runner call. `['status-cmd', '--id={id}']` and `['status-cmd', '{id}']` run with `op-1` in place. RED. [R1] [R2] [dod arm 2]
  - 2. `T0-STATUS-LOOKUP-ID-BINDING acceptance 2` (release-async-no-id.test.ts): after the deploy prints `ok id=dep1`, the lookup `status-cmd --latest` would print `dep2 succeeded`. The second `release next` waits on `unknown:<op>`, the record is UNKNOWN with the R1 detail, and only `deploy-cmd` ran. RED. [R1] [dod arm 2]
  - 3. The missing-directory test of ops.test.ts adds `{id}` to its lookup and still reads `status lookup failed`. [R2] [dod arm 2]
  - 4. Every other DoD test passes with no line changed. [R2] [dod arm 2]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails its item. [R1] [R2]
  - 6. Reviewer-verified against the diff: R3, R4 and R5 hold. [R3] [R4] [R5] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-RELEASE-DEPLOY-ADMISSION
budget: 38
tdd: true
diagnosis:
  root_cause: "`lookupOperation` (src/delivery/ops.ts:228-239 on c5a2d262) checks only that `statusLookup` exists (:231). It runs the command even when no element carries the id (:232), so another operation's success settles this one (:237)."
  same_class: "Its two callers, the reconciliation of `release next` (src/loop/release-runner.ts:289) and `aidlc goal reconcile` (src/cli/main.ts:602), record its UNKNOWN detail, so one guard covers both. `executeOperation` takes no `{id}`."
sweep: "`grep -rln` over tests/ for `delivery/ops`, `release-runner`, `DELIVERY-OPS`, `goal reconcile` and `'reconcile'`, plus the references and mentions `aidlc cards impact --worktree` lists for each path except docs/OPERATIONS.md, `_harness.ts` left out: 22 files, 398 tests, 0 fail, 3 skip on the prototype. The impact list is marked incomplete. The full set of 86 files that mention docs/OPERATIONS.md was not run; none holds the text around the changed clause."
forbid:
  - network
  - "a real deploy, migration, rollback, tag or publish command"
  - "setting RELEASE_APPROVAL or AIDLC_RELEASE_APPROVAL"
non_goals:
  - "a schema refusal of such a lookup: `aidlc.ops.json` still loads"
  - "an operation without a provider id (issue 1114): unchanged"
hygiene: "Base: c5a2d262 with the T0-RELEASE-DEPLOY-ADMISSION prototype (local commit 24407ee8). Prototype: 32 lines (src 4, tests 21, docs 6, fragment 1)."
doc_sync: "DELIVERY-OPS.md and its template, line 35. OPERATIONS.md, the binding Rules line. ARCHITECTURE.md, after the T0-RELEASE-DEPLOY-ADMISSION line."
---

# T0-STATUS-LOOKUP-ID-BINDING

Issue: 1294

## Deliverable
A status lookup whose argv holds no `{id}` is not run and reads UNKNOWN, so the success of another deployment never settles the operation.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Issue 1294 was filed at 09:23Z under the owner's account by another session, so it falls under that delegation. Codex's solution (`_local/orch-2026-12-19/solutions/answer-A6.txt`, #1294) is the decision: READY, this card, dispatch 2 after T0-RELEASE-DEPLOY-ADMISSION, no owner question. It authorizes no real release operation.

## Design
After the absent-binding check, `lookupOperation` returns UNKNOWN when no `statusLookup` element holds `{id}`, the empty array included. The detail is `status lookup not run: statusLookup has no {id} argument, so it cannot name the operation`. An element is any argv entry, the command included, as the substitution reads them. RED needs no stand-in: `lookupOperation` and the `staged` fixture exist on c5a2d262.

## Mutants
Each is applied alone to src/delivery/ops.ts.

| Id | Change | Fails |
|---|---|---|
| M1 | no guard | items 1, 2 |
| M2 | only an empty lookup refused | items 1, 2 |
| M3 | only a standalone `{id}` counts | item 1 |
| M4 | every element must hold `{id}` | items 1, 3 |
| M5 | an empty lookup runs | item 1 |

## Order and size
This card runs after T0-RELEASE-DEPLOY-ADMISSION: both change release-async-no-id.test.ts and the docs. The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The budget counts the 32 prototype lines outside this file; run records add 35 to 45. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/ops.test.ts tests/infra/exec-cmd-argv.test.ts tests/infra/exec-sync-tree.test.ts tests/scenarios/release-async-no-id.test.ts tests/scenarios/release.test.ts tests/scenarios/ops-cwd.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; without the guard items 1 and 2 fail.

## PR summary
### What
`lookupOperation` no longer runs a `statusLookup` that holds no `{id}`, an empty one included. The operation reads UNKNOWN with a configuration detail instead.
### Why / Intent
A lookup such as `status-cmd --latest` cannot name the operation, so another deployment's success settled it (issue 1294). A schema refusal was not taken: `aidlc.ops.json` still loads.
### How / Behaviour
After the absent-binding check, one guard returns UNKNOWN when no argv element holds `{id}`. Standalone and embedded placeholders run as before.
### System impact
Both callers, `release next` reconciliation and `aidlc goal reconcile`, record the UNKNOWN detail.
CLI/API/state compatibility: no command, option or record shape changes; such a lookup now reads UNKNOWN.
Performance and resource lifetime: the refused lookup starts no process.
Concurrency and locking: Not applicable: the guard reads the binding only.
### Security
Permissions and trust boundaries: unchanged; the guard runs before any process starts.
Untrusted input: the `statusLookup` argv from `aidlc.ops.json`, checked for a `{id}` element.
Secrets and personal data: none reach the new detail text.
Dependency changes: none.
### Tests and review
`tests/infra/ops.test.ts` acceptance 1 checks refused and accepted forms; `release-async-no-id.test.ts` acceptance 2 checks that `dep2 succeeded` never settles `dep1`.
Failure cases: an empty lookup, `--latest` with no `{id}`, and a missing directory with `{id}`.
Evidence and verification limits: the DoD passed on Windows with Node 22; the full suite runs in CI.
### Risk
Low: one early return in one function.
Failure and detection: a binding without `{id}` waits on `unknown:<op>` with the detail `status lookup not run: statusLookup has no {id} argument`.
Rollback and state recovery: revert the commit; the guard writes no state.
### Ownership
Card T0-STATUS-LOOKUP-ID-BINDING, issue 1294, run by the aidlc loop.
### Docs
docs/DELIVERY-OPS.md and its template, docs/OPERATIONS.md, docs/ARCHITECTURE.md and the changelog fragment.

## Attempt evidence
RED: 9bc3570c, both acceptance tests fail at their deep-equal assertions; the missing-directory test passes (`_local/lanes/T0-STATUS-LOOKUP-ID-BINDING/red.txt`).
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-STATUS-LOOKUP-ID-BINDING acceptance 1`, tests/infra/ops.test.ts | pass |
| 2 | `T0-STATUS-LOOKUP-ID-BINDING acceptance 2`, release-async-no-id.test.ts | pass |
| 3 | `a status lookup whose directory does not exist fails to start and reads as UNKNOWN` | pass |
| 4 | DoD: 112 tests, 0 fail | pass |
| 5 | Guard sweep: M1 and M2 fail items 1 and 2; M3 and M5 fail item 1; M4 fails items 1 and 3 | pass |
| 6 | Reviewer check of R3, R4 and R5 | R3 review |
| 7 | `npm run typecheck`, exit 0 | pass |
