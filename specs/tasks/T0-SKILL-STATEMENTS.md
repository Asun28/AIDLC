---
id: T0-SKILL-STATEMENTS
title: "Twelve statements in the text that `aidlc init` installs say what the code does (issue 1631)"
status: merged
allow_paths:
  - .claude/skills/aidlc-loop/SKILL.md
  - .claude/skills/aidlc-loop/arc.md
  - .claude/skills/aidlc-loop/card-loop.md
  - .claude/skills/grilling/SKILL.md
  - .claude/skills/tdd/SKILL.md
  - templates/claude/skills/aidlc-loop/SKILL.md
  - templates/claude/skills/aidlc-loop/arc.md
  - templates/claude/skills/aidlc-loop/card-loop.md
  - templates/claude/skills/grilling/SKILL.md
  - templates/claude/skills/tdd/SKILL.md
  - CLAUDE.md
  - templates/CLAUDE.aidlc.md
  - changelog.d/T0-SKILL-STATEMENTS.md
  - specs/tasks/T0-SKILL-STATEMENTS.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/surface/prose-pins.test.ts tests/surface/doc-claims.test.ts tests/surface/claude-md-size.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-reuse.test.ts tests/surface/text-inventory.test.ts tests/surface/command-lines.test.ts tests/surface/card-loop-ci-wait.test.ts tests/surface/budget-doc.test.ts tests/surface/changelog-fragments.test.ts tests/infra/init.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc-loop/SKILL.md` shall name `aidlc card status <id>` for the lease of a card and `aidlc goal takeover <id>` for an expired goal lease, and shall say that `migrate.md` loads for data impact or a migration target.
  - R2. `aidlc-loop/arc.md` shall say that a contraction goes last among the ready cards, and that `maxWorkers` of one goal is the only limit on workers. It shall name no ownership check, no reviewer slot and no host-wide cap as a limit.
  - R3. `aidlc-loop/card-loop.md` shall name `.review/<id>.json` as the verdict file.
  - R4. `tdd/SKILL.md` shall say that `--red-receipt` belongs to `aidlc card attempt <id> --outcome success`, and shall not say that `card-loop.md` BUILD holds the rule "never weaken a test".
  - R5. `grilling/SKILL.md` shall say that the spec and plan checks accept a closed `[TBD: <question>]` line and report every other open marker.
  - R6. The aidlc section of `CLAUDE.md` shall give `aidlc monitor check` with `--file-intent`.
  - R7. Each live copy shall equal its template, and `changelog.d/T0-SKILL-STATEMENTS.md` shall hold one line that states the change.
acceptance:
  - "1. tests/surface/templates.test.ts and tests/surface/mirror.test.ts pass unchanged: the copies are equal, the five aidlc-loop files are ASCII and within their byte limits. [R7] [dod arm 2]"
  - "2. The other tests of the DoD pass unchanged. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [dod arm 2]"
  - "3. Reviewer-verified against the diff and the code that section Evidence names: each changed sentence says what the code does. [R1] [R2] [R3] [R4] [R5] [R6]"
depends_on: []
budget: 75
tdd: false
sweep: "`git grep` on 6b76d084 for `.review/<branch>`, `goal reconcile`, `goal status` with a lease, `writer cap`, `reviewer slot`, `needs-clarification` and `monitor check --bands` without `--file-intent`, outside specs, changelog, plans, evals, intent and docs/archive. Beside the files of this card it finds one more wrong statement, the head comment of src/delivery/github-ship.ts:5 (see non_goals), and true ones: planner.md:31, migrate.md:18, docs/OPERATIONS.md."
forbid:
  - "a new rule, or a changed rule, in any of the files"
  - "a change under src/ or tests/"
non_goals:
  - "the conversion of issue 913, which stays paused: this card corrects wrong statements only"
  - "code that does what `arc.md` said (option B of the issue)"
  - "the head comment of src/delivery/github-ship.ts:5, which no installation copies as an instruction; the next card that changes the file corrects it"
  - "a new copy for a repository that has the old files: `aidlc init` skips a file that exists"
doc_sync: "none beside the files of the card: docs/OPERATIONS.md already gives `--file-intent`."
---

# T0-SKILL-STATEMENTS

Issue: 1631

## Deliverable
A session that follows the installed text runs the command that does what the text says, and counts on no limit that the code does not apply.

## Evidence
Read at 6b76d084.

| Requirement | Code |
|---|---|
| R1 | `goal status` prints the goal record (src/cli/main.ts, `.command('status [id]')`), `card status` prints the lease, `goal reconcile` lists operations, `goal takeover` takes the lease; src/core/router.ts: `if (dataImpact \|\| target === 'migration') modules.push('migrate')` |
| R2 | src/core/arc.ts: `ordered` sorts contractions last, and a contraction is dispatched when it is the only ready card; src/loop/controller.ts gives `selectArc` no `ownershipControlsVerified` and no true `singleReviewerSlot`; `writerCap` of src/coordination/lease.ts has no caller |
| R3 | src/delivery/ship.ts, `readVerdictFile` |
| R4 | src/cli/main.ts, `card attempt`: `requiredOption('--outcome <o>')` |
| R5 | src/artifacts/plan.ts, `CLOSED_TBD`; src/artifacts/spec.ts, the comment "A closed question" |
| R6 | src/cli/main.ts, `monitor check`: `--file-intent` |

## Draft
The whole change exists: 63 changed lines, typecheck and the tests of the DoD green on 6b76d084.

## PR text
Closes #1631
