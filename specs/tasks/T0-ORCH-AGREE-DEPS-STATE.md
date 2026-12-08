---
id: T0-ORCH-AGREE-DEPS-STATE
title: "T0-ORCH-AGREE-DEPS-STATE: the orch agree prompt lists each depends_on card of the members with its card registry status"
status: merged
branch: T0-ORCH-AGREE-DEPS-STATE
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ORCH-AGREE-DEPS-STATE.md
  - specs/tasks/T0-ORCH-AGREE-DEPS-STATE.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a member of the claimed item has `depends_on` entries, the `aidlc orch agree` prompt shall state, directly after its question, that claim admission checked dependency readiness and that readiness is not part of the question.
  - R2. WHEN R1 applies, the prompt shall then hold one line `<member> depends_on <card>: <status>` per entry, in member and `depends_on` order, where `<status>` is that card's current registry status, else `not in the card registry`.
  - R3. WHEN no member has a `depends_on` entry, the prompt shall stay as on main.
  - R4. The Agreement paragraph of `docs/OPERATIONS.md` shall state (a) that the prompt says dependency readiness is not part of the question when a member has `depends_on` cards; (b) that the prompt lists each such card with its card registry status.
  - R5. `changelog.d/T0-ORCH-AGREE-DEPS-STATE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. A new test in `tests/surface/orch-cli.test.ts` agrees on `group:T1-A+T1-G`, where T1-A has no `depends_on` and T1-G depends on T1-M (merged, archive), T1-E (todo) and T9-NONE (absent). It asserts prompt lines 1 to 5: the question, the R1 sentence and three R2 lines. On unchanged main it fails. [R1] [R2] [dod arm 2]
  - 2. The existing `agree` test passes with no line changed; its member has no `depends_on`. [R3] [dod arm 2]
  - 3. Every other test of the DoD files passes with no line changed. [dod arm 2]
  - 4. Reviewer-verified against the diff: the Agreement paragraph meets R4 (a) and (b), and the lines follow member order. [R2] [R4]
  - 5. Reviewer-verified against the diff: the fragment states the deliverable in one line. [R5]
depends_on: []
budget: 35
tdd: true
diagnosis:
  root_cause: "`src/cli/main.ts:1612-1619` builds the agree prompt from member and running card texts only, so the reviewer sees `status: todo` and a dependency id with no state. Claim admission already checked it: `readyItems` (`src/core/orch.ts:55`) needs each `depends_on` id in `merged`, taken from registry `status: merged` (`src/cli/main.ts:105`)."
  same_class: "`git grep -n depends_on -- src` finds no other prompt that names `depends_on`; `orch agree` is the one place where a model judges an item."
sweep: "Main 4f918de8. The exact prompt is pinned only by the `agree` test (`tests/surface/orch-cli.test.ts:263-275`). `docs/OPERATIONS.md:1021` lists the prompt contents."
non_goals:
  - "changing `specs/orchestrator.md` R30: it lists required contents, and extra lines keep it true"
  - "a readiness re-check in `orch agree`: a dependency that is no longer merged shows its current status, and the reviewer still judges only intent and design conflicts"
  - "unholding T1-TEXT-CLASSIFY-01 and -02: an owner action"
hygiene: "From issue 946. Estimate from `git diff --numstat` of a draft candidate in a scratch worktree: main.ts 5, test 12, OPERATIONS.md 2, changelog 1; total 20. That draft passed the DoD (tree 269 pass, orch-cli 69 pass). Lessons checked (docs/LESSONS.md, 2026-12-09): count every added and deleted line (T0-FOLLOWUP-SECRET-CHECK)."
---

# T0-ORCH-AGREE-DEPS-STATE

## Deliverable
The `aidlc orch agree` prompt lists each `depends_on` card of the members with its card registry status, and says that readiness is not part of the question.

## Context
On 2026-12-09 the agreement reviewer refused T1-TEXT-CLASSIFY-01 and -02 for T0-TEXT-INVENTORY-FRAGMENTS, which was merged (PR 942). The refusals hold the cards until the owner unholds them. T1-TEXT-CLASSIFY-03 to -10 have the same dependency.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; the `agree` test passes unchanged.

## Attempt evidence
| Check | Result |
|---|---|
| RED at 1432a781 | new test fails: prompt line 2 is `== member T1-A ==`, not the R1 sentence (pass 68, fail 1) |
| RED at 25305793 (base d9aa0ae6) | new test fails: prompt line 2 is `== member T1-A ==`, not the R1 sentence (pass 0, fail 1 with the name pattern) |
| DoD | exit 0: typecheck and tree 269 pass, 0 fail; orch-cli + changelog-fragments 73 pass, 0 fail |
| Extra checks | prose, doc-claims, cli-cwd-paths: 47 pass, 0 fail |
| Guard `deps.length === 0 ? []` loosened to `false ? []` | `agree` fails (R3) |
| Guard `?? 'not in the card registry'` loosened to `?? 'todo'` | acceptance 1 test fails |
| Status read from the dependency, mutated to the member (`cards.get(id)`) | acceptance 1 test fails |
| Member order, mutated to reversed `claim.cards` | no test fails: acceptance 1 fixes T1-A with no `depends_on`, so one member carries entries; acceptance 4 assigns member order to the reviewer |
