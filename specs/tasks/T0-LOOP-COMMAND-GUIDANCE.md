---
id: T0-LOOP-COMMAND-GUIDANCE
title: "The aidlc-loop skill ships and runs Tier S cards through `aidlc card next <id>` and names no `task-loop` or `aidlc card ship` (issue 1290)"
status: todo
branch: T0-LOOP-COMMAND-GUIDANCE
worktree: D:\wt\AIDLC\T0-LOOP-COMMAND-GUIDANCE
allow_paths:
  - templates/claude/skills/aidlc-loop/card-loop.md
  - .claude/skills/aidlc-loop/card-loop.md
  - templates/claude/skills/aidlc-loop/arc.md
  - .claude/skills/aidlc-loop/arc.md
  - tests/surface/templates.test.ts
  - changelog.d/T0-LOOP-COMMAND-GUIDANCE.md
  - specs/tasks/T0-LOOP-COMMAND-GUIDANCE.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/card-loop-ci-wait.test.ts tests/surface/lane-fresh-agent.test.ts tests/surface/budget-doc.test.ts tests/surface/coordinator-effort.test.ts tests/surface/verifier-binding.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/card-close-cleanup.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The SHIP section of `card-loop.md` shall name `aidlc card next <id>` as the ship step, state that SHIP runs the configured adapter, and name the scaffold adapter's `task.ps1 -Phase ship` in the MAIN checkout.
  - R2. The PREPARE section of `card-loop.md` shall send Tier S / scaffold-core cards through `card next` under the same admission.
  - R3. `arc.md` shall state that Tier S / scaffold-core cards use `aidlc card next <id>` under the same shared admission and that missing capabilities block.
  - R4. No copy of the five aidlc-loop skill files shall name `task-loop` or `aidlc card ship`.
  - R5. Each sentence of `card-loop.md` that the change shortens to stay within its cap shall keep its rule.
  - R6. The two copies of each file shall stay byte-identical, ASCII-only and within their caps: 6500 bytes for `card-loop.md`, 4500 for `arc.md`.
  - R7. `changelog.d/T0-LOOP-COMMAND-GUIDANCE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/templates.test.ts`, test `T0-LOOP-COMMAND-GUIDANCE acceptance 1`, reads both copies with white space collapsed. It asserts the R1, R2 and R3 sentences and no `task-loop` or `aidlc card ship` match in the five files. RED on main: it fails at the R1 assertion. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Attempt evidence: each mutant of the Mutants section, applied alone, fails the test of acceptance 1. [R1] [R2] [R3] [R4]
  - 3. The cap and ASCII test of `templates.test.ts`, `tests/surface/mirror.test.ts` (in `check:tree`) and `tests/scenarios/web-card-skills.test.ts` pass with no line changed. [R6] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed. [dod arm 2]
  - 5. Reviewer-verified against the diff: each shortened sentence meets R5. [R5]
  - 6. The fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 45
tdd: true
diagnosis:
  root_cause: "The first commit (b9457c9e) wrote both lines from docs/plans/PLAN-aidlc-loop.md:18, where `task-loop` is a skill of the meta repository. No such skill, command or module ships. `aidlc card ship` is a scaffold-only phase wrapper (src/cli/main.ts:1080); every ship path ships inside `aidlc card next` SHIP (src/loop/card-act.ts:61)."
  same_class: "`tr '\\n' ' '` over the five skill files lists 32 `aidlc` spans; `aidlc card ship <id>` at card-loop.md:76 is the only one that names a ship step. SKILL.md, release.md and migrate.md name neither `task-loop` nor `aidlc card ship`. T0-LOOP-COMMAND-VALIDATION adds the check of every span against the CLI."
sweep: "On 1b801d03, `grep -rn 'task-loop\\|card ship'` over templates/ and .claude/ finds card-loop.md:47 and :76 and arc.md:32 in each copy; migrate.md:24 says `ordinary card ship` (no command). Both card-loop.md copies are 6496 of 6500 bytes; both arc.md copies are 4476 of 4500. Tests that pin card-loop.md or arc.md text, each in the DoD: templates.test.ts, command-lines.test.ts:93, card-loop-ci-wait.test.ts, lane-fresh-agent.test.ts:46, budget-doc.test.ts:66, coordinator-effort.test.ts, verifier-binding.test.ts:302, web-card-skills.test.ts:266, build-red-narration.test.ts:68, dod-receipt-required.test.ts:462, card-close-cleanup.test.ts, prose.test.ts:307 (in `check:tree`)."
forbid: [network]
non_goals:
  - "the check of every `aidlc` span against the registered CLI commands: T0-LOOP-COMMAND-VALIDATION"
  - "`aidlc card ship` and the other scaffold phase commands: unchanged; they stay for an operator on the scaffold path"
  - "raising a byte cap: a test policy change for the owner"
  - "docs/plans/PLAN-aidlc-loop.md and its archive: plan history, left as written"
hygiene: "Issue 1290. Prototype over 1b801d03: 39 changed lines outside the card file (skill files 28, the test 10, the fragment 1). Budget 45. RED, Windows, Node 22.23.1: 1 of 1 test fails at the R1 assertion (red-1.txt). Both card-loop.md copies measure 6499 bytes after the change; both arc.md copies 4464. Lessons checked (docs/LESSONS.md, ten newest): T0-SHIP-LOCAL-REMOTE-FIXTURE (RED reaches the assertions: the test reads files that exist, so no stand-in is needed); T0-TEMP-CHECKOUT-BENCH (absence asserted on the matched texts with deepEqual)."
doc_sync: "none: the loop's behaviour does not change; docs/OPERATIONS.md:191 already states that `card ship` is a scaffold phase command."
---

# T0-LOOP-COMMAND-GUIDANCE

Issue: 1290

## Deliverable
Both copies of the aidlc-loop skill name `aidlc card next <id>` as the ship step and as the Tier S / scaffold-core path. They name no `task-loop` and no `aidlc card ship`.

## Decision
The owner re-sent the standing delegation on 2026-12-20. Under it, the orchestrator takes Codex's solution of each new issue as the decision (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). Codex's solution, section "#1290" of `solutions/answer-A5.txt`, is the decision: class READY, two cards in order. This card is the first, the guidance. `aidlc card ship` exists as a scaffold-only wrapper. So the defect is the guidance, not a missing command. The solution sets the ship wording: "Ship: `aidlc card next <id>`; SHIP runs the configured adapter". For Tier S it sets `aidlc card next <id>` under the same shared admission. Codex agreed this card in round 1 (`answer-1-1.txt`).

## Design
`card-loop.md` has 4 bytes left, so the new text replaces old text and four sentences get shorter:
- PREPARE: "Tier S / scaffold-core => task-loop, same admission." becomes "Tier S / scaffold-core: `card next`, same admission." The sentence before it already sends a missing capability to STOP/capability.
- SHIP: "Ship command: `aidlc card ship <id>` (scaffold: task.ps1 -Phase ship from the MAIN checkout)." becomes Codex's sentence, followed by "(scaffold: task.ps1 -Phase ship in the MAIN checkout)." The adapter runs the script with the main checkout as its directory (src/delivery/ship.ts:405).
- "Preserve explicit base and mode across retries" and "Do not change ReviewGate defaults" become one sentence: "Keep explicit base/mode across retries and ReviewGate defaults".
- "an auth failure never becomes local mode" becomes "an auth failure never means local mode".

`arc.md` takes Codex's Tier S sentence in place of the `task-loop` line.

## Mutants
| Id | Change, applied alone | Fails |
|---|---|---|
| G1 | template card-loop.md ship step names `aidlc card ship <id>` | acceptance 1 |
| G2 | live arc.md Tier S line goes through `task-loop` | acceptance 1 |
| G3 | live card-loop.md Tier S line names `task-loop` | acceptance 1 |
| G4 | template release.md gains `aidlc card ship <id>` | acceptance 1 |
| G5 | template SKILL.md gains `task-loop` | acceptance 1 |
| G6 | template card-loop.md: SHIP runs `task.ps1`, not the configured adapter | acceptance 1 |

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 39 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/card-loop-ci-wait.test.ts tests/surface/lane-fresh-agent.test.ts tests/surface/budget-doc.test.ts tests/surface/coordinator-effort.test.ts tests/surface/verifier-binding.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/card-close-cleanup.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 passes on both copies; the cap, identity and pin tests stay green; the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1290/`, Windows 11, Node 22.23.1: `red-1.txt`, `green-1.txt`, `dod-1.txt`, `mutants-1.txt` (script `s/mutants-1.sh`), `validate-1.txt`, prototype `proto-1.diff`, Codex round answers `answer-1-<n>.txt`.

## PR summary
### What
The aidlc-loop skill now names `aidlc card next <id>` as the ship step and as the Tier S / scaffold-core path. It no longer names `task-loop` or `aidlc card ship`.
### Why / Intent
Issue 1290: no `task-loop` skill or command ships, and `aidlc card ship` is a scaffold-only phase wrapper. Every ship path ships inside `card next` SHIP. Raising the byte cap of `card-loop.md` was not taken; it is an owner decision.
### How / Behaviour
`card-loop.md` replaces its PREPARE and SHIP sentences and shortens two others to stay within 6500 bytes. `arc.md` replaces its Tier S line. Both copies, `templates/claude/` and `.claude/`, change the same way.
### System impact
CLI/API/state compatibility: no command, option, exit code or record changes; only skill text changes.
Performance and resource lifetime: Not applicable: no code changes.
Concurrency and locking: Not applicable: no code changes.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: Not applicable: no new input.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/templates.test.ts` adds acceptance 1. It reads both copies and asserts the three new sentences and no `task-loop` or `aidlc card ship` in the five files.
Failure cases: six mutants, each applied alone, fail the test.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite and the build.
### Risk
Low: skill text only; the cap, ASCII and mirror tests still pass.
Failure and detection: a wrong sentence shows as a failure of acceptance 1 or of a pin test.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-LOOP-COMMAND-GUIDANCE, goal g-20261220172049-ef716a, issue 1290.
### Docs
`changelog.d/T0-LOOP-COMMAND-GUIDANCE.md`. docs/OPERATIONS.md already calls `card ship` a scaffold phase command.

## Attempt evidence
RED on 985806f6 (test only, base a158613b): acceptance 1 fails at the R1 assertion (`templates\claude: card-loop.md ship step`), not at load. Both copies after GREEN: card-loop.md 6499 bytes, arc.md 4464.

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts` acceptance 1 | pass |
| 2 | mutants G1 to G6, each applied alone (`_local/lanes/T0-LOOP-COMMAND-GUIDANCE/mutants.txt`) | 6 of 6 fail acceptance 1 |
| 3 | cap and ASCII test, `mirror.test.ts`, `web-card-skills.test.ts`, no line changed | pass |
| 4 | the other DoD tests, no line changed | pass |
| 5 | reviewer check of the four shortened sentences | R3 |
| 6 | fragment, `changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck`, `check:tree` included | pass |

Guard sweep (test guards): G4 kills dropping `aidlc card ship` from the absence regex; G5 kills dropping `task-loop`; removing the white-space collapse fails every wrapped sentence.
