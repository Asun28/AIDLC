import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { statusRows } from '../../src/state/status.ts';
import type { WatchSnapshot } from '../../src/state/board.ts';
import { makeStop } from '../../src/core/stop.ts';
import { Lease, type CardRun, type CardState } from '../../src/core/types.ts';
import { iso, makeCardRun, makeGoal } from './helpers.ts';

const now = '2026-09-11T12:00:00.000Z';
const lease = (session: string, expiresAt: string, released = false): Lease =>
  Lease.parse({ resourceKey: `card:${session}`, generation: 1, owner: { session, pid: 1, processStart: now, host: 'h1' }, acquiredAt: now, heartbeatAt: now, expiresAt, released });
type Got<T> = T | { unreadable: string } | undefined;

/** A snapshot as `readWatch` returns it for one goal whose cards are the keys of `runs`, in that order. */
function snapshot(runs: Record<string, Got<CardRun>>, leases: Record<string, Got<Lease>> = {}): WatchSnapshot {
  const cards = Object.keys(runs);
  return {
    goalId: 'goal-status',
    goal: makeGoal('goal-status', { cards }),
    runs: new Map(cards.map((id) => [id, runs[id]])),
    leases: ['goal', ...cards].map((label) => ({ label, lease: leases[label] })),
    registry: new Set(cards),
  };
}
const run = (cardId: string, over: Partial<CardRun> = {}): CardRun => makeCardRun('goal-status', cardId, over);
const only = (s: WatchSnapshot) => {
  const rows = statusRows(s, now);
  assert.equal(rows.length, 1);
  return rows[0]!;
};
const emptyRow = { goal: 'goal-status', card: null, recordedState: null, stop: null, leaseStatus: 'absent', holder: null, expiresAt: null, nextActor: 'unknown', ageSeconds: null };

describe('statusRows: one row per card of a goal from the records readWatch read (T0-STATUS-ROWS)', () => {
  describe('rows and recorded state [R1] [R2]', () => {
    it('gives two rows in the order of goal.cards for a goal with two cards', () => {
      const rows = statusRows(snapshot({ 'T1-B': run('T1-B'), 'T1-A': undefined }), now);
      assert.deepEqual(rows.map((r) => [r.goal, r.card]), [['goal-status', 'T1-B'], ['goal-status', 'T1-A']]);
    });
    it('gives one row with card null for a goal that lists no card', () => {
      assert.deepEqual(statusRows(snapshot({}), now), [{ ...emptyRow, error: null }]);
    });
    it('gives one row with the store error code for a goal record that cannot be read', () => {
      const s: WatchSnapshot = { goalId: 'goal-status', goal: { unreadable: 'MALFORMED_JSON' }, runs: new Map(), leases: [{ label: 'goal', lease: undefined }], registry: undefined };
      assert.deepEqual(statusRows(s, now), [{ ...emptyRow, error: 'MALFORMED_JSON' }]);
    });
    it('records todo for a card with no run', () => {
      const row = only(snapshot({ 'T1-A': undefined }));
      assert.equal(row.recordedState, 'todo');
      assert.equal(row.error, null);
    });
    it('records null and the store error code for a run that cannot be read', () => {
      const row = only(snapshot({ 'T1-A': { unreadable: 'READ_FAILED' } }));
      assert.deepEqual([row.recordedState, row.error], [null, 'READ_FAILED']);
    });
    it('holds the stored state and the reason of the stop record of a stopped run', () => {
      const row = only(snapshot({ 'T1-A': run('T1-A', { state: 'STOP', stop: makeStop('review', 'second block', 'ask a human', { at: iso() }) }) }));
      assert.deepEqual([row.recordedState, row.stop, row.error], ['STOP', 'review', null]);
    });
  });

  describe('lease status [R3]', () => {
    const leased = (l: Got<Lease>) => {
      const row = only(snapshot({ 'T1-A': run('T1-A') }, { 'T1-A': l }));
      return [row.leaseStatus, row.holder, row.expiresAt];
    };
    it('is absent with no holder for a card without a lease record', () => {
      assert.deepEqual(leased(undefined), ['absent', null, null]);
    });
    it('is unreadable with no holder for a lease record that cannot be read', () => {
      assert.deepEqual(leased({ unreadable: 'READ_FAILED' }), ['unreadable', null, null]);
    });
    it('is released for a released record, whatever its expiry', () => {
      assert.deepEqual(leased(lease('win-R', '2026-09-11T13:00:00.000Z', true)), ['released', 'win-R', '2026-09-11T13:00:00.000Z']);
    });
    it('is released, not expired, for a released record whose expiry has passed', () => {
      assert.deepEqual(leased(lease('win-R', '2026-09-11T11:00:00.000Z', true)), ['released', 'win-R', '2026-09-11T11:00:00.000Z']);
    });
    it('is live for a record that expires at now', () => {
      assert.deepEqual(leased(lease('win-L', now)), ['live', 'win-L', now]);
    });
    it('is expired for a record that expired one millisecond before now', () => {
      assert.deepEqual(leased(lease('win-E', '2026-09-11T11:59:59.999Z')), ['expired', 'win-E', '2026-09-11T11:59:59.999Z']);
    });
  });

  describe('next actor [R4]', () => {
    const leases: Record<string, Got<Lease>> = {
      live: lease('win-L', '2026-09-11T12:10:00.000Z'),
      expired: lease('win-E', '2026-09-11T11:59:59.999Z'),
      released: lease('win-R', '2026-09-11T12:10:00.000Z', true),
      absent: undefined,
    };
    const an = (kind: string) => (/^[aeiou]/.test(kind) ? `an ${kind}` : `a ${kind}`);
    const actor = (state: CardState | 'todo', kind: string) =>
      only(snapshot({ 'T1-A': state === 'todo' ? undefined : run('T1-A', { state }) }, { 'T1-A': leases[kind] })).nextActor;
    for (const kind of Object.keys(leases)) {
      it(`STOP with ${an(kind)} lease names no actor`, () => assert.equal(actor('STOP', kind), 'unknown'));
    }
    for (const state of ['PREPARE', 'BUILD', 'SHIP', 'REVIEW_FIX', 'CLOSE'] as const) {
      it(`${state} with a live lease names the session`, () => assert.equal(actor(state, 'live'), 'session'));
      for (const kind of ['expired', 'released', 'absent']) {
        it(`${state} with ${an(kind)} lease names no actor`, () => assert.equal(actor(state, kind), 'unknown'));
      }
    }
    it('DONE names none', () => assert.equal(actor('DONE', 'absent'), 'none'));
    it('WAIT with a live lease names no actor', () => assert.equal(actor('WAIT', 'live'), 'unknown'));
    it('a card with no run (todo) names no actor', () => assert.equal(actor('todo', 'live'), 'unknown'));
  });

  describe('age of the last saved update [R5]', () => {
    const age = (updatedAt: string | undefined) =>
      only(snapshot({ 'T1-A': updatedAt === undefined ? undefined : { ...run('T1-A'), updatedAt } })).ageSeconds;
    it('counts whole seconds: 90,500 ms before now gives 90', () => assert.equal(age('2026-09-11T11:58:29.500Z'), 90));
    it('gives 0 for an update at now', () => assert.equal(age(now), 0));
    it('gives null for an update later than now', () => assert.equal(age('2026-09-11T12:00:00.001Z'), null));
    it('gives null for an updatedAt that is no time', () => assert.equal(age('not a time'), null));
    it('gives null for a card with no run', () => assert.equal(age(undefined), null));
  });

  describe('reads only its arguments [R6]', () => {
    it('leaves the snapshot deep-equal to a copy made before the call', () => {
      const s = snapshot(
        { 'T1-A': run('T1-A', { state: 'STOP', stop: makeStop('review', 'd', 'n', { at: iso() }) }), 'T1-B': { unreadable: 'READ_FAILED' }, 'T1-C': undefined },
        { goal: lease('win-G', now), 'T1-A': lease('win-L', now), 'T1-B': { unreadable: 'READ_FAILED' } },
      );
      const before = structuredClone(s);
      statusRows(s, now);
      assert.deepEqual(s, before);
    });
  });
});
