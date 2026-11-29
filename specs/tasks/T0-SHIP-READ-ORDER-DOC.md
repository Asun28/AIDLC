---
id: T0-SHIP-READ-ORDER-DOC
title: "docs/ARCHITECTURE.md and docs/OPERATIONS.md state that classifyShipOutput reads a [SHIP-GH-UNAVAILABLE] line before the [SHIP-EFFECT-UNKNOWN] line"
status: todo
branch: T0-SHIP-READ-ORDER-DOC
worktree: D:\wt\AIDLC\T0-SHIP-READ-ORDER-DOC
allow_paths:
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-SHIP-READ-ORDER-DOC.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/ship.test.ts tests/infra/github-ship-account.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/ARCHITECTURE.md`, the item that starts with `ScaffoldShipPath` in backticks and the word `runs`, shall name `[SHIP-GH-UNAVAILABLE]` in the list of its first sentence, directly before `[SHIP-EFFECT-UNKNOWN]`, with a parenthesis that names card T0-SHIP-AUTH-EXIT-CODE and states that a receipt holding it is `pr-failed` and that it is read before every other rule, the `[SHIP-EFFECT-UNKNOWN]` line, the exit-zero contract, a whole-receipt timeout and the saga leg report included.
  - R2. In that item the parenthesis after `[SHIP-EFFECT-UNKNOWN]` shall state that its line is read before the exit-zero contract, a whole-receipt timeout and every other sentinel except `[SHIP-GH-UNAVAILABLE]`, and keep `effect-unknown`, `its line the detail` and card T0-SHIP-TIMEOUT, with every other sentence of the item as on main.
  - R3. `docs/OPERATIONS.md`, Ship gates section, in the paragraph that starts `Every subprocess call of the GitHub ship path has a timeout`, the sentence that starts with `classifyShipOutput` in backticks and `reads that line as` shall state that the line decides before every other rule except the `[SHIP-GH-UNAVAILABLE]` rule of card T0-SHIP-AUTH-EXIT-CODE, and keep the rest of what it says (the class `effect-unknown`, whatever the exit code, a whole-receipt timeout or another sentinel beside the line), with every other sentence of the paragraph as on main.
acceptance:
  - 1. The item of `docs/ARCHITECTURE.md` holds `[SHIP-GH-UNAVAILABLE]` directly before `[SHIP-EFFECT-UNKNOWN]` in the list, with the parenthesis of R1 and each of its points stated, which are the card, the class `pr-failed`, that it is read before every other rule, and the four rules named (reviewer-verified against the diff, point by point, and against `src/delivery/ship.ts:273-306`). [R1] [dod arm 3]
  - 2. The parenthesis after `[SHIP-EFFECT-UNKNOWN]` states R2 and no longer holds the words `every other sentinel, as`, which on main leave out the exception (reviewer-verified against the diff). [R2] [dod arm 3]
  - 3. The sentence of `docs/OPERATIONS.md` states R3, and no longer holds the words `before every other rule, whatever`, which on main leave out the exception (reviewer-verified against the diff). [R3] [dod arm 3]
  - 4. The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- docs/ARCHITECTURE.md docs/OPERATIONS.md`, which shows one hunk in each file, each replacing one line (line 236 of `docs/ARCHITECTURE.md`, and the line of the timeout paragraph of `docs/OPERATIONS.md`, 809 on main at 9085a64b), and the output of `git diff origin/main...HEAD --stat` (three dots, so a base that moved adds no file), which lists those two files and this card file. [R1] [R2] [R3] [dod arm 3]
  - 5. These pass unchanged. `tests/infra/ship.test.ts` pins three sentences of the same item of `docs/ARCHITECTURE.md` (its lines 701 to 705) and the four sentences of the T0-SHIP-SAGA-LEG paragraph of `docs/OPERATIONS.md` (its lines 694 to 699). `tests/scenarios/ship-throw.test.ts`, `tests/scenarios/review-release.test.ts` and `tests/scenarios/review-resolve.test.ts` pin a sentence and the last two paragraphs of Ship gates. `tests/infra/github-ship-account.test.ts`, lines 113 to 151, shows the order the three sentences state, one test for each earlier rule. [R1] [R2] [R3] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes, which holds the prose and module-map tests that read the two files. [dod arm 1] [dod arm 2]
depends_on: []
budget: 10
tdd: false
sweep: "Issue 656, main at 9085a64b. Since PR 653 `classifyShipOutput` reads `[SHIP-GH-UNAVAILABLE]` first (`src/delivery/ship.ts:273`), then the `[SHIP-EFFECT-UNKNOWN]` line (`:280-281`), the exit-0 contract (`:286`), the whole-receipt timeout (`:293`), the saga leg report (`:296`) and the map (`:306`). `git grep -n -E 'before every other|every other sentinel|read first|read before' -- docs/ARCHITECTURE.md docs/OPERATIONS.md` finds nine lines; four state that order, and the other five (`docs/ARCHITECTURE.md:14` and `:237`, `docs/OPERATIONS.md:313`, `:577` and `:651`) are about other reads. `docs/ARCHITECTURE.md:236` says the `[SHIP-EFFECT-UNKNOWN]` line is read before every other sentinel and its list has no `[SHIP-GH-UNAVAILABLE]` (R1, R2). `docs/OPERATIONS.md:809`, which the issue does not name, says the same line is read before every other rule (R3). `docs/OPERATIONS.md:807`, the paragraph of T0-SHIP-AUTH-EXIT-CODE, states the order as the code has it. `docs/OPERATIONS.md:168`, the issue's line 164, holds and stays (non_goals). `git grep -n -E 'every other sentinel|its line the detail|before every other rule|whatever the exit code|classifies output with' -- tests` finds three lines and no pin of the three sentences this card changes: a describe title (`tests/infra/github-ship-account.test.ts:113`) and two sentences about providers (`tests/surface/pre-review.test.ts:1299`, `tests/surface/providers.test.ts:182`). The 97 test files that read either document or run the worktree sweep passed on a prototype of the three sentences at 45877575 (2231 tests, 0 fail, 13 skipped). Overlap: a card for issue 655, in draft on 2026-11-29 and not registered at 9085a64b, rewrites the one line of the paragraph at `docs/OPERATIONS.md:807`; one blank line lies between it and line 809. The todo cards T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN also list both documents; T1-SHIP-PUBLISH adds text to the Ship path adapters list, which holds line 236, and to Ship gates, and states that `SENTINEL_MAP` and `classifyShipOutput` stay as they are, so the three sentences of this card stay true beside it. The second card to ship syncs its base and reruns its DoD."
forbid:
  - network
  - "any change under `src/`, `tests/`, `templates/` or `.claude/`"
non_goals:
  - "the sentence of `docs/OPERATIONS.md` that ends `the whole-receipt timeout are read first, unchanged.` (line 168, the T0-SHIP-SAGA-LEG paragraph): it says the three rules are read before the saga leg report, which holds, and `tests/infra/ship.test.ts:698` pins it, so it stays byte for byte"
  - "the paragraph of `docs/OPERATIONS.md` that starts `The account lookup of the GitHub ship` (line 807), which states the order as the code has it"
  - "the entry of card T0-SHIP-TIMEOUT in `CHANGELOG.md` (line 135), which says `before every other rule`: it records that card as it merged"
  - "a changelog fragment: no behaviour changes"
hygiene: "Docs only, no RED. Before the first R3 each of the three sentences is read against `src/delivery/ship.ts:265-314`, clause by clause (lessons of 2026-11-11, T0-AUDIT-DOC-TRUTH and T0-RELEASE-REPORT-STEP), and the `-U0` diff of each file is read (item 4; lesson of 2026-11-29, T0-CLOSE-LEFTOVER-DIR). No test reads the three sentences, so they are reviewer-verified (lesson of 2026-11-07, T0-CARD-SHORT). Run `npm run check` once before the first R3, because more than 80 test files read `docs/OPERATIONS.md` and 38 read `docs/ARCHITECTURE.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE)."
doc_sync: none
---

# T0-SHIP-READ-ORDER-DOC

## Deliverable
Issue 656. The two documents state the order `classifyShipOutput` has had since PR 653: a `[SHIP-GH-UNAVAILABLE]` line is read first and the `[SHIP-EFFECT-UNKNOWN]` line next. Three statements change in two lines, `docs/ARCHITECTURE.md:236` and `docs/OPERATIONS.md:809`. No code and no test changes.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/ship.test.ts tests/infra/github-ship-account.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts
```
- Expected exit code: 0

## PR summary

### What
This change edits two lines of documentation. It corrects the stated read order of `classifyShipOutput` for two ship sentinels.

### Why / Intent
Issue 656. Since PR 653, `classifyShipOutput` reads a `[SHIP-GH-UNAVAILABLE]` line first. The documents said the `[SHIP-EFFECT-UNKNOWN]` line was first.

### How / Behaviour
`docs/ARCHITECTURE.md` now lists `[SHIP-GH-UNAVAILABLE]` before `[SHIP-EFFECT-UNKNOWN]` and states its class and order. `docs/OPERATIONS.md` now names the one rule that comes before the `[SHIP-EFFECT-UNKNOWN]` rule. No code changes.

### System impact
No runtime behaviour changes. Only the two documents change.

### Security
No security impact. The change adds no command, secret or permission.

### Tests and review
No test reads the three statements, so the reviewer checks them against `src/delivery/ship.ts`. The card DoD passes and `npm run check` passes.

### Risk
Low. Each file has one changed line, and the other sentences stay byte for byte.

### Ownership
Card T0-SHIP-READ-ORDER-DOC owns the change. The ship path code stays with its earlier cards.

### Docs
This change is a docs change. No changelog fragment is necessary, because no behaviour changes.

## Attempt evidence

Docs commit bfcd93ce on base a00557c2 (`origin/main`), Node v22.23.1. `tdd: false`: no RED.

| Item | Check | Result |
|---|---|---|
| 1 | Read the `-U0` diff below; point-by-point check R1 against `src/delivery/ship.ts:270-306` | `[SHIP-GH-UNAVAILABLE]` stands directly before `[SHIP-EFFECT-UNKNOWN]`; all R1 points stated (table below) |
| 2 | Point-by-point check R2; `grep -c 'every other sentinel, as' docs/ARCHITECTURE.md` | R2 points stated; grep count 0 |
| 3 | Point-by-point check R3; `grep -c 'before every other rule, whatever' docs/OPERATIONS.md` | R3 points stated; grep count 0 |
| 4 | `git diff origin/main...HEAD -U0 -- docs/ARCHITECTURE.md docs/OPERATIONS.md`; `git diff origin/main...HEAD --stat` | One hunk in each file, each one line for one line (`@@ -236 +236 @@`, `@@ -813 +813 @@`); stat lists the two docs and this card |
| 5 | DoD arm 3 (`node --test` on the five named files), unchanged test files | exit 0; tests 188, pass 186, fail 0, skipped 2 |
| 6 | DoD arm 1 (`npm run typecheck`) and arm 2 (`npm run check:tree`) | typecheck exit 0; check:tree tests 102, pass 102, fail 0 |

### Point-by-point check (step 2)

| Point | Words of the new sentence | Code line (`src/delivery/ship.ts`) |
|---|---|---|
| R1 card name | "card T0-SHIP-AUTH-EXIT-CODE" | comment at 270 names the card |
| R1 class `pr-failed` | "a receipt that holds it is `pr-failed`" | 273-275: `GH_UNAVAILABLE.test(text)` returns `outcome: 'pr-failed'` |
| R1 read before every other rule | "read before every other rule" | 273 is the first rule after the setup at 266-269 |
| R1 rule: `[SHIP-EFFECT-UNKNOWN]` line | "the `[SHIP-EFFECT-UNKNOWN]` line" | 280-281, after 273 |
| R1 rule: exit-zero contract | "the exit-zero contract" | 286-292, after 273 |
| R1 rule: whole-receipt timeout | "a whole-receipt timeout" | 293, after 273 |
| R1 rule: saga leg report | "the saga leg report included" | 296-305, after 273 (the map at 306-313 also follows) |
| R1 list position | "`[SHIP-GH-UNAVAILABLE]` (...), `[SHIP-EFFECT-UNKNOWN]` (...)" | 273 before 280 |
| R2 before exit-zero contract | "read before the exit-zero contract" | 280-281 before 286 |
| R2 before whole-receipt timeout | "a whole-receipt timeout" | 280-281 before 293 |
| R2 every other sentinel except `[SHIP-GH-UNAVAILABLE]` | "every other sentinel except `[SHIP-GH-UNAVAILABLE]`" | 280-281 before 296 and 306; 273 before 280 |
| R2 kept words | "as `effect-unknown`, its line the detail; card T0-SHIP-TIMEOUT" | 281: `outcome: 'effect-unknown'`, `detail: unknown` (the line); comment 277 names T0-SHIP-TIMEOUT |
| R3 before every other rule except the `[SHIP-GH-UNAVAILABLE]` rule of T0-SHIP-AUTH-EXIT-CODE | "before every other rule except the `[SHIP-GH-UNAVAILABLE]` rule of card T0-SHIP-AUTH-EXIT-CODE" | 273 before 280; 280 before 286, 293, 296, 306 |
| R3 class kept | "reads that line as `effect-unknown`" | 281 |
| R3 exit code kept | "whatever the exit code" | 280-281 test no `exitCode` |
| R3 whole-receipt timeout kept | "a whole-receipt timeout" | 280-281 test no `timedOut`; 293 comes later |
| R3 another sentinel beside the line kept | "or another sentinel beside the line" | 280 finds the line in the whole text, whatever else it holds |

### Diff (step 4)

The OPERATIONS line is 813 on this base, not 809, because main moved since 9085a64b.

```
diff --git a/docs/ARCHITECTURE.md b/docs/ARCHITECTURE.md
index f7074dc9..dc6d72c8 100644
--- a/docs/ARCHITECTURE.md
+++ b/docs/ARCHITECTURE.md
@@ -236 +236 @@ Two records live in git instead, as local refs: `refs/aidlc/candidates/<sha>` ke
-- `ScaffoldShipPath` runs `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/task.ps1 -TaskId <id> -Phase ship [-Base b] [-Local] [-SkipRed] [-NoAutoMerge]` from the main checkout and classifies output with `SENTINEL_MAP`: `[SHIP-EFFECT-UNKNOWN]` (read before the exit-zero contract, a whole-receipt timeout and every other sentinel, as `effect-unknown`, its line the detail; card T0-SHIP-TIMEOUT), `[SHIP-MERGE-FAIL]`, `[CI-GATE-TIMEOUT]`, `[CI-GATE-RED]` family, `[R3-SPEC-BLOCK]`/`[R3-ROUND-CAP]`, the `[R3-*]` no-verdict family, `[SHIP-NO-REVIEWER]`, `[SHIP-PR-*]`, `[SHIP-PUSH-FAIL]`, `[CARD-BUDGET-*]`, `[SHIP-SCOPE-*]`, auth guard text, RED evidence text, secrets, license, verify and DoD failures. The saga leg report comes before the order of the map (card T0-SHIP-SAGA-LEG): it is the last line holding `[SAGA-FAIL]` when, trimmed of white space, it reads `[SAGA-FAIL] <leg>` or `[SAGA-FAIL] <leg> (= first pending leg)`, with `<leg>` exactly one of `card-check`, `DoD`, `verify`, `commit`, `scope-gate`, `budget-gate`, `license-gate`, `leak-gate`, `push+PR`, `R3-review`, `CI-gate`, `merge` and `local-merge`. A report naming `DoD`, `verify`, `license-gate` or `leak-gate` makes that leg's class (`dod-failed`, `verify-failed`, `license-blocked`, `secrets-blocked`) the outcome, with the detail and failing line of that class's rule when the rule matches the output, else the detail `saga leg <leg>`. A report naming another leg, or a between-legs failure `[SAGA-FAIL] <operation>; first pending leg after it = <leg>`, keeps the license, secrets, verify and DoD text rules from deciding; any other last `[SAGA-FAIL]` line, or none, leaves the map unchanged. It reads `<worktree>/.review/<branch>.json` and `.rounds`, the RED receipt `.review/<id>.red` and the merge token `.git/scaffold-merged/<id>`.
+- `ScaffoldShipPath` runs `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/task.ps1 -TaskId <id> -Phase ship [-Base b] [-Local] [-SkipRed] [-NoAutoMerge]` from the main checkout and classifies output with `SENTINEL_MAP`: `[SHIP-GH-UNAVAILABLE]` (card T0-SHIP-AUTH-EXIT-CODE: a receipt that holds it is `pr-failed`, read before every other rule, the `[SHIP-EFFECT-UNKNOWN]` line, the exit-zero contract, a whole-receipt timeout and the saga leg report included), `[SHIP-EFFECT-UNKNOWN]` (read before the exit-zero contract, a whole-receipt timeout and every other sentinel except `[SHIP-GH-UNAVAILABLE]`, as `effect-unknown`, its line the detail; card T0-SHIP-TIMEOUT), `[SHIP-MERGE-FAIL]`, `[CI-GATE-TIMEOUT]`, `[CI-GATE-RED]` family, `[R3-SPEC-BLOCK]`/`[R3-ROUND-CAP]`, the `[R3-*]` no-verdict family, `[SHIP-NO-REVIEWER]`, `[SHIP-PR-*]`, `[SHIP-PUSH-FAIL]`, `[CARD-BUDGET-*]`, `[SHIP-SCOPE-*]`, auth guard text, RED evidence text, secrets, license, verify and DoD failures. The saga leg report comes before the order of the map (card T0-SHIP-SAGA-LEG): it is the last line holding `[SAGA-FAIL]` when, trimmed of white space, it reads `[SAGA-FAIL] <leg>` or `[SAGA-FAIL] <leg> (= first pending leg)`, with `<leg>` exactly one of `card-check`, `DoD`, `verify`, `commit`, `scope-gate`, `budget-gate`, `license-gate`, `leak-gate`, `push+PR`, `R3-review`, `CI-gate`, `merge` and `local-merge`. A report naming `DoD`, `verify`, `license-gate` or `leak-gate` makes that leg's class (`dod-failed`, `verify-failed`, `license-blocked`, `secrets-blocked`) the outcome, with the detail and failing line of that class's rule when the rule matches the output, else the detail `saga leg <leg>`. A report naming another leg, or a between-legs failure `[SAGA-FAIL] <operation>; first pending leg after it = <leg>`, keeps the license, secrets, verify and DoD text rules from deciding; any other last `[SAGA-FAIL]` line, or none, leaves the map unchanged. It reads `<worktree>/.review/<branch>.json` and `.rounds`, the RED receipt `.review/<id>.red` and the merge token `.git/scaffold-merged/<id>`.
diff --git a/docs/OPERATIONS.md b/docs/OPERATIONS.md
index bbbde270..fa4a3021 100644
--- a/docs/OPERATIONS.md
+++ b/docs/OPERATIONS.md
@@ -813 +813 @@ The account lookup of the GitHub ship, `gh api user -q .login`, reads only exit
-Every subprocess call of the GitHub ship path has a timeout (card T0-SHIP-TIMEOUT). `git add -A`, `git diff --cached --quiet`, `git commit` and the local-mode `git merge --no-ff --no-edit` get 60 seconds, `git push` 300 seconds, and `gh pr create`, `gh pr merge`, and the `gh pr view <n> --json body` and `gh pr edit <n> --body` of the text of a reused pull request (card T0-PR-SUMMARY-REUSED) 120 seconds, each under a tree kill; the probe calls keep their own bounds. A request `timeoutMs` that is a whole number from 1 to 2147483647 caps each of these nine calls and is never a deadline of the whole ship, so the CI wait keeps `github.ciTimeoutMs`. A view or edit of the text of a reused pull request that timed out or ended without an exit code is one `PR body: not updated` line and the ship goes on (see Pull request text). A push, PR create or merge (the local merge included) that timed out, whatever its exit code (a tree kill on Windows ends it with exit 1), or that ended without an exit code may have taken effect: the ship ends with `[SHIP-EFFECT-UNKNOWN] <command> timed out after <n> ms; it may have taken effect` (or `ended without an exit code`), naming the PR when one is known, and runs no later step. `classifyShipOutput` reads that line as `effect-unknown` before every other rule, whatever the exit code, a whole-receipt timeout or the sentinels beside it. The runner completes the pool request of such a ship, writes the run as `WAIT` with the operation result owed, marks the merge operation `UNKNOWN` with that line as its error, journals the result, counts no attempt and returns a `wait` on `operation:<opId>`: look the outcome up, record it with `aidlc ops reconcile <opId> --status succeeded|failed|cancelled`, and `aidlc card next <card>` ships again under a new operation. On the remote path a merged PR ends that ship at the PR lookup and an open PR is reused, and in local mode git answers a repeated local merge with `Already up to date.`, so no second PR or merge is made. While the operation is `running` or `UNKNOWN` the card stays in WAIT. A run superseded or stopped during such a ship keeps the newer candidate or the stop, and its operation is `UNKNOWN`, not `failed`. A numeric non-zero exit, a spawn error included, keeps its sentinel as before. A `git add`, staged-diff read or `git commit` that timed out or ended without an exit code, or a staged-diff read with an exit code other than 0 or 1, ends the ship with `[SHIP-COMMIT-FAIL]` naming the command, before any commit or remote call. Known limitation: a scaffold ship that timed out as a whole is still `unclassified`, marks its pool request lost and records its operation `failed` although `task.ps1` may have merged; a follow-up card covers the scaffold path.
+Every subprocess call of the GitHub ship path has a timeout (card T0-SHIP-TIMEOUT). `git add -A`, `git diff --cached --quiet`, `git commit` and the local-mode `git merge --no-ff --no-edit` get 60 seconds, `git push` 300 seconds, and `gh pr create`, `gh pr merge`, and the `gh pr view <n> --json body` and `gh pr edit <n> --body` of the text of a reused pull request (card T0-PR-SUMMARY-REUSED) 120 seconds, each under a tree kill; the probe calls keep their own bounds. A request `timeoutMs` that is a whole number from 1 to 2147483647 caps each of these nine calls and is never a deadline of the whole ship, so the CI wait keeps `github.ciTimeoutMs`. A view or edit of the text of a reused pull request that timed out or ended without an exit code is one `PR body: not updated` line and the ship goes on (see Pull request text). A push, PR create or merge (the local merge included) that timed out, whatever its exit code (a tree kill on Windows ends it with exit 1), or that ended without an exit code may have taken effect: the ship ends with `[SHIP-EFFECT-UNKNOWN] <command> timed out after <n> ms; it may have taken effect` (or `ended without an exit code`), naming the PR when one is known, and runs no later step. `classifyShipOutput` reads that line as `effect-unknown` before every other rule except the `[SHIP-GH-UNAVAILABLE]` rule of card T0-SHIP-AUTH-EXIT-CODE, whatever the exit code, a whole-receipt timeout or another sentinel beside the line. The runner completes the pool request of such a ship, writes the run as `WAIT` with the operation result owed, marks the merge operation `UNKNOWN` with that line as its error, journals the result, counts no attempt and returns a `wait` on `operation:<opId>`: look the outcome up, record it with `aidlc ops reconcile <opId> --status succeeded|failed|cancelled`, and `aidlc card next <card>` ships again under a new operation. On the remote path a merged PR ends that ship at the PR lookup and an open PR is reused, and in local mode git answers a repeated local merge with `Already up to date.`, so no second PR or merge is made. While the operation is `running` or `UNKNOWN` the card stays in WAIT. A run superseded or stopped during such a ship keeps the newer candidate or the stop, and its operation is `UNKNOWN`, not `failed`. A numeric non-zero exit, a spawn error included, keeps its sentinel as before. A `git add`, staged-diff read or `git commit` that timed out or ended without an exit code, or a staged-diff read with an exit code other than 0 or 1, ends the ship with `[SHIP-COMMIT-FAIL]` naming the command, before any commit or remote call. Known limitation: a scaffold ship that timed out as a whole is still `unclassified`, marks its pool request lost and records its operation `failed` although `task.ps1` may have merged; a follow-up card covers the scaffold path.
```

A script compared each removed line with its added line. In `docs/ARCHITECTURE.md` the lines differ only from character 234 to the common suffix of 1479 characters, inside the first sentence of the item. In `docs/OPERATIONS.md` they differ only from character 1301 to the common suffix of 1384 characters, inside the `classifyShipOutput` sentence. Nothing else differs.

```
 docs/ARCHITECTURE.md                  |  2 +-
 docs/OPERATIONS.md                    |  2 +-
 specs/tasks/T0-SHIP-READ-ORDER-DOC.md | 98 +++++++++++++++++++++++++++++++++++
 3 files changed, 100 insertions(+), 2 deletions(-)
```

### npm run check (step 5)

On commit bfcd93ce, Node v22.23.1: exit 0; tests 4658, suites 344, pass 4619, fail 0, cancelled 0, skipped 39, todo 0.
