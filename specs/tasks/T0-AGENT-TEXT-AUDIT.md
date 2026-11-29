---
id: T0-AGENT-TEXT-AUDIT
title: "The reviewer agent description says when the agent runs R3, and the verify skill states the CLOSE fault point without its history"
status: merged
branch: T0-AGENT-TEXT-AUDIT
worktree: D:\wt\AIDLC\T0-AGENT-TEXT-AUDIT
allow_paths:
  - .claude/agents/reviewer.md
  - templates/claude/agents/reviewer.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - tests/surface/agent-text-audit.test.ts
  - changelog.d/T0-AGENT-TEXT-AUDIT.md
  - specs/tasks/T0-AGENT-TEXT-AUDIT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.claude/agents/reviewer.md` and `templates/claude/agents/reviewer.md` shall each have the `description` value `Independent read-only code reviewer applying REVIEW.md to one candidate diff. Use for the formal R3 review of a card or PR only where formalReview.command is empty; where it is set, aidlc review r3 runs R3 and this agent reviews nothing. Never for the agent that wrote the code.` on line 3. No other line of either file shall change, and the two files shall stay identical.
  - R2. In `.claude/skills/verify-card-run-writes/SKILL.md`, section Coverage, the parenthesis after `card next` at SHIP after the R3 pass shall read `(ship to CLOSE; its `CARD_STATE` BUILD to CLOSE is owed in the CLOSE write and appended after it, through the runner's write wrappers `updateRun` and `saveRun`, so that append is a fault point after the write)`, with line breaks placed freely. The section shall hold neither `since card` nor `instead of before`. Every other sentence of the file, its coverage record and its `Sync commit` line shall stay as they are.
  - R3. `changelog.d/T0-AGENT-TEXT-AUDIT.md` shall hold one entry for this card with the text `the reviewer agent description, in both copies, now says the agent runs the formal R3 review only where formalReview.command is empty and that aidlc review r3 runs R3 where it is set.`
acceptance:
  - 1. `tests/surface/agent-text-audit.test.ts`, new file, reads both reviewer agent copies and asserts that the one line of each that starts with `description` and a colon holds the R1 value exactly. RED on main on that equality, where both copies say `Use for the formal R3 review of a card or PR; never for the agent that wrote the code.` [R1] [dod arm 3]
  - 2. Same file, the Coverage section of the verify skill, with each run of white space collapsed to one space, includes the R2 parenthesis. RED on main on that assertion. [R2] [dod arm 3]
  - 3. Same file, two more tests on the same collapsed section, one for each excerpt, so that each shows its own RED on main. The first asserts the section does not include `since card`, the second that it does not include `instead of before`. [R2] [dod arm 3]
  - 4. Same file, `fragmentEntry(root, 'T0-AGENT-TEXT-AUDIT')` from `tests/infra/changelog.ts` gives the R3 text. Add this test after the RED of items 1 to 3 is recorded. [R3] [dod arm 3]
  - 5. `tests/surface/templates.test.ts`, `tests/surface/prose.test.ts` and `tests/surface/changelog-fragments.test.ts` pass unchanged, and `git diff origin/main --stat -- tests/` lists only the new file. [R1] [R2] [R3] [dod arm 3]
  - 6. Mutation check in the attempt evidence, each change made, the new test file run directly and its assertion failure recorded, then restored before the full DoD. The old description put back in the template copy alone fails item 1. `since card T0-CARD-STATE-STORED` put back in the skill fails the first test of item 3, and `instead of before the ship's intent` put back fails the second. [R1] [R2] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes, which runs `tests/surface/mirror.test.ts` on the two reviewer copies. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 60
tdd: true
sweep: "Prompt audit of 2026-11-29, findings P1 and P2, main at 59bd8d92. Line 3 of `.claude/agents/reviewer.md` and of its template copy says `Use for the formal R3 review of a card or PR` (b9457c9e, 2026-09-11). `CLAUDE.md:162-164`, which `templates/CLAUDE.aidlc.md` repeats, says to review a candidate only through the configured gates and to run no other review of it (f994389c, 2026-11-14). This repository sets `formalReview.command` (`aidlc.config.json:97-99`), so `aidlc review r3` runs R3 here. With the command empty the reviewer role writes the verdict that the ship path reads at `<worktree>/.review/<branch>.json` (`docs/ARCHITECTURE.md:237`), and that is the case the new description keeps. No file under `src/` and no `aidlc.config.json` names the agent or passes `--agent`. The verify skill sentence is `.claude/skills/verify-card-run-writes/SKILL.md:28-31` (4ed4d2f7, 2026-11-27), and the skill has no template copy. No file under `tests/`, `docs/` or `specs/` other than this card holds the old description sentence or the words `since card T0-CARD-STATE-STORED`. `tests/surface/templates.test.ts:55-65` reads the frontmatter keys of the reviewer and `:398-447` reads the verify skill (ASCII, at most 8,000 bytes, ten headings). The edit makes the skill shorter. Both excerpts stand once in the skill, at `:28` and `:31`, inside the parenthesis R2 replaces. The change adds no guard, so the guard sweep has no row and item 6 takes its place. The card changes no file the verify skill covers, so its check is not due at SHIP and the sync commit does not move. `docs/OPERATIONS.md:489` and `:601` describe rules in the body of the reviewer agent, which this card leaves as it is, so no document changes."
forbid: [network, changing the tools model effort or body of the reviewer agent, changing a file the verify skill covers, moving the sync commit]
non_goals:
  - "the wrong-test wording in CLAUDE.md, implementer.md, card-loop.md and the tdd skill"
  - "the `aidlc evidence retain` line of card-loop.md and the `task-loop` references"
  - "any file under the user's own `.claude` directory"
---

# T0-AGENT-TEXT-AUDIT

## Deliverable
Two text changes from the prompt audit of 2026-11-29. The reviewer agent description, in both copies, says that the agent runs the formal R3 review only where `formalReview.command` is empty. The Coverage section of the `verify-card-run-writes` skill states where the `CARD_STATE` append of a ship to CLOSE is a fault point, without the card that moved it. One new test file holds both texts and the changelog entry.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The reviewer agent description now says when the agent runs the formal R3 review. Both copies hold the same line. The verify skill states one fault point without its history.

### Why / Intent
A prompt audit on 2026-11-29 found two texts that no longer fit. The old description offered the agent for every R3 review. `CLAUDE.md` permits a review only through the configured gate.

### How / Behaviour
The description names the case that remains: `formalReview.command` is empty. Where the command is set, `aidlc review r3` runs R3 and the agent reviews nothing. The Coverage sentence keeps its facts and drops the card name.

### System impact
`aidlc init` installs the new description in a downstream repository. No source file changes. The skill file becomes shorter.

### Security
No security impact. The reviewer agent keeps its read-only tools.

### Tests and review
New file `tests/surface/agent-text-audit.test.ts` with six tests. RED at 6cfbc725 on five assertions. Three mutations each failed the tests that the card names.

### Risk
Low. The new description tells a session not to start the agent where a review command is set. That is the intent.

### Ownership
Card T0-AGENT-TEXT-AUDIT, from the prompt audit of 2026-11-29.

### Docs
No document changes. One changelog fragment records the new description.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | two `acceptance 1` tests, one for each reviewer copy: line 3 equals the R1 description and one line starts with `description:`. RED at 6cfbc725 on the equality (actual: the old sentence), typecheck clean | pass |
| 2 | `acceptance 2` test: the Coverage section, white space collapsed, includes the R2 parenthesis. RED at 6cfbc725 on that assertion | pass |
| 3 | two `acceptance 3` tests, one for `since card` and one for `instead of before`, each RED at 6cfbc725 on its own assertion | pass |
| 4 | `acceptance 4` test: `fragmentEntry(ROOT, 'T0-AGENT-TEXT-AUDIT')` equals `- T0-AGENT-TEXT-AUDIT: ` followed by the R3 text; added after the RED commit | pass |
| 5 | `tests/surface/templates.test.ts`, `tests/surface/prose.test.ts` and `tests/surface/changelog-fragments.test.ts` unchanged and green in the DoD (77 tests with the new file); `git diff origin/main --stat -- tests/` after the base sync lists only `tests/surface/agent-text-audit.test.ts` | pass |
| 6 | mutation table below; the new test file passed 6 of 6 after each restore | pass |
| 7 | `npm run typecheck` and `npm run check:tree` in the DoD (102 tests, `tests/surface/mirror.test.ts` among them) | pass |

Mutation check (each change made, `node --test tests/surface/agent-text-audit.test.ts` run, restored from a backup copy outside the worktree):

| Mutation | Failing tests |
| --- | --- |
| the description of main put back in `templates/claude/agents/reviewer.md` alone | `acceptance 1` for the template copy (1 of 6 failed) |
| `since card T0-CARD-STATE-STORED` put back in the skill | `acceptance 2` and the first `acceptance 3` test (2 of 6 failed) |
| `instead of before the ship's intent` put back in the skill | `acceptance 2` and the second `acceptance 3` test (2 of 6 failed) |
