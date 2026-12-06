import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as types from '../../src/core/types.ts';
import { goalForCards, makeFixture, T0, writeCard } from '../scenarios/_harness.ts';

const intent = { type: 'OPERATION_INTENT', data: { operationId: 'op-1', kind: 'merge' } } as const;

test('T0-JOURNAL-PAYLOAD-AUDIT acceptance 1: operationIdOf returns the stored operationId of any type, or undefined [R1]', () => {
  assert.deepEqual([types.operationIdOf({ operationId: 'op-1' }), types.operationIdOf({ operationId: 7 }), types.operationIdOf({})], ['op-1', 7, undefined]);
});

test('T0-JOURNAL-PAYLOAD-AUDIT acceptance 2: mergeIntentOperation returns the string operationId of a merge intent, else undefined [R2]', () => {
  const read = ([
    intent,
    { type: 'OPERATION_INTENT', data: { operationId: 'op-1', kind: 'deploy' } },
    { type: 'OPERATION_INTENT', data: { operationId: 7, kind: 'merge' } },
    { type: 'OPERATION_INTENT', data: { kind: 'merge' } },
    { ...intent, type: 'OPERATION_RESULT' },
  ] as const).map((e) => types.mergeIntentOperation(e));
  assert.deepEqual(read, ['op-1', undefined, undefined, undefined, undefined]);
});

test('T0-JOURNAL-PAYLOAD-AUDIT acceptance 3: succeededResult is true only for a result or reconciliation with status succeeded [R3]', () => {
  const read = ([
    { type: 'OPERATION_RESULT', data: { status: 'succeeded' } },
    { type: 'OPERATION_RECONCILED', data: { status: 'succeeded' } },
    { type: 'OPERATION_RESULT', data: { status: 'failed' } },
    { type: 'OPERATION_RESULT', data: {} },
    { type: 'OPERATION_INTENT', data: { status: 'succeeded' } },
  ] as const).map((e) => types.succeededResult(e));
  assert.deepEqual(read, [true, true, false, false, false]);
});

test('T0-JOURNAL-PAYLOAD-GOAL acceptance 1: cardOwedEvent adds the key as eventKey, except for OPERATION_RESULT, and changes no input [R1]', () => {
  const plain = { a: 1 };
  const old = { eventKey: 'old', a: 1 };
  const op = { operationId: 'op' };
  assert.equal(JSON.stringify(types.cardOwedEvent('k', 'CARD_STATE', 2, plain)), '{"key":"k","type":"CARD_STATE","generation":2,"data":{"a":1,"eventKey":"k"}}');
  assert.equal(JSON.stringify(types.cardOwedEvent('k', 'CARD_STATE', 2, old).data), '{"eventKey":"k","a":1}');
  assert.equal(types.cardOwedEvent('k', 'OPERATION_RESULT', 2, op).data, op);
  assert.deepEqual([plain, old, op], [{ a: 1 }, { eventKey: 'old', a: 1 }, { operationId: 'op' }]);
});

test('T0-JOURNAL-PAYLOAD-GOAL acceptance 2: journalHoldsOwed matches by eventKey, or by operationId for OPERATION_RESULT [R2] [R3]', () => {
  const card = { key: 'k', type: 'CARD_STATE', generation: 0, data: {} } as const;
  const result = { key: 'k', type: 'OPERATION_RESULT', generation: 0, data: { operationId: 'op' } } as const;
  const rows: [Parameters<typeof types.journalHoldsOwed>[0], types.JournalEventType, Record<string, unknown>][] = [
    [card, 'CARD_STATE', { eventKey: 'k' }],
    [card, 'CARD_STATE', { eventKey: 'x' }],
    [card, 'NOTE', { eventKey: 'k' }],
    [result, 'OPERATION_RESULT', { operationId: 'op' }],
    [result, 'OPERATION_RECONCILED', { operationId: 'op' }],
    [result, 'OPERATION_INTENT', { operationId: 'op' }],
    [result, 'OPERATION_RESULT', { eventKey: result.key }],
    [{ ...result, data: {} }, 'OPERATION_RESULT', {}],
  ];
  assert.deepEqual(rows.map(([owed, type, data]) => types.journalHoldsOwed(owed, [{ type, data }])), [true, false, false, true, true, false, false, true]);
});

test('T0-JOURNAL-PAYLOAD-GOAL acceptance 3: leaseEventFor matches type, resource and leaseGeneration [R4]', () => {
  const takeover = { type: 'GOAL_TAKEOVER', data: { resource: 'r', leaseGeneration: 2 } } as const;
  assert.deepEqual([
    types.leaseEventFor(takeover, 'GOAL_TAKEOVER', 'r', 2),
    types.leaseEventFor({ ...takeover, type: 'NOTE' }, 'GOAL_TAKEOVER', 'r', 2),
    types.leaseEventFor(takeover, 'GOAL_TAKEOVER', 's', 2),
    types.leaseEventFor({ ...takeover, data: { resource: 'r', leaseGeneration: '2' } }, 'GOAL_TAKEOVER', 'r', 2),
  ], [true, false, false, false]);
});

test('T0-JOURNAL-PAYLOAD-GOAL acceptance 4: takeoverIntentFor matches a NOTE of the kind, lease, acquiredAt and acquirer [R5]', () => {
  const kind = 'goal-close-takeover-intent';
  const owner = { session: 's', host: 'h' };
  const at = { resource: 'r', generation: 2, acquiredAt: T0, owner };
  const data = { kind, resource: 'r', leaseGeneration: 2, acquiredAt: T0, acquirer: owner };
  const events: Parameters<typeof types.takeoverIntentFor>[0][] = [
    { type: 'NOTE', data },
    { type: 'GOAL_TAKEOVER', data },
    { type: 'NOTE', data: { ...data, kind: 'other' } },
    { type: 'NOTE', data: { ...data, resource: 's' } },
    { type: 'NOTE', data: { ...data, leaseGeneration: 3 } },
    { type: 'NOTE', data: { ...data, acquiredAt: '2026-09-11T00:00:01.000Z' } },
    { type: 'NOTE', data: { ...data, acquirer: { ...owner, session: 'x' } } },
    { type: 'NOTE', data: { ...data, acquirer: { ...owner, host: 'x' } } },
    { type: 'NOTE', data: { ...data, acquirer: null } },
  ];
  assert.deepEqual(events.map((e) => types.takeoverIntentFor(e, kind, at)), [true, false, false, false, false, false, false, false, false]);
});

test('T0-JOURNAL-PAYLOAD-GOAL acceptance 5: ensureCardRun owes one CARD_DISPATCHED and journals it with the same data [R6]', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T0-JP', title: 'journal payload' });
    const goal = goalForCards(fx, ['T0-JP']);
    const run = fx.controller.ensureCardRun(fx.goal(goal.id), 'T0-JP');
    const key = run.journalOwed?.[0]?.key ?? '';
    const data = { startedAt: T0, deadline: '2026-09-11T03:00:00.000Z', childRef: 'card:T0-JP', eventKey: key };
    assert.deepEqual(run.journalOwed, [{ key, type: 'CARD_DISPATCHED', generation: 0, data }]);
    const dispatched = fx.events(goal.id).filter((e) => e.type === 'CARD_DISPATCHED');
    assert.deepEqual(dispatched.map((e) => e.data), [data]);
    assert.deepEqual(Object.keys(dispatched[0]?.data ?? {}), ['startedAt', 'deadline', 'childRef', 'eventKey']);
  } finally {
    fx.cleanup();
  }
});
