---
id: T0-EVAL-VARIANT-OLD-KEY
title: "a variant run gives no note for a case that differs only by an unknown key"
status: merged
branch: T0-EVAL-VARIANT-OLD-KEY
worktree: D:\wt\AIDLC\T0-EVAL-VARIANT-OLD-KEY
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - changelog.d/T0-EVAL-VARIANT-OLD-KEY.md
  - specs/tasks/T0-EVAL-VARIANT-OLD-KEY.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE the copy of a case at the ref differs from the HEAD copy only by keys of the case itself that `EvalCase` does not know, the report of `runTrials` shall hold no note for that case.
  - R2. IF the copy at the ref has another prompt or other checks, or a check with an unknown key, THEN the report shall hold the same note as before.
acceptance:
  - 1. tests/surface/evals.test.ts :: T0-EVAL-VARIANT-OLD-KEY - a copy with one unknown key and a copy with two others, each in its own run. [R1] [dod arm 2]
  - 2. tests/surface/evals.test.ts :: the same test, for an unknown key with another prompt, an unknown key with another `expectExit`, and an unknown key inside a check, each in its own run. [R2] [dod arm 2]
  - 3. Typecheck, tree checks and the unchanged earlier tests pass, and the changelog fragment states the change in one line. [R1] [R2] [dod arm 1] [dod arm 2]
depends_on: []
budget: 30
tdd: true
sweep: "git grep -n 'EvalCase.*safeParse' -- src gives two places: `loadEvals`, which refuses an unknown key and stays as it is, and `differsAt`, which this card changes."
forbid: ["Weaker existing assertions", "A change of what `loadEvals` refuses", "Exceeding 30 changed lines"]
non_goals:
  - "A copy at the ref that fails the schema for another reason, such as an unknown `role`. It keeps the note."
  - "Another text of the note."
diagnosis:
  root_cause: "T0-EVAL-UNKNOWN-KEY made the case schema strict. `differsAt` reads the copy at the ref with that schema, so a copy with an unknown key counts as no copy."
doc_sync: "none: docs/OPERATIONS.md says that the report notes a case whose prompt or checks differ, and that stays true."
---

# T0-EVAL-VARIANT-OLD-KEY

## Deliverable

`aidlc evals run --variant <ref>` gives no "the prompt or checks differ" note for a case whose copy at the ref differs only by unknown keys of the case.

## The case

T0-EVAL-UNKNOWN-KEY refuses a case file with an unknown key, so its owner removes the key. A variant run against a commit before that removal then reports a difference, although prompt and checks are equal (issue 1858). No stored case of this repository had such a key; a downstream repository can have one.

## Decisions

Decision D77 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- `EvalCase.strip()` drops the unknown keys of the case and keeps the strict checks, so no second schema is needed.
- A check with an unknown key does differ from the HEAD copy, which cannot have one. The note stays.
