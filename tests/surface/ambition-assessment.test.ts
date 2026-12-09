// Card T1-AMBITION-ASSESSMENT: validateAmbitionAssessment accepts the shape of plans/ambition-step.md section 6 and reports each breach of V1, V3, V4, V7 and V8 as `<rule> <path>`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAmbitionAssessment } from '../../src/artifacts/ambition.ts';

type Obj = Record<string, any>;
const base = (): Obj => ({ binding: { goalId: 'g-20261209000000-abcdef', generation: 0, revision: 0, requestHash: 'a'.repeat(64) }, outcome: 'outcome', types: [], targets: [], preserved: [{ requirement: 'keep the budget', kept: 'card budget field' }] });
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
  test(`acceptance 1: ${name} returns ok with the parsed assessment [R1]`, () => assert.deepEqual(validateAmbitionAssessment(make()), { ok: true, assessment: make() }));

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
    const v = twoRungs(), changed = change(v), result = validateAmbitionAssessment(changed === undefined && change.length === 1 ? v : changed);
    assert.ok(!result.ok && result.problems.includes(problem), `${problem} not in ${JSON.stringify(result)}`);
  });
}

test('acceptance 4: two null targets give V1 and no V7, as they share no id [R6]', () => {
  assert.deepEqual(validateAmbitionAssessment({ ...twoRungs(), targets: [null, null] }), { ok: false, problems: ['V1 targets[0]', 'V1 targets[1]'] });
});
