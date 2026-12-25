---
id: T0-AUDIT-ALL-IN-SEQUENCE
title: "`aidlc audit verify --all` audits one goal after another, and the lock decides whether it stayed (issue 1602)"
status: todo
branch: T0-AUDIT-ALL-IN-SEQUENCE
worktree: D:\wt\AIDLC\T0-AUDIT-ALL-IN-SEQUENCE
allow_paths:
  - src/cli/main.ts
  - tests/scenarios/audit.test.ts
  - changelog.d/T0-AUDIT-ALL-IN-SEQUENCE.md
  - specs/tasks/T0-AUDIT-ALL-IN-SEQUENCE.md
dod_command: npm run typecheck && node --test tests/scenarios/audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc audit verify --all` runs, it shall end the audit of one goal, its waits and repeated audits included, before it starts the audit of the next goal.
  - R2. WHEN a wait ends because no lock is held, also after more than 2 s, `aidlc audit verify` shall report a loss that the next audit finds again only when no lock is held then, and else wait again.
  - R3. IF the manifest or the journal of a goal cannot be read, THEN `aidlc audit verify --all` shall end at that goal and audit no later one. The exit code and the message stay.
  - R4. The reports, their order, the exit code and the messages shall otherwise stay as they are. A lock that is held through the 2 s still ends the wait.
  - R5. `changelog.d/T0-AUDIT-ALL-IN-SEQUENCE.md` shall state R1, R2 and R3.
acceptance:
  - "1. tests/scenarios/audit.test.ts :: `T0-AUDIT-ALL-IN-SEQUENCE acceptance 1`, through the CLI with `--all`, two goals and a mocked clock. The first goal has no journal and a held lock. The lock is released during a timer that ends 2.5 s late, another process holds it at the second audit, and the journal is there at the third. Exit 0, no finding, and the audits in the order first, first, first, second. A first goal with a manifest that is no JSON, then one with a directory as its journal: exit 1, the error of the read, no report and no audit of the second goal. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. Same file: the other tests pass with no line changed. `T0-AUDIT-LOST-RECORDS acceptance 2` pins the number of audits and waits of one goal, a lock that stays for 2 s, and the order of the reports. [R4] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of 1 or 2: the audits started together; the clock in place of the lock after a wait; a lock that always, or never, counts as one that stayed; a wait of 4 s; an error kept until each goal had its audit; the reports in the reverse order. [R1] [R2] [R3] [R4]"
  - "4. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R5, the comment above the new loop, and the comment that starts "'goal new' and 'audit seal'", which stays true. [R5] [dod arm 2]"
depends_on: []
budget: 62
tdd: true
sweep: "`git grep -n 'auditGoal' -- src` on 83b8faf8: one function in `src/cli/main.ts`, called by itself and by the `--all` line. No other file of `src/` starts `verifyAudit`."
forbid:
  - a change of `verifyAudit`, of a finding or of the length of the wait
  - a write or a lock taken by `aidlc audit verify`
non_goals:
  - "a report of the other goals when one goal cannot be read: the command ends there, as before"
  - "a lock that is released and taken again between two looks: it counts as held, as before"
  - "a shorter `--all`: see Cost"
doc_sync: "none. docs/OPERATIONS.md, Lost records, says that a loss counts when no lock is held or when a lock stayed for 2 s. That stays true. It names no order of the goals."
---

# T0-AUDIT-ALL-IN-SEQUENCE

## Deliverable
Issue 1602. `aidlc audit verify --all` starts the audits of all goals together. The audits of other goals run inside the 2 s wait of a goal, so a lock that was released early counts as one that stayed. A false finding also needs the same loss at the next audit while a new writer holds the lock, so it is rare. A goal that cannot be read ends the command only after each other goal had its first audit.

## Decision
- A `for` loop with `await` in place of `Promise.all` repairs both points: no other audit runs in a wait, and the first error ends the loop.
- The look at the locks that ends the wait also decides whether a lock stayed. The loop alone leaves one case: on a computer at full load the last timer can end late, after the release. The parameter `expired` becomes `held`.

## Cost
- An audit is synchronous, so the audits themselves take the same time in both forms. Only the waits overlap today.
- A goal waits only when its journal or manifest is missing and a lock is there. Each such wait adds about 2 s at most.
- The stored state of this repository had 954 goals and no lock of a goal record or manifest on 2026-12-25: nothing is added to about 15 minutes. A lock that a crash left adds 2 s for its goal.
- If each of 950 goals had one full wait, `--all` would take about 1,900 s more, 32 minutes. Today these waits take about 2 s together.

## RED
On 83b8faf8 the first part of acceptance 1 gives exit 1, a false `JOURNAL_MISSING` and the order first, second, first. The part with the unreadable manifest, run alone, audits the second goal.

## Order
This card waits for no card. It shares no file with T0-EMPTY-VERDICT-SHA or T0-PROD-GATE-LONG-LINE.

## Attempt evidence
| Item | Test or command | Result |
|---|---|---|
| 1 | `node --test tests/scenarios/audit.test.ts`, the test of acceptance 1 | red before the change (exit 1, a false `JOURNAL_MISSING`, audits first, second, first), green after it |
| 2 | `node --test tests/scenarios/audit.test.ts`, the 11 other tests; `git diff origin/main -- tests/scenarios/audit.test.ts` | green; the diff only adds lines at the end of the file |
| 3 | nine mutants, each alone, with `tests/scenarios/audit.test.ts`; the unchanged copy is green | each one ends and fails a test, see below |
| 4 | `node --test tests/surface/changelog-fragments.test.ts`; the texts by reading | green; the reviewer checks the texts |

| Mutant or loosened guard | Acceptance 1 of this card | `T0-AUDIT-LOST-RECORDS acceptance 2` |
|---|---|---|
| the audits started together | fails | passes |
| the clock in place of the lock after a wait | fails | passes |
| a lock always counts as one that stayed | fails | fails |
| a lock never counts as one that stayed (ended after 10 rounds, else it has no end) | passes | fails |
| a wait of 4 s | passes | fails |
| an error kept until each goal had its audit | fails | passes |
| the reports in the reverse order | fails | fails |
| guard `held \|\| !locked()` loosened to `true` | fails | fails |
| guard `held \|\| !locked()` reduced to `!locked()` | passes | fails |
