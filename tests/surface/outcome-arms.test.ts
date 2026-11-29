// Card T1-ARMS-REPORT-2: bench/outcome/arms.ts assembles bench/outcome/arms.json from the saved reports of the arms run, with the
// cases of the run and the spend of each batch and no account balance, and docs/reliability/arms.md reports it against the owner's
// keep rules. Of the repository's files this test opens only arms.json, deepseek-r2.json and arms.md.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { armsMeasures, assembleArms, BATCH0, keepVerdicts, missTriples, r2RunOrder, spendMeasures, type CaseResult, type Measures, type Report, type RunCase, type Spend } from '../../bench/outcome/arms.ts';
import { cleanup, tmpDir } from '../infra/helpers.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const ARMS = path.join(ROOT, 'bench', 'outcome', 'arms.json');
const PRE = path.join(ROOT, 'bench', 'outcome', 'deepseek-r2.json');
const DOC = path.join(ROOT, 'docs', 'reliability', 'arms.md');
interface Arms { commit: string; policyHash: string; baseline: { file: string; recall: number; misses: string[] }; rules: Record<string, number>; inputs: Record<string, string>; cases: RunCase[]; reports: Record<string, Report>; spend: Spend; measures: Measures; keep: Record<string, string> }
const arms = (): Arms => JSON.parse(readFileSync(ARMS, 'utf8')) as Arms;
const lines = (text: string): string[] => text.split('\n').map((line) => line.replace(/\r$/, ''));
const keyOf = (c: RunCase): string => `${c.candidate} ${c.base} ${c.card}`;
const dirs: string[] = [];
after(() => { for (const dir of dirs) cleanup(dir); });

// ---- fixture run ----
type C = Record<string, unknown>;
const key = (t: string): string => `c${t} b${t} specs/tasks/${t}.md`;
const runCase = (id: string, kind: 'bug' | 'clean', t: string): RunCase => ({ id, kind, candidate: `c${t}`, base: `b${t}`, card: `specs/tasks/${t}.md` });
const FX_CASES: RunCase[] = [runCase('a1', 'bug', 'A'), runCase('a2', 'bug', 'A'), runCase('b1', 'bug', 'B'), runCase('b2', 'bug', 'B'), runCase('c1', 'bug', 'C'), runCase('k1', 'clean', 'K1'), runCase('k2', 'clean', 'K2')];
const FX_BATCH0 = key('B');
/** A case file as the bench keeps it: the three fields assemble reads, and others it does not. */
const caseFileText = (t: string): string => JSON.stringify({ kind: 'not read', id: 'not read', candidate: `c${t}`, base: `b${t}`, card: { id: t, path: `specs/tasks/${t}.md` }, confirmed: false, note: 'not read' });
const fxCaseFiles = (): Record<string, string> => Object.fromEntries(FX_CASES.map((c) => [`${c.kind}:${c.id}`, caseFileText(c.card.slice('specs/tasks/'.length, -'.md'.length))]));
const fxReplay = (): C => ({ run: { cases: [{ id: 'a1', outcome: 'miss' }, { id: 'a2', outcome: 'hit' }, { id: 'b1', outcome: 'hit' }, { id: 'b2', outcome: 'hit' }, { id: 'c1', outcome: 'miss' }], totals: { recall: 0.6 } }, trials: 'not read' });
const REASON = '[P1] 9 error handling @ f.ts:1: a defect';
/** A fresh object on every call: a row of acceptance 2 changes the fixture it gets and no other. */
const matched = (): C => ({ reason: REASON, file: 'f.ts', line: 1, severity: 'P1' });
/** A case result with the fields the bench always writes. */
const full = (c: C): C => ({ confirmed: true, runStatus: 'success', cited: c['matched'] ? [REASON] : [], verdictRef: 'v.json', logRef: 'l.log', ...c });
const report = (stage: string, options: C, cases: C[]): C => { const cs = cases.map(full); return { stage, reviewer: stage === 'pre' ? 'ds' : 'x', rules: 'newest', options, policyHash: 'h', leftCheckouts: [], cases: cs, totals: { hits: 0 }, trialResults: [{ cases: cs }], summary: { text: 'not read' }, roundTotals: [0] }; };
const r = (outcome: string, durationMs: number, cited = 0): C => ({ outcome, durationMs, cited });
const preOptions = (): C => ({ rounds: 1, order: 'verdict-first', preCommand: ['ds', '--x'] });
const orderOptions = (): C => ({ rounds: 1, order: 'analysis-first', preCommand: null });
const pre = (ids: string[], kind: string, outcome: string): C => report('pre', preOptions(), ids.map((id) => ({ id, kind, outcome, durationMs: 5 })));
// Balances, cap and floor of the fixture are figures that stand nowhere else in it.
const BALANCES = ['7310.55', '7309.95', '7308.95', '7307.95', '7307.45', '6111.11', '5222.22'];
function fixtureFiles(): Record<string, C> {
  return {
    'rounds-miss.json': report('formal', { rounds: 3 }, [
      { id: 'a1', kind: 'bug', outcome: 'hit', durationMs: 30, matched: matched(), rounds: [r('miss', 10, 1), r('hit', 20, 1)] },
      { id: 'a2', kind: 'bug', outcome: 'miss', durationMs: 30, rounds: [r('miss', 10, 1), r('miss', 20, 1)] },
      { id: 'c1', kind: 'bug', outcome: 'miss', durationMs: 7, rounds: [r('miss', 7, 0)] },
    ]),
    'rounds-clean.json': report('formal', { rounds: 3 }, [
      { id: 'k1', kind: 'clean', outcome: 'false-block', durationMs: 10, rounds: [r('false-block', 10, 1)] },
      { id: 'k2', kind: 'clean', outcome: 'pass', durationMs: 4, rounds: [r('pass', 4, 0)] },
    ]),
    'order-miss.json': report('formal', orderOptions(), [{ id: 'a1', kind: 'bug', outcome: 'hit', durationMs: 9, matched: matched() }, { id: 'a2', kind: 'bug', outcome: 'miss', durationMs: 9 }, { id: 'c1', kind: 'bug', outcome: 'miss', durationMs: 9 }]),
    'order-clean.json': report('formal', orderOptions(), [{ id: 'k1', kind: 'clean', outcome: 'pass', durationMs: 9 }, { id: 'k2', kind: 'clean', outcome: 'pass', durationMs: 9 }]),
    // The run order of the fixture: the batch-0 triple B, the clean triples K2 and K1, the bug triples C and A.
    'r2-batch-0.json': pre(['b1', 'b2'], 'bug', 'miss'),
    'r2-c01.json': pre(['k2'], 'clean', 'pass'),
    'r2-c02.json': pre(['k1'], 'clean', 'pass'),
    'deepseek-r2.json': { command: ['ds', '--x'], reviewer: 'ds', timeoutMs: 1 },
    'spend.json': {
      currency: 'CNY', capCny: 6111.11,
      batches: [{ report: 'r2-batch-0.json', triples: 1, exit: 0, before: 7310.55, after: 7309.95, spentCny: 99 }],
      probe: {
        floorCny: 5222.22, baseline: { cny: 7309.95, at: '2026-11-16T00:00:00.000Z', settled: true },
        reviews: [{ name: 'r2-c01', balanceAfter: { cny: 7308.95, at: '2026-11-16T01:00:00.000Z', settled: true } }, { name: 'r2-c02', balanceAfter: { cny: 7307.95, at: '2026-11-16T02:00:00.000Z', settled: false } }],
        final: { cny: 7307.45, at: '2026-11-16T03:00:00.000Z', settled: true }, stop: 'floor: balance 7307.45 CNY less the reviews in flight would pass 5222.22 CNY',
      },
      totals: { startCny: 7310.55, finalSettledCny: 7307.45, spentCny: 99 },
    },
  };
}
type Files = Record<string, C | string | undefined>;
interface Setup { files: Files; caseFiles: Record<string, string | undefined>; replay: C | string | undefined; commit: string | undefined; hasCommit: boolean }
interface Outcome { refusal?: string; written: string[]; opened: string[]; asked: string[] }
function runAssemble(edit: (s: Setup) => void = () => {}): Outcome {
  const setup: Setup = { files: fixtureFiles(), caseFiles: fxCaseFiles(), replay: fxReplay(), commit: 'abc1234', hasCommit: true };
  edit(setup);
  const dir = tmpDir('arms-');
  dirs.push(dir);
  for (const [name, body] of Object.entries(setup.files)) if (body !== undefined) writeFileSync(path.join(dir, name), typeof body === 'string' ? body : JSON.stringify(body, null, 2));
  const [written, opened, asked] = [[] as string[], [] as string[], [] as string[]];
  const replay = setup.replay === undefined || typeof setup.replay === 'string' ? setup.replay : JSON.stringify(setup.replay);
  const result = assembleArms({ dir, commit: setup.commit, hasCommit: (sha) => { asked.push(sha); return setup.hasCommit; }, replay, caseFile: (kind, id) => { opened.push(`${kind}:${id}`); return setup.caseFiles[`${kind}:${id}`]; }, batch0: FX_BATCH0 }, (text) => written.push(text));
  return { refusal: result?.refusal, written, opened, asked };
}
const doc = (o: Outcome): Arms => { assert.equal(o.refusal, undefined, 'the run assembles'); assert.equal(o.written.length, 1, 'one file written'); return JSON.parse(o.written[0]!) as Arms; };
const rep = (s: Setup, name: string): C => s.files[name] as C;
/** Both views of a report, as the bench writes them: the top-level cases and the one trial. */
const eachCase = (s: Setup, name: string, change: (c: C) => void): void => { for (const c of rep(s, name)['cases'] as C[]) change(c); };
const spend = (s: Setup): C => s.files['spend.json'] as C;
const probe = (s: Setup): C => spend(s)['probe'] as C;

test('T1-ARMS-REPORT-2 acceptance 1: missTriples gives the bug cases of the triples that hold a miss, and r2RunOrder the batch-0 triple, the clean triples and the other bug triples by seeded sha256', () => {
  assert.deepEqual(missTriples(FX_CASES, ['a1', 'c1']), ['a1', 'a2', 'c1'], 'the triples A and C hold a miss; B does not');
  assert.deepEqual(missTriples([...FX_CASES].reverse(), new Set(['b2'])), ['b1', 'b2'], 'sorted, whatever the order of the cases');
  assert.deepEqual(missTriples(FX_CASES, ['k1']), [], 'a clean id is no miss of a bug triple, and no clean id is returned');
  // sha256 of `review-recall-r2:<key>`: B 01e2..., C 11cf..., A e426...; K2 4369..., K1 e123..., K3 e474....
  const order = r2RunOrder([...FX_CASES, runCase('k3', 'clean', 'K3')], FX_BATCH0);
  assert.deepEqual(order, [{ key: key('B'), kind: 'bug' }, { key: key('K2'), kind: 'clean' }, { key: key('K1'), kind: 'clean' }, { key: key('K3'), kind: 'clean' }, { key: key('C'), kind: 'bug' }, { key: key('A'), kind: 'bug' }]);
  assert.equal(order.filter((o) => o.key === key('A')).length, 1, 'a triple of two cases stands once');
  assert.equal(BATCH0, '056e609d09320e002b6a3c477fe8eaf58f2d6911 01d915070bf9c12b5a42d9cc2866a57a1d058547 specs/tasks/T1-VERIFY-MUTANTS.md');
});

test('T1-ARMS-REPORT-2 acceptance 2: assemble refuses each fault of R4 and writes nothing', () => {
  const swap = (s: Setup): void => { [s.files['r2-c01.json'], s.files['r2-c02.json']] = [s.files['r2-c02.json'], s.files['r2-c01.json']]; };
  const rows: Array<[string, (s: Setup) => void, RegExp]> = [
    ['(a) no --commit', (s) => void (s.commit = undefined), /--commit \(missing\) is not a commit/],
    ['(a) --commit names no commit', (s) => void (s.hasCommit = false), /--commit abc1234 is not a commit/],
    ['(a) --commit shaped as an option', (s) => void (s.commit = '--output=x'), /--commit --output=x is not a commit/],
    ['(b) a formal report absent', (s) => void (s.files['order-miss.json'] = undefined), /order-miss\.json is missing/],
    ['(b) batch 0 absent', (s) => void (s.files['r2-batch-0.json'] = undefined), /r2-batch-0\.json is missing/],
    ['(b) spend.json absent', (s) => void (s.files['spend.json'] = undefined), /spend\.json is missing/],
    ['(b) deepseek-r2.json absent', (s) => void (s.files['deepseek-r2.json'] = undefined), /deepseek-r2\.json is missing/],
    ['(b) replay-main.json absent', (s) => void (s.replay = undefined), /replay-main\.json is missing/],
    ['(b) a report that is not JSON', (s) => void (s.files['rounds-clean.json'] = '{'), /rounds-clean\.json is not JSON/],
    ['(b) replay-main.json that is not JSON', (s) => void (s.replay = 'x'), /replay-main\.json is not JSON/],
    ['(b) a case file of the run that is not JSON', (s) => void (s.caseFiles['bug:a2'] = '{'), /case file of a2 is not JSON/],
    ['(c) a report without policyHash', (s) => void delete rep(s, 'order-clean.json')['policyHash'], /order-clean\.json: policyHash/],
    ['(c) a case without outcome', (s) => eachCase(s, 'r2-c01.json', (c) => void delete c['outcome']), /r2-c01\.json: cases\.0\.outcome/],
    ['(c) an outcome outside the bench set', (s) => eachCase(s, 'order-clean.json', (c) => void (c['outcome'] = 'typo')), /order-clean\.json: cases\.0\.outcome/],
    ['(c) options.rounds as text', (s) => void ((rep(s, 'rounds-miss.json')['options'] as C)['rounds'] = 'three'), /rounds-miss\.json: options\.rounds/],
    ['(c) options.rounds of 4', (s) => void ((rep(s, 'rounds-miss.json')['options'] as C)['rounds'] = 4), /rounds-miss\.json: options\.rounds/],
    ['(c) a round whose cited is a list', (s) => eachCase(s, 'rounds-miss.json', (c) => void (((c['rounds'] as C[])[0]!)['cited'] = ['x'])), /rounds-miss\.json: cases\.0\.rounds\.0\.cited/],
    ['(c) a round without durationMs', (s) => eachCase(s, 'rounds-clean.json', (c) => void delete (c['rounds'] as C[])[0]!['durationMs']), /rounds-clean\.json: cases\.0\.rounds\.0\.durationMs/],
    ['(c) a matched severity P3', (s) => eachCase(s, 'order-miss.json', (c) => void (c['matched'] && ((c['matched'] as C)['severity'] = 'P3'))), /order-miss\.json: cases\.0\.matched\.severity/],
    ['(c) confirmed as text', (s) => eachCase(s, 'r2-c02.json', (c) => void (c['confirmed'] = 'yes')), /r2-c02\.json: cases\.0\.confirmed/],
    ['(c) spend.json in another currency', (s) => void (spend(s)['currency'] = 'USD'), /spend\.json: currency/],
    ['(c) a batch exit as text', (s) => void ((spend(s)['batches'] as C[])[0]!['exit'] = 'zero'), /spend\.json: batches\.0\.exit/],
    ['(c) a probe without final', (s) => void delete probe(s)['final'], /spend\.json: probe\.final/],
    ['(c) a probe without stop', (s) => void delete probe(s)['stop'], /spend\.json: probe\.stop/],
    ['(c) deepseek-r2.json without command', (s) => void delete (s.files['deepseek-r2.json'] as C)['command'], /deepseek-r2\.json: command/],
    ['(c) replay-main.json without totals.recall', (s) => void delete ((s.replay as C)['run'] as C)['totals'], /replay-main\.json: run\.totals/],
    ['(c) a case file without base', (s) => void (s.caseFiles['clean:k2'] = JSON.stringify({ candidate: 'cK2', card: { path: 'specs/tasks/K2.md' } })), /case file of k2: base/],
    ['(c) a case file whose card.path is a number', (s) => void (s.caseFiles['bug:c1'] = JSON.stringify({ candidate: 'cC', base: 'bC', card: { path: 7 } })), /case file of c1: card\.path/],
    ['(d) a stage that is not the arm\'s', (s) => void (rep(s, 'order-miss.json')['stage'] = 'pre'), /order-miss\.json: stage pre is not formal/],
    ['(d) rounds that are not the arm\'s', (s) => void ((rep(s, 'rounds-clean.json')['options'] as C)['rounds'] = 2), /rounds-clean\.json: options .* differ from those of its arm/],
    ['(d) an order that is not the arm\'s', (s) => void ((rep(s, 'order-clean.json')['options'] as C)['order'] = 'verdict-first'), /order-clean\.json: options .* differ from those of its arm/],
    ['(d) an absent order on the order arm', (s) => void delete (rep(s, 'order-miss.json')['options'] as C)['order'], /order-miss\.json: options .* differ from those of its arm/],
    ['(d) a pre-command on a formal report', (s) => void ((rep(s, 'rounds-miss.json')['options'] as C)['preCommand'] = ['ds', '--x']), /rounds-miss\.json: options .* differ from those of its arm/],
    ['(e) two trials', (s) => void ((rep(s, 'order-miss.json')['trialResults'] as C[]).push({ cases: [] })), /order-miss\.json holds 2 trials/],
    ['(e) no trial', (s) => void (rep(s, 'r2-c01.json')['trialResults'] = []), /r2-c01\.json holds 0 trials/],
    ['(e) leftCheckouts', (s) => void (rep(s, 'rounds-clean.json')['leftCheckouts'] = ['wt-1']), /rounds-clean\.json has leftCheckouts/],
    ['(f) one policy hash that differs', (s) => void (rep(s, 'r2-c02.json')['policyHash'] = 'other'), /the reports differ in policyHash/],
    ['(f) formal reports of two reviewers', (s) => void (rep(s, 'order-clean.json')['reviewer'] = 'y'), /the formal reports differ in reviewer/],
    ['(f) an R2 reviewer that is not that of deepseek-r2.json', (s) => void (rep(s, 'r2-c01.json')['reviewer'] = 'other'), /r2-c01\.json: reviewer other is not that of deepseek-r2\.json/],
    ['(f) an R2 pre-command that is not that of deepseek-r2.json', (s) => void ((s.files['deepseek-r2.json'] as C)['command'] = ['ds', '--y']), /r2-batch-0\.json: options\.preCommand is not the command of deepseek-r2\.json/],
    ['(g) a bug case of the run without a case file', (s) => void (s.caseFiles['bug:b2'] = undefined), /case b2 of the run has no case file/],
    ['(g) a clean case of the run without a case file', (s) => void (s.caseFiles['clean:k1'] = undefined), /case k1 of the run has no case file/],
    ['(h) rounds-miss.json without a case of the miss subset', (s) => void (rep(s, 'rounds-miss.json')['cases'] = (rep(s, 'rounds-miss.json')['cases'] as C[]).slice(1)), /rounds-miss\.json: the cases are not those of missTriples/],
    ['(h) order-miss.json with a case outside the miss subset', (s) => void (rep(s, 'order-miss.json')['cases'] as C[]).push(full({ id: 'b1', kind: 'bug', outcome: 'miss', durationMs: 9 })), /order-miss\.json: the cases are not those of missTriples/],
    ['(h) order-clean.json on other clean cases', (s) => void (rep(s, 'order-clean.json')['cases'] = (rep(s, 'order-clean.json')['cases'] as C[]).slice(1)), /order-clean\.json: the cases are not those of rounds-clean\.json/],
    ['(i) R2 reports out of the run order', swap, /r2-c01\.json does not hold exactly the cases of cK2 bK2/],
    ['(i) an R2 report without a case of its triple', (s) => void (rep(s, 'r2-batch-0.json')['cases'] = (rep(s, 'r2-batch-0.json')['cases'] as C[]).slice(1)), /r2-batch-0\.json does not hold exactly the cases of cB bB/],
    ['(i) a case in two R2 reports', (s) => void (s.files['r2-c02.json'] = pre(['k2'], 'clean', 'pass')), /r2-c02\.json does not hold exactly the cases of cK1 bK1/],
    ['(i) a batch 0 of another triple', (s) => void (s.files['r2-batch-0.json'] = pre(['c1'], 'bug', 'miss')), /r2-batch-0\.json does not hold exactly the cases of cB bB/],
    ['(i) a report number skipped', (s) => { s.files['r2-c03.json'] = s.files['r2-c02.json']; s.files['r2-c02.json'] = undefined; (probe(s)['reviews'] as C[])[1]!['name'] = 'r2-c03'; }, /r2-c03\.json does not hold exactly the cases of cC bC/],
    ['(i) a report past the end of the run order', (s) => { s.files['r2-c09.json'] = pre(['c1'], 'bug', 'miss'); (probe(s)['reviews'] as C[]).push({ name: 'r2-c09', balanceAfter: { cny: 7307.5, settled: false } }); }, /r2-c09\.json is at no position of the run order/],
    // R3 decision 1 F1: a report removed with its probe review leaves the later reports at their own positions, so only the gap shows it.
    ['(i) the first probe report removed with its probe review', (s) => { s.files['r2-c01.json'] = undefined; (probe(s)['reviews'] as C[]).shift(); }, /r2-c02\.json does not hold exactly the cases of cK2 bK2 .*\(r2-c01\.json is missing\)/],
    ['(i) an interior probe report removed with its probe review', (s) => {
      s.files['r2-c03.json'] = pre(['c1'], 'bug', 'miss');
      (probe(s)['reviews'] as C[]).push({ name: 'r2-c03', balanceAfter: { cny: 7307.5, settled: false } });
      s.files['r2-c02.json'] = undefined;
      probe(s)['reviews'] = (probe(s)['reviews'] as C[]).filter((review) => review['name'] !== 'r2-c02');
    }, /r2-c03\.json does not hold exactly the cases of cK1 bK1 .*\(r2-c02\.json is missing\)/],
    ['(j) a probe review with no report', (s) => void ((probe(s)['reviews'] as C[])[1]!['name'] = 'r2-c09'), /spend\.json: the probe reviews .* are not the R2 reports/],
    ['(j) a report with no probe review', (s) => void (probe(s)['reviews'] as C[]).pop(), /spend\.json: the probe reviews .* are not the R2 reports/],
    ['(j) a probe review named twice', (s) => void ((probe(s)['reviews'] as C[])[1]!['name'] = 'r2-c01'), /spend\.json: the probe reviews .* are not the R2 reports/],
    ['(k) an unsettled baseline', (s) => void ((probe(s)['baseline'] as C)['settled'] = false), /spend\.json: the probe baseline or final reading is not settled/],
    ['(k) an unsettled final reading', (s) => void ((probe(s)['final'] as C)['settled'] = false), /spend\.json: the probe baseline or final reading is not settled/],
    ['(k) a batch that ends above its start', (s) => void ((spend(s)['batches'] as C[])[0]!['after'] = 7311), /spend\.json: a spend would be below zero/],
    ['(k) a final reading above the baseline', (s) => void ((probe(s)['final'] as C)['cny'] = 7311), /spend\.json: a spend would be below zero/],
    ['(k) a settled per-review reading above the baseline', (s) => void ((((probe(s)['reviews'] as C[])[0]!)['balanceAfter'] as C)['cny'] = 7311), /spend\.json: a spend would be below zero/],
  ];
  for (const [name, edit, why] of rows) {
    const got = runAssemble(edit);
    assert.match(got.refusal ?? '(assembled)', why, name);
    assert.equal(got.written.length, 0, `${name}: nothing written`);
  }
});

test('T1-ARMS-REPORT-2 acceptance 3: assemble takes the fixture run, reads only what R3 and R6 name and makes no other refusal', () => {
  const base = doc(runAssemble());
  assert.deepEqual(base.cases, [...FX_CASES].sort((a, b) => (a.id < b.id ? -1 : 1)), 'the cases of the run: id, kind and triple, sorted by id');
  assert.deepEqual(base.baseline, { file: 'bench/outcome/replay-main.json', recall: 0.6, misses: ['a1', 'c1'] });
  assert.equal(base.commit, 'abc1234');
  assert.equal(base.policyHash, 'h');
  assert.deepEqual(Object.keys(base), ['commit', 'policyHash', 'baseline', 'rules', 'inputs', 'cases', 'reports', 'spend', 'measures', 'keep']);
  assert.deepEqual(Object.keys(base.inputs).sort(), Object.keys(fixtureFiles()).sort(), 'one hash per input file under --dir');
  assert.match(base.inputs['spend.json']!, /^[0-9a-f]{64}$/);
  const a1 = base.reports['rounds-miss.json']!;
  assert.deepEqual(Object.keys(a1), ['stage', 'reviewer', 'rules', 'options', 'policyHash', 'cases'], 'no totals, summary, roundTotals or trial copy');
  assert.deepEqual(a1.cases[0], { id: 'a1', kind: 'bug', confirmed: true, outcome: 'hit', runStatus: 'success', durationMs: 30, rounds: [{ outcome: 'miss', durationMs: 10, cited: 1 }, { outcome: 'hit', durationMs: 20, cited: 1 }], matched: { severity: 'P1' } });
  assert.deepEqual(base.reports['r2-c01.json']!.cases, [{ id: 'k2', kind: 'clean', confirmed: true, outcome: 'pass', runStatus: 'success', durationMs: 5 }]);

  const withoutInputs = (d: Arms): string => JSON.stringify({ ...d, inputs: undefined });
  const reversed = doc(runAssemble((s) => { for (const body of Object.values(s.files)) if (body && typeof body === 'object' && Array.isArray(body['cases'])) body['cases'] = [...(body['cases'] as C[])].reverse(); (s.replay as { run: { cases: C[] } }).run.cases.reverse(); }));
  assert.equal(withoutInputs(reversed), withoutInputs(base), 'reversed case arrays give the same arms.json apart from inputs');

  const computed = (d: Arms): string => JSON.stringify([d.reports, d.spend, d.measures, d.keep]);
  const reports = (s: Setup): C[] => Object.values(s.files).filter((body): body is C => !!body && typeof body === 'object' && Array.isArray(body['cases']));
  const bare = doc(runAssemble((s) => { for (const body of reports(s)) { for (const k of ['totals', 'summary', 'roundTotals']) delete body[k]; for (const c of body['cases'] as C[]) for (const k of ['cited', 'verdictRef', 'logRef']) delete c[k]; } }));
  assert.equal(computed(bare), computed(base), 'totals, summary, roundTotals and the case-level cited, verdictRef and logRef are not read');
  assert.equal(bare.reports['rounds-miss.json']!.cases[0]!.rounds![0]!.cited, 1, 'the cited count of a round is kept');
  const extra = doc(runAssemble((s) => { for (const body of reports(s)) { body['unknown'] = 1; (body['cases'] as C[])[0]!['unknown'] = 1; } spend(s)['unknown'] = 1; probe(s)['unknown'] = 1; }));
  assert.equal(computed(extra), computed(base), 'an unknown field of a report, a case or spend.json changes nothing');

  const more = runAssemble((s) => { s.caseFiles['bug:z9'] = caseFileText('Z'); s.caseFiles['clean:k9'] = caseFileText('K9'); });
  assert.deepEqual(doc(more).cases, base.cases, 'a case file outside the run is no case of the run');
  assert.deepEqual([...more.opened].sort(), FX_CASES.map((c) => `${c.kind}:${c.id}`).sort(), 'only the case files of the run are opened, each once');

  // R3 decision 1 F1: batch 0 alone, with no probe report and no probe review, is a prefix of the run order.
  const batch0Only = runAssemble((s) => { s.files['r2-c01.json'] = undefined; s.files['r2-c02.json'] = undefined; probe(s)['reviews'] = []; });
  assert.deepEqual(Object.keys(doc(batch0Only).reports).filter((name) => name.startsWith('r2-')), ['r2-batch-0.json'], 'batch 0 alone assembles');

  // R3 decision 1 F2: git, not a length rule, decides which abbreviation names a commit (R4 a).
  const short = runAssemble((s) => void (s.commit = '73331b'));
  assert.deepEqual(short.asked, ['73331b'], 'a six-character abbreviation reaches the repository check');
  assert.equal(doc(short).commit, '73331b', 'an abbreviation that the repository resolves assembles');
});

function measures(over: { rounds?: Partial<Measures['rounds']>; order?: Partial<Measures['order']>; r2?: Partial<Measures['r2']>; p2?: Partial<Measures['p2']> }): Measures {
  const m = doc(runAssemble()).measures;
  return { ...m, rounds: { ...m.rounds, ...over.rounds }, order: { ...m.order, ...over.order }, r2: { ...m.r2, ...over.r2 }, p2: { ...m.p2, ...over.p2 } };
}
const FULL = { totalBugCases: 124, bugCases: 124, totalClean: 15, reviewedClean: 15, cleanCases: 15, hits: 25, recall: 25 / 124, falseBlocks: 2, usdPerReview: 0.3, settledReviews: 3 };
const batch = (exit: number | null, aborted: boolean, spentCny: number) => ({ report: 'x', exit, aborted, spentCny });

test('T1-ARMS-REPORT-2 acceptance 4: the measures and keep verdicts follow R9 and R10, on the fixture and on the committed arms.json', () => {
  const fx = measures({});
  assert.deepEqual(fx.rounds.hitsAfterRound, [0, 1, 1], 'fixture: hits after round 1, 2 and 3');
  assert.deepEqual([fx.rounds.missCases, fx.rounds.cleanCases, fx.rounds.addedByRounds2And3, fx.rounds.addedByRound3], [3, 2, 1, 0]);
  assert.equal(fx.rounds.blockedGroups, 2, 'fixture: triple A and clean K1 blocked in round 1; C and K2 cite nothing');
  assert.deepEqual([fx.rounds.medianSummedMs, fx.rounds.medianRound1Ms, fx.rounds.wallTimeRatio], [20, 10, 2], 'fixture: medians of 30 and 10 ms summed, 10 and 10 ms in round 1');
  assert.deepEqual([fx.rounds.falseBlocksAfterRound1, fx.rounds.falseBlocksAfterLast], [1, 1]);
  assert.deepEqual(fx.order, { hits: 1, gainOverRound1: 1, falseBlocks: 0, falseBlockChange: -1 });
  assert.deepEqual([fx.r2.reviewedReplay, fx.r2.reviewedClean, fx.r2.bugCases, fx.r2.hits, fx.r2.recall, fx.r2.falseBlocks, fx.r2.noVerdict, fx.r2.totalBugCases, fx.r2.totalClean], [1, 2, 2, 0, 0, 0, 0, 5, 2], 'fixture: batch 0 (B, two cases) and two clean candidates');
  assert.equal(fx.r2.cleanCases, 2, 'fixture: the clean cases of the two reviewed clean candidates');
  assert.deepEqual([fx.r2.billedCny, fx.r2.abortedCny, fx.r2.spentCny, fx.r2.cnyPerReview, fx.r2.settledReviews, fx.r2.cnyPerReviewPerReviewReadings, fx.r2.perReviewSettledReviews, fx.r2.rate], [3.1, 0, 3.1, 1.25, 2, 1, 1, 6.669], 'fixture: 0.6 for batch 0 and 2.5 for the probe of 2 reviews; 1 over the 1 settled per-review reading');
  assert.equal(fx.r2.usdPerReview, 1.25 / 6.669);
  assert.deepEqual(fx.p2, { hits: 1, p2Hits: 0, share: 0 });
  assert.deepEqual(fx.codexReviews, { rounds: 5, order: 4, total: 9 }, 'fixture: A (2 rounds), C, K1 and K2, and four order triples');

  // The spend measures: billed is the probe and the batches with aborted false and exit 0; every other batch is aborted spend.
  const probeOf = (reviews: number, spentCny: number, settled: { reviews: number; spentCny: number }): Spend['probe'] => ({ reviews: Array.from({ length: reviews }, (_, i) => `r2-c0${i + 1}`), spentCny, settledReadings: settled, stop: 'floor' });
  const sp = spendMeasures({ currency: 'CNY', batches: [batch(0, false, 0.5), batch(1, false, 2), batch(null, false, 3), batch(null, true, 4), batch(0, true, 5)], probe: probeOf(4, 6, { reviews: 0, spentCny: 0 }) });
  assert.deepEqual([sp.billedCny, sp.abortedCny, sp.spentCny], [6.5, 14, 20.5], 'a nonzero exit, a null exit and an aborted batch each count as aborted spend only');
  assert.deepEqual([sp.cnyPerReview, sp.settledReviews, sp.cnyPerReviewPerReviewReadings, sp.perReviewSettledReviews], [1.5, 4, null, 0], 'no settled per-review reading: its mean is null; the probe spans its 4 reviews');
  const none = spendMeasures({ currency: 'CNY', batches: [], probe: probeOf(0, 0, { reviews: 0, spentCny: 0 }) });
  assert.deepEqual([none.cnyPerReview, none.usdPerReview, none.settledReviews], [null, null, 0], 'a probe of no review has no cost per review');

  // R3 decision 3 F3 and F4: clean cases that share one triple are one reviewed clean candidate. Blocked, it is one false
  // block; reviewed, all its cases count toward the coverage of every clean case of the run.
  const shared: RunCase[] = [runCase('a1', 'bug', 'A'), runCase('k1', 'clean', 'K'), runCase('k2', 'clean', 'K'), runCase('k3', 'clean', 'K')];
  const r2Report = (cases: CaseResult[]): Report => ({ stage: 'pre', reviewer: 'ds', rules: 'newest', options: preOptions(), policyHash: 'h', cases });
  const oneReview: Spend = { currency: 'CNY', batches: [], probe: { reviews: ['r2-c01'], spentCny: 1, settledReadings: { reviews: 1, spentCny: 1 }, stop: 'floor' } };
  const sharedRun = (outcome: string): Measures => armsMeasures({ 'r2-batch-0.json': r2Report([{ id: 'a1', kind: 'bug', outcome: 'hit' }]), 'r2-c01.json': r2Report(['k1', 'k2', 'k3'].map((id) => ({ id, kind: 'clean', outcome }))) }, shared, oneReview);
  const blocked = sharedRun('false-block');
  assert.deepEqual([blocked.r2.reviewedClean, blocked.r2.cleanCases, blocked.r2.falseBlocks], [1, 3, 1], 'three blocked clean cases on one triple: one candidate, three cases, one false block');
  const passed = sharedRun('pass');
  assert.deepEqual([passed.r2.reviewedClean, passed.r2.cleanCases, passed.r2.totalClean, passed.r2.recall, passed.r2.falseBlocks], [1, 3, 3, 1, 0]);
  assert.ok(passed.r2.usdPerReview !== null && passed.r2.usdPerReview <= 0.3, 'one review at 1 CNY is under the cost rule of 0.30 USD');
  assert.equal(keepVerdicts(passed).r2, 'keep', 'every clean case of the run reviewed on one triple is full coverage');

  const k = (over: Parameters<typeof measures>[0]) => keepVerdicts(measures(over));
  const roundsOk = { addedByRounds2And3: 6, addedByRound3: 2, wallTimeRatio: 2 };
  assert.deepEqual([k({ rounds: roundsOk }).rounds, k({ rounds: roundsOk }).round3], ['keep', 'keep'], '6 added hits, ratio 2, round 3 adds 2');
  assert.equal(k({ rounds: { ...roundsOk, addedByRounds2And3: 5 } }).rounds, 'drop', '5 added hits');
  assert.equal(k({ rounds: { ...roundsOk, wallTimeRatio: 2.01 } }).rounds, 'drop', 'ratio 2.01');
  assert.equal(k({ rounds: { ...roundsOk, wallTimeRatio: null } }).rounds, 'drop', 'no ratio');
  assert.equal(k({ rounds: { ...roundsOk, addedByRound3: 1 } }).round3, 'drop', 'round 3 adds 1');
  assert.equal(k({ rounds: { ...roundsOk, addedByRounds2And3: 5 } }).round3, 'drop', 'no round 3 without rounds');
  assert.equal(k({ order: { gainOverRound1: 3, falseBlockChange: 0 } }).order, 'keep', 'gain 3, no added false block');
  assert.equal(k({ order: { gainOverRound1: 2, falseBlockChange: 0 } }).order, 'drop', 'gain 2');
  assert.equal(k({ order: { gainOverRound1: 3, falseBlockChange: 1 } }).order, 'drop', 'one added false block');
  assert.equal(k({ p2: { share: 0.15 } }).p2NonBlocking, 'keep', 'P2 share 0.15');
  assert.equal(k({ p2: { share: 0.16 } }).p2NonBlocking, 'drop', 'P2 share 0.16');
  assert.equal(k({ p2: { share: null } }).p2NonBlocking, 'drop', 'no hit, no share');
  assert.equal(k({ r2: FULL }).r2, 'keep', 'full coverage, recall 25/124, 2 false blocks, 0.30 USD');
  assert.equal(k({ r2: { ...FULL, reviewedClean: 14, cleanCases: 14 } }).r2, 'not determined', 'one clean case unreviewed');
  assert.equal(k({ r2: { ...FULL, bugCases: 30, hits: 10, recall: 1 / 3, usdPerReview: 0.31, settledReviews: 3 } }).r2, 'drop', 'cost above 0.30 after three settled reviews');
  assert.equal(k({ r2: { ...FULL, bugCases: 30, hits: 10, recall: 1 / 3, usdPerReview: 0.31, settledReviews: 2 } }).r2, 'not determined', 'cost above 0.30 after two settled reviews');
  assert.equal(k({ r2: { ...FULL, bugCases: 30, hits: 10, recall: 1 / 3, usdPerReview: 0.3, settledReviews: 3 } }).r2, 'not determined', 'a partial sample at 0.30 USD');
  assert.equal(k({ r2: { ...FULL, bugCases: 30, hits: 10, recall: 1 / 3, falseBlocks: 3, usdPerReview: 0.2 } }).r2, 'drop', 'three false blocks');
  assert.equal(k({ r2: { ...FULL, bugCases: 100, hits: 0, recall: 0, falseBlocks: 0, usdPerReview: 0.2 } }).r2, 'drop', '24 unreviewed counted hits: 24/124 is below 0.20');
  assert.equal(k({ r2: { ...FULL, bugCases: 99, hits: 0, recall: 0, falseBlocks: 0, usdPerReview: 0.2 } }).r2, 'not determined', '25 unreviewed counted hits: 25/124 reaches 0.20');
  assert.equal(k({ r2: { ...FULL, bugCases: 30, hits: 10, recall: 1 / 3, falseBlocks: 0, usdPerReview: 0.2 } }).r2, 'not determined', 'a partial sample');
  assert.equal(k({ r2: { ...FULL, hits: 24, recall: 24 / 124 } }).r2, 'drop', 'full coverage, recall below 0.20');

  const a = arms();
  assert.deepEqual(a.measures, armsMeasures(a.reports, a.cases, a.spend), 'the committed measures are those recomputed from its cases, reports and spend');
  assert.deepEqual(a.keep, keepVerdicts(a.measures), 'the committed verdicts follow the measures');
  assert.deepEqual([a.cases.length, a.cases.filter((c) => c.kind === 'bug').length, a.cases.filter((c) => c.kind === 'clean').length], [139, 124, 15], 'the cases of the run');
  const miss = missTriples(a.cases, a.baseline.misses);
  assert.equal(miss.length, 64, 'the miss subset of the run');
  for (const name of ['rounds-miss.json', 'order-miss.json']) assert.deepEqual(a.reports[name]!.cases.map((c) => c.id).sort(), miss, `${name} holds the miss subset`);
  const order = r2RunOrder(a.cases, BATCH0);
  assert.equal(order.length, 72, 'the batch-0 triple, 15 clean and 56 other bug triples');
  const byId = new Map(a.cases.map((c) => [c.id, keyOf(c)]));
  const names = ['r2-batch-0.json', ...Object.keys(a.reports).filter((n) => /^r2-c\d\d\.json$/.test(n)).sort()];
  assert.equal(names.length, 29, 'batch 0 and 28 probe reports');
  assert.deepEqual(names.map((n) => [...new Set(a.reports[n]!.cases.map((c) => byId.get(c.id)))]), order.slice(0, names.length).map((o) => [o.key]), 'the R2 reports follow a prefix of the run order');
});

const SPEND_KEYS = { spend: ['currency', 'batches', 'probe'], batch: ['report', 'exit', 'aborted', 'spentCny'], probe: ['reviews', 'spentCny', 'settledReadings', 'stop'], settled: ['reviews', 'spentCny'] };
function assertSpendKeys(s: Spend, what: string): void {
  assert.deepEqual(Object.keys(s), SPEND_KEYS.spend, `${what}: spend`);
  for (const b of s.batches) assert.deepEqual(Object.keys(b), SPEND_KEYS.batch, `${what}: a batch`);
  assert.deepEqual(Object.keys(s.probe), SPEND_KEYS.probe, `${what}: the probe`);
  assert.deepEqual(Object.keys(s.probe.settledReadings), SPEND_KEYS.settled, `${what}: the settled readings`);
}

test('T1-ARMS-REPORT-2 acceptance 5: the spend holds the differences of the readings and no balance, cap or floor', () => {
  const got = runAssemble();
  const text = got.written[0]!;
  for (const figure of BALANCES) assert.ok(!text.includes(figure), `the written text does not hold the fixture figure ${figure}`);
  const s = doc(got).spend;
  assertSpendKeys(s, 'fixture');
  assert.deepEqual(s, { currency: 'CNY', batches: [{ report: 'r2-batch-0.json', exit: 0, aborted: false, spentCny: 0.6 }], probe: { reviews: ['r2-c01', 'r2-c02'], spentCny: 2.5, settledReadings: { reviews: 1, spentCny: 1 }, stop: 'floor' } }, 'the batch spend is before less after, not the file\'s own spentCny');
  const unsettled = doc(runAssemble((st) => void ((((probe(st)['reviews'] as C[])[0]!)['balanceAfter'] as C)['settled'] = false))).spend;
  assert.deepEqual(unsettled.probe.settledReadings, { reviews: 0, spentCny: 0 }, 'no settled per-review reading: both are zero');
  const aborted = doc(runAssemble((st) => void (spend(st)['batches'] as C[]).push({ report: 'a stopped run', exit: null, aborted: true, before: 7309.95, after: 7309.95 }))).spend;
  assert.deepEqual(aborted.batches[1], { report: 'a stopped run', exit: null, aborted: true, spentCny: 0 });
  assert.equal(doc(runAssemble((st) => void (probe(st)['stop'] = 'cap'))).spend.probe.stop, 'cap', 'a stop text without a colon is kept whole');

  const committed = arms().spend;
  assertSpendKeys(committed, 'committed');
  assert.deepEqual(committed.batches.map((b) => b.spentCny), [0.6, 8.5, 2.57], 'the spend of batch 0 and of the two aborted runs');
  assert.deepEqual([committed.probe.reviews.length, committed.probe.spentCny, committed.probe.settledReadings, committed.probe.stop], [28, 39.78, { reviews: 3, spentCny: 4.33 }, 'floor']);
});

const HEADINGS = ['Method', 'Rounds inside one decision', 'Verdict field order', 'DeepSeek R2 prefilter', 'Severity of the hits', 'Keep rules', 'What these numbers do not show'];
/** The value at a JSON pointer; throws when it does not resolve. */
function pointer(root: unknown, ptr: string): unknown {
  let at = root;
  for (const raw of ptr.slice(1).split('/')) {
    const token = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (at === null || typeof at !== 'object' || !Object.hasOwn(at, token)) throw new Error(`${ptr} does not resolve at ${token}`);
    at = (at as Record<string, unknown>)[token];
  }
  return at;
}
function cellMatches(value: string, source: unknown): boolean {
  if (typeof source === 'string') return value === source;
  if (source === null) return value === 'null';
  if (typeof source !== 'number' || !/^-?\d+(\.\d+)?%?$/.test(value)) return false;
  const shown = value.replace(/%$/, '');
  const places = shown.includes('.') ? shown.length - shown.indexOf('.') - 1 : 0;
  return Math.abs(Number(shown) - (value.endsWith('%') ? source * 100 : source)) <= 0.5 * 10 ** -places + 1e-9;
}
/** The JSON pointers of the leaves under `at` that `want` accepts. */
function leaves(at: unknown, base: string, want: (leaf: unknown, key: string) => boolean, key = ''): string[] {
  if (at !== null && typeof at === 'object') return Object.entries(at).flatMap(([k, v]) => leaves(v, `${base}/${k.replace(/~/g, '~0').replace(/\//g, '~1')}`, want, k));
  return want(at, key) ? [base] : [];
}

test('T1-ARMS-REPORT-2 acceptance 6: arms.md has the title, the sections and no banned character, every number stands in a table row equal to its pointer, and every measure, rule, verdict and spend has a row', () => {
  const text = lines(readFileSync(DOC, 'utf8'));
  assert.equal(text[0], '# Review arms');
  assert.deepEqual(text.filter((l) => l.startsWith('## ')).map((l) => l.slice(3)), HEADINGS, 'the seven sections in order');
  assert.deepEqual(text.filter((l) => /[—「」]/.test(l)), [], 'no em dash and no corner bracket');
  // A number outside a table row: a digit run standing alone, once dates and times are removed (ids, commits, file names and names such as R2 or REVIEW.md@7 join their digits to other characters).
  const loose = text.filter((l) => !l.startsWith('|')).filter((l) => /(^|[^\w.@/-])\d+(\.\d+)?%?(?![\w.-]*\w)/.test(l.replace(/\d{4}-\d{2}-\d{2}( \d{2}:\d{2}( UTC)?)?/g, '')));
  assert.deepEqual(loose, [], 'no number outside a table row');
  const json = arms();
  const rows = text.filter((l) => l.startsWith('|') && l !== '| Measure | Value | Source |' && !/^\|( *:?-+:? *\|){3}$/.test(l));
  const sources: string[] = [];
  const bad = rows.filter((line) => {
    const cells = line.endsWith('|') ? line.slice(1, -1).split('|').map((c) => c.trim()) : [];
    const src = cells.length === 3 ? /^`(\/[^`]*)`$/.exec(cells[2]!) : null;
    if (src) sources.push(src[1]!);
    try { return !src || !cellMatches(cells[1]!, pointer(json, src[1]!)); } catch { return true; }
  });
  assert.deepEqual(bad, [], 'every row is | measure | value | `pointer` | and its value equals the pointer');
  const required = [
    ...leaves(json.measures, '/measures', (v) => typeof v === 'number' || v === null),
    ...leaves(json.rules, '/rules', (v) => typeof v === 'number'),
    ...leaves(json.keep, '/keep', () => true),
    ...leaves(json.spend, '/spend', (v, k) => k === 'spentCny' && typeof v === 'number'),
  ];
  assert.ok(required.length >= 50, 'the measures, rules, verdicts and spends of arms.json');
  assert.deepEqual(required.filter((p) => !sources.includes(p)), [], 'every numeric or null measure, every rule, every verdict and every spentCny is the source of a row');
});

test('T1-ARMS-REPORT-2 acceptance 7: bench/outcome/deepseek-r2.json is the pre-command file of the run', () => {
  const a = arms();
  assert.equal(createHash('sha256').update(readFileSync(PRE)).digest('hex'), a.inputs['deepseek-r2.json'], 'its sha256 is the recorded input hash');
  const file = JSON.parse(readFileSync(PRE, 'utf8')) as { command: string[]; reviewer: string };
  const r2 = Object.entries(a.reports).filter(([name]) => name.startsWith('r2-'));
  assert.equal(r2.length, 29);
  for (const [name, rpt] of r2) {
    assert.deepEqual(rpt.options['preCommand'], file.command, `${name}: the pre-command`);
    assert.equal(rpt.reviewer, file.reviewer, `${name}: the reviewer`);
  }
});
