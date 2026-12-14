import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as orch from '../../src/core/orch.ts';
import type { OrchInput } from '../../src/core/orch.ts';
import { OrchClaim, OrchHold, type Card } from '../../src/core/types.ts';
import { T0, card } from './_fixtures.ts';

const input = (cards: Card[], extra: Partial<OrchInput> = {}): OrchInput => ({ cards, merged: [], goals: [], claims: [], status: {}, holds: [], target: 3, smallBugBudget: 0, model: 'claude-opus-5-5', ladder: ['low', 'medium', 'high', 'xhigh', 'max'], ...extra });
const claim = (cards: string[], goals: Record<string, string> = {}) => OrchClaim.parse({ item: cards[0], cards, session: 's-1', at: T0, generation: 1, goals });
const ids = (sel: { items: { id: string }[] }) => sel.items.map((item) => item.id);

test('row R: only a todo card with merged dependencies and no goal, hold or claim is an item [R2]', () => {
  const cards = [card('T0-DEP', { depends_on: ['T0-OPEN'] }), card('T0-GOAL'), card('T0-HELD'), card('T0-CLAIMED'), card('T0-DONE', { status: 'merged' }), card('T0-OK', { depends_on: ['T0-M'] })];
  const holds = [OrchHold.parse({ card: 'T0-HELD', item: 'T0-HELD', reason: 'held', by: 's-1', at: T0 })];
  const row = input(cards, { target: 9, merged: ['T0-M'], goals: [{ id: 'g-1', cards: ['T0-GOAL'] }], holds, claims: [claim(['T0-CLAIMED'])] });
  assert.deepEqual([ids({ items: orch.readyItems(row) }), ids(orch.selectOrch(row))], [['T0-OK'], ['T0-OK']]);
});

test('rows L1 to L3: running counts claims and unbound goals, free is target less running and never below 0 [R3] [R4]', () => {
  const rows: [string, Partial<OrchInput>, object, string[]][] = [
    ['L1', { target: 5, goals: [{ id: 'g-1', cards: [] }, { id: 'g-2', cards: [] }], claims: [claim(['T0-A'], { 'T0-A': 'g-1' }), claim(['T0-C'])] }, { target: 5, running: 3, free: 2 }, ['T0-R']],
    ['L2', { target: 3, goals: [{ id: 'g-1', cards: [] }, { id: 'g-2', cards: [] }], claims: [claim(['T0-A']), claim(['T0-B']), claim(['T0-C'])] }, { target: 3, running: 5, free: 0 }, []],
    ['L3', { target: 3 }, { target: 3, running: 0, free: 3 }, ['T0-R']],
  ];
  for (const [row, extra, lanes, items] of rows) {
    const sel = orch.selectOrch(input([card('T0-R')], extra));
    assert.deepEqual([row, sel.lanes, ids(sel)], [row, lanes, items]);
  }
});

test('rows D1 and D2: items overlap no running or chosen card and stop at the free lanes [R5] [R6]', () => {
  const d1 = orch.selectOrch(input([card('T0-RUN', { allow_paths: ['src/c/'] }), card('T0-A', { allow_paths: ['src/a/x.ts'] }), card('T0-B', { allow_paths: ['src/a/'] }), card('T0-C', { allow_paths: ['src/c/y.ts'] }), card('T0-D')], { claims: [claim(['T0-RUN'])] }));
  assert.deepEqual([ids(d1), d1.reasons], [['T0-A', 'T0-D'], ['T0-B: not resourcesDisjoint with T0-A', 'T0-C: not resourcesDisjoint with T0-RUN']]);
  const d2 = orch.selectOrch(input([card('T0-A'), card('T0-B'), card('T0-C')], { target: 2 }));
  assert.deepEqual([ids(d2), d2.reasons], [['T0-A', 'T0-B'], []]);
  const goal = orch.selectOrch(input([card('T0-RUN', { allow_paths: ['src/c/'] }), card('T0-C', { allow_paths: ['src/c/y.ts'] })], { goals: [{ id: 'g-1', cards: ['T0-RUN'] }] }));
  assert.deepEqual([ids(goal), goal.reasons], [[], ['T0-C: not resourcesDisjoint with T0-RUN']]);
});

test('orchItem: one card gives kind card, more give group with the highest baseline effort [R7]', () => {
  // card() with tdd false scores 0 + 0 + 1 + 0 = 1 -> floor(1/8 * 4) = 0 -> low; tdd true scores 2 -> floor(2/8 * 4) = 1 -> medium.
  assert.deepEqual(orch.orchItem('T0-A', [card('T0-A', { tdd: false })], input([])), { id: 'T0-A', kind: 'card', cards: ['T0-A'], model: 'claude-opus-5-5', effort: 'low' });
  assert.deepEqual(orch.orchItem('T0-G', [card('T0-B'), card('T0-A', { tdd: false })], input([])), { id: 'T0-G', kind: 'group', cards: ['T0-B', 'T0-A'], model: 'claude-opus-5-5', effort: 'medium' });
});
