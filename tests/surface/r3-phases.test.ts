// bench/outcome/r3-phases.ts gives each formal review of one card run exactly one phase, and says "unknown" where a record does not hold the answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { r3Phases } from '../../bench/outcome/r3-phases.ts';
import { CardRun } from '../../src/core/types.ts';
import { recordReviewOutcome } from '../../src/core/review-policy.ts';
import { cardRun, T0 } from '../core/_fixtures.ts';

type Over = Record<string, unknown>;
const inv = (invocationId: string, outcome: string, digest = 'A', over: Over = {}): Over => ({ invocationId, outcome, candidateDigest: digest, base: 'main', policyVersion: 'v1', reviewer: 'codex', requestedAt: T0, ...over });
const run = (invocations: Over[], over: Over = {}) => cardRun({ review: { invocations }, ...over });
const phases = (...invocations: Over[]) => [...r3Phases(run(invocations)).entries.values()].map((e) => e.phase).join(' ');

test('a wait, a first pass, a block of the second pass and a repair stay apart', () => {
  const kept = { decision: 2, mergeBlocking: true, candidateSha: 'c1', policyHash: 'h1', effort: 'high' };
  const out = r3Phases(run([inv('w', 'quota-hold'), inv('p', 'pass'), inv('s', 'block', 'A', { secondPass: true, ...kept }), inv('r', 'pass', 'B')]));
  assert.deepEqual([...out.entries].map(([id, e]) => [id, e.phase]), [['w', 'undecided'], ['p', 'first'], ['s', 'second-pass'], ['r', 'repair']]);
  assert.deepEqual(out.entries.get('s'), { phase: 'second-pass', outcome: 'block', candidateDigest: 'A', reviewer: 'codex', ...kept });
  assert.equal(out.first, 'pass');
  const none = { pass: 0, block: 0, undecided: 0 };
  assert.deepEqual(out.counts, { first: { ...none, pass: 1 }, repair: { ...none, pass: 1 }, 'after-pass': none, 'second-pass': { ...none, block: 1 }, 'base-sync': none, repeat: none, ruling: none, undecided: { ...none, undecided: 1 } });
});

for (const [name, expected, ...invocations] of [
  ['no review', ''],
  ['three reviews without a decision', 'undecided undecided undecided', inv('1', 'pending'), inv('2', 'no-verdict', 'A', { secondPass: true }), inv('3', 'quota-hold', 'A', { baseSync: true, ruled: true })],
  ['a block, a wait and two repairs', 'first undecided repair repair', inv('1', 'block'), inv('2', 'no-verdict', 'B'), inv('3', 'block', 'B'), inv('4', 'pass', 'C')],
  ['two more requests on the blocked candidate', 'first repair repair', inv('1', 'block'), inv('2', 'block'), inv('3', 'pass')],
  ['a new candidate after a pass', 'first after-pass repair', inv('1', 'pass'), inv('2', 'block', 'B'), inv('3', 'pass', 'C')],
  ['a block on the passed candidate without the mark of a second pass', 'first after-pass', inv('1', 'pass'), inv('2', 'block')],
  ['a pass again on a passed candidate', 'first after-pass repeat', inv('1', 'pass'), inv('2', 'pass', 'B'), inv('3', 'pass')],
  ['a base sync that blocks', 'first base-sync repair', inv('1', 'pass'), inv('2', 'block', 'B', { baseSync: true, secondPass: true }), inv('3', 'pass', 'C')],
  ['a ruling settles the block before it', 'first ruling after-pass repeat', inv('1', 'block'), inv('2', 'pass', 'A', { ruled: true }), inv('3', 'pass', 'B'), inv('4', 'pass')],
  ['a ruling alone is no first decision', 'ruling', inv('1', 'pass', 'A', { ruled: true, baseSync: true, secondPass: true })],
] as [string, string, ...Over[]][]) test(`phases: ${name}`, () => assert.equal(phases(...invocations), expected));

test('a run without a first decision has first null, and two goals of one card stay two runs', () => {
  assert.equal(r3Phases(run([inv('1', 'pass', 'A', { ruled: true }), inv('2', 'pending', 'B')])).first, null);
  const [one, two] = [r3Phases(run([inv('1', 'block')])), r3Phases(run([inv('1', 'pass')], { goalId: 'g2' }))];
  assert.deepEqual([one.goalId, one.first, two.goalId, two.first, one.cardId === two.cardId], ['g1', 'block', 'g2', 'pass', true]);
});

test('an equal copy counts once, two different records of one id are refused, and an id is kept as it is', () => {
  for (const id of ['__proto__', 'a\tb', 'a\nb', ' a ', '\u{1F600}']) {
    assert.deepEqual([...r3Phases(run([inv(id, 'block'), inv('2', 'pass', 'B'), inv(id, 'block')])).entries].map(([k, e]) => [k, e.phase]), [[id, 'first'], ['2', 'repair']]);
    assert.throws(() => r3Phases(run([inv(id, 'block'), inv(id, 'block', 'A', { candidateSha: 'c1' })])), { message: `two different records of review invocation ${JSON.stringify(id)}` });
  }
});

test('a merge-blocking decision from number 3 or 4 is yes, no or unknown', () => {
  const late = (...over: Over[]) => { const r = r3Phases(run(over.map((o, i) => inv(`${i}`, 'block', `${i}`, o)))); return [r.blockedFrom3, r.blockedFrom4]; };
  assert.deepEqual([late(), late({ decision: 2, mergeBlocking: true }), late({ decision: 4, mergeBlocking: false })], [[false, false], [false, false], [false, false]]);
  assert.deepEqual([late({ decision: 3, mergeBlocking: true }), late({ decision: 4, mergeBlocking: true })], [[true, false], [true, true]]);
  assert.deepEqual([late({ mergeBlocking: true }), late({ decision: 3 }), late({}, { decision: 4, mergeBlocking: true })], [[null, null], [null, false], [true, true]]);
  const passes = r3Phases(run([inv('1', 'pass', 'A', { decision: 3 })]));
  assert.deepEqual([passes.blockedFrom3, passes.blockedFrom4], [false, false]);
});

test('the ledger that aidlc writes gives the phases, its counters agree, and no review text is returned', () => {
  let review = CardRun.parse(run([])).review;
  for (const [id, digest, outcome, over] of [['1', 'A', 'block-defect', {}], ['2', 'B', 'pass', {}], ['3', 'B', 'pass', { secondPass: true }], ['4', 'C', 'pass', {}], ['5', 'C', 'pass', {}]] as const) {
    const { outcome: _, ...record } = inv(id, '', digest, { verdictRef: 'SECRET', advisory: ['SECRET'], stopReview: 'SECRET', ...over }) as never as CardRun['review']['invocations'][number];
    review = recordReviewOutcome(review, record, { outcome, runStatus: 'success', mergeBlocking: outcome === 'block-defect' } as never, undefined).ledger;
  }
  const input = run([], { review });
  const before = JSON.stringify(input);
  const out = r3Phases(input);
  assert.deepEqual([...out.entries.values()].map((e) => e.phase), ['first', 'repair', 'second-pass', 'after-pass', 'repeat']);
  assert.equal(review.substantiveDecisions, 3);
  assert.equal(JSON.stringify(input), before);
  assert.doesNotMatch(JSON.stringify({ ...out, entries: [...out.entries] }), /SECRET/);
});
