// Card T0-OUTCOME-WEEKLY: summary_review_by_week counts the card runs first reviewed in each week, over tables the test writes.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeTables, type Row } from '../../bench/outcome/ingest.ts';
import { cleanup, tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const temps: string[] = [];
after(() => temps.forEach((dir) => cleanup(dir)));

const duckdb = process.env['DUCKDB_BIN'] ?? (spawnSync('duckdb', ['--version'], { windowsHide: true }).status === 0 ? 'duckdb' : undefined);
const skip = duckdb === undefined ? 'no duckdb binary' : false;

/** A `review_decisions` row: formal, codex, no second pass, no decision number unless `rest` sets them. */
const entry = (goalId: string, cardId: string, outcome: string, requestedAt: string, rest: Row = {}): Row => ({
  goalId, cardId, stage: 'formal', outcome, mergeBlocking: null, reviewer: 'codex', requestedAt, candidateSha: null,
  secondPass: null, baseSync: null, stopReview: false, decision: null, round: null, cycle: null, angles: [], ...rest,
});
/** A `card_runs` row with its amendment and continuation counts. */
const cardRun = (goalId: string, cardId: string, amendments: number, continuations: number): Row => ({
  goalId, cardId, startedAt: '2026-11-01T00:00:00Z', state: 'BUILD', mergeVerified: false, prNumber: null, stopReason: null, stopDetail: null,
  substantiveDecisions: 0, substantiveBlocks: 0, updatedAt: '2026-11-01T00:00:00Z', amendments, continuations,
});

/** The rows of summary_review_by_week, in a DuckDB session with `timeZone` when given. */
function byWeek(decisions: Row[], runs: Row[] = [], timeZone?: string): Row[] {
  const out = tmpDir('aidlc-weekly-');
  temps.push(out);
  writeTables({ cards: [], card_runs: runs, review_decisions: decisions, findings: [], state_spans: [], attempts: [], ingest_errors: [] }, out);
  // Repair of R3 decision 2 (F2): writeTables sorts a tied block before its pass; the file is reversed so that only the view orders entries.
  const file = path.join(out, 'review_decisions.jsonl');
  writeFileSync(file, readFileSync(file, 'utf8').split('\n').filter(Boolean).reverse().map((line) => `${line}\n`).join(''));
  const sql = readFileSync(path.join(root, 'bench', 'outcome', 'views', '10-cards.sql'), 'utf8');
  const zone = timeZone === undefined ? '' : `SET TimeZone = '${timeZone}';\n`;
  const r = spawnSync(duckdb!, ['-json', '-bail'], { cwd: out, input: `${zone}${sql}\nSELECT * FROM summary_review_by_week;\n`, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() === '' ? [] : (JSON.parse(r.stdout) as Row[]);
}
const pick = (rows: Row[], ...columns: string[]): unknown[][] => rows.map((row) => columns.map((c) => row[c]));
const W = '2026-11-23';
const row = (week: string, reviewed_runs: number, first_pass_share: number, decisions_per_run: number, second_passes = 0, second_pass_blocks = 0, amended_runs = 0, continued_runs = 0): Row =>
  ({ week, reviewed_runs, first_pass_share, decisions_per_run, second_passes, second_pass_blocks, amended_runs, continued_runs });

test('T0-OUTCOME-WEEKLY acceptance 2a: two runs of one card in two goals are two reviewed runs, each with its own card_runs row [R2] [R3]', { skip }, () => {
  assert.deepEqual(byWeek([entry('g-1', 'T1-A', 'pass', '2026-11-24T00:00:00Z'), entry('g-2', 'T1-A', 'block', '2026-11-25T00:00:00Z')], [cardRun('g-1', 'T1-A', 1, 0), cardRun('g-2', 'T1-A', 0, 0)]), [row(W, 2, 0.5, 1, 0, 0, 1, 0)]);
});

test('T0-OUTCOME-WEEKLY acceptance 2b: a run with three entries and two amendments counts 1 amended run and 3 entries [R3]', { skip }, () => {
  const entries = [entry('g', 'T1-A', 'block', '2026-11-24T01:00:00Z'), entry('g', 'T1-A', 'block', '2026-11-24T02:00:00Z'), entry('g', 'T1-A', 'pass', '2026-11-24T03:00:00Z')];
  assert.deepEqual(byWeek(entries, [cardRun('g', 'T1-A', 2, 0)]), [row(W, 1, 0, 3, 0, 0, 1, 0)]);
});

test('T0-OUTCOME-WEEKLY acceptance 2c: a run whose only entry is a second pass is a reviewed run with that entry first [R2] [R3]', { skip }, () => {
  assert.deepEqual(byWeek([entry('g', 'T1-A', 'pass', '2026-11-24T00:00:00Z', { secondPass: true })]), [row(W, 1, 1, 1, 1, 0)]);
});

test('T0-OUTCOME-WEEKLY acceptance 2d: pending, no-verdict and quota-hold rows count nowhere, and a run with only such rows is in no row [R2]', { skip }, () => {
  const others = (goal: string, at: string): Row[] => ['pending', 'no-verdict', 'quota-hold'].map((o) => entry(goal, 'T1-A', o, at));
  assert.deepEqual(byWeek([...others('g-1', '2026-11-24T00:00:00Z'), entry('g-1', 'T1-A', 'pass', '2026-11-24T01:00:00Z'), ...others('g-2', '2026-12-01T00:00:00Z')]), [row(W, 1, 1, 1)]);
});

/** The entries of acceptance 2e: one run per timestamp. */
const edges = ['2026-11-29T23:59:59Z', '2026-11-30T00:00:00Z', '2026-12-31T12:00:00Z', '2027-01-01T12:00:00Z', '2026-11-30T09:00:00+13:00'].map((at, i) => entry('g', `T1-E${i}`, 'pass', at));
const edgeWeeks = [['2026-11-23', 2], ['2026-11-30', 1], ['2026-12-28', 2]];

test('T0-OUTCOME-WEEKLY acceptance 2e: the week is the Monday in UTC of the first entry, across a week, a year and an offset [R3]', { skip }, () => {
  assert.deepEqual(pick(byWeek(edges), 'week', 'reviewed_runs'), edgeWeeks);
});

test('T0-OUTCOME-WEEKLY acceptance 2f: a block in the week after the first entry counts in the first week, and the run is in no later row [R3]', { skip }, () => {
  assert.deepEqual(byWeek([entry('g', 'T1-A', 'pass', '2026-11-29T12:00:00Z'), entry('g', 'T1-A', 'block', '2026-11-30T12:00:00Z')]), [row(W, 1, 1, 2)]);
});

test('T0-OUTCOME-WEEKLY acceptance 2g: tables with no formal entry give no row [R2]', { skip }, () => {
  assert.deepEqual(byWeek([entry('g', 'T1-A', 'pass', '2026-11-24T00:00:00Z', { stage: 'pre', round: 1, cycle: 0 })], [cardRun('g', 'T1-A', 1, 1)]), []);
});

test('T0-OUTCOME-WEEKLY acceptance 2h: a blocked second pass, entries with secondPass false and a continued run give all eight columns of their row [R3]', { skip }, () => {
  const entries = [
    entry('g', 'T1-A', 'block', '2026-11-24T01:00:00Z', { decision: 1 }), entry('g', 'T1-A', 'block', '2026-11-24T02:00:00Z', { decision: 2, secondPass: true }),
    entry('g', 'T1-A', 'pass', '2026-11-24T03:00:00Z', { decision: 3 }), entry('g', 'T1-B', 'pass', '2026-11-25T00:00:00Z', { decision: 1, secondPass: false }),
    entry('g', 'T1-B', 'block', '2026-11-25T01:00:00Z', { decision: 2, secondPass: false }),
  ];
  assert.deepEqual(byWeek(entries, [cardRun('g', 'T1-A', 0, 1), cardRun('g', 'T1-B', 1, 0)]), [row(W, 2, 0.5, 2.5, 1, 1, 1, 1)]);
});

test('T0-OUTCOME-WEEKLY acceptance 2i: a row whose requestedAt is no timestamp is no entry [R2]', { skip }, () => {
  const entries = [entry('g-1', 'T1-A', 'pass', 'not a time'), entry('g-1', 'T1-A', 'block', '2026-11-24T00:00:00Z'), entry('g-2', 'T1-A', 'pass', '')];
  assert.deepEqual(byWeek(entries), [row(W, 1, 0, 1)]);
});

test('T0-OUTCOME-WEEKLY acceptance 2j: entries of one run are placed by requestedAt as a timestamp, then, when equal, by decision, absent last, then by outcome [R2]', { skip }, () => {
  const at = (day: string): string => `2026-${day}T00:00:00Z`;
  const entries = [
    entry('g', 'T1-NUM', 'block', at('11-24'), { decision: 2 }), entry('g', 'T1-NUM', 'pass', at('11-24'), { decision: 1 }),
    entry('g', 'T1-NULL', 'block', at('12-01')), entry('g', 'T1-NULL', 'pass', at('12-01'), { decision: 1 }),
    entry('g', 'T1-OUT', 'pass', at('12-08'), { decision: 1 }), entry('g', 'T1-OUT', 'block', at('12-08'), { decision: 1 }),
    // The pass is the earlier timestamp (2026-12-14T21:00Z) and the later string.
    entry('g', 'T1-TS', 'pass', '2026-12-15T10:00:00+13:00'), entry('g', 'T1-TS', 'block', '2026-12-15T00:00:00Z'),
  ];
  assert.deepEqual(pick(byWeek(entries), 'week', 'first_pass_share'), [[W, 1], ['2026-11-30', 1], ['2026-12-07', 0], ['2026-12-14', 1]]);
});

test('T0-OUTCOME-WEEKLY acceptance 2k: the cases of 2e give the same weeks in a session whose time zone is Pacific/Auckland [R3]', { skip }, () => {
  assert.deepEqual(pick(byWeek(edges, [], 'Pacific/Auckland'), 'week', 'reviewed_runs'), edgeWeeks);
});
