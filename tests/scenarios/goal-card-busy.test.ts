import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { actorA, actorB, asAnotherProcess, goalForCards, makeFixture, writeCard, type Fixture } from './_harness.ts';
import { resourceKeys } from '../../src/coordination/lease.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { createExclusive, interruptedWritesReport, StoreError } from '../../src/state/store.ts';
import { GoalController } from '../../src/loop/controller.ts';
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

const merged = (card: string, goal: Goal, pr?: number) => `card ${card} has a verified merge in goal ${goal.id} (${pr ? `PR ${pr}` : 'no PR number recorded'}): put the new requirement on a successor card and pass it with --card`;

/** Stores the run of `card` in `goal` in CLOSE, with `mergeVerified` as given and PR `pr` when one is given. */
function verify(fx: Fixture, goal: Goal, pr?: number, mergeVerified = true, card = 'T0-A'): void {
  const run = fx.controller.ensureCardRun(fx.goal(goal.id), card);
  fx.store.saveCardRun({ ...run, state: 'CLOSE', mergeVerified, pr: pr ? { number: pr, state: 'MERGED' } : undefined });
}

const cancel = (fx: Fixture, g: Goal) => fx.controller.report({ goalId: g.id, generation: g.generation, result: 'cancel', data: { detail: 'user cancelled' } });

test('T0-INTAKE-BUSY-CARD-MERGED acceptance 1: a card with a verified-merge run in a cancelled goal is refused, naming the goal and the PR [R1] [R2]', async (t) => {
  await t.test('PR 638', () => withHolder(['T0-A'], (fx, a) => {
    verify(fx, a, 638);
    cancel(fx, a);
    assertRefused(fx, actorB, merged('T0-A', a, 638));
    fx.store.saveGoal({ ...fx.goal(a.id), cards: [] });
    assertRefused(fx, actorB, merged('T0-A', a, 638));
  }));
  await t.test('no PR recorded', () => withHolder(['T0-A'], (fx, a) => {
    verify(fx, a);
    cancel(fx, a);
    assertRefused(fx, actorB, merged('T0-A', a));
  }));
});

test('T0-INTAKE-BUSY-CARD-MERGED acceptance 2: one error joins held and merged texts, cards in request order, goals newest first, held text first [R3]', () => {
  withHolder(['T0-B'], (fx, b, until) => {
    const a1 = goalForCards(fx, ['T0-A']);
    fx.advance(60_000);
    const intake = fx.controller.createGoal(NO_CARD);
    if (!intake.routing.size.startsWith('T0')) fx.controller.report({ goalId: intake.id, generation: 0, result: 'plan-produced', data: { planRef: 'plans/hello.md' } });
    fx.controller.report({ goalId: intake.id, generation: 0, result: 'cards-projected', data: { cards: ['T0-A'] } });
    const a2 = fx.goal(intake.id);
    verify(fx, a1, 638);
    verify(fx, a2, 639);
    const expected = [held('T0-B', b, 'RUN', until()), held('T0-A', a2, a2.state, until(a2)), merged('T0-A', a2, 639), held('T0-A', a1, 'RUN', until(a1)), merged('T0-A', a1, 638)];
    assertRefused(fx, actorB, expected.join('; '), ['T0-B', 'T0-A']);
  });
});

test('T0-INTAKE-BUSY-CARD-MERGED acceptance 3: a merged registry card with a verified run gives the base merged-card text [R4]', () => {
  withHolder(['T0-A'], (fx, a) => {
    verify(fx, a, 638);
    writeCard(fx, { id: 'T0-A', title: 'card T0-A', status: 'merged' });
    assertRefused(fx, actorB, 'card T0-A is already merged, so this goal would have no work: put the new requirement on a successor card and pass it with --card');
  });
});

test('T0-INTAKE-BUSY-CARD-MERGED acceptance 4: a run with no verified merge and a card-text amendment are created as on the base [R1] [R5]', async (t) => {
  await t.test('terminal goal, run not verified', () => withHolder(['T0-A'], (fx, a) => {
    verify(fx, a, 638, false);
    cancel(fx, a);
    setActorForTests(actorB);
    const goal = fx.controller.createGoal(FIX, { cards: ['T0-A'] });
    assert.deepEqual([goal.cards, fx.store.listGoals().map((g) => g.id).sort()], [['T0-A'], [a.id, goal.id].sort()]);
  }));
  await t.test('a card-text amendment while open goal A holds a verified run', () => withHolder(['T0-A'], (fx, a) => {
    verify(fx, a, 638);
    setActorForTests(actorB);
    const goal = fx.controller.createGoal({ text: 'reword the card text of T0-A', source: 'natural-language', affectedSurfaces: [] });
    assert.deepEqual([goal.routing.kind, goal.cards, fx.store.listGoals().map((g) => g.id).sort()], ['card-amendment', ['T0-A'], [a.id, goal.id].sort()]);
  }));
});

const intakeLocked = (fx: Fixture) => (e: unknown) => e instanceof StoreError && e.code === 'LOCKED' && e.file === path.join(fx.paths.goals, 'intake');

test('T0-INTAKE-LOCK acceptance 1: a second intake of the card during the first one waits, fails with LOCKED and writes nothing [R1] [R5] [R6]', () => {
  const fx = makeFixture({ actor: actorA });
  try {
    writeCard(fx, { id: 'T0-A', title: 'card T0-A' });
    let inner: { goal?: Goal; error?: unknown } | undefined;
    class RacingStore extends GoalStore {
      override listGoals(): Goal[] {
        const own = super.listGoals();
        if (inner) return own;
        inner = {};
        setActorForTests(actorB);
        try { inner.goal = asAnotherProcess(() => fx.controller.createGoal(FIX, { cards: ['T0-A'] })); } catch (e) { inner.error = e; } finally { setActorForTests(actorA); }
        return own;
      }
    }
    const g = new GoalController({ ...fx.deps, store: new RacingStore(fx.paths), cards: fx.registry }).createGoal(FIX, { cards: ['T0-A'] });
    assert.equal(inner?.goal, undefined, 'the inner intake created no goal');
    assert.ok(intakeLocked(fx)(inner?.error), String(inner?.error));
    assert.deepEqual(fx.store.listGoals().map((x) => x.id), [g.id]);
    assert.deepEqual([Object.keys(snapshot(fx.paths.journal)), Object.keys(snapshot(fx.paths.leases))], [[`${g.id}.jsonl`], [path.relative(fx.paths.leases, fx.leases.file(key(fx, g)))]]);
    setActorForTests(actorB);
    assert.throws(() => fx.controller.createGoal(FIX, { cards: ['T0-A'] }), (e: unknown) => e instanceof Error && (assert.equal(e.message, held('T0-A', g, g.state, `lease of session win-A until ${fx.leases.read(key(fx, g))!.expiresAt}`)), true));
  } finally {
    fx.cleanup();
  }
});

test('T0-INTAKE-LOCK acceptance 2: a held intake lock refuses a request with no card, with a card and a card-text amendment, with LOCKED and no write [R4] [R6]', () => {
  const fx = makeFixture({ actor: actorA });
  try {
    writeCard(fx, { id: 'T0-A', title: 'card T0-A' });
    createExclusive(path.join(fx.paths.goals, 'intake.lock'), 'pid=1 at=2020-01-01T00:00:00.000Z nonce=held');
    const before = [fx.store.listGoals(), snapshot(fx.paths.journal), snapshot(fx.paths.leases)];
    const amend: GoalRequest = { text: 'reword the card text of T0-A', source: 'natural-language', affectedSurfaces: [] };
    for (const create of [() => fx.controller.createGoal(NO_CARD), () => fx.controller.createGoal(FIX, { cards: ['T0-A'] }), () => fx.controller.createGoal(amend)]) assert.throws(create, intakeLocked(fx));
    assert.deepEqual([fx.store.listGoals(), snapshot(fx.paths.journal), snapshot(fx.paths.leases)], before, 'no goal, journal or lease write');
    const report = interruptedWritesReport(fx.paths);
    assert.ok(Array.isArray(report) && report.length === 1 && report[0]!.startsWith('"goals/intake.lock": lock,'), JSON.stringify(report));
  } finally {
    fx.cleanup();
  }
});
