---
id: T0-REVIEW-REASONS-CITATION
title: "`src/core/review-policy.ts` reads the location a review reason cites as `findingCitation`, and the finding identity, the class sites, the `[pre-existing]` rule, the reviewer bench and the outcome panel read it only through that reader"
status: merged
branch: T0-REVIEW-REASONS-CITATION
worktree: D:\wt\AIDLC\T0-REVIEW-REASONS-CITATION
allow_paths:
  - src/core/review-policy.ts
  - src/review/pre-review.ts
  - src/review/bench.ts
  - bench/outcome/panel.ts
  - tests/core/review-reasons.test.ts
  - tests/surface/review-reasons-once.test.ts
  - tests/surface/public-surface.txt
  - package.json
  - tests/surface/check-tree.test.ts
  - changelog.d/T0-REVIEW-REASONS-CITATION.md
  - specs/tasks/T0-REVIEW-REASONS-CITATION.md
dod_command: npm run typecheck && node --test tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts tests/core/review-policy.test.ts tests/core/finding-identity.test.ts tests/core/finding-severity.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/review-block.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/pre-existing.test.ts tests/surface/pre-review.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/outcome-panel.test.ts tests/surface/review-exports.test.ts tests/surface/config.test.ts tests/surface/bench.test.ts tests/surface/enum-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `findingCitation(reason)`, which returns `undefined` without a `findingLocation`, else exactly `{ file, from, to }`: that file and the digit strings of the first location's `:n` or `:n-m` as written, each `undefined` when absent.
  - R2. `FINDING_LOCATION` shall give the match text, the index and the first group that it gives on the base for every input.
  - R3. For the same reason, line reader and changed-line map, `findingIdentity`, `blockClasses`, `preExistingAdvisory`, the bench score, the bench draft and the outcome panel checks shall return what they return on the base.
  - R4. `bench/outcome/panel.ts` shall call the `citedSite` that `src/review/bench.ts` exports in place of its own copy.
  - R5. The `.ts` files under `src/` and `bench/` shall hold the text `(?:-(\d+))?` exactly once, in `src/core/review-policy.ts`.
  - R6. The library shall export `findingCitation`.
  - R7. `changelog.d/T0-REVIEW-REASONS-CITATION.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/review-reasons.test.ts`, new, test `T0-REVIEW-REASONS-CITATION acceptance 1`, through a namespace import of `src/core/review-policy.ts`. `findingCitation` returns the value of each Citation row, compared with `deepStrictEqual`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. For each input of the Citation rows, `FINDING_LOCATION.exec` gives the same match text, index and first group as the base literal `/@\s*([^\s@:]+)(?::\d+(?:-\d+)?)?/u`, or null where it gives null. Passes on the base. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, the rows of Policy rows for `findingIdentity`, `preExistingAdvisory` and `blockClasses`. The expected values are literals. Passes on the base. [R3] [dod arm 2]
  - 4. Same file, test `acceptance 4`, through a namespace import of `src/review/bench.ts`. `citedSite` returns the value of each `citedSite` row of Policy rows. [R3] [R4] [dod arm 2]
  - 5. `tests/surface/review-reasons-once.test.ts`, new, test `T0-REVIEW-REASONS-CITATION acceptance 5`. Over every `.ts` file under `src/` and `bench/`, the list of each file that holds the R5 text with its count equals `[['src/core/review-policy.ts', 1]]`. The matches of `/function\s+citedSite\b/g` in `bench/outcome/panel.ts` are `[]`. [R4] [R5] [dod arm 2]
  - 6. The base tests of the DoD files pass with no line changed, among them the identity rows of `tests/core/finding-identity.test.ts`, the `[pre-existing]` rows of `pre-review.test.ts` and `pre-existing.test.ts`, the class rows of `review-block.test.ts` and `repair-check.test.ts`, the hit and miss rows of `review-bench.test.ts`, the draft sites of `review-bench-export.test.ts` and the saved-case rules of `outcome-panel.test.ts`. [R3] [dod arm 2]
  - 7. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `findingCitation`), `tests/surface/export-importers.test.ts` and `tests/surface/layers.test.ts`. [R4] [R6] [dod arm 1]
  - 8. `tests/core/review-reasons.test.ts`, test `acceptance 8`. `fragmentEntry(root, 'T0-REVIEW-REASONS-CITATION')` of `tests/infra/changelog.ts` starts with `- T0-REVIEW-REASONS-CITATION: `. `tests/surface/changelog-fragments.test.ts` passes. The line's text is reviewer-verified against the diff. [R7] [dod arm 2]
  - 9. RED receipt. The complete raw TAP of items 1 to 5 and 8 on the base. Items 1, 4, 5 and 8 fail; items 2 and 3 pass. [R1] [R4] [R5] [R7]
  - 10. Reviewer-verified against the diff. `findingIdentity`, `findingSite`, `preExistingAdvisory` and both `citedSite` readers read the line numbers only through `findingCitation`. Each keeps its own policy, as the Policy rows state. `CITED_LINES` is removed. [R3]
  - 11. `tests/surface/review-reasons-once.test.ts` is added to the `check:tree` script of `package.json` and to `FILES` of `tests/surface/check-tree.test.ts`, at its sorted place in both. `npm run typecheck` exits 0, with acceptance 1 and 4 of `check-tree.test.ts`. [R5] [dod arm 1]
depends_on: []
budget: 128
tdd: true
sweep: "Main 429b550a. Greps of `src/` and `bench/` for the range group of R5, for `FINDING_LOCATION`, `findingLocation` and `citedSite`. Range readers: `src/core/review-policy.ts:371` (`findingIdentity`), `src/review/pre-review.ts:219` (`CITED_LINES`, read at `:230`), `src/review/bench.ts:482-489` (`citedSite`, called at `:515`, `:698` and `:792`), and the copy `bench/outcome/panel.ts:185-192` (called at `:203` and `:218`). Suffix reader: `review-policy.ts:421-425` (`findingSite`). Not migrated: `bench/outcome/labels.ts:98` reads only the first line number of the match text, and `bench/outcome/history.ts:31` has its own pattern for a drive-letter path. `src/index.ts` re-exports `review-policy.ts`. Issue 559 cited `review-policy.ts:343-346`, `:358-362`, `pre-review.ts:223`, `:234-239`, `bench.ts:497-504` and `panel.ts:185-192` at fc3b8684. At c2efecc5, `check:tree` of `package.json` does not list `tests/surface/review-reasons-once.test.ts`; acceptance 4 of `tests/surface/check-tree.test.ts` fails on a test file that reads `src/` whole and is not listed."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 559: whether `draftClass` of `src/review/bench.ts` reads the core dimension reader. It keeps its own dimension pattern as on the base"
  - "the class-tag pattern and the spec-axis predicate: card T0-REVIEW-REASONS-TAGS"
  - "`bench/outcome/labels.ts` and `bench/outcome/history.ts`, which read other forms of the citation"
  - "a change to the citation form, to `ADVISORY_TAG` or to the policy of any reader"
  - "a new module under `src/` and a raise of a bench ceiling"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Build the backslash of the Windows row with String.fromCharCode(92) and read the test bytes back (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). Item 5 asserts on the matched lists (T0-TEMP-CHECKOUT-BENCH). Run the guard sweep on each policy a reader keeps: the 40-line cut, the ends of preExistingAdvisory, the swap of citedSite and the suffix as written (T0-JOURNAL-PAYLOAD-AUDIT). citedSite gets its importer in bench/outcome/panel.ts (T0-EXPORT-IMPORTERS). No new src module, so the bench startFsCalls count is unchanged. Wait for the DoD exit, not the first summary (T0-TEMP-CHECKOUT-REPRO); edit no test while a run reads it (T0-LOCK-ORDER-HARNESS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. Text readers in the DoD: enum-once.test.ts:21-23 (review-policy.ts); config.test.ts:142 (pre-review.ts); review-bench.test.ts:421 and temp-checkout-once.test.ts:9 (bench.ts, the second in check:tree); bench.test.ts:253 and review-bench.test.ts:424 read every src file; path-match-core.test.ts:43 (bench.ts) runs in check:tree. No verify-card-run-writes file changes. Overlap: review-policy.ts, pre-review.ts, bench.ts and public-surface.txt with T0-REVIEW-REASONS-TAGS (depends on this card); review-policy.ts, bench.ts and public-surface.txt with T0-VERDICT-BINDING-BENCH; pre-review.ts and bench.ts with T0-PROMPT-TRANSPORT-PANEL and T0-REVIEW-DIFF-DELETED; public-surface.txt with T0-EFFORT-LADDER-ONE (queued). Base DoD tests on main 429b550a, without typecheck, new tests and config.test.ts: 346 s, 292 pass, on a host loaded by parallel runs. Issue 559, audit index 532; card 1 of 2. check:tree registration added (lesson from T0-PROMPT-TRANSPORT-LOOP stop, 2026-12-07); T0-REVIEW-REASONS-TAGS then adds its test to the listed file. Overlap: `package.json` and `check-tree.test.ts` with T0-GOAL-READMIT-FINISHED and T0-VERDICT-BINDING-LOOP (todo)."
---

# T0-REVIEW-REASONS-CITATION

From issue 559 (audit index 532). Card 1 of 2, before T0-REVIEW-REASONS-TAGS.

## Deliverable
One reader in `src/core/review-policy.ts` returns the file and line numbers a review reason cites, and four readers in three files use it with their own policies unchanged; the outcome panel imports the bench's reader instead of its copy.

## Citation rows
`B` is one backslash. `F` is `{ file: 'src/a.ts', from: ..., to: ... }` with the two values given.

| Reason | `findingCitation` |
|---|---|
| `[spec] 6 x @ src/a.ts:3: y` | `F` with `'3'`, `undefined` |
| `[spec] 6 x @ ./src/a.ts:3-9: y` | `F` with `'3'`, `'9'` |
| `[spec] 6 x @ srcBa.ts:3: y` | `F` with `'3'`, `undefined` |
| `[spec] 6 x @ src/a.ts: y` | `F` with `undefined`, `undefined` |
| `[spec] 6 x @ src/a.ts:12-10: y` | `F` with `'12'`, `'10'` |
| `[spec] 6 x @ src/a.ts:007: y` | `F` with `'007'`, `undefined` |
| `[spec] 6 x @ src/a.ts:3 and @ src/b.ts:4: y` | `F` with `'3'`, `undefined` |
| `[spec] 6 x -> y` | `undefined` |
| `[spec] 6 x @ ->: y` | `undefined` |

## Policy rows
`P` is `[spec] [pre-existing] 6 x @ src/a.ts:12-10: y`. `read` records its calls and returns `['x']`.

| Call | Result |
|---|---|
| `findingIdentity('[spec] 6 x @ src/a.ts:3-100: y', read)` | one call of `read`, `('src/a.ts', 3, 42)` |
| `findingIdentity('[spec] 6 x @ src/a.ts:12-10: y', read)` | one call of `read`, `('src/a.ts', 12, 10)` |
| `preExistingAdvisory(P, new Map([['src/a.ts', [[11, 11]]]]))` | `false` |
| `preExistingAdvisory(P, new Map([['src/a.ts', [[13, 13]]]]))` | `true` |
| `blockClasses` of one open finding `F1` with class `c` and reason `[spec] 6 x (class: c) @ src/a.ts:007-9: y` | `[{ class: 'c', ids: ['F1'], sites: ['src/a.ts:007-9'] }]` |
| `citedSite('[spec] 6 x @ src/a.ts:12-10: y')` | `{ file: 'src/a.ts', from: 10, to: 12 }` |
| `citedSite('[spec] 6 x @ ./src/a.ts:3: y')` | `{ file: 'src/a.ts', from: 3, to: 3 }` |
| `citedSite('[spec] 6 x @ src/a.ts: y')` | `undefined` |
| `citedSite('[spec] 6 x @ ->: y')` | `undefined` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts tests/core/review-policy.test.ts tests/core/finding-identity.test.ts tests/core/finding-severity.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/review-block.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/pre-existing.test.ts tests/surface/pre-review.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/outcome-panel.test.ts tests/surface/review-exports.test.ts tests/surface/config.test.ts tests/surface/bench.test.ts tests/surface/enum-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 4, 5 and 8 fail on the base and pass after; items 2 and 3 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/review-policy.ts` | 14 |
| `src/review/pre-review.ts` | 8 |
| `src/review/bench.ts` | 8 |
| `bench/outcome/panel.ts` | 10 |
| `tests/core/review-reasons.test.ts` | 50 |
| `tests/surface/review-reasons-once.test.ts` | 18 |
| `tests/surface/public-surface.txt` | 1 |
| `package.json`, `tests/surface/check-tree.test.ts` (`check:tree`) | 3 |
| Changelog fragment | 1 |
| Margin | 15 |
