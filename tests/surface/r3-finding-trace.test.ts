// bench/outcome/r3-finding-trace.ts tells a severity that the reviewer wrote apart from the default P1, and counts a repeat only where the record links it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { r3FindingTrace } from '../../bench/outcome/r3-finding-trace.ts';
import { recordFindings } from '../../src/core/review-policy.ts';
import { cardRun, T0 } from '../core/_fixtures.ts';

type Over = Record<string, unknown>;
const finding = (id: string, reason: string, over: Over = {}): Over => ({ id, stage: 'formal', round: 1, reason, candidateSha: 'a', raisedAt: T0, ...over });
const again = (reason: string, over: Over = {}): Over => ({ stage: 'formal', round: 2, candidateSha: 'b', at: T0, reason, ...over });
const block = (invocationId: string, decision: number | undefined, candidateSha: string | undefined, over: Over = {}): Over => ({ invocationId, decision, candidateSha, outcome: 'block', candidateDigest: 'd', base: 'main', policyVersion: 'v1', reviewer: 'codex', requestedAt: T0, ...over });
const trace = (findings: Over[], invocations: Over[] = []) => r3FindingTrace(cardRun({ findings, review: { invocations } }));
const none = { P0: 0, P1: 0, P2: 0 };

for (const [reason, severity, origin] of [
  ['[P0] x', 'P0', 'written'], ['[spec] [p1] x', 'P1', 'written'], [' [p2] x', 'P2', 'written'], ['[P1] x, not [P2]', 'P1', 'written'],
  ['[spec][P0] x', 'P1', 'misplaced'], ['x [p2]', 'P1', 'misplaced'], ['x [P1]', 'P1', 'misplaced'], ['[P3] x', 'P1', 'absent'], ['P1 x', 'P1', 'absent'],
] as const) test(`origin: ${reason}`, () => {
  const out = trace([finding('F1', reason)]);
  assert.deepEqual([out.findings[0]!.raised!.severity, out.findings[0]!.raised!.origin], [severity, origin]);
  assert.deepEqual(out.raised, { written: none, misplaced: none, absent: none, [origin]: { ...none, [severity]: 1 } });
});

test('a finding raised as P2 and again as P1 is one finding with one repeat and one upgrade', () => {
  const out = trace([finding('F1', '[P2] x', { severity: 'P1', reraised: [again('re:F1 x'), again('[P2] re:F1 x', { stage: 'pre' })] }), finding('F2', '[P1] y', { reraised: [again('[P2] re:F2 y'), again('[P1] re:F2 y')] }), finding('F3', '[P1] z', { reraised: [again('[P0] re:F3 z'), again('[P1] re:F3 z')] })]);
  assert.deepEqual(out.findings.map((f) => [f.id, f.repeats.length, f.upgraded]), [['F1', 1, true], ['F2', 2, false], ['F3', 2, true]]);
  assert.deepEqual([out.raised.written, out.repeated], [{ P0: 0, P1: 2, P2: 1 }, { written: { P0: 1, P1: 2, P2: 1 }, misplaced: none, absent: { ...none, P1: 1 } }]);
});

test('a pre-review finding counts only when R3 raised it again', () => {
  const out = trace([finding('F1', '[P0] x', { stage: 'pre' }), finding('F2', '[P0] y', { stage: 'pre', reraised: [again('[P1] re:F2 y')] })]);
  assert.deepEqual(out.findings.map((f) => [f.id, f.raised, f.repeats.length]), [['F2', null, 1]]);
  assert.deepEqual([out.raised.written, out.repeated.written], [none, { ...none, P1: 1 }]);
});

test('a mention names its review only when exactly one block has its decision number and commit', () => {
  const id = (...invocations: Over[]) => trace([finding('F1', 'x', { reraised: [again('y')] })], invocations).findings.flatMap((f) => [f.raised!.invocationId, f.repeats[0]!.invocationId]);
  assert.deepEqual(id(block('1', 1, 'a'), block('2', 2, 'b')), ['1', '2']);
  assert.deepEqual(id(block('1', 1, 'a'), block('1b', 1, 'a'), block('2', 2, 'a')), [null, null]);
  assert.deepEqual(id(block('1', undefined, 'a'), block('2', 2, 'b', { outcome: 'pass' })), [null, null]);
  for (const sha of [undefined, '', ' \t']) assert.equal(trace([finding('F1', 'x', { candidateSha: sha })], [block('1', 1, sha)]).findings[0]!.raised!.invocationId, null, JSON.stringify(sha));
});

test('a stored severity that the reason does not give is marked, a missing one stays missing, and an equal identity is only a hint', () => {
  const identity = '0123456789abcdef';
  const out = trace([finding('F1', '[P2] x', { severity: 'P1', identity }), finding('F2', '[P2] x', { identity, advisory: true }), finding('F3', '[P2] x', { severity: 'P2' }), finding('F4', 'x', { stage: 'pre', identity }), finding('F5', 'x')]);
  assert.deepEqual(out.findings.map((f) => [f.id, f.stored, f.storedDiffers, f.advisory, f.sameIdentity, f.repeats]), [['F1', 'P1', true, false, ['F2'], []], ['F2', null, false, true, ['F1'], []], ['F3', 'P2', false, false, [], []], ['F5', null, false, false, [], []]]);
});

test('the record that aidlc writes gives its links, an unknown reference starts a new finding, and no review text or path is returned', () => {
  const round = (findings: never[], n: number, reasons: string[]) => recordFindings(findings, { stage: 'formal', round: n, candidateSha: 'ab'[n - 1]!, at: T0, outcome: 'block', reasons } as never).findings as never[];
  const findings = round(round([], 1, ['[P2] SECRET @ src/SECRET.ts:1: x']), 2, ['[P1] re:F1 SECRET', '[P0] re:F99 SECRET', 'SECRET']);
  const input = cardRun({ findings });
  const before = JSON.stringify(input);
  const out = r3FindingTrace(input);
  assert.deepEqual(out.findings.map((f) => [f.id, f.raised!.severity, f.raised!.round, f.repeats.map((r) => [r.severity, r.round]), f.upgraded]), [['F1', 'P2', 1, [['P1', 2]], true], ['F2', 'P0', 2, [], false], ['F3', 'P1', 2, [], false]]);
  assert.deepEqual([out.goalId, out.cardId], [input.goalId, input.cardId]);
  assert.equal(JSON.stringify(input), before);
  assert.doesNotMatch(JSON.stringify(out), /SECRET/);
});
