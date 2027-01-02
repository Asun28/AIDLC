---
id: T0-EVAL-UNKNOWN-KEY
title: "Refuse a key that an eval case or its check does not know"
status: merged
branch: T0-EVAL-UNKNOWN-KEY
worktree: D:\wt\AIDLC\T0-EVAL-UNKNOWN-KEY
allow_paths:
  - src/evals/runner.ts
  - src/core/quoted-text.ts
  - tests/surface/evals.test.ts
  - evals/README.md
  - templates/evals/README.md
  - changelog.d/T0-EVAL-UNKNOWN-KEY.md
  - specs/tasks/T0-EVAL-UNKNOWN-KEY.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/evals-exit.test.ts tests/surface/enum-once.test.ts tests/surface/init-ci-dependency.test.ts tests/surface/templates.test.ts tests/infra/exec-sync-tree.test.ts tests/core/ci-observation.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a case file holds a key that the case, or one of its checks with a known `type`, does not know, THEN `loadEvals` shall throw before any case runs, and the message shall name the file, the place in the case and the whole key.
  - R2. A message for any other schema error of a case file, a check with no known `type` included, shall name the file and the place in the same form.
  - R3. Each key that is known today shall load as before, for a case and for each of the ten check types.
  - R4. Both copies of evals/README.md shall state R1.
  - R5. In the messages of R1 and R2, control and format characters of the file path and of a key shall be escaped, and the thrown error shall hold no other content of the case.
acceptance:
  - 1. tests/surface/evals.test.ts :: T0-EVAL-UNKNOWN-KEY - one unknown key in the case and one in each of the ten check types is refused with the exact message. The same test covers a key of more than 80 characters, a key and a file name with U+009B, a check with `typ` for `type`, and the inspected error. [R1] [R2] [R5] [dod arm 2]
  - 2. tests/surface/evals.test.ts :: the same test loads a case that uses every known key. [R3] [dod arm 2]
  - 3. The cases of this repository and the installed sample load (tests/surface/evals.test.ts, tests/surface/eval-transcripts.test.ts, tests/surface/templates.test.ts). [R3] [dod arm 2]
  - 4. The two README copies are equal, and their wording is reviewer-verified against the diff. [R4]
  - 5. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 85
tdd: true
sweep: "git grep -n 'EvalCase\\|EvalCheck\\|loadEvals' -- src tests bench scripts. Two places read case files: `loadEvals`, which now refuses, and `differsAt`, which treats a copy at another ref that does not parse as no copy and then reports that the case differs. No stored case has an unknown key. `quotedText`: its callers pass no length and keep 80 characters."
forbid: ["Weaker existing assertions", "A change of a check's result", "Exceeding 85 changed lines"]
non_goals:
  - "A `json-field` check without `equals`. The installed zod 4.6.7 refuses it already, and that does not change."
  - "The other errors of `loadEvals` (text that is not JSON, a measurement word, a path, a pattern, a repeated id). Their text does not change."
  - "The reviewer bench cases under evals/review/. They have their own schema."
  - "A spelling suggestion in the message."
diagnosis:
  root_cause: "The schemas are plain z.object, which drops an unknown key. A check with a misspelled key then runs with a default or without its expected value."
doc_sync: "evals/README.md and its template copy, which list the other refusals at load. docs/OPERATIONS.md names the keys, and they do not change."
---

# T0-EVAL-UNKNOWN-KEY

## Deliverable

`aidlc evals run` refuses a case file with a misspelled key instead of running a weaker check.

## What a dropped key does today

| Misspelled key | Effect |
|---|---|
| `expectExit` of `command` | the check expects exit 0 |
| `timeoutMs` of `command` | the limit is 10 minutes |
| `allowedTools` of the case | the model gets the default tools, `Edit` among them |

## Decisions

Decision D72 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- Refuse, as the loader already refuses a second case with one id, a path outside the checkout and a pattern that does not compile.
- Cost: a downstream case file that holds a note in a key of its own is refused after the upgrade. The changelog line says so.
- D75 of 2027-01-02, same delegation: R1 no longer covers the keys of a check with no known `type`, because no key list applies to it. The message names its `type` and the known types.
