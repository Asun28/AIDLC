// Card T0-RELEASE-OP-REISSUE: a release step whose operation the ledger already holds is never issued again. An operation
// without a recorded outcome makes `release next` wait and name `aidlc ops reconcile`, a recorded outcome becomes the step,
// and two callers of one step record one intent and dispatch once.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, driveCardToDone, opsConfigured, opsRunner, candidateShaFor, T0 } from './_harness.ts';
import { ReleaseRunner, releaseOperationOf, type ReleaseDirective } from '../../src/loop/release-runner.ts';
import { OperationRecord, ReleaseAttempt, HOUR_MS, MINUTE_MS, addMs, type OperationKind, type OperationStatus } from '../../src/core/types.ts';
import { OperationLedger } from '../../src/coordination/reconcile.ts';
import { LeaseStore } from '../../src/coordination/lease.ts';
import { StoreError } from '../../src/state/store.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import type { OpsLoad } from '../../src/delivery/ops.ts';
import type { SyncRunner } from '../../src/probes/exec.ts';

type Fx = ReturnType<typeof makeFixture>;
type Step = 'stage-deploy' | 'apply-deploy' | 'recover';

const UNRESOLVED: OperationStatus[] = ['intended', 'issued', 'running', 'UNKNOWN'];
const TERMINAL: OperationStatus[] = ['succeeded', 'failed', 'cancelled'];

function inFixture(body: (fx: Fx) => void): void {
  const fx = makeFixture();
  try {
    body(fx);
  } finally {
    fx.cleanup();
  }
}

/** The scenario ops runner, counting each command; the commands in `throwOn` throw on their first call (an interrupted command). */
function countingRunner(throwOn: string[] = []): { runner: SyncRunner; runs: Record<string, number> } {
  const runs: Record<string, number> = {};
  const runner: SyncRunner = (command, args, options) => {
    runs[command] = (runs[command] ?? 0) + 1;
    if (throwOn.includes(command) && runs[command] === 1) throw new Error(`${command} interrupted`);
    return opsRunner(command, args, options);
  };
  return { runner, runs };
}

function releaseRunner(fx: Fx, runner: SyncRunner, opsLoad: OpsLoad = opsConfigured(), extra: Partial<ConstructorParameters<typeof ReleaseRunner>[0]> = {}): ReleaseRunner {
  return new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner, opsLoad, now: fx.now, signals: () => [], ...extra });
}

/** A staging deploy whose command threw on a goal driven to DELIVER: the first `next` throws and leaves the step's record `intended`. */
function interruptedStagingDeploy(fx: Fx, opsLoad: OpsLoad = opsConfigured()) {
  const { runner, runs } = countingRunner(['deploy-cmd']);
  const release = releaseRunner(fx, runner, opsLoad);
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goalId = goalForCards(fx, ['T1-HELLO'], { target: 'staging' }).id;
  driveCardToDone(fx, goalId, 'T1-HELLO');
  assert.equal(fx.controller.next(goalId).kind, 'verify-arc');
  const rep = fx.controller.report({ goalId, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  const attemptId = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  assert.ok(attemptId, rep.directive.narration);
  release.setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
  fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'staging', by: 'user', candidateDigest: 'c1', environment: 'staging' } });
  assert.throws(() => release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!), /deploy-cmd interrupted/);
  const ops = fx.ops.list({ goalId, kind: 'deploy' });
  assert.deepEqual(ops.map((o) => o.status), ['intended']);
  return { release, runs, goalId, attemptId, opId: ops[0]!.id };
}

/** An attempt of a fresh goal saved directly in a mutating state, so a test controls the ledger the step meets. */
function attemptAt(fx: Fx, state: 'STAGE' | 'APPLY' | 'RECOVER', goalId?: string, overrides: Partial<ReleaseAttempt> = {}): { goalId: string; attempt: ReleaseAttempt } {
  const target = state === 'STAGE' ? 'staging' : 'production';
  if (!goalId) {
    writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
    goalId = goalForCards(fx, ['T1-HELLO'], { target }).id;
    if (state === 'APPLY') fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'production', by: 'release-manager', candidateDigest: 'c1', environment: 'production', operations: ['deploy'] } });
  }
  const attempt = ReleaseAttempt.parse({ id: `rel-${goalId}-1`, goalId, generation: 0, target, environment: target, state, candidateDigest: 'c1', sourceSha: 's1', startedAt: T0, deadline: addMs(T0, 12 * HOUR_MS), updatedAt: T0, ...overrides });
  fx.store.saveRelease(attempt);
  return { goalId, attempt };
}

/** A fresh fixture with an attempt at STAGE and a counting runner. */
function stageCase(body: (c: { fx: Fx; goalId: string; attempt: ReleaseAttempt; runner: SyncRunner; runs: Record<string, number> }) => void, overrides: Partial<ReleaseAttempt> = {}): void {
  inFixture((fx) => body({ fx, ...attemptAt(fx, 'STAGE', undefined, overrides), ...countingRunner() }));
}

/** A fabricated ledger record at a distinct time `minute` minutes before T0, in the given status. */
function record(fx: Fx, minute: number, fields: { goalId: string; kind?: OperationKind; releaseAttempt?: string; idempotencyKey?: string; target?: string; candidateDigest?: string; status: OperationStatus; error?: string }): string {
  const at = addMs(T0, -minute * MINUTE_MS);
  const rec = fx.ops.recordIntent({ kind: fields.kind ?? 'deploy', goalId: fields.goalId, releaseAttempt: fields.releaseAttempt, target: fields.target ?? 'staging', candidateDigest: fields.candidateDigest ?? 'c1', idempotencyKey: fields.idempotencyKey, ownerGeneration: 0, timeoutMs: 60_000 }, at);
  if (fields.status === 'issued') fx.ops.markIssued(rec.id, undefined, at);
  else if (fields.status === 'running') fx.ops.markRunning(rec.id, at);
  else if (fields.status !== 'intended') fx.ops.markResult(rec.id, fields.status, { error: fields.error }, at);
  return rec.id;
}

const keyOf = (attempt: ReleaseAttempt, step: Step) => `${attempt.id}:${step}:c1`;

/** The wait on operations of unknown outcome (R1, R2): the ids, the reconciliation grace and the commands that settle them. */
function assertReconcileWait(d: ReleaseDirective, attempt: ReleaseAttempt, ids: string[]): void {
  assert.equal(d.kind, 'wait', d.narration);
  if (d.kind !== 'wait') return;
  assert.equal(d.on, `unknown:${ids.join(',')}`);
  assert.equal(d.until, addMs(attempt.deadline, 5 * MINUTE_MS));
  for (const id of ids) assert.ok(d.narration.includes(`aidlc ops reconcile ${id} --status`), d.narration);
  for (const status of ['succeeded', 'failed', 'cancelled', 'UNKNOWN', 'running']) assert.ok(d.narration.includes(status), `${status}: ${d.narration}`);
  assert.ok(d.narration.includes('--provider-id'), d.narration);
  assert.ok(d.narration.includes(`aidlc release next ${attempt.id}`), d.narration);
  assert.match(d.narration, /may still be running/);
  assert.match(d.narration, /not issued again until its outcome is recorded/);
}

const cli = (fx: Fx, ...args: string[]) => spawnSync(process.execPath, [path.resolve('src/cli/main.ts'), ...args], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root }, encoding: 'utf8', timeout: 60_000 });

test('a staging deploy interrupted while its command ran is not issued again; release next waits on the intended operation and names aidlc ops reconcile', () => {
  inFixture((fx) => {
    const { release, runs, goalId, attemptId, opId } = interruptedStagingDeploy(fx);
    const before = fx.store.getRelease(attemptId)!;
    for (let i = 0; i < 2; i++) assertReconcileWait(release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!).directive, before, [opId]);
    assert.equal(runs['deploy-cmd'], 1, 'the deploy command ran once');
    assert.deepEqual(fx.ops.list({ goalId }).filter((o) => o.releaseAttempt === attemptId).map((o) => [o.id, o.status]), [[opId, 'intended']]);
    const after = fx.store.getRelease(attemptId)!;
    assert.deepEqual({ steps: after.steps, operations: after.operations }, { steps: before.steps, operations: before.operations });
    const goalNext = fx.controller.next(goalId);
    assert.equal(goalNext.kind, 'wait', goalNext.narration);
    if (goalNext.kind === 'wait') assert.equal(goalNext.on, `reconcile:${opId}`);
  });
});

test('an intended release operation past the reconciliation grace stops the attempt for time and lists it', () => {
  inFixture((fx) => {
    const { release, runs, goalId, attemptId, opId } = interruptedStagingDeploy(fx);
    const deadline = fx.store.getRelease(attemptId)!.deadline;
    fx.advance(Date.parse(addMs(deadline, 5 * MINUTE_MS)) - Date.parse(fx.now()) + MINUTE_MS);
    const r = release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
    assert.equal(r.directive.kind, 'stop', r.directive.narration);
    assert.equal(r.attempt.stop?.reason, 'time');
    assert.deepEqual(r.attempt.stop?.unresolvedOperations, [opId]);
    assert.equal(fx.store.getRelease(attemptId)!.state, 'STOP', 'the stop is saved');
    assert.equal(runs['deploy-cmd'], 1);
  });
  // An intended operation of the attempt without the step's key is selected by its releaseAttempt: it waits, then stops.
  stageCase(({ fx, goalId, attempt, runner, runs }) => {
    const release = releaseRunner(fx, runner);
    const id = record(fx, 1, { goalId, releaseAttempt: attempt.id, status: 'intended' });
    assertReconcileWait(release.next(fx.goal(goalId), attempt).directive, attempt, [id]);
    fx.advance(12 * HOUR_MS + 6 * MINUTE_MS);
    const r = release.next(fx.goal(goalId), attempt);
    assert.equal(r.attempt.stop?.reason, 'time', r.directive.narration);
    assert.deepEqual(r.attempt.stop?.unresolvedOperations, [id]);
    assert.equal(runs['deploy-cmd'], undefined);
  });
});

test('each outcome aidlc ops reconcile records settles the step with no second deploy', () => {
  const cases: { status: string; extra?: string[]; opsLoad?: OpsLoad }[] = [{ status: 'succeeded' }, { status: 'failed' }, { status: 'cancelled' }, { status: 'UNKNOWN' }, { status: 'running', extra: ['--provider-id', 'dep1'], opsLoad: opsConfigured({ asyncDeploy: true }) }];
  for (const c of cases) {
    inFixture((fx) => {
      const { release, runs, goalId, attemptId, opId } = interruptedStagingDeploy(fx, c.opsLoad);
      if (c.status === 'succeeded') {
        const listed = cli(fx, 'goal', 'reconcile', goalId);
        assert.equal(listed.status, 0, listed.stderr);
        assert.ok(listed.stdout.includes(opId) && listed.stdout.includes('manual: aidlc ops reconcile'), listed.stdout);
      }
      const settled = cli(fx, 'ops', 'reconcile', opId, '--status', c.status, ...(c.extra ?? []));
      assert.equal(settled.status, 0, settled.stderr);
      const events = fx.events(goalId).length;
      const r = release.next(fx.goal(goalId), fx.store.getRelease(attemptId)!);
      if (c.status === 'succeeded' || c.status === 'running') {
        assert.equal(r.directive.kind, 'stage', `${c.status}: ${r.directive.narration}`);
        assert.ok(r.directive.narration.includes('stage-verify'), r.directive.narration);
        assert.deepEqual(r.attempt.steps.find((s) => s.name === 'stage-deploy'), { name: 'stage-deploy', status: 'succeeded', operationId: opId });
        assert.ok(r.attempt.operations.includes(opId));
        assert.ok(r.attempt.evidence.some((e) => e.id === `op-${opId}` && e.kind === 'deploy' && e.environment === 'staging'), JSON.stringify(r.attempt.evidence));
      }
      if (c.status === 'succeeded') assert.equal(fx.events(goalId).length, events, 'adoption appends no journal event');
      if (c.status === 'failed' || c.status === 'cancelled') {
        assert.equal(r.directive.kind, 'stop', `${c.status}: ${r.directive.narration}`);
        assert.equal(r.attempt.stop?.reason, 'release-health');
        assert.equal(r.attempt.stop?.detail, 'staging deployment failed');
      }
      if (c.status === 'UNKNOWN') assertReconcileWait(r.directive, r.attempt, [opId]);
      assert.equal(runs['deploy-cmd'], 1, `${c.status}: the deploy command ran once`);
      assert.equal(fx.ops.list({ goalId, kind: 'deploy' }).length, 1, c.status);
    });
  }
});

test('a deploy whose result was recorded but whose attempt save was lost becomes the step and is not issued again', () => {
  stageCase(({ fx, goalId, attempt, runner, runs }) => {
    const losing = new GoalStore(fx.paths);
    const save = losing.saveRelease.bind(losing);
    let lost = false;
    losing.saveRelease = (a) => {
      if (!lost && fx.ops.list({ goalId: a.goalId, kind: 'deploy' }).some((o) => o.status === 'succeeded')) {
        lost = true;
        throw new Error('save lost');
      }
      return save(a);
    };
    const release = releaseRunner(fx, runner, opsConfigured(), { store: losing });
    assert.throws(() => release.next(fx.goal(goalId), attempt), /save lost/);
    assert.deepEqual(fx.ops.list({ goalId }).map((o) => o.status), ['succeeded']);
    assert.deepEqual(fx.store.getRelease(attempt.id)!.steps, []);
    const r = release.next(fx.goal(goalId), fx.store.getRelease(attempt.id)!);
    assert.equal(r.directive.kind, 'stage', r.directive.narration);
    assert.equal(runs['deploy-cmd'], 1);
  });
});

test('APPLY expiry is checked again after waiting', () => {
  inFixture((fx) => {
    const { runner, runs } = countingRunner();
    const { goalId, attempt } = attemptAt(fx, 'APPLY');
    const goal = { ...fx.goal(goalId), authorizations: fx.goal(goalId).authorizations.map((a) => ({ ...a, expiresAt: addMs(fx.now(), MINUTE_MS) })) };
    const other = fx.leases.claim('env:production', { operation: 'release:rel-other', now: fx.now() }).lease;
    assert.equal(releaseRunner(fx, runner).next(goal, attempt).directive.kind, 'wait');
    fx.leases.release('env:production', other.generation);
    fx.advance(2 * MINUTE_MS);
    assert.deepEqual([releaseRunner(fx, runner).next(goal, attempt).attempt.stop?.reason, runs, fx.ops.list({ goalId })], ['release-auth', {}, []]);
  });
});

test('an interrupted production deploy and an interrupted recovery wait on their intended operation', () => {
  for (const [state, command, kind] of [['APPLY', 'deploy-cmd', 'deploy'], ['RECOVER', 'recover-cmd', 'rollback']] as const) {
    inFixture((fx) => {
      const { runner, runs } = countingRunner([command]);
      const release = releaseRunner(fx, runner);
      const { goalId, attempt } = attemptAt(fx, state);
      assert.throws(() => release.next(fx.goal(goalId), attempt), new RegExp(`${command} interrupted`));
      const ops = fx.ops.list({ goalId, kind });
      assert.deepEqual(ops.map((o) => o.status), ['intended'], state);
      for (let i = 0; i < 2; i++) assertReconcileWait(release.next({ ...fx.goal(goalId), authorizations: [] }, fx.store.getRelease(attempt.id)!).directive, attempt, [ops[0]!.id]);
      assert.equal(runs[command], 1, `${state}: ${command} ran once`);
    });
  }
});

test('a record that matches the step only by its key is waited on before the grace and stops the attempt after it', () => {
  for (const status of UNRESOLVED) {
    stageCase(({ fx, goalId, attempt, runner, runs }) => {
      const release = releaseRunner(fx, runner);
      const keyOnly = record(fx, 2, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status });
      const otherAttempt = record(fx, 1, { goalId, releaseAttempt: `rel-${goalId}-0`, idempotencyKey: keyOf(attempt, 'stage-deploy'), status });
      const stored = JSON.stringify(fx.store.getRelease(attempt.id));
      assertReconcileWait(release.next(fx.goal(goalId), attempt).directive, attempt, [keyOnly, otherAttempt]);
      assert.equal(JSON.stringify(fx.store.getRelease(attempt.id)), stored, `${status}: the stored attempt is unchanged`);
      fx.advance(12 * HOUR_MS + 6 * MINUTE_MS);
      const r = release.next(fx.goal(goalId), attempt);
      assert.equal(r.directive.kind, 'stop', `${status}: ${r.directive.narration}`);
      assert.equal(r.attempt.stop?.reason, 'time');
      assert.deepEqual(r.attempt.stop?.unresolvedOperations, [keyOnly, otherAttempt]);
      assert.equal(fx.store.getRelease(attempt.id)!.state, 'STOP');
      assert.equal(runs['deploy-cmd'], undefined, `${status}: no command ran`);
      assert.equal(fx.ops.list({ goalId }).length, 2, `${status}: no intent recorded`);
    });
  }
});

test('only the step\'s exact key matches, and every status has one outcome', () => {
  // Records that do not match the staging deploy: the deploy runs once and the stage directive follows.
  const others: [string, (a: ReleaseAttempt, goalId: string) => { goalId: string; idempotencyKey?: string }][] = [
    ['no key', (_a, goalId) => ({ goalId })],
    ['an empty key', (_a, goalId) => ({ goalId, idempotencyKey: '' })],
    ['another candidate digest', (a, goalId) => ({ goalId, idempotencyKey: `${a.id}:stage-deploy:c2` })],
    ['the key of another step', (a, goalId) => ({ goalId, idempotencyKey: keyOf(a, 'apply-deploy') })],
    ['the key in another letter case', (a, goalId) => ({ goalId, idempotencyKey: keyOf(a, 'stage-deploy').toUpperCase() })],
    ['the exact key under another goal', (a) => ({ goalId: 'g-other', idempotencyKey: keyOf(a, 'stage-deploy') })],
  ];
  for (const [label, fields] of others) {
    stageCase(({ fx, goalId, attempt, runner, runs }) => {
      record(fx, 1, { ...fields(attempt, goalId), status: 'intended' });
      const r = releaseRunner(fx, runner).next(fx.goal(goalId), attempt);
      assert.equal(r.directive.kind, 'stage', `${label}: ${r.directive.narration}`);
      assert.equal(runs['deploy-cmd'], 1, label);
    });
  }
  // An exact-key record of the step's kind: an unresolved status waits (R5), a terminal one becomes the step (R7).
  for (const status of [...UNRESOLVED, ...TERMINAL]) {
    stageCase(({ fx, goalId, attempt, runner, runs }) => {
      const id = record(fx, 1, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status });
      const r = releaseRunner(fx, runner).next(fx.goal(goalId), attempt);
      if (UNRESOLVED.includes(status)) assertReconcileWait(r.directive, attempt, [id]);
      else {
        assert.equal(r.directive.kind, status === 'succeeded' ? 'stage' : 'stop', `${status}: ${r.directive.narration}`);
        assert.deepEqual(r.attempt.steps.find((s) => s.name === 'stage-deploy'), { name: 'stage-deploy', status: status === 'succeeded' ? 'succeeded' : 'failed', operationId: id });
        if (status !== 'succeeded') assert.equal(r.attempt.stop?.detail, 'staging deployment failed');
      }
      assert.equal(runs['deploy-cmd'], undefined, status);
    });
  }
  // A succeeded and an intended match together wait on the intended one.
  stageCase(({ fx, goalId, attempt, runner, runs }) => {
    record(fx, 2, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status: 'succeeded' });
    const open = record(fx, 1, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status: 'intended' });
    assertReconcileWait(releaseRunner(fx, runner).next(fx.goal(goalId), attempt).directive, attempt, [open]);
    assert.equal(runs['deploy-cmd'], undefined);
  });
  // Three terminal matches are adopted as the last in ledger order; the evidence takes the environment from the record's
  // target and the candidate digest from the attempt.
  stageCase(({ fx, goalId, attempt, runner, runs }) => {
    record(fx, 3, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status: 'failed' });
    record(fx, 2, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status: 'succeeded' });
    const last = record(fx, 1, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), target: 'staging-b', candidateDigest: 'c-record', status: 'failed', error: 'exit 3' });
    const r = releaseRunner(fx, runner).next(fx.goal(goalId), attempt);
    assert.equal(r.attempt.stop?.reason, 'release-health', r.directive.narration);
    assert.deepEqual(r.attempt.steps.find((s) => s.name === 'stage-deploy'), { name: 'stage-deploy', status: 'failed', operationId: last });
    assert.deepEqual(r.attempt.operations, [last]);
    assert.deepEqual(r.attempt.evidence.map((e) => [e.id, e.kind, e.environment, e.candidateDigest, e.note]), [[`op-${last}`, 'deploy', 'staging-b', 'c1', 'exit 3']]);
    assert.equal(runs['deploy-cmd'], undefined);
  });
  // An attempt without a candidate digest keys its steps with `na`, and one with an empty digest leaves the last part empty.
  for (const [label, digest, suffix] of [['no candidate digest', undefined, 'na'], ['an empty candidate digest', '', '']] as const) {
    stageCase(
      ({ fx, goalId, attempt, runner, runs }) => {
        const id = record(fx, 1, { goalId, idempotencyKey: `${attempt.id}:stage-deploy:${suffix}`, status: 'intended' });
        assertReconcileWait(releaseRunner(fx, runner).next(fx.goal(goalId), attempt).directive, attempt, [id]);
        assert.equal(runs['deploy-cmd'], undefined, label);
      },
      { candidateDigest: digest },
    );
  }
  // An attempt that already lists the adopted operation and its evidence keeps one of each.
  inFixture((fx) => {
    const { runner, runs } = countingRunner();
    writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
    const goalId = goalForCards(fx, ['T1-HELLO'], { target: 'staging' }).id;
    const id = record(fx, 1, { goalId, idempotencyKey: `rel-${goalId}-1:stage-deploy:c1`, status: 'succeeded' });
    const { attempt } = attemptAt(fx, 'STAGE', goalId, { operations: [id], evidence: [{ id: `op-${id}`, kind: 'deploy', createdAt: T0, candidateDigest: 'c1', environment: 'staging' }] });
    const r = releaseRunner(fx, runner).next(fx.goal(goalId), attempt);
    assert.equal(r.directive.kind, 'stage', r.directive.narration);
    assert.deepEqual(r.attempt.operations, [id]);
    assert.deepEqual(r.attempt.evidence.map((e) => e.id), [`op-${id}`]);
    assert.equal(runs['deploy-cmd'], undefined);
  });
  // The step's records are read before its binding: with the deploy role unbound, an intended match still waits.
  stageCase(({ fx, goalId, attempt, runner }) => {
    const load = opsConfigured();
    const unbound: OpsLoad = load.status === 'configured' ? { ...load, config: { ...load.config, operations: load.config.operations.filter((o) => o.role !== 'deploy') } } : load;
    const id = record(fx, 1, { goalId, idempotencyKey: keyOf(attempt, 'stage-deploy'), status: 'intended' });
    assertReconcileWait(releaseRunner(fx, runner, unbound).next(fx.goal(goalId), attempt).directive, attempt, [id]);
  });
  // An exact-key record of another kind stops the attempt for audit, whatever its status.
  for (const status of [...UNRESOLVED, ...TERMINAL]) {
    stageCase(({ fx, goalId, attempt, runner, runs }) => {
      const id = record(fx, 1, { goalId, kind: 'rollback', idempotencyKey: keyOf(attempt, 'stage-deploy'), status });
      const events = fx.events(goalId).length;
      const r = releaseRunner(fx, runner).next(fx.goal(goalId), attempt);
      assert.equal(r.directive.kind, 'stop', `${status}: ${r.directive.narration}`);
      const stored = fx.store.getRelease(attempt.id)!;
      assert.equal(stored.state, 'STOP');
      assert.equal(stored.stop?.reason, 'audit');
      for (const part of [id, 'rollback', 'stage-deploy']) assert.ok(stored.stop?.detail.includes(part), `${status}: ${stored.stop?.detail}`);
      assert.equal(stored.stop?.nextAction, 'reconcile the ledger record by hand; the release step is not issued again');
      assert.equal(stored.stop?.global, false);
      assert.equal(stored.disposition, 'failed');
      assert.equal(runs['deploy-cmd'], undefined, status);
      assert.equal(fx.ops.list({ goalId }).length, 1, `${status}: no intent recorded`);
      assert.equal(fx.events(goalId).length, events, `${status}: no journal event`);
    });
  }
});

test('an adopted production deploy and an adopted recovery keep the effects of the transitions that follow', () => {
  type Adopted = { fx: Fx; r: ReturnType<ReleaseRunner['next']>; runs: Record<string, number>; goalId: string };
  const check = (label: string, state: 'APPLY' | 'RECOVER', status: OperationStatus, authorized: boolean, expect: (o: Adopted) => void) =>
    inFixture((fx) => {
      const { runner, runs } = countingRunner();
      writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
      const goalId = goalForCards(fx, ['T1-HELLO'], { target: 'production' }).id;
      const recovery = { eligibleBaseline: 'v1.4.2', healthTrigger: 'http_5xx_rate >= 1 over 5m', procedure: 'recover-cmd', migrationCompatibility: 'schema unchanged', windowMs: 30 * MINUTE_MS, owner: 'sre-oncall' };
      if (authorized) fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'recovery', by: 'sre-lead', candidateDigest: 'c1', environment: 'production', operations: [], recovery } });
      const { attempt } = attemptAt(fx, state, goalId);
      record(fx, 1, { goalId, kind: state === 'APPLY' ? 'deploy' : 'rollback', target: 'production', idempotencyKey: keyOf(attempt, state === 'APPLY' ? 'apply-deploy' : 'recover'), status });
      expect({ fx, r: releaseRunner(fx, runner).next(fx.goal(goalId), attempt), runs, goalId });
      assert.equal(runs['deploy-cmd'], undefined, `${label}: no deploy command ran`);
    });
  check('succeeded apply-deploy', 'APPLY', 'succeeded', false, ({ r }) => assert.equal(r.attempt.state, 'OBSERVE', r.directive.narration));
  for (const status of ['failed', 'cancelled'] as const) {
    check(`${status} apply-deploy, authorized`, 'APPLY', status, true, ({ r, runs, fx, goalId }) => {
      assert.equal(r.attempt.state, 'RECOVER', r.directive.narration);
      assert.equal(runs['recover-cmd'], 1, 'the recovery is issued once');
      assert.deepEqual(fx.ops.list({ goalId, kind: 'rollback' }).map((o) => o.status), ['succeeded']);
    });
    check(`${status} apply-deploy, not authorized`, 'APPLY', status, false, ({ r, fx }) => {
      assert.equal(r.directive.kind, 'stop', r.directive.narration);
      assert.equal(fx.store.getRelease(r.attempt.id)!.stop?.reason, 'rollback-auth');
    });
  }
  check('succeeded recover', 'RECOVER', 'succeeded', true, ({ r, runs }) => {
    assert.equal(r.directive.kind, 'recover', r.directive.narration);
    assert.ok(r.directive.narration.includes('recover-verify'), r.directive.narration);
    assert.deepEqual(r.attempt.evidence.map((e) => [e.kind, e.environment]), [['recovery', 'production']]);
    assert.equal(runs['recover-cmd'], undefined);
  });
  check('failed recover', 'RECOVER', 'failed', true, ({ r, runs }) => {
    assert.equal(r.attempt.stop?.reason, 'release-health', r.directive.narration);
    assert.equal(r.attempt.stop?.detail, 'recovery procedure failed');
    assert.equal(runs['recover-cmd'], undefined);
  });
});

test('two callers of one step record one intent and dispatch once', () => {
  stageCase(({ fx, goalId, attempt, runner, runs }) => {
    // The second caller: same session and state directory, a lease store that gives up on a held lock after 50 ms.
    const second = releaseRunner(fx, runner, opsConfigured(), { leases: new LeaseStore(fx.paths.leases, { timeoutMs: 50 }) });
    const racing = new OperationLedger(fx.paths.operations);
    const recordIntent = racing.recordIntent.bind(racing);
    let nested: unknown = 'not run';
    let recordedByNested = -1;
    racing.recordIntent = (intent, now) => {
      if (nested === 'not run') {
        try {
          second.next(fx.goal(goalId), fx.store.getRelease(attempt.id)!);
          nested = 'returned';
        } catch (err) {
          nested = err;
        }
        recordedByNested = fx.ops.list({ goalId }).length;
      }
      return recordIntent(intent, now);
    };
    const first = releaseRunner(fx, runner, opsConfigured(), { ops: racing });
    const r = first.next(fx.goal(goalId), attempt);
    assert.equal(runs['deploy-cmd'], 1, 'the deploy is dispatched once');
    assert.ok(nested instanceof StoreError && nested.code === 'LOCKED', `the nested call fails with LOCKED: ${String(nested)}`);
    assert.equal(recordedByNested, 0, 'the nested call records nothing');
    assert.equal(r.directive.kind, 'stage', r.directive.narration);
    assert.equal(first.next(fx.goal(goalId), fx.store.getRelease(attempt.id)!).directive.kind, 'stage');
    assert.equal(fx.ops.list({ goalId }).length, 1);
    assert.equal(runs['deploy-cmd'], 1);
  });
});

test('a ledger record belongs to the attempt by its releaseAttempt or by one of the attempt\'s three step keys, and only under its goal', () => {
  const attemptWith = (candidateDigest: string | undefined) => ReleaseAttempt.parse({ id: 'rel-g1-1', goalId: 'g1', generation: 0, target: 'staging', state: 'STAGE', candidateDigest, startedAt: T0, deadline: addMs(T0, 12 * HOUR_MS), updatedAt: T0 });
  const op = (goalId: string, releaseAttempt: string | undefined, idempotencyKey: string | undefined) => OperationRecord.parse({ id: 'op-1', kind: 'deploy', goalId, releaseAttempt, target: 'staging', idempotencyKey, ownerGeneration: 0, intentRecordedAt: T0, status: 'intended', timeoutMs: 60_000 });
  const rows: [string, string | undefined, string | undefined, boolean][] = [
    ["the attempt's id and no key", 'rel-g1-1', undefined, true],
    ["another attempt's id and the stage-deploy key", 'rel-g1-0', 'rel-g1-1:stage-deploy:c1', true],
    ["another attempt's id and the apply-deploy key", 'rel-g1-0', 'rel-g1-1:apply-deploy:c1', true],
    ["another attempt's id and the recover key", 'rel-g1-0', 'rel-g1-1:recover:c1', true],
    ["another attempt's id and no key", 'rel-g1-0', undefined, false],
    ["another attempt's id and an empty key", 'rel-g1-0', '', false],
    ["another attempt's id and another digest's key", 'rel-g1-0', 'rel-g1-1:stage-deploy:c2', false],
    ["another attempt's id and the key in another letter case", 'rel-g1-0', 'REL-G1-1:STAGE-DEPLOY:C1', false],
  ];
  const attempt = attemptWith('c1');
  for (const [label, releaseAttempt, key, belongs] of rows) {
    assert.equal(releaseOperationOf(op('g1', releaseAttempt, key), attempt), belongs, label);
    assert.equal(releaseOperationOf(op('g2', releaseAttempt, key), attempt), false, `${label}, under another goal`);
  }
  // The key `issue` builds: `na` for an absent candidate digest, an empty last part for an empty one.
  for (const [digest, own, other] of [[undefined, 'na', ''], ['', '', 'na']] as const) {
    assert.equal(releaseOperationOf(op('g1', 'rel-g1-0', `rel-g1-1:recover:${own}`), attemptWith(digest)), true, `digest ${String(digest)}: :${own}`);
    assert.equal(releaseOperationOf(op('g1', 'rel-g1-0', `rel-g1-1:recover:${other}`), attemptWith(digest)), false, `digest ${String(digest)}: :${other}`);
    assert.equal(releaseOperationOf(op('g1', 'rel-g1-0', 'rel-g1-1:recover:c1'), attemptWith(digest)), false, `digest ${String(digest)}: :c1`);
  }
});

/** Card T0-GRACE-STORED-GE: `release next` on the interrupted staging deploy at the attempt deadline plus `afterMs`, with goal graceMs `graceMs` when given. */
function graceRow(afterMs: number, graceMs?: number) {
  const fx = makeFixture();
  try {
    const { release, goalId, attemptId, opId } = interruptedStagingDeploy(fx);
    if (graceMs !== undefined) fx.store.updateGoal(goalId, (g) => ({ ...g!, deadlines: { ...g!.deadlines, graceMs } }));
    const before = fx.store.getRelease(attemptId)!;
    const at = fx.advance(Date.parse(addMs(before.deadline, afterMs)) - Date.parse(fx.now()));
    return { d: release.next(fx.goal(goalId), before).directive, before, saved: fx.store.getRelease(attemptId)!, opId, at };
  } finally {
    fx.cleanup();
  }
}

/** The whole saved attempt but the store's real-clock `updatedAt`: STOP for time listing the operation, otherwise unchanged. */
function assertGraceStop({ d, before, saved, opId, at }: ReturnType<typeof graceRow>): void {
  const stop = { reason: 'time', detail: 'reconciliation grace expired with UNKNOWN release operations', nextAction: 'hand off environment and operation ids to the named owner', global: true, at, unresolvedOperations: [opId] };
  assert.equal(d.kind, 'stop', d.narration);
  assert.deepEqual({ ...saved, updatedAt: undefined }, { ...before, state: 'STOP', stop, disposition: 'failed', updatedAt: undefined });
}

test('[R2] [R3] [R4] T0-GRACE-STORED-GE: with goal graceMs 60000 the release grace ends at the attempt deadline plus 60000 ms', async (t) => {
  await t.test('before the end, release next waits until the attempt deadline plus 60000 ms', () => {
    const { d, before, saved, opId } = graceRow(59_999, 60_000);
    assert.deepEqual({ kind: d.kind, on: d.kind === 'wait' && d.on, until: d.kind === 'wait' && d.until, saved }, { kind: 'wait', on: `unknown:${opId}`, until: addMs(before.deadline, 60_000), saved: before });
  });
  await t.test('at the end, release next saves STOP for time', () => assertGraceStop(graceRow(60_000, 60_000)));
});

test('[R3] T0-GRACE-STORED-GE: release next at exactly the grace end saves STOP for time', async (t) => {
  await t.test('default grace, at the attempt deadline plus 300000 ms', () => assertGraceStop(graceRow(300_000)));
  await t.test('goal graceMs 0, at the attempt deadline', () => assertGraceStop(graceRow(0, 0)));
});

test('stale and finished owners cannot admit deployment', () => {
  const changes = [[undefined, 'is missing'], [{ writes: 99 }, 'changed since it was read'], [{ terminal: true }, 'is finished'], [{ state: 'DONE' }, 'is finished (DONE)'], [{ state: 'STOP' }, 'is finished (STOP)'], [{ id: 'g-other' }, 'not of the stored goal g-other'], [{ generation: 1 }, 'generation 1'], [{ target: 'package' }, 'target package']] as const;
  for (const state of ['STAGE', 'APPLY'] as const) for (const [change, reason] of changes) inFixture((fx) => {
    const { goalId, attempt } = attemptAt(fx, state);
    const { runner, runs } = countingRunner();
    const [goal, before, file] = [fx.goal(goalId), fx.store.getRelease(attempt.id), fx.store.goalFile(goalId)];
    if (change) writeFileSync(file, JSON.stringify({ ...goal, ...change })); else rmSync(file);
    const r = releaseRunner(fx, runner).next(goal, attempt);
    assert.deepEqual([r.directive.kind, runs, fx.ops.list(), fx.store.getRelease(attempt.id), fx.store.getGoal(goalId), fx.leases.read(`env:${attempt.environment}`)?.released, [reason, `aidlc next --goal ${goalId}`].every((part) => r.directive.narration.includes(part))], ['wait', {}, [], before, change && { ...goal, ...change }, reason !== 'changed since it was read', true], `${state} ${JSON.stringify(change)}: ${r.directive.narration}`);
  });
});

test('changed attempt requires reload before intent', () => {
  const changes = [undefined, { id: 'rel-other' }, { goalId: 'g-other' }, { generation: 1 }, { target: 'package' }, { state: 'CHECKPOINT' }, { environment: 'eu' }, { candidateDigest: 'c2' }, { sourceSha: 's2' }, { configDigest: 'k2' }, { deadline: addMs(T0, 24 * HOUR_MS) }, { ownerGeneration: 1 }, { steps: [{ name: 'stage-verify', status: 'succeeded' }] }];
  for (const [state, environment] of [['STAGE', 'staging'], ['APPLY', 'production'], ['APPLY', ''], ['STAGE', undefined]] as const) for (const [settled, late] of [[false, 0], [true, 0], ['running', 0], ['synced', 0], ['intended', 0], ['expired', 0], ['running', 2], ['intended', 2], ['expired', 2], ['kept', 3], ['synced', 3], ['running', 3], ['intended', 4], [false, 5], [true, 5], [false, 6], [true, 6]] as const) for (const change of changes) if (environment || late < 6) inFixture((fx) => {
    const { goalId, attempt } = attemptAt(fx, state, undefined, { environment });
    const { runner, runs } = countingRunner();
    const add = () => settled && record(fx, 1, { goalId, releaseAttempt: settled === true || settled === 'kept' || settled === 'synced' ? undefined : attempt.id, idempotencyKey: keyOf(attempt, state === 'STAGE' ? 'stage-deploy' : 'apply-deploy'), status: settled === 'intended' || settled === 'expired' ? 'intended' : settled === 'running' ? 'running' : 'succeeded' });
    const id = (!late || settled === 'kept' || settled === 'synced') && add();
    if (id && settled === 'running') fx.ops.markIssued(id, 'dep1', T0);
    const [file, list, goal] = [fx.store.releaseFile(attempt.id), fx.ops.list.bind(fx.ops), fx.goal(goalId)];
    let [records, read] = [list(), 0];
    if (settled === 'expired') fx.advance(48 * HOUR_MS);
    const copy = fx.store.saveRelease(id && settled === 'synced' ? { ...attempt, steps: [{ name: state === 'STAGE' ? 'stage-deploy' : 'apply-deploy', status: 'running', operationId: id }] } : attempt);
    const text = JSON.stringify({ ...copy, ...change });
    const before = change && ReleaseAttempt.parse(JSON.parse(text));
    const write = () => void (late && !id && add() && (records = list()), change ? writeFileSync(file, text) : rmSync(file));
    // A late change and its operation land after that read of the ledger: 2 is the first comparison, 3 and 4 the reads before the second one, 5 that one, 6 the read under the locks.
    if (late) fx.ops.list = (filter) => [list(filter), ++read === late && write()][0] as OperationRecord[]; else write();
    const r = releaseRunner(fx, runner).next(goal, copy);
    assert.deepEqual([r.directive.kind, runs, list(), fx.store.getRelease(attempt.id), fx.goal(goalId), [`the stored attempt ${change ? 'changed' : 'is missing'}`, `aidlc next --goal ${goalId}`].every((part) => r.directive.narration.includes(part))], ['wait', {}, records, before, goal, true], `${state} ${environment} ${settled} ${late} ${JSON.stringify(change)}: ${r.directive.narration}`);
  });
});
