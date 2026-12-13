---
id: T0-FINDING-EVENTS-OWED
title: "The card-run writes of `review dispute` and `review accept` owe their FINDING_DISPUTED and FINDING_ACCEPTED events (issue 1040)"
status: merged
branch: T0-FINDING-EVENTS-OWED
worktree: D:\wt\AIDLC\T0-FINDING-EVENTS-OWED
allow_paths:
  - src/loop/card-runner.ts
  - src/core/types.ts
  - tests/scenarios/fault-points.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - docs/OPERATIONS.md
  - changelog.d/T0-FINDING-EVENTS-OWED.md
  - specs/tasks/T0-FINDING-EVENTS-OWED.md
dod_command: npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/journal-owed.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `review dispute` (`CardRunner.disputeFinding`) stores a dispute under the card-run lock, that write shall record the `FINDING_DISPUTED` event, with the data of main taken from the finding it stores, as owed in `journalOwed`.
  - R2. When `review accept` (`CardRunner.acceptFinding`) stores a withdrawal under the card-run lock, that write shall record the `FINDING_ACCEPTED` event, with the data of main, as owed in `journalOwed`.
  - R3. After each write of R1 and R2, the command shall append the owed entries through `deliverOwed` with only its own event's key named, so its event lands once with its `eventKey`, and every other due owed entry lands marked `completed: true`, as for `review rule`.
  - R4. When the append of R3 fails, the next card command on the card that delivers owed events (`card next`, `card attempt`, `review pre`, `review r3`) shall append the event once, marked `completed: true`.
  - R5. When the disposition write fails or is refused (a stop, a fenced lease, a refused disposition), the command shall owe and append no event, as on main.
  - R6. `OwedEvent.type` (`src/core/types.ts`) shall admit `FINDING_DISPUTED` and `FINDING_ACCEPTED`.
  - R7. In `src/loop/card-runner.ts` the candidate shall change only the bodies and comments of `disputeFinding`, `acceptFinding` and `changeFinding`, with their signatures kept, at most 29 lines added in the three, and no class member, `CardHost` entry or file under `src/` added.
  - R8. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` shall state: (a) `CardRunner.disputeFinding` and `CardRunner.acceptFinding` on the `src/loop/card-runner.ts` line; (b) one sentence on the two new tests of this card.
  - R9. `docs/OPERATIONS.md`, in the paragraph of card T0-JOURNAL-FAULT-EVENTS, shall state in one sentence: (a) the two events are owed in the write that stores the disposition; (b) each command also appends every other due owed event, completed, as `review rule` does; (c) this card and issue 1040.
  - R10. `changelog.d/T0-FINDING-EVENTS-OWED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test "acceptance 1 (issue 1040)" in a new describe of `tests/scenarios/fault-points.test.ts`. From stage B it stores an open finding F1 of an R2 round and one owed NOTE of an earlier command. A fault-free `CardRunner.disputeFinding` must write the run and then append `FINDING_DISPUTED` once, as its own (no `completed`), with the data of main: `finding`, the trimmed `note`, `kind` and `disputes` 1. For each fault point k of that pass, a fresh fixture fails point k and takes one `card next`. The test asserts that the journal then holds the event once, with the fault-free data and `completed: true`, when the dispute is stored, and holds none when it is not; a further `card next` appends no second one. The fault-free pass also appends the earlier NOTE once, completed. RED on main d28747f2: `k=2: the next card next appends the lost event once when the disposition is stored, and none when it is not`, 0 !== 1. [R1] [R3] [R4] [R5] [dod arm 2]
  - 2. New test "acceptance 2 (issue 1040)" in the same describe, by the same steps, with F1 stored as disputed and `CardRunner.acceptFinding` as the command; the event is `FINDING_ACCEPTED` with data `finding` only. RED on main d28747f2: the same message, 0 !== 1. [R2] [R3] [R4] [R5] [dod arm 2]
  - 3. The existing tests of the DoD files pass with no line changed. Among them: the fault-point stages A to J and the T0-PRE-REVIEW-OWED tests; `dispute-kind.test.ts` acceptance 3 (`FINDING_DISPUTED` carries `data.kind`); the dispute and withdrawal tests of `t0-flow.test.ts` and `card-goal.test.ts`; the owed `FINDING_RULED` of `review-rule.test.ts`; the doc pins of `journal-owed.test.ts`. [R1] [R2] [R5] [dod arm 2]
  - 4. `tests/surface/templates.test.ts` (T1-VERIFY-SKILL acceptance 3) passes with the two names of R8 in the coverage record: each is a method of the class `CardRunner` and occurs in `tests/scenarios/fault-points.test.ts`. [R8] [dod arm 2]
  - 5. Reviewer-verified against the diff. The two events carry the data of main plus `eventKey`, taken from the finding written in the locked update; the event type follows the disposition that write stores; the `deliverOwed` call names only its own key and holds nothing. In `changeFinding` the stop guard, the lease fence and the disposition rule of `review-policy` run before the event is owed, and an update that throws or is refused returns before `deliverOwed`, so it owes and appends nothing. In `src/core/types.ts` only the `OwedEvent.type` enum and its comment change. In `src/loop/card-runner.ts` only the bodies and comments of the three units of R7 change, with at most 29 added lines. The SKILL.md, docs and fragment texts make the statements of R8 to R10, name no private method and no line number of `card-runner.ts`, and the `Sync commit:` line of the skill stays. `tests/surface/changelog-fragments.test.ts` passes. [R1] [R2] [R3] [R5] [R6] [R7] [R8] [R9] [R10]
  - 6. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/card-runner-family.test.ts`. `npm run build && npm run bench -- --check` exits 0, and `cli.start` loads the 272 modules of main. [R6] [R7] [dod arm 1] [dod arm 3]
depends_on: []
budget: 125
tdd: true
diagnosis:
  root_cause: "The two finding dispositions journal their event with a plain append after the card-run write, and record nothing owed in that write. `disputeFinding` (`src/loop/card-runner.ts:289-294` at d28747f2) saves the dispute through `changeFinding` (`:441-449`) and then appends `FINDING_DISPUTED` (`:292`); `acceptFinding` (`:297-301`) does the same for `FINDING_ACCEPTED` (`:299`). When the append fails, or the process stops between the write and the append, no later command appends the event: the stored finding is disputed or open again, and `journalOwed` holds nothing. `OwedEvent.type` (`src/core/types.ts:887`) does not admit either type. `ruleFinding` (`:316-329`), the third disposition, already owes its `FINDING_RULED`."
  same_class: "`git grep -n \"'FINDING_\" -- src/loop` finds these two plain appends (`:292`, `:299`) and the owed `FINDING_RULED` of `ruleFinding` (`:320`); no other finding event exists. The search `git grep -n -E \"journal\\(goal.id\\).append\" -- src/loop/card-*.ts` also finds plain appends of other event types after a card-run write: the `CARD_STATE` of a stop saved meanwhile (`src/loop/card-review-common.ts:392`), the `REVIEW_DECIDED` of released reservations (`src/loop/card-formal-review.ts:484`) and of a ship-path decision (`src/loop/card-ship-result.ts:154`). They are other events of other commands, outside issue 1040; no open issue names the two `REVIEW_DECIDED` appends, so the owner decides on a follow-up issue."
sweep: "Main d28747f2. Issue 1040 cites `src/loop/card-runner.ts:288-301` at b6e23203; the methods have not moved since. Card T1-RUNNER-SPLIT-FINDINGS, held by the owner's ruling of 2026-12-11 ('Fix #1040 first'), moves `disputeFinding`, `acceptFinding` and `changeFinding` to `src/loop/card-findings.ts` after this card, so it carries the fixed bodies. The fix reads only host members `ruleFinding` already reads (`owe`, `owedWith`, `deliverOwed`, `updateRun`), so that card's manifest, host and `FindingsDeps` keys stay valid. The fault-point stages A to J drive no dispute and no withdrawal, so no stage gains or loses a write; the two new tests cover both writes."
forbid: [network, credentials]
non_goals:
  - "a fault-point stage in `COVERED` for `review dispute` or `review accept`: the two tests enumerate every fault point of each command and take one `card next`, which is the fault the issue names"
  - "the `CARD_STATE` of `src/loop/card-review-common.ts:392` and the `REVIEW_DECIDED` appends of `src/loop/card-formal-review.ts:484` and `src/loop/card-ship-result.ts:154`: other events and other commands"
  - "a hold of the other owed entries (`hold: 'others'`): the three disposition commands keep one delivery form, that of `review rule`"
  - "`docs/ARCHITECTURE.md`: its sentence of card T0-JOURNAL-FAULT-EVENTS names no disposition event"
  - "a move of the `Sync commit:` line of the verify skill: it moves at the closure, on main"
  - "a change to `src/cli/main.ts`: the CLI prints the run the method returns, as before"
hygiene: "Issue 1040, findings F1 and F2 of R3 decision 1 of T1-RUNNER-SPLIT-FINDINGS. Model: card T0-PRE-REVIEW-OWED (PR 1035). The verify skill `verify-card-run-writes` applies: this card changes files of its coverage record. Prototype on a scratch worktree detached at d28747f2, `git diff --numstat` with `git add -N`: card-runner.ts 13 added 10 deleted, types.ts 3 and 2, fault-points.test.ts 59 and 1, SKILL.md 5 and 1, OPERATIONS.md 1 and 1, fragment 1: 97 lines; budget 125 adds 29%. In `card-runner.ts` the three units gain 13 lines and lose 10, so the rerun of T1-RUNNER-SPLIT-FINDINGS moves 3 lines more each way, 6 counted lines within its budget 420. `aidlc cards impact --worktree` lists open cards that also edit `docs/OPERATIONS.md` or `src/core/types.ts`. None of them names `OwedEvent`, `journalOwed` or card T0-JOURNAL-FAULT-EVENTS, so this card depends on none. The stage 2 move cards edit `src/loop/card-runner.ts`; the owner holds them until this card merges."
---

# T0-FINDING-EVENTS-OWED

Issue: 1040

## Deliverable
The card-run write of `review dispute` owes its `FINDING_DISPUTED` event, and that of `review accept` owes its `FINDING_ACCEPTED` event. An append that fails after the write is made once by the next card command.

## Context
Card T0-JOURNAL-FAULT-EVENTS made each decision event owed in the write that commits it, and card T1-REVIEW-RULE-2 did the same for the owner's ruling (`FINDING_RULED`). The author's two dispositions kept the old order: each stores the finding and then appends its event, with nothing owed. A failed append loses the event for good. The stored run then holds a dispute or a withdrawal that the journal never records, which the verify skill's property forbids.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/journal-owed.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; every other DoD test passes with no line changed; the bench check passes.

## Draft evidence
| Check | Result |
|---|---|
| Prototype tests at d28747f2 on main source, `node --test --test-name-pattern T0-FINDING-EVENTS-OWED tests/scenarios/fault-points.test.ts` | exit 1; tests 2, fail 2; each `k=2: the next card next appends the lost event once when the disposition is stored, and none when it is not`, 0 !== 1 (`red-1040.txt`) |
| Same, with the prototype change | exit 0; tests 2, pass 2 (`green-1040.txt`) |
| The card's dod_command on the prototype, with this card in the scratch worktree's specs/tasks | exit 0; typecheck and check:tree 466 pass; tests 332, pass 332, the fault-point file included; `bench: every count within its ceiling (6 journeys)`, `cli.start` 272 modules (`dod-1040.txt`, `bench-1040.json`) |
| `aidlc cards validate --worktree --card T0-FINDING-EVENTS-OWED`; `aidlc cards validate --worktree` | ok, one [CARD-TIER] warn; ok, 836 cards, no blocking finding (`validate-1040.txt`, `validate-all-1040.txt`) |
| Mutants, each with the two new tests (`mutants-1040.txt`) | M1 the `deliverOwed` call removed: both fail (`the append follows the disposition write`). M2 the write records nothing owed: both fail (same message). M3 `keys: []`: both fail (`journals its event once, as its own`). M4 `hold: 'others'` added: both fail (`appends the earlier owed event once, completed`). M5 `disputes` counted on the caller's snapshot: acceptance 1 fails (`the event carries the data of main`) |
| Files | `_local/issue-cards-2026-12-11h/proto-1040.diff` |

## PR summary

### What
The card-run writes of `review dispute` and `review accept` owe their `FINDING_DISPUTED` and `FINDING_ACCEPTED` events. A failed append is made once by the next card command.

### Why / Intent
A failed append after either write lost the event for good, so the journal missed a disposition the run had stored. Closes #1040.

### How / Behaviour
The disposition write records the event of the disposition it stores in `journalOwed` through `owe` and `owedWith`. The command appends it with `deliverOwed` right after the write, as `review rule` does.

### System impact
The journal gets the same events, now with `eventKey`, and keeps them after a failed append.
CLI/API/state compatibility: an owed entry of type `FINDING_DISPUTED` or `FINDING_ACCEPTED` may appear in `journalOwed`; the schema admits both types after this card. A run written by an older build holds neither.
Performance and resource lifetime: one lock section with no write after each disposition write.
Concurrency and locking: the append runs in the card-run lock section of `deliverOwed`, as for the other owed events.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: no new authority.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests fail each fault point of the dispute and of the withdrawal in turn and check that the next `card next` leaves the stored finding and the journal in agreement.
Failure cases: the disposition write fails; the append after it fails.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Low: two writes take the owed-event form of `review rule`.
Failure and detection: a lost or doubled event fails the two tests.
Rollback and state recovery: revert the commit only when no stored card run holds an owed entry of type `FINDING_DISPUTED` or `FINDING_ACCEPTED`. A build without this card refuses to parse such a run, and the append does not remove the entry; a later owing write of the run removes an entry the journal holds.

### Ownership
Card T0-FINDING-EVENTS-OWED, issue 1040.

### Docs
`docs/OPERATIONS.md` gains one sentence in the paragraph of card T0-JOURNAL-FAULT-EVENTS; the verify skill's coverage record names the two methods. The changelog fragment records the change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/fault-points.test.ts`, `acceptance 1 (issue 1040)`. RED on 65c4c16d (main src): `k=2: the next card next appends the lost event once when the disposition is stored, and none when it is not`, 0 !== 1 | pass |
| 2 | Same file, `acceptance 2 (issue 1040)`. RED on 65c4c16d: the same message, 0 !== 1 | pass |
| 3 | The DoD test files: 332 tests, 332 pass, no existing test line changed (`git diff origin/main -- tests/` adds the import names and the new describe only) | pass |
| 4 | `tests/surface/templates.test.ts` in the DoD, with `CardRunner.disputeFinding` and `CardRunner.acceptFinding` in the coverage record | pass |
| 5 | `src/loop/card-runner.ts` 13 added, 10 deleted, in `disputeFinding`, `acceptFinding` and `changeFinding` only; `src/core/types.ts` the `OwedEvent.type` enum and its comment; `changelog-fragments.test.ts` passes | pass; reviewer reads the diff |
| 6 | `npm run typecheck` with `check:tree`: 466 pass; `npm run build && npm run bench -- --check`: `bench: every count within its ceiling (6 journeys)`, `cli.start` modules 272 | pass |

DoD on Windows (Node 22), host CPU at 100 % from parallel lanes: exit 0 in 856 s; the DoD test files took 593 s.

Guard sweep, each mutant alone on `src/loop/card-runner.ts`, then restored. Items 1 and 2 ran for M1 to M6:
- M1 the `deliverOwed` call removed: both fail.
- M2 the write records nothing owed (`journalOwed` kept): both fail.
- M3 `keys: []`: both fail.
- M4 `hold: 'others'` added: both fail (`the fault-free command appends the earlier owed event once, completed`).
- M5 the event type always `FINDING_DISPUTED`: acceptance 2 fails. M6 always `FINDING_ACCEPTED`: acceptance 1 fails.
- M7 the finding filter `f.id === changed.id` loosened to `true`: 7 of 122 tests of `t0-flow`, `card-goal`, `dispute-kind` and `review-rule` fail.
