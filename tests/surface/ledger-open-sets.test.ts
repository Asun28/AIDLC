// Card T0-LEDGER-OPEN-SETS: src/coordination/reconcile.ts exports the two open-status sets of the operation ledger, frozen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as reconcile from '../../src/coordination/reconcile.ts';

const sets = reconcile as unknown as Record<string, unknown>;

test('reconcile.ts exports OPEN_OPERATION_STATUSES (intended, issued, running, UNKNOWN) and OPEN_PAST_INTENT_STATUSES (issued, running, UNKNOWN), both frozen', () => {
  assert.deepEqual(
    { open: sets.OPEN_OPERATION_STATUSES, pastIntent: sets.OPEN_PAST_INTENT_STATUSES, frozen: [Object.isFrozen(sets.OPEN_OPERATION_STATUSES), Object.isFrozen(sets.OPEN_PAST_INTENT_STATUSES)] },
    { open: ['intended', 'issued', 'running', 'UNKNOWN'], pastIntent: ['issued', 'running', 'UNKNOWN'], frozen: [true, true] },
  );
});
