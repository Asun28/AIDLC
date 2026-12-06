import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, actorA, T0, type Fixture } from './_harness.ts';
import { DryRunShipPath, type ShipPath } from '../../src/delivery/ship.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import { makeStop } from '../../src/core/stop.ts';
import type { CardRun } from '../../src/core/types.ts';

// Card T0-SHIP-CI-WAIT-GUARDS: a CI WAIT stops, keeping its checkpoint, on a changed owner generation or base.
const CARD = 'T1-A';

/** A ship path that records each `ship` and `resumeCi` call and does neither; with `resume` false it has no `resumeCi`. */
function recordingShipPath(calls: string[], resume: boolean): ShipPath {
  const dry = new DryRunShipPath(['merged']);
  const refuse = (call: string): never => (calls.push(call), assert.fail(`${call} called`));
  return { name: 'recording', ship: () => refuse('ship'), ...(resume ? { resumeCi: () => refuse('resumeCi') } : {}), readVerdict: () => dry.readVerdict(), readMergeToken: () => dry.readMergeToken() };
}

/** The configured base, the checkpoint's base, its owner generation less the run's, a run with none, no `resumeCi`, an ownership stop, a running merge. */
type Seed = { base?: string; ciBase?: string; delta?: number; noGeneration?: boolean; noResume?: boolean; ownershipStop?: boolean; running?: boolean };
type Seeded = { fx: Fixture; goalId: string; calls: string[]; ciWait: NonNullable<CardRun['ciWait']>; generation: number; ship: ShipPath };

/** In a new fixture: a card built to a ready candidate, then a `ciWait` for PR 42 bound to that candidate, as `seed` says. */
function withWait(seed: Seed, body: (s: Seeded) => void): void {
  const fx = makeFixture({ actor: actorA, config: seed.base ? { base: seed.base } : {} });
  try {
    writeCard(fx, { id: CARD, title: 'a' });
    const goalId = goalForCards(fx, [CARD]).id;
    const calls: string[] = [];
    const ship = recordingShipPath(calls, !seed.noResume);
    const runner = fx.runner(ship);
    const r = runner.next(fx.goal(goalId), fx.card(CARD), runner.next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD)).run);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    const built = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), r.run, { outcome: 'success', dodReceipt: `dod:${CARD}`, redReceipt: `red:${CARD}`, candidateSha: candidateShaFor(CARD) });
    const generation = built.ownerGeneration!;
    const ciWait = { pr: 42, candidateSha: built.candidate!.sha, candidateDigest: built.candidate!.digest, base: seed.ciBase ?? 'main', ownerGeneration: generation + (seed.delta ?? 0) };
    const stop = seed.ownershipStop ? { state: 'STOP' as const, stop: makeStop('ownership', 'stale', 'revalidate', { at: T0, global: false }) } : {};
    fx.store.saveCardRun({ ...built, ciWait, ownerGeneration: seed.noGeneration ? undefined : generation, ...stop });
    if (seed.running) fx.ops.markRunning(fx.ops.recordIntent({ kind: 'merge', goalId, cardId: CARD, target: 'main', candidateDigest: ciWait.candidateDigest, ownerGeneration: generation, timeoutMs: 60_000, effects: ['merge'] }, T0).id, T0);
    body({ fx, goalId, calls, ciWait, generation, ship });
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
}

const cardNext = (s: Seeded) => s.fx.runner(s.ship).next(s.fx.goal(s.goalId), s.fx.card(CARD), s.fx.store.getCardRun(s.goalId, CARD)!);

// Each row: the name, the seed, and the two values the stop names, the checkpoint's first. The last two rows come from the guard sweep.
const stops: Array<[string, Seed, (g: number) => [string, string]]> = [
  ['the checkpoint owner generation is one higher than the run', { delta: 1 }, (g) => [`owner generation ${g + 1}`, `owner generation ${g}`]],
  ['the run has no ownerGeneration', { noGeneration: true }, (g) => [`owner generation ${g}`, 'owner generation none']],
  ['the checkpoint base is dev against main', { ciBase: 'dev' }, () => ['base dev', 'base main']],
  ['the checkpoint base is origin/origin/main against main', { ciBase: 'origin/origin/main' }, () => ['base origin/origin/main', 'base main']],
  ['the owner generation and the base both differ (the generation wins)', { delta: 1, ciBase: 'dev' }, (g) => [`owner generation ${g + 1}`, `owner generation ${g}`]],
  ['the checkpoint base is dev/origin/main against dev/main', { ciBase: 'dev/origin/main', base: 'dev/main' }, () => ['base dev/origin/main', 'base dev/main']],
  ['the base differs and the ship path has no resumeCi (the base wins)', { ciBase: 'dev', noResume: true }, () => ['base dev', 'base main']],
];
for (const [name, seed, named] of stops) {
  test(`acceptance 2: card next stops for ci when ${name}, keeping the checkpoint [R2] [R3] [R5]`, () => {
    withWait(seed, (s) => {
      const start = s.fx.events(s.goalId).length;
      const r = cardNext(s);
      const stop = r.directive.kind === 'stop' ? r.directive.stop : undefined;
      assert.equal(stop?.reason, 'ci', r.directive.narration);
      for (const value of named(s.generation)) assert.ok(stop?.detail.includes(value), `the stop names ${value}: ${stop?.detail}`);
      const stored = s.fx.store.getCardRun(s.goalId, CARD)!;
      assert.deepEqual([stored.state, stored.ciWait, s.calls], ['STOP', s.ciWait, []], 'STOP stored, the seeded ciWait kept, no ship path call');
      assert.deepEqual(s.fx.events(s.goalId).slice(start).map((e) => [e.type, e.data['to']]), [['CARD_STATE', 'STOP']], 'exactly one new event: a CARD_STATE to STOP');
    });
  });
}

// Each row: the name and the seed of a checkpoint the run may wait on.
const waits: Array<[string, Seed]> = [
  ['checkpoint base origin/main against configured main', { ciBase: 'origin/main' }],
  ['checkpoint base main against configured origin/main', { ciBase: 'main', base: 'origin/main' }],
  ['an equal checkpoint', {}],
];
for (const [name, seed] of waits) {
  test(`acceptance 4: card next waits on PR 42 for ${name} [R3] [R6]`, () => {
    withWait(seed, (s) => {
      const r = cardNext(s);
      assert.match(r.directive.kind === 'wait' ? r.directive.on : r.directive.kind, /\bPR 42\b/, r.directive.narration);
      assert.deepEqual([s.fx.store.getCardRun(s.goalId, CARD)!.state, s.calls], ['WAIT', []], 'WAIT stored, no ship path call');
    });
  });
}

test('R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]', () => withWait({ ciBase: 'dev', ownershipStop: true }, (s) => {
  const start = s.fx.events(s.goalId).length;
  const r = cardNext(s);
  const stored = s.fx.store.getCardRun(s.goalId, CARD)!;
  assert.deepEqual([r.directive.kind, stored.state, stored.stop?.reason, stored.ciWait, s.calls], ['stop', 'STOP', 'ci', s.ciWait, []], r.directive.narration);
  assert.deepEqual(s.fx.events(s.goalId).slice(start).filter((e) => e.type === 'CARD_STATE').map((e) => [e.data['from'], e.data['to']]), [['STOP', 'STOP']]);
}));

test('R3 decision 2: the WAIT of a running operation, with a checkpoint one owner generation higher, stays WAIT [R6]', () => withWait({ delta: 1, running: true }, (s) => {
  const r = cardNext(s);
  const stored = s.fx.store.getCardRun(s.goalId, CARD)!;
  assert.match(r.directive.kind === 'wait' ? r.directive.on : r.directive.kind, /^attached to running operation op-/, r.directive.narration);
  assert.deepEqual([stored.state, stored.ciWait, s.calls], ['WAIT', s.ciWait, []]);
}));
