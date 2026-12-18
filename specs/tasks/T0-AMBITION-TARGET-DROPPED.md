---
id: T0-AMBITION-TARGET-DROPPED
title: "aidlc audit verify warns AMBITION_TARGET_DROPPED, with both sequence numbers and the count, when a card projection leaves out or defers a within-scope target of its assessed plan (issue 1130)"
status: todo
branch: T0-AMBITION-TARGET-DROPPED
worktree: D:\wt\AIDLC\T0-AMBITION-TARGET-DROPPED
allow_paths:
  - src/audit/verifier.ts
  - tests/scenarios/ambition-projection-report.test.ts
  - tests/scenarios/audit.test.ts
  - changelog.d/T0-AMBITION-TARGET-DROPPED.md
  - specs/tasks/T0-AMBITION-TARGET-DROPPED.md
dod_command: npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `verifyAudit` shall read an assessment of a `PLAN_INVOKED` or `CARDS_PROJECTED` event only when `data.assessment` has a `binding` of string `goalId`, number `generation`, number `revision` and string `requestHash`, and `targets`, an array of objects each with a string `id` and a string `disposition`. Any other event is unassessed.
  - R2. WHEN the chain of the goal journal verifies, `verifyAudit` shall match each assessed `CARDS_PROJECTED` event to the latest earlier assessed `PLAN_INVOKED` event without `failed: true` whose `binding` is equal in all four fields.
  - R3. WHEN the matched plan names a `within-scope` target id that the projection does not name as `within-scope`, `verifyAudit` shall add one finding for the pair, of severity `warn` and code `AMBITION_TARGET_DROPPED`.
  - R4. The R3 detail shall be the form under Deliverable below. It shall name the seq of the projection, the count of the R3 ids and the seq of the plan. It shall hold no request text, target id, target text or judge field.
  - R5. `verifyAudit` shall add no `AMBITION_TARGET_DROPPED` for reordered or added targets, a projection with no matched plan, an unassessed event, or a journal whose chain does not verify.
  - R6. The finding shall not change the audit level, the exit status of `aidlc audit verify`, or what `plan-produced` and `cards-projected` accept and journal.
  - R7. `changelog.d/T0-AMBITION-TARGET-DROPPED.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ambition-projection-report.test.ts`, new, the test `T0-AMBITION-TARGET-DROPPED acceptance 1`, two rows on the enrolled T1 fixture of that file. `plan-produced` carries one `within-scope` depth target `freshness`. `cards-projected` for T1-A carries, in row a, `types: []`, `targets: []` and `noneReason: "covered"`, and in row b `freshness` as `deferred`. The controller accepts both reports. `verifyAudit` gives exactly one finding, the R4 detail with the seq of each event, and the level `traceable`. `aidlc audit verify --goal <id>`, run through `runCliInProcess`, exits 0 with the same level and findings in its JSON. RED on 02af468e, Windows, Node 22.23.1: exit 1, `deepStrictEqual`, actual `[]`. [R2] [R3] [R4] [R6] [dod arm 2]
  - 2. `tests/scenarios/audit.test.ts`, new, the test `T0-AMBITION-TARGET-DROPPED acceptance 2`, on journals written with `Journal.append`. These give no `AMBITION_TARGET_DROPPED` and no block: targets reordered; a target added; a projection with no plan; projections of another revision and of another generation; a later plan of the same binding that leaves the target out; a plan with no assessment, a `failed: true` plan with one, and a projection with none; payloads whose assessment is a string, whose `binding` is null, whose target has a number `id` or is null, and whose `targets` is a string. A plan with targets a and b and a projection with a and b `deferred` give exactly one R4 detail, with projection seq 1, count 1 and plan seq 0. The same pair with the plan line changed gives a `JOURNAL_CHAIN` block and no `AMBITION_TARGET_DROPPED`. RED on 02af468e: the pair gives `[]`. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 3. Existing tests, unchanged. Every other test of both files passes, the T1-AMBITION-PROJECTION-REPORT and Q12 tests included. No existing line of a test file changes; reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R6] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. N1 events read from a broken chain: item 2. N2 targets compared in order: item 2. N3 an added target counted: item 2. N4 the binding ignored: item 2. N5 the first plan kept, not the latest: item 2. N6 a `failed: true` plan matched: item 2. N7 a `deferred` target counted as kept: items 1 and 2. N8 target ids in the detail: items 1 and 2. N9 severity `block`: items 1 and 2. N10 `targets` read as an array of any value: item 2. [R1] [R2] [R3] [R4] [R5] [R6]
  - 5. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 84
tdd: true
diagnosis:
  root_cause: "The controller checks each assessment alone. `plan-produced` validates the plan assessment (src/loop/controller.ts:736) and journals it in `PLAN_INVOKED` (:742). `cards-projected` validates the projection assessment against the projected cards (:764) and journals it in `CARDS_PROJECTED` (:772). Neither compares the two. `verifyAudit` (src/audit/verifier.ts:83) reads the events of a verified chain (:87) and has no check that reads an assessment. A projection that drops a within-scope target of its plan therefore audits as `traceable` with no finding."
  same_class: "No other code reads a journaled assessment: `git grep` finds `PLAN_INVOKED` and `CARDS_PROJECTED` data written only at src/loop/controller.ts:742, :747 and :772, and read nowhere in src/ or bench/. Other cross-event checks of `verifyAudit` (terminal accounting at src/audit/verifier.ts:106, merge facts, stale evidence) read only events of a verified chain, as this one does. The plan assessment is validated without cards (controller.ts:736), so its within-scope targets name no acceptance entry; the comparison uses target ids only."
sweep: "Base: main 02af468e; src/audit/verifier.ts, src/loop/controller.ts, src/cli/main.ts and both test files read with `git grep -n` on it. The issue reviewed 34684061, where `verifyAudit` was at verifier.ts:84; it is at :83 on 02af468e. The prototype ran on 02af468e: the DoD passed, exit 0. `aidlc cards impact` lists 13 other test files that import `verifyAudit` (tests/infra/journal, tests/surface/verifier and verifier-binding, and ten under tests/scenarios/) and mentions tests/surface/task-ps1-argv. The prototype ran all 14: 251 pass, 1 skipped on Windows by design; run them again before R3. No open card holds a path of allow_paths: T0-PATH-OVERLAP-RULE, T0-REGISTRY-ID-INDEX, T0-PREPARE-MODULES-LINK, T0-EVAL-CASE-REPLAY, T0-HEALTH-SAMPLE-WINDOW, T0-QUOTA-HEADER-DELAY, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE and T0-PLAN-BOOKKEEPING-STALL, drafted with this card. The fix does not export from src/artifacts/ambition.ts: src/index.ts re-exports that file, so an export would change tests/surface/public-surface.txt, held by T0-RELEASE-TERMINAL-REPLAY. The doc_sync files stay out of allow_paths. docs/OPERATIONS.md is in the allow_paths of T0-PREPARE-MODULES-LINK and docs/ARCHITECTURE.md in those of T0-PATH-OVERLAP-RULE; CLOSE edits them on main."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
  - "a change to src/artifacts/ambition.ts, to the assessment form or to what the controller accepts"
  - "a paid model call"
non_goals:
  - "a rename of a target: it counts as a dropped target, and the warning stays advisory"
  - "a block finding, a change of the audit level or exit status, or a refusal of `cards-projected`"
  - "the frozen assessment schema, experiment enrollment, scope decisions and the keep rule"
  - "target ids, request text or judge fields in the warning: the owner reads the two events by their seq"
  - "a projection whose plan has another binding, such as one before a revision or a resume"
hygiene: "Issue 1130, the proposed change and its acceptance. A target that becomes `owner-decision` counts as dropped, as the issue compares the sets of within-scope ids. Prototype on 02af468e: 67 changed lines outside the card file (src/audit/verifier.ts 16, ambition-projection-report.test.ts 16, audit.test.ts 34, the fragment 1). Budget 84 is 125% of 67, rounded up, and under the issue cap of 130. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-AMBITION-TARGET-DROPPED tests/scenarios/ambition-projection-report.test.ts tests/scenarios/audit.test.ts` exits 1, 2 of 2 fail as items 1 and 2 state. Each mutant of item 4 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `aidlc cards impact` lists for verifier.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T0-BASE-SYNC-CLEAN-MERGE (the tests make no git commit; the CLI run reads git only)."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, line 889, the `verify` findings: add `AMBITION_TARGET_DROPPED` to the warnings, with one sentence on the match and the detail. docs/OPERATIONS.md, Ambition assessment, after the line `The check is structural.`: `aidlc audit verify` warns when a projection drops or defers a within-scope target of its plan, and the warning is advisory. docs/ARCHITECTURE.md, line 240, item 3: a warning does not change the level. changelog.d/T0-AMBITION-TARGET-DROPPED.md."
---

# T0-AMBITION-TARGET-DROPPED

Issue: 1130

## Deliverable
The owner sees when a stronger check the planner proposed does not survive card projection. `aidlc audit verify` warns `AMBITION_TARGET_DROPPED` with the seq of both events and the count. The level and the exit status do not change. The detail has this form:

`CARDS_PROJECTED #<projection seq> drops or defers <n> within-scope target(s) of PLAN_INVOKED #<plan seq>`

## Context
An enrolled goal journals an ambition assessment with its plan and another with its card projection. The controller validates each one alone. The issue's reproduction plans one within-scope target, `freshness`, and projects no target. The audit gives `traceable` with no finding. This card compares the within-scope target ids of a projection with those of its latest assessed plan of the same binding. It reads only a verified chain and skips any payload it cannot read.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 02af468e they fail as each states. Item 3 holds every existing test of the DoD files.

## PR summary

### What
`aidlc audit verify` now warns `AMBITION_TARGET_DROPPED` when a card projection leaves out or defers a within-scope target of its plan. The detail is `CARDS_PROJECTED #<seq> drops or defers <n> within-scope target(s) of PLAN_INVOKED #<seq>`. Before, the same journal gave `traceable` with no finding.

### Why / Intent
Issue 1130. The controller validates the plan assessment and the projection assessment alone, so a stronger check the planner proposed could vanish without notice. A refusal of `cards-projected` was not taken: the card keeps the warning advisory.

### How / Behaviour
`verifyAudit` reads the events of a verified chain only. It parses each assessment with a small zod schema and skips any payload that does not parse. Each assessed `CARDS_PROJECTED` is compared with the latest earlier assessed `PLAN_INVOKED` that is not `failed: true` and has an equal binding, by target id sets. The count is the number of distinct within-scope ids of the plan that the projection does not name as within-scope.

### System impact
CLI/API/state compatibility: one new warning code; the audit level, the exit status and the stored records do not change.
Performance and resource lifetime: one pass over the events already read; no new file, process or lock.
Concurrency and locking: Not applicable: the check reads the events in memory.

### Security
Permissions and trust boundaries: Not applicable: no new command or permission.
Untrusted input: journal payloads; a payload of another form is unassessed, and the detail holds only two numbers and a count.
Secrets and personal data: the detail holds no request text, target id or judge field.
Dependency changes: none; `zod` is already a dependency.

### Tests and review
`ambition-projection-report.test.ts` acceptance 1 drives the controller and the CLI on two projections. `audit.test.ts` acceptance 2 covers 13 journals with no warning, one pair with the warning, a tampered chain, and a plan that repeats one id.
Failure cases: reordered and added targets, other bindings, later plans, failed or unassessed plans, and malformed payloads.
Evidence and verification limits: the DoD passed on Windows, Node 22, on the candidate; CI runs the full suite.

### Risk
Low. The finding is a warning only.
Failure and detection: a false warning shows in the `findings` of `aidlc audit verify`; the level stays.
Rollback and state recovery: revert the commit; no state is left behind.

### Ownership
Card T0-AMBITION-TARGET-DROPPED, issue 1130.

### Docs
`changelog.d/T0-AMBITION-TARGET-DROPPED.md`. CLOSE edits `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` on main as the card's `doc_sync` says.

## Attempt evidence
RED: commit 57fa9120 on base b285750b, Windows, Node 22. `node --test --test-name-pattern T0-AMBITION-TARGET-DROPPED tests/scenarios/ambition-projection-report.test.ts tests/scenarios/audit.test.ts` exits 1; acceptance 1 gets `[]` for the expected finding with seq 3 and 2; acceptance 2 gets `[]` for the pair.

Changed lines outside the card file: 82 of budget 84 against base b285750b (src/audit/verifier.ts 18, ambition-projection-report.test.ts 16, audit.test.ts 47, the fragment 1; no line deleted).

R3 decision 1 blocked: a plan that repeats a within-scope id counted it twice, where R4 asks for the count of ids. Repair: RED commit 331a1c90 adds that journal to acceptance 2 and fails with count 2; the fix counts distinct ids with a `Set`. The repair hunk takes the plan's within-scope ids less those the projection keeps. Input forms: distinct ids (the pair of acceptance 2 and both rows of acceptance 1, count 1); a repeated id (the new row of acceptance 2, count 1); none dropped (the reordered and added rows, no finding). The same class has no other site: the projection ids are only tested with `includes`, which a repeat does not change.

| Item | Proof | Result |
|---|---|---|
| 1 | `ambition-projection-report.test.ts` `T0-AMBITION-TARGET-DROPPED acceptance 1` | pass |
| 2 | `audit.test.ts` `T0-AMBITION-TARGET-DROPPED acceptance 2` | pass |
| 3 | every other test of both files in the DoD; tests diff adds lines only | pass |
| 4 | mutant sweep below | each mutant fails its named tests |
| 5 | `changelog.d/T0-AMBITION-TARGET-DROPPED.md`; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck`, `check:tree` included: 470 pass | pass |

The 14 other test files `aidlc cards impact` lists ran on the candidate: 251 pass, 1 skipped, 0 fail.

Mutant and guard sweep (each alone on src/audit/verifier.ts, then restored; both new tests run):
- N1 events from a broken chain: acceptance 2 fails.
- N2 targets compared in order: acceptance 2 fails.
- N3 an added target counted: acceptance 2 fails.
- N4 the binding ignored: acceptance 2 fails.
- N5 the first plan kept: acceptance 2 fails.
- N6 a `failed: true` plan matched: acceptance 2 fails.
- N7 a `deferred` target kept: acceptance 1 and 2 fail.
- N8 target ids in the detail: acceptance 1 and 2 fail.
- N9 severity `block`: acceptance 1 and 2 fail.
- N10 `targets` as an array of any value: acceptance 2 fails.
- G11 the `CARDS_PROJECTED` test on the compare removed, so a plan compares with the plan before it: acceptance 2 fails.
- G12 `if (dropped)` loosened to any matched pair: acceptance 2 fails.
- G13 the `Set` removed, so a repeated id counts twice: acceptance 2 fails.
