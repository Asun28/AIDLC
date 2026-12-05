import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { bindClaim, orchLedgerFile, readOrchLedger, recordClaim, releaseClaim } from '../../src/state/orch-ledger.ts';
import { setLockObserverForTests, updateJson, type HeldLock } from '../../src/state/store.ts';
import { cleanup, tmpDir } from './helpers.ts';

const AT = '2026-12-05T06:00:00.000Z';
const END = '2026-12-05T07:00:00.000Z';
const pass = (): undefined => undefined;
const live = (): string => 'live';

/** A ledger with one claim of `group:T0-A+T0-B` by `s1` at generation 1. */
function withClaim(body: (root: string, file: string) => void): void {
  const root = tmpDir('aidlc-orch-life-');
  try {
    const file = orchLedgerFile(root);
    recordClaim(file, { item: 'group:T0-A+T0-B', cards: ['T0-A', 'T0-B'], session: 's1', at: AT }, pass);
    body(root, file);
  } finally {
    cleanup(root);
  }
}

/** Runs `act`, asserts its result and that the file is byte-equal after it. */
function unchanged(file: string, act: () => unknown, expected: unknown): void {
  const before = readFileSync(file);
  assert.deepEqual(act(), expected);
  assert.deepEqual(readFileSync(file), before);
}

const ITEM = 'group:T0-A+T0-B';
const bind = { item: ITEM, card: 'T0-A', goal: 'g-1', generation: 1, session: 's1' };
const claimed = { item: ITEM, cards: ['T0-A', 'T0-B'], session: 's1', at: AT, generation: 1 };

test('a bind names the first failed condition and writes nothing; a bind is recorded once and refused for another goal [R2] [R3] [R4] [R9]', () => {
  withClaim((_root, file) => {
    unchanged(file, () => bindClaim(file, { ...bind, generation: 2, session: 's2', card: 'T0-C' }, live), { ok: false, failed: 'generation' });
    unchanged(file, () => bindClaim(file, { ...bind, session: 's2', card: 'T0-C' }, live), { ok: false, failed: 'session' });
    unchanged(file, () => bindClaim(file, { ...bind, card: 'T0-C' }, live), { ok: false, failed: 'member' });
    unchanged(file, () => bindClaim(file, bind, live), { ok: false, failed: 'live' });
    assert.deepEqual(bindClaim(file, bind, pass), { ok: true, value: { ...claimed, goals: { 'T0-A': 'g-1' } } });
    unchanged(file, () => bindClaim(file, bind, pass), { ok: true, value: { ...claimed, goals: { 'T0-A': 'g-1' } } });
    unchanged(file, () => bindClaim(file, { ...bind, goal: 'g-2' }, pass), { ok: false, failed: 'bound' });
    assert.deepEqual(readOrchLedger(file).claims, [{ ...claimed, goals: { 'T0-A': 'g-1' } }]);
  });
});

test('a release ends the claim by its session or by force with a reason, and names the first failed condition [R5] [R6] [R9]', () => {
  withClaim((_root, file) => {
    const release = { item: ITEM, generation: 1, session: 's2', at: END };
    unchanged(file, () => releaseClaim(file, release, pass), { ok: false, failed: 'session' });
    unchanged(file, () => releaseClaim(file, { ...release, force: ' ' }, pass), { ok: false, failed: 'reason' });
    const ended = { ...claimed, goals: {}, ended: { at: END, by: 's2', cause: 'release', reason: 'lane crashed' } };
    assert.deepEqual(releaseClaim(file, { ...release, force: 'lane crashed' }, pass), { ok: true, value: ended });
    unchanged(file, () => releaseClaim(file, { ...release, force: 'lane crashed' }, pass), { ok: false, failed: 'ended' });
    assert.equal(recordClaim(file, { item: ITEM, cards: ['T0-A'], session: 's3', at: END }, pass).ok, true);
    unchanged(file, () => releaseClaim(file, { ...release, session: 's3' }, pass), { ok: false, failed: 'generation' });
    unchanged(file, () => releaseClaim(file, { ...release, session: 's3', generation: 2 }, live), { ok: false, failed: 'live' });
    const own = releaseClaim(file, { ...release, session: 's3', generation: 2 }, pass);
    assert.deepEqual(own, { ok: true, value: { item: ITEM, cards: ['T0-A'], session: 's3', at: END, generation: 2, goals: {}, ended: { at: END, by: 's3', cause: 'release' } } });
  });
});

test('a bind to a goal the schema refuses throws and writes nothing [R1]', () => {
  withClaim((_root, file) => {
    const before = readFileSync(file);
    assert.throws(() => bindClaim(file, { ...bind, goal: '' }, pass), z.ZodError);
    assert.deepEqual(readFileSync(file), before);
  });
});

test('a release inside a goal record section runs and reports that section open to the lock observer [R7]', () => {
  withClaim((root, file) => {
    const goalFile = path.join(root, 'goals', 'g-1.json');
    const seen: Array<[string, Array<HeldLock['rank']>]> = [];
    let result: unknown;
    setLockObserverForTests((lock, held) => seen.push([path.basename(lock.file), held.map((h) => h.rank)]));
    try {
      updateJson(goalFile, z.object({ id: z.string() }), () => {
        result = releaseClaim(file, { item: ITEM, generation: 1, session: 's1', at: END }, pass);
        return undefined;
      }, { rank: 'goal record' });
    } finally {
      setLockObserverForTests(undefined);
    }
    assert.deepEqual([result, seen], [{ ok: true, value: { ...claimed, goals: {}, ended: { at: END, by: 's1', cause: 'release' } } }, [['g-1.json', []], ['ledger.json', ['goal record']]]]);
  });
});
