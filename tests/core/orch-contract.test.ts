import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { ZodType } from 'zod';
import { OrchClaim, OrchDirective, OrchHold, OrchItem, OrchLedger, OrchUnhold, OrchVerdict } from '../../src/core/types.ts';

const T = '2026-12-05T00:00:00.000Z';
const hold = { card: 'T1-A', item: 'card:T1-A', reason: 'scope unclear', by: 's-1', at: T };
const unhold = { card: 'T1-A', reason: 'scope agreed', by: 's-1', at: T };
const verdict = { item: 'card:T1-A', generation: 1, verdict: 'agree', reason: 'ready', by: 's-1', at: T };
const claim = { item: 'card:T1-A', cards: ['T1-A'], session: 's-1', at: T, generation: 1 };
const item = { id: 'card:T1-A', kind: 'card', cards: ['T1-A'], model: 'opus', effort: 'medium' };
const group = { id: 'group:src/state', kind: 'group', cards: ['T1-A', 'T1-B', 'T1-C'], model: 'opus', effort: 'high' };
const lanes = (free: number) => ({ target: 2, running: 2 - free, free });
const directive = (kind: string, free: number, items: unknown[]) => ({ kind, cpuBusy: 40, lanes: lanes(free), items, holds: [], reasons: [] });

const accepted: Array<[string, ZodType, unknown, unknown]> = [
  ['(a) a hold', OrchHold, hold, { card: 'T1-A', item: 'card:T1-A', reason: 'scope unclear', by: 's-1', at: T }],
  ['(b) an unhold', OrchUnhold, unhold, { card: 'T1-A', reason: 'scope agreed', by: 's-1', at: T }],
  ['(c) a verdict agree at generation 1', OrchVerdict, verdict, { item: 'card:T1-A', generation: 1, verdict: 'agree', reason: 'ready', by: 's-1', at: T }],
  ['(d) a claim with no goals gets goals {}', OrchClaim, claim, { item: 'card:T1-A', cards: ['T1-A'], session: 's-1', at: T, generation: 1, goals: {} }],
  ['(e) a claim of two cards with goals and ended', OrchClaim,
    { ...claim, cards: ['T1-A', 'T1-B'], goals: { 'T1-A': 'g-1' }, ended: { at: T, by: 's-1', cause: 'disagree', reason: 'too wide' } },
    { item: 'card:T1-A', cards: ['T1-A', 'T1-B'], session: 's-1', at: T, generation: 1, goals: { 'T1-A': 'g-1' }, ended: { at: T, by: 's-1', cause: 'disagree', reason: 'too wide' } }],
  ['(f) the empty ledger gets four empty arrays', OrchLedger, {}, { claims: [], holds: [], verdicts: [], unholds: [] }],
  ['(g) an item of kind card', OrchItem, item, { id: 'card:T1-A', kind: 'card', cards: ['T1-A'], model: 'opus', effort: 'medium' }],
  ['(h) an item of kind group with three cards', OrchItem, group, { id: 'group:src/state', kind: 'group', cards: ['T1-A', 'T1-B', 'T1-C'], model: 'opus', effort: 'high' }],
  ['(i) a dispatch with free 2 and one item', OrchDirective, directive('dispatch', 2, [item]),
    { kind: 'dispatch', cpuBusy: 40, lanes: { target: 2, running: 0, free: 2 }, items: [{ id: 'card:T1-A', kind: 'card', cards: ['T1-A'], model: 'opus', effort: 'medium' }], holds: [], reasons: [] }],
  ['(j) a wait with free 0', OrchDirective, directive('wait', 0, []), { kind: 'wait', cpuBusy: 40, lanes: { target: 2, running: 2, free: 0 }, items: [], holds: [], reasons: [] }],
  ['(k) an idle with free 1', OrchDirective, directive('idle', 1, []), { kind: 'idle', cpuBusy: 40, lanes: { target: 2, running: 1, free: 1 }, items: [], holds: [], reasons: [] }],
  ['(n) a directive with an unattended goal', OrchDirective, { ...directive('wait', 0, []), unattended: [{ goal: 'g-1', cards: [], claim: null, updatedAt: T, unreadable: [{ card: null, record: 'lease' }], show: 'aidlc goal status g-1' }] }, { ...directive('wait', 0, []), unattended: [{ goal: 'g-1', cards: [], claim: null, updatedAt: T, unreadable: [{ card: null, record: 'lease' }], show: 'aidlc goal status g-1' }] }],
  ['(l) cpuBusy 0', OrchDirective, { ...directive('wait', 0, []), cpuBusy: 0 }, { kind: 'wait', cpuBusy: 0, lanes: { target: 2, running: 2, free: 0 }, items: [], holds: [], reasons: [] }],
  ['(m) cpuBusy 100', OrchDirective, { ...directive('wait', 0, []), cpuBusy: 100 }, { kind: 'wait', cpuBusy: 100, lanes: { target: 2, running: 2, free: 0 }, items: [], holds: [], reasons: [] }],
];

const refused: Array<[string, ZodType, unknown, string]> = [
  ['hold: reason of white space only', OrchHold, { ...hold, reason: '  ' }, 'reason'],
  ['hold: lower-case card id', OrchHold, { ...hold, card: 't1-a' }, 'card'],
  ['hold: date without time', OrchHold, { ...hold, at: '2026-12-05' }, 'at'],
  ['unhold: empty reason', OrchUnhold, { ...unhold, reason: '' }, 'reason'],
  ['verdict: generation 0', OrchVerdict, { ...verdict, generation: 0 }, 'generation'],
  ['verdict: verdict maybe', OrchVerdict, { ...verdict, verdict: 'maybe' }, 'verdict'],
  ['claim: no cards', OrchClaim, { ...claim, cards: [] }, 'cards'],
  ['claim: four cards', OrchClaim, { ...claim, cards: ['T1-A', 'T1-B', 'T1-C', 'T1-D'] }, 'cards'],
  ['claim: T1-A twice', OrchClaim, { ...claim, cards: ['T1-A', 'T1-A'] }, 'cards'],
  ['claim: generation 1.5', OrchClaim, { ...claim, generation: 1.5 }, 'generation'],
  ['claim: goal key not in cards', OrchClaim, { ...claim, goals: { 'T1-C': 'g-1' } }, 'goals'],
  ['claim: lower-case goal key (R3 F1)', OrchClaim, { ...claim, goals: { 't1-a': 'g-1' } }, 'goals'],
  ['claim: own __proto__ goal key from JSON (R3 F1)', OrchClaim, { ...claim, goals: JSON.parse('{"__proto__":"g-1"}') }, 'goals'],
  ['claim: goal key with no cards field (R3 F1)', OrchClaim, { item: 'card:T1-A', session: 's-1', at: T, generation: 1, goals: { 'T1-A': 'g-1' } }, 'goals'],
  ['claim: ended cause expired', OrchClaim, { ...claim, ended: { at: T, by: 's-1', cause: 'expired' } }, 'ended.cause'],
  ['item: kind card with two cards', OrchItem, { ...item, cards: ['T1-A', 'T1-B'] }, 'cards'],
  ['item: kind group with one card', OrchItem, { ...group, cards: ['T1-A'] }, 'cards'],
  ['item: kind group with four cards', OrchItem, { ...group, cards: ['T1-A', 'T1-B', 'T1-C', 'T1-D'] }, 'cards'],
  ['item: kind group with T1-A twice', OrchItem, { ...group, cards: ['T1-A', 'T1-A'] }, 'cards'],
  ['item: effort extreme', OrchItem, { ...item, effort: 'extreme' }, 'effort'],
  ['item: empty model', OrchItem, { ...item, model: '' }, 'model'],
  ['item: kind pair (guard sweep)', OrchItem, { ...item, kind: 'pair' }, 'kind'],
  ['directive: unattended goal with an unreadable goal record', OrchDirective, { ...directive('wait', 0, []), unattended: [{ goal: 'g-1', cards: [], claim: null, updatedAt: T, unreadable: [{ card: null, record: 'goal' }], show: 'aidlc goal status g-1' }] }, 'unattended.0.unreadable.0.record'],
  ['directive: cpuBusy 100.1', OrchDirective, { ...directive('wait', 0, []), cpuBusy: 100.1 }, 'cpuBusy'],
  ['directive: cpuBusy -0.1', OrchDirective, { ...directive('wait', 0, []), cpuBusy: -0.1 }, 'cpuBusy'],
  ['directive: target 0', OrchDirective, { ...directive('wait', 0, []), lanes: { target: 0, running: 0, free: 0 } }, 'lanes.target'],
  ['directive: running -1', OrchDirective, { ...directive('wait', 0, []), lanes: { target: 2, running: -1, free: 0 } }, 'lanes.running'],
  ['directive: kind run (guard sweep)', OrchDirective, directive('run', 0, []), 'kind'],
  ['directive: target 1.5 (guard sweep)', OrchDirective, { ...directive('wait', 0, []), lanes: { target: 1.5, running: 0, free: 0 } }, 'lanes.target'],
  ['directive: running 0.5 (guard sweep)', OrchDirective, { ...directive('wait', 0, []), lanes: { target: 2, running: 0.5, free: 0 } }, 'lanes.running'],
  ['directive: free 1.5', OrchDirective, { ...directive('dispatch', 2, [item]), lanes: { target: 2, running: 0, free: 1.5 } }, 'lanes.free'],
  ['directive: free -1 (guard sweep)', OrchDirective, { ...directive('wait', 0, []), lanes: { target: 2, running: 2, free: -1 } }, 'lanes.free'],
  ['directive: wait with free 1', OrchDirective, directive('wait', 1, []), 'lanes.free'],
  ['directive: idle with free 0', OrchDirective, directive('idle', 0, []), 'lanes.free'],
  ['directive: wait with an item', OrchDirective, directive('wait', 0, [item]), 'items'],
  ['directive: idle with an item', OrchDirective, directive('idle', 1, [item]), 'items'],
  ['directive: dispatch with no item', OrchDirective, directive('dispatch', 1, []), 'items'],
  ['directive: dispatch with two items and free 1', OrchDirective, directive('dispatch', 1, [item, group]), 'items'],
];

describe('orch contract: accepted records parse to their literal', () => {
  for (const [name, schema, input, expected] of accepted) test(name, () => assert.deepEqual(schema.parse(input), expected));
});

describe('orch contract: refused records fail at the path of their first issue', () => {
  for (const [name, schema, input, path] of refused) {
    test(name, () => {
      const result = schema.safeParse(input);
      assert.equal(result.success, false);
      assert.equal(result.error?.issues[0]?.path.join('.'), path);
    });
  }
});
