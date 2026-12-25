---
id: T0-PR-LIST-SAME-REPO
title: "The pull request listing of a card branch counts only pull requests whose branch is in the repository itself"
status: todo
branch: T0-PR-LIST-SAME-REPO
worktree: D:\wt\AIDLC\T0-PR-LIST-SAME-REPO
allow_paths:
  - src/probes/gh.ts
  - tests/infra/gh.test.ts
  - tests/infra/github-ship-draft-ready.test.ts
  - tests/infra/github-ship.test.ts
  - changelog.d/T0-PR-LIST-SAME-REPO.md
  - specs/tasks/T0-PR-LIST-SAME-REPO.md
dod_command: npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship-draft-ready.test.ts tests/infra/github-ship.test.ts tests/scenarios/adopt-merge.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GhProbe.prsForBranch` shall return no pull request that `gh` reports with `isCrossRepository` true.
  - R2. Each of the two `gh pr list` calls of `prsForBranch` shall ask for `isCrossRepository`.
  - R3. `prsForBranch` shall compare the number of entries with its limit of 100 before it leaves out an entry.
  - R4. An entry without `isCrossRepository` shall count as before.
  - R5. `changelog.d/T0-PR-LIST-SAME-REPO.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/infra/gh.test.ts :: `T0-PR-LIST-SAME-REPO`, acceptance 1: a listing with `isCrossRepository` true, false and absent gives the last two; a first page of 100 with one entry of the repository itself still starts the second call, and of its new entries those with `isCrossRepository` false and absent are in the result. [R1] [R3] [R4] [dod arm 2]"
  - "2. Same file :: acceptance 2: `resolvePr` reads no pull request from an open, a merged and a closed one of another repository, and with an open or a merged one of the repository itself beside it gives that one and no problem. [R1] [dod arm 2]"
  - "3. The earlier tests that quote the whole field list quote it with the new field: one in tests/infra/gh.test.ts, the constant of tests/infra/github-ship-draft-ready.test.ts and four in tests/infra/github-ship.test.ts. No other line of them changes. [R2] [dod arm 2]"
  - "4. tests/scenarios/adopt-merge.test.ts passes with no line changed. [R4] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 3: no filter; the filter the other way round; an absent field read as true; the second page not filtered; the first page not filtered; the limit compared after the filter; the field missing in the first call; the field missing in the second; an absent field on the second page read as true; an entry of both pages counted twice. [R1] [R2] [R3] [R4]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R5. [R5] [dod arm 2]"
depends_on: []
budget: 55
tdd: true
sweep: "`git grep -n -e prsForBranch -e resolvePr -- src` on 1817ae59: `prsForBranch` has two callers, `resolvePr` in the same file and `adoptMerge` in src/loop/card-closure.ts. `resolvePr` has two callers in src/delivery/github-ship.ts, the ship and `publish`. All of them get the rule from the one function. `git grep -n \"'pr', 'list'\" -- src` finds no other listing."
forbid:
  - a new `gh` call
non_goals:
  - "`prView` and the calls that name a pull request by its number"
  - "the scaffold ship path, which lists pull requests in its own script"
doc_sync: "None: docs/OPERATIONS.md and docs/ARCHITECTURE.md say that the pull request of the card branch counts, and no sentence of them becomes wrong."
---

# T0-PR-LIST-SAME-REPO

## Deliverable
On the GitHub ship path, the ship, the draft pull request of an R3 request and `aidlc card adopt-merge` look for the pull request of a card only among those whose branch is in the repository itself. aidlc pushes a card branch to `origin`, so the pull request of a card is always one of these.

## Decisions
- `gh` tells in `isCrossRepository` whether the branch of a pull request is in another repository. One field and one filter are enough.
- Both calls take one constant field list, so they cannot ask for different fields.
- The filter stands in `prsForBranch`, the one function that lists pull requests, and not in its callers.
- `gh` prints each field that a call asks for, and ends with an error for a field that it does not know. That error fails the listing, as every failed listing does. So an absent field occurs only in a test fixture, and R4 keeps those fixtures unchanged.
- The full-page check counts what `gh` returned, because that number tells whether the page was cut.

## Contract change
No test on the base expects a pull request of another repository to count.

## RED
On the base, the assertions of acceptance 1 and 2 on the listed numbers fail, and those of acceptance 3 on the field list.

## Order
This card waits for no card. It shares no file with T0-SHIP-VERDICT-SHA, T0-SHIP-GITLEAKS, T0-PROD-GATE-LONG-LINE or T0-WEB-LISTED-RELEASES.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | tests/infra/gh.test.ts, `T0-PR-LIST-SAME-REPO`, acceptance 1 | fails at 7f7c6072 on the listed numbers, passes with the change |
| 2 | the same file, acceptance 2 | fails at 7f7c6072 on the result of `resolvePr`, passes with the change |
| 3 | the six quoted field lists in the three test files of dod arm 2 | their tests fail at 7f7c6072 on the field list, pass with the change |
| 4 | tests/scenarios/adopt-merge.test.ts, not in the diff | passes |
| 5 | the ten mutants of the item, each alone on a copy, run with the three test files of item 3 | each fails a test of items 1 to 3; the copy without a mutant passes |
| 6 | tests/surface/changelog-fragments.test.ts and the text of the entry | passes; one line that states the deliverable |
