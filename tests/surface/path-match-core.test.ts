/** T0-PATH-MATCH-CORE (issue 573): the allow_paths matcher lives in core, and the effort selectors default to it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { selectReviewEffort, selectReviewEffortFromDiff } from '../../src/core/review-effort.ts';
import * as review from '../../src/review/pre-review.ts';
import type { ReviewEffortPolicy } from '../../src/core/types.ts';
import { cardFamily } from '../infra/card-family.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8');
const POLICY: ReviewEffortPolicy = { default: 'medium', high: { minChangedLines: 500, paths: ['src/core/**', 'docs/', 'tests/*.ts'] } };
const at = (...changedPaths: string[]) => ({ changedLines: 1, changedPaths });
const diffOf = (file: string): string => `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n@@ -1 +1 @@\n-a\n+b\n`;

test('without a matcher the selectors match paths as the scope gate does [R2]', () => {
  assert.equal(selectReviewEffort(POLICY, at('src/core/x.ts')), 'high', 'terminal **');
  assert.equal(selectReviewEffort(POLICY, at(String.raw`src\core\x.ts`)), 'high', 'a backslash is a slash');
  assert.equal(selectReviewEffort(POLICY, at('./docs/adr/1.md')), 'high', 'a directory prefix, ./ dropped');
  assert.equal(selectReviewEffort(POLICY, at('tests/a/b.ts')), 'medium', '* stops at a slash');
  assert.equal(selectReviewEffort(POLICY, at('src/loop/x.ts')), 'medium');
  assert.equal(selectReviewEffortFromDiff(POLICY, diffOf('src/core/x.ts'), ['src/core/x.ts']), 'high');
  assert.equal(selectReviewEffortFromDiff(POLICY, diffOf('src/loop/x.ts'), ['src/loop/x.ts']), 'medium');
  assert.equal(selectReviewEffortFromDiff(POLICY, diffOf('src/core/x.ts'), [String.raw`src\core\x.ts`]), 'high', 'a backslash is a slash');
});

test('a matcher passed in still decides, through both selectors [R2]', () => {
  assert.equal(selectReviewEffort(POLICY, at('src/core/x.ts'), () => false), 'medium');
  assert.equal(selectReviewEffort(POLICY, at('src/loop/x.ts'), () => true), 'high');
  assert.equal(selectReviewEffortFromDiff(POLICY, diffOf('src/core/x.ts'), ['src/core/x.ts'], () => false), 'medium');
  assert.equal(selectReviewEffortFromDiff(POLICY, diffOf('src/loop/x.ts'), ['src/loop/x.ts'], () => true), 'high');
});

test('the matcher is defined only in src/core/path-match.ts and exported by neither module [R1]', () => {
  assert.equal('pathAllowed' in review, false);
  const files = (readdirSync(path.join(root, 'src'), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => `src/${f.replace(/\\/g, '/')}`);
  const holding = files.filter((f) => /function pathAllowed\b|<<DIRS>>/.test(read(f)));
  assert.deepEqual(holding, ['src/core/path-match.ts']);
  assert.doesNotMatch(read('src/index.ts'), /path-match|pre-review/);
});

test('the production calls pass no matcher and the core test imports no review module [R3]', () => {
  // The card runner is every src/loop/card-*.ts file: its three calls are counted over all of them.
  for (const [files, calls] of [[cardFamily(root), 3], [['src/review/bench.ts'], 1]] as const) {
    const args = files.flatMap((file) => [...read(file).matchAll(/selectReviewEffortFromDiff\(([^()]*)\)/g)].map((m) => m[1]!.split(',').length));
    assert.deepEqual(args, Array(calls).fill(3), files.join(', '));
  }
  assert.ok(!read('tests/core/review-effort.test.ts').includes('src/review/'));
});
