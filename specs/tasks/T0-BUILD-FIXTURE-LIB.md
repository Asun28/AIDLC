---
id: T0-BUILD-FIXTURE-LIB
title: "The fixtures of build-atomic.test.ts compile against lib ES2022, without the DOM declarations"
status: merged
branch: T0-BUILD-FIXTURE-LIB
worktree: D:\wt\AIDLC\T0-BUILD-FIXTURE-LIB
allow_paths:
  - tests/infra/build-atomic.test.ts
  - changelog.d/T0-BUILD-FIXTURE-LIB.md
  - specs/tasks/T0-BUILD-FIXTURE-LIB.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/build-atomic.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The base compiler options of `fixture` and the `compilerOptions` of `entriesFixture` in `tests/infra/build-atomic.test.ts` shall each hold `lib` with the one value `ES2022`, and no other line of the file shall change.
  - R2. `changelog.d/T0-BUILD-FIXTURE-LIB.md` shall state that the change is in a test fixture only and names no product behaviour.
acceptance:
  - 1. `git diff origin/main -- tests/infra/build-atomic.test.ts` shows two changed lines, the object literal of `fixture` and the `tsconfig.json` text of `entriesFixture`, each gaining `lib` with `ES2022` (reviewer-verified against the diff). No line that holds `assert` changes. [R1]
  - 2. `node --test tests/infra/build-atomic.test.ts` passes with the test count and the test names of main; the attempt evidence pastes the summary lines of a run on main and of a run on the candidate. [R1] [dod arm 3]
  - 3. The attempt evidence gives the durations, on main and on the candidate on one machine, of the test that starts `T0-BUILD-ATOMIC acceptance 4: node scripts/build.ts prints each diagnostic` (line 156) and of the test that starts `T0-BUILD-ATOMIC acceptance 6` (line 277), and the candidate's are lower (reviewer-verified). [R1]
  - 4. `changelog.d/T0-BUILD-FIXTURE-LIB.md` holds one line in the form of `changelog.d/README.md` that states R2 (reviewer-verified against the diff). [R2] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 10
tdd: false
forbid: [network, removing or weakening an assertion]
non_goals:
  - "`skipLibCheck` in the fixtures"
  - "starting the two compiler children of a row together"
  - "the two whole-project compiles of the `before` hook"
hygiene: "Issue 606 (audit of 2026-11-29, index issue 600), found by both planners. tdd is false: no product behaviour changes and the oracle is the unchanged assertions. Main at 71e98577: `fixture` builds its options at line 145 (`target: 'ES2022', strict: true, outDir: 'out', types: []`) and `entriesFixture` writes its tsconfig at line 261; neither names `lib`, so each of the 40 fixture compiles (30 of the diagnostic comparison, the `refused-off` compile at line 233 and nine of `entriesFixture`) loads the default library, `lib.dom.d.ts` (1.87 MB) included; the twelve runs with an unsupported option refuse before they compile. On Linux CI acceptance 4 takes 51.1 s and acceptance 6 24.0 s (run 46201072582). A local replay of the 15 rows of acceptance 4 with `lib` set kept every status, stdout pattern, equality with tsc's stdout and emitted file, and took 24.4 s against 62.1 s; one fixture build takes 1,272 ms against 1,712 ms. The stdout patterns read `tsconfig\\.json\\(1,\\d+\\)`, so the added key does not move a match."
doc_sync: none
---

# T0-BUILD-FIXTURE-LIB

## Deliverable
Issue 606. Two option lines in a test file. The build test stops loading the browser declarations for one-file fixtures, which is about 40 s of the Linux suite and about 25 s of Windows shard 1.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/build-atomic.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The two fixture builders of `tests/infra/build-atomic.test.ts` now set `lib` to `ES2022`. No other line of the file changes.

### Why / Intent
Issue 606. Each fixture compile loaded the default library, including `lib.dom.d.ts`. This added about 40 s to the Linux suite.

### How / Behaviour
`fixture` adds `lib: ['ES2022']` to its base options. `entriesFixture` adds the same key to the `tsconfig.json` text it writes.

### System impact
No product code changes. The build test runs faster: acceptance 4 dropped from 48.1 s to 23.2 s on this machine.

### Security
No security impact. The change touches test fixtures only and uses no network.

### Tests and review
The test count, names and assertions stay the same, and all seven tests pass. The card is `tdd: false` because the unchanged assertions are the oracle.

### Risk
Low. A fixture that needed a DOM type would fail, but no fixture source uses one.

### Ownership
The test infrastructure owner owns this change. Issue 606 records the audit finding.

### Docs
No documentation changes. The changelog fragment `changelog.d/T0-BUILD-FIXTURE-LIB.md` records the change.

## Attempt evidence

Machine: Windows 11 Pro 10.0.26200, one machine for both runs. "Main" is the worktree at 4bd673a6 before the edit; "candidate" is the worktree after the edit.

| Item | Proof | Result |
|---|---|---|
| 1 | `git diff origin/main -- tests/infra/build-atomic.test.ts` | 2 insertions, 2 deletions: line 145 (`fixture` options) and line 261 (`entriesFixture` tsconfig text) each gain `lib: ['ES2022']`; no line holding `assert` changes |
| 2 | `node --test tests/infra/build-atomic.test.ts` on main and on candidate | main: `# tests 7`, `# pass 7`, `# fail 0`, `# duration_ms 90203.401`; candidate: `# tests 7`, `# pass 7`, `# fail 0`, `# duration_ms 55598.1903`; the seven test names (`ok 1` to `ok 7`) are identical in both runs |
| 3 | `duration_ms` of the two named tests in the runs of item 2 | `T0-BUILD-ATOMIC acceptance 4: node scripts/build.ts prints each diagnostic ...`: main 48114.7472 ms, candidate 23180.7983 ms. `T0-BUILD-ATOMIC acceptance 6 ...`: main 17657.6145 ms, candidate 9760.8394 ms. Both lower on the candidate |
| 4 | `changelog.d/T0-BUILD-FIXTURE-LIB.md`; `tests/surface/changelog-fragments.test.ts` in the DoD | one line in the form `- <id> (<qualifier>): <text>`, states the change is in a test fixture only and names no product behaviour; fragment test passes in the DoD |
| 5 | `npm run typecheck && npm run check:tree` (DoD arms 1 and 2) | DoD exit 0 (see the attempt receipt) |

Guard sweep: the change adds no guard. It adds one option key to two fixture configurations.
