---
id: T0-ORCH-BRIEF
title: "`aidlc orch --brief` prints the directive with `holdCount` in place of the hold records, after the same validation, and the `orch` skill uses it for each repeat poll (issue 1136)"
status: todo
branch: T0-ORCH-BRIEF
worktree: D:\wt\AIDLC\T0-ORCH-BRIEF
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - tests/surface/templates.test.ts
  - .claude/skills/orch/SKILL.md
  - templates/claude/skills/orch/SKILL.md
  - changelog.d/T0-ORCH-BRIEF.md
  - specs/tasks/T0-ORCH-BRIEF.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/templates.test.ts tests/surface/lane-fresh-agent.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc orch --brief` runs, the command shall parse the directive with `OrchDirective` as `aidlc orch` does, and then print one JSON object with the keys `kind`, `cpuBusy`, `lanes`, `items`, `reasons` and `holdCount`, in this order.
  - R2. In the output of `aidlc orch --brief`, `holdCount` shall be the number of holds of the directive, each other key shall hold the value of the directive, and no hold record shall appear.
  - R3. WHEN `aidlc orch` runs without `--brief`, the command shall print the directive as before, with the keys of `OrchDirective` only.
  - R4. IF the orch ledger fails its schema, THEN `aidlc orch --brief` shall exit with the status and the standard error of `aidlc orch` and print nothing on standard output.
  - R5. `aidlc orch --brief` shall write no file and create no `session-default`, as `aidlc orch` does.
  - R6. The orchestrator loop of the `orch` skill shall run `aidlc orch` at step 1 and `aidlc orch --brief` at steps 8 and 9, and the two skill copies shall stay byte-identical.
  - R7. `changelog.d/T0-ORCH-BRIEF.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. New test `brief: dispatch, wait and idle give the scheduling fields of the full directive and the count of the holds` of `tests/surface/orch-cli.test.ts`. It has three fixtures: a dispatch with holds on T1-H and T1-J, and the wait and idle rows of the existing directive table, which hold no hold. For each, the helper `both` reads `aidlc orch` and `aidlc orch --brief` with the same scripted CPU sample. The full output equals its `OrchDirective` parse, so it has no other key. The brief output has the keys of R1 in order and equals the full directive with `holdCount` in place of `holds`. `holdCount` is 2, 0 and 0, and the items are `T1-A`, none and none, so the held cards stay out. The helper `orchOut` checks that each read leaves the fixture byte-equal and makes no `session-default`. RED on 828b45cf, exit 1: stderr `error: unknown option '--brief'`, and `orchOut` gets status 1 where it asserts 0. [R1] [R2] [R3] [R5] [dod arm 2]
  - 2. New test `brief: a hold reason 1000 characters longer keeps the brief size, and the full directive keeps the reason` of the same file. Two fixtures differ only in the reason of their one hold: `owner hold`, and `owner hold` with 1000 more characters. The two brief outputs have the same byte length and `holdCount` 1. The full directive of the second holds the reason of 1010 characters. RED on 828b45cf: as item 1. [R1] [R2] [R5] [dod arm 2]
  - 3. New test `brief: a ledger the schema refuses fails as the full directive does` of the same file. The ledger holds a hold whose reason is one space. `aidlc orch --brief` exits with the status of `aidlc orch`, prints nothing on standard output, and prints the same standard error, which names `ledger.json`. RED on 828b45cf, exit 1: the brief stderr is `error: unknown option '--brief'`, not the `SCHEMA_VIOLATION` line of `aidlc orch`. [R4] [dod arm 2]
  - 4. `tests/surface/templates.test.ts`: the steps 8 and 9 of `LOOP` name `aidlc orch --brief`, and step 1 keeps `aidlc orch`. Acceptance 1 and 2 of the orch skill pass on both copies. RED on 828b45cf with only the test changed, exit 1: acceptance 2 reports `once:` with the new text of step 8 for the template copy. [R6] [dod arm 2]
  - 5. Every other test of the DoD files passes: the directive rows, claim, bind, release, hold, unhold, holds and agree of `tests/surface/orch-cli.test.ts`, `tests/surface/templates.test.ts` and `tests/surface/lane-fresh-agent.test.ts`. In `tests/surface/orch-cli.test.ts` existing lines change only in the helper `orch`, which becomes `orchOut` with an `argv` rest parameter and returns standard output; a one-line `orch` parses it as before. In `tests/surface/templates.test.ts` only the `LOOP` line changes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R3] [R6] [dod arm 2]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. B1 `--brief` prints the full directive: items 1 and 2. B2 `holdCount` is 0: items 1 and 2. B3 the default prints the brief view: every existing directive row and items 1 and 2. B4 `--brief` keeps the hold records: items 1 and 2. B5 the default output also gets `holdCount`: items 1 and 2. S1 one skill copy polls without `--brief`: the orch skill tests of `tests/surface/templates.test.ts`. B6, the brief view projected from the directive before its parse, is equivalent: `readOrchLedger` has parsed the holds, and the computed `kind`, `lanes` and `items` always meet the refinements of `OrchDirective`. [R1] [R2] [R3] [R6]
  - 7. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. Its text is reviewer-verified against the diff. [R7] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included, which runs `tests/surface/mirror.test.ts` and `tests/surface/prose.test.ts` over the skill copies. [dod arm 1]
depends_on:
  - T0-ORCH-AGREE-EMPTY-GOAL
budget: 69
tdd: true
sweep: "Base: main 828b45cf. Lines read with `grep -n` on the base. The directive is built and printed at src/cli/main.ts:1569-1571, and `aidlc orch holds` prints the holds at :1636. Readers of the directive: the `orch` skill steps 1, 8 and 9 (.claude/skills/orch/SKILL.md:16, 23, 24, the same lines in the template copy) and the `orch` helper of tests/surface/orch-cli.test.ts (:51-67). `templates/CLAUDE.aidlc.md:19` and `README.md:82` describe the default `aidlc orch` and stay true. Tests that pin the skill copies: tests/surface/templates.test.ts (:1330, `LOOP`), tests/surface/lane-fresh-agent.test.ts (steps 4 and 5 only), tests/surface/mirror.test.ts and tests/surface/prose.test.ts (both in `check:tree`); all passed in the prototype. Prototype on 828b45cf: the DoD passed, exit 0; mutants B1 to B5 and S1 each failed their named tests; B6 passed, as acceptance 6 states. Running lanes T1-TEXT-PILOT-HARNESS, T0-ARC-VERIFIED-EVIDENCE and T0-ASYNC-DEPLOY-NO-ID, registered cards T0-ARC-REPAIR-CARDS, T0-HEALTH-SAMPLE-WINDOW and T0-RELEASE-TERMINAL-REPLAY, and the eval drafts T0-EVAL-SUITE-QUOTA, T0-EVAL-PARTIAL-TRIAL and T0-EVAL-DUPLICATE-ID hold no path of this card. Issues 1117 and 1118 name no path of this card. T0-ORCH-AGREE-EMPTY-GOAL also changes src/cli/main.ts and tests/surface/orch-cli.test.ts, so this card depends on it; their hunks do not touch the same lines."
forbid:
  - network
  - "a change to `OrchDirective`, src/core/types.ts or the orch ledger"
non_goals:
  - "a brief view of `aidlc orch holds`, `claim`, `agree` or any other subcommand"
  - "a schema for the brief view in src/core/types.ts, which T0-RELEASE-TERMINAL-REPLAY holds"
  - "a cache of the hold list or a change of hold records"
  - "docs/OPERATIONS.md, docs/ARCHITECTURE.md and specs/orchestrator.md: doc_sync changes them after merge, so this card stays disjoint with T0-ARC-VERIFIED-EVIDENCE and T0-ARC-REPAIR-CARDS, which hold both docs"
hygiene: "Issue 1136, proposed change as written: the flag `--brief`, the key `holdCount`, the field order of R1, a complete first read and brief repeat polls. The existing Rules bullet `aidlc orch holds lists the held cards and their reasons.` already points to the hold details, so the skill gains no new line. Prototype on 828b45cf: 55 changed lines outside the card file (src/cli/main.ts 7, tests/surface/orch-cli.test.ts 37, tests/surface/templates.test.ts 2, each skill copy 4, the fragment 1). Budget 69 is 125% of 55, rounded up; the issue cap is 110. RED, Windows, Node 22: `node --test --test-name-pattern \"^brief:\" tests/surface/orch-cli.test.ts` exits 1, tests 3, pass 0, fail 3; items 1 and 2 fail in `orchOut` with `1 !== 0` after `error: unknown option '--brief'`; item 3 fails its deepStrictEqual on that stderr. `node --test --test-name-pattern \"acceptance 2: O1 to O9\" tests/surface/templates.test.ts` with the base skill exits 1, tests 1, fail 1: `once:` with the new text of step 8, `When a lane ends, or every 10 minutes, run aidlc orch --brief again.` Lessons checked (docs/LESSONS.md, ten newest): T1-RUNNER-SPLIT-ATTEMPT (run every test that pins the size-capped skill copies, not only the cap test: sweep and the DoD); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction). Older: T0-SHIP-SKIPRED-DECLARED (a RED receipt pasted into a card holds no temporary path under the user profile; the SCHEMA_VIOLATION line names the fixture path). The fixtures keep their state under a temporary directory outside every git checkout."
doc_sync: "docs/OPERATIONS.md, Orchestrator: the command list shows `aidlc orch [--brief]`; The directive states that `--brief` prints `kind`, `cpuBusy`, `lanes`, `items`, `reasons` and `holdCount`, the number of holds, in place of `holds`, after the same validation, and that `aidlc orch holds` prints each hold. docs/ARCHITECTURE.md, Module map, after the `orch.ts` sentences: the same view in one sentence. specs/orchestrator.md, Interfaces and contracts: the brief view beside `OrchDirective`. changelog.d/T0-ORCH-BRIEF.md."
---

# T0-ORCH-BRIEF

Issue: 1136

## Deliverable
`aidlc orch --brief` prints the directive of `aidlc orch` with `holdCount`, the number of holds, in place of the hold records. It validates the full directive first. The `orch` skill reads the full directive once and runs `aidlc orch --brief` for each repeat poll.

## Context
The orchestrator loop runs `aidlc orch` when a lane ends and every 10 minutes. Each run prints every hold with its reason, while the next step reads only `kind` and `items`. The issue measured an idle directive with 20 holds of 300-character reasons: 7,743 bytes, and 108 bytes with `holdCount` in place of `holds`. The flag keeps the default output as it is. `aidlc orch holds` still prints each hold, and the skill's Rules already name it for the details.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/templates.test.ts tests/surface/lane-fresh-agent.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on main 828b45cf they fail as each states. Item 5 holds every other test of the DoD files.

## PR summary

### What
`aidlc orch --brief` prints the orchestrator directive with `holdCount` in place of the hold records. Before: an idle directive with 20 long holds printed about 7.7 kB. After: the brief view prints `{"kind":"idle",...,"reasons":[],"holdCount":20}`.

### Why / Intent
The orch skill polls `aidlc orch` when a lane ends and every 10 minutes, and each poll printed every hold reason (issue 1136). The loop reads only `kind` and `items` on a repeat poll. A new default output was not taken, because the full directive stays the contract of `aidlc orch`.

### How / Behaviour
The `orch` command gets the option `--brief`. It parses the directive with `OrchDirective` as before, then replaces `holds` with its length. The orch skill runs `aidlc orch` at step 1 and `aidlc orch --brief` at steps 8 and 9.
Read in this order: `src/cli/main.ts`, `tests/surface/orch-cli.test.ts`, the two `SKILL.md` copies, `tests/surface/templates.test.ts`.

### System impact
The default output of `aidlc orch` does not change.
CLI/API/state compatibility: one new option, `--brief`; no exit code, configuration key or stored record changes.
Performance and resource lifetime: the command reads the same files and writes none, as before.
Concurrency and locking: Not applicable: the command takes no lock and writes no file.

### Security
The new path reads the same orch ledger and prints less of it.
Permissions and trust boundaries: Not applicable: no new reader, writer or process.
Untrusted input: the ledger is parsed by its schema before either output, as before.
Secrets and personal data: Not applicable: the brief view prints a subset of the full directive.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests in `tests/surface/orch-cli.test.ts` compare the brief and full outputs on dispatch, wait and idle. They also check a long hold reason and a ledger the schema refuses.
Failure cases: a schema-refused ledger gives the same status and standard error for both forms, and no standard output for `--brief`. Each refused run leaves the fixture byte-equal and makes no `session-default`.
Evidence and verification limits: the DoD passed on Windows with Node 22; CI runs the full suite and the build.

### Risk
Low: one option on a read-only command, and a wording change in two skill steps.
Failure and detection: a wrong brief view shows in the next `aidlc orch --brief` output, and the skill test of `tests/surface/templates.test.ts` fails on copies that differ.
Rollback and state recovery: revert the commit; the change leaves no state.

### Ownership
Card T0-ORCH-BRIEF, goal g-20261218072155-ebad7d, issue 1136.

### Docs
`changelog.d/T0-ORCH-BRIEF.md` in this pull request. The doc_sync step updates `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and `specs/orchestrator.md` after merge.

## Attempt evidence

Base: main ce24c47a (the card's base 828b45cf plus T0-ORCH-AGREE-EMPTY-GOAL, PR 1154). The premises held: the `orch` action, its print line and the skill steps 1, 8 and 9 were unchanged; their line numbers moved (action at src/cli/main.ts:1561-1572, `LOOP` at tests/surface/templates.test.ts:1330).
RED on ce24c47a with the tests only: `node --test --test-name-pattern "^brief:" tests/surface/orch-cli.test.ts` exits 1, tests 3, fail 3, each on `error: unknown option '--brief'`; `node --test --test-name-pattern "acceptance 2: O1 to O9" tests/surface/templates.test.ts` exits 1 with `once:` and the new step 8 text for the template copy.
Changed lines outside the card file: 69 of budget 69 (src/cli/main.ts 6, tests/surface/orch-cli.test.ts 52, tests/surface/templates.test.ts 2, each skill copy 4, the fragment 1).

| Item | Proof | Result |
|---|---|---|
| 1 | `brief: dispatch, wait and idle give the scheduling fields of the full directive and the count of the holds` | pass |
| 2 | `brief: a hold reason 1000 characters longer keeps the brief size, and the full directive keeps the reason` | pass |
| 3 | `brief: a ledger the schema refuses fails as the full directive does` | pass |
| 4 | `the orch skill (T1-ORCH-SKILL)` of tests/surface/templates.test.ts, `LOOP` steps 8 and 9 | pass |
| 5 | the other tests of the four DoD files; `git diff origin/main...HEAD -U0 -- tests/` | pass |
| 6 | mutant sweep below | each mutant failed its named tests |
| 7 | tests/surface/changelog-fragments.test.ts | pass |
| 8 | `npm run typecheck` with `check:tree` | pass |

Guard sweep, each mutant alone in the worktree, its test file run, then restored:

| Mutant | Change | Failed tests |
|---|---|---|
| B1 | `--brief` prints the full directive | items 1 and 2 |
| B2 | `holdCount` is 0 | items 1 and 2 |
| B3 | the default prints the brief view | the 5 directive rows, items 1 and 2, and the DONE-goal claim test |
| B4 | `--brief` keeps `holds` | items 1 and 2 |
| B5 | the default output also gets `holdCount` | items 1 and 2 |
| S1 | the template copy polls without `--brief` | `the orch skill (T1-ORCH-SKILL)` |
| R1 | `--brief` writes `session-default` before the ledger read | items 1, 2 and 3 |
| B6 | brief view projected before the parse | equivalent: `readOrchLedger` has parsed the holds, and the computed `kind`, `lanes` and `items` always meet the `OrchDirective` refinements |

Repair of R3 decision 2, finding F1 (the refusal test checked no state). Item 3 now snapshots the fixture after it seeds the refused ledger. After each of `aidlc orch` and `aidlc orch --brief` it asserts byte-equal files and no `session-default`. The repair hunk handles one failure path, the schema refusal of the ledger, for both forms. Mutant R1 above shows the new check fails item 3.
