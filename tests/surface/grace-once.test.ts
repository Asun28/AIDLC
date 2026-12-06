// Card T0-GRACE-CONST (issue 540): the reconciliation grace default is written once, as RECONCILE_GRACE_MS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Deadlines } from '../../src/core/types.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

test('T0-GRACE-STORED-GE: the release runner ends the grace with checkAdmission(attempt.deadline, now, goal.deadlines.graceMs)', () => {
  const src = read('src/loop/release-runner.ts');
  assert.ok(src.includes('checkAdmission(attempt.deadline, now, goal.deadlines.graceMs)'), 'release-runner.ts: checkAdmission(attempt.deadline, now, goal.deadlines.graceMs)');
  assert.ok(!src.includes('5 * 60 * 1000'), 'release-runner.ts holds 5 * 60 * 1000');
});

test('T0-GRACE-CONST: the Deadlines graceMs line reads RECONCILE_GRACE_MS and holds no digit', () => {
  const lines = read('src/core/types.ts').split(/\r?\n/).filter((line) => line.trimStart().startsWith('graceMs:'));
  assert.equal(lines.length, 1, `graceMs lines: ${lines.join(' | ')}`);
  assert.ok(lines[0]!.includes('RECONCILE_GRACE_MS'), lines[0]);
  assert.ok(!/\d/.test(lines[0]!), lines[0]);
});

test('T0-GRACE-CONST: Deadlines.parse without graceMs gives graceMs 300000 and no extensions', () => {
  const d = Deadlines.parse({ createdAt: '2026-01-01T00:00:00.000Z', goalDeadline: '2026-01-01T03:00:00.000Z' });
  assert.equal(d.graceMs, 300000);
  assert.deepEqual(d.extensions, []);
});
