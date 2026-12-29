---
id: T0-SHIP-SCAN-FAILURE
title: "A secret scan that fails and still exits 0 does not count as clean (issue 1628)"
status: todo
branch: T0-SHIP-SCAN-FAILURE
worktree: D:\wt\AIDLC\T0-SHIP-SCAN-FAILURE
allow_paths:
  - aidlc.config.json
  - src/config.ts
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-scan.test.ts
  - tests/infra/github-ship-publish.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-SCAN-FAILURE.md
  - specs/tasks/T0-SHIP-SCAN-FAILURE.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-scan.test.ts tests/infra/github-ship-publish.test.ts tests/infra/ship-reviewed-commit.test.ts tests/infra/pr-title.test.ts tests/scenarios/ship-publish-wire.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The configuration key `github.secretScan.failurePattern` shall take a regular expression, have no default, and refuse a blank text, a text that is no regular expression and an expression that matches an empty line.
  - R2. WHEN the scan exits 0 in time and a line of its standard output or error output (each stream on its own; a line ends at LF, at CRLF or at the end of the stream) matches `failurePattern`, `GitHubShipPath.scanCandidate` shall give `unavailable`, with a detail that names the exit code, the range and the key and holds no output of the scanner.
  - R3. The scan shall read each line without the control codes that `stripVTControlCharacters` of Node removes, which are those that gitleaks 8.30.1 prints. Every other end of a scan, and each scan without `failurePattern`, shall give the result of main.
  - R4. `aidlc.config.json` shall set the key to a pattern that matches each line that gitleaks 8.30.1 logs at level `ERR`, and no line of another level that only holds the word. `templates/aidlc.config.json` stays without a scan.
  - R5. `docs/OPERATIONS.md` (the keys, and "Secret scan before the push"), `docs/ARCHITECTURE.md` and `changelog.d/T0-SHIP-SCAN-FAILURE.md` shall state the key.
acceptance:
  - "1. tests/infra/github-ship-scan.test.ts :: `T0-SHIP-SCAN-FAILURE acceptance 1`: the default, one pattern and five refused values. [R1] [dod arm 2]"
  - "2. tests/infra/github-ship-scan.test.ts :: `T0-SHIP-SCAN-FAILURE acceptance 2`: with the scan of this repository and the recorded output of gitleaks 8.30.1, a failed run is unavailable on either stream, also when the failure is a later line or a line without a line end, and a ship pushes nothing. tests/infra/github-ship-publish.test.ts :: `T1-SHIP-PUBLISH acceptance 3` has a row for `publish`, which pushes nothing either. A clean run, also one with a warning that holds the word `ERR`, a finding and a scan without the key keep their results. [R2] [R3] [R4] [dod arm 2]"
  - "3. Attempt evidence: `real.mjs` of the draft folder runs the installed gitleaks on a scratch repository. A good range is clean. An unknown commit is clean on main and unavailable on the candidate. [R2] [R4]"
  - "4. The other tests of the DoD pass with no line changed. In the publish test only the new row is added. [R3] [dod arm 2]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5. [R5] [dod arm 2]"
depends_on: []
budget: 80
tdd: true
sweep: "`scanCandidate` is the only reader of the exit code of the scan. The ship and `publish` both call it. `secretScan` reaches it through `shipPathFor` in src/loop/card-runner.ts, which passes the whole object, so no other file changes."
forbid:
  - "a change of the scan command, of its exit code of a finding, or of `.gitleaks.toml`"
  - "output of the scanner in the detail of R2. The rest of a `[spawn error]` line, which main copies into other details, stays"
non_goals:
  - "a count of the scanned commits, as the issue proposes: gitleaks leaves out merge commits and commits without added lines, so its count is no proof (Decisions)"
  - "a failure that the scanner does not print"
doc_sync: "docs/OPERATIONS.md and docs/ARCHITECTURE.md (R5)."
---

# T0-SHIP-SCAN-FAILURE

## Deliverable
A ship no longer takes a scan for clean when git failed inside gitleaks. It stops before the push, as for each scanner that gives no answer.

## Decisions
- gitleaks 8.30.1 exits 0 after a failure of git and logs two lines at level `ERR`. Checked on 2026-12-28 with an unknown commit.
- The issue proposes to compare the number of commits. On a range of 5 commits (one adds lines, one removes, one is empty, one is on a side branch, one is a merge) gitleaks reports 2. So a lower number says nothing.
- The pattern is a key and not a rule in the code, because `command` can name another scanner.
- A warning of git that gitleaks logs at level `WRN` does not match.

## RED
On the base, acceptance 1 fails, because the schema drops the key. Acceptance 2 fails, because the result is `clean`.

## PR text
`Closes #1628`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-SHIP-SCAN-FAILURE acceptance 1` in tests/infra/github-ship-scan.test.ts | fails on the RED commit, passes on the candidate |
| 2 | `T0-SHIP-SCAN-FAILURE acceptance 2` in the same file, with the recorded failure on each stream, as a later line and without a line end, and the row `scan failure line` of `T1-SHIP-PUBLISH acceptance 3` | both fail on the RED commit and pass on the candidate |
| 3 | `real.mjs` with the installed gitleaks 8.30.1 on the scratch repository | base: good range `clean`, unknown commit `clean`. Candidate: good range `clean`, unknown commit `unavailable` |
| 4 | the DoD, and `git diff` of the two test files | the DoD passes; the diff of the tests only adds lines |
| 5 | tests/surface/changelog-fragments.test.ts, and the diff of the two documents | passes; the key is in both documents and in the changelog line |

The same scan with the real gitleaks on this repository: the range of this card, 5, 100 and 401 commits of main and an empty range are `clean`; an unknown head is `unavailable`.

CI refused the candidate before this one, because two changed comments in `src/` named a card. The two names are removed and no code changed. `scripts/card-id-comment-ci.ts` exits 0 on the branch as one commit.

Guard sweep. Each guard was loosened on a copy, and tests/infra/github-ship-scan.test.ts and tests/infra/github-ship-publish.test.ts ran:

| Guard | Loosened form | Failing test |
|---|---|---|
| the key refuses a blank text, a broken expression, a match of an empty line | each check removed in turn | acceptance 1 |
| no key, no check | an absent key read as an empty expression | acceptance 2 |
| both streams, each on its own | standard output unread; error output unread; the two joined | acceptance 2 |
| the end of a line | LF only; CR alone also ends a line; the first line only; the last line dropped | acceptance 2 |
| the control codes | not removed; not removed on the last line only | acceptance 2 |
| exit 0 in time | the timeout ignored; every exit code | `T1-SHIP-SCAN acceptance 4` |
| the pattern `^\S+ ERR ` | no `^`; `.+` for `\S+`; any level; no key | acceptance 2 |
| the last space of the pattern | removed | equivalent: each level name of gitleaks has three letters and a space after it |
