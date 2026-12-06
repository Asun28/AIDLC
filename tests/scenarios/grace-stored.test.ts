// Card T0-GRACE-STORED-GE (issue 540 part a): the card runner ends the reconciliation grace of a card run with an UNKNOWN
// operation at the card deadline plus the goal's stored `deadlines.graceMs`, not the 5-minute default.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, T0 } from './_harness.ts';
import { addMs } from '../../src/core/types.ts';

const CARD = 'T0-GS';
const GRACE_MS = 60_000;

/** `card next` at the card deadline plus `afterMs` on a goal whose stored grace is 60000 ms, with one UNKNOWN operation. */
function nextAfterDeadline(afterMs: number): { kind: string; state: string; stop: unknown; opId: string; deadline: string; at: string } {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: CARD, title: 'grace stored', allowPaths: ['src/gs.ts'] });
    const goal = goalForCards(fx, [CARD]);
    fx.store.updateGoal(goal.id, (g) => ({ ...g!, deadlines: { ...g!.deadlines, graceMs: GRACE_MS } }));
    const run = fx.controller.ensureCardRun(fx.goal(goal.id), CARD);
    const { id: opId } = fx.ops.recordIntent({ kind: 'merge', goalId: goal.id, cardId: CARD, target: 'main', candidateDigest: 'sha-1', ownerGeneration: 0, timeoutMs: 60_000, effects: ['merge'] }, T0);
    fx.ops.markIssued(opId, undefined, T0);
    fx.ops.markResult(opId, 'UNKNOWN', {}, T0);
    const at = addMs(run.deadline, afterMs);
    fx.advance(Date.parse(at) - Date.parse(fx.now()));
    const r = fx.runner().next(fx.goal(goal.id), fx.card(CARD), fx.store.getCardRun(goal.id, CARD)!);
    return { kind: r.directive.kind, state: r.run.state, stop: r.run.stop, opId, deadline: run.deadline, at };
  } finally {
    fx.cleanup();
  }
}

test('[R1] a card run with an UNKNOWN operation ends its grace at the card deadline plus the goal graceMs', async (t) => {
  await t.test('at the card deadline plus 59999 ms, card next waits', () => {
    const r = nextAfterDeadline(GRACE_MS - 1);
    assert.deepEqual({ kind: r.kind, state: r.state, stop: r.stop }, { kind: 'wait', state: 'WAIT', stop: undefined });
  });
  await t.test('at the card deadline plus 60000 ms, card next stops for time and lists the operation', () => {
    const r = nextAfterDeadline(GRACE_MS);
    assert.equal(r.kind, 'stop');
    assert.equal(r.state, 'STOP');
    assert.deepEqual(r.stop, {
      reason: 'time',
      detail: 'reconciliation grace expired; outcomes remain UNKNOWN',
      nextAction: 'hand off the exact environment and unresolved operation ids to the named owner',
      global: true,
      unresolvedOperations: [r.opId],
      at: r.at,
    });
  });
});
