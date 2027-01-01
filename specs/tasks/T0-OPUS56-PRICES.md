---
id: T0-OPUS56-PRICES
title: "`bench/outcome/prices.json` prices `claude-opus-5-6` and `claude-sonnet-5-6` at the standard rates of the vendor page"
status: todo
branch: T0-OPUS56-PRICES
worktree: D:\wt\AIDLC\T0-OPUS56-PRICES
allow_paths:
  - bench/outcome/prices.json
  - bench/outcome/README.md
  - tests/surface/outcome-usage.test.ts
  - changelog.d/T0-OPUS56-PRICES.md
  - specs/tasks/T0-OPUS56-PRICES.md
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/changelog-fragments.test.ts
requirements:
  - R1. `bench/outcome/prices.json` shall hold a row for `claude-opus-5-6` (input 4, cacheRead 0.2, cacheWrite 5, cacheWriteLong 8, output 20) and a row for `claude-sonnet-5-6` (2, 0.1, 2.5, 4, 10), each with the tiers `5 minutes` and `1 hour`, the page URL, the date of the read and the note of the `claude-opus-5-5` row with its own model name.
  - R2. The rows of the other eight models shall stay unchanged.
  - R3. `bench/outcome/README.md` shall name both models and the date of the read.
acceptance:
  - 1. tests/surface/outcome-usage.test.ts :: `T1-OUTCOME-USAGE acceptance 7` passes with ten model ids, both new rows compared as a whole [R1] [dod arm 2]
  - 2. Attempt evidence holds the read of https://platform.claude.com/docs/en/about-claude/pricing in this card's BUILD, with its UTC time and the two rows of the table "Model pricing", whose values equal R1. [R1]
  - 3. Reviewer-verified against the diff - no other row changes, and the README states R3. [R2] [R3]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the two rows and the source in one line. [R1] [dod arm 2]
depends_on: []
budget: 20
tdd: true
forbid:
  - a rate that was not read from the vendor page in this card's BUILD
non_goals:
  - Batch, fast-mode and US-only rates, because each row of the file holds the standard tier.
  - New costs for stored usage rows, or a change to `bench/outcome/summary.json` or other run records.
  - The words "six models" in the name of `T1-OUTCOME-USAGE acceptance 7`, which were not exact before this card.
  - A move of `bench/outcome/labels.ts` or `bench/outcome/adjudicate.ts` to another model.
---

# T0-OPUS56-PRICES

## Deliverable
The cost views price the two Claude models that this repository uses. Since T1-OPUS56-MODELS and T1-OPUS56-REVIEW-FALLBACKS (2026-12-23) the role defaults and the review fallbacks name them, and `priceOf` gives null for each of their requests. `priceCoverage` then reports `comparable: false` for each period.

## Decisions
Decision D34 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Follow-up of issue 1642, whose card lists the gap and adds no price. There is no issue for it.

- The page was read on 2027-01-01 at 16:16Z. Its table gives both models the rates of their 5.5 version. The lane reads it again and uses what the page says. IF a value differs from R1, THEN stop and report.
- Issue 786 decided one price for each model and no dated prices. This card keeps that.
- Both ids stand in the session logs of this PC.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/outcome-usage.test.ts` | RED at 8216d268: `acceptance 7` failed because both ids were missing from the list. Passes with the two rows. |
| 2 | Read of https://platform.claude.com/docs/en/about-claude/pricing.md (the text form of the page) in BUILD, 2027-01-01T16:30:22Z, HTTP 200 | The two rows are below. Their values equal R1. |
| 3 | `git diff origin/main -- bench/outcome` | `prices.json`: two added lines, no other line changed. README: one added sentence that names both models and 2027-01-01. |
| 4 | `npm run typecheck` | Exit 0. |
| 5 | `node --test tests/surface/changelog-fragments.test.ts` | Passes. The fragment names both models, the page and the date in one line. |

Table "Model pricing" of the page, its header and the two rows:

| Model | Base input tokens | 5m cache writes | 1h cache writes | Cache hits and refreshes | Output tokens |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Claude Opus 5.6 | $4 / MTok | $5 / MTok | $8 / MTok | $0.20 / MTok<sup>2</sup> | $20 / MTok |
| Claude Sonnet 5.6 | $2 / MTok | $2.50 / MTok | $4 / MTok | $0.10 / MTok<sup>2</sup> | $10 / MTok |

Footnote 2 of the page: cache hits and refreshes on these models "are priced at 0.05x the base input price".

Guard sweep: the change adds data and no guard.
