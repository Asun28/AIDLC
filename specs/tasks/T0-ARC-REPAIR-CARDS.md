---
id: T0-ARC-REPAIR-CARDS
title: "arc-failed checks the whole repair card list before it spends the one integration repair cycle: each id a nonblank string, listed once, new to the goal and registered (issue 1125)"
status: todo
branch: T0-ARC-REPAIR-CARDS
worktree: D:\wt\AIDLC\T0-ARC-REPAIR-CARDS
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/arc-repair-cards.test.ts
  - tests/scenarios/goal-owed.test.ts
  - tests/scenarios/goal-update.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ARC-REPAIR-CARDS.md
  - specs/tasks/T0-ARC-REPAIR-CARDS.md
dod_command: npm run typecheck && node --test tests/scenarios/arc-repair-cards.test.ts tests/scenarios/t1-arc.test.ts tests/scenarios/amendment.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When an `arc-failed` report reaches `decideReport` for a goal in VERIFY_ARC with a repair cycle left, the goal controller shall check every entry of `data.repairCards` before it changes the goal.
  - R2. If an entry is not a string with a non-whitespace character, equals an earlier entry, is a card the goal lists, or is not the id of a card in the card registry, then the goal controller shall refuse the report and write no goal record and no journal event.
  - R3. The R2 refusal shall begin `arc-failed is refused, no repair cycle is spent: ` and name each failing entry, as JSON, with its reason, and no other entry.
  - R4. When every entry passes the R2 checks, the goal controller shall append the entries to the goal's cards once each in input order, spend one repair cycle and journal the list as given.
  - R5. When no repair cycle is left, the goal controller shall stop the goal for `arc-verify` before it reads `data.repairCards`, as before.
  - R6. The goal controller shall read the registry for R2 through the registry of the report call, so one report loads the card registry once across both `decideReport` passes and the next directive.
  - R7. `changelog.d/T0-ARC-REPAIR-CARDS.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/arc-repair-cards.test.ts`, new, the test `T0-ARC-REPAIR-CARDS acceptance 1 and 2`. T1-A is DONE at `verify-arc`, and T1-B is registered outside the projection. Seven lists are refused, each naming only its problems: `["T1-A"]` (already in the projection), `["T1-B","T1-B"]` (listed twice), `["T1-NO"]` and `["T1-B","T1-NO"]` (not in specs/tasks), `["T1-B"," "]` (not a card id), `[" T1-B "]` (not in specs/tasks) and `["T1-B",7]` (not a card id). After each refusal the goal record bytes and the journal length are unchanged. A retry with `["T1-B"]` through a controller that counts registry loads gives `run-card` T1-B with one load, cards T1-A and T1-B, one cycle used and one `GOAL_STATE` with `["T1-B"]`. With T1-B DONE, a second failure with `["T1-NO","T1-NO"]` gives `stop` for `arc-verify` with one load, for the board as on the base, and changes no card or cycle. RED on 0190a1ef, Windows, Node 22.23.1: exit 1, `Missing expected exception: a card of the projection: names each problem, and only those`. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. Same file, new, the test `T0-ARC-REPAIR-CARDS acceptance 3`. For `aidlc goal repair <goal> --cards` and for `aidlc report --goal <goal> --result arc-failed --cards`, each run from `src/cli/main.ts` on a fixture whose deadline is extended: `T1-B,T1-A` exits non-zero, its stderr names `"T1-A": already in the projection`, and nothing is written; then `T1-B` exits 0 with cards T1-A and T1-B, one cycle and one `GOAL_STATE` with `["T1-B"]`. RED on 0190a1ef: `aidlc goal repair --cards T1-B,T1-A` exits 0 (`notStrictEqual`, actual 0). [R1] [R2] [R4] [dod arm 2]
  - 3. Existing tests, unchanged. `tests/scenarios/t1-arc.test.ts` Q10: a second failure that names T1-FIX, already listed, stops the goal for `arc-verify`. `tests/scenarios/amendment.test.ts` R2: a registered repair card added by `arc-failed` has no revision entry. Both pass. [R4] [R5] [dod arm 2]
  - 4. Existing fault rows. In tests/scenarios/goal-owed.test.ts the row `arc-failed, a repair left` (line 231) and the act at line 223 report the new registered card T1-FIX, and the row `arc-failed, no repair left` keeps its STOP faults. In tests/scenarios/goal-update.test.ts the `arc-failed` row of acceptance 4 (line 305) reports T1-FIX, written by its setup. Every fault, recovery and `LOCKED` assertion stays as it was and passes. With the fix and the old rows both files fail: the refusal names `"T1-A": already in the projection`. No other existing line of a test file changes; reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [R4] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and item 1 fails. M1 no refusal (item 2 fails too). M2 no duplicate check. M3 no projection check (item 2 fails too). M4 no registry check. M5 no blank check. M6 entries coerced with `String`. M7 the list checked before the stop for `arc-verify` (t1-arc Q10 fails too). M8 the registry loaded by `registryLoader`, outside the call's scope. M9 duplicates appended. [R1] [R2] [R3] [R4] [R5] [R6]
  - 6. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-ARC-VERIFIED-EVIDENCE]
budget: 138
tdd: true
diagnosis:
  root_cause: "`decideReport` handles `arc-failed` at src/loop/controller.ts:831-844. After the state check (:832) and the stop when no cycle is left (:833-837), it coerces each entry with `String` (:838) and checks only that the list is not empty (:839). It appends the entries not in the old projection, without a registry check or a duplicate check, and spends the cycle (:840-841). `[\"T1-A\"]` therefore spends the one cycle and adds nothing, `[\"T1-B\",\"T1-B\"]` lists T1-B twice, and `[\"T1-NO\"]` lists a card with no file, so `next` returns `project-cards`. `aidlc goal repair` (src/cli/main.ts:582-590) and `aidlc report --cards` (:677) trim each id; `--data` passes entries as given."
  same_class: "Every report branch that takes a card list. `cards-projected` coerces with `String` (src/loop/controller.ts:754) and refuses ids not in the registry (:757-758), but not duplicates or blank ids. A revision or resume coerces `data.cards` the same way (:1126) and checks the registry and prerequisites (:1130-1135), but not duplicates. Neither spends a bounded allowance: `cards-projected` is refused in VERIFY_ARC (:752), and a revision spends no repair cycle. Only `arc-failed` spends `integrationRepairCycles`, whose limit is `MAX_INTEGRATION_REPAIR_CYCLES` = 1 (src/core/types.ts:1502, src/core/arc.ts:197)."
sweep: "Base: main 0190a1ef; src/loop/controller.ts, src/cli/main.ts, docs/ and tests/scenarios/ equal 34684061, the commit the issue reviewed; main b5ceb74c, which merged T0-REPRO-EVIDENCE-BIND, changes none of the allow_paths. Lines read with `git grep -n` on 0190a1ef. `arc-failed` and `repairCards` appear in tests/ only in t1-arc, amendment, goal-owed and goal-update; the prototype ran all four in the DoD, with the new file and the fragment test. Overlap: this card depends on T0-ARC-VERIFIED-EVIDENCE (issue 1124), which holds src/loop/controller.ts, tests/scenarios/goal-update.test.ts (its lines 304 and 392 are next to this card's line 305 and its rows), docs/OPERATIONS.md and docs/ARCHITECTURE.md (table rows 199-200 are adjacent); the dependency keeps the two merges apart. No running card (T0-AUDIT-TEST-GAPS, T0-REPRO-EVIDENCE-BIND, T0-SHIP-REQUEST-STAGE, T0-SHIP-CI-NARRATIVE) shares a path. `aidlc cards impact` also lists T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON (todo) on docs/OPERATIONS.md, and T1-R3-PANEL on docs/ARCHITECTURE.md. The release cards drafted for issues 1112-1114 may hold docs/OPERATIONS.md; `aidlc orch` serialises any card that does."
forbid:
  - network
  - "a new file under src/"
  - "a change to an existing line of a test file other than the goal-owed.test.ts and goal-update.test.ts rows of acceptance item 4"
non_goals:
  - "duplicate or blank ids in `cards-projected`, a revision or a resume, which spend no repair cycle"
  - "creating repair cards, or deciding whether two failures have the same cause (the issue's scope)"
  - "trimming ids given through `--data`: an id with spaces around it is refused as not in the registry"
  - "the prerequisites of a repair card: `next` checks them as before"
hygiene: "Issue 1125. Prototype on 0190a1ef, apart from T0-ARC-VERIFIED-EVIDENCE: 110 changed lines outside the card file (src 12, the new test file 86, goal-owed.test.ts 5, goal-update.test.ts 2, docs 4, the fragment 1). Budget 138 is 125% of 110, rounded up. T0-ARC-VERIFIED-EVIDENCE changes no `arc-failed` line, so the count holds on its merge. RED, Windows, Node 22.23.1: `node --test tests/scenarios/arc-repair-cards.test.ts` exits 1, 2 of 2 tests fail as items 1 and 2 state. Each mutant of item 5 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run the tests `aidlc cards impact` lists for controller.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T0-BASE-SYNC-CLEAN-MERGE (the CLI test spawns node only, no git commit or merge). Older: T1-REVIEW-INPUTS (every input is checked before the first change of the goal); T0-PLANNING-CLAIMS-2 (each id in the refusal is quoted as JSON); T0-SHIP-FAILURE-UNSETTLED (a refusal is checked against the whole goal record bytes and the journal length); T1-OPUS55-MODELS (the doc changes are in doc_sync, not in an acceptance item without a test)."
doc_sync: "docs/OPERATIONS.md, T1 multi-card, the paragraph at line 229 that names `aidlc goal repair`: add that `arc-failed` checks the whole list before the cycle is spent, what each id must be, that a refusal writes nothing and names each offending id, and that a second failure stops for `arc-verify` before the list is read. docs/ARCHITECTURE.md: the `arc-failed` row of the report table (line 200) adds the condition. changelog.d/T0-ARC-REPAIR-CARDS.md."
---

# T0-ARC-REPAIR-CARDS

Issue: 1125

## Deliverable
An operator who mistypes a repair card id keeps the one integration repair cycle. `arc-failed` refuses a list with a blank, repeated, already listed or unregistered id, names each, and writes nothing.

## Context
A goal gets one bounded repair cycle after a failed integrated acceptance. Today `arc-failed` spends it on any nonempty list. A card the goal already lists adds nothing, a repeated id is listed twice, and an unregistered id sends the goal back to `project-cards`. The cycle is then gone, and a second failure stops the goal. Both `aidlc goal repair` and `aidlc report --result arc-failed` reach this branch. The check runs after the stop for a second failure, so that stop keeps its precedence.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/arc-repair-cards.test.ts tests/scenarios/t1-arc.test.ts tests/scenarios/amendment.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 0190a1ef they fail as each states. Items 3 and 4 and every other test of the DoD files pass.

## PR summary

### What
`arc-failed` now checks the whole repair card list before it spends the one integration repair cycle. Before: `aidlc goal repair <goal> --cards T1-B,T1-A` exited 0 and spent the cycle. After: it exits 1 with `arc-failed is refused, no repair cycle is spent: "T1-A": already in the projection`.

### Why / Intent
A goal gets one repair cycle after a failed integrated acceptance (issue 1125). A mistyped, repeated or already listed id spent that cycle and gave no repair. Trimming or deduplicating the ids silently was not chosen, because the operator must see the mistake.

### How / Behaviour
`decideReport` in `src/loop/controller.ts` checks each entry after the stop for a second failure. An entry fails when it is not a nonblank string, repeats an earlier entry, is already a goal card, or is not in the registry. One refusal names every failing entry as JSON with its reason.
CLI/API/state compatibility: a list that passed before and holds only new registered ids behaves as before. A bad list now exits 1 where it exited 0. No stored record changes form.
Performance and resource lifetime: the check reads the registry of the report call, so one report still loads the registry once.
Concurrency and locking: the check runs in both `decideReport` passes, outside and inside the goal lock, before any write.

### System impact
Operators get a refusal in place of a spent cycle. Callers of `aidlc report --data` must pass exact ids; an id with spaces is refused.
CLI/API/state compatibility: see How / Behaviour.
Performance and resource lifetime: no new process, file or lock.
Concurrency and locking: unchanged; a refusal writes no goal record and no journal event.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: each `repairCards` entry is checked for type, blank text, repetition and registry membership. The refusal quotes each entry with `JSON.stringify`.
Secrets and personal data: Not applicable: the refusal holds only the given ids.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/arc-repair-cards.test.ts` covers seven refused lists, the accepted retry with one registry load, and the second failure stop. It also runs both CLI commands. The `arc-failed` rows of `goal-owed.test.ts` and `goal-update.test.ts` now name a new registered card.
Failure cases: a projection card, a repeated id, an unregistered id, a blank id, an id with spaces and a number are each refused.
Evidence and verification limits: the DoD passed on Windows, Node 22. The full suite runs in CI only.

### Risk
Low. The change only refuses lists that wasted the cycle before.
Failure and detection: a wrong refusal exits 1 and names the entry and its reason.
Rollback and state recovery: revert the commit. The change leaves no new state.

### Ownership
Card T0-ARC-REPAIR-CARDS, issue 1125.

### Docs
`docs/OPERATIONS.md` (T1 multi-card), `docs/ARCHITECTURE.md` (report table), and `changelog.d/T0-ARC-REPAIR-CARDS.md`.

## Attempt evidence

Base main 7e991519. RED commit 242d8ba4 on Windows, Node 22: `node --test tests/scenarios/arc-repair-cards.test.ts` exit 1; test 1 `Missing expected exception: a card of the projection: names each problem, and only those`, test 2 `goal repair ... --cards T1-B,T1-A` actual 0. The card cites controller.ts:831-844; on this base the branch is at :834-847 (T0-ARC-VERIFIED-EVIDENCE moved it); the statement holds. Changed lines outside the card file: 111 of budget 138.

| Item | Proof | Result |
|---|---|---|
| 1 | `arc-repair-cards.test.ts` test `T0-ARC-REPAIR-CARDS acceptance 1 and 2` | pass |
| 2 | same file, test `T0-ARC-REPAIR-CARDS acceptance 3` | pass |
| 3 | `t1-arc.test.ts` Q10 and `amendment.test.ts` R2, unchanged | pass |
| 4 | `goal-owed.test.ts` and `goal-update.test.ts` with the T1-FIX rows; with the old rows both fail with `"T1-A": already in the projection` | pass; old rows fail |
| 5 | mutant sweep below, each in its own copy | each mutant fails item 1 |
| 6 | `changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` | pass |

Guard sweep (each mutant alone in a copy, `arc-repair-cards.test.ts` and `t1-arc.test.ts`):
- M1 no refusal: items 1 and 2 fail.
- M2 no duplicate check: item 1 fails (`a card listed twice`).
- M3 no projection check: items 1 and 2 fail.
- M4 no registry check: item 1 fails (`an unregistered card`).
- M5 no blank check (`typeof` only): item 1 fails (`" ": not in specs/tasks`).
- M6 entries coerced with `String`: item 1 fails (`"7": not in specs/tasks`).
- M7 list checked before the `arc-verify` stop: item 1 and t1-arc Q10 fail.
- M8 registry from `registryLoader`: item 1 fails (3 loads, not 1).
- M9 duplicates appended: the append has no dedupe of its own, so this mutant equals M2 here; item 1 fails.
- `typeof` check dropped (reasoned, not run): the typecheck refuses `trim` on `unknown`, and at run time `7.trim` throws a TypeError, so the `a number` row fails on its message.
