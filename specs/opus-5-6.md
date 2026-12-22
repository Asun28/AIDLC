---
slug: opus-5-6
title: Move the Claude model defaults and review fallbacks to Claude Opus 5.6 and Claude Sonnet 5.6
intent: intent/opus-5-6.md
status: accepted
created: 2026-12-22T02:00:00Z
skills_applied: []
---

# Spec: Move the Claude model defaults and review fallbacks to Claude Opus 5.6 and Claude Sonnet 5.6
From intent: intent/opus-5-6.md. Status: accepted. Skills applied: (none).

## Requirements (EARS)
- R1. The Claude role defaults shall name `claude-opus-5-6` for planner, implementer, reviewer and release-specialist and `claude-sonnet-5-6` for the investigator.
- R2. WHEN a request names no model and the provider has no `defaultModel`, the Claude API provider shall send `claude-opus-5-6`.
- R3. The Claude API provider shall send each request with the request's effort as `output_config.effort` and no setting that Opus 5.6 or Sonnet 5.6 rejects.
- R4. The R3 fallback of this repository shall run `claude-opus-5-6`, and its R2 fallback `claude-sonnet-5-6`, each with its arguments and effort policy.
- R5. The agent, skill, CLAUDE and review prompt files shall change only where a 5.6 guide names a change that applies to them.

## Design
Text changes of ids in `roles.ts`, `claude-api.ts` and `aidlc.config.json`,
with the tests and docs that name them. The provider request is unchanged:
it already sends an explicit effort, adaptive thinking and no output
schema, so `schema_enforcement_failed` cannot occur.

## Interfaces and contracts
No interface change. `DEFAULT_MODELS.claude` and the provider default
change value.

## Data model and migration impact
None. A goal keeps the role profiles it recorded at creation.

## Flagged concerns (route to policy owners)
- Claude Opus 5.6 requires 30-day data retention unless the organization
  qualifies for ZDR (What's new in Claude Opus 5.6). Before registration,
  the owner confirms 30-day retention or approved ZDR eligibility for each
  account that runs Opus 5.6; otherwise the 5.5 ids stay.
- After T1-OPUS56-MODELS, `aidlc orch` names `claude-opus-5-6` for new
  lanes; after T1-OPUS56-REVIEW-FALLBACKS, an R3 fallback decision runs on
  `claude-opus-5-6`.

## Non-goals
- Prompt text: the audit of 2026-12-22 found no edit that a 5.6 guide
  calls for in this repository's prompt files (R5 holds with no change).
- `max_tokens`, `thinking.display`, effort sweeps and effort policies.
- Records and fixtures that name 5.5 ids.

## Acceptance
- 1. The role defaults and the provider default follow R1 and R2; a provider request follows R3. [R1] [R2] [R3]
- 2. `aidlc.config.json` runs the two fallbacks on the 5.6 ids with unchanged arguments and policies. [R4]
- 3. The audit table lists each prompt file with the guide section checked and the result. [R5]
