---
slug: opus-5-6
title: Move the Claude model defaults and review fallbacks to Claude Opus 5.6 and Claude Sonnet 5.6
author: asun28 (engineer)
status: accepted
created: 2026-12-22T02:00:00Z
source: human
---

# Intent: Move the Claude model defaults and review fallbacks to Claude Opus 5.6 and Claude Sonnet 5.6
Author: asun28 (engineer). Status: accepted (issue 1438).

## Problem
The Claude role defaults (`src/core/roles.ts`) and the Claude API provider
(`src/providers/claude-api.ts`) name `claude-opus-5-5` and, for the
investigator, `claude-sonnet-5-5`. The R2 and R3 fallbacks of
`aidlc.config.json` name the same two models. Claude Opus 5.6 and Claude
Sonnet 5.6 succeed them at the same prices.

## Proposed outcome
- The Claude role defaults and the API provider name `claude-opus-5-6`,
  with `claude-sonnet-5-6` for the investigator.
- The provider sends only request settings the 5.6 models accept, and an
  explicit effort on every request.
- The R3 fallback runs on `claude-opus-5-6` and the R2 fallback on
  `claude-sonnet-5-6`, each with its arguments and effort policy.
- The agent, skill, CLAUDE and review prompt text changes only where a
  5.6 guide calls for it.

## Affected users and systems
`src/core/roles.ts`, `src/core/effort.ts`, `src/providers/claude-api.ts`,
`aidlc.config.json`, `docs/`, tests that pin the ids; every downstream
repository on its next `aidlc` update; this repository's orchestrator
lanes, which start the implementer at the default model.

## Constraints
- No paid API call, model launch or pilot run (issue 914 hold).
- Each card at most 150 changed lines; each PR below 200.
- Claude Opus 5.6 requires 30-day data retention unless the organization
  qualifies for ZDR. Before registration, the owner confirms 30-day
  retention or approved ZDR eligibility for each account that runs Opus 5.6;
  otherwise the 5.5 ids stay.
- Sources: the six Opus 5.6 and Sonnet 5.6 pages named in issue 1438,
  read 2026-12-22.

## Open questions
- (none: the owner asked for the upgrade in issue 1438)
