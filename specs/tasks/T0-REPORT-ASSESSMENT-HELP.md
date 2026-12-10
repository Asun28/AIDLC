---
id: T0-REPORT-ASSESSMENT-HELP
title: "`aidlc report --help` says that `--assessment` is read for `plan-produced` and for `cards-projected` (issue 1003)"
status: merged
branch: T0-REPORT-ASSESSMENT-HELP
worktree: D:\wt\AIDLC\T0-REPORT-ASSESSMENT-HELP
allow_paths:
  - src/cli/main.ts
  - tests/scenarios/ambition-projection-report.test.ts
  - changelog.d/T0-REPORT-ASSESSMENT-HELP.md
  - specs/tasks/T0-REPORT-ASSESSMENT-HELP.md
dod_command: npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/ambition-plan-report.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The help description of the `--assessment <file>` option of `aidlc report` (`src/cli/main.ts:669`) shall read `ambition assessment JSON for plan-produced and cards-projected (docs/OPERATIONS.md, Ambition assessment)`.
  - R2. Every other option of `aidlc report`, its help text, and what the command does with `--assessment` shall stay as on main.
  - R3. `changelog.d/T0-REPORT-ASSESSMENT-HELP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. A new test in `tests/scenarios/ambition-projection-report.test.ts` runs `aidlc report --help` through `runCliInProcess` (`tests/infra/cli-inprocess.ts`) in the fixture directory of `withFixture`. It asserts exit 0. It asserts that the text after `--assessment <file>` and before `-h, --help`, with white space collapsed to one space, equals the description of R1. RED on main: the text is `ambition assessment JSON for plan-produced (docs/OPERATIONS.md, Ambition assessment)`. [R1] [dod arm 2]
  - 2. Every other test of the DoD files passes with no line changed. Among them are the `cards-projected` rows of T1-AMBITION-PROJECTION-REPORT and acceptance 6 of T1-AMBITION-PLAN-REPORT, which runs `aidlc report --assessment` through the CLI. [R2] [dod arm 2]
  - 3. Reviewer-verified against the diff. `src/cli/main.ts` changes the one description string of R1 and no other line. The fragment states the deliverable in one line, and `tests/surface/changelog-fragments.test.ts` passes. [R2] [R3]
  - 4. The typecheck and `npm run check:tree` pass. [dod arm 1]
depends_on: []
budget: 15
tdd: true
diagnosis:
  root_cause: "`src/cli/main.ts:669` describes `--assessment` as `ambition assessment JSON for plan-produced (...)`. Card T1-AMBITION-PROJECTION-REPORT (PR 1002) made a `cards-projected` report of an enrolled goal read the same option; the action passes the file as `data.assessment` for every result (`:675`). `src/cli/main.ts` was outside that card's allow_paths, so the help text kept naming only `plan-produced`."
  same_class: "The other result-specific descriptions of `aidlc report` hold: `--plan-ref` is a shortcut for `plan-produced` (`:661`), and `--cards` for `cards-projected` and repair cards (`:662`). `git grep -n \"assessment JSON\"` finds only `:669` in src, docs, templates and tests."
sweep: "Main 3b8f2956. `docs/OPERATIONS.md:374-375` (Ambition assessment) already states that `plan-produced` and `cards-projected` of an enrolled goal read `--assessment`. No test reads the help text of `aidlc report`: `git grep -n -- \"--assessment\" tests` finds `tests/scenarios/ambition-plan-report.test.ts:100` (CLI run of plan-produced), `tests/scenarios/ambition-projection-report.test.ts` (controller calls) and `tests/scenarios/ambition-planning-text.test.ts` (directive text). Commander wraps a description longer than the help width onto the next line (`node src/cli/main.ts report --help` on main), so the test collapses white space."
forbid: [network, credentials, a change to src/loop/card-runner.ts or src/loop/card-*.ts]
non_goals:
  - "`docs/OPERATIONS.md`: lines 374 and 375 already name both results"
  - "the refusal texts of `plan-produced` and `cards-projected`: unchanged"
  - "an end-to-end CLI run of `cards-projected` with `--assessment`: the action passes the option for every result (`:675`), as acceptance 6 of T1-AMBITION-PLAN-REPORT shows for `plan-produced`"
  - "the descriptions of other `aidlc report` options"
hygiene: "Issue 1003, follow-up of PR 1002. Prototype on a scratch worktree detached at 3b8f2956, `git diff --numstat` with `git add -N`: src/cli/main.ts 1 added 1 deleted, the test file 9 added (8 test lines and 1 import), fragment 1: 12 lines; budget 15 adds 25%. Mutant the prototype test catches: the description of main restored (acceptance 1). Codex gpt-6-astra round 1: AGREE, no required change."
---

# T0-REPORT-ASSESSMENT-HELP

Issue: 1003

## Deliverable
`aidlc report --help` says that `--assessment` is read for `plan-produced` and for `cards-projected`.

## Context
Card T1-AMBITION-PROJECTION-REPORT (PR 1002) made a `cards-projected` report of an enrolled goal read the ambition assessment from `--assessment`. The help text of the option still names `plan-produced` only. A session that reads the help text for a `cards-projected` report does not learn that the option applies. `src/cli/main.ts` was outside the allow_paths of that card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/ambition-plan-report.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 3b8f2956, `node --test --test-name-pattern T0-REPORT-ASSESSMENT-HELP tests/scenarios/ambition-projection-report.test.ts` | exit 1; tests 1, pass 0, fail 1; actual `ambition assessment JSON for plan-produced (docs/OPERATIONS.md, Ambition assessment)` |
| Same file, with the prototype change | exit 0; tests 19, pass 19, fail 0 |
| Prototype, `npm run typecheck` | exit 0; check:tree 459 pass, 0 fail |
| Prototype, the DoD command with this card in place | exit 0; check:tree 459 pass; tests 34, pass 34; `_local/issue-cards-2026-12-11b/dod-1003.txt` |
| Prototype diff | `_local/issue-cards-2026-12-11b/proto-1003.diff` |

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test --test-name-pattern T0-REPORT-ASSESSMENT-HELP tests/scenarios/ambition-projection-report.test.ts`; RED at 5c4bb14a | RED: exit 1, actual `ambition assessment JSON for plan-produced (docs/OPERATIONS.md, Ambition assessment)`. GREEN: pass |
| 2 | DoD files `tests/scenarios/ambition-projection-report.test.ts`, `tests/scenarios/ambition-plan-report.test.ts` with no line changed except the added test and import | pass in the DoD run |
| 3 | `git diff origin/main -- src/cli/main.ts`: one line, the R1 string; fragment is one line; `tests/surface/changelog-fragments.test.ts` | pass in the DoD run |
| 4 | `npm run typecheck` (includes `check:tree`) | pass in the DoD run |

Guard sweep. The change adds no guard: it changes one help string. Mutants of that string, each run with the acceptance 1 test:
| Mutant | Result |
|---|---|
| Description of main restored (`plan-produced` only) | test fails (the RED run) |
| `plan-produced and ` removed (`cards-projected` only) | test fails |
| A doubled space before `(docs/` | equivalent: the test collapses white space because Commander wraps the description at the help width; no help output tells the two apart |

## PR summary

### What
`aidlc report --help` now says that `--assessment` is read for `plan-produced` and for `cards-projected`. Before: `ambition assessment JSON for plan-produced (...)`. After: `ambition assessment JSON for plan-produced and cards-projected (...)`.

### Why / Intent
PR 1002 made a `cards-projected` report of an enrolled goal read `--assessment`. The help text still named `plan-produced` only. Closes #1003.

### How / Behaviour
The change edits one option description in `src/cli/main.ts`. The command still passes the file for every result.

### System impact
Only the help text changes.
CLI/API/state compatibility: Not applicable: no option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: no new process, file or resource.
Concurrency and locking: Not applicable: no lock or state write changes.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: help text only.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
One new test runs `aidlc report --help` in process and compares the `--assessment` description with white space collapsed.
Failure cases: the test fails on the text of main and on a text that drops `plan-produced`.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Low: one help string changes.
Failure and detection: a wrong text shows in `aidlc report --help` and fails the new test.
Rollback and state recovery: revert the commit; no state remains.

### Ownership
Card T0-REPORT-ASSESSMENT-HELP, goal g-20261210183233-78dea1, issue 1003.

### Docs
Not applicable: `docs/OPERATIONS.md` already names both results. The changelog fragment records the change.
