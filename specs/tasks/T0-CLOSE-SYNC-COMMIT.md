---
id: T0-CLOSE-SYNC-COMMIT
title: "The close directive of a card that names a verify skill says when to move the skill's sync commit to the merge commit (issue 1468)"
status: merged
branch: T0-CLOSE-SYNC-COMMIT
worktree: D:\wt\AIDLC\T0-CLOSE-SYNC-COMMIT
allow_paths:
  - src/loop/card-closure.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - changelog.d/T0-CLOSE-SYNC-COMMIT.md
  - specs/tasks/T0-CLOSE-SYNC-COMMIT.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/fault-points.test.ts tests/surface/lessons.test.ts tests/surface/changelog-fragments.test.ts tests/surface/card-runner-family.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHILE the `docSync` step is missing, WHEN `doc_sync` or a path of `allow_paths` holds `.claude/skills/verify-`, or `doc_sync` holds "sync commit" in any letter case, the close directive shall carry the sync commit text once.
  - R2. The text shall state (a) that the sync commit moves to the merge commit when the merge changed a covered file or it names a branch commit, (b) that a squash merge drops branch commits, and (c) that a confirmed check comes before the move, and the move before `--doc-sync` or `--all`.
  - R3. For any other card, and once the `docSync` step is recorded, the close directive shall stay as it was before this card.
  - R4. `changelog.d/T0-CLOSE-SYNC-COMMIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/scenarios/card-close-cleanup.test.ts :: T0-CLOSE-SYNC-COMMIT acceptance 1 and 2, the five rows that R1 selects. RED at the first row. [R1] [R2] [dod arm 2]
  - 2. The same test, the two other rows and the assertion after `docSync` is recorded. `lesson-dup.test.ts` passes unchanged and pins the directive of a card that R1 does not select. [R3] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the item the row names. [R1] [R3]
  - 4. Reviewer-verified against the diff: the text in `close` meets R2 and the fragment meets R4. [R2] [R4]
  - 5. The typecheck is clean, and `fault-points.test.ts` passes. It is the check of verify-card-run-writes, which covers `card-closure.ts`. [dod arms 1 and 2]
budget: 60
tdd: true
forbid:
  - network
  - "a new refusal, prompt or flag of `aidlc card close`"
non_goals:
  - "printing the whole `doc_sync` text, asking for `--doc-sync`, or a change to `ui-verify/SKILL.md` or `card-loop.md`: see Decision"
  - "a git check that the sync commit is on the base branch: three of the seven known misses would pass it"
  - "a glob that covers a verify skill and does not name one, such as `.claude/skills/**`: the card gets no text"
  - "docs/OPERATIONS.md and docs/ARCHITECTURE.md in the pull request: `doc_sync` states their sentence"
doc_sync: "At CLOSE on main, in one commit. (1) One sentence in docs/OPERATIONS.md, Closure steps, after `record a step done by hand.`, and in docs/ARCHITECTURE.md, Card state precedence item 5, before the sentence on `followups`: `Until the docSync step is recorded, the close directive says when a verify skill's sync commit moves, for a card whose doc_sync or allow_paths names a .claude/skills/verify-* path or whose doc_sync says sync commit.` (2) .claude/skills/verify-card-run-writes/SKILL.md: the sync commit moves to the merge commit (in sync: no write or journal append changes)."
---

# T0-CLOSE-SYNC-COMMIT

Issue: 1468

## Deliverable
The close directive of a card that names a verify skill says when to move the skill's sync commit to the merge commit.

## Decision
Seven closed cards are known to have missed a closing step. Each step was the sync commit of a verify skill, and R1 selects all seven.
- AIDLC on 8b778dc3: 38 merged cards state a step at CLOSE. Three of 29 sync commit steps were missed, and none of 9 documentation steps.
- MyInspection: pull requests 511, 675, 677 and 712. No `doc_sync` text of these cards names the sync commit, and three say `None after merge.`

R1 selects 58 of 917 merged cards here and 7 of 469 there. The wanted items of the issue:
1. Print a `doc_sync` text that is not empty: not taken. It shows on 698 of the 917 cards and names no step for the four MyInspection cards.
2. Name that text in `close --all`, or ask for `--doc-sync`: not taken, for the same reason. Asking adds a step to the 698 cards.
3. A sentence in `ui-verify/SKILL.md`: not taken. The directive states the same fact when the step is due.
4. The sync commit in the CLOSE list of `card-loop.md`: not taken. Its SHIP section already states the step for CLOSE.

Issue 1052 would remove the closing commit. This card adds no write to that commit. A card for 1052 changes this text when it gives the sync commit another place.

## Mutants
| Id | Change in `close` | Fails |
|---|---|---|
| M1 | `allow_paths` is not read | 1 |
| M2 | a skill path in `doc_sync` does not count | 1 |
| M3 | the words "sync commit" do not count | 1 |
| M4 | letter case counts | 1 |
| M5 | the skill path does not count | 1 |
| M6 | any `verify-` counts | 2 |
| M7 | any skill path counts | 2 |
| M8 | the text stays after `docSync` is recorded | 2 |
| M9 | every card gets the text | 2 |
| M10 | the directive leaves the text out | 1 |
| M11 | the directive holds the text twice | 1 |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
The `dod_command` exits 0. On the RED commit, acceptance 1 fails at its first row.
