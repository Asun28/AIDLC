---
id: T0-REVIEW-POOL-LIMIT
title: "aidlc review limit sets how many requests a review pool admits at once and keeps the evidence, the actor and the time in the pool record"
status: merged
branch: T0-REVIEW-POOL-LIMIT
worktree: D:\wt\AIDLC\T0-REVIEW-POOL-LIMIT
allow_paths:
  - src/cli/main.ts
  - src/coordination/review-queue.ts
  - src/core/types.ts
  - tests/scenarios/review-limit.test.ts
  - tests/infra/review-queue.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-POOL-LIMIT.md
  - specs/tasks/T0-REVIEW-POOL-LIMIT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/review-limit.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-lock-wait.test.ts tests/core/types.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-release.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc review limit --pool <name> --max <n> [--evidence <text>]` shall set `maxConcurrent` of the named pool through `ReviewQueue.setPoolLimit` (`src/coordination/review-queue.ts:108`) in one section of the queue lock, and print the pool record with `--json` and else the line `pool <name> limit <n> (was <m>)`.
  - R2. `setPoolLimit` shall write a `limit` member in the pool record that holds the evidence text when one was given, the acting `ActorIdentity` as `by` and the time of the call as `at`, optional in `ReviewPool` (`src/core/types.ts:1227`), so a record written before this card parses as before and every later write of the pool keeps the member.
  - R3. `setPoolLimit` shall throw before any write for a pool name that holds no character outside `\s`, for a limit that is not a safe integer of 1 or more, and for a limit above 1 whose evidence holds no character outside `\s`, has a control character or is longer than 500 characters.
  - R4. The command shall refuse, with exit 1, the option and its rule in the message and no write, each case of R3 and a `--max` that is not decimal digits only.
  - R5. `aidlc review status` shall end its first line with ` limit set <at> by <session> (<evidence>)` when the record holds `limit`, with `-` for `<evidence>` when the member holds no evidence, and print the line of main when the record holds no `limit`.
  - R6. `docs/OPERATIONS.md` shall state R1 to R5 in place of the sentence at line 320 that names `ReviewQueue.setPoolLimit`, and state the five operating facts of section Operating facts; `changelog.d/T0-REVIEW-POOL-LIMIT.md` states R1 and R2 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/review-limit.test.ts`, new, through `tests/infra/cli-inprocess.ts` on a temporary state directory. `review limit --pool default/codex --max 3 --evidence <text>` leaves `maxConcurrent` 3 and a `limit` with that text, the session of the call and a time that `toISOString` gives back; the JSON form is the stored record and the human form the R1 line with `(was 1)`. Three queued requests are then admitted and a fourth answers `busy`. Fails on main. [R1] [R2] [dod arm 3]
  - 2. Same file, one row per refusal, each with its whole message, exit 1 and the bytes of every file under the queue directory unchanged. `--max` of `0`, `-1`, `1.5`, `2x`, `1e1`, ` 2`, `9007199254740993` and the empty text; `--max 2` with no `--evidence` and with two spaces; an evidence with a line feed, with U+0000 and of 501 characters; `--pool` empty and of two spaces. The R3 cases also throw from `setPoolLimit` called directly. An evidence of 500 characters is stored. Fails on main. [R3] [R4] [dod arm 3]
  - 3. Same file. On a pool at 3 with two requests running, `--max 1` with no `--evidence` stores 1 and a `limit` without evidence; both requests stay `running`, `admit` answers `busy` while two and while one are active, and the next request is admitted after both complete. [R2] [R3] [dod arm 3]
  - 4. Same file. `review status --pool <name>` prints the R5 ending for a record with `limit` and the exact line of main for a record written without it; after `--max 1` with no evidence the ending reads `(-)`; an enqueue, an admission, a completion, a quota hold and a release after `review limit` each leave `limit` in the record. [R2] [R5] [dod arm 3]
  - 5. Same file, three tests of a pool at 2 that pass on main once the limit is set through `setPoolLimit`, and here through the command. A quota hold on one of two running requests removes only its own slot, the other stays `running`, no request is admitted before the reset, and a second hold with an earlier time keeps the later reset. `review release` of one of two running requests whose owner is gone leaves the other in `active`. In the scenario harness, with the first card's formal request `running`, `CardRunner.formalReview` of a second card is admitted and decided, and a second direct call to `CardRunner.formalReview` for the first card's candidate rejects with a `ReviewPoolWaitError` of status `running`. [R1] [dod arm 3]
  - 6. `tests/infra/review-queue.test.ts` (its `setPoolLimit` rows at lines 173 to 176 among them) passes with one change: `build` (line 279) and `buildTable` (line 350) pass a fixed time to `setPoolLimit`, since `limit.at` is the time of the call and those rows compare two built queues byte for byte; every assertion stays as it is. The other DoD files pass unchanged. [R1] [R2] [dod arm 3]
  - 7. RED is behavioural. Items 1 to 4 fail on main on the missing command or member, not on an import. [dod arm 3]
  - 8. The docs state R6 and the changelog R1 and R2 (reviewer-verified against the diff). [R6] [dod arm 3]
  - 9. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main bdbdbf8b. `git grep -n -E 'setPoolLimit|maxConcurrent' -- src tests docs` gives review-queue.ts:88, :108, :109, :111, :201 and :223; types.ts:1229; cli/main.ts:1187; controller.ts:419 (reads the limit of the goal's pool and never passes `true`); review-queue.test.ts:173-176, :223, :232, :242, :279 and :350; review-queue-lock-wait.test.ts:34; store.test.ts:227; review-r3-wait.test.ts:32; review-release.test.ts:255, :270, :304, :305, :356, :380 and :381; t0-flow.test.ts:529 and :4198; OPERATIONS.md:320."
forbid: [network, credentials]
non_goals:
  - "a default above 1, a configuration key for the limit, or a change of the pool a request queues in"
  - "holding the ship slot for less time, or waiting for it inside the ship command (issue 603, Recommended)"
  - "cancelling or moving an active request when the limit drops"
  - "one limit or one quota hold for an account across pools, and a process start time in the release check"
doc_sync: "docs/OPERATIONS.md line 320"
---

# T0-REVIEW-POOL-LIMIT

## Deliverable
Issue 603, alternative B. The owner sets the limit of a review pool. `ReviewQueue.setPoolLimit` exists and has no caller under `src/cli/`. It checks the evidence text and drops it, and it does not check the limit or the pool name.

Why now. Every pool admits one request. The queue records of November 2026 hold 1.4 hours of waiting in `default/codex` (631 completed formal reviews for 347 cards, 36 waited over 1 minute) and 23.1 hours in `default`, the ship's slot (352 ships, 85 waited). A requeue replaces the times of a request, so these are the waits the records still hold. A probe of 2026-12-01 (codex-cli 0.170.0, ChatGPT login) ran 8 `codex exec` sessions at once, each with sandboxed commands in this repository. All 8 exited 0 in 38 s, against 25 s for 4 at once, and none printed a rate-limit text. That is 8 sessions observed, not a provider maximum.

The owner's decision of 2026-12-01, given in the session, answers the first check of issue 603: one ship at a time stays, and the formal reviews of different goals may run at once. So `default`, the ship's pool, keeps the limit 1, and this card gives the command that raises `default/codex`.

After the merge, on the owner's instruction only, a trial: `aidlc review limit --pool default/codex --max 3 --evidence "<the probe>"`. Read the overlapping formal reviews and the quota holds after it, and set the pool back to 1 if they get worse.

## Operating facts
`docs/OPERATIONS.md` states each one (R6).
1. The pools a goal uses. The ship's admission queues in `<reviewPool>`. A formal reviewer queues in `<reviewPool>/<reviewer>` when a fallback is configured, and the base-sync reviewer always does.
2. A limit above 1 is the owner's decision. A session sets one only on the owner's instruction in the session.
3. A limit counts one pool. Two pools that start the same provider, such as `default/codex` and `default/codex-base-sync`, share no limit and no quota hold.
4. A quota hold stops every new admission of its pool until the reset. The requests already running continue.
5. A queued request whose caller stops asking keeps its place until its deadline. No process starts it.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary
### What
A new command, `aidlc review limit`, sets how many requests a review pool admits at once. The pool record keeps the evidence, the actor and the time.

### Why / Intent
Issue 603, alternative B. Every pool admitted one request, and `ReviewQueue.setPoolLimit` had no command. The owner decided that formal reviews of different goals may run at once.

### How / Behaviour
`setPoolLimit` checks the pool name, the limit and the evidence before it writes. It writes the limit and a `limit` member in one section of the queue lock. `aidlc review status` adds the limit to its first line.

### System impact
Every pool stays at 1 until the owner runs the command. A lower limit does not stop requests that run. The ship pool `default` keeps the limit 1.

### Security
The evidence above 1 must be one line of 500 characters or fewer. The command refuses bad values with exit 1 and writes nothing.

### Tests and review
`tests/scenarios/review-limit.test.ts` covers acceptance 1 to 5 and R3 finding F1. Two helpers of `tests/infra/review-queue.test.ts` pass a fixed time, by the owner's amendment.

### Risk
Low. Old pool records parse as before. A limit above 1 can increase quota holds, so the trial is the owner's decision.

### Ownership
The aidlc review queue and the CLI. The owner sets limits above 1.

### Docs
`docs/OPERATIONS.md` has a new section, Review pools, with the five operating facts. `changelog.d/T0-REVIEW-POOL-LIMIT.md` records R1 and R2.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/review-limit.test.ts`, test `acceptance 1`. RED at c5080e8a: stderr `error: unknown command 'limit'` | pass after the fix |
| 2 | Same file, test `acceptance 2`: 15 command rows and 12 direct `setPoolLimit` rows, each with its message and unchanged queue files; 500 characters stored. RED at c5080e8a: `unknown command 'limit'` | pass after the fix |
| 3 | Same file, test `acceptance 3`. RED at c5080e8a: the limit call exits 1 | pass after the fix |
| 4 | Same file, test `acceptance 4`. RED at c5080e8a: the line of main passes, then the limit call exits 1 | pass after the fix |
| 5 | Same file, the three `acceptance 5` tests. Control: with `setPoolLimit` in place of the command they pass on c5080e8a (pass 3, fail 0) | pass |
| 6 | `tests/infra/review-queue.test.ts` with the amended `build` and `buildTable` (revision 1), and the other DoD files | pass |
| 7 | RED of items 1 to 4 is the missing command or member, not an import (above) | pass |
| 8 | `docs/OPERATIONS.md` Review pools and line 320; `changelog.d/T0-REVIEW-POOL-LIMIT.md` | reviewer-verified |
| 9 | `npm run typecheck`, `npm run check:tree` | pass |
| F1 | Same file, test `R3 decision 1 F1`: at limit 1, omitted, empty, white space only and text evidence, through the command, `review status` and `setPoolLimit`. Fails at 08e5874c | pass after the fix |
