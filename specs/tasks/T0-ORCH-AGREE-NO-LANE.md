---
id: T0-ORCH-AGREE-NO-LANE
title: "The `aidlc orch agree` prompt says when no other lane runs and names each running card with no card file (issue 1013)"
status: merged
branch: T0-ORCH-AGREE-NO-LANE
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ORCH-AGREE-NO-LANE.md
  - specs/tasks/T0-ORCH-AGREE-NO-LANE.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/bug-properties.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the running list of `aidlc orch agree` (the `running` array of the `orch agree` action in `src/cli/main.ts`) is empty, the prompt shall hold the one line `No other lane is running, so no running card follows.` directly after the member blocks and directly before the reply contract line.
  - R2. WHEN a card id on the running list has no card file in the card registry, the prompt shall hold, at that id's place in running order, the line `== running <id> ==` followed by the line `<id> has no card file in the card registry, so its scope is unknown.`
  - R3. A card id of R2 counts as running, so the line of R1 shall not appear when the running list holds only such ids.
  - R4. The question, the readiness lines, the member blocks and the reply contract line shall stay as on main.
  - R5. WHEN a running card has a card file, its block and its place in running order shall stay as on main.
  - R6. WHEN a member has no card file, it shall add no text to the prompt, as on main.
  - R7. The Agreement paragraph of `docs/OPERATIONS.md` shall state (a) that with no running lane the prompt says that no other lane is running, in place of the running cards; (b) that a running card with no card file in the card registry gets its `== running <id> ==` line and a line that says its scope is unknown.
  - R8. `changelog.d/T0-ORCH-AGREE-NO-LANE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. A new test in `tests/surface/orch-cli.test.ts` runs `agree T1-A` as S1 with the stub in mode `agree` on `base()`, with goal g-c made terminal and the live claim of T1-A by S1 as the only claim. It asserts that the whole of `prompt.txt` equals the question, `== member T1-A ==`, the text of T1-A, the line of R1 and the reply contract line, joined by line feeds. RED on main: the line of R1 is missing. [R1] [dod arm 2]
  - 2. A new test in the same file, on the same root as item 1 plus the live claim of T9-NONE by S2 and the open goal g-x that lists T9-GONE; neither id has a card file. It asserts that the whole of `prompt.txt` equals the question, the member block of T1-A, then `== running T9-NONE ==` and the R2 line of T9-NONE, then `== running T9-GONE ==` and the R2 line of T9-GONE, then the reply contract line. The line of R1 is not in it. RED on main: neither running block is in the prompt. [R2] [R3] [dod arm 2]
  - 3. The existing `agree` test changes in two places and no other: its expected prompt gains `== running T9-NONE ==` and the R2 line of T9-NONE between the T1-B block and the T1-C block, and the comment on its T9-NONE claim says that its scope is unknown in place of `no text`. The new expectation pins every line the old one pinned. RED on main: the T9-NONE lines are missing. [R2] [R4] [R5] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed, among them `agree lists the depends_on cards of the members with their registry status` (prompt lines 1 to 5), the `disagree` test, the refusal rows, and the `docs/reliability/bug-properties.json` rows that name tests of `tests/surface/orch-cli.test.ts`. [R4] [R5] [dod arm 2]
  - 5. Reviewer-verified against the diff. The member call of `texts` adds no text for a member with no card file. The Agreement paragraph makes statements (a) and (b) of R7. The fragment states the deliverable in one line, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7] [R8]
  - 6. The typecheck and `npm run check:tree` pass. [dod arm 1]
depends_on: []
budget: 42
tdd: true
diagnosis:
  root_cause: "`src/cli/main.ts:1623` builds the prompt from the question, the readiness lines, `texts('member', claim.cards)`, `texts('running', running)` and the reply contract. With an empty `running` array (`:1619`) the prompt holds no running block and no sentence that says so. `texts` (`:1620`) returns no lines for an id with no card file, so a running card with no card file is dropped with no trace. On 2026-12-10 the Codex agreement command answered `disagree` for T1-RUNNER-SPLIT-PRE-RUN (0 running lanes) with \"Running-lane scopes were not provided\". A disagreement holds the members, and only the owner can unhold them."
  same_class: "`git grep -n \"texts(\" -- src` finds the two calls of `:1623` and no other prompt builder. The member call keeps its behaviour (non_goals). `aidlc orch` reports `lanes.running` as a count and builds no prompt."
sweep: "Main d1e71a6c. Two tests of `tests/surface/orch-cli.test.ts` pin prompt text: `agree` (`:263-275`, whole prompt; its T9-NONE claim at `:264` is a running card with no card file and is dropped on main) and `agree lists the depends_on cards of the members with their registry status` (prompt lines 1 to 5). The refusal rows check only whether `prompt.txt` exists. `base()` holds the open unbound goal g-c of T1-C, so a test with an empty running list makes g-c terminal. `docs/OPERATIONS.md:1063` (Agreement) lists the prompt contents; no test pins that paragraph. `specs/orchestrator.md` R30 lists the required prompt contents; the new lines keep it true. `docs/reliability/bug-properties.json` names two tests of the file; neither is renamed."
forbid: [network, credentials, a change to src/loop/card-runner.ts or src/loop/card-*.ts]
non_goals:
  - "a member with no card file: claim admission found each member in the registry; it adds no text, as on main"
  - "which records count as running lanes, such as the stale worktree of a cancelled goal that counted for T1-RUNNER-SPLIT-PRE-SELECT generation 1: `orchInput` and `goalEnded` are unchanged"
  - "the question sentence and the reply contract: unchanged"
  - "unholding T1-RUNNER-SPLIT-PRE-RUN or T1-RUNNER-SPLIT-PRE-SELECT: an owner action"
  - "`specs/orchestrator.md` R30: the new lines keep it true"
hygiene: "Issue 1013. Codex round 1 agreed; its optional notes are applied: the sweep counts two prompt-text tests, and the title, Deliverable and R4 are shorter (R4 split into R4 to R6). Prototype on a scratch worktree at d1e71a6c, `git diff --numstat` with `git add -N`: src/cli/main.ts 3 added 2 deleted, tests/surface/orch-cli.test.ts 23 added 2 deleted, docs/OPERATIONS.md 1 and 1, fragment 1: 33 lines; budget 42 adds 27%. Mutants the prototype tests catch, each applied alone and restored: no R2 lines (acceptance 2 and 3), a running card with no card file dropped and the R1 line keyed on the running text (acceptance 2 and 3), the R1 line never written (acceptance 1). Not caught, by design: the R2 lines also written for a member with no card file (non_goals; R6 keeps main's behaviour and acceptance 5 checks it by review)."
---

# T0-ORCH-AGREE-NO-LANE

Issue: 1013

## Deliverable
The `aidlc orch agree` prompt says that no other lane is running when none is. It names each running card with no card file and says that its scope is unknown.

## Context
`aidlc orch agree` asks the agreement command whether an item can start beside the running lanes. The prompt holds one `== running <id> ==` block per running card. With no running card, the prompt holds no block and no sentence that says so. On 2026-12-10 the Codex agreement command disagreed twice for that reason, and each disagreement held the cards until the owner returned. A running card with no card file in the registry is dropped from the prompt today. The prompt now names it and says that its scope is unknown, so the reviewer can still judge it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/bug-properties.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype tests on the tree at d1e71a6c, `node --test tests/surface/orch-cli.test.ts` | exit 1; tests 71, pass 68, fail 3 (`agree`, acceptance 1, acceptance 2) |
| Same, with the prototype change | exit 0; tests 71, pass 71, fail 0 |
| Prototype, `npm run typecheck` | exit 0; check:tree 459 pass, 0 fail |
| Prototype diff | `_local/issue-cards-2026-12-11/proto-1013.diff` |

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `agree with no other lane running says so in place of the running cards` | pass; RED on fec59974 (R1 line missing) |
| 2 | `agree names each running card with no card file and says its scope is unknown, and does not say no lane runs` | pass; RED on fec59974 (no running block) |
| 3 | `agree` (expected prompt gains the T9-NONE lines; comment says its scope is unknown) | pass; RED on fec59974 (T9-NONE lines missing) |
| 4 | DoD: every other test of `orch-cli.test.ts`, `bug-properties.test.ts`, `changelog-fragments.test.ts` | pass, no line changed |
| 5 | Reviewer check of the diff; `agree adds no text for a member with no card file` pins R6; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` (includes `check:tree`) | exit 0 |

RED receipt: commit b3d64e58, `node --test tests/surface/orch-cli.test.ts`: tests 72, pass 68, fail 4 (`agree` and the three new tests).

Guard sweep (each mutant applied alone to `src/cli/main.ts`, `orch-cli.test.ts` run, source restored):
| Guard | Loosened form | Failing tests |
|---|---|---|
| `running.length === 0` writes the R1 line | R1 line never written | no-lane test, member test |
| same | R1 line also written beside running cards | `agree`, unknown-scope test |
| same | keyed on `texts('running', running).length === 0` | equivalent: each running id now yields two lines, so the running text is empty exactly when the running list is |
| `kind === 'running'` branch writes the R2 lines | branch `false` (no R2 lines) | `agree`, unknown-scope test |
| same | branch `true` (R2 lines for members too) | member test |
| R2 lines at the id's place in running order | R2 lines moved after the running cards with files | `agree` |

## PR summary
### What
The `aidlc orch agree` prompt now says when no other lane is running. It also names each running card that has no card file. Before, an empty running list gave no running text, and a running card with no card file was dropped.

### Why / Intent
Issue 1013. On 2026-12-10 the Codex agreement command disagreed because the prompt gave no running-lane scope. Each disagreement held cards until the owner returned.

### How / Behaviour
In `src/cli/main.ts`, an empty running list writes one line: `No other lane is running, so no running card follows.` A running card with no card file gets its `== running <id> ==` line and a line that says its scope is unknown.

### System impact
Agreement commands get a prompt with a running section in every case. The question, the member blocks and the reply contract stay the same.
CLI/API/state compatibility: Not applicable: no command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: the prompt build reads no new files and starts no new process.
Concurrency and locking: Not applicable: no lock or ledger section changes.

### Security
Permissions and trust boundaries: Not applicable: the agreement command runs with the same argv and access.
Untrusted input: A card id from the ledger or a goal goes into the prompt text, as card ids did before.
Secrets and personal data: Not applicable: the prompt holds card ids and card text only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/orch-cli.test.ts` gains three tests: no running lane, running cards with no card file, and a member with no card file. The `agree` test now expects the T9-NONE lines.
Failure cases: Each guard was loosened alone; a test failed for each, except one equivalent form recorded in the card.
Evidence and verification limits: The DoD passed on the candidate in the card worktree on Windows. CI runs the full suite and the build.

### Risk
Low. The change affects only the text sent to the agreement command.
Failure and detection: A wrong prompt shows in the agreement reason and in the tests that pin the whole prompt.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-ORCH-AGREE-NO-LANE, goal g-20261210112343-3876b8, issue 1013.

### Docs
The Agreement paragraph of `docs/OPERATIONS.md` states both new lines. `changelog.d/T0-ORCH-AGREE-NO-LANE.md` states the deliverable.
