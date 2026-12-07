// Card T0-REVIEW-REASONS-CITATION: one range group of a cited location under src/ and bench/, and no citedSite copy in the panel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const B = String.fromCharCode(92);
/** The range group of R5: `(?:-(` then a backslash, `d+))?`. */
const RANGE_GROUP = `(?:-(${B}d+))?`;

test('T0-REVIEW-REASONS-CITATION acceptance 5: only src/core/review-policy.ts holds the range group, once, and the panel holds no citedSite [R4] [R5]', () => {
  const entries = [...readdirSync(path.join(root, 'src'), { withFileTypes: true, recursive: true }), ...readdirSync(path.join(root, 'bench'), { withFileTypes: true, recursive: true })];
  const files = entries.filter((e) => e.isFile() && e.name.endsWith('.ts')).map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/')).sort();
  const counts = files.map((f) => [f, readFileSync(path.join(root, f), 'utf8').split(RANGE_GROUP).length - 1] as const).filter(([, n]) => n > 0);
  assert.deepEqual(counts, [['src/core/review-policy.ts', 1]]);
  assert.deepEqual([...readFileSync(path.join(root, 'bench', 'outcome', 'panel.ts'), 'utf8').matchAll(/function\s+citedSite\b/g)].map((m) => m[0]), []);
});
