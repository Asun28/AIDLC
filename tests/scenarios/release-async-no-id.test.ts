import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, driveCardToDone, opsConfigured, candidateShaFor } from './_harness.ts';
import { ReleaseRunner, type ReleaseDirective } from '../../src/loop/release-runner.ts';
import { addMs, MINUTE_MS } from '../../src/core/types.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import type { OpsLoad } from '../../src/delivery/ops.ts';

type Fx = ReturnType<typeof makeFixture>;
const NO_ID = 'issued with no provider operation id; the status lookup cannot run';

/** A staging goal in DELIVER with candidate c1 and staging approval; `call` runs one `release next` on a new runner at `at`. */
function staged(deployOut: string, statusOut: string, opsLoad: OpsLoad = opsConfigured({ asyncDeploy: true })) {
  const fx = makeFixture();
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goalId = goalForCards(fx, ['T1-HELLO'], { target: 'staging' }).id;
  driveCardToDone(fx, goalId, 'T1-HELLO');
  fx.controller.next(goalId);
  const rep = fx.controller.report({ goalId, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  const attemptId = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  const calls: string[] = [];
  const script = scriptedRunner({ 'deploy-cmd': { stdout: deployOut }, 'status-cmd': { stdout: statusOut } });
  const runner: typeof script = (command, args, options) => {
    calls.push(command);
    if (calls.length > 20) throw new Error('more than 20 provider commands');
    return script(command, args, options);
  };
  const make = () => new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner, opsLoad, now: fx.now, signals: () => [] });
  make().setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
  fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'staging', by: 'user', candidateDigest: 'c1', environment: 'staging' } });
  const deadline = fx.store.getRelease(attemptId)!.deadline;
  const graceEnd = addMs(deadline, 5 * MINUTE_MS);
  const call = (at?: string) => {
    if (at) fx.clock.now = at;
    return make().next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
  };
  const op = () => fx.ops.list({ goalId, kind: 'deploy' })[0]!;
  return { fx, call, op, calls, deadline, graceEnd };
}

const waitOf = (d: ReleaseDirective) => [d.kind === 'wait' ? d.on : d.kind, d.kind === 'wait' ? d.until : undefined, /aidlc ops reconcile \S+ --status/.test(d.narration)];

test('T0-ASYNC-DEPLOY-NO-ID acceptance 1: an asynchronous deploy that names no provider id is UNKNOWN, waits with the reconcile commands, then stops for time', () => {
  const s = staged('accepted', 'succeeded');
  try {
    const first = s.call();
    const op = s.op();
    assert.deepEqual([op.status, op.providerOperationId, op.error], ['UNKNOWN', undefined, NO_ID]);
    assert.deepEqual(waitOf(first.directive), [`unknown:${op.id}`, s.graceEnd, true]);
    assert.ok(first.directive.narration.includes(`aidlc ops reconcile ${op.id} --status`));
    assert.deepEqual(waitOf(s.call().directive), [`unknown:${op.id}`, s.graceEnd, true]);
    const end = s.call(addMs(s.graceEnd, 1));
    assert.equal(end.directive.kind, 'stop', end.directive.narration);
    assert.deepEqual([end.attempt.stop?.reason, end.attempt.stop?.unresolvedOperations, s.op().status], ['time', [op.id], 'UNKNOWN']);
    assert.deepEqual(s.calls, ['deploy-cmd'], 'one deploy and no status lookup');
  } finally {
    s.fx.cleanup();
  }
});

test('T0-ASYNC-DEPLOY-NO-ID acceptance 2: a deploy whose lookup answers running waits on the operation until the attempt deadline, then on the reconcile commands until the grace ends, then stops for time', () => {
  const s = staged('ok id=dep1', 'running');
  try {
    s.call();
    const id = s.op().id;
    assert.deepEqual(waitOf(s.call(addMs(s.deadline, -1)).directive), [`operations:${id}`, undefined, false]);
    assert.deepEqual(waitOf(s.call(s.deadline).directive), [`unknown:${id}`, s.graceEnd, true]);
    assert.deepEqual(waitOf(s.call(addMs(s.graceEnd, -1)).directive), [`unknown:${id}`, s.graceEnd, true]);
    const end = s.call(addMs(s.graceEnd, 1));
    assert.deepEqual([end.directive.kind, end.attempt.stop?.reason, end.attempt.stop?.unresolvedOperations], ['stop', 'time', [id]]);
    assert.deepEqual([s.op().status, s.op().providerOperationId], ['running', 'dep1']);
    assert.equal(s.calls.filter((c) => c === 'deploy-cmd').length, 1, 'one deploy');
  } finally {
    s.fx.cleanup();
  }
});

test('T0-ASYNC-DEPLOY-NO-ID acceptance 3: no statusLookup bound, a succeeded lookup, and a reconciled provider id', async (t) => {
  await t.test('no statusLookup bound: the lookup records UNKNOWN and the attempt stops for time after the grace', () => {
    const base = opsConfigured({ asyncDeploy: true });
    if (base.status !== 'configured') throw new Error('opsConfigured is configured');
    const config = { ...base.config, operations: base.config.operations.map((o) => (o.role === 'deploy' ? { ...o, statusLookup: undefined } : o)) };
    const s = staged('ok id=dep1', 'succeeded', { ...base, config });
    try {
      s.call();
      s.call();
      const end = s.call(addMs(s.graceEnd, 1));
      assert.deepEqual([end.directive.kind, end.attempt.stop?.reason, s.op().status, s.op().providerOperationId], ['stop', 'time', 'UNKNOWN', 'dep1']);
    } finally {
      s.fx.cleanup();
    }
  });
  await t.test('a lookup that prints succeeded before the deadline gives stage', () => {
    const s = staged('ok id=dep1', 'succeeded');
    try {
      s.call();
      assert.equal(s.call().directive.kind, 'stage');
    } finally {
      s.fx.cleanup();
    }
  });
  await t.test('no provider id, then ops.reconcile records running with dep1: the next call looks it up and gives stage', () => {
    const s = staged('accepted', 'succeeded');
    try {
      s.call();
      s.fx.ops.reconcile(s.op().id, () => ({ status: 'running', providerOperationId: 'dep1' }), s.fx.now());
      assert.equal(s.call().directive.kind, 'stage');
      assert.deepEqual([s.calls.filter((c) => c === 'deploy-cmd').length, s.op().status], [1, 'succeeded']);
    } finally {
      s.fx.cleanup();
    }
  });
});
