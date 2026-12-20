---
id: T0-MIGRATION-CREDIT-WITHHELD
title: "`aidlc next` stops a migration goal whose release attempt is delivered and passes no migration stage, because aidlc holds no migration evidence (issue 1209)"
status: merged
branch: T0-MIGRATION-CREDIT-WITHHELD
worktree: D:\wt\AIDLC\T0-MIGRATION-CREDIT-WITHHELD
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/release-lease.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-MIGRATION-CREDIT-WITHHELD.md
  - specs/tasks/T0-MIGRATION-CREDIT-WITHHELD.md
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-terminal-replay.test.ts tests/scenarios/goal-close-stages.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a goal of target `migration` in DELIVER has a delivered release attempt of its generation, `aidlc next` shall save the goal in STOP with reason `capability` and return that stop.
  - R2. The stop detail shall name the attempt, the missing `migration-apply` and `migration-status` results and issue 1209; the next action shall be that of card T0-MIGRATION-EVIDENCE-STOP.
  - R3. The goal shall keep `stages.migration` as stored, and the attempt shall keep its state and disposition.
  - R4. docs/OPERATIONS.md shall state, after the paragraph of card T0-MIGRATION-EVIDENCE-STOP: (a) `aidlc next` stops a migration goal for `capability` when its release attempt is delivered, and the directive of `release-result` is that stop [R1]; (b) the stop names the attempt and the missing `migration-apply` and `migration-status` results [R2]; (c) the attempt keeps its state and disposition, and the migration stage its stored status [R3]; (d) this card and issue 1209. The DELIVER row of the goal state table in docs/ARCHITECTURE.md shall state that a delivered migration attempt stops the goal for `capability`, and name this card. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. New test `T0-MIGRATION-CREDIT-WITHHELD acceptance 1` (release-lease.test.ts) seeds a delivered attempt of a migration goal. Rows `next`, `release-result`, and `release-result` with data `{ target: 'production' }` each get the whole stop text of R1 and R2, `stages.migration` `pending`, and the attempt DONE and `delivered`. RED on 05ae4b05: each row gets `done`. [R1] [R2] [R3] [dod arm 2]
  - 2. Every other DoD test passes unchanged, among them release-terminal-replay.test.ts and goal-close-stages.test.ts. [R1] [dod arm 2]
  - 3. Attempt evidence: each mutant of `hygiene`, applied alone, fails the DoD test named there. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: R4 holds. [R4] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-MIGRATION-EVIDENCE-STOP]
budget: 29
tdd: true
diagnosis:
  root_cause: "`nextInDeliver` (src/loop/controller.ts:532-537) passes `stages[goal.target]` for any delivered attempt of the generation; a delivered migration attempt ran no migration."
  same_class: "`git grep -n \"disposition === 'delivered'\" src/` on 05ae4b05 finds only line 532; `release-result` (:874-893) passes no stage."
sweep: "With card T0-MIGRATION-EVIDENCE-STOP applied, 113 test files from `aidlc cards impact`: 3171 tests, 0 fail, 27 skip."
forbid:
  - network
  - "a real deploy, migration or rollback command"
  - "a production, tag or publish action"
non_goals:
  - "a migration executor, schema changes or real database commands"
  - "a goal already in CLOSE or DONE with `stages.migration` `pass`: it is left as it is"
  - "a `fail` mark on the migration stage: the stage stays unverified"
hygiene: "Prototype on card T0-MIGRATION-EVIDENCE-STOP: 25 lines. Mutants: B1 no check: every row. B2 check on the attempt target: row `{ target: 'production' }`. B3 stop not saved: every row. B4 another next action: every row. controller.ts is not in the verify-card-run-writes coverage."
doc_sync: "OPERATIONS.md after the paragraph of card T0-MIGRATION-EVIDENCE-STOP; ARCHITECTURE.md line 106."
---

# T0-MIGRATION-CREDIT-WITHHELD

Issue: 1209

## Deliverable
A delivered migration attempt no longer passes the migration stage: `aidlc next` stops its goal for `capability`.

## Owner authority
The owner, asun28, authorized this change in the session of 2026-12-20 (about 02:55Z), recorded on issue 1209 as comment 7879349208; it authorizes no production, tag, publish or migration run.

## Design
`nextInDeliver` checks `goal.target` before it credits a delivered attempt, because a `release-result` patch can change the attempt's `target`. A `release-result` report returns the directive of `next`, and an unreported delivered attempt reaches the check before the replay branch. The goal stops through `persistStop`; the check writes no attempt record.

## Shared hunks
Card T0-MIGRATION-EVIDENCE-STOP runs first. On 05ae4b05: controller.ts after line 533; release-lease.test.ts line 45 and a test after that card's tests; the doc_sync lines. Open cards T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON change other sections of both docs. The issue 1221 card changes src/evals/runner.ts only.

## Size estimate
The issue caps the change below 100 lines by `git diff --numstat`, and the card PR counts, run records included. The prototype has 25 lines outside the card file. The card PR changes this file by run records only, which leaves 74 lines for them. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-terminal-replay.test.ts tests/scenarios/goal-close-stages.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on 05ae4b05 every row of item 1 fails.
