---
id: T0-TDD-CACHED-RESULT
title: "The tdd skill says that a cached test result is no run and asks for a forced run"
status: merged
branch: T0-TDD-CACHED-RESULT
worktree: D:\wt\AIDLC\T0-TDD-CACHED-RESULT
allow_paths:
  - templates/claude/skills/tdd/SKILL.md
  - .claude/skills/tdd/SKILL.md
  - tests/surface/tdd-reference.test.ts
  - changelog.d/T0-TDD-CACHED-RESULT.md
  - specs/tasks/T0-TDD-CACHED-RESULT.md
dod_command: npm run typecheck && node --test tests/surface/tdd-reference.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/surface/guard-sweep.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Step 2 of `The loop` in `tdd/SKILL.md` shall say that a cached result is no run and shall ask for a forced run.
  - R2. `tdd/SKILL.md` shall keep each other sentence, stay within its cap of 3500 bytes, and be equal in both trees.
acceptance:
  - 1. tests/surface/tdd-reference.test.ts :: `T0-TDD-MISSED-FAULTS acceptance 1` holds the new text of the section The loop and the new SHA-256 of the whole file, in both trees. With these two values alone it is RED on main. [R1] [R2] [dod arm 2]
  - 2. tests/surface/templates.test.ts, mirror.test.ts and guard-sweep.test.ts pass with no line changed. [R2] [dod arm 1] [dod arm 2]
  - 3. The diff of each `SKILL.md` is one changed line (reviewer-verified against the diff). [R2]
  - 4. Typecheck and tree checks pass, and the changelog fragment has its form. [R2] [dod arm 1] [dod arm 2]
depends_on: [T0-TDD-MISSED-FAULTS]
budget: 20
tdd: true
forbid:
  - removing or loosening a check in tests/surface/tdd-reference.test.ts, or changing a value in it other than the two of acceptance 1
  - the name or an option of one build tool in the skill text
non_goals:
  - A check in `aidlc card attempt` that reads the output of a build tool. Each tool marks a cached result in its own way.
  - An entry in `references/missed-faults.md`. That list has 10 of 10 entries.
  - The setting of the build cache in a downstream project.
---

# T0-TDD-CACHED-RESULT

## Deliverable
An implementer of any stack reads, at the step GREEN, that a result from a cache proves nothing about this candidate.

## Why
On 2027-01-02 at 00:20Z the `dod_command` of a downstream card passed without a test run. The build cache of another worktree gave back an old report as a new file. Only the start time inside the report showed it.
The same project recorded another case on 2026-09-20: a test that depends on an environment variable "passed" against changed input, because the variable is no input of the cache.
In that project 348 of 528 cards run the build tool in their `dod_command`, and 11 of them ask for a new run. Of 39 open cards with such a command, 36 do not ask for it.
No skill text says anything on this.

## The sentence
`A cached result is no run: force one.` It follows "speculative for a later test." on the same line of step 2.
The file then has 3498 of 3500 bytes. Its SHA-256 is `b9087d317583327cab2e23e7b10501a5602dbe75a9fafd2e2bcc1d952cf8a4fe`, from `ae52a95c...` of main a2f76489.

## Decisions
- **"Force one" and not "rerun it".** A second call of the same command gets the same cached result.
- **Step 2 and not a new step.** The result of GREEN and of the DoD is where the false pass stood. A RED from a cache does not pass the rule "fails for the right reason" when the test is new.
- **One sentence.** 40 bytes are free. How to recognise an old report stands in `ui-verify` (T0-UI-VERIFY-STEADY-RUNS). The option of the build tool belongs to the project.

## Notes for the lane
- Changed lines: 2 for each `SKILL.md`, 4 in the test, 1 for the fragment.
- Put the two new values into the test first: that is the RED. Then change both copies.
- The judge ran the surface tests and the init tests of the DoD on this text in a scratch copy on 2027-01-02. The typecheck did not run there.
- No path is shared with T0-UI-VERIFY-STEADY-RUNS or T0-RELEASE-REPORT-SECTION, so the three can run side by side.

## How we see that it does not work
One more DoD passes on a cached result in the 20 downstream cards after the merge. Then text is not enough, and the project's build file has to refuse a cached test result.
