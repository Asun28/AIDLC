/**
 * Card state selection (plan v5 §5 "States and precedence", v4 §5 "State selection").
 *
 * The next state is chosen from evidence in a fixed precedence order; board or chat text
 * never decides. Reconciliation of an issued operation with unknown outcome comes first and
 * admits no new mutation. Card DONE is only a child result: the parent still verifies and
 * delivers the requested goal.
 */
import { checkAdmission } from './deadlines.ts';
import { makeStop } from './stop.ts';
import type { CardState, OperationRecord, StopRecord } from './types.ts';

export interface CardEvidence {
  now: string;
  /** Deadline and grace for admission decisions. */
  deadline: string;
  graceMs?: number;
  /** An issued operation (review, CI rerun, merge, deploy) whose outcome is unknown. */
  unknownOperations: string[];
  /** A known operation is still running (attach or wait). */
  runningOperation?: string;
  /** Terminal reason already recorded (owner takeover, cancellation, global STOP). */
  terminal?: StopRecord;
  /** Validated card, capabilities and owner (worktree attached safely). */
  prepared: boolean;
  /** Merge verified on the intended base (PR MERGED and base contains the commit). */
  mergeVerified: boolean;
  /** All closure predicates hold (metadata, docSync, findings, evidence, cleanup, lessons, followups), or the run is persisted as DONE. */
  closureComplete: boolean;
  /** Fresh substantive review block on the current candidate that still has allowance. */
  reviewBlockPending: boolean;
  /** Review allowance exhausted: a decision recorded as a stop, a block with no decision left (a ship-path reviewer: a second block), or no verdict after the retry. */
  reviewExhausted: boolean;
  /** The detail of a decision recorded as a stop (card T1-EFF-R3-PROGRESS-2): the STOP carries it instead of the generic detail. */
  reviewStop?: string;
  /** Acceptance work incomplete: RED not established, DoD failing, code-caused CI failure or base moved. */
  buildIncomplete: boolean;
  /** Candidate committed, checks green, no active operation, merge incomplete. */
  candidateReady: boolean;
  /** Ownership generation matches the current lease; false means stale dispatch. */
  ownershipCurrent: boolean;
  /** Same-cause repeated failure / effort episode exhausted. */
  repairExhausted?: string;
  /** Capability gaps that prohibit the path (advisory ship that could merge a defect, missing reviewer). */
  capabilityBlocker?: string;
  /** The PR of a stored CI wait bound to the current candidate (card T0-SHIP-CI-WAIT): it turns SHIP into WAIT. */
  ciWait?: number;
}

export interface CardDecision {
  state: CardState;
  reason: string;
  stop?: StopRecord;
  /** True when no new delivery mutation may be admitted (reconciliation or terminal). */
  admitMutations: boolean;
  /** The PR of the CI WAIT decision (card T0-SHIP-CI-WAIT-GUARDS R1); no other decision has it. */
  ciWait?: number;
  /** The operations past their intent with no recorded outcome that the selection read, set by `assess`: a WAIT on them names each. */
  operations?: OperationRecord[];
}

export const CLOSE_REASON = 'merge verified; complete only missing closure steps';
export const REVIEW_EXHAUSTED_REASON = 'review allowance exhausted';
export const REVIEW_FIX_REASON = 'resolve candidate defects or document dispute within remaining review allowance';
export const SHIP_REASON = 'dispatch/resume the existing ship path with preserved base and mode';

export function selectCardState(ev: CardEvidence): CardDecision {
  const admission = checkAdmission(ev.deadline, ev.now, ev.graceMs);

  // 1. Reconcile first: an issued operation whose outcome is unknown blocks everything else.
  if (ev.unknownOperations.length > 0) {
    if (admission.phase === 'expired') {
      return {
        state: 'STOP',
        reason: 'reconciliation grace expired with unresolved operations',
        stop: makeStop('time', 'reconciliation grace expired; outcomes remain UNKNOWN', 'hand off the exact environment and unresolved operation ids to the named owner', {
          unresolvedOperations: ev.unknownOperations,
          at: ev.now,
        }),
        admitMutations: false,
      };
    }
    return { state: 'WAIT', reason: `reconciling unknown operations: ${ev.unknownOperations.join(',')}`, admitMutations: false };
  }

  // 2. Terminal reasons already recorded.
  if (ev.terminal) return { state: 'STOP', reason: ev.terminal.detail, stop: ev.terminal, admitMutations: false };
  if (!ev.ownershipCurrent) {
    return {
      state: 'STOP',
      reason: 'stale ownership generation',
      stop: makeStop('ownership', 'this dispatch carries a stale ownership generation', 'revalidate against the current lease before any further mutation', { at: ev.now }),
      admitMutations: false,
    };
  }
  if (ev.capabilityBlocker) {
    return { state: 'STOP', reason: ev.capabilityBlocker, stop: makeStop('capability', ev.capabilityBlocker, 'configure the missing control or choose a blocking path', { at: ev.now, global: false }), admitMutations: false };
  }

  // 3. DONE: merge verified and closure complete.
  if (ev.mergeVerified && ev.closureComplete) return { state: 'DONE', reason: 'verified prior completion; no new work', admitMutations: false };

  // 4. WAIT: a known operation is running.
  if (ev.runningOperation) return { state: 'WAIT', reason: `attached to running operation ${ev.runningOperation}`, admitMutations: false };

  // 5. CLOSE: merged but closure incomplete (regardless of card status text).
  if (ev.mergeVerified) return { state: 'CLOSE', reason: CLOSE_REASON, admitMutations: true };

  // 6. Admission deadline: stop new planned work.
  if (admission.phase !== 'open') {
    return {
      state: 'STOP',
      reason: 'card admission deadline reached',
      stop: makeStop('time', `admission deadline ${ev.deadline} reached`, ev.ciWait !== undefined
        ? `hand off with PR ${ev.ciWait} and its CI wait; an extension must be explicit and recorded (aidlc goal extend), then \`aidlc card next\` resumes the checks of PR ${ev.ciWait} with no new push`
        : 'hand off with the existing branch/PR and evidence; an extension must be explicit and recorded', { at: ev.now, global: false }),
      admitMutations: false,
    };
  }

  // 7. Exhausted repair / review allowances.
  if (ev.reviewExhausted) {
    return { state: 'STOP', reason: REVIEW_EXHAUSTED_REASON, stop: makeStop('review', ev.reviewStop ?? 'a review block with no decision left (a second block for a ship-path reviewer) or no verdict after the single retry', 'return the PR and retained verdict evidence for human adjudication', { at: ev.now, global: false }), admitMutations: false };
  }
  if (ev.repairExhausted) {
    return { state: 'STOP', reason: ev.repairExhausted, stop: makeStop('card', ev.repairExhausted, 'record cause, evidence and the next needed action; do not attempt again from another session', { at: ev.now, global: false }), admitMutations: false };
  }

  // 8. PREPARE: no validated run context.
  if (!ev.prepared) return { state: 'PREPARE', reason: 'validate card, capabilities and owner; start or attach', admitMutations: true };

  // 9. REVIEW-FIX: fresh substantive block with allowance left.
  if (ev.reviewBlockPending) return { state: 'REVIEW_FIX', reason: REVIEW_FIX_REASON, admitMutations: true };

  // 10. BUILD: acceptance work incomplete.
  if (ev.buildIncomplete) return { state: 'BUILD', reason: 'establish RED, implement/repair and run affected checks', admitMutations: true };

  // 11. SHIP: candidate ready; a CI wait bound to it (card T0-SHIP-CI-WAIT) selects WAIT instead.
  if (ev.candidateReady && ev.ciWait !== undefined) return { state: 'WAIT', reason: `CI wait on PR ${ev.ciWait}: the checks of the current candidate are pending`, admitMutations: false, ciWait: ev.ciWait };
  if (ev.candidateReady) return { state: 'SHIP', reason: SHIP_REASON, admitMutations: true };

  return { state: 'BUILD', reason: 'no ready candidate; continue acceptance work', admitMutations: true };
}
