---
id: T0-SPEC-PERCENT-EVIDENCE
title: "`aidlc spec validate` reports a percentage limit with no `[SOURCE: ...]` evidence or `[TBD: ...]` question (issue 1309)"
status: todo
branch: T0-SPEC-PERCENT-EVIDENCE
worktree: D:\wt\AIDLC\T0-SPEC-PERCENT-EVIDENCE
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-PERCENT-EVIDENCE.md
  - specs/tasks/T0-SPEC-PERCENT-EVIDENCE.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a requirement line holds digits and then `%`, with or without spaces between, and holds no `[SOURCE:` and no `[TBD: ...]` span, the `classifyEars` function shall report the numeric limit problem, whatever follows the `%`.
  - R2. The `classifyEars` function shall flag a number before `ms`, `s`, `seconds`, `minutes`, `rps` or `qps` only when a word boundary follows the unit, as on 11163cf9.
  - R3. `changelog.d/T0-SPEC-PERCENT-EVIDENCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-PERCENT-EVIDENCE acceptance 1`: each row of the Test cases table gets its result. RED on 11163cf9. [R1] [R2] [dod arm 2]
  - 2. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R1] [R2] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2]
  - 4. Reviewer-verified against the diff: the fragment meets R3. [R3] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 20
tdd: true
diagnosis:
  root_cause: "The unit group `(ms|s|seconds|minutes|%|rps|qps)` ends with `\\b` (src/artifacts/spec.ts:42 on 11163cf9). `%` is not a word character, so `\\b` after it needs a word character next. A space, punctuation or the end of the line never matches."
  same_class: "The other units end in a letter, so `\\b` after them works and stays. No other validator under src/artifacts has a unit rule. `parseSpec` reaches the rule through `classifyEars` alone."
sweep: "The cited lines spec.ts:40-44 and spec.test.ts:21-26 hold on 11163cf9; neither file changed since c5a2d262. `grep -rn 'SOURCE:' src` finds only spec.ts:42-43. On main 11163cf9 no todo card lists spec.ts or spec.test.ts."
forbid:
  - network
  - "a change to the problem text, the `[TBD:` or `[SOURCE:` test, or the EARS patterns"
non_goals:
  - "a percentage in a section other than Requirements: `parseSpec` checks only requirement lines for evidence"
  - "a rule for what makes a source real: any `[SOURCE:` on the line counts, as before"
  - "a number with a unit not listed, such as `5 MB`: it passes as before"
hygiene: "Prototype on 11163cf9: 16 changed lines (spec.ts 2, spec.test.ts 13, fragment 1). Budget 20 is 125% of 16. Evidence: _local/orch-2026-12-19/issue-1309/."
doc_sync: "No documentation change beyond the changelog fragment. templates/specs/README.md:9 and specs/README.md:9 already say numbers need `[SOURCE: ...]` or a closed `[TBD: ...]`."
---

# T0-SPEC-PERCENT-EVIDENCE

Issue: 1309

## Deliverable
`aidlc spec validate` reports a requirement with a percentage such as `99.9%` and no evidence. The check now matches `%` before a space, punctuation or the end of the line.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1309 was filed at 09:30Z under the owner's account by another session, so it is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 70-85 lines, dispatch 3. It flags integer and decimal percentages before punctuation, whitespace or the end of input. It keeps the word boundary of the letter units and the evidence rule. The card matches `%` before any character. That adds the three required suffixes and keeps a word character after `%` flagged, as on 11163cf9. Codex agreed to this in card round 1. Codex found no owner question.

## Design
In `classifyEars` the unit group becomes `(?:(?:ms|s|seconds|minutes|rps|qps)\b|%)`. The `%` has no suffix condition, so every suffix matches. A decimal needs no extra pattern: `\b\d+` matches the digits after the decimal point. The `[TBD:` and `[SOURCE:` tests stay first and last.

## Test cases
`flagged` means the problems hold `numeric limit without`.

| Row | Line | Result |
|---|---|---|
| suffixes | `R1. The service shall complete <n>%<suffix>` for `<n>` in `99.9`, `99`, `99 ` and `<suffix>` in `.`, ` of requests.`, `,`, `;`, `)`, a tab, none, `x` | flagged |
| units | `R1. The service shall respond within 5 <unit>.` for each of the six letter units | flagged |
| boundaries | `R1. The service shall keep 5 <unit>x.` for each of the six letter units | not flagged |
| source | `R1. The service shall maintain availability of 99.9% [SOURCE: SLA].` | no problems |
| question | `R1. The service shall complete 99.9% [TBD: which window?] of requests.` | no problems |
| spec | `parseSpec` of the `spec` fixture with `R1. The service shall maintain availability of 99.9%.` and `available. [R1]` | exactly `R1: numeric limit without [SOURCE:…] evidence or [TBD: closed question]` |

Row `suffixes` holds the second line that issue 1309 reports, and row `spec` holds the first. The `source` row puts `[SOURCE: SLA]` before the final period, so the line also matches the Ubiquitous pattern.

## RED
The new test calls only `classifyEars`, `parseSpec` and `renderSpec`, which exist on 11163cf9. It imports no new export, so it needs no stand-in. On 11163cf9 it fails at its first `suffixes` assertion (`99.9%.`: expected true, actual false), not at load.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1 | `%` back inside the `\b` group, as on 11163cf9 | acceptance 1 |
| M2, M3 | `%` only before whitespace; `%` only before whitespace or `.,;:)` | acceptance 1 |
| M4 | the letter units without `\b` | acceptance 1 (`boundaries`) |
| M5 | digits after a `.` not read | acceptance 1 (`99.9`) |
| M6, M7 | `[SOURCE:` ignored; `[TBD:` ignored | acceptance 1 |
| M8, M9 | no space before `%`; `%` not before a word character | acceptance 1 (`99 `, `x`) |
| M10-M15 | one letter unit removed, each in turn | acceptance 1 (`units`) |
| M16-M21 | one letter unit without its `\b`, each in turn | acceptance 1 (`boundaries`) |

The leading `\b` before the digits is unchanged and has no mutant.

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in this order: this card, T0-SPEC-UNIQUE-IDS (1310), T0-SPEC-ACCEPTANCE-CITATIONS (1311), then the cards for 1312, 1313 and 1314. Each depends on the card before it. This card changes only line 42 of spec.ts and appends one test. The intent cards of 1304 and 1305 change `src/artifacts/intent.ts`, and the plan cards change `src/artifacts/plan.ts`. This card shares no changed file with them.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 16 lines, which leaves 83 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass; on 11163cf9 acceptance 1 fails at its first `suffixes` assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1309/`, on 11163cf9: `repro.txt` (by `probe.ts`), `red.txt` (by `red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt` and `proto.diff`.

## PR summary
### What
`aidlc spec validate` reports a requirement with a percentage such as `99.9%.` and no evidence. Before, `%` before a space, punctuation or the end of the line passed.
### Why / Intent
Issue 1309: the unit group ended with `\b`, and `\b` after `%` needs a word character next. A rule for what makes a source real was not taken; it is a non-goal.
### How / Behaviour
`classifyEars` in `src/artifacts/spec.ts` keeps `\b` after the letter units and matches `%` before any character. The `[TBD:` and `[SOURCE:` tests are unchanged.
### System impact
CLI/API/state compatibility: the problem text is unchanged; a requirement with an unsourced percentage now fails validation.
Performance and resource lifetime: one regex changes; no new file read or process.
Concurrency and locking: Not applicable: validation takes no lock.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: spec text, matched by one regex with no nested quantifier.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1: percentage suffixes, letter units, word boundaries, a source, a question and `parseSpec`.
Failure cases: `%` before `.`, `,`, `;`, `)`, a tab, a word, and the end of the line.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: only lines with an unsourced percentage newly fail.
Failure and detection: `aidlc spec validate` names the requirement in its problem list.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-SPEC-PERCENT-EVIDENCE, goal g-20261220154846-9a6757, issue 1309.
### Docs
`changelog.d/T0-SPEC-PERCENT-EVIDENCE.md`.

## Attempt evidence
RED on 9e015231 (test only, base 334cffce): acceptance 1 fails at its first `suffixes` assertion (`99.9%.`: expected true, actual false), not at load.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4, 5 | the DoD: acceptance 1, earlier tests unchanged, fragment, typecheck | pass |
| 3 | M1-M21 of the Mutants table, each alone, fail acceptance 1 | pass |

Guard sweep: `%` with no suffix condition (M1-M3, M9), letter-unit `\b` (M4, M16-M21), each unit (M10-M15). Equivalent: none; the leading `\b` is unchanged.
