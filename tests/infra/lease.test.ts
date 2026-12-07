import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { DEFAULT_LEASE_TTL_MS, FencedError, LeaseStore, resourceKeys, type ReconcileReport } from '../../src/coordination/lease.ts';
import { StoreError, setLockObserverForTests, type HeldLock } from '../../src/state/store.ts';
import { actor, cleanup, failingFs, fsError, iso, tmpDir } from './helpers.ts';

describe('coordination/lease (Q23 shared ownership, generations, fencing)', () => {
  const dir = tmpDir();
  const store = new LeaseStore(path.join(dir, 'leases'));
  const A = actor('window-a', 100);
  const B = actor('window-b', 200);
  const t0 = iso(0);
  after(() => cleanup(dir));
  /** The released file of a key: `<leases>/released/` and the name of its top-level file. */
  const releasedOf = (key: string): string => path.join(store.dir, 'released', path.basename(store.file(key)));
  /** Runs `body` while `fs[name]` throws EIO for a call that names `target`. */
  function failingEio<T>(name: 'renameSync' | 'rmSync', target: string, body: () => T): T {
    const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
    const real = mod[name]!;
    mod[name] = (...args: unknown[]) => { if (args.includes(target)) throw fsError('EIO', `EIO: i/o error, ${name}`); return real(...args); };
    syncBuiltinESMExports();
    try { return body(); } finally { mod[name] = real; syncBuiltinESMExports(); }
  }

  it('Q23: two windows claiming one card produce exactly one writer', () => {
    const key = resourceKeys.card('repo1', 'T1-FOO');
    const a = store.claim(key, { actor: A, now: t0, operation: 'ship' });
    const b = store.claim(key, { actor: B, now: t0 });
    assert.equal(a.status, 'acquired');
    assert.equal(b.status, 'held');
    if (a.status !== 'acquired' || b.status !== 'held') return;
    assert.equal(a.lease.generation, 0);
    assert.equal(a.lease.operation, 'ship');
    assert.deepEqual(b.lease.owner, A);
    assert.equal(b.expired, false);
    assert.equal(a.lease.expiresAt, iso(DEFAULT_LEASE_TTL_MS));
    // the same owner renews rather than re-acquires
    const again = store.claim(key, { actor: A, now: iso(1000), operation: 'review' });
    assert.equal(again.status, 'renewed');
    if (again.status === 'renewed') {
      assert.equal(again.lease.generation, 0);
      assert.equal(again.lease.operation, 'review');
      assert.equal(again.lease.heartbeatAt, iso(1000));
    }
    assert.equal(store.read(key)?.generation, 0);
    assert.equal(store.read(key)?.released, false);
  });

  it('Q23: an expired lease is reported as expired, never silently taken', () => {
    const key = resourceKeys.card('repo1', 'T1-EXPIRED');
    store.claim(key, { actor: A, now: t0, ttlMs: 1000 });
    const late = store.claim(key, { actor: B, now: iso(5000) });
    assert.equal(late.status, 'expired');
    if (late.status === 'expired') {
      assert.equal(late.expired, true);
      assert.deepEqual(late.lease.owner, A);
    }
    // still owned by A on disk; B has not become the writer
    assert.deepEqual(store.read(key)?.owner, A);
  });

  it('Q23: takeover is refused until the old owner effects are reconciled', () => {
    const key = resourceKeys.card('repo1', 'T1-TAKEOVER');
    store.claim(key, { actor: A, now: t0, ttlMs: 1000 });
    // live lease: takeover refused regardless of reconciliation
    assert.throws(() => store.takeover(key, () => ({ reconciled: true, unresolvedOperations: [] }), { actor: B, now: iso(500) }), /still held by window-a/);
    // expired but unreconciled: refused with the unresolved operation ids
    assert.throws(
      () => store.takeover(key, () => ({ reconciled: false, unresolvedOperations: ['op-1'] }), { actor: B, now: iso(5000) }),
      /takeover refused: old owner effects not reconciled \(op-1\)/,
    );
    assert.equal(store.read(key)?.generation, 0);
    assert.deepEqual(store.read(key)?.owner, A);
  });

  it('Q23: takeover advances the generation and fences the stale writer', () => {
    const key = resourceKeys.card('repo1', 'T1-FENCE');
    store.claim(key, { actor: A, now: t0, ttlMs: 1000 });
    let reconciledLease: string | undefined;
    const { lease, report } = store.takeover(
      key,
      (old) => {
        reconciledLease = old.owner.session;
        return { reconciled: true, unresolvedOperations: [], note: 'old ship finished' };
      },
      { actor: B, now: iso(5000), operation: 'resume' },
    );
    assert.equal(reconciledLease, 'window-a');
    assert.equal(report.note, 'old ship finished');
    assert.equal(lease.generation, 1);
    assert.deepEqual(lease.owner, B);
    assert.equal(lease.operation, 'resume');
    // the old writer's generation is fenced on every path
    assert.throws(() => store.fence(key, 0, A, iso(6000)), (e: unknown) => e instanceof FencedError && /stale generation; current is 1/.test(e.message));
    assert.throws(() => store.heartbeat(key, 0, { actor: A, now: iso(6000) }), FencedError);
    assert.throws(() => store.release(key, 0, A), FencedError);
    // the new owner passes the fence and can heartbeat
    store.fence(key, 1, B, iso(6000));
    const hb = store.heartbeat(key, 1, { actor: B, now: iso(7000), ttlMs: 2000 });
    assert.equal(hb.heartbeatAt, iso(7000));
    assert.equal(hb.expiresAt, iso(9000));
    // wrong generation from the right owner is also fenced
    assert.throws(() => store.heartbeat(key, 5, { actor: B, now: iso(7000) }), FencedError);
    // a lapsed lease fails the fence even for its owner
    assert.throws(() => store.fence(key, 1, B, iso(20_000)), /lease expired/);
    // wrong owner with the current generation is fenced
    assert.throws(() => store.fence(key, 1, A, iso(8000)), /owned by window-b/);
  });

  it('Q23: a released lease can be re-acquired with generation+1', () => {
    const key = resourceKeys.goal('repo1', 'g1');
    const first = store.claim(key, { actor: A, now: t0 });
    assert.equal(first.status, 'acquired');
    store.release(key, 0, A);
    assert.equal(store.read(key)?.released, true);
    assert.throws(() => store.fence(key, 0, A, iso(10)), /no live lease/);
    const second = store.claim(key, { actor: B, now: iso(10) });
    assert.equal(second.status, 'acquired');
    if (second.status === 'acquired') {
      assert.equal(second.lease.generation, 1);
      assert.deepEqual(second.lease.owner, B);
    }
    // releasing an unknown lease is a no-op
    store.release(resourceKeys.goal('repo1', 'unknown'), 0, A);
    store.release(key, 1, B);
  });

  it('T0-LEASE-PURGE-DROP acceptance 1: a lease store has no method that deletes a released lease record', () => {
    assert.equal('purgeReleased' in LeaseStore.prototype, false);
  });

  it('T1-STORE-CAS-2 acceptance 3: with a live lease lock, claim, takeover, heartbeat and release each refuse with a locked message and leave the record byte-identical', () => {
    const quick = new LeaseStore(path.join(dir, 'leases'), { timeoutMs: 50 });
    const key = resourceKeys.card('repo1', 'T1-LOCKED');
    store.claim(key, { actor: A, now: t0, ttlMs: 1000 });
    const file = store.file(key);
    const before = readFileSync(file, 'utf8');
    // Another writer of this lease, alive (this process), holds its lock.
    writeFileSync(`${file}.lock`, `pid=${process.pid} at=${t0} nonce=held`, 'utf8');
    const writes: Array<[string, () => unknown]> = [
      ['claim', () => quick.claim(key, { actor: A, now: iso(500) })],
      ['takeover', () => quick.takeover(key, () => ({ reconciled: true, unresolvedOperations: [] }), { actor: B, now: iso(5000) })],
      ['heartbeat', () => quick.heartbeat(key, 0, { actor: A, now: iso(500) })],
      ['release', () => quick.release(key, 0, A)],
    ];
    for (const [name, write] of writes) {
      assert.throws(write, /locked/, `${name} refuses while the lock is held`);
      assert.equal(readFileSync(file, 'utf8'), before, `${name} leaves the lease record byte-identical`);
    }
    unlinkSync(`${file}.lock`);
  });

  it('T1-STORE-CAS-2: releasing a lease that does not exist writes no record and leaves no lock', () => {
    const key = resourceKeys.card('repo1', 'T1-NEVER');
    store.release(key, 0, A);
    assert.equal(existsSync(store.file(key)), false);
    assert.equal(existsSync(`${store.file(key)}.lock`), false);
  });

  it("T1-STORE-CAS-2: a lease store's lock options reach its lock: a crashed writer's lock is refused at this store's deadline, naming its pid, and stays", () => {
    const dir2 = path.join(dir, 'leases-stale');
    const quick = new LeaseStore(dir2, { timeoutMs: 50 });
    const key = resourceKeys.card('repo1', 'T1-CRASHED');
    const lock = `${quick.file(key)}.lock`;
    mkdirSync(dir2, { recursive: true });
    writeFileSync(lock, 'pid=999999999 at=2026-09-11T10:00:00.000Z nonce=crashed', 'utf8');
    const started = Date.now();
    assert.throws(() => quick.claim(key, { actor: A, now: t0 }), /is locked by pid 999999999, which is no longer running/);
    assert.ok(Date.now() - started < 1_500, 'refused at this store\'s 50 ms deadline, not the default 2 s');
    assert.equal(existsSync(lock), true);
    unlinkSync(lock);
  });

  it('T0-CARD-LEASE-HEARTBEAT acceptance 9: heartbeat refuses a released lease under its lock and leaves the record byte-identical', () => {
    const key = resourceKeys.card('repo1', 'T1-RELEASED-HB');
    store.claim(key, { actor: A, now: t0 });
    store.release(key, 0, A);
    const before = readFileSync(releasedOf(key), 'utf8');
    assert.throws(() => store.heartbeat(key, 0, { actor: A, now: iso(1000) }), (e: unknown) => e instanceof FencedError && /lease released/.test(e.message));
    assert.equal(readFileSync(releasedOf(key), 'utf8'), before);
  });

  it('T0-LEASE-RELEASED-DIR acceptance 1 and 2: a release moves the record to released/ under the top-level lock, and a claim writes the top level only and continues the generation [R1] [R2] [R3] [R4] [R5]', () => {
    const key = resourceKeys.card('repo1', 'T1-MOVED');
    const top = store.file(key);
    store.claim(key, { actor: A, now: t0, operation: 'ship' });
    const seen: HeldLock[] = [];
    setLockObserverForTests((lock) => seen.push(lock));
    try { store.release(key, 0, A); } finally { setLockObserverForTests(undefined); }
    assert.deepEqual(seen, [{ file: top, rank: 'card lease' }], 'one lock: the top-level file, rank card lease');
    const released = { resourceKey: key, generation: 0, owner: A, operation: 'ship', acquiredAt: t0, heartbeatAt: t0, expiresAt: iso(DEFAULT_LEASE_TTL_MS), released: true };
    assert.deepEqual([existsSync(top), JSON.parse(readFileSync(releasedOf(key), 'utf8'))], [false, released]);
    assert.deepEqual(store.read(key), released);
    assert.doesNotThrow(() => store.release(key, 0, A), 'a release of the record under released/ again removes no file and throws nothing');
    assert.throws(() => store.fence(key, 0, A, iso(10)), /no live lease/);
    const live = { resourceKey: key, generation: 1, owner: B, operation: 'resume', acquiredAt: iso(10), heartbeatAt: iso(10), expiresAt: iso(10 + DEFAULT_LEASE_TTL_MS), released: false };
    assert.deepEqual(store.claim(key, { actor: B, now: iso(10), operation: 'resume' }), { status: 'acquired', lease: live });
    assert.deepEqual(store.read(key), live);
    assert.deepEqual(JSON.parse(readFileSync(top, 'utf8')), live);
    assert.deepEqual(JSON.parse(readFileSync(releasedOf(key), 'utf8')), released, 'the released file is unchanged');
    store.release(key, 1, B);
    assert.equal(store.takeover(key, () => ({ reconciled: true, unresolvedOperations: [] }), { actor: A, now: iso(20) }).lease.generation, 2);
  });

  it('T0-LEASE-RELEASED-DIR acceptance 3: with the top-level lock held, claim and takeover of a record stored under released/ refuse locked and write nothing [R3]', () => {
    const quick = new LeaseStore(store.dir, { timeoutMs: 50 });
    const key = resourceKeys.card('repo1', 'T1-RELEASED-LOCKED');
    const top = store.file(key);
    store.claim(key, { actor: A, now: t0 });
    store.release(key, 0, A);
    const before = readFileSync(releasedOf(key), 'utf8');
    writeFileSync(`${top}.lock`, `pid=${process.pid} at=${t0} nonce=held`, 'utf8');
    assert.throws(() => quick.claim(key, { actor: B, now: iso(10) }), /locked/);
    assert.throws(() => quick.takeover(key, () => ({ reconciled: true, unresolvedOperations: [] }), { actor: B, now: iso(10) }), /locked/);
    unlinkSync(`${top}.lock`);
    assert.deepEqual([existsSync(top), readFileSync(releasedOf(key), 'utf8')], [false, before]);
  });

  it('T0-LEASE-RELEASED-DIR acceptance 4: a release whose move to released/ fails throws, and the live top-level record stays in force [R1] [R4]', () => {
    const key = resourceKeys.card('repo1', 'T1-MOVE-FAILS');
    const top = store.file(key);
    store.claim(key, { actor: A, now: t0, operation: 'ship' });
    const before = readFileSync(top, 'utf8');
    assert.throws(() => failingEio('renameSync', releasedOf(key), () => store.release(key, 0, A)), /EIO/);
    assert.deepEqual([readFileSync(top, 'utf8'), existsSync(releasedOf(key))], [before, false], 'the rename onto the released file fails');
    assert.throws(() => failingEio('rmSync', top, () => store.release(key, 0, A)), /EIO/);
    assert.deepEqual([existsSync(top), existsSync(releasedOf(key))], [true, true], 'the removal of the top-level file fails');
    assert.deepEqual(store.read(key), JSON.parse(before), 'the unreleased top-level record wins');
    assert.deepEqual(store.claim(key, { actor: B, now: iso(10) }), { status: 'held', lease: JSON.parse(before), expired: false });
  });

  it('T0-LEASE-RELEASED-DIR acceptance 5: a released record left at the top level stays there until a section writes its key, and the next claim continues its generation [R5] [R6]', () => {
    const key = resourceKeys.card('repo1', 'T1-OLD-RELEASED');
    const top = store.file(key);
    const old = JSON.stringify({ resourceKey: key, generation: 4, owner: A, acquiredAt: t0, heartbeatAt: t0, expiresAt: iso(1000), released: true });
    writeFileSync(top, old, 'utf8');
    assert.throws(() => store.heartbeat(key, 4, { actor: A, now: iso(10) }), /lease released/);
    assert.deepEqual([readFileSync(top, 'utf8'), existsSync(releasedOf(key))], [old, false]);
    const live = { resourceKey: key, generation: 5, owner: B, operation: 'resume', acquiredAt: iso(10), heartbeatAt: iso(10), expiresAt: iso(10 + DEFAULT_LEASE_TTL_MS), released: false };
    assert.deepEqual(store.claim(key, { actor: B, now: iso(10), operation: 'resume' }), { status: 'acquired', lease: live });
    store.release(key, 5, B);
    assert.equal(existsSync(top), false);
  });

  it('list() returns every parseable lease; resource keys are scoped and case-insensitive', () => {
    const leases = store.list();
    assert.ok(leases.length >= 4);
    assert.ok(leases.every((l) => typeof l.generation === 'number'));
    assert.equal(resourceKeys.card('r', 'T1-Foo'), 'card:r:t1-foo');
    assert.equal(resourceKeys.environment('Prod'), 'env:prod');
    assert.equal(resourceKeys.database('Main'), 'db:main');
    assert.equal(resourceKeys.integration('r', 'Main'), 'integration:r:main');
    assert.equal(resourceKeys.reviewPool('Codex'), 'review-pool:codex');
    assert.equal(resourceKeys.writerCap('host'), 'writers:host');
    assert.match(path.basename(store.file('anything')), /^[a-f0-9]{16}\.json$/);
  });

  it('T0-JOURNAL-READ-ENOENT acceptance 5 - LeaseStore.list refuses a leases directory it cannot list and lists a missing one as empty', () => {
    const base = path.join(dir, 'list-enoent');
    const message = 'EACCES: permission denied, scandir';
    /** The READ_FAILED store error of `named` with the injected message, field by field. */
    const isReadFailed = (named: string) => (err: unknown): boolean => {
      assert.ok(err instanceof StoreError, String(err));
      assert.deepEqual({ code: err.code, file: err.file, message: err.message }, { code: 'READ_FAILED', file: named, message: `READ_FAILED: ${message} (${named})` });
      return true;
    };
    const missing = new LeaseStore(path.join(base, 'missing'));
    assert.equal(existsSync(missing.dir), false);
    assert.deepEqual(missing.list(), []);
    assert.throws(() => failingFs('readdirSync', missing.dir, fsError('EACCES', message), () => missing.list()), isReadFailed(missing.dir), 'missing, listing failing with EACCES');

    const held = new LeaseStore(path.join(base, 'held'));
    const key = resourceKeys.card('repo1', 'T1-LIST-ENOENT');
    held.claim(key, { actor: A, now: t0 });
    assert.deepEqual(held.list().map((l) => [l.resourceKey, l.generation, l.released]), [[key, 0, false]]);
    assert.throws(() => failingFs('readdirSync', held.dir, fsError('EACCES', message), () => held.list()), isReadFailed(held.dir), 'one lease, listing failing with EACCES');

    const plain = path.join(base, 'plain');
    writeFileSync(plain, 'text', 'utf8');
    assert.throws(() => new LeaseStore(plain).list(), (err: unknown) => err instanceof StoreError && err.code === 'READ_FAILED' && err.file === plain && err.message.includes('ENOTDIR'), 'a regular file at the directory path');
  });

  it('T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1: takeoverRecord refuses a live lease before reconciling and an unreconciled one with the takeover text, else returns the successor and the report, and writes no lease [R1] [R2] [R3] [R4] [R6]', () => {
    const key = resourceKeys.card('repo1', 'T0-TAKEOVER-STEP');
    store.claim(key, { actor: A, now: t0, ttlMs: 1000 });
    const stored = store.read(key)!;
    const bytes = readFileSync(store.file(key));
    const seen: unknown[] = [];
    const counting = (report: ReconcileReport) => (old: unknown): ReconcileReport => (seen.push(old), report);
    assert.throws(() => store.takeoverRecord(key, stored, counting({ reconciled: true, unresolvedOperations: [] }), { actor: B, now: iso(500) }), /still held by window-a/);
    assert.equal(seen.length, 0, 'a live lease refuses before reconcile');
    assert.deepEqual(readFileSync(store.file(key)), bytes);
    const refused = (e: unknown): boolean => e instanceof Error && e.message === 'takeover refused: old owner effects not reconciled (op-1)';
    assert.throws(() => store.takeoverRecord(key, stored, counting({ reconciled: false, unresolvedOperations: ['op-1'] }), { actor: B, now: iso(5000) }), refused);
    assert.equal(seen.length, 1);
    assert.deepEqual(readFileSync(store.file(key)), bytes);
    const report: ReconcileReport = { reconciled: true, unresolvedOperations: [], note: 'old ship finished' };
    const options = { actor: B, now: iso(5000), operation: 'resume' };
    const result = store.takeoverRecord(key, stored, counting(report), options);
    assert.deepEqual(result.lease, store.successor(key, stored, options));
    assert.equal(result.report, report);
    assert.equal(seen[1], stored, 'reconcile gets the stored record');
    assert.deepEqual(readFileSync(store.file(key)), bytes);
    const source = readFileSync(path.resolve(import.meta.dirname, '..', '..', 'src', 'coordination', 'lease.ts'), 'utf8');
    assert.equal(source.split('takeover refused').length - 1, 1);
  });
});
