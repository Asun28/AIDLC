---
id: T0-CARD-DRIFT-REPORT-2
title: "The JSON of aidlc cards impact names the allow_paths files that changed on the base since the last commit of the card file (replaces T0-CARD-DRIFT-REPORT)"
status: merged
branch: T0-CARD-DRIFT-REPORT-2
worktree: D:\wt\AIDLC\T0-CARD-DRIFT-REPORT-2
allow_paths:
  - src/cli/main.ts
  - tests/surface/cards-impact.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-DRIFT-REPORT-2.md
  - specs/tasks/T0-CARD-DRIFT-REPORT-2.md
dod_command: npm run typecheck && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/edge-scope.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The JSON of `aidlc cards impact <id>` shall hold the key `drift`, the answer of `cardDrift` for the card's `allow_paths`, the card file `<cardsDir>/<id>.md` and the base of R3.
  - R2. Every git read for `drift` shall run in the checkout whose cards the command read, never in the process working directory.
  - R3. The base id handed to `cardDrift` shall be the commit, or none, that `GitProbe.resolveBase` finds without a fetch: only `refs/remotes/origin/<name>` for a `base` of `origin/<name>`, else the local branch first in local mode and the remote tracking ref first otherwise.
  - R4. `docs/OPERATIONS.md` shall hold a paragraph of its own that starts `Card drift (card T0-CARD-DRIFT-REPORT-2).`, directly after the paragraph that starts `Replaced cards (card T0-REPLACES-LINK).`, stating (a) what `drift` holds for each `status` and (b) when an item is in `notCompared`.
  - R5. That paragraph shall state (c) that the comparison runs from the last commit of the card file on the base to the base, and (d) which ref gives the base for each `base` form and mode, without a fetch.
  - R6. That paragraph shall state (e) that `unknown` has the reasons `base`, `card` and `compare` and never means no change, and (f) that any later commit of the card file moves that starting point.
  - R7. `changelog.d/T0-CARD-DRIFT-REPORT-2.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
  - R8. When a partial clone lacks an object needed for `drift`, its git reads shall initiate no transport, including lazy fetch.
  - R9. The `drift` runner in `src/cli/main.ts` shall read no `process.env`.
acceptance:
  - 1. `tests/surface/cards-impact.test.ts`, a test through `runCliInProcess`. After a second commit on `main` changes `src/target.ts`, the JSON `drift` is `{ status: 'compared', base: <second commit>, basis: <first commit>, changed: ['src/target.ts'], notCompared: [] }`. RED on main. [R1] [dod arm 2]
  - 2. Same file, one test per case. A card file that is not committed gives `{ status: 'unknown', reason: 'card' }`; a repository with neither `main` nor `origin/main` gives reason `base`; a repository whose base commit has lost the object of its `src` tree gives reason `compare`. RED on main. [R1] [R3] [dod arm 2]
  - 3. Same file, one test. A committed card whose `allow_paths` holds `docs/` gives `notCompared` `['docs/']`. RED on main. [R1] [dod arm 2]
  - 4. Same file, one test per configuration, with `main` at a commit that changes `src/target.ts` and `origin/main` at the commit before it. `mode: local` gives `base` the `main` commit; `mode: remote` and `mode: local` with `base: origin/main` each give `base` the `origin/main` commit. RED on main. [R3] [dod arm 2]
  - 5. Same file, one test. Run with `--cwd <main checkout>` from a second repository whose `main` holds another history, `drift` is that of the main checkout, not the second repository's reason `card`. RED on main. [R2] [dod arm 2]
  - 6. Same file, the tests that compare a whole JSON report keep that whole equality; each expected report gains `drift` as a literal with ids read by `git rev-parse` in the test. The fixture's `git init` names its branch `main`; no other existing line changes but the helper import. RED on main. [R1] [R3] [dod arm 2]
  - 7. Same file, one test: the `tree:0` partial clone over a file URL. `drift` is `unknown` with reason `card`, and the first commit's tree object is still missing from the clone after the call, so no transport ran. RED on main because `drift` is absent. [R8] [dod arm 2]
  - 8. `tests/surface/cli-cwd-paths.test.ts` passes on main and after with no line changed (preservation); its rule c refuses a `process.env` read in `src/cli/main.ts`. [R9] [dod arm 2]
  - 9. The text-form test of the same file, `tests/surface/card-impact.test.ts`, `tests/infra/git-drift.test.ts`, `tests/infra/git.test.ts`, `tests/surface/cards-validate-one.test.ts`, `tests/infra/cli-inprocess.test.ts` and `tests/surface/edge-scope.test.ts` pass with no line changed. [R1] [dod arm 2]
  - 10. `docs/OPERATIONS.md` holds the paragraph of R4 with the six statements of R4 to R6 and no other line of the file changed, and the changelog fragment holds its one line (reviewer-verified against the diff). [R4] [R5] [R6] [R7] [dod arm 2]
  - 11. `specs/tasks/T0-CARD-DRIFT-REPORT.md` on this branch equals its text on main: the predecessor's evidence lives in this card's History and Attempt evidence, and the branch diff holds no other card file (reviewer-verified against the diff). [dod arm 2]
  - 12. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
depends_on: [T0-CARD-DRIFT-CORE, T0-CARDS-IMPACT-CLI]
budget: 150
tdd: true
sweep: "Main at d9152c18. Since the predecessor's base 89977b50, `src/cli/main.ts`, `src/probes/git.ts` and `src/artifacts/card-impact.ts` are unchanged on main; `tests/surface/cards-impact.test.ts` gained 10 lines; `docs/OPERATIONS.md` gained the paragraph `Card impact for card writers` (now :95), so `Replaced cards` is at :97. The predecessor branch (head 1150d46c) adds the `drift` key at `src/cli/main.ts:1150-1157` (`GitProbe` with `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`, `resolveBase`, `cardDrift`), 101 test lines, 2 OPERATIONS lines and the fragment `changelog.d/T0-CARD-DRIFT-REPORT.md`. `tests/surface/cli-cwd-paths.test.ts` rule c refuses `process.env` in `src/cli/main.ts` and was not in the predecessor's DoD, so CI run 46843318686 failed on PR 754 (lesson candidate of the predecessor's closure). Open cards on the same files: T1-DOD-GATE and T1-INIT-PROFILE (`src/cli/main.ts`, OPERATIONS) and others on OPERATIONS only."
forbid: [network, credentials]
non_goals:
  - "the drift lines of the text form (T0-CARD-DRIFT-TEXT): the text output stays as on main"
  - "the drift note in the `prepare` directive of `src/loop/card-runner.ts` (T0-CARD-DRIFT-PREPARE)"
  - "a fetch before the comparison: the base is what the local refs hold"
  - "a stop, a refusal, an exit code or a stored field based on the drift answer"
hygiene: "Owner instruction of 2026-12-03 in session: a replacement card T0-CARD-DRIFT-REPORT-2 for the predecessor stopped at STOP/review (both R3 decisions used: decision 1 block P0 lazy fetch, repaired; decision 2 pass; the CI repair 5fe2a944 then needed a third). The branch continues the predecessor's line at 1150d46c and syncs with `git merge origin/main`. Restore `specs/tasks/T0-CARD-DRIFT-REPORT.md` to main's text and carry its evidence here (lesson of 2026-12-01, T0-CHILDENV-HOOK-REST-2). Rename the fragment to this card's id and change the OPERATIONS paragraph's card id, nothing else in it. The attempt evidence is the acceptance table and the raw TAP summary lines of the final DoD run."
doc_sync: none
---

# T0-CARD-DRIFT-REPORT-2

## Deliverable
The JSON of `aidlc cards impact` shows the card writer which files the card may change have changed on the base since the card file was last committed. The key asks for a re-check; it stops nothing, and the exit code and the text form stay as on main. This card carries the candidate of T0-CARD-DRIFT-REPORT, which stopped when its CI repair needed a third R3 decision.

## History
- Predecessor: T0-CARD-DRIFT-REPORT, goal g-20261202075626-d65592, PR 754 (not merged, head 26b761d4).
- Attempt 1: RED ae55b744, GREEN 7ae623d1. R3 decision 1 blocked (P0: drift git reads could lazy-fetch in a partial clone, against `forbid: network`).
- Attempt 2: RED b29a68ad, fix f881f7e7 (`GIT_NO_LAZY_FETCH=1`, empty `GIT_ALLOW_PROTOCOL`). R3 decision 2 passed, and its second pass passed.
- CI run 46843318686 on PR 754 failed `tests/surface/cli-cwd-paths.test.ts` rule c (`process.env` at `src/cli/main.ts:1153`). Attempt 3: fix 5fe2a944, DoD green, evidence 1150d46c; a third R3 decision was needed and the allowance was used.

## Budget
Estimated added plus deleted lines of the lane against main. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/cli/main.ts` (carried) | 10 |
| `tests/surface/cards-impact.test.ts` (carried, with the partial-clone test) | 101 |
| `docs/OPERATIONS.md` paragraph and the fragment (carried, renamed) | 3 |
| `## PR summary` | 42 |
| `## Attempt evidence`: acceptance table, carried RED summaries, final DoD summaries, numstat | 75 |
| Total | 231 |

The declared budget stays the predecessor's 150: on the github ship path the budget is advisory (docs/OPERATIONS.md, `budget-over`), the src change is 10 lines, and the coordinator ruled the predecessor's overrun (234) to proceed. The owner's question on counting the card's own sections is open.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/edge-scope.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
