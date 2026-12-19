/** Card T0-SHIP-POOL-AFTER-MERGE (issue 1033): a merged ship whose pool request completion is refused `LOCKED` still records the merge. */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { candidateShaFor, goalForCards, makeFixture, writeCard, T0 } from './_harness.ts';
import { addMs, type JournalEvent } from '../../src/core/types.ts';
import { OperationLedger } from '../../src/coordination/reconcile.ts';
import { cleanup } from '../infra/helpers.ts';
import { deadPid } from '../infra/dead-pid.ts';
import { hostName, shortKey } from '../../src/state/paths.ts';
import { ReviewQueue, type ReleaseOptions } from '../../src/coordination/review-queue.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { settleShipRequest, type ClosureDeps } from '../../src/loop/card-closure.ts';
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
  /** `card close` with these flags on the runner whose queue waits 50 ms for its lock. */
  const closeWith = (flags: Record<string, boolean>) => runner.markClosure(fx.goal(goal.id), card, fx.store.getCardRun(goal.id, CARD)!, flags, { skipped: 'no rule' });
  return { fx, goalId: goal.id, lock, ship, next: () => fx.runner().next(fx.goal(goal.id), card, fx.store.getCardRun(goal.id, CARD)!), request, named, closeWith };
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
  assert.equal(fx.queue.release(request().key, 'the ship ended').state, 'cancelled');
  assert.equal(next().directive.kind, 'close');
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

// Card T0-SHIP-POOL-SETTLE (issue 1033): `card next` at CLOSE or DONE and `card close` release the request that ship left running.

test('T0-SHIP-POOL-SETTLE acceptance 1: the next card next at CLOSE releases the request the merged ship left running [R1]', (t) => {
  const { fx, lock, ship, next, request } = atShip(t, 'merged');
  ship();
  rmSync(lock);
  assert.equal(next().directive.kind, 'close');
  const [op] = fx.ops.list({ cardId: CARD });
  assert.deepEqual([request().state, request().lastError], ['cancelled', `released at the closure of ${CARD}: the process of ship ${op!.id} is gone`]);
  assert.deepEqual(fx.queue.pool('default').active, []);
});

test('T0-SHIP-POOL-SETTLE acceptance 2: card close releases it, and a release refused LOCKED leaves the closure recorded [R1] [R3]', (t) => {
  const { lock, ship, request, closeWith } = atShip(t, 'merged');
  ship();
  assert.equal(closeWith({ docSync: true }).closure.docSync, true);
  assert.equal(request().state, 'running');
  rmSync(lock);
  closeWith({ findings: true });
  assert.equal(request().state, 'cancelled');
});

test('T0-SHIP-POOL-SETTLE acceptance 3: card next at DONE releases a request that card close could not [R1] [R3]', (t) => {
  const { fx, lock, ship, next, request, closeWith } = atShip(t, 'merged');
  ship();
  closeWith({ metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, lessons: true, followups: true });
  assert.equal(request().state, 'running');
  rmSync(lock);
  assert.equal(next().directive.kind, 'done');
  assert.equal(request().state, 'cancelled');
  assert.deepEqual(fx.queue.pool('default').active, []);
});

/** Another process: the fixture's dead pid under another session and start time. */
const OTHER = { session: 'lane-B', pid: deadPid(), processStart: addMs(T0, 1), host: hostName() };
/** Another process that differs from the ship process by its pid alone: 4 below the dead pid, so no process holds it either. */
const OTHER_PID = { session: 'lane-A', pid: deadPid() - 4, processStart: T0, host: hostName() };

test('T0-SHIP-POOL-SETTLE acceptance 4: a request admitted again by another process at the same time, or by the ship process later, is left running [R2]', (t) => {
  for (const [other, wait] of [[OTHER, 0], [OTHER_PID, 0], [undefined, 60_000]] as const) {
    const { fx, lock, ship, next, request } = atShip(t, 'merged');
    ship();
    rmSync(lock);
    const { key, startedAt, slotOwner } = request();
    const at = fx.advance(wait);
    assert.equal(at === startedAt, other !== undefined);
    fx.queue.release(key, 'the ship ended');
    fx.queue.requeue(key, at);
    fx.queue.admit('default', other ?? slotOwner!, at, key);
    assert.equal(next().directive.kind, 'close');
    assert.deepEqual([request().state, request().slotOwner, request().startedAt], ['running', other ?? slotOwner, at]);
  }
});

test('T0-SHIP-POOL-SETTLE acceptance 5: a request admitted again by another process between the read and the release section is left running [R2]', (t) => {
  const { fx, goalId, lock, ship, request } = atShip(t, 'merged');
  ship();
  rmSync(lock);
  const at = fx.now();
  const queue = new (class extends ReviewQueue {
    override release(key: string, reason: string, options?: ReleaseOptions) {
      super.release(key, 'the ship ended');
      this.requeue(key, at);
      this.admit('default', OTHER, at, key);
      return super.release(key, reason, options);
    }
  })(fx.paths.reviewQueue);
  assert.equal(new CardRunner({ ...fx.deps, queue }).next(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!).directive.kind, 'close');
  assert.deepEqual([request().state, request().slotOwner], ['running', OTHER]);
});

test('T0-SHIP-POOL-SETTLE acceptance 4 and 5: a request of this host is left running when the OPERATION_ISSUED process differs by host alone, at the read or in the release section [R2]', (t) => {
  for (const inSection of [false, true]) {
    const { fx, goalId, lock, ship, request } = atShip(t, 'merged');
    ship();
    rmSync(lock);
    const { key, startedAt, slotOwner } = request();
    const journal = { filter: (p: (e: JournalEvent) => boolean) => fx.events(goalId).map((e) => ({ ...e, actor: { ...e.actor, host: 'elsewhere' } })).filter(p) };
    if (inSection) writeFileSync(path.join(fx.paths.reviewQueue, `${shortKey(key)}.json`), JSON.stringify({ ...request(), slotOwner: { ...slotOwner, host: 'elsewhere' } }));
    const queue = new (class extends ReviewQueue {
      override release(k: string, reason: string, options?: ReleaseOptions) {
        if (inSection) [this.cancel(k, 'moved'), this.requeue(k, startedAt!), this.admit('default', slotOwner!, startedAt!, k)];
        return super.release(k, reason, options);
      }
    })(fx.paths.reviewQueue);
    settleShipRequest({ journal: () => journal, ops: fx.ops, queue, config: fx.config, clock: fx.now } as unknown as ClosureDeps, fx.goal(goalId), fx.card(CARD));
    assert.deepEqual([request().state, request().slotOwner], ['running', slotOwner]);
  }
});

test('T0-SHIP-POOL-SETTLE acceptance 6: a queue or ledger read that throws fails neither card next nor card close [R3]', (t) => {
  const { fx, goalId, lock, ship, request } = atShip(t, 'merged');
  ship();
  rmSync(lock);
  const queue = new (class extends ReviewQueue { override get(): never { throw new Error('read failed'); } })(fx.paths.reviewQueue);
  const ops = new (class extends OperationLedger { override list(): never { throw new Error('read failed'); } })(fx.paths.operations);
  const run = () => fx.store.getCardRun(goalId, CARD)!;
  assert.equal(new CardRunner({ ...fx.deps, queue }).next(fx.goal(goalId), fx.card(CARD), run()).directive.kind, 'close');
  assert.equal(new CardRunner({ ...fx.deps, ops }).markClosure(fx.goal(goalId), fx.card(CARD), run(), { docSync: true }).closure.docSync, true);
  assert.equal(request().state, 'running');
});

test('T0-SHIP-POOL-SETTLE acceptance 7: a request with no slotOwner and an operation with no OPERATION_ISSUED event get no release call [R2]', (t) => {
  const { fx, goalId, lock, ship, request } = atShip(t, 'merged');
  ship();
  rmSync(lock);
  writeFileSync(path.join(fx.paths.reviewQueue, `${shortKey(request().key)}.json`), JSON.stringify({ ...request(), slotOwner: undefined }));
  let releases = 0;
  const queue = new (class extends ReviewQueue { override release(...args: Parameters<ReviewQueue['release']>) { releases += 1; return super.release(...args); } })(fx.paths.reviewQueue);
  settleShipRequest({ journal: () => ({ filter: () => [] }), ops: fx.ops, queue, config: fx.config, clock: fx.now } as unknown as ClosureDeps, fx.goal(goalId), fx.card(CARD));
  assert.equal(new CardRunner({ ...fx.deps, queue }).next(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!).directive.kind, 'close');
  assert.deepEqual([releases, request().state], [0, 'running']);
});
