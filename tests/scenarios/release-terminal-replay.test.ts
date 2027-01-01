import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, driveCardToDone, opsConfigured, opsRunner, candidateShaFor } from './_harness.ts';
import { ReleaseRunner } from '../../src/loop/release-runner.ts';
import { GoalController } from '../../src/loop/controller.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { makeStop } from '../../src/core/stop.ts';

type Fx = ReturnType<typeof makeFixture>;

/** A goal of `target` in DELIVER with its first attempt allocated in PREPARE. */
function toDeliver(fx: Fx, target: 'staging' | 'production'): { goalId: string; attemptId: string } {
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-HELLO'], { target });
  driveCardToDone(fx, goal.id, 'T1-HELLO');
  assert.equal(fx.controller.next(goal.id).kind, 'verify-arc');
  const rep = fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  return { goalId: goal.id, attemptId: rep.directive.kind === 'release' ? rep.directive.attemptId : '' };
}

const runnerOf = (fx: Fx): ReleaseRunner => new ReleaseRunner({ paths: fx.paths, repo: fx.repo, store: fx.store, ops: fx.ops, leases: fx.leases, runner: opsRunner, opsLoad: opsConfigured(), now: fx.now });
const reported = (fx: Fx, goalId: string): unknown[] => fx.events(goalId).filter((e) => e.type === 'RELEASE_STATE' && e.data['eventKey'] !== undefined).map((e) => e.data['state']);
const attempts = (fx: Fx, goalId: string): Array<[number, string]> => fx.store.listReleases(goalId).map((a) => [a.generation, a.state]);
const stops = (fx: Fx, goalId: string): number => fx.events(goalId).filter((e) => e.type === 'GOAL_STOPPED').length;

/** `release next` saves STOP/release-health on a failed staging verification of c1; the process ends before its report. */
function interrupted(fx: Fx, rawReportInPrepare = false): { goalId: string; attemptId: string } {
  const { goalId, attemptId } = toDeliver(fx, 'staging');
  if (rawReportInPrepare) fx.controller.report({ goalId, generation: 0, result: 'release-result', attemptId, data: {} });
  const runner = runnerOf(fx);
  const attempt = runner.setCandidate(fx.goal(goalId), fx.store.getRelease(attemptId)!, { candidateDigest: 'c1', sourceSha: candidateShaFor('T1-HELLO') });
  fx.controller.report({ goalId, generation: 0, result: 'approved', data: { kind: 'staging', by: 'user', candidateDigest: 'c1', environment: 'staging' } });
  const staged = runner.next(fx.goal(goalId), attempt).attempt;
  const failed = runner.reportStep(fx.goal(goalId), staged, 'stage-verify', 'failed', 'smoke failed on c1');
  assert.equal(runner.next(fx.goal(goalId), failed).attempt.state, 'STOP');
  return { goalId, attemptId };
}

const inFixture = (body: (fx: Fx) => void) => (): void => {
  const fx = makeFixture();
  try {
    body(fx);
  } finally {
    fx.cleanup();
  }
};

for (const row of ['interrupted', 'interrupted after a raw release-result report in PREPARE', 'reported before the reads (control)'] as const) {
  test(`T0-RELEASE-TERMINAL-REPLAY acceptance 1, ${row}: aidlc next stops the goal with the saved attempt's cause and opens no second attempt [R1] [R2] [R4]`, inFixture((fx) => {
    const { goalId, attemptId } = interrupted(fx, row.startsWith('interrupted after'));
    if (row.startsWith('reported')) fx.controller.report({ goalId, generation: 0, result: 'release-result', attemptId, data: {} });
    const kinds = [fx.controller.next(goalId).kind, fx.controller.next(goalId).kind];
    const goal = fx.goal(goalId);
    assert.deepEqual(
      [kinds, goal.state, goal.stop?.reason, goal.stop?.detail, goal.stages.staging, attempts(fx, goalId), fx.ops.list({ goalId, kind: 'deploy' }).length, stops(fx, goalId), reported(fx, goalId)],
      [['stop', 'stop'], 'STOP', 'release-health', 'staging verification failed', 'fail', [[0, 'STOP']], 1, 1, row.startsWith('interrupted after') ? ['PREPARE', 'STOP'] : ['STOP']],
    );
  }));
}

test('T0-RELEASE-TERMINAL-REPLAY acceptance 2, recovered: a production attempt closed as recovered by release next and not reported stops the goal at the next aidlc next [R1] [R2] [R4]', inFixture((fx) => {
  const { goalId, attemptId } = toDeliver(fx, 'production');
  fx.store.saveRelease({ ...fx.store.getRelease(attemptId)!, state: 'CLOSE', disposition: 'recovered', environment: 'production', candidateDigest: 'c1', sourceSha: 's1' });
  assert.equal(runnerOf(fx).next(fx.goal(goalId), fx.store.getRelease(attemptId)!).attempt.state, 'DONE');
  const kinds = [fx.controller.next(goalId).kind, fx.controller.next(goalId).kind];
  const goal = fx.goal(goalId);
  assert.deepEqual(
    [kinds, goal.stop?.reason, goal.stop?.detail, goal.stages.production, attempts(fx, goalId), stops(fx, goalId)],
    [['stop', 'stop'], 'release-health', 'release recovered; the failed candidate was not delivered', 'fail', [[0, 'DONE']], 1],
  );
}));

test('T0-RELEASE-TERMINAL-REPLAY acceptance 2, control: a staging attempt stored DONE delivered closes the goal to DONE [R1]', inFixture((fx) => {
  const { goalId, attemptId } = toDeliver(fx, 'staging');
  fx.store.saveRelease({ ...fx.store.getRelease(attemptId)!, state: 'DONE', disposition: 'delivered', environment: 'staging' });
  fx.controller.next(goalId);
  fx.controller.next(goalId);
  const goal = fx.goal(goalId);
  assert.deepEqual([goal.state, goal.stages.staging, stops(fx, goalId)], ['DONE', 'pass', 0]);
}));

test('a staging result never credits production', () => {
  for (const [state, generation] of [['PREPARE', 0], ['DONE', 0], ['STOP', 0], ['DONE', 1]] as const) {
    inFixture((fx) => {
      const { goalId, attemptId } = toDeliver(fx, 'production');
      const kept = fx.store.saveRelease({ ...fx.store.getRelease(attemptId)!, generation, target: 'staging', state, disposition: 'delivered', steps: [{ name: 'stage-verify', status: 'succeeded' }] });
      const { stages } = fx.goal(goalId);
      const kinds = [fx.controller.next(goalId).kind, fx.controller.next(goalId).kind];
      // An attempt of another generation is no conflict: aidlc next opens the second attempt beside it.
      const expected = generation ? [['release', 'release'], undefined, 0, 2] : [['stop', 'stop'], 'audit', 1, 1];
      assert.deepEqual([kinds, fx.goal(goalId).stop?.reason, stops(fx, goalId), attempts(fx, goalId).length], expected, `${state} of generation ${generation}`);
      assert.deepEqual([fx.goal(goalId).stages, reported(fx, goalId), fx.store.getRelease(attemptId)], [stages, [], kept]);
    })();
  }
});

test('T0-RELEASE-TERMINAL-REPLAY acceptance 3: a reported STOP/time attempt is not reported again after goal extend re-admits the goal in its generation [R2] [R5]', inFixture((fx) => {
  const { goalId, attemptId } = toDeliver(fx, 'staging');
  fx.store.saveRelease({ ...fx.store.getRelease(attemptId)!, state: 'STOP', disposition: 'failed', stop: makeStop('time', 'release attempt deadline reached', 'extend the goal', { at: fx.now(), global: false }) });
  fx.controller.report({ goalId, generation: 0, result: 'release-result', attemptId, data: {} });
  assert.equal(fx.goal(goalId).stop?.reason, 'time');
  fx.controller.extendDeadline(goalId, 'user', '2030-01-01T00:00:00.000Z', 'more time for the release');
  assert.equal(fx.controller.next(goalId).kind, 'verify-arc');
  const rep = fx.controller.report({ goalId, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  assert.deepEqual([rep.directive.kind, attempts(fx, goalId)], ['release', [[0, 'STOP'], [0, 'PREPARE']]]);
  // The report of the first attempt does not apply the second: saved STOP and not reported, it stops the goal.
  const second = rep.directive.kind === 'release' ? rep.directive.attemptId : '';
  fx.store.saveRelease({ ...fx.store.getRelease(second)!, state: 'STOP', disposition: 'failed', stop: makeStop('release-health', 'staging verification failed', 'diagnose', { at: fx.now(), global: false }) });
  assert.deepEqual([fx.controller.next(goalId).kind, fx.goal(goalId).stop?.reason, attempts(fx, goalId)], ['stop', 'release-health', [[0, 'STOP'], [0, 'STOP']]]);
}));

test('T0-RELEASE-TERMINAL-REPLAY R3 decision 2: an aidlc next that found the STOP/time attempt unreported is refused when release next reported it and goal extend re-admitted the goal before its write [R1] [R5]', inFixture((fx) => {
  const { goalId, attemptId } = toDeliver(fx, 'staging');
  fx.store.saveRelease({ ...fx.store.getRelease(attemptId)!, state: 'STOP', disposition: 'failed', stop: makeStop('time', 'release attempt deadline reached', 'extend the goal', { at: fx.now(), global: false }) });
  let raced = false;
  class RacingStore extends GoalStore {
    override updateGoal(...args: Parameters<GoalStore['updateGoal']>): ReturnType<GoalStore['updateGoal']> {
      if (!raced) {
        raced = true;
        fx.controller.report({ goalId, generation: 0, result: 'release-result', attemptId, data: {} });
        fx.controller.extendDeadline(goalId, 'user', '2030-01-01T00:00:00.000Z', 'more time');
      }
      return super.updateGoal(...args);
    }
  }
  assert.throws(() => new GoalController({ ...fx.deps, store: new RacingStore(fx.paths), cards: fx.registry }).next(goalId), /changed since it was read/);
  assert.deepEqual([fx.goal(goalId).state, fx.goal(goalId).stop, stops(fx, goalId), attempts(fx, goalId)], ['CARDS', undefined, 1, [[0, 'STOP']]]);
}));

for (const row of ['read', 'cancel'] as const) {
  test(`T0-RELEASE-TERMINAL-REPLAY acceptance 4, ${row}: a goal resumed after the interruption prepares a new attempt in its new generation [R1] [R5]`, inFixture((fx) => {
    const { goalId } = interrupted(fx);
    if (row === 'read') assert.equal(fx.controller.next(goalId).kind, 'stop');
    else fx.controller.report({ goalId, generation: 0, result: 'cancel', data: { detail: 'user cancelled' } });
    fx.controller.report({ goalId, generation: 0, result: 'resume', data: { reason: 'user asked to continue' } });
    assert.equal(fx.controller.next(goalId).kind, 'verify-arc');
    const rep = fx.controller.report({ goalId, generation: 1, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
    assert.deepEqual([rep.directive.kind, attempts(fx, goalId)], ['release', [[0, 'STOP'], [1, 'PREPARE']]]);
  }));
}
