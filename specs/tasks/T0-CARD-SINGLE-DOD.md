---
id: T0-CARD-SINGLE-DOD
title: "`renderCard` and both card templates state the DoD once, in the front matter, and end the body after the Deliverable (issue 1368)"
status: todo
branch: T0-CARD-SINGLE-DOD
worktree: D:\wt\AIDLC\T0-CARD-SINGLE-DOD
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - changelog.d/T0-CARD-SINGLE-DOD.md
  - specs/tasks/T0-CARD-SINGLE-DOD.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/card-render-lists.test.ts tests/surface/templates.test.ts tests/surface/edge-scope.test.ts tests/surface/budget-doc.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `renderCard` shall write a card whose body holds only the `# <id>` heading and the Deliverable section, so the command, the exit code and any supplied `dod_assert` appear once, in the front matter.
  - R2. `specs/tasks/_TEMPLATE.md` and `templates/cards/_TEMPLATE.md` shall each end after the Deliverable section, with the DoD stated only in the front matter.
  - R3. WHEN a card body also holds the Acceptance section that `renderCard` wrote before this card, `parseCardText` shall return the findings and contract digests it returns for the card without that section.
  - R4. `changelog.d/T0-CARD-SINGLE-DOD.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card.test.ts` test `renderCard output re-parses with zero blocking findings; T0-CARD-SINGLE-DOD acceptance 1` passes. The rendered text holds the distinctive command and assertion once each. The parsed card has both, `dod_exit` 0, and a body equal to the heading and Deliverable. RED on the base at its first new deep-equal. [R1] [dod arm 2]
  - 2. The same test appends the old Acceptance section to the rendered card. The findings and `contractDigests` of both parses are deep-equal. This holds on the base too; mutant M5 fails it. [R3] [dod arm 2]
  - 3. The `card.test.ts` test `T0-CARD-SINGLE-DOD acceptance 2` passes. Each template, its id made real, parses with `dod_exit` 0 and a body that ends after its Deliverable. RED on the base at its deep-equal for `specs/tasks/_TEMPLATE.md`. [R2] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed, the template line tests of `templates.test.ts`, `edge-scope.test.ts`, `budget-doc.test.ts` and `card.test.ts` included. [R1] [R2] [dod arm 2]
  - 5. Replaced code, reviewer-verified against the diff. The Acceptance section of the `renderCard` body and its default text `the command exits 0 and its assertions hold` are removed. The Acceptance section of both templates is removed. Both templates' front matter is unchanged. `parseCardText`, the DoD runner and every card under `specs/tasks/` and `specs/archive/` other than this one are unchanged. [R1] [R2] [R3]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3]
  - 7. Reviewer-verified against the diff: the fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: [T0-CARD-DOD-ROUNDTRIP]
budget: 42
tdd: true
diagnosis:
  root_cause: "`renderCard` (`src/artifacts/card.ts:438`) and both card templates write the DoD command and assertion a second time, in a body section that no program reads. Authors edit one copy, so the copies drift: 10 of 831 cards differ at 6caeb21e (issue 1368)."
  same_class: "`aidlc cards project` (`src/cli/main.ts:1180`) writes cards only through `renderCard`. No other writer in `src/` copies a front-matter field into a card body."
sweep: "On 5f66e481 with the T0-CARD-DOD-ROUNDTRIP prototype: no code in `src/` reads the body Acceptance section (grep `## Acceptance`, `Expected exit code`, `powershell`). 33 test files pass with the change: the 32 that call `renderCard`, read a card template or run `initProject`, and `cli-cwd-paths.test.ts`. Result: 989 pass, 10 skipped, 0 fail (sweep-run.txt). `sweep-files.txt` also lists `changelog-fragments.test.ts`, which needs this card file and runs in the DoD."
forbid: [network, credentials]
non_goals:
  - "historical cards: not edited; their body Acceptance sections stay and parse as before (R3)"
  - "the card reader, the validation rules and DoD execution: unchanged; no finding is added for a body that repeats the DoD"
  - "the 10 cards whose body command differs from `dod_command`: not corrected"
  - "the `dod_command` writer of T0-CARD-DOD-ROUNDTRIP: unchanged"
  - "the template comments and examples: unchanged, the repository DoD note of `specs/tasks/_TEMPLATE.md` included; T0-CARD-COMPACT-EXAMPLE (issue 1382) changes the examples"
hygiene: "Prototype on 5f66e481 plus the T0-CARD-DOD-ROUNDTRIP prototype: 38 changed lines outside the card file by `git diff --numstat` (card.ts 3, card.test.ts 20, each template 7, fragment 1). Budget 42 is 110% of 38."
doc_sync: "None. No passage of `docs/`, `README.md`, `CLAUDE.md`, `templates/CLAUDE.aidlc.md` or an agent or skill file describes the body Acceptance section (grep `Acceptance (DoD`, `Expected exit code`, `renderCard`). docs/OPERATIONS.md and docs/ARCHITECTURE.md are not changed."
---

# T0-CARD-SINGLE-DOD

Issue: 1368

## Deliverable
A card that `renderCard` writes, and each card template, states the DoD once: `dod_command`, `dod_exit` and any `dod_assert` in the front matter. The body ends after the Deliverable section.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, section `#1368`, READY, order 2 of A18. T0-CARD-DOD-ROUNDTRIP (issue 1369) changes the front-matter writer of `renderCard` and runs first, so this card depends on it. T0-CARD-COMPACT-EXAMPLE (issue 1382) changes both templates after this card.

## Design
The `renderCard` body and both templates lose the Acceptance section; the front matter already holds every DoD field. No program reads the body section. The contract digests read front-matter fields only (`src/core/contract.ts`). The findings of `parseCardText` read the front matter, apart from the token check on the whole text. So a historical card keeps its digests and findings, and no card is edited.

`templates/cards/_TEMPLATE.md` is installed as `<cardsDir>/_TEMPLATE.md`, which is `specs/tasks/_TEMPLATE.md` in this repository. No copy of it lies under `templates/claude/**` or `.claude/**`. `tests/surface/mirror.test.ts` lists `specs/tasks/_TEMPLATE.md` as an exception, and no test on main pins the bytes of either template; acceptance 2 pins their body. The other tests that read template lines are `templates.test.ts`, `edge-scope.test.ts`, `budget-doc.test.ts`, `check-tree.test.ts` and `card.test.ts`. All read front-matter lines, which this card does not change.

## Test cases
| Test | Input | Expected |
|---|---|---|
| acceptance 1 | `renderCard` with command `node --test --test-name-pattern=q7dod tests/new.test.ts` and assertion `q7assert holds` | each once in the text; body `\n# T2-NEW\n\n## Deliverable\nThe new module.\n` |
| acceptance 1, legacy | the rendered text plus the old Acceptance section, as main writes it | findings and contract digests deep-equal |
| acceptance 2 | both templates, id `T0-EXAMPLE` | `dod_exit` 0; body ends after `(The single deliverable, matching this card's section of the plan.)` |

## RED
On the base, with the prototype test file, two tests fail at their assertions (red.txt). The verbatim `not ok` line and first error line of each:

```
not ok 19 - renderCard output re-parses with zero blocking findings; T0-CARD-SINGLE-DOD acceptance 1: the DoD is stated once, and a legacy body changes no finding or digest
    Expected values to be strictly deep-equal:
not ok 20 - T0-CARD-SINGLE-DOD acceptance 2: both card templates state the DoD in front matter only, and the body ends after the Deliverable
    specs/tasks/_TEMPLATE.md
```

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | the body keeps the command fence | acceptance 1 |
| M2 | the body keeps the Assertion line | acceptance 1 |
| M3 | the body drops the Deliverable section | acceptance 1 |
| M4 | the front matter drops a supplied `dod_assert` | acceptance 1 |
| M5 | `parseCardText` warns on a body that repeats the DoD fence | acceptance 1, at the legacy deep-equal |
| M6 | `specs/tasks/_TEMPLATE.md` keeps its Acceptance section | acceptance 2 |
| M7 | `templates/cards/_TEMPLATE.md` keeps its Acceptance section | acceptance 2 |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 38 lines outside this file, which leaves 61 for run records and R3 repairs. A18 forecasts 66 to 87 lines for the whole PR. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
In `_local/orch-2026-12-19/issue-1368/`, on 5f66e481 plus the T0-CARD-DOD-ROUNDTRIP prototype: `red.txt` (`red-full.txt`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `sweep-run.txt` (`sweep-files.txt`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary

### What
A card that `renderCard` writes, and both card templates, state the DoD once, in the front matter. The card body now ends after the Deliverable section.

### Why / Intent
The body repeated the DoD command and assertion in a section that no program reads, so the two copies drifted (issue 1368). Correcting the 10 drifted historical cards was not taken: it changes no behaviour.

### How / Behaviour
`renderCard` in `src/artifacts/card.ts` builds the body from the id heading and the Deliverable only. Both templates lose their Acceptance section; their front matter is unchanged.

### System impact
New cards are shorter. Historical cards keep their body section and parse to the same findings and contract digests.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: no process, file or resource changes.
Concurrency and locking: Not applicable: no lock is taken or changed.

### Security
No trust boundary changes.
Permissions and trust boundaries: Not applicable: no new path to run or reach.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`card.test.ts` asserts that a rendered card holds the command and assertion once, and that both templates end after the Deliverable.
Failure cases: a legacy body with the old Acceptance section gives the same findings and contract digests as the body without it.
Evidence and verification limits: the DoD passed on Windows 11, Node 22; CI runs the full suite and the build.

### Risk
Low: the removed text was read by no program.
Failure and detection: a reader of the removed section fails `card.test.ts`.
Rollback and state recovery: revert the commit; no state is left behind.

### Ownership
Card T0-CARD-SINGLE-DOD, goal g-20261221075113-1e81fd, issue 1368.

### Docs
`changelog.d/T0-CARD-SINGLE-DOD.md`. No passage of `docs/` describes the removed section.

## Attempt evidence
RED: commit c3df6db4, `card.test.ts` acceptance 1 fails at line 290, acceptance 2 at line 301 (`specs/tasks/_TEMPLATE.md`). GREEN: the drafter prototype, its code comment without the card id.
Mutants M1 to M7, each alone: each fails the test the Mutants table names; M5 fails at the legacy deep-equal (line 293).
Guard sweep: the change adds no guard; it removes a body section and its `??` default.
DoD: exit 0; typecheck and `check:tree` 481 pass, the DoD test files 185 pass, 0 fail.

| Item | Proof | Result |
|---|---|---|
| 1 | `card.test.ts` `T0-CARD-SINGLE-DOD acceptance 1` | pass |
| 2 | same test, legacy deep-equal; mutant M5 | pass |
| 3 | `card.test.ts` `T0-CARD-SINGLE-DOD acceptance 2` | pass |
| 4 | DoD, all files | pass |
| 5 | `git diff origin/main` | reviewer |
| 6 | mutants M1 to M7 | pass |
| 7 | `changelog-fragments.test.ts`; fragment | pass, reviewer |
| 8 | `npm run typecheck` | pass |
