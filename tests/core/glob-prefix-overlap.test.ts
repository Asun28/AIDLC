import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateRegistry } from '../../src/artifacts/card.ts';
import { resourcesDisjoint } from '../../src/core/arc.ts';
import * as orch from '../../src/core/orch.ts';
import { OrchClaim, type Card } from '../../src/core/types.ts';
import { T0, card } from './_fixtures.ts';

// T1-A declares T1-B parallel; each card holds one path.
const pair = (x: string, y: string) => [card('T1-A', { allow_paths: [x], parallelizable_with: ['T1-B'] }), card('T1-B', { allow_paths: [y] })] as const;
const overlapMessages = (cards: readonly Card[]) =>
  (validateRegistry({ dir: 'tasks', cards: cards.map((c) => ({ card: c, findings: [], body: '' })), errors: [] }).get('T1-A') ?? [])
    .filter((f) => f.sentinel === '[CARD-PARALLEL-OVERLAP]').map((f) => f.message);

test('T0-GLOB-PREFIX-OVERLAP acceptance 1: a glob entry overlaps another entry exactly when one starting text starts with the other', () => {
  const rows: Array<[string, string, boolean]> = [
    ['eval/x/probes/**', 'src/a.ts', false],
    ['eval/x/probes/**', 'eval/x/fixtures/**', false],
    ['eval/x/probes/**', 'eval/x/probes-old.ts', false],
    ['src/a*.ts', 'src/b.ts', false],
    ['src/a/**', 'src/ab/**', false],
    ['src/[ab].ts', 'docs/x.md', false],
    ['eval/x/probes/**', 'eval/x/', true],
    ['eval/x/probes/**', 'eval/x/probes/a.ts', true],
    ['eval/x/probes/**', 'eval/x/probes', true],
    ['**/*.ts', 'docs/x.md', true],
    ['?', 'docs/x.md', true],
    ['src/a*.ts', 'src/ab.ts', true],
    ['src/**', 'src/a/*.ts', true],
    ['src/[ab].ts', 'src/c.ts', true],
    ['Eval/X/Probes/**', 'eval/x/probes/a.ts', true],
    [String.raw`.\eval\x\probes\**`, 'eval/x/probes/a.ts', true],
  ];
  for (const [p, q, overlaps] of rows) {
    for (const [x, y] of [[p, q], [q, p]] as const) {
      const [a, b] = pair(x, y);
      assert.equal(overlapMessages([a, b]).length, overlaps ? 1 : 0, `validation: ${JSON.stringify(x)} | ${JSON.stringify(y)}`);
      assert.deepEqual([resourcesDisjoint(a, b), resourcesDisjoint(b, a)], [!overlaps, !overlaps], `scheduler: ${JSON.stringify(x)} | ${JSON.stringify(y)}`);
    }
  }
});

test('T0-GLOB-PREFIX-OVERLAP acceptance 2: the finding of a pair with a glob entry says how the scheduler reads it', () => {
  const tail = '; an entry with *, ? or [ is read as its text before the first of them, as the scheduler reads it';
  assert.deepEqual(overlapMessages(pair('eval/x/probes/**', 'eval/x/')), [`parallelizable_with T1-B but allow_paths overlap: "eval/x/probes/**" and "eval/x/"${tail}`]);
  assert.deepEqual(overlapMessages(pair('src/a.ts', 'src/[ab].ts')), [`parallelizable_with T1-B but allow_paths overlap: "src/a.ts" and "src/[ab].ts"${tail}`]);
  assert.deepEqual(overlapMessages(pair('src/a/', 'src/a/b.ts')), ['parallelizable_with T1-B but allow_paths overlap: "src/a/" and "src/a/b.ts"']);
});

test('T0-GLOB-PREFIX-OVERLAP acceptance 3: aidlc orch admits a card beside a running glob card only when their paths cannot meet', () => {
  const cards = [card('T1-GLOB', { allow_paths: ['eval/x/probes/**', 'eval/x/fixtures/**'] }), card('T0-SRC', { allow_paths: ['src/a.ts'] }), card('T0-EVAL', { allow_paths: ['eval/x/'] })];
  const claims = [OrchClaim.parse({ item: 'T1-GLOB', cards: ['T1-GLOB'], session: 's-1', at: T0, generation: 1, goals: {} })];
  const input: orch.OrchInput = { cards, merged: [], goals: [], claims, status: {}, holds: [], target: 3, smallBugBudget: 0, model: 'claude-opus-5-5', ladder: ['low', 'medium', 'high', 'xhigh', 'max'] };
  const selection = orch.selectOrch(input);
  assert.deepEqual([selection.items.map((i) => i.id), selection.reasons], [['T0-SRC'], ['T0-EVAL: not resourcesDisjoint with T1-GLOB']]);
  assert.deepEqual([orch.admitClaim('T0-SRC', input).ok, orch.admitClaim('T0-EVAL', input)], [true, { ok: false, failed: 'disjoint', detail: 'T0-EVAL and T1-GLOB: allow_paths "eval/x/" and "eval/x/probes/**" overlap' }]);
});
