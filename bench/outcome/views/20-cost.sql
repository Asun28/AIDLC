-- Card T1-OUTCOME-USAGE: the usage tables of bench/outcome/usage.ts as views over their JSONL files, then the cost views.
-- `tokens` is totalTokens for a reviewer-log row and the sum of the four kinds for every other row (cacheWrite1hTokens is a
-- part of cacheWriteTokens). costUsd is a list-price estimate, null for a model without an entry in prices.json and for a
-- reviewer-log row; sums leave null out.
CREATE OR REPLACE VIEW usage_rows AS SELECT *, coalesce(totalTokens, coalesce(inputTokens, 0) + coalesce(cacheReadTokens, 0) + coalesce(cacheWriteTokens, 0) + coalesce(outputTokens, 0)) AS tokens
FROM read_json('usage.jsonl', format = 'newline_delimited', columns = {source: 'VARCHAR', sessionId: 'VARCHAR', ts: 'VARCHAR', model: 'VARCHAR', cwd: 'VARCHAR', sidechain: 'BOOLEAN', inputTokens: 'BIGINT', outputTokens: 'BIGINT', cacheReadTokens: 'BIGINT', cacheWriteTokens: 'BIGINT', cacheWrite1hTokens: 'BIGINT', totalTokens: 'BIGINT', durationMs: 'BIGINT', invocation: 'VARCHAR', agentId: 'VARCHAR', agentType: 'VARCHAR', agentCard: 'VARCHAR', goalId: 'VARCHAR', cardId: 'VARCHAR', stage: 'VARCHAR', costUsd: 'DOUBLE'});
-- same_as_codex: a reviewer-log row with a Codex row of the same card whose inputTokens + outputTokens equals its totalTokens
-- (the log counts the input that was not cached, and the output). That log and that session are one request, so the sums
-- of the six views below other than summary_unattributed leave the log out; summary_unattributed counts it.
-- A heuristic: n such Codex rows mark at most n logs of that card and count, the first n by goalId, invocation, model and stage.
CREATE OR REPLACE VIEW usage AS SELECT * EXCLUDE (log_rank, sessions), source = 'review-log' AND log_rank <= sessions AS same_as_codex FROM (
  SELECT u.*, row_number() OVER (PARTITION BY u.source, u.cardId, u.totalTokens ORDER BY u.goalId, u.invocation, u.model, u.stage) AS log_rank,
    (SELECT count(*) FROM usage_rows c WHERE c.source = 'codex' AND c.cardId = u.cardId AND c.inputTokens + c.outputTokens = u.totalTokens) AS sessions FROM usage_rows u);
CREATE OR REPLACE VIEW usage_errors AS SELECT * FROM read_json('usage_errors.jsonl', format = 'newline_delimited', columns = {source: 'VARCHAR', path: 'VARCHAR', problem: 'VARCHAR'});

-- The two card groups of the cost views: `merged`, a card with a run that has mergeVerified, and `superseded`, a card with
-- superseded_by. A card in both groups is counted in each.
CREATE OR REPLACE VIEW cost_groups AS
SELECT DISTINCT cardId, 'merged' AS cards FROM card_runs WHERE mergeVerified
UNION ALL SELECT id, 'superseded' FROM cards WHERE superseded_by IS NOT NULL;

-- Requests, tokens by kind and list-price cost per group and stage.
CREATE OR REPLACE VIEW summary_cost_by_stage AS
SELECT g.cards, u.stage, count(*) AS requests, sum(u.inputTokens)::BIGINT AS inputTokens, sum(u.cacheReadTokens)::BIGINT AS cacheReadTokens,
  sum(u.cacheWriteTokens)::BIGINT AS cacheWriteTokens, sum(u.outputTokens)::BIGINT AS outputTokens, sum(u.totalTokens)::BIGINT AS totalTokens,
  sum(u.costUsd) AS cost_usd, count(*) FILTER (WHERE u.costUsd IS NULL) AS unpriced_requests
FROM usage u JOIN cost_groups g ON g.cardId = u.cardId WHERE NOT u.same_as_codex
GROUP BY g.cards, u.stage ORDER BY g.cards, u.stage;

-- Everything attributed to a card with superseded_by.
CREATE OR REPLACE VIEW summary_superseded_spend AS
SELECT count(DISTINCT u.cardId) AS cards, count(*) AS requests, sum(u.tokens)::BIGINT AS tokens, sum(u.costUsd) AS cost_usd, count(*) FILTER (WHERE u.costUsd IS NULL) AS unpriced_requests
FROM usage u JOIN cost_groups g ON g.cardId = u.cardId AND g.cards = 'superseded' WHERE NOT u.same_as_codex;

-- cacheReadTokens / (inputTokens + cacheReadTokens + cacheWriteTokens) per source and model, over rows that carry inputTokens.
-- Every share of this file is null, not NaN, when its denominator is 0.
CREATE OR REPLACE VIEW summary_cache_share AS
SELECT source, model, count(*) AS requests, sum(cacheReadTokens) / nullif(sum(inputTokens + coalesce(cacheReadTokens, 0) + coalesce(cacheWriteTokens, 0)), 0) AS cache_read_share
FROM usage WHERE inputTokens IS NOT NULL
GROUP BY source, model ORDER BY source, model;

-- How much of the input came from the cache, per source, model and stage. An observation is a rollout file of Codex with its last
-- totals, or a request row of Claude Code. The input is inputTokens + cacheReadTokens; Claude Code adds cacheWriteTokens, which
-- Codex holds in inputTokens. No sum holds a Codex file without a sessionId or with one that another file has (white space at
-- its ends removed as String.trim does), or a row with an absent, negative or contradicting count, output included, or without
-- input. Codex has no count of 1-hour writes. Neither share alone shows a saving.
CREATE OR REPLACE VIEW summary_cache_by_stage AS
WITH counted AS (
  SELECT *, regexp_replace(sessionId, '^[\s\v\pZ\x{FEFF}]+|[\s\v\pZ\x{FEFF}]+$', '', 'g') AS session, count(*) OVER (PARTITION BY source, session) AS files,
    inputTokens + cacheReadTokens + CASE source WHEN 'codex' THEN 0 ELSE cacheWriteTokens END AS total
  FROM usage WHERE source IN ('codex', 'claude-code')
), judged AS (
  SELECT *, coalesce(inputTokens >= 0 AND cacheReadTokens >= 0 AND outputTokens >= 0 AND total > 0 AND CASE source
    WHEN 'codex' THEN files = 1 AND session <> '' AND cacheWriteTokens BETWEEN 0 AND inputTokens
    ELSE cacheWrite1hTokens BETWEEN 0 AND cacheWriteTokens END, false) AS ok
  FROM counted
)
SELECT source, model, stage, CASE source WHEN 'codex' THEN 'rollout file' ELSE 'request row' END AS unit,
  count(*) AS observations, count(*) FILTER (WHERE ok) AS valid, count(*) FILTER (WHERE NOT ok) AS excluded, count(*) FILTER (WHERE ok AND cacheReadTokens > 0) AS rows_with_any_cache_read,
  sum(cacheReadTokens) FILTER (WHERE ok)::BIGINT AS cacheReadTokens, sum(total) FILTER (WHERE ok)::BIGINT AS totalInputTokens, sum(cacheWriteTokens) FILTER (WHERE ok)::BIGINT AS cacheWriteTokens,
  sum(costUsd) FILTER (WHERE ok) AS cost_usd, sum(cacheReadTokens) FILTER (WHERE ok) / sum(total) FILTER (WHERE ok) AS cached_input_share,
  count(*) FILTER (WHERE ok AND cacheReadTokens > 0) / nullif(count(*) FILTER (WHERE ok), 0) AS rows_with_any_cache_read_share
FROM judged GROUP BY source, model, stage ORDER BY source, model, stage;

-- The cost of a card family (card_family.last_card; a card the registry does not hold is its own family) is the sum over
-- its attributed rows. p50, p90 and max over the families with at least one priced row.
CREATE OR REPLACE VIEW summary_cost_per_card AS
WITH family AS (
  SELECT coalesce(f.last_card, u.cardId) AS family, sum(u.costUsd) AS cost
  FROM usage u LEFT JOIN card_family f ON f.id = u.cardId
  WHERE u.cardId IS NOT NULL AND NOT u.same_as_codex GROUP BY 1
)
SELECT count(*) AS families, count(cost) AS priced_families, quantile_cont(cost, 0.5) AS p50_usd, quantile_cont(cost, 0.9) AS p90_usd, max(cost) AS max_usd FROM family;

-- Over every usage row. `unattributed`: the rows with stage unattributed, with their share of all rows and of all tokens.
-- `unpriced`: the rows without costUsd, per model (key). `review_log_same_as_codex`: the reviewer-log rows with
-- same_as_codex, which the other four views leave out, and their tokens.
CREATE OR REPLACE VIEW summary_unattributed AS
SELECT * FROM (
  SELECT 'unattributed' AS measure, NULL::VARCHAR AS key, count(*) FILTER (WHERE stage = 'unattributed') AS requests, coalesce(sum(tokens) FILTER (WHERE stage = 'unattributed'), 0)::BIGINT AS tokens,
    count(*) FILTER (WHERE stage = 'unattributed') / nullif(count(*), 0) AS request_share, coalesce(sum(tokens) FILTER (WHERE stage = 'unattributed'), 0) / nullif(sum(tokens), 0) AS token_share
  FROM usage
  UNION ALL SELECT 'unpriced', model, count(*), sum(tokens)::BIGINT, NULL, NULL FROM usage WHERE costUsd IS NULL GROUP BY model
  UNION ALL SELECT 'review_log_same_as_codex', NULL, count(*), coalesce(sum(tokens), 0)::BIGINT, NULL, NULL FROM usage WHERE same_as_codex
) ORDER BY measure, key;

-- Rows, tokens by kind and list-price cost per source, model and stage, the unattributed rows included. `tokens` holds each
-- cacheWrite1hTokens token once, as a part of cacheWriteTokens. A sum is null when no row of the group carries the count.
CREATE OR REPLACE VIEW summary_usage_by_model_stage AS
SELECT source, model, stage, count(*) AS rows, sum(tokens)::BIGINT AS tokens, sum(inputTokens)::BIGINT AS inputTokens, sum(outputTokens)::BIGINT AS outputTokens,
  sum(cacheReadTokens)::BIGINT AS cacheReadTokens, sum(cacheWriteTokens)::BIGINT AS cacheWriteTokens, sum(cacheWrite1hTokens)::BIGINT AS cacheWrite1hTokens,
  sum(costUsd) AS cost_usd, count(*) FILTER (WHERE costUsd IS NULL) AS unpriced_rows
FROM usage WHERE NOT same_as_codex
GROUP BY source, model, stage ORDER BY source, model, stage;

-- Claude Code subagent requests (an agentId) per model and gap band. The gap is the seconds since the request before it of the same
-- sessionId, agentId and model, in timestamp order with its offset; requests at one instant each have the gap 0. `first`: no request before it. `unorderable`: no sessionId, or a
-- ts that is not a time ending in Z or an offset. cacheWrite1hTokens is a part of cacheWriteTokens. No id, time or path is output.
CREATE OR REPLACE VIEW summary_subagent_cache_gaps AS
WITH sub AS (
  SELECT *, CASE WHEN sessionId IS NOT NULL AND regexp_matches(ts, '\d\d:\d\d(:\d\d(\.\d+)?)?([Zz]|[+-]\d\d(:?\d\d)?)$') THEN try_cast(ts AS TIMESTAMPTZ) END AS instant
  FROM usage WHERE source = 'claude-code' AND agentId IS NOT NULL
), banded AS (
  SELECT *, CASE WHEN instant IS NULL THEN 'unorderable' WHEN gap IS NULL THEN 'first' WHEN gap < 300 THEN '<300' WHEN gap < 3600 THEN '300-<3600' ELSE '>=3600' END AS gap_band
  FROM (SELECT *, CASE WHEN count(*) OVER (PARTITION BY sessionId, agentId, model, instant) > 1 THEN 0 ELSE epoch(instant) - epoch(lag(instant) OVER (PARTITION BY sessionId, agentId, model ORDER BY instant)) END AS gap FROM sub)
)
SELECT model, gap_band, count(*) AS requests, sum(cacheReadTokens)::BIGINT AS cacheReadTokens, sum(cacheWriteTokens)::BIGINT AS cacheWriteTokens, sum(cacheWrite1hTokens)::BIGINT AS cacheWrite1hTokens
FROM banded GROUP BY model, gap_band ORDER BY model, list_position(['first', '<300', '300-<3600', '>=3600', 'unorderable'], gap_band);
