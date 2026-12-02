/**
 * T0-REVIEW-EXPORTS-DROP: eight values that only their own review module reads are not keys of its module namespace,
 * and the names other files import stay exported.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

type Spec = { load: () => Promise<Record<string, unknown>>; dropped: readonly string[]; kept: Readonly<Record<string, string>> };
const MODULES: Readonly<Record<string, Spec>> = {
  'pre-review': {
    load: () => import('../../src/review/pre-review.ts'),
    dropped: ['REASONS_FIRST_LINE', 'verdictContract', 'parseCoverage', 'answerSection'],
    kept: { buildReviewPrompt: 'function', VERDICT_CONTRACT: 'string' },
  },
  stats: { load: () => import('../../src/review/stats.ts'), dropped: ['durationText'], kept: { summarizeReviews: 'function', formatReviewStats: 'function' } },
  repro: {
    load: () => import('../../src/review/repro.ts'),
    dropped: ['REPRO_TIMEOUT_MS', 'parseReproArgv', 'parseReproFiles'],
    kept: { runRepro: 'function', REPRO_REQUEST: 'string' },
  },
};

test('the eight names read only in their own review module are not keys of its namespace [R1]', async () => {
  const exported: string[] = [];
  for (const [m, spec] of Object.entries(MODULES)) {
    const ns = await spec.load();
    for (const name of spec.dropped) if (Object.hasOwn(ns, name)) exported.push(`${m}.${name}`);
  }
  assert.deepEqual(exported, []);
});

test('the names other files import stay functions or strings of the review module namespaces [R3]', async () => {
  const kinds: Record<string, string> = {};
  const expected: Record<string, string> = {};
  for (const [m, spec] of Object.entries(MODULES)) {
    const ns = await spec.load();
    for (const [name, kind] of Object.entries(spec.kept)) [kinds[`${m}.${name}`], expected[`${m}.${name}`]] = [typeof ns[name], kind];
  }
  assert.deepEqual(kinds, expected);
});
