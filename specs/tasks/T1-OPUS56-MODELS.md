---
id: T1-OPUS56-MODELS
title: "The Claude role defaults and the Claude API provider name claude-opus-5-6, with claude-sonnet-5-6 for the investigator, and the provider request is pinned for both 5.6 models (issue 1438)"
status: todo
branch: T1-OPUS56-MODELS
worktree: D:\wt\AIDLC\T1-OPUS56-MODELS
allow_paths:
  - src/core/roles.ts
  - src/core/effort.ts
  - src/providers/claude-api.ts
  - tests/core/roles.test.ts
  - tests/surface/providers.test.ts
  - tests/surface/claude-api-deadline.test.ts
  - tests/surface/orch-cli.test.ts
  - tests/scenarios/resume-done-goal.test.ts
  - tests/surface/config.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T1-OPUS56-MODELS.md
  - specs/tasks/T1-OPUS56-MODELS.md
dod_command: npm run typecheck && node --test tests/core/roles.test.ts tests/surface/providers.test.ts tests/surface/claude-api-deadline.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The Claude role defaults shall name `claude-opus-5-6` for planner, implementer, reviewer and release-specialist and `claude-sonnet-5-6` for the investigator.
  - R2. WHEN a request names no model and the provider has no `defaultModel`, the Claude API provider shall send `claude-opus-5-6`.
  - R3. For `claude-opus-5-6` and `claude-sonnet-5-6`, with or without `jsonSchema`, the Claude API provider shall send `output_config` equal to the request's `{ effort }`, `thinking` absent or adaptive, a user message last, and no `temperature`, `top_p`, `top_k`, `tool_choice`, `tools` or `speed`.
  - R4. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` shall state (a) `claude-opus-5-6` for planner, implementer, reviewer and release-specialist, (b) `claude-sonnet-5-6` for the investigator and (c) `claude-opus-5-6` as the Claude API provider default.
  - R5. `changelog.d/T1-OPUS56-MODELS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/core/roles.test.ts :: defaults: Claude roles resolve to Opus 5.6 (investigator Sonnet 5.6); GPT roles to the configured seat [T1-OPUS56-MODELS R1] [R1] [dod arm 2]
  - 2. tests/core/roles.test.ts :: DEFAULT_MODELS.claude names claude-opus-5-6 for four roles and claude-sonnet-5-6 for the investigator [T1-OPUS56-MODELS R1] [R1] [dod arm 2]
  - 3. tests/core/roles.test.ts :: the comment above DEFAULT_MODELS.claude names Opus 5.6 [T1-OPUS56-MODELS R1] [R1] [dod arm 2]
  - 4. tests/surface/orch-cli.test.ts :: dispatch: the ready cards are items, a held card and an unmet dependency are not, and the holds are copied [R1] [dod arm 2]
  - 5. tests/scenarios/resume-done-goal.test.ts :: T0-DONE-GOAL-TERMINAL acceptance 3 [R1] [dod arm 2]
  - 6. tests/surface/providers.test.ts :: T1-OPUS56-MODELS acceptance 2: with no model and no defaultModel the provider sends claude-opus-5-6 [R2] [dod arm 2]
  - 7. tests/surface/claude-api-deadline.test.ts :: T0-CLAUDE-API-DEADLINE acceptance 4 [R2] [R3] [dod arm 2]
  - 8. tests/surface/providers.test.ts :: T1-OPUS56-MODELS acceptance 3: for claude-opus-5-6 and claude-sonnet-5-6, with or without jsonSchema, the request carries the effort and no setting either model rejects [R3] [dod arm 2]
  - 9. tests/core/roles.test.ts :: docs/OPERATIONS.md names claude-opus-5-6 as the Claude role default [T1-OPUS56-MODELS R4] [R4] [dod arm 2]
  - 10. tests/core/roles.test.ts :: docs/ARCHITECTURE.md names claude-opus-5-6 for the roles and the API provider [T1-OPUS56-MODELS R4] [R4] [dod arm 2]
  - 11. tests/surface/config.test.ts :: T1-EFF-REVIEW-CONFIG acceptance 4 [R4] [dod arm 2]
  - 12. Reviewer-verified against the diff: in item 11 the regex `/claude-sonnet-5(?!-5)/` becomes `/claude-sonnet-5(?!-[56]\b)/`, and no other changed test assertion admits more values than before. [R4]
  - 13. tests/surface/test-audit.test.ts :: T1-TEST-AUDIT-LIST-2 acceptance 1 [R1] [R4] [dod arm 1]
  - 14. tests/surface/test-audit.test.ts :: T1-TEST-AUDIT-LIST-2 acceptance 3 [R1] [R4] [dod arm 1]
  - 15. tests/surface/changelog-fragments.test.ts :: T1-CHANGELOG-FRAGMENTS acceptance 1 [R5] [dod arm 2]
  - 16. Reviewer-verified against the diff: the fragment is one line that states the deliverable. [R5]
  - 17. Attempt evidence: with the test change alone, RED fails items 1 to 11 at a model id or doc assertion, and each mutant of the Mutants section fails the test it names. [R1] [R2] [R3] [R4]
depends_on: [T0-OPS-ARCHIVE-SETUP]
plan_ref: plans/opus-5-6.md#7
budget: 105
tdd: true
sweep: "git grep -E 'claude-(opus|sonnet)-5-5' on 9fe1fd28: 146 hits in 64 files; 113 stay: the review fallbacks (T1-OPUS56-REVIEW-FALLBACKS), records, archived cards and plans, and model strings that tests pass in."
forbid:
  - network calls in tests
  - credentials
  - "a paid API call or a model launch (issue 914 hold)"
  - "a card PR over 199 changed lines by `git diff --numstat`, run records included: above 199 the lane stops before ship and reports"
non_goals:
  - "prompt text: the Opus 5.6 guide excludes Claude Code configuration, both guides add text only for an observed behaviour, and the audit of 2026-12-22 found no applicable change"
  - "the review fallbacks of `aidlc.config.json`: card T1-OPUS56-REVIEW-FALLBACKS"
  - "a request field change: `max_tokens` stays 64000, and no `output_config.format`, strict tool or `thinking.display` change"
  - "the `opus` and `sonnet` agent aliases, the Coordinator effort paragraph, the GPT defaults, and records or fixtures that name 5.5 ids"
hygiene: "Prototype on 9fe1fd28: 96 lines; RED 29 failing tests, each at an assertion; 15 mutants killed. Before registration the owner confirms 30-day retention or approved ZDR eligibility for each account that runs Opus 5.6; otherwise the 5.5 ids stay."
doc_sync: "docs/OPERATIONS.md (Configuration: `family` and `provider`) and docs/ARCHITECTURE.md (the roles.ts and claude-api.ts lines)."
---

# T1-OPUS56-MODELS

Issue: 1438

## Deliverable
New Claude goals and the Claude API provider use Claude Opus 5.6, with Claude Sonnet 5.6 for the investigator.
Sources: both 5.6 pages accept the adaptive thinking and explicit effort the provider sends; `schema_enforcement_failed` needs structured outputs, which it does not send.

## Mutants
Roles: the investigator or release-specialist back to 5-5 (item 2); the comment back to `Opus 5.5` (item 3).
Provider: the default back to 5-5 (items 6, 8); `speed`, `tools: []`, `between_tools`, effort `medium` for Sonnet, `output_config.format` with or without `jsonSchema` (item 8).
Docs: each 5.6 id of OPERATIONS or ARCHITECTURE back to 5-5 (items 9, 10); a bare `claude-sonnet-5` in OPERATIONS (item 11).

## Attempt evidence
RED at a2c742a2 (test change alone): 29 tests fail, each at an assertion on a model id or a doc text. Test files: those of `dod_command`.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | `tests/core/roles.test.ts`, the three tests the items name | RED, then pass |
| 4 | `tests/surface/orch-cli.test.ts`, `dispatch: ...` | RED, then pass |
| 5 | `tests/scenarios/resume-done-goal.test.ts`, acceptance 3 | RED, then pass |
| 6, 8 | `tests/surface/providers.test.ts`, T1-OPUS56-MODELS acceptance 2 and 3 | RED, then pass |
| 7 | `tests/surface/claude-api-deadline.test.ts`, acceptance 4 | RED, then pass |
| 9, 10 | `tests/core/roles.test.ts`, the OPERATIONS and ARCHITECTURE tests | RED, then pass |
| 11 | `tests/surface/config.test.ts`, T1-EFF-REVIEW-CONFIG acceptance 4 | RED, then pass |
| 12 | The diff of item 11: the regex change the item states. No other changed assertion admits more values than before | for the reviewer |
| 13, 14 | `tests/surface/test-audit.test.ts` in `npm run typecheck` | pass |
| 15, 16 | `tests/surface/changelog-fragments.test.ts`; the fragment is one line | pass; for the reviewer |
| 17 | Each mutant applied alone to a copy of the candidate | each fails the test it names |

Mutants run: those of the Mutants section, the other three Opus roles, `temperature`, `top_p`, `top_k`, `tool_choice`, `thinking` disabled and an assistant prefill. Guard sweep: the change adds no guard to `src/`.
