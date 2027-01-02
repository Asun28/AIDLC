// Card T1-SWEEP2-DUPLICATES acceptance 2: the release runner, not a copy of the rule, puts a publishing deploy behind
// production authority (Q17): a `deploy` binding with `triggersPublication: true` is issued only when a production
// authorization names the environment it deploys to.
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { makeFixture, writeCard, goalForCards, driveCardToDone, opsConfigured, opsRunner, candidateShaFor, T0 } from './_harness.ts';
import { ReleaseRunner } from '../../src/loop/release-runner.ts';
import { AuthorizationRecord, ReleaseAttempt, HOUR_MS, addMs } from '../../src/core/types.ts';
import type { OpsLoad } from '../../src/delivery/ops.ts';

type Fx = ReturnType<typeof makeFixture>;

/** The scenario ops bindings with the deploy marked as one that triggers external publication (tag/release CD). */
function publishingOps(): OpsLoad {
  const load = opsConfigured();
  if (load.status !== 'configured') throw new Error('opsConfigured() must return a configured load');
  return { ...load, config: { ...load.config, operations: load.config.operations.map((o) => (o.role === 'deploy' ? { ...o, triggersPublication: true } : o)) } };
}

/** A staging goal driven to DELIVER with candidate c1 set and staging authority recorded, so the next step is the staging deploy. */
function stagingRelease(fx: Fx): { goalId: string; runner: ReleaseRunner; attemptId: string } {
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-HELLO'], { target: 'staging' });
  driveCardToDone(fx, goal.id, 'T1-HELLO');
  assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');
  const rep = fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  assert.equal(rep.directive.kind, 'release', rep.directive.narration);
  const attemptId = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  const runner = new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner: opsRunner, opsLoad: publishingOps(), now: fx.now });
  runner.setCandidate(fx.goal(goal.id), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'approved', data: { kind: 'staging', by: 'user', candidateDigest: 'c1', environment: 'staging' } });
  return { goalId: goal.id, runner, attemptId };
}

test('T1-SWEEP2-DUPLICATES acceptance 2: a publishing staging deploy stops release-auth with no operation issued when no production authorization names staging [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, runner, attemptId } = stagingRelease(fx);
    // A production authorization for another environment does not cover the staging deploy.
    fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'production', by: 'release-manager', candidateDigest: 'c1', environment: 'production', operations: ['deploy'] } });
    const r = runner.next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
    assert.equal(r.directive.kind, 'stop', r.directive.narration);
    assert.equal(r.attempt.state, 'STOP');
    assert.equal(r.attempt.stop?.reason, 'release-auth');
    assert.equal(r.attempt.stop?.detail, 'deploy triggers external publication and no production authority names staging');
    assert.deepEqual(fx.ops.list({ goalId }).filter((o) => o.releaseAttempt === attemptId), [], 'the release attempt records and issues no operation');
    assert.deepEqual(fx.ops.list({ goalId, kind: 'deploy' }), [], 'no deploy is recorded or issued');
  } finally {
    fx.cleanup();
  }
});

test('T1-SWEEP2-DUPLICATES acceptance 2: a publishing staging deploy is issued when a production authorization names staging [R3]', () => {
  const fx = makeFixture();
  try {
    const { goalId, runner, attemptId } = stagingRelease(fx);
    fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'production', by: 'release-manager', candidateDigest: 'c1', environment: 'staging', operations: ['deploy'] } });
    const r = runner.next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
    assert.equal(r.directive.kind, 'stage', r.directive.narration);
    assert.equal(r.attempt.steps.find((s) => s.name === 'stage-deploy')?.status, 'succeeded');
    const deploys = fx.ops.list({ goalId, kind: 'deploy' });
    assert.equal(deploys.length, 1);
    assert.equal(deploys[0]!.target, 'staging');
    assert.equal(deploys[0]!.status, 'succeeded');
  } finally {
    fx.cleanup();
  }
});

/** One `next` of an attempt in STAGE on `qa` with a publishing deploy: its stop, and the commands and records it made. */
function admitted(t: TestContext, grants: readonly Partial<AuthorizationRecord>[], overrides: Partial<ReleaseAttempt> = {}, cwd?: string) {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-HELLO'], { target: 'production' });
  const attempt = ReleaseAttempt.parse({ id: 'rel-1', goalId: goal.id, generation: 0, target: 'production', environment: 'qa', state: 'STAGE', candidateDigest: 'c1', configDigest: 'k1', startedAt: T0, deadline: addMs(T0, HOUR_MS), updatedAt: T0, ...overrides });
  fx.store.saveRelease(attempt);
  const authorizations = grants.map((g) => AuthorizationRecord.parse({ id: 'p1', kind: 'production', grantedBy: 'rm', grantedAt: T0, candidateDigest: 'c1', configDigest: 'k1', environment: 'qa', operations: ['deploy'], ...g }));
  const opsLoad = publishingOps();
  if (opsLoad.status === 'configured') opsLoad.config.operations[0]!.cwd = cwd;
  let runs = 0;
  const r = new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner: (...call) => (runs++, opsRunner(...call)), opsLoad, now: fx.now, signals: () => [] }).next({ ...goal, authorizations }, attempt);
  return { stop: r.attempt.stop?.reason, detail: r.attempt.stop?.detail, disposition: r.attempt.disposition, made: [runs, fx.ops.list().length] };
}

test('one production record covers the actual effect', (t) => {
  const mismatches = [{ candidateDigest: 'c2' }, { environment: 'eu' }, { operations: ['recover'] }, { configDigest: 'k2' }, { configDigest: '' }, { expiresAt: addMs(T0, -1) }];
  const unnamed = [undefined, '', ' '].flatMap((none) => [{ candidateDigest: none }, { environment: none }]);
  for (const state of ['STAGE', 'APPLY'] as const) {
    for (const [grants, overrides] of [...mismatches.map((g) => [[g], {}] as const), [[{ operations: [] }, { candidateDigest: 'c2' }], {}] as [Partial<AuthorizationRecord>[], object], ...unnamed.map((none) => [[none], none] as const), [[{}], { configDigest: '' }] as const]) {
      const { stop, made } = admitted(t, grants, { state, ...overrides });
      assert.deepEqual([stop, made], ['release-auth', [0, 0]], JSON.stringify([state, grants, overrides]));
    }
    for (const [grant, attempt] of [['k1', 'k1'], [undefined, 'k1'], ['k1', undefined], ['', undefined], ['', ''], [undefined, '']]) assert.deepEqual(admitted(t, [{ candidateDigest: 'c2' }, { configDigest: grant }], { state, configDigest: attempt }).made, [1, 1], `${state}: grant ${grant}, attempt ${attempt}`);
  }
  assert.deepEqual(admitted(t, [{ environment: 'production', configDigest: '' }], { state: 'CHECKPOINT' }), { stop: undefined, detail: undefined, disposition: 'pending', made: [0, 0] }, 'the checkpoint waits for a grant of this configuration');
  assert.match(admitted(t, [{ configDigest: 'k2' }]).detail ?? '', /configuration digest differs/);
});

test('publication refusal precedes the missing directory', (t) => {
  const expected = { stop: 'release-auth', detail: 'deploy triggers external publication and no production authority names qa', disposition: 'pending', made: [0, 0] };
  for (const grants of [[], [{ environment: 'production' }], [{ goalGeneration: 1 }]]) assert.deepEqual(admitted(t, grants, {}, 'missing'), expected);
  assert.deepEqual([admitted(t, [{ candidateDigest: 'c2' }], {}, 'missing').stop, admitted(t, [{ candidateDigest: 'c2' }], { deadline: T0 }).stop], ['release-config', 'time'], 'a grant that names qa leaves the earlier stops first');
});
