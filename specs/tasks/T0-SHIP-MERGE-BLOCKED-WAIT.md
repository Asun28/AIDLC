---
id: T0-SHIP-MERGE-BLOCKED-WAIT
title: "A merge GitHub refuses as BLOCKED is read again for three minutes and tried once more when the state reads CLEAN"
status: merged
branch: T0-SHIP-MERGE-BLOCKED-WAIT
worktree: D:\wt\AIDLC\T0-SHIP-MERGE-BLOCKED-WAIT
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-merge-refused.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-MERGE-BLOCKED-WAIT.md
  - specs/tasks/T0-SHIP-MERGE-BLOCKED-WAIT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship.test.ts tests/scenarios/ship-failure-text.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After `gh pr merge` is refused (`src/delivery/github-ship.ts:474`), a read of the merge state that gives `MERGEABLE` with `BLOCKED` shall be followed by a wait of 15,000 ms through the injected `sleep` and another read, for at most 12 waits. The two numbers shall be constants beside `MERGE_STATE_READS` (`:57-58`).
  - R2. A read that gives `MERGEABLE` with `CLEAN`, at the first read or after waits, shall make the ship run the merge once more with the argv of the first merge (`:471`), under the same timeout and the same effect-unknown rule (`:472-473`). A second merge that exits 0 goes on as a first merge that exits 0 does (`:490-494`), so the ship ends `merged` with `[SAGA-DONE]`. Before the second merge the ship shall write the retry line of body section Output text, and the output of a ship that merged on the second try shall hold no `[SHIP-MERGE-FAIL]`.
  - R3. The merge shall run at most twice in a ship. After a refused second merge the state shall be read back with no wait for `BLOCKED` and no further merge. A conflict (`CONFLICTING` or `DIRTY`) and an `UNKNOWN` unsettled at its bound run the base sync as today. Any other state keeps `[SHIP-MERGE-FAIL]`, and each text that names the state names it with the retried form of body section Output text.
  - R4. A state still `MERGEABLE` with `BLOCKED` after the twelfth wait shall keep `[SHIP-MERGE-FAIL]` with the bound text of body section Output text, with no base sync and no second merge.
  - R5. Every other rule of card T0-SHIP-MERGE-REFUSED shall stay as it is. `CONFLICTING` or `DIRTY` runs the base sync. `UNKNOWN` is re-read up to five times 3,000 ms apart, counted over `UNKNOWN` reads only. `MERGEABLE` with a status other than `BLOCKED` and `CLEAN`, a state with no value GitHub defines and an unreadable state keep `[SHIP-MERGE-FAIL]` after that read, with no wait and no second merge. A read that follows waits is handled by the rule of the state it gives. After a refusal the ship pushes nothing and opens no pull request. Where a text says `after <n> reads`, n counts every read since that refusal.
  - R6. In the paragraph at `docs/OPERATIONS.md:799`, section Ship gates, the third sentence (from `A refusal GitHub reports` to `merging cleanly.`) shall be replaced by the two sentences of body section Document text. The other sentences of the paragraph shall stay as they are.
  - R7. `changelog.d/T0-SHIP-MERGE-BLOCKED-WAIT.md` shall hold the entry of body section Document text.
acceptance:
  - 1. In `tests/infra/github-ship-merge-refused.test.ts` the fixture `refusedShip` takes the successive answers of `gh pr merge`, every call refused by default as today, and the check it runs on every ship (`noRetry`, `:103-109`) takes the number of merge commands the test expects, 1 by default. Its assertions that nothing is pushed and no pull request is opened after the refusal stay. [R5] [dod arm 3]
  - 2. Same file, new test with the states `BLOCKED`, `BLOCKED`, `CLEAN` and a second merge that exits 0. The sleeps are `[15000, 15000]`, the state is read 3 times, the merge runs twice with equal argv, no fetch follows the refusal, the outcome is `merged`, the sentinels hold `[SAGA-DONE]` and not `[SHIP-MERGE-FAIL]`, and the output holds the retry line with `after 3 reads`. RED on main on the outcome, which is `merge-failed` after one read. [R1] [R2] [dod arm 3]
  - 3. Same file, new test with `CLEAN` at the first read and a second merge that exits 0. No sleep, two merges, the outcome `merged`, and the retry line with no read count. RED on main on the outcome. [R2] [dod arm 3]
  - 4. Same file, new test with `BLOCKED` at every read. The sleeps are twelve times 15000, the state is read 13 times, the merge runs once, no fetch follows, and the output holds `[SHIP-MERGE-FAIL]` with the bound text. RED on main on the sleeps. [R1] [R4] [dod arm 3]
  - 5. Same file, new tests of a refused second merge, each with two merge commands and never a third. (a) `CLEAN` then `CLEAN` keeps `[SHIP-MERGE-FAIL]` with the retried text and the stderr of the second merge. (b) `CLEAN` then `BLOCKED` does the same with no sleep. (c) `CLEAN` then `CONFLICTING` runs the base sync once and ends as the conflict tests of the file end (`resynced`). Each is RED on main on the count of merge commands. [R3] [dod arm 3]
  - 6. Same file, new test of a second merge that times out. The ship ends `effect-unknown` with `[SHIP-EFFECT-UNKNOWN]`. [R2] [dod arm 3]
  - 7. Same file, new tests of waits that end on another state. `BLOCKED` then `BEHIND` sleeps `[15000]` and keeps `[SHIP-MERGE-FAIL]` naming `BEHIND` with one merge. `BLOCKED` then `CONFLICTING` sleeps `[15000]` and runs the base sync. `BLOCKED` then `UNKNOWN` at every later read sleeps `[15000, 3000, 3000, 3000, 3000]` and runs the base sync with `after 6 reads` in its text. [R5] [dod arm 3]
  - 8. The test at `:196` keeps `BEHIND` and `UNSTABLE`, gains `DRAFT` and `HAS_HOOKS`, each read once with no sleep and one merge, and no longer lists `BLOCKED` and `CLEAN`. Every other test of the file passes with its assertions as they are. [R5] [dod arm 3]
  - 9. The docs test at `:241-254` asserts the first two sentences as today and the two sentences of Document text in place of the third, and a test in the same file asserts the changelog entry with `fragmentEntry`. Add both after the RED of items 2 to 5 is recorded. [R6] [R7] [dod arm 3]
  - 10. `tests/infra/github-ship.test.ts`, `tests/scenarios/ship-failure-text.test.ts` and `tests/surface/changelog-fragments.test.ts` pass unchanged, and `git diff origin/main --stat -- tests/` lists only `tests/infra/github-ship-merge-refused.test.ts`. [R5] [dod arm 3]
  - 11. Guard sweep in the attempt evidence, each guard loosened in turn, the test file run directly, its failing test recorded, then restored before the full DoD. The bound raised to 13 waits fails item 4. The `BLOCKED` comparison widened to every `MERGEABLE` status fails item 8. The `CLEAN` comparison widened to `UNSTABLE` fails item 8. The once-only retry removed fails item 5 (a). The wait kept after a second refusal fails item 5 (b). [R1] [R2] [R3] [R4] [R5] [dod arm 3]
  - 12. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Issue 651, main at 433b9f7a. On PR 647 the required check `check (windows-latest, 22)` completed at 08:47:56 UTC on 2026-11-29, the merge was refused at 08:47:59 UTC with `the base branch policy prohibits the merge`, the state read back was `mergeable MERGEABLE (mergeStateStatus BLOCKED)`, and minutes later the same head read `MERGEABLE` and `CLEAN` and merged with the same command. The owner asked on 2026-11-29 for a retry or a delay of a few minutes while CI is slow; 12 waits of 15 seconds are 3 minutes. The merge is `src/delivery/github-ship.ts:471`, its effect-unknown rule `:472-473`, the refusal handling `:474-489`, the merged path `:490-494`, `mergeStateAfterRefusal` `:541-556` (`:552` returns at once for `MERGEABLE`), the constants `:57-58`, the injected sleep `:437`. `GhProbe.prMergeState` (`src/probes/gh.ts:148`) keeps only the values GitHub defines (`MERGE_STATE_STATUS`, `:63`), so the state text holds no untrusted text. `classifyShipOutput` (`src/delivery/ship.ts:262-281`) reads a ship as `merged` only with `[SAGA-DONE]` and no failure sentinel, so the retry line must hold no sentinel and the first refusal must leave no `[SHIP-MERGE-FAIL]` in the output of a ship that then merges. This card changes acceptance 5 of T0-SHIP-MERGE-REFUSED (the merge is tried once) for the two states it names. `noRetry` (`tests/infra/github-ship-merge-refused.test.ts:103-109`) enforces that item for every ship of the file, the test at `:196` holds `BLOCKED` and `CLEAN` among the states read once, and the docs test at `:241-254` pins the three sentences of `docs/OPERATIONS.md:799`; it is the only test that does, and no test caps the size of section Ship gates. No other test file scripts a merge state through `GitHubShipPath`: `tests/scenarios/ship-failure-text.test.ts:14-20` and `tests/scenarios/t0-flow.test.ts` use fixed ship output, and `tests/infra/github-ship.test.ts` scripts no merge state, so a refused merge there reads as unreadable and waits for nothing. A ship can hold its slot of the review pool up to 3 minutes longer; the CI gate before the merge already waits up to `github.ciTimeoutMs`, 30 minutes by default (`:435`). Ten cards in `todo` also list `src/delivery/github-ship.ts`; the second card to ship syncs its base. The card changes no file the verify-card-run-writes skill covers. `docs/ARCHITECTURE.md:237` and `README.md:69` say that the path squash-merges, which stays true, so they do not change."
forbid: [network, a third merge in one ship, a wait before the first merge, a new configuration key, changing the conflict or UNKNOWN rules of T0-SHIP-MERGE-REFUSED]
non_goals:
  - "a wait or a retry for `BEHIND`, `UNSTABLE`, `DRAFT` or `HAS_HOOKS`"
  - "the timeout and poll of the CI gate (`github.ciTimeoutMs`, `github.ciPollMs`)"
  - "issue 652, the adoption of a merge on a goal in STOP"
  - "the scaffold ship path"
---

# T0-SHIP-MERGE-BLOCKED-WAIT

## Deliverable
Issue 651. When GitHub refuses the merge and reports the pull request `MERGEABLE` with `BLOCKED`, the GitHub ship path reads the merge state again every 15 seconds, up to 12 times (3 minutes), and tries the merge once more when the state reads `CLEAN`. A state still `BLOCKED` at the bound and a refused second merge keep `[SHIP-MERGE-FAIL]`. The conflict and `UNKNOWN` rules of card T0-SHIP-MERGE-REFUSED stay as they are.

## Output text
`<n>` is the pull request number. `<state>` is the state text the path writes today: `mergeable <value>`, then ` (mergeStateStatus <value>)` when GitHub gave one, then ` after <r> reads` when the state was read more than once since that refusal.

- Retry line, written before the second merge, with the encoding the path gives every line it builds from a refusal: `merge refused: PR #<n> <state>; merge retried`. After two waits it reads `merge refused: PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 3 reads; merge retried`.
- Bound text: `[SHIP-MERGE-FAIL] PR #<n> mergeable MERGEABLE (mergeStateStatus BLOCKED) after 13 reads: <stderr of the merge>`.
- Retried form: after a refused second merge the path writes `<state>, merge retried once` where it writes `<state>` today, so a kept refusal reads `[SHIP-MERGE-FAIL] PR #<n> <state>, merge retried once: <stderr of the second merge>`.

## Document text
`docs/OPERATIONS.md`, the two sentences that replace the third sentence of the paragraph at `:799`:

> A refusal GitHub reports `MERGEABLE` with `BLOCKED` (card T0-SHIP-MERGE-BLOCKED-WAIT, issue #651) is read again after 15 seconds, up to 12 times, because GitHub can report a pull request as blocked for some seconds after its last required check completes; a read of `MERGEABLE` with `CLEAN`, at once or after those waits, tries the merge once more for the same head, and a merge that then succeeds ends the ship as merged. A state still `BLOCKED` after the twelfth wait, a second refusal that is not a conflict, any other `MERGEABLE` state (a review or rule, or a branch behind a base that requires it up to date) and an unreadable state start no sync and keep `[SHIP-MERGE-FAIL]`, naming the state, as does a sync that finds the base merging cleanly.

`changelog.d/T0-SHIP-MERGE-BLOCKED-WAIT.md`, one line:

> - T0-SHIP-MERGE-BLOCKED-WAIT: when GitHub refuses a merge and reports the pull request `MERGEABLE` with `BLOCKED`, the GitHub ship path reads the merge state again every 15 seconds, up to 12 times, and tries the merge once more when it reads `CLEAN`, so a merge refused in the seconds after the last required check completes no longer stops the card for `tool`; a state still `BLOCKED` at the bound and a refused second merge keep `[SHIP-MERGE-FAIL]` (issue #651).

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship.test.ts tests/scenarios/ship-failure-text.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The GitHub ship path now waits when GitHub refuses a merge and reports the pull request as blocked. It reads the merge state again and tries the merge once more when the state is clean.

### Why / Intent
Issue 651. GitHub can report a pull request as blocked for some seconds after its last required check completes. PR 647 passed every gate and still stopped its card for `tool`.

### How / Behaviour
The path reads a `MERGEABLE` and `BLOCKED` state again every 15 seconds, up to 12 times. A read of `MERGEABLE` with `CLEAN` runs the merge once more for the same head. A second refusal gets no wait and no third merge.

### System impact
A refused ship can hold its slot of the review pool up to 3 minutes longer. A state text now names its read count whenever the state was read more than once. No configuration key changes.

### Security
No security impact. The merge command and its head pin do not change. The retry line holds only values GitHub defines.

### Tests and review
Eleven new tests in `tests/infra/github-ship-merge-refused.test.ts`. RED at fcb8c19b on ten of them. Six loosened guards each failed a named test.

### Risk
Low. A pull request blocked for a real reason fails 3 minutes later than before. The conflict and `UNKNOWN` rules do not change.

### Ownership
Card T0-SHIP-MERGE-BLOCKED-WAIT, issue 651.

### Docs
`docs/OPERATIONS.md`, section Ship gates, states the new rule in two sentences. One changelog fragment records the change.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `refusedShip` takes `merges`, `mergeCommands` and `outcome`; `noRetry` takes the number of merge commands, 1 by default, and keeps its assertions on `git push` and `gh pr create`; the nine ship tests of the earlier card pass with it | pass |
| 2 | `acceptance 2` test. RED at fcb8c19b on the outcome (expected `merged`, actual `merge-failed`), typecheck clean | pass |
| 3 | `acceptance 3` test. RED at fcb8c19b on the outcome (expected `merged`, actual `merge-failed`) | pass |
| 4 | `acceptance 4` test. RED at fcb8c19b on the sleeps (twelve waits expected, none made) | pass |
| 5 | three tests, `acceptance 5 (a)`, `(b)` and `(c)`. Each RED at fcb8c19b on the count of merge commands (expected 2, actual 1) | pass |
| 6 | `acceptance 6` test: a second merge that times out ends `effect-unknown` with `[SHIP-EFFECT-UNKNOWN]`. RED at fcb8c19b on the outcome | pass |
| 7 | three `acceptance 7` tests, for `BEHIND`, a conflict and `UNKNOWN`. Each RED at fcb8c19b on the sleeps | pass |
| 8 | the test of the other `MERGEABLE` states lists `BEHIND`, `UNSTABLE`, `DRAFT` and `HAS_HOOKS`; the other tests of the earlier card pass with their assertions as they were | pass |
| 9 | the docs test asserts the first two sentences as before and the two sentences of Document text; the `acceptance 9` test asserts the fragment with `fragmentEntry`; both added after the RED commit | pass |
| 10 | `tests/infra/github-ship.test.ts`, `tests/scenarios/ship-failure-text.test.ts` and `tests/surface/changelog-fragments.test.ts` unchanged and green in the DoD; `git diff origin/main --stat -- tests/` after the base sync lists only `tests/infra/github-ship-merge-refused.test.ts` | pass |
| 11 | guard sweep below; the test file passed 23 of 23 after each restore | pass |
| 12 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep (each guard loosened in `src/delivery/github-ship.ts`, `node --test tests/infra/github-ship-merge-refused.test.ts` run, the file restored from a backup copy outside the worktree):

| Guard | Loosened form | Failing tests |
| --- | --- | --- |
| the bound of 12 waits | `MERGE_BLOCKED_WAITS = 13` | `acceptance 4` (1 of 23 failed) |
| the wait is for `BLOCKED` only | a wait for every `MERGEABLE` status | the test of the other `MERGEABLE` states of item 8, and six tests of items 2, 3, 5 and 7 (7 of 23 failed) |
| the second merge is for `CLEAN` only | a second merge for `CLEAN` or `UNSTABLE` | the test of the other `MERGEABLE` states of item 8 (1 of 23 failed) |
| the merge is tried again once | a `CLEAN` read tries again after a second refusal too | `acceptance 5 (a)`, where the fixture refuses a fifth merge command (1 of 23 failed) |
| no wait after a second refusal | the wait for `BLOCKED` kept after a second refusal | `acceptance 5 (b)` (1 of 23 failed) |
| the read count is written from the second read | `read > 0` | `acceptance 3`, `5 (a)`, `5 (b)` and two tests of the earlier card |
