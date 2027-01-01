import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as orch from '../../src/core/orch.ts';
import type { GoalStatus, OrchInput } from '../../src/core/orch.ts';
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

test('T0-ORCH-REPLACED-CLAIM rows P1 to P7: a bound claim is not live when later claims name each of its running members, so a goal counts as one lane [R1] [R2] [R3]', () => {
  const A = ['T0-A'], B = ['T0-B'], AB = ['T0-A', 'T0-B'], a1 = { 'T0-A': 'g-1' }, b2 = { 'T0-B': 'g-2' }, ended = { at: T0, by: 's-1', cause: 'release' };
  const on = (cards: string[], goals: Record<string, string>, extra: Record<string, unknown> = {}) => claim(cards, { item: orch.itemId(cards), goals, ...extra });
  const rows: [string, OrchClaim[], Record<string, GoalStatus>, number[], number][] = [
    ['P1 one claim', [on(A, a1)], { 'g-1': 'open' }, [0], 1],
    ['P2 both claims bind the open goal', [on(A, a1), on(A, a1)], { 'g-1': 'open' }, [1], 1],
    ['P3 the later claim is not bound', [on(A, a1), on(A, {})], { 'g-1': 'open' }, [1], 2],
    ['P4 the later claim has an end', [on(A, a1), on(A, {}, { ended })], { 'g-1': 'open' }, [], 1],
    ['P5 the goal has no record', [on(A, a1), on(A, {}, { ended })], { 'g-1': 'missing' }, [], 0],
    ['P6 a later claim names one of two running members', [on(AB, { ...a1, ...b2 }), on(A, a1)], { 'g-1': 'open', 'g-2': 'open' }, [0, 1], 2],
    ['P7 a later claim names the one running member', [on(AB, { ...a1, ...b2 }), on(A, a1)], { 'g-1': 'open', 'g-2': 'terminal' }, [1], 1],
    ['two later claims name one running member each', [on(AB, { ...a1, ...b2 }), on(A, a1), on(B, b2)], { 'g-1': 'open', 'g-2': 'open' }, [1, 2], 2],
    ['an earlier claim that is not bound stays live', [on(A, {}), on(A, a1)], { 'g-1': 'open' }, [0, 1], 2],
  ];
  for (const [row, claims, status, live, running] of rows) {
    const got = orch.liveClaims({ claims }, T0, 1, status);
    const goals = Object.keys(status).filter((id) => status[id] === 'open').map((id) => ({ id, cards: [] }));
    assert.deepEqual([got.map((c) => claims.indexOf(c)), orch.selectOrch(input([], { claims: got, goals, status })).lanes.running], [live, running], row);
  }
});

test('rows A1 to A4: admitClaim returns the ready item, or fails ready or disjoint [R8] [R9]', () => {
  const cards = [bug('T0-A', ['src/state/a.ts']), bug('T0-B', ['src/state/b.ts']), card('T0-G', { allow_paths: ['src/loop/'] }), card('T0-C', { allow_paths: ['src/loop/c.ts'] })];
  const a1 = input(cards.slice(0, 2));
  // card() gives tdd true: uncertainty medium 1 + narrow 0 + risk medium 1 + moderate 1 = 3 -> band medium (2 to 5).
  const item = { id: 'group:T0-A+T0-B', kind: 'group', cards: ['T0-A', 'T0-B'], model: 'claude-opus-5-5', effort: 'medium' };
  assert.deepEqual([orch.admitClaim('group:T0-A+T0-B', a1), orch.selectOrch(a1).items[0]], [{ ok: true, item }, item], 'A1');
  assert.deepEqual(orch.admitClaim('group:T0-A+T0-B', input(cards.slice(0, 2), { claims: [claim(['T0-B'])] })), { ok: false, failed: 'ready', detail: 'T0-B is in the running claim of T0-B at generation 1' }, 'A2');
  assert.deepEqual(orch.admitClaim('T0-A', input(cards.slice(0, 2), { claims: [claim(['T0-A'])] })), { ok: false, failed: 'ready', detail: 'T0-A is in the running claim of T0-A at generation 1' }, 'A3');
  assert.deepEqual(orch.admitClaim('T0-C', input(cards, { goals: [{ id: 'g-1', cards: ['T0-G'] }] })), { ok: false, failed: 'disjoint', detail: 'T0-C and T0-G: allow_paths "src/loop/c.ts" and "src/loop/" overlap' }, 'A4');
});

test('T0-ORCH-CLAIM-CONFLICT acceptance 1: a refused claim names the first member and busy card that conflict and the first rule they fail; admission stays that of resourcesDisjoint [R1] [R2] [R3]', () => {
  const long = `src/${'l'.repeat(90)}.ts`;
  const rows: Array<[string, Partial<Card>, Partial<Card>, string | undefined]> = [
    ['paths before resources', { allow_paths: ['src/a.ts'], resources: ['port:80'] }, { allow_paths: ['src/'], resources: ['port:80'] }, 'allow_paths "src/a.ts" and "src/" overlap'],
    ['a resource in another case', { resources: ['port:80'] }, { resources: ['db', 'PORT:80'] }, 'both name the resource "PORT:80"'],
    ['a resource before the lists', { resources: ['db'], parallelizable_with: ['T0-X'] }, { resources: ['db'], parallelizable_with: ['T0-Y'] }, 'both name the resource "db"'],
    ['two lists, neither with the other card', { parallelizable_with: ['T0-X'] }, { parallelizable_with: ['T0-Y'] }, 'neither parallelizable_with list names the other card'],
    ['only the list of the running card names the other', { parallelizable_with: ['T0-X'] }, { parallelizable_with: ['T0-M'] }, undefined],
    ['only the list of the member names the other', { parallelizable_with: ['T0-B', 'T0-LAST'] }, { parallelizable_with: ['T0-Y'] }, undefined],
    ['the running card has an empty list', { parallelizable_with: ['T0-X'] }, {}, undefined],
    ['the member has an empty list', {}, { parallelizable_with: ['T0-Y'] }, undefined],
    ['a long path', { allow_paths: [long] }, { allow_paths: [long] }, `allow_paths "${long.slice(0, 80)}"... and "${long.slice(0, 80)}"... overlap`],
    ['a resource with a line end', { resources: ['a\n\x9b'] }, { resources: ['a\n\x9b'] }, 'both name the resource "a\\n\\u009b"'],
  ];
  const claimed = (item: string, members: Card[], ...busy: Card[]) => ((r) => (r.ok ? undefined : r))(orch.admitClaim(item, input([...members, ...busy], { goals: [{ id: 'g-1', cards: busy.map((c) => c.id) }] })));
  for (const [label, member, other, rule] of rows) {
    const got = claimed('T0-M', [card('T0-M', { allow_paths: ['src/m.ts'], ...member })], card('T0-FREE', { allow_paths: ['docs/x.md'] }), ...['T0-B', 'T0-LAST'].map((id) => card(id, { allow_paths: ['src/b.ts'], ...other })));
    assert.deepEqual(got, rule && { ok: false, failed: 'disjoint', detail: `T0-M and T0-B: ${rule}` }, label);
  }
  const group = [bug('T0-M1', ['src/state/1.ts']), bug('T0-M2', ['src/state/2.ts'])];
  const got = claimed('group:T0-M1+T0-M2', group, card('T0-B2', { allow_paths: ['src/state/2.ts'] }), card('T0-B1', { allow_paths: ['src/state/1.ts'] }));
  assert.deepEqual(got, { ok: false, failed: 'disjoint', detail: 'T0-M1 and T0-B1: allow_paths "src/state/1.ts" and "src/state/1.ts" overlap' }, 'the first member of a group, before the first busy card');
  const second = claimed('group:T0-M1+T0-M2', group, card('T0-B2', { allow_paths: ['src/state/2.ts'] }));
  assert.deepEqual(second, { ok: false, failed: 'disjoint', detail: 'T0-M2 and T0-B2: allow_paths "src/state/2.ts" and "src/state/2.ts" overlap' }, 'the second member of a group');
});

test('T0-ORCH-READY-CAUSE acceptance 1: a claim of an item that is not ready names the first member that is not ready and its first cause, or the ready item that holds the first member [R1] [R2] [R3] [R4] [R5]', () => {
  const held = { holds: [{ card: 'T0-A', item: 'T0-A', reason: 'wait\nfor the owner', by: 's-1', at: T0 }] };
  const running = { claims: [claim(['T0-X', 'T0-A'], { item: 'group:T0-A+T0-X', generation: 3 })] };
  const goal = { goals: [{ id: 'g-0', cards: [] }, { id: 'g-1', cards: ['T0-C', 'T0-A'] }] };
  const rows: [string, Partial<Card>, Partial<OrchInput>, string][] = [
    ['T0-\x9b', {}, {}, '"T0-\\u009b" is not in the card registry'],
    ['T0-A', { status: 'merged', superseded_by: 'T0-NEW' }, {}, 'T0-A has the status merged'],
    ['T0-A', { superseded_by: 'T0-NEW', depends_on: ['T0-Y'] }, {}, 'T0-A is superseded by "T0-NEW"'],
    ['T0-A', { depends_on: ['T0-X', 'T0-Y', 'T0-Z'] }, { merged: ['T0-X'], ...held }, 'T0-A depends on T0-Y, which is not merged'],
    ['T0-A', {}, { ...held, ...running, ...goal }, 'T0-A is held: "wait\\nfor the owner"'],
    ['T0-A', {}, { ...running, ...goal }, 'T0-A is in the running claim of group:T0-A+T0-X at generation 3'],
    ['T0-A', {}, goal, 'T0-A is in the open goal g-1'],
    ['group:T0-B+T0-C+T0-NONE', {}, goal, 'T0-C is in the open goal g-1'],
    ['T0-B', {}, {}, 'T0-B is ready in the item group:T0-A+T0-B'],
    ['group:T0-C+T0-A', {}, {}, 'T0-C is ready in the item T0-C'],
  ];
  for (const [item, change, extra, detail] of rows) {
    const cards = [bug('T0-A', ['src/state/a.ts'], change), bug('T0-B', ['src/state/b.ts']), card('T0-C', { allow_paths: ['src/loop/c.ts'] })];
    assert.deepEqual(orch.admitClaim(item, input(cards, extra)), { ok: false, failed: 'ready', detail });
  }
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
  const refused = (detail: string) => ({ ok: false, failed: 'ready', detail });
  assert.deepEqual([orch.admitClaim('T0-PSUP', input(cards)), orch.admitClaim('group:T0-S1+T0-S2+T0-SUP', input(cards))], [refused('T0-PSUP is superseded by "T0-PNEW"'), refused('T0-SUP is superseded by "T0-NEW"')]);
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
