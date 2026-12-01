---
id: T0-PR-TEMPLATE
title: "PR-TEMPLATE.md defines the nine sections of a pull request text with eleven labelled lines, aidlc init installs it with a GitHub pull request template, and the build narration asks for the lines"
status: merged
branch: T0-PR-TEMPLATE
worktree: D:\wt\AIDLC\T0-PR-TEMPLATE
allow_paths:
  - PR-TEMPLATE.md
  - templates/PR-TEMPLATE.md
  - .github/pull_request_template.md
  - templates/github/pull_request_template.md
  - src/scaffold/init.ts
  - src/loop/card-runner.ts
  - src/delivery/github-ship.ts
  - tests/surface/pr-template.test.ts
  - tests/infra/init.test.ts
  - tests/infra/pr-summary.test.ts
  - tests/scenarios/pr-summary-ask.test.ts
  - tests/scenarios/build-red-narration.test.ts
  - tests/scenarios/dispute-running-attempt.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PR-TEMPLATE.md
  - specs/tasks/T0-PR-TEMPLATE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/pr-template.test.ts tests/infra/init.test.ts tests/infra/pr-summary.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `PR-TEMPLATE.md` at the repository root and `templates/PR-TEMPLATE.md` shall be byte-identical and hold text A of section Exact text, whose `## PR summary` section has the nine headings of `PR_SUMMARY_HEADINGS` (`src/delivery/github-ship.ts:241`) in order and the eleven labelled lines.
  - R2. The `## PR summary` section of text A, read as the section of a card, shall be a section `prBody` (`github-ship.ts:251`) accepts with no `reason`.
  - R3. `.github/pull_request_template.md` and `templates/github/pull_request_template.md` shall be byte-identical and hold text B, whose headings and labels are those of text A in the same order.
  - R4. `aidlc init` shall write `PR-TEMPLATE.md` as it writes `REVIEW.md` (`src/scaffold/init.ts:141`).
  - R5. `aidlc init` shall write `.github/pull_request_template.md` only when the target holds no pull request template that GitHub reads, with `--force` as without it, and otherwise adds `.github/pull_request_template.md (a pull request template exists)` to `skipped` and preserves every existing pull request template.
  - R6. `PR_SUMMARY_ASK` (`src/loop/card-runner.ts:189`) shall read text C.
  - R7. `PR_SUMMARY_MAX` (`github-ship.ts:242`) shall be 6000, and `prBody` accepts and refuses every other section as on main, so no gate reads a labelled line.
  - R8. `docs/OPERATIONS.md` shall name the two files in the Setup sentence of line 13, qualify the `--force` sentence of that line so that it leaves out an existing pull request template, quote text C at line 523, and at line 836 give 6000, `over 6000 characters`, and one sentence that names `PR-TEMPLATE.md` and its labelled lines as author guidance no gate reads; `changelog.d/T0-PR-TEMPLATE.md` states R1 to R7 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/pr-template.test.ts`, new. Each pair of R1 and R3 is byte-identical. `prBody` of a card text that holds the `## PR summary` section of text A returns the trimmed content of the section without its heading line, then the separator and the `Card` line of main, with no `reason`. The labels of text A are the eleven of section Exact text under their four headings, and the headings and labels of text B equal those of text A in order. Fails on main for the missing files. [R1] [R2] [R3] [dod arm 3]
  - 2. `tests/infra/init.test.ts`. `init` into an empty target creates both files with the template bytes, a second run skips both, `--dry-run` reports both and writes neither, and `--cards-dir docs/cards` writes them at the same two paths. Fails on main. [R4] [R5] [dod arm 3]
  - 3. Same file, one row per existing template, each with and without `--force`. `pull_request_template.md`, `PULL_REQUEST_TEMPLATE.MD`, `pull_request_template.txt`, `pull_request_template` and a directory `PULL_REQUEST_TEMPLATE`, each in the root, in `docs/` and in `.github/`. In each row the bytes of the existing entry stay, no `.github/pull_request_template.md` is created beside it, and `skipped` holds the R5 text. A file `pull_request_template_notes.md` is no template, so the file is created. Fails on main. [R5] [dod arm 3]
  - 4. Named contract changes, no other row changed. The constant `PR_SUMMARY_ASK` of `pr-summary-ask.test.ts:9`, `build-red-narration.test.ts:14` and `dispute-running-attempt.test.ts:426` reads text C. `pr-summary.test.ts:67-69` sizes 6000, and `:88` and `:92` size 6001 and expect `over 6000 characters`. The Setup sentence constant of `init.test.ts:168` matches the new line 13. [R6] [R7] [R8] [dod arm 3]
  - 5. RED is behavioural. Items 1 to 3 fail on the missing files and the missing rule, item 4 on the text and the number, none on an import. [dod arm 3]
  - 6. `tests/surface/mirror.test.ts` passes with no new entry in `MIRROR_EXCEPTIONS`. [R1] [R3] [R4] [R5] [dod arm 2]
  - 7. Before SHIP the verify-card-run-writes check gives `in sync`. `card-runner.ts` changes one constant and no write. [R6] [dod arm 3]
  - 8. The docs state R8 and the changelog R1 to R7 (reviewer-verified against the diff, the Setup sentence by item 4). [R8] [dod arm 3]
  - 9. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 415
size_exception: "Owner, in session 2026-12-02 (ruling 2): accepted the 413-line diff of candidate c86f5bd6 plus the two docs/OPERATIONS.md Setup lines its CI repair adds. 22 lines are code; most of the rest is the template text the card requires verbatim."
tdd: true
sweep: "Main 51485a2b. `git grep -n -F 'one to three short sentences under each' -- src tests docs` gives card-runner.ts:189, pr-summary-ask.test.ts:9, build-red-narration.test.ts:14, dispute-running-attempt.test.ts:426, OPERATIONS.md:523. `git grep -n -E '4000|PR_SUMMARY_MAX' -- src/delivery tests/infra/pr-summary.test.ts docs/OPERATIONS.md` gives github-ship.ts:242 and :265, pr-summary.test.ts:67-69, :88 and :92, OPERATIONS.md:523 and :836 (twice). `git grep -n -F 'REVIEW.md' -- src/scaffold tests/infra/init.test.ts tests/surface/mirror.test.ts` gives init.ts:141, init.test.ts:29, :83 and :168, mirror.test.ts:72-73."
forbid: [network, credentials]
non_goals:
  - "a gate, a parser or a refusal that reads a labelled line; if the lines drift, a later card starts with a message to the author"
  - "a tenth heading, a change of `REVIEW.md` or of the review policy version, and reviewer text in a pull request (issue 629)"
  - "a `## PR summary` skeleton in the card template, and a change to the text of an open or merged pull request"
doc_sync: "docs/OPERATIONS.md lines 13, 523 and 836"
---

# T0-PR-TEMPLATE

## Deliverable
The owner's request of 2026-12-01: one template so every pull request has the same structure, the nine sections kept, with the review areas of an enterprise checklist added. The areas that had no place (performance, concurrency, compatibility, failure detection, rollback, dependencies, verification limits) become labelled lines under four of the nine headings. The reviewer's policy `REVIEW.md` does not change.

R5, a pull request template that GitHub reads: an entry in the target's root, `docs/` or `.github/` whose name in lower case is `pull_request_template` or starts with `pull_request_template.`, a file or a directory.

## Exact text
Texts A, B and C are the indented blocks below with the four-space indent removed. They are indented so that no line of this card file reads as a heading of the card: `prBody` takes the first line that reads as the PR summary heading.

### Text A, `PR-TEMPLATE.md`
    # Pull request text

    Every pull request has the nine sections below, in this order. The loop takes them from the
    `## PR summary` section of the card file. A person who opens a pull request by hand gets the same
    headings from `.github/pull_request_template.md`. `REVIEW.md` is the reviewer's policy. This file
    is the author's.

    ## Rules
    - Write for a person who reads the pull request and has not read the card.
    - State what the diff does not show: the reason, the option not taken, how the change fails. Do
      not repeat the diff. Name files only to give the reading order.
    - Write one to three short sentences under a heading, then its labelled lines, one line each.
    - Keep every label. Where a label does not apply, write `Not applicable: <reason>` after it.
      Where a claim has no proof, write `Not verified: <reason>` after it.
    - Stay within 6000 characters and use no at sign.
    - Link to CI and scanner results. Do not copy them, and do not paste reviewer output.

    ## PR summary

    ### What
    The change in behaviour, in one or two sentences. For a changed command or output, give one
    example: the command, and its result before and after.

    ### Why / Intent
    The problem, who has it, and the issue or card. The option not taken, and why.

    ### How / Behaviour
    How it works: the main functions and the rule each one applies. For a change of four or more
    files, name the files in the order to read them.

    ### System impact
    What changes for callers, operators and stored state.
    CLI/API/state compatibility: the commands, options, exit codes, configuration keys and stored records that change, and what an older version or an older record does.
    Performance and resource lifetime: the processes started, the files read and written, the growth with input size, and what is closed, stopped or removed on every path.
    Concurrency and locking: the locks taken, and what two runs at once, an interrupted run and a repeated run do.

    ### Security
    Permissions and trust boundaries: who can run or reach the new path, and what it may read, write or start.
    Untrusted input: each new input (a path, an argument, an environment variable, file content, tool output) and how it is validated or encoded.
    Secrets and personal data: what reaches logs, errors, records and the pull request.
    Dependency changes: the packages added, removed or updated, with licence and known vulnerabilities.

    ### Tests and review
    The tests added or changed, and what each one proves.
    Failure cases: the failing inputs and failure paths that have a test.
    Evidence and verification limits: the DoD command and its result, the commit and the environment it ran on, and what was not run and why.

    ### Risk
    The level (low, medium or high) and the reason.
    Failure and detection: how it fails in use, and the exit code, message, log or doctor entry that shows it.
    Rollback and state recovery: the revert or the setting that turns it off, the state the change leaves behind, and how to restore it.

    ### Ownership
    The card, the goal and the issue.

    ### Docs
    The documents updated, or `Not applicable: <reason>`.

### Text B, `.github/pull_request_template.md`
    <!-- The nine sections of PR-TEMPLATE.md. Keep every heading and label. Where a label does not apply, write "Not applicable: <reason>" after it. -->

    ### What

    ### Why / Intent

    ### How / Behaviour

    ### System impact
    CLI/API/state compatibility:
    Performance and resource lifetime:
    Concurrency and locking:

    ### Security
    Permissions and trust boundaries:
    Untrusted input:
    Secrets and personal data:
    Dependency changes:

    ### Tests and review
    Failure cases:
    Evidence and verification limits:

    ### Risk
    Failure and detection:
    Rollback and state recovery:

    ### Ownership

    ### Docs

### Text C, `PR_SUMMARY_ASK`
The text of main with two changes. `at most 4000 characters` reads `at most 6000 characters`, and one sentence is added directly before `The GitHub ship path makes it`. The whole text, with the indent removed:

    When allow_paths lists this card file, write a `## PR summary` section in it before the final DoD run, for a person who reads the pull request: the headings `### What`, `### Why / Intent`, `### How / Behaviour`, `### System impact`, `### Security`, `### Tests and review`, `### Risk`, `### Ownership` and `### Docs` in that order, one to three short sentences under each, in ASD-STE100 style (at most 20 words a sentence, active voice, one meaning for each word) and New Zealand spelling, at most 6000 characters and no `@`. Where the repository holds `PR-TEMPLATE.md`, add each labelled line it names under its heading, with its answer, or with `Not applicable` or `Not verified` and the reason. The GitHub ship path makes it the text of the pull request it creates. Correct it on every repair.

A repository installed before this card has no `PR-TEMPLATE.md`, and the rest of the text asks for what it asked before.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
Every pull request now has one structure. `PR-TEMPLATE.md` gives the nine sections and eleven labelled lines, and `aidlc init` installs it with a GitHub pull request template.

### Why / Intent
The owner asked on 2026-12-01 for one template, with the review areas of an enterprise checklist. A tenth heading was not taken, because `prBody` accepts exactly nine.

### How / Behaviour
`initProject` writes `PR-TEMPLATE.md` as it writes `REVIEW.md`. It writes `.github/pull_request_template.md` only when no template that GitHub reads exists. The build narration asks for the labelled lines, and the summary limit is 6000 characters.
Read in this order: `templates/PR-TEMPLATE.md`, `templates/github/pull_request_template.md`, `src/scaffold/init.ts`, `src/loop/card-runner.ts`, `src/delivery/github-ship.ts`.

### System impact
Downstream repositories get two new files from `aidlc init`.
CLI/API/state compatibility: `aidlc init` adds one created path and one skipped text. A summary of 4001 to 6000 characters now becomes the pull request text. No stored record changes.
Performance and resource lifetime: init reads three directory listings more. It starts no process.
Concurrency and locking: Not applicable: init takes no lock, and a repeated run skips both files.

### Security
Permissions and trust boundaries: Not applicable: init writes only in the target, as before.
Untrusted input: entry names of the target directories; init compares them in lower case only and never opens them.
Secrets and personal data: Not applicable: the templates hold no data.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/pr-template.test.ts` proves the copies, the `prBody` acceptance and the labels. `tests/infra/init.test.ts` proves the install rule.
Failure cases: each existing template form in the root, `docs/` and `.github/`, with and without `--force`; names that are no template; `docs` or `.github` as a file in a dry run.
Evidence and verification limits: the DoD result is in Attempt evidence. The full suite runs in CI only.

### Risk
Low. The change adds files and a text; no gate reads a labelled line.
Failure and detection: a wrong probe shows as a second template in `.github/`, or as the R5 text in the `skipped` list of `aidlc init --json`.
Rollback and state recovery: revert the commit. Delete the two installed files by hand; init leaves no other state.

### Ownership
Card T0-PR-TEMPLATE, goal g-20261201125449-5ff6e0, the owner's request of 2026-12-01.

### Docs
`docs/OPERATIONS.md` Setup, PR summary instruction and Pull request text; `changelog.d/T0-PR-TEMPLATE.md`.

## Attempt evidence

Attempt 1. RED commit `eb29526f` (tests only, on base 05dd6c16): `node --test` of the six changed test files gave `# tests 65`, `# pass 39`, `# fail 26`. The failures: ENOENT on `PR-TEMPLATE.md` and `templates/PR-TEMPLATE.md` (pr-template.test.ts), `PR-TEMPLATE.md created` and `./pull_request_template.md force=false: skipped holds the R5 text` (init.test.ts), the Setup sentence (init.test.ts acceptance 4), the 6000 sizes (pr-summary.test.ts), and the text C narration in pr-summary-ask, build-red-narration and dispute-running-attempt. None failed on an import.

GREEN commit `c4fedde9`. DoD command (`dod_command` of this card), exit 0, raw TAP summary lines:

```
npm run check:tree:
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5745.0522
node --test (the eight files of the DoD):
# tests 104
# suites 10
# pass 104
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 34351.3985
```

Per file, `node --test <file>`, each exit 0:

```
tests/surface/pr-template.test.ts: # tests 3 # pass 3 # fail 0 # skipped 0 # duration_ms 575.2111
tests/infra/init.test.ts: # tests 17 # pass 17 # fail 0 # skipped 0 # duration_ms 9825.2946
tests/infra/pr-summary.test.ts: # tests 14 # pass 14 # fail 0 # skipped 0 # duration_ms 1093.9049
tests/scenarios/pr-summary-ask.test.ts: # tests 4 # pass 4 # fail 0 # skipped 0 # duration_ms 2168.0007
tests/scenarios/build-red-narration.test.ts: # tests 4 # pass 4 # fail 0 # skipped 0 # duration_ms 1386.3704
tests/scenarios/dispute-running-attempt.test.ts: # tests 24 # pass 24 # fail 0 # skipped 0 # duration_ms 15208.8504
tests/scenarios/fault-points.test.ts: # tests 34 # pass 34 # fail 0 # skipped 0 # duration_ms 31559.496
tests/surface/changelog-fragments.test.ts: # tests 4 # pass 4 # fail 0 # skipped 0 # duration_ms 2395.0584
tests/surface/mirror.test.ts: # tests 11 # pass 11 # fail 0 # skipped 0 # duration_ms 623.5577
tests/surface/templates.test.ts: # tests 91 # pass 91 # fail 0 # skipped 0 # duration_ms 744.0203
```

`git diff --stat 05dd6c16 c4fedde9`:

```
 .github/pull_request_template.md                | 30 ++++++++
 PR-TEMPLATE.md                                  | 57 +++++++++++++++
 changelog.d/T0-PR-TEMPLATE.md                   |  1 +
 docs/OPERATIONS.md                              |  6 +-
 specs/tasks/T0-PR-TEMPLATE.md                   | 40 +++++++++++
 src/delivery/github-ship.ts                     |  2 +-
 src/loop/card-runner.ts                         |  2 +-
 src/scaffold/init.ts                            | 18 +++++
 templates/PR-TEMPLATE.md                        | 57 +++++++++++++++
 templates/github/pull_request_template.md       | 30 ++++++++
 tests/infra/init.test.ts                        | 96 ++++++++++++++++++++++++-
 tests/infra/pr-summary.test.ts                  | 10 +--
 tests/scenarios/build-red-narration.test.ts     |  2 +-
 tests/scenarios/dispute-running-attempt.test.ts |  2 +-
 tests/scenarios/pr-summary-ask.test.ts          |  2 +-
 tests/surface/pr-template.test.ts               | 72 +++++++++++++++++++
 16 files changed, 413 insertions(+), 14 deletions(-)
```

Code is 22 lines; the four template files (174 lines) are the card's Exact text, and the template bytes equal the card's texts A and B with the indent removed (checked by diff).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/pr-template.test.ts`, 3 tests | pass 3, fail 0 |
| 2 | `tests/infra/init.test.ts`, T0-PR-TEMPLATE acceptance 2 (three tests, and the dry run over a file `docs` or `.github`) | pass |
| 3 | `tests/infra/init.test.ts`, T0-PR-TEMPLATE acceptance 3 (15 rows times two `--force` values; two non-template names in three places) | pass |
| 4 | constants of `pr-summary-ask.test.ts:9`, `build-red-narration.test.ts:14`, `dispute-running-attempt.test.ts:426` read text C; `pr-summary.test.ts:67-69` 6000, `:88` and `:92` 6001 and `over 6000 characters`; `init.test.ts` SETUP matches line 13 | pass (per file above) |
| 5 | RED commit `eb29526f`: 26 failures on missing files, the rule, the text and the number, none on an import | as stated above |
| 6 | `tests/surface/mirror.test.ts` with no new `MIRROR_EXCEPTIONS` entry | pass 11, fail 0 |
| 7 | verify-card-run-writes: `card-runner.ts` changes the constant `PR_SUMMARY_ASK` only, no write; `node --test tests/scenarios/fault-points.test.ts` passes | in sync |
| 8 | `docs/OPERATIONS.md` lines 13, 523, 836; `changelog.d/T0-PR-TEMPLATE.md` | reviewer-verified |
| 9 | `npm run typecheck` exit 0; `npm run check:tree` pass 102 | pass |

Guard sweep (each guard loosened in turn, the test file run, then restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| `^` of `/^pull_request_template(\.\|$)/` | no `^` | init.test.ts acceptance 3, non-template names (`old_pull_request_template.md`) |
| `(\.\|$)` | removed | acceptance 3, non-template names (`pull_request_template_notes.md`) |
| `\.` | `.` | acceptance 3, non-template names |
| `\|$` | `\.` only | acceptance 3, existing template rows (bare `pull_request_template`) |
| `name.toLowerCase()` | `name` | acceptance 3, existing template rows (upper case) |
| directory `''` (root) | dropped | acceptance 3, existing template rows |
| directory `docs` | dropped | acceptance 3, existing template rows |
| directory `.github` | dropped | acceptance 2 (second run) and acceptance 3 |
| `existsSync(abs)` | dropped | 14 init tests (ENOENT on a missing `docs/`) |
| `statSync(abs).isDirectory()` | dropped | acceptance 2, dry run over a file `docs` or `.github` |
| probe applies with `--force` | `!options.force &&` added | acceptance 3, existing template rows with `--force` |
| `PR_SUMMARY_MAX = 6000` | 6001 | pr-summary.test.ts acceptance 2 (6001 characters) |
| `PR_SUMMARY_MAX = 6000` | 5999 | pr-summary.test.ts acceptance 1 (6000 characters) and acceptance 2 |

Attempt 2 (CI repair, after the owner's ruling 2 of 2026-12-02 and `card continue`). CI run 46656729755 of candidate c86f5bd6 (PR 723) failed one test: `tests/surface/readme.test.ts:152`, T1-INIT-SURFACE acceptance 2, `- '.github/pull_request_template.md'` and `- 'PR-TEMPLATE.md'` missing from the Setup path list of `docs/OPERATIONS.md`. Cause: that test was not in the DoD, and the card's sweep did not grep the list. Repair: merge of origin/main 89843ef2 (`dfb524c2`, no conflict), then commit `24c6bd28` adds the two paths to the list. `git diff --stat dfb524c2 24c6bd28`:

```
 docs/OPERATIONS.md | 2 ++
 1 file changed, 2 insertions(+)
```

`node --test tests/surface/readme.test.ts`, exit 0:

```
# tests 22
# pass 22
# fail 0
# skipped 0
# duration_ms 373.1841
```

`node --test` of every test file that names `OPERATIONS.md` (`grep -rl "OPERATIONS.md" tests`, 86 files) plus `pr-template`, `pr-summary`, `pr-summary-ask`, `build-red-narration`, `changelog-fragments` and `mirror`, exit 0:

```
# tests 2376
# pass 2360
# fail 0
# skipped 16
# duration_ms 516508.8854
```

The 16 skips are platform skips on Windows (case folding, symbolic links, POSIX-only rows, chmod, a git feature).

DoD command, exit 0, on `24c6bd28`:

```
npm run check:tree:
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3371.2135
node --test (the eight files of the DoD):
# tests 104
# suites 10
# pass 104
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 32977.8517
```

The repair adds no guard and changes no code, so the guard sweep above stands. Acceptance item 8 now also rests on `readme.test.ts` for the Setup path list.
