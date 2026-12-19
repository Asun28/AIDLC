---
id: T0-CARD-CONTEXT-MINIMUM
title: "`aidlc cards validate` blocks an active card whose smallest context pack is over the 8192-byte default budget (issue 1198)"
status: todo
branch: T0-CARD-CONTEXT-MINIMUM
worktree: D:\wt\AIDLC\T0-CARD-CONTEXT-MINIMUM
allow_paths:
  - src/artifacts/card.ts
  - src/loop/context-pack.ts
  - tests/surface/card-plan-ref.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-CONTEXT-MINIMUM.md
  - specs/tasks/T0-CARD-CONTEXT-MINIMUM.md
dod_command: npm run typecheck && node --test tests/surface/card-plan-ref.test.ts tests/core/context-pack.test.ts tests/scenarios/context-pack.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/surface/card-plan-ref.test.ts`, test `T0-CARD-CONTEXT-MINIMUM acceptance 1`. `validateRegistry` blocks a card outside the archive whose smallest context pack is over 8192 UTF-8 bytes of JSON. Rows: the issue card (8609); 8192 and 8193 bytes from ASCII, `界` and `"`; 8193 with a non-goal. RED on 934907fb. [dod arm 2]
  - 2. Same test. The message is `the context pack of <id> takes at least <bytes> bytes, over the limit of 8192; move case detail from acceptance and non_goals into a Test cases section of the card body`. A merged or superseded card warns; an archived card has none. [dod arm 2]
  - 3. Same file, test `T0-CARD-CONTEXT-MINIMUM acceptance 2`. A card at the limit packs to exactly 8192 bytes. `contextPack` still throws for an empty plan section, a missing source or budget 8191. [dod arm 2]
  - 4. Reviewer-verified against the diff. `mandatoryContextPack(card)` in card.ts holds acceptance, allow_paths, non_goals and planRef, empty source fields and `truncated: { lessons: 0, plan: true }`. `contextPack` builds on it and on `CONTEXT_PACK_BUDGET`. The existing context-pack tests pass unchanged. [dod arm 2]
  - 5. Attempt evidence. `cards validate --worktree` exits 0, and each `[CARD-CONTEXT-SIZE]` finding is a warning. Item 1 fails for each mutant alone: the comparison, the byte measure, a mandatory field, the bound's `truncated`, a severity, the archive skip.
  - 6. Reviewer-verified against the diff. The Context size paragraph of docs/OPERATIONS.md states (a) who reports the finding; (b) what the smallest pack holds; (c) block versus warning; (d) the remedy; (e) that a passing card can still fail at dispatch. The changelog fragment is one line that states the deliverable. [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included, so public-surface.txt lists both new names. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`validateRegistry` (src/artifacts/card.ts:296 on 934907fb) never measures the pack; only `contextPack` (context-pack.ts:103) refuses it, at dispatch (controller.ts:503)."
  same_class: "`git grep -n -e 8192 -e tokenBudget -- src`: only context-pack.ts:88-97."
sweep: "`validateRegistry` callers: cli/main.ts:465 (doctor), :1109 (cards validate), controller.ts:389 (project-cards). The layer rule forbids artifacts importing loop, so the helper lives in card.ts."
forbid: [network, credentials]
non_goals:
  - "a custom or configured budget in validate; `contextPack` keeps its budget parameter and its error"
  - "reading plan files, lessons or sources in validate"
  - "changing card text or pack fields, or the trimming of issue 1199"
hygiene: "Prototype on 934907fb: 43 lines; RED, DoD, 14 of 14 mutants and the registry run in _local/orch-2026-12-19/issue-1198/. Lessons: T0-ADOPT-MERGE-STOPPED-GOAL, T0-CARD-SIZE-PATHS."
doc_sync: "docs/OPERATIONS.md gains a paragraph after :114; :144 stays."
---

# T0-CARD-CONTEXT-MINIMUM

Issue: 1198

## Deliverable
`aidlc cards validate` blocks an active card whose context pack cannot fit the default budget, at registration, not at dispatch.

## Shared hunks
Issue 1199 changes `contextPack` after this card. This card changes three lines of src/loop/context-pack.ts: the import (:6), the signature (:88) and `const pack` (:96). It leaves tests/core/context-pack.test.ts as it is.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`; this card counts its whole PR. The prototype has 43 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 56 lines; recent card PRs wrote 38 to 73. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-plan-ref.test.ts tests/core/context-pack.test.ts tests/scenarios/context-pack.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 7 pass.

## PR summary
### What
`aidlc cards validate` blocks an active card whose smallest context pack is over 8192 bytes. A merged or superseded card gets a warning.
### Why / Intent
Issue 1198: such a card passed validation and failed only at dispatch. A configured budget in validate was not taken: dispatch uses the default.
### How / Behaviour
`mandatoryContextPack` in `card.ts` builds the smallest pack. `validateRegistry` measures its JSON in UTF-8 bytes. `contextPack` builds on the same fields and constant.
CLI/API/state compatibility: new finding `[CARD-CONTEXT-SIZE]`; doctor and `project-cards` count it as blocking. No stored record changes.
Performance and resource lifetime: one JSON measure per card; no file, process or network.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path. Untrusted input: card text, measured only. Secrets and personal data: the message holds the card id and a size. Dependency changes: none.
### Tests and review
Two tests in `card-plan-ref.test.ts` check 8192 and 8193 bytes from ASCII, a CJK character and an escaped quote, the severities and the archive. Failure cases: the pack still throws for an empty plan, a missing source and budget 8191.
Evidence and verification limits: the DoD passed on Windows; CI runs the full suite. R3 reviews the candidate.
### Risk
Low: the validation blocks only active cards, and none on main exceeds the limit.
Failure and detection: a wrong block shows as `[CARD-CONTEXT-SIZE]` in `cards validate` and doctor.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CARD-CONTEXT-MINIMUM, issue 1198.
### Docs
The Context size paragraph of `docs/OPERATIONS.md` and a changelog fragment.

## Attempt evidence
RED on 308e9c41: acceptance 1 finds no `[CARD-CONTEXT-SIZE]` for the issue card (`_local/lanes/T0-CARD-CONTEXT-MINIMUM/red.txt`).

| Item | Proof | Result |
|---|---|---|
| 1, 2 | card-plan-ref.test.ts, `T0-CARD-CONTEXT-MINIMUM acceptance 1` | pass |
| 3 | card-plan-ref.test.ts, `T0-CARD-CONTEXT-MINIMUM acceptance 2` | pass |
| 4, 6 | diff; context-pack tests unchanged and green | for R3 |
| 5 | `cards validate --worktree` exit 0, 941 cards, 0 blocking, 8 size warnings; M1-M12 and M14 each fail item 1, M13 fails item 3 (`mutants.txt`) | pass |
| 7 | `npm run typecheck` exit 0, `check:tree` 470 of 470 | pass |

Guard sweep: `>` as `>=` (M1), UTF-16 length (M2), escapes uncounted (M3), each mandatory field dropped (M4-M7), `plan: false` (M8), three severity forms (M9-M11), budget 8191 (M12), check on archived cards (M14); each fails item 1.
