---
slug: opus-5-6
title: Move the Claude model defaults and review fallbacks to Claude Opus 5.6 and Claude Sonnet 5.6
spec: specs/opus-5-6.md
size: T1
status: draft
created: 2026-12-22T02:00:00Z
---

# Plan: Move the Claude model defaults and review fallbacks to Claude Opus 5.6 and Claude Sonnet 5.6 (from specs/opus-5-6.md)

## 1. Goal and boundaries
The Claude role defaults, the API provider and the two review fallbacks
name Claude Opus 5.6 and Claude Sonnet 5.6. Two cards, one PR each.
Cut: prompt text (no guide-named change applies), `max_tokens`, effort
sweeps, records and fixtures.

## 2. Minimal acceptable loop
T1-OPUS56-MODELS merged: `aidlc orch` names `claude-opus-5-6` for a new
lane, and the provider request test passes for both 5.6 ids.

## 3. Tech stack
none this version

## 4. Directory structure
none this version

## 4.5 Module design
- `src/core/roles.ts`, `src/providers/claude-api.ts`: default ids.
- `aidlc.config.json`: fallback ids.

## 5. Data model and state machine
none this version

## 6. Contracts and core interfaces
none this version

## Files that change
- src/core/roles.ts
- src/core/effort.ts
- src/providers/claude-api.ts
- src/review/pre-review.ts
- aidlc.config.json
- CLAUDE.md
- docs/OPERATIONS.md
- docs/ARCHITECTURE.md
- docs/reliability/test-audit.json
- docs/reliability/test-audit.md
- tests/core/roles.test.ts
- tests/surface/providers.test.ts
- tests/surface/claude-api-deadline.test.ts
- tests/surface/orch-cli.test.ts
- tests/scenarios/resume-done-goal.test.ts
- tests/surface/config.test.ts
- changelog.d/T1-OPUS56-MODELS.md (new)
- changelog.d/T1-OPUS56-REVIEW-FALLBACKS.md (new)

## Order of work
1. T1-OPUS56-MODELS: role defaults, provider default, request pin.
2. T1-OPUS56-REVIEW-FALLBACKS: the R3 and R2 fallback ids.

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T1-OPUS56-MODELS | MUST | Claude role defaults and API provider on claude-opus-5-6, investigator on claude-sonnet-5-6; the request pinned for both 5.6 ids | T0-OPS-ARCHIVE-SETUP | W1 | - |
| T1-OPUS56-REVIEW-FALLBACKS | SHOULD | R3 fallback on claude-opus-5-6 and R2 fallback on claude-sonnet-5-6, arguments and effort policies unchanged | T1-OPUS56-MODELS | W2 | - |

The two cards share `tests/surface/config.test.ts`, `docs/` and the test
audit files, so they run one at a time. T0-OPS-ARCHIVE-SETUP, running on
2026-12-22, edits `docs/OPERATIONS.md` and `tests/surface/config.test.ts`.

## Risks
- Claude Opus 5.6 requires 30-day data retention unless the organization
  qualifies for ZDR; a Claude API request from an account that meets
  neither returns 400. The owner confirms one of them before registration;
  otherwise the 5.5 ids stay.
- A 5.6 effort level does not mean the same thinking as on 5.5; the
  fallback policies stay unmeasured on 5.6 (issue 914 hold).

## Proof
- tests/core/roles.test.ts, tests/surface/providers.test.ts and
  tests/surface/claude-api-deadline.test.ts: ids and request shape.
- tests/surface/config.test.ts: the fallbacks and their docs.

## 10. After merge
none this version (development-only target)
