---
id: T0-WIN-SYSTEM-DIR-ONE
title: "`windowsSystemDirectory` in `src/probes/exec.ts` is the one Windows system directory rule; `killProcessTree` and `listProcesses` call it"
status: merged
branch: T0-WIN-SYSTEM-DIR-ONE
worktree: D:\wt\AIDLC\T0-WIN-SYSTEM-DIR-ONE
allow_paths:
  - src/probes/exec.ts
  - src/probes/processes.ts
  - tests/surface/windows-system-dir-once.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-WIN-SYSTEM-DIR-ONE.md
  - specs/tasks/T0-WIN-SYSTEM-DIR-ONE.md
dod_command: npm run typecheck && node --test tests/surface/windows-system-dir-once.test.ts tests/infra/env-name.test.ts tests/infra/exec.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/probes/exec.ts` shall export `windowsSystemDirectory(env, platform)`, which returns the first non-empty of `SystemRoot` and `windir`, each read through `envValue`, else `C:\Windows`, with trailing `\` and `/` removed, followed by `\System32`.
  - R2. Of the `.ts` files directly in `src/probes/`, only `src/probes/exec.ts` shall hold the text `System32`.
  - R3. For the same environment and platform, `killProcessTree` and `listProcesses` shall start the executable path that they start on the base.
  - R4. The library shall export `windowsSystemDirectory`.
  - R5. `changelog.d/T0-WIN-SYSTEM-DIR-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/windows-system-dir-once.test.ts`, new, test `acceptance 1`, through `import * as exec`, on `win32`. `SystemRoot` `D:\Win\\` gives `D:\Win\System32`; `SYSTEMROOT` `D:\Windows/` gives `D:\Windows\System32`; `windir` `E:\W` alone gives `E:\W\System32`; `SystemRoot` `D:\A` beside `windir` `E:\B` gives `D:\A\System32`. Both empty, and neither set, give `C:\Windows\System32`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. The `.ts` files directly in `src/probes/` whose text holds `System32` are `['src/probes/exec.ts']`. [R2] [dod arm 2]
  - 3. `tests/infra/env-name.test.ts`, `tests/infra/exec.test.ts` and `tests/infra/stray-processes.test.ts` pass with no line changed. [R3] [dod arm 2]
  - 4. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `windowsSystemDirectory`) and `tests/surface/layers.test.ts`. [R4] [dod arm 1]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of the new file on the base. Items 1 and 2 fail. [R1] [R2]
  - 7. Reviewer-verified against the diff. Both copies of the expression and the comment naming the copy leave; both functions call `windowsSystemDirectory`. `src/loop/context-pack.ts` does not change. [R3]
budget: 70
tdd: true
sweep: "Main ebb3326c. The expression is at `src/probes/exec.ts:254-255` and `src/probes/processes.ts:134-135`; a third rule is at `src/loop/context-pack.ts:50`. No other file in `src/probes/` holds `System32`, and `src/probes/` has no subdirectory. Path pins: `tests/infra/env-name.test.ts:56-79`, `tests/infra/exec.test.ts:101-105`, `tests/infra/stray-processes.test.ts:127-135`, `:521-558`. `src/index.ts:33` re-exports `exec.ts`. `processes.ts` imports only types from `exec.ts` on main and will import `windowsSystemDirectory`; its run-time importers (`src/cli/main.ts:21`, `src/delivery/web.ts:15`, `src/delivery/web-devtools.ts:16`, loaded with `web.ts` at `main.ts:2058`) already load `exec.ts`, and no hook loads it."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 557: whether `src/loop/context-pack.ts:50` uses `windowsSystemDirectory`. That changes the PowerShell path when `SystemRoot` is empty, or absent while `windir` is set"
  - "a change to the fallback, the variable order or the letter-case rule of `envValue`"
  - "a doc change: `docs/ARCHITECTURE.md:38` stays true"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Windows paths in tests use String.raw, with asserted values (T1-OUTCOME-HISTORY). Namespace import. Complete RED TAP, TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). No verify-card-run-writes file changes. No live open card lists either source file; T0-ENV-CASE, T0-EXEC-SYNC-TREE-KILL and T0-DOCTOR-STRAY-PROCESSES read `todo` but were replaced. Issue 557, audit index 532."
---

# T0-WIN-SYSTEM-DIR-ONE

From issue 557 (audit index 532).

## Deliverable
`killProcessTree` and `listProcesses` take the Windows system directory from one exported function, and each starts the same executable as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/windows-system-dir-once.test.ts tests/infra/env-name.test.ts tests/infra/exec.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every base test passes with no line changed.

## Budget
| Part | Lines |
|---|---|
| `src/probes/exec.ts` | 10 |
| `src/probes/processes.ts` | 5 |
| `tests/surface/windows-system-dir-once.test.ts` | 35 |
| `tests/surface/public-surface.txt` | 1 |
| Changelog fragment | 1 |
| Margin | 18 |
