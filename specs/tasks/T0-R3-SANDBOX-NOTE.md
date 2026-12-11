---
id: T0-R3-SANDBOX-NOTE
title: "Every review prompt says that a sandbox unable to run the DoD or a test is not, by that alone, a finding"
status: merged
branch: T0-R3-SANDBOX-NOTE
worktree: D:\wt\AIDLC\T0-R3-SANDBOX-NOTE
allow_paths:
  - src/review/pre-review.ts
  - tests/surface/r3-sandbox-note.test.ts
  - tests/surface/pre-review.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-R3-SANDBOX-NOTE.md
  - specs/tasks/T0-R3-SANDBOX-NOTE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/r3-sandbox-note.test.ts tests/surface/pre-review.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/edge-scope.test.ts tests/surface/lesson-match.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-diff-delete.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/amend-delta.test.ts tests/scenarios/review-block.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/candidate-pins.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Every prompt `buildReviewPrompt` (`src/review/pre-review.ts:425`) renders, stage `pre` and `formal`, with or without a perspective, coverage on or off, shall carry the line L once, directly after the class line (`CLASS_LINE`, `:248`, pushed at `:447`), from one module constant. L = "If your sandbox cannot run the card's `dod_command`, a test or any other process, that inability alone is not a finding: do not report it in the verdict, as a [question] or [suggestion] either, and state it in your prose before the verdict line if you need to. The author runs the `dod_command` and records the DoD receipt the ship requires; that receipt is not in this prompt. A failure you can show from the code, or a test that is missing or fake (dimension 6), stays a finding."
  - R2. Every other line of each prompt shall stay as on main. The follow-up writer (`followupFindings`, `src/core/review-policy.ts:257`; `followupIssueBody`, `:276`; the submission, `src/loop/card-runner.ts:4149`) and the reviewer commands of `aidlc.config.json` (`--sandbox read-only`) stay unchanged.
  - R3. `docs/OPERATIONS.md` shall state R1, naming this card and issues 596, 676, 680, 686, 698, 703 and 706, in one new paragraph directly after the paragraph that starts `Every review prompt also says that a pass that carries notes` (line 622); no other paragraph changes.
  - R4. `changelog.d/T0-R3-SANDBOX-NOTE.md` shall state R1 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/r3-sandbox-note.test.ts`, new, L a literal in the test: for each stage, no perspective and each key of `PERSPECTIVES`, coverage off and on, `includeDiff` true, the prompt's lines hold L exactly once, at the index of the verdict-balance line plus 3, right after `CLASS_LINE`. RED on main (L absent). [R1] [dod arm 3]
  - 2. Same file: the formal prompt with `includeDiff` false, `baseSync` true, one prior finding and one advisory note (the inputs `card-runner.ts:2672` passes), and the pre prompt with `includeDiff` false, each hold L once, after the class line. RED on main. [R1] [dod arm 3]
  - 3. `tests/surface/pre-review.test.ts`: `withoutAddedSentences` (`:1158`) also removes `'\n' + L`, a named change; the six hash pins (`:869-876`) and the position tests (`:1544-1547`, `:1750-1751`) stay as on main and pass. [R2] [dod arm 3]
  - 4. The other DoD files pass unchanged; `git diff origin/main...HEAD --stat -- tests/` lists only the two files above, and `pre-review.test.ts` changes only for item 3; `git diff origin/main...HEAD -- src/ aidlc.config.json` shows only the new constant, with its comment, and L added to the push at `:447`, unconditional (reviewer-verified). [R1] [R2] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change alone, then restored: L pushed for stage `formal` only fails the `pre` rows; L pushed before the class line fails the position rows; L pushed only without a perspective fails the angle rows. [R1] [dod arm 3]
  - 6. `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows one added paragraph after the line 622 paragraph that states R1; the changelog file holds one line that states R1 (reviewer-verified). [R3] [R4] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
diagnosis:
  root_cause: "The R3 prompt asks for every material finding the reviewer can defend (`pre-review.ts:434`) and keeps a [suggestion] as an advisory reason shown to the author (`:441`); it says nothing of a reviewer that cannot start a process. Codex runs `--sandbox read-only` (`aidlc.config.json`), its test runs failed with spawn EPERM, and it reported the unverified DoD as a [suggestion], which `followupFindings` (`review-policy.ts:266`) collects and `card close --followups` files (`card-runner.ts:4149`)."
  same_class: "R2 uses the same builder (`card-runner.ts:3288`); its advisory notes reach R3 under `## Pre-review advisory notes` (`pre-review.ts:488-489`). The `reviewer` agent has tools Read, Grep and Glob and no such line (non-goal)."
sweep: "Main dafc48b1. The `:430` and `:434` phrases occur only in `src/review/pre-review.ts` and the `reviewer` agent (`.claude/agents/reviewer.md`, `templates/claude/agents/reviewer.md`); no test pins them. Callers: `card-runner.ts:2672` (R3 primary, fallback and base-sync), `:3288` (R2), `review/bench.ts:422`. The prompt carries `dod_command` (`:481`) and the mutant report state (`:491`), no DoD receipt and no CI result; CI runs on `pull_request` (`ci.yml:13`), and the ship opens the PR after the R3 pass. Hash pins: `pre-review.test.ts:869-876`."
forbid: [network, credentials, "a filter on reason text"]
non_goals:
  - "filtering follow-up reasons by their text, or any change to the follow-up writer"
  - "`--sandbox read-only` and every other reviewer argv"
  - "the `reviewer` agent (both copies), used only where `formalReview.command` is empty"
  - "putting the DoD receipt or a CI result into the prompt"
  - "REVIEW.md and `reviewPolicyVersion`"
  - "closing the seven issues (the coordinator does it)"
hygiene: "Budget estimate: src 5, new test 50, pre-review.test.ts 3, docs 2, changelog 1, card evidence and PR summary 55. No real sleep. The DoD without the new file took 444 s on main dafc48b1 (exit 0; 17 files, 370 tests, 369 pass, 1 skipped). 84 test files read docs/OPERATIONS.md: run `npm run check` before the first R3."
doc_sync: "docs/OPERATIONS.md, new paragraph after line 622"
---

# T0-R3-SANDBOX-NOTE

## Deliverable
Issues 596, 676, 680, 686, 698, 703 and 706: each holds one R3 [suggestion] that the read-only sandbox (spawn EPERM) could not run the DoD or `check:tree`; each PR merged with every CI check green. The fix is the prompt line of R1, agreed with Codex (D3); the follow-up writer stays as on main. Other lanes edit OPERATIONS.md Setup, Hooks and Running a goal.

## Acceptance
The `dod_command` above; expected exit code 0.
