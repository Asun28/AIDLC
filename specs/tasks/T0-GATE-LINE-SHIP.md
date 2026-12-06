---
id: T0-GATE-LINE-SHIP
title: "The GitHub ship path prints its check-run and step payloads through the core printers of `src/core/ci-policy.ts`, with the same bytes; its own JSON escape chains go"
status: merged
branch: T0-GATE-LINE-SHIP
worktree: D:\wt\AIDLC\T0-GATE-LINE-SHIP
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - tests/surface/gate-line-once.test.ts
  - changelog.d/T0-GATE-LINE-SHIP.md
  - specs/tasks/T0-GATE-LINE-SHIP.md
dod_command: npm run typecheck && node --test tests/surface/gate-line-once.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/core/ci-policy.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same check runs, job records and `mergeBy`, the GitHub ship path shall print each `[CI-GATE-RED]`, `[CI-GATE-TIMEOUT]`, `[CI-GATE-WAIT]` and `[CI-GATE-STEP]` line with the bytes that it prints on the base.
  - R2. Under `src/delivery/`, no `.ts` file shall hold a string literal whose value is the six characters `\u2028`.
  - R3. `src/delivery/github-ship.ts` shall print check-run payloads through `gateChecksPayload` and step payloads through `gateStepPayload`.
  - R4. `changelog.d/T0-GATE-LINE-SHIP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, new test `T0-GATE-LINE-SHIP acceptance 1`, after `T0-CI-RERUN-STRUCTURED acceptance 2` (:474) and built on its `logged` helper. A red Actions job whose check name and failed step name hold `[`, `%`, U+2028 and `/` prints exact `[CI-GATE-RED]` and `[CI-GATE-STEP]` lines. The test passes on the base. [R1] [dod arm 2]
  - 2. `tests/surface/gate-line-once.test.ts`, new test `T0-GATE-LINE-SHIP acceptance 2`. A syntax-tree reader over every `.ts` file under `src/delivery/` returns `[]`. [R2] [dod arm 2]
  - 3. Same file, new test `T0-GATE-LINE-SHIP acceptance 3`. The reader finds the value in single quotes, double quotes and a template literal with no substitution. It finds none in a regular expression literal, a longer string or a template with a substitution. [R2] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed. `github-ship.test.ts` pins the wait and timeout bytes with `status` (:1968, :1974, :2074), the `mergeBy` timeout (:2101) and encoded step names (:489). [R1] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R4] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of items 1 to 3 on the base. Item 2 fails; items 1 and 3 pass. [R1] [R2]
  - 7. Reviewer-verified against the diff. `checksJson` and the two replace chains leave. `gateStepLine` keeps its first-failed-step choice and its empty-name default. The four check-payload call sites and the step line print through the core printers. [R1] [R3]
depends_on: [T0-GATE-LINE-CORE]
budget: 90
tdd: true
sweep: "Main ebb3326c, read as T0-GATE-LINE-CORE leaves it. `src/delivery/github-ship.ts` prints at `:241-244` (`gateStepLine`, called at `:818`) and `:247-252` (`checksJson`, called at `:540` red, `:543` mergeBy timeout, `:544` timeout, `:545` wait). The six-character literals under `src/delivery/` are `github-ship.ts:244` and `:249`; `web.ts:331` and `web-devtools.ts:24` hold longer class strings. Core imports go beside `:21-22`."
forbid: [network, credentials]
non_goals:
  - "the other `encodeUntrusted` calls of the ship path, for log lines, git lines and failure text"
  - "a change to the printed bytes, the sentinels, the poll loop or the step choice"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Reader fixture per literal form (T0-CONVENTION-CHECKS). U+2028 is a `\\u` escape whose value the test asserts (T1-OUTCOME-HISTORY). TEMP and TMP in a lane directory outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). No verify-card-run-writes file changes. Overlap: T0-SHIP-READ-TIMEOUTS lists `github-ship.ts` and its test; T1-SHIP-PUBLISH and T1-SHIP-SCAN list `github-ship.ts`. Issue 551, audit index 532; second card of two."
---

# T0-GATE-LINE-SHIP

From issue 551 (audit index 532). Second card of two, after T0-GATE-LINE-CORE.

## Deliverable
The GitHub ship path prints its gate payloads through the core printers, with the same bytes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/gate-line-once.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/core/ci-policy.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 2 fails on the base and passes after; every other test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/delivery/github-ship.ts` | 22 |
| `tests/infra/github-ship.test.ts` | 20 |
| `tests/surface/gate-line-once.test.ts` | 35 |
| Changelog fragment | 1 |
| Margin | 12 |

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main 19042203. Effort: medium, as the directive gave. TEMP and TMP: a lane directory outside the user profile.

Sweep check on 19042203: `gateStepLine` (`:241-244`) and `checksJson` (`:247-252`) are at the lines the card gives. The calls moved by six lines after PR 829 and PR 824: `checksJson` at `:546` red, `:549` mergeBy timeout, `:550` timeout, `:551` wait, and `gateStepLine` at `:824`. The core imports are at `:21-22`; the new import follows `:22`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GATE-LINE-SHIP acceptance 1` (`tests/infra/github-ship.test.ts`, after `T0-CI-RERUN-STRUCTURED acceptance 2`, on `logged`): exact `[CI-GATE-RED]` and `[CI-GATE-STEP]` lines for a check name and a step name with `[`, `%`, U+2028 and `/`; the test asserts the code point of its `\u2028` escape; passes on the base (RED receipt) and after | pass |
| 2 | `tests/surface/gate-line-once.test.ts` `T0-GATE-LINE-SHIP acceptance 2`: the TypeScript-parser reader over every `.ts` file under `src/delivery/` returns `[]`; on the base it returned `github-ship.ts:244` and `:249` | pass |
| 3 | Same file, `T0-GATE-LINE-SHIP acceptance 3`: the reader finds the value on fixture lines 1 to 3 (single quotes, double quotes, plain template) and not on lines 4 to 6 (regular expression, longer string, template with a substitution); the test asserts the six characters of the value | pass |
| 4 | DoD run below. `git diff 19042203 -- tests/` deletes no line: it adds the acceptance 1 test and the reader, its import and acceptance 2 and 3 | pass |
| 5 | `changelog.d/T0-GATE-LINE-SHIP.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 6 | RED receipt below: item 2 fails, items 1 and 3 pass | pass |
| 7 | Diff: `checksJson` and both replace chains removed; `gateStepLine` keeps the first step with conclusion `failure` and prints through `gateStepPayload`, whose `name ?? ''` keeps the empty-name default; the four check-payload calls print through `gateChecksPayload` | reviewer |

Extra checks outside the DoD (lesson T0-GATE-LINE-CORE): `node --test tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/infra/pr-summary.test.ts tests/surface/convention-checks.test.ts tests/surface/check-tree.test.ts`: tests 88, pass 88, fail 0. A grep of `tests/` finds no test that pins a removed comment of `github-ship.ts`.

Guard sweep (each mutant applied, its test file run, the file restored):

| Guard | Loosened form | Result |
|---|---|---|
| `steps.find((s) => s.conclusion === 'failure')` in `gateStepLine` | `!== 'failure'` | acceptance 1 fails |
| same | `undefined` (no step choice) | acceptance 1 fails |
| reader `ts.isStringLiteralLike(n)` | any node with a `text` property | acceptance 3 fails (template head, line 6) |
| reader `n.text === ESCAPE` | `n.text.includes(ESCAPE)` | acceptance 3 fails (longer string, line 5) |
| reader filter `e.name.endsWith('.ts')` | filter removed | equivalent: `src/delivery/` holds only `.ts` files, so no input of this tree tells them apart |

Budget (added plus deleted outside the card file, `git diff --numstat 19042203`): `github-ship.ts` 20, `github-ship.test.ts` 13, `gate-line-once.test.ts` 38, changelog 1: 72 of 90.

DoD: `npm run typecheck && node --test ...` (the card `dod_command`), exit 0. Typecheck `check:tree`: tests 212, pass 212, fail 0. Card tests: tests 237, suites 26, pass 237, fail 0, duration_ms 230318.

### RED receipt

Commit 59993878 (tests at their final state, `src/` of 19042203). Command: `node --test --test-reporter=tap --test-name-pattern "T0-GATE-LINE-SHIP" tests/surface/gate-line-once.test.ts tests/infra/github-ship.test.ts`, exit 1. Complete TAP:

```text
TAP version 13
# Subtest: GitHubShipPath required checks and config (T1-LOOP-GATES R8)
    # Subtest: T0-GATE-LINE-SHIP acceptance 1: a red Actions job prints exact [CI-GATE-RED] and [CI-GATE-STEP] lines, names encoded and U+2028 and / escaped [R1]
    ok 1 - T0-GATE-LINE-SHIP acceptance 1: a red Actions job prints exact [CI-GATE-RED] and [CI-GATE-STEP] lines, names encoded and U+2028 and / escaped [R1]
      ---
      duration_ms: 15.6969
      type: 'test'
      ...
    1..1
ok 1 - GitHubShipPath required checks and config (T1-LOOP-GATES R8)
  ---
  duration_ms: 23.4992
  type: 'suite'
  ...
# Subtest: T0-GATE-LINE-SHIP acceptance 2: no .ts file under src/delivery/ holds a string literal whose value is the JSON escape of U+2028 [R2]
not ok 2 - T0-GATE-LINE-SHIP acceptance 2: no .ts file under src/delivery/ holds a string literal whose value is the JSON escape of U+2028 [R2]
  ---
  duration_ms: 175.4989
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-GATE-LINE-SHIP\\tests\\surface\\gate-line-once.test.ts:35:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'src/delivery/github-ship.ts:244',
    +   'src/delivery/github-ship.ts:249'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'src/delivery/github-ship.ts:244'
    1: 'src/delivery/github-ship.ts:249'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GATE-LINE-SHIP/tests/surface/gate-line-once.test.ts:40:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-GATE-LINE-SHIP acceptance 3: the reader finds the escape in quotes and a plain template, not in a regex, a longer string or a template with a substitution [R2]
ok 3 - T0-GATE-LINE-SHIP acceptance 3: the reader finds the escape in quotes and a plain template, not in a regex, a longer string or a template with a substitution [R2]
  ---
  duration_ms: 1.1673
  type: 'test'
  ...
1..3
# tests 3
# suites 1
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 649.0081
```

## PR summary

### What
The GitHub ship path prints its gate payloads through the core printers of `src/core/ci-policy.ts`. The `[CI-GATE-RED]`, `[CI-GATE-TIMEOUT]`, `[CI-GATE-WAIT]` and `[CI-GATE-STEP]` lines keep the same bytes.

### Why / Intent
Issue 551 found two copies of the gate payload format, one in delivery and one in core. A change to one copy could make the gate reader refuse every line the writer prints. T0-GATE-LINE-CORE moved the printers to core; this second card removes the delivery copy.

### How / Behaviour
`gateStepLine` keeps its choice of the first step with conclusion `failure` and passes it to `gateStepPayload`. The four check-payload calls use `gateChecksPayload`. `checksJson` and its escape chains are removed.

### System impact
The printed lines do not change, so the card runner and the gate reader see the same text.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the same pure string functions run; no process or file is added.
Concurrency and locking: Not applicable: no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: the core printers encode check and step names and escape U+2028, U+2029 and `/`, as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/infra/github-ship.test.ts` pins the exact red and step lines for names with `[`, `%`, U+2028 and `/`. `tests/surface/gate-line-once.test.ts` parses every `.ts` file under `src/delivery/` and finds no literal escape of U+2028.
Failure cases: the reader fixture finds the value in quotes and a plain template, and not in a regular expression, a longer string or a template with a substitution.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1 (see Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: a behaviour-preserving refactor, and the base tests of the DoD files pass with no line changed.
Failure and detection: a byte change would fail the exact-line tests and the wait and timeout tests of `github-ship.test.ts`.
Rollback and state recovery: revert the commit. No state is written.

### Ownership
Card T0-GATE-LINE-SHIP, goal g-20261206134149-9adf51, issue 551.

### Docs
Not applicable: no command, flag or loop behaviour changes; the changelog fragment records the change.
