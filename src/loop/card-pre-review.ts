/**
 * The pre-review (R2) stage of a card run: the pre-reviewer whose turn it is and the admission of a round.
 */
import type { CardRun, Card, PreReviewRound } from '../core/types.ts';
import { preReviewFallbackSettings, type PreReviewer } from '../config.ts';
import type { CardHost } from './card-host.ts';
import { blockAnswered, inFlight as inFlightOf, ofCurrentCandidate, refuseStopped, ruledPass, sameCandidateRefusal } from './card-review-common.ts';

/** What the functions of this file read through `deps`: members of `CardHost`. */
export type PreReviewDeps = Pick<CardHost, 'config'>;

/**
 * The pre-reviewer to dispatch for a candidate (card T0-R2-FALLBACK), the R2 twin of `formalReviewerNow`: the primary
 * unless it holds an unexpired quota hold, then the configured fallback unless it holds one too. With both held,
 * `waitUntil` is the earlier hold and `cfg` the reviewer whose hold clears first. With a fallback, a reviewer's hold is its
 * latest round of the card on any candidate, since a quota belongs to the reviewer and a repaired candidate has no round
 * of its own yet; without one it is the latest round of the cycle on the candidate, as before the fallback existed.
 */
export function preReviewerNow(deps: PreReviewDeps, run: CardRun, candidateDigest: string | undefined, now: string): { cfg: PreReviewer; waitUntil?: string } {
  const primary = deps.config.preReview;
  const holdOf = (round: PreReviewRound | undefined): string | undefined => (round?.outcome === 'quota-hold' && round.holdUntil && Date.parse(round.holdUntil) > Date.parse(now) ? round.holdUntil : undefined);
  const recorded = [...run.preReview.rounds].reverse().filter((r) => r.outcome !== 'pending');
  const fallback = primary.fallback;
  if (!fallback) {
    const hold = holdOf(recorded.find((r) => r.cycle === run.review.substantiveBlocks && r.candidateDigest === candidateDigest));
    return hold ? { cfg: primary, waitUntil: hold } : { cfg: primary };
  }
  const primaryHold = holdOf(recorded.find((r) => r.reviewer === primary.reviewer));
  if (!primaryHold) return { cfg: primary };
  // The fallback's own settings and schema defaults, never the primary's (card T0-R2-FALLBACK-2).
  const fallbackCfg = preReviewFallbackSettings(primary)!;
  const fallbackHold = holdOf(recorded.find((r) => r.reviewer === fallback.reviewer));
  if (!fallbackHold) return { cfg: fallbackCfg };
  return Date.parse(fallbackHold) < Date.parse(primaryHold) ? { cfg: fallbackCfg, waitUntil: fallbackHold } : { cfg: primary, waitUntil: primaryHold };
}

/** The R2 guards over one record: stop, an in-flight round, a quota hold, exhausted rounds, the same-candidate rule. Returns the round numbering and the pre-reviewer to run. */
export function preReviewAdmission(deps: PreReviewDeps, current: CardRun, card: Card, candidateSha: string, candidateDigest: string, now: string): { cycle: number; round: number; attemptNo: number; reviewer: PreReviewer } {
  const cfg = deps.config.preReview;
  refuseStopped(current);
  // As for R3 (`formalAdmission`): a candidate that passed by ruling takes no pre-review round, so none can be in flight or block it (card T1-REVIEW-RULE-SHIP).
  if (ruledPass(current)) throw new Error(`candidate ${candidateSha.slice(0, 12)} passed by ruling; no review may run: ship it with \`aidlc card next ${card.id}\``);
  const cycle = current.review.substantiveBlocks; // an R3 block restarts the pre-review cycle; an R3 pass does not
  const forCandidate = current.preReview.rounds.filter((r) => ofCurrentCandidate(current, r, candidateSha, candidateDigest));
  const inFlight = inFlightOf(current, 'pre');
  if (inFlight) throw new Error(inFlight);
  const rounds = current.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome !== 'pending');
  const pendingInCycle = current.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome === 'pending').length;
  const { cfg: reviewer, waitUntil } = preReviewerNow(deps, current, candidateDigest, now);
  if (waitUntil) throw new Error(`pre-reviewer ${reviewer.reviewer} is on a quota hold until ${waitUntil}; do not re-run before it clears`);
  // The rounds cap holds whatever the dispositions: exhausted rounds are decided by the gate (STOP, or the hand-off to R3).
  const blocksSoFar = rounds.filter((r) => r.outcome === 'block').length;
  if (blocksSoFar >= cfg.rounds) throw new Error(`the pre-review rounds of cycle ${cycle} are exhausted (${blocksSoFar}/${cfg.rounds} blocks); run \`aidlc card next ${card.id}\`: the gate stops the card or hands the residual findings to R3, it never dispatches another round`);
  // Same-candidate rule, keyed by the committed sha (`ofCurrentCandidate`): a pass stays valid; a block is re-reviewed unchanged only with every finding disputed.
  const lastDecided = [...forCandidate].reverse().find((r) => r.outcome === 'pass' || r.outcome === 'block');
  if (lastDecided?.outcome === 'pass') throw new Error(`candidate ${candidateSha.slice(0, 12)} already holds a pre-review pass (round ${lastDecided.round} of cycle ${lastDecided.cycle}); run \`aidlc card next ${card.id}\` instead of another round`);
  if (lastDecided?.outcome === 'block') {
    const answered = blockAnswered(current, { stage: 'pre', cycle: lastDecided.cycle, round: lastDecided.round });
    if (!answered.answered) throw new Error(sameCandidateRefusal(card, candidateSha, `pre-review round ${lastDecided.round}`, answered.open));
  }
  return { cycle, round: rounds.filter((r) => r.outcome === 'pass' || r.outcome === 'block').length + pendingInCycle + 1, attemptNo: forCandidate.length + 1, reviewer };
}
