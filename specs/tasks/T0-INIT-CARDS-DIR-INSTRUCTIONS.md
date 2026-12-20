---
id: T0-INIT-CARDS-DIR-INSTRUCTIONS
title: "`aidlc init --cards-dir <dir>` writes `<dir>/` for `specs/tasks/` in the six instruction files it installs, so they name the registry the config names (issue 1302)"
status: todo
branch: T0-INIT-CARDS-DIR-INSTRUCTIONS
worktree: D:\wt\AIDLC\T0-INIT-CARDS-DIR-INSTRUCTIONS
allow_paths:
  - src/scaffold/init.ts
  - tests/infra/init.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-CARDS-DIR-INSTRUCTIONS.md
  - specs/tasks/T0-INIT-CARDS-DIR-INSTRUCTIONS.md
dod_command: npm run typecheck && node --test tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc init` writes one of the six files of the Design section, it shall write each `specs/tasks/` of the template as the `--cards-dir` value, less any trailing `/` or `\`, and one `/`.
  - R2. WHEN `--cards-dir` is absent or `specs/tasks`, with or without a trailing `/`, `aidlc init` shall write the six files with the bytes it wrote on a73fe953.
  - R3. The skip rules of `aidlc init` shall stay as on a73fe953: without `--force` a file that exists is kept, and a `CLAUDE.md` that holds the section is kept with or without `--force`.
  - R4. docs/OPERATIONS.md (Setup) shall state (a) the six files that name the registry; (b) `init` writes `<dir>/` for each `specs/tasks/` of their templates, less trailing `/` or `\` of `<dir>`; (c) a kept file or `CLAUDE.md` section keeps its text.
  - R5. `changelog.d/T0-INIT-CARDS-DIR-INSTRUCTIONS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/init.test.ts`, describe `T0-INIT-CARDS-DIR-INSTRUCTIONS`, acceptance 1, rows `docs/cards`, `docs/cards//`, `docs\cards\` and `x$&`: each of the six files is its template with every `specs/tasks/` written as the row's registry. RED on a73fe953 at row `docs/cards`, the planner. [R1] [dod arm 2]
  - 2. Same test, rows absent, `specs/tasks` and `specs/tasks/`: each file is its template. The six templates are ASCII, so this text compare is a byte compare. [R2] [dod arm 2]
  - 3. Acceptance 2 of the describe: a kept planner and a kept `CLAUDE.md` section stay; `--force` writes the planner with `docs/cards/` and keeps the section; a `CLAUDE.md` without the section gets it with `docs/cards/`. RED on a73fe953 at the `--force` assertion. [R1] [R3] [dod arm 2]
  - 4. Every existing test of the DoD files and of `check:tree`, `tests/surface/mirror.test.ts` included, passes with no line changed. [R2] [R3] [dod arm 1] [dod arm 2]
  - 5. Attempt evidence: each mutant of the Mutants table but M13, applied alone, fails the item it names. [R1] [R3]
  - 6. Reviewer-verified against the diff: no file under `templates/` or `.claude/` changes, only the six files are rendered, and R4 and R5 hold. [R1] [R4] [R5]
  - 7. The typecheck is clean. [dod arm 1]
depends_on: [T0-INIT-SHIP-PATH-VALIDATION]
budget: 60
tdd: true
diagnosis:
  root_cause: "On a73fe953 `initProject` uses `cardsDir` only for the card template (src/scaffold/init.ts:234) and the config (:246). `copyTree`, the `specs/` loop (:229-232) and the `CLAUDE.md` section read (:253) write their templates unchanged, and each template names `specs/tasks/`."
  same_class: "`git grep -n 'specs/tasks' a73fe953 -- templates/` finds seven references in the six files and `cardsDir` of `templates/aidlc.config.json`, which init sets. No skill, `REVIEW.md` or card template names `specs/tasks/`."
forbid: [network]
non_goals:
  - "a template change, so no `.claude/**` mirror edit and no skill byte cap is touched"
  - "a check of `--cards-dir`: a blank or other value is written as given, as the config and the card template are; a blank one goes to a follow-up issue"
  - "repair of an earlier install: a kept file and a kept `CLAUDE.md` section keep `specs/tasks/`; `--force` rewrites the files but not the section"
  - "separators inside `<dir>`: a backslash before the last name stays"
hygiene: "No file is in the verify-card-run-writes coverage. Prototype on a73fe953 with the T0-INIT-SHIP-PATH-VALIDATION prototype: 49 changed lines (init.ts 8, init.test.ts 38, docs 2, fragment 1). Budget 60 is 122% of 49. Evidence: _local/orch-2026-12-19/issue-1302/."
doc_sync: "docs/OPERATIONS.md, Setup: one paragraph after the `--ship-path` paragraph of T0-INIT-SHIP-PATH-VALIDATION."
---

# T0-INIT-CARDS-DIR-INSTRUCTIONS

Issue: 1302

## Deliverable
`aidlc init --cards-dir <dir>` installs agent instructions that name `<dir>/` as the card registry. A planner that follows them writes a card that `aidlc cards validate` finds.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Under it new issues run through `aidlc orch`, and Codex settles a decision. Issue 1302 was filed at about 09:25Z under the owner's account by another session. It is therefore a new issue under that delegation (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). Codex's solution, section "### #1302" of `solutions/answer-A7.txt`, is the decision: class READY, this card, 70-99 lines, dispatch 5. It renders the selected directory into the six files in `src/scaffold/init.ts` only. It replaces only `specs/tasks/`, keeps one trailing separator and leaves the templates unchanged. It keeps the existing write and section-merge paths, so the skip and force rules hold. Codex found no owner question.

## Design
The six files are the `CLAUDE.md` section, `.claude/agents/planner.md`, `implementer.md` and `reviewer.md`, `plans/README.md` and `specs/README.md`. `REGISTRY_FILES` names the five besides the section. `registry(text)` replaces each `specs/tasks/` with `cardsDir` less trailing `/` and `\`, then one `/`. It passes a function to `replaceAll`, since a replacement string would expand `$&` in a directory name. `write` renders a file of `REGISTRY_FILES` just before `writeFileSync`, after its skip check. The section is rendered where it is read, so both the create and the merge path get it. For `specs/tasks` the replacement is the identity, so the default output keeps its bytes.

## RED
The new tests call only `initProject` and need no stand-in. On a73fe953 acceptance 1 of the describe fails at its `equal` on row `docs/cards`, the planner (`red.txt`). Acceptance 2 of the describe fails there at the `--force` assertion; its skip assertion passes. The default rows of acceptance 1 come after the first failure. `default-rows.txt` shows them byte-equal to the templates on a73fe953 and on the prototype.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | the five files written as their templates | acceptance 1, row `docs/cards`, planner |
| M2 | the section read as its template | acceptance 1, row `docs/cards`, `CLAUDE.md` |
| M3 | `specs/README.md` left out of `REGISTRY_FILES` | acceptance 1, row `docs/cards`, `specs/README.md` |
| M4 | a replacement string | acceptance 1, row `x$&` |
| M5, M6, M7 | no trailing separator removed; only `/` removed; one removed | rows `docs/cards//`; `docs\cards\`; `docs/cards//` |
| M8 | no `/` added | acceptance 1, row `docs/cards` |
| M9 | only the first `specs/tasks/` of a file replaced | acceptance 1, row `docs/cards`, `specs/README.md` |
| M10 | a rendered file written over one that exists | acceptance 2, skip assertion |
| M11 | a section that exists merged again under `--force` | acceptance 2, `--force` assertion |
| M12 | every `specs/` replaced | acceptance 1, row `docs/cards`, planner |
| M13 | every file rendered | none: equivalent, since no other template names `specs/tasks/` (item 6) |

## Order with other cards
This card depends on T0-INIT-SHIP-PATH-VALIDATION (issue 1300): both add a paragraph to docs/OPERATIONS.md Setup, this one after that one. They share no other file. T0-INIT-RETAINED-CONFIG-BASE (issue 1301) changed `src/scaffold/init.ts` and has merged (PR 1329), as Codex ordered. No other open card lists `src/scaffold/init.ts` or `tests/infra/init.test.ts` (`impact.txt`).

Three open cards change installed agent text; none shares a file with this card:
- T0-PLAN-PROJECT-GUIDANCE (issue 1308) changes `templates/plans/README.md` line 10. Its sign-off sentence keeps `specs/tasks/`. The test derives each expected text from the template, so it holds after that change.
- T0-LOOP-COMMAND-GUIDANCE and T0-LOOP-COMMAND-VALIDATION (issue 1290) change aidlc-loop skill text and `tests/surface/templates.test.ts`. No skill names `specs/tasks/`, and this card changes no skill, so the byte caps are not touched.

The same five docs/OPERATIONS.md cards as for T0-INIT-SHIP-PATH-VALIDATION edit other sections. Both cards together add four lines after line 15.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 49 lines, which leaves 50 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. The PR thus forecasts 84 to 94 lines before repairs, inside Codex's forecast of 70 to 99. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 7 pass; on a73fe953 acceptance 1 fails at row `docs/cards` and acceptance 2 at `--force`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1302/`, on a73fe953 with the T0-INIT-SHIP-PATH-VALIDATION prototype committed in the scratch worktree: `repro.txt` (by `repro.sh`), `red.txt`, `green.txt`, `default-rows.txt` (by `default-rows.ts`), `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt`, `impact.txt` and `proto.diff` (this card's change alone).

## PR summary
### What
`aidlc init --cards-dir <dir>` now writes `<dir>/` for each `specs/tasks/` in the six instruction files it installs.
### Why / Intent
Issue 1302: the agents and READMEs named `specs/tasks/`, so a card a planner wrote there was not in the registry the config named.
### How / Behaviour
`src/scaffold/init.ts` renders the five files of `REGISTRY_FILES` in `write`, after its skip check, and the `CLAUDE.md` section where it is read. The default directory gives the template bytes.
### System impact
Templates and `.claude/**` are unchanged; skip, force and merge rules are unchanged.
### Security
No new input path; the directory text is written as given, as the config already is. A function replacement keeps `$&` literal.
### Tests and review
`tests/infra/init.test.ts` adds acceptance 1 (seven rows over the six files) and acceptance 2 (skip, `--force`, merge); 12 of 13 mutants fail, M13 equivalent.
### Risk
Low: a kept file or section keeps its text; rollback is a revert.
### Ownership
Card T0-INIT-CARDS-DIR-INSTRUCTIONS, goal g-20261220172903-88ae1a, issue 1302.
### Docs
docs/OPERATIONS.md, Setup, and `changelog.d/T0-INIT-CARDS-DIR-INSTRUCTIONS.md`.

## Attempt evidence
RED on 8cd48e67 (test only, base a158613b): acceptance 1 fails at its `equal` on row `docs/cards`, planner; acceptance 2 at the `--force` `deepEqual`. Not at load.

| Item | Proof | Result |
|---|---|---|
| 1-4, 7 | the DoD; `mirror`, `readme` and `prose` surface tests also pass | pass |
| 5 | M1-M12 of the Mutants table, each alone, fail the item named; M13 survives | pass |

Guard sweep: the file set (M1, M3, M13 equivalent), the section render (M2), the replacement (M4, M9, M12), trailing-separator strip (M5-M7), added slash (M8), skip order (M10, M11).
