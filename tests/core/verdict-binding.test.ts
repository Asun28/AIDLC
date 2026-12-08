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
