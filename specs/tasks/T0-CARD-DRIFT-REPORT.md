---
id: T0-CARD-DRIFT-REPORT
title: "aidlc cards impact and the prepare directive name the allow_paths files that changed on the base since the last commit of the card file"
status: todo
branch: T0-CARD-DRIFT-REPORT
worktree: D:\wt\AIDLC\T0-CARD-DRIFT-REPORT
allow_paths:
  - src/cli/main.ts
  - src/loop/card-runner.ts
  - tests/surface/cards-impact.test.ts
  - tests/scenarios/card-drift.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-DRIFT-REPORT.md
  - specs/tasks/T0-CARD-DRIFT-REPORT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/cards-impact.test.ts tests/scenarios/card-drift.test.ts tests/surface/card-impact.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-writer-lessons.test.ts tests/surface/card-phase-doc.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The JSON of `aidlc cards impact <id>` shall gain the key `drift`, the answer of `cardDrift` for the card file `<cardsDir>/<id>.md` of the checkout that was read and for the base commit the configuration names, which `GitProbe.resolveBase` resolves with no fetch, from `origin/<base>` in remote mode and, in local mode, from the local branch `<base>` first and its remote tracking ref when there is no local branch, and which is none in a checkout that is not a git repository.
  - R2. The text form shall end with one drift line, which reads `drift: <n> changed since the last commit of the card file <basis>, base <base>: <names joined by a comma and a space>` for a compared answer with names, `drift: none since the last commit of the card file <basis>, base <base>` for a compared answer without names, and `drift: unknown (<reason>)` otherwise, each id shown by its first 12 characters, followed by the line `not compared: <items joined by a comma and a space>` when `notCompared` is not empty.
  - R3. When `aidlc card next` returns a `prepare` directive in a git repository and the answer for the card is `compared` with at least one name, the narration shall end with the sentences `Changed on the base since the last commit of the card file (<basis>): <names joined by a comma and a space>. Re-check what the card says of these files before building; where the card is wrong, stop and ask the owner for an amendment (aidlc card amend).`, with `<basis>` the first 12 characters of the id.
  - R4. When the answer is `unknown` in a git repository, the narration of that directive shall end with the sentence `Card drift is not known (<reason>): compare the files the card names with the base before building.`
  - R5. For a compared answer without names, or in a checkout that is not a git repository, the narration shall be as on main, and in every case the action of the directive, the selected state, the stored card run, the journal events and the number of directives returned shall be as on main.
  - R6. `docs/OPERATIONS.md` shall state, in sentences added at the end of the paragraph that starts `Card impact (card T0-CARDS-IMPACT-CLI).`, (a) that the report ends with a drift line and what its three forms mean, (b) that the comparison runs from the last commit of the card file on the base to the base, with no fetch, (c) that `unknown` has the reasons `base`, `card` and `compare` and is never shown as no change, and (d) that a later commit of the card file moves the starting point, so the line does not say when the card's facts were last checked; and, in a paragraph of its own that starts `Card drift at PREPARE (card T0-CARD-DRIFT-REPORT).`, directly after the paragraph that starts `Scaffold phase commands (card T0-CARD-PHASE-DOC, issue 419):`, (e) that the prepare directive names the changed files and asks to re-check the card's statements on them, (f) that it says so when the answer is not known, (g) that it adds nothing when no file changed or the checkout is not a git repository, and (h) that it stops nothing and stores nothing.
  - R7. `changelog.d/T0-CARD-DRIFT-REPORT.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/cards-impact.test.ts`, new tests through `runCliInProcess` in a temporary git repository, one test per case. A card file committed before a later commit that changes one of its `allow_paths` files gives `drift` with `status` `compared` and that name, and the first form of the text line; with no later change the second form; a card file that is not committed gives `unknown` with `card`; a repository whose configured base does not resolve gives `unknown` with `base`; an `allow_paths` item ending in `/` is on the `not compared` line; in local mode, a repository that has only the remote tracking ref of the base compares against it. RED on main with card T0-CARDS-IMPACT-CLI merged, where the report has no `drift`. [R1] [R2] [dod arm 3]
  - 2. `tests/scenarios/card-drift.test.ts`, new file, one test per case, with a git reader that answers as the case needs. A `prepare` directive with action `start` and one with action `attach` each end with the sentences of R3 for a compared answer with two names, in sorted order; each ends with the sentence of R4 for an `unknown` answer. RED on main. [R3] [R4] [dod arm 3]
  - 3. Same file, one test per case. For a compared answer without names, and with the fixture that is not a git repository, the narration equals the narration of main (built in the test from the lesson count and the worktree decision); in all cases of items 2 and 3 the run stored after the call and the journal events equal those of a run with a reader that reports no change. [R5] [dod arm 3]
  - 4. `tests/surface/card-impact.test.ts`, `tests/scenarios/t0-flow.test.ts`, `tests/scenarios/card-state-stored.test.ts`, `tests/scenarios/card-writer-lessons.test.ts` and `tests/surface/card-phase-doc.test.ts`, which pins the paragraph directly after the PREPARE paragraph of the manual, pass with no line changed. [R5] [R6] [dod arm 3]
  - 5. `docs/OPERATIONS.md` holds the eight statements of R6 in the two named places and no other sentence of the file changed (reviewer-verified against the diff), and the changelog fragment holds its one line. [R6] [R7] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-CARD-DRIFT-CORE, T0-CARDS-IMPACT-CLI]
budget: 150
tdd: true
sweep: "Main at 94c90d9e. The `prepare` directive is built in `CardRunner` at `src/loop/card-runner.ts:1533-1540`; its narration is the lesson sentence followed by `startNarration` (`:1552`) or the attach sentence, and the scenario fixture is not a git repository (`tests/scenarios/_harness.ts:56`, `isGit: false`), so the existing scenario tests keep their narration under R5. `GitProbe.resolveBase` (`src/probes/git.ts:173`) reads refs only. `git grep -l 'lessons so far' -- tests` finds `tests/scenarios/card-writer-lessons.test.ts`, `project-cards-narration.test.ts` and `t0-flow.test.ts`; the DoD runs the first and the third, and the second reads the controller's narration, which this card does not change. The PREPARE paragraph of the manual is `docs/OPERATIONS.md:148`, and `tests/surface/card-phase-doc.test.ts:36-46` and `:100-103` require the paragraph directly after it to be the one that starts `Scaffold phase commands` (`:150`), so the new paragraph goes after that one (found by Codex in the review of this card). Open cards on the same files: T0-CONTINUE-AUTH-STOP and T1-DOD-GATE list `src/loop/card-runner.ts`, `src/cli/main.ts` and `docs/OPERATIONS.md`, and T0-RECLAIM-ROOT-FOLDERS and T1-WEB-DOCS list `docs/OPERATIONS.md`; the second card to ship syncs its base."
forbid: [network, "a git call that fetches", "a stop, a refusal or a stored field based on the drift answer"]
non_goals:
  - "a drift note on any directive other than `prepare`, and on `aidlc goal new`"
  - "whether a changed file makes the card wrong: the session reads the card and the files"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-CARD-DRIFT-CORE (lesson of 2026-11-25, T1-GIT-MIN-VERSION). Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF)."
doc_sync: none
---

# T0-CARD-DRIFT-REPORT

## Deliverable
The card writer sees in `aidlc cards impact`, and the session that prepares a card sees in its `prepare` directive, which files the card may change have changed on the base since the card file was last committed. The note asks for a re-check; it stops nothing.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/cards-impact.test.ts tests/scenarios/card-drift.test.ts tests/surface/card-impact.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-writer-lessons.test.ts tests/surface/card-phase-doc.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
