---
id: T0-ARCH-DOC-SYNC
title: "docs/ARCHITECTURE.md names docs/LESSONS-RETIRED.md as a context pack source and findings.byArea in the card-run row"
status: todo
branch: T0-ARCH-DOC-SYNC
worktree: D:\wt\AIDLC\T0-ARCH-DOC-SYNC
allow_paths:
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-ARCH-DOC-SYNC.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/core/roles.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/infra/github-ship.test.ts tests/infra/ship.test.ts tests/infra/stray-processes.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/t1-plan.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/bench.test.ts tests/surface/command-lines.test.ts tests/surface/config.test.ts tests/surface/fix-task-clear.test.ts tests/surface/hook-lazy.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/mutant-gen.test.ts tests/surface/mutants.test.ts tests/surface/pre-review-limit-reset.test.ts tests/surface/pre-review.test.ts tests/surface/readme.test.ts tests/surface/review-bench.test.ts tests/surface/templates.test.ts tests/surface/verifier.test.ts tests/surface/lesson-retired.test.ts tests/surface/stats.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In the `context-pack.ts` sentence of `docs/ARCHITECTURE.md:46` (main 4efce0e9), the text shall add " and that no entry of `docs/LESSONS-RETIRED.md` retires (card T0-LESSON-ACTIVE-VIEW)" after "that name its paths or modules", and shall read "read only from the plan file, `docs/LESSONS.md` and `docs/LESSONS-RETIRED.md` inside the main checkout" in place of "read only from the plan file and `docs/LESSONS.md` inside the main checkout".
  - R2. In the card-run row of `docs/ARCHITECTURE.md` (line 210), the text shall add ", their review area (card T0-REVIEW-STATS-AREAS: the record stores no area; `findingArea` reads the area from the reason at each call; `findings.byArea` of `aidlc review stats` counts the formal findings of a card run by area; each member of `findings.byArea` also holds the response counts of its findings)" directly after "blocks whatever its severity)" and before ", their identity (".
  - R3. Every other line of the file, and every other character of lines 46 and 210, shall stay as on main.
acceptance:
  - 1. Line 46 holds both R1 texts and no longer holds "read only from the plan file and `docs/LESSONS.md` inside". The code they state (reviewer-verified against the diff): `loadContextPack` resolves the retired file as an optional lesson source (`src/loop/context-pack.ts:118`, `:136`), reads it in the one checked read of all present sources (`:137-138`), and uses it only to drop retired lines before the pack filters lessons (`:161`, `withoutRetired` at `src/artifacts/lessons.ts:261-264`; `contextPack` at `:93`). No pack field names the retired file, and an absent one is no missing source (`:93`, `:127`, `:160`). The root is the main checkout (`src/loop/controller.ts:469`). [R1] [dod arm 3]
  - 2. Line 210 holds the R2 text in its place. The code it states (reviewer-verified against the diff): `ReviewFinding` stores no area (`src/core/types.ts:517-572`); `countFindings` calls `findingArea(f.reason)` for each formal finding, never an R2 one, and adds it to that member's `total` and response (`src/review/stats.ts:318-327`); the members are the seven `REVIEW_AREAS` then `unclassified` (`:80`, `src/core/review-policy.ts:376-393`), each a `total` and the five responses (`stats.ts:77`). [R2] [dod arm 3]
  - 3. The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- docs/ARCHITECTURE.md`, two hunks that each replace one line (46 and 210 at 4efce0e9), and of `git diff origin/main...HEAD --stat`, which lists that file and this card only. Each hunk holds only its R1 or R2 change (reviewer-verified against the diff). [R1] [R2] [R3] [dod arm 3]
  - 4. These pass unchanged. The 37 test files that read `docs/ARCHITECTURE.md` (34 in the `node --test` list; `layers`, `module-map` and `prose` in `check:tree`); none pins changed text, and the row's pinned phrases stay whole (sweep). `tests/surface/lesson-retired.test.ts:53` and `:69` show the R1 facts; `tests/surface/stats.test.ts:710` shows the R2 facts. [R1] [R2] [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 80
tdd: false
sweep: "Main 4efce0e9 (T0-PATH-MATCH-CORE moved no cited line). `git grep -l ARCHITECTURE -- tests` gives 38 files: 37 read `docs/ARCHITECTURE.md`, `claude-md-reuse.test.ts` only names it in a CLAUDE.md string. No other test lists `docs/` (readdir or git) apart from `prose.test.ts:41`. `git grep -n -F` in `tests/` of `builds the context pack`, `read only from the plan file`, `that name its paths or modules`, `findings.bySeverity` and `whatever its severity` finds no pin. Row pins kept by an insertion: `templates.test.ts:222`, `:629`, `:687`, `:741`; `journal-owed.test.ts:511-514`; `loop-evidence-docs.test.ts:63-64`. Line 46 pin kept: `mutant-gen.test.ts:1025`. `docs/OPERATIONS.md:710` (byArea) and `:908` (the retired-file read) already state both facts."
forbid:
  - network
  - "any change under `src/`, `tests/`, `templates/`, `.claude/` or `changelog.d/`"
non_goals:
  - "the `src/review/stats.ts` sentence of line 46: a summary list that names neither severity nor area and states nothing false"
  - "a changelog fragment: no behaviour changes (`changelog.d/README.md`: a card records its behaviour change)"
  - "the core paragraph (line 12), which T0-PATH-MATCH-CORE edited"
hygiene: "Docs only, no RED. The budget counts the card file: `templates/cards/_TEMPLATE.md:37` defines it as added plus deleted lines, so about 70 card lines and 4 doc lines. T0-PATH-MATCH-CORE (in 4efce0e9) edited line 12 only; a later edit near lines 46 or 210 merges by intent. The DoD took 227 s on main 4efce0e9 (Windows; `check:tree` 102 pass; the 36 files 1,083 pass, 0 fail, 9 skipped)."
doc_sync: docs/ARCHITECTURE.md
---

# T0-ARCH-DOC-SYNC

## Deliverable
Two lines of `docs/ARCHITECTURE.md` change. Line 46 names `docs/LESSONS-RETIRED.md` as a context pack source, read since card T0-LESSON-ACTIVE-VIEW. Line 210 names `findings.byArea`, added by card T0-REVIEW-STATS-AREAS (PR 748). No code and no test changes.

## PR summary

### What
Two insertions in `docs/ARCHITECTURE.md`: the context pack sentence (line 46) and the card-run row (line 210).

### Why / Intent
Line 46 says the pack reads only the plan file and `docs/LESSONS.md`; it also reads `docs/LESSONS-RETIRED.md`. Line 210 names `findings.bySeverity` but not `findings.byArea`.

### How / Behaviour
Each line keeps its text and gains the R1 or R2 words.

### System impact
None. No code, test or configuration changes.

### Security
No change. The line 46 text still names every file the pack reads.

### Tests and review
The DoD runs the 37 test files that read the file. R3 reviews the diff.

### Risk
Low. Documentation only.

### Ownership
The aidlc maintainers own `docs/ARCHITECTURE.md`.

### Docs
This change is the doc sync. `docs/OPERATIONS.md` already states both facts.
