/**
 * Status rows (card T0-STATUS-ROWS): what the records `readWatch` read for one goal show, one row per card. The state is the
 * one the last command stored, never a new selection; an actor is named only where a live lease shows one.
 */
import type { CardState, Lease } from '../core/types.ts';
import type { WatchSnapshot } from './board.ts';

export type LeaseStatus = 'absent' | 'unreadable' | 'released' | 'live' | 'expired';
export type NextActor = 'session' | 'none' | 'unknown';
export interface StatusRow {
  goal: string;
  card: string | null;
  recordedState: CardState | 'todo' | null;
  stop: string | null;
  leaseStatus: LeaseStatus;
  holder: string | null;
  expiresAt: string | null;
  nextActor: NextActor;
  ageSeconds: number | null;
  error: string | null;
}

const WORKING: ReadonlySet<string> = new Set(['PREPARE', 'BUILD', 'SHIP', 'REVIEW_FIX', 'CLOSE']);

function leaseOf(l: Lease | { unreadable: string } | undefined, nowMs: number): Pick<StatusRow, 'leaseStatus' | 'holder' | 'expiresAt'> {
  if (!l) return { leaseStatus: 'absent', holder: null, expiresAt: null };
  if ('unreadable' in l) return { leaseStatus: 'unreadable', holder: null, expiresAt: null };
  const leaseStatus = l.released ? 'released' : Date.parse(l.expiresAt) >= nowMs ? 'live' : 'expired';
  return { leaseStatus, holder: l.owner.session, expiresAt: l.expiresAt };
}

/** One row per card of the goal in the order of `goal.cards`; reads nothing but its two arguments and writes nothing. */
export function statusRows(s: WatchSnapshot, now: string): StatusRow[] {
  const blank = { goal: s.goalId, card: null, recordedState: null, stop: null, leaseStatus: 'absent', holder: null, expiresAt: null, nextActor: 'unknown', ageSeconds: null } as const;
  if ('unreadable' in s.goal) return [{ ...blank, error: s.goal.unreadable }];
  if (!s.goal.cards.length) return [{ ...blank, error: null }];
  const nowMs = Date.parse(now);
  return s.goal.cards.map((card): StatusRow => {
    const got = s.runs.get(card);
    const unreadable = got && 'unreadable' in got ? got.unreadable : null;
    const run = got && !('unreadable' in got) ? got : undefined;
    const recordedState = unreadable ? null : (run?.state ?? 'todo');
    const lease = leaseOf(s.leases.find((l) => l.label === card)?.lease, nowMs);
    const nextActor = recordedState === 'DONE' ? 'none' : recordedState && WORKING.has(recordedState) && lease.leaseStatus === 'live' ? 'session' : 'unknown';
    const elapsed = run ? nowMs - Date.parse(run.updatedAt) : NaN;
    const ageSeconds = Number.isNaN(elapsed) || elapsed < 0 ? null : Math.floor(elapsed / 1000);
    return { goal: s.goalId, card, recordedState, stop: run?.stop?.reason ?? null, ...lease, nextActor, ageSeconds, error: unreadable };
  });
}
