-- The spend of one usage-enabled snapshot by goal and card. Opt-in, loaded after views/10-cards.sql and views/20-cost.sql (README.md, Goal and card spend).
-- goal_card_costs has one row per (goalId, cardId) of a usage row or a run. Usage is summed before the join and the run keys
-- are distinct, so no join multiplies a cost. `rows`, `unpriced_rows` and `cost_usd` leave same_as_codex out.
-- ambiguous_rows: the rows, excluded ones included, of a card and token total that holds a reviewer log and a Codex row
-- and has more than one goal or a row without one, so the exclusion can take the log of another goal.
-- goal_card_sums holds the same rows with DECIMAL amounts: DOUBLE sums in two orders can differ by more than USD 0.000001.
CREATE OR REPLACE VIEW goal_card_sums AS
WITH keyed AS (SELECT *, CASE source WHEN 'review-log' THEN totalTokens WHEN 'codex' THEN inputTokens + outputTokens END AS match_tokens FROM usage),
ambiguous AS (
  SELECT cardId, match_tokens FROM keyed GROUP BY cardId, match_tokens
  HAVING count(DISTINCT source) = 2 AND (count(DISTINCT goalId) > 1 OR count(goalId) < count(*))
),
spend AS (
  SELECT u.goalId, u.cardId, count(*) FILTER (WHERE NOT u.same_as_codex) AS rows, count(*) FILTER (WHERE u.same_as_codex) AS excluded_rows,
    count(*) FILTER (WHERE NOT u.same_as_codex AND u.costUsd IS NULL) AS unpriced_rows, count(a.cardId) AS ambiguous_rows, sum(u.costUsd::DECIMAL(38, 12)) FILTER (WHERE NOT u.same_as_codex) AS cost_usd
  FROM keyed u LEFT JOIN ambiguous a ON a.cardId = u.cardId AND a.match_tokens = u.match_tokens GROUP BY u.goalId, u.cardId
),
runs AS (SELECT DISTINCT goalId, cardId FROM card_runs WHERE goalId IS NOT NULL AND cardId IS NOT NULL)
SELECT coalesce(s.goalId, r.goalId) AS goalId, coalesce(s.cardId, r.cardId) AS cardId,
  CASE WHEN r.cardId IS NOT NULL THEN if(s.rows > 0, 'matched', 'unobserved') WHEN s.goalId IS NULL OR s.cardId IS NULL THEN 'null-key' ELSE 'orphan' END AS kind,
  coalesce(s.rows, 0) AS rows, coalesce(s.excluded_rows, 0) AS excluded_rows, coalesce(s.unpriced_rows, 0) AS unpriced_rows, coalesce(s.ambiguous_rows, 0) AS ambiguous_rows, s.cost_usd
FROM spend s FULL OUTER JOIN runs r ON r.goalId = s.goalId AND r.cardId = s.cardId;
CREATE OR REPLACE VIEW goal_card_costs AS SELECT * REPLACE (cost_usd::DOUBLE AS cost_usd) FROM goal_card_sums;

-- Always one row. The totals come from `usage`, the parts from goal_card_sums; `reconciled` compares them within USD 0.000001.
CREATE OR REPLACE VIEW goal_card_coverage AS
WITH total AS (
  SELECT count(*) AS usage_rows, count(*) FILTER (WHERE same_as_codex) AS excluded_rows, count(*) FILTER (WHERE NOT same_as_codex) AS eligible_rows, sum(costUsd::DECIMAL(38, 12)) FILTER (WHERE NOT same_as_codex) AS cost_usd,
    (SELECT count(*) FROM usage_errors) AS usage_errors, (SELECT count(*) FROM ingest_errors) AS ingest_errors FROM usage
),
part AS (
  SELECT coalesce(sum(rows) FILTER (WHERE kind = 'matched'), 0)::BIGINT AS matched_rows, coalesce(sum(rows) FILTER (WHERE kind = 'null-key'), 0)::BIGINT AS null_key_rows, coalesce(sum(rows) FILTER (WHERE kind = 'orphan'), 0)::BIGINT AS orphan_rows,
    sum(cost_usd) FILTER (WHERE kind = 'matched') AS matched_usd, sum(cost_usd) FILTER (WHERE kind = 'null-key') AS null_key_usd, sum(cost_usd) FILTER (WHERE kind = 'orphan') AS orphan_usd,
    coalesce(sum(unpriced_rows), 0)::BIGINT AS unpriced_rows, coalesce(sum(ambiguous_rows), 0)::BIGINT AS ambiguous_rows, count(*) FILTER (WHERE kind = 'unobserved') AS unobserved_pairs
  FROM goal_card_sums
)
SELECT * REPLACE (cost_usd::DOUBLE AS cost_usd, matched_usd::DOUBLE AS matched_usd, null_key_usd::DOUBLE AS null_key_usd, orphan_usd::DOUBLE AS orphan_usd),
  matched_rows + null_key_rows + orphan_rows = eligible_rows AND abs(coalesce(matched_usd, 0) + coalesce(null_key_usd, 0) + coalesce(orphan_usd, 0) - coalesce(cost_usd, 0)) <= 0.000001 AS reconciled,
  reconciled AND usage_rows > 0 AND null_key_rows + orphan_rows + unpriced_rows + ambiguous_rows + unobserved_pairs + usage_errors + ingest_errors = 0 AS complete
FROM total, part;
