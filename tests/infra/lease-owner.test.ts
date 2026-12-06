import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as types from '../../src/core/types.ts';
import { FencedError, LeaseStore } from '../../src/coordination/lease.ts';
import { actor, cleanup, iso, tmpDir } from './helpers.ts';

describe('the lease owner and liveness rules of src/core/types.ts (card T0-LEASE-RULES-CORE)', () => {
  test('acceptance 1: sameLeaseOwner compares session and host only [R1]', () => {
    const a = { session: 's1', host: 'h1', pid: 1, processStart: '2026-12-07T00:00:00.000Z' };
    const otherProcess = { session: 's1', host: 'h1', pid: 2, processStart: '2026-12-07T01:00:00.000Z' };
    const rows = [
      types.sameLeaseOwner(a, otherProcess),
      types.sameLeaseOwner(a, { ...a, host: 'h2' }),
      types.sameLeaseOwner(a, { ...a, session: 's2' }),
    ];
    assert.deepEqual(rows, [true, false, false]);
  });

  test('acceptance 2: leaseLive is true for an unreleased lease that expires at or after now [R2]', () => {
    const now = '2026-12-07T00:00:00.000Z';
    const live = (expiresAt: string, released = false, at = now): boolean => types.leaseLive({ expiresAt, released }, at);
    const rows = [
      live(now),
      live('2026-12-07T00:00:00.001Z'),
      live('2026-12-06T23:59:59.999Z'),
      live('2026-12-07T00:00:01.000Z', true),
      live('2026-13-45T99:99:99Z'),
      live('2026-12-07T00:00:01.000Z', false, 'x'),
    ];
    assert.deepEqual(rows, [true, true, false, false, false, false]);
  });

  test('acceptance 3: the lease store accepts and refuses owners as on the base [R3]', () => {
    const dir = tmpDir();
    after(() => cleanup(dir));
    const store = new LeaseStore(path.join(dir, 'leases'));
    const A = actor('window-a');
    const A2 = { ...A, host: 'other-host' };
    const A3 = actor('window-a', 2000);
    const k = 'card:repo:T0-X';
    const T = iso(0);
    store.claim(k, { actor: A, now: T, ttlMs: 1000 });
    assert.equal(store.claim(k, { actor: A2, now: iso(10) }).status, 'held');
    assert.throws(() => store.heartbeat(k, 0, { actor: A2, now: iso(10) }), FencedError);
    assert.throws(() => store.release(k, 0, A2), FencedError);
    assert.throws(() => store.fence(k, 0, A2, iso(10)), (err: unknown) => err instanceof FencedError && /owned by window-a/.test(err.message));
    assert.throws(() => store.successor(k, store.read(k), { actor: A2, now: iso(10) }), /still held by window-a/);
    const before = store.read(k);
    const next = store.successor(k, before, { actor: A2, now: iso(5000) });
    assert.deepEqual({ generation: next.generation, owner: next.owner, stored: store.read(k) }, { generation: 1, owner: A2, stored: before });
    assert.equal(store.claim(k, { actor: A3, now: iso(10), ttlMs: 1000 }).status, 'renewed');
  });
});
