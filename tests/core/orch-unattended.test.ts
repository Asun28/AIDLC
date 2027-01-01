import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as orch from '../../src/core/orch.ts';
import { OrchClaim, type Goal, type OrchDirective } from '../../src/core/types.ts';
import { iso, makeGoal } from '../infra/helpers.ts';

// T0-ORCH-UNATTENDED (issue 1762): the rows of the card. Ages are in minutes before NOW.
const NOW = '2027-01-01T12:00:00.000Z';
const ago = (minutes: number) => iso(-minutes * 60_000, NOW);
const BAD = { unreadable: 'MALFORMED_JSON' };
const lease = (expires: number, heartbeat = 90, released = false) => ({ released, expiresAt: ago(expires), heartbeatAt: ago(heartbeat) });
const LEASE = { live: lease(-9), expired: lease(1), renewed: lease(49, 59), released: lease(-9, 60.5, true), unreadable: BAD, none: undefined };
const claim = (item: string, generation: number, goals: object, cards = Object.keys(goals), extra = {}) => OrchClaim.parse({ item, cards, session: 'S-old', at: ago(300), generation, goals, ...extra });
const MINE = claim('T1-A', 3, { 'T1-A': 'g-1' });
/** `cards` holds the lease of each card of g-1 and the age of its run, `goal` the age of the goal record and `own` the goal lease. */
interface Row { cards?: [keyof typeof LEASE, (number | 'unreadable')?][]; goal?: number | 'unreadable'; own?: keyof typeof LEASE; change?: Partial<Goal>; claims?: OrchClaim[] }
const rows: [name: string, row: Row, want?: Partial<NonNullable<OrchDirective['unattended']>[number]>][] = [
  ['U1 expired lease, 61 minutes, live claim', { cards: [['expired', 90]], claims: [MINE] }, { claim: { item: 'T1-A', generation: 3 } }],
  ['U2 59 minutes', { cards: [['expired', 90]], goal: 59 }],
  ['U3 60 minutes', { cards: [['expired', 90]], goal: 60 }],
  ['U4 one live and one expired lease, 10 days', { cards: [['live'], ['expired']], goal: 14400 }],
  ['U5 released lease, and an ended and an unbound claim', { cards: [['released']], claims: [{ ...MINE, ended: { at: ago(200), by: 'S-old', cause: 'release' } }, claim('T1-A', 4, {}, ['T1-A'], { at: ago(1) })] }, { updatedAt: ago(60.5) }],
  ['U6 a goal without a card', { cards: [] }, { cards: [] }],
  ['U7 a run updated 59 minutes ago', { cards: [['expired', 90], ['expired', 59], ['expired', 90]] }],
  ['U8 unreadable lease', { cards: [['unreadable', 62]] }, { unreadable: [{ card: 'T1-A', record: 'lease' }] }],
  ['U9 unreadable run', { cards: [['expired', 'unreadable']] }, { unreadable: [{ card: 'T1-A', record: 'run' }] }],
  ['U10 one unreadable and one live lease', { cards: [['unreadable'], ['live']] }],
  ['U11 a terminal goal', { cards: [['expired']], change: { terminal: true } }],
  ['U11 a goal in state DONE that is not marked terminal', { cards: [['expired']], change: { state: 'DONE' } }],
  ['an id with a space gets no command', { cards: [], change: { id: 'g bad' } }, { goal: 'g bad', show: null }],
  ['an id with a shell character gets no command', { cards: [], change: { id: 'g;x' } }, { goal: 'g;x', show: null }],
  ['an id that reads as an option gets no command', { cards: [], change: { id: '--json' } }, { goal: '--json', show: null }],
  ['a goal record that cannot be read any more', { goal: 'unreadable' }],
  ['U12 a card claimed again', { cards: [['expired']], claims: [MINE, claim('group:T1-A+T1-B', 1, { 'T1-A': 'g-1', 'T1-B': 'g-2' }), claim('T1-A', 4, { 'T1-A': 'g-1' })] }, { claim: { item: 'T1-A', generation: 4 } }],
  ['U13 a live goal lease, as after a takeover', { cards: [['expired']], own: 'live' }],
  ['U14 unreadable goal lease, last update by a run', { cards: [['none', 61.5]], goal: 90, own: 'unreadable' }, { updatedAt: ago(61.5), unreadable: [{ card: null, record: 'lease' }] }],
  ['U15 a card lease renewed 59 minutes ago', { cards: [['expired'], ['renewed']] }],
  ['U16 a goal lease taken over 59 minutes ago', { cards: [['expired']], own: 'renewed' }],
];
for (const [name, { cards: states = [], goal = 61, own = 'expired', change = {}, claims = [] }, want] of rows) {
  test(`unattended ${name}`, () => {
    const cards = states.map((_, i) => `T1-${'ABC'[i]}`);
    const runs = new Map(states.map(([, age], i) => [cards[i]!, age === 'unreadable' ? BAD : age === undefined ? undefined : { updatedAt: ago(age) }]));
    const leases = [{ label: 'goal', lease: LEASE[own] }, ...states.map(([state], i) => ({ label: cards[i]!, lease: LEASE[state] }))];
    assert.ok(orch.unattendedGoal, 'src/core/orch.ts exports unattendedGoal');
    const entry = orch.unattendedGoal({ goal: goal === 'unreadable' ? BAD : makeGoal('g-1', { cards, updatedAt: ago(goal), ...change }), runs, leases }, orch.liveClaims({ claims }, NOW, 1_800_000, { 'g-1': 'open', 'g-2': 'open' }), NOW);
    assert.deepEqual(entry, want && { goal: 'g-1', cards, claim: null, updatedAt: ago(61), unreadable: [], show: 'aidlc goal status g-1', ...want });
  });
}
