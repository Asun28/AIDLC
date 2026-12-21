---
id: T0-PLAN-PROJECT-GUIDANCE
title: "The installed plan guide previews draft cards with `aidlc cards project --plan <file>`, the form the CLI accepts (issue 1308)"
status: todo
branch: T0-PLAN-PROJECT-GUIDANCE
worktree: D:\wt\AIDLC\T0-PLAN-PROJECT-GUIDANCE
allow_paths:
  - templates/plans/README.md
  - plans/README.md
  - tests/surface/templates.test.ts
  - changelog.d/T0-PLAN-PROJECT-GUIDANCE.md
  - specs/tasks/T0-PLAN-PROJECT-GUIDANCE.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The task-split item of both plan guides shall name `aidlc cards project --plan <file>` as its only `aidlc cards project` span and keep the human sign-off before cards are written.
  - R2. WHEN `aidlc cards project --plan <file>` runs with the installed plan template as `<file>`, the CLI shall exit 0, write no stderr and print the two example drafts.
  - R3. `changelog.d/T0-PLAN-PROJECT-GUIDANCE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/templates.test.ts`, test `T0-PLAN-PROJECT-GUIDANCE acceptance 1`, gets the results of the Test cases section. RED on T0-LOOP-COMMAND-VALIDATION: it fails at the span of `templates/plans/README.md`. [R1] [R2] [dod arm 2]
  - 2. Attempt evidence: each mutant of the Mutants section, applied alone, fails the test of acceptance 1. [R1] [R2]
  - 3. Reviewer-verified against the diff: the sign-off sentence is unchanged apart from its line wrap, and no write example is added. [R1]
  - 4. Every other test of the DoD files passes with no line changed. [dod arm 2]
  - 5. The fragment meets R3, and `tests/surface/changelog-fragments.test.ts` passes. [R3] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-LOOP-COMMAND-VALIDATION]
budget: 30
tdd: true
diagnosis:
  root_cause: "templates/plans/README.md:10 gives the plan as a positional argument. `cards project` takes no argument and requires `--plan <file>` (src/cli/main.ts:1160). No test reads the guide's command."
  same_class: "On 1b801d03, `grep -rn 'cards project'` over templates/, docs/, README.md and CLAUDE.md finds one other example, docs/OPERATIONS.md:233, which already passes `--plan`. plans/README.md is this repository's installed copy of the guide (src/scaffold/init.ts:226) and holds the same line."
forbid: [network]
non_goals:
  - "the CLI, its `--plan` option and its preview: unchanged"
  - "a write example (`--write`): the guide keeps the human sign-off sentence and adds no write step"
  - "`aidlc` commands in other guides: T0-LOOP-COMMAND-VALIDATION checks the aidlc-loop skill files"
hygiene: "Issue 1308. Prototype on the T0-LOOP-COMMAND-VALIDATION prototype over 1b801d03: 21 changed lines outside the card file (the two guides 8, the test 12, the fragment 1). Budget 30. RED, Windows, Node 22.23.1: 1 of 1 test fails at the template guide's span (red.txt). The mutant sweep ran with a scratch AIDLC_STATE_DIR, which stayed empty. Lessons checked (docs/LESSONS.md, ten newest): T0-SHIP-LOCAL-REMOTE-FIXTURE (RED reaches the assertion: `aidlcSpans` exists on the base, so no stand-in is needed)."
doc_sync: "none: docs/OPERATIONS.md:233 already shows `--plan`."
---

# T0-PLAN-PROJECT-GUIDANCE

Issue: 1308

## Deliverable
Both copies of the plan guide name `aidlc cards project --plan <file>` for the preview of draft cards. A test runs that command on the installed plan template.

## Decision
The issue was filed on 2026-12-20 at 09:30Z under the owner's account, after the owner re-sent the standing delegation at 09:17Z. Under it, the orchestrator takes Codex's solution of each new issue as the decision (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). Codex's solution, section "### #1308" of `solutions/answer-A8.txt`, is the decision: class READY, one card. It sets the change: the preview example takes `--plan <file>`, the sign-off stays, and a templates test ties the example to the registered option. It asks for no CLI change and no write example. It serializes this card's templates-test edit after T0-LOOP-COMMAND-VALIDATION. This card also corrects `plans/README.md`, the repository's installed copy of the same guide. Codex agreed this card, that copy included, in round 1 (`answer-1.txt`).

## Design
The test reads each guide's `aidlc cards project` spans with `aidlcSpans` of T0-LOOP-COMMAND-VALIDATION. It requires exactly the span `aidlc cards project --plan <file>`. It then runs that literal span in process, each placeholder replaced by `templates/plans/_TEMPLATE.md`. Running the literal, not the text read, keeps a `--write` in a guide from ever reaching the registry. The old form is the control: it shows that the run tells the two forms apart.

## Test cases
Acceptance 1:
- `templates/plans/README.md` and `plans/README.md`: the spans that start `aidlc cards project` are exactly `aidlc cards project --plan <file>`.
- `aidlc cards project --plan <file>`: exit 0, empty stderr, drafts `T1-EXAMPLE-CONTRACT` and `T1-EXAMPLE-IMPL` in that order.
- `aidlc cards project <plan>`: exit 1, stderr `error: required option '--plan <file>' not specified`.

## Mutants
| Id | Change, applied alone | Fails |
|---|---|---|
| P1 | template guide back to `aidlc cards project <plan>` | acceptance 1 |
| P2 | live guide back to `aidlc cards project <plan>` | acceptance 1 |
| P3 | template guide adds `--write` to the span | acceptance 1 |
| P4 | `--plan` no longer required (src/cli/main.ts) | acceptance 1 |
| P5 | the required option renamed `--from` | acceptance 1 |
| P6 | the preview prints no draft | acceptance 1 |

## Overlaps
This card shares `tests/surface/templates.test.ts` with T0-LOOP-COMMAND-GUIDANCE and T0-LOOP-COMMAND-VALIDATION, and needs the latter's `aidlcSpans`. It shares no file with T0-PLAN-SHIPPED-DEFAULTS or T0-PLAN-TABLE-ESCAPED-PIPES. Its test runs their `parsePlanCards` on the plan template. T0-PLAN-TABLE-ESCAPED-PIPES R4 keeps the row selection, so both example rows stay.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 21 lines outside this file: the two guides 8, the test 12, the fragment 1. Recent card PRs wrote 32 to 52 lines of run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 passes, every other test of the files passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1308/`, Windows 11, Node 22.23.1: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (script `s/mutants.sh`), `validate.txt`, prototype `proto.diff` on top of `issue-1290/proto-2.diff`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
Both plan guides now preview draft cards with `aidlc cards project --plan <file>`. Before, they showed `aidlc cards project <plan>`, which exits 1 with `error: required option '--plan <file>' not specified`.
### Why / Intent
Issue 1308: the installed guide gave a command form the CLI refuses, and no test read it. The CLI keeps its required `--plan` option. The guide adds no write example and keeps the human sign-off.
### How / Behaviour
How it works: a test in `tests/surface/templates.test.ts` reads each guide's `aidlc cards project` spans with `aidlcSpans`. It then runs the expected span in process on `templates/plans/_TEMPLATE.md` and runs the old form as the control. It splits the preview at the draft markers and parses each draft with `parseCardText`.
### System impact
CLI/API/state compatibility: Not applicable: two guide lines and a test change, and no command, option or record.
Performance and resource lifetime: two in-process CLI calls in the test; no process starts.
Concurrency and locking: Not applicable: the preview writes no state.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: Not applicable: the test reads repository files only.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
Acceptance 1 checks both guides and the preview output. Each mutant P1 to P8 applied alone fails it.
Failure cases: the old form exits 1 with the required option error. A preview with markers but no draft text fails.
Evidence and verification limits: the DoD ran on Windows with Node 22. CI runs the full suite and the build.
### Risk
Low: documentation and a test.
Failure and detection: acceptance 1 names the guide whose span differs.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-PLAN-PROJECT-GUIDANCE, goal g-20261221215556-555777, issue 1308.
### Docs
`changelog.d/T0-PLAN-PROJECT-GUIDANCE.md` holds the entry. `docs/OPERATIONS.md` already shows `--plan`.

## Attempt evidence
RED on 8c8813dc: acceptance 1 fails at `templates/plans/README.md`, actual `aidlc cards project <plan>`. GREEN on 85a16ff5. R3 decision 1 found that the test read only the draft markers. Mutant P7 drops the draft text and passed the test of faf62cd4; the test of b8a31051 parses each draft and fails it (`red2.txt`). P8 renames the card id inside each draft. Evidence: `_local/lanes/T0-PLAN-PROJECT-GUIDANCE/red.txt`, `red2.txt`, `mutants2.txt`, `guards.txt`, `guards2.txt`, `dod.txt`.

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts` acceptance 1 | pass |
| 2 | `mutants2.txt`: P1 to P8, each alone | each fails acceptance 1 |
| 3 | the diff: the sign-off sentence moves only at its line wrap; no `--write` | R3 |
| 4 | the other tests of the DoD files, no line changed | pass |
| 5 | the fragment; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck`, `check:tree` included | pass |

Guard sweep: the span filter widened to `aidlc` or to `aidlc plan` fails acceptance 1, and so does a placeholder match of every word or a run of the word `aidlc`. Equivalent: the placeholder match without anchors or with `.*`, since only `<file>` and `<plan>` hold angle brackets. The split without its line feed fails acceptance 1. Equivalent: the split without its line anchor, since the preview prints `<!-- ` only at the head of each draft. The draft parse is caught by P7 and P8.
