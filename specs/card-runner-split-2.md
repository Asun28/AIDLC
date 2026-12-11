---
slug: card-runner-split-2
title: The class that stage 1 left in src/loop/card-runner.ts is split into four more files by the rules of stage 1, with no behaviour change
intent: intent/card-runner-split-2.md
status: accepted
created: 2026-12-11T00:00:00Z
skills_applied: []
---

# Spec: The class that stage 1 left in src/loop/card-runner.ts is split into four more files by the rules of stage 1, with no behaviour change
From intent: intent/card-runner-split-2.md. Status: accepted. Skills applied: (none).
Revision 1: agreed by Claude Fable 5.2 and Codex gpt-6-astra on 2026-12-11, in consensus round 3 of stage 2. Measurements are from main cb84c5e4.
Revision 2: the owner approved two follow-up cards in the session of 2026-12-11 (decisions D5 and D6 of the intent). It adds R16 and R17, section Follow-up cards, one flagged concern and acceptance 10 and 11. It changes the non-goals on the family test rules and on a byte limit. Its measurements are from main a8389063 and from the trial's end state. Claude Fable 5.2 and Codex gpt-6-astra agreed it on 2026-12-11, in consensus round 6 of stage 2.
Revision 3: the owner approved the count 277 for card T1-RUNNER-SPLIT-BENCH-2 on a base that holds card T0-CLOSE-RUN-RECORDS (decision D7 of the intent, 2026-12-11). It changes section Follow-up cards and the flagged concern on the bench ceiling. Claude Fable 5.2 and Codex gpt-6-astra agreed it on 2026-12-11, in consensus round 7 of stage 2.

## Terms
- Stage 1 spec: `specs/card-runner-split.md`. Its terms Family, Unit, Move card, Base, Host and Manifest apply here.
- Rule F<n>, check C<n> and rule A<n>: the rule of a move, the check of the move check and the rule of the family test with that number in the stage 1 spec, as `scripts/move-check.ts` and `tests/infra/card-family.ts` hold them on main cb84c5e4.
- Rule S3: rule S3 of card T1-RUNNER-SPLIT-FAMILY, which rule A0 enforces: no declaration below the top level of a family file binds a name that the file binds to a family function. A file binds a family function by its declaration or by a named import.
- Rule A9: the rule of section Follow-up cards. The stage 1 spec does not hold it.

## Requirements (EARS)
- R1. The family shall be exactly the thirteen files of section Design.
- R2. The module `src/loop/card-runner.ts` shall export the eleven names of section Interfaces and contracts, and no other name.
- R3. The class `CardRunner` shall keep each public method of main cb84c5e4 with its parameters and its return type.
- R4. The card runner shall write the same files, append the same journal events and return the same directives as on the base, for the same stored state, clock, configuration, injected functions and reviewer answers.
- R5. The candidate of a move card shall change a moved unit only by the rules F1 to F7 of the stage 1 spec and the rules F5a and F12 of section Design.
- R6. The move check (`scripts/move-check.ts`) shall exit 0 on the candidate of a move card against its base with the manifest of that card.
- R7. The host shall gain the three entries `saveRun`, `deliverState` and `loopDod`, each in a form of rule F6, and no other entry.
- R8. The host shall hold no entry for `stateOwed`, `storedState` or `dodTimeoutMs`.
- R9. The fault-point test (`tests/scenarios/fault-points.test.ts`) shall pass on the candidate of each move card with no line changed.
- R10. The Module map of `docs/ARCHITECTURE.md` shall name every family file.
- R11. WHEN a move card adds a file under `src/`, the card shall run `npm run build` and `npm run bench -- --check` in its DoD and state each changed count of each journey in its pull request.
- R12. The move cards shall merge one at a time, in the order N1 to N4 of section Design.
- R13. The rows of `docs/REQUIREMENTS-TRACEABILITY.md` that name a moved method or code within one shall each name the file that holds that code after the move.
- R14. The coverage record of the verify skill `verify-card-run-writes` shall relocate each function named in its base coverage record to the line of the file that holds it, and retain each named public delegate as `CardRunner.<name>`.
- R15. WHEN the last move card is merged, the Read tool shall return each family file whole in one call without `offset` or `limit`.
- R16. WHEN card T1-RUNNER-SPLIT-BENCH-2 is merged, the `modules` ceiling of journey `cli.start` in `bench/baseline.json` shall equal the `modules` count of that journey on the base of that card.
- R17. IF a family file holds more than 53000 bytes, THEN the family test shall fail with a problem that names the file and its byte count.

## Design

### Files
The family is the nine files of stage 1 and the four files of this table.

| Move | File | What moves |
|---|---|---|
| N1 | `src/loop/card-findings.ts` (new) | the dispute, ruling, continuation and amendment commands: 9 methods |
| N2 | `src/loop/card-assess.ts` (new) | the assessment, the answer to a dispatch under another session's lease and the takeover: 6 methods; `ForeignLeaseError`, `pathKind`, `SelectionFacts` |
| N3 | `src/loop/card-attempt.ts` (new) | the attempt record and the candidate withdrawal: 3 methods; `clearsPendingRepair` |
| N4 | `src/loop/card-act.ts` (new) | the action of the selected state, with PREPARE and BUILD: 5 methods; `ACCEPTANCE_TABLE`, `PR_SUMMARY_ASK`, `REPAIR_CHECK`, `attemptLabel` |

The plan lists each method by name. No move calls a function of a later move: `card-act.ts` imports from `card-assess.ts`, and no file of an earlier move imports from a file of a later one.

### What the class keeps
- The constructor, the fields and the host assignment.
- The per-dispatch state `stateOwed` and `storedState`, and the 13 methods of the run store and owed-event delivery that read or write it or that the host forwards to: `save`, `storedReason`, `waitOn`, `storedChange`, `deliverStored`, `updateRun`, `saveRun`, `saveOwing`, `deliverState`, `owe`, `owedWith`, `owedDue`, `deliverOwed` (decisions D2 and D3 of the stage 1 intent).
- The dispatch entry: `next`, `dispatchWriter` and `dispatch`. `dispatch` sets and clears the per-dispatch state, which rule A4 keeps out of the host.
- `loopDod`, with `LOOP_DOD_TIMEOUT_MS` and `LOOP_DOD_TAIL_BYTES`. It reads `dodTimeoutMs`, which rule A4 keeps out of the host. `recordAttempt` reaches it as `deps.loopDod`.
- `listFindings`. It is public and reads no member, so its function would take no `deps` (rules F1 and A6), and a delegate passes `this.host` (rule F3 and check C5). The two rules admit no move of it.
- `lessonsFile`, `journal`, `worktreePath` and `buildSkills`. A host entry forwards to each, and check C7 keeps each base entry unchanged.
- One delegate for each public method that moved, and the delegates of stage 1.
- `CardRunnerDeps`, `shipPathFor`, `webSkillsFor` and its three constants.

### Rules of a move
The rules F1 to F11 of the stage 1 spec apply. Stage 2 states two of them more exactly and adds one.

- F5a. Aliases, as rule S3 reads rule F5. A file imports a family function as `<name>Of` where a declaration below the top level of that file binds the name, at any place of the file. Each call of the function in that file uses the alias. The case on main cb84c5e4 is `act`: the delegates `continueStop` and `amendCard` have a parameter `act`, so `src/loop/card-runner.ts` imports the function as `actOf`. A file with no such declaration imports the plain name: `card-findings.ts` and `card-attempt.ts` import `inFlight`, which `card-runner.ts` imports as `inFlightOf`.
- F11. State, with two more members. Moved code writes the run store only through `updateRun`, `save`, `saveRun`, `deliverState`, `owe`, `owedWith`, `deliverOwed` and `waitOn`.
- F12. Import names. Where a moved method has the name of a function that its file imports from outside the family, the destination file imports that function as `<name>Of`, and each use of it in the moved code takes the alias. The cases on main cb84c5e4 are `disputeFinding`, `acceptFinding` and `ruleFinding` of `src/core/review-policy.ts`. The move check reads both spellings as the same export of the same module (check C3).

### Host
The host holds 29 entries on main cb84c5e4. Each base entry stays unchanged and in the base order (check C7), and a move card adds its entries after them.

| Move | Entry | Why |
|---|---|---|
| N2 | `saveRun`, `deliverState` | `takeover` saves the run inside its lease section; `assess` and `takeover` deliver the `CARD_STATE` event of a selection |
| N3 | `loopDod` | `recordAttempt` runs the DoD of a reported success |

Each entry is an arrow that passes its parameters to the method of that name (rule F6, form b). `CardHost` declares none of `stateOwed`, `storedState` and `dodTimeoutMs`, as before.

### The move check and the family test
No move card changes the move check or a rule of the family test. Card T1-RUNNER-SPLIT-BYTES adds rule A9 after N4 (section Follow-up cards). Each move card adds its file to `FAMILY`, its functions to `MOVED` and its public methods to `DELEGATES` in `tests/surface/card-runner-family.test.ts`, which is the test that fails on its base. `tests/surface/lease-ttl-once.test.ts` counts two owner-session comparisons in `src/loop/card-runner.ts`; both are in `assess` and `takeover`, so card N2 changes that file name to `src/loop/card-assess.ts` and keeps the count.

### What the proof does not cover
The fault-point test enumerates write failures for the ten command cases A to J. It executes none of the nine functions of N1, nor `foreignDispatch`, `takeover`, `withdrawCandidate`, `withdrawalRefusal` and `staleRegistration`. For each of those a move card names the scenario test that executes it. The move check compares every moved function token by token, executed or not.

### Follow-up cards
The owner approved two follow-up cards in the session of 2026-12-11: decisions D5 and D6 of the intent. Each depends on N4, T1-RUNNER-SPLIT-ACT. Neither changes a file under `src/`, and the two share no file.

T1-RUNNER-SPLIT-BENCH-2 sets the `modules` ceiling of journey `cli.start` in `bench/baseline.json` to the count on its base, as card T1-RUNNER-SPLIT-BENCH did in stage 1. It changes no other value. The trial's end state counts 276 against the ceiling 264. The check fails a count above 277.2, the larger of 264 times 1.05 and 264 plus 10 (`bench/ratchet.ts`). With the ceiling 276 it fails a count above 289.8. The question that the owner answered named the count 276 (decision D5). The owner also approved the count 277 on a base that holds card T0-CLOSE-RUN-RECORDS (decision D7). Where the base of the card counts another value, the card stops, and the owner approves that value.

T1-RUNNER-SPLIT-BYTES adds rule A9 to `familyProblems` (`tests/infra/card-family.ts`) and four counterexample rows to `tests/surface/card-runner-family.test.ts`.

- A9. Each family file holds at most 53000 bytes, counted as the UTF-8 bytes of its text. The rule has no exception list.

Rule A9 limits file growth after closure; it does not guarantee that every file below the byte limit fits within the Read tool's token cap. The Read tool returns at most 25000 tokens for one call, and a test cannot count the tokens of that tool, so the rule limits bytes. On 2026-12-11 the tool counted 0.3963 to 0.4212 tokens a byte on five texts made from family files (plan, section Trial results). At 0.4212 tokens a byte, 53000 bytes count about 22300 tokens. One call returned a text of 53000 bytes whole; the text came from `src/loop/card-pre-review.ts`, the file with the highest count a byte. The largest family file of the trial's end state holds 48053 bytes.

Rule A9 reads family files only. `src/loop/controller.ts` holds 100998 bytes on main a8389063, and rule A8 alone limits it.

## Interfaces and contracts
- Exports of `src/loop/card-runner.ts`, unchanged: `CardRunner`, `CardRunnerDeps`, `LOOP_DOD_TIMEOUT_MS`, `CardDirective`, `ReviewPoolWaitError`, `shipPathFor`, `webSkillsFor`, `quotedList`, `hasConflictDiagnostic`, `clearsPendingRepair`, `reopenEpisode`. `clearsPendingRepair` is re-exported from `src/loop/card-attempt.ts` after N3. `tests/surface/public-surface.txt` does not change.
- `CardHost` (internal, not exported from `src/index.ts`) gains the methods `saveRun`, `deliverState` and `loopDod`.
- The public methods that become delegates: `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `findRun` (N1), `takeover` (N2), `recordAttempt`, `withdrawCandidate` (N3). N4 moves private methods only.
- New internal types: `FindingsDeps`, `AssessDeps`, `AttemptDeps`, `ActDeps`.
- `familyProblems` (`tests/infra/card-family.ts`) gains the problem `A9 <file>: <n> bytes, above 53000`. `FamilyLists` does not change.

## Data model and migration impact
none. No persisted record, schema, journal event or configuration key changes.

## Flagged concerns (route to policy owners)
- Card size: each move card is over the budget of 150 lines, since a moved line counts twice. Decision D1 of the stage 1 intent asks for an approval per card. Owner: asun28.
- Review policy: a blocking finding on a moved line is not advisory under `REVIEW.md`, though the line is old. Owner: asun28. A finding of that kind needs an owner ruling on that finding, or a separate card that changes the behaviour first. Stage 1 had three such findings; they became issues 1005, 1016 and 1025.
- Bench ceiling: each new file adds 1 to `modules` of journey `cli.start` and 1 to `startFsCalls` of each journey. Main cb84c5e4 counts 272 modules against a limit of 277 and 152 calls against a limit of 168. Stage 2 ends at 276 and 156. One more module from another card fits; two do not. A ceiling raise needs the owner's approval. The owner approved a raise after N4 in the session of 2026-12-11, and card T1-RUNNER-SPLIT-BENCH-2 makes it. Card T0-CLOSE-RUN-RECORDS, registered on 2026-12-11, adds one module to `cli.start`. Where it merges before card T1-RUNNER-SPLIT-BENCH-2, the count is 277, the last one that passes. The owner approved the raise at 277 for that case (decision D7). Owner: asun28.
- Byte limit: rule A9 fails a card that brings a family file above 53000 bytes, and a move card then comes first. At the trial's end state `src/loop/card-ship-result.ts` has 4947 bytes of room and `src/loop/card-formal-review.ts` 5101. The cards T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-REVIEW-POLICY-PIN have not started, and each lists one or both. Owner: asun28.

## Non-goals
- A move of the run store, of owed-event delivery, of the per-dispatch state or of the dispatch entry.
- A fix, a rename or a simplification of moved code.
- A change to the move check, to the rules A0 to A8 of the family test, to `REVIEW.md` or to the card size rule.
- A token count in a test, a byte limit for a file outside the family, or an exception list for rule A9.
- A change to a bench value other than the `modules` ceiling of journey `cli.start`.
- A change to `docs/LESSONS.md`, `CHANGELOG.md`, an intent or a plan that names a moved method: they are records.

## Acceptance
- 1. `tests/surface/card-runner-family.test.ts` passes on main after the last card, with thirteen family files. [R1]
- 2. `tests/surface/public-surface.test.ts` passes with `tests/surface/public-surface.txt` unchanged, and the family test asserts the eleven exports. [R2]
- 3. On each move card the DoD runs the move check with the card's manifest against the base, and it exits 0. The move check compares each kept method and the signature of each delegate with the base. [R3] [R5] [R6]
- 4. The family test passes on each move card: it asserts the form of each host entry and the three forbidden keys. The move check of cards N2 and N3 names `CardHost` as changed, and the reviewer verifies the three entries against the diff. [R7] [R8]
- 5. On each move card the behavioural tests of the DoD pass with no line changed, `tests/scenarios/fault-points.test.ts` among them, and CI passes the full suite. [R4] [R9]
- 6. `tests/surface/module-map.test.ts` and `tests/surface/templates.test.ts` pass on each move card, and the reviewer verifies the traceability rows and the coverage record against the diff. [R10] [R13] [R14]
- 7. The pull request of each move card states the bench counts, and the `bench` job passes. [R11]
- 8. The merge order on main is N1 to N4. [R12]
- 9. At closure a session calls the Read tool once for each of the thirteen family files, without `offset` or `limit`, and each call returns the whole file. [R15]
- 10. The diff of card T1-RUNNER-SPLIT-BENCH-2 changes the one `modules` ceiling of journey `cli.start` to the count on its base, and `npm run build && npm run bench -- --check` exits 0 on it. [R16]
- 11. The family test holds a row that fails a family file of 53001 bytes and a row that passes one of 53000 bytes, and it passes on main after card T1-RUNNER-SPLIT-BYTES. [R17]
