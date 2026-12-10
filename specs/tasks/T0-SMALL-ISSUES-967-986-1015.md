---
id: T0-SMALL-ISSUES-967-986-1015
title: "Three text fixes in one card: the T1-AMBITION-LIVE-MEASURES card loses the copy of itself pasted into its Security paragraph (issue 967), the T1-RUNNER-SPLIT-BENCH card states the module margin as 13 (issue 986), and an orch skill test title names O1 to O9 and L1 to L4 (issue 1015)"
status: merged
branch: T0-SMALL-ISSUES-967-986-1015
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-967-986-1015
allow_paths:
  - specs/tasks/T1-AMBITION-LIVE-MEASURES.md
  - specs/tasks/T1-RUNNER-SPLIT-BENCH.md
  - tests/surface/templates.test.ts
  - specs/tasks/T0-SMALL-ISSUES-967-986-1015.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/bug-properties.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `specs/tasks/T1-AMBITION-LIVE-MEASURES.md` shall hold one front matter block, the block of main's lines 1 to 49 (`status: merged`), and one copy of each body section.
  - R2. In that card, the Untrusted input line of section Security shall read ``Untrusted input: the name must match `^[a-z][a-z0-9-]*$` `` followed by the text of main's line 175, which starts ``and both times must parse as `IsoTimestamp`.``.
  - R3. Every other line of `specs/tasks/T1-AMBITION-LIVE-MEASURES.md` shall stay as on main.
  - R4. `specs/tasks/T1-RUNNER-SPLIT-BENCH.md` shall differ from main only in line 102, which states that the CLI start may load up to 13 modules more than the base count 264 before the bench job fails, and line 118, which states that a later change that adds 14 or more modules to the base count 264 of the CLI start fails the `bench` CI job.
  - R5. `tests/surface/templates.test.ts` shall differ from main only in the title of the test at line 1294, which names `O1 to O9` and `L1 to L4` in place of `O1 to O8` and `L1 to L3`.
acceptance:
  - 1. `git grep -c "^id: " -- specs/tasks/T1-AMBITION-LIVE-MEASURES.md` prints 1 (2 on main), and the one `status:` line of the file reads `status: merged`. [R1]
  - 2. `git diff origin/main -- specs/tasks/T1-AMBITION-LIVE-MEASURES.md` shows main's lines 88 to 175 replaced by the one line of R2, and no other change. [R1] [R2] [R3]
  - 3. `git diff origin/main -- specs/tasks/T1-RUNNER-SPLIT-BENCH.md` changes lines 102 and 118 only, to the statements of R4. Reviewer-verified against `bench/ratchet.ts:66` and the card's line 50: with ceiling 264, slack 0.05 and allowance 10, a count fails above 277.2, so 277 passes and 278 fails. [R4]
  - 4. `git diff origin/main -- tests/surface/templates.test.ts` changes the one title of R5. Reviewer-verified: the `LOOP` constant (`:1278`) holds 9 statements and the `LANE` constant (`:1279`) holds 4. [R5]
  - 5. The DoD passes: the typecheck with `npm run check:tree`, and `tests/surface/templates.test.ts` and `tests/surface/bug-properties.test.ts` with no other line changed. [R3] [R5] [dod arm 1] [dod arm 2]
  - 6. Run in the card worktree, `node bin/aidlc.js cards validate --worktree --card T1-AMBITION-LIVE-MEASURES` and `node bin/aidlc.js cards validate --worktree --card T1-RUNNER-SPLIT-BENCH` each exit 0 with no blocking finding. Attempt evidence holds both outputs. [R1] [R4]
depends_on: []
budget: 115
tdd: false
diagnosis:
  root_cause: "Issue 967: the repair of T1-AMBITION-LIVE-MEASURES wrote its PR summary through a JavaScript-style string replacement. The new text held the regex ``^[a-z][a-z0-9-]*$`` followed by a backtick, and `$` plus a backtick in a replacement string inserts all text before the match. So main's line 88 stops after `*` and lines 89 to 174 hold the card as it stood before the repair (front matter with `status: todo`, then each body section up to the first Security line). Line 175 continues the cut sentence. The two copies of the body are byte-identical; the two front matter blocks differ only in `status`. Issue 986: lines 102 and 118 of T1-RUNNER-SPLIT-BENCH count the margin from the ceiling raise (10), not from the limit `bench/ratchet.ts:66` computes (277 for ceiling 264, line 50 of the card). Issue 1015: card T0-LANE-FRESH-AGENT (PR 1011) added O9 and L4 to the constants and was allowed to change only those lines, so the title kept the old counts."
  same_class: "`git grep -c \"^id: \" -- \"specs/tasks/*.md\"` on main: only T1-AMBITION-LIVE-MEASURES has 2. `git grep -n -E \"[a-z0-9*]---$\" -- \"*.md\"` finds only its line 88. `git grep -n \"O1 to O8\"` finds the title and the historical records of T1-ORCH-SKILL and T1-RUNNER-SPLIT-PINS, which stay."
sweep: "Main 3b8f2956. `docs/reliability/bug-properties.json` and `docs/reliability/test-audit.json` name no test of the orch skill describe, so the new title needs no row change; `tests/surface/bug-properties.test.ts` reads test titles and is in the DoD. `aidlc cards validate --worktree --card T1-AMBITION-LIVE-MEASURES` exits 0 on main too: the registry reads the first front matter block only, so no check sees the pasted copy. The PR body of PR 984 holds the claim of issue 986 as well; a merged PR body is outside this card. PR 966's body is the generic line and holds no Security paragraph, so the text of R2 comes from the card itself (line 88 and line 175)."
forbid: [network, credentials, a change to src/, a change to src/loop/card-runner.ts or src/loop/card-*.ts]
non_goals:
  - "a test that pins card text or a test title: the repository adds no new prose pin (issue 516; cards T0-CARD-CAP-150 and T0-CARD-SIZE-150); the edits are proved by the diff and by the reviewer"
  - "a registry check that refuses a second front matter block: `aidlc cards validate` is product code, and the issue asks only for the repair"
  - "a test title built from `LOOP.length` and `LANE.length`: `tests/surface/bug-properties.test.ts` reads a template title as written, with its `${...}` text"
  - "the body of the merged PR 984, and the historical test output in T1-ORCH-SKILL and T1-RUNNER-SPLIT-PINS"
  - "line 117 of T1-RUNNER-SPLIT-BENCH (`raised by 10 modules`): 254 to 264 is 10, which is correct"
  - "a changelog fragment: no behaviour changes"
hygiene: "Issues 967, 986 and 1015, three review follow-ups and a stale title, each a few lines; one card saves two lanes and two R3 runs. Data and text only, no RED (`tdd: false`), as T1-RUNNER-SPLIT-BENCH. Prototype on a scratch worktree detached at 3b8f2956, `git diff --numstat`: T1-AMBITION-LIVE-MEASURES.md 1 added 88 deleted, T1-RUNNER-SPLIT-BENCH.md 2 and 2, templates.test.ts 1 and 1: 95 lines; budget 115 adds 21%. Before and after the prototype: `git grep -c \"^id: \"` on the first card 2 then 1; `git grep -c \"O1 to O8\" -- tests/surface/templates.test.ts` 1 then 0. Codex gpt-6-astra round 1: NOT YET, R4 held two `shall` statements and the DoD held two validate runs; both fixed (R5 had the same form and is fixed too; the validate runs are acceptance 6). Codex accepted `tdd: false` with the reviewer proof of acceptance 2 to 4. Round 2: AGREE."
---

# T0-SMALL-ISSUES-967-986-1015

Issues: 967, 986, 1015

## Deliverable
The T1-AMBITION-LIVE-MEASURES card holds one copy of itself and its full Security paragraph. The T1-RUNNER-SPLIT-BENCH card states that 14 or more added modules fail the bench job. The orch skill test title names O1 to O9 and L1 to L4.

## Context
Three text slips that earlier cards left behind.

- Issue 967 (R3 follow-up of PR 966). A string replacement in the repair of T1-AMBITION-LIVE-MEASURES expanded `$` and a backtick. That inserted the earlier card text into the Untrusted input sentence. The card file holds two front matter blocks and two copies of each body section.
- Issue 986 (R3 follow-up of PR 984). T1-RUNNER-SPLIT-BENCH says that more than 10 added modules fail the bench job. With ceiling 264 the limit is 277, so 13 more modules pass and 14 fail.
- Issue 1015 (follow-up of PR 1011). The title of the test names O1 to O8 and L1 to L3. The constants now hold O1 to O9 and L1 to L4. The assertions read the constants and pass.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/bug-properties.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 6 hold; every DoD test passes with no other line changed.

## Draft evidence
| Check | Result |
|---|---|
| `git grep -c "^id: " -- specs/tasks/T1-AMBITION-LIVE-MEASURES.md` | 2 at 3b8f2956; 1 with the prototype |
| `git grep -c "O1 to O8" -- tests/surface/templates.test.ts` | 1 at 3b8f2956; 0 with the prototype |
| Prototype, `npm run typecheck` | exit 0; check:tree 459 pass, 0 fail |
| Prototype, `node --test tests/surface/templates.test.ts tests/surface/bug-properties.test.ts` | exit 0; tests 103, pass 103 |
| Prototype, `cards validate --worktree` for both edited cards | exit 0 each |
| Prototype, the DoD command with this card in place | exit 0; `_local/issue-cards-2026-12-11b/dod-967-986-1015.txt` |
| Prototype diff | `_local/issue-cards-2026-12-11b/proto-967-986-1015.diff` |

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `git grep -c "^id: " -- specs/tasks/T1-AMBITION-LIVE-MEASURES.md`; `status:` lines | Before (16580502): 2; `status: merged` at line 4 and `status: todo` at line 91. After: 1; one `status: merged` at line 4. |
| 2 | `git diff origin/main -- specs/tasks/T1-AMBITION-LIVE-MEASURES.md` | Before: no diff. After: one hunk, lines 88 to 175 replaced by the one Untrusted input line of R2; numstat 1 added, 88 deleted. |
| 3 | `git diff origin/main -- specs/tasks/T1-RUNNER-SPLIT-BENCH.md` | Before: line 102 `up to 10 more modules`, line 118 `more than 10 modules`. After: lines 102 and 118 only, to the statements of R4; numstat 2 and 2. `bench/ratchet.ts:66`: max(264 x 1.05, 264 + 10) = 277.2, so 277 passes and 278 fails. |
| 4 | `git grep -c "O1 to O8"` and `"O1 to O9"` in `tests/surface/templates.test.ts` | Before: 1 and 0. After: 0 and 1; numstat 1 and 1. `LOOP` (`:1278`) holds 9 entries and `LANE` (`:1279`) holds 4, counted by evaluating each array. |
| 5 | DoD: `npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/bug-properties.test.ts` | Exit 0; check:tree tests 459, pass 459, fail 0; DoD tests 103, pass 103, fail 0. |
| 6 | `node bin/aidlc.js cards validate --worktree --card T1-AMBITION-LIVE-MEASURES` | Exit 0; `"ok": true`, `"blocking": []`, `"errors": []`; one warn finding `[CARD-TIER] tier=S`. |
| 6 | `node bin/aidlc.js cards validate --worktree --card T1-RUNNER-SPLIT-BENCH` | Exit 0; `"ok": true`, `"blocking": []`, `"errors": []`; one warn finding `[CARD-TIER] tier=S`. |
| Size | `git diff --numstat origin/main` outside this card file | 4 added, 91 deleted: 95 lines; budget 115. |
| Guard sweep | Guards the change adds | None: the change edits card text and one test title; it adds no guard. |

## PR summary
### What
This change repairs three text slips. Card T1-AMBITION-LIVE-MEASURES holds one copy of itself again. Card T1-RUNNER-SPLIT-BENCH states the bench margin as 13 modules. The orch skill test title names O1 to O9 and L1 to L4.

### Why / Intent
Closes #967. Closes #986. Closes #1015. Each is a review follow-up or a stale title that an earlier card left behind.

### How / Behaviour
In T1-AMBITION-LIVE-MEASURES, lines 88 to 175 become one Untrusted input line; the pasted front matter and body copy are gone. In T1-RUNNER-SPLIT-BENCH, lines 102 and 118 state that 13 more modules than the base count 264 pass and 14 fail. In `tests/surface/templates.test.ts`, one test title changes.

### System impact
No code or behaviour changes.
CLI/API/state compatibility: Not applicable: no command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: no runtime code changes.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: no code changes.
Untrusted input: Not applicable: no input handling changes.
Secrets and personal data: Not applicable: the files hold card text and a test title only.
Dependency changes: Not applicable: no package changes.

### Tests and review
No test is added; the card adds no prose pin. The DoD runs the typecheck, `tests/surface/templates.test.ts` and `tests/surface/bug-properties.test.ts`.
Failure cases: Not applicable: the change adds no guard.
Evidence and verification limits: The DoD and both `cards validate --worktree` runs passed in the card worktree on Windows. CI runs the full suite and the build.

### Risk
Low. Only card text and one test title change.
Failure and detection: A wrong edit shows in the diff against main.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T0-SMALL-ISSUES-967-986-1015, goal g-20261210183238-faacdd, issues 967, 986 and 1015.

### Docs
Not applicable: no command, file name or behaviour changes; no changelog fragment.
