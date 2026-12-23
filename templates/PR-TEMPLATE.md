# Pull request text

Every pull request has the nine sections below, in this order. The loop takes them from the
`--pr-summary` text of the successful attempt where the build directive asks for it, else from the `## PR summary` section of the card file. A person who opens a pull request by hand gets the same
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
