---
id: T0-ORCH-AGREE-EMPTY-GOAL
title: "The `aidlc orch agree` prompt names each open goal that no live claim binds and that lists no card, with an unknown scope, and says that no other lane runs only when no such goal and no running card remains (issue 1139)"
status: todo
branch: T0-ORCH-AGREE-EMPTY-GOAL
worktree: D:\wt\AIDLC\T0-ORCH-AGREE-EMPTY-GOAL
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T0-ORCH-AGREE-EMPTY-GOAL.md
  - specs/tasks/T0-ORCH-AGREE-EMPTY-GOAL.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an open goal that no live claim binds lists no card, the `aidlc orch agree` prompt shall hold, after the running cards, the line `== running goal <goal id> ==` and then the line `Goal <goal id> lists no card, so its scope is unknown.`
  - R2. The `aidlc orch agree` prompt shall hold the line `No other lane is running, so no running card follows.` only when it names no running card and no goal of R1.
  - R3. The `aidlc orch agree` prompt shall hold no line of R1 for a goal that a live claim binds or for a terminal goal.
  - R4. The `aidlc orch agree` prompt shall keep its question, readiness lines, member cards, running cards in their order, line for a running card with no card file and reply contract as before.
  - R5. `changelog.d/T0-ORCH-AGREE-EMPTY-GOAL.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. New test `agree names an open goal with no card and says its scope is unknown, and does not say no lane runs` of `tests/surface/orch-cli.test.ts` runs `agreePrompt([], [['g-planning', []]])`. The configured stub reviewer receives the question, `== member T1-A ==`, the card text of T1-A, the two lines of R1 for g-planning and the reply contract, and nothing else. RED on 828b45cf, exit 1: the prompt holds `No other lane is running, so no running card follows.` in place of the two lines. [R1] [R2] [dod arm 2]
  - 2. New test `agree names an empty unbound goal after the running cards, and no bound or terminal goal` of the same file. The live claim of T1-B is bound to the open goal g-b, which lists no card. The open goal g-x lists T9-GONE, which has no card file. The open goal g-planning and the terminal goal g-done list no card, and g-c is terminal. The heading and unknown-scope lines of the prompt are `== member T1-A ==`, `== running T1-B ==`, `== running T9-GONE ==`, the unknown-scope line of T9-GONE and the two lines of R1 for g-planning, in this order, with no `No other lane` line. The prompt ends with the reply contract. RED on 828b45cf, exit 1: the two lines for g-planning are missing. [R1] [R3] [R4] [dod arm 2]
  - 3. The existing tests of `tests/surface/orch-cli.test.ts` pass, among them `agree` (the whole prompt), `agree with no other lane running says so in place of the running cards` (the solo case), the replay, refusal, timeout, hold and manual-verdict tests. Existing lines change only in the `agreePrompt` helper, which gains an optional `terminal` flag for each goal it adds. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. M1 the goals of R1 read from every open goal, bound ones included: item 2. M2 every unbound goal named, not only one with no card: item 2 and the existing tests `agree` and `agree names each running card with no card file and says its scope is unknown, and does not say no lane runs`. M3 the no-lane line checks the running cards only: item 1. M4 the lines of R1 left out: items 1 and 2. M5 the lines of R1 before the running cards: item 2. [R1] [R2] [R3]
  - 5. The changelog fragment meets R5, and `tests/surface/changelog-fragments.test.ts` passes. Its text is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 33
tdd: true
diagnosis:
  root_cause: "`aidlc orch agree` (src/cli/main.ts:1619) flattens the open goals that no live claim binds into their card ids. A goal may list no card (`cards` defaults to `[]`, src/core/types.ts:1123), so it adds no id. With no other live claim, `running` is empty, and the prompt (main.ts:1624) says `No other lane is running, so no running card follows.` `selectOrch` (src/core/orch.ts:105) counts the same goal as one running lane."
  same_class: "Every reader that flattens `OrchInput.goals` into card ids: `readyItems` (src/core/orch.ts:55) and `busyCards` (:72). There an empty goal adds no taken or busy card, which is correct, because it names no card to take or compare. The lane count (:104-105) counts the goal. Only the agree prompt draws a conclusion, that no lane runs, from the empty list."
sweep: "Base: main 828b45cf. Lines read with `grep -n` on the base. The readers of `OrchInput.goals` are `readyItems` (src/core/orch.ts:55), `busyCards` (:72), the lane count (:104-105) and the agree prompt (src/cli/main.ts:1618-1619). Prototype on 828b45cf: the DoD passed, exit 0, and the five mutants of acceptance 4 each failed their named tests. Running lanes T1-TEXT-PILOT-HARNESS, T0-ARC-VERIFIED-EVIDENCE and T0-ASYNC-DEPLOY-NO-ID, registered cards T0-ARC-REPAIR-CARDS, T0-HEALTH-SAMPLE-WINDOW and T0-RELEASE-TERMINAL-REPLAY, and the eval drafts T0-EVAL-SUITE-QUOTA, T0-EVAL-PARTIAL-TRIAL and T0-EVAL-DUPLICATE-ID hold no path of this card. Issues 1117 and 1118 name no path of this card. T0-ORCH-BRIEF (issue 1136) also changes src/cli/main.ts and tests/surface/orch-cli.test.ts, so it depends on this card."
forbid:
  - network
  - "a change to src/core/orch.ts, src/core/types.ts or the orch ledger"
non_goals:
  - "scheduling: `selectOrch`, `admitClaim`, `readyItems` and the lane count stay as they are; an empty goal still counts as one running lane and blocks no card"
  - "the ledger, replay, holds, verdict recording and exit codes of `aidlc orch agree`; no auto-approval and no new ledger field"
  - "docs/OPERATIONS.md and specs/orchestrator.md: doc_sync changes them after merge, so this card stays disjoint with T0-ARC-VERIFIED-EVIDENCE and T0-ARC-REPAIR-CARDS, which hold docs/OPERATIONS.md"
  - "the form of a goal id: the prompt prints it as the goal record holds it, as it prints the card ids of the running lines"
hygiene: "Issue 1139, proposed change as written: the line names the goal, says its scope is unknown, and the no-lane line needs no running card and no such goal. Prototype on 828b45cf: 26 changed lines outside the card file (src/cli/main.ts 8, the test file 17, the fragment 1). Budget 33 is 125% of 26, rounded up; the issue cap is 75. RED, Windows, Node 22: `node --test --test-name-pattern \"open goal with no card|empty unbound goal\" tests/surface/orch-cli.test.ts` exits 1, tests 2, pass 0, fail 2. Item 1: strictEqual gets `No other lane is running, so no running card follows.` where `== running goal g-planning ==` and `Goal g-planning lists no card, so its scope is unknown.` are expected. Item 2: deepStrictEqual gets the four lines up to the unknown-scope line of T9-GONE, without the two lines for g-planning. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction). Older: T0-SHIP-SKIPRED-DECLARED (a RED receipt pasted into a card holds no temporary path under the user profile); T0-PLANNING-CLAIMS-2 (the goal id is data in the prompt, see non_goals). The fixtures keep their state under a temporary directory outside every git checkout."
doc_sync: "docs/OPERATIONS.md, Orchestrator, Agreement: after the sentence `With no running lane, the prompt says that no other lane is running in place of the running cards.`, state that an open goal no live claim binds and that lists no card gets a `== running goal <id> ==` line and a line that says its scope is unknown, after the running cards, and that such a goal is a running lane for that sentence. specs/orchestrator.md: R30 adds the same. changelog.d/T0-ORCH-AGREE-EMPTY-GOAL.md."
---

# T0-ORCH-AGREE-EMPTY-GOAL

Issue: 1139

## Deliverable
The `aidlc orch agree` prompt names each open goal that no live claim binds and that lists no card. It says that the goal's scope is unknown. The prompt says that no other lane is running only when no running card and no such goal remains.

## Context
An open goal can list no card, for example a T1 goal before PLAN projects its cards. `aidlc orch` counts it as one running lane. `aidlc orch agree` flattens the unbound open goals into card ids, so such a goal adds none. With no other claim, the prompt then tells the agreement reviewer that no other lane runs. The reviewer can agree to a start beside work whose scope nobody knows. The fix keeps the unbound goals while it builds the prompt and names each empty one after the running cards. Scheduling, the ledger and the verdict contract do not change.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 828b45cf they fail as each states. Item 3 holds every other test of the DoD files.

## PR summary

### What
The `aidlc orch agree` prompt now names each open goal that no live claim binds and that lists no card. It adds `== running goal <id> ==` and `Goal <id> lists no card, so its scope is unknown.` after the running cards. The line `No other lane is running, so no running card follows.` now needs no running card and no such goal.

### Why / Intent
Issue 1139: an open goal with no card, such as a T1 goal before PLAN, counts as a running lane. The prompt still told the agreement reviewer that no other lane runs. The reviewer could then agree to a start beside work of unknown scope. A change to scheduling was not taken, because the lane count already counts such a goal.

### How / Behaviour
In `src/cli/main.ts`, the agree action keeps the unbound open goals as a list. It reads their card ids for the running cards as before. It names each goal of that list with no card after the running cards. The no-lane line checks both lists.
CLI/API/state compatibility: Not applicable: only the prompt text changes; commands, options, exit codes and records stay the same.

### System impact
Only the agreement prompt text changes. The ledger, the verdict record, replay and scheduling do not change.
CLI/API/state compatibility: the agree command, its options and its exit codes stay the same.
Performance and resource lifetime: no new process, file read or write; one filter over the open goals.
Concurrency and locking: no new lock; the goals are read as before, with no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: the goal id comes from the goal record and is printed as the record holds it, as the card ids are.
Secrets and personal data: Not applicable: no secret or personal data reaches the prompt.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests in `tests/surface/orch-cli.test.ts` check the prompt for a lone empty goal and for empty, bound, terminal and card-listing goals together. The `agreePrompt` helper gains an optional terminal flag per goal.
Failure cases: a goal bound by a live claim, a terminal goal and a goal with a missing card file each have a test.
Evidence and verification limits: the DoD passed on Windows, Node 22; five mutants each failed their named tests. CI runs the full suite and the build.

### Risk
Low: the change adds prompt lines only and keeps every existing line and its order.
Failure and detection: a wrong prompt shows in the agreement reviewer's input; the tests pin the whole prompt.
Rollback and state recovery: revert the commit; no state is written by the change.

### Ownership
Card T0-ORCH-AGREE-EMPTY-GOAL, goal g-20261218065039-3c2e1b, issue 1139.

### Docs
`changelog.d/T0-ORCH-AGREE-EMPTY-GOAL.md`. The doc_sync step updates `docs/OPERATIONS.md` and `specs/orchestrator.md` after merge.

## Attempt evidence

Base origin/main 4c73eac9. RED commit 5fe283d3: `node --test --test-name-pattern "open goal with no card|empty unbound goal" tests/surface/orch-cli.test.ts` exits 1, tests 2, pass 0, fail 2; item 1 gets the no-lane line in place of the two lines for g-planning, item 2 lacks the two lines for g-planning. The sweep line numbers hold on 4c73eac9: the agree prompt is at src/cli/main.ts:1618-1624.

| Item | Proof | Result |
|---|---|---|
| 1 | test `agree names an open goal with no card and says its scope is unknown, and does not say no lane runs` | RED exit 1 on 5fe283d3; passes on the candidate |
| 2 | test `agree names an empty unbound goal after the running cards, and no bound or terminal goal` | RED exit 1 on 5fe283d3; passes on the candidate |
| 3 | DoD, `tests/surface/orch-cli.test.ts` | all tests pass; existing lines change only in `agreePrompt` |
| 4 | mutant sweep below, each in its own `git archive` copy | each mutant failed its named tests |
| 5 | `tests/surface/changelog-fragments.test.ts` | passes |
| 6 | `npm run typecheck` with `check:tree` | clean, check:tree 470 of 470 pass |

Guard sweep (each guard the change adds, loosened alone, `node --test tests/surface/orch-cli.test.ts`, exit 1):

| Mutant | Loosened form | Failing tests |
|---|---|---|
| M1 | empty goals read from every open goal, bound ones included | item 2 |
| M2 | every unbound goal named, not only one with no card | item 2, `agree`, `agree names each running card with no card file and says its scope is unknown, and does not say no lane runs` |
| M3 | no-lane line checks the running cards only | item 1 |
| M4 | lines of R1 left out | items 1 and 2 |
| M5 | lines of R1 before the running cards | item 2 |
