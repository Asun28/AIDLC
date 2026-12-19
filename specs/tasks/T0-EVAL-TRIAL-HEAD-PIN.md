---
id: T0-EVAL-TRIAL-HEAD-PIN
title: "`aidlc evals run --trials` without `--variant` resolves HEAD once and checks out that commit for every run, a replay and `--skip-model` included, so a commit made during the run changes no trial (issue 1204)"
status: merged
branch: T0-EVAL-TRIAL-HEAD-PIN
worktree: D:\wt\AIDLC\T0-EVAL-TRIAL-HEAD-PIN
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-EVAL-TRIAL-HEAD-PIN.md
  - specs/tasks/T0-EVAL-TRIAL-HEAD-PIN.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `runTrials` runs with at least one case and no `variant`, it shall resolve HEAD to its commit once, after the argument checks, and check out that commit for every run of every case, also under `skipModel` or `caseId`.
  - R2. IF HEAD names no commit in such a run, THEN `runTrials` shall return its report with 0 trials per case and the `checkoutError` `no temporary checkout of HEAD: HEAD names no commit`, before any checkout or provider call.
  - R3. WHEN `runTrials` gets an empty case list or a `variant`, it shall return the report or the refusal it returns on a386dee3.
  - R4. `docs/OPERATIONS.md` shall document (a) non-variant trials pinning HEAD once, including replays and `--skip-model`; (b) later commits ignored; (c) unresolved HEAD: zero trials, `checkoutError`, exit 1; (d) unchanged empty lists; (e) later failures naming commits; (f) this card.
  - R5. `changelog.d/T0-EVAL-TRIAL-HEAD-PIN.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, test `T0-EVAL-TRIAL-HEAD-PIN acceptance 1`. A `command` check commits `note.txt` reading `bye`, so HEAD moves during the first run. A replay over 3 trials reads `hello world` 3 times and passes 3 of 3. A `skipModel` run of two cases passes 3 of 3 each. RED on a386dee3: the replay reads `hello world, bye, bye` and passes 1 of 3. [R1] [dod arm 2]
  - 2. Same file, acceptance 2. With no commit, a replay over 3 trials makes 0 provider calls and reports 0 trials and the R2 `checkoutError`. An empty case list reports as on a386dee3. RED on a386dee3: the error is `no temporary checkout of HEAD: fatal: invalid reference: HEAD`. [R2] [R3] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed, among them T0-EVALS-EXIT acceptance 1 and 3 (exit 1 with no commit) and the T1-EVAL-VARIANT tests. [R2] [R3] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant alone fails a named test. No pin, no pin under `skipModel` or with `caseId`, and a pin at each trial: item 1. A pin of an empty list, a fallback to symbolic HEAD, and the loop run after an unresolved HEAD: item 2. A throw for an unresolved HEAD: item 2 and T0-EVALS-EXIT acceptance 1 and 3. A pin with a variant: T1-EVAL-VARIANT acceptance 1. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: the paragraph meets R4 and the fragment meets R5. [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-EVAL-INCOMPLETE-TOOL-EVIDENCE]
budget: 40
tdd: true
diagnosis:
  root_cause: "Without a `variant`, `runTrials` keeps `sides = ['HEAD']` (src/evals/runner.ts:520 on a386dee3) and passes the name to each `runEval` (:540). Each `openWorkspace` adds a checkout of the commit HEAD names at that moment (:323). So a commit made during the run changes the input of the later runs."
  same_class: "`git grep -n` on a386dee3 for `runEval(` and `addTemporaryCheckout(` under src. The variant path resolves both commits once (:524-529). `runSuite` (:414) runs each case once on symbolic HEAD (:163); the issue keeps suite execution unchanged. The review bench (src/review/bench.ts:341) and the finding repro (src/review/repro.ts:169) check out a named commit."
sweep: "`aidlc cards impact --worktree` on the prototype: the tests that import runner.ts (exec-sync-tree, enum-once, eval-transcripts, review-bench, templates), layers, eval-test-temp, test-git-helper, test-temp, doc-claims, budget-doc, card-phase-doc, loop-evidence-docs, command-lines and card-impact passed (278 tests). The open cards that change OPERATIONS.md (T0-ARC-MISSING-CARD-WAIT, T0-RUN-FAILURE-CURRENT-DIRECTIVE, T1-R3-PANEL, -FOLD and -ON) change other sections."
forbid:
  - network
  - "a paid model call: every test uses a scripted provider, MockProvider or `skipModel`"
non_goals:
  - "`runSuite`: a suite run still checks out HEAD by name for each case, as the issue keeps normal suite execution unchanged"
  - "a report field that names the pinned commit: the report fields stay as they are"
  - "the variant path, worktree cleanup and provider settings"
  - "a commit made before `runTrials` starts: the run uses the commit HEAD names at its start"
hygiene: "Prototype at a386dee3: 33 lines (runner.ts 8, evals.test.ts 22, OPERATIONS.md 2, fragment 1). At 6881efad runner.ts and the DoD tests are unchanged, and the OPERATIONS.md hunk merges cleanly. RED as items 1 and 2 state; alone, the `skipModel` row of item 1 gives 1 of 3 and 0 of 3. All 9 mutants of item 4 failed their named tests. Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n on a386dee3), T0-BASE-SYNC-CLEAN-MERGE (the test commits through the file's `git` helper, which passes user.name and user.email)."
doc_sync: "docs/OPERATIONS.md, Evals: a new paragraph after the Case replay paragraph (line 861), before `## Fault-point check`. evals/README.md, templates/evals/README.md and the runner.ts line of docs/ARCHITECTURE.md say a trial checks out HEAD. That stays true, so they stay as they are."
---

# T0-EVAL-TRIAL-HEAD-PIN

Issue: 1204

## Deliverable
A `--trials` run without `--variant` checks out one commit for every run: the commit HEAD names when the run starts.

## Design
A block after `let checkoutError` puts the `commitOf('HEAD')` commit in `sides`, which keeps one entry. An unresolved HEAD sets `checkoutError` instead, and the trial loop runs only while it is undefined. The CLI then exits 1 as for any checkout error. A checkout that fails later names the commit, as on the variant path.

## Shared hunks
This card runs after T0-EVAL-INCOMPLETE-TOOL-EVIDENCE (issue 1196). The cards of issues 1197, 1205 and 1206 run after this one. This card adds only:
- runner.ts, `runTrials`: the 6-line block after `let checkoutError` (:535) and one changed loop line (:536).
- evals.test.ts: two tests after `T1-EVAL-VARIANT R5` (:560-568) and before `T1-EVAL-VARIANT card rule` (:570). No import or helper changes.
- OPERATIONS.md: one paragraph and a blank line after the Case replay paragraph (:861). No existing line changes.

The 1196 hunks (runner.ts :176 and :284-292, evals.test.ts after :656, OPERATIONS.md after :843) and the 1195 hunks (evals.test.ts :10 and after `skipModel runs checks` at :94, OPERATIONS.md after :847) are not near them. A three-way merge with both prototypes on a386dee3 has no conflict. evals.test.ts passes on the merge with the 1196 prototype.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 33 lines outside the card file. The card file is registered on main before the lane starts, so the PR changes it by its run records only. The run records and any R3 repair share the other 66 lines. Recent card PRs wrote up to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass.
