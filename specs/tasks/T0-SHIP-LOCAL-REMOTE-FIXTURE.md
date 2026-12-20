---
id: T0-SHIP-LOCAL-REMOTE-FIXTURE
title: "A test fixture builds a local bare origin, a main checkout and a linked card worktree, and its self-check pushes the card commit over real git (issue 1103)"
status: merged
branch: T0-SHIP-LOCAL-REMOTE-FIXTURE
worktree: D:\wt\AIDLC\T0-SHIP-LOCAL-REMOTE-FIXTURE
allow_paths:
  - tests/infra/ship-remote.ts
  - tests/infra/ship-remote.test.ts
  - specs/tasks/T0-SHIP-LOCAL-REMOTE-FIXTURE.md
dod_command: npm run typecheck && node --test tests/infra/ship-remote.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `localRemote(cardId)` of `tests/infra/ship-remote.ts` shall build, under one `tmpDir` root, a bare origin whose `main` is the main checkout HEAD and a linked worktree of branch `cardId` one commit ahead.
  - R2. The fixture shall place its worktree root in no git checkout.
  - R3. The fixture shall ignore `.review/`, so that a verdict file in the worktree stages nothing.
  - R4. `remoteSha()` shall return the commit that `refs/heads/<cardId>` of the origin names, or undefined while the origin has no such branch.
  - R5. The fixture shall write only under its root, so that removing the root removes the whole fixture.
  - R6. The fixture shall run git only through `git` of `tests/infra/helpers.ts`.
  - R7. The fixture shall take its root only from `tmpDir` of `tests/infra/helpers.ts`.
  - R8. The fixture shall name no network remote.
acceptance:
  - 1. `T0-SHIP-LOCAL-REMOTE-FIXTURE acceptance 1` of `tests/infra/ship-remote.test.ts` passes. Before a push from the worktree, the origin holds the base and no card branch; after it, the card commit. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Attempt evidence: each mutant F1 to F8 of the Mutants section, applied alone to the candidate fixture, fails item 1. [R1] [R2] [R3] [R4] [R5]
  - 3. The typecheck is clean, `check:tree` included. Reviewer-verified against the diff: R6 to R8. [R6] [R7] [R8] [dod arm 1]
depends_on: []
budget: 55
tdd: false
sweep: "On 66f19554 `git grep -n \"'--bare'\" -- tests` finds three inline bare origins (base-sync.test.ts:32 and :231, prepare-start-command.test.ts:38) and one bare clone (finding-identity.test.ts:172). None pairs an origin with a linked card worktree for a ship. This card changes none of them."
forbid: [network]
non_goals:
  - "a ship over the fixture and the origin's card branch at merge time: card T0-SHIP-REVIEWED-REMOTE-SHA"
  - "moving an existing bare-origin fixture onto this one: each keeps its own"
hygiene: "Issue 1103 item 2, audit of 34684061. tdd false: the card adds test code only, so no RED exists on main; the self-check without the fixture fails at module load (red-a.txt). Mutants F1 to F8 replace RED. `check:tree` runs `test-git-helper.test.ts` and `test-temp.test.ts`, which scan the new files. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-SHIP-LOCAL-REMOTE-FIXTURE

Issue: 1103

## Deliverable
`localRemote()` of the new `tests/infra/ship-remote.ts` builds a local bare origin, a main checkout and a linked card worktree. Its self-check pushes the card commit over real git and reads it back from the origin.

## Decision
The owner kept item 2 of issue 1103 open on 2026-12-18: a real push to a local bare remote. The issue comment on PR 1147 records that ruling. FINAL-REPORT.md carried "#1103 item 2" as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues. Codex's solution for #1103 is the decision: class READY, this card first, then T0-SHIP-REVIEWED-REMOTE-SHA. The instruction reopens the held item, and the solution settles its design. The fixture keeps the worktree root outside every checkout, so a push from that root fails. Nothing reaches an external remote.

## Fixture
`localRemote(cardId = 'T1-A')` returns `root`, `origin`, `main`, `wtRoot`, `wt`, `sha`, `mainHead` and `remoteSha`. The root holds `origin.git`, `main` and `wt/<cardId>`. The main checkout commits `.gitignore` with `.review/` and pushes `main` to the origin. `git worktree add -b <cardId>` adds the worktree, and one empty commit there is `sha`. The caller removes `root` with `cleanup`.

## Mutants
Each mutant changes one line of `tests/infra/ship-remote.ts` and fails item 1 at the assertion named.

| Id | Change | Fails at |
|---|---|---|
| F1 | worktree root `main/wt`, inside the main checkout | git finds no repository from the worktree root |
| F2 | `git clone` and `checkout -b` in place of `worktree add` | a linked worktree |
| F3 | no card commit | `sha` differs from `mainHead` |
| F4 | `remoteSha` reads the main checkout's refs | the origin holds the base and no card branch |
| F5 | `.gitignore` without `.review/` | a verdict file stages nothing |
| F6 | `main` not pushed to the origin | the helper's exit-0 assertion on `git rev-parse refs/heads/main`, before the `deepEqual` |
| F7 | the worktree under a second `tmpDir` | cleanup of the root removes the whole fixture |
| F8 | `worktree add --detach`, no branch | the push of `T1-A` |

## Order with other cards
T0-SHIP-REVIEWED-REMOTE-SHA depends on this card. This card adds two new files and changes no existing file, so it shares no hunk with the issue 1116 cards.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype adds 52 lines: 26 in each file. That leaves 47 for run records and R3 repairs. Recent card PRs wrote 30 to 46 lines of run records. Keep the PR summary short before cutting evidence. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/ship-remote.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1103/` on 66f19554, Windows 11, Node 22.23.1, git 2.56.1: DoD exit 0, `check:tree` 470 of 470 (`dod-a.txt`). Each of F1 to F8 failed item 1 at its named assertion (`mutants-a.txt`). Prototype: `proto-A.diff`.
