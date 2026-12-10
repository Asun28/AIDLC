/**
 * Checks and reads of a card run that take every input as an argument: the stop, contract and candidate checks, the findings a
 * review receives, the same-candidate rule and the receipt a block keeps.
 */
import { findingsOfBlock, nonAcceptanceRounds, stoppingDecision, rerunAllowed, snapshotFindings, type BlockSelector, type FindingSnapshot } from '../core/review-policy.ts';
import { changedContractFields } from '../core/contract.ts';
import type { CardRun, BlockedReceipt, Card, FindingStage, ReviewInvocation, ReviewLedger } from '../core/types.ts';
import type { PriorFinding } from '../review/pre-review.ts';

/** A stopped run takes no review: the refusal of both review stages and of their admissions. */
export function refuseStopped(run: CardRun): void {
  if (run.stop || run.state === 'STOP') throw new Error(`card run is stopped (${run.stop?.reason ?? 'STOP'}); no review may run: ${run.stop?.nextAction ?? 'resolve the stop first'}`);
}

/** The run's unresolved findings as the prompt renders them: open ones to verify, disputed ones with the author's note. */
export function priorFindingsFor(run: CardRun, keep: string[] = []): PriorFinding[] {
  // A finding in `keep` is sent even after an R2 pass resolved it, so a re-raise can cite it (card T1-EFF-R3-PROGRESS-2).
  return run.findings
    .filter((f) => !f.resolvedAt || keep.includes(f.id))
    .map((f) => ({
      id: f.id,
      reason: f.reason,
      disposition: f.disposition,
      note: f.disposition === 'disputed' ? f.disputes.at(-1)?.note : undefined,
      notes: f.disputes.map((d) => d.note),
      reraisedReasons: f.reraised.map((r) => r.reason),
      origin: `${f.stage === 'pre' ? `pre-review round ${f.round}${f.perspective ? ` (${f.perspective})` : ''}` : `R3 decision ${f.round}`}${f.advisory ? ', advisory block' : ''}`,
      nonAcceptanceRounds: nonAcceptanceRounds(f),
      ...(f.class ? { class: f.class } : {}),
      ...(f.repro ? { repro: f.repro } : {}),
    }));
}

/** The findings as a reviewer receives them at dispatch: disposition and dispute count of every unresolved finding. */
export function findingsSnapshot(run: CardRun): Record<string, FindingSnapshot> {
  return snapshotFindings(run.findings);
}

/**
 * The committed sha the stage last decided on (a pass or a block, whichever reviewer recorded it); undefined before the stage's
 * first decision, and undefined when that decision was requested no later than an amendment that invalidated review (card
 * T0-AMEND-DELTA), so the next decision is judged as a first one: no delta, no finding marked outside it.
 */
export function lastReviewedSha(run: CardRun, stage: FindingStage): string | undefined {
  const decisions: Array<{ outcome: string; candidateSha?: string; requestedAt: string }> = stage === 'pre' ? run.preReview.rounds : run.review.invocations;
  const last = [...decisions].reverse().find((d) => (d.outcome === 'pass' || d.outcome === 'block') && d.candidateSha);
  if (!last || run.amendments.some((a) => a.invalidated.includes('review') && last.requestedAt <= a.at)) return undefined;
  return last.candidateSha;
}

/** The DoD receipt a block clears, kept for the candidate it was bound to. */
export function keepReceipt(run: CardRun, block: Omit<BlockedReceipt, 'dodReceipt' | 'candidateDigest'>): BlockedReceipt | undefined {
  if (!run.dodReceipt || !run.candidate?.digest) return run.blockedReceipt;
  return { dodReceipt: run.dodReceipt, candidateDigest: run.candidate.digest, ...block };
}

/**
 * Same-candidate rule: a block is answered when every finding it raised or re-raised is disputed, so a
 * new round or decision on the unchanged candidate receives new information. A block that recorded no
 * finding is never answered: the candidate must change.
 */
export function blockAnswered(run: CardRun, block: BlockSelector): { answered: boolean; open: string[] } {
  if (!findingsOfBlock(run.findings, block).length) return { answered: false, open: [] };
  const { allowed, open } = rerunAllowed(run.findings, block);
  return { answered: allowed, open };
}

/** The refusal text for a round or decision on a blocked, unchanged candidate. */
export function sameCandidateRefusal(card: Card, candidateSha: string, blockedBy: string, open: string[]): string {
  const ids = open.length ? open.join(', ') : 'none recorded';
  return `candidate ${candidateSha.slice(0, 12)} was blocked by ${blockedBy} and is unchanged; open finding(s): ${ids}. Repair it and record the attempt with the new candidate sha, or dispute each finding with \`aidlc review dispute ${card.id} <id> --note "<why it does not hold>"\`; the round runs on the unchanged candidate only when every finding of the block is disputed`;
}

/**
 * The `nextAction` of a stop for review (card T1-REVIEW-RULE-GOAL-2, R5): `base`, and after it the ruling guidance exactly
 * when `review` holds a block decision recorded with `stopReview` that no ruling has lifted, the stop `aidlc review rule`
 * acts on. Every site that builds or materializes a stop for review takes its `nextAction` from here.
 */
export function reviewNextAction(cardId: string, review: ReviewLedger, base: string): string {
  if (stoppingDecision(review)?.outcome !== 'block') return base;
  return `${base}. The ruling on each finding is the owner's: only on the owner's instruction in the session, record it with \`aidlc review rule ${cardId} <finding> --reject|--defer --by <who> --reason "<text>"\` (--reject: the finding does not hold; --defer: it holds and is left to follow-up work); a finding left unruled keeps the stop`;
}

/**
 * The contract gate (card T0-CONTRACT-GATE-2 R1): the contract fields, in the order of `CONTRACT_FIELDS`, in which `card`
 * differs from the contract `run` recorded, when the run holds a `contract`, no `mergeVerified` and is not DONE; empty on
 * every other record. It reads the card and that one record and nothing else (no operation, no review in flight, no
 * pending repair), so it does not depend on whether `amendmentRefusal` would admit the owner's amendment.
 */
export function contractChanged(card: Card, run: CardRun): string[] {
  return !run.contract || run.mergeVerified || run.state === 'DONE' ? [] : changedContractFields(run.contract, card);
}

/**
 * The gate on the record locked where `preReview` reserves its round or `formalReview` its decision (card T0-CONTRACT-GATE-2
 * R5): the call holds the card it read, so a change found here is an amendment another caller recorded during the call.
 */
export function refuseAmendedContract(card: Card, locked: CardRun): void {
  const changed = contractChanged(card, locked);
  if (changed.length) throw new Error(`the contract of card ${card.id} was amended after this command read the run (${changed.join(', ')}); run the command again`);
}

/** The refusal of `next`, `recordAttempt`, `preReview` and `formalReview` while the gate applies (card T0-CONTRACT-GATE-2 R6). */
export function contractGate(card: Card, run: CardRun): string | undefined {
  const changed = contractChanged(card, run);
  if (!changed.length) return undefined;
  return `card ${card.id} differs from the contract its run recorded in ${changed.join(', ')}: nothing is recorded, reviewed, shipped or built on it until the owner's amendment is recorded with \`aidlc card amend ${card.id} --by <who> --reason <text>\` or the card text is restored to the recorded contract, which is the way on where the amendment is refused`;
}

/**
 * The pass by ruling recorded for the run's candidate digest (card T1-REVIEW-RULE-SHIP R4), found by its own identity: `ruled`
 * and that digest. It is the candidate's standing decision whatever invocation the ledger holds after it, under any reviewer
 * name, since `formalAdmission` admits no review of a ruled candidate. A candidate with another digest has none.
 */
export function ruledPass(run: CardRun): ReviewInvocation | undefined {
  return [...run.review.invocations].reverse().find((i) => i.ruled && i.candidateDigest === run.candidate?.digest);
}

/**
 * The candidate a review was prepared for (its diff collected, its guards checked) must still be the record's candidate
 * when the round or decision is reserved: a candidate recorded meanwhile refuses the reservation, and the command is
 * run again for the current candidate.
 */
export function refuseReplacedCandidate(current: CardRun, card: Card, stage: 'pre' | 'formal', candidateSha: string, candidateDigest: string): void {
  const sha = current.candidate?.sha;
  const digest = current.candidate?.digest ?? sha;
  if ((sha !== undefined && sha !== candidateSha) || (digest !== undefined && digest !== candidateDigest)) {
    throw new Error(`the candidate changed since the review was prepared (${candidateSha.slice(0, 12)} prepared, ${(sha ?? digest ?? 'none').slice(0, 12)} recorded meanwhile); run \`aidlc review ${stage === 'pre' ? 'pre' : 'r3'} ${card.id}\` again for the current candidate`);
  }
}

/** One round or decision in flight per card, whatever the candidate: a reservation for any candidate refuses a second dispatch. */
export function inFlight(current: CardRun, stage: 'pre' | 'formal'): string | undefined {
  if (stage === 'pre') {
    const pending = current.preReview.rounds.find((r) => r.outcome === 'pending');
    return pending ? `a pre-review round of this card is in flight (candidate ${(pending.candidateSha ?? pending.candidateDigest).slice(0, 12)}, reservation ${pending.reservationId ?? 'unknown'}, requested ${pending.requestedAt}); wait for it, do not dispatch another` : undefined;
  }
  const pending = current.review.invocations.find((i) => i.outcome === 'pending');
  return pending ? `a formal review of this card is in flight (candidate ${(pending.candidateSha ?? pending.candidateDigest).slice(0, 12)}, ${pending.invocationId}, requested ${pending.requestedAt}); wait for it, do not dispatch another` : undefined;
}

/**
 * Whether a review invocation or pre-review round is a decision of the current candidate in the same-candidate rules (card
 * T1-CARD-AMEND): its digest is the candidate's, or its commit is and no amendment of the run invalidated `review`; once one
 * has, a record under an earlier digest of the same commit belongs to an earlier candidate. No record is rewritten.
 */
export function ofCurrentCandidate(run: CardRun, entry: { candidateSha?: string; candidateDigest: string }, candidateSha: string, candidateDigest: string): boolean {
  if (entry.candidateDigest === candidateDigest) return true;
  return (entry.candidateSha ?? entry.candidateDigest) === candidateSha && !run.amendments.some((a) => a.invalidated.includes('review'));
}

/**
 * Text the loop read from outside (a reviewer's reason, a ship or CI output line, a gh field, an intent line) in a narration or a
 * stop detail: each value is a JSON string, so a quote or a line break inside it cannot end it and it never reads as the loop's
 * own words (card T0-NARRATION-QUOTE). The stored records keep the value as it is.
 */
export function quotedList(values: string[], separator = ' | '): string {
  return values.map((v) => JSON.stringify(v)).join(separator);
}
