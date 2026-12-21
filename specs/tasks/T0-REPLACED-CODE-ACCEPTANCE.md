---
id: T0-REPLACED-CODE-ACCEPTANCE
title: "A Conventions bullet of `CLAUDE.md` asks each card to name replaced code and its removal or retention (issue 468)"
status: todo
branch: T0-REPLACED-CODE-ACCEPTANCE
worktree: D:\wt\AIDLC\T0-REPLACED-CODE-ACCEPTANCE
allow_paths:
  - CLAUDE.md
  - changelog.d/T0-REPLACED-CODE-ACCEPTANCE.md
  - specs/tasks/T0-REPLACED-CODE-ACCEPTANCE.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/claude-md-reuse.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The Conventions section of `CLAUDE.md` shall hold `- Name replaced code and its removal or retention in the card's acceptance list.` as one line, directly before the bullet that starts `- Record a behaviour change`.
  - R2. The bullet that starts ``- `templates/claude/**` and `.claude/**` `` shall take 7 lines of at most 80 characters, so that `git diff -w --word-diff` of `CLAUDE.md` against the base shows the R1 line as its only change.
  - R3. This card shall keep `CLAUDE.md` at the line count of its base, 198 on 561e9e2b, and leave `templates/CLAUDE.aidlc.md` unchanged.
  - R4. `changelog.d/T0-REPLACED-CODE-ACCEPTANCE.md` shall hold one line stating (a) cards name replaced code and its removal or retention in their acceptance lists, and (b) `templates/CLAUDE.aidlc.md` stays unchanged.
acceptance:
  - 1. The typecheck is clean. Its `check:tree` runs `claude-md-dupes.test.ts` (under 199 lines), `claude-md-size.test.ts` (at most 200) and `mirror.test.ts` (template at the end), unchanged. [R3] [dod arm 1]
  - 2. `templates.test.ts`, whose acceptance 8 pins the `verify-*` sentence of the rewrapped bullet, `claude-md-reuse.test.ts`, `stray-processes.test.ts` and `changelog-fragments.test.ts` pass unchanged. [R2] [R4] [dod arm 2]
  - 3. Reviewer-verified against the diff: the R1 line is in Conventions, directly before `- Record a behaviour change`. [R1]
  - 4. Reviewer-verified: `git diff -w --word-diff <base> -- CLAUDE.md` shows the R1 line as its only change. The rewrapped bullet has 7 lines of at most 80 characters. The file keeps its line count. [R2] [R3]
  - 5. Reviewer-verified against the diff: the changelog line states R4 (a) and (b). [R4]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, gives the result the table names. This replaces the RED receipt. [R1] [R2] [R3]
depends_on: []
budget: 19
tdd: false
sweep: "On 561e9e2b `CLAUDE.md` has 198 lines. The 8-line bullet is at :101-108. `- Record a behaviour change` is at :109. `aidlc cards impact` lists 24 test files that name `CLAUDE.md`. Six see this change: `claude-md-dupes.test.ts:42`, `claude-md-size.test.ts:12`, `mirror.test.ts:76`, `templates.test.ts:651`, `claude-md-reuse.test.ts:26` and `stray-processes.test.ts:647-648`. `changelog-fragments.test.ts` reads the new fragment. `text-inventory.test.ts:341-351` scans the real `CLAUDE.md` for `eval/text-ablation`; this change leaves that check unaffected. Read and unaffected, with text pinned outside :101-109: `bench`, `build-atomic`, `command-lines`, `config`, `doc-claims`, `init-cli-path`, `tsconfig-gate`. Unaffected for other reasons: `prose` (character and instruction scans), `layers` and `readme` (a reference only), and `init` (a temporary repository). `evals`, `pre-review`, `prose-pins`, `protect-git` and `text-pilot` name `CLAUDE.md` in a fixture or message only. `git grep` for the words of the rewrapped bullet finds `templates.test.ts:651` only. No doc restates a Conventions bullet."
non_goals:
  - "a test that pins the R1 line: no program reads it, so the reviewer checks it (acceptance 3)"
  - "the R1 line in `templates/CLAUDE.aidlc.md`: downstream repositories do not get it (issue 468, Text to use then)"
  - "a ban on compatibility, migration or fallback code: the code has each of them (issue 468, Why)"
  - "a change to `specs/tasks/_TEMPLATE.md`, `REVIEW.md`, a skill file or a test"
  - "a check that finds replaced code: each replacement still needs judgement"
hygiene: "Issue 468. `tdd: false`: no program reads the R1 line, and the mutants stand in for RED. `T0-R3-ASTRA63-CONFIG` (todo) also lists `CLAUDE.md` and changes :60 in place. `git merge-file` merges the two prototypes cleanly in either order, at 198 lines. So `depends_on` stays empty."
---

# T0-REPLACED-CODE-ACCEPTANCE

Issue: 468

## Deliverable
The Conventions section of `CLAUDE.md` asks each card to name replaced code and its removal or retention in the acceptance list. The file keeps 198 lines. `templates/CLAUDE.aidlc.md` does not change.

## Authority
The owner's instruction of 2026-12-20 about 06:20Z, "25 issues left ask codex for solutions", makes Codex's solution the decision (`_local/orch-2026-12-19/solutions/RULES.md`). Codex classed issue 468 READY in `### #468` of `answer-A4.txt`. It chose option 1 of `answer-A14.txt`: rewrap the bullet above the insertion, and change no test.

## Reopening evidence
Issue 468 waits for a merged card that leaves replaced code behind, and a later card that finds it. Two merged cards meet that condition:
- `T1-REVIEW-FOLLOWUP-CORE` (PR 470, 2026-11-24) split issue creation into `ensureLabel` and `submitIssue` (`specs/tasks/T1-REVIEW-FOLLOWUP-CORE.md:23`). It kept `createIssue` as a wrapper (`:29`) and left its removal to a later card (`:46`).
- `T0-SWEEP3-METHODS` (PR 789, 2026-12-06) found that only tests called `createIssue`, and removed it (`specs/tasks/T0-SWEEP3-METHODS.md:37`).

## Design
`claude-md-dupes.test.ts:42`, from card T0-CLAUDE-MD-DUPES, bounds `CLAUDE.md` below 199 lines. The file has 198, so the line the issue planned has no room. The card rewraps the bullet at :101-108 to 7 lines at 80 columns, word for word. The R1 line then takes :108. It stays above `## AI-native SDLC (aidlc)`, the part that `templates/CLAUDE.aidlc.md` mirrors.

## Mutants
Each mutant is applied alone. `node <main checkout>/_local/orch-2026-12-19/issue-468/mutants468.mjs <worktree> --base=origin/main` applies each one and restores the files. It runs the DoD's `node --test` files and the three `check:tree` files of acceptance 1.

| Id | Change | Result |
|---|---|---|
| M1 | the R1 line added, bullet not rewrapped (199 lines) | `claude-md-dupes` acceptance 2 fails |
| M2 | the R1 line moved under `### Hard limits` in the aidlc section | `mirror.test.ts` and `stray-processes.test.ts` fail |
| M3 | M2, with the same line added to `templates/CLAUDE.aidlc.md` | tests pass; `pathAllowed` of the scope gate refuses the template, which is outside `allow_paths` |
| M4 | M1 with the R1 line wrapped over three lines (201 lines) | `claude-md-dupes` acceptance 2, `claude-md-size` acceptance 1 and `stray-processes.test.ts` fail |
| M5 | the rewrap changes "keep the two identical" to "keep both identical" | tests pass; `git diff -w --word-diff` shows the change (acceptance 4) |
| M6 | the rewrap drops "own" from the `verify-*` sentence | `templates.test.ts` acceptance 8 fails |
| M7 | the changelog fragment split into two lines | `changelog-fragments.test.ts` fails |

## Size
The prototype changes 17 lines outside this file: `CLAUDE.md` 8 added and 8 deleted, and the changelog line. The card is registered on main first, so the PR adds only run records to this file. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/claude-md-reuse.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass. The reviewer checks items 3 to 5 against the diff and item 6 against the attempt evidence.

## Draft evidence
In `_local/orch-2026-12-19/issue-468/`, on 561e9e2b: `proto.diff`, `numstat.txt`, `dod.txt`, `mutants.txt`, `mutants-lane-check.txt`, `merge/`, `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
A Conventions bullet of `CLAUDE.md` asks each card to name replaced code and its removal or retention in its acceptance list.
### Why / Intent
Issue 468: PR 470 kept `createIssue` as a wrapper, and only PR 789 found and removed it. Downstream repositories do not get the line.
### How / Behaviour
The bullet above the new line is rewrapped word for word from 8 lines to 7. `CLAUDE.md` keeps 198 lines, below the bound of 199.
### System impact
CLI/API/state compatibility: Not applicable: text only.
Performance and resource lifetime: Not applicable: no code changes.
Concurrency and locking: Not applicable: no code changes.
### Security
Permissions and trust boundaries: Not applicable: text only.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none written.
Dependency changes: none.
### Tests and review
No test changes; the reviewer checks the new line against the diff.
Failure cases: seven mutants of the card's Mutants table give the results the table names.
Evidence and verification limits: DoD exit 0 on Windows. The full suite runs in CI.
### Risk
Low: one line of guidance and a rewrap.
Failure and detection: a longer file fails `claude-md-dupes.test.ts`; a changed word shows in `git diff -w --word-diff`.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-REPLACED-CODE-ACCEPTANCE, goal g-20261221021952-983f16, issue 468.
### Docs
`CLAUDE.md` and `changelog.d/T0-REPLACED-CODE-ACCEPTANCE.md`; `templates/CLAUDE.aidlc.md` stays unchanged.

## Attempt evidence
`tdd: false`; the mutants replace RED. Guard sweep: the change adds no guard, only text. Mutant log: `_local/lanes/T0-REPLACED-CODE-ACCEPTANCE/mutants.txt`.
| Item | Proof | Result |
|---|---|---|
| 1 | `npm run typecheck` with `check:tree` | pass, 476 of 476 |
| 2 | the four DoD test files | pass, 131 pass, 1 skipped, 0 fail |
| 3 | R1 line at `CLAUDE.md:108`, before `- Record a behaviour change` | reviewer |
| 4 | `git diff -w --word-diff origin/main -- CLAUDE.md`: one change; bullet lines 54 to 80 characters; 198 lines | reviewer |
| 5 | `changelog.d/T0-REPLACED-CODE-ACCEPTANCE.md` | reviewer |
| 6 | `mutants468.mjs --base=origin/main`: M1, M2, M4, M6, M7 fail the named tests; M3 and M5 pass, M3 outside allow_paths, M5 in the word diff | as the table says |
