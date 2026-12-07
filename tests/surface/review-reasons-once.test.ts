// Card T0-REVIEW-REASONS-CITATION: one range group of a cited location under src/ and bench/, and no citedSite copy in the panel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
/** The range group of R5: `(?:-(` then a backslash, `d+))?`. */
const RANGE_GROUP = `(?:-(${String.fromCharCode(92)}d+))?`;

test('T0-REVIEW-REASONS-CITATION acceptance 5: only src/core/review-policy.ts holds the range group, once, and the panel holds no citedSite [R4] [R5]', () => {
  const files = ['src', 'bench'].flatMap((d) => readdirSync(path.join(root, d), { recursive: true, encoding: 'utf8' }).map((f) => `${d}/${f.split(path.sep).join('/')}`));
  const counts = files.filter((f) => f.endsWith('.ts')).sort().map((f) => [f, readFileSync(path.join(root, f), 'utf8').split(RANGE_GROUP).length - 1] as const).filter(([, n]) => n > 0);
  assert.deepEqual(counts, [['src/core/review-policy.ts', 1]]);
  assert.deepEqual([...readFileSync(path.join(root, 'bench', 'outcome', 'panel.ts'), 'utf8').matchAll(/function\s+citedSite\b/g)].map((m) => m[0]), []);
});
