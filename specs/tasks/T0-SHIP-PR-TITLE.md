---
id: T0-SHIP-PR-TITLE
title: "A pull request the GitHub ship path creates is titled `feat: [<card id>]` and the card title, so a squash merge in the same call carries the summary (issue 1054)"
status: merged
branch: T0-SHIP-PR-TITLE
worktree: D:\wt\AIDLC\T0-SHIP-PR-TITLE
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/pr-title.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-PR-TITLE.md
  - specs/tasks/T0-SHIP-PR-TITLE.md
dod_command: npm run typecheck && node --test tests/infra/pr-title.test.ts tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `GitHubShipPath` runs `gh pr create`, in `ship` or in `publish`, it shall pass the title `feat: [<card id>] <title>`, where `<title>` is the `title:` value that `scalar` reads from the card file's front matter.
  - R2. Before R1 uses `<title>`, the ship path shall remove one pair of outer quotes, make each run of white space and control characters one space, and trim the ends.
  - R3. When the card file cannot be read, has no front matter or no `title:` line, or `<title>` is empty or holds `@`, the ship path shall pass the title `feat: [<card id>]`.
  - R4. When the R1 title is longer than 256 UTF-16 code units, the ship path shall pass its first 255 code units, less a high surrogate left last, followed by `…` (U+2026).
  - R5. The ship path shall pass `--title`, `--subject` or `-t` to no call other than `gh pr create`, so a reused pull request keeps its title and the merge leaves the squash subject to GitHub.
  - R6. `docs/OPERATIONS.md`, Ship gates, shall gain one paragraph after `Pull request text (card T0-PR-SUMMARY)` that states (a) `ship` and the draft of `publish` title a pull request they create `feat: [<card>] <title>`; (b) `<title>` is the `title:` value of `<cardsDir>/<card>.md` in the card's worktree, read as the card readers read it; (c) one pair of outer quotes is removed, escapes stay as written, each run of white space and control characters becomes one space, and the ends are trimmed; (d) the title is `feat: [<card>]` alone when the file cannot be read or has no front matter or no title, or the title is empty or holds `@`; (e) a title over 256 UTF-16 code units, the GitHub limit, keeps its first 255, less a high surrogate left last, and ends with `…`; (f) the merge passes no `--subject`, and GitHub forms the squash subject from its repository setting, here the title and ` (#<n>)`; (g) a reused pull request keeps its title, so a title set with `gh pr edit --title` while the ship waits on CI is the squash subject; (h) this card and issue 1054.
  - R7. The `GitHubShipPath` item of `docs/ARCHITECTURE.md` shall state (a) that `prTitle` gives the title of a pull request the path creates; (b) that the title is `feat: [<card>]`, then the card's `title:` value when that value is not empty and holds no `@`; (c) the cut to 256 UTF-16 code units; (d) that the merge passes no `--subject`; (e) that a pull request the path uses again keeps its title; (f) this card and issue 1054.
  - R8. `changelog.d/T0-SHIP-PR-TITLE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New file `tests/infra/pr-title.test.ts`, acceptance 1. A ship of a card titled `"The ship titles the pull request from the card (issue 1054)"`, with no open pull request and green CI, merges in one call. Its one `gh pr create` passes `--title feat: [T1-A] The ship titles the pull request from the card (issue 1054)`. Its one `gh pr merge` argv is `pr merge 42 --repo o/r --squash --match-head-commit <head>`. RED on main f9c06f22 by the title `feat: [T1-A]`. [R1] [R5] [dod arm 2]
  - 2. Same file, acceptance 2. `publish` of a titled card opens the draft with the same title. RED on main by the title. [R1] [dod arm 2]
  - 3. Same file, acceptance 3. A ship that reuses open pull request 42 creates none, passes `--title`, `--subject` or `-t` to no call, and merges with the argv of item 1. It passes on main: it pins kept behaviour. [R5] [dod arm 2]
  - 4. Same file, acceptance 4, one ship per row: double and single quotes; a plain value that strict YAML refuses (a leading backtick); a comment; CRLF; tab, NUL, NBSP, U+0085 and double spaces; each fallback of R3; 256 and 257 code units; a surrogate pair at the cut. RED on main by the first row. [R1] [R2] [R3] [R4] [dod arm 2]
  - 5. The other DoD test files pass with no line changed. Their card fixtures have no `title:` line, so their `--title feat: [T1-A]` assertions hold under R3. [R3] [dod arm 2]
  - 6. Mutant sweep in the attempt evidence. Each guard mutant of the hygiene field, applied alone, fails the named test. [R2] [R3] [R4] [R5]
  - 7. The docs and the fragment make the statements of R6 to R8 (reviewer-verified against the diff). [R6] [R7] [R8]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`GitHubShipPath` titles each pull request it creates `feat: [<card id>]` (`src/delivery/github-ship.ts:409` in `publish`, `:587` in `ship`), and its merge (`:642`) passes no `--subject`. GitHub forms the squash subject from that title. A lane can retitle the pull request only while the ship waits on CI (docs/LESSONS.md, T1-RUNNER-SPLIT-FORMAL-RUN). When CI is green at once, the merge runs in the same call: PR 1051 was retitled after its merge, and `328b4b51` kept the short subject."
  same_class: "`git grep -n -- --title src` finds the two `gh pr create` calls and `gh issue create` (`src/probes/gh.ts:239`), whose title is fixed text. The merge retry reuses `mergeArgs`. The scaffold path creates no pull request in this repository."
sweep: "Main f9c06f22; main 7c0596cd changes only another card file. Exact `--title feat: [T1-A]` assertions: `tests/infra/pr-summary.test.ts:136`, `tests/infra/github-ship-publish.test.ts:62`, `tests/infra/github-ship.test.ts:2119`; none of their fixtures has a `title:` line. No doc states the PR title before this card."
forbid:
  - network
  - credentials
  - "a new export of `src/delivery/github-ship.ts`: `src/index.ts` re-exports it, and `tests/surface/public-surface.txt` lists its names"
non_goals:
  - "a new title for a pull request opened before the change lands: the ship uses it again and keeps its title (R5), and issue 1054 covers future merges only"
  - "a commit type other than `feat`, from the card, the goal kind or a commit"
  - "the top commit subject as the title: a lane's top commit is often card evidence, such as `card: [T1-RUNNER-SPLIT-FINDINGS] correct the size row` in PR 1061"
  - "`--subject` on the merge: it would replace a title a lane set during the CI wait"
  - "decoding YAML escapes, or removing a card id that starts the title: on main 1 of 848 titles differs once decoded, and 22 start with their id"
  - "a title `scalar` cuts, at a comment or at U+2028 or U+2029: the card readers read the same value"
hygiene: "Issue 1054. Option chosen: the card title at `gh pr create`; no new call, so no scripted call list changes. The top commit fails on main's lanes (non-goals), and `--subject` breaks the CI-wait case. Prototype on a scratch worktree at f9c06f22, `git add -N`, `git diff --numstat`: github-ship.ts 22 added 2 deleted, pr-title.test.ts 88, OPERATIONS.md 2, ARCHITECTURE.md 1 and 1, fragment 1: 117 lines; budget 140 is 120%. Diff: `_local/issue-cards-2026-12-13/1054/proto.diff`. `prTitle` stays module-private (forbid). The new import `src/artifacts/frontmatter.ts` is already loaded through `src/artifacts/card.ts`. Guard mutants, each alone over pr-title.test.ts: M1 empty title kept (acceptance 4: an empty value); M2 `@` kept (an @); M3 no quote removal (double quotes); M4 white space merged but no control character (white space and control characters); M5 no trim (white space and control characters); M6 cap 257 (257 units); M7 no surrogate drop (a surrogate pair at the cut); M8 `scalar` over the whole text (no front matter); M9 `publish` fixed title (acceptance 2); M10 `ship` fixed title (acceptance 1); M11 `--subject` on the merge (acceptances 1 and 3). Path overlap: open card T0-SHIP-POOL-AFTER-MERGE (issue 1033) lists `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`, not `src/delivery/github-ship.ts`; `resourcesDisjoint` (`src/core/arc.ts`) keeps the two cards in separate waves. Lessons checked: T0-CLEANUP-LONG-PATHS (R6 and R7 list each statement), T1-SHIP-SCAN (one assertion per clause)."
doc_sync: docs/OPERATIONS.md (Ship gates, after the paragraph Pull request text), docs/ARCHITECTURE.md (GitHubShipPath item), changelog.d/T0-SHIP-PR-TITLE.md
---

# T0-SHIP-PR-TITLE

Issue: 1054

## Deliverable
A pull request the GitHub ship path creates is titled `feat: [<card id>] <card title>`. A squash merge in the same call then carries the summary.

## Context
The ship titles every pull request `feat: [<card id>]`, and GitHub makes that title the squash subject. A lane could retitle only during a CI wait. With CI green at once, PR 1051 merged as `feat: [T0-AUTHORIZE-OWNER-ONLY] (#1051)`. The card title is in every card file, so the ship reads it at the create call.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/pr-title.test.ts tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 pass and fail on unchanged main; item 3 and the existing DoD tests pass on both.
