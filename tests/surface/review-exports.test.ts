/**
 * T0-REVIEW-EXPORTS-DROP: eight values that only their own review module reads are not keys of its module namespace,
 * and the names other files import stay exported.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

const MODULES = {
  'pre-review': () => import('../../src/review/pre-review.ts'),
  stats: () => import('../../src/review/stats.ts'),
  repro: () => import('../../src/review/repro.ts'),
} as const;

const DROPPED: Record<keyof typeof MODULES, readonly string[]> = {
  'pre-review': ['REASONS_FIRST_LINE', 'verdictContract', 'parseCoverage', 'answerSection'],
  stats: ['durationText'],
  repro: ['REPRO_TIMEOUT_MS', 'parseReproArgv', 'parseReproFiles'],
};

const KEPT: Record<keyof typeof MODULES, Readonly<Record<string, 'function' | 'string'>>> = {
  'pre-review': { buildReviewPrompt: 'function', VERDICT_CONTRACT: 'string' },
  stats: { summarizeReviews: 'function', formatReviewStats: 'function' },
  repro: { runRepro: 'function', REPRO_REQUEST: 'string' },
};

const modules = Object.keys(MODULES) as (keyof typeof MODULES)[];

test('the eight names read only in their own review module are not keys of its namespace [R1]', async () => {
  const exported: string[] = [];
  for (const m of modules) {
    const ns: Record<string, unknown> = await MODULES[m]();
    for (const name of DROPPED[m]) if (Object.hasOwn(ns, name)) exported.push(`${m}.${name}`);
  }
  assert.deepEqual(exported, []);
});

test('the names other files import stay functions or strings of the review module namespaces [R3]', async () => {
  const kinds: Record<string, string> = {};
  const expected: Record<string, string> = {};
  for (const m of modules) {
    const ns: Record<string, unknown> = await MODULES[m]();
    for (const [name, kind] of Object.entries(KEPT[m])) {
      kinds[`${m}.${name}`] = typeof ns[name];
      expected[`${m}.${name}`] = kind;
    }
  }
  assert.deepEqual(kinds, expected);
});
