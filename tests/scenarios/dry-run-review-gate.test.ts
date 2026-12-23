// Card T0-DRY-RUN-REVIEW-GATE (issue 1500): a required review with no reviewer command stops a remote card on the dry-run ship path.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProjectConfig } from '../../src/config.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { driveCardToDone, goalForCards, makeFixture, writeCard } from './_harness.ts';

const ID = 'T0-GATE';
const REFUSED = { gateRequired: true, formalReview: { command: [] } };

/** A fixture whose card is at its first `card next` under `config`; `next` runs `card next` with the settings of `over` added. */
function setup(config: Record<string, unknown> = {}) {
  const fx = makeFixture({ config });
  writeCard(fx, { id: ID, title: 'review gate' });
  const goal = goalForCards(fx, [ID]), ship = new DryRunShipPath(['merged']);
  const runner = (over: Record<string, unknown> = {}) => new CardRunner({ ...fx.deps, config: ProjectConfig.parse({ ...fx.config, ...over }), shipPath: ship });
  const next = (over?: Record<string, unknown>) => runner(over).next(goal, fx.card(ID), fx.controller.ensureCardRun(goal, ID));
  return { fx, goal, ship, runner, next };
}

for (const state of ['a new run', 'a run that is ready to ship']) test(`T0-DRY-RUN-REVIEW-GATE acceptance 1: ${state} stops for capability, names both settings, and records no operation, review request, worktree or attempt [R1] [R2]`, () => {
  const { fx, goal, ship, runner, next } = setup();
  try {
    if (state !== 'a new run') {
      next();
      runner().recordAttempt(goal, fx.card(ID), next().run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    }
    const before = fx.controller.ensureCardRun(goal, ID), { run, directive } = next(REFUSED);
    assert.ok(directive.kind === 'stop' && directive.stop.reason === 'capability', directive.narration);
    assert.match(directive.stop.detail, /gateRequired is true and formalReview\.command is empty.*set formalReview\.command in aidlc\.config\.json/);
    assert.deepEqual([run.state, run.mergeVerified, fx.ops.list({ goalId: goal.id }).length, fx.queue.list().length, ship.requests.length], ['STOP', false, 0, 0, 0]);
    assert.deepEqual([run.worktree, run.effort], [before.worktree, before.effort], 'no worktree and no attempt is recorded');
  } finally {
    fx.cleanup();
  }
});

test('T0-DRY-RUN-REVIEW-GATE acceptance 2: no other setting stops a new run for capability, and the default gate still ends as DONE [R3]', () => {
  const reviewer = { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000 };
  for (const over of [{ gateRequired: false }, { formalReview: reviewer }, { mode: 'local' }, { shipPath: 'scaffold' }, { shipPath: 'github', repository: 'o/r' }]) {
    const { fx, next } = setup({ ...REFUSED, ...over });
    try {
      assert.notEqual(next().run.stop?.reason, 'capability', JSON.stringify(over));
    } finally {
      fx.cleanup();
    }
  }
  const { fx, goal } = setup();
  try {
    assert.equal(driveCardToDone(fx, goal.id, ID).state, 'DONE');
  } finally {
    fx.cleanup();
  }
});

test('T0-DRY-RUN-REVIEW-GATE acceptance 3: a run with a verified merge goes on to its closure [R3]', () => {
  const { fx, goal, runner, next } = setup();
  try {
    next();
    runner().recordAttempt(goal, fx.card(ID), next().run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-1' });
    assert.equal(next().run.mergeVerified, true, 'the simulated merge under the default gate');
    assert.equal(next(REFUSED).directive.kind, 'close');
  } finally {
    fx.cleanup();
  }
});
