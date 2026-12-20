---
id: T0-INTENT-EXACT-PLACEHOLDERS
title: "`parseIntent` reads a section as a placeholder only when it is blank or holds a shipped prompt of that section (issue 1305)"
status: todo
branch: T0-INTENT-EXACT-PLACEHOLDERS
worktree: D:\wt\AIDLC\T0-INTENT-EXACT-PLACEHOLDERS
allow_paths:
  - src/artifacts/intent.ts
  - tests/surface/intent.test.ts
  - changelog.d/T0-INTENT-EXACT-PLACEHOLDERS.md
  - specs/tasks/T0-INTENT-EXACT-PLACEHOLDERS.md
dod_command: npm run typecheck && node --test tests/surface/intent.test.ts tests/surface/templates.test.ts tests/surface/incident.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a Problem, Proposed outcome, Affected users and systems or Constraints section is exactly its own `renderIntent` default or its own prompt of `templates/intent/_TEMPLATE.md`, `parseIntent` shall report that section as a placeholder.
  - R2. WHEN an item of the Open questions list is exactly the question of `templates/intent/_TEMPLATE.md`, `parseIntent` shall report the Open questions section as a placeholder, also beside real questions.
  - R3. WHEN a required section is blank, `parseIntent` shall report it as empty, as on 449b5e81.
  - R4. WHEN a section holds any other text, such as text that begins with `(state` or `<`, a prompt followed by more text or the prompt of another section, `parseIntent` shall report no placeholder for that section.
  - R5. `changelog.d/T0-INTENT-EXACT-PLACEHOLDERS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/intent.test.ts`, test `T0-INTENT-EXACT-PLACEHOLDERS acceptance 1`: each row of its Test cases list reports the sections it names. RED on the T0-INTENT-UNICODE-SLUG prototype over 449b5e81: the installed template reports no problem. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, acceptance 2: each row of its Test cases list validates with no problem. RED on the same base: the issue's row reports Problem. [R4] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed, the untouched-template check of `templates.test.ts` included (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the item it names. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: `renderIntent`, `openQuestionsOf` and `sectionMap` are unchanged, the problem text is unchanged, and R5 holds. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-INTENT-UNICODE-SLUG]
budget: 47
tdd: true
diagnosis:
  root_cause: "`parseIntent` reads a section as a placeholder when it starts with `(state`, `(what`, `(who` or `(hard` (src/artifacts/intent.ts:102 on 449b5e81). The prefix matches real text, and it misses every angle-bracket prompt of `templates/intent/_TEMPLATE.md`."
  same_class: "`git grep -n \"state|what\\|placeholder\" 449b5e81 -- src/artifacts` finds the card, spec and plan checks. Issues 1313 and 1307 own the spec and plan ones; the card check reads front matter only."
sweep: "The cited lines intent.ts:46-62 and :97-103 and templates/intent/_TEMPLATE.md:13-26 hold on 449b5e81; none of those files changed since c5a2d262. Both reproductions hold on 449b5e81 (`repro.txt`)."
forbid: [network]
non_goals:
  - "front matter and the `Author:` line: `slug: <kebab-slug>` and `Author: <name (role)>` are not checked, as before"
  - "removing the template question from `intent.openQuestions`: the list keeps it, and the intent does not validate"
  - "reading the template file at run time, or a placeholder check shared with `spec.ts` or `plan.ts`"
hygiene: "Prototype on the T0-INTENT-UNICODE-SLUG prototype over 449b5e81: 39 changed lines (intent.ts 13, intent.test.ts 25, fragment 1). Budget 47 is about 120% of 39. Evidence: _local/orch-2026-12-19/issue-1305/."
doc_sync: "No documentation change beyond the changelog fragment. templates/intent/README.md:14 says `intent validate` checks sections and status, which stays true."
---

# T0-INTENT-EXACT-PLACEHOLDERS

Issue: 1305

## Deliverable
`parseIntent` reads a section as a placeholder only when it is blank or holds a shipped prompt for that section. The untouched installed template then fails, and real text that begins with `(state` passes.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1305 was filed at 09:28Z under the owner's account by another session, so it is a new issue under that delegation. The orchestrator asked Codex for a solution, and Codex's solution is the decision: class READY, this card, 70-99 lines, dispatch 7. Exact comparisons per section replace the prefix test. The prompts are the four renderer defaults and the installed template's prompts. The template question is found among the parsed items, also beside real questions. Blank sections stay invalid, and `(none)` and question wrapping are unchanged. Parentheses and angle brackets are not rejected as such. Codex found no owner question.

## Design
`PROMPTS` maps each prose section, by lower-case name, to two texts: the `renderIntent` default, then the template's prompt. `TEMPLATE_QUESTION` holds the template's question. `parseIntent` reads the Open questions items before its section loop. A section is a placeholder when it is blank or when its trimmed text equals one of its own prompts. The Open questions section is also one when an item equals `TEMPLATE_QUESTION`. The problem text stays `section "## <name>" is empty or still a placeholder`. `renderIntent` keeps its literals; acceptance 1 fails when they and `PROMPTS` drift apart.

## Test cases
Acceptance 1 (row: sections reported, in order):
- The installed template with its `slug` and `title` lines replaced, so the header parses (asserted): all five sections.
- `renderIntent` with four empty prose fields and no questions: the four prose sections.
- The questions `Who signs off?` and the template question: Open questions alone.
- The completed intent with its Problem text removed: Problem alone.

Acceptance 2 renders each row over the completed intent of the file:
- Problem `(state machine) The request stalls`, outcome `Retry`, affected `API`, constraints `Keep v1`: the issue's reproduction 2. `intent new` renders with `renderIntent` and `intent validate` calls `parseIntent` (src/cli/main.ts:1199 and :1211).
- `(what) fails`, `(who) gains`, `(hard) disk`, `<v1> stays` and the question `(state) who decides?`.
- Each prose section holds the prompt of another section.
- Problem and Constraints each hold their own prompt followed by more text.
- No questions, which renders `- (none)`; and the completed intent itself.

## RED
The tests call `parseIntent` and `renderIntent` and read `templates/intent/_TEMPLATE.md`, which all exist on 449b5e81. They import no new export, so they need no stand-in and cannot fail at module load. They use the `readFileSync` and `path` imports that T0-INTENT-UNICODE-SLUG adds. On that card's prototype over 449b5e81, acceptance 1 fails at its first `deepEqual`: the installed template gives no problem. Acceptance 2 fails at the issue's row, which reports Problem.

## Mutants

| Id | Change | Fails |
|---|---|---|
| P1 | the 449b5e81 prefix test kept beside the prompts | item 2 |
| P2 | no prompt of the installed template | item 1 |
| P3 | no `renderIntent` default | item 1 and `missing section and placeholder content are reported` |
| P4 | the prompts of every section in each section | item 2 |
| P5 | no template question check | item 1 |
| P6 | the template question only as the one item | item 1 |
| P7 | the template question checked in every section | item 1 |
| P8 | no blank check | item 1 |
| P9 | a section that begins with a prompt is a placeholder | item 2 |

## Order with other cards
This card depends on T0-INTENT-UNICODE-SLUG (issue 1304). Both change `src/artifacts/intent.ts` and `tests/surface/intent.test.ts`, in different functions. T0-PLAN-SHIPPED-DEFAULTS and T0-PLAN-TABLE-ESCAPED-PIPES change `src/artifacts/plan.ts`. The cards for issues 1309-1314 change `src/artifacts/spec.ts`. Both files import `sectionMap` from `intent.ts`, which this card does not change. The issue 1290 and 1308 cards change skill text, `templates/plans/README.md` and `tests/surface/templates.test.ts`. This card changes none of those files. It reads `templates/intent/_TEMPLATE.md`, which none of those cards changes.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat` against the merge base. The card is registered on main first, so the PR changes this file by run records only. The prototype has 39 lines, which leaves 60 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/intent.test.ts tests/surface/templates.test.ts tests/surface/incident.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on the T0-INTENT-UNICODE-SLUG base items 1 and 2 fail at their first assertion of the new behaviour.

## Draft evidence
In `_local/orch-2026-12-19/issue-1305/` on the T0-INTENT-UNICODE-SLUG prototype over 449b5e81: `repro.txt` (both reproductions, by `probe.ts`), `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (P1 to P9, by `mutants.mjs` over `mutants-list.mjs`), `validate.txt`, `impact.txt` and `proto.diff`.

## PR summary
### What
`aidlc intent validate` reports a section as a placeholder only when it is blank or holds a shipped prompt of that section. The untouched template now fails, and real text that begins with `(state` passes.
### Why / Intent
Issue 1305: the old prefix test matched real text and missed every angle-bracket prompt of the template. A general rejection of parentheses or angle brackets was not taken, because real text can hold them.
### How / Behaviour
`parseIntent` in `src/artifacts/intent.ts` compares each prose section with its two prompts in `PROMPTS`. The Open questions section is a placeholder when any item is the template question.
### System impact
CLI/API/state compatibility: the problem text is unchanged; an intent with a template prompt now fails, and an intent with real text that begins with a prompt word passes.
Performance and resource lifetime: no new file read or process.
Concurrency and locking: Not applicable: parsing takes no lock.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: intent text, compared for equality only.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/intent.test.ts` adds acceptance 1 (four placeholder rows) and acceptance 2 (six valid rows).
Failure cases: the installed template, renderer defaults, the template question beside a real one, and a blank section.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: only exact prompt text and blank sections fail.
Failure and detection: `aidlc intent validate` names the section in its problem list.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-INTENT-EXACT-PLACEHOLDERS, goal g-20261220150948-f57d38, issue 1305.
### Docs
`changelog.d/T0-INTENT-EXACT-PLACEHOLDERS.md`.

## Attempt evidence
RED on 8407c9d1 (tests only, base bbebeb24): acceptance 1 fails at its first `deepEqual`, actual `[]`; acceptance 2 fails at the issue's row, actual Problem.

| Item | Proof | Result |
|---|---|---|
| 1-3, 6 | the DoD: acceptance 1 and 2, earlier tests unchanged, fragment, typecheck | pass |
| 4 | P1-P9 of the Mutants table, each alone, fail the named item | pass |
| 5 | the diff: `renderIntent`, `openQuestionsOf`, `sectionMap` and the problem text unchanged | pass |

Guard sweep: own prompts only (P1, P4, P9), both prompt kinds (P2, P3), template question (P5-P7), blank check (P8). Equivalent: comparing untrimmed text, since `sectionMap` trims each section.
