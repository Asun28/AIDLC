import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { actorA, actorB, goalForCards, makeFixture, writeCard, type Fixture } from './_harness.ts';
import { resourceKeys } from '../../src/coordination/lease.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import type { ActorIdentity, Goal, GoalRequest } from '../../src/core/types.ts';

const FIX: GoalRequest = { text: 'Fix the thing', source: 'card', ref: 'T0-A', affectedSurfaces: [] };
const NO_CARD: GoalRequest = { text: 'build the hello feature', source: 'natural-language', affectedSurfaces: [] };

/** Runs `body` on a fixture whose registry holds T0-A and T0-B, with goal A open on `cards` as actorA. */
function withHolder(cards: string[], body: (fx: Fixture, a: Goal, until: (g?: Goal) => string) => void): void {
  const fx = makeFixture({ actor: actorA });
  try {
    for (const id of ['T0-A', 'T0-B']) writeCard(fx, { id, title: `card ${id}` });
    const a = goalForCards(fx, cards);
    body(fx, a, (g = a) => `lease of session win-A until ${fx.leases.read(resourceKeys.goal(fx.repo.key, g.id))!.expiresAt}`);
  } finally {
    fx.cleanup();
  }
}

/** Every file name under `dir` with its bytes. */
function snapshot(dir: string): Record<string, string> {
  const names = (readdirSync(dir, { recursive: true }) as string[]).filter((n) => statSync(path.join(dir, n)).isFile()).sort();
  return Object.fromEntries(names.map((n) => [n, readFileSync(path.join(dir, n), 'base64')]));
}

function assertRefused(fx: Fixture, actor: ActorIdentity, expected: string, cards = ['T0-A']): void {
  const before = [fx.store.listGoals(), snapshot(fx.paths.journal), snapshot(fx.paths.leases)];
  setActorForTests(actor);
  const requests = [() => fx.controller.createGoal(FIX, { cards }), ...(cards.length === 1 ? [() => fx.controller.createGoal({ text: 'implement T0-A', source: 'natural-language', affectedSurfaces: [] })] : [])];
  for (const create of requests) assert.throws(create, (e: unknown) => e instanceof Error && (assert.equal(e.message, expected), true));
  assert.deepEqual([fx.store.listGoals(), snapshot(fx.paths.journal), snapshot(fx.paths.leases)], before, 'no goal, journal or lease write');
}

const held = (card: string, goal: Goal, state: string, lease: string) => `card ${card} is held by goal ${goal.id} (${state}, ${lease}): continue it there with aidlc next --goal ${goal.id}`;
const key = (fx: Fixture, a: Goal) => resourceKeys.goal(fx.repo.key, a.id);

test('T0-INTAKE-BUSY-CARD-HELD acceptance 1: a card an open goal lists is refused, naming the goal, its state and its live lease [R1] [R3] [R4]', () => {
  withHolder(['T0-A'], (fx, a, until) => {
    assertRefused(fx, actorB, held('T0-A', a, 'RUN', until()));
    assert.deepEqual(fx.store.listGoals().map((g) => g.id), [a.id]);
  });
});

test('T0-INTAKE-BUSY-CARD-HELD acceptance 2: each lease phrase, a non-terminal STOP and a merged card [R1] [R2] [R4]', async (t) => {
  await t.test('clock at expiresAt: until', () => withHolder(['T0-A'], (fx, a, until) => {
    fx.clock.now = fx.leases.read(key(fx, a))!.expiresAt;
    assertRefused(fx, actorB, held('T0-A', a, 'RUN', until()));
  }));
  await t.test('request as the lease owner: until', () => withHolder(['T0-A'], (fx, a, until) => assertRefused(fx, actorA, held('T0-A', a, 'RUN', until()))));
  await t.test('clock 1 ms past expiresAt: expired at', () => withHolder(['T0-A'], (fx, a) => {
    const expiresAt = (fx.clock.now = fx.leases.read(key(fx, a))!.expiresAt);
    fx.advance(1);
    assertRefused(fx, actorB, held('T0-A', a, 'RUN', `lease of session win-A expired at ${expiresAt}`));
  }));
  await t.test('lease released: released', () => withHolder(['T0-A'], (fx, a) => {
    fx.leases.release(key(fx, a), fx.leases.read(key(fx, a))!.generation, actorA);
    assertRefused(fx, actorB, held('T0-A', a, 'RUN', 'lease of session win-A released'));
  }));
  await t.test('lease file removed: no lease', () => withHolder(['T0-A'], (fx, a) => {
    rmSync(fx.leases.file(key(fx, a)));
    assertRefused(fx, actorB, held('T0-A', a, 'RUN', 'no lease'));
  }));
  await t.test('state STOP with terminal false', () => withHolder(['T0-A'], (fx, a, until) => {
    fx.store.saveGoal({ ...fx.goal(a.id), state: 'STOP', terminal: false });
    assertRefused(fx, actorB, held('T0-A', a, 'STOP', until()));
  }));
  await t.test('card also merged: the base merged-card text', () => withHolder(['T0-A'], (fx) => {
    writeCard(fx, { id: 'T0-A', title: 'card T0-A', status: 'merged' });
    assertRefused(fx, actorB, 'card T0-A is already merged, so this goal would have no work: put the new requirement on a successor card and pass it with --card');
  }));
});

test('T0-INTAKE-BUSY-CARD-HELD acceptance 3: one error joins every holder, cards in request order, then goals newest first [R5]', () => {
  withHolder(['T0-B'], (fx, b, until) => {
    const a1 = goalForCards(fx, ['T0-A']);
    fx.advance(60_000);
    const intake = fx.controller.createGoal(NO_CARD);
    if (!intake.routing.size.startsWith('T0')) fx.controller.report({ goalId: intake.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/hello.md' } });
    fx.controller.report({ goalId: intake.id, generation: 0, result: 'cards-projected', data: { cards: ['T0-A'] } });
    const a2 = fx.goal(intake.id);
    assertRefused(fx, actorB, [held('T0-B', b, 'RUN', until()), held('T0-A', a2, a2.state, until(a2)), held('T0-A', a1, 'RUN', until(a1))].join('; '), ['T0-B', 'T0-A']);
  });
});

test('T0-INTAKE-BUSY-CARD-HELD acceptance 4: a terminal holder, another card, no card and a card-text amendment are created as on the base [R1] [R6]', async (t) => {
  const created = (cards: string[], request: GoalRequest, options: { cards?: string[] }, before?: (fx: Fixture, a: Goal) => void) => withHolder(cards, (fx, a) => {
    before?.(fx, a);
    setActorForTests(actorB);
    const goal = fx.controller.createGoal(request, options);
    assert.deepEqual(fx.store.listGoals().map((g) => g.id).sort(), [a.id, goal.id].sort());
    if (request === FIX) assert.deepEqual(goal.cards, ['T0-A']);
  });
  await t.test('holder cancelled', () => created(['T0-A'], FIX, { cards: ['T0-A'] }, (fx, a) => {
    fx.controller.report({ goalId: a.id, generation: a.generation, result: 'cancel', data: { detail: 'user cancelled' } });
    assert.equal(fx.goal(a.id).terminal, true);
  }));
  await t.test('holder open on another card', () => created(['T0-B'], FIX, { cards: ['T0-A'] }));
  await t.test('a request with no card', () => created(['T0-A'], NO_CARD, {}));
  await t.test('a card-text amendment', () => withHolder(['T0-A'], (fx, a) => {
    setActorForTests(actorB);
    const goal = fx.controller.createGoal({ text: 'reword the card text of T0-A', source: 'natural-language', affectedSurfaces: [] });
    assert.deepEqual([goal.routing.kind, goal.cards, fx.store.listGoals().map((g) => g.id).sort()], ['card-amendment', ['T0-A'], [a.id, goal.id].sort()]);
  }));
});
