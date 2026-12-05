import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { EMPTY_ORCH_LEDGER, orchLedgerFile, readOrchLedger, recordClaim } from '../../src/state/orch-ledger.ts';
import { setLockObserverForTests, StoreError, type HeldLock } from '../../src/state/store.ts';
import { cleanup, tmpDir } from './helpers.ts';

const AT = '2026-12-05T06:00:00.000Z';
const claim = (item: string) => ({ item, cards: ['T1-ORCH-A', 'T1-ORCH-B'], session: 'sess-1', at: AT });
const pass = (): undefined => undefined;

function inRoot(body: (root: string, file: string) => void): void {
  const root = tmpDir('aidlc-orch-ledger-');
  try { body(root, orchLedgerFile(root)); } finally { cleanup(root); }
}

test('a claim is recorded at 1 plus the claims of its item, under orch/ledger.json, and no session-default file is created [R1] [R2] [R5] [R7]', () => {
  inRoot((root, file) => {
    assert.equal(file, path.join(root, 'orch', 'ledger.json'));
    assert.deepEqual(readOrchLedger(file), { claims: [], holds: [], verdicts: [], unholds: [] });
    assert.deepEqual(recordClaim(file, claim('A'), pass), { ok: true, value: { item: 'A', cards: ['T1-ORCH-A', 'T1-ORCH-B'], session: 'sess-1', at: AT, generation: 1, goals: {} } });
    recordClaim(file, claim('B'), pass);
    recordClaim(file, claim('A'), pass);
    const stored = (item: string, generation: number) => ({ item, cards: ['T1-ORCH-A', 'T1-ORCH-B'], session: 'sess-1', at: AT, generation, goals: {} });
    assert.deepEqual(readOrchLedger(file), { claims: [stored('A', 1), stored('B', 1), stored('A', 2)], holds: [], verdicts: [], unholds: [] });
    assert.equal(existsSync(path.join(root, 'session-default')), false);
  });
});

test('a failing check writes nothing and names the check; the check receives the ledger as stored [R5] [R6]', () => {
  inRoot((_root, file) => {
    assert.deepEqual(recordClaim(file, claim('A'), () => 'overlap'), { ok: false, failed: 'overlap' });
    assert.deepEqual(recordClaim(file, claim('A'), () => ''), { ok: false, failed: '' });
    assert.equal(existsSync(file), false);
    recordClaim(file, claim('A'), pass);
    const before = readFileSync(file);
    let seen: unknown;
    assert.deepEqual(recordClaim(file, claim('B'), (ledger) => { seen = ledger; return 'not-ready'; }), { ok: false, failed: 'not-ready' });
    assert.deepEqual(seen, readOrchLedger(file));
    assert.deepEqual(readFileSync(file), before);
  });
});

test('a claim takes one lock, ledger.json, with no section open, and runs the check while ledger.json.lock exists [R4]', () => {
  inRoot((_root, file) => {
    const seen: Array<[string, number]> = [];
    let locked = false;
    setLockObserverForTests((lock: HeldLock, held) => seen.push([lock.file, held.length]));
    try {
      recordClaim(file, claim('A'), () => { locked = existsSync(`${file}.lock`); return undefined; });
    } finally {
      setLockObserverForTests(undefined);
    }
    assert.deepEqual([seen, locked], [[[file, 0]], true]);
  });
});

test('a stored record the schema refuses throws StoreError SCHEMA_VIOLATION and the file stays as it is [R3]', () => {
  inRoot((_root, file) => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, '{"claims":[{}]}');
    const refused = (err: unknown) => err instanceof StoreError && err.code === 'SCHEMA_VIOLATION';
    assert.throws(() => recordClaim(file, claim('A'), pass), refused);
    assert.throws(() => readOrchLedger(file), refused);
    assert.equal(readFileSync(file, 'utf8'), '{"claims":[{}]}');
  });
});

test('a claim appends to a stored ledger and keeps each stored claim, hold, verdict and unhold [R5]', () => {
  inRoot((_root, file) => {
    const held = {
      claims: [{ item: 'A', cards: ['T1-ORCH-C'], session: 'sess-0', at: AT, generation: 1, goals: { 'T1-ORCH-C': 'g-1' }, ended: { at: AT, by: 'sess-0', cause: 'hold' } }],
      holds: [{ card: 'T1-ORCH-C', item: 'A', reason: 'flaky', by: 'sess-0', at: AT }],
      verdicts: [{ item: 'A', generation: 1, verdict: 'disagree', reason: 'scope', by: 'sess-0', at: AT }],
      unholds: [{ card: 'T1-ORCH-C', reason: 'fixed', by: 'sess-0', at: AT }],
    };
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(held));
    recordClaim(file, claim('A'), pass);
    assert.deepEqual(readOrchLedger(file), { ...held, claims: [...held.claims, { ...claim('A'), generation: 2, goals: {} }] });
  });
});

test('reads of absent files share no arrays, and the exported empty ledger refuses a change [R2]', () => {
  inRoot((root, file) => {
    readOrchLedger(file).claims.push({ ...claim('A'), generation: 1, goals: {} });
    assert.deepEqual(readOrchLedger(orchLedgerFile(path.join(root, 'other'))), { claims: [], holds: [], verdicts: [], unholds: [] });
    for (const key of ['claims', 'holds', 'verdicts', 'unholds'] as const) assert.throws(() => (EMPTY_ORCH_LEDGER[key] as unknown[]).push(1), TypeError, key);
  });
});
