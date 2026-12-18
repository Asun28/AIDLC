---
id: T0-ORCH-AGREE-METRICS
title: "`aidlc orch agree ITEM --metrics` writes one JSON line to standard error before it runs `orch.agree.command`: the other running lanes, the member cards and the UTF-8 bytes of the prompt, with no name, path, id or prompt text (issue 1145)"
status: merged
branch: T0-ORCH-AGREE-METRICS
worktree: D:\wt\AIDLC\T0-ORCH-AGREE-METRICS
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T0-ORCH-AGREE-METRICS.md
  - specs/tasks/T0-ORCH-AGREE-METRICS.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc orch agree ITEM --metrics` is about to start the set `orch.agree.command`, the command shall first write one line to standard error, `{"otherLanes":L,"memberCards":M,"promptBytes":B}`, with integer values and no other key.
  - R2. L shall be the number of live claims other than the claim of ITEM plus the number of open goals no live claim binds, a goal with no card included, read from the prompt's input.
  - R3. M shall be the number of member card ids of the claim of ITEM, and B the number of UTF-8 bytes of the text the runner writes to the standard input of the command.
  - R4. `aidlc orch agree --metrics` shall write no line of R1 for a replay of a stored verdict, for a `--verdict` run with `orch.agree.command` empty, or for a refusal before the command starts.
  - R5. WHEN the command started after the line of R1 exits non-zero or times out, the line of R1 shall stay on standard error before the failure line.
  - R6. `aidlc orch agree` shall keep its standard output, exit codes, prompt, ledger writes and command invocation with and without `--metrics`, and its standard error without `--metrics`.
  - R7. `changelog.d/T0-ORCH-AGREE-METRICS.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. New test `agree --metrics: solo, grouped, bound and empty-goal attempts each write one line of counts, the size in UTF-8 bytes of the prompt sent` of `tests/surface/orch-cli.test.ts`. The card text of T1-A ends with a line of non-ASCII text (`café`, a CJK character and an emoji). Five rows give (L, M): solo (0, 1); the group claim of S1 of T1-A and T1-D beside the group claim of S2 of T1-B and T1-E (1, 2); the claim of T1-B bound to the open goal g-b (1, 1); the open goal g-planning with no card (1, 1); the bound claim of T1-B, the unbound claim of T9-NONE, g-b, g-x of T9-GONE and g-planning (4, 1). Each run exits 0 with exactly the R1 line on standard error. B equals the UTF-8 byte length of the prompt the stub captured, which exceeds its length in UTF-16 code units. RED on bb7a404a, exit 1: status 1 and stderr `error: unknown option '--metrics'` where status 0 and the R1 line are expected. [R1] [R2] [R3] [R6] [dod arm 2]
  - 2. New test `agree --metrics: a stored replay, a manual verdict and a refused claim write no line; a command that fails after dispatch writes one` of the same file. A replay by S2 of the stored verdict of T1-A, a `--verdict agree --reason x` run with an empty command, and a run by S2, which holds no claim, give the standard error `''`, `''` and `aidlc: claim`. The `exit3` stub gives the R1 line (0, 1, its prompt bytes) and then `aidlc: agreement command exited 3`, exit 1. RED on bb7a404a: each run exits 1 with stderr `error: unknown option '--metrics'`. [R4] [R5] [dod arm 2]
  - 3. Every other test of the DoD files passes, among them `agree` and `disagree` (standard error `''`), the replay, manual verdict, refusal, swap and timeout tests. Existing lines of `tests/surface/orch-cli.test.ts` change only in the `node:fs` import, which gains `appendFileSync`. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R6] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. M1 the line written without `--metrics`: `agree`, `disagree`, the refusal rows after the command starts, the swap rows, `timeout` and `replay is per generation`. M2 L counts the claim of ITEM: items 1 and 2. M3 L counts the claims only: item 1. M4 L counts the running cards and the empty goals: item 1. M5 L counts every open goal, bound ones included: item 1. M6 B is the length in UTF-16 code units: items 1 and 2. M7 the line written for a manual verdict: item 2. M8 the line written after the exit checks: item 2. A line written right after the command returns and before its exit checks is equivalent to R1 in these tests; the reviewer checks the order in the diff. [R1] [R2] [R3] [R4] [R5] [R6]
  - 5. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. Its text is reviewer-verified against the diff. [R7] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-ORCH-LANE-CAP
budget: 52
tdd: true
sweep: "Base: origin/main bb7a404a. Lines read with `git grep -n` on the base. `aidlc orch agree` is src/cli/main.ts:1602-1639: options :1603, the replay :1611-1612, the session and claim checks :1615-1617, the snapshot `input` :1616, `bound` and `unbound` :1620-1621, the prompt :1629, the runner call :1630, the failure exits :1631-1632. `selectOrch` counts the running lanes at src/core/orch.ts:104-105; L is that count less the claim of ITEM. The runner writes `input` with `child.stdin.end` in UTF-8 (src/probes/exec.ts:401). The `orch` skill step 2 (.claude/skills/orch/SKILL.md:17 and the template copy) runs `aidlc orch agree ITEM` and stays. Docs: docs/OPERATIONS.md:1073 and :1092, specs/orchestrator.md:53 (R29) and :59-60 (R35, R36); doc_sync updates them. Open cards T0-QUOTA-HEADER-DELAY, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE, T0-AMBITION-TARGET-DROPPED, T0-PLAN-BOOKKEEPING-STALL, T0-PACKAGE-CONFIG-STOP and T0-INSTALL-SMOKE-INIT hold no path of this card. T0-ORCH-LANE-CAP (issue 1141) also changes src/cli/main.ts and tests/surface/orch-cli.test.ts, so this card depends on it; their hunks touch different lines."
forbid:
  - network
  - "a change to src/core/orch.ts, src/core/types.ts, src/probes/exec.ts or the orch ledger"
  - "a read of usage, token or billing data"
non_goals:
  - "a stored measure: no ledger, journal or goal record, no bench view and no `aidlc` report command; the measure is the line of each call, and the operator counts the lines kept"
  - "a change of the `orch` skill: whether the orchestrator passes `--metrics` and keeps standard error is an owner decision"
  - "a billed token count or a judgment that a review can be skipped; R29 still runs the command with no other lane"
  - "automated approval, a model change or a change of the prompt text"
  - "docs/OPERATIONS.md and specs/orchestrator.md: doc_sync changes them after merge, so this card stays disjoint with T0-PACKAGE-CONFIG-STOP, which holds docs/OPERATIONS.md"
hygiene: "Issue 1145, proposed change as written: the flag `--metrics`, one JSON line on standard error immediately before the configured command, the keys `otherLanes`, `memberCards` and `promptBytes`, the count of `selectOrch` without the current claim, no new state read. The issue leaves open whether `memberCards` counts member ids or member card files; the card counts the ids of the claim. Prototype on bb7a404a: 41 changed lines outside the card file (src/cli/main.ts 8, tests/surface/orch-cli.test.ts 32, the fragment 1). Budget 52 is 125% of 41, rounded up; the issue cap is 105. RED, Windows, Node 22: `node --test --test-name-pattern \"^agree --metrics:\" tests/surface/orch-cli.test.ts` exits 1, tests 2, pass 0, fail 2; item 1 deepStrictEqual gets `[1, \"error: unknown option '--metrics'\\n\", false, false]`; item 2 gets status 1 and that stderr for each run. On the prototype the DoD exits 0, and each mutant of item 4 failed its named tests. The 60 other test files `aidlc cards impact` lists for the card's paths give 1,299 pass, 0 fail, 27 skipped. The prototype patch applies with `git apply --check` on top of the T0-ORCH-LANE-CAP prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction). Older: T0-SHIP-SKIPRED-DECLARED (a RED receipt pasted into a card holds no temporary path under the user profile); T0-SHIP-BASE-SYNC-2 (no text from outside the producer reaches the output: the line holds integers only). The stub and the fixtures keep their state under a temporary directory outside every git checkout."
doc_sync: "docs/OPERATIONS.md, Orchestrator: (a) the command list shows `aidlc orch agree <item> [--verdict agree|disagree --reason <text>] [--metrics]`; (b) Agreement states R1 to R5; (c) to count, keep the standard error of each `aidlc orch agree ITEM --metrics` call in a file, keep the lines that parse as JSON with the key `otherLanes`, count those with `otherLanes` 0 and sum their `promptBytes`; (d) a line is one attempt, and it measures neither billed tokens nor a safe chance to skip the review. specs/orchestrator.md, Agreement: a new requirement with R1 to R3. changelog.d/T0-ORCH-AGREE-METRICS.md."
---

# T0-ORCH-AGREE-METRICS

Issue: 1145

## Deliverable
`aidlc orch agree ITEM --metrics` writes one JSON line to standard error just before it runs `orch.agree.command`. The line holds the number of other running lanes, the number of member cards and the UTF-8 bytes of the prompt. It holds no name, path, id or prompt text.

## Context
R29 runs the configured agreement command for each new agreement, also when no other lane runs. A stored verdict replays with no call. Pull request overlap cannot show how often a fresh review runs alone or how large its input is. The measure lives in the line that each `--metrics` call writes; there is no stored record. The line reads only the snapshot the prompt is built from: the live claims of the orch ledger, the open goals and the claim of ITEM. The operator keeps the lines, counts those with `otherLanes` 0 and sums their `promptBytes`. A replay, a manual verdict and a refusal write no line, because no command starts. A command that fails after it starts keeps its line, since the attempt was made.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main bb7a404a they fail as each states. Item 3 holds every other test of the DoD files.
