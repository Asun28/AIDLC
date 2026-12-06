import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, actorA, type Fixture } from './_harness.ts';
import { DryRunShipPath, type ShipPath, type ShipRequest, type ShipResult } from '../../src/delivery/ship.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import type { CardRun } from '../../src/core/types.ts';

// Card T0-SHIP-CI-WAIT-GUARDS: a CI WAIT stops, keeping its checkpoint, on a changed owner generation or base.
const CARD = 'T1-A';

/** A ship path with `resumeCi` that records each `ship` and `resumeCi` call and refuses to do either. */
function recordingShipPath(calls: string[]): ShipPath {
  const dry = new DryRunShipPath(['merged']);
  return {
    name: 'recording',
    ship(_req: ShipRequest): ShipResult {
      calls.push('ship');
      throw new Error('ship called');
    },
    resumeCi(_req: ShipRequest, pr: number): ShipResult {
      calls.push(`resumeCi:${pr}`);
      throw new Error('resumeCi called');
    },
    readVerdict: () => dry.readVerdict(),
    readMergeToken: () => dry.readMergeToken(),
  };
}

interface Seed {
  /** The configured base. */
  base?: string;
  /** The base the checkpoint stores. */
  ciBase?: string;
  /** Added to the run's owner generation for the checkpoint's. */
  generationDelta?: number;
  /** Store the run without `ownerGeneration`. */
  dropGeneration?: boolean;
}

interface Seeded {
  fx: Fixture;
  goalId: string;
  calls: string[];
  ciWait: NonNullable<CardRun['ciWait']>;
  generation: number;
  ship: ShipPath;
}

/** In a new fixture: a card built to a ready candidate, then a `ciWait` for PR 42 bound to that candidate, as `seed` says. */
function withWait(seed: Seed, body: (s: Seeded) => void): void {
  const fx = makeFixture({ actor: actorA, config: seed.base ? { base: seed.base } : {} });
  try {
    writeCard(fx, { id: CARD, title: 'a' });
    const goalId = goalForCards(fx, [CARD]).id;
    const calls: string[] = [];
    const ship = recordingShipPath(calls);
    const runner = fx.runner(ship);
    let r = runner.next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD));
    r = runner.next(fx.goal(goalId), fx.card(CARD), r.run);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    const built = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), r.run, { outcome: 'success', dodReceipt: `dod:${CARD}`, redReceipt: `red:${CARD}`, candidateSha: candidateShaFor(CARD) });
    assert.equal(typeof built.ownerGeneration, 'number', 'the built run carries an owner generation');
    const generation = built.ownerGeneration!;
    const ciWait = { pr: 42, candidateSha: built.candidate!.sha, candidateDigest: built.candidate!.digest, base: seed.ciBase ?? 'main', ownerGeneration: generation + (seed.generationDelta ?? 0) };
    const stored: CardRun = { ...built, ciWait };
    if (seed.dropGeneration) delete stored.ownerGeneration;
    fx.store.saveCardRun(stored);
    assert.deepEqual(calls, [], 'the build made no ship path call');
    body({ fx, goalId, calls, ciWait, generation, ship });
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
}

const cardNext = (s: Seeded) => s.fx.runner(s.ship).next(s.fx.goal(s.goalId), s.fx.card(CARD), s.fx.store.getCardRun(s.goalId, CARD)!);

// Each row: the name, the seed, and the two values the stop detail names, the checkpoint's first.
const stops: Array<[string, Seed, (generation: number) => [string, string]]> = [
  ['the checkpoint owner generation is one higher than the run', { generationDelta: 1 }, (g) => [`owner generation ${g + 1}`, `owner generation ${g}`]],
  ['the run has no ownerGeneration', { dropGeneration: true }, (g) => [`owner generation ${g}`, 'owner generation none']],
  ['the checkpoint base is dev against main', { ciBase: 'dev' }, () => ['base dev', 'base main']],
  ['the checkpoint base is origin/origin/main against main', { ciBase: 'origin/origin/main' }, () => ['base origin/origin/main', 'base main']],
  ['the owner generation and the base both differ (the generation wins)', { generationDelta: 1, ciBase: 'dev' }, (g) => [`owner generation ${g + 1}`, `owner generation ${g}`]],
];
for (const [name, seed, named] of stops) {
  test(`acceptance 2: card next stops for ci when ${name}, keeping the checkpoint [R2] [R3] [R5]`, () => {
    withWait(seed, (s) => {
      const start = s.fx.events(s.goalId).length;
      const r = cardNext(s);
      assert.equal(r.directive.kind, 'stop', r.directive.narration);
      const stop = r.directive.kind === 'stop' ? r.directive.stop : undefined;
      assert.equal(stop?.reason, 'ci');
      const [checkpoint, live] = named(s.generation);
      assert.ok(stop?.detail.includes(checkpoint), `the stop names the checkpoint's ${checkpoint}: ${stop?.detail}`);
      assert.ok(stop?.detail.includes(live), `the stop names the live ${live}: ${stop?.detail}`);
      const stored = s.fx.store.getCardRun(s.goalId, CARD)!;
      assert.equal(stored.state, 'STOP');
      assert.deepEqual(stored.ciWait, s.ciWait, 'the stored ciWait is the seeded one');
      assert.deepEqual(s.calls, [], 'no ship path call');
      assert.deepEqual(s.fx.events(s.goalId).slice(start).map((e) => [e.type, e.data['to']]), [['CARD_STATE', 'STOP']], 'exactly one new event: a CARD_STATE to STOP');
    });
  });
}

// Each row: the name and the seed of a checkpoint whose base matches the configured one once one leading origin/ goes from each.
const waits: Array<[string, Seed]> = [
  ['checkpoint base origin/main against configured main', { ciBase: 'origin/main' }],
  ['checkpoint base main against configured origin/main', { ciBase: 'main', base: 'origin/main' }],
  ['an equal checkpoint', {}],
];
for (const [name, seed] of waits) {
  test(`acceptance 4: card next waits on PR 42 for ${name} [R3] [R6]`, () => {
    withWait(seed, (s) => {
      const r = cardNext(s);
      assert.equal(r.directive.kind, 'wait', r.directive.narration);
      assert.match(r.directive.kind === 'wait' ? r.directive.on : '', /\bPR 42\b/);
      assert.equal(s.fx.store.getCardRun(s.goalId, CARD)!.state, 'WAIT');
      assert.deepEqual(s.calls, [], 'no ship path call');
    });
  });
}
