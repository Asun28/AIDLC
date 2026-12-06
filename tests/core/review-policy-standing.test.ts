import { test } from 'node:test';
import assert from 'node:assert/strict';
// Namespace import (card T0-SHIP-REPLAY-DECISION): on the baseline the entry point is absent and each test fails at its
// call, so the RED is the behaviour, not a link error that aborts the file.
import * as policy from '../../src/core/review-policy.ts';
import { ReviewLedger, type Verdict } from '../../src/core/types.ts';
import { T0 } from './_fixtures.ts';

const SHA = 'a'.repeat(40);
const inv = (id: string, candidateDigest: string) => ({ invocationId: id, candidateDigest, base: 'main', policyVersion: 'v1', reviewer: 'codex', requestedAt: T0 });
const specBlock: Verdict = { verdict: 'block', reasons: ['[spec] 6 tests missing'], sha: SHA, run_status: 'success', axes: { spec: { verdict: 'block', reasons: ['tests missing'] }, standards: { verdict: 'pass', reasons: [] } } };
const pass: Verdict = { verdict: 'pass', reasons: [], sha: SHA, run_status: 'success' };
const blocked = policy.classifyVerdict(specBlock, { candidateSha: SHA, tier: 'S' });
const passed = policy.classifyVerdict(pass, { candidateSha: SHA, tier: 'S' });

/** A stored ledger built through the public recorder: each outcome is a decision on its own candidate. */
function ledgerOf(outcomes: Array<'pass' | 'block'>): ReviewLedger {
  let ledger = ReviewLedger.parse({});
  outcomes.forEach((o, n) => {
    ledger = policy.recordReviewOutcome(ledger, inv(`i${n}`, `cand-${n}`), o === 'pass' ? passed : blocked, o === 'pass' ? pass : specBlock).ledger;
  });
  return ledger;
}

// Card T0-SHIP-REPLAY-DECISION acceptance 1 [R1] [R2]: a standing block after a pass is the third decision the allowance refuses.
test('T0-SHIP-REPLAY-DECISION 1: a standing block with two decisions stops for review with the two-decision allowance detail', () => {
  assert.deepEqual(policy.decideStanding(ledgerOf(['pass', 'block']), blocked), { action: 'stop-review', detail: 'a further required review exceeds the two-decision allowance' });
});

test('T0-SHIP-REPLAY-DECISION 1: a standing second block stops for review', () => {
  assert.deepEqual(policy.decideStanding(ledgerOf(['block', 'block']), blocked), { action: 'stop-review', detail: 'second substantive block' });
});

test('T0-SHIP-REPLAY-DECISION 1: a standing first block with one decision leaves one decision for the repair', () => {
  assert.deepEqual(policy.decideStanding(ledgerOf(['block']), blocked), { action: 'review-fix', remainingDecisions: 1 });
});
