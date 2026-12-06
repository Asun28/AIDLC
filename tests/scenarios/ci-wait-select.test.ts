import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { makeFixture, writeCard, goalForCards, candidateShaFor, actorA, type Fixture } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { setActorForTests } from '../../src/state/journal.ts';
import type { CardRun } from '../../src/core/types.ts';

// Card T0-SHIP-CI-WAIT: a stored `ciWait` bound to the current candidate makes `card next` select WAIT in place of SHIP.
const CARD = 'T1-A';

/** Every file under `dir` with its content: a record added, removed or changed shows as a difference. */
const files = (dir: string): Record<string, string> =>
  existsSync(dir) ? Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => [path.relative(dir, path.join(e.parentPath, e.name)), readFileSync(path.join(e.parentPath, e.name), 'utf8')])) : {};

/** In a new fixture: a card built to a ready candidate, then a `ciWait` for PR 42 stored, bound to that candidate with `bind` applied. */
function withWait(body: (fx: Fixture, goalId: string, ship: DryRunShipPath, ciWait: unknown) => void, bind: { sha?: string; digest?: string } = {}): void {
  const fx = makeFixture({ actor: actorA });
  try {
    writeCard(fx, { id: CARD, title: 'a' });
    const goalId = goalForCards(fx, [CARD]).id;
    const ship = new DryRunShipPath(['merged']);
    const runner = fx.runner(ship);
    let r = runner.next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD));
    r = runner.next(fx.goal(goalId), fx.card(CARD), r.run);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    const built = runner.recordAttempt(fx.goal(goalId), fx.card(CARD), r.run, { outcome: 'success', dodReceipt: `dod:${CARD}`, redReceipt: `red:${CARD}`, candidateSha: candidateShaFor(CARD) });
    const candidate = { ...built.candidate!, ...bind };
    const ciWait = { pr: 42, candidateSha: candidate.sha, candidateDigest: candidate.digest, base: 'main', ownerGeneration: built.ownerGeneration ?? 0 };
    fx.store.saveCardRun({ ...built, ciWait } as CardRun);
    body(fx, goalId, ship, ciWait);
  } finally {
    setActorForTests(actorA);
    fx.cleanup();
  }
}

const cardNext = (fx: Fixture, goalId: string, ship: DryRunShipPath) => fx.runner(ship).next(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!);

test('acceptance 4: card next on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5])', () => {
  withWait((fx, goalId, ship, ciWait) => {
    assert.equal(fx.store.getCardRun(goalId, CARD)!.state, 'BUILD');
    const [ops, queue, start] = [files(fx.paths.operations), files(fx.paths.reviewQueue), fx.events(goalId).length];
    const quiet = () => assert.deepEqual([ship.requests, files(fx.paths.operations), files(fx.paths.reviewQueue)], [[], ops, queue], 'no ship request, and no record in the operation ledger or the review queue');
    const first = cardNext(fx, goalId, ship);
    quiet();
    assert.equal(first.directive.kind, 'stop', first.directive.narration);
    assert.equal(first.directive.kind === 'stop' ? first.directive.stop.reason : '', 'capability');
    assert.match(first.directive.kind === 'stop' ? first.directive.stop.detail : '', /\bdry-run\b/);
    assert.deepEqual(fx.events(goalId).slice(start).map((e) => [e.type, e.data['from'], e.data['to']]), [['CARD_STATE', 'BUILD', 'STOP']], 'one CARD_STATE to STOP and nothing else');
    const stored = fx.store.getCardRun(goalId, CARD)!;
    assert.equal(stored.state, 'STOP');
    assert.deepEqual((stored as CardRun & { ciWait?: unknown }).ciWait, ciWait);
    const journalLength = fx.events(goalId).length;
    assert.deepEqual(cardNext(fx, goalId, ship).directive, first.directive, 'the second card next returns the same directive');
    assert.equal(fx.events(goalId).length, journalLength, 'the second card next appends no event');
    quiet();
  });
});

for (const [name, bind] of [['another candidateSha', { sha: candidateShaFor('T1-OTHER') }], ['another candidateDigest', { digest: 'sha256:another-digest' }]] as const) {
  test(`acceptance 5: a ciWait bound to ${name} ships as on main [R4]`, () => {
    withWait((fx, goalId, ship) => {
      const r = cardNext(fx, goalId, ship);
      assert.equal(ship.requests.length, 1, 'one ship request');
      assert.equal(r.directive.kind, 'close', r.directive.narration);
    }, bind);
  });
}

for (const [name, data] of [['{ ciWait }', (ciWait: unknown) => ({ ciWait })], ['{ run: { ciWait } }', (ciWait: unknown) => ({ run: { ciWait } })], ['{ ciWait: { pr: 0 } }', () => ({ ciWait: { pr: 0 } })]] as const) {
  test(`acceptance 6: a card-result report of ${name} is refused as a raw patch before any write [R6]`, () => {
    withWait((fx, goalId, _ship, ciWait) => {
      const read = () => [readFileSync(fx.store.cardFile(goalId, CARD)), readFileSync(fx.journal(goalId).file)];
      const before = read();
      assert.throws(() => fx.controller.report({ goalId, generation: fx.goal(goalId).generation, result: 'card-result', cardId: CARD, data: data(ciWait) }), /raw patch/);
      assert.deepEqual(read(), before, 'the card-run file and the journal file are byte-identical');
    });
  });
}
