import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as types from '../../src/core/types.ts';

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
