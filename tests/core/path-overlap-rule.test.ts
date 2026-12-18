import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateRegistry } from '../../src/artifacts/card.ts';
import { resourcesDisjoint } from '../../src/core/arc.ts';
import type { Card } from '../../src/core/types.ts';
import { card } from './_fixtures.ts';

// T1-A declares T1-B parallel; each card holds one path.
const pair = (x: string, y: string, ra: string[] = [], rb: string[] = []) =>
  [card('T1-A', { allow_paths: [x], parallelizable_with: ['T1-B'], resources: ra }), card('T1-B', { allow_paths: [y], resources: rb })] as const;
const overlapFindings = (cards: readonly Card[]) =>
  (validateRegistry({ dir: 'tasks', cards: cards.map((c) => ({ card: c, findings: [], body: '' })), errors: [] }).get('T1-A') ?? [])
    .filter((f) => f.sentinel === '[CARD-PARALLEL-OVERLAP]');

test('T0-PATH-OVERLAP-RULE acceptance 1: validation refuses a declared pair exactly when the scheduler serialises it', () => {
  const rows: Array<[string, string, boolean]> = [
    ['src/a.ts', 'src/a.tsx', false],
    ['./src/lib/...', 'src/lib/a.ts', true],
    ['src/A.ts', 'src/a.ts', true],
    ['src/a.ts', 'src/a.ts', true],
    [String.raw`src\a.ts`, 'src/a.ts', true],
    ['src\\a\\', 'src/b/x.ts', false],
    ['src/a/', 'src/a/inner.ts', true],
    ['src/a', 'src/ab/x.ts', false],
    ['src/a/', 'src/ab.ts', false],
    ['src/a.ts', 'src/b.ts', false],
    ['probes/**', 'src/a.ts', false],
    ['src/?.ts', 'docs/x.md', false],
  ];
  for (const [p, q, overlaps] of rows) {
    for (const [x, y] of [[p, q], [q, p]] as const) {
      const [a, b] = pair(x, y);
      assert.equal(overlapFindings([a, b]).length, overlaps ? 1 : 0, `validation: ${JSON.stringify(x)} | ${JSON.stringify(y)}`);
      assert.deepEqual([resourcesDisjoint(a, b), resourcesDisjoint(b, a)], [!overlaps, !overlaps], `scheduler: ${JSON.stringify(x)} | ${JSON.stringify(y)}`);
    }
  }
});

test('T0-PATH-OVERLAP-RULE acceptance 2: the finding names the two entries and explains a glob entry', () => {
  assert.deepEqual(overlapFindings(pair('probes/**', 'probes/a.ts')), [{
    sentinel: '[CARD-PARALLEL-OVERLAP]',
    severity: 'block',
    message: 'parallelizable_with T1-B but allow_paths overlap: "probes/**" and "probes/a.ts"; an entry with *, ? or [ is read as its text before the first of them, as the scheduler reads it',
  }]);
  // The second entry of the pair holds the glob.
  assert.deepEqual(overlapFindings(pair('src/a.ts', 'src/?.ts')).map((f) => f.message), ['parallelizable_with T1-B but allow_paths overlap: "src/a.ts" and "src/?.ts"; an entry with *, ? or [ is read as its text before the first of them, as the scheduler reads it']);
  assert.deepEqual(overlapFindings(pair('src/A.ts', 'src/a.ts')).map((f) => f.message),['parallelizable_with T1-B but allow_paths overlap: "src/A.ts" and "src/a.ts"']);
});

test('T0-PATH-OVERLAP-RULE acceptance 3: a shared resource serialises a pair but is no path overlap at validation', () => {
  const [a, b] = pair('src/a.ts', 'src/b.ts', ['db'], ['DB']);
  assert.deepEqual(overlapFindings([a, b]), []);
  assert.deepEqual([resourcesDisjoint(a, b), resourcesDisjoint(b, a)], [false, false]);
});
