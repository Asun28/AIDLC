---
id: T0-PROJECT-TASK-ANCHOR
title: "`aidlc cards project` drafts `plan_ref` with the anchor of the task-split heading, so the context pack holds the plan's task table (issue 1370)"
status: todo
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

## Attempt evidence
RED: commit 8dbb7e51, `node --test tests/surface/cli-cwd-paths.test.ts`, exit 1, pass 18, fail 5, skipped 3: the five `not ok` lines and first error lines of the RED section, verbatim, except the 8.3 short name `AI5678~1`.

| Item | Proof | Result |
|---|---|---|
| 1 | cli-cwd-paths.test.ts, `T0-PROJECT-TASK-ANCHOR acceptance 1` | pass |
| 2 | Same file, the five `plan_ref` tests; one skips on Windows without the link privilege | pass |
| 3 | Reviewer check against the diff | for R3 |
| 4 | Reviewer check against the diff | for R3 |
| 5 | changelog-fragments.test.ts; reviewer check of the fragment | pass |
| 6 | Mutants M1 to M8, each applied alone, fail the tests the Mutants table names | pass |
| 7 | dod_command: typecheck with `check:tree` (481 pass), then the DoD tests (27 pass, 3 skipped, 0 fail) | pass, DoD receipt |

Guard sweep: the change adds no guard; it replaces one string literal, and mutants M1 to M7 loosen it.

## PR summary
### What
`aidlc cards project` now drafts `plan_ref` as `plans/p.md#7-task-split-dependencies-and-parallel-windows`, not `plans/p.md#7`. The context pack of a projected card then holds the plan's task table.
### Why / Intent
Issue 1370: the context pack matches an anchor exactly against heading slugs, so `#7` matched no heading. The pack had an empty plan section and listed the reference as missing. An alias or prefix match in the reader was not taken, because it changes the meaning of every stored anchor.
### How / Behaviour
The projection in `src/cli/main.ts` appends the slug of the task-split heading, the only heading the plan parser drafts rows from. Path and `-C` rules are unchanged.
### System impact
New drafts carry the new anchor; stored cards are not rewritten.
CLI/API/state compatibility: no command, option or exit code changes. A stored card with `#7` still gets an empty plan section and a `missingSources` entry.
Performance and resource lifetime: Not applicable: one string literal changes.
Concurrency and locking: Not applicable: no lock or shared state changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: the anchor is a constant.
Secrets and personal data: Not applicable: the draft holds a plan path and an anchor.
Dependency changes: Not applicable: no package changes.
### Tests and review
A new test projects the installed plan template in preview and with `--write`, parses each draft and reads its context pack. Seven `plan_ref` expectations take the new anchor.
Failure cases: eight mutants, among them `#7`, a slug prefix, no anchor and a preview-only or write-only anchor, each fail a named test.
Evidence and verification limits: the DoD ran on Windows; one link test skips there and CI on Linux runs it.
### Risk
Low: one literal changes, and the reader is unchanged.
Failure and detection: a wrong anchor gives an empty plan section and a `missingSources` entry in the context pack.
Rollback and state recovery: revert the commit; drafts written in the meantime keep the full anchor, which resolves.
### Ownership
Card T0-PROJECT-TASK-ANCHOR, goal g-20261221093826-9021f9, issue 1370.
### Docs
`docs/OPERATIONS.md` (one paragraph after Plan references) and `changelog.d/T0-PROJECT-TASK-ANCHOR.md`.
