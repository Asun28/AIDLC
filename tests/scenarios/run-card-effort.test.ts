import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goalForCards, makeFixture, writeCard } from './_harness.ts';
import type { Directive } from '../../src/loop/directive.ts';

const ID = 'T1-EFFORT-RUN';

/** A goal on the Claude ladder whose one card has a diagnosis, 4 allow_paths, tier S and tdd. */
function setup() {
  const fx = makeFixture({ config: { family: 'claude' } });
  writeCard(fx, { id: ID, title: 'effort run', allowPaths: ['src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts'], tier: 'S', tdd: true, diagnosis: { root_cause: 'a known cause' } });
  const goal = goalForCards(fx, [ID]);
  return { fx, goal };
}

function runCardEffort(d: Directive): string {
  assert.equal(d.kind, 'run-card', d.narration);
  return d.kind === 'run-card' ? d.effort : '';
}

test('T1-ORCH-EFFORT-RULE acceptance 3: with no card run, the run-card directive carries high for a card with diagnosis, 4 paths, tier S and tdd [R3]', () => {
  const { fx, goal } = setup();
  try {
    assert.equal(fx.store.getCardRun(goal.id, ID), undefined, 'no card run yet');
    assert.equal(runCardEffort(fx.controller.next(goal.id)), 'high');
  } finally {
    fx.cleanup();
  }
});

test('T1-ORCH-EFFORT-RULE acceptance 4: a stored effort baseline of low wins over the rule [R3]', () => {
  const { fx, goal } = setup();
  try {
    fx.controller.ensureCardRun(goal, ID);
    fx.store.updateCardRun(goal.id, ID, (current) => ({ ...current!, effort: { taskId: ID, role: 'implementer', baseline: 'low', ladder: ['low', 'medium', 'high', 'xhigh', 'max'], attempts: [], escalationUsed: false } }));
    assert.equal(runCardEffort(fx.controller.next(goal.id)), 'low');
  } finally {
    fx.cleanup();
  }
});

test('T0-EFFORT-LADDER-ONE acceptance 4: with no implementer profile, the run-card effort, the BUILD effort and the stored episodes keep the low, medium, high ladder [R3]', () => {
  const { fx, goal } = setup();
  try {
    fx.store.saveGoal({ ...goal, roleProfiles: goal.roleProfiles.filter((p) => p.role !== 'implementer') });
    const g = () => fx.goal(goal.id), card = fx.card(ID), runner = fx.runner();
    assert.deepEqual(g().roleProfiles.map((p) => p.role), ['planner', 'investigator', 'reviewer', 'release-specialist']);
    assert.equal(runCardEffort(fx.controller.next(goal.id)), 'medium');
    const prepared = runner.next(g(), card, fx.controller.ensureCardRun(g(), ID));
    assert.equal(prepared.directive.kind, 'prepare', prepared.directive.narration);
    const build = runner.next(g(), card, prepared.run).directive;
    assert.deepEqual(build.kind === 'build' ? [build.kind, build.effort] : [build.kind, build.narration], ['build', 'medium']);
    assert.deepEqual(fx.store.getCardRun(goal.id, ID)!.effort, { taskId: ID, role: 'implementer', baseline: 'medium', ladder: ['low', 'medium', 'high'], attempts: [{ n: 1, effort: 'medium', startedAt: '2026-09-11T00:00:00.000Z', outcome: 'running', progress: false, checksGained: [], checksLost: [] }], escalationUsed: false });
    fx.store.updateCardRun(goal.id, ID, (current) => ({ ...current!, effort: undefined }));
    runner.recordAttempt(g(), card, fx.store.getCardRun(goal.id, ID)!, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    assert.deepEqual(fx.store.getCardRun(goal.id, ID)!.effort, { taskId: ID, role: 'implementer', baseline: 'medium', ladder: ['low', 'medium', 'high'], attempts: [{ n: 1, effort: 'medium', startedAt: '2026-09-11T00:00:00.000Z', finishedAt: '2026-09-11T00:00:00.000Z', outcome: 'success', progress: false, checksGained: [], checksLost: [], loopDod: { ran: false, command: 'node --test tests/t1-effort-run.test.ts', reason: 'no-directory' } }], escalationUsed: false, terminal: 'succeeded' });
  } finally {
    fx.cleanup();
  }
});
