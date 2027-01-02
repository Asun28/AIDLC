import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { evaluatePlanReadiness, parsePlanCards, type Plan } from '../../src/artifacts/plan.ts';
import { renderPlan } from './_artifacts.ts';

const base: Plan = {
  slug: 'claims-status',
  title: 'Claims status self-service',
  specRef: 'specs/claims-status.md',
  size: 'T0',
  status: 'draft',
  createdAt: '2026-09-11T00:00:00.000Z',
  filesThatChange: ['portal/src/claims/StatusPanel.tsx (new)', 'claims-api/routes/status.py'],
  orderOfWork: ['Add the status endpoint behind existing auth.', 'Build the panel against the endpoint.'],
  risks: ['claims-core rate-limits at 50 rps; the panel must cache.'],
  proof: ['test_status.py covers the four claim states.'],
};

const full: Plan = {
  ...base,
  size: 'T1',
  goalAndBoundaries: 'Show claim status.',
  cards: [
    { id: 'T1-STATUS-API', priority: 'MUST', output: 'status endpoint', dependsOn: [], parallelWindow: 'W1', freezePoint: true },
    { id: 'T1-STATUS-PANEL', priority: 'SHOULD', output: 'panel', dependsOn: ['T1-STATUS-API'], parallelWindow: 'W2' },
  ],
};

test('the plan template aidlc init installs holds the ten-section skeleton and the sections the readiness gates and parsePlanCards read', () => {
  const template = readFileSync(fileURLToPath(new URL('../../templates/plans/_TEMPLATE.md', import.meta.url)), 'utf8');
  const headings = template.split('\n').map((l) => l.trimEnd()).filter((l) => l.startsWith('## '));
  for (const h of ['## 1. Goal and boundaries', '## Files that change', '## Order of work', '## 7. Task split (dependencies and parallel windows)', '## Risks', '## Proof', '## 10. After merge']) assert.ok(headings.includes(h), h);
  assert.ok(template.includes('none this version'));
});

test('readiness admits a complete light plan and a complete full plan', () => {
  const r = evaluatePlanReadiness(renderPlan(base), { light: true });
  assert.equal(r.overall, 'admit', JSON.stringify(r.gates));
  assert.deepEqual(r.questions, []);
  const f = evaluatePlanReadiness(renderPlan(full));
  assert.equal(f.overall, 'admit', JSON.stringify(f.gates));
});

test('readiness needs clarification for missing files, order, proof and task split', () => {
  const noFiles = evaluatePlanReadiness(renderPlan({ ...base, filesThatChange: [] }), { light: true });
  assert.equal(noFiles.overall, 'needs-clarification');
  assert.ok(noFiles.questions.includes('Which files change?'));
  const noOrder = evaluatePlanReadiness(renderPlan({ ...base, orderOfWork: [] }), { light: true });
  assert.ok(noOrder.gates.find((g) => g.gateId === 2)?.verdict === 'fail');
  const noProof = evaluatePlanReadiness(renderPlan({ ...base, proof: [] }), { light: true });
  assert.ok(noProof.gates.find((g) => g.gateId === 4)?.verdict === 'fail');
  const noRisks = evaluatePlanReadiness(renderPlan({ ...base, risks: [] }), { light: true });
  assert.equal(noRisks.gates.find((g) => g.gateId === 5)?.verdict, 'skip');
  assert.equal(noRisks.overall, 'admit');
  const noCards = evaluatePlanReadiness(renderPlan({ ...full, cards: [] }));
  assert.equal(noCards.overall, 'needs-clarification');
  assert.ok(noCards.gates.find((g) => g.gateId === 7)?.verdict === 'fail');
});

test('open TODO fails but a closed [TBD: question] passes', () => {
  const todo = evaluatePlanReadiness(renderPlan({ ...base, risks: ['TODO decide the cache'] }), { light: true });
  assert.equal(todo.gates.find((g) => g.gateId === 3)?.verdict, 'fail');
  assert.equal(todo.overall, 'needs-clarification');
  const tbd = evaluatePlanReadiness(renderPlan({ ...base, risks: ['cache size [TBD: which cache backend?]'] }), { light: true });
  assert.equal(tbd.gates.find((g) => g.gateId === 3)?.verdict, 'pass');
});

test('a closed [TBD: question] exempts only itself: an open marker beside it still fails', () => {
  const mixed = evaluatePlanReadiness(renderPlan({ ...base, risks: ['cache size [TBD: which cache backend?]', 'TODO decide the eviction rule'] }), { light: true });
  const gate = mixed.gates.find((g) => g.gateId === 3);
  assert.equal(gate?.verdict, 'fail');
  assert.equal(gate?.finding, 'open marker "TODO"');
  assert.equal(mixed.overall, 'needs-clarification');
  const openTbd = evaluatePlanReadiness(renderPlan({ ...base, risks: ['cache size [TBD: which cache backend?]', 'eviction rule TBD'] }), { light: true });
  assert.equal(openTbd.gates.find((g) => g.gateId === 3)?.finding, 'open marker "TBD"');
});

test('a ??? marker fails wherever it stands, beside a word or alone', () => {
  for (const risk of ['the cache backend is ???', '??? which cache backend', 'cache backend??? unknown']) {
    const r = evaluatePlanReadiness(renderPlan({ ...base, risks: [risk] }), { light: true });
    assert.equal(r.gates.find((g) => g.gateId === 3)?.finding, 'open marker "???"', risk);
  }
});

test('R3 decision 1: text removed before the marker search leaves a gap, so a marker directly beside a closed question or a code fence still fails and no removal makes a marker', () => {
  const gate3 = (risk: string) => evaluatePlanReadiness(renderPlan({ ...base, risks: [risk] }), { light: true }).gates.find((g) => g.gateId === 3);
  const beside: Array<[string, string]> = [
    ['TODO[TBD: which backend?]cache', 'TODO'],
    ['cache[TBD: which backend?]TODO', 'TODO'],
    ['[TBD: which backend?]TBD', 'TBD'],
    ['TBD[TBD: which backend?]', 'TBD'],
    ['FIXME```js\nconst a = 1;\n```later', 'FIXME'],
    ['sooner```js\nconst a = 1;\n```FIXME', 'FIXME'],
  ];
  for (const [risk, marker] of beside) {
    assert.equal(gate3(risk)?.finding, `open marker "${marker}"`, risk);
  }
  // The two halves of a word on the sides of removed text are not one marker, nor are the words of a phrase marker:
  // the gap is a line break, which no marker contains.
  for (const risk of ['TO[TBD: which backend?]DO', 'TO```js\nconst a = 1;\n```DO', 'cache [TBD: which backend?] size', 'not[TBD: which backend?]sure', 'decide[TBD: which backend?]later', 'to be[TBD: which backend?]determined', 'to[TBD: which backend?]be determined', 'not```js\nconst a = 1;\n```sure']) {
    assert.equal(gate3(risk)?.verdict, 'pass', risk);
  }
});

const installed = readFileSync(fileURLToPath(new URL('../../templates/plans/_TEMPLATE.md', import.meta.url)), 'utf8');
const filesOnly = installed.replace('- <path/to/file.ts>\n- <path/to/new-file.ts> (new)', '- src/feature.ts');
const verdicts = (text: string, light = false) => evaluatePlanReadiness(text, { light, fileExists: () => true });

test('T0-PLAN-SHIPPED-DEFAULTS acceptance 1: the installed template with only its file list filled fails order of work, proof and the task split', () => {
  const padded = filesOnly.replace(/\| (T1-EXAMPLE-\w+) \| MUST \|/g, '|$1|  MUST  |');
  assert.notEqual(filesOnly, installed);
  assert.notEqual(padded, filesOnly);
  for (const text of [filesOnly, padded]) {
    const r = verdicts(text);
    assert.equal(r.overall, 'needs-clarification');
    assert.deepEqual(r.gates.map((g) => `${g.gateId}:${g.verdict}`), ['1:pass', '2:fail', '3:pass', '4:fail', '5:skip', '6:pass', '7:fail']);
    assert.deepEqual(r.questions, ['What is the order of work?', 'What proves the change works?', 'How is the work split into cards?']);
  }
  assert.deepEqual(verdicts(filesOnly, true).gates.map((g) => `${g.gateId}:${g.verdict}`), ['1:pass', '2:fail', '3:pass', '4:fail', '5:skip', '6:pass']);
  assert.equal(verdicts(installed).gates[0]?.verdict, 'fail');
});

test('T0-PLAN-SHIPPED-DEFAULTS acceptance 2: real steps, risks, proof and task rows admit, with angle brackets and an example card id', () => {
  const real = filesOnly
    .replace('1. <first bounded step; freeze/interface work first>\n2. <next step>', '1. <CardList /> shows what `load(): Promise<Card[]>` returns.')
    .replace('<what could break: shared resources, rate limits, data contracts>', 'A `Map<string, Card>` cache can go stale.')
    .replace('<test / screenshot / measurement per outcome>', '<kbd>Enter</kbd> submits the form.')
    .replace('| T1-EXAMPLE-IMPL | MUST | <one-line output> |', '| T1-EXAMPLE-IMPL | MUST | `load(): Promise<Card[]>` |');
  const r = verdicts(real);
  assert.equal(r.overall, 'admit');
  assert.deepEqual(r.gates.map((g) => `${g.gateId}:${g.verdict}`), ['1:pass', '2:pass', '3:pass', '4:pass', '5:pass', '6:pass', '7:pass']);
});

test('fileExists resolver flags missing existing files but not (new) ones', () => {
  const r = evaluatePlanReadiness(renderPlan(base), { light: true, fileExists: (p) => p !== 'claims-api/routes/status.py' });
  const g6 = r.gates.find((g) => g.gateId === 6)!;
  assert.equal(g6.verdict, 'fail');
  assert.ok(g6.finding?.includes('claims-api/routes/status.py'));
  assert.ok(!g6.finding?.includes('StatusPanel'));
  const ok = evaluatePlanReadiness(renderPlan(base), { light: true, fileExists: () => true });
  assert.equal(ok.gates.find((g) => g.gateId === 6)?.verdict, 'pass');
  const skipped = evaluatePlanReadiness(renderPlan(base), { light: true });
  assert.equal(skipped.gates.find((g) => g.gateId === 6)?.verdict, 'skip');
});

test('readiness fails a task split row whose card or dependency is no card id, and names it', () => {
  const split = (...rows: string[]) => {
    const r = verdicts(renderPlan({ ...full, cards: [] }).replace('| (none yet) | | | | | |', rows.join('\n')));
    const g = r.gates.find((gate) => gate.gateId === 7)!;
    return [r.overall, g.verdict, g.severity, g.finding, r.questions];
  };
  const admitted = ['admit', 'pass', 'block', undefined, []];
  const refused = (list: string) => ['needs-clarification', 'fail', 'block', `not a card id in the task split table: ${list}`, ['Which cards does the task split name? Write each card and each dependency as a card id of the form T<number>-<NAME> in capitals, such as T1-STATUS-API, with commas between several dependencies and "-" for no dependency.']];
  for (const deps of ['-', '', 'T0-A', 'T0-A, T12-B-2']) assert.deepEqual(split(`| T1-X | MUST | x | ${deps} | W1 | - |`), admitted, deps);
  assert.deepEqual(split('| T1-X | T1-W | W2 | 420 | 202 added | 1344 |'), refused('depends_on "420" of "T1-X"'));
  for (const deps of ['T1-W (merged)', 'none', 'T1-W T1-V', 'EXECUTOR']) assert.deepEqual(split(`| T1-X | MUST | x | T0-A, ${deps} | W1 | - |`), refused(`depends_on "${deps}" of "T1-X"`), deps);
  assert.deepEqual(split('| T1-X | MUST | x | - | - | - |', '| T1-low | MUST | y | T1-X | - | - |'), refused('card "T1-low"'));
  const long = 'x'.repeat(90);
  assert.deepEqual(split(`| T1-${long}\u009b | MUST | x | ${long}\u009b | - | - |`), refused(`card "T1-${long}\\u009b", depends_on "${long}\\u009b" of "T1-${long}\\u009b"`));
  const five = 'card "T1-low", depends_on "a" of "T1-low", depends_on "b" of "T1-low", depends_on "c" of "T1-X", depends_on "d" of "T1-X"';
  assert.deepEqual(split('| T1-low | MUST | x | a, b | - | - |', '| T1-X | MUST | y | c, d | - | - |'), refused(five));
  assert.deepEqual(split('| T1-low | MUST | x | a, b | - | - |', '| T1-X | MUST | y | c, d, e, f | - | - |'), refused(`${five} and 2 more`));
  const shipped = '| T1-EXAMPLE-IMPL | MUST | <one-line output> | T1-EXAMPLE-CONTRACT | W1 | - |';
  assert.deepEqual(split(shipped), ['needs-clarification', 'fail', 'block', 'T1/T2 plan has no card rows in the task split table', ['How is the work split into cards?']]);
  assert.deepEqual(split(shipped, '| T1-X | MUST | x | - | - | - |', ' | T1-low | MUST | not read | a | - | - |'), admitted);
});

test('parsePlanCards reads the task split table', () => {
  const rows = parsePlanCards(renderPlan(full));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { id: 'T1-STATUS-API', priority: 'MUST', output: 'status endpoint', dependsOn: [], parallelWindow: 'W1', freezePoint: true });
  assert.deepEqual(rows[1]?.dependsOn, ['T1-STATUS-API']);
  assert.equal(rows[1]?.freezePoint, false);
  assert.deepEqual(parsePlanCards(renderPlan(base)), []);
});

test('T0-PLAN-TABLE-ESCAPED-PIPES acceptance 1: an escaped pipe stays in its cell, and a row with no closing pipe keeps its last cell', () => {
  const fields = (text: string) => parsePlanCards(text).map((r) => [r.id, r.output, r.dependsOn, r.parallelWindow, r.freezePoint]);
  const rows = ['| T1-CONTRACT | MUST | Contract | - | - | yes', '| T1-IMPL | MUST | Support A \\| B | T1-CONTRACT | W1 | yes |', '| T1-TAIL | MUST | Tail | - | - | yes \\|', '| T1-EVEN | MUST | C:\\dir\\\\| - | W2 | - |', '| T1-ODD | MUST | a\\\\\\| b | - | W3 | - |'];
  const plan = installed.replace(/\| T1-EXAMPLE-CONTRACT [^\n]*\n\| T1-EXAMPLE-IMPL [^\n]*/, rows.join('\n'));
  assert.notEqual(plan, installed);
  assert.deepEqual(fields(plan), [
    ['T1-CONTRACT', 'Contract', [], undefined, true],
    ['T1-IMPL', 'Support A | B', ['T1-CONTRACT'], 'W1', true],
    ['T1-TAIL', 'Tail', [], undefined, true],
    ['T1-EVEN', 'C:\\dir\\\\', [], 'W2', false],
    ['T1-ODD', 'a\\\\| b', [], 'W3', false],
  ]);
  assert.deepEqual(fields(installed), [['T1-EXAMPLE-CONTRACT', '<one-line output>', [], undefined, true], ['T1-EXAMPLE-IMPL', '<one-line output>', ['T1-EXAMPLE-CONTRACT'], 'W1', false]]);
});

test('T0-PLAN-CLOSED-TBD acceptance 1', () => {
  const outcome = (risks: string[]) => {
    const r = evaluatePlanReadiness(renderPlan({ ...base, risks }), { light: true });
    return [r.overall, r.gates.find((g) => g.gateId === 3)?.finding];
  };
  const cases: Array<[string[], string | undefined]> = [
    [['cache size [TBD: ]'], 'TBD'],
    [['cache size [TBD: \t ]'], 'TBD'],
    [['cache size [TBD:]'], 'TBD'],
    [['cache size [TBD: which\ncache backend?]'], 'TBD'],
    [['cache size [TBD: which\r\ncache backend?]'], 'TBD'],
    [['cache size [TBD: which\rcache backend?]'], 'TBD'],
    [['cache size [TBD: which\u2028cache backend?]'], 'TBD'],
    [['cache size [TBD: which\u2029cache backend?]'], 'TBD'],
    [['cache size [TBD: which cache backend?', 'the [L2] cache can go stale.'], 'TBD'],
    [['cache size [TBD: which [TBD: cache backend?]'], 'TBD'],
    [['cache size [TBD: which [L2] cache?]'], 'TBD'],
    [['cache size [tbd: which cache backend?]'], 'tbd'],
    [['[TBD: which backend?]FIXME'], 'FIXME'],
    [['cache size [TBD: which cache backend?]'], undefined],
    [['[TBD: which backend?][TBD: which size?] for the cache'], undefined],
  ];
  for (const [risks, marker] of cases) assert.deepEqual(outcome(risks), marker ? ['needs-clarification', `open marker "${marker}"`] : ['admit', undefined], JSON.stringify(risks));
});
