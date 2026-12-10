// Card T0-DONE-GOAL-CARD-READERS (issue 796): a goal in state DONE does no more work whatever its `terminal` field holds, so the
// card-goal resolution and the planning claims read it as the orch readers do (`goalEnded`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveCardGoal } from '../../src/core/card-goal.ts';
import { goalEnded } from '../../src/core/types.ts';
import { planningClaims, type PlanningDirs } from '../../src/state/claims.ts';
import { makeGoal } from '../infra/helpers.ts';

const dirs: PlanningDirs = { intentDir: 'intent', specsDir: 'specs', plansDir: 'plans', cardsDir: 'specs/tasks' };
/** A DONE goal a resume left with `terminal` false (the record of issue 592), newest first as the goal store lists goals. */
const doneOpen = makeGoal('g-done', { state: 'DONE', terminal: false, cards: ['T0-X'], intentRef: 'intent/x.md' });

test('T0-DONE-GOAL-CARD-READERS acceptance 1: goalEnded is true for a terminal goal and for DONE, and false for every other open state [R1]', () => {
  const rows = ['PLAN', 'CARDS', 'RUN', 'WAIT', 'VERIFY_ARC', 'DELIVER', 'CLOSE', 'DONE', 'STOP'].map((state) => [state, goalEnded({ terminal: false, state }), goalEnded({ terminal: true, state })]);
  assert.deepEqual(rows, [['PLAN', false, true], ['CARDS', false, true], ['RUN', false, true], ['WAIT', false, true], ['VERIFY_ARC', false, true], ['DELIVER', false, true], ['CLOSE', false, true], ['DONE', true, true], ['STOP', false, true]]);
});

test('T0-DONE-GOAL-CARD-READERS acceptance 2: an open goal that projects the card wins over a DONE goal with terminal false [R2] [R5]', () => {
  const open = (['RUN', 'CARDS', 'STOP'] as const).map((state) => makeGoal(`g-${state.toLowerCase()}`, { state, cards: ['T0-X'] }));
  const chosen = open.flatMap((g) => [resolveCardGoal([g, doneOpen], 'T0-X'), resolveCardGoal([doneOpen, g], 'T0-X')]);
  assert.deepEqual(chosen, ['g-run', 'g-run', 'g-cards', 'g-cards', 'g-stop', 'g-stop'].map((goalId) => ({ ok: true, goalId })));
});

test('T0-DONE-GOAL-CARD-READERS acceptance 3: with no open goal, a DONE goal with terminal false counts with the terminal goals [R2] [R5]', () => {
  const stopped = makeGoal('g-stop', { state: 'STOP', terminal: true, cards: ['T0-X'] });
  assert.deepEqual(resolveCardGoal([doneOpen], 'T0-X'), { ok: true, goalId: 'g-done' });
  const two = resolveCardGoal([doneOpen, stopped], 'T0-X');
  assert.ok(!two.ok && two.error.includes('is projected by no active goal and by 2 terminal goals (g-done, g-stop)'), JSON.stringify(two));
});

test('T0-DONE-GOAL-CARD-READERS acceptance 4: a DONE goal with terminal false claims no planning file; a RUN, CARDS or STOP goal still claims its card [R3] [R5]', () => {
  const open = ([['RUN', 'T0-Y'], ['CARDS', 'T0-Z'], ['STOP', 'T0-W']] as const).map(([state, card]) => makeGoal(`g-${state.toLowerCase()}`, { state, cards: [card] }));
  assert.deepEqual(Object.fromEntries(planningClaims([doneOpen, ...open], dirs, () => undefined)), { 'specs/tasks/T0-Y.md': 'g-run', 'specs/tasks/T0-Z.md': 'g-cards', 'specs/tasks/T0-W.md': 'g-stop' });
});
