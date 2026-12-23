---
id: T0-ORCH-CLAIM-CONFLICT
title: "A `disjoint` refusal of `aidlc orch claim` names the first member and running card that conflict and the rule they fail (issue 1494)"
status: todo
branch: T0-ORCH-CLAIM-CONFLICT
worktree: D:\wt\AIDLC\T0-ORCH-CLAIM-CONFLICT
allow_paths:
  - src/core/arc.ts
  - src/core/orch.ts
  - src/core/path-match.ts
  - src/cli/main.ts
  - tests/core/glob-prefix-overlap.test.ts
  - tests/core/orch-groups.test.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T0-ORCH-CLAIM-CONFLICT.md
  - specs/tasks/T0-ORCH-CLAIM-CONFLICT.md
dod_command: npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/glob-prefix-overlap.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the `disjoint` check of `aidlc orch claim` fails, THEN the command shall exit 1 with `aidlc: disjoint: <member> and <running card>: <rule>` for the first member that conflicts and the first running card it conflicts with.
  - R2. The rule shall be the first that fails of `allow_paths "<a>" and "<b>" overlap`, `both name the resource "<r>"` and, for two nonempty lists, `neither parallelizable_with list names the other card`, with each value written by `quotedText` of `src/core/quoted-text.ts`.
  - R3. Every admission decision, the `ready` refusal, the ledger file after a refusal and the reasons of `aidlc orch` shall stay as they are.
  - R4. `changelog.d/T0-ORCH-CLAIM-CONFLICT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/core/orch-groups.test.ts :: `T0-ORCH-CLAIM-CONFLICT acceptance 1` (each rule, a pair that fails two rules, letter case, one-sided and empty lists, cut and escaped values, two running cards that conflict, the first and second member of a group) [R1] [R2] [R3] [dod arm 2]
  - 2. tests/surface/orch-cli.test.ts :: `claim T1-E refuses disjoint: ...` and `claim T1-F refuses disjoint: ...` (exit 1, the text of R1, the ledger file byte-equal) [R1] [R3] [dod arm 2]
  - 3. Row A4 of `orch-groups.test.ts` and acceptance 3 of `glob-prefix-overlap.test.ts` expect the new detail; the other tests of the three files pass unchanged. [R1] [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant alone fails a test of the DoD: the bare word; resources before paths; lists before resources; no path rule; exact letter case; no list rule; a one-sided list refused; a raw path; a raw resource; running cards before members; the last running card; only the first member. [R1] [R2] [R3]
  - 5. reviewer-verified against the diff: one function of `path-match.ts` holds the three rules, and `resourcesDisjoint` of `arc.ts` calls it; the text of R4. [R3] [R4]
depends_on: [T0-CI-STOP-RED-CHECKS]
budget: 65
tdd: true
sweep: "`git grep -nE 'resourcesDisjoint|admitClaim|disjoint' -- src tests .claude templates` on 228dbb7e: arc.ts and orch.ts hold the callers, main.ts prints the refusal, no skill file reads its text."
forbid:
  - network
  - "a change to which claims are admitted"
non_goals:
  - "every conflict of an item: only the first is named"
  - "the `not resourcesDisjoint with <card>` reasons of `aidlc orch`"
  - "the text of this change in `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`: T0-REVIEW-FIXES-DOCS adds it"
doc_sync: none
---

# T0-ORCH-CLAIM-CONFLICT

Issue: 1494

## Docs
`T0-REVIEW-FIXES-DOCS` records this change in `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` after this card has merged, so that this card can run beside a card that changes those files.

## Deliverable
A refused claim says why: `aidlc: disjoint: T1-E and T1-B: allow_paths "src/t1-b.ts" and "src/t1-b.ts" overlap`.

## RED
On the base, acceptance 1, both rows of acceptance 2 and both tests of acceptance 3 fail on the expected text.

## Attempt evidence
RED `e5bf20bd`: on the base sources the five tests of items 1 to 3 fail on the missing detail text, not on a load error.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ORCH-CLAIM-CONFLICT acceptance 1` in `tests/core/orch-groups.test.ts` | pass |
| 2 | `claim T1-E refuses disjoint: ...` and `claim T1-F refuses disjoint: ...` in `tests/surface/orch-cli.test.ts` | pass |
| 3 | row A4 in `orch-groups.test.ts`, acceptance 3 in `glob-prefix-overlap.test.ts`, and the other tests of the three files | pass |
| 4 | the mutant list below, each mutant alone on a copy of the candidate; the unchanged copy passes | 18 of 18 fail a test |
| 5 | reviewer: `resourceConflict` in `src/core/path-match.ts`, its call in `resourcesDisjoint` of `src/core/arc.ts`, `changelog.d/T0-ORCH-CLAIM-CONFLICT.md` | for R3 |

Mutants that fail `T0-ORCH-CLAIM-CONFLICT acceptance 1`: resources before paths; lists before resources; no path rule; no resource rule; exact letter case; no list rule; a one-sided list refused; the list of the member not read; the list of the running card not read; an empty list of the member read as a list; an empty list of the running card read as a list; a raw path; a raw resource; running cards before members; the last running card; only the first member.
Mutants that fail a `claim` test of `orch-cli.test.ts`: the bare word (T1-E and T1-F); a detail on the `ready` refusal (T1-D and T1-H).
