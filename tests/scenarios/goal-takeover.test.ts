import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { actorA, actorB, goalForCards, makeFixture, writeCard } from './_harness.ts';
import { doneGoalTakeover } from '../../src/core/card-goal.ts';
import { DEFAULT_LEASE_TTL_MS } from '../../src/core/types.ts';
import { setActorForTests } from '../../src/state/journal.ts';

const CARD = 'T1-HELLO';
const MAIN = new URL('../../src/cli/main.ts', import.meta.url);

/** A RUN goal created as win-A, with every lease file and goal journal by path, then the actor set to win-B. */
function setup() {
  const fx = makeFixture({ actor: actorA });
  writeCard(fx, { id: CARD, title: 'say hello' });
  const goal = goalForCards(fx, [CARD]);
  setActorForTests(actorB);
  const files = () => [fx.paths.leases, fx.paths.journal].flatMap((dir) => (existsSync(dir) ? readdirSync(dir).map((f) => path.join(dir, f)) : []));
  const snapshot = () => Object.fromEntries(files().map((f) => [f, readFileSync(f, 'utf8')]));
  return { fx, goalId: goal.id, snapshot };
}

test('T0-CLI-PROTOCOLS-TAKEOVER acceptance 1: takeoverGoal refuses a live lease and unreconciled operations and writes nothing [R3] [R4] [R5]; 2: then takes the lease and journals GOAL_TAKEOVER [R6]', () => {
  const { fx, goalId, snapshot } = setup();
  try {
    const op = fx.ops.recordIntent({ kind: 'merge', goalId, cardId: CARD, target: 'main', candidateDigest: 'sha-1', ownerGeneration: 0, timeoutMs: 60_000, effects: ['merge'] }, fx.now());
    const before = snapshot();
    assert.throws(() => fx.controller.takeoverGoal(goalId), /still held by win-A/);
    assert.deepEqual(snapshot(), before, 'a live-lease refusal writes no lease and no journal event');
    fx.advance(DEFAULT_LEASE_TTL_MS + 1);
    assert.throws(() => fx.controller.takeoverGoal(goalId), { message: `takeover refused: old owner effects not reconciled (${op.id})` });
    assert.deepEqual(snapshot(), before, 'an unreconciled refusal writes no lease and no journal event');
    fx.ops.markResult(op.id, 'succeeded', {}, fx.now());
    const events = fx.events(goalId).length;
    const r = fx.controller.takeoverGoal(goalId);
    assert.ok('lease' in r, 'the takeover returns a lease');
    assert.equal(r.lease.generation, 1);
    assert.equal(r.lease.owner.session, 'win-B');
    assert.equal(r.lease.expiresAt, new Date(Date.parse(fx.now()) + DEFAULT_LEASE_TTL_MS).toISOString());
    assert.deepEqual(r.report, { reconciled: true, unresolvedOperations: [], note: undefined });
    const added = fx.events(goalId).slice(events);
    assert.deepEqual(added.map((e) => e.type), ['GOAL_TAKEOVER']);
    assert.deepEqual(added[0]!.data, { leaseGeneration: 1, report: { reconciled: true, unresolvedOperations: [] } });
  } finally {
    fx.cleanup();
  }
});

test('T0-CLI-PROTOCOLS-TAKEOVER acceptance 3: takeoverGoal on a DONE goal reports DONE, and on an absent goal throws, writing nothing [R1] [R2]', () => {
  const { fx, goalId, snapshot } = setup();
  try {
    const goal = fx.store.saveGoal({ ...fx.goal(goalId), state: 'DONE', terminal: true });
    const before = snapshot();
    assert.deepEqual(fx.controller.takeoverGoal(goalId), { done: { state: 'DONE', detail: doneGoalTakeover(goal) } });
    assert.deepEqual(snapshot(), before, 'a DONE takeover writes no lease and no journal event');
    assert.throws(() => fx.controller.takeoverGoal('g-absent'), { message: 'unknown goal g-absent' });
    assert.deepEqual(snapshot(), before, 'an absent goal writes nothing');
  } finally {
    fx.cleanup();
  }
});

test('T0-CLI-PROTOCOLS-TAKEOVER acceptance 4: src/cli/main.ts holds neither the refusal text nor a successor call [R8]', () => {
  const text = readFileSync(MAIN, 'utf8');
  assert.deepEqual([text.split('takeover refused').length - 1, text.split('.successor(').length - 1], [0, 0]);
});
