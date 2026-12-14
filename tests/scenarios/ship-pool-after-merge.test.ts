/** Card T0-SHIP-POOL-AFTER-MERGE (issue 1033): a merged ship whose pool request completion is refused `LOCKED` still records the merge. */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { candidateShaFor, goalForCards, makeFixture, writeCard, T0 } from './_harness.ts';
import { cleanup } from '../infra/helpers.ts';
import { deadPid } from '../infra/dead-pid.ts';
import { hostName } from '../../src/state/paths.ts';
import { ReviewQueue } from '../../src/coordination/review-queue.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { DryRunShipPath, type ShipOutcomeClass, type ShipRequest, type ShipResult } from '../../src/delivery/ship.ts';

const CARD = 'T1-POOL-LOCK';

/** The card at SHIP under a dead actor pid; another lane takes the queue lock while the ship runs, as in issue 1033. */
function atShip(t: TestContext, outcome: ShipOutcomeClass) {
  const fx = makeFixture({ actor: { session: 'lane-A', pid: deadPid(), processStart: T0, host: hostName() } });
  t.after(() => cleanup(fx.tmp));
  writeCard(fx, { id: CARD, title: 'ship meets the queue lock' });
  const goal = goalForCards(fx, [CARD]);
  const lock = path.join(fx.paths.reviewQueue, '_queue.json.lock');
  const shipPath = new (class extends DryRunShipPath {
    override ship(req: ShipRequest): ShipResult {
      writeFileSync(lock, `pid=${process.pid} at=${T0} nonce=other-lane`);
      return super.ship(req);
    }
  })([outcome]);
  const runner = new CardRunner({ ...fx.deps, queue: new ReviewQueue(fx.paths.reviewQueue, { timeoutMs: 50 }), shipPath });
  const card = fx.card(CARD);
  const r = runner.next(fx.goal(goal.id), card, runner.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), CARD)).run);
  runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod', redReceipt: 'red', candidateSha: candidateShaFor(CARD) });
  const request = () => fx.queue.list('default').find((q) => q.requesters.includes(`${goal.id}:${CARD}`))!;
  const ship = () => runner.next(fx.goal(goal.id), card, fx.store.getCardRun(goal.id, CARD)!);
  /** The recovery note of R2: the key, the refusal, and the release to run; the refusal text after the lock owner depends on the lock age. */
  const named = (narration: string) => {
    const tail = narration.slice(narration.indexOf(' The review-pool request '));
    assert.ok(tail.startsWith(` The review-pool request ${request().key} was not completed (LOCKED: locked by another writer (pid=${process.pid} at=${T0} nonce=other-lane)`), narration);
    assert.ok(tail.endsWith(`_queue.json)). Once this process has exited, \`aidlc review release ${request().key} --reason "<why>"\` frees its slot if it is still running.`), narration);
  };
  return { fx, goalId: goal.id, lock, ship, next: () => fx.runner().next(fx.goal(goal.id), card, fx.store.getCardRun(goal.id, CARD)!), request, named };
}

test('T0-SHIP-POOL-AFTER-MERGE acceptance 1: a merged ship records the merge, names the request, and the release it names frees the slot [R1] [R2]', (t) => {
  const { fx, goalId, lock, ship, next, request, named } = atShip(t, 'merged');
  const shipped = ship();
  assert.deepEqual([shipped.directive.kind, shipped.run.state, shipped.run.mergeVerified], ['close', 'CLOSE', true]);
  named(shipped.directive.narration);
  assert.deepEqual(fx.ops.list({ cardId: CARD }).map((o) => o.status), ['succeeded']);
  assert.equal(fx.events(goalId).filter((e) => e.type === 'OPERATION_RESULT' && e.data['status'] === 'succeeded').length, 1);
  assert.deepEqual([request().state, request().slotOwner?.pid], ['running', deadPid()]);
  rmSync(lock);
  assert.equal(next().directive.kind, 'close');
  assert.equal(fx.queue.release(request().key, 'the ship ended').state, 'cancelled');
  assert.deepEqual(fx.queue.pool('default').active, []);
});

test('T0-SHIP-POOL-AFTER-MERGE acceptance 2: a merge-unconfirmed ship records its result and names the request [R1] [R2]', (t) => {
  const { fx, ship, request, named } = atShip(t, 'merge-unconfirmed');
  const shipped = ship();
  named(shipped.directive.narration);
  assert.deepEqual(fx.ops.list({ cardId: CARD }).map((o) => o.status), ['succeeded']);
  assert.equal(request().state, 'running');
});

test('T0-SHIP-POOL-AFTER-MERGE acceptance 3: a ship that did not merge still throws the refusal [R3]', (t) => {
  const { fx, ship, request } = atShip(t, 'dod-failed');
  assert.throws(ship, /LOCKED: locked by another writer/);
  assert.deepEqual(fx.ops.list({ cardId: CARD }).map((o) => o.status), ['issued']);
  assert.equal(request().state, 'running');
});
