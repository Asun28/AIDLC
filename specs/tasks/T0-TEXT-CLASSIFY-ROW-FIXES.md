---
id: T0-TEXT-CLASSIFY-ROW-FIXES
title: "Nine rows of classify fragments 04 and 05 get the citations, the class and the split that their reviews asked for (issues 982 and 962)"
status: todo
branch: T0-TEXT-CLASSIFY-ROW-FIXES
worktree: D:\wt\AIDLC\T0-TEXT-CLASSIFY-ROW-FIXES
allow_paths:
  - eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv
  - eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-05.csv
  - specs/tasks/T0-TEXT-CLASSIFY-ROW-FIXES.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -F --untracked --all-match -e "card-machine.ts:4 path:src/core/card-machine.ts:5," -e "card-machine.ts:85 path:src/core/card-machine.ts:88 path:" -e "implementer.md:20 path:.claude/agents/implementer.md:21," -e "review-policy.ts:10 path:src/core/review-policy.ts:11," -e "PLAN-aidlc-loop.md:206 path:docs/plans/PLAN-aidlc-loop.md:500 path:docs/plans/PLAN-aidlc-loop.md:287 " -e "PLAN-aidlc-loop.md:300 path:docs/plans/PLAN-aidlc-loop.md:320," -e "PLAN-aidlc-loop.md:409 path:src/core/types.ts:186 path:src/core/types.ts:206," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv && git grep -q -F --untracked --all-match -e "the card,enforceable,proposed:a cards validate rule" -e "the missing seam,convert" -e ",1072,1094,the merge is a new candidate,restates,path:src/loop/card-runner.ts:3722,delete" -e ",1094,1134,DoD and the R2/R3 review run again,restates,path:.claude/skills/aidlc-loop/card-loop.md:79 path:src/loop/card-runner.ts:3722,delete" -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-05.csv
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The seven rows of section Rows for fragment 04 shall each have the added `path:` lines of that section in `evidence`, and no other change (issue 982).
  - R2. The row `record the missing seam on the card` of fragment 05 shall have the class `enforceable`, one `proposed:` check and the action `convert` (issue 962, F36).
  - R3. The row of bytes 1072 to 1134 of `.claude/skills/merge-conflicts/SKILL.md` in fragment 05 shall be two rows that meet at byte 1094, each with the claim and evidence of section Rows (issue 962, F1).
acceptance:
  - "1. reviewer-verified against the diff: R1, and each added line holds at the base 183f90d4 the text that section Rows gives. [R1]"
  - "2. reviewer-verified against the diff: R2 and R3, with the two evidence lines of R3 read at the same base. [R2] [R3]"
  - "3. Issue 982: arm 4 finds the added citations of each of the seven rows of fragment 04, and it exits 1 on the base. [R1] [dod arm 4]"
  - "4. Issue 962: arm 5 finds the new class and action of R2 and both rows of R3, and it exits 1 on the base. [R2] [R3] [dod arm 5]"
  - "5. `inventory.ts check` exits 0 and `text-inventory.test.ts` passes with no line changed. [R1] [R2] [R3] [dod arm 2] [dod arm 3]"
  - "6. Attempt evidence: each mutant alone fails the DoD: the added citations of one row of fragment 04 missing, for each of the seven rows; the class or the action of R2 as before; the first row of R3 ends at byte 1093; the two rows of R3 as one. [R1] [R2] [R3]"
depends_on: []
parallelizable_with: []
budget: 24
tdd: false
forbid:
  - network
  - "a change to an agent-facing file, to `src/` or to another inventory file"
non_goals:
  - "a change of a claim, apart from the split of R3: a claim says what the agent text says, here `effort/family switch on quota` and `DoD and the R2/R3 review run again`"
  - "a new classification of any other row: issue 912 is paused by the owner's ruling P3 of 2026-12-12"
  - "building the check that R2 proposes: phase 2 (issue 913), paused by the same ruling"
hygiene: "tdd false: data rows. A committed test of single rows would fail when `inventory.ts join` deletes the fragments. No behaviour changes, so there is no changelog line."
doc_sync: none
---

# T0-TEXT-CLASSIFY-ROW-FIXES

Issues: 982 and 962. The card closes both.

## Deliverable
The nine rows that the owner deferred on 2026-12-09 hold what the reviews of batches 04 and 05 asked for.

## Rows
The row number is the line of the file before the change. "Text" is what the added line holds at the base.

| Fragment, row | Added evidence | Text |
|---|---|---|
| 04, 11 | `src/core/card-machine.ts:5` | `never decides` |
| 04, 16 | `src/core/card-machine.ts:88` | `state: 'STOP'`, for the stale generation |
| 04, 71 | `.claude/agents/implementer.md:20` | `outside the card file` |
| 04, 107 | `src/core/review-policy.ts:11` | `across script and driver` |
| 04, 116 | `docs/plans/PLAN-aidlc-loop.md:206` and `:500` | 206: `lower review effort as a quota workaround or switch reviewer families`; the review of batch 04 named this line. 500: `quota/expected RED do not trigger uplift`, for a higher effort. Line 230, which the row cites already, holds `Higher effort does not grant approval`. The permitted fallback is the claim of row 117 |
| 04, 130 | `docs/plans/PLAN-aidlc-loop.md:320` | `verifies cleanup and base contents` |
| 04, 164 | `src/core/types.ts:186` and `:206` | `depends_on` and `migration_phase` |

| Fragment 05, row | After |
|---|---|
| 135 | `enforceable`, `proposed:a cards validate rule that a bugfix card whose diagnosis names no regression test states the missing seam`, `convert` |
| 176, bytes 1072 to 1094 | `the merge is a new candidate`, `path:src/loop/card-runner.ts:3722` (`The merge commit is a new candidate`) |
| 176, bytes 1094 to 1134 | `DoD and the R2/R3 review run again`, `path:.claude/skills/aidlc-loop/card-loop.md:79` (`recheck tests and review`) and `path:src/loop/card-runner.ts:3722` (`dodReceipt: undefined`, and `it costs an R2 round and, once R3 has decided, the second R3 decision`) |

## Owner
On 2026-12-24 the owner agreed to correct these nine rows while ruling P3 pauses the classification.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | Each added line of fragment 04 read with `git show 183f90d4:<file>` | Each holds the text of section Rows; for row 116, lines 206, 500, 287 and 230 were read |
| 2 | `card-loop.md:79`, `card-runner.ts:3722` and bytes 1072 to 1134 of the skill read at the same base | They hold the text of section Rows; byte 1094 is the start of ` DoD and` |
| 3 | DoD arm 4 on the base and on the change | Base: exit 1. Change: exit 0 |
| 4 | DoD arm 5 on the base and on the change | Base: exit 1. Change: exit 0 |
| 5 | DoD arms 2 and 3; `git diff --stat` | Exit 0 each; no line of the test or the script changed |
| 6 | 16 mutants, one at a time, then DoD arms 3, 4 and 5 | Each fails. Arm 4 fails for rows 11, 16, 71, 107, 116, 130 and 164, also when only line 206 or only line 500 of row 116, or only line 186 or only line 206 of row 164, is missing. Arm 5 fails for the class, the action, byte 1093 and the single row; arm 3 also fails for byte 1093 |
