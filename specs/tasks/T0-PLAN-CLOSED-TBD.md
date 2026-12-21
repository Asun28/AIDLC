---
id: T0-PLAN-CLOSED-TBD
title: "`aidlc plan check` exempts only a nonblank `[TBD: ...]` on one line with no bracket inside, as `aidlc spec validate` does (issue 1326)"
status: todo
branch: T0-PLAN-CLOSED-TBD
worktree: D:\wt\AIDLC\T0-PLAN-CLOSED-TBD
allow_paths:
  - src/artifacts/plan.ts
  - tests/surface/plan.test.ts
  - changelog.d/T0-PLAN-CLOSED-TBD.md
  - specs/tasks/T0-PLAN-CLOSED-TBD.md
dod_command: npm run typecheck && node --test tests/surface/plan.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `evaluatePlanReadiness` function shall count as a closed question only `[TBD:`, then text on one line with no `[` or `]` and a character other than white space, then `]`.
  - R2. WHEN a plan holds, outside code fences, a `[TBD:` span that is not a closed question and no marker before it, gate 3 of `evaluatePlanReadiness` shall fail with the finding `open marker "TBD"`.
  - R3. WHEN a plan holds closed questions and no other marker, gate 3 of `evaluatePlanReadiness` shall pass.
  - R4. WHEN `evaluatePlanReadiness` removes a closed question before its marker search, it shall leave a line break in its place, as on the base.
  - R5. The `evaluatePlanReadiness` function shall keep its marker words, their letter-case rule, its code-fence removal and the id, name and severity of each gate.
  - R6. `changelog.d/T0-PLAN-CLOSED-TBD.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/plan.test.ts`, test `T0-PLAN-CLOSED-TBD acceptance 1`: each row of the Test cases table gets exactly its verdict and finding. RED on the base at row `blank`. [R1] [R2] [R3] [R5] [dod arm 2]
  - 2. Every existing test of `tests/surface/plan.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R3] [R4] [R5] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 4. Reviewer-verified against the diff: the fragment meets R6, `MARKERS`, the fence removal and the gate fields are unchanged, and src/artifacts/spec.ts is unchanged. [R5] [R6] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SPEC-OPEN-MARKERS
budget: 38
tdd: true
diagnosis:
  root_cause: "`CLOSED_TBD` is `\\[TBD:[^\\]]+\\]` (src/artifacts/plan.ts:64 on 06a05925). Its text may be white space only, may hold `[` and line breaks, and runs to the next `]` anywhere after it. Gate 3 removes each match before its marker search (plan.ts:87), so a blank, wrapped, unclosed or nested question admits a light plan."
  same_class: "T0-SPEC-OPEN-MARKERS sets the spec rule this card copies (src/artifacts/spec.ts:96 on the base). `classifyEars` still takes `[TBD:]` as numeric evidence (spec.ts:44); that card keeps it as a non-goal, and issue 1326 names the plan rule only."
sweep: "plan.ts:64 and :87 hold on 06a05925, which includes T0-PLAN-TABLE-ESCAPED-PIPES. `evaluatePlanReadiness` has one caller, `plan check` (src/cli/main.ts:1242). No plan under plans/ holds `[TBD:`. Over the 38 plans, gate 3 changes on none (repo-plans.txt)."
forbid:
  - network
  - "a change to src/artifacts/spec.ts, to the marker words or to any gate other than gate 3"
non_goals:
  - "a lowercase `[tbd: ...]`: it stays an open marker, as before"
  - "a closed question wrapped over two lines: it counts as open, so write it on one line"
  - "a pattern shared with spec.ts: each file keeps its own"
hygiene: "Prototype on 06a05925 plus the T0-SPEC-REQUIREMENT-SYNTAX, T0-SPEC-DESIGN-CONTENT and T0-SPEC-OPEN-MARKERS prototypes: 29 changed lines (plan.ts 6, plan.test.ts 22, fragment 1). Budget 38 is 131% of 29. Evidence: _local/orch-2026-12-19/issue-1326/."
doc_sync: "No documentation change beyond the changelog fragment. templates/plans/README.md:12-14 says `plan check` fails open TBD/TODO markers, which stays true; no doc defines a closed question for plans."
---

# T0-PLAN-CLOSED-TBD

Issue: 1326 (part 2 of 2; T0-SPEC-REQUIREMENT-LIST-FORMS is part 1)

## Deliverable
`aidlc plan check` exempts only a complete, nonblank `[TBD: ...]` on one line with no bracket inside. A blank, wrapped, unclosed or nested question fails gate 3, as it fails `aidlc spec validate`.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1326 was filed at 12:25Z under the owner's account by the drafter session of issues 1312 to 1314. It is a new issue under that delegation. Codex's solution (answer A10) is the decision: class READY, two cards, this card second at 65-85 lines. It copies the closed-question definition of T0-SPEC-OPEN-MARKERS: exact `[TBD:`, a closing `]`, nonblank text, no bracket or line break inside. Only such a span is removed, and each removal leaves a line break. Codex found no owner question. In card round 1 Codex agreed to this card and to its dependency on T0-SPEC-OPEN-MARKERS alone.

## Design
`CLOSED_TBD` becomes `\[TBD:([^[\]\n]*)\]` with the global flag. Gate 3 replaces a match by a line break when its trimmed text is not empty, and keeps a blank match. The marker search then runs as before. A `[` ends a span, so an unclosed `[TBD:` before a closed one stays. A CR LF line break holds `\n`, so a CR LF-wrapped question stays too. `MARKERS`, the fence removal and the other gates do not change.

## Test cases
Each row sets the Risks of the light plan `base` of `tests/surface/plan.test.ts`. The test reads the overall verdict and the gate 3 finding. `n-c` is `needs-clarification`.

| Row | Risks | Overall | Gate 3 finding | Base |
|---|---|---|---|---|
| `blank` | `cache size [TBD: ]` | n-c | `open marker "TBD"` | admit |
| `white space` | `cache size [TBD:`, a space, a tab, a space, `]` | n-c | `open marker "TBD"` | admit |
| `empty` | `cache size [TBD:]` | n-c | `open marker "TBD"` | same |
| `LF` | `cache size [TBD: which`, a line feed, `cache backend?]` | n-c | `open marker "TBD"` | admit |
| `CRLF` | as `LF`, with a carriage return and a line feed | n-c | `open marker "TBD"` | admit |
| `unclosed` | `cache size [TBD: which cache backend?` and a second risk `the [L2] cache can go stale.` | n-c | `open marker "TBD"` | admit |
| `nested` | `cache size [TBD: which [TBD: cache backend?]` | n-c | `open marker "TBD"` | admit |
| `inner bracket` | `cache size [TBD: which [L2] cache?]` | n-c | `open marker "TBD"` | admit |
| `lowercase` | `cache size [tbd: which cache backend?]` | n-c | `open marker "tbd"` | same |
| `adjacent` | `[TBD: which backend?]FIXME` | n-c | `open marker "FIXME"` | same |
| `closed` | `cache size [TBD: which cache backend?]` | admit | none | same |
| `two closed` | `[TBD: which backend?][TBD: which size?] for the cache` | admit | none | same |

Row `blank` is the reproduction of issue 1326. In row `unclosed` the base span runs to the `]` of `[L2]` on the next line.

## RED
Stand-in: none needed. The new test calls only `evaluatePlanReadiness` and `renderPlan`, which exist on the base, and the `base` plan of the test file. It imports no new export. On the base it fails at row `blank` (expected `needs-clarification` and `open marker "TBD"`, actual `admit` and none), not at load.

## Mutants
Each mutant fails the test named, at the row named.

| Id | Change | Test and row |
|---|---|---|
| P1 | a blank question counts as closed | acceptance 1, `blank` |
| P2 | a question may cross a line break | acceptance 1, `LF` |
| P3 | a question may cross a CR LF line break only | acceptance 1, `CRLF` |
| P4 | a question may hold `[` | acceptance 1, `nested` |
| P5 | the closing `]` optional | acceptance 1, `LF` |
| P6 | only the first closed question removed | acceptance 1, `two closed` |
| P7 | `[TBD:` in any letter case | acceptance 1, `lowercase` |
| P8 | no closed question removed | acceptance 1, `adjacent`, and three existing tests |
| P9 | a removed question leaves no line break | existing test `R3 decision 1: text removed before the marker search leaves a gap...` |

## Order with other cards
T0-PLAN-SHIPPED-DEFAULTS (1307) and T0-PLAN-TABLE-ESCAPED-PIPES (1306) changed `src/artifacts/plan.ts` and `tests/surface/plan.test.ts`; both are merged. No unmerged registered card changes either file. T0-SPEC-OPEN-MARKERS (1314) forbids a plan change and sets the spec rule this card copies. This card depends on it, so the plan rule copies the merged spec rule. A10 dispatches this card after T0-SPEC-REQUIREMENT-LIST-FORMS. The two cards share no file, so this card does not depend on it; Codex approved this change of order in card round 1. Both cards become ready when T0-SPEC-OPEN-MARKERS merges, and `aidlc orch` may group them under the key `artifacts`. Each card keeps its own acceptance and its 99-line PR limit. Issue 1326 closes after both cards merge.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 29 lines, which leaves 70 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/plan.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass; on the base acceptance 1 fails at row `blank`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1326/`, on 06a05925 plus the prototypes of issues 1312, 1313 and 1314: `card2-red.txt`, `card2-green.txt`, `card2-dod.txt`, `card2-rows.txt` (by `rows-card2.ts`: each row on the base and on the prototype), `card2-mutants.txt` (by `mutants.mjs` over `mutants-card2.mjs`), `repo-plans.txt` (by `repo-plans.ts`), `card2-validate.txt` and `card2-proto.diff`. `card2-proto.diff` applies to the base without the T0-SPEC-REQUIREMENT-LIST-FORMS prototype.

## PR summary
### What
`aidlc plan check` now exempts only a nonblank `[TBD: ...]` on one line with no bracket inside. Other `[TBD:` spans fail gate 3.
### Why / Intent
Issue 1326: the closed-question pattern passed a blank question and ran across lines and brackets. So a light plan with an open question passed.
### How / Behaviour
Gate 3 removes each closed question and leaves a line break. A blank, wrapped, unclosed or nested span stays, so the marker search finds its `TBD`.
### System impact
A plan with a malformed `[TBD:` span now needs clarification. No plan under `plans/` holds `[TBD:`.
CLI/API/state compatibility: no command, option, exit code or stored record changes.
Performance and resource lifetime: the same single regular expression pass; no process, file or lock.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: plan text. The expression has one negated character class and no nested quantifier.
Secrets and personal data: Not applicable: the finding text is fixed.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/plan.test.ts` adds acceptance 1: each Test cases row gets exactly its verdict and finding.
Failure cases: blank, white space, empty, wrapped (LF, CRLF, CR, U+2028, U+2029), unclosed, nested, inner bracket, lowercase and adjacent fail; closed and two closed pass.
Evidence and verification limits: the DoD on this branch, Windows; CI runs the full suite and the build.
### Risk
Low: only a plan with a malformed `[TBD:` span changes result.
Failure and detection: a wrong match shows as an extra or missing open-marker finding.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-PLAN-CLOSED-TBD, goal g-20261221013006-38cc63, issue 1326.
### Docs
`changelog.d/T0-PLAN-CLOSED-TBD.md` only; `templates/plans/README.md:12-14` says the check fails open TBD/TODO markers, which stays true.

## Attempt evidence
RED on 30848558 (test only, base b0f3b12f): acceptance 1 fails at row `blank` (expected `needs-clarification`, actual `admit`), not at load; 12 existing tests pass.
The span also excludes CR, U+2028 and U+2029, as spec.ts does since its R3 repair; rows CR, U+2028 and U+2029 pin it (R1 "on one line").

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4, 5 | the DoD: typecheck clean (check:tree 476 pass), 17 tests, 17 pass, 0 fail | pass |
| 3 | P1-P9 each alone fail the test and row named in Mutants; P10-P12 (CR, U+2028, U+2029 allowed) fail their wrapped row | pass |

Guard sweep: the blank check (P1), the line limit (P2, P3, P10-P12), the `[` limit (P4), the closing `]` (P5), the `g` flag (P6), the letter case (P7), the removal (P8), the line break (P9); each loosened form fails a test. `equivalent:` none found.
