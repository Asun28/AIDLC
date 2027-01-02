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
const counts = (over: Record<string, Over> = {}) => Object.fromEntries(['written', 'misplaced', 'absent'].map((origin) => [origin, { P0: 0, P1: 0, P2: 0, ...over[origin] }]));

for (const [reason, severity, origin] of [
  ['[P0] x', 'P0', 'written'], ['[spec] [p1] x', 'P1', 'written'], [' [p2] x', 'P2', 'written'], ['[P1] x, not [P2]', 'P1', 'written'],
  ['[spec][P0] x', 'P1', 'misplaced'], ['x [p2]', 'P1', 'misplaced'], ['x [P1]', 'P1', 'misplaced'], ['[P3] x', 'P1', 'absent'], ['P1 x', 'P1', 'absent'],
] as const) test(`origin: ${reason}`, () => {
  const out = trace([finding('F1', reason, { reraised: [again(reason)] })]);
  const one = counts({ [origin]: { [severity]: 1 } });
  assert.deepEqual([out.findings[0]!.raised!, ...out.findings[0]!.repeats].map((m) => [m.severity, m.origin]), [[severity, origin], [severity, origin]]);
  assert.deepEqual([out.raised, out.repeated], [one, one]);
});

test('a finding raised as P2 and again as P1 is one finding with one repeat and one upgrade', () => {
  const check = (first: Over, repeats: unknown[], upgraded: boolean, raised: Over, repeated: Record<string, Over>) => {
    const out = trace([first]);
    assert.deepEqual([out.findings.map((f) => [f.id, f.repeats.map((r) => [r.severity, r.round]), f.upgraded]), out.raised, out.repeated], [[['F1', repeats, upgraded]], counts({ written: raised }), counts(repeated)]);
  };
  check(finding('F1', '[P2] x', { severity: 'P1', reraised: [again('re:F1 x'), again('[P2] re:F1 x', { stage: 'pre' })] }), [['P1', 2]], true, { P2: 1 }, { absent: { P1: 1 } });
  check(finding('F1', '[P1] x', { reraised: [again('[P2] x'), again('[P1] x', { round: 3 }), again('[P0] x', { stage: 'pre' })] }), [['P2', 2], ['P1', 3]], false, { P1: 1 }, { written: { P1: 1, P2: 1 } });
  check(finding('F1', '[P1] x', { reraised: [again('[P1] x'), again('[P0] x'), again('[P1] x', { round: 3 })] }), [['P1', 2], ['P0', 2], ['P1', 3]], true, { P1: 1 }, { written: { P0: 1, P1: 2 } });
});

test('a pre-review finding counts only when R3 raised it again', () => {
  const pre = (id: string, reason: string, ...reraised: Over[]) => finding(id, reason, { stage: 'pre', reraised });
  const out = trace([pre('F1', '[P0] x'), pre('F2', '[P0] y', again('[P1] re:F2 y')), pre('F3', '[P2] z', again('[P0] re:F3 z')), pre('F4', '[P2] z', again('[P2] re:F4 z', { stage: 'pre' }))]);
  assert.deepEqual([out.findings.map((f) => [f.id, f.raised, f.repeats.map((r) => r.severity), f.upgraded]), out.raised, out.repeated], [[['F2', null, ['P1'], false], ['F3', null, ['P0'], true]], counts(), counts({ written: { P0: 1, P1: 1 } })]);
});

test('a mention names its review only when exactly one block has its decision number and commit', () => {
  const ids = (invocations: Over[], first: Over = {}, repeat: Over = first) => trace([finding('F1', 'x', { ...first, reraised: [again('y', { round: 1, candidateSha: 'a', ...repeat })] })], invocations).findings.flatMap((f) => [f.raised!.invocationId, f.repeats[0]!.invocationId]);
  assert.deepEqual(ids([block('1', 1, 'a'), block('2', 2, 'b')], {}, { round: 2, candidateSha: 'b' }), ['1', '2']);
  for (const [name, expected, ...invocations] of [
    ['a retry', '1', block('0', 2, 'a', { outcome: 'no-verdict' }), block('1', 2, 'a')], ['two blocks', null, block('1', 2, 'a'), block('1b', 2, 'a')],
    ['a lower number', null, block('1', 1, 'a')], ['a higher number', null, block('1', 3, 'a')], ['no number', null, block('1', undefined, 'a')], ['another commit', null, block('1', 2, 'b')], ['no commit', null, block('1', 2, undefined)],
    ...['pass', 'no-verdict', 'quota-hold', 'pending'].map((outcome) => [outcome, null, block('1', 2, 'a', { outcome })] as const),
  ] as const) assert.deepEqual(ids(invocations, { round: 2 }), [expected, expected], name);
  for (const candidateSha of [undefined, '', ' \t']) for (const other of [candidateSha, 'a']) assert.deepEqual(ids([block('1', 1, other)], { candidateSha }), [null, null], JSON.stringify([candidateSha, other]));
});

test('a stored severity that the reason does not give is marked, a missing one stays missing, and an equal identity is only a hint', () => {
  for (const [reason, severity, differs] of [
    ['[P2] x', 'P1', true], ['[P0] x', 'P2', true], ['[P2] x', 'P2', false], ['x', 'P1', false], ['[P2] x', undefined, false], ['x', undefined, false],
  ] as const) assert.deepEqual(trace([finding('F1', reason, { severity })]).findings.map((f) => [f.stored, f.storedDiffers]), [[severity ?? null, differs]], `${reason} ${severity}`);
  const identity = '0123456789abcdef';
  assert.deepEqual(trace([finding('F1', 'x', { identity }), finding('F2', 'x', { identity })]).findings.map((f) => [f.id, f.sameIdentity]), [['F1', ['F2']], ['F2', ['F1']]]);
  // No two R3 findings here share a severity and an origin, so a finding that is left out or counted twice changes its own count.
  const out = trace([finding('F1', '[P2] x', { identity }), finding('F2', '[P0] x', { identity, advisory: true }), finding('F3', 'x', { identity }), finding('F4', 'x', { stage: 'pre', identity }), finding('F5', '[P1] x', { identity: 'f'.repeat(16) }), finding('F6', 'x [P1]')]);
  assert.deepEqual(out.findings.map((f) => [f.id, f.advisory, f.sameIdentity, f.repeats]), [['F1', false, ['F2', 'F3'], []], ['F2', true, ['F1', 'F3'], []], ['F3', false, ['F1', 'F2'], []], ['F5', false, [], []], ['F6', false, [], []]]);
  assert.deepEqual([out.raised, out.repeated], [counts({ written: { P0: 1, P1: 1, P2: 1 }, misplaced: { P1: 1 }, absent: { P1: 1 } }), counts()]);
});

test('the record that aidlc writes gives its links, an unknown reference starts a new finding, and no review text or path is returned', () => {
  const round = (findings: never[], n: number, reasons: string[]) => recordFindings(findings, { stage: 'formal', round: n, candidateSha: 'ab'[n - 1]!, at: T0, outcome: 'block', reasons } as never).findings as never[];
  const findings = round(round([], 1, ['[P2] SECRET @ src/SECRET.ts:1: x']), 2, ['[P1] re:F1 SECRET', '[standards] [P0] re:F99 SECRET', 'SECRET']);
  const input = cardRun({ findings, review: { invocations: [block('1', 1, 'a', { verdictRef: 'D:/SECRET.json', advisory: ['SECRET'] })] } });
  const before = structuredClone(input);
  const out = r3FindingTrace(input);
  assert.deepEqual(out.findings.map((f) => [f.id, f.raised!.severity, f.raised!.round, f.repeats.map((r) => [r.severity, r.round]), f.upgraded, f.sameIdentity]), [['F1', 'P2', 1, [['P1', 2]], true, []], ['F2', 'P0', 2, [], false, []], ['F3', 'P1', 2, [], false, []]]);
  assert.deepEqual([out.goalId, out.cardId, out.raised, out.repeated], [before.goalId, before.cardId, counts({ written: { P0: 1, P2: 1 }, absent: { P1: 1 } }), counts({ written: { P1: 1 } })]);
  assert.deepEqual(input, before);
  assert.doesNotMatch(JSON.stringify(out), /SECRET/);
});
