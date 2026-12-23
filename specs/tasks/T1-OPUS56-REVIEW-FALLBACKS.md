---
id: T1-OPUS56-REVIEW-FALLBACKS
title: "This repository's R3 fallback runs claude-opus-5-6 and its R2 fallback claude-sonnet-5-6, each with the arguments and effort policy it had (issue 1438)"
status: todo
branch: T1-OPUS56-REVIEW-FALLBACKS
worktree: D:\wt\AIDLC\T1-OPUS56-REVIEW-FALLBACKS
allow_paths:
  - aidlc.config.json
  - tests/surface/config.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - CLAUDE.md
  - src/review/pre-review.ts
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T1-OPUS56-REVIEW-FALLBACKS.md
  - specs/tasks/T1-OPUS56-REVIEW-FALLBACKS.md
dod_command: npm run typecheck && node --test tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `formalReview.fallback` of `aidlc.config.json` shall run `claude-opus-5-6` under the reviewer name `claude-opus-5-6`, with every other argument and its effort policy unchanged.
  - R2. `preReview.fallback` of `aidlc.config.json` shall run `claude-sonnet-5-6` under the reviewer name `claude-sonnet-5-6`, with every other field unchanged.
  - R3. `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`, `CLAUDE.md` and the header comment of `src/review/pre-review.ts` shall name (a) Claude Opus 5.6 as the R3 fallback and (b) Claude Sonnet 5.6 as the R2 fallback, where they name these fallbacks.
  - R4. `changelog.d/T1-OPUS56-REVIEW-FALLBACKS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/surface/config.test.ts :: aidlc.config.json runs the read-only Claude Opus 5.6 as the fallback, on the arguments and effort policy R3 ran on before [R1] [dod arm 2]
  - 2. tests/surface/config.test.ts :: this repository runs no R2 panel: its primary command is empty and the rest of the block stays, one round per R3 cycle with coverage off, with Claude Sonnet 5.6 as the fallback; the template has no fallback [R2] [dod arm 2]
  - 3. tests/surface/config.test.ts :: docs/OPERATIONS.md, CLAUDE.md and the pre-review header name Codex gpt-6.3-astra as the R3 reviewer and Opus 5.6 as its fallback; CHANGELOG.md keeps the gpt-6-astra entry [R3] [dod arm 2]
  - 4. tests/surface/config.test.ts :: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the fallback, and the temporary swap of a8293d7 is gone from both [R3] [dod arm 2]
  # Items 1 to 4 give each test name without its trailing bracketed tags, which name other cards' requirements.
  - 5. Reviewer-verified against the diff: the ARCHITECTURE review line names Claude Opus 5.6, and the OPERATIONS R3 sentence keeps card T0-R3-OPUS-PRIMARY and says the arguments are those R3 ran on before. [R3]
  - 6. tests/surface/test-audit.test.ts :: T1-TEST-AUDIT-LIST-2 acceptance 1 [R1] [R2] [R3] [dod arm 1]
  - 7. tests/surface/test-audit.test.ts :: T1-TEST-AUDIT-LIST-2 acceptance 3 [R1] [R2] [R3] [dod arm 1]
  - 8. tests/surface/changelog-fragments.test.ts :: T1-CHANGELOG-FRAGMENTS acceptance 1 [R4] [dod arm 2]
  - 9. Reviewer-verified against the diff: the fragment is one line that states the deliverable. [R4]
  - 10. Attempt evidence: with the test change alone on T1-OPUS56-MODELS, RED fails items 1 to 4 at a model id or text assertion, and each mutant of the Mutants section fails the test it names. [R1] [R2] [R3]
depends_on: [T1-OPUS56-MODELS]
plan_ref: plans/opus-5-6.md#7
budget: 65
tdd: true
sweep: "git grep -E 'claude-(opus|sonnet)-5-5|(Opus|Sonnet) 5\\.5 (as|that|here)|\\(Opus 5\\.5\\)' over aidlc.config.json, CLAUDE.md, docs/, src/, tests/ after T1-OPUS56-MODELS: each fallback hit changes; one schema-test input and the Coordinator effort paragraph stay."
forbid:
  - network calls in tests
  - credentials
  - "a paid API call, a model launch or a review run on either 5.6 model (issue 914 hold)"
  - "a card PR over 199 changed lines by `git diff --numstat`, run records included: above 199 the lane stops before ship and reports"
non_goals:
  - "the effort policies of either fallback: unchanged until issue 914 permits a sweep on 5.6"
  - "the R3 primary, the base-sync reviewer and `templates/aidlc.config.json`, which has no fallback"
  - "the Coordinator effort paragraph, `tests/surface/coordinator-effort.test.ts`, review records and archived cards"
hygiene: "Prototype on T1-OPUS56-MODELS: 57 lines; RED 4 failing tests, each at an assertion; 10 mutants killed. Before registration the owner confirms 30-day retention or approved ZDR eligibility for the account `claude -p` uses; otherwise the 5.5 ids stay."
doc_sync: "docs/OPERATIONS.md (Pre-review fallback and Formal review), docs/ARCHITECTURE.md (the review line), CLAUDE.md (Review before ship)."
---

# T1-OPUS56-REVIEW-FALLBACKS

Issue: 1438

## Deliverable
While Codex is held on quota, R3 runs on headless Claude Opus 5.6; a restored R2 falls back to Claude Sonnet 5.6.
Both fallbacks pass `--effort {effort}` from their own policy, so Sonnet 5.6's lower default effort changes nothing.
Opus 5.6 requires 30-day retention unless the organization qualifies for ZDR.

## Mutants
Config: each `--model` and `reviewer` value back to 5-5, and the R3 fallback effort default `high` (items 1, 2).
Docs: the OPERATIONS R3 sentence and JSON example, `CLAUDE.md` and the pre-review header back to 5.5 (item 3); the OPERATIONS R2 sentence back to `claude-sonnet-5-5` (item 4).

## Attempt evidence
RED at 0b2f9ab8 (test change alone): 4 tests fail, those of items 1 to 4, each at an assertion on a model id or a doc text.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/config.test.ts`, the R3 fallback test | RED, then pass |
| 2 | `tests/surface/config.test.ts`, `this repository runs no R2 panel: ...` | RED, then pass |
| 3 | `tests/surface/config.test.ts`, the test of the documents and the header | RED, then pass |
| 4 | `tests/surface/config.test.ts`, the test of the R2 fallback sentence | RED, then pass |
| 5 | The diff of `docs/ARCHITECTURE.md` and of the OPERATIONS R3 sentence | for the reviewer |
| 6, 7 | `tests/surface/test-audit.test.ts` in `npm run typecheck` | pass |
| 8, 9 | `tests/surface/changelog-fragments.test.ts`; the fragment is one line | pass; for the reviewer |
| 10 | RED above; each mutant applied alone to a copy of the candidate | each fails the test it names |

Mutants run: the 10 of the Mutants section, and the OPERATIONS R2 name, `--model` and `reviewer` values each alone. Guard sweep: the change adds no guard.
