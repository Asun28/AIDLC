// Card T0-AMBITION-NONE-REASON (issue 987): rule V5 of plans/ambition-step.md, "`noneReason` is present exactly when `types` is
// empty, and then `targets` is empty", refuses a noneReason next to a non-empty types list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { validateAmbitionAssessment } from '../../src/artifacts/ambition.ts';

type Obj = Record<string, unknown>;
const REQUEST = 'keep the budget';
const ctx = { goalId: 'g-20261210000000-abcdef', generation: 0, revision: 0, requestText: REQUEST };
const binding = { goalId: ctx.goalId, generation: 0, revision: 0, requestHash: createHash('sha256').update(REQUEST, 'utf8').digest('hex') };
const base = (): Obj => ({ binding, outcome: 'outcome', types: [], targets: [], preserved: [{ requirement: REQUEST, kept: 'card budget field' }] });
const target = (id: string, type: string): Obj => ({ id, type, rung: 1, aim: 'aim', gap: 'gap', rawInput: 'raw', method: 'method', judge: { kind: 'test', inputs: 'i', procedure: 'p', pass: 'x' }, access: { available: true }, disposition: 'within-scope', acceptance: [] });
/** The problems of `value`, or `ok`. */
const problems = (value: Obj): string[] | 'ok' => {
  const r = validateAmbitionAssessment(value, ctx);
  return r.ok ? 'ok' : r.problems;
};

test('T0-AMBITION-NONE-REASON acceptance 1: a noneReason next to a non-empty types list is refused with V5 noneReason alone [R1]', () => {
  const rows: Obj[] = [
    { ...base(), types: ['depth'], noneReason: 'no cited gap', targets: [target('t1', 'depth')] },
    { ...base(), types: ['depth', 'range'], noneReason: 'no cited gap', targets: [target('t1', 'depth'), target('t2', 'range')] },
    { ...base(), types: ['altitude'], noneReason: 'x', targets: [target('a', 'altitude')] },
  ];
  assert.deepEqual(rows.map(problems), rows.map(() => ['V5 noneReason']));
});

test('T0-AMBITION-NONE-REASON acceptance 2: with no target, a noneReason next to a type gives V5 noneReason and the V5 of the type without a target [R1] [R2]', () => {
  assert.deepEqual(problems({ ...base(), types: ['depth'], noneReason: 'no cited gap' }), ['V5 noneReason', 'V5 types[0]']);
});

test('T0-AMBITION-NONE-REASON acceptance 3: the other V5 directions decide as on main [R2]', () => {
  assert.deepEqual([
    problems({ ...base(), noneReason: 'no cited gap' }),
    problems({ ...base(), types: ['depth'], targets: [target('t1', 'depth')] }),
    problems(base()),
    problems({ ...base(), noneReason: 'no cited gap', targets: [target('t1', 'depth')] }),
  ], ['ok', 'ok', ['V5 types'], ['V5 targets[0].type']]);
});
