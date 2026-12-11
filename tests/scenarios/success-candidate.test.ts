/**
 * Card T0-SUCCESS-NO-CANDIDATE (issue 968): with a review gate configured, a success attempt that binds no candidate is
 * refused and no attempt is recorded, since each gate finds its decisions by the candidate digest; with no gate it is
 * recorded as before.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goalForCards, makeFixture, writeCard, type Fixture } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

const CARD = 'T0-SNC';
const R2 = { command: ['fake-r2'], reviewer: 'fake-r2', rounds: 1, timeoutMs: 1000, onExhausted: 'stop', shell: false };
const R3 = { command: ['fake-p', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false };
const SUCCESS = { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1' } as const;

/** A dry-run card at BUILD with attempt 1 running, under `config`. */
function atBuild(config: Record<string, unknown>): { fx: Fixture; runner: CardRunner; goalId: string } {
  const fx = makeFixture({ config });
  writeCard(fx, { id: CARD, title: 'success binds a candidate', allowPaths: ['src/t0-snc.ts'] });
  const goalId = goalForCards(fx, [CARD]).id;
  const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: scriptedRunner({}) });
  let r = runner.next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD));
  r = runner.next(fx.goal(goalId), fx.card(CARD), r.run);
  assert.equal(r.directive.kind, 'build', r.directive.narration);
  return { fx, runner, goalId };
}

for (const [name, config] of [['R3', { formalReview: R3 }], ['R2', { preReview: R2 }], ['R2 and R3', { preReview: R2, formalReview: R3 }]] as const) {
  test(`T0-SUCCESS-NO-CANDIDATE acceptance 1 (${name}): with a review gate configured, a success that binds no candidate is refused and no attempt is recorded (issue 968) [R1] [R2] [R4]`, () => {
    const { fx, runner, goalId } = atBuild(config);
    try {
      const before = fx.store.getCardRun(goalId, CARD)!;
      const events = fx.events(goalId).length;
      assert.throws(() => runner.recordAttempt(fx.goal(goalId), fx.card(CARD), before, SUCCESS), new RegExp(`^Error: a successful attempt on card ${CARD} binds no candidate.*no attempt was recorded.*--candidate-sha`, 's'), name);
      assert.deepEqual(fx.store.getCardRun(goalId, CARD), before, `${name}: the stored run is unchanged`);
      assert.equal(fx.events(goalId).length, events, `${name}: nothing is journaled`);
      assert.throws(() => runner.recordAttempt(fx.goal(goalId), fx.card(CARD), before, { outcome: 'success', redReceipt: 'red:1' }), /binds no candidate/, `${name}: the check comes before the missing DoD receipt`);
      const bound = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), before, { ...SUCCESS, candidateSha: 'sha-snc' });
      assert.deepEqual([bound.effort?.attempts.at(-1)?.outcome, bound.candidate?.sha], ['success', 'sha-snc'], `${name}: the same success with a candidate is recorded`);
    } finally {
      fx.cleanup();
    }
  });
}

test('T0-SUCCESS-NO-CANDIDATE acceptance 2: with no review gate configured, a success that binds no candidate is recorded as before [R3]', () => {
  const { fx, runner, goalId } = atBuild({});
  try {
    const saved = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!, SUCCESS);
    assert.deepEqual([saved.effort?.attempts.at(-1)?.outcome, saved.candidate, saved.dodReceipt], ['success', undefined, 'dod:1']);
  } finally {
    fx.cleanup();
  }
});
