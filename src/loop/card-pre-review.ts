/**
 * The pre-review (R2) stage of a card run: the pre-reviewer whose turn it is, the admission of a round, the review and the
 * gate before SHIP.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { DEFAULT_QUOTA_HOLD_MS, RECONCILE_GRACE_MS, addMs, type CardRun, type Card, type Goal, type OwedEvent, type PreReviewRound, type Verdict } from '../core/types.ts';
import { ladderNumber, reopenAfterReviewBlock, repairAction } from '../core/effort.ts';
import { describeDeadlock, preReviewEvidenceId, preReviewReservationId, type FindingSnapshot, type RecordFindingsInput } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import { pathAllowed } from '../core/path-match.ts';
import { selectReviewEffortFromDiff } from '../core/review-effort.ts';
import { resourceKeys } from '../coordination/lease.ts';
import { reviewLessons } from '../artifacts/lessons.ts';
import { COVERAGE_ANGLE, buildReviewPrompt, changedLineRanges, citedReasonsOf, materialiseVerdictSchema, policyHash, runReviewPanel, type PanelResult, type PriorFinding } from '../review/pre-review.ts';
import { currentActor } from '../state/journal.ts';
import { preReviewFallbackSettings, type PreReviewer } from '../config.ts';
import type { CardDirective, CardHost } from './card-host.ts';
import { attemptProof as attemptProofOf, blockAnswered, candidateDiff, collectDelta, commitReviewed, discardedDecision, findingsSnapshot, inFlight as inFlightOf, keepReceipt, lastReviewedSha, ofCurrentCandidate, priorFindingsFor, quotedList, recordResidualHandoff, refuseAmendedContract, refuseChangedCheckout, refuseReplacedCandidate, refuseStopped, renewOwnLease, revalidateReloaded, reviewCheckout, reviewInputs, reviewNextAction, reviewPolicy as reviewPolicyOf, ruledPass, sameCandidateRefusal, type ReviewCommonDeps } from './card-review-common.ts';

/** What the functions of this file read through `deps`: members of `CardHost`. */
export type PreReviewDeps = Pick<CardHost, 'config' | 'paths' | 'repo' | 'leases' | 'clock' | 'owe' | 'owedWith' | 'updateRun' | 'store' | 'asyncRunner' | 'worktreePath' | 'lessonsFile' | 'buildSkills' | 'save' | 'storedReason' | 'waitOn' | 'deliverOwed'> & ReviewCommonDeps;

/**
 * The pre-reviewer to dispatch for a candidate (card T0-R2-FALLBACK), the R2 twin of `formalReviewerNow`: the primary
 * unless it holds an unexpired quota hold, then the configured fallback unless it holds one too. With both held,
 * `waitUntil` is the earlier hold and `cfg` the reviewer whose hold clears first. With a fallback, a reviewer's hold is its
 * latest round of the card on any candidate, since a quota belongs to the reviewer and a repaired candidate has no round
 * of its own yet; without one it is the latest round of the cycle on the candidate, as before the fallback existed.
 */
function preReviewerNow(deps: PreReviewDeps, run: CardRun, candidateDigest: string | undefined, now: string): { cfg: PreReviewer; waitUntil?: string } {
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
function preReviewAdmission(deps: PreReviewDeps, current: CardRun, card: Card, candidateSha: string, candidateDigest: string, now: string): { cycle: number; round: number; attemptNo: number; reviewer: PreReviewer } {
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

/**
 * Pre-review gate inside SHIP (R2). Rounds are counted per R3 cycle (substantive R3 blocks so
 * far), so an R3 block restarts the cycle. A pass on the current candidate opens the ship; a block
 * was already handed back to BUILD by `preReview`; blocks beyond `rounds` apply `onExhausted`.
 */
export function preReviewGate(deps: PreReviewDeps, goal: Goal, card: Card, run: CardRun): { run: CardRun; directive?: CardDirective } {
  const cfg = deps.config.preReview;
  if (!cfg.command.length) return { run };
  const now = deps.clock();
  const cycle = run.review.substantiveBlocks; // an R3 block restarts the pre-review cycle; an R3 pass does not
  const digest = run.candidate?.digest;
  // A round in flight parks the card; one abandoned past the reviewer timeout and the reconciliation grace is dropped.
  const pending = run.preReview.rounds.find((r) => r.outcome === 'pending');
  if (pending) {
    // A round whose dispatch failed before any receipt (its retained failure marker, no log) never ran: it expires at once.
    const reviewDir = path.join(reviewCheckout(deps, run), '.review');
    const failedBeforeDispatch = (r: PreReviewRound) => r.reservationId !== undefined && existsSync(path.join(reviewDir, `${r.reservationId}.failed.json`)) && !existsSync(path.join(reviewDir, `${r.reservationId}.log`)) && !existsSync(path.join(reviewDir, `${r.reservationId}.json`));
    // A round runs under the timeout its reservation recorded, whatever the configuration says now; a round with none
    // recorded (dispatched without a fallback configured) under the primary's (card T0-R2-FALLBACK-3). A round whose angles
    // may rerun on the fallback runs under both timeouts (card T1-EFF-R2-ANGLE-FALLBACK).
    const timeoutOf = (r: PreReviewRound) => (r.timeoutMs ?? cfg.timeoutMs) + (r.fallbackTimeoutMs ?? 0);
    const expiry = (r: PreReviewRound) => (failedBeforeDispatch(r) ? Date.parse(r.requestedAt) : Date.parse(r.requestedAt) + timeoutOf(r) + RECONCILE_GRACE_MS);
    if (Date.parse(now) < expiry(pending)) {
      return deps.waitOn(run, card, `pre-review:${pending.reservationId ?? pending.requestedAt}`, 60, `A pre-review round of this candidate is in flight (requested ${pending.requestedAt}); wait for it instead of dispatching another. A round is dropped ${Math.round((timeoutOf(pending) + RECONCILE_GRACE_MS) / 60_000)} minutes after its dispatch when nothing came back.`);
    }
    // Abandonment is decided on the locked record: only a round still pending and still expired there is dropped, and
    // only that drop is journaled; a round decided meanwhile stays and drives the gate from here on. The drop owes its
    // event in the same write, appended after it (card T0-PRE-REVIEW-OWED).
    let owed: OwedEvent | undefined;
    run = deps.updateRun(goal.id, card.id, (current) => {
      const latest = current ?? run;
      const still = latest.preReview.rounds.find((r) => r.outcome === 'pending' && r.reservationId === pending.reservationId && r.requestedAt === pending.requestedAt);
      if (!still || Date.parse(now) < expiry(still)) return latest;
      owed = deps.owe(goal, 'PRE_REVIEW_DECIDED', { cycle: still.cycle, round: still.round, reviewer: still.reviewer, candidateDigest: digest, outcome: 'no-verdict', decision: 'abandoned: no result within the timeout and the grace', reservationId: still.reservationId, findings: [], reraised: [], resolved: [], policyHash: still.policyHash });
      return { ...latest, preReview: { ...latest.preReview, rounds: latest.preReview.rounds.filter((r) => r !== still) }, journalOwed: deps.owedWith(goal.id, latest, owed) };
    });
    if (owed) deps.deliverOwed(goal, card, run, { keys: [owed.key], hold: 'others' });
    // The gate's own logic handles the reloaded evidence (a decided round, a cleared receipt); only a stop ends it here.
    const reloaded = revalidateReloaded(deps, card, run, false);
    if (reloaded) return { run, directive: reloaded };
    // The reloaded record may hold another candidate or another cycle: the gate reads them from it, never from the caller's copy.
    if (run.candidate?.digest !== digest || run.review.substantiveBlocks !== cycle) {
      return { run, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The card run changed while the ship gate ran (${run.candidate?.digest !== digest ? 'the candidate' : 'the review cycle'} moved on); run \`aidlc card next ${card.id}\` again.` } };
    }
  }
  // A ruled candidate takes no pre-review round: the stopping R3 block opened a cycle that holds none, and a candidate handed
  // to R3 by exhausted rounds holds no pass. The in-flight check above stays; the formal gate admits the ship (card T1-REVIEW-RULE-SHIP).
  if (ruledPass(run)) return { run };
  const rounds = run.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome !== 'pending');
  const decided = rounds.filter((r) => r.outcome === 'pass' || r.outcome === 'block');
  const blocks = decided.filter((r) => r.outcome === 'block');
  // A pass stays valid for the candidate it reviewed, whatever cycle recorded it.
  if (run.preReview.rounds.some((r) => r.candidateDigest === digest && r.outcome === 'pass')) return { run };
  // Exhausted rounds decide first: a candidate after the last allowed block stops or ships, whether or not it changed.
  if (blocks.length >= cfg.rounds) {
    const residual = blocks[blocks.length - 1]?.reasons ?? [];
    const deadlock = describeDeadlock(run.findings);
    if (cfg.onExhausted === 'ship') {
      // The hand-off transaction reloads the run: a stop, another candidate or another cycle recorded meanwhile ends
      // the gate here, never with the exhaustion of a cycle the record has left.
      const handed = recordResidualHandoff(deps, goal, card, run, cycle, digest ?? 'unknown');
      const reloaded = revalidateReloaded(deps, card, handed, true);
      if (reloaded) return { run: handed, directive: reloaded };
      if (handed.candidate?.digest !== digest || handed.review.substantiveBlocks !== cycle) {
        return { run: handed, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The card run changed while the ship gate ran (${handed.candidate?.digest !== digest ? 'the candidate' : 'the review cycle'} moved on); run \`aidlc card next ${card.id}\` again.` } };
      }
      return { run: handed };
    }
    const stop = makeStop('review', `pre-review rounds exhausted (${blocks.length}/${cfg.rounds} blocks in R3 cycle ${cycle}); last block: ${quotedList(residual) || 'see the retained verdicts'}${deadlock ? `; ${deadlock}` : ''}`, reviewNextAction(card.id, run.review, `read the retained verdicts under .review/${card.id}.pre.*; fix within scope and re-run, or set preReview.onExhausted to "ship" to hand the residual findings to R3`), { at: now, global: false });
    const stopped = deps.save({ ...run, state: 'STOP', stop });
    return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
  }
  const last = [...rounds].reverse().find((r) => r.candidateDigest === digest);
  let disputedNote = '';
  if (last?.outcome === 'block') {
    const answered = blockAnswered(run, { stage: 'pre', cycle, round: last.round });
    if (!answered.answered) {
      // Reaching SHIP with a blocked, unrepaired candidate: hand it back with the reasons and the open finding ids.
      // The episode reopens so the repair can be recorded; the review budget, not the ladder, paid for the block.
      deps.storedReason('pre-review block still pending');
      const next = deps.save({ ...run, state: 'BUILD', dodReceipt: undefined, effort: run.effort ? reopenAfterReviewBlock(run.effort, 'pre-review block still pending') : run.effort, blockedReceipt: keepReceipt(run, { stage: 'pre', cycle, round: last.round, candidateSha: run.candidate?.sha }) });
      const admitted = run.effort ? repairAction(run.effort, { harderProblem: true, limitsPermit: true }) : undefined;
      const ids = answered.open.length ? ` Open finding(s): ${answered.open.join(', ')}; dispute one with \`aidlc review dispute ${card.id} <id> --note "<why>"\`, and the round runs on the unchanged candidate once every finding of the block is disputed.` : '';
      return { run: next, directive: { kind: 'build', cardId: card.id, worktree: run.worktree ?? deps.worktreePath(card.id), tdd: card.tdd, redReceipt: run.redReceipt, dodCommand: card.dod_command, effort: admitted?.action === 'attempt' ? admitted.effort : (run.effort?.baseline ?? 'medium'), attempt: admitted?.action === 'attempt' ? admitted.n : run.effort ? ladderNumber(run.effort, run.effort.attempts.length) : 1, skills: deps.buildSkills(goal, card), narration: `Pre-review block still pending on candidate ${digest ?? 'unknown'}: ${quotedList(last.reasons) || 'see the retained verdict'}. Fix within scope, rerun the DoD, record the attempt with the new candidate sha, then \`aidlc review pre ${card.id}\`.${ids}` } };
    }
    disputedNote = ` Every finding of round ${last.round} is disputed; the round runs on the unchanged candidate with the author's notes.`;
  }
  // The pre-reviewer of this dispatch: the primary, or its fallback while the primary holds (card T0-R2-FALLBACK).
  const { cfg: reviewer, waitUntil } = preReviewerNow(deps, run, digest, now);
  // A quota hold is WAIT, never a decision: park the card until the hold clears; no round is consumed.
  if (waitUntil) {
    const pollSeconds = Math.max(60, Math.ceil((Date.parse(waitUntil) - Date.parse(now)) / 1000));
    const held = cfg.fallback ? `Pre-reviewers ${cfg.reviewer} and fallback ${cfg.fallback.reviewer} both reported a quota/rate limit` : `Pre-reviewer ${cfg.reviewer} reported a quota/rate limit`;
    return deps.waitOn(run, card, 'pre-review-quota', pollSeconds, `${held}; holding until ${waitUntil} (no round consumed). Continue independent work within limits, then run \`aidlc card next ${card.id}\`.`);
  }
  // One no-verdict retry per cycle (initial run plus one retry), like R3.
  const noVerdicts = rounds.filter((r) => r.outcome === 'no-verdict').length;
  if (last?.outcome === 'no-verdict' && noVerdicts > 1) {
    // With a fallback the two no-verdicts can come from either reviewer: the stop names the one whose round was last.
    const stop = makeStop('tool', `pre-reviewer ${cfg.fallback ? last.reviewer : reviewer.reviewer} produced no usable verdict twice in R3 cycle ${cycle} (${last.runStatus ?? 'unknown'})`, `inspect the retained output under .review/${card.id}.pre.*.log and fix the pre-review command (or clear preReview.command to skip R2)`, { at: now, global: false, finalFor: { goalId: goal.id, cardId: card.id } });
    const stopped = deps.save({ ...run, state: 'STOP', stop });
    return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
  }
  const round = decided.length + 1;
  const switched = reviewer.reviewer !== cfg.reviewer ? ` (the primary ${cfg.reviewer} is on a quota hold; its fallback runs)` : '';
  const retry = last?.outcome === 'no-verdict' ? (cfg.fallback && last.reviewer !== reviewer.reviewer ? ` (retry: the previous run, by ${last.reviewer}, produced no verdict)` : ' (retry: the previous run produced no verdict)') : last?.outcome === 'quota-hold' && !switched && (!cfg.fallback || last.reviewer === reviewer.reviewer) ? ' (the previous run reported a quota hold; retry once it clears)' : '';
  const next = deps.save({ ...run, state: 'SHIP' });
  return { run: next, directive: { kind: 'pre-review', cardId: card.id, round, maxRounds: Math.max(cfg.rounds, round), reviewer: reviewer.reviewer, narration: `Pre-review round ${round}/${Math.max(cfg.rounds, round)} (R2, ${reviewer.reviewer}) before the ship${retry}${switched}: run \`aidlc review pre ${card.id}\`. A pass hands the candidate to the ship and R3; a block returns to BUILD with the reasons.${disputedNote}` } };
}

/** R2: run the configured pre-reviewer on the committed candidate and record the round. */
export async function preReview(deps: PreReviewDeps, goal: Goal, card: Card, run: CardRun): Promise<{ run: CardRun; result: PanelResult; round: PreReviewRound }> {
  const primary = deps.config.preReview;
  // Guards, prior findings and the snapshot come from the persisted run, never from the caller's copy.
  const persisted = deps.store.getCardRun(goal.id, card.id) ?? run;
  // R4: an owed event a lost append left is journaled before the round is reserved or refused (card T0-JOURNAL-FAULT-EVENTS).
  deps.deliverOwed(goal, card, persisted);
  if (!primary.command.length) throw new Error('preReview.command is not configured (aidlc.config.json)');
  const { now, cwd, baseRef, candidateSha, candidateDigest } = reviewInputs(deps, card, persisted);
  // The primary, or its fallback while the primary holds (card T0-R2-FALLBACK); re-checked on the locked record below.
  const cfg = preReviewAdmission(deps, persisted, card, candidateSha, candidateDigest, now).reviewer;
  const capName = cfg.reviewer === primary.reviewer ? 'preReview.maxDiffBytes' : 'preReview.fallback.maxDiffBytes';
  const reviewPolicy = reviewPolicyOf(deps, cwd, baseRef, candidateSha);
  const hash = policyHash(reviewPolicy);
  // The learned invariants are a prompt input like the policy and the diff: read here, with everything else this dispatch
  // sends, before its first mutation (T1-REVIEW-INPUTS), so a lesson written later never changes what the reviewer receives.
  const lessons = reviewLessons(deps.lessonsFile());
  const attemptProof = attemptProofOf(deps.paths.evidence, goal.id, card, persisted, candidateSha, candidateDigest);
  // A diff above the cap is refused here, before the reservation: no round, receipt or event records it (R7).
  const { changedPaths, diff } = candidateDiff(deps, cwd, baseRef, candidateSha, cfg.maxDiffBytes, capName);
  // The changed lines a [pre-existing] reason is judged against (card T1-REVIEW-PRE-EXISTING), from the diff the reviewer receives; an R2 angle rerun on the fallback reads them too.
  const changedLines = changedLineRanges(diff, changedPaths);
  // `{effort}` in the fallback's argv expands to the level its policy selects over the collected diff, as for R3; the primary
  // has no effort policy, and its argv is dispatched as before.
  const effort = cfg.reviewer !== primary.reviewer && cfg.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(cfg.effort, diff, changedPaths) : undefined;
  // The delta since the candidate the stage last decided on (R9), collected before the lock and bound to that decision under it.
  const since = lastReviewedSha(persisted, 'pre');
  const delta = since ? collectDelta(deps, cwd, since, candidateSha, cfg.maxDiffBytes, capName) : undefined;
  // The in-round fallback (card T1-EFF-R2-ANGLE-FALLBACK): a round on the primary hands the panel preReview.fallback when one
  // is configured and the diff and the delta fit its cap, so an angle without a verdict reruns on it; otherwise the round runs
  // as before and nothing is refused.
  const fallbackCfg = cfg.reviewer === primary.reviewer ? preReviewFallbackSettings(primary) : undefined;
  const angleFallback = fallbackCfg && [diff, delta?.diff ?? ''].every((text) => Buffer.byteLength(text, 'utf8') <= fallbackCfg.maxDiffBytes) ? fallbackCfg : undefined;
  const fallbackEffort = angleFallback?.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(angleFallback.effort, diff, changedPaths) : undefined;
  const reviewDir = path.join(cwd, '.review');
  // An argument of the round's reviewer or its fallback that holds {schema} receives the schema path, written before the reservation.
  const schema = [cfg.command, angleFallback?.command ?? []].some((c) => c.some((a) => a.includes('{schema}'))) ? materialiseVerdictSchema(reviewDir) : undefined;
  // Reserve the round under the card-run lock before dispatch: the guards are re-checked on the locked record (a dispute
  // withdrawn or a round recorded since the first read refuses here), the owner's lease is renewed and fenced in the same
  // transaction, and the numbering, the prior findings and the snapshot the reviewer receives come from that record.
  // Retention names carry the attempt number for this candidate and a nonce, so a retried or overlapping round never
  // overwrites earlier evidence; the nonce is the reservation id of the round.
  let numbering = { cycle: 0, round: 0, attemptNo: 0 };
  let fileStem = '';
  let reservation: PreReviewRound | undefined;
  let priorFindings: PriorFinding[] = [];
  let seen: Record<string, FindingSnapshot> = {};
  deps.updateRun(goal.id, card.id, (locked) => {
    const current = locked ?? persisted;
    refuseAmendedContract(card, current);
    refuseReplacedCandidate(current, card, 'pre', candidateSha, candidateDigest);
    refuseChangedCheckout(deps, current, cwd, candidateSha);
    const admitted = preReviewAdmission(deps, current, card, candidateSha, candidateDigest, now);
    // The reviewer is re-read on the locked record at the clock of the lock: a hold recorded, or one that expired while the
    // diff was collected, since the first read hands the dispatch back.
    const atLock = preReviewerNow(deps, current, candidateDigest, deps.clock()).cfg.reviewer;
    if (atLock !== cfg.reviewer) throw new Error(`the pre-reviewer changed since the first read (${cfg.reviewer}, now ${atLock}: a hold was recorded or cleared meanwhile); run the command again`);
    numbering = { cycle: admitted.cycle, round: admitted.round, attemptNo: admitted.attemptNo };
    if (lastReviewedSha(current, 'pre') !== since) throw new Error('a pre-review round was decided since the delta was collected; run the command again');
    if (current.ownerGeneration !== undefined) {
      renewOwnLease(deps, card.id, current, now);
      deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), current.ownerGeneration, currentActor(), now);
    }
    fileStem = preReviewReservationId(card.id, numbering.cycle, numbering.round, numbering.attemptNo, randomUUID().slice(0, 8));
    reservation = { round: numbering.round, cycle: numbering.cycle, reviewer: cfg.reviewer, candidateDigest, candidateSha, requestedAt: now, durationMs: 0, outcome: 'pending', reasons: [], reservationId: fileStem, policyHash: hash, advisory: [], ...(effort ? { effort } : {}), ...(primary.fallback ? { timeoutMs: cfg.timeoutMs } : {}), ...(angleFallback ? { fallbackTimeoutMs: angleFallback.timeoutMs } : {}) };
    priorFindings = priorFindingsFor(current);
    seen = findingsSnapshot(current);
    return { ...current, preReview: { ...current.preReview, rounds: [...current.preReview.rounds, reservation] } };
  });
  if (!reservation) throw new Error('pre-review round not reserved');
  const reserved: PreReviewRound = reservation;
  const { cycle, round, attemptNo } = numbering;
  const dropReservation = () => deps.updateRun(goal.id, card.id, (locked) => ({ ...(locked ?? persisted), preReview: { ...(locked ?? persisted).preReview, rounds: (locked ?? persisted).preReview.rounds.filter((r) => r.reservationId !== fileStem) } }));
  // Deterministic scope gate (dimension 1) first: a block with no model call and no tokens spent.
  const outOfScope = changedPaths.filter((p) => !pathAllowed(p, card.allow_paths));
  let result: PanelResult;
  if (outOfScope.length) {
    const reasons = outOfScope.map((p) => `[spec] 1 out of scope @ ${p}: outside allow_paths -> revert the change or amend the card (scope-gate)`);
    const verdict: Verdict = { verdict: 'block', reasons, axes: { spec: { verdict: 'block', reasons }, standards: { verdict: 'pass', reasons: [] } }, sha: candidateSha, branch: card.id, run_status: 'success' };
    result = { outcome: 'block', runStatus: 'success', reasons, verdict, perspectives: [{ perspective: 'scope-gate', outcome: 'block', runStatus: 'success', reasons, verdict, durationMs: 0, logRef: '', receiptSha256: '', exitCode: 0 }], durationMs: 0, receiptSha256: '' };
  } else {
    // Acceptance coverage is asked of the one angle that answers it, so a panel without that angle asks for nothing and
    // records nothing: an empty record would read as a reviewer that ignored a request nobody made.
    const coverage = cfg.coverage === 'shadow' && cfg.perspectives.includes(COVERAGE_ANGLE);
    // One builder for the primary and the fallback: runReviewPanel passes includeDiff from the argv of the reviewer it runs.
    const promptFor = (perspective: string | undefined, includeDiff: boolean) => buildReviewPrompt({ stage: 'pre', includeDiff, perspective, reviewPolicy, lessons, attemptProof, coverage, card, base: baseRef, head: candidateSha, changedPaths, diff, priorFindings, delta, round, maxRounds: Math.max(cfg.rounds, round) });
    const vars = { cwd, base: baseRef, head: candidateSha, card: card.id, ...(schema ? { schema } : {}) };
    const fallback = angleFallback ? { command: angleFallback.command, reviewer: angleFallback.reviewer, timeoutMs: angleFallback.timeoutMs, shell: angleFallback.shell, answerMarker: angleFallback.answerMarker, vars: { ...vars, ...(fallbackEffort ? { effort: fallbackEffort } : {}) }, promptFor } : undefined;
    try {
      result = await runReviewPanel({ runner: deps.asyncRunner, command: cfg.command, perspectives: cfg.perspectives, promptFor, vars: { ...vars, ...(effort ? { effort } : {}) }, cwd, timeoutMs: cfg.timeoutMs, shell: cfg.shell, reviewDir, fileStem, head: candidateSha, reviewer: cfg.reviewer, changedPaths, changedLines, policyHash: hash, coverage: coverage ? { expected: card.acceptance.length } : undefined, answerMarker: cfg.answerMarker, fallback });
    } catch (err) {
      // The failure is retained next to the reservation first (no lock needed), so the gate drops the round at once even
      // when the drop below is refused; neither masks the panel's own error.
      try {
        mkdirSync(reviewDir, { recursive: true });
        writeFileSync(path.join(reviewDir, `${fileStem}.failed.json`), JSON.stringify({ reservationId: fileStem, candidateSha, at: deps.clock(), error: (err as Error).message }, null, 2) + '\n', 'utf8');
      } catch {
        /* the drop below, or the expiry of the round, covers a marker that could not be written */
      }
      try {
        dropReservation();
      } catch {
        /* the retained failure drops it on the next gate pass */
      }
      throw err;
    }
  }
  const after = deps.clock();
  // Timed from the clock after the run: a review can outlast the hold it reports.
  const holdUntil = result.outcome === 'quota-hold' ? addMs(after, result.retryAfterMs ?? DEFAULT_QUOTA_HOLD_MS) : undefined;
  // A rerun angle records the fallback that decided it and its primary run (card T1-EFF-R2-ANGLE-FALLBACK).
  const perspectives = result.perspectives.map((p) => ({ name: p.perspective, outcome: p.outcome, runStatus: p.runStatus, reasons: p.reasons, durationMs: p.durationMs, verdictRef: p.verdictRef, receiptSha256: p.receiptSha256, ...(p.fallback ? { fallback: { reviewer: p.fallback.reviewer, ...(fallbackEffort ? { effort: fallbackEffort } : {}), primaryRunStatus: p.fallback.primaryRunStatus, primaryReceiptSha256: p.fallback.primaryReceiptSha256 } } : {}) }));
  const fallbackAngles = perspectives.flatMap((p) => (p.fallback ? [{ name: p.name, outcome: p.outcome, reviewer: p.fallback.reviewer, ...(p.fallback.effort ? { effort: p.fallback.effort } : {}), primaryRunStatus: p.fallback.primaryRunStatus }] : []));
  const record: PreReviewRound = { ...reserved, durationMs: result.durationMs, outcome: result.outcome, runStatus: result.runStatus, reasons: result.reasons, advisory: result.advisory ?? [], verdictRef: result.verdictRef, receiptSha256: result.receiptSha256, holdUntil, perspectives, coverage: result.coverage };
  const evidenceEntry = { id: preReviewEvidenceId(cycle, round, attemptNo), kind: 'artifact' as const, createdAt: after, candidateDigest, note: `pre-review ${cfg.reviewer}${effort ? ` (effort ${effort})` : ''} ${result.outcome}: ${result.reasons.join(' | ')}`.slice(0, 500) };
  // The angle that wrote each reason, from the structured result: every cited reason of the angle's own document (root
  // list and both axes), so a single-angle panel, whose reasons carry no trailing tag, keeps its angle on axis findings too.
  const perspectiveByReason: Record<string, string> = {};
  for (const p of result.perspectives) {
    for (const reason of new Set([...p.reasons, ...(p.verdict?.reasons ?? []), ...(p.verdict?.axes?.spec?.reasons ?? []), ...(p.verdict?.axes?.standards?.reasons ?? [])])) {
      perspectiveByReason[reason] = p.perspective;
      perspectiveByReason[`${reason} (${p.perspective})`] = p.perspective;
    }
  }
  const findingsInput: RecordFindingsInput = { stage: 'pre', cycle, round, candidateSha, at: after, outcome: result.outcome, reasons: result.outcome === 'block' && result.verdict ? citedReasonsOf(result.verdict, changedPaths) : [], perspectives: cfg.perspectives, perspectiveByReason, seen, deltaPaths: delta?.changedPaths };
  const withRecord = (current: CardRun): CardRun => ({ ...current, preReview: { ...current.preReview, rounds: current.preReview.rounds.map((r) => (r.reservationId === fileStem ? record : r)) } });
  const committed = commitReviewed(deps,
    goal,
    card,
    persisted,
    {
      candidateDigest,
      evidence: evidenceEntry,
      reserved: (latest) => latest.preReview.rounds.some((r) => r.reservationId === fileStem),
      release: (latest) => ({ ...latest, preReview: { ...latest.preReview, rounds: latest.preReview.rounds.filter((r) => !(r.reservationId === fileStem && r.outcome === 'pending')) } }),
      decide: () => ({
        findingsInput,
        history: withRecord,
        commit: (current) => {
          let next = withRecord(current);
          if (result.outcome === 'block') {
            // The R2 rounds are the pre-review's own budget: the episode reopens and the repair is the next attempt.
            const effort = current.effort ? reopenAfterReviewBlock(current.effort, `pre-review: ${result.reasons[0] ?? 'block'}`) : current.effort;
            next = { ...next, state: 'BUILD', effort, dodReceipt: undefined, blocker: undefined, blockedReceipt: keepReceipt(current, { stage: 'pre', cycle, round, candidateSha }) };
          }
          return next;
        },
      }),
      event: (status, found) => ({ type: 'PRE_REVIEW_DECIDED', data: { cycle, round, reviewer: cfg.reviewer, candidateDigest, outcome: result.outcome, decision: discardedDecision(status), runStatus: result.runStatus, reasons: result.reasons, advisory: result.advisory ?? [], findings: found.raised, reraised: found.reraised, resolved: found.resolved, verdictRef: result.verdictRef, receiptSha256: result.receiptSha256, durationMs: record.durationMs, holdUntil, perspectives: perspectives.map((p) => `${p.name}:${p.outcome}`), policyHash: hash, coverage: record.coverage, ...(record.effort ? { effort: record.effort } : {}), ...(fallbackAngles.length ? { fallbackAngles } : {}) } }),
    },
    after,
  );
  const { run: saved } = committed;
  deps.deliverOwed(goal, card, saved, { keys: [committed.owedKey] });
  return { run: saved, result, round: record };
}
