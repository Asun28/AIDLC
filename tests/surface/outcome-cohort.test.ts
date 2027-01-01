// Card T1-AMBITION-LIVE-MEASURES: run.ts --cohort <name>=<from>..<until> writes cohorts.jsonl and goals.jsonl, and
// summary_cohort_guards gives the four guard measures for each cohort of goals by creation time.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { queryDuckdb } from '../../bench/outcome/duckdb.ts';
import { writeTables, type Row } from '../../bench/outcome/ingest.ts';
import { cleanup, makeGoal, tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const temps: string[] = [];
after(() => temps.forEach((dir) => cleanup(dir)));
const duckdb = process.env['DUCKDB_BIN'] ?? (spawnSync('duckdb', ['--version'], { windowsHide: true }).status === 0 ? 'duckdb' : undefined);
const skip = duckdb === undefined ? 'no duckdb binary' : false;
const temp = (): string => (temps.push(tmpDir('aidlc-cohort-')), temps.at(-1)!);
const put = (file: string, text: string): void => (mkdirSync(path.dirname(file), { recursive: true }), writeFileSync(file, text));
const jsonl = (rows: object[]): string => rows.map((row) => `${JSON.stringify(row)}\n`).join('');

// B is the time where `before` meets `during`; g-b is created 1 ms earlier, and its text sorts after B.
const B = '2026-01-10T00:00:00.001Z';
const cohorts = [{ name: 'during', from: B, until: '2026-02-01T00:00:00Z' }, { name: 'empty', from: '2025-01-01T00:00:00Z', until: '2025-02-01T00:00:00Z' }, { name: 'before', from: '2026-01-01T00:00:00Z', until: B }];
const goals = [{ goalId: 'g-b', createdAt: '2026-01-10T00:00:00Z', size: 'T0' }, { goalId: 'g-d', createdAt: B, size: 'T1' }];
const runs = [...['T1-FIRST', 'T1-LATER', 'T1-SP', 'T1-NONE', 'T1-SPLIT', 'T1-SPONLY', 'T1-BSONLY'].map((cardId) => ({ goalId: 'g-b', cardId })), ...['T1-SPLIT', 'T1-OLD', 'T1-NEW', 'T1-B2', 'T1-UNP'].map((cardId) => ({ goalId: 'g-d', cardId }))];
const rd = (cardId: string, goalId: string, outcome: string, day: number, rest: Row = {}): Row => ({ goalId, cardId, stage: 'formal', outcome, requestedAt: `2026-03-0${day}T00:00:00Z`, ...rest });
const reviews = [rd('T1-FIRST', 'g-b', 'pass', 1), rd('T1-FIRST', 'g-b', 'block', 1, { requestedAt: '2026-03-01T00:00:00.001Z' }), rd('T1-LATER', 'g-b', 'block', 1, { decision: 1 }), rd('T1-LATER', 'g-b', 'pass', 1), rd('T1-LATER', 'g-b', 'pass', 2), rd('T1-SP', 'g-b', 'block', 1, { secondPass: true }), rd('T1-SP', 'g-b', 'pass', 2), rd('T1-NONE', 'g-b', 'no-verdict', 1), rd('T1-NONE', 'g-b', 'pass', 1, { stage: 'pre' }),
  rd('T1-SPLIT', 'g-b', 'block', 1), rd('T1-SPLIT', 'g-d', 'pass', 2), rd('T1-SPONLY', 'g-b', 'pass', 1, { secondPass: true }), rd('T1-BSONLY', 'g-b', 'pass', 1, { baseSync: true })];
const cards = [{ id: 'T1-FIRST', budget: 999 }, { id: 'T1-OLD', superseded_by: 'T1-NEW', budget: 100 }, { id: 'T1-NEW', budget: 150 }, { id: 'T1-B2', budget: 120 }, { id: 'T1-UNP' }];
const use = (cardId: string, costUsd: number | null, rest: Row = {}): Row => ({ source: 'claude', cardId, costUsd, ...rest });
const usage = [use('T1-OLD', 2), use('T1-NEW', 4), use('T1-NEW', null), use('T1-NEW', 1, { source: 'codex', inputTokens: 10, outputTokens: 5 }), use('T1-NEW', null, { source: 'review-log', totalTokens: 15 }), use('T1-B2', 3), use('T1-UNP', null), use('T1-OUT', 50), use('T1-FIRST', 0)];

/** summary_cohort_guards over the fixture, the columns `names` of each row in row order. */
function guards(names: string[]): Row[] {
  const out = temp();
  writeTables({ cards, card_runs: runs, review_decisions: reviews, findings: [], state_spans: [], attempts: [], ingest_errors: [], usage, usage_errors: [] }, out);
  put(path.join(out, 'goals.jsonl'), jsonl(goals));
  put(path.join(out, 'cohorts.jsonl'), jsonl(cohorts));
  const sql = ['10-cards.sql', '20-cost.sql', '50-cohort.sql'].map((name) => readFileSync(path.join(root, 'bench', 'outcome', 'views', name), 'utf8')).join('\n');
  const r = spawnSync(duckdb!, ['-json', '-bail'], { cwd: out, input: `${sql}\nSELECT * FROM summary_cohort_guards;\n`, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  return (JSON.parse(r.stdout) as Row[]).map((row) => Object.fromEntries(names.map((name) => [name, row[name]])));
}
const rows = (names: string[], ...values: unknown[][]): Row[] => values.map((v) => Object.fromEntries(names.map((name, i) => [name, v[i]])));

test('T1-AMBITION-LIVE-MEASURES acceptance 1: a goal at the meeting time is in `during` only, one 1 ms earlier in `before` only, rows in name order [R5]', { skip }, () => {
  const names = ['cohort', 'from', 'until', 'goals', 'cards'];
  assert.deepEqual(guards(names), rows(names, ['before', '2026-01-01T00:00:00Z', B, 1, 7], ['during', B, '2026-02-01T00:00:00Z', 1, 5], ['empty', '2025-01-01T00:00:00Z', '2025-02-01T00:00:00Z', 0, 0]));
});

test('T1-AMBITION-LIVE-MEASURES acceptance 2: decided_cards and first_decision_pass_share from the review entries of each cohort\'s goals [R6]', { skip }, () => {
  const names = ['decided_cards', 'first_decision_pass_share'];
  assert.deepEqual(guards(names), rows(names, [6, 2 / 6], [1, 1], [0, null]));
});

test('T1-AMBITION-LIVE-MEASURES acceptance 3: cost_usd, superseded spend and unpriced requests over the usage rows of each cohort\'s cards [R7]', { skip }, () => {
  const names = ['cost_usd', 'superseded_cost_usd', 'superseded_share', 'unpriced_requests'];
  assert.deepEqual(guards(names), rows(names, [0, 0, null, 0], [10, 2, 0.2, 2], [null, null, null, 0]));
});

test('T1-AMBITION-LIVE-MEASURES acceptance 4: card families with their p50 and p90 cost, and the median budget, per cohort [R8] [R9]', { skip }, () => {
  const names = ['families', 'priced_families', 'family_p50_usd', 'family_p90_usd', 'budget_cards', 'median_budget'];
  assert.deepEqual(guards(names), rows(names, [1, 1, 0, 0, 1, 999], [3, 2, 5, 6.6, 3, 120], [0, 0, null, null, 0, null]));
});

/** A state directory with one goal, a file under goals that is not JSON and one card run, and a registry with that card. */
function runOutcome(args: string[], createdAt = '2026-06-01T00:00:00Z', nodeArgs: string[] = []): { status: number | null; stdout: string; stderr: string; out: string } {
  const dir = temp();
  const out = path.join(dir, 'out');
  put(path.join(dir, 'state', 'goals', 'g-a.json'), JSON.stringify(makeGoal('g-a', { createdAt })));
  put(path.join(dir, 'state', 'goals', 'bad.json'), 'not json');
  put(path.join(dir, 'state', 'cards', 'g-a', 'T1-A.json'), JSON.stringify({ goalId: 'g-a', cardId: 'T1-A', cardRevision: 0, goalGeneration: 0, state: 'BUILD', startedAt: '2026-06-01T00:00:00Z', deadline: '2026-07-01T00:00:00Z', updatedAt: '2026-06-01T00:00:00Z' }));
  put(path.join(dir, 'tasks', 'T1-A.md'), '---\nid: T1-A\ntitle: T1-A\nstatus: todo\nallow_paths:\n  - src/x.ts\ndod_command: npm test\n---\n\n# T1-A\n');
  for (const sub of ['claude', 'codex']) mkdirSync(path.join(dir, sub));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AIDLC_|GIT_)/i.test(k) && k.toUpperCase() !== 'NODE_OPTIONS'));
  const fixed = ['--state', path.join(dir, 'state'), '--cards', path.join(dir, 'tasks'), '--out', out, '--claude-dir', path.join(dir, 'claude'), '--codex-dir', path.join(dir, 'codex'), '--duckdb', duckdb ?? 'duckdb', '--no-github', '--no-history'];
  const r = spawnSync(process.execPath, [...nodeArgs, path.join(root, 'bench', 'outcome', 'run.ts'), ...fixed, ...args], { cwd: root, env, encoding: 'utf8', windowsHide: true });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, out };
}

const F = '2026-01-01T00:00:00Z';
const U = '2026-02-01T00:00:00Z';
const refused: Record<string, [string[], string]> = {
  'no range': [['--cohort', 'a'], 'a'], 'no until': [['--cohort', `a=${F}`], `a=${F}`], 'upper-case name': [['--cohort', `A=${F}..${U}`], `A=${F}..${U}`],
  'equal from and until': [['--cohort', `a=${F}..${F}`], `a=${F}..${F}`], 'from without a time': [['--cohort', `a=2026-01-01..${U}`], `a=2026-01-01..${U}`],
  'from 1 ms after until, text order the other way': [['--cohort', 'a=2026-01-01T00:00:00.001Z..2026-01-01T00:00:00Z'], 'a=2026-01-01T00:00:00.001Z..2026-01-01T00:00:00Z'],
  'capital before the name': [['--cohort', `Xa=${F}..${U}`], `Xa=${F}..${U}`], 'until without a time': [['--cohort', `a=${F}..2026-02-01`], `a=${F}..2026-02-01`], 'line feed after until': [['--cohort', `a=${F}..${U}\nx`], `a=${F}..${U}\nx`],
  'one name twice': [['--cohort', `a=${F}..${U}`, '--cohort', `a=${U}..2026-03-01T00:00:00Z`], `a=${U}..2026-03-01T00:00:00Z`], 'with --no-usage': [['--cohort', `a=${F}..${U}`, '--no-usage'], `a=${F}..${U}`],
};
for (const [name, [args, value]] of Object.entries(refused)) {
  test(`T1-AMBITION-LIVE-MEASURES acceptance 5: --cohort refused, ${name}: exit 1 before a table is written, naming the value [R1] [R2]`, () => {
    const r = runOutcome(args);
    assert.deepEqual([r.status, existsSync(r.out), r.stderr.includes(`--cohort ${value}`)], [1, false, true], r.stderr);
  });
}

test('T1-AMBITION-LIVE-MEASURES acceptance 6: a run with --cohort writes both tables and prints the view; a run without writes neither [R3] [R4]', { skip }, () => {
  const withCohort = runOutcome(['--cohort', `all=${F}..2027-01-01T00:00:00Z`, '--cohort', 'feb=2026-02-30T00:00:00Z..2026-12-31T24:00:00Z']);
  assert.equal(withCohort.status, 0, withCohort.stderr);
  assert.deepEqual(readFileSync(path.join(withCohort.out, 'cohorts.jsonl'), 'utf8'), jsonl([{ name: 'all', from: F, until: '2027-01-01T00:00:00Z' }, { name: 'feb', from: '2026-03-02T00:00:00.000Z', until: '2027-01-01T00:00:00.000Z' }]));
  assert.deepEqual(readFileSync(path.join(withCohort.out, 'goals.jsonl'), 'utf8'), jsonl([{ goalId: 'g-a', createdAt: '2026-06-01T00:00:00Z', size: 'T1' }]));
  const view = withCohort.stdout.split('\n').filter(Boolean).map((line) => JSON.parse(line) as { view: string; rows: Row[] }).find((v) => v.view === 'summary_cohort_guards');
  assert.deepEqual(view?.rows.map((row) => [row['cohort'], row['goals'], row['cards']]), [['all', 1, 1], ['feb', 1, 1]]);
  const bare = runOutcome(['--cohort', `all=${F}..${U}`, '--state', temp()]); // an empty state directory: goals.jsonl is written empty (a view of 10-cards.sql may then fail)
  assert.deepEqual([bare.stderr.includes(', goals 0;'), readFileSync(path.join(bare.out, 'goals.jsonl'), 'utf8')], [true, ''], bare.stderr);
  const without = runOutcome([]);
  assert.deepEqual([without.status, existsSync(path.join(without.out, 'cohorts.jsonl')), existsSync(path.join(without.out, 'goals.jsonl')), without.stdout.includes('summary_cohort_guards')], [0, false, false, false], without.stderr);
});

test('T0-OUTCOME-COHORT-CREATED-AT acceptance 1: a goal createdAt that Date reads on another day is written as that instant and counted; one Date cannot read is written as given [R1] [R2]', { skip }, () => {
  const all = ['--cohort', `all=${F}..2028-01-01T00:00:00Z`];
  const written = (r: { out: string }): unknown => JSON.parse(readFileSync(path.join(r.out, 'goals.jsonl'), 'utf8'))['createdAt'];
  const view = (r: { stdout: string }): unknown => r.stdout.split('\n').filter(Boolean).map((line) => JSON.parse(line) as { view: string; rows: Row[] }).find((v) => v.view === 'summary_cohort_guards')?.rows[0]?.['goals'];
  for (const [given, instant] of [['2026-02-30T00:00:00Z', '2026-03-02T00:00:00.000Z'], ['2026-12-31T24:00:00Z', '2027-01-01T00:00:00.000Z'], ['2026-06-01T24:00:00Z', '2026-06-02T00:00:00.000Z']]) {
    const r = runOutcome(all, given);
    assert.deepEqual([r.status, written(r), view(r)], [0, instant, 1], r.stderr);
  }
  const unread = runOutcome(all, '2026-02-32T00:00:00Z');
  assert.deepEqual([unread.status, written(unread), unread.stderr.includes('2026-02-32T00:00:00Z')], [1, '2026-02-32T00:00:00Z', true], unread.stderr);
});

test('T0-COHORT-USAGE-COVERAGE acceptance 1: cards_with_usage and cards_with_priced_usage count the cohort cards with a usage row and with a priced one, before families collapse [R1] [R2]', { skip }, () => {
  const names = ['cohort', 'cards', 'cards_with_usage', 'cards_with_priced_usage'];
  assert.deepEqual(guards(names), rows(names, ['before', 7, 1, 1], ['during', 5, 4, 3], ['empty', 0, 0, 0]));
});

/** A state directory with the card run of g-a and, under goals, each entry of `goals`: its text, or a directory for null; no goals directory when `goals` is undefined. */
function stateWith(goals: Record<string, string | null> | undefined): string {
  const state = path.join(temp(), 'state');
  put(path.join(state, 'cards', 'g-a', 'T1-A.json'), JSON.stringify({ goalId: 'g-a', cardId: 'T1-A', cardRevision: 0, goalGeneration: 0, state: 'BUILD', startedAt: '2026-06-01T00:00:00Z', deadline: '2026-07-01T00:00:00Z', updatedAt: '2026-06-01T00:00:00Z' }));
  if (goals) mkdirSync(path.join(state, 'goals'));
  for (const [name, text] of Object.entries(goals ?? {})) text === null ? mkdirSync(path.join(state, 'goals', name)) : put(path.join(state, 'goals', name), text);
  return state;
}
/** The exit status, the rows of summary_cohort_input, [goals, cards] of the first summary_cohort_guards row, and the cohort-goal rows of ingest_errors as [path under the state directory, line, problem]. */
function inputOf(state: string, args = ['--cohort', `all=${F}..2027-01-01T00:00:00Z`]): unknown[] {
  const r = runOutcome([...args, '--state', state]);
  const views = r.stdout.split('\n').filter(Boolean).map((line) => JSON.parse(line) as { view: string; rows: Row[] });
  const errors = readFileSync(path.join(r.out, 'ingest_errors.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as Row).filter((e) => e['source'] === 'cohort-goal');
  const all = views.find((v) => v.view === 'summary_cohort_guards')?.rows[0];
  return [r.status, views.find((v) => v.view === 'summary_cohort_input')?.rows, all && [all['goals'], all['cards']], errors.map((e) => [path.relative(state, String(e['path'])).split(path.sep).join('/'), e['line'], e['problem']])];
}
const GOAL_A = JSON.stringify(makeGoal('g-a', { createdAt: '2026-06-01T00:00:00Z' }));
const WARNING = 'cohort membership is unknown for goal records that could not be read';

test('T0-COHORT-GOAL-ERRORS acceptance 1: a goal file that is not JSON, not a Goal or not readable is one cohort-goal row and a read error in summary_cohort_input [R1] [R2] [R3] [R5] [R6] [R7]', { skip }, () => {
  for (const [name, text, problem] of [['not JSON', '{"id": ', 'MALFORMED_JSON'], ['not a Goal', JSON.stringify({ id: 'g-b' }), 'SCHEMA_VIOLATION'], ['a directory', null, 'READ_FAILED']] as const) {
    assert.deepEqual(inputOf(stateWith({ 'g-a.json': GOAL_A, 'g-b.json': text })), [0, [{ goal_rows: 1, read_errors: 1, warning: WARNING }], [1, 1], [['goals/g-b.json', null, problem]]], name);
  }
});

test('T0-COHORT-GOAL-ERRORS acceptance 2: an absent or unlistable goals directory is one cohort-goal row, an empty one none, and lock and temporary files are not read [R1] [R4] [R5] [R6] [R7]', { skip }, () => {
  assert.deepEqual(inputOf(stateWith(undefined)), [0, [{ goal_rows: 0, read_errors: 1, warning: WARNING }], [0, 0], [['goals', null, 'missing directory']]], 'absent');
  assert.deepEqual(inputOf(stateWith({})), [0, [{ goal_rows: 0, read_errors: 0, warning: null }], [0, 0], []], 'empty');
  const clean = { 'g-a.json': GOAL_A, 'g-a.json.lock': 'pid 1', 'g-a.json.tmp-123-0123abcd': '{', 'intake.lock': 'pid 1' };
  assert.deepEqual(inputOf(stateWith(clean)), [0, [{ goal_rows: 1, read_errors: 0, warning: null }], [1, 1], []], 'lock and temporary files');
  assert.deepEqual(inputOf(stateWith(clean), ['--cohort', `jan=${F}..${U}`]), [0, [{ goal_rows: 1, read_errors: 0, warning: null }], [0, 0], []], 'the goal in no cohort');
  const file = stateWith(undefined);
  put(path.join(file, 'goals'), 'not a directory');
  assert.deepEqual(inputOf(file), [0, [{ goal_rows: 0, read_errors: 1, warning: WARNING }], [0, 0], [['goals', null, 'READ_FAILED']]], 'goals is a file');
});

test('T0-COHORT-GOAL-ERRORS acceptance 3: without --cohort no goal file is read, no cohort-goal row is written and no cohort view is printed [R8]', { skip }, () => {
  const r = runOutcome(['--state', stateWith({ 'g-a.json': GOAL_A, 'g-b.json': '{' })]);
  const errors = readFileSync(path.join(r.out, 'ingest_errors.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as Row).filter((e) => e['source'] === 'cohort-goal');
  assert.deepEqual([r.status, r.stdout.includes('summary_cohort_input'), r.stdout.includes('summary_cohort_guards'), errors], [0, false, false, []], r.stderr);
});

import { symlinkSync } from 'node:fs';
test('T0-COHORT-GOAL-ERRORS acceptance 2: a goals path that exists and cannot be read, a link to itself, is one READ_FAILED row, not a missing directory [R4]', { skip }, () => {
  const state = stateWith(undefined);
  symlinkSync(path.join(state, 'goals'), path.join(state, 'goals'), 'junction');
  assert.deepEqual(inputOf(state), [0, [{ goal_rows: 0, read_errors: 1, warning: WARNING }], [0, 0], [['goals', null, 'READ_FAILED']]]);
});

/** The rows of `select` in the table directory `out`, after the SQL files `files` of bench/outcome in one DuckDB connection. */
function goalCard(out: string, select: string, files = ['views/10-cards.sql', 'views/20-cost.sql', 'goal-card.sql']): Row[] {
  return queryDuckdb(duckdb!, out, [...files.map((name) => readFileSync(path.join(root, 'bench', 'outcome', name), 'utf8')), select].join('\n'), select);
}
/** A table directory with the runs, given as [goalId, cardId], the usage rows and the error rows. */
function snapshot(runKeys: (string | null)[][], usageRows: Row[], errors: { usage_errors?: Row[]; ingest_errors?: Row[] } = {}): string {
  const out = temp();
  writeTables({ cards: [], card_runs: runKeys.map(([goalId, cardId]) => ({ goalId, cardId })), review_decisions: [], findings: [], state_spans: [], attempts: [], ingest_errors: [], usage: usageRows, usage_errors: [], ...errors }, out);
  return out;
}
const spent = (goalId: string | null, cardId: string | null, costUsd: number | null, rest: Row = {}): Row => ({ source: 'claude-code', goalId, cardId, costUsd, ...rest });
const codex = (goalId: string | null, cardId: string, tokens = 15): Row => spent(goalId, cardId, 1, { source: 'codex', inputTokens: tokens - 5, outputTokens: 5 });
/** A reviewer log of 15 tokens; its cost, which a real log never has, shows a sum that does not leave the log out. */
const log = (goalId: string | null, cardId: string): Row => spent(goalId, cardId, 100, { source: 'review-log', totalTokens: 15 });

test('duplicate runs cannot multiply the shared card', { skip }, () => {
  const out = snapshot([['A', 'C'], ['A', 'C'], ['B', 'C'], ['B', 'C']], [spent('A', 'C', 2), spent('B', 'C', 5), spent(null, null, 3)]);
  assert.deepEqual(goalCard(out, 'SELECT goalId, cardId, kind, cost_usd FROM goal_card_costs ORDER BY cost_usd;'), rows(['goalId', 'cardId', 'kind', 'cost_usd'], ['A', 'C', 'matched', 2], [null, null, 'null-key', 3], ['B', 'C', 'matched', 5]));
  assert.deepEqual(goalCard(out, 'SELECT cost_usd, reconciled FROM goal_card_coverage;'), [{ cost_usd: 10, reconciled: true }]);
});

test('outer join preserves orphan and unobserved pairs', { skip }, () => {
  const out = snapshot([['A', 'FREE'], ['A', 'NULLS'], ['A', 'NONE'], ['A', null], [null, 'C']], [spent('A', 'FREE', 0), spent('A', 'NULLS', null), spent('A', 'NULLS', null), spent('A', null, 0.2), spent('Z', 'C', 0.1), spent(null, 'C', 0.3)]);
  const names = ['goalId', 'cardId', 'kind', 'rows', 'unpriced_rows', 'cost_usd'];
  assert.deepEqual(goalCard(out, `SELECT ${names.join(', ')} FROM goal_card_costs ORDER BY goalId NULLS LAST, cardId NULLS LAST;`), rows(names,
    ['A', 'FREE', 'matched', 1, 0, 0], ['A', 'NONE', 'unobserved', 0, 0, null], ['A', 'NULLS', 'matched', 2, 2, null], ['A', null, 'null-key', 1, 0, 0.2], ['Z', 'C', 'orphan', 1, 0, 0.1], [null, 'C', 'null-key', 1, 0, 0.3]));
  const totals = ['eligible_rows', 'matched_rows', 'null_key_rows', 'orphan_rows', 'matched_usd', 'null_key_usd', 'orphan_usd', 'reconciled'];
  assert.deepEqual(goalCard(out, `SELECT ${totals.join(', ')} FROM goal_card_coverage;`), rows(totals, [6, 3, 2, 1, 0, 0.5, 0.1, true]));
  // As DOUBLE, the 2000 amounts summed over all rows and card by card differ by more than USD 0.000001.
  const ids = Array.from({ length: 2000 }, (_, i) => `C${i % 20}`);
  const many = snapshot(ids.map((id) => ['A', id]), ids.map((id) => spent('A', id, 1000000.1)));
  assert.deepEqual(goalCard(many, 'SELECT min(c.cost_usd) AS low, max(c.cost_usd) AS high, any_value(t.cost_usd) AS total, bool_and(t.complete) AS complete FROM goal_card_costs c, goal_card_coverage t;'), [{ low: 100000010, high: 100000010, total: 2000000200, complete: true }]);
});

test('coverage survives empty detail and ambiguous log exclusion', { skip }, () => {
  const gaps = ['null_key_rows', 'orphan_rows', 'unpriced_rows', 'ambiguous_rows', 'unobserved_pairs', 'usage_errors', 'ingest_errors'];
  const coverage = (...given: Parameters<typeof snapshot>): Row => goalCard(snapshot(...given), `SELECT complete, ${gaps.join(', ')} FROM goal_card_coverage;`)[0]!;
  const gap = (found: Row): Row => ({ complete: false, ...Object.fromEntries(gaps.map((name) => [name, 0])), ...found });
  const runKeys = [['A', 'C'], ['B', 'C'], ['B', 'D']];
  const clean = [codex('A', 'C'), log('A', 'C'), codex('B', 'D'), { ...log('B', 'D'), costUsd: null }, codex('A', 'C', 30), codex('B', 'C', 30), spent('B', 'C', 1, { inputTokens: 10, outputTokens: 5 })];
  assert.deepEqual(coverage(runKeys, clean), gap({ complete: true }), 'clean: one token total on two cards, and one card in two goals with no log of the shared total');
  assert.deepEqual(coverage([...runKeys, ['A', 'D']], clean.with(3, log('A', 'D'))), gap({ ambiguous_rows: 2, unobserved_pairs: 1 }), 'log of another goal, the only row of its run');
  assert.deepEqual(coverage(runKeys, clean.with(1, log(null, 'C'))), gap({ ambiguous_rows: 2 }), 'log without an owner');
  assert.deepEqual(coverage(runKeys, [...clean, spent('A', 'C', null)]), gap({ unpriced_rows: 1 }), 'unpriced');
  assert.deepEqual(coverage([...runKeys, ['A', 'D']], clean), gap({ unobserved_pairs: 1 }), 'unobserved');
  assert.deepEqual(coverage(runKeys, [...clean, spent(null, 'C', 1)]), gap({ null_key_rows: 1 }), 'null key');
  assert.deepEqual(coverage(runKeys, [...clean, spent('Z', 'C', 1)]), gap({ orphan_rows: 1 }), 'orphan');
  assert.deepEqual(coverage([], [], { usage_errors: [{ source: 'codex' }], ingest_errors: [{ source: 'card' }] }), gap({ usage_errors: 1, ingest_errors: 1 }), 'errors, no detail');
  for (const table of ['usage_errors', 'ingest_errors']) assert.deepEqual(coverage(runKeys, clean, { [table]: [{ source: 'x' }] }), gap({ [table]: 1 }), table);
  assert.deepEqual(coverage([], []), gap({}), 'empty');
});

test('the opt-in query reconciles one DuckDB snapshot', { skip }, () => {
  const out = snapshot([['A', 'C'], ['B', 'C']], [codex('A', 'C'), log('A', 'C'), log('B', 'C')]);
  const names = ['usage_rows', 'excluded_rows', 'eligible_rows', 'cost_usd', 'reconciled'];
  assert.deepEqual(goalCard(out, `SELECT ${names.join(', ')} FROM goal_card_coverage;`), rows(names, [3, 1, 2, 101, true]));
  const pair = ['goalId', 'rows', 'excluded_rows', 'ambiguous_rows', 'cost_usd'];
  assert.deepEqual(goalCard(out, `SELECT ${pair.join(', ')} FROM goal_card_costs ORDER BY goalId;`), rows(pair, ['A', 1, 1, 2, 1], ['B', 1, 0, 1, 100]));
  const legacy = "SELECT view_name, sql FROM duckdb_views() WHERE NOT internal AND NOT starts_with(view_name, 'goal_card_') ORDER BY view_name;";
  assert.deepEqual(goalCard(out, legacy), goalCard(out, legacy, ['views/10-cards.sql', 'views/20-cost.sql']));
  // run.ts prints summary_ views only, so its SQL is read where it starts DuckDB: a preload copies each input to `sent`, then calls the real spawnSync.
  const sent = path.join(temp(), 'sent.sql');
  const preload = path.join(temp(), 'preload.mjs');
  put(preload, `import cp from 'node:child_process'; import { appendFileSync } from 'node:fs'; import { syncBuiltinESMExports } from 'node:module';
    const real = cp.spawnSync; cp.spawnSync = (bin, args, options) => (appendFileSync(${JSON.stringify(sent)}, String(options?.input ?? '')), real(bin, args, options)); syncBuiltinESMExports();`);
  const run = runOutcome([], undefined, ['--import', pathToFileURL(preload).href]);
  assert.equal(run.status, 0, run.stderr);
  const sql = readFileSync(sent, 'utf8');
  assert.deepEqual([sql.includes('VIEW summary_cost_by_stage'), /goal.card/i.test(sql)], [true, false], 'the SQL of run.ts holds the cost views and not goal-card.sql');
  assert.deepEqual(goalCard(run.out, 'SELECT usage_rows, unobserved_pairs, cost_usd, complete FROM goal_card_coverage;'), [{ usage_rows: 0, unobserved_pairs: 1, cost_usd: null, complete: false }]);
});
