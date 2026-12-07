// Card T0-REVIEW-REASONS-CITATION: findingCitation reads the location a review reason cites, and its readers keep their policies.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as policy from '../../src/core/review-policy.ts';
import * as bench from '../../src/review/bench.ts';
import { preExistingAdvisory } from '../../src/review/pre-review.ts';
import { ReviewFinding } from '../../src/core/types.ts';
import { fragmentEntry } from '../infra/changelog.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const B = String.fromCharCode(92);
const F = (from: string | undefined, to: string | undefined) => ({ file: 'src/a.ts', from, to });
const CITATION_ROWS: [string, ReturnType<typeof F> | undefined][] = [
  ['[spec] 6 x @ src/a.ts:3: y', F('3', undefined)],
  ['[spec] 6 x @ ./src/a.ts:3-9: y', F('3', '9')],
  [`[spec] 6 x @ src${B}a.ts:3: y`, F('3', undefined)],
  ['[spec] 6 x @ src/a.ts: y', F(undefined, undefined)],
  ['[spec] 6 x @ src/a.ts:12-10: y', F('12', '10')],
  ['[spec] 6 x @ src/a.ts:007: y', F('007', undefined)],
  ['[spec] 6 x @ src/a.ts:3 and @ src/b.ts:4: y', F('3', undefined)],
  ['[spec] 6 x -> y', undefined],
  ['[spec] 6 x @ ->: y', undefined],
];

test('T0-REVIEW-REASONS-CITATION acceptance 1: findingCitation gives the first location file and its line digits as written [R1]', () => {
  for (const [reason, expected] of CITATION_ROWS) assert.deepStrictEqual(policy.findingCitation(reason), expected, reason);
});

test('T0-REVIEW-REASONS-CITATION acceptance 2: FINDING_LOCATION gives the match text, index and first group of the base pattern [R2]', () => {
  const base = /@\s*([^\s@:]+)(?::\d+(?:-\d+)?)?/u;
  const view = (m: RegExpExecArray | null) => m && [m[0], m.index, m[1]];
  for (const [reason] of CITATION_ROWS) assert.deepStrictEqual(view(policy.FINDING_LOCATION.exec(reason)), view(base.exec(reason)), reason);
});

test('T0-REVIEW-REASONS-CITATION acceptance 3: findingIdentity, preExistingAdvisory and blockClasses keep their policies [R3]', () => {
  const rows = [['[spec] 6 x @ src/a.ts:3-100: y', [['src/a.ts', 3, 42]]], ['[spec] 6 x @ src/a.ts:12-10: y', [['src/a.ts', 12, 10]]], ['[spec] 6 x @ src/a.ts: y', []]] as const;
  for (const [reason, expected] of rows) {
    const calls: unknown[][] = [];
    policy.findingIdentity(reason, (...args) => (calls.push(args), ['x']));
    assert.deepStrictEqual(calls, expected, reason);
  }
  const P = '[spec] [pre-existing] 6 x @ src/a.ts:12-10: y';
  assert.equal(preExistingAdvisory(P, new Map([['src/a.ts', [[11, 11]]]])), false);
  assert.equal(preExistingAdvisory(P, new Map([['src/a.ts', [[13, 13]]]])), true);
  assert.equal(preExistingAdvisory('[spec] [pre-existing] 6 x @ src/a.ts: y', new Map([['src/b.ts', 'all']])), false, 'a reason without a line stays a block');
  const f1 = ReviewFinding.parse({ id: 'F1', stage: 'formal', round: 1, reason: '[spec] 6 x (class: c) @ src/a.ts:007-9: y', class: 'c', raisedAt: '2026-12-07T00:00:00.000Z' });
  assert.deepStrictEqual(policy.blockClasses([f1]), [{ class: 'c', ids: ['F1'], sites: ['src/a.ts:007-9'] }]);
});

test('T0-REVIEW-REASONS-CITATION acceptance 4: the exported citedSite of the bench orders the range and needs a line [R3] [R4]', () => {
  assert.deepStrictEqual(bench.citedSite('[spec] 6 x @ src/a.ts:12-10: y'), { file: 'src/a.ts', from: 10, to: 12 });
  assert.deepStrictEqual(bench.citedSite('[spec] 6 x @ ./src/a.ts:3: y'), { file: 'src/a.ts', from: 3, to: 3 });
  assert.equal(bench.citedSite('[spec] 6 x @ src/a.ts: y'), undefined);
  assert.equal(bench.citedSite('[spec] 6 x @ ->: y'), undefined);
});

test('T0-REVIEW-REASONS-CITATION acceptance 8: the changelog fragment states the deliverable in one entry [R7]', () => {
  assert.ok(fragmentEntry(root, 'T0-REVIEW-REASONS-CITATION').startsWith('- T0-REVIEW-REASONS-CITATION: '));
});
