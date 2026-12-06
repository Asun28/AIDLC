// Card T0-TEMP-CHECKOUT-BENCH: the reviewer bench adds and removes its temporary checkout through src/probes/git.ts alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

test('T0-TEMP-CHECKOUT-BENCH acceptance 4: src/review/bench.ts holds no worktree argv and no samePath definition [R7]', () => {
  const text = readFileSync(path.join(root, 'src', 'review', 'bench.ts'), 'utf8');
  // The matched texts, not the whole file, so a failure names what is left.
  assert.deepEqual([...text.matchAll(/'worktree', '(add|remove|prune|list)'|\b(const|function) samePath\b/g)].map((m) => m[0]), []);
});
