/**
 * The continuation of a stop (card T1-CONTINUE-CORE, spec card-continuation R1 to R5): a recorded act lets a run stopped for review
 * take a stated number of further R3 decisions. Pure: it returns the entry and the ledger, and the caller writes them.
 * A run stopped for ci goes back to BUILD with a counted repair attempt (card T1-CONTINUE-CI, spec R8 and R9), and a run stopped for
 * auth loses its stop with every other field kept (card T0-CONTINUE-AUTH-STOP).
 */
import { afterShipFailure, type ShipFailureStep } from './effort.ts';
import { MAX_NO_VERDICT_RETRIES, MAX_R3_DECISIONS, type CardRun, type Continuation, type ReviewLedger } from './types.ts';

export interface ContinuationAct {
  at: string;
  by: string;
  reason: string;
  /** Further R3 decisions admitted, 1 to 4; 1 when absent. */
  decisions?: number;
}

/** The trimmed `by` and `reason` of a continuation act; throws when `by`, then when `reason`, is blank. */
export function requireActText(act: Pick<ContinuationAct, 'by' | 'reason'>): { by: string; reason: string } {
  const by = act.by.trim();
  const reason = act.reason.trim();
  if (!by) throw new Error('by is blank: name who continues the run');
  if (!reason) throw new Error('reason is blank: say why the run goes on');
  return { by, reason };
}

/** Throws when `decisions` is outside the whole numbers 1 to `MAX_R3_DECISIONS`. */
export function requireDecisionRange(decisions: number): void {
  if (!Number.isInteger(decisions) || decisions < 1 || decisions > MAX_R3_DECISIONS) throw new Error(`decisions ${decisions} is not a whole number from 1 to ${MAX_R3_DECISIONS}`);
}

/**
 * The entry and the ledger of a continuation of a review stop: each invocation with an unlifted `stopReview` gets `stopLifted`, and
 * `admits` is `substantiveDecisions` plus `decisions`. No counter moves. Throws, changing nothing, when a condition does not hold.
 */
export function continueReviewStop(run: Pick<CardRun, 'state' | 'stop' | 'review'>, act: ContinuationAct, commandReviewer: boolean): { continuation: Continuation; review: ReviewLedger } {
  const stop = run.stop;
  if (run.state !== 'STOP' || !stop) throw new Error(`the card run is in ${run.state}, not in STOP: a continuation lifts a stop`);
  if (stop.reason !== 'review') throw new Error(`the stop reason ${stop.reason} is not review: this continuation lifts a stop for review`);
  if (!commandReviewer) throw new Error('the formal reviewer is not a command: it runs inside the ship script, where no admission reads a continuation');
  if (run.review.noVerdictRetriesUsed > MAX_NO_VERDICT_RETRIES) throw new Error('the review stopped on a missing verdict, not on a decision: a continuation admits decisions, not retries');
  const { by, reason } = requireActText(act);
  const decisions = act.decisions ?? 1;
  requireDecisionRange(decisions);
  const lifted = { at: act.at, by };
  return {
    continuation: { at: act.at, by, reason, stop: { reason: stop.reason, detail: stop.detail, at: stop.at }, decisions, admits: run.review.substantiveDecisions + decisions },
    review: { ...run.review, invocations: run.review.invocations.map((i) => (i.stopReview && !i.stopLifted ? { ...i, stopLifted: lifted } : i)) },
  };
}

/** A continuation of a ci stop takes no `decisions`: refused by the act that lifts the stop and by the rerun that completes its re-admission. */
export function refuseCiDecisions(act: Pick<ContinuationAct, 'decisions'>): void {
  if (act.decisions !== undefined) throw new Error(`decisions ${act.decisions} is given: a continuation of a ci stop admits a repair attempt, not R3 decisions`);
}

/**
 * The entry and the effort step of a continuation of a ci stop: what a CI failure of class `code-defect` does to the run
 * (`afterShipFailure`), with the cause `continuation by <by>: <reason>`. Throws, changing nothing, when a condition does not hold,
 * and when the ladder admits no repair attempt: the act makes no stop.
 */
export function continueCiStop(run: Pick<CardRun, 'state' | 'stop' | 'effort'>, act: ContinuationAct, limitsPermit: boolean): { continuation: Continuation; step: ShipFailureStep } {
  const stop = run.stop;
  if (run.state !== 'STOP' || !stop) throw new Error(`the card run is in ${run.state}, not in STOP: a continuation lifts a stop`);
  if (stop.reason !== 'ci') throw new Error(`the stop reason ${stop.reason} is not ci: this continuation lifts a stop for ci`);
  refuseCiDecisions(act);
  const { by, reason } = requireActText(act);
  if (!run.effort) throw new Error('the card run has no effort episode: a continuation of a ci stop counts the failure on the effort ladder');
  const step = afterShipFailure(run.effort, `continuation by ${by}: ${reason}`, { harderProblem: true, limitsPermit });
  if (step.action.action === 'stop') throw new Error(`the effort ladder admits no repair attempt: ${step.action.reason}: ${step.action.detail}`);
  return { continuation: { at: act.at, by, reason, stop: { reason: stop.reason, detail: stop.detail, at: stop.at } }, step };
}

/** A continuation of an auth stop takes no `decisions`: refused by the act that lifts the stop and by the rerun that completes its re-admission. */
export function refuseAuthDecisions(act: Pick<ContinuationAct, 'decisions'>): void {
  if (act.decisions !== undefined) throw new Error(`decisions ${act.decisions} is given: a continuation of an auth stop lifts the stop, not R3 decisions`);
}

/**
 * The entry of a continuation of an auth stop (card T0-CONTINUE-AUTH-STOP): the owner's act after `gh auth login` for the
 * configured account. No `decisions` or `admits`; no counter, receipt, finding, candidate, effort episode or deadline moves, so the
 * next `card next` selects the run's state from its evidence. Throws, changing nothing, when a condition does not hold.
 */
export function continueAuthStop(run: Pick<CardRun, 'state' | 'stop'>, act: ContinuationAct): Continuation {
  const stop = run.stop;
  if (run.state !== 'STOP' || !stop) throw new Error(`the card run is in ${run.state}, not in STOP: a continuation lifts a stop`);
  if (stop.reason !== 'auth') throw new Error(`the stop reason ${stop.reason} is not auth: this continuation lifts a stop for auth`);
  refuseAuthDecisions(act);
  const { by, reason } = requireActText(act);
  return { at: act.at, by, reason, stop: { reason: stop.reason, detail: stop.detail, at: stop.at } };
}

/** The decision count the last continuation of a review stop admits; undefined when no continuation lifted a review stop. */
export function admittedDecisions(continuations: Continuation[]): number | undefined {
  return continuations.filter((c) => c.stop.reason === 'review').at(-1)?.admits;
}
