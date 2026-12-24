---
id: T0-ORCH-REFUSED-NO-SESSION
title: "A refused `aidlc orch claim`, `bind`, `release`, `hold` or `unhold` creates no `session-default` when no session is set (issue 1538)"
status: merged
branch: T0-ORCH-REFUSED-NO-SESSION
worktree: D:\wt\AIDLC\T0-ORCH-REFUSED-NO-SESSION
allow_paths:
  - src/cli/main.ts
  - src/state/orch-ledger.ts
  - src/state/journal.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T0-ORCH-REFUSED-NO-SESSION.md
  - specs/tasks/T0-ORCH-REFUSED-NO-SESSION.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/infra/orch-ledger.test.ts tests/infra/orch-ledger-life.test.ts tests/infra/orch-ledger-verdict.test.ts tests/infra/journal.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF no session exists and a check of `aidlc orch claim`, `bind`, `release`, `hold` or `unhold` refuses the change, THEN the command shall leave each file of the state directory as it was and create none.
  - R2. WHEN no session exists and `claim`, `release --force`, `hold` or `unhold` is admitted, the command shall record the session that `resolveSessionId` returns inside the ledger section, after the last check.
  - R3. The names of the failed checks and their order, each change by a session that exists, and `aidlc orch agree` shall stay as they are.
  - R4. `changelog.d/T0-ORCH-REFUSED-NO-SESSION.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/surface/orch-cli.test.ts :: `with no session, <command> refuses <name> and writes nothing`, 12 rows (exit 1, the name, the state directory equal): `ready` of `claim`; `session` and `generation` of `bind`; `session` of `release`; `generation`, a blank and a missing `reason`, and `live` of `release --force`; `card` and `held` of `hold`; a blank `reason` and `not-held` of `unhold`. [R1] [R3] [dod arm 2]"
  - "2. Same file :: `with no session, an admitted <command> acts as the default session of the moment it is admitted`, for the four commands of R2. The output and the ledger file each name the id in `session-default` once, also when that file was blank, or when another process makes it just before the lock. [R2] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: `claim`, `release --force`, `hold` or `unhold` asks for the session before the section; `bind`, or `release` without `--force`, makes one; the read of the existing session makes one; the section, or `hold`, makes its records before the check; `claim`, `release --force`, `hold` or `unhold` records the session that is only compared; the existing session is not found in `session-default` or in `AIDLC_SESSION`; a blank `session-default` counts as a session. [R1] [R2] [R3]"
  - "5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`, whose record names `src/state/journal.ts`). [R3]"
  - "6. reviewer-verified against the diff: the text of R4. [R4]"
depends_on: []
budget: 100
tdd: true
sweep: "`git grep -n 'resolveSessionId(' -- src` on eb8fd137: the definition and eight calls. Only the call in `orchLane` changes, and each other call keeps the default of the new parameter. `git grep -n ' section(' -- src/state/orch-ledger.ts`: six callers, all changed here."
forbid:
  - network
  - "a change to who owns a claim that is admitted"
non_goals:
  - "the lock of the ledger, as today: its empty folder `orch` in a state directory that has no ledger yet, and a lock file that the command cannot remove"
  - "an absent or blank default that cannot be written. An admitted claim still records `s-<pid>`. A subsequent `bind` or ordinary `release` with no session compares `''` instead of the fallback, even in the same process"
  - "`aidlc orch agree`, which looks for a session before it asks for one: its own check stays"
  - "`aidlc doctor` and each other command that asks for the session"
  - "a change that is admitted and whose write of the ledger then fails: it can leave `session-default`, as today"
diagnosis:
  root_cause: "`orchLane` calls `resolveSessionId` for its argument before any check runs, and that function writes a default session when it finds none."
  repro: "On a temporary root with `AIDLC_SESSION` and `CLAUDE_CODE_SESSION_ID` unset, each command of the title is refused, exits 1 and leaves `session-default` in the state directory."
  same_class: "`orch agree` was corrected in T1-ORCH-AGREE. The refusal tests of the other commands set a session and compare the ledger file only."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since `Journal.append` and each write of a card run stay. docs/OPERATIONS.md already says that a refused change writes nothing."
---

# T0-ORCH-REFUSED-NO-SESSION

Issue: 1538

## Deliverable
A refused `aidlc orch` change writes no file, also when no session is set.

## Decisions
- `resolveSessionId` gets a parameter that stops it before it makes a session. So one function still holds the order of the sources, and a `session-default` that cannot be read gives the same session as before.
- `bind` and `release` without `--force` only compare the session. A session that does not exist holds no claim, so they never make one.
- The other four changes record the session. The ledger functions take it as a getter, and the section reads it once, after its last check and under the lock. Two first claims at the same time so record one default session.
- A new id kept in memory and written after the ledger would be shorter. It could give a claim to a session that no later command has.

## RED
On the base the 16 new tests fail: the 12 refusals on the new file, the 4 admitted changes on the session that another process made.

## Order
- Drafted on eb8fd137, which holds T0-ORCH-READY-CAUSE and T0-HOOK-UNREADABLE-EVENT. In `src/cli/main.ts` the first changed the `claim` line, which this card changes again, and the last line of `hold`, next to a line of this card. The second changed `aidlc hook`, at other lines.
- T0-REVIEWER-ENV-NAMES changes the start of the command of `orch agree` in `src/cli/main.ts` and adds a test to tests/surface/orch-cli.test.ts. These hunks are at other lines and only move. The two cards run one after the other, in any order.
