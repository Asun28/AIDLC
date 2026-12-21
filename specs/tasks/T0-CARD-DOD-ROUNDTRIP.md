---
id: T0-CARD-DOD-ROUNDTRIP
title: "`renderCard` writes a one-line `dod_command` byte for byte and refuses one the card reader would return changed, naming only the field (issue 1369)"
status: todo
branch: T0-CARD-DOD-ROUNDTRIP
worktree: D:\wt\AIDLC\T0-CARD-DOD-ROUNDTRIP
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card-render-lists.test.ts
  - changelog.d/T0-CARD-DOD-ROUNDTRIP.md
  - specs/tasks/T0-CARD-DOD-ROUNDTRIP.md
dod_command: npm run typecheck && node --test tests/surface/card-render-lists.test.ts tests/surface/card.test.ts tests/surface/frontmatter.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN otherwise schema-valid input has a command that `scalar` reads unchanged from `dod_command: <command>`, `renderCard` shall write that line so `parseCardText` returns the command byte for byte.
  - R2. IF `scalar` would read the written `dod_command` line as any other value, THEN `renderCard` shall throw `renderCard: dod_command cannot be written to a card unchanged` and return no text.
  - R3. `renderCard` shall write every field other than `dod_command` as main writes it.
  - R4. `changelog.d/T0-CARD-DOD-ROUNDTRIP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card-render-lists.test.ts` test `T0-CARD-DOD-ROUNDTRIP acceptance 1` passes for the five commands of Test cases, the issue's command first. Each reads back equal and is written as the line `dod_command: <command>`. RED on the base at its first equality assertion. [R1] [dod arm 2]
  - 2. The test `T0-CARD-DOD-ROUNDTRIP acceptance 2` passes for the six commands of Test cases. Each throws an error whose message equals the R2 text, so the message holds no part of the command. RED on the base: missing expected exception. [R2] [dod arm 2]
  - 3. The test `acceptance 4` expects `dod_command: x: y` for the command `x: y`. Its multiline case drops `dodCommand: 'x\n'` and keeps `title` and `dod_assert` as YAML blocks. Its other expected lines are unchanged. RED on the base at its second deep-equal assertion. [R1] [R3] [dod arm 2]
  - 4. Tests `acceptance 1` to `acceptance 3` of that file pass with no line changed. The other DoD files pass with no line changed. [R3] [dod arm 2]
  - 5. Replaced code, reviewer-verified against the diff. The `YAML.stringify` branch of `renderCard` no longer writes `dod_command` and still writes every other scalar. The list refusal loop stays unchanged. `src/artifacts/frontmatter.ts` is unchanged. [R1] [R3]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2]
  - 7. Reviewer-verified against the diff: the fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: []
budget: 40
tdd: true
diagnosis:
  root_cause: "`renderCard` (`src/artifacts/card.ts:441`) writes `dod_command` with `YAML.stringify`. YAML quotes a value that holds `: `, a leading indicator or a ` #`. `scalar` (`src/artifacts/frontmatter.ts:192-196`) returns the line's text with those quotes. No check compares that text with the input, so the runner gets another command."
  same_class: "List fields were fixed the same way by card T0-CARD-RENDER-SCOPE. `title`, `worktree`, `review_gate`, `plan_ref`, `dod_assert` and `diagnosis` still go through YAML, and `scalar` keeps their quotes too. No program executes them, and issue 1369 keeps them stable; a change to them is a follow-up."
sweep: "On 07c8a97f, `renderCard` has one caller in `src/`: `aidlc cards project --dod` (`src/cli/main.ts:1180`, default `npm test`). A temporary probe logged each fixture command that YAML quotes. The 21 test files that pass a `dodCommand`, and `cli-cwd-paths.test.ts`, logged none: 671 pass, 8 skipped, 0 fail (sweep.txt). Other fixtures use the default `node --test tests/<id>.test.ts`."
forbid: [network, credentials]
non_goals:
  - "the card reader (`scalar`, `stripComment`, `parseCardText`): unchanged, so a hand-written quoted `dod_command` still reads with its quotes"
  - "every other front-matter field: written as on main"
  - "a multi-line `dod_command`: refused (R2), never written as a YAML block"
  - "the DoD fence in the card body: unchanged; card T0-CARD-SINGLE-DOD (issue 1368) removes it"
  - "quote stripping or shell parsing of a command"
  - "an empty `dodCommand`: written empty, so `parseCardText` rejects the drafted card at validation (edge-probe.txt)"
hygiene: "Prototype on 07c8a97f: 30 changed lines outside the card file by `git diff --numstat` (card.ts 8, test 21, fragment 1). Budget 40 is 133% of 30."
doc_sync: "None. No passage of docs/ or README.md states how `renderCard` writes `dod_command` (grep for `renderCard`, `cards project` and `--dod`). docs/OPERATIONS.md and docs/ARCHITECTURE.md are not changed."
---

# T0-CARD-DOD-ROUNDTRIP

Issue: 1369

## Deliverable
A card that `renderCard` writes holds the one-line `dod_command` it was given, byte for byte. A command the card reader would return changed is refused, and the error names only the field.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, section `#1369`, READY, order 1 of A18. T0-CARD-SINGLE-DOD (issue 1368) and two later A18 cards also change `src/artifacts/card.ts` and run after it. This card keeps to the acceptance of issue 1369 and changes no doc, so it has no `depends_on`.

## Design
The writer writes the line `dod_command: <command>` from the input, with no YAML step. It then reads the written front matter with `scalar(text, 'dod_command')`. A value other than the input throws the R2 error before any text is returned.

That one comparison covers every unrepresentable case. `scalar` reads one line, so a command with a line feed or a carriage return never compares equal. `scalar` cuts a comment after a blank and trims outer white space, so those commands are refused as well. A shell quote stays in the command: the reader keeps it, so the card runs it.

A18 also names a line-break check before serialization. The comparison already refuses every line break: acceptance 2 passes its three line-break commands with no other check. A separate check would be a guard that no test can fail, so this card leaves it out.

## Test cases
| Test | Commands | Expected |
|---|---|---|
| acceptance 1 | `node --test --test-name-pattern="A: B" tests/x.test.ts`; `node --test tests/a.test.ts`; `x: y`; `'npm test'`; `"C:/Program Files/nodejs/node.exe" --test a#b.ts` | read back equal; the front matter holds `dod_command: <command>` |
| acceptance 2 | `node --test a.ts # note`; a leading space; a trailing space; `node\n--test a.ts`; `node\r--test a.ts`; `node --test a.ts\n` | message equals the R2 text |

## RED
On the base, with the prototype test file, three tests fail at their assertions (red.txt). The verbatim `not ok` line and first error line of each:

```
not ok 4 - acceptance 4: a card with plain values in every field renders the front matter main renders
    Expected values to be strictly deep-equal:
not ok 5 - T0-CARD-DOD-ROUNDTRIP acceptance 1: a one-line dod_command the reader can hold is written and read back byte for byte
    Expected values to be strictly equal:
not ok 6 - T0-CARD-DOD-ROUNDTRIP acceptance 2: a dod_command the reader would return changed is refused, and the error holds none of it
  error: 'Missing expected exception: "node --test a.ts # note"'
```

## Mutants
Each is applied alone to `src/artifacts/card.ts` of the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | the comparison removed | acceptance 2 |
| M2 | `dod_command` written by YAML again, comparison kept | acceptance 1, acceptance 4 |
| M3 | the comparison trims the input | acceptance 2 |
| M4 | the message adds the command | acceptance 2 |
| M5 | only a line break refused | acceptance 2 |
| M6 | the writer strips one pair of outer single quotes | acceptance 1 |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 30 lines outside this file, which leaves 69 for run records and R3 repairs. A18 forecasts 63 to 86 lines for the whole PR. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/card-render-lists.test.ts tests/surface/card.test.ts tests/surface/frontmatter.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4, 7 and 8 pass; on the base items 1 to 3 fail at their assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1369/`, on 07c8a97f: `red.txt` (`red-full.txt`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `sweep.txt` (`sweep-run.txt`, `sweep-files.txt`), `cli-probe.txt` and `cli-probe-base.txt` (by `cli-probe.mjs`), `edge-probe.txt` and `edge-probe-base.txt` (by `edge-probe.mjs`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

`cli-probe.txt`: `aidlc cards project --dod` prints the issue's command unchanged. A command with ` # ` exits 1 with the R2 message only, and `--write` writes no card. `edge-probe.txt`: 19 more commands are each written equal or refused. A bare `|` is written as given, and validation blocks it with `[CARD-DOD-BLOCK-SCALAR]`.

## PR summary
### What
`aidlc cards project --dod` now writes the DoD command into the card unchanged. Before, `--dod 'node --test --test-name-pattern="A: B" t.ts'` gave a card whose `dod_command` held added outer single quotes. A command the card reader would return changed, such as one with ` # note`, now exits 1 with `renderCard: dod_command cannot be written to a card unchanged`.
### Why / Intent
Issue 1369: YAML quoted the command, and the card reader keeps quotes, so the loop ran another command with no finding. A YAML block for a multi-line command was not taken: the reader reads one line.
### How / Behaviour
`renderCard` in `src/artifacts/card.ts` writes the line `dod_command: <command>` with no YAML step. It reads the text back with `scalar` and throws when the value differs from the input. The error names the field only, so a command never reaches the message.
### System impact
CLI/API/state compatibility: `cards project` writes a different `dod_command` line only for commands YAML quoted; existing cards and the reader are unchanged.
Performance and resource lifetime: one extra `scalar` read of the rendered text.
Concurrency and locking: Not applicable: no lock or state.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the command is compared with its read-back value and refused when they differ.
Secrets and personal data: the refusal message holds no part of the command.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/card-render-lists.test.ts`: three new tests (five commands read back equal; six refused; an empty command written empty and rejected by the reader) and an updated `acceptance 4`.
Failure cases: a comment, outer spaces, LF, CR and a trailing line feed are each refused; mutants M1 to M6 each fail.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: one writer branch and one comparison, in card drafting only.
Failure and detection: a refused command exits 1 with the R2 message, and `--write` writes no card.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CARD-DOD-ROUNDTRIP, goal g-20261221061503-cfd417, issue 1369.
### Docs
`changelog.d/T0-CARD-DOD-ROUNDTRIP.md`. No passage of `docs/` or `README.md` states how `renderCard` writes `dod_command`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED 2f8a2337: `not ok 5 - T0-CARD-DOD-ROUNDTRIP acceptance 1: a one-line dod_command the reader can hold is written and read back byte for byte`, `Expected values to be strictly equal:` (line 73); GREEN: DoD | pass |
| 2 | RED 2f8a2337: `not ok 6 - T0-CARD-DOD-ROUNDTRIP acceptance 2: a dod_command the reader would return changed is refused, and the error holds none of it`, `error: 'Missing expected exception: "node --test a.ts # note"'`; GREEN: DoD | pass |
| 3 | RED 2f8a2337: `not ok 4 - acceptance 4: a card with plain values in every field renders the front matter main renders`, `Expected values to be strictly deep-equal:` (line 65); GREEN: DoD | pass |
| 4 | DoD: tests `acceptance 1` to `3` and the other DoD files, no line changed; R3 decision 2 F1: the empty-command test (M7, refusing an empty command, fails it) | pass |
| 5 | `git diff origin/main -- src/artifacts/card.ts src/artifacts/frontmatter.ts` | reviewer |
| 6 | `mutants.mjs`: M1, M3, M4, M5 fail acceptance 2; M2 fails acceptance 1 and 4; M6 fails acceptance 1 | pass |
| 7 | `git diff origin/main -- changelog.d/`; DoD: changelog-fragments | pass |
| 8 | DoD: `npm run typecheck`, `check:tree` included | pass |

Guards added: the `dod_command` writer branch (M2 fails acceptance 1 and 4); the read-back comparison (M1, M3, M5 fail acceptance 2); the field-only message (M4 fails acceptance 2).
