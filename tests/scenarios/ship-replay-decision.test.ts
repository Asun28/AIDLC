import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, candidateShaFor } from './_harness.ts';
import { DryRunShipPath, type ShipOutcomeClass } from '../../src/delivery/ship.ts';
import type { Verdict } from '../../src/core/types.ts';
import { cardFamily } from '../infra/card-family.ts';

// Card T0-SHIP-REPLAY-DECISION (issue 581): a replayed ship result decides a standing block with the core review rule. The
// replay calls applyShipResult directly, as T1-REVIEW-FINDINGS-4 acceptance 16 does: through next() a second blocking decision
// already stops, so only a direct replay reaches the standing-decision branch.

const BLOCK: Verdict = {
  verdict: 'block',
  reasons: ['[spec] 6 tests missing @ src/hello.ts'],
  axes: { spec: { verdict: 'block', reasons: ['tests missing'] }, standards: { verdict: 'pass', reasons: [] } },
  sha: candidateShaFor('T1-HELLO'),
  run_status: 'success',
};
const PASS: Verdict = { verdict: 'pass', reasons: [], sha: candidateShaFor('T1-HELLO'), run_status: 'success' };

/** Ships the Tier-S card once through next() and captures the arguments of that ship result for a replay. */
function shipOnce(outcome: ShipOutcomeClass, verdict: Verdict) {
  const fx = makeFixture();
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello', tier: 'S', reviewGate: 'codex {verdict:pass}', acceptance: ['1. hello() returns hello. [dod arm 1]'] });
  const goal = goalForCards(fx, ['T1-HELLO']);
  const runner = fx.runner(new DryRunShipPath([outcome, outcome], verdict));
  const card = fx.card('T1-HELLO');
  const g = () => fx.goal(goal.id);
  const realApply = runner.applyShipResult.bind(runner);
  let captured: Parameters<typeof realApply> | undefined;
  runner.applyShipResult = ((...args: Parameters<typeof realApply>) => {
    captured ??= args;
    return realApply(...args);
  }) as typeof runner.applyShipResult;
  let r = runner.next(g(), card, fx.controller.ensureCardRun(g(), 'T1-HELLO'));
  r = runner.next(g(), card, r.run);
  const run = runner.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: candidateShaFor('T1-HELLO') });
  const first = runner.next(g(), card, run);
  runner.applyShipResult = realApply;
  assert.ok(captured, 'fixture: the ship result was applied once');
  const [, , , result, operationId, reviewKey, candidateDigest] = captured;
  const decided = () => fx.events(goal.id).filter((e) => e.type === 'REVIEW_DECIDED').length;
  const replay = () => runner.applyShipResult(g(), card, fx.store.getCardRun(goal.id, 'T1-HELLO')!, result, operationId, reviewKey, candidateDigest);
  return { fx, goal, first, decided, replay };
}

test('T0-SHIP-REPLAY-DECISION 2: a replayed standing block after a pass and a block stops the card for review and records nothing new', () => {
  const s = shipOnce('review-blocked', BLOCK);
  try {
    assert.equal(s.first.directive.kind, 'review-fix', s.first.directive.narration);
    // The stored ledger becomes one pass (an earlier candidate) and this block: two decisions, one block, no stop on the run.
    const stored = s.fx.store.updateCardRun(s.goal.id, 'T1-HELLO', (current) => {
      const block = current!.review.invocations[0]!;
      const earlier = { ...block, invocationId: 'ship:earlier', candidateDigest: 'earlier-candidate', artifactDigest: undefined, outcome: 'pass' as const, mergeBlocking: false };
      return { ...current!, review: { ...current!.review, invocations: [earlier, block], substantiveDecisions: 2, substantiveBlocks: 1 } };
    });
    assert.equal(stored.stop, undefined, 'fixture: no stop record on the run');
    assert.notEqual(stored.state, 'STOP', 'fixture: the run is not stopped');
    const decidedBefore = s.decided();
    const replay = s.replay();
    assert.equal(replay.directive.kind, 'stop', replay.directive.narration);
    assert.match(replay.directive.narration, /a further required review exceeds the two-decision allowance/);
    assert.equal(replay.run.review.invocations.length, stored.review.invocations.length, 'no new invocation');
    assert.equal(replay.run.findings.length, stored.findings.length, 'no new finding');
    assert.equal(s.decided(), decidedBefore, 'no second REVIEW_DECIDED');
  } finally {
    s.fx.cleanup();
  }
});

test('T0-SHIP-REPLAY-DECISION 3: a replayed standing first block with one decision still routes to REVIEW_FIX', () => {
  const s = shipOnce('review-blocked', BLOCK);
  try {
    assert.equal(s.first.directive.kind, 'review-fix', s.first.directive.narration);
    const decidedBefore = s.decided();
    const replay = s.replay();
    assert.equal(replay.directive.kind, 'review-fix', replay.directive.narration);
    assert.equal(replay.run.state, 'REVIEW_FIX');
    assert.equal(replay.run.review.substantiveDecisions, 1, 'no second decision');
    assert.equal(s.decided(), decidedBefore, 'no second REVIEW_DECIDED');
  } finally {
    s.fx.cleanup();
  }
});

test('T0-SHIP-REPLAY-DECISION 3: a replayed standing pass still returns the close directive', () => {
  const s = shipOnce('merged', PASS);
  try {
    assert.equal(s.first.directive.kind, 'close', s.first.directive.narration);
    const decidedBefore = s.decided();
    const replay = s.replay();
    assert.equal(replay.directive.kind, 'close', replay.directive.narration);
    assert.equal(replay.run.review.substantiveDecisions, 1, 'no second decision');
    assert.equal(s.decided(), decidedBefore, 'no second REVIEW_DECIDED');
  } finally {
    s.fx.cleanup();
  }
});

test('T0-SHIP-REPLAY-DECISION 4: the card runner builds no review decision by hand', () => {
  // Every file of the card runner (src/loop/card-*.ts).
  const root = path.resolve(import.meta.dirname, '..', '..');
  assert.deepEqual(cardFamily(root).filter((file) => readFileSync(path.join(root, file), 'utf8').includes('as LedgerDecision')), [], 'files of the card runner that hold `as LedgerDecision`');
});
