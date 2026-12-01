---
id: T0-STE-WRITING-RULE
title: "The Writing density section of both CLAUDE.md copies states STE-inspired targets for new prose in cards and docs"
status: todo
branch: T0-STE-WRITING-RULE
worktree: D:\wt\AIDLC\T0-STE-WRITING-RULE
allow_paths:
  - CLAUDE.md
  - templates/CLAUDE.aidlc.md
  - changelog.d/T0-STE-WRITING-RULE.md
  - specs/tasks/T0-STE-WRITING-RULE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/claude-md-size.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/templates.test.ts tests/infra/init-cli-path.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `CLAUDE.md` and `templates/CLAUDE.aidlc.md` shall each end with one empty line and the five lines of the section `Rule text`, after the line `find it in text you are editing.`.
  - R2. Every other line of the two files shall stay as on main.
  - R3. `changelog.d/T0-STE-WRITING-RULE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. Both files end with the lines of R1, character for character, and the candidate changes them by insertions only (reviewer-verified against the diff). [R1] [R2]
  - 2. `tests/surface/claude-md-size.test.ts` passes with no line changed, so `CLAUDE.md` has at most 200 lines, and `tests/surface/claude-md-dupes.test.ts` passes with no line changed, so `CLAUDE.md` has fewer than 199 lines (198 after this card). [R1] [dod arm 3]
  - 3. `tests/surface/mirror.test.ts` and `tests/surface/prose.test.ts` pass inside `npm run check:tree`, so `CLAUDE.md` ends with the template and holds no banned character. [R1] [dod arm 2]
  - 4. The changelog fragment holds its one line. [R3] [dod arm 3]
  - 5. The typecheck is clean. [dod arm 1]
depends_on: []
budget: 20
tdd: false
sweep: "Main at b57b6c8f. `### Writing density` is the last section of `CLAUDE.md` (line 183, 192 lines in all) and of `templates/CLAUDE.aidlc.md` (line 69, 78 lines); both end with `find it in text you are editing.`. `tests/surface/mirror.test.ts:76` and `tests/infra/stray-processes.test.ts:644` require `CLAUDE.md` to end with the template verbatim; `tests/surface/claude-md-size.test.ts:12` and `tests/infra/stray-processes.test.ts:643` cap it at 200 lines, so the file goes to 199. `git grep -n -e 'find it in text you are editing' -e 'Writing density' -- tests src` names only `tests/surface/prose.test.ts:13`, a comment. `tests/surface/templates.test.ts:371` and `tests/infra/init-cli-path.test.ts:170` read other sections of the template. `src/scaffold/init.ts:165` appends the template to a downstream CLAUDE.md that has no aidlc section."
forbid: [network]
non_goals:
  - "a rewrite of any existing sentence of `CLAUDE.md`, a card, a doc or a template"
  - "a check of these targets in `aidlc cards validate` or a test of prose style (a gate brings false refusals)"
  - "a change to `REVIEW.md` or to what the reviewer blocks on"
hygiene: "Plan `plans/ste-writing.md`, agreed by the coordinator and Codex gpt-6-astra in two rounds on 2026-12-02 on the owner's request. Text only, so `tdd: false`. Codex round 1: name the rules 'STE-inspired', since '80% strictness' has no defined meaning; keep conditions, exceptions and exact terms over shortness; name the 40-word EARS exception that T0-STE-CARD-ITEMS uses."
doc_sync: none
---

# T0-STE-WRITING-RULE

## Deliverable
Both `CLAUDE.md` copies state STE-inspired targets for new prose in cards and docs. Every session and subagent loads `CLAUDE.md`, so the targets reach every writer.

## Rule text
The five lines, after one empty line at the end of `### Writing density` in both files:

```
New card/doc prose, not chat/console output: STE-inspired targets. Result
first. One action or fact per sentence. At most 25 words a sentence (literal
= 1); 40 per EARS requirement. Name actors in active voice. One term per
thing. No openers or recaps. Keep needed conditions, exceptions and exact
terms over brevity. Targets, not gates or reason to rewrite old prose.
```

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/claude-md-size.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/templates.test.ts tests/infra/init-cli-path.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The Writing density section of `CLAUDE.md` and `templates/CLAUDE.aidlc.md` gets six new lines. The lines state STE-inspired targets for new prose in cards and docs.

### Why / Intent
The owner asked for STE-inspired writing targets on 2026-12-02. Every session and subagent loads `CLAUDE.md`, so the targets reach every writer.

### How / Behaviour
The change appends one empty line and the six lines of the card's Rule text to both files. No existing line changes.

### System impact
`aidlc init` appends the template to a downstream `CLAUDE.md`, so new installs get the targets. No code changes.

### Security
The change adds text only. It adds no secret, command or permission.

### Tests and review
The size, mirror, prose, templates, init and changelog tests pass. R3 review checks the diff for insertions only.

### Risk
The risk is low. `CLAUDE.md` goes to 199 lines, and the size test allows 200.

### Ownership
The aidlc maintainers own both files. The card T0-STE-WRITING-RULE carries the change.

### Docs
`changelog.d/T0-STE-WRITING-RULE.md` records the change. No other doc names the Writing density section.

## Attempt evidence

### Attempt 1

Base `2f90032d` (origin/main). `tdd: false` (text only, card hygiene), so no RED receipt. The change adds no guard (no bound, regex, filter or early return), so the guard sweep has no entry.

`git diff --numstat` (changelog fragment added with `git add -N`), card file excluded:

```
7	0	CLAUDE.md
1	0	changelog.d/T0-STE-WRITING-RULE.md
7	0	templates/CLAUDE.aidlc.md
```

`git diff --stat`: ` 3 files changed, 15 insertions(+)` (budget 20). Deleted lines in `git diff -U0` of `CLAUDE.md`: 0; of `templates/CLAUDE.aidlc.md`: 0. `wc -l CLAUDE.md`: `199 CLAUDE.md`.

DoD command: exit 0. `npm run typecheck` clean. `npm run check:tree` summary:

```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 3649.5466
```

The four DoD test files together:

```
# tests 109
# pass 109
# fail 0
# skipped 0
# duration_ms 2955.4424
```

Per file (`node --test <file>`):

```
== tests/surface/mirror.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 372.8906
== tests/surface/prose.test.ts
# tests 21
# pass 21
# fail 0
# skipped 0
# duration_ms 414.1781
== tests/surface/claude-md-size.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 250.8919
== tests/surface/templates.test.ts
# tests 91
# pass 91
# fail 0
# skipped 0
# duration_ms 539.0475
== tests/infra/init-cli-path.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 3038.4198
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1198.1734
== tests/infra/stray-processes.test.ts
# tests 22
# pass 21
# fail 0
# skipped 1
# duration_ms 5077.3954
```

`tests/infra/stray-processes.test.ts` is outside the DoD; it was run because lines 643 and 644 read `CLAUDE.md` (card sweep).

| Item | Proof | Result |
|---|---|---|
| 1 | `git diff` of both files: 7 insertions, 0 deletions each, the empty line then the six Rule text lines after `find it in text you are editing.` | pass (reviewer verifies) |
| 2 | `tests/surface/claude-md-size.test.ts`, unchanged; `CLAUDE.md` has 199 lines | 4/4 pass |
| 3 | `tests/surface/mirror.test.ts` and `tests/surface/prose.test.ts` inside `npm run check:tree` | 102/102 pass |
| 4 | `tests/surface/changelog-fragments.test.ts`; fragment holds one line | 4/4 pass |
| 5 | `npm run typecheck` | exit 0 |
