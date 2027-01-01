/**
 * The formal review (R3) gate of a card run: the reviewer whose turn it is, its review pool, the admission of a decision
 * and the gate before SHIP.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { REVIEW_FIX_REASON } from '../core/card-machine.ts';
import { bindVerdict, findingsOfCandidate, parseVerdict, r3Stem } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import { admittedDecisions } from '../core/continuation.ts';
import { type CardRun, MAX_NO_VERDICT_RETRIES, MAX_R3_DECISIONS, MAX_SUBSTANTIVE_REVIEW_DECISIONS, type Card, type Goal, type ReviewInvocation, type Verdict } from '../core/types.ts';
import { REPRO_REQUEST } from '../review/repro.ts';
import { canonicalPath, publishCanonical, readCompleteEnvelope, readJsonDoc } from '../review/formal-artifacts.ts';
import type { FormalReviewConfig } from '../config.ts';
import type { CardDirective, CardHost } from './card-host.ts';
import { type ReviewCommonDeps, blockAnswered, classRepairNote, formalAllowance, inFlight as inFlightOf, invocationBlocking, keepReceipt, lastFormalInvocation, ofCurrentCandidate, preReviewEligibility, refuseStopped, reviewCheckout, reviewNextAction, ruledPass, sameCandidateRefusal, secondPassDue } from './card-review-common.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type FormalGateDeps = Pick<CardHost, 'config' | 'queue' | 'clock' | 'journal' | 'save' | 'storedReason' | 'waitOn'> & ReviewCommonDeps;

/** One formal reviewer's settings: the primary `formalReview`, its `fallback` or its `baseSync` reviewer. */
export type FormalReviewer = Omit<FormalReviewConfig, 'fallback' | 'baseSync'>;

/** The allowance a stop detail or a refusal names: the continuation's admitted count, the one for repairs, or the two decisions. */
function allowanceName(run: CardRun, allowance: number, noun: string): string {
  if (admittedDecisions(run.continuations) !== undefined) return `the continuation's admitted count of ${allowance} decisions`;
  return allowance === MAX_R3_DECISIONS ? `the ${MAX_R3_DECISIONS}-decision ${noun} for repairs` : `the two-decision ${noun}`;
}

/**
 * R3 gate inside SHIP when the formal reviewer is a configured command. The ledger rules apply (decisions up to
 * `formalAllowance`, one no-verdict retry); a block was already handed to
 * REVIEW_FIX by `formalReview`; a quota hold dispatches the fallback when one is configured and not held, else parks the card
 * until the earlier hold clears.
 */
export function formalReviewGate(deps: FormalGateDeps, goal: Goal, card: Card, run: CardRun): { run: CardRun; directive: CardDirective } | undefined {
  const primary = deps.config.formalReview;
  if (!primary.command.length) return undefined;
  const now = deps.clock();
  const digest = run.candidate?.digest;
  // A pass by ruling admits the ship of its candidate with no review and no second pass (card T1-REVIEW-RULE-SHIP R4).
  const ruled = ruledPass(run);
  if (ruled) {
    publishRuled(deps, card, run, ruled);
    return undefined;
  }
  // A decision by either configured reviewer decides the candidate; the reviewer that runs next is resolved below.
  const last = lastFormalInvocation(deps, run.review.invocations, digest);
  if (last?.outcome === 'pass') {
    // The ship paths read the canonical document: a publication that did not land at commit time is repaired here.
    repairCanonical(deps, goal, card, run, last);
    if (!secondPassDue(deps, run)) return undefined;
  }
  let disputedNote = '';
  if (last?.outcome === 'block') {
    // Only a merge-blocking block is pending; advisory findings are retained and never become a silent merge bar, and the
    // advisory decision's canonical document (a pass with every finding under advisory) is repaired like a pass.
    if (!invocationBlocking(deps, run, card, last)) {
      repairCanonical(deps, goal, card, run, last);
      return undefined;
    }
    const answered = run.candidate?.sha ? blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }) : { answered: false, open: [] };
    if (!answered.answered) {
      deps.storedReason(REVIEW_FIX_REASON);
      const next = deps.save({ ...run, state: 'REVIEW_FIX', dodReceipt: undefined, blockedReceipt: keepReceipt(run, { stage: 'formal', candidateSha: run.candidate?.sha }) });
      const ids = answered.open.length ? ` Open finding(s): ${answered.open.join(', ')}; dispute one with \`aidlc review dispute ${card.id} <id> --note "<why>"\`, and the next decision runs on the unchanged candidate once every finding of the block is disputed.` : '';
      return { run: next, directive: { kind: 'review-fix', cardId: card.id, reasons: run.review.lastVerdict?.reasons ?? [], remainingDecisions: Math.max(0, formalAllowance(deps, run, card) - run.review.substantiveDecisions), narration: `Formal review block still pending on candidate ${digest ?? 'unknown'}: fix within scope or revert, rebuild, and record the attempt with the new candidate sha.${ids}${classRepairNote(run)} ${REPRO_REQUEST}` } };
    }
    disputedNote = ` Every finding of the last decision on this candidate is disputed; the next decision runs on the unchanged candidate with the author's notes.`;
  }
  const { cfg, waitUntil: held } = formalReviewerNow(deps, run, digest, now);
  // The reviewer's pool can keep a later reset than its own hold (issue 54): the wait names the hold the pool keeps.
  const waitUntil = held && deps.queue.heldUntil(formalPool(deps, goal, cfg), held, now);
  if (waitUntil) {
    const pollSeconds = Math.max(60, Math.ceil((Date.parse(waitUntil) - Date.parse(now)) / 1000));
    // The held reviewer is the one resolved above: a due base-sync decision waits on the base-sync reviewer alone.
    const held = cfg === primary.baseSync
      ? `Base-sync reviewer ${cfg.reviewer} reported a quota/rate limit`
      : primary.fallback
        ? `Formal reviewers ${primary.reviewer} and fallback ${primary.fallback.reviewer} both reported a quota/rate limit`
        : `Formal reviewer ${cfg.reviewer} reported a quota/rate limit`;
    return deps.waitOn(run, card, 'review-quota', pollSeconds, `${held}; holding until ${waitUntil} (not a decision). Then run \`aidlc card next ${card.id}\`.`);
  }
  // R3 policy: a further required review beyond the allowance is STOP/review, except the one base-sync decision a
  // base-sync candidate gets from `formalReview.baseSync` (T0-BASE-SYNC-REVIEW). The allowance is two decisions, or up to
  // MAX_R3_DECISIONS while the last decision was a merge-blocking block (card T1-EFF-R3-PROGRESS).
  const baseSyncDecision = baseSyncDue(deps, run);
  const allowance = formalAllowance(deps, run, card);
  if (run.review.substantiveDecisions >= allowance && !baseSyncDecision) {
    const stop = makeStop('review', `a further required review of candidate ${digest ?? 'unknown'} exceeds ${allowanceName(run, allowance, 'allowance')} (${run.review.substantiveDecisions} used)`, reviewNextAction(card.id, run.review, 'return the retained verdict evidence for human adjudication; no counter reset'), { at: now, global: false });
    const stopped = deps.save({ ...run, state: 'STOP', stop });
    return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
  }
  const decision = run.review.substantiveDecisions + 1;
  const retry = last?.outcome === 'no-verdict' ? ' (retry: the previous run produced no verdict)' : '';
  const next = deps.save({ ...run, state: 'SHIP' });
  if (secondPassDue(deps, run)) {
    return { run: next, directive: { kind: 'review', cardId: card.id, reviewer: cfg.reviewer, decision, maxDecisions: allowance, narration: `Second R3 pass (${cfg.reviewer}) before the ship: this candidate passed, and one more R3 runs on it with rules matched to its diff${retry}: run \`aidlc review r3 ${card.id}\`. A pass hands the candidate to the ship and spends no decision; a merge-blocking block returns it to REVIEW_FIX.` } };
  }
  if (baseSyncDecision) {
    return { run: next, directive: { kind: 'review', cardId: card.id, reviewer: cfg.reviewer, decision, maxDecisions: decision, narration: `Base-sync decision (R3, ${cfg.reviewer}) before the ship: both decisions are used and this candidate merges a moved base, so it gets one more decision of its own${retry}: run \`aidlc review r3 ${card.id}\`. A pass hands the candidate to the ship; a block stops the card for review.` } };
  }
  return { run: next, directive: { kind: 'review', cardId: card.id, reviewer: cfg.reviewer, decision, maxDecisions: allowance, narration: `Formal review (R3, ${cfg.reviewer}) before the ship, decision ${decision}/${allowance}${retry}: run \`aidlc review r3 ${card.id}\`. A pass hands the candidate to the ship; a merge-blocking block returns it to REVIEW_FIX and the repaired candidate restarts the pre-review cycle.${disputedNote}` } };
}

/**
 * The review pool a formal reviewer queues in. The base-sync reviewer always queues in its own pool, `<pool>/<reviewer>`,
 * since its quota is its own. The primary and the fallback queue in the goal's pool, or with a fallback configured in one
 * pool each (`<pool>/<reviewer>`), since a quota hold resets the whole pool it lands in and the two reviewers hold
 * separate quotas. The ship's own admission stays in the goal's pool either way.
 */
export function formalPool(deps: FormalGateDeps, goal: Goal, cfg: FormalReviewer): string {
  // The base-sync reviewer always queues in its own pool (its quota is its own); the primary moves only with a fallback,
  // so a base-sync reviewer alone leaves the primary, its pool limits and its holds where they were (T0-BASE-SYNC-REVIEW).
  return deps.config.formalReview.fallback !== undefined || cfg === deps.config.formalReview.baseSync ? `${goal.reviewPool}/${cfg.reviewer}` : goal.reviewPool;
}

/**
 * A base-sync decision is due on the run's candidate (T0-BASE-SYNC-REVIEW): `formalReview.baseSync` is configured, the
 * candidate is a base-sync candidate, both decisions are used, and no decision was taken on it yet. A base that moved makes
 * a new solution, and it is reviewed rather than carried; any other candidate past the allowance still stops for review.
 */
function baseSyncDue(deps: FormalGateDeps, run: CardRun): boolean {
  const candidate = run.candidate;
  if (!deps.config.formalReview.baseSync || !candidate?.baseSync) return false;
  if (run.review.substantiveDecisions < MAX_SUBSTANTIVE_REVIEW_DECISIONS) return false;
  return !run.review.invocations.some((i) => i.candidateDigest === candidate.digest && (i.outcome === 'pass' || i.outcome === 'block'));
}

/**
 * The canonical document of a pass by ruling (card T1-REVIEW-RULE-SHIP R5), written by the gate before the ship: a pass for the
 * candidate sha with one `advisory` entry per ruled finding of that candidate (decision, `by`, reason).
 */
function publishRuled(deps: FormalGateDeps, card: Card, run: CardRun, pass: ReviewInvocation): void {
  const sha = pass.candidateSha ?? run.candidate?.sha;
  const entries = (sha ? findingsOfCandidate(run.findings, 'formal', sha) : []).flatMap((f) => (f.ruling ? [`${f.id} ruled ${f.ruling.decision}${f.ruling.issue ? ` (issue ${f.ruling.issue})` : ''} by ${f.ruling.by}: ${f.ruling.reason}; the finding: ${f.reason}`] : []));
  publishCanonical(card, path.join(reviewCheckout(deps, run), '.review'), { verdict: 'block', reasons: entries, sha, branch: card.id, run_status: 'success' }, true, pass.invocationId, undefined, pass.reviewer);
}

/**
 * The settings of the formal reviewer an invocation names, looked up by the name it records: the base-sync reviewer under
 * its own name, else the configured fallback under its own name, else the primary.
 */
export function formalReviewerFor(deps: FormalGateDeps, name: string | undefined): FormalReviewer {
  const primary = deps.config.formalReview;
  if (primary.baseSync && name === primary.baseSync.reviewer) return primary.baseSync;
  return primary.fallback && name === primary.fallback.reviewer ? primary.fallback : primary;
}

/**
 * The formal reviewer to dispatch for a candidate: the primary unless it holds an unexpired quota hold, then the
 * configured fallback unless it holds one too. With every configured reviewer held, `waitUntil` is the earlier hold and
 * `cfg` the reviewer whose hold clears first. With a fallback, a reviewer's hold is its latest invocation of the card on
 * any candidate, since a quota belongs to the reviewer and a repaired candidate has no invocation of its own yet;
 * without one it is the primary's latest invocation on the candidate, as before the fallback existed.
 */
export function formalReviewerNow(deps: FormalGateDeps, run: CardRun, candidateDigest: string | undefined, now: string): { cfg: FormalReviewer; waitUntil?: string } {
  const primary = deps.config.formalReview;
  // A due base-sync decision goes to the base-sync reviewer alone; its hold is its latest invocation on the card.
  const baseSync = primary.baseSync;
  if (baseSync && baseSyncDue(deps, run)) {
    const last = [...run.review.invocations].reverse().find((i) => i.reviewer === baseSync.reviewer);
    const hold = last?.outcome === 'quota-hold' && last.holdUntil && Date.parse(last.holdUntil) > Date.parse(now) ? last.holdUntil : undefined;
    return hold ? { cfg: baseSync, waitUntil: hold } : { cfg: baseSync };
  }
  const holdOf = (name: string): string | undefined => {
    const last = [...run.review.invocations].reverse().find((i) => i.reviewer === name && (primary.fallback !== undefined || i.candidateDigest === candidateDigest));
    return last?.outcome === 'quota-hold' && last.holdUntil && Date.parse(last.holdUntil) > Date.parse(now) ? last.holdUntil : undefined;
  };
  const primaryHold = holdOf(primary.reviewer);
  if (!primaryHold) return { cfg: primary };
  const fallback = primary.fallback;
  if (!fallback) return { cfg: primary, waitUntil: primaryHold };
  const fallbackHold = holdOf(fallback.reviewer);
  if (!fallbackHold) return { cfg: fallback };
  return Date.parse(fallbackHold) < Date.parse(primaryHold) ? { cfg: fallback, waitUntil: fallbackHold } : { cfg: primary, waitUntil: primaryHold };
}

/** The R3 guards over one record: stop, R2 eligibility, an in-flight decision, a quota hold, the same-candidate rule, the allowances. */
export function formalAdmission(deps: FormalGateDeps, current: CardRun, card: Card, candidateSha: string, candidateDigest: string, now: string, cfg: FormalReviewer): void {
  refuseStopped(current);
  // A decision recorded as a stop ends the review even when its commit landed only as history behind a newer candidate:
  // no further decision is admitted, here and on the record locked at reservation (card T1-EFF-R3-PROGRESS-2).
  const recordedStop = current.review.invocations.find((i) => i.stopReview && !i.stopLifted)?.stopReview;
  if (recordedStop) throw new Error(`a formal decision of this card recorded a stop for a ruling (${recordedStop}); no review may run: return the retained verdict evidence for human adjudication`);
  // A candidate that passed by ruling takes no further decision and no second pass (card T1-REVIEW-RULE-SHIP, forbid).
  const ruled = ruledPass(current);
  if (ruled) throw new Error(`candidate ${candidateSha.slice(0, 12)} passed by ruling (${ruled.reviewer}); no review may run: ship it with \`aidlc card next ${card.id}\``);
  const eligibility = preReviewEligibility(deps, current, candidateDigest);
  if (!eligibility.eligible) throw new Error(`pre-review pass required first (${eligibility.reason}): run \`aidlc review pre ${card.id}\` on candidate ${candidateSha.slice(0, 12)} before the formal review`);
  const ledger = current.review;
  const forCandidate = ledger.invocations.filter((i) => i.reviewer === cfg.reviewer && i.candidateDigest === candidateDigest);
  const inFlight = inFlightOf(current, 'formal');
  if (inFlight) throw new Error(inFlight);
  const lastForCandidate = forCandidate[forCandidate.length - 1];
  if (lastForCandidate?.outcome === 'quota-hold' && lastForCandidate.holdUntil && Date.parse(lastForCandidate.holdUntil) > Date.parse(now)) {
    throw new Error(`formal reviewer ${cfg.reviewer} is on a quota hold until ${lastForCandidate.holdUntil}; do not re-run before it clears`);
  }
  // The reviewer resolved on this record must be the one the dispatch was prepared for: a hold recorded or cleared meanwhile moves it.
  const active = formalReviewerNow(deps, current, candidateDigest, now);
  if (active.waitUntil) throw new Error(`formal reviewer ${active.cfg.reviewer} is on a quota hold until ${active.waitUntil}; do not re-run before it clears`);
  if (active.cfg.reviewer !== cfg.reviewer) throw new Error(`the formal reviewer changed since the review was prepared (${cfg.reviewer} prepared, ${active.cfg.reviewer} due now); run the command again`);
  // Same-candidate rule, keyed by the committed sha (`ofCurrentCandidate`) and independent of the reviewer's name: a blocked, unchanged
  // candidate (an advisory block included) is re-decided only with every finding of the block disputed.
  const lastDecided = [...ledger.invocations].reverse().find((i) => ofCurrentCandidate(current, i, candidateSha, candidateDigest) && (i.outcome === 'pass' || i.outcome === 'block'));
  if (lastDecided?.outcome === 'block') {
    const answered = blockAnswered(current, { stage: 'formal', candidateSha });
    if (!answered.answered) throw new Error(sameCandidateRefusal(card, candidateSha, 'its last formal decision', answered.open));
  }
  // A decision in flight for another candidate is spent as far as the allowance is concerned.
  const pendingDecisions = ledger.invocations.filter((i) => i.outcome === 'pending').length;
  // The one base-sync decision of a base-sync candidate is outside the allowance (T0-BASE-SYNC-REVIEW): `active` above
  // resolves the base-sync reviewer only for a due base-sync decision and requires it to be the reviewer prepared for.
  const baseSyncDecision = cfg === deps.config.formalReview.baseSync;
  const allowance = formalAllowance(deps, current, card);
  if (ledger.substantiveDecisions + pendingDecisions >= allowance && !baseSyncDecision) {
    throw new Error(`${allowanceName(current, allowance, 'review allowance')} is used (${ledger.substantiveDecisions} decided${pendingDecisions ? `, ${pendingDecisions} in flight` : ''}); ${lastFormalInvocation(deps, ledger.invocations, candidateDigest)?.outcome === 'pass' ? 'the current candidate already holds its pass, ship it' : 'a further required review is STOP/review'}, not another run`);
  }
  if (ledger.noVerdictRetriesUsed > MAX_NO_VERDICT_RETRIES) {
    throw new Error(`no verdict after the single retry (${ledger.noVerdictRetriesUsed} used); the card is STOP/review, not another run`);
  }
}

/**
 * Refuses a review that would only repeat the candidate's standing pass: the latest invocation by a configured formal reviewer is a
 * pass for this commit, base and policy, no second pass is due, and the latest invocation of any name is a pass too. A ship records
 * a pass with advisory notes again under its own name; after a ship that found no verdict the review can run.
 */
export function refuseStandingPass(deps: FormalGateDeps, current: CardRun, card: Card, candidateSha: string, candidateDigest: string, policyHash: string): void {
  const last = lastFormalInvocation(deps, current.review.invocations, candidateDigest);
  if (last?.outcome !== 'pass' || current.review.invocations.findLast((i) => i.candidateDigest === candidateDigest)?.outcome !== 'pass' || secondPassDue(deps, current)) return;
  if (last.candidateSha !== candidateSha || last.base !== deps.config.base || last.policyVersion !== deps.config.reviewPolicyVersion || last.policyHash !== policyHash) return;
  throw new Error(`candidate ${candidateSha.slice(0, 12)} already holds its R3 pass (${last.reviewer}, ${last.invocationId}) and no second pass is due; no review may run: continue with \`aidlc card next ${card.id}\``);
}

/**
 * The canonical verdict document of a committed, publishable decision (a pass, or an advisory block published as a pass),
 * repaired when the publication at commit time did not land: the file is missing, names another sha, or still carries an
 * earlier decision on the same sha (the block a disputed re-review then passed). The document is rebuilt from the
 * decision's committed result envelope (bound to the invocation and agreeing with its outcome) with
 * the classification the ledger recorded, never from the verdict sidecar beside the envelope; a decision committed before
 * envelopes existed falls back to a sidecar whose verdict agrees with the recorded outcome. A repair that writes is
 * journaled once; a document that already publishes this decision is left alone. A ship result can be the `latest` decision
 * under the name of a formal reviewer and has no review file: the last R3 decision on its candidate then stands for it, when
 * the two have the same outcome and its own record says that it does not stop the merge.
 */
function repairCanonical(deps: FormalGateDeps, goal: Goal, card: Card, run: CardRun, latest: ReviewInvocation): void {
  const isR3Decision = (i: ReviewInvocation) => r3Stem(i.invocationId) !== undefined && (i.outcome === 'pass' || i.outcome === 'block');
  const decided = isR3Decision(latest) ? latest : run.review.invocations.findLast((i) => i.candidateDigest === latest.candidateDigest && isR3Decision(i));
  const stem = decided && r3Stem(decided.invocationId);
  if (stem === undefined || decided?.outcome !== latest.outcome) return;
  if (decided !== latest && decided.mergeBlocking !== false) return;
  const reviewDir = path.join(reviewCheckout(deps, run), '.review');
  const canonicalFile = canonicalPath(reviewDir, card.id);
  const sha = decided.candidateSha ?? run.candidate?.sha;
  try {
    if (existsSync(canonicalFile)) {
      const current = JSON.parse(readFileSync(canonicalFile, 'utf8')) as { sha?: string; verdict?: string; invocationId?: string };
      // Intact: this sha, published as a pass, by this decision (a document from before the binding existed is kept when it is a pass for this sha).
      if (current.sha === sha && current.verdict === 'pass' && (current.invocationId === undefined || current.invocationId === decided.invocationId)) return;
    }
  } catch {
    /* unreadable: repaired below */
  }
  let verdict: Verdict | undefined;
  let source: 'envelope' | 'sidecar' | undefined;
  const envelope = readCompleteEnvelope(reviewDir, stem, decided);
  if (envelope) {
    if (envelope.outcome === decided.outcome && envelope.verdict) {
      verdict = envelope.verdict;
      source = 'envelope';
    }
  } else {
    const raw = readJsonDoc(path.join(reviewDir, `${stem}.json`));
    const parsed = raw ? parseVerdict(raw) : undefined;
    if (parsed && parsed.verdict === decided.outcome) {
      verdict = parsed;
      source = 'sidecar';
    }
  }
  // No agreeing document: the ship path reads the missing or stale file and refuses; the decision stays committed.
  if (!verdict || !source) return;
  try {
    // The document has no sha when the verdict, the decision and the run's candidate give none.
    publishCanonical(card, reviewDir, bindVerdict(verdict, sha, card.id, verdict.run_status ?? 'success'), decided.outcome === 'block', decided.invocationId, decided.policyHash ?? envelope?.policyHash, decided.reviewer);
  } catch {
    return;
  }
  deps.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { canonicalRepaired: decided.invocationId, file: canonicalFile, source } });
}
