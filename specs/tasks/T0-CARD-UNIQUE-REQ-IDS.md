---
id: T0-CARD-UNIQUE-REQ-IDS
title: "`aidlc cards validate` blocks a card that declares one requirement id more than once (issue 1321)"
status: todo
branch: T0-CARD-UNIQUE-REQ-IDS
worktree: D:\wt\AIDLC\T0-CARD-UNIQUE-REQ-IDS
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - changelog.d/T0-CARD-UNIQUE-REQ-IDS.md
  - specs/tasks/T0-CARD-UNIQUE-REQ-IDS.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN two or more requirement items of a card declare one id, `parseCardText` shall report one `[CARD-REQ-DUPLICATE]` finding for that id with the message `requirement R<n> is declared more than once; give each requirement its own id`, whether or not their texts are equal.
  - R2. `parseCardText` shall give each `[CARD-REQ-DUPLICATE]` finding the severity `block`, whatever the card's `status`, its `superseded_by` or the `strict` option.
  - R3. WHEN a card repeats more than one id, `parseCardText` shall report those ids in the order of their first repeat.
  - R4. `parseCardText` shall return every requirement item in `card.requirements`, in file order, a repeated one included.
  - R5. WHEN no requirement id of a card is declared more than once, `parseCardText` shall report no `[CARD-REQ-DUPLICATE]` finding at any severity.
  - R6. `changelog.d/T0-CARD-UNIQUE-REQ-IDS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card.test.ts`, test `T0-CARD-UNIQUE-REQ-IDS acceptance 1`: the rows `contradictory` to `advisory contract` of the Test cases table give exactly their findings. RED on the base. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, test `T0-CARD-UNIQUE-REQ-IDS acceptance 2`: the rows `distinct` to `absent` give no `[CARD-REQ-DUPLICATE]` finding and no blocking finding; the base gives the same. [R5] [dod arm 2]
  - 3. Every existing test of `tests/surface/card.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R1] [R5] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 5. Attempt evidence: `node bin/aidlc.js cards validate --worktree` on the candidate reports no `[CARD-REQ-DUPLICATE]` finding. [R1] [R2]
  - 6. Reviewer-verified against the diff: the fragment meets R6. [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 62
tdd: true
diagnosis:
  root_cause: "`parseCardText` collects requirement ids in the set `reqIds` (src/artifacts/card.ts:175-179 on 7d001b1a). The set drops a repeated id without a report, so `[R2]` resolves although two items declare R2."
  same_class: "`parseSpec` builds its id set the same way (src/artifacts/spec.ts:70); T0-SPEC-UNIQUE-IDS (issue 1310) fixes that site. No other file under src/ reads requirement ids (`git grep -n requirementItem 7d001b1a -- src`)."
sweep: "The cited lines card.ts:175-179 hold on 7d001b1a. A registry scan on 7d001b1a read 997 cards, 0 parse errors and 0 cards with a repeated id; specs/archive/tasks does not exist (scan.txt)."
forbid: [network]
non_goals:
  - "ids that differ only in leading zeros, such as `R1` and `R01`: they are two ids, as before"
  - "a requirement item with no text after `R<n>.`: it declares no id, as before"
  - "a numbering or ordering rule for requirement ids"
  - "a finding on an archived card: the registry drops archived findings, as before"
hygiene: "Prototype on 7d001b1a: 51 changed lines (card.ts 10, card.test.ts 40, fragment 1). Budget 62 is about 122% of 51. Evidence: _local/orch-2026-12-19/issue-1321/."
doc_sync: "No documentation change beyond the changelog fragment and the header comment of card.ts. No file under docs/ or README.md lists the card requirement sentinels."
---

# T0-CARD-UNIQUE-REQ-IDS

Issue: 1321

## Deliverable
`aidlc cards validate` blocks a card whose requirements declare one id more than once. One `[CARD-REQ-DUPLICATE]` finding names each repeated id.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. The orchestrator filed issue 1321 under the owner's account at 11:44Z, from a finding of the issue 1310 card drafter. It is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 75-95 changed lines with run records, cap 99, first in its batch. The finding blocks on every card, as `[CARD-REQ-DANGLING]` does. On 7d001b1a no registered card repeats an id (997 cards; Codex counted 0 on 506d2f60 too). So the finding blocks no registered card, and the card fixes none and keeps none advisory. Codex found no owner question.

## Design
The loop that builds `reqIds` puts an id seen before into a second set, `repeated`. Each id of `repeated` gives one finding, pushed before the citation checks. An item declares an id exactly when it did on the base: it matches `requirementItem` and has text. Ids are compared as text. `card.requirements` does not change.

## Test cases
`STORE` is `R1. The system shall store the record.` and `LIST` is `R2. The system shall list the records.` Each row runs `parseCardText` on `templateCard` with the row's requirements and an acceptance item citing the Cites ids. "The R1 finding" is the `[CARD-REQ-DUPLICATE]` finding of R1 with severity `block`.

| Row | Requirements | Cites | Card | Findings asserted | Result |
|---|---|---|---|---|---|
| `contradictory` | `R2. ... store ...`, `R2. ... delete ...` | R2 | todo | blocking | the R2 finding |
| `identical` | `STORE` twice | R1 | todo | blocking | the R1 finding |
| `two ids` | `STORE`, `LIST`, `LIST`, `STORE`, `STORE` | R1 | todo | blocking | the R2 finding, then the R1 finding |
| `merged` | `STORE` twice | R1 | `status: merged` | `[CARD-REQ-DUPLICATE]` | the R1 finding |
| `superseded` | `STORE` twice | R1 | `superseded_by: T1-BAR` | `[CARD-REQ-DUPLICATE]` | the R1 finding |
| `advisory contract` | `STORE` twice | R1 | `{ strict: false }` | `[CARD-REQ-DUPLICATE]` | the R1 finding |
| `distinct` | `STORE`, `LIST` | R1, R2 | todo | all | none |
| `shared citation` | `STORE` | R1 in two items | todo | all | none |
| `leading zero` | `STORE`, `R01. ... list ...` | R1, R01 | todo | all | none |
| `absent` | no `requirements` key | none | todo | all | none |

The first three rows also assert that `card.requirements` equals the row's list. In `two ids` the first-repeat order differs from the declaration and sorted orders, and R2 is not cited. The `contradictory` row is the reproduction of issue 1321.

## RED
The tests call only `parseCardText`, which exists on the base, and import no new export. They need no stand-in and cannot fail at module load. On the base acceptance 1 fails at its blocking-findings `deepEqual`, row `contradictory`, with actual `[]`. Acceptance 2 passes there.

## Mutants
Each fails acceptance 1 at the row named, or acceptance 2 where marked.

| Id | Change | Row |
|---|---|---|
| M1, M2, M3 | no finding; a warning; the message without the id | `contradictory` |
| M4 | one finding per repeated item | `two ids` |
| M5, M6 | only identical items; only items with different texts | `contradictory`; `identical` |
| M7 | ids compared as numbers | acceptance 2, `leading zero` |
| M8 | only a cited repeated id | `two ids` |
| M9 | every declared id | `two ids`; acceptance 2, `distinct` |
| M10, M11, M12 | reverse, declaration or sorted order | `two ids` |
| M13, M14, M15 | `active ? 'block' : 'warn'`; a warning when superseded; `advisory` | `merged`; `superseded`; `advisory contract` |
| M16 | a warning for each id declared once | acceptance 2, `distinct` |
| M17, M18 | `card.requirements` without identical items; reversed | `identical`; `contradictory` |

## Order with other cards
On 7d001b1a no card that is neither merged nor superseded lists `src/artifacts/card.ts` or `tests/surface/card.test.ts`. T0-CLOSE-CLEANUP and T0-FM-COMMENT-CUT list them and are superseded. The six T0-SPEC-* cards (issues 1309-1314) change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts`. This card shares no file with them. A card registered later that changes either file of this card runs after it.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 51 lines, which leaves 48 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 7 pass; on the base item 1 fails at its first `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1321/` on 7d001b1a: `scan.ts` and `scan.txt` (the registry scan), `red.txt`, `green.txt`, `dod.txt`, `mutants.mjs` and `mutants.txt` (M1 to M18), `validate.txt`, `validate-all.txt` (998 cards with this card, 0 blocking), `impact.txt` and `proto.diff`.
## PR summary
### What
`aidlc cards validate` now blocks a card that declares one requirement id twice. One `[CARD-REQ-DUPLICATE]` finding names each repeated id.
### Why / Intent
Issue 1321: a citation of a repeated id names no single requirement, and the validator accepted it. Ids that differ only in leading zeros stay distinct.
### How / Behaviour
`parseCardText` in `src/artifacts/card.ts` puts an id seen before into the set `repeated`. Each id in it gives one blocking finding, in the order of first repeat.
### System impact
CLI/API/state compatibility: one new blocking sentinel; no command, option or key changes. No registered card repeats an id.
Performance and resource lifetime: one more set per parsed card.
Concurrency and locking: Not applicable: parsing takes no lock.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: card text, matched by the existing requirement pattern.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/card.test.ts` adds acceptance 1 (six repeat rows) and acceptance 2 (five rows with no repeat, one with empty `R1.` items).
Failure cases: a contradictory repeat, an identical repeat, two repeated ids, merged, superseded and non-strict cards.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: the finding fires only on a repeated id.
Failure and detection: a card with a repeated id shows `[CARD-REQ-DUPLICATE]` in `aidlc cards validate`.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-CARD-UNIQUE-REQ-IDS, goal g-20261220143828-5c8021, issue 1321.
### Docs
`changelog.d/T0-CARD-UNIQUE-REQ-IDS.md` and the header comment of `src/artifacts/card.ts`.
## Attempt evidence
RED on 7d2eaf15 (tests only, base a73fe953): acceptance 1 fails at its blocking `deepEqual`, row `contradictory`, actual `[]`; acceptance 2 passes.

| Item | Proof | Result |
|---|---|---|
| 1-3, 6-7 | the DoD: acceptance 1 and 2, earlier tests unchanged, fragment, typecheck | pass |
| 4 | M1-M19, each alone, fail the named test (M19: R3 decision 2, row `empty item`) | pass |
| 5 | `cards validate --worktree`: 999 cards, 0 blocking, no `[CARD-REQ-DUPLICATE]` | pass |

Guard sweep: seen-before check (M1, M4-M7), severity (M2, M13-M15), id set (M8, M9, M16), order (M10-M12), requirements kept (M17, M18), text rule (M19). Equivalent: dropping the blank-text check (M20), since the parser trims each item.
