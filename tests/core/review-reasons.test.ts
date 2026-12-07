// Card T0-REVIEW-REASONS-CITATION: findingCitation reads the location a review reason cites, and its readers keep their policies.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as policy from '../../src/core/review-policy.ts';
import * as bench from '../../src/review/bench.ts';
import { preExistingAdvisory } from '../../src/review/pre-review.ts';
import { ReviewFinding } from '../../src/core/types.ts';
import { fragmentEntry } from '../infra/changelog.ts';

const F = (from?: string, to?: string) => ({ file: 'src/a.ts', from, to });
const CITATION_ROWS: [string, ReturnType<typeof F> | undefined][] = [
  ['[spec] 6 x @ src/a.ts:3: y', F('3', undefined)],
  ['[spec] 6 x @ ./src/a.ts:3-9: y', F('3', '9')],
  [`[spec] 6 x @ src${String.fromCharCode(92)}a.ts:3: y`, F('3', undefined)],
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
  const calls = (reason: string) => { const c: unknown[][] = []; policy.findingIdentity(reason, (...args) => (c.push(args), ['x'])); return c; };
  for (const [reason, expected] of rows) assert.deepStrictEqual(calls(reason), expected, reason);
  const P = '[spec] [pre-existing] 6 x @ src/a.ts:12-10: y';
  assert.equal(preExistingAdvisory(P, new Map([['src/a.ts', [[11, 11]]]])), false);
  assert.equal(preExistingAdvisory(P, new Map([['src/a.ts', [[13, 13]]]])), true);
  const fd = (id: string, reason: string) => ReviewFinding.parse({ id, stage: 'formal', round: 1, reason, class: 'c', raisedAt: '2026-12-07T00:00:00.000Z' });
  assert.deepStrictEqual(policy.blockClasses([fd('F1', '[spec] 6 x (class: c) @ src/a.ts:007-9: y')]), [{ class: 'c', ids: ['F1'], sites: ['src/a.ts:007-9'] }]);
  assert.deepStrictEqual(policy.blockClasses([fd('F2', '[spec] 6 x (class: c) @ src/a.ts: y')]), [{ class: 'c', ids: ['F2'], sites: ['src/a.ts'] }], 'a site without a line');
});
test('T0-REVIEW-REASONS-CITATION acceptance 4: the exported citedSite of the bench orders the range and needs a line [R3] [R4]', () => {
  assert.deepStrictEqual(bench.citedSite('[spec] 6 x @ src/a.ts:12-10: y'), { file: 'src/a.ts', from: 10, to: 12 });
  assert.deepStrictEqual(bench.citedSite('[spec] 6 x @ ./src/a.ts:3: y'), { file: 'src/a.ts', from: 3, to: 3 });
  for (const reason of ['[spec] 6 x @ src/a.ts: y', '[spec] 6 x @ ->: y']) assert.equal(bench.citedSite(reason), undefined, reason);
});
test('T0-REVIEW-REASONS-CITATION acceptance 8: the changelog fragment states the deliverable in one entry [R7]', () => {
  assert.ok(fragmentEntry(path.resolve(import.meta.dirname, '..', '..'), 'T0-REVIEW-REASONS-CITATION').startsWith('- T0-REVIEW-REASONS-CITATION: '));
});

// Card T0-REVIEW-REASONS-TAGS: the class-tag pattern and the spec-axis predicate are exported from the policy.
test('T0-REVIEW-REASONS-TAGS acceptance 1: FINDING_CLASS_TAG reads the class slug and specAxisReason reads the opening spec tag [R1] [R2]', () => {
  const tag = (reason: string) => policy.FINDING_CLASS_TAG.exec(reason)?.[1];
  assert.equal(tag('[spec] 6 x (class: a-b) @ src/a.ts:1: y'), 'a-b');
  assert.equal(tag('x (Class:a) y'), 'a');
  assert.equal(policy.FINDING_CLASS_TAG.exec('x class: a y'), null);
  assert.equal(policy.FINDING_CLASS_TAG.exec('x class: a) y'), null, 'the tag opens with a parenthesis');
  for (const reason of ['[spec] 6 x', '  [SPEC] 6 x', '[Spec]6 x']) assert.equal(policy.specAxisReason(reason), true, reason);
  for (const reason of ['[standards] 6 x', '[P1] [spec] 6 x', 'x [spec] 6']) assert.equal(policy.specAxisReason(reason), false, reason);
});
test('T0-REVIEW-REASONS-TAGS acceptance 5: the changelog fragment states the deliverable in one entry [R5]', () => {
  assert.ok(fragmentEntry(path.resolve(import.meta.dirname, '..', '..'), 'T0-REVIEW-REASONS-TAGS').startsWith('- T0-REVIEW-REASONS-TAGS: '));
});
