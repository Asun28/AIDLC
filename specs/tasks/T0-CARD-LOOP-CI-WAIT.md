---
id: T0-CARD-LOOP-CI-WAIT
title: "T0-CARD-LOOP-CI-WAIT: both card-loop.md copies name the ship CI WAIT in the selection precedence, within the 6500-byte cap"
status: merged
branch: T0-CARD-LOOP-CI-WAIT
allow_paths:
  - .claude/skills/aidlc-loop/card-loop.md
  - templates/claude/skills/aidlc-loop/card-loop.md
  - tests/surface/card-loop-ci-wait.test.ts
  - changelog.d/T0-CARD-LOOP-CI-WAIT.md
  - specs/tasks/T0-CARD-LOOP-CI-WAIT.md
dod_command: npm run typecheck && node --test tests/surface/card-loop-ci-wait.test.ts tests/surface/templates.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/card-close-cleanup.test.ts tests/surface/budget-doc.test.ts tests/surface/command-lines.test.ts tests/surface/coordinator-effort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `## Precedence` list of `card-loop.md` shall hold one item that maps a CI wait on the candidate's PR to WAIT, numbered directly after the BUILD item and directly before the SHIP item.
  - R2. The item of R1 shall state (a) that the agent calls `card next` again until CI settles; (b) that the deadline item ends the wait.
  - R3. The items of the list shall be numbered 1 to 12 with no gap.
  - R4. Each sentence of the file that the change shortens shall keep its rule, or state a rule that `templates/CLAUDE.aidlc.md` holds.
  - R5. The two copies shall stay byte-identical, ASCII-only and at most 6500 bytes.
  - R6. `changelog.d/T0-CARD-LOOP-CI-WAIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card-loop-ci-wait.test.ts` reads the `## Precedence` section of both copies. It asserts the items 1 to 12 in order, one item matching `CI wait` and `=> WAIT` between the BUILD and SHIP items, and `card next` and the deadline item number in that item. With this test added to an otherwise unchanged main copy, it fails: the list ends at 11 with no CI wait. [R1] [R2] [R3] [dod arm 2]
  - 2. `tests/surface/templates.test.ts` and `tests/scenarios/web-card-skills.test.ts` pass with no line changed: they assert R5. [R5] [dod arm 2]
  - 3. Every other test of the DoD files passes with no line changed. [dod arm 2]
  - 4. Reviewer-verified against the diff: each shortened sentence meets R4, and the item of R1 matches `selectCardState` item 11 (src/core/card-machine.ts:134-135), and it instructs repeated `card next` calls until CI settles and states that the deadline item ends the wait. [R1] [R2] [R4]
  - 5. Reviewer-verified against the diff: the fragment states the deliverable in one line. [R6]
depends_on: []
budget: 70
tdd: true
diagnosis:
  root_cause: "T0-SHIP-CI-WAIT-DOCS (PR 932) added the CI WAIT to CLAUDE.md and the docs but left card-loop.md (non-goal 1), whose two copies were at 6493 of 6500 bytes. The list at :9-20 still ends at SHIP."
  same_class: "SKILL.md, arc.md and release.md list no card selection. The CI WAIT is described in docs/OPERATIONS.md:871, docs/ARCHITECTURE.md:171 and CLAUDE.md:53."
sweep: "Reviewed at main c7b7276d. Both copies are 6493 bytes and identical (`git ls-files --eol`: lf). A one-line item needs about 90 bytes, so other text must give way. Tests that pin card-loop.md text: templates.test.ts:20 (cap), :43-45, :234-235, :557-564; web-card-skills.test.ts:269-271; build-red-narration.test.ts:71; card-close-cleanup.test.ts:710-795 (CLOSE section); budget-doc.test.ts:68; command-lines.test.ts:93; coordinator-effort.test.ts:40. A scratch copy of main took this edit: the new item `11. CI wait on the candidate's PR => WAIT: repeat `card next` until CI settles; item 6 ends it.`, SHIP renumbered 12, `, never in the worktree` cut after `from the MAIN checkout`, `Dirty/untracked inputs need the digest, not only a SHA.`, and `never rebase or amend receipt-bound or published history;` cut from the Base line (CLAUDE.aidlc.md Hard limits holds it). It measured 6496 bytes; the pin tests above gave 263 pass, 0 fail, 2 skipped. BUILD may choose other cuts that meet R4."
non_goals:
  - "raising the 6500-byte cap: a test policy change for the owner"
  - "the narration of the CI WAIT directive: it already names `aidlc card next` (src/loop/card-runner.ts:3650)"
  - "docs/OPERATIONS.md, docs/ARCHITECTURE.md and CLAUDE.md: they already describe the CI WAIT"
hygiene: "From issue 933. Skill text only; the new test is the RED. Estimate (added plus deleted), counted on the candidate diff and the draft test: each copy 11 (6 added, 5 deleted), so 22; test 36; changelog 1; total 59. Lessons checked (docs/LESSONS.md, ten newest on 2026-12-09): none applies beyond counting every added and deleted line (T0-FOLLOWUP-SECRET-CHECK). Edit both copies; they must stay identical."
---

# T0-CARD-LOOP-CI-WAIT

## Deliverable
Both `card-loop.md` copies list the CI WAIT between BUILD and SHIP, tell the agent to call `card next` until CI settles, and stay within 6500 bytes.

From issue 933.

## Context
The CI WAIT reaches the agent as a `wait` directive, so no step fails today. The loop module still lists 11 items and ends at SHIP. The copies have 7 bytes left, so the item fits only if other sentences get shorter.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-loop-ci-wait.test.ts tests/surface/templates.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/card-close-cleanup.test.ts tests/surface/budget-doc.test.ts tests/surface/command-lines.test.ts tests/surface/coordinator-effort.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes on both copies; the cap and identity tests stay green.

## Budget
| Part | Lines |
|---|---|
| Two `card-loop.md` copies | 22 |
| `tests/surface/card-loop-ci-wait.test.ts` | 36 |
| Changelog fragment | 1 |
| Margin | 11 |

## Attempt evidence
| Check | Result |
|---|---|
| RED at a8ae1845 | `card-loop-ci-wait.test.ts` fails: `.claude/skills/aidlc-loop/card-loop.md: items 1 to 12` (pass 0, fail 1) |
| DoD | exit 0; typecheck tree 269 pass; DoD tests 225, 223 pass, 0 fail, 2 skipped |
| Size | both copies 6496 bytes, identical, ASCII-only |
| Sweep: drop `card next` | killed |
| Sweep: drop or change the deadline item number (`item 6` to none, to `item 7`) | killed |
| Sweep: map to a state other than WAIT | killed |
| Sweep: CI item after SHIP | killed |
| Sweep: numbering gap (SHIP as 13) | killed |
| Sweep: drop `CI` from the item | killed |
| Impact tests outside the DoD | `dod-receipt-required.test.ts`, `init.test.ts`: 43 pass, 0 fail; `pre-review.test.ts` reads the path only as a string |
