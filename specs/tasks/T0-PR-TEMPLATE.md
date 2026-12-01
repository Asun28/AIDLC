---
id: T0-PR-TEMPLATE
title: "PR-TEMPLATE.md defines the nine sections of a pull request text with eleven labelled lines, aidlc init installs it with a GitHub pull request template, and the build narration asks for the lines"
status: todo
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
budget: 150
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
