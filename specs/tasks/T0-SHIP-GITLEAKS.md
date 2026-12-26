---
id: T0-SHIP-GITLEAKS
title: "This repository scans the commits of a candidate with gitleaks before the push, and `github.publishAtReview` keeps the push after the R3 pass"
status: todo
branch: T0-SHIP-GITLEAKS
worktree: D:\wt\AIDLC\T0-SHIP-GITLEAKS
allow_paths:
  - aidlc.config.json
  - src/config.ts
  - src/loop/card-formal-review.ts
  - tests/infra/github-ship-scan.test.ts
  - tests/scenarios/ship-publish-wire.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-GITLEAKS.md
  - specs/tasks/T0-SHIP-GITLEAKS.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-scan.test.ts tests/scenarios/ship-publish-wire.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc.config.json` of this repository shall set `github.secretScan` to the command `gitleaks git --redact --no-banner --exit-code 3 --log-opts={base}..{head} .` and `findingExitCode` 3.
  - R2. WHERE `github.publishAtReview` is false, `aidlc review r3` shall not call `publish` of the ship path, and the review shall run.
  - R3. WHERE `github.publishAtReview` is absent or true, `aidlc review r3` shall call `publish` as on 1817ae59.
  - R4. `aidlc.config.json` of this repository shall set `github.publishAtReview` to false. `templates/aidlc.config.json` shall set neither `secretScan` nor `publishAtReview`.
  - R5. `docs/OPERATIONS.md` shall name the key in the list of configuration keys, state the command and the exit code of R1 and that a computer that ships needs `gitleaks` on its PATH at "Secret scan before the push", and state R2, R3 and R4 at "Publish at the R3 request".
  - R6. `changelog.d/T0-SHIP-GITLEAKS.md` shall state the scan, the need for `gitleaks` on the PATH, the result of a ship without it, and the new key.
acceptance:
  - "1. tests/infra/github-ship-scan.test.ts :: `T0-SHIP-GITLEAKS acceptance 1` reads the scan from `aidlc.config.json`, compares its argv array, and runs it through `scanCandidate` with a scripted program, which gets the range of the candidate. Exit 0 is clean, 3 is a finding, 1 and -4058 are unavailable. The template sets neither key. [R1] [R4] [dod arm 2]"
  - "2. tests/scenarios/ship-publish-wire.test.ts :: `T0-SHIP-GITLEAKS acceptance 2`: with a scan command and the key false the review runs with no `publish` call and no pull request number; with the key true there is one call and its number. `aidlc.config.json` holds false. [R2] [R3] [R4] [dod arm 2]"
  - "3. The other tests of the DoD pass with their expectations unchanged, the six of T1-SHIP-PUBLISH-WIRE without the key among them. Their fixture gains one option. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: no `--redact`; `findingExitCode` 1; `--exit-code` 1; the range from the head; the range of the whole history; no command; the key left out of `aidlc.config.json`; the key not read; the key overridden by a scan command; an absent key read as false; the key read the other way round; the key set in the template; two arguments of the command joined in one. [R1] [R2] [R3] [R4]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5 and R6. [R5] [R6] [dod arm 2]"
  - "6. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate before SHIP, the check of `.claude/skills/verify-card-run-writes/SKILL.md`. [R2] [R3]"
depends_on: []
budget: 60
tdd: true
sweep: "`git grep -n 'shipPath.publish' -- src` on 1817ae59: one place, src/loop/card-formal-review.ts. `git grep -n secretScan -- src`: the schema, `shipPathFor` in src/loop/card-runner.ts, and `scanCandidate` in src/delivery/github-ship.ts, which `ship` and `publish` both call."
forbid:
  - a new package dependency
  - a change of `.gitleaks.toml`, `.gitleaksignore` or a workflow file
non_goals:
  - "the installation of gitleaks by aidlc"
  - "a check of the gitleaks version before a ship"
  - "the gitleaks job of `.github/workflows/security-scanners.yml`, which stays as it is and scans the whole history"
doc_sync: "docs/OPERATIONS.md, three paragraphs (R5). At CLOSE, move the Sync commit of `.claude/skills/verify-card-run-writes/SKILL.md` to the merge commit: in sync, since the change adds, moves and removes no card-run write and no journal append."
---

# T0-SHIP-GITLEAKS

## Deliverable
A ship of this repository scans the commits of the candidate on the computer that ships, before anything is pushed. The push and the pull request stay after the R3 pass.

## Decisions
- T1-SHIP-SCAN brought the scan. This card adds the setting of this repository and no scan code.
- gitleaks gives 1 for a finding and for an error alike. `--exit-code 3` separates the two, as docs/OPERATIONS.md asks.
- With a scan command set, a remote-mode `aidlc review r3` publishes a draft pull request before the review, after a clean scan (card T1-SHIP-PUBLISH-WIRE). This repository is public. The new key keeps its order: review first, then push.
- The key is absent by default, so a repository that uses the draft pull request keeps it.

## Before the merge
Each computer that ships cards of this repository needs `gitleaks` 8.30.1 on the PATH of the session that ships. `.github/workflows/security-scanners.yml` names the same version. The configuration is read from the main checkout, so the setting counts for every lane from the first pull after the merge.

Both keys need a CLI that holds this change. Pull the main checkout only when each lane without an R3 pass runs the CLI of the main checkout or has merged this change into its worktree.

## Without gitleaks
- A ship pushes nothing, ends with `[SHIP-PUSH-FAIL]`, and the card stops with reason `tool`.
- `aidlc review r3`, the DoD and the tests need no gitleaks.
- CI ships nothing and needs no gitleaks for this card: its tests script the scanner.

## RED
On the base, the assertion of acceptance 1 on the argv array fails, and the assertion of acceptance 2 on the row with the key false.

## Order
This card shares `aidlc.config.json`, `src/config.ts` and `docs/OPERATIONS.md` with T0-PROD-GATE-LONG-LINE. Run the two one after the other. It shares only `docs/OPERATIONS.md`, in other paragraphs, with T0-AUDIT-LOST-RECORDS, T0-WEB-LISTED-RELEASES and T0-SHIP-VERDICT-SHA.

## Attempt evidence
RED commit b6f02d80 (tests alone): 12 of 14 tests pass. Acceptance 1 fails on the argv array (`undefined`), acceptance 2 on the row with the key false (`[1, 1, 42]`, expected `[0, 1, undefined]`).

| Item | Proof | Result |
|---|---|---|
| 1 | tests/infra/github-ship-scan.test.ts, `T0-SHIP-GITLEAKS acceptance 1` | fails at RED, passes now |
| 2 | tests/scenarios/ship-publish-wire.test.ts, `T0-SHIP-GITLEAKS acceptance 2` | fails at RED, passes now |
| 3 | the DoD: the other tests of both files, tests/core/config.test.ts, tests/surface/config.test.ts, tests/surface/changelog-fragments.test.ts | pass; no expectation of an existing test changed |
| 4 | the 13 mutants of the item, each alone on a copy outside the worktree, with the two test files of items 1 and 2 | control: 14 pass; 13 of 13 fail a test (table below) |
| 5 | tests/surface/changelog-fragments.test.ts; the texts of R5 and R6 in the diff | pass; for the reviewer to read |
| 6 | `node --test tests/scenarios/fault-points.test.ts` on the candidate | passes, exit 0 |

| Mutant | Fails |
|---|---|
| no `--redact`; `findingExitCode` 1; `--exit-code` 1; the range from the head; the range of the whole history; no command; the key set in the template; two arguments joined in one | acceptance 1 of this card, each |
| the key left out of `aidlc.config.json`; the key not read; the key overridden by a scan command; the key read the other way round | acceptance 2 of this card, each |
| an absent key read as false | T1-SHIP-PUBLISH-WIRE acceptance 1, 2, 4 and 5 |

Guard sweep: the change adds one guard, `deps.config.github.publishAtReview !== false`. Its loosened forms are the four mutants of the key that change `src/loop/card-formal-review.ts`; each fails a test.

Facts of the card on 1817ae59, checked again on the base b49e37b4: `git grep -n 'shipPath.publish' -- src` gives the same one place, with the same condition and the same call. `secretScan` stands in the same three files, and `ship` and `publish` both call `scanCandidate`. So R2, R3 and the sweep line hold.

The configured command with gitleaks 8.30.1, run by hand:
- the range b49e37b4..0ca84ab3 of this candidate: exit 0, 2 commits scanned, no leaks.
- a throwaway repository with a made-up token in its last commit: exit 3, `leaks found: 1`, and the output does not hold the token.
- a range whose base commit does not exist: exit 0, although git refuses the range. `scanCandidate` resolves the base before the scan, and the head is the HEAD of the worktree, so a ship passes no such range. docs/OPERATIONS.md states the limit. The card fixes the command and adds no scan code, so a stricter reading of the output is a follow-up.
