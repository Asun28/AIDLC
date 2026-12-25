---
id: T0-SMALL-ISSUES-1544-1608
title: "Five small issues in one card: a front matter value ends in one scan (issue 1607), and one test and three texts say what the code does (issues 1544, 1593, 1598 and point 1 of 1608)"
status: todo
branch: T0-SMALL-ISSUES-1544-1608
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-1544-1608
allow_paths:
  - src/core/closing-text.ts
  - src/artifacts/frontmatter.ts
  - src/scaffold/init.ts
  - src/state/store.ts
  - src/review/bench.ts
  - tests/surface/frontmatter.test.ts
  - tests/surface/mutants.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-UNUSED-WAIT-EDGES.md
  - changelog.d/T0-SMALL-ISSUES-1544-1608.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - specs/tasks/T0-SMALL-ISSUES-1544-1608.md
dod_command: npm run typecheck && node --test tests/surface/frontmatter.test.ts tests/surface/fm-comment-fast-path.test.ts tests/surface/mutants.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts tests/scenarios/fault-points.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `scalar`, `scalarRange` and `referenceCuts` shall find the blanks that close a value in one scan from the end, which stops at the first other character.
  - R2. The three readers shall give the same result as on 0957089b for every text.
  - R3. `aidlc init` shall use the same scan, and the text that it writes shall stay the same.
  - R4. The test of `T0-MUTANT-MARKER-FIRST-WRITE acceptance 3` shall expect the cause in the message of `READ_FAILED`, and shall restore the replaced file read also when an assertion fails.
  - R5. The comment above `updateJson` shall name the caller that gives its own `read`. The comment above `bindToCandidate` shall name an empty `sha`. The changelog line of T0-UNUSED-WAIT-EDGES shall say a delivered DONE for a release.
  - R6. `docs/ARCHITECTURE.md` shall name the new file. `changelog.d/T0-SMALL-ISSUES-1544-1608.md` shall state R1 and R2.
acceptance:
  - "1. tests/surface/frontmatter.test.ts :: `T0-SMALL-ISSUES-1544-1608 acceptance 1`: a value with a run of 100 blanks inside, before LF, CRLF and U+2028 and with four kinds of closing blanks, through `scalar` and `scalarRange`, and a quoted one with a reference through `referenceCuts`. Each compares the result and the number of `charAt` calls: one for each closing blank and one more. [R1] [R2] [dod arm 2]"
  - "2. The other tests of the DoD files pass with no line changed but those of R4. [R2] [R3] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of 1 or 2: the regular expression again, in `referenceCuts` and in `scalarLine`; the closing blanks kept; only the space dropped; a tab or a CR kept in `referenceCuts`; the offset without the key, or without the line; a character read twice; one character only; no bound at the start; only LF in each of the two places of `init`; `READ_FAILED` without its cause. [R1] [R2] [R3] [R4]"
  - "4. Attempt evidence: the three readers and those of 0957089b give equal results for each text `k:` and 0 to 4 characters from ten (letters, blanks, line ends, `#`, a quote and a colon), and for 100,000 longer made-up texts. [R2]"
  - "5. Reviewer-verified against the diff: the texts of R5 and R6. [R5] [R6]"
depends_on: []
budget: 96
tdd: true
sweep: "`git grep -nE '\\[[^]]*\\][+*]\\$' -- src bin scripts` on 0957089b, for an expression that drops closing characters from a text of any length: `src/artifacts/frontmatter.ts` has two, line 179 of the issue and `scalarLine`, which each card is read with. 40,000 spaces inside one value took 2.7 s in `scalarLine`. The others drop slashes from a path."
forbid:
  - a new export of `src/index.ts`
  - a test that measures time
  - a change of an expectation other than R4
non_goals:
  - "point 2 of issue 1608, the published verdict document after a ship result under the name of the formal reviewer: a change of the loop, and a card of its own"
  - "issue 1590: the claim that it names left the card file with its run records"
  - "`trim` in place of the scan: it also drops a non-breaking space"
doc_sync: "docs/ARCHITECTURE.md, one sentence at `src/core/`. The change of `src/state/store.ts` is a comment, so `.claude/skills/verify-card-run-writes/SKILL.md` gets only its new Sync commit."
---

# T0-SMALL-ISSUES-1544-1608

## Deliverable
Issues 1544, 1593, 1598 and 1607 closed, and point 1 of issue 1608 done.

## Decisions
- One function for the scan, `withoutClosing(text, chars)` in `src/core/closing-text.ts`. The one in `src/scaffold/init.ts` goes. `src/index.ts` exports all of `init.ts` and `frontmatter.ts`, so a file that it does not export holds the function.
- `scalarLine` gives the raw value and its offset in place of the match, because its second group no longer ends where the value ends.
- The test counts the calls of `String.prototype.charAt` and measures no time, as in T0-INIT-LINE-END-SCAN.

## RED
On 0957089b acceptance 1 fails at its first row: the value is equal, and the number of `charAt` calls is 0 in place of 1. The change of R4 makes a test stricter and passes on the base; its mutant shows it.

## Order
This card waits for no card. It shares no file with T0-HOOK-GUARD-FILES, T0-SHIP-GITLEAKS or T0-PROD-GATE-LONG-LINE.

## PR text
Closes #1544, closes #1593, closes #1598, closes #1607. Part of #1608.

## Attempt evidence
On Windows 11, Node 22.23.1, base 3962700c. Each mutant ran alone on a copy of the candidate; the copies without a mutant pass.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-SMALL-ISSUES-1544-1608 acceptance 1` in `tests/surface/frontmatter.test.ts` | On the base it fails at its first row: 0 `charAt` calls in place of 1, the value equal. With the change it passes. |
| 2 | the other tests of the DoD files; the diff changes no other line of a test than those of R4 | All pass. Two tests of `tests/surface/mutants.test.ts` skip themselves, because this account cannot create symbolic links. |
| 3 | fourteen mutants, each against the test files of its place: `frontmatter.test.ts` and `fm-comment-fast-path.test.ts`, `init.test.ts`, or `T0-MUTANT-MARKER-FIRST-WRITE acceptance 3` | Each fails. Without the bound at the start the scan of `init.test.ts` does not end, and a limit of 60 s stopped it. The other thirteen fail an assertion. |
| 4 | a script outside the repository, which loads the readers of the candidate and of the base | 11,111 short and 100,000 longer texts: equal. With 40,000 spaces inside a value, `scalar` took 3.8 s on the base and 0.5 ms with the change. |
| 5 | the diff read against `updateJson`, `bindVerdict` and `transitionRelease` | The texts say what the code does. |

Guard sweep: `end > 0` removed; the loop made one step; the character sets of `referenceCuts`, `scalarLine` and the two places of `init` each made smaller (item 3). Each fails a test.
