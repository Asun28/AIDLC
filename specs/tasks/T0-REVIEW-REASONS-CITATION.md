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

## PR summary

### What
`findingCitation` in `src/core/review-policy.ts` returns the file and the line digits that a review reason cites. Five readers now read the line numbers only through it, and each result stays as on the base. `bench/outcome/panel.ts` imports the exported `citedSite` of the bench and drops its own copy.

### Why / Intent
Issue 559 found the cited line range parsed four times, by three patterns and one suffix cut. A change to one copy could miss the others. This is card 1 of 2, before T0-REVIEW-REASONS-TAGS.

### How / Behaviour
`FINDING_LOCATION` gains two capture groups for the line digits; its match text, index and first group stay the same. `findingCitation` returns those digits as written. `findingIdentity`, `findingSite`, `preExistingAdvisory` and `citedSite` each keep their own rule: the 40-line cut, the suffix as written, the changed-line test and the ordered range.
Read in this order: `src/core/review-policy.ts`, `src/review/pre-review.ts`, `src/review/bench.ts`, `bench/outcome/panel.ts`, then the tests.

### System impact
The library exports one more name, `findingCitation`. No message, finding identity, class site or bench score changes.
CLI/API/state compatibility: `findingCitation` joins the public surface. No command, option, configuration key or stored record changes.
Performance and resource lifetime: no new process, file or module under `src/`. The bench start count does not change.
Concurrency and locking: Not applicable: the change adds a pure function and takes no lock.

### Security
The readers parse the same reason text with the same pattern as before.
Permissions and trust boundaries: Not applicable: no new path to run, read or write.
Untrusted input: the reviewer reason text, read by the same pattern as on the base; only capture groups are added.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/review-reasons.test.ts` checks the citation rows, the pattern against the base literal, and the policy rows of each reader. `tests/surface/review-reasons-once.test.ts` checks that one file holds the range group and that the panel holds no `citedSite` copy.
Failure cases: a reason with no location, no line, a reversed range, leading zeros and two locations each have a row.
Evidence and verification limits: the DoD result and the guard sweep are in the Attempt evidence. CI runs the full suite and the build.

### Risk
Low: each reader keeps its rule, and the base tests of each reader run unchanged.
Failure and detection: a wrong reader shows as a changed finding identity, class site, `[pre-existing]` decision or bench score, and the reader tests fail.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-REVIEW-REASONS-CITATION, goal g-20261207193146-f66a92, issue 559.

### Docs
Not applicable: no command, flag or file name changes; the changelog fragment records the change.

## Attempt evidence

Sites checked on main a230896a: `FINDING_LOCATION` :310, `findingLocation` :318, `findingIdentity` :374, `findingSite` :424 of `src/core/review-policy.ts`; `CITED_LINES` :219 and `preExistingAdvisory` :226 of `src/review/pre-review.ts`; `citedSite` :481 of `src/review/bench.ts`; the copy :185-192 of `bench/outcome/panel.ts`. No file of the card changed on main between 5882b793 and a230896a.

RED receipt: commit 1ed143ae (tests), run on the base sources of a230896a. Items 1, 4, 5 and 8 fail; items 2 and 3 pass. The raw TAP is below.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/review-reasons.test.ts` `acceptance 1` | fails on base (not a function), passes |
| 2 | same file, `acceptance 2` | passes on base and after |
| 3 | same file, `acceptance 3` | passes on base and after |
| 4 | same file, `acceptance 4` | fails on base (not a function), passes |
| 5 | `tests/surface/review-reasons-once.test.ts` `acceptance 5` | fails on base (bench.ts 2, pre-review.ts 1, panel.ts 1 and the panel copy), passes |
| 6 | DoD files run with no base line changed; `git diff a230896a --stat -- tests` shows only the two new files and one added `FILES` line | passes, DoD exit 0 |
| 7 | `npm run typecheck` (tsc, `check:tree`) in the DoD; `public-surface.txt` gains `findingCitation` | passes, DoD exit 0 |
| 8 | `tests/core/review-reasons.test.ts` `acceptance 8`; `changelog-fragments.test.ts` in the DoD | fails on base (no fragment), passes |
| 9 | RED TAP below | items 1, 4, 5 and 8 fail; items 2 and 3 pass |
| 10 | reviewer, against the diff | for R3 |
| 11 | `package.json` `check:tree` and `FILES` of `check-tree.test.ts` list the new test after `review-allowance-literals`; `npm run typecheck` runs `check:tree` | passes, DoD exit 0 |

### Guard sweep
Each edit was made by `D:	mpaidlc-rrcsweep.mjs` (outside the worktree, anchor checked to occur once), run against the named test files, then restored from the saved text. G1 to G13 ran against the tests of 93d3c0f5; G3 and G7 ran again against 1ed143ae.

| Guard | Loosened form | Test file | Result |
|---|---|---|---|
| G1 `findingCitation` needs a file | `m ? { file: file!, ... }` | `review-reasons.test.ts` | fails `acceptance 1` |
| G2 `findingCitation` group order | `from: m[3], to: m[2]` | `review-reasons.test.ts` | fails `acceptance 1`, `3`, `4` |
| G3 `FINDING_LOCATION` captures the end line | end group not captured | `review-reasons.test.ts` | fails `acceptance 1`, `3`, `4` |
| G4 `findingIdentity` needs a line | `!c` in place of `c?.from === undefined` | `review-reasons.test.ts` | fails `acceptance 3` (survives `finding-identity.test.ts`) |
| G5 `findingIdentity` single line | `Number(c.to)` | `finding-identity.test.ts` | fails `T1-FINDING-IDENTITY acceptance 2` |
| G6 `findingIdentity` 40-line cut | no `Math.min` | `review-reasons.test.ts` | fails `acceptance 3` |
| G7 `findingSite` start line as written | always `:${c.from}` | `review-reasons.test.ts` | fails `acceptance 3` (the row without a line, added for this guard) |
| G8 `findingSite` end line as written | always `-${c.to}` | `review-block.test.ts`, `repair-check.test.ts` | 3 and 1 fail |
| G9 `preExistingAdvisory` needs a line | `!c` in place of `c?.from === undefined` | `pre-review.test.ts` | fails `T1-REVIEW-PRE-EXISTING acceptance 3` |
| G10 `preExistingAdvisory` single line | `Number(c.to)` | `pre-review.test.ts`, `pre-existing.test.ts` | 3 and 2 fail |
| G11 `citedSite` needs a line | `!c` in place of `c?.from === undefined` | `review-reasons.test.ts` | fails `acceptance 4` |
| G12 `citedSite` orders the range | `from: a, to: b` | `review-reasons.test.ts` | fails `acceptance 4` |
| G13 `citedSite` single line | `Number(c.to)` | `review-reasons.test.ts` | fails `acceptance 4` |
| G14 `!file` in the three readers | dropped | none | equivalent: `findingCitation` returns a file whenever it returns a value, and `findingLocation` never returns an empty string, so `c?.from !== undefined` implies `file` is set; the check gives `file` its type |
| G15 `m` in `findingCitation` | dropped | none | equivalent: `findingLocation` returns a file only when `FINDING_LOCATION` matches |

Budget: 128 of 128 outside the card file (91 added, 37 deleted): `review-policy.ts` 22, `pre-review.ts` 13, `bench.ts` 12, `panel.ts` 11, `review-reasons.test.ts` 49, `review-reasons-once.test.ts` 16, `package.json` 2, `check-tree.test.ts` 1, `public-surface.txt` 1, changelog 1.

### DoD
Session run in the worktree at 1ed143ae with this card file, TEMP and TMP in `D:	mpaidlc-rrc	mp`, exit 0 in 472 s.

- `npm run typecheck`: tsc clean; `check:tree` `# tests 245`, `# pass 245`, `# fail 0`.
- `node --test` of the 21 DoD files: `# tests 351`, `# suites 30`, `# pass 351`, `# fail 0`, `# cancelled 0`, `# skipped 0`, `# duration_ms 441570.0074`.

### RED receipt
`node --test --test-reporter=tap tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts` on the base sources of a230896a with the tests of 1ed143ae, exit 1:

```text
TAP version 13
# Subtest: T0-REVIEW-REASONS-CITATION acceptance 1: findingCitation gives the first location file and its line digits as written [R1]
not ok 1 - T0-REVIEW-REASONS-CITATION acceptance 1: findingCitation gives the first location file and its line digits as written [R1]
  ---
  duration_ms: 0.7677
  type: 'test'
  location: 'D:\\tmp\\aidlc-rrc\\base\\tests\\core\\review-reasons.test.ts:23:1'
  failureType: 'testCodeFailure'
  error: 'policy.findingCitation is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-rrc/base/tests/core/review-reasons.test.ts:24:81)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-REVIEW-REASONS-CITATION acceptance 2: FINDING_LOCATION gives the match text, index and first group of the base pattern [R2]
ok 2 - T0-REVIEW-REASONS-CITATION acceptance 2: FINDING_LOCATION gives the match text, index and first group of the base pattern [R2]
  ---
  duration_ms: 0.8965
  type: 'test'
  ...
# Subtest: T0-REVIEW-REASONS-CITATION acceptance 3: findingIdentity, preExistingAdvisory and blockClasses keep their policies [R3]
ok 3 - T0-REVIEW-REASONS-CITATION acceptance 3: findingIdentity, preExistingAdvisory and blockClasses keep their policies [R3]
  ---
  duration_ms: 6.7433
  type: 'test'
  ...
# Subtest: T0-REVIEW-REASONS-CITATION acceptance 4: the exported citedSite of the bench orders the range and needs a line [R3] [R4]
not ok 4 - T0-REVIEW-REASONS-CITATION acceptance 4: the exported citedSite of the bench orders the range and needs a line [R3] [R4]
  ---
  duration_ms: 0.373
  type: 'test'
  location: 'D:\\tmp\\aidlc-rrc\\base\\tests\\core\\review-reasons.test.ts:42:1'
  failureType: 'testCodeFailure'
  error: 'bench.citedSite is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-rrc/base/tests/core/review-reasons.test.ts:43:32)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-REVIEW-REASONS-CITATION acceptance 8: the changelog fragment states the deliverable in one entry [R7]
not ok 5 - T0-REVIEW-REASONS-CITATION acceptance 8: the changelog fragment states the deliverable in one entry [R7]
  ---
  duration_ms: 1.3057
  type: 'test'
  location: 'D:\\tmp\\aidlc-rrc\\base\\tests\\core\\review-reasons.test.ts:47:1'
  failureType: 'testCodeFailure'
  error: "ENOENT: no such file or directory, open 'D:\\tmp\\aidlc-rrc\\base\\changelog.d\\T0-REVIEW-REASONS-CITATION.md'"
  code: 'ENOENT'
  stack: |-
    readFileSync (node:fs:440:20)
    fragmentEntry (file:///D:/tmp/aidlc-rrc/base/tests/infra/changelog.ts:56:10)
    TestContext.<anonymous> (file:///D:/tmp/aidlc-rrc/base/tests/core/review-reasons.test.ts:48:13)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-REVIEW-REASONS-CITATION acceptance 5: only src/core/review-policy.ts holds the range group, once, and the panel holds no citedSite [R4] [R5]
not ok 6 - T0-REVIEW-REASONS-CITATION acceptance 5: only src/core/review-policy.ts holds the range group, once, and the panel holds no citedSite [R4] [R5]
  ---
  duration_ms: 98.8671
  type: 'test'
  location: 'D:\\tmp\\aidlc-rrc\\base\\tests\\surface\\review-reasons-once.test.ts:11:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
    +     'bench/outcome/panel.ts',
    +     1
    +   ],
    +   [
          'src/core/review-policy.ts',
          1
        ],
    +   [
    +     'src/review/bench.ts',
    +     1
    +   ],
    +   [
    +     'src/review/pre-review.ts',
    +     1
    +   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'src/core/review-policy.ts'
      1: 1
  actual:
    0:
      0: 'bench/outcome/panel.ts'
      1: 1
    1:
      0: 'src/core/review-policy.ts'
      1: 1
    2:
      0: 'src/review/bench.ts'
      1: 1
    3:
      0: 'src/review/pre-review.ts'
      1: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-rrc/base/tests/surface/review-reasons-once.test.ts:14:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..6
# tests 6
# suites 0
# pass 2
# fail 4
# cancelled 0
# skipped 0
# todo 0
# duration_ms 546.5795
```
