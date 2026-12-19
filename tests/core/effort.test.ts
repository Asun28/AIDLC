import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  afterShipFailure,
  reopenAfterReviewBlock,
  EFFORT_LADDERS,
  MAX_BASELINE_ATTEMPTS,
  countedAttempts,
  createEpisode,
  finishAttempt,
  ladderNumber,
  nextEffortAction,
  nextSupportedEffort,
  normaliseCause,
  repairAction,
  settleDisputedRepair,
  startAttempt,
} from '../../src/core/effort.ts';
import type { EffortEpisode, EffortLevel } from '../../src/core/types.ts';
import type { NotCountedReason } from '../../src/core/types.ts';
import { addMs } from '../../src/core/types.ts';
import { T0 } from './_fixtures.ts';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { changelogSince010 } from '../infra/changelog.ts';

const GPT = EFFORT_LADDERS['gpt']!;
const JUSTIFIED = { harderProblem: true, limitsPermit: true };

function fail(ep: EffortEpisode, n: number, cause: string, progress: boolean, effort: EffortLevel = ep.baseline): EffortEpisode {
  const started = startAttempt(ep, effort, addMs(T0, n * 60_000));
  return finishAttempt(started, { finishedAttempt: undefined, finishedAt: addMs(T0, n * 60_000 + 30_000), outcome: 'fail', cause, progress } as never);
}

describe('effort episodes (MA2 / Q25)', () => {
  test('the ladder admits four counted attempts, three at baseline and one escalation, and refuses a fifth', () => {
    assert.equal(MAX_BASELINE_ATTEMPTS, 3);
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    for (const [n, cause] of [[1, 'a'], [2, 'b'], [3, 'c']] as Array<[number, string]>) {
      assert.deepEqual(nextEffortAction(ep, JUSTIFIED), { action: 'attempt', effort: 'medium', n, escalated: false });
      ep = fail(ep, n, cause, true);
    }
    assert.deepEqual(nextEffortAction(ep, JUSTIFIED), { action: 'attempt', effort: 'high', n: 4, escalated: true });
    ep = fail(ep, 4, 'd', true, 'high');
    assert.equal(countedAttempts(ep).length, 4);
    assert.equal(nextEffortAction(ep, JUSTIFIED).action, 'stop', 'a fifth counted attempt is refused even when justified');
  });

  test('baseline must be in the ladder; next supported effort is the next rung', () => {
    assert.throws(() => createEpisode('t', 'implementer', 'max', GPT), /not in the supported ladder/);
    const ep = createEpisode('t', 'implementer', 'medium', GPT);
    assert.equal(nextSupportedEffort(ep), 'high');
    assert.equal(nextSupportedEffort(createEpisode('t', 'implementer', 'xhigh', GPT)), undefined);
  });

  test('Q25: the first attempt starts at the task baseline, never uplifted', () => {
    const ep = createEpisode('t', 'implementer', 'medium', GPT);
    assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'medium', n: 1, escalated: false });
  });

  test('Q25: two consecutive same-cause failures without progress stop the branch early', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    ep = fail(ep, 1, 'TypeError: x is undefined at line 12', false);
    assert.equal(ep.terminal, undefined);
    assert.equal(nextEffortAction(ep).action, 'attempt');
    ep = fail(ep, 2, 'TypeError: x is undefined at line 15', false); // same normalised cause
    assert.equal(ep.terminal, 'same-cause-stop');
    const next = nextEffortAction(ep);
    assert.equal(next.action, 'stop');
    assert.equal(next.action === 'stop' && next.reason, 'same-cause-stop');
  });

  test('Q25: same cause with verified progress does not stop early', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    ep = fail(ep, 1, 'assertion failed', true);
    ep = fail(ep, 2, 'assertion failed', true);
    assert.equal(ep.terminal, undefined);
    assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'medium', n: 3, escalated: false });
  });

  test('progress on either of two same-cause failures permits the last baseline attempt', () => {
    for (const first of [true, false]) {
      let ep = createEpisode('t', 'implementer', 'medium', GPT);
      ep = fail(ep, 1, 'same cause', first);
      ep = fail(ep, 2, 'same cause', !first);
      assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'medium', n: 3, escalated: false });
    }
  });

  test('Q25: the fourth attempt escalates once only with progress, justification and an available level', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    ep = fail(ep, 1, 'a', true);
    ep = fail(ep, 2, 'b', true);
    ep = fail(ep, 3, 'c', true);
    assert.equal(countedAttempts(ep).length, 3);
    assert.equal(ep.terminal, undefined);
    assert.equal(nextEffortAction(ep).action, 'stop', 'no justification -> exhausted');
    const noJust = nextEffortAction(ep);
    assert.equal(noJust.action === 'stop' && noJust.reason, 'exhausted');
    const partial = nextEffortAction(ep, { harderProblem: true, limitsPermit: false });
    assert.equal(partial.action === 'stop' && partial.reason, 'exhausted');
    const ordinary = nextEffortAction(ep, { harderProblem: false, limitsPermit: true });
    assert.equal(ordinary.action === 'stop' && ordinary.reason, 'exhausted');
    assert.deepEqual(nextEffortAction(ep, JUSTIFIED), { action: 'attempt', effort: 'high', n: 4, escalated: true });
  });

  test('Q25: no progress on the third baseline attempt means no fourth attempt', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    ep = fail(ep, 1, 'a', true);
    ep = fail(ep, 2, 'b', true);
    ep = fail(ep, 3, 'c', false);
    const next = nextEffortAction(ep, JUSTIFIED);
    assert.equal(next.action, 'stop');
    assert.equal(next.action === 'stop' && next.reason, 'exhausted');
  });

  test('Q25: escalation is unavailable at the top of the ladder', () => {
    let ep = createEpisode('t', 'implementer', 'xhigh', GPT);
    ep = fail(ep, 1, 'a', true);
    ep = fail(ep, 2, 'b', true);
    ep = fail(ep, 3, 'c', true);
    assert.equal(ep.terminal, 'escalation-unavailable');
    const next = nextEffortAction(ep, JUSTIFIED);
    assert.equal(next.action === 'stop' && next.reason, 'escalation-unavailable');
  });

  test('Q25: a failed escalated attempt ends the episode; there is no fifth attempt', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    ep = fail(ep, 1, 'a', true);
    ep = fail(ep, 2, 'b', true);
    ep = fail(ep, 3, 'c', true);
    ep = fail(ep, 4, 'd', true, 'high');
    assert.equal(ep.escalationUsed, true);
    assert.equal(ep.terminal, 'escalation-failed');
    const next = nextEffortAction(ep, JUSTIFIED);
    assert.equal(next.action === 'stop' && next.reason, 'escalation-failed');
  });

  test('Q25: quota / expected RED / admission holds are not counted and do not trigger uplift', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    for (const reason of ['quota', 'expected-red', 'admission-hold', 'tool-outage', 'env-setup'] as const) {
      ep = startAttempt(ep, 'medium', T0);
      ep = finishAttempt(ep, { finishedAt: T0, outcome: 'not-counted', notCountedReason: reason });
    }
    assert.equal(ep.attempts.length, 5);
    assert.equal(countedAttempts(ep).length, 0);
    assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'medium', n: 1, escalated: false });
    assert.equal(ep.escalationUsed, false);
  });

  test('T0-ESCALATION-EXCLUDED-RETRY: an escalation ended by a quota wait or a tool outage runs again; a failed one ends the episode', () => {
    let ep = fail(fail(fail(createEpisode('t', 'implementer', 'medium', GPT), 1, 'a', true), 2, 'b', true), 3, 'c', true);
    const escalation = { action: 'attempt', effort: 'high', n: 4, escalated: true };
    for (const [i, reason] of (['quota', 'tool-outage'] as const).entries()) {
      assert.deepEqual(nextEffortAction(ep, JUSTIFIED), escalation, `before ${reason}`);
      const running = startAttempt(ep, 'high', addMs(T0, (4 + i) * 60_000));
      ep = finishAttempt(running, { finishedAt: addMs(T0, (4 + i) * 60_000 + 30_000), outcome: 'not-counted', notCountedReason: reason });
      assert.equal(countedAttempts(ep).length, 3, `counted after ${reason}`);
      assert.deepEqual(nextEffortAction(ep, JUSTIFIED), escalation, `after ${reason}`);
      assert.equal(nextEffortAction(ep, { harderProblem: true, limitsPermit: false }).action, 'stop', `limits after ${reason}`);
      const shipStep = afterShipFailure(running, 'ship dod-failed: x', JUSTIFIED);
      assert.deepEqual([running.escalationUsed, repairAction(running, JUSTIFIED), shipStep.action, shipStep.episode.terminal], [true, escalation, escalation, undefined], `running (${reason})`);
    }
    ep = fail(ep, 6, 'd', true, 'high');
    assert.equal(countedAttempts(ep).length, 4);
    assert.equal(ep.terminal, 'escalation-failed');
    const next = nextEffortAction(ep, JUSTIFIED);
    assert.equal(next.action === 'stop' && next.reason, 'escalation-failed');
  });

  test('R12: only DoD failures count toward the ladder; a review-blocked success reopens the episode without spending an attempt', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    for (let i = 0; i < 4; i++) {
      ep = startAttempt(ep, 'medium', T0);
      ep = finishAttempt(ep, { finishedAt: T0, outcome: 'success', progress: true });
      assert.equal(ep.terminal, 'succeeded');
      ep = reopenAfterReviewBlock(ep, `review block ${i + 1}`);
      assert.equal(ep.terminal, undefined);
      assert.equal(ep.attempts.at(-1)?.outcome, 'success', 'the blocked attempt keeps its success');
    }
    assert.equal(countedAttempts(ep).length, 0, 'successes are not counted attempts');
    const next = nextEffortAction(ep);
    assert.equal(next.action, 'attempt');
    if (next.action === 'attempt') {
      assert.equal(next.effort, 'medium', 'still a baseline attempt after four review blocks');
      assert.equal(next.n, 5, 'attempt numbers stay sequential');
    }
    // The same episode keeps three baseline failures and one justified escalation for real DoD failures.
    for (const [cause, n] of [['a', 6], ['b', 7]] as Array<[string, number]>) {
      ep = startAttempt(ep, 'medium', T0);
      ep = finishAttempt(ep, { finishedAt: T0, outcome: 'fail', cause, progress: true });
      assert.equal(ep.terminal, undefined);
      assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'medium', n, escalated: false });
    }
    ep = startAttempt(ep, 'medium', T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'fail', cause: 'c', progress: true });
    assert.equal(countedAttempts(ep).length, MAX_BASELINE_ATTEMPTS, 'three DoD failures on the reopened episode');
    assert.equal(nextEffortAction(ep).action, 'stop', 'the fourth attempt needs a justification');
    assert.deepEqual(nextEffortAction(ep, JUSTIFIED), { action: 'attempt', effort: 'high', n: 8, escalated: true });
    ep = startAttempt(ep, 'high', T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'fail', cause: 'd', progress: true });
    assert.equal(countedAttempts(ep).length, 4);
    assert.equal(ep.terminal, 'escalation-failed', 'four DoD failures end the episode; the review blocks never counted');
    assert.equal(nextEffortAction(ep, JUSTIFIED).action, 'stop');
    let failing = createEpisode('u', 'implementer', 'medium', GPT);
    for (const cause of ['a', 'b', 'c']) {
      failing = startAttempt(failing, 'medium', T0);
      failing = finishAttempt(failing, { finishedAt: T0, outcome: 'fail', cause, progress: false });
    }
    assert.equal(countedAttempts(failing).length, 3);
    assert.equal(nextEffortAction(failing).action, 'stop', 'three DoD failures without progress still stop the episode');
  });

  test('R10/R11: a review block on the escalated success admits the repair at the escalated effort, not escalation-failed', () => {
    let ep = createEpisode('v', 'implementer', 'medium', GPT);
    for (const cause of ['a', 'b', 'c']) {
      ep = startAttempt(ep, 'medium', T0);
      ep = finishAttempt(ep, { finishedAt: T0, outcome: 'fail', cause, progress: true });
    }
    const up = nextEffortAction(ep, JUSTIFIED);
    assert.equal(up.action, 'attempt');
    if (up.action !== 'attempt') return;
    ep = startAttempt(ep, up.effort, T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'success', progress: true });
    ep = reopenAfterReviewBlock(ep, 'R3 block');
    const repair = nextEffortAction(ep);
    assert.deepEqual(repair, { action: 'attempt', effort: up.effort, n: 5, escalated: true });
  });

  test('R10/R11: not-counted records after a review block never hide the reopened success', () => {
    let ep = createEpisode('w', 'implementer', 'medium', GPT);
    for (const cause of ['a', 'b', 'c']) {
      ep = startAttempt(ep, 'medium', T0);
      ep = finishAttempt(ep, { finishedAt: T0, outcome: 'fail', cause, progress: true });
    }
    ep = startAttempt(ep, 'high', T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'success', progress: true });
    ep = reopenAfterReviewBlock(ep, 'R3 block');
    ep = startAttempt(ep, 'high', T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'not-counted', notCountedReason: 'quota' });
    assert.equal(countedAttempts(ep).length, 3, 'the interruption is not a DoD failure');
    assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'high', n: 5, escalated: true }, 'the repair resumes at the escalated effort after the interruption');
  });

  test('R12: a preserved success between two same-cause failures breaks the same-cause streak', () => {
    let ep = fail(createEpisode('x', 'implementer', 'medium', GPT), 1, 'type error in a.ts', false);
    ep = startAttempt(ep, 'medium', T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'success', progress: true });
    ep = reopenAfterReviewBlock(ep, 'R2 block');
    ep = fail(ep, 3, 'type error in a.ts', false);
    assert.equal(ep.terminal, undefined, 'the two failures are not consecutive');
    assert.deepEqual(nextEffortAction(ep), { action: 'attempt', effort: 'medium', n: 4, escalated: false });
    ep = fail(ep, 4, 'type error in a.ts', false);
    assert.equal(ep.terminal, 'same-cause-stop', 'two consecutive same-cause failures without progress still stop');
  });

  test('success terminates the episode as done', () => {
    let ep = createEpisode('t', 'implementer', 'medium', GPT);
    ep = startAttempt(ep, 'medium', T0);
    ep = finishAttempt(ep, { finishedAt: T0, outcome: 'success', progress: true });
    assert.equal(ep.terminal, 'succeeded');
    assert.deepEqual(nextEffortAction(ep), { action: 'done' });
  });

  test('guards: running attempt blocks decisions; failures need a cause; not-counted needs a reason', () => {
    const ep = startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', T0);
    assert.throws(() => nextEffortAction(ep), /still running/);
    assert.throws(() => finishAttempt(ep, { finishedAt: T0, outcome: 'fail' }), /normalised cause/);
    assert.throws(() => finishAttempt(ep, { finishedAt: T0, outcome: 'not-counted' }), /reason/);
    assert.throws(() => finishAttempt(createEpisode('t', 'implementer', 'medium', GPT), { finishedAt: T0, outcome: 'success' }), /no running attempt/);
    assert.throws(() => startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'max', T0), /unsupported/);
  });

  test('normaliseCause folds numbers, hex and whitespace', () => {
    assert.equal(normaliseCause('TypeError at line 12 (0xdeadbeef)'), normaliseCause('typeerror   at line 99 (0x1)'));
    assert.notEqual(normaliseCause('TypeError'), normaliseCause('ReferenceError'));
  });

  test('an episode at baseline high on the Claude ladder escalates to xhigh, not max [T1-OPUS55-MODELS R5]', () => {
    let ep = createEpisode('t', 'implementer', 'high', EFFORT_LADDERS['claude']!);
    assert.equal(nextSupportedEffort(ep), 'xhigh');
    ep = fail(ep, 1, 'a', true);
    ep = fail(ep, 2, 'b', true);
    ep = fail(ep, 3, 'c', true);
    assert.deepEqual(nextEffortAction(ep, JUSTIFIED), { action: 'attempt', effort: 'xhigh', n: 4, escalated: true });
  });

  test('ladders: Claude uses its own levels, never a translation of GPT strings [T1-OPUS55-MODELS R5]', () => {
    assert.deepEqual(EFFORT_LADDERS['claude'], ['low', 'medium', 'high', 'xhigh', 'max']);
    assert.deepEqual(GPT, ['low', 'medium', 'high', 'xhigh']);
  });
});

describe('T0-SHIP-REPAIR-ATTEMPT: a ship that fails on the candidate code', () => {
  function succeed(ep: EffortEpisode, n: number, options: { progress?: boolean; evidence?: string; effort?: EffortLevel } = {}): EffortEpisode {
    const started = startAttempt(ep, options.effort ?? ep.baseline, addMs(T0, n * 60_000));
    return finishAttempt(started, { finishedAt: addMs(T0, n * 60_000 + 30_000), outcome: 'success', progress: options.progress, evidence: options.evidence });
  }
  /** A succeeded attempt reopened by a review block, with the review-fix repair already running. */
  function runningAfterBlock(ep: EffortEpisode, n: number): EffortEpisode {
    return startAttempt(reopenAfterReviewBlock(ep, 'R3 block'), 'medium', addMs(T0, n * 60_000));
  }

  test('the success that bound the candidate becomes a counted failure with the ship cause, its evidence kept, and the episode reopens at the next baseline attempt', () => {
    const ep = succeed(createEpisode('t', 'implementer', 'medium', GPT), 1, { evidence: 'DoD green' });
    assert.equal(ep.terminal, 'succeeded');
    const step = afterShipFailure(ep, 'ship dod-failed: 3 tests red', JUSTIFIED);
    assert.equal(step.refuted?.n, 1);
    const [refuted] = step.episode.attempts;
    assert.deepEqual([refuted?.outcome, refuted?.cause, refuted?.evidence, refuted?.finishedAt], ['fail', 'ship dod-failed: 3 tests red', 'DoD green; ship dod-failed: 3 tests red', ep.attempts[0]!.finishedAt]);
    assert.equal(step.episode.terminal, undefined, 'the episode is reopened');
    assert.equal(countedAttempts(step.episode).length, 1);
    assert.deepEqual(step.action, { action: 'attempt', effort: 'medium', n: 2, escalated: false });
    assert.equal(afterShipFailure(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1), 'ship verify-failed: x', JUSTIFIED).episode.attempts[0]!.evidence, 'ship verify-failed: x', 'no recorded evidence: the cause alone');
  });

  test('the same ship cause twice without progress stops the episode as same-cause-stop; with progress it does not', () => {
    for (const progress of [false, true]) {
      const first = afterShipFailure(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1, { progress }), 'ship ci-red: CI code defect (expected 2 to equal 3 at line 12)', JUSTIFIED);
      const second = afterShipFailure(succeed(first.episode, 2, { progress }), 'ship ci-red: CI code defect (expected 2 to equal 3 at line 40)', JUSTIFIED);
      if (progress) {
        assert.deepEqual(second.action, { action: 'attempt', effort: 'medium', n: 3, escalated: false });
        assert.equal(second.episode.terminal, undefined);
      } else {
        assert.equal(second.action.action, 'stop');
        assert.equal(second.action.action === 'stop' && second.action.reason, 'same-cause-stop');
        assert.match(second.action.action === 'stop' ? second.action.detail : '', /ship ci-red: ci code defect/);
        assert.equal(second.episode.terminal, 'same-cause-stop', 'the stop is persisted on the episode');
      }
    }
  });

  test('three refuted baseline successes: exhausted without progress, the escalation with progress, and a refuted escalation ends the episode', () => {
    for (const progress of [false, true]) {
      let ep = createEpisode('t', 'implementer', 'medium', GPT);
      let step = afterShipFailure(succeed(ep, 1, { progress }), 'ship dod-failed: a', JUSTIFIED);
      step = afterShipFailure(succeed(step.episode, 2, { progress }), 'ship dod-failed: b', JUSTIFIED);
      step = afterShipFailure(succeed(step.episode, 3, { progress }), 'ship dod-failed: c', JUSTIFIED);
      assert.equal(countedAttempts(step.episode).length, 3);
      if (!progress) {
        assert.equal(step.action.action === 'stop' && step.action.reason, 'exhausted');
        assert.equal(step.episode.terminal, 'exhausted');
        continue;
      }
      assert.deepEqual(step.action, { action: 'attempt', effort: 'high', n: 4, escalated: true });
      ep = succeed(step.episode, 4, { progress, effort: 'high' });
      step = afterShipFailure(ep, 'ship dod-failed: d', JUSTIFIED);
      assert.equal(step.action.action === 'stop' && step.action.reason, 'escalation-failed');
      assert.equal(step.episode.terminal, 'escalation-failed');
      assert.equal(countedAttempts(step.episode).length, 4, 'no fifth attempt');
    }
  });

  test('escalation needs the limits: without them the third refuted success with progress is exhausted', () => {
    let step = afterShipFailure(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1, { progress: true }), 'ship dod-failed: a', JUSTIFIED);
    step = afterShipFailure(succeed(step.episode, 2, { progress: true }), 'ship dod-failed: b', JUSTIFIED);
    step = afterShipFailure(succeed(step.episode, 3, { progress: true }), 'ship dod-failed: c', { harderProblem: true, limitsPermit: false });
    assert.equal(step.action.action === 'stop' && step.action.reason, 'exhausted');
    assert.equal(step.episode.terminal, 'exhausted');
  });

  test('a not-counted record after the success never hides it; with no success to refute the attempts stay and a terminal episode stays terminal', () => {
    let ep = runningAfterBlock(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1), 2);
    ep = finishAttempt(ep, { finishedAt: addMs(T0, 150_000), outcome: 'not-counted', notCountedReason: 'quota' });
    const step = afterShipFailure(ep, 'ship budget-over: 900 lines', JUSTIFIED);
    assert.deepEqual(step.episode.attempts.map((a) => a.outcome), ['fail', 'not-counted']);
    assert.equal(step.refuted?.n, 1);

    const failed = fail(createEpisode('t', 'implementer', 'medium', GPT), 1, 'type error', false);
    const none = afterShipFailure(failed, 'ship scope-blocked: src/x.ts', JUSTIFIED);
    assert.equal(none.refuted, undefined);
    assert.deepEqual(none.episode.attempts, failed.attempts, 'nothing to refute: the attempts are unchanged');
    assert.deepEqual(none.action, { action: 'attempt', effort: 'medium', n: 2, escalated: false });
    const afterBlock = fail(reopenAfterReviewBlock(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1), 'R2 block'), 2, 'type error', false);
    const kept2 = afterShipFailure(afterBlock, 'ship dod-failed: x', JUSTIFIED);
    assert.equal(kept2.refuted, undefined, 'a failure after the reopened success leaves that success alone');
    assert.deepEqual(kept2.episode.attempts, afterBlock.attempts);

    // Three failures with progress, stopped as exhausted where the limits did not permit the escalation.
    const stopped: EffortEpisode = { ...fail(fail(fail(createEpisode('t', 'implementer', 'medium', GPT), 1, 'a', true), 2, 'b', true), 3, 'c', true), terminal: 'exhausted' };
    const kept = afterShipFailure(stopped, 'ship dod-failed: d', JUSTIFIED);
    assert.equal(kept.action.action, 'stop', 'a terminal episode is never reopened by a ship failure');
    assert.equal(kept.episode.terminal, 'exhausted');
  });

  test('a repair already running (opened by a review fix) is the next attempt: the ladder decides on the settled attempts and sets its effort', () => {
    const baseline = afterShipFailure(runningAfterBlock(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1), 2), 'ship dod-failed: a', JUSTIFIED);
    assert.deepEqual(baseline.action, { action: 'attempt', effort: 'medium', n: 2, escalated: false });
    assert.deepEqual(baseline.episode.attempts.map((a) => [a.outcome, a.effort]), [['fail', 'medium'], ['running', 'medium']]);
    assert.equal(baseline.episode.escalationUsed, false);
    let quota = runningAfterBlock(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1), 2);
    quota = startAttempt(finishAttempt(quota, { finishedAt: addMs(T0, 150_000), outcome: 'not-counted', notCountedReason: 'quota' }), 'medium', addMs(T0, 200_000));
    assert.deepEqual(afterShipFailure(quota, 'ship dod-failed: a', JUSTIFIED).action, { action: 'attempt', effort: 'medium', n: 2, escalated: false }, 'the running attempt keeps its ladder number');

    for (const progress of [true, false]) {
      const twice = fail(fail(createEpisode('t', 'implementer', 'medium', GPT), 1, 'a', true), 2, 'b', true);
      const step = afterShipFailure(runningAfterBlock(succeed(twice, 3, { progress }), 4), 'ship dod-failed: c', JUSTIFIED);
      if (progress) {
        assert.deepEqual(step.action, { action: 'attempt', effort: 'high', n: 4, escalated: true });
        assert.deepEqual(step.episode.attempts.map((a) => [a.outcome, a.effort]), [['fail', 'medium'], ['fail', 'medium'], ['fail', 'medium'], ['running', 'high']], 'the running repair is the escalation');
        assert.equal(step.episode.escalationUsed, true);
      } else {
        assert.equal(step.action.action === 'stop' && step.action.reason, 'exhausted');
        assert.equal(step.episode.terminal, 'exhausted');
      }
    }
  });
});

describe('T0-RUNNING-REPAIR-STOP: a repair still running when the ladder stops', () => {
  const STOPS = ['same-cause-stop', 'exhausted', 'escalation-unavailable', 'escalation-failed'] as const;
  const OUTCOMES = [
    { outcome: 'success' },
    { outcome: 'fail', cause: 'type error in a.ts' },
    { outcome: 'not-counted', notCountedReason: 'quota' },
  ] as const;
  function succeed(ep: EffortEpisode, n: number, progress = false): EffortEpisode {
    const started = startAttempt(ep, ep.baseline, addMs(T0, n * 60_000));
    return finishAttempt(started, { finishedAt: addMs(T0, n * 60_000 + 30_000), outcome: 'success', progress });
  }

  test('finishAttempt refuses to finish the running attempt of a stopped episode with any outcome and names the stop; the episode is unchanged [R1]', () => {
    for (const terminal of STOPS) {
      const stopped: EffortEpisode = { ...startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', T0), terminal };
      const before = structuredClone(stopped);
      for (const input of OUTCOMES) {
        assert.throws(() => finishAttempt(stopped, { finishedAt: addMs(T0, 60_000), ...input }), new RegExp(terminal), `${terminal}: ${input.outcome} is refused`);
      }
      assert.deepEqual(stopped, before, `${terminal}: nothing is recorded`);
    }
  });

  test('an episode with no terminal finishes the same running attempt with each outcome [R1]', () => {
    const open = startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', T0);
    for (const input of OUTCOMES) {
      assert.equal(finishAttempt(open, { finishedAt: addMs(T0, 60_000), ...input }).attempts[0]!.outcome, input.outcome);
    }
  });

  test('afterShipFailure that stops the ladder with a repair running keeps the stop and the running attempt as it was, and finishing that attempt is refused [R1]', () => {
    let ep = afterShipFailure(succeed(createEpisode('t', 'implementer', 'medium', GPT), 1), 'ship dod-failed: a', JUSTIFIED).episode;
    ep = afterShipFailure(succeed(ep, 2), 'ship dod-failed: b', JUSTIFIED).episode;
    const running = startAttempt(reopenAfterReviewBlock(succeed(ep, 3), 'R3 block'), 'medium', addMs(T0, 240_000));
    const step = afterShipFailure(running, 'ship dod-failed: c', JUSTIFIED);
    assert.equal(step.action.action === 'stop' && step.action.reason, 'exhausted');
    assert.equal(step.episode.terminal, 'exhausted');
    assert.deepEqual(step.episode.attempts[3], running.attempts[3], 'the running repair is left as it was');
    assert.throws(() => finishAttempt(step.episode, { finishedAt: addMs(T0, 300_000), outcome: 'success' }), /exhausted/);
  });
});

describe('T0-SHIP-FAILURE-UNSETTLED: nothing settled to refute, and the times of a refuted attempt', () => {
  const quota = (ep: EffortEpisode, n: number): EffortEpisode =>
    finishAttempt(startAttempt(ep, ep.baseline, addMs(T0, n * 60_000)), { finishedAt: addMs(T0, n * 60_000 + 30_000), outcome: 'not-counted', notCountedReason: 'quota' });

  test('an episode with no settled attempt keeps its attempts, terminal and escalation, with nothing refuted or promoted; the next step is its running attempt or the ladder\'s first [R1]', () => {
    const empty = createEpisode('t', 'implementer', 'medium', GPT);
    const onlyQuota = quota(empty, 1);
    const cases = [
      { label: 'no attempt', ep: empty, action: { action: 'attempt', effort: 'medium', n: 1, escalated: false } },
      { label: 'a running attempt', ep: startAttempt(empty, 'medium', T0), action: { action: 'attempt', effort: 'medium', n: 1, escalated: false } },
      { label: 'not-counted records', ep: onlyQuota, action: { action: 'attempt', effort: 'medium', n: 1, escalated: false } },
      { label: 'not-counted records and a running attempt', ep: startAttempt(onlyQuota, 'medium', addMs(T0, 120_000)), action: { action: 'attempt', effort: 'medium', n: 1, escalated: false } },
    ];
    for (const { label, ep, action } of cases) {
      const before = structuredClone(ep);
      const step = afterShipFailure(ep, 'ship dod-failed: x', JUSTIFIED);
      assert.deepEqual(step.episode, before, `${label}: the whole episode is returned as it was (task, role, baseline, ladder, attempts, terminal, escalation)`);
      assert.deepEqual(ep, before, `${label}: the input episode is not mutated`);
      assert.equal(step.refuted, undefined, `${label}: nothing is refuted`);
      assert.equal(step.promoted, undefined, `${label}: nothing is promoted`);
      assert.deepEqual(step.action, action, label);
    }
  });

  test('a running attempt at an effort other than the baseline keeps that effort when nothing is settled: no ladder step re-derives it [R1]', () => {
    const running = startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'high', T0);
    const before = structuredClone(running);
    assert.equal(before.escalationUsed, true, 'starting at high used the escalation');
    const step = afterShipFailure(running, 'ship dod-failed: x', JUSTIFIED);
    assert.deepEqual(step.episode, before, 'the whole episode is returned as it was: the running attempt keeps high and the escalation stays used');
    assert.deepEqual(running, before, 'the input episode is not mutated');
    assert.equal(step.promoted, undefined, 'nothing is promoted or demoted');
    assert.deepEqual(step.action, { action: 'attempt', effort: 'high', n: 1, escalated: true });
  });

  test('a terminal episode with nothing settled answers with its terminal, never with its running attempt [R1]', () => {
    const stopped: EffortEpisode = { ...startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', T0), terminal: 'exhausted' };
    const before = structuredClone(stopped);
    const step = afterShipFailure(stopped, 'ship dod-failed: x', JUSTIFIED);
    assert.equal(step.action.action === 'stop' && step.action.reason, 'exhausted');
    assert.deepEqual(step.episode, before, 'the whole episode is returned as it was, its terminal included');
    assert.deepEqual(stopped, before, 'the input episode is not mutated');
  });

  test('the refuted attempt keeps the startedAt and finishedAt of the success it replaces [R2]', () => {
    const started = startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', addMs(T0, 60_000));
    const success = finishAttempt(started, { finishedAt: addMs(T0, 90_000), outcome: 'success' });
    const step = afterShipFailure(success, 'ship dod-failed: x', JUSTIFIED);
    assert.equal(step.refuted?.outcome, 'fail');
    assert.equal(step.refuted?.startedAt, addMs(T0, 60_000));
    assert.equal(step.refuted?.finishedAt, addMs(T0, 90_000));
    assert.deepEqual([step.episode.attempts[0]!.startedAt, step.episode.attempts[0]!.finishedAt], [addMs(T0, 60_000), addMs(T0, 90_000)]);
  });

  test('the JSDoc of afterShipFailure, docs/OPERATIONS.md and the CHANGELOG Unreleased section state both rules [R3]', () => {
    const root = path.resolve(import.meta.dirname, '..', '..');
    const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
    // The comment block that ends directly above `export function afterShipFailure(`, not any comment of the file.
    const source = read('src', 'core', 'effort.ts');
    const fn = source.indexOf('export function afterShipFailure(');
    const docEnd = source.lastIndexOf('*/', fn);
    const docStart = source.lastIndexOf('/**', docEnd);
    assert.ok(fn > 0 && docStart >= 0 && source.slice(docEnd + 2, fn).trim() === '', 'afterShipFailure is preceded directly by its JSDoc');
    const jsdoc = source.slice(docStart, docEnd).replace(/\n \* /g, ' ').replace(/\s+/g, ' ');
    for (const sentence of [
      'An episode with no settled attempt (none, or only running and not-counted ones) has nothing to refute and takes no ladder step: it is returned as it is, and the next step is its running attempt at its own effort, or the ladder\'s first.',
      'The refuted attempt keeps the startedAt and finishedAt of its success; the refutation\'s time is its ATTEMPT_FINISHED journal event.',
    ]) assert.ok(jsdoc.includes(sentence), `the afterShipFailure JSDoc states: ${sentence}`);
    const operations = read('docs', 'OPERATIONS.md');
    for (const sentence of [
      'A ship failure on an episode with no settled attempt (none recorded, or only running and not-counted ones) refutes nothing and takes no ladder step (card T0-SHIP-FAILURE-UNSETTLED): the episode is returned as it is, and the next step is the attempt already running, at its own effort, or else the ladder\'s first.',
      'The refuted attempt keeps the `startedAt` and `finishedAt` of its success, so they still time the implementer\'s attempt; the time of the refutation is the `ATTEMPT_FINISHED` event with `refutedBy` in the journal.',
    ]) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    for (const sentence of [
      '- Ship failure with nothing settled, card T0-SHIP-FAILURE-UNSETTLED: a ship failure on an effort episode with no settled attempt returns the episode unchanged, keeping a running attempt at its own effort, where the ladder step used to re-derive that effort.',
      'A refuted attempt keeping the `finishedAt` of its success is now documented, with the reason (docs/OPERATIONS.md).',
    ]) assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });
});

describe('a dispute and a running repair (card T0-DISPUTE-RUNNING-ATTEMPT)', () => {
  const at = (n: number) => addMs(T0, n * 60_000);
  /** A success, reopened by a review block, with the repair BUILD opened running. */
  function blockedWithRepair(effort: EffortLevel = 'medium'): EffortEpisode {
    const succeeded = finishAttempt(startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', at(1)), { finishedAt: at(2), outcome: 'success' });
    return startAttempt(reopenAfterReviewBlock(succeeded, 'R2 block'), effort, at(3));
  }

  test('acceptance 3: repairAction takes a running attempt as the repair, answers a terminal episode as the ladder does, and asks the ladder when nothing runs [R2]', () => {
    const running = blockedWithRepair();
    const frozen = structuredClone(running);
    assert.deepEqual(repairAction(running, JUSTIFIED), { action: 'attempt', effort: 'medium', n: 2, escalated: false });
    const escalated = blockedWithRepair('high');
    assert.deepEqual(repairAction(escalated, JUSTIFIED), { action: 'attempt', effort: 'high', n: 2, escalated: true }, 'the running attempt keeps its own effort');
    assert.deepEqual(running, frozen, 'the input is never mutated');
    // A terminal episode answers as nextEffortAction does, running attempt or not.
    for (const terminal of ['same-cause-stop', 'exhausted', 'succeeded'] as const) {
      const ended = { ...running, terminal };
      const settled = { ...ended, attempts: ended.attempts.filter((x) => x.outcome !== 'running') };
      assert.deepEqual(repairAction(ended, JUSTIFIED), nextEffortAction(settled, JUSTIFIED), terminal);
    }
    // Nothing running: the ladder's own step.
    const idle = { ...running, attempts: running.attempts.filter((x) => x.outcome !== 'running') };
    assert.deepEqual(repairAction(idle, JUSTIFIED), nextEffortAction(idle, JUSTIFIED));
  });

  test('acceptance 3: settleDisputedRepair settles the running repair as not counted, review-disputed, and restores succeeded only after a success [R1]', () => {
    const running = blockedWithRepair();
    const frozen = structuredClone(running);
    const settled = settleDisputedRepair(running, at(4));
    assert.deepEqual(running, frozen, 'the input is never mutated');
    const repair = settled.attempts.find((x) => x.n === 2)!;
    assert.deepEqual([repair.outcome, repair.notCountedReason, repair.finishedAt], ['not-counted', 'review-disputed', at(4)]);
    assert.equal(settled.terminal, 'succeeded', 'the success that bound the candidate stands');
    assert.deepEqual(settled.attempts.filter((x) => x.n !== 2), running.attempts.filter((x) => x.n !== 2), 'every other attempt is kept as it was');
    assert.equal(countedAttempts(settled).length, countedAttempts({ ...running, attempts: running.attempts.filter((x) => x.outcome !== 'running') }).length, 'nothing is counted');
    // After a failure (a ship refuted the success) the repair is settled but the episode is not succeeded.
    const failed = finishAttempt(startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', at(1)), { finishedAt: at(2), outcome: 'fail', cause: 'ship dod-failed: x' });
    const afterFail = settleDisputedRepair(startAttempt(failed, 'medium', at(3)), at(4));
    assert.equal(afterFail.attempts.find((x) => x.n === 2)?.notCountedReason, 'review-disputed');
    assert.equal(afterFail.terminal, undefined);
    // The last evaluated attempt decides, not the first: a success, then a failure, then the repair.
    const firstSuccess = finishAttempt(startAttempt(createEpisode('t', 'implementer', 'medium', GPT), 'medium', at(1)), { finishedAt: at(2), outcome: 'success' });
    const successThenFail = finishAttempt(startAttempt(reopenAfterReviewBlock(firstSuccess, 'R2 block'), 'medium', at(3)), { finishedAt: at(4), outcome: 'fail', cause: 'dod: x' });
    const afterBoth = settleDisputedRepair(startAttempt({ ...successThenFail, terminal: undefined }, 'medium', at(5)), at(6));
    assert.equal(afterBoth.attempts.find((x) => x.n === 3)?.notCountedReason, 'review-disputed');
    assert.equal(afterBoth.terminal, undefined, 'the last evaluated attempt is a failure');
    // Nothing running: unchanged.
    const idle = { ...running, attempts: running.attempts.filter((x) => x.outcome !== 'running') };
    assert.deepEqual(settleDisputedRepair(idle, at(4)), idle);
    // A terminal episode keeps its terminal and its attempts.
    const stopped = { ...running, terminal: 'exhausted' as const };
    assert.deepEqual(settleDisputedRepair(stopped, at(4)), stopped);
  });
});

describe('T0-ATTEMPT-NUMBER: the ladder number of an attempt', () => {
  const at = (k: number) => addMs(T0, k * 60_000);
  const base = () => createEpisode('t', 'implementer', 'medium', GPT);
  const open = (ep: EffortEpisode, effort: EffortLevel = ep.baseline) => startAttempt(ep, effort, at(ep.attempts.length * 2 + 1));
  const settle = (ep: EffortEpisode, input: { outcome: 'success' | 'fail' | 'not-counted'; notCountedReason?: NotCountedReason; cause?: string; progress?: boolean }) =>
    finishAttempt(ep, { finishedAt: at(ep.attempts.length * 2), ...input });
  const notCounted = (ep: EffortEpisode, reason: NotCountedReason = 'tool-outage') => settle(open(ep), { outcome: 'not-counted', notCountedReason: reason });
  const failed = (ep: EffortEpisode, cause: string, progress = false) => settle(open(ep), { outcome: 'fail', cause, progress });
  const succeeded = (ep: EffortEpisode, progress = false) => settle(open(ep), { outcome: 'success', progress });

  test('T0-ATTEMPT-NUMBER: ladderNumber counts the records before the attempt that are not not-counted, plus one', () => {
    assert.equal(ladderNumber(base(), 0), 1, 'an empty episode');
    const one = notCounted(base());
    assert.deepEqual([ladderNumber(one, 0), ladderNumber(one, 1)], [1, 1], 'one not-counted record');
    const mixed = open(notCounted(failed(base(), 'a')));
    assert.deepEqual(mixed.attempts.map((a) => a.outcome), ['fail', 'not-counted', 'running']);
    assert.deepEqual([0, 1, 2, 3].map((i) => ladderNumber(mixed, i)), [1, 2, 2, 3], 'fail, not-counted, running');
    const afterSuccess = notCounted(notCounted(reopenAfterReviewBlock(succeeded(base()), 'R3 block')));
    assert.deepEqual(afterSuccess.attempts.map((a) => a.outcome), ['success', 'not-counted', 'not-counted']);
    assert.equal(ladderNumber(afterSuccess, 3), 2, 'success, not-counted, not-counted');
    assert.equal(ladderNumber(open(base()), 1), 2, 'a running record counts');
    for (const reason of ['quota', 'expected-red', 'admission-hold', 'tool-outage', 'env-setup', 'review-disputed'] as const) {
      const ep = failed(notCounted(base(), reason), 'a');
      assert.deepEqual([ladderNumber(ep, 1), ladderNumber(ep, 2)], [1, 2], `a not-counted record of reason ${reason}`);
    }
  });

  test('T0-ATTEMPT-NUMBER: repairAction and afterShipFailure name a running attempt by its ladder number, and a promotion keeps the stored n', () => {
    assert.deepEqual(repairAction(open(notCounted(base())), JUSTIFIED), { action: 'attempt', effort: 'medium', n: 1, escalated: false }, 'not-counted, running');
    const reopened = reopenAfterReviewBlock(succeeded(base()), 'R3 block');
    assert.deepEqual(repairAction(open(notCounted(reopened, 'quota'), 'high'), JUSTIFIED), { action: 'attempt', effort: 'high', n: 2, escalated: true }, 'success, not-counted, running at its own effort');
    assert.deepEqual(repairAction(open(reopened), JUSTIFIED), { action: 'attempt', effort: 'medium', n: 2, escalated: false }, 'success, running');
    const ep = open(notCounted(reopenAfterReviewBlock(succeeded(failed(failed(base(), 'a', true), 'b', true), true), 'R3 block'), 'quota'));
    assert.deepEqual(ep.attempts.map((a) => [a.n, a.outcome, a.effort]), [[1, 'fail', 'medium'], [2, 'fail', 'medium'], [3, 'success', 'medium'], [4, 'not-counted', 'medium'], [5, 'running', 'medium']]);
    const step = afterShipFailure(ep, 'ship dod-failed: c', JUSTIFIED);
    assert.deepEqual(step.action, { action: 'attempt', effort: 'high', n: 4, escalated: true });
    assert.deepEqual(step.promoted, { n: 5, from: 'medium', effort: 'high' }, 'the promotion carries the stored n');
    // Stored numbers that do not follow their positions: the index comes from the array (1), never from the stored n (4).
    const gapped: EffortEpisode = { ...base(), attempts: [
      { n: 1, effort: 'medium', startedAt: at(1), finishedAt: at(2), outcome: 'not-counted', notCountedReason: 'tool-outage', progress: false, checksGained: [], checksLost: [] },
      { n: 5, effort: 'medium', startedAt: at(3), outcome: 'running', progress: false, checksGained: [], checksLost: [] },
    ] };
    assert.deepEqual(repairAction(gapped, JUSTIFIED), { action: 'attempt', effort: 'medium', n: 1, escalated: false }, 'repairAction, stored n not following positions');
    assert.deepEqual(afterShipFailure(gapped, 'ship dod-failed: x', JUSTIFIED).action, { action: 'attempt', effort: 'medium', n: 1, escalated: false }, 'afterShipFailure with nothing settled, stored n not following positions');
    const gappedRepair: EffortEpisode = { ...base(), attempts: [
      { n: 1, effort: 'medium', startedAt: at(1), finishedAt: at(2), outcome: 'success', progress: false, checksGained: [], checksLost: [] },
      { n: 2, effort: 'medium', startedAt: at(3), finishedAt: at(4), outcome: 'not-counted', notCountedReason: 'quota', progress: false, checksGained: [], checksLost: [] },
      { n: 7, effort: 'medium', startedAt: at(5), outcome: 'running', progress: false, checksGained: [], checksLost: [] },
    ] };
    assert.deepEqual(afterShipFailure(gappedRepair, 'ship dod-failed: x', JUSTIFIED).action, { action: 'attempt', effort: 'medium', n: 2, escalated: false }, 'afterShipFailure with a running repair, stored n not following positions');
    // A running record that is not last (acceptance 15): the index is the running record's, never the last one's.
    const runningFirst: EffortEpisode = { ...base(), attempts: [
      { n: 1, effort: 'medium', startedAt: at(1), outcome: 'running', progress: false, checksGained: [], checksLost: [] },
      { n: 2, effort: 'medium', startedAt: at(2), finishedAt: at(3), outcome: 'not-counted', notCountedReason: 'quota', progress: false, checksGained: [], checksLost: [] },
    ] };
    assert.deepEqual(repairAction(runningFirst, JUSTIFIED), { action: 'attempt', effort: 'medium', n: 1, escalated: false }, 'repairAction, running record not last');
    assert.deepEqual(afterShipFailure(runningFirst, 'ship dod-failed: x', JUSTIFIED).action, { action: 'attempt', effort: 'medium', n: 1, escalated: false }, 'afterShipFailure with nothing settled, running record not last');
    const repairNotLast: EffortEpisode = { ...base(), attempts: [
      { n: 1, effort: 'medium', startedAt: at(1), finishedAt: at(2), outcome: 'success', progress: false, checksGained: [], checksLost: [] },
      { n: 2, effort: 'medium', startedAt: at(3), outcome: 'running', progress: false, checksGained: [], checksLost: [] },
      { n: 3, effort: 'medium', startedAt: at(4), finishedAt: at(5), outcome: 'not-counted', notCountedReason: 'quota', progress: false, checksGained: [], checksLost: [] },
    ] };
    assert.deepEqual(afterShipFailure(repairNotLast, 'ship dod-failed: x', JUSTIFIED).action, { action: 'attempt', effort: 'medium', n: 2, escalated: false }, 'afterShipFailure with a running repair, running record not last');
  });
});
