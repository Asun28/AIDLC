---
id: T0-FM-COMMENT-CUT-QUOTE
title: "`[CARD-FM-COMMENT-CUT]` reports a cut inside a quote, and `[CARD-DOD-QUOTED]` a quoted dod_command (issue 1450)"
status: todo
branch: T0-FM-COMMENT-CUT-QUOTE
worktree: D:\wt\AIDLC\T0-FM-COMMENT-CUT-QUOTE
allow_paths:
  - src/artifacts/frontmatter.ts
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-FM-COMMENT-CUT-QUOTE.md
  - specs/tasks/T0-FM-COMMENT-CUT-QUOTE.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/frontmatter.test.ts tests/surface/fm-comment-fast-path.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a comment that does not start with a hash and a non-blank character cuts a key or list-item value, and the kept text leaves a `"`, `'` or backtick open, `parseCardText` shall report `[CARD-FM-COMMENT-CUT]`.
  - R2. For R1, `parseCardText` shall read a quote mark inside a closed span of another kind as text, as in `"it's"`, and a backslash as a plain character.
  - R3. The R1 finding shall give the key or list item, the comment, the raw value and the kept text, and name the fix: no blank before the hash sign, or `[char]35` in pwsh.
  - R4. WHEN a `[CARD-FM-COMMENT-CUT]` finding names `dod_command`, its fix shall not suggest quoting the value.
  - R5. WHEN the whole `dod_command` that `scalar` returns is one double-quoted span, where a backslash escapes the next character, or one single-quoted span, where `''` is a quote, `parseCardText` shall report `[CARD-DOD-QUOTED]`.
  - R6. The R1 and R5 findings shall block on a card that is neither `merged` nor superseded, and warn otherwise.
  - R7. `parseCardText` shall report a comment that starts with a hash and a non-blank character once, as before, also where its kept text leaves a quote open.
  - R8. `docs/OPERATIONS.md`, paragraph "Card front matter", shall state that (a) an annotation leaving a `"`, `'` or backtick open is reported, (b) a mark inside another kind of closed span is text, and no escape is read, and (c) a cut `dod_command` is fixed with `[char]35`.
  - R9. The paragraph shall state that (d) the card readers do not unquote a value, so no `dod_command` finding suggests quoting, and (e) `[CARD-DOD-QUOTED]` reports a quoted `dod_command`, blocking on a card still to run.
  - R10. `changelog.d/T0-FM-COMMENT-CUT-QUOTE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/surface/card.test.ts :: the GIT-DEADLINE dod_command blocks cut and quoted, and passes with [char]35, as does the template form (issue 1450) [R1] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. tests/surface/card.test.ts :: an annotation that leaves a quote, an apostrophe or a backtick open is reported; a mark inside another kind of span is text (issue 1450) [R1] [R2] [R3] [R7] [dod arm 2]
  - 3. Every other DoD test passes unchanged, the reference-cut and fast-path tests included. [R7] [dod arm 1] [dod arm 2]
  - 4. reviewer-verified against the diff: `referenceCuts` keeps its reference condition and `#\S` guard as first alternatives, and each new `src/` comment cites issue 1450. [R7]
  - 5. reviewer-verified against the diff: the paragraph keeps its pinned sentence verbatim and meets R8 and R9; the fragment meets R10. [R8] [R9] [R10]
  - 6. Attempt evidence: each mutant alone fails a DoD test: the open-quote test, or one mark in it or in the guard; a blank required before the hash in the guard; the `"..."` span; either message; the quote advice for `dod_command`; an anchor, a branch or `''` of the quoted pattern; either severity. [R1] [R2] [R4] [R5] [R6]
depends_on: []
budget: 60
tdd: true
sweep: "git grep -n referenceCuts src tests: frontmatter.ts (definition), card.ts (one call), fm-comment-fast-path.test.ts (unchanged rows)"
forbid:
  - network
  - credentials
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: the lane stops before ship"
non_goals:
  - "unquoting a value in the card readers: R5 refuses a quoted `dod_command` instead"
  - "an escaped quote mark or a prose apostrophe before an annotation: read as open and reported (R2)"
  - "editing an existing card"
diagnosis:
  root_cause: "referenceCuts lists only a comment at a hash and a non-blank character, and scalar keeps a value's quotes."
  same_class: "Every card field reader cuts through stripComment, on the lines referenceCuts walks."
doc_sync: docs/OPERATIONS.md
---

# T0-FM-COMMENT-CUT-QUOTE

## Deliverable
`aidlc cards validate` blocks MyInspection T0-SELFTEST-GIT-DEADLINE's cut and quoted `dod_command` forms, and passes its `[char]35` form and the template form.

## Decision
A quoted `dod_command` blocks: cmd.exe fails on it, and the scaffold pwsh payload reads a single-quoted one as a string and exits 0.
The backtick goes beyond the issue: merged cards lost text inside a code span this way.

## PR summary
### What
`aidlc cards validate` now reports an annotation comment that cuts a value inside a quote or a code span. It also reports a quoted `dod_command`.
### Why / Intent
Issue 1450: a MyInspection `dod_command` lost its closing quote to a `   # note` comment, and its quoted fix ran as one string. Unquoting values in the readers was not chosen.
### How / Behaviour
`referenceCuts` also lists a cut whose kept text leaves a quote, an apostrophe or a backtick open. `parseCardText` adds the fix text and `[CARD-DOD-QUOTED]`.
### System impact
CLI/API/state compatibility: two findings are new; they block a card still to run and warn on others. No stored record changes.
Performance and resource lifetime: one more regular expression a line; no process or file is added.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or grant.
Untrusted input: card text, read with the same readers as before.
Secrets and personal data: Not applicable: messages quote card text only.
Dependency changes: none.
### Tests and review
Two tests in `tests/surface/card.test.ts` pin the cut, quoted, `[char]35` and template forms, and each span kind.
Failure cases: 24 of 25 mutants fail a DoD test; the survivor changes speed only.
Evidence and verification limits: the DoD passed on Windows. The full suite and the build run in CI.
### Risk
Low. Only card validation changes.
Failure and detection: a wrong finding shows in `aidlc cards validate` and `aidlc doctor`.
Rollback and state recovery: revert the commit. It leaves no state.
### Ownership
Card T0-FM-COMMENT-CUT-QUOTE, issue 1450.
### Docs
`docs/OPERATIONS.md`, paragraph "Card front matter"; `changelog.d/T0-FM-COMMENT-CUT-QUOTE.md`.

## Attempt evidence
RED 79a77304: both new tests fail, `+ []` against the expected finding. Survey: no new block on any card of either repository.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | the two issue 1450 tests in `card.test.ts` | pass |
| 3 | the other DoD tests, no line changed | pass |
| 4, 5 | the diff | reviewer |
| 6 | mutants M1-M25, each alone and restored | 24 killed; M11 equivalent: a looser fast-path guard only skips less |
