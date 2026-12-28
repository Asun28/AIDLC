---
id: T0-APPROVAL-NEEDS-GOAL
title: "`production-gate` admits no approval in a repository without a goal (issue 1555)"
status: merged
branch: T0-APPROVAL-NEEDS-GOAL
worktree: D:\wt\AIDLC\T0-APPROVAL-NEEDS-GOAL
allow_paths:
  - src/hooks/index.ts
  - src/hooks/entry.ts
  - tests/surface/hooks.test.ts
  - tests/scenarios/prod-gate-generation.test.ts
  - tests/surface/command-lines.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-APPROVAL-NEEDS-GOAL.md
  - specs/tasks/T0-APPROVAL-NEEDS-GOAL.md
dod_command: npm run typecheck && node --test tests/surface/hooks.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/hook-lazy.test.ts tests/surface/command-lines.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `production-gate` reads a non-empty approval reference for a command and the state directory has no `goals/` directory, it shall refuse the command with the text it gives for a reference that no record matches.
  - R2. Every other decision and each refusal text of `production-gate` shall stay as on main, also which commands it reads as production commands. In the hook dispatch `production-gate` decides first in each of the two passes, as on main. So in the pass that reads the command as production, the refusal of R1 stands where main gives the denial of a later guard or the config denial of the gate. A command that only the second pass reads as production keeps each denial that main gives in its first pass.
  - R3. `docs/OPERATIONS.md` (the row of `production-gate`, and the paragraph of the two passes), the header of `src/hooks/entry.ts` and `changelog.d/T0-APPROVAL-NEEDS-GOAL.md` shall state the change. The row and the changelog entry shall also say what a repository without a goal does instead.
acceptance:
  - "1. tests/surface/hooks.test.ts :: `T0-APPROVAL-NEEDS-GOAL acceptance 1`: with `RELEASE_APPROVAL=rel-1` and no goal, the gate exits 2 with the text that names `rel-1` and `aidlc authorize production`. [R1] [dod arm 2]"
  - "2. tests/scenarios/prod-gate-generation.test.ts: the two assertions that expected the exception now expect the refusal. No other line of an assertion changes. [R1] [R2] [dod arm 2]"
  - "3. tests/scenarios/prod-gate-generation.test.ts :: `T0-APPROVAL-NEEDS-GOAL acceptance 3`: the two passes of the dispatch under a frozen path and under a config that cannot be used, and a command that two guards read in the second pass alone. Reviewer-verified against the diff: in `src/`, only the line of the exception goes and the header comment of `entry.ts` changes. [R2] [dod arm 2]"
  - "4. tests/surface/command-lines.test.ts :: `T1-SWEEP2-FLAGS acceptance 5` holds the new row of docs/OPERATIONS.md, with its name changed to match. tests/surface/hooks.test.ts :: `T0-HOOK-CLASSIFIER-3 acceptance 5` holds the paragraph of the two passes. [R3] [dod arm 2]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R3. [R3] [dod arm 2]"
depends_on: []
budget: 60
tdd: true
sweep: "The exception is one line of `productionGate` in src/hooks/index.ts. Without it three tests fail: one in tests/surface/hooks.test.ts and two in tests/scenarios/prod-gate-generation.test.ts. Two tests hold sentences of docs/OPERATIONS.md word for word: one in tests/surface/command-lines.test.ts (the row) and one in tests/surface/hooks.test.ts (the paragraph of the two passes). These five change with the exception. `git grep -n 'no goal records'` also finds CHANGELOG.md, specs/dead-code-sweep-2.md and two closed cards, which record earlier states and stay."
forbid:
  - "a change of `DEFAULT_HOOK_CONFIG` or of a production pattern"
  - "a configuration key that brings the exception back (option B of the issue)"
non_goals:
  - "the value of `candidateDigest`, the environment and the operations of an authorization, which the gate reads as on main"
doc_sync: "docs/OPERATIONS.md (R3)."
---

# T0-APPROVAL-NEEDS-GOAL

## Deliverable
A production command needs a recorded authorization in every repository. Until now each non-empty value of the approval variable passed where the state directory has no `goals/` directory, and `aidlc init` leaves a repository in that state.

## Decisions
- Option A of the issue: the exception goes, with no key to bring it back. The author of the issue and Codex (2026-12-28) advise it.
- The tests that pinned the exception change, because the behaviour that they state is the fault of the issue. They become refusals and none is deleted.
- A repository that deploys with a plain approval has to open a goal and record `aidlc authorize production` on it. The changelog entry says so for the upgrade.

## RED
On the base, acceptance 1, the two changed assertions of acceptance 2 and acceptance 3 fail, because the gate exits 0.

## PR text
`Closes #1555`.
