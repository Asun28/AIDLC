---
id: T0-CLI-PROTOCOLS-REVIEW
title: "`ReviewQueue.releaseNoted` and `ReviewQueue.resolveLostNoted` journal the requester notes of `aidlc review release` and `aidlc review resolve` through one shared loop, and the handlers parse, call and print"
status: merged
branch: T0-CLI-PROTOCOLS-REVIEW
worktree: D:\wt\AIDLC\T0-CLI-PROTOCOLS-REVIEW
allow_paths:
  - src/coordination/review-queue.ts
  - src/cli/main.ts
  - tests/scenarios/review-notes.test.ts
  - changelog.d/T0-CLI-PROTOCOLS-REVIEW.md
  - specs/tasks/T0-CLI-PROTOCOLS-REVIEW.md
dod_command: npm run typecheck && node --test tests/scenarios/review-notes.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/infra/review-queue-lock-wait.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/lock-order.test.ts tests/surface/providers.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/enum-once.test.ts tests/surface/release-version.test.ts tests/surface/removed-surface.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ReviewQueue.releaseNoted(key, reason, goals, now?)` of `src/coordination/review-queue.ts` shall call `release` with a `before` step that journals the R3 note with data keys in the order `kind` (`review-slot-released`), `key`, `pool`, `seq`, `reason`.
  - R2. `ReviewQueue.resolveLostNoted(key, verdict, reason, goals, now?)` shall call `resolveLost` with a step that journals the R3 note with data keys in the order `kind` (`review-lost-resolved`), `key`, `pool`, `seq`, `attempts`, `outcome`, `reason`, then `verdictSha256` only with a verdict.
  - R3. Inside the queue section, the shared step shall read every requester goal through `goals.goal` first, then append the note as one `NOTE` with the requester's `cardId` and the goal's `generation` to each existing goal whose journal holds no equal note.
  - R4. The shared step shall count a `NOTE` as equal when its data matches on `kind`, `key`, `pool` and `seq` for a release, and also on `attempts`, `outcome` and `verdictSha256` for a resolve.
  - R5. For the same queue, goals, journals, arguments and session, `aidlc review release` and `aidlc review resolve` shall print, write, journal and exit as on the base.
  - R6. Each of the texts `review-slot-released` and `review-lost-resolved` shall occur 0 times in `src/cli/main.ts` and once in `src/coordination/review-queue.ts`.
  - R7. `changelog.d/T0-CLI-PROTOCOLS-REVIEW.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/review-notes.test.ts`, new, test `T0-CLI-PROTOCOLS-REVIEW acceptance 1`. A running request with a dead owner of this host and requesters `<goal A>:T1-HELLO` and `g-absent:T1-HELLO`; `releaseNoted` with `goals` over `fx.store` and `fx.paths.journal`. It returns the request `cancelled`. Goal A's journal gains exactly one event, a `NOTE` with `cardId` `T1-HELLO`, `generation` 0 and `JSON.stringify(data)` equal to the R1 literal string. [R1] [R3] [dod arm 2]
  - 2. Same file, test `acceptance 2`. Two lost requests of goal A; `resolveLostNoted` with a verdict `{ ref, sha256 }` on the first and none on the second. Each returns the base state, `completed` and `queued`. Each appends one `NOTE` whose `JSON.stringify(data)` equals the R2 literal string, with `outcome` `found` and `verdictSha256`, then `not-found` and no `verdictSha256` key. [R2] [R3] [dod arm 2]
  - 3. Same file, test `acceptance 3`. The goal journals hold an equal note before the call: `resolveLostNoted` appends nothing to them. A note that differs only in `attempts` does not count as equal: one note is appended. [R4] [dod arm 2]
  - 4. Same file, test `acceptance 4`. Counted by `split` on plain text, `src/cli/main.ts` holds `review-slot-released` and `review-lost-resolved` 0 times each; `src/coordination/review-queue.ts` holds each once. [R6] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed: among them the CLI notes, reruns, unreadable goal records and failed writes of `review-release.test.ts` and `review-resolve.test.ts`, and the lock waits of `journal-lock-refusal.test.ts`. [R3] [R5] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1 to 3 fail with `is not a function`; item 4 fails with counts 2, 2, 0 and 0. [R1] [R2] [R4] [R6]
  - 7. Guard sweep in the attempt evidence. Each row is one edit, run alone against the named file, then restored by copy. G1: the release equality without `seq`; fails `review-release.test.ts:463` acceptance 5, whose later admission of the same key has another `seq`. G2: the resolve equality without `attempts`; fails item 3. G3: a note appended per goal as it is read, not after every read; fails `review-release.test.ts` T0-STORE-READ-ENOENT-2 acceptance 9. G4: `verdictSha256: null` without a verdict; fails item 2. [R2] [R3] [R4] [dod arm 2]
  - 8. Reviewer-verified against the diff. Each handler keeps its option checks and the verdict file read, then calls the method once with `goals` over `c.store` and `c.paths.journal`, and prints the base text. [R5]
  - 9. `npm run typecheck` exits 0, with `tests/surface/layers.test.ts`, `tests/infra/update-json.test.ts` (`ReviewQueue.section`) and `tests/surface/public-surface.test.ts`, whose list does not change. [R1] [R2] [dod arm 1]
  - 10. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
depends_on: []
budget: 125
tdd: true
sweep: "Main 5882b793. `git grep -n -E 'review-slot-released|review-lost-resolved|requesters\\.map' -- src`. The two loops: `src/cli/main.ts:1319-1332` (`review release`, the `before` of `ReviewQueue.release`) and `:1373-1388` (`review resolve`, the `before` of `ReviewQueue.resolveLost`, after `outcome` at `:1371`). `ReviewQueue.release` `src/coordination/review-queue.ts:353` and `resolveLost` `:288` run `before` inside the request section, before any write. `review-queue.ts` already imports `src/state/journal.ts`; `coordination/` may import `state/` and `core/` (`docs/ARCHITECTURE.md:48`). The goal-reader and journal-opener object `goals` keeps the queue free of a `GoalStore` dependency. Issue 568 cited `main.ts:1094-1103` and `:1149-1160` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "goal takeover: cards T0-CLI-PROTOCOLS-TAKEOVER-STEP and T0-CLI-PROTOCOLS-TAKEOVER"
  - "audit seal, evidence retain and monitor filing of issue 568: later cards; only three cards were drafted for the issue"
  - "the option checks, the verdict file read and its path rule, which stay in the handler"
  - "a change to any message, JSON output, queue record or journal event, and a doc change: no doc names the handler code"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Items 1 and 2 compare whole event data (T0-SHIP-CI-WAIT-RESULTS). Item 4 counts with `split` (T0-TEMP-CHECKOUT-BENCH). Item 7 sweeps the equality and order checks after the move (T0-JOURNAL-PAYLOAD-AUDIT). Bind an actor literal to a const before passing it (T0-LEASE-RULES-CORE). Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new `src/` module and no new runtime export, so neither bench `startFsCalls` nor `public-surface.txt` moves; `RequesterJournals` is a type. The new test reads two named files, so `check:tree` is unchanged. This card removes about 26 lines from `src/cli/main.ts` (issue 778). No verify-card-run-writes file changes. Text readers: `update-json.test.ts` (check:tree) reads `ReviewQueue.section`; `providers.test.ts:402`, `cli-cwd-paths.test.ts:772`, `doc-claims.test.ts:24`, `enum-once.test.ts:78`, `release-version.test.ts:44`, `bench.test.ts` and `review-bench.test.ts` read `main.ts`. Overlap: `src/cli/main.ts` with T0-CLI-PROTOCOLS-TAKEOVER (todo, another handler). Issue 568, audit index 532; card 3 of 3."
---

# T0-CLI-PROTOCOLS-REVIEW

From issue 568 (audit index 532). Card 3 of 3; it runs apart from T0-CLI-PROTOCOLS-TAKEOVER-STEP and T0-CLI-PROTOCOLS-TAKEOVER.

## Deliverable
The review queue journals the requester notes of a release and a lost-request resolve through one loop, and both commands print, write and journal as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/review-notes.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/infra/review-queue-lock-wait.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/lock-order.test.ts tests/surface/providers.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/enum-once.test.ts tests/surface/release-version.test.ts tests/surface/removed-surface.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/coordination/review-queue.ts` (two methods, the shared step, the `goals` type, imports) | 32 |
| `src/cli/main.ts` (two callbacks out, two calls in) | 36 |
| `tests/scenarios/review-notes.test.ts` | 50 |
| Changelog fragment | 1 |
| Margin | 6 |

## Attempt evidence
RED on base 14d0be5a: `tests/scenarios/review-notes.test.ts` 4 of 4 fail. Items 1 to 3 fail with `fx.queue.releaseNoted is not a function` and `fx.queue.resolveLostNoted is not a function`. Item 4 fails with counts 2, 2, 0 and 0. Raw TAP: `.review/T0-CLI-PROTOCOLS-REVIEW.red.tap` in the worktree.

RED again on base 4ab3fe78 after the merge of main: the same 4 failures with the same errors and counts. Raw TAP: `.review/T0-CLI-PROTOCOLS-REVIEW.red-4ab3fe78.tap`. Between 14d0be5a and 4ab3fe78 no file of the guard sweep changed except `src/cli/main.ts`, which merged with no conflict.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CLI-PROTOCOLS-REVIEW acceptance 1` | pass (failed at RED) |
| 2 | `T0-CLI-PROTOCOLS-REVIEW acceptance 2` | pass (failed at RED) |
| 3 | `T0-CLI-PROTOCOLS-REVIEW acceptance 3` | pass (failed at RED) |
| 4 | `T0-CLI-PROTOCOLS-REVIEW acceptance 4` | pass (failed at RED) |
| 5 | DoD files, no test line changed | 237 of 237 and 343 pass, 6 skipped, 0 fail |
| 9 | `npm run typecheck` | exit 0 |
| 10 | `tests/surface/changelog-fragments.test.ts` | pass |

Lines: `src/cli/main.ts` 35, `src/coordination/review-queue.ts` 31, test 58, changelog 1; 125 of 125.

Guard sweep, each mutant alone against the named file, then restored by copy:

| Guard | Loosened form | Failed test |
|---|---|---|
| G1 | release equality `['kind', 'key', 'pool']`, no `seq` | `review-release.test.ts` acceptance 5 (line 463); also acceptance 7 |
| G2 | resolve equality without `attempts` | `review-notes.test.ts` acceptance 3 |
| G3 | goals read lazily by a generator, each NOTE appended as its goal is read | `review-release.test.ts` T0-STORE-READ-ENOENT-2 acceptance 9 |
| G4 | `verdictSha256: verdict ? verdict.sha256 : null` | `review-notes.test.ts` acceptance 2 |
