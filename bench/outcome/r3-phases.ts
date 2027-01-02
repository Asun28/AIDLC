// Says why each formal review of one card run ran: as a first decision, as a repair, as a second pass or for another reason. Reads one parsed CardRun and writes nothing.
import { isDeepStrictEqual } from 'node:util';
import type { CardRun, ReviewInvocation } from '../../src/core/types.ts';

const PHASES = ['first', 'repair', 'after-pass', 'second-pass', 'base-sync', 'repeat', 'ruling', 'undecided'] as const;
export type R3Phase = (typeof PHASES)[number];
export type R3Entry = { phase: R3Phase } & Pick<ReviewInvocation, 'outcome' | 'decision' | 'mergeBlocking' | 'candidateSha' | 'candidateDigest' | 'policyHash' | 'reviewer' | 'effort'>;

/** True when a merge-blocking decision numbered `from` or later exists, null when a block without its number or its flag could be one, false otherwise. */
function blockedFrom(entries: readonly R3Entry[], from: number): boolean | null {
  const late = entries.filter((e) => e.outcome === 'block' && e.mergeBlocking !== false && (e.decision ?? from) >= from);
  return late.some((e) => e.mergeBlocking && e.decision !== undefined) || (late.length > 0 ? null : false);
}

/** One entry for each invocation id, in ledger order. An id with two different records has no certain reading, so it is refused. */
export function r3Phases(run: Pick<CardRun, 'goalId' | 'cardId' | 'review'>) {
  const records = new Map<string, ReviewInvocation>();
  for (const i of run.review.invocations) {
    if (records.has(i.invocationId) && !isDeepStrictEqual(records.get(i.invocationId), i)) throw new Error(`two different records of review invocation ${JSON.stringify(i.invocationId)}`);
    records.set(i.invocationId, i);
  }
  const entries = new Map<string, R3Entry>();
  const passed = new Set<string>();
  const counts = Object.fromEntries(PHASES.map((p) => [p, { pass: 0, block: 0, undecided: 0 }])) as Record<R3Phase, { pass: number; block: number; undecided: number }>;
  // The last pass or block before the record, of any phase: a ruling that settled a block counts as the pass it is stored as.
  let previous: 'pass' | 'block' | undefined;
  for (const [id, { outcome, decision, mergeBlocking, candidateSha, candidateDigest, policyHash, reviewer, effort, ...flags }] of records) {
    const decided = outcome === 'pass' || outcome === 'block' ? outcome : undefined;
    const phase: R3Phase = !decided ? 'undecided' : flags.ruled ? 'ruling' : flags.baseSync ? 'base-sync' : flags.secondPass ? 'second-pass'
      : decided === 'pass' && passed.has(candidateDigest) ? 'repeat' : !previous ? 'first' : previous === 'block' ? 'repair' : 'after-pass';
    entries.set(id, { phase, outcome, decision, mergeBlocking, candidateSha, candidateDigest, policyHash, reviewer, effort });
    counts[phase][decided ?? 'undecided'] += 1;
    if (decided === 'pass') passed.add(candidateDigest);
    previous = decided ?? previous;
  }
  const all = [...entries.values()];
  const first = all.find((e) => e.phase === 'first')?.outcome as 'pass' | 'block' | undefined;
  return { goalId: run.goalId, cardId: run.cardId, first: first ?? null, entries, counts, blockedFrom3: blockedFrom(all, 3), blockedFrom4: blockedFrom(all, 4) };
}
