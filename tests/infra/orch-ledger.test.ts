import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { orchLedgerFile, readOrchLedger, recordClaim } from '../../src/state/orch-ledger.ts';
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
    assert.deepEqual(readOrchLedger(file).claims.map((c) => [c.item, c.generation]), [['A', 1], ['B', 1], ['A', 2]]);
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
