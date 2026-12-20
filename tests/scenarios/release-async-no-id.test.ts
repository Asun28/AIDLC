import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { makeFixture, writeCard, goalForCards, driveCardToDone, opsConfigured, candidateShaFor } from './_harness.ts';
import { ReleaseRunner, type ReleaseDirective } from '../../src/loop/release-runner.ts';
import { addMs, MINUTE_MS } from '../../src/core/types.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import type { OpsLoad } from '../../src/delivery/ops.ts';

const NO_ID = 'issued with no provider operation id; the status lookup cannot run';

/**
 * A staging goal in DELIVER with candidate c1 and staging approval, removed after test `t`. `call` runs one `release next` on
 * a new runner at `at`; a deploy or status command sets the clock to its entry in `jumpAt` when given.
 */
function staged(t: TestContext, deployOut: string, statusOut: string, opsLoad: OpsLoad = opsConfigured({ asyncDeploy: true })) {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goalId = goalForCards(fx, ['T1-HELLO'], { target: 'staging' }).id;
  driveCardToDone(fx, goalId, 'T1-HELLO');
  fx.controller.next(goalId);
  const rep = fx.controller.report({ goalId, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  const attemptId = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  const calls: string[] = [];
  const jumpAt: Record<string, string> = {};
  const script = scriptedRunner({ 'deploy-cmd': { stdout: deployOut }, 'status-cmd': { stdout: statusOut } });
  const runner: typeof script = (command, args, options) => {
    calls.push(command);
    if (jumpAt[command]) fx.clock.now = jumpAt[command];
    if (calls.length > 20) throw new Error('more than 20 provider commands');
    return script(command, args, options);
  };
  const make = () => new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner, opsLoad, now: fx.now, signals: () => [] });
  make().setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
  fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'staging', by: 'user', candidateDigest: 'c1', environment: 'staging' } });
  const deadline = fx.store.getRelease(attemptId)!.deadline;
  const call = (at?: string) => {
    if (at) fx.clock.now = at;
    return make().next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
  };
  const op = () => fx.ops.list({ goalId, kind: 'deploy' })[0]!;
  return { fx, call, op, calls, deadline, graceEnd: addMs(deadline, 5 * MINUTE_MS), jumpAt };
}

const waitOf = (d: ReleaseDirective) => [d.kind === 'wait' ? d.on : d.kind, d.kind === 'wait' ? d.until : undefined, /aidlc ops reconcile \S+ --status/.test(d.narration)];
const deploys = (calls: string[]) => calls.filter((c) => c === 'deploy-cmd').length;

test('T0-ASYNC-DEPLOY-NO-ID acceptance 1: an asynchronous deploy that names no provider id is UNKNOWN, waits with the reconcile commands, then stops for time', (t) => {
  const s = staged(t, 'accepted', 'succeeded');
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
});

test('T0-ASYNC-DEPLOY-NO-ID acceptance 2: a deploy whose lookup answers running waits on the operation until the attempt deadline, then on the reconcile commands until the grace ends, then stops for time', (t) => {
  const s = staged(t, 'ok id=dep1', 'running');
  s.call();
  const id = s.op().id;
  assert.deepEqual(waitOf(s.call(addMs(s.deadline, -1)).directive), [`operations:${id}`, undefined, false]);
  assert.deepEqual(waitOf(s.call(s.deadline).directive), [`unknown:${id}`, s.graceEnd, true]);
  assert.deepEqual(waitOf(s.call(addMs(s.graceEnd, -1)).directive), [`unknown:${id}`, s.graceEnd, true]);
  const end = s.call(addMs(s.graceEnd, 1));
  assert.deepEqual([end.directive.kind, end.attempt.stop?.reason, end.attempt.stop?.unresolvedOperations], ['stop', 'time', [id]]);
  assert.deepEqual([s.op().status, s.op().providerOperationId], ['running', 'dep1']);
  assert.equal(deploys(s.calls), 1, 'one deploy');
});

// The deploy command of the issuing call, or the status lookup of the next call, ends at the deadline or after the grace.
for (const command of ['status-cmd', 'deploy-cmd']) {
  test(`T0-ASYNC-DEPLOY-NO-ID acceptance 2: a ${command} that ends at the deadline or after the grace is judged at the time after it`, async (t) => {
    await t.test('ending at the deadline gives the reconcile wait until the grace end', (t) => {
      const s = staged(t, 'ok id=dep1', 'running');
      if (command === 'status-cmd') s.call();
      s.jumpAt[command] = s.deadline;
      assert.deepEqual(waitOf(s.call(addMs(s.deadline, -1)).directive), [`unknown:${s.op().id}`, s.graceEnd, true]);
    });
    await t.test('ending after the grace gives STOP/time', (t) => {
      const s = staged(t, 'ok id=dep1', 'running');
      if (command === 'status-cmd') s.call();
      s.jumpAt[command] = addMs(s.graceEnd, 1);
      const end = s.call(addMs(s.deadline, -1));
      assert.deepEqual([end.directive.kind, end.attempt.stop?.reason, end.attempt.stop?.unresolvedOperations, deploys(s.calls)], ['stop', 'time', [s.op().id], 1]);
    });
  });
}

test('T0-ASYNC-DEPLOY-NO-ID acceptance 3: no statusLookup bound, a succeeded lookup, and a reconciled provider id', async (t) => {
  await t.test('no statusLookup bound: the lookup records UNKNOWN and the attempt stops for time after the grace', (t) => {
    const base = opsConfigured({ asyncDeploy: true });
    if (base.status !== 'configured') throw new Error('opsConfigured is configured');
    const config = { ...base.config, operations: base.config.operations.map((o) => (o.role === 'deploy' ? { ...o, statusLookup: undefined } : o)) };
    const s = staged(t, 'ok id=dep1', 'succeeded', { ...base, config });
    s.call();
    s.call();
    const end = s.call(addMs(s.graceEnd, 1));
    assert.deepEqual([end.directive.kind, end.attempt.stop?.reason, s.op().status, s.op().providerOperationId], ['stop', 'time', 'UNKNOWN', 'dep1']);
  });
  await t.test('a lookup that prints succeeded before the deadline gives stage', (t) => {
    const s = staged(t, 'ok id=dep1', 'succeeded');
    s.call();
    assert.equal(s.call().directive.kind, 'stage');
  });
  await t.test('no provider id, then ops.reconcile records running with dep1: the next call looks it up and gives stage', (t) => {
    const s = staged(t, 'accepted', 'succeeded');
    s.call();
    s.fx.ops.reconcile(s.op().id, () => ({ status: 'running', providerOperationId: 'dep1' }), s.fx.now());
    assert.equal(s.call().directive.kind, 'stage');
    assert.deepEqual([deploys(s.calls), s.op().status], [1, 'succeeded']);
  });
});

test('T0-STATUS-LOOKUP-ID-BINDING acceptance 2: a lookup `status-cmd --latest` is not run, so the success it would print for dep2 never settles dep1', (t) => {
  const base = opsConfigured({ asyncDeploy: true });
  if (base.status !== 'configured') throw new Error('opsConfigured is configured');
  const s = staged(t, 'ok id=dep1', 'dep2 succeeded', { ...base, config: { ...base.config, operations: base.config.operations.map((o) => (o.role === 'deploy' ? { ...o, statusLookup: ['status-cmd', '--latest'] } : o)) } });
  s.call();
  const second = s.call();
  assert.deepEqual([waitOf(second.directive)[0], s.op().status, s.op().providerOperationId, s.op().error, s.calls], [`unknown:${s.op().id}`, 'UNKNOWN', 'dep1', 'status lookup not run: statusLookup has no {id} argument, so it cannot name the operation', ['deploy-cmd']], second.directive.narration);
});
