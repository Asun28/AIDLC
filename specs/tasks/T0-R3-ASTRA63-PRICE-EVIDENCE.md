---
id: T0-R3-ASTRA63-PRICE-EVIDENCE
title: "`bench/outcome/prices.json` prices `gpt-6.3-astra` at the vendor's standard short-context rates, and the card quotes a configured R3 decision on `gpt-6.3-astra` (issue 1056, card 2 of 2)"
status: todo
branch: T0-R3-ASTRA63-PRICE-EVIDENCE
worktree: D:\wt\AIDLC\T0-R3-ASTRA63-PRICE-EVIDENCE
allow_paths:
  - bench/outcome/prices.json
  - bench/outcome/README.md
  - tests/surface/outcome-usage.test.ts
  - changelog.d/T0-R3-ASTRA63-PRICE-EVIDENCE.md
  - specs/tasks/T0-R3-ASTRA63-PRICE-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `bench/outcome/prices.json` shall hold a `gpt-6.3-astra` row: input 8, cacheRead 0.4, cacheWrite 10, cacheWriteLong 20, output 40, tiers `30 minutes` and `12 hours`, the page URL, the read date and the `gpt-6.2-sol` note.
  - R2. The rows of the other seven models shall stay unchanged.
  - R3. `bench/outcome/README.md` shall state (a) that `prices.json` holds `gpt-6.3-astra` and the date it was read, and (b) that `gpt-6.3-astra` is priced at its short-context tier.
  - R4. `changelog.d/T0-R3-ASTRA63-PRICE-EVIDENCE.md` shall hold one line that states the new row and its source.
  - R5. Before the final DoD run, `## Attempt evidence` of this card shall quote one qualifying R3 decision, as section "The configured R3 run on gpt-6.3-astra" defines it.
acceptance:
  - 1. `T1-OUTCOME-USAGE acceptance 7` of `tests/surface/outcome-usage.test.ts` passes with eight model ids, the R1 row pinned by `assert.deepEqual` and its date checked. [R1] [dod arm 2]
  - 2. Attempt evidence holds the lane's BUILD read of the vendor page: the URL, the UTC time and the standard-tier `gpt-6.3-astra` row as the page states it, whose short-context values equal R1. [R1]
  - 3. Reviewer-verified against the diff: no other row of `prices.json` changes, the README states R3 (a) and (b), and the changelog line states R4. [R2] [R3] [R4]
  - 4. RED on the base with the test change alone: `T1-OUTCOME-USAGE acceptance 7` fails at its `assert.deepEqual` of the model ids, not at module load. Attempt evidence holds the raw TAP. [R1]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails `T1-OUTCOME-USAGE acceptance 7`. [R1]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
  - 7. Attempt evidence quotes one qualifying R3 decision of an earlier candidate: (a) its log's first line; (b) its `model:` line; (c) its result envelope's invocation id, candidate sha and outcome; (d) the paths of both files. Reviewer-verified against those files. [R5]
depends_on: [T0-R3-ASTRA63-CONFIG]
budget: 10
tdd: true
sweep: "grep -rn 'gpt-6-astra\\|gpt-6.3-astra' bench/ tests/surface/outcome-*.test.ts on 0b02eb16 plus the prototype of T0-R3-ASTRA63-CONFIG: bench/outcome/prices.json:6 (the old row, kept), README.md:100 (the price sentence), summary.json:67 and :568 (a past run's model, kept), tests/surface/outcome-usage.test.ts:223 and :228 (the model ids and dates). bench/outcome/labels.ts prices only `gpt-6.2-sol`, the labeller's model. tests/surface/outcome-labels.test.ts reads only the `gpt-6.2-sol` row."
forbid:
  - "a rate not read from the vendor page in this card's BUILD"
  - "the rates of the `gpt-6-astra` row, or a long-context, Batch, Fast or regional rate"
  - "a change to `aidlc.config.json`, the review gate or a reviewer"
non_goals:
  - "the long-context, Batch and Fast rates of the page: every row holds the standard short-context tier"
  - "a reprice of a stored row, or a change to `bench/outcome/summary.json` or other run records"
  - "the stale count \"six models\" in the name of `T1-OUTCOME-USAGE acceptance 7`, which holds seven before this card"
hygiene: "Issue 1056. Owner decision recorded in the issue comment of 2026-12-20T07:05:42Z (session of 2026-12-20 about 07:00Z): accept Codex's solution `### #1056` of `_local/orch-2026-12-19/solutions/answer-A1.txt`. Pricing comes only from verified vendor information, and no old rate is copied. The drafter read the page on 2026-12-20T23:29:19Z, HTTP 200 (`price-rows.txt`). Prototype on 0b02eb16 plus the prototype of T0-R3-ASTRA63-CONFIG: 9 lines outside the card file. Budget 10 is about 110% of 9."
doc_sync: "bench/outcome/README.md names the new row. docs/ARCHITECTURE.md, docs/OPERATIONS.md and README.md name no price."
---

# T0-R3-ASTRA63-PRICE-EVIDENCE

Issue: 1056

## Deliverable
`bench/outcome/prices.json` prices `gpt-6.3-astra` at the standard short-context rates of the vendor pricing page. The card quotes one configured R3 decision on `gpt-6.3-astra`, with its verdict and model identity.

## Authority
The owner accepted Codex's solution for issue 1056 in the session of 2026-12-20 about 07:00Z: "#1056 move R3 to gpt-6.3-astra, keeping the current fallback". The issue comment of 2026-12-20T07:05:42Z records it, with "Pricing is added only from verified vendor information" and "The change is done when a configured R3 run on the new model leaves a valid verdict with its model identity." The solution is `### #1056` of `_local/orch-2026-12-19/solutions/answer-A1.txt`. This card is card 2 of 2, after T0-R3-ASTRA63-CONFIG.

## Price source
The source is `https://developers.openai.com/api/docs/pricing`, the source of every OpenAI row. The drafter read it on 2026-12-20T23:29:19Z. Its first table is the Standard tier. It lists `gpt-6.3-astra` with these rates in USD per million tokens:

| Context | Input | Output | Cached input | 30m write | 12h write |
|---|---|---|---|---|---|
| Short, up to 272,000 input tokens | 8.00 | 40.00 | 0.40 | 10.00 | 20.00 |
| Long | 16.00 | 60.00 | 0.80 | 20.00 | 40.00 |

The same table lists `gpt-6.2-sol` at the rates its stored row holds. No promotion note applies to `gpt-6.3-astra`.

In BUILD the lane reads the page again, before RED. IF the page is unreachable, or its standard short-context row differs from R1, THEN the lane stops before RED and reports. The owner then decides the rate. The row's `date` is the UTC date of the lane's read. The test, the README and the changelog line name the same date. The prototype uses 2026-12-20.

## The configured R3 run on gpt-6.3-astra
The CLI reads `aidlc.config.json` from the main checkout (`src/cli/main.ts:86`). Before BUILD, the lane checks that the main checkout's `formalReview.command` names `gpt-6.3-astra`. IF it does not, THEN the lane stops and reports.

A qualifying R3 decision is one R3 log `<card>.r3.<n>.<8 hex>.log` whose two lines read as follows:
- The first line names reviewer `codex`, `exit=0`, `runStatus=success` and `outcome=pass` or `outcome=block`.
- The `model:` line of its stderr section reads `model: gpt-6.3-astra`.

A block qualifies as a run. The ship still needs the normal R3 pass on the final candidate.

The lane takes the first of these that exists:
1. In BUILD: a qualifying decision of another card, retained under `.aidlc/evidence/<goal>/review/<card>/` of the main checkout. The lane quotes it before the first DoD run.
2. Else this card's first qualifying R3 decision. After it, the lane quotes it in `## Attempt evidence`, with the repair if the decision blocked. The lane commits the quote before any second pass, because a card run gets one second pass. The lane then reruns the DoD, and the loop reviews the updated candidate.

The quote names the earlier candidate's sha. It approves no later edit. The retained files stay where aidlc keeps them.

IF no decision qualifies, or the loop cannot review the updated candidate within the existing allowances, THEN the lane stops before ship and reports. Examples: every decision ran on the Opus 5.5 fallback during a Codex quota hold, or the card stops for review. No gate, allowance or fallback changes.

## RED
The RED commit changes `tests/surface/outcome-usage.test.ts` only, on a base that holds T0-R3-ASTRA63-CONFIG. The file loads. `T1-OUTCOME-USAGE acceptance 7` fails at `assert.deepEqual(Object.keys(stored).sort(), [...])`: the expected list holds `gpt-6.3-astra` and the file does not. No stand-in is needed.

## Mutants
Each is applied alone to `bench/outcome/prices.json` of the prototype. Each fails `T1-OUTCOME-USAGE acceptance 7`.

| Id | Change |
|---|---|
| P1 | the row copies the `gpt-6-astra` rates (10, 1, 12.5, 25, 50) |
| P2 | the row takes the long-context rates (16, 0.8, 20, 40, 60) |
| P3 | the row takes the Batch rates (4, 0.2, 5, 10, 20) |
| P4 | the row is dated 2026-11-10 |
| P5 | the row names the tiers `5 minutes` and `1 hour` |
| P6 | the row names another source URL |
| P7 | no `gpt-6.3-astra` row |

## Size
The prototype changes 9 lines outside this file by `git diff --numstat`: the price row 1, the README 2, the test 5 and the changelog line 1. The card is registered on main first, so the PR changes this file by run records only. That leaves 90 lines for run records, the quote of acceptance 7 and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records, and the quote adds about 8. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 6 pass. On the base with the test change alone, `T1-OUTCOME-USAGE acceptance 7` fails at the model ids.

## Draft evidence
In `_local/orch-2026-12-19/issue-1056/`, on 0b02eb16 plus the prototype of T0-R3-ASTRA63-CONFIG: `price-rows.txt` (the page read), `price-red.txt`, `price-green.txt`, `price-dod.txt`, `price-mutants.txt` (P1 to P7, by `tools/price-mutants.mjs`), `price-proto.diff`, `price-numstat.txt`, `price-impact.txt`, `price-validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.


## PR summary
### What
`bench/outcome/prices.json` gains a `gpt-6.3-astra` row at the standard short-context rates of the vendor page, read 2026-12-21.
### Why / Intent
Issue 1056: R3 runs on `gpt-6.3-astra` from T0-R3-ASTRA63-CONFIG on, and the outcome benchmark had no price for it.
### How / Behaviour
One price row, its README sentence, the acceptance 7 assertions and a changelog fragment. No code changes.
### System impact
`priceOf` now prices a `gpt-6.3-astra` row, not null; no stored row, command, option, exit code or record changes; no performance, process or locking effect.
### Security
Not applicable: no new path, input, secret or dependency; the rates were read by hand from the vendor page.
### Tests and review
Acceptance 7 of `tests/surface/outcome-usage.test.ts` pins the eight ids, the row and its date; mutants P1 to P7 each fail it. DoD on Windows; CI runs the full suite and the build.
### Risk
Low: a wrong rate changes only benchmark cost estimates; acceptance 2 records the page read. Rollback: revert the commit.
### Ownership
Card T0-R3-ASTRA63-PRICE-EVIDENCE, goal g-20261221023905-09ff15, issue 1056.
### Docs
`bench/outcome/README.md` and `changelog.d/T0-R3-ASTRA63-PRICE-EVIDENCE.md`.

## Attempt evidence
Page read (item 2): https://developers.openai.com/api/docs/pricing, HTTP 200, 2026-12-21T02:40:14Z. Standard table, first row as rendered: `gpt-6.3-astra | Short $8.00 Long $16.00 | Short $40.00 Long $60.00 | Short $0.40 Long $0.80 | Short $10.00 Long $20.00 | Short $20.00 Long $40.00` (Input, Output, Cached input, 30m write, 12h write). The short values equal R1.
R3 quote (item 7), files `T0-SPEC-REQUIREMENT-LIST-FORMS.r3.1.d282966f.log` and `.result.json` under `.aidlc/evidence/g-20261221021303-2bd564/review/T0-SPEC-REQUIREMENT-LIST-FORMS/` of the main checkout. Log line 1: `# review codex exit=0 timedOut=false durationMs=79301 outputSha256=3ebea150cb782a4ed73ecb47326e9feddaf22ce4c8b297bcda64f1e808474d76 outcome=pass runStatus=success`. Log line 14 (stderr): `model: gpt-6.3-astra`. Envelope: `invocationId` `r3:T0-SPEC-REQUIREMENT-LIST-FORMS.r3.1.d282966f`, `candidateSha` `862c059a1febaf39cc31f8449bed354de4cb3f71`, `outcome` `pass`.
Items 1, 5, 6 on a86781fa: the DoD exit 0, typecheck clean (`check:tree` 476 pass), 15 tests, 15 pass, 0 fail; P1 to P7 each alone fail acceptance 7 only. Guards added: none (a data row, a README sentence, test assertions).
R3 decision 1 on a86781fa (codex, `model: gpt-6.3-astra`): block, the RED TAP was an excerpt; repair: the unedited TAP below.
RED (item 4) on f9bdfcdd, test only, base ee289de5: `node --test --test-name-pattern "acceptance 7" tests/surface/outcome-usage.test.ts`, exit 1, unedited TAP:
```
TAP version 13
# Subtest: T1-OUTCOME-USAGE acceptance 7: priceOf returns the list-price cost of a row with 5-minute and 1-hour cache writes, null for an unknown model and for a review-log row, and prices.json holds the six models with five prices, a source and the date read [R7]
not ok 1 - T1-OUTCOME-USAGE acceptance 7: priceOf returns the list-price cost of a row with 5-minute and 1-hour cache writes, null for an unknown model and for a review-log row, and prices.json holds the six models with five prices, a source and the date read [R7]
  ---
  duration_ms: 4.4358
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-R3-ASTRA63-PRICE-EVIDENCE\\tests\\surface\\outcome-usage.test.ts:210:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        'claude-fable-5-2',
        'claude-haiku-5-5',
        'claude-opus-5-5',
        'claude-sonnet-5-5',
    ...
        'gpt-6.2-sol',
    -   'gpt-6.3-astra'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'claude-fable-5-2'
    1: 'claude-haiku-5-5'
    2: 'claude-opus-5-5'
    3: 'claude-sonnet-5-5'
    4: 'gpt-5.6-sol'
    5: 'gpt-6-astra'
    6: 'gpt-6.2-sol'
    7: 'gpt-6.3-astra'
  actual:
    0: 'claude-fable-5-2'
    1: 'claude-haiku-5-5'
    2: 'claude-opus-5-5'
    3: 'claude-sonnet-5-5'
    4: 'gpt-5.6-sol'
    5: 'gpt-6-astra'
    6: 'gpt-6.2-sol'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-R3-ASTRA63-PRICE-EVIDENCE/tests/surface/outcome-usage.test.ts:223:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 528.3809
```
