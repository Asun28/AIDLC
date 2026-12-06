---
id: T0-PROMPT-TRANSPORT-PANEL
title: "`runReviewPanel` passes each reviewer's `promptFor` whether its prompt embeds the diff, from that reviewer's command, and the reviewer bench builds its prompts from that value"
status: merged
branch: T0-PROMPT-TRANSPORT-PANEL
worktree: D:\wt\AIDLC\T0-PROMPT-TRANSPORT-PANEL
allow_paths:
  - src/review/pre-review.ts
  - src/review/bench.ts
  - tests/surface/prompt-transport.test.ts
  - tests/surface/review-bench.test.ts
  - changelog.d/T0-PROMPT-TRANSPORT-PANEL.md
  - specs/tasks/T0-PROMPT-TRANSPORT-PANEL.md
dod_command: npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/reviewer-env.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `runReviewPanel` runs a reviewer, a primary angle or a fallback rerun, it shall pass its `promptFor` the perspective and `includeDiff`, false exactly when an element of that reviewer's command holds `{instructions}`.
  - R2. For the same cases, configuration and reviewer outputs, the reviewer bench shall send each reviewer the argv and stdin it sends on the base.
  - R3. `src/review/bench.ts` shall hold no text `{instructions}`.
  - R4. `changelog.d/T0-PROMPT-TRANSPORT-PANEL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/prompt-transport.test.ts`, new, test `T0-PROMPT-TRANSPORT-PANEL acceptance 1`. Each Panel row holds. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. Each Fallback row holds. [R1] [dod arm 2]
  - 3. `tests/surface/review-bench.test.ts`, new test `T0-PROMPT-TRANSPORT-PANEL acceptance 3`, one clean case. With `formalConfig()` the stdin holds the fixture diff in a fenced `diff` block. With command `['reviewer', '{head}', '{instructions}']` the stdin is empty and the last argv element holds no fenced `diff` block. Passes on the base. [R2] [dod arm 2]
  - 4. Item 1's file, test `acceptance 4`. The matches of `/\{instructions\}/g` in `src/review/bench.ts` are `[]`; `fragmentEntry(root, 'T0-PROMPT-TRANSPORT-PANEL')` starts with `- T0-PROMPT-TRANSPORT-PANEL: `, and its text is reviewer-verified against the diff. [R3] [R4] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, the transport row `pre-review.test.ts:197` and the prompt hashes `review-bench.test.ts:1144` among them. [R1] [R2] [dod arm 2]
  - 6. RED receipt. The complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R3]
  - 7. Reviewer-verified against the diff. One unexported predicate serves `expandCommand` and the panel. [R1]
depends_on: []
budget: 105
tdd: true
sweep: "Main 429b550a. `{instructions}` tests: `pre-review.ts:378` (`expandCommand`), `bench.ts:402` (into the prompts at `:423`, `:427`), `card-runner.ts:2708`, `:3324` (T0-PROMPT-TRANSPORT-LOOP). A one-parameter builder stays assignable, so other callers compile unchanged."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 561: what an R2 command holding `{schema}` receives. It stays as written"
  - "the card runner's builders; the `{effort}` tests (deferred by the issue)"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Read back the bytes of the regex test (T0-GATE-LINE-SHIP). Item 4 asserts on a matched list (T0-TEMP-CHECKOUT-BENCH). Guard-sweep the predicate and the bench's use of it (T0-JOURNAL-PAYLOAD-AUDIT). No new export, no new src module. The DoD holds every text reader of the touched files: config.test.ts:142, review-bench.test.ts:421; temp-checkout-once.test.ts:9 runs in check:tree. No verify-card-run-writes file. Overlap: pre-review.ts, bench.ts with T0-REVIEW-REASONS-* and T0-REVIEW-DIFF-DELETED; bench.ts, review-bench.test.ts with T0-VERDICT-BINDING-*. Base DoD on main 429b550a without typecheck, new tests and config.test.ts: 409 s, 223 pass, on a host loaded by parallel Codex runs. Issue 561, card 1 of 2."
---

# T0-PROMPT-TRANSPORT-PANEL

## Deliverable
The review panel decides once per reviewer whether its prompt embeds the diff; the bench sends the same prompts as before.

## Panel rows
The runner answers a pass verdict and records args and stdin. `promptFor(p, d)` records `[p, d]` and returns `P-<p>-<d>`.

| Command | Perspectives | `promptFor` calls | Stdin | Last argv element |
|---|---|---|---|---|
| `['r', '{instructions}']` | none | `[[undefined, false]]` | `''` | `P-undefined-false` |
| `['r', '--prompt={instructions}']` | none | `[[undefined, false]]` | `''` | `--prompt=P-undefined-false` |
| `['r']` | none | `[[undefined, true]]` | `P-undefined-true` | none: args are `[]` |
| `['r', '{perspective}']` | `bugs`, `security` | `[['bugs', true], ['security', true]]` | each angle's prompt | the angle |

## Fallback rows
The primary answers `not json`; the fallback answers a pass. Each has its own recording `promptFor`.

| Primary | Fallback | Primary calls | Fallback calls |
|---|---|---|---|
| `['p', '{instructions}']` | `['fb']` | `[[undefined, false]]` | `[[undefined, true]]` |
| `['p']` | `['fb', '{instructions}']` | `[[undefined, true]]` | `[[undefined, false]]` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/reviewer-env.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; item 3 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/review/pre-review.ts`, `src/review/bench.ts` | 14 |
| Tests | 76 |
| Changelog | 1 |
| Margin | 14 |

## PR summary

### What
`runReviewPanel` now tells each reviewer's `promptFor` whether the prompt embeds the diff. It decides this from that reviewer's own command. The reviewer bench builds its prompts from that value. Every reviewer gets the same prompt and transport as before.

### Why / Intent
Issue 561, card 1 of 2. Each caller tested the command for `{instructions}` itself, so the panel and its callers could disagree, most of all for a fallback with another command. The card runner's builders move in card T0-PROMPT-TRANSPORT-LOOP.

### How / Behaviour
One unexported predicate `promptInArgvOf` in `src/review/pre-review.ts` serves `expandCommand` and the panel. The panel calls `promptFor(perspective, includeDiff)` for a primary angle and for a fallback rerun, from the command that runs. `src/review/bench.ts` drops its own test and takes `includeDiff` from that argument.

### System impact
The prompt bytes, argv and stdin of every reviewer stay the same.
CLI/API/state compatibility: `promptFor` gains a second parameter; a one-parameter builder stays assignable, so other callers compile unchanged. No command, key or record changes.
Performance and resource lifetime: Not applicable: one array scan per angle; no process, file or lifetime changes.
Concurrency and locking: Not applicable: no lock or write order changes.

### Security
The change moves one condition into a shared predicate.
Permissions and trust boundaries: Not applicable: an argv prompt still forces a direct spawn with no shell.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: nothing new reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
New `tests/surface/prompt-transport.test.ts` checks the panel rows and the fallback rows of the card, and that the bench holds no `{instructions}` text. A new bench test checks the stdin prompt holds the diff and an argv prompt does not, for R3 and R2.
Failure cases: a fallback whose command differs from the primary's; a `{instructions}` inside a longer element.
Evidence and verification limits: the DoD result, the RED receipt and the guard sweep are in the Attempt evidence section of the card. CI runs the full suite and the build.

### Risk
Low. The predicate holds the removed condition, and the base tests, the prompt hashes among them, pass unchanged.
Failure and detection: a wrong value shows as a reviewer prompt with or without a diff block; the bench prompt hash tests catch it.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-PROMPT-TRANSPORT-PANEL, goal g-20261206222710-bf3683, issue 561.

### Docs
Not applicable: no command, file or flag changes; `changelog.d/T0-PROMPT-TRANSPORT-PANEL.md` records the change.

## Attempt evidence

Attempt 1, 2026-12-07 UTC, Windows 11, Node 22, base origin/main 81ea6f2d. Effort: medium. TEMP and TMP: default. Commits: RED tests fadb15f6 and 0bde9ad1 (compacted, R2 argv row added), implementation 4ddcf427, card text after it.

The sweep names main 429b550a. On 81ea6f2d the sites are: `expandCommand` `pre-review.ts:378`, `bench.ts:402`, the bench prompts `:424` and `:428` (one line later), `card-runner.ts:2689` and `:3305` (T0-PROMPT-TRANSPORT-LOOP; untouched). No site changed form.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/prompt-transport.test.ts` `T0-PROMPT-TRANSPORT-PANEL acceptance 1`, four Panel rows | pass |
| 2 | Same file, `acceptance 2`, two Fallback rows | pass |
| 3 | `tests/surface/review-bench.test.ts` `T0-PROMPT-TRANSPORT-PANEL acceptance 3`: R3 stdin and argv, plus an R2 argv row the guard sweep needed (G5); passes on the base | pass |
| 4 | `prompt-transport.test.ts` `acceptance 4`; `changelog.d/T0-PROMPT-TRANSPORT-PANEL.md` | pass; text reviewer |
| 5 | DoD run below; `git diff 81ea6f2d -- tests/` deletes no line; `pre-review.test.ts:197` and `review-bench.test.ts:1144` pass. Also run, outside the DoD: `temp-checkout-once`, `removed-surface`, `export-importers`, `path-match-core` tests, 32 of 32 pass | pass |
| 6 | RED receipt below: items 1, 2 and 4 fail, item 3 passes on the base sources | pass |
| 7 | Diff: `promptInArgvOf` (unexported) serves `expandCommand` and `runAngle` in `runReviewPanel` | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 81ea6f2d`): `pre-review.ts` 12, `bench.ts` 7, `prompt-transport.test.ts` 63, `review-bench.test.ts` 22, changelog 1: 105 of 105.

### Guard sweep

A script file outside the worktree applied each mutant, ran the named test file with `--test-name-pattern T0-PROMPT-TRANSPORT-PANEL`, and restored the file.

| Guard | Mutant | Failing rows |
|---|---|---|
| G1 `includeDiff` from the predicate | `r.promptFor(p, true)` | acceptance 1, acceptance 2 |
| G2 the running reviewer's command | `!promptInArgvOf(o.command)` | acceptance 2 |
| G3 predicate matches inside an element | `a === '{instructions}'` | acceptance 1 (`--prompt={instructions}` row) |
| G4 bench formal prompt uses `includeDiff` | `includeDiff: true` in the formal builder | acceptance 3 |
| G5 bench pre prompt uses `includeDiff` | `includeDiff: true` in the pre builder | acceptance 3 (survived until the R2 argv row was added) |

### DoD

The card's `dod_command` on 4ddcf427, run by hand in the background: `npm run typecheck` exits 0, then `node --test` of the fourteen files.

```text
# tests 279
# suites 13
# pass 279
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 418911.4063
exit 0, 453 s wall time
```

### RED receipt

`node --test --test-name-pattern "T0-PROMPT-TRANSPORT-PANEL" tests/surface/prompt-transport.test.ts tests/surface/review-bench.test.ts` with the tests of 0bde9ad1 on the base sources 81ea6f2d and no changelog fragment; exit 1. Complete raw TAP:

```text
TAP version 13
# Subtest: T0-PROMPT-TRANSPORT-PANEL acceptance 1: runReviewPanel tells promptFor the prompt embeds the diff exactly when the command holds no {instructions} [R1]
not ok 1 - T0-PROMPT-TRANSPORT-PANEL acceptance 1: runReviewPanel tells promptFor the prompt embeds the diff exactly when the command holds no {instructions} [R1]
  ---
  duration_ms: 10.9202
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PROMPT-TRANSPORT-PANEL\\tests\\surface\\prompt-transport.test.ts:30:1'
  failureType: 'testCodeFailure'
  error: |-
    r {instructions}
    + actual - expected
    
      [
        [
          undefined,
    +     undefined
    -     false
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      1: false
  actual:
    0:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROMPT-TRANSPORT-PANEL/tests/surface/prompt-transport.test.ts:41:12)
    async Test.run (node:internal/test_runner/test:1054:7)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-PROMPT-TRANSPORT-PANEL acceptance 2: a fallback rerun tells its own promptFor whether its own command embeds the diff [R1]
not ok 2 - T0-PROMPT-TRANSPORT-PANEL acceptance 2: a fallback rerun tells its own promptFor whether its own command embeds the diff [R1]
  ---
  duration_ms: 21.716
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PROMPT-TRANSPORT-PANEL\\tests\\surface\\prompt-transport.test.ts:46:1'
  failureType: 'testCodeFailure'
  error: |-
    p {instructions}
    + actual - expected
    
      [
        [
          [
            undefined,
    +       undefined
    -       false
          ]
        ],
        [
          [
            undefined,
    +       undefined
    -       true
          ]
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0:
        1: false
    1:
      0:
        1: true
  actual:
    0:
      0:
    1:
      0:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROMPT-TRANSPORT-PANEL/tests/surface/prompt-transport.test.ts:56:12)
    async Test.run (node:internal/test_runner/test:1054:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-PROMPT-TRANSPORT-PANEL acceptance 4: the bench holds no {instructions} text and the changelog fragment names the card [R3] [R4]
not ok 3 - T0-PROMPT-TRANSPORT-PANEL acceptance 4: the bench holds no {instructions} text and the changelog fragment names the card [R3] [R4]
  ---
  duration_ms: 0.6255
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PROMPT-TRANSPORT-PANEL\\tests\\surface\\prompt-transport.test.ts:60:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   '{instructions}'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: '{instructions}'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PROMPT-TRANSPORT-PANEL/tests/surface/prompt-transport.test.ts:61:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-PROMPT-TRANSPORT-PANEL acceptance 3: the bench embeds the diff in a stdin prompt and leaves it out of an argv prompt [R2]
ok 4 - T0-PROMPT-TRANSPORT-PANEL acceptance 3: the bench embeds the diff in a stdin prompt and leaves it out of an argv prompt [R2]
  ---
  duration_ms: 3468.8092
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 1
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3898.1001
```
