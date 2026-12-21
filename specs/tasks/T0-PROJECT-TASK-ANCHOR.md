---
id: T0-PROJECT-TASK-ANCHOR
title: "`aidlc cards project` drafts `plan_ref` with the anchor of the task-split heading, so the context pack holds the plan's task table (issue 1370)"
status: merged
branch: T0-PROJECT-TASK-ANCHOR
worktree: D:\wt\AIDLC\T0-PROJECT-TASK-ANCHOR
allow_paths:
  - src/cli/main.ts
  - tests/surface/cli-cwd-paths.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PROJECT-TASK-ANCHOR.md
  - specs/tasks/T0-PROJECT-TASK-ANCHOR.md
dod_command: npm run typecheck && node --test tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc cards project` drafts a card, in preview or with `--write`, the CLI shall write its `plan_ref` as the plan path of the existing path and `-C` rules, followed by `#7-task-split-dependencies-and-parallel-windows`.
  - R2. WHEN `loadContextPack` reads a card that `aidlc cards project` drafted from the installed plan template, the pack shall hold the card's task row, no later `##` section, and no `missingSources` entry for the `plan_ref`.
  - R3. `docs/OPERATIONS.md` shall describe (a) the projected anchor in preview and with `--write`; (b) resolution to the task-split section, excluding subsequent sections; (c) unchanged historical `#7` references yielding empty plan sections and entries in `missingSources`.
  - R4. `changelog.d/T0-PROJECT-TASK-ANCHOR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/cli-cwd-paths.test.ts` test `T0-PROJECT-TASK-ANCHOR acceptance 1` passes. It projects `templates/plans/_TEMPLATE.md` as `plans/p.md`, in preview without `-C` and with `--write` under `-C`. Each `T1-EXAMPLE-IMPL` draft parses, and its pack holds the row, no `## Risks` line and no `missingSources` entry for its `plan_ref`. RED on the base at the row match. [R1] [R2] [dod arm 2]
  - 2. The five `plan_ref` tests of `cli-cwd-paths.test.ts` pass with the new anchor in their seven expectations, path parts unchanged. The four that run on Windows are RED on the base. Every other test of the file passes unchanged. [R1] [dod arm 2]
  - 3. Replaced code, reviewer-verified against the diff: the `#7` anchor in `src/cli/main.ts` and the seven `#7` expectations and one comment of `cli-cwd-paths.test.ts` are replaced. The path and `-C` rules, `src/loop/context-pack.ts`, `src/artifacts/plan.ts`, `templates/plans/_TEMPLATE.md` and every other card are unchanged. [R1] [R2]
  - 4. Reviewer-verified against the diff: `docs/OPERATIONS.md` gains one paragraph and one blank line after the paragraph that starts `Plan references (card T0-PLAN-REF-VALIDATE`. The paragraph meets R3. No other line changes. [R3]
  - 5. Reviewer-verified against the diff: the fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2]
  - 7. The typecheck is clean, `check:tree` included. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: [T0-CARD-SINGLE-DOD]
budget: 45
tdd: true
diagnosis:
  root_cause: "`aidlc cards project` (`src/cli/main.ts:1180`) appends `#7`. The context pack matches an anchor exactly against each heading slug (`src/loop/context-pack.ts:174-175`), and the task-split slug is `7-task-split-dependencies-and-parallel-windows`. So the plan section is empty and the reference is in `missingSources`."
  same_class: "`src/cli/main.ts:1180` is the only `renderCard` call and the only `plan_ref` writer in `src/`. On 4e2bb11d, 25 stored cards end in `#7` and 26 in the full anchor."
sweep: "99 test files that name `docs/OPERATIONS.md`, `cards project`, `loadContextPack` or `cli-cwd-paths`, plus `plan.test.ts` and `changelog-fragments.test.ts`: 2865 pass, 28 skipped, 0 fail with the change (sweep-run.txt)."
forbid: [network, credentials]
non_goals:
  - "historical cards: the 25 cards whose `plan_ref` ends in `#7` are not edited"
  - "anchor matching of the context reader: unchanged; no alias, prefix or numeric match of `#7`"
  - "the plan parser and template: unchanged; where the reader and the parser select different task-split headings, such as a copy in fenced code, the reader's rule stands"
  - "the README command of issue 1308: T0-PLAN-PROJECT-GUIDANCE owns it"
hygiene: "Prototype: 41 changed lines outside the card file by `git diff --numstat` (main.ts 2, cli-cwd-paths.test.ts 36, OPERATIONS.md 2, fragment 1). Budget 45 is 110% of 41."
doc_sync: "docs/OPERATIONS.md, as acceptance 4 states (new line 128 on 4e2bb11d). docs/ARCHITECTURE.md, README.md and the skill files name no projected anchor."
---

# T0-PROJECT-TASK-ANCHOR

Issue: 1370

## Deliverable
A card that `aidlc cards project` drafts, in preview or with `--write`, has a `plan_ref` whose anchor resolves to the plan's task-split heading. Its context pack holds the task table.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, section `#1370`, READY, order 3 of A18. This card owns the first `src/cli/main.ts` edit for projection; A19 #1378 and #1383 follow it in that file. `docs/OPERATIONS.md` is shared with other cards: the lane syncs the base before it ships.

## Design
`parsePlanCards` drafts rows only from the heading `7. Task split (dependencies and parallel windows)`, in any letter case. The reader's slug of that heading is always `7-task-split-dependencies-and-parallel-windows`, so a literal anchor suffices.

## RED
On the base, with the prototype test file, five tests fail at their assertions (red.txt). The verbatim `not ok` line and first error line of each, trailing spaces removed:

```
    not ok 13 - plan_ref is the same with and without -C [R7]
        from inside the repository:
    not ok 14 - plan_ref is the same with and without -C: an 8.3 short name [R7]
        C:\Users\Admin\AppData\Local\Temp\AIAF64~1\ALONGR~1:
    not ok 18 - plan_ref is canonical when the plan is given through a link [R7]
        --plan <link>/plans/p.md:
    not ok 19 - plan_ref without -C is the one main drafts, and with -C both sides are canonical [R7] [R9]

    not ok 24 - T0-PROJECT-TASK-ANCHOR acceptance 1: a previewed and a written draft read the task table of the installed plan heading
        The input did not match the regular expression /^\| T1-EXAMPLE-IMPL \| MUST \| <one-line output> \|/m. Input:
```

The first error line of test 19 is blank: its message is the CLI stdout, which starts with a line feed. The test `a plan file that is a link` skips on a Windows host without the link privilege; the Linux CI job runs it.

## Mutants
Each is applied alone (mutants.txt). "Path tests" are the four `plan_ref` tests that run on Windows.

| Id | Change | Fails |
|---|---|---|
| M1 | the anchor is `#7` | path tests; acceptance 1 at the row |
| M2 | the anchor is `#7-task-split` | path tests; acceptance 1 at the row |
| M3 | the anchor is the heading text, not its slug | path tests; acceptance 1 at the row |
| M4 | no anchor | path tests; acceptance 1 at `## Risks` |
| M5 | the anchor is `#order-of-work` | path tests; acceptance 1 at the row |
| M6 | only the preview gets the full anchor | acceptance 1, written draft |
| M7 | only `--write` gets the full anchor | path tests; acceptance 1, preview draft |
| M8 | the reader lists a resolved `plan_ref` in `missingSources` | acceptance 1 at `missingSources` |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1370/`, on 4e2bb11d plus the T0-CARD-DOD-ROUNDTRIP and T0-CARD-SINGLE-DOD prototypes.
