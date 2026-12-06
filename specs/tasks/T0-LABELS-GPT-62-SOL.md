---
id: T0-LABELS-GPT-62-SOL
title: "The Codex labeller of `bench/outcome/labels.ts` runs `gpt-6.2-sol` in place of the legacy `gpt-5.6-sol`, costs it with its own price and logs the model id"
status: merged
branch: T0-LABELS-GPT-62-SOL
worktree: D:\wt\AIDLC\T0-LABELS-GPT-62-SOL
allow_paths:
  - bench/outcome/labels.ts
  - bench/outcome/prices.json
  - bench/outcome/README.md
  - tests/surface/outcome-labels.test.ts
  - tests/surface/outcome-usage.test.ts
  - changelog.d/T0-LABELS-GPT-62-SOL.md
  - specs/tasks/T0-LABELS-GPT-62-SOL.md
dod_command: npm run typecheck && node --test tests/surface/outcome-labels.test.ts tests/surface/outcome-usage.test.ts tests/surface/outcome-adjudicate.test.ts tests/surface/outcome-baseline.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `runLabels` asks the Codex labeller, it shall run `codex` with the argv `exec -m gpt-6.2-sol -c model_reasoning_effort=low --sandbox read-only --json`.
  - R2. `codexAnswer` shall cost a call with the `gpt-6.2-sol` entry of the price table it is given, and give a null cost when the table holds no such entry.
  - R3. `bench/outcome/labels.ts` shall name the Codex labeller model in one constant that the command and the price key both read.
  - R4. WHEN `runLabels` writes the log line of a Codex call, with a label or without one, the line shall carry `modelId` with the model the command names, beside every field of the base.
  - R5. `readLog` shall read a log that mixes Codex lines with `modelId` and without it as the base reads those lines without that field.
  - R6. `bench/outcome/prices.json` shall hold an entry `gpt-6.2-sol` with the values of section Price and keep every entry of the base unchanged.
  - R7. `bench/outcome/README.md` and the header comment of `bench/outcome/labels.ts` shall state the statements of section Doc text.
  - R8. `changelog.d/T0-LABELS-GPT-62-SOL.md` shall state in one line that the Codex labeller of the outcome bench runs `gpt-6.2-sol` and logs the model id.
acceptance:
  - 1. `tests/surface/outcome-labels.test.ts`. The price fixtures at `:91`, `:97` and `:100` take the key `gpt-6.2-sol` in place of `gpt-5.6-sol`. Their numbers and every expected value stay. [R2] [dod arm 2]
  - 2. Same file, the price read at `:135`. The test reads the `gpt-6.2-sol` entry of `prices.json`, asserts that the entry exists, and only then reads its `output`. [R2] [R6] [dod arm 2]
  - 3. Same file, new test. A call with input, cached input and output tokens gives a null cost with a table that holds only `gpt-5.6-sol`. With a table that holds both models it gives the cost at the `gpt-6.2-sol` numbers. [R2] [dod arm 2]
  - 4. Same file, new test in the form of the test at `:132`, with a runner that keeps the whole argv. The Codex call is the command `codex` with exactly the argv of R1. [R1] [dod arm 2]
  - 5. Same file. The helper `codexLine` at `:140` gains `modelId: 'gpt-6.2-sol'`, so every exact comparison of a Codex log line requires it, for a call with a label, a call that exits 1 and a call that throws. The helper `claudeLine` stays, so a Claude log line carries no `modelId`. [R4] [dod arm 2]
  - 6. Same file, new test of `readLog` over the fixture of section Mixed log. It asserts the label, `ask` and the tail of each of the four findings, and the spend. It passes against the base and against the candidate. [R5] [dod arm 2]
  - 7. `tests/surface/outcome-usage.test.ts`. The key list at `:222` gains `gpt-6.2-sol`. The date assertion at `:227` becomes `assert.equal(entry.date, model === 'gpt-6.2-sol' ? '2026-12-06' : '2026-11-10', model);`. A new assertion deep-equals the stored `gpt-6.2-sol` entry with section Price. [R6] [dod arm 2]
  - 8. RED receipt. Run the candidate's two test files against `bench/outcome/labels.ts` and `bench/outcome/prices.json` of the base commit (0aff9c7d for both files when this card was written). Capture the command, the exit status and the raw TAP lines (`--test-reporter=tap`). The tests of section RED tests fail on an assertion, a missing price entry included, and no test fails on a thrown `TypeError`. Every other test of the two files passes, the test of item 6 among them. [R1] [R2] [R4] [R6]
  - 9. Reviewer-verified against the diff. `gpt-6.2-sol` occurs once in the code of `bench/outcome/labels.ts`, in the constant of R3, and `gpt-5.6-sol` occurs only in its header comment. The `gpt-5.6-sol` entry of `prices.json` is byte-equal to the base. The two texts state section Doc text. The changelog line states R8. [R3] [R6] [R7] [R8]
  - 10. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. `tests/surface/outcome-adjudicate.test.ts`, `tests/surface/outcome-baseline.test.ts` and `tests/surface/changelog-fragments.test.ts` pass with no line changed. [dod arm 1] [dod arm 2]
depends_on: []
budget: 90
tdd: true
sweep: "Main 0aff9c7d. `git grep -n 'gpt-5\\.6-sol' -- bench tests`: `bench/outcome/labels.ts:49` (the command) and `:129` (the price key), both changed; `bench/outcome/prices.json:7` (the entry, stays: it prices usage rows of that model); `bench/outcome/README.md:98` (changed by R7); `bench/outcome/summary.json:61` (a stored usage row, stays); `tests/surface/outcome-labels.test.ts:91, 97, 100, 135` (changed by acceptance 1 and 2); `tests/surface/outcome-usage.test.ts:222` (changed by acceptance 7), `:258` and `:260` (a comment and a fixture on the stored `gpt-5.6-sol` price, stay); `tests/core/roles.test.ts:32` and `tests/infra/review-queue.test.ts:17` (fixture values, stay). `tests/surface/outcome-usage.test.ts:227` requires the date `2026-11-10` of every entry (changed by acceptance 7). Readers of the log: `readLog` in `labels.ts` and `bench/outcome/adjudicate.ts:104` read named fields and accept a line with one more field. `priceOf` (`bench/outcome/usage.ts:219`) prices a usage row by the entry of its model, so the new entry also prices the `gpt-6.2-sol` rows of a usage run, which have no price today. Other card on these paths (`aidlc cards impact`): T1-OUTCOME-HISTORY (todo) names `bench/outcome/README.md` and `tests/surface/outcome-usage.test.ts`; neither card needs the other, and they run one after another."
forbid: [network, credentials]
non_goals:
  - "running the labeller, asking again a finding whose log holds a label, a change of a log line that exists, and any change of `bench/outcome/labels.jsonl`, `labels-final.jsonl` or `docs/reliability/baseline.md`"
  - "a measurement of how `gpt-6.2-sol` agrees with the owner's labels: the card claims no labelling accuracy for it, and the next labelling run decides how to report rows of the two models"
  - "a `modelId` on a Claude log line, a model id on a row of `labels.jsonl`, and the Claude commands of `labels.ts` and `adjudicate.ts`"
  - "`CALL_CEILING_USD`, `CODEX_CALL_BOUND_USD` and `SPEND_CEILING_USD`, and the long-context price of `gpt-6.2-sol`"
  - "the stored `gpt-5.6-sol` price, which is the promotional price read on 2026-11-10: a correction needs a decision on dated prices (issue 786)"
  - "`DEFAULT_MODELS.gpt` (card T0-ROLES-GPT-62-SOL) and the R3 commands (issue 672)"
hygiene: "Use the literal `gpt-6.2-sol` in the tests: a named import of a new export fails the whole test file on the base and spoils the RED receipt. Mutation rows for the attempt evidence, each one edit restored by copy: the price key left at `gpt-5.6-sol` fails items 1 and 3; the command left at `gpt-5.6-sol` fails item 4; `modelId` removed from the log line fails item 5; the new entry removed from `prices.json` fails items 2 and 7. Overlap, main 0aff9c7d: the active todo card T1-OUTCOME-HISTORY names `bench/outcome/README.md` and `tests/surface/outcome-usage.test.ts`; run apart from it."
doc_sync: required
---

# T0-LABELS-GPT-62-SOL

## Deliverable
The second labeller of the outcome bench asks `gpt-6.2-sol`. Its cost comes from the price of that model. Every Codex call record written from this card on names the model the call asked, unsuccessful calls included. Records that exist stay as they are.

## Why
`bench/outcome/labels.ts:49` runs the Codex labeller on `gpt-5.6-sol`, and `:129` costs each call with the `gpt-5.6-sol` price. The model catalog that `codex-cli 0.174.0` fetched on 2026-12-05 hides that model and calls it legacy. It lists `gpt-6.2-sol` as "Fast, go-to model for coding and everyday work." Both models answered a live call on 2026-12-06.

In the session on 2026-12-06 the owner wrote "replace gpt-5.6-sol" for the role defaults (card T0-ROLES-GPT-62-SOL). Asked whether the labeller is replaced too, in a second card, the owner answered "yes please".

Three facts shape the card:

1. The labeller is a measured instrument. `docs/reliability/baseline.md` rests on 252 labelled findings, and on every one of the 20 disagreements the owner sampled, the owner's label equals the Codex label. That result belongs to `gpt-5.6-sol`. The replacement does not carry it over. No record measures `gpt-6.2-sol` as a labeller.
2. The log keeps a label per finding and labeller (`readLog`), with the labeller written as `claude` or `codex`. A later run asks only a finding with no label. A later run may therefore produce a log with Codex labels of both models. R4 makes the two tellable: a new Codex record names the model it asked, and a Codex record without `modelId` is a call to `gpt-5.6-sol`. The committed `labels.jsonl` holds no model id per row, so its rows alone cannot tell them apart.
3. `prices.json` has no entry for `gpt-6.2-sol`. With the command changed and the price key left, every call would be costed at the wrong price. With the key changed and no entry, the cost is null, and the run stops with exit 3 at the first Codex call (`codex call over bound`).

Claude and Codex gpt-6-astra agreed this card on 2026-12-06, in rounds 5 and 6 (`_local/upstream-refresh-consensus/`, not tracked).

## Price
R6 and acceptance 7. Read on 2026-12-06 from `https://developers.openai.com/api/docs/pricing`, section "Standard pricing data", row `gpt-6.2-sol`, USD per million tokens. The page defines "Short context: ≤272K input tokens. Long context: >272K input tokens."

| Page column | Page value | Field of the entry | Value |
|---|---|---|---|
| Short context input | $2.00 | `input` | 2 |
| Short context cached input | $0.10 | `cacheRead` | 0.1 |
| Short context 30m write | $2.50 | `cacheWrite` | 2.5 |
| Short context 12h write | $5.00 | `cacheWriteLong` | 5 |
| Short context output | $10.00 | `output` | 10 |
| | | `cacheWriteTier` | `30 minutes` |
| | | `cacheWriteLongTier` | `12 hours` |
| | | `source` | `https://developers.openai.com/api/docs/pricing` |
| | | `date` | `2026-12-06` |
| | | `note` | `Standard tier, short context (up to 272K input tokens). The page lists the cache writes as 30m write and 12h write.` |

The same page lists `gpt-5.6-sol` at 5, 0.5, 6.25, 12.5 and 30 on that date. The stored entry holds 4, 0.4, 5, 10 and 20, the promotional price of 2026-11-10, and stays as it is.

Separate follow-up, not this card (issue 786): decide between dated historical prices and current-price estimates, and test the choice, before the expired promotional price is corrected. `priceOf` applies one entry per model whatever the time of the usage row, so a new value in the entry also reprices the earlier sessions.

## Mixed log
R5 and acceptance 6. One goal and card, four findings, Codex lines only, in this order. `tagged` means the line carries `modelId`.

| Finding | Lines | Label | `ask` | Tail |
|---|---|---|---|---|
| F1 | one line without `modelId`, with a label | that label | false | of that line |
| F2 | one line tagged `gpt-5.6-sol` with a label, then one tagged `gpt-6.2-sol` with another label | the first label | false | of the second line |
| F3 | one line without `modelId` and with no label, then one tagged `gpt-6.2-sol` with a label | the label of the second line | false | of the second line |
| F4 | one line without `modelId` and one tagged `gpt-6.2-sol`, both with no label | null | false | of the second line |

The spend is the sum of the costs of the seven lines. A finding with no line gives `ask` true.

## RED tests
Acceptance 8. These tests fail against the base:

- `an answer gives a label only when its last line is one of the five`: the cost of the fixture at `:91`.
- `T0-BENCH-FOLLOWUPS acceptance 2: an answer keeps the message and usage events in order, and they give the same label and cost`: the cost with the fixture at `:100`.
- `T0-BENCH-FOLLOWUPS acceptance 3: a Codex call over its bound or of unreadable cost ends the run with exit 3 after its log lines, and one at the bound goes on`: the missing `gpt-6.2-sol` entry.
- The new tests of acceptance 3 and 4.
- In `tests/surface/outcome-usage.test.ts`, `T1-OUTCOME-USAGE acceptance 7`: the key list.

## Doc text
R7 and acceptance 9.

The price paragraph of `bench/outcome/README.md` (line 98 on main 0aff9c7d) states, with its other statements kept:

(a) `prices.json` also holds `gpt-6.2-sol`, read from the vendor's pricing page on 2026-12-06.
(b) `gpt-6.2-sol` is priced at its short-context tier (up to 272K input tokens).

A new paragraph after it states:

(c) The Codex labels of the committed baseline, and its 20 of 20 sampled agreement with the owner, belong to `gpt-5.6-sol`.
(d) `gpt-6.2-sol` has no measured labelling accuracy here.
(e) A resumed labelling run may combine labels of both models, and `labels.jsonl` holds no model id per row.
(f) Keep the raw log with a later dataset. For each `(goalId, cardId, findingId)`, the first Codex record with a valid label attributes that label: its `modelId` names the model the call asked, and an absent `modelId` denotes `gpt-5.6-sol`.
(g) The exported rows alone cannot give a result per model.

The header comment of `bench/outcome/labels.ts` states:

(h) The Codex labeller runs `gpt-6.2-sol` from this card on.
(i) Every Codex call record written from this card on carries `modelId`, the model the call asked. A Codex record without it is a call to `gpt-5.6-sol`.

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `bench/outcome/labels.ts`: one constant, the command line, the price key line and the log line each replaced, two comment lines | 10 |
| `bench/outcome/prices.json`: one entry, and the line before it replaced for its comma | 3 |
| `bench/outcome/README.md`: one line replaced, one paragraph and its blank line | 4 |
| `tests/surface/outcome-labels.test.ts`: four lines replaced, two lines for the entry check, three tests | 50 |
| `tests/surface/outcome-usage.test.ts`: two lines replaced, one assertion | 6 |
| Changelog fragment | 1 |
| Total | 74 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/outcome-labels.test.ts tests/surface/outcome-usage.test.ts tests/surface/outcome-adjudicate.test.ts tests/surface/outcome-baseline.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the tests of section RED tests fail against the base implementation and pass against the candidate; the test of acceptance 6 passes against both; the other tests of the two changed files stay unchanged and pass; both DoD arms exit 0.

## PR summary

### What
The Codex labeller of the outcome bench now asks `gpt-6.2-sol` in place of the legacy `gpt-5.6-sol`. It costs each call with the `gpt-6.2-sol` price. Each new Codex log line names the model in `modelId`.

### Why / Intent
The Codex model catalog marks `gpt-5.6-sol` as legacy. The owner asked to replace it in the labeller too. A model id per log line keeps labels of the two models apart.

### How / Behaviour
One constant in `bench/outcome/labels.ts` names the model. The command, the price key and the log line read it. `bench/outcome/prices.json` gains a `gpt-6.2-sol` entry.
- Reading order: `bench/outcome/labels.ts`, `bench/outcome/prices.json`, `bench/outcome/README.md`, then the two test files.

### System impact
New labelling runs cost calls at the new price. Existing log lines and `labels.jsonl` do not change.
CLI/API/state compatibility: No command, option or exit code changes. `readLog` reads old lines without `modelId` as before. An old line denotes `gpt-5.6-sol`.
Performance and resource lifetime: Not applicable: the change adds one field per log line and no process or file.
Concurrency and locking: Not applicable: the change adds no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: the Codex call keeps its read-only sandbox and its argv form.
Untrusted input: Not applicable: the model id is a constant. The change reads no new input.
Secrets and personal data: The log line gains only the model id. It holds no secret.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/outcome-labels.test.ts` checks the argv, the price key, the null cost with no entry and `modelId` on Codex lines. A new test reads a mixed log. `tests/surface/outcome-usage.test.ts` checks the stored entry.
Failure cases: A missing price entry gives a null cost. A Codex call that exits 1 or throws still logs `modelId`.
Evidence and verification limits: The DoD exits 0 with 38 tests passing on Windows 11, Node 22. The labeller did not run against the real CLIs, because the card forbids network access.

### Risk
Low. The change touches one bench script and its price table, not the loop.
Failure and detection: A missing price stops the run with exit 3 and `codex call over bound`. The labelling accuracy of `gpt-6.2-sol` is not measured.
Rollback and state recovery: Revert the commit. Log lines with `modelId` stay readable by the old code.

### Ownership
Card T0-LABELS-GPT-62-SOL, goal g-20261205213438-4cc106. Follow-up on dated prices: issue 786.

### Docs
`bench/outcome/README.md` states the new price entry and how to attribute Codex labels by model. The changelog fragment records the change.

## Attempt evidence

Attempt 1. RED commit `08ef13b049f8926a66dcc3c61b9fcbac17898a70` (tests only). Base implementation: `bench/outcome/labels.ts` and `bench/outcome/prices.json` of `ea5bc3a8`, unchanged since `0aff9c7d`.

| Item | Proof | Result |
|---|---|---|
| 1 | `an answer gives a label only when its last line is one of the five`; `T0-BENCH-FOLLOWUPS acceptance 1` and `2` (fixtures keyed `gpt-6.2-sol`) | pass; RED fail on base (tests 5, 8) |
| 2 | `T0-BENCH-FOLLOWUPS acceptance 3: a Codex call over its bound ...` asserts the entry exists | pass; RED fail on base: `prices.json holds gpt-6.2-sol` |
| 3 | `T0-LABELS-GPT-62-SOL acceptance 3: a Codex call is costed with the gpt-6.2-sol entry ...` | pass; RED fail on base: `0.0456 !== null` |
| 4 | `T0-LABELS-GPT-62-SOL acceptance 4: the Codex labeller runs codex exec on gpt-6.2-sol` | pass; RED fail on base: argv holds `gpt-5.6-sol` |
| 5, a call with a label | `T0-BENCH-FOLLOWUPS acceptance 3`, rows `a cost above the bound`, `no usage event`, `an unreadable usage` and the run at the bound | pass |
| 5, a call that exits 1 | same test, row `a cost above the bound of a call that exits 1` | pass |
| 5, a call that throws | same test, row `a call that throws` | pass |
| 5, Claude line | same test, `claudeLine` unchanged with no `modelId` | pass; mutation `modelId-on-claude` fails it |
| 6, F1 | `T0-LABELS-GPT-62-SOL acceptance 6 ...`, message `F1: one line without modelId` | pass on base and candidate |
| 6, F2 | same test, message `F2: the first label, the tail of the second line` | pass on base and candidate |
| 6, F3 | same test, message `F3: the label of the second line` | pass on base and candidate |
| 6, F4 | same test, message `F4: two lines with no label` | pass on base and candidate |
| 6, no line | same test, message `F5: a finding with no line is asked` | pass on base and candidate |
| 6, spend | same test, spend of the seven lines equals 0.28 | pass on base and candidate |
| 7 | `T1-OUTCOME-USAGE acceptance 7 ...`: key list, date rule, deep-equal of the stored entry | pass; RED fail on base: key list lacks `gpt-6.2-sol` |
| 8 | RED run below: the command, exit status 1 and the complete, unedited TAP output | 6 fail on `ERR_ASSERTION`, 19 pass, no `TypeError` |
| 9 | `grep -n "gpt-6.2-sol\|gpt-5.6-sol" bench/outcome/labels.ts`: lines 6 and 7 (header comment), line 51 (`const CODEX_MODEL = 'gpt-6.2-sol';`). The `gpt-5.6-sol` entry value is byte-equal to the base; its line gains only a trailing comma. | reviewer to verify |
| 10 | DoD below; `outcome-adjudicate`, `outcome-baseline` and `changelog-fragments` test files have no changed line | exit 0 |

RED command, run at `08ef13b0` with the base implementation. Exit status: 1.

```
node --test --test-reporter=tap tests/surface/outcome-labels.test.ts tests/surface/outcome-usage.test.ts
```

The TAP output below is complete and unedited: every record of the 25 tests, 19 `ok` and 6 `not ok`. Test 10 (acceptance 6) is `ok 10`.

```
TAP version 13
# Subtest: the selection is fixed by the state and the registry
ok 1 - the selection is fixed by the state and the registry
  ---
  duration_ms: 10.8994
  type: 'test'
  ...
# Subtest: T0-BENCH-FOLLOWUPS acceptance 4: a finding is second-pass only for a decision that agrees in every field, and not when both lack the round or the candidate
ok 2 - T0-BENCH-FOLLOWUPS acceptance 4: a finding is second-pass only for a decision that agrees in every field, and not when both lack the round or the candidate
  ---
  duration_ms: 1.6875
  type: 'test'
  ...
# Subtest: T0-BENCH-FOLLOWUPS acceptance 4: a merged replacement target is no clean card, goals are in order, and a finding key is selected once
ok 3 - T0-BENCH-FOLLOWUPS acceptance 4: a merged replacement target is no clean card, goals are in order, and a finding key is selected once
  ---
  duration_ms: 0.7487
  type: 'test'
  ...
# Subtest: the prompt carries the card's requirements, the reason and the cited lines
ok 4 - the prompt carries the card's requirements, the reason and the cited lines
  ---
  duration_ms: 47.7693
  type: 'test'
  ...
# Subtest: an answer gives a label only when its last line is one of the five
not ok 5 - an answer gives a label only when its last line is one of the five
  ---
  duration_ms: 2.6214
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LABELS-GPT-62-SOL\\tests\\surface\\outcome-labels.test.ts:83:1'
  failureType: 'testCodeFailure'
  error: 'null'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: true
  actual: false
  operator: '=='
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LABELS-GPT-62-SOL/tests/surface/outcome-labels.test.ts:94:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-LABELS-GPT-62-SOL acceptance 3: a Codex call is costed with the gpt-6.2-sol entry, and with no such entry its cost is null
not ok 6 - T0-LABELS-GPT-62-SOL acceptance 3: a Codex call is costed with the gpt-6.2-sol entry, and with no such entry its cost is null
  ---
  duration_ms: 1.1438
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LABELS-GPT-62-SOL\\tests\\surface\\outcome-labels.test.ts:100:1'
  failureType: 'testCodeFailure'
  error: |-
    a table that holds only gpt-5.6-sol
    
    0.0456 !== null
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: ~
  actual: 0.0456
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LABELS-GPT-62-SOL/tests/surface/outcome-labels.test.ts:103:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-BENCH-FOLLOWUPS acceptance 1: the last agent message gives the label, and one without text gives none
ok 7 - T0-BENCH-FOLLOWUPS acceptance 1: the last agent message gives the label, and one without text gives none
  ---
  duration_ms: 0.9034
  type: 'test'
  ...
# Subtest: T0-BENCH-FOLLOWUPS acceptance 2: an answer keeps the message and usage events in order, and they give the same label and cost
not ok 8 - T0-BENCH-FOLLOWUPS acceptance 2: an answer keeps the message and usage events in order, and they give the same label and cost
  ---
  duration_ms: 3.1334
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LABELS-GPT-62-SOL\\tests\\surface\\outcome-labels.test.ts:120:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
    +   cost: null,
    -   cost: 0.04,
        events: [
          {
            item: {
              id: 'i',
              text: 'a\nspeculative',
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    label: 'true-defect'
    cost: 0.04
    text: |-
      b
      true-defect
    events:
      0:
        type: 'item.completed'
        item:
          id: 'i'
          type: 'agent_message'
          text: |-
            a
            speculative
      1:
        type: 'item.completed'
        item:
          id: 'i'
          type: 'agent_message'
          text: |-
            b
            true-defect
      2:
        type: 'turn.completed'
        usage:
          input_tokens: 0
          cached_input_tokens: 0
          output_tokens: 1000
      3:
        type: 'turn.completed'
        usage: ~
      4:
        type: 'turn.completed'
        usage:
          input_tokens: 0
          cached_input_tokens: 0
          output_tokens: 2000
  actual:
    label: 'true-defect'
    cost: ~
    text: |-
      b
      true-defect
    events:
      0:
        type: 'item.completed'
        item:
          id: 'i'
          type: 'agent_message'
          text: |-
            a
            speculative
      1:
        type: 'item.completed'
        item:
          id: 'i'
          type: 'agent_message'
          text: |-
            b
            true-defect
      2:
        type: 'turn.completed'
        usage:
          input_tokens: 0
          cached_input_tokens: 0
          output_tokens: 1000
      3:
        type: 'turn.completed'
        usage: ~
      4:
        type: 'turn.completed'
        usage:
          input_tokens: 0
          cached_input_tokens: 0
          output_tokens: 2000
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LABELS-GPT-62-SOL/tests/surface/outcome-labels.test.ts:125:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: the log decides what is asked again and what was spent
ok 9 - the log decides what is asked again and what was spent
  ---
  duration_ms: 1.5221
  type: 'test'
  ...
# Subtest: T0-LABELS-GPT-62-SOL acceptance 6: a log of Codex lines with modelId and without it is read as without the field
ok 10 - T0-LABELS-GPT-62-SOL acceptance 6: a log of Codex lines with modelId and without it is read as without the field
  ---
  duration_ms: 1.9238
  type: 'test'
  ...
# Subtest: T0-BENCH-FOLLOWUPS acceptance 3: a Codex call over its bound or of unreadable cost ends the run with exit 3 after its log lines, and one at the bound goes on
not ok 11 - T0-BENCH-FOLLOWUPS acceptance 3: a Codex call over its bound or of unreadable cost ends the run with exit 3 after its log lines, and one at the bound goes on
  ---
  duration_ms: 4.7301
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LABELS-GPT-62-SOL\\tests\\surface\\outcome-labels.test.ts:158:1'
  failureType: 'testCodeFailure'
  error: 'prices.json holds gpt-6.2-sol'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: true
  operator: '=='
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LABELS-GPT-62-SOL/tests/surface/outcome-labels.test.ts:162:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-LABELS-GPT-62-SOL acceptance 4: the Codex labeller runs codex exec on gpt-6.2-sol
not ok 12 - T0-LABELS-GPT-62-SOL acceptance 4: the Codex labeller runs codex exec on gpt-6.2-sol
  ---
  duration_ms: 38.4531
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LABELS-GPT-62-SOL\\tests\\surface\\outcome-labels.test.ts:213:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
          'codex',
          'exec',
          '-m',
    +     'gpt-5.6-sol',
    -     'gpt-6.2-sol',
          '-c',
          'model_reasoning_effort=low',
          '--sandbox',
          'read-only',
          '--json'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'codex'
      1: 'exec'
      2: '-m'
      3: 'gpt-6.2-sol'
      4: '-c'
      5: 'model_reasoning_effort=low'
      6: '--sandbox'
      7: 'read-only'
      8: '--json'
  actual:
    0:
      0: 'codex'
      1: 'exec'
      2: '-m'
      3: 'gpt-5.6-sol'
      4: '-c'
      5: 'model_reasoning_effort=low'
      6: '--sandbox'
      7: 'read-only'
      8: '--json'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LABELS-GPT-62-SOL/tests/surface/outcome-labels.test.ts:225:10)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: final is the common label or the owner's ruling, and a bad ruling refuses
ok 13 - final is the common label or the owner's ruling, and a bad ruling refuses
  ---
  duration_ms: 1.8416
  type: 'test'
  ...
# Subtest: the committed labels.jsonl has both labels on every row not left out, and final is the common label, a ruling or null
ok 14 - the committed labels.jsonl has both labels on every row not left out, and final is the common label, a ruling or null
  ---
  duration_ms: 9.5318
  type: 'test'
  ...
# Subtest: the prompt files are read only inside the checkout
ok 15 - the prompt files are read only inside the checkout
  ---
  duration_ms: 9.7349
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 1: claudeUsage returns one row per (message.id, requestId) with the values of the last line, and reads a subagent file with its meta file [R1]
ok 16 - T1-OUTCOME-USAGE acceptance 1: claudeUsage returns one row per (message.id, requestId) with the values of the last line, and reads a subagent file with its meta file [R1]
  ---
  duration_ms: 27.9955
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 2: codexUsage returns one row per rollout file from its last token_count line [R2]
ok 17 - T1-OUTCOME-USAGE acceptance 2: codexUsage returns one row per rollout file from its last token_count line [R2]
  ---
  duration_ms: 43.4539
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 3: reviewLogUsage reads the number after the last tokens used line, gives a log directly under review a null card, and gives no row and no error for a log without the line [R3]
ok 18 - T1-OUTCOME-USAGE acceptance 3: reviewLogUsage reads the number after the last tokens used line, gives a log directly under review a null card, and gives no row and no error for a log without the line [R3]
  ---
  duration_ms: 89.2493
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 4: an absent directory of each source, a line and a meta file that are not JSON, a usage line without a message id, two Codex files without a usable token_count line and a directory named as a file of each log source give ten usage_errors rows beside the valid rows [R4]
ok 19 - T1-OUTCOME-USAGE acceptance 4: an absent directory of each source, a line and a meta file that are not JSON, a usage line without a message id, two Codex files without a usable token_count line and a directory named as a file of each log source give ten usage_errors rows beside the valid rows [R4]
  ---
  duration_ms: 105.0377
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 5: every row has only the keys the card names, and no row or error holds the text of a fixture [R5]
ok 20 - T1-OUTCOME-USAGE acceptance 5: every row has only the keys the card names, and no row or error holds the text of a fixture [R5]
  ---
  duration_ms: 219.5635
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 6: attribute sets the card, goal and stage of each row by the first rule that applies [R6]
ok 21 - T1-OUTCOME-USAGE acceptance 6: attribute sets the card, goal and stage of each row by the first rule that applies [R6]
  ---
  duration_ms: 4.7787
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 6: a codex row with an empty or a relative cwd is unattributed when the process runs in a directory under <worktreeRoot>/T1-X [R6]
ok 22 - T1-OUTCOME-USAGE acceptance 6: a codex row with an empty or a relative cwd is unattributed when the process runs in a directory under <worktreeRoot>/T1-X [R6]
  ---
  duration_ms: 4.1801
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 7: priceOf returns the list-price cost of a row with 5-minute and 1-hour cache writes, null for an unknown model and for a review-log row, and prices.json holds the six models with five prices, a source and the date read [R7]
not ok 23 - T1-OUTCOME-USAGE acceptance 7: priceOf returns the list-price cost of a row with 5-minute and 1-hour cache writes, null for an unknown model and for a review-log row, and prices.json holds the six models with five prices, a source and the date read [R7]
  ---
  duration_ms: 3.2183
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LABELS-GPT-62-SOL\\tests\\surface\\outcome-usage.test.ts:209:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        'claude-fable-5-2',
        'claude-haiku-5-5',
        'claude-opus-5-5',
        'claude-sonnet-5-5',
        'gpt-5.6-sol',
        'gpt-6-astra',
    -   'gpt-6.2-sol'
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
  actual:
    0: 'claude-fable-5-2'
    1: 'claude-haiku-5-5'
    2: 'claude-opus-5-5'
    3: 'claude-sonnet-5-5'
    4: 'gpt-5.6-sol'
    5: 'gpt-6-astra'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LABELS-GPT-62-SOL/tests/surface/outcome-usage.test.ts:222:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 12: writeTables writes the tables and the error of a Claude directory whose path cannot be resolved, and still refuses an output directory inside it [R4] [R11]
ok 24 - T1-OUTCOME-USAGE acceptance 12: writeTables writes the tables and the error of a Claude directory whose path cannot be resolved, and still refuses an output directory inside it [R4] [R11]
  ---
  duration_ms: 37.855
  type: 'test'
  ...
# Subtest: T1-OUTCOME-USAGE acceptance 8, 10 and 11: run.ts writes the list-price cost of each row and prints the five cost views of the fixture without the reviewer logs that are a Codex session, writes no usage table with --no-usage, and refuses an --out under a --claude-dir [R8] [R9]
ok 25 - T1-OUTCOME-USAGE acceptance 8, 10 and 11: run.ts writes the list-price cost of each row and prints the five cost views of the fixture without the reviewer logs that are a Codex session, writes no usage table with --no-usage, and refuses an --out under a --claude-dir [R8] [R9]
  ---
  duration_ms: 13486.8313
  type: 'test'
  ...
1..25
# tests 25
# suites 0
# pass 19
# fail 6
# cancelled 0
# skipped 0
# todo 0
# duration_ms 16531.6847
```

Guard sweep. Each row is one edit of the candidate, run with the two changed test files, then restored by copy (`cmp` equal).

| Mutation | Tests that failed | Items |
|---|---|---|
| price key left at `gpt-5.6-sol` | 5, 6, 8, 11 | 1, 3 |
| command left at `gpt-5.6-sol` | 12 | 4 |
| `modelId` removed from the log line | 11 | 5 |
| guard `model === 'codex'` loosened: `modelId` on every line, Claude included | 11 (`claudeLine` has no `modelId`) | 5 |
| `gpt-6.2-sol` entry removed from `prices.json` (file byte-equal to base) | 11, 23 | 2, 7 |

Attempt 2 repairs R3 decision 1, finding F1 (abbreviated RED receipt). The repair replaces the trimmed TAP excerpt with the complete, unedited TAP output of the RED run. The repair changes evidence text only, so its hunks handle no input form and no failure path. No code or test line changed since `b4bf0499`.
