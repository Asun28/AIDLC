import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectArc, type CardOutcome } from '../../src/core/arc.ts';
import { card } from './_fixtures.ts';

test('acceptance 1: nothing is dispatched while a freeze card runs or waits', () => {
  for (const active of ['running', 'waiting'] as const) {
    const s = selectArc({ cards: [card('T1-IFACE', { freeze: true }), card('T1-B'), card('T1-C')], outcomes: { 'T1-IFACE': active }, maxWorkers: 2 });
    assert.deepEqual(s.wave, [], active);
    assert.equal(s.verdict, 'wait', active);
    assert.ok(s.reasons.some((r) => r.includes('freeze card T1-IFACE') && r.includes('T1-B') && r.includes('T1-C')), s.reasons.join(' | '));
  }
  const alone = selectArc({ cards: [card('T1-IFACE', { freeze: true }), card('T1-B', { depends_on: ['T1-IFACE'] })], outcomes: { 'T1-IFACE': 'running' }, maxWorkers: 2 });
  assert.deepEqual(alone.reasons.filter((r) => r.includes('freeze card')), [], 'no ready card is held back, so no freeze reason');
  const closed = selectArc({ cards: [card('T1-IFACE', { freeze: true }), card('T1-B'), card('T1-C')], outcomes: { 'T1-IFACE': 'closed' }, maxWorkers: 2 });
  assert.deepEqual(closed.wave, ['T1-B', 'T1-C']);
});

test('acceptance 2: a contraction card waits while a card of another phase runs or waits', () => {
  for (const active of ['running', 'waiting'] as const) {
    for (const phase of ['expand', 'deploy', 'backfill', 'verify', undefined] as const) {
      const s = selectArc({ cards: [card('T1-STEP', phase ? { migration_phase: phase } : {}), card('T1-DROP', { migration_phase: 'contract' })], outcomes: { 'T1-STEP': active }, maxWorkers: 2 });
      assert.deepEqual(s.wave, [], `${active} ${phase}`);
      assert.equal(s.verdict, 'wait');
      assert.ok(s.reasons.some((r) => /contraction card T1-DROP deferred/.test(r)), s.reasons.join(' | '));
    }
  }
  const both = selectArc({ cards: [card('T1-DROP-A', { migration_phase: 'contract' }), card('T1-DROP-B', { migration_phase: 'contract' })], outcomes: { 'T1-DROP-A': 'running' }, maxWorkers: 2 });
  assert.deepEqual(both.wave, ['T1-DROP-B']);
  const after = selectArc({ cards: [card('T1-STEP', { migration_phase: 'expand' }), card('T1-DROP', { migration_phase: 'contract' })], outcomes: { 'T1-STEP': 'closed' }, maxWorkers: 2 });
  assert.deepEqual(after.wave, ['T1-DROP']);
});

test('acceptance 3: the two barriers hold for every arc of three cards', () => {
  const ids = ['T1-A', 'T1-B', 'T1-C'];
  const outcomes: CardOutcome[] = ['todo', 'running', 'waiting', 'closed', 'stopped'];
  const kinds = [{}, { freeze: true }, { migration_phase: 'expand' }, { migration_phase: 'contract' }, { freeze: true, migration_phase: 'contract' }];
  const deps = [[[], [], []], [[], ['T1-A'], []], [[], ['T1-A'], ['T1-B']], [[], [], ['T1-A', 'T1-B']]];
  let cases = 0;
  for (const d of deps) for (const ka of kinds) for (const kb of kinds) for (const kc of kinds) for (const oa of outcomes) for (const ob of outcomes) for (const oc of outcomes) for (const maxWorkers of [1, 2]) {
    cases += 1;
    const cards = [ka, kb, kc].map((k, i) => card(ids[i]!, { ...k, depends_on: d[i] }));
    const out: Record<string, CardOutcome> = { 'T1-A': oa, 'T1-B': ob, 'T1-C': oc };
    const s = selectArc({ cards, outcomes: out, maxWorkers });
    const active = cards.filter((c) => out[c.id] === 'running' || out[c.id] === 'waiting');
    const label = JSON.stringify({ d, kinds: [ka, kb, kc], out, maxWorkers, wave: s.wave });
    if (active.some((c) => c.freeze)) assert.deepEqual(s.wave, [], `a freeze card is active: ${label}`);
    const waveCards = cards.filter((c) => s.wave.includes(c.id));
    if (waveCards.some((c) => c.freeze)) assert.ok(s.wave.length === 1 && active.length === 0, `a freeze card is dispatched with other work: ${label}`);
    for (const c of waveCards) {
      if (c.migration_phase !== 'contract' || c.freeze) continue; // a freeze card is dispatched by the freeze rule, whatever its phase
      const others = [...active, ...cards.filter((o) => s.ready.includes(o.id))].filter((o) => o.id !== c.id && o.migration_phase !== 'contract');
      assert.deepEqual(others.map((o) => o.id), [], `a contraction card is dispatched beside another phase: ${label}`);
    }
  }
  assert.equal(cases, 4 * 125 * 125 * 2);
});
