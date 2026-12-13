---
id: T0-MOVE-CHECK-CANON-TREE
title: "The move check reads its canonical form from the syntax tree, so the comment, callback and call forms of issue 975 read right"
status: todo
branch: T0-MOVE-CHECK-CANON-TREE
worktree: D:\wt\AIDLC\T0-MOVE-CHECK-CANON-TREE
allow_paths:
  - scripts/move-check.ts
  - tests/infra/move-check.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MOVE-CHECK-CANON-TREE.md
  - specs/tasks/T0-MOVE-CHECK-CANON-TREE.md
dod_command: npm run typecheck && node --test tests/infra/move-check.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `checkMove` shall read `deps.<x>` as `this.<x>` only where that `deps` is the first parameter of the unit's function, not where a nested scope binds `deps`.
  - R2. `checkMove` shall read `deps.<key>` of a call alias as `this.<member>` only where `deps.<key>` is the callee of a call or an optional call.
  - R3. `checkMove` shall read a call of a family function by a free name, an optional call or a call with type arguments included, as `this.<f>` followed by the call's own tokens.
  - R4. When a comment stands beside the dot or the name of `deps.<x>` or of a call alias, `checkMove` shall apply the rewrite and keep the comment as one token.
  - R5. When `checkMove` leaves out the first argument `deps` or `this.<host>` of a family call, it shall keep the comments of that argument and of its comma.
  - R6. `scripts/move-check.ts` shall build the canonical form in one walk of the syntax tree, with no rewrite of a flat token list.
  - R7. `docs/OPERATIONS.md`, Move check, shall state that (a) the check reads these rewrites from the syntax tree, (b) a comment between tokens changes none of them and (c) a `deps` that a nested scope binds stays itself.
  - R8. `changelog.d/T0-MOVE-CHECK-CANON-TREE.md` shall hold one line that states the deliverable.
  - R9. The change shall keep the typecheck green and the result of each case that `tests/infra/move-check.test.ts` holds before this card.
acceptance:
  - 1. Two new tests, `CANON-TREE F22` and `CANON-TREE H13`, hold the forms that let a change pass. Each asserts `failsOn` `Sample.go`. RED on the T0-MOVE-CHECK-RESOLVE state: each fails, `no failure starts with Sample.go` (`red-2.txt`, `cases.txt`). [R1] [R2] [dod arm 2]
  - 2. Three new tests, `CANON-TREE F17`, `CANON-TREE F23 H10` and `CANON-TREE F24`, hold valid moves that the script refuses. The F23 H10 test runs the three comment forms of the issue. RED: each reports `the body differs at token <n>` (`red-2.txt`). [R3] [R4] [R5] [dod arm 2]
  - 3. `CANON-TREE F24` also asserts that a comment after a dropped `this.host` stays, so `f(this.host /* c */, 2)` fails against `this.f(2)`. This passes before the card and guards R5. [R5] [dod arm 2]
  - 4. Every test that the file holds before this card passes with no line changed, `acceptance 2: each rule of the canonical form` included. [R9] [dod arm 2]
  - 5. Reviewer-verified against the diff: the function `canon` is gone, `tokens` builds the canonical form, and the head comment of the script says so. The Move check paragraph makes statements (a) to (c). The fragment is one line that `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7] [R8] [dod arm 2]
  - 6. The typecheck and `npm run check:tree` pass. [R9] [dod arm 1]
depends_on: [T0-MOVE-CHECK-RESOLVE]
budget: 150
tdd: true
diagnosis:
  root_cause: "`canon` (`:288-322` at main 9f663fc3) rewrites the flat token list of a unit after `tokens` has resolved it. It finds `deps.` by token adjacency, takes the token after the dot as the alias key, decides a call by scanning `<` and `>` to a `(`, and drops a first argument by token position. A comment or `?.` breaks the adjacency; a relational `a < b > (c)` reads as a call with type arguments. `hasDeps` (`:407`) is a property of the function, so a callback parameter `deps` reads as `this` too."
  same_class: "`canon` is the only place of these rewrites; `tokens` and its callers `words`, `raw` and `callable` (`:400-430`) are the only consumers. The binding of R1 uses `binder`: this card turns `boundInside`, the scope walk of card T0-MOVE-CHECK-RESOLVE, into it, so `deps` binds as any other name."
sweep: "Lines at main 9f663fc3, `grep -n`; the issue cites them 2 to 30 lines earlier. `src/loop/card-*.ts` holds 75 top-level functions with a first parameter `deps` and no nested binding of `deps`, no `?.<`, no comment at a member dot and no relational compare of a `deps` member. The replay of the 13 merged move commands and the T1-RUNNER-SPLIT-ACT trial passes with this card."
forbid: [network, credentials]
non_goals:
  - "`deps?.<x>`: it stays `deps`, as on main, so such a move is refused"
  - "a destructured `deps` parameter, and `this.<host>` in any place but the first argument"
  - "`new f()` of a family function: it stays `new fam:f()`, so a move of `new this.f()` is refused; main read it as a call, but a method is no constructor"
  - "the name, export and loader forms of issue 975: card T0-MOVE-CHECK-RESOLVE"
  - "a TypeScript form that issue 975 does not name and no family file holds: an R3 finding on such a form becomes a follow-up issue, not a repair round of this card (owner, 2026-12-14, session 462b5ede)"
hygiene: "Issue 975, findings F17, F22, F23, F24 (body) and H10a, H10b, H13 (comment). Prototype on the scratch worktree with T0-MOVE-CHECK-RESOLVE applied, `git diff --numstat` against that state: move-check.ts 40 added 58 deleted, test 34, OPERATIONS 1 and 1, fragment 1: 135 lines against budget 150. Mutants C1 to C6 each fail a test (`mutants-2.txt`). F23 and H10 hold by the tree walk itself, so no single guard of them exists to loosen. Lesson 2026-12-09 T1-RUNNER-SPLIT-CHECK-HOST: read uses and bindings from the syntax tree, not from token offsets; this card applies it to the canonical form."
doc_sync: "docs/OPERATIONS.md, Move check (R7); the head comment of scripts/move-check.ts (R6)."
---

# T0-MOVE-CHECK-CANON-TREE

Issue: 975

## Deliverable
`scripts/move-check.ts` builds the canonical form of a unit from its syntax tree. Two forms no longer let a change pass, and five no longer refuse a valid move.

## Context
The canonical form reads `deps.<x>` as `this.<x>` and a call of a moved function as `this.<f>(`. Main builds it by rewriting tokens. Lesson 2026-12-09 asks for the syntax tree instead, and each finding below is a token rule that misreads one form. This card replaces the token rewrite. It runs after T0-MOVE-CHECK-RESOLVE, whose scope walk `boundInside` it turns into `binder`, and edits the same files.

## Findings
Lines are those of main 9f663fc3. The issue's own line follows in brackets.

| Finding | Form | Kind | Line | Test |
|---|---|---|---|---|
| F22 | a callback parameter `deps` reads as `this` | pass | 301, 407 [272] | CANON-TREE F22 |
| H13 | `deps.callRate < x + 1 > (x)` reads as an alias call | pass | 304-305 [304] | CANON-TREE H13 |
| F17 | `this.f?.<number>(1)` to `f?.<number>(1)` | refuse | 309-312 [280] | CANON-TREE F17 |
| F23 | `this /* c */ .rate` to `deps /* c */ .rate` | refuse | 301 [272] | CANON-TREE F23 H10 |
| H10a | `this /* c */ .rate(x)` to `deps /* c */ .callRate(x)` | refuse | 301 [301] | CANON-TREE F23 H10 |
| H10b | `this./* c */ rate(x)` to `deps./* c */ callRate(x)` | refuse | 302 [302] | CANON-TREE F23 H10 |
| F24 | `this.f(/* c */)` to `f(/* c */ this.host)` | refuse | 313-318 [283] | CANON-TREE F24 |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/move-check.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the five `CANON-TREE` tests and every test the file holds before this card pass.

## Draft evidence
| Check | Result |
|---|---|
| New tests on the T0-MOVE-CHECK-RESOLVE state, `node --test tests/infra/move-check.test.ts` | exit 1; tests 24, pass 19, fail 5 (`red-2.txt`) |
| Same, with the prototype change | exit 0; tests 24, pass 24 (`green-2.txt`) |
| Each assertion with the main, RESOLVE and both-card scripts | the 8 `CANON-TREE` assertions: 1 holds on main and on RESOLVE (item 3), 8 with both cards (`cases.txt`) |
| Mutants C1 to C6 | each fails a test (`mutants-2.txt`) |
| The move-check command of 13 merged move cards and the T1-RUNNER-SPLIT-ACT trial | exit 0, `move check passed`, with both cards (`replay.txt`); the ACT trial on f7a1db77 too (`replay-act-head.txt`) |
| The dod_command, with both cards in the scratch worktree's specs/tasks | exit 0; check:tree 466 pass; tests 28, pass 28 (`dod-2.txt`). `aidlc cards validate --worktree --card T0-MOVE-CHECK-CANON-TREE`: ok, one [CARD-TIER] warn (`validate-2.txt`) |
| Files | `_local/issue-cards-2026-12-13/975/proto-card2.diff` (against the RESOLVE state), `proto-both.diff` |
