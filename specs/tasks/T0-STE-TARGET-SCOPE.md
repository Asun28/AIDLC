---
id: T0-STE-TARGET-SCOPE
title: "The STE sentence targets of both CLAUDE.md copies cover new PR text, docs and changelog entries, not cards or chat (issue 1389)"
status: todo
branch: T0-STE-TARGET-SCOPE
worktree: D:\wt\AIDLC\T0-STE-TARGET-SCOPE
allow_paths:
  - CLAUDE.md
  - templates/CLAUDE.aidlc.md
  - changelog.d/T0-STE-TARGET-SCOPE.md
  - specs/tasks/T0-STE-TARGET-SCOPE.md
dod_command: npm run typecheck && node --test tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The identical `### Writing density` sections of `CLAUDE.md` and `templates/CLAUDE.aidlc.md` shall scope the STE sentence targets to new PR text, docs and changelog entries, not cards or chat, and keep 40 words per EARS requirement, in cards too.
  - R2. `changelog.d/T0-STE-TARGET-SCOPE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. reviewer-verified against the diff: in each CLAUDE copy only the two Writing density lines that start `New card/doc prose` and `= 1); 40 per EARS` change, and they meet R1. [R1]
  - 2. reviewer-verified against the diff: the general plain-language rule stays intact; the paragraph that starts `Applies to everything written` and the `No mannered prose` paragraph are unchanged. [R1]
  - 3. tests/surface/mirror.test.ts :: REVIEW.md and the CLAUDE.md aidlc section match their templates [R1] [dod arm 1]
  - 4. `tests/surface/claude-md-size.test.ts` and `tests/surface/prose.test.ts` pass inside `check:tree` with no line changed. [R1] [dod arm 1]
  - 5. reviewer-verified against the diff: the fragment meets R2, and `tests/surface/changelog-fragments.test.ts` passes. [R2] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [R1] [R2] [dod arm 1]
depends_on: [T0-CARD-UNIQUE-ACCEPTANCE-IDS, T0-CARD-COMPACT-EXAMPLE, T0-CARD-ITEM-SENTENCE-REPORT]
budget: 9
tdd: false
forbid:
  - network
  - credentials
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: above 99 the lane stops before ship and reports"
non_goals:
  - "cards, the card templates and the planner copies: unchanged; T0-CARD-TEST-PROOF-FORM owns the acceptance item form"
  - "`docs/`, `intent/ste-writing.md`, `specs/ste-writing.md` and `plans/ste-writing.md`: not rewritten"
  - "a check of sentence length or of the STE targets: none is added"
hygiene: "Text only, so `tdd: false`; `mirror.test.ts` fails when only one CLAUDE copy changes."
doc_sync: "None. The two CLAUDE copies are the documents this card changes; no passage of `docs/` or `README.md` restates the STE scope (grep `STE-inspired`)."
---

# T0-STE-TARGET-SCOPE

Issue: 1389

## Deliverable
The STE sentence targets of both CLAUDE.md copies apply to new PR text, docs and changelog entries; cards keep only the 40-word EARS target.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1389`, READY, order 7 of A20.
Codex split issue 1389 into T0-CARD-TEST-PROOF-FORM and this card in the card agreement (`answer-1.txt`). The two cards share no file.
Dispatch remains held until the one-week issue 1388 baseline is complete. The orchestrator records both rollout dates, first-pass R3 outcomes and attributable reverts.
Both CLAUDE copies keep their line counts; `CLAUDE.md` stays at 198 lines.

## Draft evidence
`_local/orch-2026-12-19/issue-1389/`, on 5b2ad6f2 plus the prototypes of issues 1370, 1371, 1381, 1386 and 1382 and of T0-CARD-TEST-PROOF-FORM: `proto-B.diff`, `numstat-B.txt`, `dod-B.txt`, `mutants-B.txt`, `validate-B.txt`, `impact-B.txt` and the Codex rounds.
The 24 test files that aidlc cards impact lists for the two CLAUDE copies are included in the passing sweep on c26bbfc2 (sweep-run.txt); both CLAUDE copies are unchanged between that revision and 0b019b62.

## PR summary

### What
Both CLAUDE.md copies change two lines of `### Writing density`. A changelog fragment states the change.

### Why / Intent
Issue 1389 scopes the STE sentence targets. They apply to new PR text, docs and changelog entries, not to cards or chat.

### How / Behaviour
The first line names the new scope. The second line keeps the 40-word EARS target for cards too.

### System impact
Agent guidance text only. No code changes.

### Security
No security impact.

### Tests and review
The typecheck and the changelog fragment test pass. The mirror, size and prose tests pass with no line changed.

### Risk
Low. Both copies keep their line counts.

### Ownership
The aidlc maintainers own both CLAUDE.md copies.

### Docs
None. No passage of `docs/` or `README.md` restates the STE scope.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `git diff origin/main -- CLAUDE.md templates/CLAUDE.aidlc.md`: two changed lines in each copy | reviewer |
| 2 | same diff: `Applies to everything written` and `No mannered prose` paragraphs unchanged | reviewer |
| 3 | `node --test tests/surface/mirror.test.ts` | pass |
| 4 | `tests/surface/claude-md-size.test.ts`, `tests/surface/prose.test.ts` (and `claude-md-dupes.test.ts`); `CLAUDE.md` stays at 198 lines | pass |
| 5 | `node --test tests/surface/changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` | pass |
