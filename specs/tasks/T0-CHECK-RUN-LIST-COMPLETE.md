---
id: T0-CHECK-RUN-LIST-COMPLETE
title: "A check-run read fails on 50 full pages or on a row that is not a check-run object, so the ship gate never merges on it (issue 1257)"
status: todo
branch: T0-CHECK-RUN-LIST-COMPLETE
worktree: D:\wt\AIDLC\T0-CHECK-RUN-LIST-COMPLETE
allow_paths:
  - src/probes/gh.ts
  - tests/infra/gh.test.ts
  - tests/infra/github-ship.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CHECK-RUN-LIST-COMPLETE.md
  - specs/tasks/T0-CHECK-RUN-LIST-COMPLETE.md
dod_command: npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a `GhProbe.checkRuns` page holds a row that is not a check-run object, THEN `checkRuns` shall throw an error naming the page URL and the row index.
  - R2. IF 50 pages in a row hold 100 rows each, THEN `checkRuns` shall throw an error naming the URL of page 50 and the limit, without reading page 51.
  - R3. WHEN every row is a check-run object and a page before page 51 holds fewer than 100 rows, `checkRuns` shall return all rows as GitHub sent them.
  - R4. IF a check-run read throws under R1 or R2, THEN the CI gate of `GitHubShipPath` shall treat it as unreadable: no merge on it, a new read after the poll, and `[CI-GATE-TIMEOUT]` at the deadline.
  - R5. docs/OPERATIONS.md (requiredChecks) and docs/ARCHITECTURE.md (`gh.ts`) shall state (a) a row that is not a check-run object fails the read, naming the page URL; (b) 50 full pages fail the read, so it never returns a partial list; (c) this card.
  - R6. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/infra/gh.test.ts` test `T0-CHECK-RUN-LIST-COMPLETE acceptance 1`: Test cases (a) to (c). RED on 33ce896d. [R1] [R2] [R3] [dod arm 2]
  - 2. `tests/infra/github-ship.test.ts` test `T0-CHECK-RUN-LIST-COMPLETE acceptance 2`: Test cases (d) and (e). RED on 33ce896d. [R4] [dod arm 2]
  - 3. Every other DoD test passes unchanged, among them `T0-CHECK-PAGE-COMPLETE acceptance 1` and `2`. [R3] [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant under `hygiene`, applied alone, fails item 1 or 2. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: R5 and R6. [R5] [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CHECK-PAGE-COMPLETE]
budget: 50
tdd: true
diagnosis:
  root_cause: "On 33ce896d gh.ts:177-184 returns 50 full pages as the list and passes rows unchecked, so the gate (github-ship.ts:645-677) can judge a partial or malformed list."
  same_class: "`issuesWithLabel` already throws at its page limit. `prsForBranch` caps its search read at 500 pull requests and stays as it is."
sweep: "`git grep check_runs src`: only gh.ts. The 27 test files that reach gh.ts or the ship path pass unchanged (610 tests)."
forbid: [network]
non_goals:
  - "exactly 5,000 check runs: the read cannot tell them from more, so it throws and the gate waits to its deadline"
  - "a `status` or `conclusion` string GitHub does not define: accepted, and the gate judges it as before"
  - "the gate code, required-check policy and sentinels: unchanged"
hygiene: "Prototype: 49 lines. Mutants: no row guard; the limit returns its rows; the limit at page 51; at page 49; each check-run field loosened (8); a null `app` or `details_url` refused; rows returned as parsed. No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md line 937. docs/ARCHITECTURE.md line 24."
---

# T0-CHECK-RUN-LIST-COMPLETE

Issue: 1257

## Deliverable
A check-run read fails on 50 full pages or on a row that is not a check-run object, so the ship gate waits instead of merging.

A check-run object matches `CheckRun` in gh.ts: string `name` and `status`, string or null `conclusion`; when present, number `id`, null or object `app` with optional string `slug`, string or null `details_url`. Other keys are kept.

## Test cases
- (a) 50 full pages throw after 50 calls. 49 full pages and an empty page 50 give 4,900 rows.
- (b) Row 1 of page 2 throws when it is `null`, `[]` or `"x"`, lacks a required field, or has a field of a wrong type.
- (c) Rows with null or set optional fields and an extra key come back deep-equal.
- (d) Required `ci`, CI timeout 0: 50 full green pages, or a green row with no `name` beside `ci`, end `ci-timeout` naming the cause, with no `[CI-GATE-PASS]`, merge call or token.
- (e) That read once, then one green `ci` row: one `[CI-GATE-WAIT]` names the cause, and PR 42 merges once, with a token.

## Shared hunks
On 33ce896d: gh.ts 41-43 and 174-185; gh.test.ts after 133; github-ship.test.ts after 263; OPERATIONS.md 937; ARCHITECTURE.md 24. `aidlc cards impact` names no open card on code or tests, and T1-R3-PANEL, -FOLD and -ON (R3 sections) on the docs. The card of issue 1260 changes ARCHITECTURE.md 110 and OPERATIONS.md 239.

## Size estimate
The issue names no cap, so this card sets the PR cap at 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. At the budget of 50, 49 lines remain for run records and any R3 repair. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 33ce896d items 1 and 2 fail.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED at b65d5bc9 (base 02361028): both new tests | fail: no throw on 50 full pages; no unreadable read |
| 1 to 3, 6 | the DoD after the fix | exit 0; typecheck clean; 173 tests, 173 pass |
| 4 | the 15 hygiene mutants, each applied alone to `gh.ts`, then restored | each fails item 1, and M1 to M4 also fail item 2 |
| 5 | the diff of both docs and the fragment | for R3 |

Guard sweep: the row guard (M1), the page limit (M2 to M4), each schema field (M5 to M12), the nullable `app` and `details_url` (M13, M14) and the unchanged rows (M15) each fail a new test when loosened. The 97 test files that read either document pass (2797 tests, 0 fail).

## PR summary
### What
A check-run read fails on 50 full pages or on a row that is not a check-run object. The ship gate then waits instead of merging.
### Why / Intent
Issue 1257. Before, 50 full pages came back as the whole list, and rows were not checked. The gate could judge a partial or malformed list.
### How / Behaviour
`GhProbe.checkRuns` checks each row against a zod schema of `CheckRun` and returns the rows unchanged. Page 50 when full throws, and page 51 is never read. Both errors use the `gh api <url>: <reason>` form.
### System impact
CLI/API/state compatibility: `github-ship.ts` does not change; its catch already treats a throw as an unreadable read.
Performance and resource lifetime: Not applicable: one schema check for each row; no new process or file.
Concurrency and locking: Not applicable: no lock or write.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: GitHub check-run rows are now validated before the gate reads them.
Secrets and personal data: Not applicable: the error names only the API URL and a row index.
Dependency changes: Not applicable: zod is already a dependency.
### Tests and review
`gh.test.ts` acceptance 1 covers the page limit, 13 bad rows and valid rows kept deep-equal. `github-ship.test.ts` acceptance 2 covers a timeout and a later merge.
Failure cases: 15 mutants each fail a new test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: exactly 5,000 check runs now fail closed, a non-goal of the card.
Failure and detection: the gate prints `[CI-GATE-WAIT]` or `[CI-GATE-TIMEOUT]` with the cause.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-CHECK-RUN-LIST-COMPLETE, issue 1257.
### Docs
`docs/ARCHITECTURE.md` (`gh.ts`), `docs/OPERATIONS.md` (requiredChecks) and the changelog fragment.
