// Card T1-AMBITION-ASSESSMENT: validateAmbitionAssessment accepts the shape of plans/ambition-step.md section 6 and reports each breach of V1, V3, V4, V7 and V8 as `<rule> <path>`.
// Card T1-AMBITION-ASSESSMENT-RULES: it takes the goal context and reports each breach of V2, V5, V6, V9, V10 and V11.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAmbitionAssessment } from '../../src/artifacts/ambition.ts';

type Obj = Record<string, any>;
/** The request text has runs of tabs, spaces and a line feed; HASH is its SHA-256 and EMPTY_HASH the SHA-256 of the empty text. */
const REQUEST = 'Please keep\tthe  budget\nand ship.';
const HASH = 'fe9bd72631fda84e7080cc9d68e983b0972cd88da0c69f5d611ffae71555cec3', EMPTY_HASH = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
type Ctx = { goalId: string; generation: number; revision: number; requestText: string; cards?: Record<string, number[]> };
const ctx = (): Ctx => ({ goalId: 'g-20261209000000-abcdef', generation: 0, revision: 0, requestText: REQUEST });
const base = (): Obj => ({ binding: { goalId: 'g-20261209000000-abcdef', generation: 0, revision: 0, requestHash: HASH }, outcome: 'outcome', types: [], targets: [], preserved: [{ requirement: 'keep the budget', kept: 'card budget field' }] });
const target = (id: string, type: string, rung: number, kind: string, more: Obj): Obj =>
  ({ id, type, rung, aim: 'aim', gap: 'gap', rawInput: 'raw', method: 'method', judge: { kind, inputs: 'fixture', procedure: 'node --test', pass: 'exit 0' }, ...more });
const t1 = (type = 'depth', kind = 'test'): Obj => target('t1', type, 1, kind, { access: { available: true }, disposition: 'within-scope', acceptance: ['T1-X#1'] });
const t2 = (kind = 'owner-check', disposition = 'deferred'): Obj => target('t2', 'range', 2, kind, { access: { available: false, missing: 'prod data', fallback: 't1' }, disposition, acceptance: [] });
const twoRungs = (): Obj => ({ ...base(), types: ['depth', 'range'], targets: [t1(), t2()] });

const valid: Array<[string, () => Obj]> = [
  ['(a) no type, a noneReason, no target', () => ({ ...base(), noneReason: 'no cited gap' })],
  ['(b) one depth target, within-scope, access available', () => ({ ...base(), types: ['depth'], targets: [t1()] })],
  ['(c) a within-scope rung 1 and a deferred rung 2 without access', twoRungs],
  ['altitude, measurement, external-check and owner-decision', () => ({ ...base(), types: ['altitude', 'range'], targets: [t1('altitude', 'measurement'), t2('external-check', 'owner-decision')] })],
];
for (const [name, make] of valid)
  test(`acceptance 1: ${name} returns ok with the parsed assessment [R1]`, () => assert.deepEqual(validateAmbitionAssessment(make(), ctx()), { ok: true, assessment: make() }));

/** [row name, a change of a fresh value, the expected problem]; a function that returns a value replaces the whole value. */
type Row = [string, (v: Obj) => unknown, string];
const rows: Row[] = [
  ['undefined', () => undefined, 'V1 value'],
  ['null', () => null, 'V1 value'],
  ['an array', () => [], 'V1 value'],
  ['a string', () => 'assessment', 'V1 value'],
  ['a top-level key budget', (v) => { v.budget = 135; }, 'V1 budget'],
  ['a target key permissions', (v) => { v.targets[0].permissions = ['push']; }, 'V1 targets[0].permissions'],
  ['a judge key score', (v) => { v.targets[0].judge.score = 1; }, 'V1 targets[0].judge.score'],
  ['a binding key owner', (v) => { v.binding.owner = 'me'; }, 'V1 binding.owner'],
  ['targets as an object', (v) => { v.targets = { t1: v.targets[0] }; }, 'V1 targets'],
  ['disposition later', (v) => { v.targets[0].disposition = 'later'; }, 'V1 targets[0].disposition'],
  ["access { available: 'no' }", (v) => { v.targets[0].access = { available: 'no' }; }, 'V1 targets[0].access.available'],
  ['binding.generation -1', (v) => { v.binding.generation = -1; }, 'V1 binding.generation'],
  ['binding.revision 1.5', (v) => { v.binding.revision = 1.5; }, 'V1 binding.revision'],
  ['an acceptance entry without an item number', (v) => { v.targets[0].acceptance = ['T1-X']; }, 'V1 targets[0].acceptance[0]'],
  ['an acceptance entry with item number 0', (v) => { v.targets[0].acceptance = ['T1-X#0']; }, 'V1 targets[0].acceptance[0]'],
  ['an acceptance entry with text after the item number', (v) => { v.targets[0].acceptance = ['T1-X#1 ']; }, 'V1 targets[0].acceptance[0]'],
  ['an acceptance entry with text before the card id', (v) => { v.targets[0].acceptance = ['see T1-X#1']; }, 'V1 targets[0].acceptance[0]'],
  ['an available access key missing', (v) => { v.targets[0].access.missing = 'x'; }, 'V1 targets[0].access.missing'],
  ['an available access key fallback', (v) => { v.targets[0].access.fallback = 't2'; }, 'V1 targets[0].access.fallback'],
  ['an unavailable access without missing', (v) => { delete v.targets[1].access.missing; }, 'V3 targets[1].access.missing'],
  ['an unavailable access with a key reason and without missing', (v) => { v.targets[1].access = { available: false, reason: 'x' }; }, 'V3 targets[1].access.missing'],
  ['an available access key missing that is blank', (v) => { v.targets[0].access.missing = ' '; }, 'V1 targets[0].access.missing'],
  ['an available access key missing that is a number', (v) => { v.targets[0].access.missing = 3; }, 'V1 targets[0].access.missing'],
  ['access null', (v) => { v.targets[0].access = null; }, 'V1 targets[0].access'],
  ["access { available: 'no' } with a key permissions", (v) => { v.targets[0].access = { available: 'no', permissions: ['push'] }; }, 'V1 targets[0].access.permissions'],
  ['a preserved key note', (v) => { v.preserved[0].note = 'x'; }, 'V1 preserved[0].note'],
  ['an unavailable access key reason', (v) => { v.targets[1].access.reason = 'x'; }, 'V1 targets[1].access.reason'],
  ['a top-level key named V9', (v) => { v.V9 = 'x'; }, 'V1 V9'],
  ...(['outcome', 'targets[0].id', 'targets[0].aim', 'targets[0].gap', 'targets[0].rawInput', 'targets[0].method', 'targets[0].judge.inputs', 'targets[0].judge.procedure', 'targets[0].judge.pass', 'targets[1].access.missing', 'preserved[0].requirement', 'preserved[0].kept']
    .map((field): Row => [`${field} blank`, (v) => { set(v, field, ' '); }, `V3 ${field}`])),
  ['noneReason blank', () => ({ ...base(), noneReason: ' ' }), 'V3 noneReason'],
  ['outcome absent', (v) => { delete v.outcome; }, 'V3 outcome'],
  ["types ['speed']", (v) => { v.types = ['speed']; }, 'V4 types[0]'],
  ["types ['depth', 'depth']", (v) => { v.types = ['depth', 'depth']; }, 'V4 types[1]'],
  ["types ['depth', 'depth', 'speed']", (v) => { v.types = ['depth', 'depth', 'speed']; }, 'V4 types[1]'],
  ['a target type speed', (v) => { v.targets[0].type = 'speed'; }, 'V4 targets[0].type'],
  ['two targets with one id', (v) => { v.targets[1].id = 't1'; }, 'V7 targets[1].id'],
  ['two targets with one id and a numeric aim', (v) => { v.targets[1].id = 't1'; v.targets[1].aim = 5; }, 'V7 targets[1].id'],
  ['rung 0', (v) => { v.targets[0].rung = 0; }, 'V7 targets[0].rung'],
  ['rung 1.5', (v) => { v.targets[0].rung = 1.5; }, 'V7 targets[0].rung'],
  ["rung '1'", (v) => { v.targets[0].rung = '1'; }, 'V7 targets[0].rung'],
  ['judge.kind self-assessment', (v) => { v.targets[0].judge.kind = 'self-assessment'; }, 'V8 targets[0].judge.kind'],
  ['judge.kind absent', (v) => { delete v.targets[0].judge.kind; }, 'V8 targets[0].judge.kind'],
];

/** Sets the field at a path such as `targets[0].judge.pass`. */
const set = (v: Obj, field: string, value: unknown, keys = field.split(/[.[\]]+/)): void => { keys.slice(0, -1).reduce((o, k) => o[k], v)[keys.at(-1)!] = value; };

for (const [name, change, problem] of rows) {
  test(`acceptance 2-4: ${name} is refused with the problem ${problem} [R2]`, () => {
    const v = twoRungs(), changed = change(v), result = validateAmbitionAssessment(changed === undefined && change.length === 1 ? v : changed, ctx());
    assert.ok(!result.ok && result.problems.includes(problem), `${problem} not in ${JSON.stringify(result)}`);
  });
}

test('acceptance 4: two null targets give V1 and no V7, as they share no id [R6]', () => {
  assert.deepEqual(validateAmbitionAssessment({ ...twoRungs(), targets: [null, null] }, ctx()), { ok: false, problems: ['V1 targets[0]', 'V1 targets[1]'] });
});

const ws = (id: string): Obj => ({ ...t1(), id });
const proposal = (id: string, disposition = 'deferred'): Obj => ({ ...t2('owner-check', disposition), id });
/** [row name, a change of a fresh value and context c, the rule of every problem or ok, the requirement]; a returned value replaces the value. */
type RelRow = [string, (v: Obj, c: Ctx) => Obj | void, string];
const relRows: RelRow[] = [
  ['(b) with context.cards that hold its entry', (_v, c) => { c.cards = { 'T1-X': [1] }; return { ...base(), types: ['depth'], targets: [t1()] }; }, 'ok [R1]'],
  ['another goalId', (v) => { v.binding.goalId = 'g-20261209000000-fedcba'; }, 'V2 [R2]'],
  ['generation plus 1', (v) => { v.binding.generation = 1; }, 'V2 [R2]'],
  ['revision plus 1', (_v, c) => { c.revision = 1; }, 'V2 [R2]'],
  ['the hash of another text', (v) => { v.binding.requestHash = EMPTY_HASH; }, 'V2 [R2]'],
  ['the right hash in upper case', (v) => { v.binding.requestHash = HASH.toUpperCase(); }, 'V2 [R2]'],
  ['empty types without noneReason', () => base(), 'V5 [R3]'],
  ['empty types with one target', () => ({ ...base(), noneReason: 'no cited gap', targets: [t1()] }), 'V5 [R3]'],
  ["a target of type range with types ['depth']", (v) => { v.types = ['depth']; }, 'V5 [R3]'],
  ["types ['depth', 'range'] with depth targets only", (v) => { v.targets[1].type = 'depth'; }, 'V5 [R3]'],
  ['four within-scope targets', (v) => { v.types = ['depth']; v.targets = [t1(), ws('t3'), ws('t4'), ws('t5')]; }, 'V6 [R4]'],
  ['two deferred targets', (v) => { v.targets.push(proposal('t3')); }, 'V6 [R4]'],
  ['one deferred and one owner-decision target', (v) => { v.targets.push(proposal('t3', 'owner-decision')); }, 'V6 [R4]'],
  ['three within-scope targets with one deferred', (v) => { v.targets.push(ws('t3'), ws('t4')); }, 'V6 [R4]'],
  ['three targets in all with one deferred', (v) => { v.targets.push(ws('t3')); }, 'ok [R4]'],
  ['within-scope with unavailable access and no fallback', (v) => { v.targets[1].disposition = 'within-scope'; delete v.targets[1].access.fallback; }, 'V9 [R5]'],
  ['fallback its own id', (v) => { v.targets[1].access.fallback = 't2'; }, 'V9 [R5]'],
  ['fallback a target of the same rung', (v) => { v.targets[1].rung = 1; }, 'V9 [R5]'],
  ['fallback a target of a higher rung', (v) => { v.targets[0].rung = 3; }, 'V9 [R5]'],
  ['fallback an unknown id', (v) => { v.targets[1].access.fallback = 't9'; }, 'V9 [R5]'],
  ['a deferred target with unavailable access and no fallback', (v) => { delete v.targets[1].access.fallback; }, 'ok [R5]'],
  ['a deferred target with one entry', (v) => { v.targets[1].acceptance = ['T1-X#1']; }, 'V10 [R6]'],
  ['an owner-decision target with one entry', (v) => { v.targets[1].disposition = 'owner-decision'; v.targets[1].acceptance = ['T1-X#1']; }, 'V10 [R6]'],
  ['with context.cards, a within-scope target with no entry', (v, c) => { c.cards = { 'T1-X': [1, 2] }; v.targets[0].acceptance = []; }, 'V10 [R7]'],
  ['with context.cards, an entry for a card outside it', (v, c) => { c.cards = { 'T1-X': [1, 2] }; v.targets[0].acceptance = ['T1-Y#1']; }, 'V10 [R7]'],
  ['with context.cards, an entry for item 9 of a card with items 1 and 2', (v, c) => { c.cards = { 'T1-X': [1, 2] }; v.targets[0].acceptance = ['T1-X#9']; }, 'V10 [R7]'],
  ...['T0-A', 'T0-A#', 'T0-A#x', 'T0-A#01'].map((entry): RelRow =>
    [`with context.cards, the entry ${entry}`, (v, c) => { c.cards = { 'T0-A': [1] }; v.targets[0].acceptance = [entry]; }, 'V10 [R7]']),
  ['without context.cards, a within-scope target with no entry', (v) => { v.targets[0].acceptance = []; }, 'ok [R7]'],
  ['empty preserved', (v) => { v.preserved = []; }, 'V11 [R8]'],
  ['a requirement the request does not hold', (v) => { v.preserved[0].requirement = 'keep the deadline'; }, 'V11 [R8]'],
  ['a requirement that differs in letter case', (v) => { v.preserved[0].requirement = 'Keep the budget'; }, 'V11 [R8]'],
  ['a requirement that differs only in runs of spaces, tabs and line feeds', (v) => { v.preserved[0].requirement = 'keep \t the\n\nbudget'; }, 'ok [R8]'],
];
for (const [name, change, expected] of relRows) {
  const [rule, tag] = expected.split(' ');
  test(`acceptance 1-6: ${name} gives ${rule} ${tag}`, () => {
    const v = twoRungs(), c = ctx(), result = validateAmbitionAssessment(change(v, c) ?? v, c);
    if (rule === 'ok') assert.ok(result.ok, JSON.stringify(result));
    else assert.ok(!result.ok && result.problems.length > 0 && result.problems.every((p) => p.startsWith(`${rule} `)), JSON.stringify(result));
  });
}

test('acceptance 7: a blank outcome and a wrong goalId give a V3 problem [R9]', () => {
  const v = twoRungs(), result = validateAmbitionAssessment({ ...v, outcome: ' ', binding: { ...v.binding, goalId: 'g-other' } }, ctx());
  assert.ok(!result.ok && result.problems.some((p) => p.startsWith('V3 ')), JSON.stringify(result));
});
