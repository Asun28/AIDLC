---
id: T0-PLAN-SHIPPED-DEFAULTS
title: "`aidlc plan check` counts no list prompt or example task row of the installed plan template, so a plan with only its file list filled needs clarification (issue 1307)"
status: todo
branch: T0-PLAN-SHIPPED-DEFAULTS
worktree: D:\wt\AIDLC\T0-PLAN-SHIPPED-DEFAULTS
allow_paths:
  - src/artifacts/plan.ts
  - tests/surface/plan.test.ts
  - changelog.d/T0-PLAN-SHIPPED-DEFAULTS.md
  - specs/tasks/T0-PLAN-SHIPPED-DEFAULTS.md
dod_command: npm run typecheck && node --test tests/surface/plan.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a plan holds a list prompt or an example task row of `templates/plans/_TEMPLATE.md`, `evaluatePlanReadiness` shall count it as no file, step, risk, proof or card row.
  - R2. WHEN a list item or task row meets the counting criteria of cb0f59e3, `evaluatePlanReadiness` shall leave it out only if it equals a shipped default without its `-` or `1.` mark or the spaces around its pipes.
  - R3. The risks gate shall stay a warning, and `light` shall leave out the split gate, as on cb0f59e3.
  - R4. `changelog.d/T0-PLAN-SHIPPED-DEFAULTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/plan.test.ts`, test `T0-PLAN-SHIPPED-DEFAULTS acceptance 1`: each row `files only`, `padded`, `light` and `untouched` of the Test cases table gets its gates and questions. RED on cb0f59e3. [R1] [R3] [dod arm 2]
  - 2. Same file, test `T0-PLAN-SHIPPED-DEFAULTS acceptance 2`: row `real` admits with all seven gates `pass`; cb0f59e3 gives the same. [R2] [dod arm 2]
  - 3. Every existing test of `tests/surface/plan.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R1] [R2] [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: the fragment meets R4, and `parsePlanCards` is unchanged. [R4] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 52
tdd: true
diagnosis:
  root_cause: "The gates leave out only the older `(...)` prompts of the test renderer: `startsWith('(')` and `(first bounded step)` (src/artifacts/plan.ts:76-90 on cb0f59e3). The installed template ships `<...>` prompts and two example rows (templates/plans/_TEMPLATE.md:34-52), and gate 7 counts every row that starts `| T<n>-` (plan.ts:102)."
  same_class: "In plan.ts the five gates that count list items or rows (1, 2, 4, 5, 7) all change. `parsePlanCards` (:117) reads the same rows and stays (non-goal). The intent and spec validators have their own placeholder issues, 1305 and 1313."
sweep: "The cited lines plan.ts:76-91 and :100-104 and the template lines hold on cb0f59e3; neither file changed since c5a2d262. `aidlc cards impact --worktree` names no other todo card for the three paths. `evaluatePlanReadiness` has one caller, `plan check` (src/cli/main.ts:1234)."
forbid:
  - network
  - "a change to `parsePlanCards`, the template, or a gate's name, severity, finding or question"
non_goals:
  - "`parsePlanCards` and `aidlc cards project`: they still read the example rows, as drafts a person signs off"
  - "a general placeholder rule: an `<...>` text the template does not ship counts as content"
  - "the older `(...)` prompts: their filters stay as on cb0f59e3"
hygiene: "Prototype on cb0f59e3: 43 changed lines (plan.ts 13, plan.test.ts 29, fragment 1). Budget 52 is 120% of 43. Evidence: _local/orch-2026-12-19/issue-1307/."
doc_sync: "No documentation change beyond the changelog fragment: no command or flag changes. templates/plans/README.md:12-14 and docs/ARCHITECTURE.md:28 stay true."
---

# T0-PLAN-SHIPPED-DEFAULTS

Issue: 1307

## Deliverable
`aidlc plan check` counts no list prompt or example task row of the installed plan template as content. A T1 plan with only its file list filled needs clarification for its order of work, proof and task split.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1307 was filed at 09:23Z under the owner's account by another session, so it is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 90-99 lines, dispatch 1. It leaves out the exact shipped list prompts and the two example rows, matched whole. Risks stay advisory, `--light` keeps no split gate, and `parsePlanCards` stays. Codex found no owner question.

## Design
`src/artifacts/plan.ts` gains `SHIPPED_DEFAULTS`: the template's six list prompts, the two file prompts among them, and its two example rows. Gates 1, 4 and 5 compare an item after the existing `-` removal and trim. Gate 2 removes the `1.` mark first. Gate 7 removes the spaces around each pipe first. Acceptance 1 reads the template file, so a template prompt the set lacks fails it.

## Test cases
Rows start from the template with its two file lines replaced by `- src/feature.ts`, except `untouched`. Each call passes `fileExists: () => true`.

| Row | Text | Gates | Questions |
|---|---|---|---|
| `files only` | as above | 1:pass 2:fail 3:pass 4:fail 5:skip 6:pass 7:fail | order of work, proof, split |
| `padded` | example rows as `\|T1-EXAMPLE-<X>\|  MUST  \|` | as `files only` | as `files only` |
| `light` | `files only` with `light` | 1:pass 2:fail 3:pass 4:fail 5:skip 6:pass | not asserted |
| `untouched` | the template as shipped | gate 1 `fail` | not asserted |
| `real` | real step, risk, proof and IMPL output; CONTRACT row as shipped | all seven `pass` | not asserted |

Rows `files only` and `padded` also assert `needs-clarification`. Acceptance 1 asserts that both of its replacements changed the text. In row `real` the step starts `<CardList />`, the risk holds `Map<string, Card>`, the proof starts `<kbd>` and the output is `load(): Promise<Card[]>`.

## RED
The new tests call only `evaluatePlanReadiness` and `readFileSync`, which exist on cb0f59e3. They import no new export, so they need no stand-in. On cb0f59e3 acceptance 1 fails at its `overall` assertion (`admit`), and acceptance 2 passes.

## Mutants

| Id | Change | Fails |
|---|---|---|
| M1, M2 | order prompts counted; a step compared with its `1.` mark | acceptance 1 |
| M3, M4, M5 | the proof, risk or file prompts counted | acceptance 1 |
| M6, M7 | example rows counted; rows compared as trimmed text | acceptance 1 (M7 at `padded`) |
| M8 | rows left out by the example id | acceptance 2 |
| M9, M10 | a proof item or a step starting with `<` left out | acceptance 2 |
| M11, M12 | any row or risk holding `<...>` left out | acceptance 2 |
| M13 | the split gate also under `light` | acceptance 1 and two existing tests |

## Order with other cards
T0-PLAN-TABLE-ESCAPED-PIPES (issue 1306) changes the same two files in other hunks and depends on this card. T0-PLAN-PROJECT-GUIDANCE (issue 1308) and the issue 1290 cards change `templates/plans/README.md`, skill text and `tests/surface/templates.test.ts`. This card changes none of those files.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 43 lines, which leaves 56 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/plan.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 6 pass; on cb0f59e3 acceptance 1 fails at `overall`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1307/`, on cb0f59e3: `repro.txt`, `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt` and `proto.diff`.

## Attempt evidence
RED 48255cc4: acceptance 1 fails at `overall` (`admit`), not at load. Mutants: `_local/lanes/T0-PLAN-SHIPPED-DEFAULTS/mutants.txt`.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | `node --test tests/surface/plan.test.ts` | 11 pass, 0 fail |
| 4 | M1-M13 applied alone; each guard loosened (count a prompt, keep the `1.` mark, trim only) | each fails the test it names |
| 5 | diff: one-line fragment; `parsePlanCards` untouched | reviewer |
| 6 | `npm run typecheck` | exit 0 |

## PR summary
### What
`aidlc plan check` no longer counts the installed template's list prompts or example task rows. A template with only its files filled now needs clarification.
### Why / Intent
Issue 1307: the untouched template admitted after one edit. A general `<...>` rule was not taken, because real content can hold angle brackets.
### How / Behaviour
`src/artifacts/plan.ts` gains `SHIPPED_DEFAULTS`. Gates 1, 2, 4, 5 and 7 drop an item that equals one, after the list mark or pipe spaces are removed.
### System impact
A plan that keeps template prompts now gets questions where it was admitted.
CLI/API/state compatibility: No command, option, exit code or record changes. Only the verdict on template text changes.
Performance and resource lifetime: One set lookup for each item. No process or file is added.
Concurrency and locking: Not applicable: a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Plan text is only compared with fixed strings.
Secrets and personal data: Not applicable: none handled.
Dependency changes: Not applicable: none.
### Tests and review
Two tests in `tests/surface/plan.test.ts` read the real template. They cover files only, padded rows, light, untouched and real content.
Failure cases: Thirteen mutants each fail a named test.
Evidence and verification limits: The DoD ran on Windows; CI runs the full suite.
### Risk
Low: a fixed-string filter in one function.
Failure and detection: A template edit that the set lacks counts as content again; acceptance 1 fails then.
Rollback and state recovery: Revert the commit. No state is left.
### Ownership
Card T0-PLAN-SHIPPED-DEFAULTS, goal g-20261220104432-1acfff, issue 1307.
### Docs
Not applicable: no command or flag changes; `changelog.d/T0-PLAN-SHIPPED-DEFAULTS.md` records it.
