---
id: T0-MERGE-TOKEN-ONE
title: "`src/delivery/ship.ts` holds the one merge-token path, format and reader; the scaffold and GitHub ship paths call them and the token bytes do not change"
status: merged
branch: T0-MERGE-TOKEN-ONE
worktree: D:\wt\AIDLC\T0-MERGE-TOKEN-ONE
allow_paths:
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - tests/infra/ship.test.ts
  - tests/infra/github-ship.test.ts
  - tests/surface/task-ps1-argv.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-MERGE-TOKEN-ONE.md
  - specs/tasks/T0-MERGE-TOKEN-ONE.md
dod_command: npm run typecheck && node --test tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/delivery/ship.ts` shall export `mergeTokenPath(mainRoot, cardId)`, which returns `path.join(mainRoot, '.git', 'scaffold-merged', cardId)`.
  - R2. `src/delivery/ship.ts` shall export `formatMergeToken(token)`, which returns `tip=<tip>`, then `merged_pr=#<mergedPr>` for a pull request merge or `merged=<merged>` otherwise, then `utc=<utc>`, joined by line feeds with no final line feed.
  - R3. `src/delivery/ship.ts` shall export `readMergeTokenFile(mainRoot, cardId)`, which returns `undefined` when the token file is absent and otherwise the fields that `ScaffoldShipPath.readMergeToken` returns for that file on the base.
  - R4. For the same head, merge commit or pull request number and time, the GitHub ship path shall write the token file bytes that it writes on the base, for a local and a remote merge.
  - R5. Of the `.ts` files under `src/`, only `src/delivery/ship.ts` shall hold a string literal whose value is `scaffold-merged`.
  - R6. The library shall export `mergeTokenPath`, `formatMergeToken` and `readMergeTokenFile`.
  - R7. `changelog.d/T0-MERGE-TOKEN-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/ship.test.ts`, new test `T0-MERGE-TOKEN-ONE acceptance 1`, through a namespace import of `src/delivery/ship.ts`. `mergeTokenPath('M', 'T1-A')` equals `path.join('M', '.git', 'scaffold-merged', 'T1-A')`. `formatMergeToken` gives `tip=a\nmerged=b\nutc=u` and `tip=a\nmerged_pr=#42\nutc=u`. [R1] [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`, on a temporary main root. An absent token file gives `undefined`. Each text of item 1 reads back as its fields, also with CRLF line ends and a final line feed. The rows of the Parse rule section give their results. A token path that is a directory throws `EISDIR`. [R3] [dod arm 2]
  - 3. `tests/infra/github-ship.test.ts`, new test `acceptance 3`, with `Date` frozen at `2026-12-07T01:02:03.004Z` by `mock.timers`. After a remote merge of PR 42 the token file text equals `tip=<HEAD>\nmerged_pr=#42\nutc=2026-12-07T01:02:03.004Z`. After a local merge, with a scripted main head that differs from HEAD, it equals `tip=<HEAD>\nmerged=<main head>\nutc=2026-12-07T01:02:03.004Z`. Passes on the base. [R4] [dod arm 2]
  - 4. `tests/surface/task-ps1-argv.test.ts`, new test `acceptance 4`, with the file's `sourceFiles` and `holdsLiteral`. The files under `src/` that hold the literal `scaffold-merged` are `['src/delivery/ship.ts']`. [R5] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, among them `readMergeToken parses the T24 merge credential` (`ship.test.ts:242`) and the `readMergeToken` assertions of `github-ship.test.ts` (`:84-85`, `:272`, `:1008`, `:1046`, `:1190`). [R3] [R4] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the three names) and `tests/surface/layers.test.ts`. [R6] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R2] [R3] [R5]
  - 9. Reviewer-verified against the diff. Both `readMergeToken` methods return `readMergeTokenFile(mainRoot, cardId)`. The GitHub writer takes its path from `mergeTokenPath` and its two texts from `formatMergeToken`. `tokenFile` and both parse loops leave. The `ShipPath` interface does not change. [R3] [R4]
depends_on: []
budget: 125
tdd: true
sweep: "Main 7b26efc5. Token path: `src/delivery/ship.ts:411-412` (`readMergeToken`) and `src/delivery/github-ship.ts:824-826` (`tokenFile`). Parse loops: `ship.ts:410-424` and `github-ship.ts:845-858`, the same lines. Writers: `github-ship.ts:468` (local, `merged=`) and `:583` (remote, `merged_pr=#`); `writeToken` at `:828-832`. No other `.ts` file under `src/` holds `scaffold-merged`. Readers: `src/loop/card-runner.ts:3547` through the `ShipPath` interface, which does not change. `src/index.ts:37-38` re-exports both modules. Issue 552 cited `ship.ts:376-390` and `github-ship.ts:717-751` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the common verdict-file read and the worktree path rule: card T0-WORKTREE-PATH-ONE"
  - "a change to the token bytes, the parse rule of the Parse rule section or the `ShipPath` interface"
  - "`readRedReceipt` and the `.review` file names"
diagnosis:
  root_cause: "The GitHub ship path copied the scaffold token reader and its path when it was added, so the token format has two parsers and two writer strings."
  same_class: "The verdict-file reader and the worktree path rule have the same copy; T0-WORKTREE-PATH-ONE covers both."
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, T0-SHIP-CI-RESUME to T0-GATE-LINE-SHIP. tests/surface/removed-surface.test.ts:103-105 pins a comment of ship.ts, and github-ship.test.ts:1295, budget-doc.test.ts:31 and enum-once.test.ts:78 read github-ship.ts as text, and bench.test.ts:252 reads every `src/` file: all are in the DoD (T0-GATE-LINE-CORE). The test texts hold `\\n` escapes: write them through a script file and read their bytes back with cat -A before RED, since the Edit tool can turn escapes into literal characters (T0-GATE-LINE-SHIP); read back each generated regex (T0-REVIEW-EVIDENCE-IDS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-BUDGET-COUNT-RULE). The DoD runs github-ship.test.ts (about 230 s in T0-GATE-LINE-SHIP): time it before card attempt. No verify-card-run-writes file changes. Overlap: public-surface.txt with T0-TEMP-CHECKOUT-BENCH and T0-EFFORT-LADDER-ONE; T1-SHIP-PUBLISH and T1-SHIP-SCAN list both adapters. Issue 552, audit index 532; first card of two."
---

# T0-MERGE-TOKEN-ONE

From issue 552 (audit index 532). First card of two, before T0-WORKTREE-PATH-ONE.

## Deliverable
The merge token has one path, one format and one reader, in `src/delivery/ship.ts`; both ship paths use them and write the same bytes.

## Parse rule
The base rule, kept: a line splits into at most two pieces at `=`; keys are not trimmed, values are; unknown keys are ignored; a later key wins; `merged_pr` loses its first `#` and goes through `Number` unchecked. A read error is thrown.

| Token text | Fields |
|---|---|
| `tip= a \nmerged= b \nutc= u =ignored` | `{ tip: 'a', merged: 'b', utc: 'u' }` |
| ` tip=x` (leading space) | `{}` |
| `tip=a\ntip=b` | `{ tip: 'b' }` |
| `merged_pr=x` | `{ mergedPr: NaN }` |
| `merged_pr=##7` | `{ mergedPr: NaN }` |
| `other=1\ntip` | `{}` |
| empty file | `{}` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; item 3 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/delivery/ship.ts` | 40 |
| `src/delivery/github-ship.ts` | 28 |
| `tests/infra/ship.test.ts` | 30 |
| `tests/infra/github-ship.test.ts` | 16 |
| `tests/surface/task-ps1-argv.test.ts` | 5 |
| `tests/surface/public-surface.txt` | 3 |
| Changelog fragment | 1 |
| Margin | 2 |
