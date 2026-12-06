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
