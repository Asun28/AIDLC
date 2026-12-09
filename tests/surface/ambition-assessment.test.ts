// Card T1-AMBITION-ASSESSMENT: validateAmbitionAssessment accepts the shape of plans/ambition-step.md section 6 and reports each breach of V1, V3, V4, V7 and V8 as `<rule> <path>`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAmbitionAssessment } from '../../src/artifacts/ambition.ts';

type Obj = Record<string, any>;
const binding = { goalId: 'g-20261209000000-abcdef', generation: 0, revision: 0, requestHash: 'a'.repeat(64) };
const preserved = [{ requirement: 'keep the budget', kept: 'card budget field' }];
const judge = { kind: 'test', inputs: 'fixture', procedure: 'node --test', pass: 'exit 0' };
const target = (id: string, type: string, rung: number, more: Obj): Obj =>
  ({ id, type, rung, aim: 'aim', gap: 'gap', rawInput: 'raw', method: 'method', judge: { ...judge }, ...more });
const none = (): Obj => ({ binding: { ...binding }, outcome: 'outcome', types: [], noneReason: 'no cited gap', targets: [], preserved: structuredClone(preserved) });
const oneDepth = (): Obj => ({ ...none(), noneReason: undefined, types: ['depth'], targets: [target('t1', 'depth', 1, { access: { available: true }, disposition: 'within-scope', acceptance: ['T1-X#1'] })] });
const twoRungs = (): Obj => {
  const v = oneDepth();
  delete v.noneReason;
  v.types = ['depth', 'range'];
  v.targets.push(target('t2', 'range', 2, { access: { available: false, missing: 'prod data', fallback: 't1' }, disposition: 'deferred', acceptance: [] }));
  return v;
};

for (const [name, make] of [['(a) no type, a noneReason, no target', none], ['(c) a within-scope rung 1 and a deferred rung 2 without access', twoRungs]] as const) {
  test(`acceptance 1: ${name} returns ok with the parsed assessment [R1]`, () => {
    const value = make();
    assert.deepEqual(validateAmbitionAssessment(value), { ok: true, assessment: structuredClone(value) });
  });
}
test('acceptance 1: (b) one depth target, within-scope, access available returns ok with the parsed assessment [R1]', () => {
  const value = oneDepth();
  delete value.noneReason;
  assert.deepEqual(validateAmbitionAssessment(value), { ok: true, assessment: structuredClone(value) });
});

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
  ...(['outcome', 'targets[0].id', 'targets[0].aim', 'targets[0].gap', 'targets[0].rawInput', 'targets[0].method', 'targets[0].judge.inputs', 'targets[0].judge.procedure', 'targets[0].judge.pass', 'targets[1].access.missing', 'preserved[0].requirement', 'preserved[0].kept']
    .map((field): Row => [`${field} blank`, (v) => { set(v, field, ' '); }, `V3 ${field}`])),
  ['noneReason blank', () => ({ ...none(), noneReason: ' ' }), 'V3 noneReason'],
  ['outcome absent', (v) => { delete v.outcome; }, 'V3 outcome'],
  ["types ['speed']", (v) => { v.types = ['speed']; }, 'V4 types[0]'],
  ["types ['depth', 'depth']", (v) => { v.types = ['depth', 'depth']; }, 'V4 types[1]'],
  ['a target type speed', (v) => { v.targets[0].type = 'speed'; }, 'V4 targets[0].type'],
  ['two targets with one id', (v) => { v.targets[1].id = 't1'; }, 'V7 targets[1].id'],
  ['rung 0', (v) => { v.targets[0].rung = 0; }, 'V7 targets[0].rung'],
  ['rung 1.5', (v) => { v.targets[0].rung = 1.5; }, 'V7 targets[0].rung'],
  ["rung '1'", (v) => { v.targets[0].rung = '1'; }, 'V7 targets[0].rung'],
  ['judge.kind self-assessment', (v) => { v.targets[0].judge.kind = 'self-assessment'; }, 'V8 targets[0].judge.kind'],
  ['judge.kind absent', (v) => { delete v.targets[0].judge.kind; }, 'V8 targets[0].judge.kind'],
];

/** Sets the field at a path such as `targets[0].judge.pass`. */
function set(v: Obj, field: string, value: unknown): void {
  const keys = field.replace(/\[(\d+)\]/g, '.$1').split('.');
  const last = keys.pop()!;
  keys.reduce((o, k) => o[k], v)[last] = value;
}

for (const [name, change, problem] of rows) {
  test(`acceptance 2-4: ${name} is refused with the problem ${problem} [R2]`, () => {
    const v = twoRungs();
    const changed = change(v);
    const result = validateAmbitionAssessment(changed === undefined && change.length === 1 ? v : changed);
    assert.equal(result.ok, false);
    assert.ok(!result.ok && result.problems.includes(problem), `${problem} not in ${JSON.stringify(result)}`);
  });
}
