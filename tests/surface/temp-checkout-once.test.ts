// Card T0-TEMP-CHECKOUT-BENCH: the reviewer bench adds and removes its temporary checkout through src/probes/git.ts alone.
// Card T0-TEMP-CHECKOUT-EVALS: under src/, only src/probes/git.ts adds a temporary checkout or defines samePath.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

test('T0-TEMP-CHECKOUT-BENCH acceptance 4: src/review/bench.ts holds no worktree argv and no samePath definition [R7]', () => {
  const text = readFileSync(path.join(import.meta.dirname, '..', '..', 'src', 'review', 'bench.ts'), 'utf8');
  assert.deepEqual([...text.matchAll(/'worktree', '(add|remove|prune|list)'|\b(const|function) samePath\b/g)].map((m) => m[0]), []);
});

test('T0-TEMP-CHECKOUT-REPRO acceptance 1: src/review/repro.ts holds no worktree argv and no samePath definition [R2]', () => {
  const text = readFileSync(path.join(import.meta.dirname, '..', '..', 'src', 'review', 'repro.ts'), 'utf8');
  assert.deepEqual([...text.matchAll(/'worktree', '(add|remove|prune|list)'|\b(const|function) samePath\b/g)].map((m) => m[0]), []);
});

const root = path.join(import.meta.dirname, '..', '..');
/** The `.ts` files under `src/`, as repository paths with forward slashes, whose text matches `pattern`. */
const srcFilesMatching = (pattern: RegExp): string[] =>
  readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((rel) => rel.endsWith('.ts') && pattern.test(readFileSync(path.join(root, 'src', rel), 'utf8')))
    .map((rel) => `src/${rel.split(path.sep).join('/')}`)
    .sort();

test("T0-TEMP-CHECKOUT-EVALS acceptance 1: under src/, only src/probes/git.ts holds 'worktree', 'add' [R2]", () => {
  assert.deepEqual(srcFilesMatching(/'worktree', 'add'/), ['src/probes/git.ts']);
});

test('T0-TEMP-CHECKOUT-EVALS acceptance 2: under src/, only src/probes/git.ts defines samePath [R3]', () => {
  assert.deepEqual(srcFilesMatching(/\b(const|function) samePath\b/), ['src/probes/git.ts']);
});
