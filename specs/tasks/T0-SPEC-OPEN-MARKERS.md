---
id: T0-SPEC-OPEN-MARKERS
title: "`aidlc spec validate` fails a spec with `TODO:`, `FIXME:` or another open marker before a colon, and exempts only a complete nonblank `[TBD: ...]` (issue 1314)"
status: todo
branch: T0-SPEC-OPEN-MARKERS
worktree: D:\wt\AIDLC\T0-SPEC-OPEN-MARKERS
allow_paths:
  - src/artifacts/spec.ts
  - tests/surface/spec.test.ts
  - changelog.d/T0-SPEC-OPEN-MARKERS.md
  - specs/tasks/T0-SPEC-OPEN-MARKERS.md
dod_command: npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the spec body holds `TBD`, `TODO`, `FIXME` or `XXX` as a whole word outside a closed question, the `parseSpec` function shall report `unresolved TBD/TODO marker without a closed question`, whatever follows the word.
  - R2. The `parseSpec` function shall count as a closed question only `[TBD:`, then text on one line with no `[` or `]` and a character other than white space, then `]`.
  - R3. WHEN the spec body holds closed questions and no other marker, the `parseSpec` function shall report no open marker.
  - R4. WHEN the `parseSpec` function removes a closed question before its marker search, it shall leave a line break in its place.
  - R5. `changelog.d/T0-SPEC-OPEN-MARKERS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/spec.test.ts`, test `T0-SPEC-OPEN-MARKERS acceptance 1`: each row of the Test cases table gets exactly its problems. RED on the base. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every existing test of `tests/surface/spec.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R1] [R3] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: the fragment meets R5, and src/artifacts/plan.ts is unchanged. [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-DESIGN-CONTENT
budget: 33
tdd: true
diagnosis:
  root_cause: "The marker search `\\b(TBD|TODO|FIXME|XXX)\\b(?!:)` exempts every marker before a colon (src/artifacts/spec.ts:76 on 4098683f). It is meant to exempt `[TBD: ...]`, but it also exempts `TODO:`, an unclosed `[TBD:` and a blank `[TBD:   ]`, and a closed question hides nothing else."
  same_class: "The plan check removes its closed questions first (src/artifacts/plan.ts:64 and :87), but `[^\\]]+` passes a blank question and crosses lines; issue 1314 leaves plan validation unchanged, so that is a follow-up issue. `classifyEars` accepts a blank `[TBD:]` as numeric evidence (spec.ts:42), and the body search of R1 then reports it."
sweep: "The cited line spec.ts:76 holds on 4098683f; the file has not changed since c5a2d262. No spec under specs/ holds a marker outside README.md, so this prototype adds no problem to them. The installed spec template holds none."
forbid:
  - network
  - "a change to src/artifacts/plan.ts or to the marker words"
  - "a change to the requirement lines or the Design check: T0-SPEC-REQUIREMENT-SYNTAX and T0-SPEC-DESIGN-CONTENT change those"
non_goals:
  - "a closed question wrapped over two lines: it counts as open, so write it on one line"
  - "a lowercase marker such as `todo`: it passes, as before"
  - "the `[TBD:` test of `classifyEars` for a numeric limit: it stays as before"
hygiene: "Prototype on 4098683f plus chain-1309-1311.diff and the T0-SPEC-REQUIREMENT-SYNTAX and T0-SPEC-DESIGN-CONTENT prototypes: 25 changed lines (spec.ts 4, spec.test.ts 20, fragment 1). Budget 33 is 132% of 25. Evidence: _local/orch-2026-12-19/issue-1314/."
doc_sync: "No documentation change beyond the changelog fragment. templates/specs/README.md:8 already asks for a closed `[TBD: question]`."
---

# T0-SPEC-OPEN-MARKERS

Issue: 1314

## Deliverable
`aidlc spec validate` fails a spec that holds `TODO:`, `FIXME:` or another open marker before a colon. Only a complete, nonblank `[TBD: ...]` on one line counts as a closed question, and it exempts no other marker.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1314 was filed at 09:30Z under the owner's account by another session. It is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 80-95 lines, dispatch 8, after issue 1313. It replaces each complete `[TBD: ...]` with nonblank text by a line break, then searches with no colon exemption. Malformed and blank spans stay for the search, and plan validation stays. Codex found no owner question. A span ends at a line break or a `[`; this is the card's reading of "complete". In card round 1 Codex agreed to this reading.

## Design
`parseSpec` replaces each closed question in the body by a line break, then searches the rest for `\b(TBD|TODO|FIXME|XXX)\b`. A closed question is `[TBD:`, text on one line without `[` or `]`, and `]`, and its trimmed text is not empty. A blank, unclosed or wrapped span stays, so its `TBD` is found. A `[` ends a span, so an unclosed `[TBD:` before a closed one stays. The line break keeps the words beside a removed question apart. No marker word holds white space, so a space would act the same.

## Test cases
Each row sets the Design of the `spec` fixture through `renderSpec`. The requirements are `store` (R1) and the acceptance item is `The order is stored. [R1]`. `open` is `unresolved TBD/TODO marker without a closed question`.

| Row | Design | Problems |
|---|---|---|
| `bare` | `TODO choose the queue` | `open` |
| `todo colon` | `TODO: choose the queue` | `open` |
| `fixme colon` | `FIXME: retry` | `open` |
| `tbd colon` | `TBD: choose the queue` | `open` |
| `unclosed` | `[TBD: choose queue` | `open` |
| `beside` | `[TBD: which queue?] TODO: retries` | `open` |
| `closed` | `[TBD: which queue?]` | none |
| `blank` | `[TBD:`, a space, a tab, a space, `]` | `open` |
| `wrapped` | `[TBD: choose`, a line break, `queue]` | `open` |
| `nested` | `[TBD: choose queue [TBD: which store?]` | `open` |
| `adjacent` | `retries[TBD: which queue?]TODO` | `open` |
| `two closed` | `[TBD: which queue?][TBD: which store?] for the orders` | none |

Rows `bare` to `closed` are the table of issue 1314; row `blank` is its blank question. In row `unclosed` the Acceptance section still holds `[R1]` later in the body.

## RED
Stand-in: none needed. The new test calls only `parseSpec`, `renderSpec` and the helper `store` of T0-SPEC-UNIQUE-IDS, which exist on the base. It imports no new export. On the base it fails at row `todo colon` (expected `open`, actual none), not at load.

## Mutants
Each mutant fails acceptance 1 at the row named. A space in place of the line break is an equivalent mutant: no marker word holds white space.

| Id | Change | Row |
|---|---|---|
| M1 | a marker before a colon exempt, as on the base | `todo colon` |
| M2 | a blank question counts as closed | `blank` |
| M3 | no closed question removed | `closed` |
| M4 | a removed question leaves no line break | `adjacent` |
| M5 | a question may cross a line break | `wrapped` |
| M6 | a question may hold `[` | `nested` |
| M7 | the closing `]` optional | `unclosed` |
| M8 | only the first closed question removed | `two closed` |

## Order with other cards
Six cards change `src/artifacts/spec.ts` and `tests/surface/spec.test.ts` in order: T0-SPEC-PERCENT-EVIDENCE (1309), T0-SPEC-UNIQUE-IDS (1310), T0-SPEC-ACCEPTANCE-CITATIONS (1311), T0-SPEC-REQUIREMENT-SYNTAX (1312), T0-SPEC-DESIGN-CONTENT (1313) and this card. The base is main after T0-SPEC-DESIGN-CONTENT merges. This card replaces only the open-marker line of `parseSpec`. The plan cards change `src/artifacts/plan.ts`; this card shares no changed file with them.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 25 lines, which leaves 74 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/spec.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass; on the base acceptance 1 fails at row `todo colon`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1314/`, on 4098683f plus `issue-1311/chain-1309-1311.diff` and the two prototypes before it: `red.txt` (by `issue-1312/red.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `issue-1312/mutants.mjs` over `mutants-list.mjs`), `equivalent.txt` (over `equivalent-list.mjs`), `validate.txt` and `proto.diff`. `issue-1312/repro.txt` and `issue-1312/repo-specs.txt` cover all three cards.

## PR summary
### What
`aidlc spec validate` now fails a spec with `TODO:`, `FIXME:`, `TBD:` or `XXX:` before a colon. Only a complete, nonblank `[TBD: ...]` on one line counts as a closed question.
### Why / Intent
Issue 1314: the marker search exempted every marker before a colon. So `TODO:`, an unclosed `[TBD:` and a blank `[TBD: ]` all passed.
### How / Behaviour
`parseSpec` replaces each closed question with a line break. Then it searches the rest for a marker word, with no colon exemption. A blank, unclosed, wrapped or nested span stays, so its `TBD` is found.
### System impact
A spec with an open marker before a colon now fails validation. No spec under `specs/` and no installed template gets the new problem.
CLI/API/state compatibility: no command, option, exit code or stored record changes; only the problem list of `spec validate` grows.
Performance and resource lifetime: one more linear regular expression pass over the body; no process, file or lock.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: spec text. The new expression has one negated character class and no nested quantifier.
Secrets and personal data: Not applicable: the problem text is fixed.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/spec.test.ts` adds acceptance 1: each Test cases row gets exactly its problems.
Failure cases: bare, colon, unclosed, beside, blank, wrapped (LF, CR, U+2028, U+2029), nested and adjacent fail; closed, two closed and lowercase `todo:` pass.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: only a spec with a marker before a colon or a malformed question changes result.
Failure and detection: a wrong match shows as an extra or missing open-marker problem.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-SPEC-OPEN-MARKERS, goal g-20261221003845-ad6fa4, issue 1314.
### Docs
`changelog.d/T0-SPEC-OPEN-MARKERS.md` only; `templates/specs/README.md:8` already asks for a closed `[TBD: question]`.

## Attempt evidence
RED on ad508695 (test only, base 6128bb1e): acceptance 1 fails at row `todo colon` (expected `open`, actual none), not at load; 14 existing tests pass.
R3 decision 1 (block): a span crossed CR, U+2028 or U+2029. Repair: the span excludes all four line terminators; three wrapped rows added.
Second R3 pass (block): no row held a lowercase marker. Repair: row `todo: choose the queue` expects no problem.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4, 5 | the DoD: typecheck clean, 19 tests, 19 pass, 0 fail | pass |
| 3 | M1-M8, each alone, fail acceptance 1 at the row named; R3 repair mutants M9-M11 (CR, U+2028, U+2029 allowed in a span) fail the matching wrapped row, and M12 (case-insensitive search) fails the lowercase row | pass |

Guard sweep: the colon exemption (M1), the blank check (M2), the removal (M3), the line break (M4), the line limit (M5, M9-M11), the `[` limit (M6), the closing `]` (M7), the `g` flag (M8), the letter case (M12); each loosened form fails acceptance 1. `equivalent:` a space for the line break, as no marker word holds white space; `+` for `*` in the span, as an empty `[TBD:]` stays for the search either way.
