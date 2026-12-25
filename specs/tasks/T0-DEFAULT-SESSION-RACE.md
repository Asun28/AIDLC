---
id: T0-DEFAULT-SESSION-RACE
title: "Processes that start together on a state directory without a stored session token get one default session (issue 1546)"
status: todo
branch: T0-DEFAULT-SESSION-RACE
worktree: D:\wt\AIDLC\T0-DEFAULT-SESSION-RACE
allow_paths:
  - src/state/journal.ts
  - tests/infra/journal-lock.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-DEFAULT-SESSION-RACE.md
  - specs/tasks/T0-DEFAULT-SESSION-RACE.md
dod_command: npm run typecheck && node --test tests/infra/journal-lock.test.ts tests/infra/journal.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `resolveSessionId` makes a default token, it shall make `default-` and the first 8 digits of the SHA-256 of the JSON list of `hostName()` and the canonical path of the state directory. It shall write the token with `atomicWriteText`.
  - R2. WHERE no session variable is set and `session-default` holds a token, `resolveSessionId` shall return that token and write nothing.
  - R3. WHERE no session variable is set, no token is stored and `create` is false, `resolveSessionId` shall return an empty session and write nothing.
  - R4. `resolveSessionId` shall take no lock. IF a read or a write of the token fails, THEN it shall return `s-<pid>`, as on 02333469.
  - R5. `changelog.d/T0-DEFAULT-SESSION-RACE.md` shall hold one line that states the deliverable, how a new token is made, and: "Removing `session-default` gives the same token again on the same host and path; set `AIDLC_SESSION` for another session." The row `session-default` of `docs/ARCHITECTURE.md` shall state how a new token is made and the quoted sentence.
acceptance:
  - "1. tests/infra/journal-lock.test.ts :: `T0-DEFAULT-SESSION-RACE acceptance 1`, with no token file, an empty one and a blank one. A second start runs whole after the first found no token. While the first writes its token, a reader with `create` false gets the token of the second. Both starts and a later one return the stored token, which is the exact token of R1. After a removal of the file, a start through a link to the directory gives the same token. A stored token of another value is returned and not written again. `create` false changes no file. A token file that cannot be read, and a rename of the token that fails, each give `s-<pid>`. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other tests of the DoD pass. In `the actor is resolved before the lock`, the probe watches the rename onto `session-default` in place of the direct write; its assertions do not change. [R1] [R2] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test: a token made at random; one token for every state directory; the host left out; the case of the path folded; the path as given in place of the canonical one; a stored token replaced; a stored token written again; a blank token returned; `create` ignored; a blank file cleared without `create`; the token not stored; the token written in place; a failure thrown. [R1] [R2] [R3] [R4]"
  - "4. reviewer-verified against the diff: no lock in `resolveSessionId`, and the text of R5. [R4] [R5]"
  - "5. Attempt evidence: tests/scenarios/fault-points.test.ts passes once on the candidate, as the skill `verify-card-run-writes` asks for a change of src/state/journal.ts. [R1]"
depends_on: []
budget: 65
tdd: true
sweep: "On 02333469 `git grep -n 'session-default' -- src` finds one writer, `resolveSessionId`. No code reads the form of the token: `git grep -n 'default-' -- src` finds no other use of the prefix as a session."
forbid:
  - network
non_goals:
  - "the order of the session sources, and the warning of `aidlc doctor` about the default session"
  - "a start of an older aidlc, which makes a random token, together with a start of this one"
  - "a first start from two hosts, or through two paths that the operating system does not resolve to one"
  - "the private session `s-<pid>` for a state directory that cannot be read or written"
diagnosis:
  root_cause: "`resolveSessionId` finds no token, makes a random one, writes it and returns it. Nothing excludes another process between the check and the write, so two processes return two tokens."
  repro: "Two processes ran `resolveSessionId` on a new state directory at the same time. In 33 of 60 rounds on Windows they returned different sessions. Only one of the two is in the file."
  same_class: "`git grep -n 'writeFileSync(' -- src/state` finds no other record that is written in place."
doc_sync: "docs/ARCHITECTURE.md, the row `session-default` of the table of persisted state (R5). docs/OPERATIONS.md calls it the default token of the repository, which stays true."
---

# T0-DEFAULT-SESSION-RACE

Issue: 1546

## Deliverable
Processes of one host that start together for the first time on one state directory act as one default session.

## Decisions
- This is neither option of the issue. Every process computes the same token from the host and the path, so the order of their writes does not matter. The rename shows a reader no token or a whole one.
- Option A (the token under `withLock`) breaks `specs/orchestrator.md` R17: `aidlc orch claim` makes the default session inside the section of the ledger, which takes no other lock. It also lets `aidlc evidence retain` end with `LOCKED` after it wrote the artifact and before it journals it.
- Option B (a hard link) depends on the file system, and two processes that find a blank file can still differ.
- The host is in the token because `GoalController.next` compares the session of a goal lease and not its host. Two hosts with the same path must stay two sessions. For the same reason the case of the path counts.
- A token names a state directory. It is not a secret, so it can be computed. An agent accepted this form on 2026-12-24 under the delegation of the owner.

## Contract change
After a removal of `session-default`, the next start on the same host makes the same token again. On 02333469 it made another one.

## RED
Acceptance 1 fails on the base at its comparison of the two starts: they return different sessions. The changed probe of acceptance 2 fails too, because the base writes the token in place.

## Order
- docs/ARCHITECTURE.md is shared with T0-AUDIT-LOST-RECORDS and T0-UNUSED-WAIT-EDGES, which change other paragraphs. No two of the three run side by side.
- No file is shared with T0-HOOK-NESTED-COMMANDS, T0-REVIEWER-ENV-NAMES or T0-KEEP-UNKNOWN-FIELDS.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test --test-name-pattern "T0-DEFAULT-SESSION-RACE" tests/infra/journal-lock.test.ts` | Failed on b0ee86d0 with this test (8d42ace1), because the two starts returned different sessions. Passes on the candidate. |
| 2 | The other tests of `dod_command`, `the actor is resolved before the lock` included | The changed probe failed on b0ee86d0, because the base writes the token in place. All pass on the candidate. |
| 3 | Each mutant alone, on its own copy of `src/` and `tests/`, with `tests/infra/journal-lock.test.ts` | The unchanged copy passes. Each of the 15 mutants fails acceptance 1; the list follows. |
| 4 | The diff of `resolveSessionId`, `docs/ARCHITECTURE.md` and `changelog.d/T0-DEFAULT-SESSION-RACE.md` | For the reviewer. |
| 5 | `node --test tests/scenarios/fault-points.test.ts` at fcdcd98c | Exit 0: 51 tests, 51 pass. The later commit changes only this card. |

Mutants: a token made at random; one token for every state directory; the host left out; the case of the path folded; the path as given; a stored token replaced; a stored token written again; a blank token returned; `create` ignored; a blank file cleared without `create`; the token not stored; the token written in place; a failure thrown; a failed write ignored; the state directory made without `create`. The change adds no guard.

Two real processes that started together, 60 rounds on Windows: they returned different sessions in 52 rounds on b0ee86d0 and in 0 on the candidate. With six processes: 0 of 60 on the candidate.
