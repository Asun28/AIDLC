---
id: T0-PILOT-SHORT-CARD
title: "A model-free test builds two text-pilot A snapshots whose task cards differ only by a restated deliverable and acceptance, and `short-card.md` records both sizes and a paired protocol (issue 1367)"
status: todo
branch: T0-PILOT-SHORT-CARD
worktree: D:\wt\AIDLC\T0-PILOT-SHORT-CARD
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/short-card.md
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T0-PILOT-SHORT-CARD.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The fixture test shall build two A snapshots with `snapshot` from one fixture repository and two `Prereg` inputs that differ only in `card`: the sanitized task card, and that card plus one heading, its deliverable and its acceptance items.
  - R2. The fixture test shall assert that the two trees differ only at `specs/tasks/T0-PILOT-TASK.md`, and that each line the long card adds, except the heading, is a short card body line or a parsed acceptance item.
  - R3. The fixture test shall assert that both cards parse to one `card` object and one findings list, with no blocking finding, the scoring allowlist as `allow_paths`, the verification command as `dod_command`, and no trace hit.
  - R4. `eval/text-ablation/pilot/short-card.md` shall state (a) the UTF-8 size of each card, `2334 bytes` and `2557 bytes`, which the fixture test checks, and (b) that their difference is text size, not a measured token or cost saving.
  - R5. `short-card.md` shall describe a future paired run of condition A with (a) matched model settings, (b) an order counterbalanced by a seed fixed first, and (c) the measures observed card reads, input tokens, cost, failed probes and repair attempts.
  - R6. `short-card.md` shall state (a) that it changes no frozen A/C allocation, run order or outcome rule of `prereg.md`, and (b) that a run needs the owner's approval of its pairs and money cap.
  - R7. The candidate shall leave `pilot.ts`, `prereg.md`, `src/`, every other test and every card but this one unchanged.
acceptance:
  - 1. The new test `T0-PILOT-SHORT-CARD acceptance 1` passes. RED on the base at its last `deepEqual`: `short-card.md` is absent, so both sizes are missing. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every other test of `tests/surface/text-pilot.test.ts` passes with no line changed. [R7] [dod arm 2]
  - 3. Attempt evidence holds RED as the `not ok` line and the first error line of the failing test, verbatim, and the Mutants table result. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: `short-card.md` makes statement (b) of R4 and the statements of R5 and R6. [R4] [R5] [R6]
  - 5. Reviewer-verified against the diff: the candidate adds the one test and `short-card.md` and changes no other line. No code is replaced. [R7]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PILOT-TASK-EXPOSURE]
budget: 50
tdd: true
forbid:
  - network
  - "a model launch, a paid API call, `pilot.ts launch` or a pilot run: the issue 914 execution hold and the US$70 cap stay as they are"
  - "a change to src/, docs/, changelog.d/, templates/, `pilot.ts`, `prereg.md` or any card other than this one"
non_goals:
  - "a model run, a token count or a cost measurement: the byte counts are text size only"
  - "condition C, and any change to the frozen A/C allocation, run order, outcome rules or task card of `prereg.md`"
  - "the task-card templates, `src/artifacts/card.ts` and the prose of real cards: the issue 1368, 1371, 1381 and 1382 cards own them"
  - "a reader of token use or cost: the protocol names the transcript fields, and a later run card reads them"
hygiene: "Prototype on eafb97a0 with the T0-PILOT-DOD-PROBE, T0-PILOT-LAUNCH-ONCE, T0-PILOT-HOST-EVIDENCE and T0-PILOT-TASK-EXPOSURE prototypes applied (scratch commit e0e1b610): 45 changed lines outside the card file (short-card.md 25, test 20). Budget 50 is 110% of 45, rounded up. No changelog fragment: only an eval document and a test change, and `eval/` and `tests/` are outside the package `files`."
---

# T0-PILOT-SHORT-CARD

Issue: 1367

## Deliverable
A model-free fixture now isolates repeated card prose in the text pilot. Today A and C get one task card, so their score difference cannot show what restating the contract costs or gains. The new test builds a matched pair of A snapshots. `short-card.md` records their sizes and a protocol for a future paired run.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A17.txt`, section #1367 and its fixture note) is the decision under the owner's delegation: READY, no owner question. This card takes its separate test on `fixtureRepo`, `snapshot` and `listing`, and its two A snapshots from identical inputs. It takes the appended deliverable and acceptance text and the identical parse, scope, prompt, probe and trace checks. It takes the `short-card.md` protocol. The issue text is unchanged since it was filed at 04:33Z, and it has no comment.
Differences from the decision:
- The sizes are 2334 and 2557 bytes, not 2103 and 2316. The merged card of T0-PILOT-VALID-TASK has a longer sweep than the decision's in-memory card.
- The test reads both sizes from `short-card.md`, so the recorded counts cannot drift from the fixture.
- "Proof identifiers" are read as the parsed `requirements` and `acceptance` with their citations, and `dod_command`. The parsed `card` objects hold all three.

## Design
- The long card is the short card, a blank line, the heading `## Deliverable and acceptance, restated`, the parsed deliverable sentence and each parsed acceptance item.
- The added text follows the front matter, so the parser reads one contract from both cards.
- The two `Prereg` inputs differ only in `card`, and the test asserts it. The launch recipe, caps, prompt, probes and traces are therefore the same.
- `pilot.ts` and `prereg.md` are unchanged: `snapshot` already writes the card it is given.

## Test cases
The one test asserts, in this order:
1. The two trees differ only at the task card, and each holds its card byte for byte.
2. The two `Prereg` inputs differ only in `card`.
3. Both cards parse to one `card` object and one findings list. No finding blocks. `allow_paths` is the scoring allowlist, and `dod_command` is the verification command.
4. The long body starts with the short body. Each added line, except the heading, is a short body line or a parsed acceptance item.
5. Neither snapshot has a trace hit.
6. `short-card.md` holds `2334 bytes` and `2557 bytes`, the UTF-8 sizes of the two cards.

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs). The case is the Test cases item at which acceptance 1 fails.

| Id | Change | Fails |
|---|---|---|
| M1 | `snapshot` also writes the card to a second path | acceptance 1, case 1 |
| M2 | `snapshot` writes the card without its last newline | acceptance 1, case 1; harness acceptance 1 (snapshots) |
| M3 | the long card adds a hint line | acceptance 1, case 4 |
| M4 | the long card restates the acceptance in the front matter | acceptance 1, case 3 |
| M5 | the long run also changes the prompt | acceptance 1, case 2 |
| M6 | the long card is the short card | acceptance 1, case 1 |
| M7 | `short-card.md` states a wrong short size | acceptance 1, case 6 |
| M8 | `short-card.md` omits the long size | acceptance 1, case 6 |

## Order with other cards
This card is the sixth of six serialized pilot cards, issues 1362 to 1367, which all change `tests/surface/text-pilot.test.ts`. It runs after T0-PILOT-TASK-EXPOSURE. The protocol's observed card reads use the task card row of `exposure` that T0-PILOT-TASK-EXPOSURE adds.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 45 lines outside this file, which leaves 54 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
In `_local/orch-2026-12-19/issue-1367/`, on eafb97a0 with the four earlier pilot prototypes (scratch commit e0e1b610): `red.txt` (by `excerpt.mjs` from `red-full.txt`), `green.txt` and `dod.txt` (by `evidence.sh`; `dod.txt` with this card in `specs/tasks/`), `mutants.txt` (by `mutants.mjs`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary

### What
A new model-free test builds two condition A snapshots whose task cards differ only by a restated deliverable and acceptance. `short-card.md` records both card sizes and a protocol for a future paired run.

### Why / Intent
Issue 1367: conditions A and C get one task card, so their scores cannot show what restated card prose costs. A model run is not taken: the issue 914 hold and the US$70 cap stand.

### How / Behaviour
The test calls `snapshot` twice with `Prereg` inputs that differ only in `card`. It checks the two trees, the parsed contract, the trace search and each labelled size in `short-card.md`. Read `tests/surface/text-pilot.test.ts`, then `eval/text-ablation/pilot/short-card.md`.

### System impact
Only a test and an eval document change; no shipped code changes.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: the test writes two snapshots under a temporary directory.
Concurrency and locking: Not applicable: no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: no new path runs outside the test.
Untrusted input: Not applicable: the test reads only its fixture and the repository document.
Secrets and personal data: Not applicable: none reach the test or the document.
Dependency changes: Not applicable: no package changes.

### Tests and review
Test `T0-PILOT-SHORT-CARD acceptance 1` proves the paired snapshots and the recorded sizes. Eight mutants each fail it.
Failure cases: an extra written path, a changed prompt, an added hint line, a front matter change and a wrong size each fail.
Evidence and verification limits: the DoD ran on the candidate on Windows. CI runs the full suite and the build.

### Risk
Low: the change adds one test and one document.
Failure and detection: a fixture or harness change that alters either card fails the test.
Rollback and state recovery: revert the commit; it leaves no state.

### Ownership
Card T0-PILOT-SHORT-CARD, goal g-20261222002851-1f7db0, issue 1367.

### Docs
`eval/text-ablation/pilot/short-card.md` is new. No changelog fragment: `eval/` and `tests/` are outside the package files.

## Attempt evidence
RED on af2a78ab (test only, `short-card.md` absent), verbatim:
- `not ok 17 - T0-PILOT-SHORT-CARD acceptance 1: an A snapshot of the sanitized card and one of the card with its deliverable and acceptance restated differ only at the card, parse to one contract, and short-card.md records both sizes [R1] [R2] [R3] [R4]`
- `Expected values to be strictly deep-equal:` at line 516, the last `deepEqual`: actual `['2334 bytes', '2557 bytes']`, expected `[]`. R3 decision 1 bound each size to its label; the absent document then fails at line 517.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD arm 2, test `T0-PILOT-SHORT-CARD acceptance 1` | pass |
| 2 | DoD arm 2, the other 18 tests of `text-pilot.test.ts`; `git diff` adds lines only | pass |
| 3 | RED above; Mutants M1 to M8 on the candidate: each fails acceptance 1 (lines 508, 508, 512, 511, 509, 508, 517, 517 = cases 1, 1, 4, 3, 2, 1, 6, 6); M2 also fails harness acceptance 1; after the R3 repair, swapped sizes fail at line 517 | pass |
| 4 | R3 review of `short-card.md` | pending R3 |
| 5 | R3 review of the diff: 2 files added to, no line removed | pending R3 |
| 6 | DoD arm 1, `npm run typecheck` with `check:tree` | pass |
