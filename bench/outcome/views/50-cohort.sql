-- Card T1-AMBITION-LIVE-MEASURES: the two tables that run.ts writes with --cohort as views over their JSONL files, then
-- summary_cohort_guards. run.ts runs this file only with --cohort, which it refuses with --no-usage, so the views of
-- 10-cards.sql and 20-cost.sql exist. Times are compared as timestamps, not as text.
CREATE OR REPLACE VIEW cohorts AS SELECT * FROM read_json('cohorts.jsonl', format = 'newline_delimited', columns = {'name': 'VARCHAR', 'from': 'VARCHAR', 'until': 'VARCHAR'});
CREATE OR REPLACE VIEW goals AS SELECT * FROM read_json('goals.jsonl', format = 'newline_delimited', columns = {goalId: 'VARCHAR', createdAt: 'VARCHAR', size: 'VARCHAR'});

-- A cohort holds the goals with from <= createdAt < until and the cards with a run of one of those goals.
CREATE OR REPLACE VIEW cohort_goals AS
SELECT c.name AS cohort, g.goalId FROM cohorts c JOIN goals g ON g.createdAt::TIMESTAMPTZ >= c."from"::TIMESTAMPTZ AND g.createdAt::TIMESTAMPTZ < c."until"::TIMESTAMPTZ;
CREATE OR REPLACE VIEW cohort_cards AS SELECT DISTINCT g.cohort, r.cardId FROM cohort_goals g JOIN card_runs r ON r.goalId = g.goalId;

-- One row per cohort, in name order. Review measures use only the review entries of the cohort's goals: a decided card has
-- a formal pass or block, and it passes when its first decision (as in summary_review_convergence: no second pass and no
-- base-sync entry, in the order requestedAt, decision with absent last, goalId, outcome) passes. Cost measures use the
-- usage rows of the cohort's cards without same_as_codex, as summary_superseded_spend and summary_cost_per_card do; a
-- family is card_family.last_card, or the card when the registry does not hold it. median_budget is over the cohort's
-- cards that carry a budget. Every share is null when its denominator is 0 or null.
-- cards_with_usage and cards_with_priced_usage count the cohort's cards with such a usage row, and with a priced one, per card.
CREATE OR REPLACE VIEW summary_cohort_guards AS
WITH entries AS (
  SELECT g.cohort, d.cardId, d.outcome, d.secondPass IS NOT TRUE AND d.baseSync IS NOT TRUE AS counted,
    row_number() OVER (PARTITION BY g.cohort, d.cardId, d.secondPass IS NOT TRUE AND d.baseSync IS NOT TRUE ORDER BY d.requestedAt::TIMESTAMPTZ, d.decision NULLS LAST, d.goalId, d.outcome) AS place
  FROM cohort_goals g JOIN review_decisions d ON d.goalId = g.goalId WHERE d.stage = 'formal' AND d.outcome IN ('pass', 'block')
),
review AS (SELECT cohort, count(DISTINCT cardId) AS decided, count(DISTINCT cardId) FILTER (WHERE counted AND place = 1 AND outcome = 'pass') AS passed FROM entries GROUP BY cohort),
family AS (
  SELECT c.cohort, coalesce(f.last_card, u.cardId) AS family, sum(u.costUsd) AS cost, sum(u.costUsd * (k.superseded_by IS NOT NULL)::INT) AS superseded, count(*) FILTER (WHERE u.costUsd IS NULL) AS unpriced
  FROM cohort_cards c JOIN usage u ON u.cardId = c.cardId LEFT JOIN cards k ON k.id = u.cardId LEFT JOIN card_family f ON f.id = u.cardId
  WHERE NOT u.same_as_codex GROUP BY 1, 2
),
cost AS (SELECT cohort, sum(cost) AS cost, sum(superseded) AS superseded, sum(unpriced) AS unpriced, count(*) AS families, count(cost) AS priced, quantile_cont(cost, 0.5) AS p50, quantile_cont(cost, 0.9) AS p90 FROM family GROUP BY cohort),
coverage AS (SELECT c.cohort, count(DISTINCT c.cardId) AS with_usage, count(DISTINCT c.cardId) FILTER (WHERE u.costUsd IS NOT NULL) AS with_priced FROM cohort_cards c JOIN usage u ON u.cardId = c.cardId WHERE NOT u.same_as_codex GROUP BY c.cohort),
budget AS (SELECT c.cohort, count(k.budget) AS budget_cards, median(k.budget) AS median_budget FROM cohort_cards c JOIN cards k ON k.id = c.cardId GROUP BY c.cohort)
SELECT c.name AS cohort, c."from", c."until",
  (SELECT count(*) FROM cohort_goals g WHERE g.cohort = c.name) AS goals, (SELECT count(*) FROM cohort_cards k WHERE k.cohort = c.name) AS cards,
  coalesce(v.with_usage, 0) AS cards_with_usage, coalesce(v.with_priced, 0) AS cards_with_priced_usage,
  coalesce(r.decided, 0) AS decided_cards, r.passed / nullif(r.decided, 0) AS first_decision_pass_share,
  s.cost AS cost_usd, s.superseded AS superseded_cost_usd, s.superseded / nullif(s.cost, 0) AS superseded_share, coalesce(s.unpriced, 0)::BIGINT AS unpriced_requests,
  coalesce(s.families, 0) AS families, coalesce(s.priced, 0) AS priced_families, s.p50 AS family_p50_usd, s.p90 AS family_p90_usd,
  coalesce(b.budget_cards, 0) AS budget_cards, b.median_budget
FROM cohorts c LEFT JOIN review r ON r.cohort = c.name LEFT JOIN cost s ON s.cohort = c.name LEFT JOIN coverage v ON v.cohort = c.name LEFT JOIN budget b ON b.cohort = c.name
ORDER BY c.name;

-- summary_cohort_input (card T0-COHORT-GOAL-ERRORS): the goal rows read and the ingest_errors rows of source cohort-goal,
-- over every cohort. A goal that could not be read has no createdAt, so no cohort holds it. The view names no path.
CREATE OR REPLACE VIEW summary_cohort_input AS
SELECT (SELECT count(*) FROM goals) AS goal_rows, count(*) AS read_errors,
  CASE WHEN count(*) > 0 THEN 'cohort membership is unknown for goal records that could not be read' END AS warning
FROM ingest_errors WHERE source = 'cohort-goal';
