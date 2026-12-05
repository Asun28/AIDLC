import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mapRevision } from '../../src/core/amendments.ts';

describe('amendments (Q5)', () => {
  test('Q5: mapRevision maps superseded cards, records removals and retains unaffected evidence', () => {
    const m = mapRevision(['T1-A', 'T1-B', 'T1-C'], ['T1-A', 'T1-D'], { 'T1-B': 'T1-D' });
    assert.deepEqual(m.supersededCards, { 'T1-B': 'T1-D' });
    assert.deepEqual(m.removedCards, ['T1-C']);
    assert.deepEqual(m.retainedEvidenceFor, ['T1-A']);
  });
});
