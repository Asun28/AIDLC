import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, actorA, type Fixture } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import type { CardRunner } from '../../src/loop/card-runner.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import type { CardRun } from '../../src/core/types.ts';

// Card T0-SHIP-CI-WAIT: a stored `ciWait` bound to the current candidate makes `card next` select WAIT in place of SHIP.

const CARD = 'T1-A';

/** Every file under `dir` with its content, so a record added, removed or changed shows as a difference. */
function files(dir: string): Record<string, string> {
  if (!existsSync(dir)) return {};
  const out: Record<string, string> = {};
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) {
      const full = path.join(entry.parentPath, entry.name);
      out[path.relative(dir, full)] = readFileSync(full, 'utf8');
    }
  }
  return out;
}

/** A card driven to a ready candidate (BUILD with a successful attempt), then the given `ciWait` stored on its run. */
function waiting(fx: Fixture, shipPath: DryRunShipPath, bind: () => { sha?: string; digest?: string } = () => ({})): { goalId: string; runner: CardRunner; ciWait: unknown } {
  writeCard(fx, { id: CARD, title: 'a' });
  const goal = goalForCards(fx, [CARD]);
  const runner = fx.runner(shipPath);
  let r = runner.next(fx.goal(goal.id), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goal.id), CARD));
  r = runner.next(fx.goal(goal.id), fx.card(CARD), r.run);
  assert.equal(r.directive.kind, 'build', r.directive.narration);
  const built = runner.recordAttempt(fx.goal(goal.id), fx.card(CARD), r.run, { outcome: 'success', dodReceipt: `dod:${CARD}`, redReceipt: `red:${CARD}`, candidateSha: candidateShaFor(CARD) });
  const candidate = { ...built.candidate!, ...bind() };
  const ciWait = { pr: 42, candidateSha: candidate.sha, candidateDigest: candidate.digest, base: 'main', ownerGeneration: built.ownerGeneration ?? 0 };
  fx.store.saveCardRun({ ...built, ciWait } as CardRun);
  return { goalId: goal.id, runner, ciWait };
}

test('acceptance 4: card next on a ciWait bound to the candidate returns wait naming the PR and ships nothing [R4] [R5] [R7]', () => {
  const fx = makeFixture({ actor: actorA });
  try {
    const shipPath = new DryRunShipPath(['merged']);
    const { goalId, runner, ciWait } = waiting(fx, shipPath);
    assert.equal(fx.store.getCardRun(goalId, CARD)!.state, 'BUILD');
    const ops = files(fx.paths.operations);
    const queue = files(fx.paths.reviewQueue);
    const start = fx.events(goalId).length;
    const first = runner.next(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!);
    assert.equal(first.directive.kind, 'wait', first.directive.narration);
    assert.match(first.directive.kind === 'wait' ? first.directive.on : '', /\bPR 42\b/);
    assert.deepEqual(shipPath.requests, [], 'no ship request');
    assert.deepEqual(files(fx.paths.operations), ops, 'the operation ledger gains no record');
    assert.deepEqual(files(fx.paths.reviewQueue), queue, 'the review queue gains no record');
    const events = fx.events(goalId).slice(start);
    assert.deepEqual(events.map((e) => [e.type, e.data['from'], e.data['to']]), [['CARD_STATE', 'BUILD', 'WAIT']], 'one CARD_STATE to WAIT and nothing else');
    const stored = fx.store.getCardRun(goalId, CARD)!;
    assert.equal(stored.state, 'WAIT');
    assert.deepEqual((stored as CardRun & { ciWait?: unknown }).ciWait, ciWait);
    const journalLength = fx.events(goalId).length;
    const second = runner.next(fx.goal(goalId), fx.card(CARD), stored);
    assert.deepEqual(second.directive, first.directive, 'the second card next returns the same directive');
    assert.equal(fx.events(goalId).length, journalLength, 'the second card next appends no event');
    assert.deepEqual(shipPath.requests, []);
    assert.deepEqual(files(fx.paths.operations), ops);
    assert.deepEqual(files(fx.paths.reviewQueue), queue);
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
});

for (const [name, bind] of [
  ['another candidateSha', () => ({ sha: candidateShaFor('T1-OTHER') })],
  ['another candidateDigest', () => ({ digest: 'sha256:another-digest' })],
] as const) {
  test(`acceptance 5: a ciWait bound to ${name} ships as on main [R4]`, () => {
    const fx = makeFixture({ actor: actorA });
    try {
      const shipPath = new DryRunShipPath(['merged']);
      const { goalId, runner } = waiting(fx, shipPath, bind);
      const r = runner.next(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!);
      assert.equal(shipPath.requests.length, 1, 'one ship request');
      assert.equal(r.directive.kind, 'close', r.directive.narration);
    } finally {
      setActorForTests(actorA);
      fx.cleanup();
    }
  });
}

for (const [name, data] of [
  ['{ ciWait }', (ciWait: unknown) => ({ ciWait })],
  ['{ run: { ciWait } }', (ciWait: unknown) => ({ run: { ciWait } })],
  ['{ ciWait: { pr: 0 } }', () => ({ ciWait: { pr: 0 } })],
] as const) {
  test(`acceptance 6: a card-result report of ${name} is refused as a raw patch before any write [R6]`, () => {
    const fx = makeFixture({ actor: actorA });
    try {
      const { goalId, ciWait } = waiting(fx, new DryRunShipPath(['merged']));
      const runFile = fx.store.cardFile(goalId, CARD);
      const journalFile = fx.journal(goalId).file;
      const before = [readFileSync(runFile), readFileSync(journalFile)];
      assert.throws(() => fx.controller.report({ goalId, generation: fx.goal(goalId).generation, result: 'card-result', cardId: CARD, data: data(ciWait) }), /raw patch/);
      assert.deepEqual([readFileSync(runFile), readFileSync(journalFile)], before, 'the card-run file and the journal file are byte-identical');
    } finally {
      setActorForTests(actorA);
      fx.cleanup();
    }
  });
}
