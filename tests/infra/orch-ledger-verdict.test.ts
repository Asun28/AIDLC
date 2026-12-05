import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, utimesSync } from 'node:fs';
import { holdItem, latestVerdict, orchLedgerFile, readOrchLedger, recordClaim, recordVerdict, releaseClaim, unholdCard } from '../../src/state/orch-ledger.ts';
import { setLockObserverForTests } from '../../src/state/store.ts';
import { cleanup, tmpDir } from './helpers.ts';

const AT = '2026-12-05T06:00:00.000Z';
const END = '2026-12-05T07:00:00.000Z';
const ITEM = 'group:T0-A+T0-B';
const pass = (): undefined => undefined;
/** A check for a refusal of the section's own conditions: it must not run. */
const unseen = (): string => assert.fail('check ran after a failed condition');
const OLD = new Date('2026-01-01T00:00:00.000Z');

/** A ledger with one claim of `group:T0-A+T0-B` by `s1` at generation 1. */
function withClaim(body: (file: string) => void): void {
  const root = tmpDir('aidlc-orch-verdict-');
  try {
    const file = orchLedgerFile(root);
    recordClaim(file, { item: ITEM, cards: ['T0-A', 'T0-B'], session: 's1', at: AT }, pass);
    body(file);
  } finally {
    cleanup(root);
  }
}

/** Runs `act` on a file given a fixed old time, asserts its result, and that the file is not written: same bytes, same time. */
function unchanged(file: string, act: () => unknown, expected: unknown): void {
  utimesSync(file, OLD, OLD);
  const before = readFileSync(file);
  assert.deepEqual(act(), expected);
  assert.deepEqual([readFileSync(file), statSync(file).mtimeMs], [before, OLD.getTime()]);
}

/** The files `act` locks, each with the count of locks held when it was taken. */
function locks(act: () => unknown): Array<[string, number]> {
  const seen: Array<[string, number]> = [];
  setLockObserverForTests((lock, held) => seen.push([lock.file, held.length]));
  try { act(); } finally { setLockObserverForTests(undefined); }
  return seen;
}

const hold = { item: ITEM, cards: ['T0-A', 'T0-B'], reason: 'overlap', session: 's1', at: END };
const holdOf = (card: string) => ({ card, item: ITEM, reason: 'overlap', by: 's1', at: END });
const claimOf = { item: ITEM, cards: ['T0-A', 'T0-B'], session: 's1', at: AT, generation: 1, goals: {} };
const other = { item: 'T0-C', cards: ['T0-C'], session: 's3', at: AT, generation: 1, goals: {} };
const verdict = { item: ITEM, generation: 1, verdict: 'disagree' as const, reason: 'overlap', session: 's1', at: END };

test('a hold of an item holds each card with no hold and ends the latest claim of the item, after its check passes [R1] [R2] [R11]', () => {
  withClaim((file) => {
    recordClaim(file, { item: 'T0-C', cards: ['T0-C'], session: 's3', at: AT }, pass);
    unchanged(file, () => holdItem(file, hold, () => 'held'), { ok: false, failed: 'held' });
    let result: unknown;
    assert.deepEqual(locks(() => (result = holdItem(file, hold, pass))), [[file, 0]]);
    assert.deepEqual(result, { ok: true, value: [holdOf('T0-A'), holdOf('T0-B')] });
    const ended = { ...claimOf, ended: { at: END, by: 's1', cause: 'hold', reason: 'overlap' } };
    assert.deepEqual(readOrchLedger(file), { claims: [ended, other], holds: [holdOf('T0-A'), holdOf('T0-B')], verdicts: [], unholds: [] });
    unchanged(file, () => holdItem(file, { ...hold, cards: ['T0-A'], session: 's2' }, pass), { ok: true, value: [] });
    unchanged(file, () => recordVerdict(file, { ...verdict, session: 's2' }, unseen), { ok: false, failed: 'ended' });
  });
});

test('an unhold removes the hold of its card and records the unhold; a card with no hold fails not-held before the check [R3] [R4]', () => {
  withClaim((file) => {
    holdItem(file, hold, pass);
    const unhold = { card: 'T0-C', reason: 'owner', session: 's9', at: END };
    unchanged(file, () => unholdCard(file, unhold, unseen), { ok: false, failed: 'not-held' });
    unchanged(file, () => unholdCard(file, { ...unhold, card: 'T0-B' }, () => 'x'), { ok: false, failed: 'x' });
    const record = { card: 'T0-A', reason: 'owner', by: 's9', at: END };
    assert.deepEqual(unholdCard(file, { ...unhold, card: 'T0-A' }, pass), { ok: true, value: record });
    const ledger = readOrchLedger(file);
    assert.deepEqual([ledger.holds, ledger.unholds], [[holdOf('T0-B')], [record]]);
  });
});

test('a disagreement holds the cards of the claim and ends it in one section; a later verdict at that generation replays it [R5] [R6] [R7] [R8] [R9]', () => {
  withClaim((file) => {
    unchanged(file, () => recordVerdict(file, { ...verdict, session: 's2' }, unseen), { ok: false, failed: 'session' });
    const stored = { item: ITEM, generation: 1, verdict: 'disagree', reason: 'overlap', by: 's1', at: END };
    let result: unknown;
    assert.deepEqual(locks(() => (result = recordVerdict(file, verdict, pass))), [[file, 0]]);
    assert.deepEqual(result, { ok: true, value: stored });
    const ended = { ...claimOf, ended: { at: END, by: 's1', cause: 'disagree', reason: 'overlap' } };
    assert.deepEqual(readOrchLedger(file), { claims: [ended], holds: [holdOf('T0-A'), holdOf('T0-B')], verdicts: [stored], unholds: [] });
    const agree = { ...verdict, verdict: 'agree' as const, reason: 'fine', session: 's2' };
    unchanged(file, () => recordVerdict(file, agree, () => 'live'), { ok: true, value: stored });
    unchanged(file, () => recordVerdict(file, { ...agree, generation: 2 }, unseen), { ok: false, failed: 'generation' });
    assert.deepEqual(latestVerdict(readOrchLedger(file), ITEM), stored);
  });
});

test('an agreement leaves the claim live; the latest verdict is that of the latest claim of the item [R5] [R9]', () => {
  withClaim((file) => {
    const stored = { item: ITEM, generation: 1, verdict: 'agree', reason: 'fine', by: 's1', at: END };
    assert.deepEqual(recordVerdict(file, { ...verdict, verdict: 'agree', reason: 'fine' }, pass), { ok: true, value: stored });
    assert.deepEqual(readOrchLedger(file), { claims: [claimOf], holds: [], verdicts: [stored], unholds: [] });
    recordClaim(file, { item: ITEM, cards: ['T0-A'], session: 's1', at: END }, pass);
    recordClaim(file, { item: 'T0-C', cards: ['T0-C'], session: 's3', at: AT }, pass);
    const ledger = readOrchLedger(file);
    assert.deepEqual([latestVerdict(ledger, ITEM), latestVerdict(ledger, 'T0-C'), latestVerdict(ledger, 'T0-D')], [undefined, undefined, undefined]);
  });
});

test('a verdict on a live claim fails the name of its check, and on a replaced generation fails generation [R7] [R8]', () => {
  const root = tmpDir('aidlc-orch-verdict-');
  try {
    const file = orchLedgerFile(root);
    recordClaim(file, { item: 'T0-A', cards: ['T0-A'], session: 's1', at: AT }, pass);
    const agree = { item: 'T0-A', generation: 1, verdict: 'agree' as const, reason: 'fine', session: 's1', at: END };
    unchanged(file, () => recordVerdict(file, agree, () => 'live'), { ok: false, failed: 'live' });
    releaseClaim(file, { item: 'T0-A', generation: 1, session: 's1', at: END }, pass);
    recordClaim(file, { item: 'T0-A', cards: ['T0-A'], session: 's1', at: END }, pass);
    unchanged(file, () => recordVerdict(file, agree, pass), { ok: false, failed: 'generation' });
  } finally {
    cleanup(root);
  }
});
