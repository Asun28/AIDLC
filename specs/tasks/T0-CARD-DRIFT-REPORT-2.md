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

## PR summary

### What
The JSON of `aidlc cards impact <id>` gains the key `drift`. It names the `allow_paths` files that changed on the base since the last commit of the card file. Before: no such key. After, on a base with one later change: `"drift": {"status": "compared", "base": "<id>", "basis": "<id>", "changed": ["src/target.ts"], "notCompared": []}`.

### Why / Intent
A card written days before its run can cite files that other merges have changed since. The card writer needs a list of those files to re-check the card. This card replaces T0-CARD-DRIFT-REPORT, whose CI repair needed a third R3 decision. A fetch before the comparison was not taken: the command reads only local refs and writes nothing.

### How / Behaviour
`src/cli/main.ts` resolves the base with `GitProbe.resolveBase` in the checkout whose cards it read. In `mode: local` the local branch comes first. It passes that commit, the card file and `allow_paths` to `cardDrift`. `cardDrift` returns `compared`, or `unknown` with the reason `base`, `card` or `compare`. Each drift git read runs with `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`, so a partial clone fetches nothing.

### System impact
Callers of the JSON form get one more key. The text form and the exit code do not change.
CLI/API/state compatibility: the JSON of `aidlc cards impact` adds `drift`. No option, configuration key or stored record changes.
Performance and resource lifetime: the command starts up to four more `git` processes. Each ends before the output.
Concurrency and locking: Not applicable: the command takes no lock and writes no file or ref.

### Security
Permissions and trust boundaries: the new reads run git in the checkout the command already reads. Lazy fetch and every transport are off, so no read reaches a remote or asks for credentials.
Untrusted input: the card id and `allow_paths` reach git as arguments after `--`, with `--literal-pathspecs`, never through a shell.
Secrets and personal data: Not applicable: the output holds commit ids and repository paths only.
Dependency changes: Not applicable: no package is added, removed or updated.

### Tests and review
Ten new tests in `tests/surface/cards-impact.test.ts` cover acceptance 1 to 5 and 7. The four whole-report tests now expect `drift` as a literal.
Failure cases: a card file not committed, a repository with no base ref, a lost tree object and a partial clone each give `unknown`. A `docs/` item is in `notCompared`.
Evidence and verification limits: the DoD, now with `tests/surface/cli-cwd-paths.test.ts`, passed on Windows with Node 22. The full suite and the build run in CI.

### Risk
Low. The change adds one read-only key to one command.
Size: 295 added and deleted lines against the declared budget of 150 and the estimated 231. This card's own sections take 181; the code, tests, docs and fragment take 114. On the GitHub ship path the budget is advisory.
Failure and detection: a wrong base shows as a `base` id that differs from `git rev-parse` of the base ref. A git failure shows as `unknown`.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-CARD-DRIFT-REPORT-2, goal g-20261202075626-d65592. It replaces T0-CARD-DRIFT-REPORT (PR 754, not merged).

### Docs
`docs/OPERATIONS.md` gains the paragraph `Card drift`. `changelog.d/T0-CARD-DRIFT-REPORT-2.md` holds the changelog line.

## Attempt evidence

This card carries the candidate of T0-CARD-DRIFT-REPORT; its History section lists the lineage. Merge of origin/main d9152c18 (adbb2412 with the card): fea0055a, no conflict. Carry commit: 6dadc691 (predecessor card restored to main, fragment renamed, paragraph id changed). `src/cli/main.ts` and `tests/surface/cards-impact.test.ts` are as at 1150d46c, the predecessor's last candidate.

| Item | Proof | Result |
|---|---|---|
| 1 | `drift acceptance 1` in `tests/surface/cards-impact.test.ts` | pass; RED at ae55b744 |
| 2 | `drift acceptance 2` (three tests: reason `card`, `base`, `compare`) | pass; RED at ae55b744 |
| 3 | `drift acceptance 3` | pass; RED at ae55b744 |
| 4 | `drift acceptance 4` (three tests: `local`, `remote`, `local` with `origin/main`) | pass; RED at ae55b744 |
| 5 | `drift acceptance 5` | pass; RED at ae55b744 |
| 6 | the four whole-report tests (`acceptance 1` JSON, `acceptance 2` worktree, `acceptance 3` no tests entry, `acceptance 3` tests link); `git init -q -b main`; helper import | pass; RED at ae55b744 |
| 7 | `drift R3 decision 1: a partial clone with missing history trees ...` | pass; RED at b29a68ad |
| 8 | `tests/surface/cli-cwd-paths.test.ts`, no line changed (not in the numstat below) | pass, DoD arm 2 |
| 9 | the text-form test, `card-impact`, `git-drift`, `git`, `cards-validate-one`, `cli-inprocess`, `edge-scope`; no line changed (not in the numstat) | pass, DoD arm 2 |
| 10 | `docs/OPERATIONS.md` +2 lines: blank line and the paragraph at :99, after `Replaced cards` at :97; the fragment line | reviewer-verified; `changelog-fragments.test.ts` pass |
| 11 | `git diff origin/main -- specs/tasks/T0-CARD-DRIFT-REPORT.md` is empty; no other card file in the numstat | reviewer-verified |
| 12 | `npm run typecheck` with `check:tree` | pass, DoD arm 1 |

RED, `node --test tests/surface/cards-impact.test.ts` at ae55b744 (13 failures, each `drift` absent from the JSON), carried from the predecessor:
```
# tests 20
# pass 7
# fail 13
# skipped 0
# duration_ms 13180.9066
```

RED of the partial-clone test at b29a68ad (git fetched the missing tree and gave `compared`), carried:
```
# tests 1
# pass 0
# fail 1
# skipped 0
# duration_ms 2545.4253
```

Final DoD on the tree of 6dadc691, exit 0 (one run of the whole `dod_command`):
```
# tests 148
# suites 7
# pass 145
# fail 0
# cancelled 0
# skipped 3
# todo 0
# duration_ms 47386.1557
```
Each file of arm 2 alone, `node --test <file>`, each exit 0:
`tests/surface/cards-impact.test.ts (exit 0)`:
```
# tests 21
# pass 21
# fail 0
# skipped 0
# duration_ms 18630.5647
```
`tests/surface/card-impact.test.ts (exit 0)`:
```
# tests 47
# pass 47
# fail 0
# skipped 0
# duration_ms 160.1744
```
`tests/infra/git-drift.test.ts (exit 0)`:
```
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 2907.1945
```
`tests/infra/git.test.ts (exit 0)`:
```
# tests 9
# pass 9
# fail 0
# skipped 0
# duration_ms 1528.5892
```
`tests/surface/cards-validate-one.test.ts (exit 0)`:
```
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 6422.3477
```
`tests/infra/cli-inprocess.test.ts (exit 0)`:
```
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 20513.3629
```
`tests/surface/edge-scope.test.ts (exit 0)`:
```
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 351.3869
```
`tests/surface/cli-cwd-paths.test.ts (exit 0)`:
```
# tests 25
# pass 22
# fail 0
# skipped 3
# duration_ms 33832.2127
```
`tests/surface/changelog-fragments.test.ts (exit 0)`:
```
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1186.0076
```
The three skips of `cli-cwd-paths.test.ts` are Windows skips on main: mode 0o000, a file link (EPERM), a POSIX path.
Full suite `npm test` on the same tree, exit 0: `tests 7036`, `pass 6994`, `fail 0`, `skipped 42` (spec reporter).

Guard sweep, rerun on this branch (each mutant of `src/cli/main.ts` run against `tests/surface/cards-impact.test.ts`, then restored; each anchor found once):
- `c.config.mode === 'local'` in the `resolveBase` call to `true`: `drift acceptance 4: {"mode":"remote"}` fails.
- the same to `false`: `drift acceptance 4: {"mode":"local"}` fails.
- `resolveBase(root,`, `lastCommitOf(root,`, `changedBetween(root,`, each alone to `process.cwd()`: `drift acceptance 5` fails each time.
- `GIT_NO_LAZY_FETCH` and `GIT_ALLOW_PROTOCOL` both removed: `drift R3 decision 1` fails.
- equivalent: `GIT_NO_LAZY_FETCH` removed alone, or `GIT_ALLOW_PROTOCOL` removed alone (both runs pass). Each variable alone stops the fetch on git 2.56.1; the second covers a git that ignores the first.

`git diff --numstat origin/main HEAD` at the evidence commit:
```
1	0	changelog.d/T0-CARD-DRIFT-REPORT-2.md
2	0	docs/OPERATIONS.md
181	0	specs/tasks/T0-CARD-DRIFT-REPORT-2.md
8	2	src/cli/main.ts
95	6	tests/surface/cards-impact.test.ts
```
Budget: 295 added and deleted lines against the declared 150 and the estimated 231. Of these, 181 are the sections of this card and 114 are the carried change (`src/cli/main.ts` 10, tests 101, docs and fragment 3). The budget is advisory on the GitHub ship path.
