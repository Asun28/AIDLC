// Card T0-GRACE-STORED-GE (issue 540 part a): the card grace ends at the card deadline plus the goal's stored graceMs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, T0 } from './_harness.ts';
import { addMs } from '../../src/core/types.ts';

/** `card next` at the card deadline plus `afterMs` on a goal with graceMs 60000 and one UNKNOWN operation of the card. */
function nextAfterDeadline(afterMs: number) {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T0-GS', title: 'grace stored', allowPaths: ['src/gs.ts'] });
    const goal = goalForCards(fx, ['T0-GS']);
    fx.store.updateGoal(goal.id, (g) => ({ ...g!, deadlines: { ...g!.deadlines, graceMs: 60_000 } }));
    const run = fx.controller.ensureCardRun(fx.goal(goal.id), 'T0-GS');
    const { id: opId } = fx.ops.recordIntent({ kind: 'merge', goalId: goal.id, cardId: 'T0-GS', target: 'main', candidateDigest: 'sha-1', ownerGeneration: 0, timeoutMs: 60_000, effects: ['merge'] }, T0);
    fx.ops.markIssued(opId, undefined, T0);
    fx.ops.markResult(opId, 'UNKNOWN', {}, T0);
    const at = fx.advance(Date.parse(addMs(run.deadline, afterMs)) - Date.parse(fx.now()));
    const r = fx.runner().next(fx.goal(goal.id), fx.card('T0-GS'), fx.store.getCardRun(goal.id, 'T0-GS')!);
    return { kind: r.directive.kind, state: r.run.state, stop: r.run.stop, opId, at };
  } finally {
    fx.cleanup();
  }
}

test('[R1] a card run with an UNKNOWN operation ends its grace at the card deadline plus the goal graceMs', async (t) => {
  await t.test('at the card deadline plus 59999 ms, card next waits', () => {
    const r = nextAfterDeadline(59_999);
    assert.deepEqual({ kind: r.kind, state: r.state, stop: r.stop }, { kind: 'wait', state: 'WAIT', stop: undefined });
  });
  await t.test('at the card deadline plus 60000 ms, card next stops for time and lists the operation', () => {
    const r = nextAfterDeadline(60_000);
    const stop = { reason: 'time', detail: 'reconciliation grace expired; outcomes remain UNKNOWN', nextAction: 'hand off the exact environment and unresolved operation ids to the named owner', global: true, unresolvedOperations: [r.opId], at: r.at };
    assert.deepEqual({ kind: r.kind, state: r.state, stop: r.stop }, { kind: 'stop', state: 'STOP', stop });
  });
});
