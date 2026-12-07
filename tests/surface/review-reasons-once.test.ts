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

// Card T0-REVIEW-REASONS-TAGS: the class-tag pattern and the spec-axis pattern are written once, in the policy.
const BS = String.fromCharCode(92);
/** The two texts of R4: `(class: ?` with a backslash before `(`, and `^s*[spec]` with a backslash before `s`, `[` and `]`. */
const TAG_TEXTS = [`${BS}(class: ?`, `^${BS}s*${BS}[spec${BS}]`];

test('T0-REVIEW-REASONS-TAGS acceptance 2: only src/core/review-policy.ts holds each tag text, once [R4]', () => {
  const files = ['src', 'bench'].flatMap((d) => readdirSync(path.join(root, d), { recursive: true, encoding: 'utf8' }).map((f) => `${d}/${f.split(path.sep).join('/')}`)).filter((f) => f.endsWith('.ts')).sort();
  for (const text of TAG_TEXTS) {
    const counts = files.map((f) => [f, readFileSync(path.join(root, f), 'utf8').split(text).length - 1] as const).filter(([, n]) => n > 0);
    assert.deepEqual(counts, [['src/core/review-policy.ts', 1]], text);
  }
});
