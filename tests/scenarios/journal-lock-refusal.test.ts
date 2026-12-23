/**
 * Card T0-JOURNAL-APPEND-LOCK acceptance 9: a refused journal append leaves the writes its caller made before it, and the
 * command docs/OPERATIONS.md names recovers each. The refusal is the EPERM of the exclusive create of an absent lock path,
 * injected at every `wx` open of `<journal file>.append.lock` during the append of one event type, so every exclusive
 * create of that append is refused and the journal lock propagates the third refusal (R2, card T0-LOCK-EPERM-RETRY).
 */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { hostname } from 'node:os';
import os from 'node:os';
import { syncBuiltinESMExports } from 'node:module';
import { fileURLToPath } from 'node:url';
import { candidateShaFor, driveCardToDone, goalForCards, makeFixture, opsConfigured, opsRunner, writeCard, T0, type Fixture } from './_harness.ts';
import { cleanup } from '../infra/helpers.ts';
import { deadPid } from '../infra/dead-pid.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { ReleaseRunner, releaseOperationOf } from '../../src/loop/release-runner.ts';
import { Journal } from '../../src/state/journal.ts';
import type { AppendInput } from '../../src/state/journal.ts';
import { atomicWriteJson } from '../../src/state/store.ts';
import type { SyncRunner } from '../../src/probes/exec.ts';
import type { ActorIdentity, CardRun, JournalEventType } from '../../src/core/types.ts';

const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));
const POOL = 'default';

const cli = (fx: Fixture, ...args: string[]) => spawnSync(process.execPath, [MAIN, ...args], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root }, encoding: 'utf8', timeout: 60_000, windowsHide: true });

/**
 * Run `body` with the journal lock of the first append of `type` refused: every `wx` open of the journal's lock path in that
 * append throws EPERM while no lock file exists, and the third refusal propagates. Appends of other types and every later
 * append are untouched.
 */
function refusedAt<T>(type: JournalEventType, body: () => T): { value?: T; error?: unknown; refused: boolean } {
  const target = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const realOpen = target['openSync']!;
  const realAppend = Journal.prototype.append;
  let armed = false;
  let refused = false;
  target['openSync'] = (...args: unknown[]) => {
    if (armed && args[1] === 'wx' && String(args[0]).endsWith('.jsonl.append.lock')) {
      refused = true;
      throw Object.assign(new Error('EPERM: operation not permitted, open'), { code: 'EPERM', syscall: 'open', path: String(args[0]) });
    }
    return realOpen(...args);
  };
  syncBuiltinESMExports();
  Journal.prototype.append = function (this: Journal, input: AppendInput) {
    armed = !refused && input.type === type;
    try {
      return realAppend.call(this, input);
    } finally {
      armed = false;
    }
  };
  try {
    return { value: body(), refused };
  } catch (error) {
    return { error, refused };
  } finally {
    Journal.prototype.append = realAppend;
    target['openSync'] = realOpen;
    syncBuiltinESMExports();
  }
}

const isEperm = (err: unknown): boolean => (err as NodeJS.ErrnoException | undefined)?.code === 'EPERM';

/**
 * A scenario fixture: `makeFixture` creates its directory with `tmpDir` of tests/infra/helpers.ts, and the test's `after` hook,
 * registered here where the directory is created, removes it with `cleanup` of tests/infra/helpers.ts (the card's forbid entry).
 */
function fixture(t: TestContext, actor?: ActorIdentity): Fixture {
  const fx = makeFixture(actor ? { actor } : {});
  t.after(() => cleanup(fx.tmp));
  return fx;
}

/** The card at BUILD with attempt 1 running; `next` runs `card next` on the stored run. */
function atBuild(fx: Fixture, cardId: string, shipPath: DryRunShipPath) {
  writeCard(fx, { id: cardId, title: 'journal lock refusal' });
  const goalId = goalForCards(fx, [cardId]).id;
  const runner = fx.runner(shipPath);
  const card = fx.card(cardId);
  const run = () => fx.store.getCardRun(goalId, cardId)!;
  let r = runner.next(fx.goal(goalId), card, fx.controller.ensureCardRun(fx.goal(goalId), cardId));
  assert.equal(r.directive.kind, 'prepare', r.directive.narration);
  r = runner.next(fx.goal(goalId), card, r.run);
  assert.equal(r.directive.kind, 'build', r.directive.narration);
  return {
    goalId,
    run,
    next: () => runner.next(fx.goal(goalId), card, run()),
    attempt: (): CardRun => runner.recordAttempt(fx.goal(goalId), card, run(), { outcome: 'success', dodReceipt: `dod:${cardId}`, redReceipt: `red:${cardId}`, candidateSha: candidateShaFor(cardId) }),
  };
}

test('(a) a refused delivery of the owed ATTEMPT_FINISHED leaves the attempt recorded and the event owed; the next card next delivers it once, completed [R6]', (t) => {
  const fx = fixture(t);
  const c = atBuild(fx, 'T1-JLA', new DryRunShipPath(['merged']));
  const out = refusedAt('ATTEMPT_FINISHED', () => c.attempt());
  assert.equal(out.refused, true, 'the journal lock was refused');
  assert.ok(isEperm(out.error), `card attempt throws the refusal: ${String(out.error)}`);
  const run = c.run();
  assert.deepEqual(run.effort?.attempts.map((a) => [a.n, a.outcome]), [[1, 'success']], 'the attempt is recorded');
  const owed = run.journalOwed ?? [];
  assert.deepEqual(owed.map((o) => o.type), ['ATTEMPT_FINISHED'], 'ATTEMPT_FINISHED is still owed');
  assert.equal(fx.events(c.goalId).filter((e) => e.type === 'ATTEMPT_FINISHED').length, 0);
  c.next();
  const finished = fx.events(c.goalId).filter((e) => e.type === 'ATTEMPT_FINISHED');
  assert.equal(finished.length, 1, 'delivered once');
  assert.equal(finished[0]!.data['eventKey'], owed[0]!.key);
  assert.equal(finished[0]!.data['completed'], true);
  c.next();
  assert.equal(fx.events(c.goalId).filter((e) => e.type === 'ATTEMPT_FINISHED').length, 1, 'and not again');
  assert.equal(fx.journal(c.goalId).verify().ok, true);
});

test('(b) a refused OPERATION_ISSUED of the ship leaves the operation issued and the pool request running, and runs no ship; after ops reconcile and review release the next card next ships once [R6]', (t) => {
  // The shipping process has exited by the time the operator recovers: its admission names a pid that is gone, on this host.
  const gone = deadPid();
  assert.ok(gone > 0);
  const shipper: ActorIdentity = { session: 'win-A', pid: gone, processStart: T0, host: hostname() };
  const fx = fixture(t, shipper);
  const ship = new DryRunShipPath(['merged']);
  const c = atBuild(fx, 'T1-JLB', ship);
  c.attempt();
  const out = refusedAt('OPERATION_ISSUED', () => c.next());
  assert.equal(out.refused, true, 'the journal lock was refused');
  assert.ok(isEperm(out.error), `card next throws the refusal: ${String(out.error)}`);
  const merges = fx.ops.list({ goalId: c.goalId, kind: 'merge' });
  assert.deepEqual(merges.map((o) => o.status), ['issued'], 'the operation is issued');
  const opId = merges[0]!.id;
  const requests = fx.queue.list(POOL).filter((r) => r.requesters.includes(`${c.goalId}:T1-JLB`));
  assert.deepEqual(requests.map((r) => r.state), ['running'], 'the pool request is running');
  const key = requests[0]!.key;
  assert.equal(ship.requests.length, 0, 'the ship path ran no ship');
  assert.equal(fx.events(c.goalId).filter((e) => e.type === 'OPERATION_ISSUED').length, 0);

  const waiting = c.next();
  assert.equal(waiting.directive.kind, 'wait', waiting.directive.narration);
  assert.ok(waiting.directive.narration.includes(`attached to running operation ${opId}`), waiting.directive.narration);
  assert.equal(ship.requests.length, 0, 'the wait runs no ship');

  const reconciled = cli(fx, 'ops', 'reconcile', opId, '--status', 'cancelled');
  assert.equal(reconciled.status, 0, reconciled.stderr);
  const released = cli(fx, 'review', 'release', key, '--reason', 'the ship process is gone');
  assert.equal(released.status, 0, released.stderr);
  const shipped = c.next();
  assert.equal(ship.requests.length, 1, `the next card next ships once: ${shipped.directive.kind}: ${shipped.directive.narration}`);
  assert.equal(fx.ops.list({ goalId: c.goalId, kind: 'merge' }).filter((o) => o.status === 'succeeded').length, 1);
  assert.equal(fx.journal(c.goalId).verify().ok, true);
});

test('T0-ENDED-SHIP-WAITS acceptance 1: the waits a ship leaves when its process ends name the command that ends each, and the process only when it is proved to have ended [R1] [R2] [R3] [R4] [R5] [R6]', (t) => {
  const ended: ActorIdentity = { session: 'win-A', pid: deadPid(), processStart: T0, host: hostname() };
  const kill = process.kill.bind(process);
  t.mock.method(process, 'kill', (pid: number, signal: 0) => { if (pid < 2 || pid >= 2 ** 31) throw Object.assign(new Error('simulated'), { code: pid === 1 ? 'EINVAL' : 'ESRCH' }); return kill(pid, signal); });
  let hostLookupFails = false;
  t.mock.method(os, 'hostname', () => { if (hostLookupFails) throw new Error('simulated'); return ended.host; }); syncBuiltinESMExports();
  const unproved: ActorIdentity[] = [{ ...ended, host: 'elsewhere' }, { ...ended, host: 'unknown-host' }, { ...ended, pid: process.pid }, { ...ended, pid: 0 }, { ...ended, pid: 1 }, { ...ended, pid: 2 ** 31 }]; // unknown-host: neither host is known; pid 1: a probe that proves nothing
  const fx = fixture(t, ended);
  const ship = new DryRunShipPath(['merged']);
  const c = atBuild(fx, 'T1-ESW', ship);
  c.attempt();
  assert.equal(refusedAt('OPERATION_ISSUED', () => c.next()).refused, true);
  const waiting = (owner?: ActorIdentity) => {
    hostLookupFails = owner?.host === 'unknown-host';
    const d = c.next().directive as unknown as Record<string, unknown>;
    return [d['kind'], d['on'], d['pollSeconds'], d['narration']];
  };
  const op = fx.ops.list({ goalId: c.goalId, kind: 'merge' })[0]!;
  const on = `attached to running operation ${op.id}`;
  const told = `${on}. Operation ${op.id} (merge, issued, card T1-ESW) may still be running; check the issuing command and provider before recording its current outcome with \`aidlc ops reconcile ${op.id} --status <succeeded|failed|running|cancelled|UNKNOWN>\`.`;
  assert.deepEqual(waiting(), ['wait', on, 60, told], 'no event names the process');
  const issuedBy = (actor: ActorIdentity, operationId: string) => fx.journal(c.goalId).append({ type: 'OPERATION_ISSUED', goalId: c.goalId, cardId: 'T1-ESW', actor, data: { operationId } });
  issuedBy(ended, 'op-other');
  const { file } = fx.journal(c.goalId);
  const events = fs.readFileSync(file, 'utf8');
  for (const actor of [...unproved, ended]) {
    fs.writeFileSync(file, events);
    issuedBy(actor, op.id);
    assert.deepEqual(waiting(actor), ['wait', on, 60, actor === ended ? `${told} The process that issued it (pid ${ended.pid}) has ended, so waiting records no outcome.` : told], JSON.stringify(actor));
  }
  const read = t.mock.method(Journal.prototype, 'filter', () => { throw new Error('EIO: simulated'); });
  assert.deepEqual(waiting(), ['wait', on, 60, told], 'a failed read of the event');
  read.mock.restore();
  fx.ops.reconcile(op.id, () => ({ status: 'cancelled' }), fx.now());
  const release = (key: string) => ['wait', `review:${key}`, 60, `A matching review still holds its slot in the shared pool, but the process that holds it (pid ${ended.pid}) has ended, so waiting does not free it. Free it with \`aidlc review release "${key}" --reason "<why>"\`, then run \`aidlc card next T1-ESW\`.`];
  const ofShip = fx.queue.list(POOL).find((r) => r.state === 'running')!;
  for (const slotOwner of [...unproved, ended]) {
    atomicWriteJson(fx.queue['requestFile'](ofShip.key), { ...ofShip, slotOwner });
    assert.deepEqual(waiting(slotOwner), slotOwner === ended ? release(ofShip.key) : ['wait', `review:${ofShip.key}`, 60, 'A matching review is already running in the shared pool; join it instead of launching another.'], JSON.stringify(slotOwner));
  }
  fx.queue.release(ofShip.key, 'the ship process has ended');
  const formal = fx.queue.enqueue({ ...ofShip, stage: undefined, requester: 'r3', now: fx.now() }).request; // its key has no stage
  assert.equal(fx.queue.admit(POOL, ended, fx.now()).status, 'admitted');
  assert.deepEqual(waiting(), release(formal.key));
  fx.queue.release(formal.key, 'the review process has ended');
  c.next();
  assert.equal(ship.requests.length, 1, 'after the named commands the card ships once');
});

test('T0-WAIT-EACH-ISSUER acceptance 1: a wait on three operations of a card names each one, and gives a pid only with the operation that its ended process issued [R1] [R2]', (t) => {
  const fx = fixture(t);
  const c = atBuild(fx, 'T1-WEI', new DryRunShipPath(['merged']));
  const rows = [
    { status: 'UNKNOWN', pid: deadPid(), state: 'has no recorded outcome', ended: true },
    { status: 'issued', pid: process.pid, state: 'may still be running', ended: false },
    { status: 'running', pid: deadPid() - 4, state: 'may still be running', ended: true },
  ] as const;
  const ops = rows.map((row) => {
    fx.advance(1); // the ledger lists the operations by the time of their intent
    const { id } = fx.ops.recordIntent({ kind: 'merge', goalId: c.goalId, cardId: 'T1-WEI', target: 'main', ownerGeneration: 0, timeoutMs: 60_000 }, fx.now());
    fx.ops.markIssued(id, undefined, fx.now());
    if (row.status === 'UNKNOWN') fx.ops.markResult(id, 'UNKNOWN', {}, fx.now());
    else if (row.status === 'running') fx.ops.markRunning(id, fx.now());
    return { ...row, id };
  });
  // The journal holds the events in another order than the ledger holds the operations.
  for (const { id, pid } of [ops[2]!, ops[0]!, ops[1]!]) fx.journal(c.goalId).append({ type: 'OPERATION_ISSUED', goalId: c.goalId, cardId: 'T1-WEI', actor: { session: `win-${pid}`, pid, processStart: T0, host: hostname() }, data: { operationId: id } });
  const { directive } = c.next();
  assert.equal(directive.kind, 'wait', directive.narration);
  assert.equal(directive.narration, [
    `reconciling unknown operations: ${ops[0]!.id}.`,
    ...ops.map((o) => `Operation ${o.id} (merge, ${o.status}, card T1-WEI) ${o.state}; check the issuing command and provider before recording its current outcome with \`aidlc ops reconcile ${o.id} --status <succeeded|failed|running|cancelled|UNKNOWN>\`.${o.ended ? ` The process that issued it (pid ${o.pid}) has ended, so waiting records no outcome.` : ''}`),
  ].join(' '));
});

/** The scenario ops runner, counting each command. */
function countingRunner(): { runner: SyncRunner; runs: Record<string, number> } {
  const runs: Record<string, number> = {};
  const runner: SyncRunner = (command, args, options) => {
    runs[command] = (runs[command] ?? 0) + 1;
    return opsRunner(command, args, options);
  };
  return { runner, runs };
}

test('(c) a refused OPERATION_INTENT of the staging deploy step leaves the operation intended and the command not run; release next waits naming aidlc ops reconcile; the reconcile records the outcome and the next release next settles the step from it [R6]', (t) => {
  const fx = fixture(t);
  const { runner, runs } = countingRunner();
  const release = new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner, opsLoad: opsConfigured(), now: fx.now, signals: () => [] });
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goalId = goalForCards(fx, ['T1-HELLO'], { target: 'staging' }).id;
  driveCardToDone(fx, goalId, 'T1-HELLO');
  assert.equal(fx.controller.next(goalId).kind, 'verify-arc');
  const rep = fx.controller.report({ goalId, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  const attemptId = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  assert.ok(attemptId, rep.directive.narration);
  release.setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
  fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'staging', by: 'user', candidateDigest: 'c1', environment: 'staging' } });

  const out = refusedAt('OPERATION_INTENT', () => release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!));
  assert.equal(out.refused, true, 'the journal lock was refused');
  assert.ok(isEperm(out.error), `release next throws the refusal: ${String(out.error)}`);
  const deploys = fx.ops.list({ goalId, kind: 'deploy' });
  assert.deepEqual(deploys.map((o) => o.status), ['intended'], 'the operation is intended');
  const opId = deploys[0]!.id;
  assert.equal(releaseOperationOf(deploys[0]!, fx.store.getRelease(attemptId)!, 'stage-deploy'), true, 'the operation carries the key of the staging deploy step (stage-deploy)');
  assert.equal(runs['deploy-cmd'], undefined, 'the deploy command did not run');

  const waiting = release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
  assert.equal(waiting.directive.kind, 'wait', waiting.directive.narration);
  assert.ok(waiting.directive.narration.includes(`aidlc ops reconcile ${opId} --status`), waiting.directive.narration);
  assert.equal(runs['deploy-cmd'], undefined, 'the wait runs no command');

  const reconciled = cli(fx, 'ops', 'reconcile', opId, '--status', 'cancelled');
  assert.equal(reconciled.status, 0, reconciled.stderr);
  const recorded = fx.store.getRelease(attemptId)!;
  assert.deepEqual([fx.ops.get(opId)?.status, recorded.state, recorded.steps.find((s) => s.name === 'stage-deploy')], ['cancelled', 'STAGE', undefined], 'the reconcile records the outcome and settles no step');
  // The step's cancelled record becomes the step (T0-RELEASE-OP-REISSUE R7, ReleaseRunner.settleStep): failed, so release next
  // stops the attempt and issues nothing again.
  const after = release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
  assert.equal(after.directive.kind, 'stop', after.directive.narration);
  assert.equal(after.attempt.stop?.reason, 'release-health');
  assert.equal(after.attempt.stop?.detail, 'staging deployment failed');
  assert.deepEqual(after.attempt.steps.find((s) => s.name === 'stage-deploy'), { name: 'stage-deploy', status: 'failed', operationId: opId }, 'the next release next settles the step from the recorded outcome');
  assert.equal(runs['deploy-cmd'], undefined, 'after the reconcile the step is settled by its record and the command is not run');
  assert.deepEqual(fx.ops.list({ goalId, kind: 'deploy' }).map((o) => [o.id, o.status]), [[opId, 'cancelled']], 'no second operation');
  assert.equal(fx.journal(goalId).verify().ok, true);
});

