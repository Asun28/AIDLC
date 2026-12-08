---
id: T0-CONTEXT-HELPER-STDERR
title: "When the Windows context-source helper fails, the error keeps the helper's stderr on one line (issue 875)"
status: merged
branch: T0-CONTEXT-HELPER-STDERR
worktree: D:\wt\AIDLC\T0-CONTEXT-HELPER-STDERR
allow_paths:
  - src/loop/context-pack.ts
  - tests/scenarios/context-pack.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CONTEXT-HELPER-STDERR.md
  - specs/tasks/T0-CONTEXT-HELPER-STDERR.md
dod_command: npm run typecheck && node --test tests/scenarios/context-pack.test.ts tests/scenarios/context-pack-one-process.test.ts tests/core/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/surface/changelog-fragments.test.ts tests/surface/bench.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the Windows source helper fails other than with exit 42 and its stderr holds a character other than whitespace, `loadContextPack` shall throw `Opened context source helper failed (<reason>): <stderr>`, each whitespace run of the stderr made one space and the ends trimmed.
  - R2. WHEN the helper fails other than with exit 42 and its stderr is absent or whitespace only, `loadContextPack` shall throw `Opened context source helper failed (<reason>)`, as on main.
  - R3. WHEN the helper exits with 42, `loadContextPack` shall throw `Opened context source path changed`, whatever its stderr, as on main.
  - R4. The error of a helper failure shall hold no text of the helper's stdout and no `cause`, as on main.
  - R5. `docs/OPERATIONS.md` shall state that a Windows helper failure reports (a) timeout, output limit, exit status or unavailability, (b) its stderr on one line when it has any, and (c) no stdout or source content.
  - R6. `changelog.d/T0-CONTEXT-HELPER-STDERR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/context-pack.test.ts`: the test at :176-193 becomes `T0-CONTEXT-HELPER-STDERR acceptance 1`, with `execFileSync` throwing stdout `private source`. Exit 1 with stderr `Add-Type : Cannot add type.\r\n    + CategoryInfo : InvalidData\r\n` gives `Opened context source helper failed (exit 1): Add-Type : Cannot add type. + CategoryInfo : InvalidData`. Main's three rows (exit 43, `ETIMEDOUT`, `ENOBUFS`, stderr `private diagnostic`) give `(<reason>): private diagnostic`. Each row asserts the whole message and no `cause`. RED on main; the replaced assertion (:189) pinned the rule issue 875 reverses. [R1] [R4] [dod arm 2]
  - 2. Same test, rows with main's message: exit 1 with stderr ` \r\n` and exit 1 with no stderr give `Opened context source helper failed (exit 1)`; exit 42 with stderr `private diagnostic` gives `Opened context source path changed`. Each asserts the whole message and no `cause`. Passes on main. [R2] [R3] [R4] [dod arm 2]
  - 3. Every other test that the DoD selects passes with no line changed, among them the `(unavailable)` rows of `context-pack-one-process.test.ts:76` and `:80`. [R2] [dod arm 2] [dod arm 3]
  - 4. Doc text (reviewer-verified against the diff): the last sentence of the `docs/OPERATIONS.md` paragraph that begins `Before reading, the opened file` makes statements (a) to (c) of R5. [R5]
  - 5. The fragment of R6 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "The catch of `readOpenedSources` (src/loop/context-pack.ts:55-59) drops `error.stderr`, which `execFileSync` fills because stdio is piped (:51). The script exits 42 or 43 from its own catch (:39-43) and writes no stderr there, so an exit 1 is a PowerShell error outside that catch, for example in `Add-Type` (:13-38); that is a hypothesis, since issue 875 is not reproduced."
  same_class: "Timeout, output limit and unavailable reach the same throw (:58-59), so R1 covers them. `execFileSync` has no other call in src."
sweep: "Main a230896a. Message pins (`git grep -n 'helper failed' -- tests docs`): context-pack.test.ts:189, context-pack-one-process.test.ts:76, :80. Doc: OPERATIONS.md:129, last sentence. All 85 test files that read OPERATIONS.md were scanned for any part of the :129 paragraph or a rule over the whole file: none; each pins its own sentences elsewhere, and prose.test.ts (check:tree) sizes Sessions only. Readers of the whole src or tests tree outside check:tree: bench.test.ts and review-bench.test.ts acceptance 7, in the DoD. Estimate: context-pack.ts 5, test 32, OPERATIONS.md 2, changelog 1; 40."
non_goals:
  - "the fresh-goal reproduction of issue 875: it needs this change on main and a loaded host, so it is no DoD arm; issue 875 stays open for it (scope given for this card on 2026-12-08)"
  - "a length bound or code-page decoding of the stderr: none, as `GhProbeError` (src/probes/gh.ts:271) keeps its stderr whole; the 16 MiB `maxBuffer` bounds it"
  - "the helper script (:10-44) and its exit codes: unchanged"
hygiene: "The script writes source text to stdout only (:33), so stderr holds no source text and the rule of T1-RUN-CONTEXT-PACK-2 R4 stands (R4). Lessons (twenty newest, 2026-12-08): replace `execFileSync` on the default import with `syncBuiltinESMExports` and a `finally` restore (T0-WORKTREE-PATH-ONE); one assertion per clause (T1-SHIP-SCAN); rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH). T0-LESSON-CASING-MACOS changes the same files, so orch runs the two apart. DoD tests on main, without typecheck: 14 s for the context-pack files, 48 s for bench.test.ts."
doc_sync: docs/OPERATIONS.md
---

# T0-CONTEXT-HELPER-STDERR

From issue 875.

## Deliverable
When the Windows context-source helper fails, the error names the helper's stderr on one line, so a PowerShell failure keeps the diagnostic it printed.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/context-pack.test.ts tests/scenarios/context-pack-one-process.test.ts tests/core/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/surface/changelog-fragments.test.ts tests/surface/bench.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: the stderr rows of item 1 fail on main and pass after; every other DoD test passes.

## PR summary

### What
When the Windows context-source helper fails, the error now ends with the helper's stderr on one line. Example: before, `Opened context source helper failed (exit 1)`; after, `Opened context source helper failed (exit 1): Add-Type : Cannot add type. + CategoryInfo : InvalidData`.

### Why / Intent
Issue 875. A helper exit 1 gave no cause, so the PowerShell error was lost. The owner reversed the PR 146 rule that kept stderr out of the error on 2026-12-08. Stdout stays out, because it holds source text.

### How / Behaviour
The catch of `readOpenedSources` in `src/loop/context-pack.ts` reads `stderr` from the `execFileSync` error. It makes each whitespace run one space and trims the ends. A non-empty result follows the reason after `: `; an empty or absent stderr gives the old message. Exit 42 keeps its own message.

### System impact
Only the text of one error changes.
CLI/API/state compatibility: No command, option, exit code or stored record changes. A caller that matched the whole old message sees a longer message when stderr is present.
Performance and resource lifetime: No new process or file. The 16 MiB `maxBuffer` already bounds stderr.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
The error can now hold PowerShell diagnostics.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: The helper's stderr is copied as text into the error message. It is not parsed or run.
Secrets and personal data: The script writes source text only to stdout, so stderr holds no source content. Stdout and `cause` stay out of the error.
Dependency changes: Not applicable: none.

### Tests and review
`T0-CONTEXT-HELPER-STDERR acceptance 1` in `tests/scenarios/context-pack.test.ts` replaces the old safe-diagnostics test, one subtest per row.
Failure cases: multi-line stderr, stderr on exit 43, timeout and output limit, whitespace-only stderr, no stderr, and exit 42 with stderr.
Evidence and verification limits: DoD exit 0 on Windows, Node 22.23.1. The fresh-goal reproduction of issue 875 was not run: it needs this change on main and a loaded host.

### Risk
Low. Only the message text of a failure path changes.
Failure and detection: A wrong format shows in the error text of `aidlc next` or `card next` on a Windows host.
Rollback and state recovery: Revert the commit. No state is written.

### Ownership
Card T0-CONTEXT-HELPER-STDERR, issue 875.

### Docs
`docs/OPERATIONS.md`, Running a goal: the last sentence of the context-source paragraph. Changelog fragment `changelog.d/T0-CONTEXT-HELPER-STDERR.md`.

## Attempt evidence
Build attempt 1 on base `e78b278b`, Windows, Node 22.23.1, TEMP and TMP in a lane scratch directory.

RED on the base source with the new test (`node --test --test-name-pattern "T0-CONTEXT-HELPER-STDERR acceptance 1" tests/scenarios/context-pack.test.ts`): rows 1 to 4 (multi-line stderr, exit 43, timeout, output limit) `not ok`; rows 5 to 7 (whitespace-only, no stderr, exit 42) `ok`; pass 3, fail 5.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CONTEXT-HELPER-STDERR acceptance 1`, subtests 1 to 4 | RED on base, pass after |
| 2 | `T0-CONTEXT-HELPER-STDERR acceptance 1`, subtests 5 to 7 | pass on base and after |
| 3 | DoD; `context-pack-one-process.test.ts` no line changed | pass |
| 4 | `docs/OPERATIONS.md` paragraph `Before reading, the opened file`, last sentence | reviewer-verified |
| 5 | `changelog.d/T0-CONTEXT-HELPER-STDERR.md`; `changelog-fragments.test.ts` | pass |
