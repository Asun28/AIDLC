---
id: T0-ARC-VERIFIED-EVIDENCE
title: "arc-verified marks development passed only with data.evidence, a nonblank string or a nonempty list of nonblank strings, and its GOAL_STATE event keeps the value as given (issue 1124)"
status: todo
branch: T0-ARC-VERIFIED-EVIDENCE
worktree: D:\wt\AIDLC\T0-ARC-VERIFIED-EVIDENCE
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/arc-verified-evidence.test.ts
  - tests/scenarios/amendment.test.ts
  - tests/scenarios/audit.test.ts
  - tests/scenarios/checkpoint-packet.test.ts
  - tests/scenarios/deadline.test.ts
  - tests/scenarios/directive-base.test.ts
  - tests/scenarios/goal-close-stages.test.ts
  - tests/scenarios/goal-update.test.ts
  - tests/scenarios/intake-target.test.ts
  - tests/scenarios/journal-lock-refusal.test.ts
  - tests/scenarios/op-clock.test.ts
  - tests/scenarios/ops-cwd.test.ts
  - tests/scenarios/release-lease.test.ts
  - tests/scenarios/release-publication.test.ts
  - tests/scenarios/release-reissue.test.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/takeover-done-race.test.ts
  - tests/scenarios/two-windows.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ARC-VERIFIED-EVIDENCE.md
  - specs/tasks/T0-ARC-VERIFIED-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/scenarios/arc-verified-evidence.test.ts tests/scenarios/amendment.test.ts tests/scenarios/audit.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/deadline.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/two-windows.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When an `arc-verified` report reaches `decideReport` for a goal in VERIFY_ARC whose listed cards are all merged, the goal controller shall accept it only when `data.evidence` is a string with a non-whitespace character or a nonempty array whose every entry is such a string.
  - R2. If `data.evidence` does not meet R1, then the goal controller shall refuse the report with an error that names `data.evidence`, both accepted forms and the example `aidlc report --goal <goal id> --result arc-verified --data '{"evidence":"..."}'`, and write no goal record and no journal event.
  - R3. The `GOAL_STATE` event from VERIFY_ARC shall hold `data.evidence` exactly as the report gave it.
  - R4. The stale-generation, wrong-state and unmerged-card refusals shall come before the R2 refusal.
  - R5. `changelog.d/T0-ARC-VERIFIED-EVIDENCE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/arc-verified-evidence.test.ts`, new, the test `T0-ARC-VERIFIED-EVIDENCE acceptance 1 and 3`. One development goal for T1-A. In RUN, a report with `data: {}` gets the wrong-state refusal. At `verify-arc` with the run's `mergeVerified` false it gets the unmerged-card refusal, and with generation 1 the stale refusal. Eight payloads each get the R2 refusal with the goal's example: missing, null, empty, blank, a number, an empty list, a list with a blank entry, a list with a number entry. After each refusal the goal record bytes and the journal length are unchanged. Then `{ evidence: 'npm run check: exit 0' }` gives `done`, DONE and `development` pass. RED on 0190a1ef, Windows, Node 22.23.1: exit 1, `Missing expected exception: missing`. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, new, the test `T0-ARC-VERIFIED-EVIDENCE acceptance 2`. Four rows: a string and a list, each with spaces around an entry, on the targets development and staging. Each report gives `done` and DONE (development) or `release` and DELIVER (staging), `development` pass, and a `GOAL_STATE` from VERIFY_ARC whose `evidence` deep-equals the value given. It passes on 0190a1ef; mutants M5, M6 and M7 of item 4 fail it. [R1] [R3] [dod arm 2]
  - 3. Existing fixtures. The 30 lines that report a successful or fault-asserting `arc-verified` with `data: {}` or `{}` (amendment.test.ts:171 and :182, audit.test.ts:30, :130 and :167, checkpoint-packet.test.ts:22, deadline.test.ts:265, directive-base.test.ts:44, goal-close-stages.test.ts:15, goal-update.test.ts:304 and :392, intake-target.test.ts:251, journal-lock-refusal.test.ts:173, op-clock.test.ts:179, ops-cwd.test.ts:54, release-lease.test.ts:50, release-publication.test.ts:25, release-reissue.test.ts:56, release.test.ts:21 and :425, takeover-done-race.test.ts:129 and :155, two-windows.test.ts:1712, :1737, :1756, :1779, :1815, :1854, :1857 and :1886) give `{ evidence: ['dod:ok'] }` instead. No other existing line of a test file changes, and every assertion on those lines stays as it was. Every test of the DoD files passes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R1] [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and the named test fails. M1 no evidence check: item 1. M2 any nonempty string: item 1, row blank. M3 an empty list accepted: item 1, row empty list. M4 one nonblank entry enough: item 1, row blank entry. M5 lists refused: item 2. M6 strings refused: items 1 and 2. M7 the value trimmed in the event: item 2. M8 the check before the wrong-state check: item 1, the RUN refusal. M9 a check between the wrong-state and unmerged-card checks: item 1, the unmerged refusal. M10 no example in the error: item 1. [R1] [R2] [R3] [R4]
  - 5. The changelog fragment meets R5, and `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`decideReport` handles `arc-verified` at src/loop/controller.ts:822-829. It checks the goal state (:823) and the unmerged cards (:824-825). Then it sets `stages.development` to `pass` and moves the goal to CLOSE or DELIVER (:826-827). It copies `d['evidence']` into the `GOAL_STATE` event with no check (:828). A report with `data: {}` therefore marks development passed and journals no evidence. The `verify-arc` narration (:515) and docs/OPERATIONS.md:229 ask for evidence, and the T0 example at docs/OPERATIONS.md:175 passes only `--detail`, which the CLI stores as `data.detail` (src/cli/main.ts:684)."
  same_class: "Every report branch that journals a field the caller gives. `arc-failed` copies `detail` unchecked into its `GOAL_STATE` (src/loop/controller.ts:842) and its stop detail (:835); its `repairCards` check is issue 1125. `approved` coerces `evidenceRefs` with `String` and accepts none (:791); it grants an authorization and sets no stage. `aidlc release step --evidence` is optional (src/cli/main.ts:1719, src/loop/release-runner.ts:583); a release passes on its step statuses, not on that note. `card-result` refuses the loop-owned fields (:813-816). Only `arc-verified` sets a stage to `pass` on the report alone."
sweep: "Base: main 0190a1ef; src/loop/controller.ts, src/cli/main.ts, docs/ and tests/scenarios/ equal 34684061, the commit the issue reviewed; main b5ceb74c, which merged T0-REPRO-EVIDENCE-BIND, changes none of the allow_paths. Lines read with `git grep -n` on 0190a1ef. `git grep` finds the 30 empty-payload lines of item 3 and no other: every other `arc-verified` report in tests/ passes evidence, README.md:67 passes evidence, and no src caller other than the CLI `report` command sends `arc-verified`. The four refusal lines of two-windows.test.ts need evidence too: the evidence check runs in the first `decideReport` pass, before the close path their assertions name. The prototype ran all 146 files of tests/scenarios: 2607 pass, 20 skipped, 0 fail. Overlap: T0-ARC-REPAIR-CARDS (issue 1125) shares src/loop/controller.ts, tests/scenarios/goal-update.test.ts (lines 304-305 are adjacent), docs/OPERATIONS.md and docs/ARCHITECTURE.md (table rows 199-200 are adjacent); it depends on this card. No running card (T0-AUDIT-TEST-GAPS, T0-REPRO-EVIDENCE-BIND, T0-SHIP-REQUEST-STAGE, T0-SHIP-CI-NARRATIVE) shares a path. `aidlc cards impact` also lists T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON (todo) on docs/OPERATIONS.md, and T1-R3-PANEL on docs/ARCHITECTURE.md. The release cards drafted for issues 1112-1114 may hold release.test.ts, release-lease.test.ts, release-publication.test.ts, release-reissue.test.ts or docs/OPERATIONS.md; `aidlc orch` serialises any card that does."
forbid:
  - network
  - "a new file under src/"
  - "a change to an existing line of a test file other than the 30 lines of acceptance item 3"
non_goals:
  - "re-running any check named in the evidence, binding the evidence to a commit or a receipt, or rewriting `GOAL_STATE` events already journaled (the issue's scope)"
  - "a CLI flag for evidence: `aidlc report --result arc-verified` keeps `--data`, and `--detail` still sets `data.detail` only"
  - "the `detail` of `arc-failed` and the evidence note of `aidlc release step`, which set no stage to pass"
  - "the aidlc-loop skill files, which name no `arc-verified` report form"
hygiene: "Issue 1124. Prototype on 0190a1ef: 120 changed lines outside the card file (src 3, the new test file 50, the 30 fixture lines 60, docs 6, the fragment 1). Budget 150 is 125% of 120, rounded up; it is the cap of this brief, so the new test file has no room to grow past 80 lines. RED, Windows, Node 22.23.1: `node --test tests/scenarios/arc-verified-evidence.test.ts` exits 1; item 1 fails with `Missing expected exception: missing`, item 2 passes. Each mutant of item 4 failed its named test in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run the tests `aidlc cards impact` lists for controller.ts before R3; the prototype ran all of tests/scenarios); T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process). Older: T0-SHIP-FAILURE-UNSETTLED (a refusal is checked against the whole goal record bytes and the journal length); T0-APPROVER-IDENTITY (the check reads the type of the value, never its truthiness); T1-OPUS55-MODELS (the doc changes are in doc_sync, not in an acceptance item without a test)."
doc_sync: "docs/OPERATIONS.md: the T0 example at line 175 reports `--data '{\"evidence\":\"regression test green on integrated SHA\"}'` in place of `--detail`, and the VERIFY_ARC paragraph at line 231 adds, after the unmerged-card sentence, that `arc-verified` is then refused with nothing written unless `data.evidence` meets R1, and that `GOAL_STATE` keeps the value as given. docs/ARCHITECTURE.md: the `arc-verified` row of the report table (line 199) adds the `data.evidence` condition. changelog.d/T0-ARC-VERIFIED-EVIDENCE.md."
---

# T0-ARC-VERIFIED-EVIDENCE

Issue: 1124

## Deliverable
A goal reaches CLOSE or DELIVER from VERIFY_ARC only with a recorded statement of what was checked on the integrated result. `arc-verified` without `data.evidence` is refused with nothing written, and the refusal shows a valid report.

## Context
The `verify-arc` directive and docs/OPERATIONS.md ask the agent to report `arc-verified` with evidence. The controller checks the goal state and the merged cards, then marks development passed whatever `data.evidence` holds. A goal can therefore reach DONE with no record of the integrated checks in its journal. The two forms the scenario tests already use, a string and a list of strings, become the accepted forms. The 30 test lines that report `arc-verified` with an empty payload give evidence after this card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/arc-verified-evidence.test.ts tests/scenarios/amendment.test.ts tests/scenarios/audit.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/deadline.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/two-windows.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 0190a1ef item 1 fails as it states. Every test of the fixture files of item 3 passes.

## PR summary

### What
`aidlc report --result arc-verified` now needs `data.evidence`. The value is a nonblank string or a nonempty list of nonblank strings. Before, `--data '{}'` marked development passed and moved the goal on.

### Why / Intent
Issue 1124: a goal could reach DONE with no record of the integrated checks in its journal. The option not taken is a new CLI flag; `--data` already carries the evidence.

### How / Behaviour
`decideReport` in `src/loop/controller.ts` checks `data.evidence` after the stale, wrong-state and unmerged-card refusals. A failed check throws before any write. The error names `data.evidence`, both forms and an example report for the goal. The `GOAL_STATE` event keeps the value as given.

### System impact
The change affects callers of `arc-verified` only.
CLI/API/state compatibility: an `arc-verified` report without valid evidence now fails with exit 1. Stored records and earlier `GOAL_STATE` events do not change.
Performance and resource lifetime: Not applicable: the check reads one value in memory.
Concurrency and locking: Not applicable: the check runs inside the existing report path and adds no lock.

### Security
No trust boundary changes.
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: `data.evidence` from the report; the check reads its type and content and keeps it unchanged.
Secrets and personal data: Not applicable: the error holds the goal id and a fixed example only.
Dependency changes: Not applicable: no package change.

### Tests and review
`tests/scenarios/arc-verified-evidence.test.ts` covers the refusal order, eight invalid payloads and four valid rows. The 30 fixture lines that reported empty data now give `{ evidence: ['dod:ok'] }`.
Failure cases: missing, null, empty, blank, number, empty list, blank entry and number entry each get the refusal with no write.
Evidence and verification limits: the DoD passed on Windows, Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: one added check on one report branch.
Failure and detection: a report without evidence exits 1 and names `data.evidence` and an example.
Rollback and state recovery: revert the commit. The change leaves no new state.

### Ownership
Card T0-ARC-VERIFIED-EVIDENCE, goal g-20261218050439-e4e33d, issue 1124.

### Docs
`docs/OPERATIONS.md` (T0 example and VERIFY_ARC paragraph), `docs/ARCHITECTURE.md` (report table row) and `changelog.d/T0-ARC-VERIFIED-EVIDENCE.md`.

## Attempt evidence

Base origin/main 909a0a84. RED commit f2932f37: `node --test tests/scenarios/arc-verified-evidence.test.ts` exit 1, item 1 `Missing expected exception: missing`, item 2 passes. Changed lines outside this card file: 140 of budget 150 (src 3, new test 70, fixtures 60, docs 6, changelog 1).

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ARC-VERIFIED-EVIDENCE acceptance 1 and 3` | pass; RED on base as stated |
| 2 | `T0-ARC-VERIFIED-EVIDENCE acceptance 2` | pass |
| 3 | 30 lines changed, `git diff origin/main...HEAD -U0 -- tests/` shows 30 fixture lines plus the new file; DoD files pass | pass |
| 4 | Mutant sweep below, each in a `git archive` copy with a node_modules junction | each named test fails |
| 5 | `tests/surface/changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` | exit 0 |

Wide check (lesson T1-RUNNER-SPLIT-ATTEMPT): all of tests/scenarios and tests/surface plus tests/infra/lock-order and card-family: 5574 tests, 5531 pass, 43 skipped, 0 fail, exit 0.

Mutant and guard sweep (each guard loosened alone; named test fails):
- M1 no evidence check: item 1 fails, `missing`.
- M2 `v.trim() !== ''` loosened to `v !== ''`: item 1 fails, row `blank`.
- M3 `evidence.length > 0` dropped: item 1 fails, row `empty list`.
- M4 `every` loosened to `some`: item 1 fails, row `blank entry`.
- M5 lists refused: item 2 fails.
- M6 strings refused: items 1 and 2 fail.
- M7 value trimmed in the event: item 2 fails.
- M8 check before the wrong-state check: item 1 fails at the RUN refusal.
- M9 check between the wrong-state and unmerged-card checks: item 1 fails at the unmerged refusal.
- M10 no example in the error: item 1 fails, `missing`.
- `typeof v === 'string'` guard (reasoned, not run): removing it makes rows `number` and `number entry` throw a TypeError without `data.evidence`, so item 1 fails.
