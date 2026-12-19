import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { GOAL_TRANSITIONS, GoalTransitionError, assertGoalTransition, stagesForTarget, transitionGoal } from '../../src/core/goal-machine.ts';
import * as machine from '../../src/core/goal-machine.ts';
import { makeStop } from '../../src/core/stop.ts';
import { T0, goal } from './_fixtures.ts';

describe('goal state machine (Q10 / Q15 / Q16)', () => {
  test('transition table matches the v5 diagram; terminal states have no exits', () => {
    assert.deepEqual(GOAL_TRANSITIONS.DONE, []);
    assert.deepEqual(GOAL_TRANSITIONS.STOP, []);
    assert.ok(GOAL_TRANSITIONS.PLAN.includes('CARDS'));
    assert.ok(!GOAL_TRANSITIONS.PLAN.includes('RUN'));
    assert.ok(GOAL_TRANSITIONS.RUN.includes('RUN'), 'next independent ready card');
    assert.throws(() => assertGoalTransition(goal(), 'RUN'), GoalTransitionError);
  });

  test('PLAN -> CARDS needs accepted intent; CARDS -> RUN needs an authorized projection', () => {
    assert.throws(() => assertGoalTransition(goal(), 'CARDS'), /insufficient accepted intent/);
    const cards = transitionGoal(goal(), 'CARDS', T0, { intentAccepted: true });
    assert.equal(cards.state, 'CARDS');
    assert.throws(() => transitionGoal(cards, 'RUN', T0), /not validated\/authorized/);
    assert.equal(transitionGoal(cards, 'RUN', T0, { projectionAuthorized: true }).state, 'RUN');
  });

  test('Q10: VERIFY_ARC requires closed required cards; an empty board is never DONE', () => {
    const run = goal({ state: 'RUN' });
    assert.throws(() => assertGoalTransition(run, 'VERIFY_ARC'), /never DONE/);
    assert.equal(transitionGoal(run, 'VERIFY_ARC', T0, { requiredCardsClosed: true }).state, 'VERIFY_ARC');
  });

  test('Q10/Q15: a development goal closes only after integrated acceptance and never DELIVERs', () => {
    const v = goal({ state: 'VERIFY_ARC' });
    assert.throws(() => assertGoalTransition(v, 'CLOSE'), /integrated acceptance not passed/);
    assert.equal(transitionGoal(v, 'CLOSE', T0, { integratedAcceptancePassed: true }).state, 'CLOSE');
    assert.throws(() => assertGoalTransition(v, 'DELIVER', { integratedAcceptancePassed: true }), /development-only goal has no delivery stage/);
  });

  test('Q16: a non-development target must DELIVER before CLOSE and CLOSE only when delivery is verified', () => {
    const v = goal({ state: 'VERIFY_ARC' }, 'staging');
    assert.throws(() => assertGoalTransition(v, 'CLOSE', { integratedAcceptancePassed: true }), /requires DELIVER before CLOSE/);
    const d = transitionGoal(v, 'DELIVER', T0, { integratedAcceptancePassed: true });
    assert.equal(d.state, 'DELIVER');
    assert.throws(() => assertGoalTransition(d, 'CLOSE'), /delivery target not verified/);
    assert.equal(transitionGoal(d, 'CLOSE', T0, { deliveryVerified: true }).state, 'CLOSE');
  });

  test('Q10: one bounded repair cycle: VERIFY_ARC -> CARDS only while the cycle is available', () => {
    const v = goal({ state: 'VERIFY_ARC' });
    assert.throws(() => assertGoalTransition(v, 'CARDS'), /repair cycle already used/);
    assert.equal(transitionGoal(v, 'CARDS', T0, { repairCycleAvailable: true }).state, 'CARDS');
  });

  const deliveryTargets = ['package', 'staging', 'production', 'migration', 'operations'] as const;

  test('T0-DELIVERY-GUARD-TESTS acceptance 1: VERIFY_ARC -> DELIVER needs passed integrated acceptance on each delivery target [R1] [R2]', () => {
    for (const target of deliveryTargets) {
      const v = goal({ state: 'VERIFY_ARC' }, target);
      const before = structuredClone(v);
      for (const guards of [{}, { integratedAcceptancePassed: false }]) assert.throws(() => transitionGoal(v, 'DELIVER', T0, guards), /integrated acceptance not passed/, `${target} ${JSON.stringify(guards)}`);
      assert.deepEqual(transitionGoal(v, 'DELIVER', T0, { integratedAcceptancePassed: true }), { ...before, state: 'DELIVER' }, target);
      assert.deepEqual(v, before, target);
    }
  });

  test('T0-DELIVERY-GUARD-TESTS acceptance 2: DELIVER -> CARDS needs an available repair cycle on each delivery target [R3]', () => {
    for (const target of deliveryTargets) {
      const d = goal({ state: 'DELIVER' }, target);
      for (const guards of [{}, { repairCycleAvailable: false }]) assert.throws(() => transitionGoal(d, 'CARDS', T0, guards), /repair cycle already used/, `${target} ${JSON.stringify(guards)}`);
      assert.equal(transitionGoal(d, 'CARDS', T0, { repairCycleAvailable: true }).state, 'CARDS', target);
    }
  });

  test('CLOSE -> DONE needs complete closure and marks the goal terminal', () => {
    const c = goal({ state: 'CLOSE' });
    assert.throws(() => assertGoalTransition(c, 'DONE'), /closure incomplete/);
    const done = transitionGoal(c, 'DONE', T0, { closureComplete: true });
    assert.equal(done.terminal, true);
    assert.throws(() => assertGoalTransition(done, 'CLOSE'), /terminal/);
  });

  test('STOP needs a recorded reason, becomes terminal, and refuses further transitions', () => {
    const run = goal({ state: 'RUN' });
    assert.throws(() => transitionGoal(run, 'STOP', T0), /requires a recorded reason/);
    const stopped = transitionGoal(run, 'STOP', T0, {}, makeStop('time', 'deadline', 'hand off', { at: T0 }));
    assert.equal(stopped.terminal, true);
    assert.equal(stopped.stop?.reason, 'time');
    assert.throws(() => assertGoalTransition(stopped, 'RUN'), /terminal/);
    assert.throws(() => assertGoalTransition(stopped, 'STOP'), /terminal/);
  });

  test('WAIT -> PLAN only on an accepted revision', () => {
    const w = goal({ state: 'WAIT' });
    assert.throws(() => assertGoalTransition(w, 'PLAN'), /no accepted revision/);
    assert.equal(transitionGoal(w, 'PLAN', T0, { revisionAccepted: true }).state, 'PLAN');
  });

  test('VERIFY_ARC -> PLAN only on an accepted revision', () => {
    const v = goal({ state: 'VERIFY_ARC' });
    assert.throws(() => assertGoalTransition(v, 'PLAN'), /no accepted revision/);
    assert.equal(transitionGoal(v, 'PLAN', T0, { revisionAccepted: true }).state, 'PLAN');
  });

  test('Q15: stagesForTarget marks disabled stages not_requested, never pass/fail', () => {
    const dev = stagesForTarget('development');
    assert.equal(dev.development, 'pending');
    for (const k of ['package', 'staging', 'production', 'migration', 'operations'] as const) assert.equal(dev[k], 'not_requested');
    const prod = stagesForTarget('production');
    assert.equal(prod.staging, 'pending');
    assert.equal(prod.production, 'pending');
    assert.equal(prod.package, 'not_requested');
    assert.equal(stagesForTarget('package').package, 'pending');
    assert.equal(stagesForTarget('migration').migration, 'pending');
    assert.equal(stagesForTarget('operations').operations, 'pending');
  });
});

describe('T0-GOAL-READMIT-MACHINE: the resumed and the re-admitted goal', () => {
  const stopFor = (reason: 'time' | 'review', cards?: string[]) => ({ ...makeStop(reason, 'stopped', 'resume', { at: T0 }), ...(cards ? { cards } : {}) });
  const rows = [
    { state: 'STOP', reason: 'time', cards: ['T1-A'], out: 'CARDS' },
    { state: 'STOP', reason: 'review', cards: ['T1-A'], out: 'CARDS' },
    { state: 'DONE', reason: undefined, cards: ['T1-A'], out: 'DONE' },
    { state: 'RUN', reason: 'time', cards: ['T1-A'], out: 'CARDS' },
    { state: 'STOP', reason: 'time', cards: [], out: 'PLAN' },
    { state: 'STOP', reason: 'review', cards: [], out: 'PLAN' },
    { state: 'DONE', reason: undefined, cards: [], out: 'DONE' },
    { state: 'RUN', reason: 'time', cards: [], out: 'PLAN' },
  ] as const;

  test('T0-GOAL-READMIT-MACHINE acceptance 1: resumedGoal links the next generation and resumes in CARDS, or in PLAN with no card, after a stop [R1] [R2]', async (t) => {
    for (const row of rows) {
      await t.test(`${row.state} stopped for ${row.reason ?? 'none'} with ${row.cards.length} cards resumes in ${row.out}`, () => {
        const input = goal({ state: row.state, terminal: true, cards: [...row.cards], ...(row.reason ? { stop: stopFor(row.reason) } : {}) });
        const before = structuredClone(input);
        const out = machine.resumedGoal(input);
        assert.deepEqual(out, { ...before, state: row.out, generation: 1, terminal: false, stop: undefined, linkedFrom: 'g1@0' });
        assert.deepEqual(input, before);
      });
    }
  });

  test('T0-GOAL-READMIT-MACHINE acceptance 2: readmittedGoal re-admits a stopped goal through CARDS [R3]', async (t) => {
    for (const stop of [stopFor('time'), stopFor('review', ['T1-A'])]) {
      await t.test(`STOP for ${stop.reason}`, () => {
        const input = goal({ state: 'STOP', terminal: true, stop });
        const before = structuredClone(input);
        assert.deepEqual(machine.readmittedGoal(input), { ...before, state: 'CARDS', terminal: false, stop: undefined });
        assert.deepEqual(input, before);
      });
    }
  });

  test('T0-GOAL-READMIT-MACHINE acceptance 3: the controller writes terminal: false only in createGoal [R5]', () => {
    const source = readFileSync(path.resolve(import.meta.dirname, '..', '..', 'src', 'loop', 'controller.ts'), 'utf8');
    assert.deepEqual(source.match(/terminal: false/g), ['terminal: false']);
  });
});
