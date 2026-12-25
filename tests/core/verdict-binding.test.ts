// Card T0-VERDICT-BINDING-BENCH: the R3 binding rule as two pure functions of src/core/review-policy.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// Namespace import: on the base the functions are absent and the test fails at its first call, not at the link.
import * as policy from '../../src/core/review-policy.ts';
import type { Verdict } from '../../src/core/types.ts';

const S = { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: ['stale verdict branch T0-B'], stale: true };

test('T0-VERDICT-BINDING-BENCH acceptance 1: bindVerdict defaults the sha and branch to the candidate and card and sets the run status, and staleBranchVerdict is the stale no-verdict of another branch [R1] [R2]', () => {
  // [sha, branch, bound sha/branch/run_status, classifyVerdict stale, staleBranchVerdict]
  const rows: Array<[string | undefined, string | undefined, [string, string, string], boolean, typeof S | undefined]> = [
    [undefined, undefined, ['sha-1', 'T0-A', 'success'], false, undefined],
    ['sha-1', 'T0-A', ['sha-1', 'T0-A', 'success'], false, undefined],
    ['sha-0', undefined, ['sha-0', 'T0-A', 'success'], true, undefined],
    [undefined, 'T0-B', ['sha-1', 'T0-B', 'success'], false, S],
    ['sha-0', 'T0-B', ['sha-0', 'T0-B', 'success'], true, S],
  ];
  for (const [sha, branch, bound, stale, branchVerdict] of rows) {
    const v: Verdict = { verdict: 'pass', reasons: [], run_status: 'malformed', ...(sha ? { sha } : {}), ...(branch ? { branch } : {}) };
    const b = policy.bindVerdict(v, 'sha-1', 'T0-A', 'success');
    const row = `sha ${sha ?? 'absent'}, branch ${branch ?? 'absent'}`;
    assert.deepStrictEqual([b.sha, b.branch, b.run_status], bound, row);
    assert.deepStrictEqual([b.verdict, b.reasons, v.run_status], ['pass', [], 'malformed'], `${row}: a copy, the input unchanged`);
    assert.deepStrictEqual(policy.classifyVerdict(b, { candidateSha: 'sha-1' }).stale, stale, row);
    assert.deepStrictEqual(policy.staleBranchVerdict(b, 'T0-A'), branchVerdict, row);
  }
});

// Card T0-VERDICT-BINDING-LOOP: the card runner takes the stale-branch no-verdict from review-policy.ts.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fragmentEntry } from '../infra/changelog.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

test('T0-VERDICT-BINDING-LOOP acceptance 2: only src/core/review-policy.ts writes the stale-branch reason, once, and the fragment states the deliverable [R3] [R4]', () => {
  const holders: Array<[string, number]> = [];
  for (const entry of readdirSync(path.join(root, 'src'), { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.ts')) continue;
    const file = path.relative(root, path.join(entry.parentPath, entry.name)).replace(/\\/g, '/');
    const count = readFileSync(path.join(root, file), 'utf8').split('stale verdict branch').length - 1;
    if (count > 0) holders.push([file, count]);
  }
  assert.deepStrictEqual(holders, [['src/core/review-policy.ts', 1]]);
  assert.ok(fragmentEntry(root, 'T0-VERDICT-BINDING-LOOP').startsWith('- T0-VERDICT-BINDING-LOOP: '));
});

// Card T0-VERDICT-STALE-SHA-FIRST (issue 560): one precedence for a bound verdict, the sha before the branch.
const SHA = { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'success', reasons: ['stale verdict sha'], stale: true };

test('T0-VERDICT-STALE-SHA-FIRST acceptance 1: staleVerdict reads the sha first, then the branch, of a bound verdict [R1] [R2] [R3] [R4]', () => {
  const rows: Array<[string | undefined, string | undefined, typeof S | typeof SHA | undefined]> = [
    [undefined, undefined, undefined],
    ['sha-1', 'T0-A', undefined],
    ['sha-0', undefined, SHA],
    [undefined, 'T0-B', S],
    ['sha-0', 'T0-B', SHA],
  ];
  for (const [sha, branch, expected] of rows) {
    const v: Verdict = { verdict: 'pass', reasons: [], run_status: 'malformed', ...(sha ? { sha } : {}), ...(branch ? { branch } : {}) };
    assert.deepStrictEqual(policy.staleVerdict(policy.bindVerdict(v, 'sha-1', 'T0-A', 'success'), 'sha-1', 'T0-A'), expected, `sha ${sha ?? 'absent'}, branch ${branch ?? 'absent'}`);
  }
});

// Card T0-BIND-VERDICT-SHA-OPTIONAL (issue 903): bindVerdict takes an optional candidate sha.
import { cleanup, tmpDir } from '../infra/helpers.ts';
import { publishCanonical } from '../../src/review/formal-artifacts.ts';
import { card } from './_fixtures.ts';

const BOUND = { verdict: 'pass', reasons: [], run_status: 'success', branch: 'T0-A' };

test('T0-BIND-VERDICT-SHA-OPTIONAL acceptance 1: with no candidate sha, a verdict with no sha binds to a verdict with no sha key [R1] [R2] [R3]', () => {
  const v: Verdict = { verdict: 'pass', reasons: [], run_status: 'malformed' };
  assert.deepStrictEqual(policy.bindVerdict(v, undefined, 'T0-A', 'success'), BOUND);
  assert.deepStrictEqual(policy.bindVerdict({ ...v, sha: undefined }, undefined, 'T0-A', 'success'), BOUND);
  assert.deepStrictEqual(policy.bindVerdict({ ...v, sha: 'sha-0' }, undefined, 'T0-A', 'success'), { ...BOUND, sha: 'sha-0' });
  assert.deepStrictEqual(policy.bindVerdict({ ...v, sha: '' }, undefined, 'T0-A', 'success'), BOUND, 'an empty sha is an absent one (card T0-EMPTY-VERDICT-SHA)');
});

test('T0-EMPTY-VERDICT-SHA acceptance 1: an empty sha binds to the candidate as an absent one, and any other value stays as the reviewer gave it [R1] [R2]', () => {
  for (const [sha, bound, stale] of [['', 'sha-1', undefined], ['sha-0', 'sha-0', SHA], [' ', ' ', SHA], ['sha', 'sha', SHA]] as const) {
    for (const verdict of ['pass', 'block'] as const) {
      const b = policy.bindVerdict({ verdict, reasons: [], sha }, 'sha-1', 'T0-A', 'success');
      assert.deepStrictEqual([b.sha, policy.staleVerdict(b, 'sha-1', 'T0-A')], [bound, stale], `${verdict}, sha ${JSON.stringify(sha)}`);
    }
  }
});

test('T0-BIND-VERDICT-SHA-OPTIONAL acceptance 2: publishCanonical of a verdict bound with no sha writes a document with no sha key [R5]', () => {
  const dir = tmpDir('bind-sha-');
  try {
    publishCanonical(card('T0-A'), dir, policy.bindVerdict({ verdict: 'pass', reasons: [] }, undefined, 'T0-A', 'success'), false, 'inv-1', undefined, 'codex');
    const doc = JSON.parse(readFileSync(path.join(dir, 'T0-A.json'), 'utf8')) as Record<string, unknown>;
    assert.deepStrictEqual([Object.hasOwn(doc, 'sha'), doc.branch, doc.invocationId], [false, 'T0-A', 'inv-1']);
  } finally {
    cleanup(dir);
  }
});
