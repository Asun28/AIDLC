---
id: T0-CARD-DRIFT-REPORT
title: "The JSON of aidlc cards impact names the allow_paths files that changed on the base since the last commit of the card file"
status: todo
superseded_by: T0-CARD-DRIFT-REPORT-2
branch: T0-CARD-DRIFT-REPORT
worktree: D:\wt\AIDLC\T0-CARD-DRIFT-REPORT
allow_paths:
  - src/cli/main.ts
  - tests/surface/cards-impact.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-DRIFT-REPORT.md
  - specs/tasks/T0-CARD-DRIFT-REPORT.md
dod_command: npm run typecheck && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/edge-scope.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The JSON of `aidlc cards impact <id>` shall hold the key `drift`, the answer of `cardDrift` for the card's `allow_paths`, the card file `<cardsDir>/<id>.md` and the base of R3.
  - R2. Every git read for `drift` shall run in the checkout whose cards the command read, never in the process working directory.
  - R3. The base id handed to `cardDrift` shall be the commit, or none, that `GitProbe.resolveBase` finds without a fetch: only `refs/remotes/origin/<name>` for a `base` of `origin/<name>`, else the local branch first in local mode and the remote tracking ref first otherwise.
  - R4. `docs/OPERATIONS.md` shall hold a paragraph of its own that starts `Card drift (card T0-CARD-DRIFT-REPORT).`, directly after the paragraph that starts `Replaced cards (card T0-REPLACES-LINK).`, stating (a) what `drift` holds for each `status` and (b) when an item is in `notCompared`.
  - R5. That paragraph shall state (c) that the comparison runs from the last commit of the card file on the base to the base, and (d) which ref gives the base for each `base` form and mode, without a fetch.
  - R6. That paragraph shall state (e) that `unknown` has the reasons `base`, `card` and `compare` and never means no change, and (f) that any later commit of the card file moves that starting point.
  - R7. `changelog.d/T0-CARD-DRIFT-REPORT.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/cards-impact.test.ts`, a new test through `runCliInProcess`. After a second commit on `main` changes `src/target.ts`, the JSON `drift` is `{ status: 'compared', base: <second commit>, basis: <first commit>, changed: ['src/target.ts'], notCompared: [] }`. RED on main. [R1] [dod arm 2]
  - 2. Same file, one test per case. A card file that is not committed gives `{ status: 'unknown', reason: 'card' }`; a repository with neither `main` nor `origin/main` gives reason `base`; a repository whose base commit has lost the object of its `src` tree gives reason `compare`. RED on main. [R1] [R3] [dod arm 2]
  - 3. Same file, one test. A committed card whose `allow_paths` holds `docs/` gives `notCompared` `['docs/']`. RED on main. [R1] [dod arm 2]
  - 4. Same file, one test per configuration, with `main` at a commit that changes `src/target.ts` and `origin/main` at the commit before it. `mode: local` gives `base` the `main` commit and that name; `mode: remote` and `mode: local` with `base: origin/main` each give `base` the `origin/main` commit and no name. RED on main. [R3] [dod arm 2]
  - 5. Same file, one test. Run with `--cwd <main checkout>` from a second repository whose `main` holds another history, `drift` is that of the main checkout (`compared`, no name), not the second repository's reason `card`. RED on main. [R2] [dod arm 2]
  - 6. Same file, the four tests that compare a whole JSON report (`:71`, `:104`, `:141`, `:170`) keep that whole equality. Each expected report gains `drift` as the literal `{ status: 'compared', base: <id>, basis: <id>, changed: [], notCompared: [] }`, with `<id>` read by `git rev-parse` in the test. The fixture's `git init` (`:37`) names its branch `main`; no other existing line changes but the helper import. RED on main. [R1] [R3] [dod arm 2]
  - 7. The text-form test of the same file (`:74-90`), `tests/surface/card-impact.test.ts`, `tests/infra/git-drift.test.ts`, `tests/infra/git.test.ts`, `tests/surface/cards-validate-one.test.ts`, `tests/infra/cli-inprocess.test.ts` and `tests/surface/edge-scope.test.ts` pass with no line changed, and the `cli` wrapper finds `git status --porcelain` of each checkout unchanged by every call. [R1] [dod arm 2]
  - 8. `docs/OPERATIONS.md` holds the paragraph of R4 with the six statements of R4 to R6 and no other line of the file changed, and the changelog fragment holds its one line (reviewer-verified against the diff). [R4] [R5] [R6] [R7] [dod arm 2]
  - 9. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
depends_on: [T0-CARD-DRIFT-CORE, T0-CARDS-IMPACT-CLI]
budget: 150
tdd: true
sweep: "Main at e800581d. Since the card commit 22ffad20, T0-CARD-DRIFT-CORE (PR 728) added `cardDrift` (`src/artifacts/card-impact.ts:86`, reader `DriftReader` `:78`) and `GitProbe.lastCommitOf` (`src/probes/git.ts:227`) and `changedBetween` (`:232`). `resolveBase` (`:173`) is unchanged: a `base` of `origin/<name>` reads only the remote ref, in either mode (`:175-176`). `git grep -n -e cardDrift -e lastCommitOf -e changedBetween -- src tests` finds no caller outside those files and their tests (`tests/surface/card-impact.test.ts`, `tests/infra/git-drift.test.ts`). T0-CARDS-IMPACT-CLI (PR 743) added the command (`src/cli/main.ts:1126`): the checkout `root` (`:1132`), `cardImpact` (`:1142`) and `out` (`:1151`); `GitProbe` (`:17`) and `card-impact.ts` (`:33`) are already imported, so `npm run bench` counts no new module and no file is added under `src/`. `--cwd` sets the checkout without a chdir (`:399`, `:80`). The tests at `:71`, `:104`, `:141` and `:170` of `tests/surface/cards-impact.test.ts` compare the whole JSON report and `:78` the whole text; its fixture runs `git init -q` (`:37`), whose branch name depends on `init.defaultBranch`. With no `origin`, remote mode resolves the local branch. A deleted loose `src` tree object of the base commit leaves `rev-parse` and `log -1 -- <card file>` at exit 0 and fails `diff --name-only` with exit 128 (git 2.x, tried on 2026-12-02). Docs: card T0-CARDS-IMPACT-WRITERS adds a paragraph directly after `docs/OPERATIONS.md:93`; this card's paragraph goes after `Replaced cards` (`:95`), so the two insertions are separated by unchanged lines and the cards may build in parallel. `tests/surface/edge-scope.test.ts:74-76` pins the next paragraph's text and its order after Card size only. T0-TYPECHECK-TREE (PR 750) made `npm run typecheck` run `check:tree`. Open cards on the same files (`aidlc cards impact --worktree`): T1-DOD-GATE and T1-INIT-PROFILE list `src/cli/main.ts` and `docs/OPERATIONS.md`, and nine more list `docs/OPERATIONS.md`, T0-CARDS-IMPACT-WRITERS among them."
forbid: [network, credentials]
non_goals:
  - "the drift lines of the text form (third card, T0-CARD-DRIFT-TEXT): the text output stays as on main"
  - "the drift note in the `prepare` directive of `src/loop/card-runner.ts` (second card, T0-CARD-DRIFT-PREPARE)"
  - "a fetch before the comparison: the base is what the local refs hold"
  - "whether a changed file makes the card wrong: the card writer reads the card and the files"
  - "a stop, a refusal, an exit code or a stored field based on the drift answer"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-CARD-DRIFT-CORE (lesson of 2026-11-25, T1-GIT-MIN-VERSION). Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF). Write each expected `drift` as literals and ids read with `git rev-parse`, never from a run of the changed command (lesson of 2026-12-01, T0-REVIEW-R3-AREAS). Import `git` from `tests/infra/helpers.ts`: the T0-TEST-GIT-HELPER guard in `check:tree` refuses a new top-level `git`. Git writes loose objects read-only, so the `compare` case makes the object writable before it deletes it. The attempt evidence is the acceptance table and the raw TAP summary lines of the final DoD run (lesson of 2026-12-01, T0-LOCK-REFUSAL-FAST)."
doc_sync: none
---

# T0-CARD-DRIFT-REPORT

## Deliverable
The JSON of `aidlc cards impact` shows the card writer which files the card may change have changed on the base since the card file was last committed. The key asks for a re-check; it stops nothing, and the exit code and the text form stay as on main.

The version of 2026-11-30 is split in three, so each card stays within the 150-line limit of a card that changes `src/`:
1. This card: the `drift` key of the JSON form.
2. T0-CARD-DRIFT-TEXT: the drift lines of the text form, the `not compared` line and the test at `:74-90`.
3. T0-CARD-DRIFT-PREPARE: the same answer in the `prepare` directive (`src/loop/card-runner.ts:1557-1563`), with an OPERATIONS paragraph after the one that starts `Scaffold phase commands`.

A checkout that is not a git repository has no base ref, so its answer is `unknown` with `base` (R3).

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/cli/main.ts`: import, base and reader, `drift` key | 8 |
| Nine new tests (items 1 to 5) and their helpers, an item with several cases generated one test per case from a table | 50 |
| Four expectation edits (item 6) | 8 |
| Fixture `git init -b main` and helper import | 4 |
| `docs/OPERATIONS.md` paragraph and its blank line | 2 |
| Changelog fragment | 1 |
| `## PR summary`: nine headings, their sentences and the eleven `PR-TEMPLATE.md` labels, the size of the section in T0-TYPECHECK-TREE | 39 |
| `## Attempt evidence`: the acceptance table of nine rows (13) and the raw TAP summary of the final DoD run (10) | 23 |
| Total | 135 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/infra/git-drift.test.ts tests/infra/git.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/edge-scope.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The JSON of `aidlc cards impact <id>` gains the key `drift`. It names the `allow_paths` files that changed on the base since the last commit of the card file. Before: no such key. After, on a base with one later change: `"drift": {"status": "compared", "base": "<id>", "basis": "<id>", "changed": ["src/target.ts"], "notCompared": []}`.

### Why / Intent
A card written days before its run can cite files that other merges have changed since. The card writer needs a list of those files to re-check the card. A fetch before the comparison was not taken: the command reads only local refs and writes nothing.

### How / Behaviour
`src/cli/main.ts` resolves the base with `GitProbe.resolveBase` in the checkout whose cards it read, local branch first in `mode: local`. It passes that commit, the card file and `allow_paths` to `cardDrift` (card T0-CARD-DRIFT-CORE). `cardDrift` returns `compared` or `unknown` with the reason `base`, `card` or `compare`. Each drift git read runs with `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`, so a partial clone never fetches a missing object.

### System impact
Callers of the JSON form get one more key. The text form and the exit code do not change.
CLI/API/state compatibility: the JSON of `aidlc cards impact` adds `drift`. No option, configuration key or stored record changes.
Performance and resource lifetime: the command starts up to four more `git` processes (`rev-parse` up to twice, `log`, `diff`). Each ends before the output.
Concurrency and locking: Not applicable: the command takes no lock and writes no file or ref.

### Security
Permissions and trust boundaries: the new reads run git in the checkout the command already reads. Lazy fetch and every transport are off, so no read reaches a remote or asks for credentials.
Untrusted input: the card id and `allow_paths` reach git as arguments after `--`, with `--literal-pathspecs`, never through a shell.
Secrets and personal data: Not applicable: the output holds commit ids and repository paths only.
Dependency changes: Not applicable: no package is added, removed or updated.

### Tests and review
Nine new tests in `tests/surface/cards-impact.test.ts` cover acceptance 1 to 5, and a tenth covers R3 decision 1. The four whole-report tests now expect `drift` as a literal.
Failure cases: a card file not committed, a repository with no base ref, a lost tree object and a partial clone each give `unknown` with their reason. A `docs/` item is in `notCompared`.
CI run 46843318686 failed `tests/surface/cli-cwd-paths.test.ts` on a `process.env` read in `src/cli/main.ts`; attempt 3 removes it.
Evidence and verification limits: the DoD passed on Windows with Node 22, see Attempt evidence. The full suite and the build run in CI.

### Risk
Low. The change adds one read-only key to one command.
Size: 234 added and deleted lines against the budget of 150, of which 120 are card lines (114 without the card file). The tests took 101 lines against 62 estimated, and the card sections 120 against 62; on the GitHub ship path the budget is advisory.
Failure and detection: a wrong base shows as a `base` id that differs from `git rev-parse` of the base ref. A git failure shows as `unknown`.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-CARD-DRIFT-REPORT, goal g-20261202075626-d65592.

### Docs
`docs/OPERATIONS.md` gains the paragraph `Card drift`. `changelog.d/T0-CARD-DRIFT-REPORT.md` holds the changelog line.

## Attempt evidence

Attempt 1. RED commit ae55b744, GREEN commit 7ae623d1, base 89977b50.
Attempt 2, the repair of R3 decision 1 (lazy fetch in a partial clone). RED commit b29a68ad, fix commit f881f7e7.
Attempt 3, the repair of CI run 46843318686 on PR 754. RED: `the CLI changes neither the process directory nor the environment [R1] [R8]` of `tests/surface/cli-cwd-paths.test.ts` failed on 26b761d4 (rule c, `process.env` at `src/cli/main.ts:1153`) on ubuntu and Windows shard 2. Fix commit 5fe2a944.

| Item | Proof | Result |
|---|---|---|
| 1 | `drift acceptance 1` in `tests/surface/cards-impact.test.ts` | pass; RED on base |
| 2 | `drift acceptance 2` (three tests: reason `card`, `base`, `compare`) | pass; RED on base |
| 3 | `drift acceptance 3` | pass; RED on base |
| 4 | `drift acceptance 4` (three tests: `local`, `remote`, `local` with `origin/main`) | pass; RED on base |
| 5 | `drift acceptance 5` | pass; RED on base |
| 6 | the four whole-report tests (`acceptance 1` JSON, `acceptance 2` worktree, `acceptance 3` no tests entry, `acceptance 3` tests link) | pass; RED on base |
| 7 | text-form test and the six named files, unchanged; `cli` wrapper compares `git status --porcelain` | pass (DoD arm 2) |
| 8 | `docs/OPERATIONS.md` +2 lines after `Replaced cards`, changelog line | reviewer-verified; `changelog-fragments.test.ts` pass |
| 9 | `npm run typecheck` with `check:tree` | pass (DoD arm 1) |
| R3 decision 1 | `drift R3 decision 1: a partial clone ...` | pass; RED at b29a68ad |
| CI 46843318686 | `tests/surface/cli-cwd-paths.test.ts` | pass at 5fe2a944; RED in CI on 26b761d4 |

RED, `node --test tests/surface/cards-impact.test.ts` at ae55b744 (13 failures, each `drift` absent from the JSON):
```
# tests 20
# pass 7
# fail 13
# skipped 0
# duration_ms 13180.9066
```

RED of the repair, the partial-clone test at b29a68ad (git fetched the missing tree and gave `compared`):
```
# tests 1
# pass 0
# fail 1
# skipped 0
# duration_ms 2545.4253
```

DoD at 5fe2a944, exit 0. Arm 1, `npm run typecheck`:
```
# tests 176
# pass 176
# fail 0
# skipped 0
# duration_ms 5103.5532
```
Arm 2, the eight files in one run:
```
# tests 123
# pass 123
# fail 0
# skipped 0
# duration_ms 21596.738
```
`node --test tests/surface/cli-cwd-paths.test.ts` at 5fe2a944:
```
# tests 25
# pass 22
# fail 0
# skipped 3
# duration_ms 33338.5382
```

Guard sweep (each mutant run against `tests/surface/cards-impact.test.ts`, then restored; each anchor found once):
- `c.config.mode === 'local'` to `true`: `drift acceptance 4: {"mode":"remote"}` fails.
- `c.config.mode === 'local'` to `false`: `drift acceptance 4: {"mode":"local"}` fails.
- `resolveBase(root,`, `lastCommitOf(root,`, `changedBetween(root,` each to `process.cwd()`: `drift acceptance 5` fails.
- `GIT_NO_LAZY_FETCH` and `GIT_ALLOW_PROTOCOL` both removed: `drift R3 decision 1` fails.
- equivalent: `GIT_NO_LAZY_FETCH` removed alone, or `GIT_ALLOW_PROTOCOL` removed alone. Each variable alone stops the fetch on git 2.56; the second covers a git that ignores the first.

`git diff --numstat 89977b50 HEAD`, the card file left out (114 lines):
```
1	0	changelog.d/T0-CARD-DRIFT-REPORT.md
2	0	docs/OPERATIONS.md
8	2	src/cli/main.ts
95	6	tests/surface/cards-impact.test.ts
```
Budget, on the card's basis: 234 added and deleted lines against 150, of which 120 are card lines (114 without the card file); the tests took 101 lines against 62 estimated and the card sections 120 against 62, and the coordinator ruled to proceed (advisory budget on the GitHub ship path).
