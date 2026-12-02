import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
// Namespace import (card T0-REVIEW-EXHAUSTED-CORE): on main the function is absent, so each test fails on its first assertion, not on a link error.
import * as policy from '../../src/core/review-policy.ts';
import { MAX_R3_DECISIONS, type CardRun } from '../../src/core/types.ts';
import { T0 } from './_fixtures.ts';

type Run = Pick<CardRun, 'review' | 'state'>;
type Stop = 'none' | 'lifted' | 'active';
const reviewExhausted = (policy as Record<string, unknown>).reviewExhausted as ((run: Run, commandReviewer: boolean, admitted: number | undefined) => boolean) | undefined;

const makeRun = (state: 'REVIEW_FIX' | 'SHIP', blocks: number, decisions: number, retries: number, stop: Stop): Run => ({
  state,
  review: {
    substantiveBlocks: blocks,
    substantiveDecisions: decisions,
    noVerdictRetriesUsed: retries,
    scriptCounter: 0,
    invocations: stop === 'none' ? [] : [{
      invocationId: 'i1', candidateDigest: 'cand-1', base: 'main', policyVersion: 'v1', reviewer: 'codex', requestedAt: T0, outcome: 'block',
      stopReview: 'review allowance exhausted',
      ...(stop === 'lifted' ? { stopLifted: { at: T0, by: 'owner' } } : {}),
    }],
  },
});

// Main's predicate (src/loop/card-runner.ts:1171-1174 at 4481859d), copied with its literals; `commandReviewer` stands for `formalReview.command.length`.
const mainPredicate = (run: Run, commandReviewer: boolean, admitted: number | undefined): boolean => {
  const recordedStop = run.review.invocations.find((i) => i.stopReview && !i.stopLifted)?.stopReview;
  return recordedStop !== undefined || (commandReviewer
    ? run.review.noVerdictRetriesUsed > 1 || (run.state === 'REVIEW_FIX' && run.review.substantiveBlocks > 0 && run.review.substantiveDecisions >= (admitted ?? MAX_R3_DECISIONS))
    : run.review.substantiveBlocks >= 2 || run.review.noVerdictRetriesUsed > 1 || (run.review.substantiveDecisions >= 2 && run.review.substantiveBlocks > 0 && run.state === 'REVIEW_FIX'));
};

describe('reviewExhausted (src/core/review-policy.ts)', () => {
  test('equals main\'s predicate on every enumerated combination of the input grid', () => {
    assert.equal(typeof reviewExhausted, 'function', 'review-policy.ts exports reviewExhausted');
    const differ: string[] = [];
    for (const commandReviewer of [false, true])
      for (const state of ['REVIEW_FIX', 'SHIP'] as const)
        for (let blocks = 0; blocks <= 3; blocks++)
          for (let decisions = 0; decisions <= 5; decisions++)
            for (let retries = 0; retries <= 2; retries++)
              for (const admitted of [undefined, 1, 3, 6])
                for (const stop of ['none', 'lifted', 'active'] as const) {
                  const run = makeRun(state, blocks, decisions, retries, stop);
                  if (reviewExhausted!(run, commandReviewer, admitted) !== mainPredicate(run, commandReviewer, admitted))
                    differ.push(JSON.stringify({ commandReviewer, state, blocks, decisions, retries, admitted, stop }));
                }
    assert.deepEqual(differ, []);
  });

  test('returns the literal result of each named row', () => {
    assert.equal(typeof reviewExhausted, 'function', 'review-policy.ts exports reviewExhausted');
    // [label, commandReviewer, state, blocks, decisions, retries, admitted, stop, expected]
    const rows: [string, boolean, 'REVIEW_FIX' | 'SHIP', number, number, number, number | undefined, Stop, boolean][] = [
      ['ship-path, SHIP, 2 blocks', false, 'SHIP', 2, 0, 0, undefined, 'none', true],
      ['ship-path, SHIP, 1 block 1 decision', false, 'SHIP', 1, 1, 0, undefined, 'none', false],
      ['command, REVIEW_FIX, 1 block 2 decisions', true, 'REVIEW_FIX', 1, 2, 0, undefined, 'none', false],
      ['command, REVIEW_FIX, 1 block 4 decisions', true, 'REVIEW_FIX', 1, 4, 0, undefined, 'none', true],
      ['command, REVIEW_FIX, 1 block 4 decisions, admitted 6', true, 'REVIEW_FIX', 1, 4, 0, 6, 'none', false],
      ['ship-path, 2 retries', false, 'SHIP', 0, 0, 2, undefined, 'none', true],
      ['ship-path, 1 retry', false, 'SHIP', 0, 0, 1, undefined, 'none', false],
      ['command, 2 retries', true, 'SHIP', 0, 0, 2, undefined, 'none', true],
      ['command, 1 retry', true, 'SHIP', 0, 0, 1, undefined, 'none', false],
      ['active recorded stop', true, 'SHIP', 0, 0, 0, undefined, 'active', true],
      ['lifted recorded stop', true, 'SHIP', 0, 0, 0, undefined, 'lifted', false],
    ];
    const actual = rows.map(([label, cmd, state, blocks, decisions, retries, admitted, stop]) => [label, reviewExhausted!(makeRun(state, blocks, decisions, retries, stop), cmd, admitted)]);
    assert.deepEqual(actual, rows.map(([label, , , , , , , , expected]) => [label, expected]));
  });
});
