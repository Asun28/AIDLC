---
id: T0-PROD-GATE-PS-READINGS
title: "`production-gate` decides on three readings of a PowerShell command, alone and nested"
status: merged
branch: T0-PROD-GATE-PS-READINGS
worktree: D:\wt\AIDLC\T0-PROD-GATE-PS-READINGS
allow_paths:
  - src/hooks/index.ts
  - tests/surface/hook-nested-commands.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PROD-GATE-PS-READINGS.md
  - specs/tasks/T0-PROD-GATE-PS-READINGS.md
dod_command: npm run typecheck && node --test --test-concurrency=2 tests/surface/hook-nested-commands.test.ts tests/surface/hooks.test.ts tests/surface/ps-guard-read.test.ts tests/surface/hook-gh-read.test.ts tests/surface/guard-sweep.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the second pass of `production-gate` reads a PowerShell command, it shall split each of the three readings of "The readings" below into segments, and shall test the segments of each reading that are not read-only.
  - R2. The same pass shall read the nested commands of each segment of the three readings, as T0-HOOK-NESTED-COMMANDS defines them, and a backtick shall start none.
  - R3. A PowerShell command that main refuses shall stay refused. The decision on a Bash command, the first pass, the decision under a config that cannot be used, and `protect-paths` shall stay as on main.
  - R4. `docs/OPERATIONS.md` (Nested commands) and `changelog.d/T0-PROD-GATE-PS-READINGS.md` shall state the readings.
acceptance:
  - "1. tests/surface/hook-nested-commands.test.ts :: `T0-PROD-GATE-PS-READINGS acceptance 1`: 16 commands, each with a match in at least one reading, are refused in four places, alone, in `$(...)`, in `\"$(...)\"` and after `$v =`. Together they need each reading, each of the nine escapes and each of the three line breaks. [R1] [R2] [dod arm 2]"
  - "2. Same file :: `T0-PROD-GATE-PS-READINGS acceptance 2`: five PowerShell commands that only read, or that match in no reading, pass. One command passes the first pass, and one passes on Bash. [R3] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. [R3] [dod arm 2]"
  - "4. Attempt evidence: each of the 23 mutants of `mut.mjs` of the draft folder alone fails a test of 1 to 3. [R1] [R2] [R3]"
  - "5. Attempt evidence: `corpus-gate.mjs` of the draft folder gives the decisions of main and of the candidate, for `production-gate` and `protect-paths`, on each recorded shell command of the local sessions. Each difference is a refusal that R1 or R2 asks for. [R1] [R2] [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-PROD-GATE-LONG-LINE]
budget: 60
tdd: true
sweep: "`nestingSegments` has two callers, `productionGate` and `protectPaths`; `readings` replaces it, and `protectPaths` takes its last reading, the text that it read before. `nestedTexts` has one caller, `productionGate`."
forbid:
  - "a change of an existing test, or of the patterns of the gate"
  - "a new reader of quotes, scopes or variables of PowerShell (issue 135)"
non_goals:
  - "every other reading of a PowerShell text, such as a quote or a code point written as an escape"
  - "the other guards that read a PowerShell command"
doc_sync: "docs/OPERATIONS.md, the paragraph Nested commands (R4)."
---

# T0-PROD-GATE-PS-READINGS

## Deliverable
`production-gate` uses the same three readings of a PowerShell text wherever the text stands.

## The readings
This list is complete.

| Reading | Text |
|---|---|
| 1 | the command as written |
| 2 | a backtick with the line break after it is one blank; a backtick with one of the letters `0abefnrtv`, in lower case, is one blank; every other backtick is left out |
| 3 | a backtick with the line break after it is one blank; every other backtick is left out |

A line break is CR LF, LF or CR.

## Decisions
- The gate does not read quotes. A text in single quotes keeps its backticks in PowerShell, so reading 1 stays.
- Windows PowerShell 5.1 knows fewer escapes than PowerShell 7, so reading 3 stays beside reading 2.
- A match in one reading is enough, so a harmless command can be refused, as before. No recorded command of the local sessions gets another decision.

## RED
Acceptance 1 fails on the base.

## PR text
State the readings in the words of this card.
