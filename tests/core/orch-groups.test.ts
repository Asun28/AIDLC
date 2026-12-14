import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as orch from '../../src/core/orch.ts';
import type { OrchInput } from '../../src/core/orch.ts';
import { OrchClaim, type Card } from '../../src/core/types.ts';
import { T0, card } from './_fixtures.ts';

const input = (cards: Card[], extra: Partial<OrchInput> = {}): OrchInput => ({ cards, merged: [], goals: [], claims: [], status: {}, holds: [], target: 9, smallBugBudget: 150, model: 'claude-opus-5-5', ladder: ['low', 'medium', 'high'], ...extra });
const bug = (id: string, paths: string[], extra: Record<string, unknown> = {}) => card(id, { allow_paths: paths, diagnosis: { root_cause: 'r', same_class: 's' }, budget: 40, ...extra });
const claim = (cards: string[], extra: Record<string, unknown> = {}) => OrchClaim.parse({ item: cards[0], cards, session: 's-1', at: T0, generation: 1, ...extra });

test('rows K1 to K4: groupKey is the first src/ entry directory in code-unit order, else undefined [R1]', () => {
  const rows: [string, string[], string | undefined][] = [
    ['K1', ['src/state/a.ts', 'src/core/b.ts'], 'core'],
    ['K2', ['docs/x.md', 'src/loop/'], 'loop'],
    ['K3', ['docs/x.md', 'tests/a.ts'], undefined],
    ['K4', ['src/config.ts'], 'config.ts'],
  ];
  for (const [row, paths, key] of rows) assert.deepEqual([row, orch.groupKey(card('T0-K', { allow_paths: paths }))], [row, key]);
});

test('itemId: one id is itself, several are group: and the sorted ids joined by + [R2]', () => {
  assert.deepEqual([orch.itemId(['T0-B']), orch.itemId(['T0-C', 'T0-A', 'T0-B'])], ['T0-B', 'group:T0-A+T0-B+T0-C']);
});

test('row G: up to 3 small bugs of one src/ directory form one item at the place of the first [R3] [R4] [R5]', () => {
  const cards = [
    bug('T0-S1', ['src/state/a.ts']),
    bug('T0-S2', ['src/state/b.ts', 'docs/b.md', 'tests/b.ts', 'evals/b.json'], { tier: 'S' }),
    card('T0-PLAIN', { allow_paths: ['src/state/p.ts'], budget: 40 }),
    bug('T0-S3', ['src/state/c.ts']),
    bug('T0-S4', ['src/state/d.ts']),
    bug('T0-BIG', ['src/state/e.ts'], { budget: 151 }),
    bug('T0-DOCS', ['docs/a.md']),
    bug('T0-LOOP', ['src/loop/a.ts']),
  ];
  const items = orch.readyItems(input(cards));
  // T0-S2: uncertainty medium 1 + scope narrow 0 (budget 40, 1 src layer) + risk high 2 + burden moderate 1 = 4 -> band medium (2 to 5).
  assert.deepEqual(
    [items.map((i) => `${i.id} ${i.kind}`), items[0]?.effort],
    [['group:T0-S1+T0-S2+T0-S3 group', 'T0-PLAIN card', 'T0-S4 card', 'T0-BIG card', 'T0-DOCS card', 'T0-LOOP card'], 'medium'],
  );
  assert.deepEqual(orch.readyItems(input([bug('T0-D1', ['docs/a.md']), bug('T0-D2', ['docs/b.md'])])).map((i) => i.id), ['T0-D1', 'T0-D2'], 'no group key, no group');
});

test('rows C1 to C6: liveClaims keeps unended claims with an unbound or non-terminal member, and ages only unbound ones [R6] [R7]', () => {
  const rows: [string, OrchClaim, boolean][] = [
    ['C1 unbound, 1800000 ms old, is live', claim(['T0-C1']), true],
    ['C2 unbound, 1800001 ms old, is not live', claim(['T0-C2'], { at: '2026-09-10T23:59:59.999Z' }), false],
    ['C3 ended is not live', claim(['T0-C3'], { ended: { at: T0, by: 's-1', cause: 'release' } }), false],
    ['C4 one member bound to a terminal goal, one unbound, is live', claim(['T0-C4', 'T0-C4B'], { at: '2026-09-01T00:00:00.000Z', goals: { 'T0-C4': 'g-done' } }), true],
    ['C5 every member bound to a terminal goal is not live', claim(['T0-C5', 'T0-C5B'], { goals: { 'T0-C5': 'g-done', 'T0-C5B': 'g-done' } }), false],
    ['C6 bound to a goal status lacks, 10 days old, is live', claim(['T0-C6'], { at: '2026-09-01T00:30:00.000Z', goals: { 'T0-C6': 'g-gone' } }), true],
  ];
  const live = orch.liveClaims({ claims: rows.map((r) => r[1]) }, '2026-09-11T00:30:00.000Z', 1800001, { 'g-done': 'terminal', 'g-open': 'open' });
  for (const [row, c, expected] of rows) assert.equal(live.includes(c), expected, row);
});

test('rows A1 to A4: admitClaim returns the ready item, or fails ready or disjoint [R8] [R9]', () => {
  const cards = [bug('T0-A', ['src/state/a.ts']), bug('T0-B', ['src/state/b.ts']), card('T0-G', { allow_paths: ['src/loop/'] }), card('T0-C', { allow_paths: ['src/loop/c.ts'] })];
  const a1 = input(cards.slice(0, 2));
  // card() gives tdd true: uncertainty medium 1 + narrow 0 + risk medium 1 + moderate 1 = 3 -> band medium (2 to 5).
  const item = { id: 'group:T0-A+T0-B', kind: 'group', cards: ['T0-A', 'T0-B'], model: 'claude-opus-5-5', effort: 'medium' };
  assert.deepEqual([orch.admitClaim('group:T0-A+T0-B', a1), orch.selectOrch(a1).items[0]], [{ ok: true, item }, item], 'A1');
  assert.deepEqual(orch.admitClaim('group:T0-A+T0-B', input(cards.slice(0, 2), { claims: [claim(['T0-B'])] })), { ok: false, failed: 'ready' }, 'A2');
  assert.deepEqual(orch.admitClaim('T0-A', input(cards.slice(0, 2), { claims: [claim(['T0-A'])] })), { ok: false, failed: 'ready' }, 'A3');
  assert.deepEqual(orch.admitClaim('T0-C', input(cards, { goals: [{ id: 'g-1', cards: ['T0-G'] }] })), { ok: false, failed: 'disjoint' }, 'A4');
});

test('row S: a card with superseded_by is in no item, and admitClaim of an item that holds one fails ready [R1] [R2]', () => {
  const cards = [
    card('T0-PSUP', { allow_paths: ['src/loop/p.ts'], superseded_by: 'T0-PNEW' }),
    bug('T0-S1', ['src/state/a.ts']),
    bug('T0-SUP', ['src/state/s.ts'], { superseded_by: 'T0-NEW' }),
    bug('T0-S2', ['src/state/b.ts']),
    bug('T0-S3', ['src/state/c.ts']),
    bug('T0-S4', ['src/state/d.ts']),
  ];
  const ids = ['group:T0-S1+T0-S2+T0-S3', 'T0-S4'];
  assert.deepEqual([orch.readyItems(input(cards)).map((i) => i.id), orch.selectOrch(input(cards)).items.map((i) => i.id)], [ids, ids]);
  const refused = { ok: false, failed: 'ready' };
  assert.deepEqual([orch.admitClaim('T0-PSUP', input(cards)), orch.admitClaim('group:T0-S1+T0-S2+T0-SUP', input(cards))], [refused, refused]);
});

test('row T: a claim member bound to a terminal goal adds no busy card; an unbound, open-bound or missing-bound member does [R1] [R2]', () => {
  const files = ['done', 'next', 'open', 'gone'];
  const members = files.map((f, i) => card(`T0-M${i + 1}`, { allow_paths: [`src/t/${f}.ts`], ...(f === 'done' ? { status: 'merged' } : {}) }));
  const ready = files.map((f) => card(`T0-R-${f.toUpperCase()}`, { allow_paths: [`src/t/${f}.ts`] }));
  const claims = [claim(['T0-M1', 'T0-M2'], { item: 'group:T0-M1+T0-M2', goals: { 'T0-M1': 'g-done' } }), claim(['T0-M3', 'T0-M4'], { item: 'group:T0-M3+T0-M4', goals: { 'T0-M3': 'g-open', 'T0-M4': 'g-gone' } })];
  const row = input([...members, ...ready], { claims, status: { 'g-done': 'terminal', 'g-open': 'open' } }); // g-gone is absent: missing
  const [sel, admitted] = [orch.selectOrch(row), ready.map((c) => ((r) => (r.ok ? 'ok' : r.failed))(orch.admitClaim(c.id, row)))];
  const reasons = ['T0-R-NEXT: not resourcesDisjoint with T0-M2', 'T0-R-OPEN: not resourcesDisjoint with T0-M3', 'T0-R-GONE: not resourcesDisjoint with T0-M4'];
  assert.deepEqual([sel.items.map((i) => i.id), sel.reasons, admitted], [['T0-R-DONE'], reasons, ['ok', 'disjoint', 'disjoint', 'disjoint']]);
});
