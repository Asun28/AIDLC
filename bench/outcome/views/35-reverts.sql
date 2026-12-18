-- Card T0-REVERT-RATE-14D: the 14-day revert rate by UTC merge week. revert_window.jsonl is the one row that run.ts writes
-- with the GitHub tables: cutoff, the ranAt of the run, and base, the configured base. Not run with --no-github.
CREATE OR REPLACE VIEW revert_window AS SELECT * FROM read_json('revert_window.jsonl', format = 'newline_delimited', columns = {cutoff: 'VARCHAR', base: 'VARCHAR'});

-- Each pull request into base that card_merge names, once. mature: its 336 h window closed at or before the cutoff;
-- unknown: no merge commit sha; reverted: a reverts row names its merge commit 0 to 336 h after mergedAt. reads_complete:
-- github_errors has no row of the pull request read or of the revert log read (git rev-parse, git log --first-parent).
CREATE OR REPLACE VIEW summary_reverts_14d AS
WITH pr AS (
  SELECT DISTINCT m.number, m.mergedAt::TIMESTAMPTZ AS merged, m.mergeCommitSha IS NULL AS unknown,
    m.mergedAt::TIMESTAMPTZ + INTERVAL 336 HOUR <= w.cutoff::TIMESTAMPTZ AS mature,
    EXISTS (SELECT 1 FROM reverts v WHERE v.revertedSha = m.mergeCommitSha AND v.date::TIMESTAMPTZ BETWEEN m.mergedAt::TIMESTAMPTZ AND m.mergedAt::TIMESTAMPTZ + INTERVAL 336 HOUR) AS reverted
  FROM card_merge m JOIN prs p ON p.number = m.number JOIN revert_window w ON p.baseRef = w.base
), complete AS (
  SELECT NOT EXISTS (SELECT 1 FROM github_errors e WHERE e.command = 'gh api' OR (starts_with(e.command, 'gh api ') AND contains(e.command, '/pulls?'))
    OR starts_with(e.command, 'git rev-parse ') OR (starts_with(e.command, 'git log ') AND contains(e.command, ' --first-parent '))) AS ok
)
SELECT strftime(date_trunc('week', timezone('UTC', merged)), '%Y-%m-%d') AS week,
  count(*) FILTER (WHERE mature) AS mature_prs, count(*) FILTER (WHERE NOT mature) AS pending_prs,
  count(*) FILTER (WHERE mature AND unknown) AS unknown_prs, count(*) FILTER (WHERE mature AND reverted) AS reverted_prs,
  any_value(c.ok) AS reads_complete, CASE WHEN any_value(c.ok) THEN reverted_prs / nullif(mature_prs - unknown_prs, 0) END AS revert_rate
FROM pr CROSS JOIN complete c GROUP BY week ORDER BY week;
