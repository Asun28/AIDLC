import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import fs, { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { makeFixture, writeCard, goalForCards, candidateShaFor, T0, type Fixture } from './_harness.ts';
import { resourceKeys } from '../../src/coordination/lease.ts';
import { MINUTE_MS } from '../../src/core/types.ts';
import { renewSessionCardLeases } from '../../src/hooks/index.ts';
import { hostName } from '../../src/state/paths.ts';

const CARD = 'T1-HELLO';
const ME = { session: 'win-A', pid: 1, processStart: T0, host: hostName() };
/** A goal whose card is merged and closed, the run in CLOSE. `after` moves the clock, runs one hook event and returns the minutes that the leases have left. */
function closedCard(t: TestContext) {
  const fx = makeFixture({ actor: ME });
  t.after(fx.cleanup);
  writeCard(fx, { id: CARD, title: 'a' });
  const goalId = goalForCards(fx, [CARD]).id;
  const key = resourceKeys.card(fx.repo.key, CARD);
  const next = () => fx.runner().next(fx.goal(goalId), fx.card(CARD), fx.controller.ensureCardRun(fx.goal(goalId), CARD)).run;
  const close = () => fx.runner().markClosure(fx.goal(goalId), fx.card(CARD), fx.store.getCardRun(goalId, CARD)!, { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, lessons: true, followups: true });
  const after = (minutes: number, keys = [key]) => {
    const now = fx.advance(minutes * MINUTE_MS);
    renewSessionCardLeases({ hook_event_name: 'UserPromptSubmit', session_id: ME.session }, fx.tmp, { AIDLC_STATE_DIR: fx.paths.root }, now);
    return keys.map((name) => (Date.parse(fx.leases.read(name)!.expiresAt) - Date.parse(now)) / MINUTE_MS);
  };
  const finish = () => {
    writeCard(fx, { id: CARD, title: 'a', status: 'merged' });
    fx.controller.next(goalId);
    assert.equal(fx.controller.report({ goalId, generation: 0, result: 'arc-verified', data: { evidence: 'exit 0' } }).directive.kind, 'done');
  };
  next();
  fx.runner().recordAttempt(fx.goal(goalId), fx.card(CARD), next(), { outcome: 'success', dodReceipt: 'dod:ok', redReceipt: 'red:ok', candidateSha: candidateShaFor(CARD) });
  next();
  close();
  return { t, fx, goalId, key, after, close, finish };
}
const onClosed = (body: (at: ReturnType<typeof closedCard>) => void) => (t: TestContext): void => body(closedCard(t));

test('the lease of a closed card is renewed while its goal is open, and not after the goal is DONE', onClosed(({ t, after, finish }) => {
  const listed = t.mock.method(fs, 'readdirSync');
  syncBuiltinESMExports();
  assert.deepEqual([after(1), listed.mock.callCount()], [[9], 1], 'with no due lease a scan lists the leases only');
  listed.mock.restore();
  syncBuiltinESMExports();
  assert.deepEqual([after(5), after(30)], [[10], [10]], 'a due lease, and an expired one too');
  finish();
  assert.deepEqual([after(6), after(6)], [[4], [-2]]);
}));

test('a DONE goal leaves the lease of a second goal live, at the generation that the runs of both carry', onClosed(({ fx, goalId, key, after, finish }) => {
  const second = fx.controller.createGoal({ text: 'implement the card', source: 'natural-language', affectedSurfaces: [] }).id;
  fx.controller.report({ goalId: second, generation: 0, result: 'cards-projected', data: { cards: [CARD] } });
  const run = fx.controller.ensureCardRun(fx.goal(second), CARD);
  const { ownerGeneration } = fx.store.getCardRun(goalId, CARD)!;
  finish();
  assert.deepEqual(after(6), [10], 'its run has no generation yet');
  fx.store.saveCardRun({ ...run, state: 'BUILD', ownerGeneration });
  assert.deepEqual(after(6), [10]);
  fx.leases.fence(key, ownerGeneration!, ME, fx.now());
}));

test('a revision that reopens a DONE goal brings the renewal back, and card close can record a step again', onClosed(({ fx, goalId, after, close, finish }) => {
  finish();
  assert.deepEqual(after(30), [-20]);
  fx.controller.report({ goalId, generation: 0, result: 'resume', data: { reason: 'the owner continues', text: 'implement it again', cards: [CARD] } });
  assert.throws(close, /lease expired/);
  assert.deepEqual(after(1), [10]);
  close();
}));

test('one scan leaves out the card of a DONE goal, in another repository too, and renews a card whose goal record cannot be read', onClosed(({ fx, key, after, finish }) => {
  finish();
  const others = [resourceKeys.card(fx.repo.key, 'T1-LOST'), resourceKeys.card('elsewhere', CARD)];
  for (const other of others) fx.leases.claim(other, { actor: ME, now: fx.now(), operation: 'card' });
  mkdirSync(path.join(fx.paths.cards, 'g-lost'));
  writeFileSync(fx.store.goalFile('g-lost'), '{');
  for (const name of ['T1-LOST.json', CARD, `${CARD}.JSON`, 'HELLO.json']) writeFileSync(path.join(fx.paths.cards, 'g-lost', name), '{}'); // only the first is a run of a due card
  assert.deepEqual(after(6, [key, ...others]), [4, 10, 4]);
}));

const edit = (change: object) => (fx: Fixture, goalId: string): void => writeFileSync(fx.store.goalFile(goalId), JSON.stringify({ ...fx.goal(goalId), ...change }));
for (const [name, change] of [
  ['a goal that stopped', edit({ state: 'STOP' })],
  ['a DONE goal that is not terminal', edit({ terminal: false })],
  ['a DONE goal with a malformed `terminal`', edit({ terminal: 'no' })],
  ['a DONE goal record that fails its schema', edit({ deadlines: undefined })],
  ['a goal record that cannot be read', (fx, goalId) => writeFileSync(fx.store.goalFile(goalId), '{')],
  ['a goal with no record', (fx, goalId) => rmSync(fx.store.goalFile(goalId))],
  ['a card with no run', (fx, goalId) => rmSync(path.join(fx.paths.cards, goalId), { recursive: true })],
  ['a listing that fails', (fx) => writeFileSync(path.join(fx.paths.cards, 'a-file'), '')],
] as Array<[string, (fx: Fixture, goalId: string) => void]>) test(`${name} keeps the renewal`, onClosed(({ fx, goalId, after, finish }) => {
  finish();
  change(fx, goalId);
  assert.deepEqual(after(6), [10]);
}));
