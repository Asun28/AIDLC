/**
 * The formal review (R3) of a card run: the reservation, the reviewer call, the review pool request and the commit of the
 * result.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { reopenAfterReviewBlock } from '../core/effort.ts';
import { bindVerdict, classifyVerdict, r3EvidenceId, r3InvocationId, r3Stem, previousDecisionFindings, recordReviewOutcome, heldFindings, repeatedFindings, reviewRequestKey, specAxisReason, staleVerdict, type ClassifiedVerdict, type FindingSnapshot, type LedgerDecision, type RecordFindingsInput } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import { admittedDecisions } from '../core/continuation.ts';
import { type CardRun, DEFAULT_QUOTA_HOLD_MS, MAX_SUBSTANTIVE_REVIEW_DECISIONS, RECONCILE_GRACE_MS, addMs, type Card, type Goal, type ReviewEffortLevel, type ReviewInvocation, type ReviewLedger, type Verdict } from '../core/types.ts';
import { selectReviewEffortFromDiff } from '../core/review-effort.ts';
import { pathAllowed } from '../core/path-match.ts';
import { resourceKeys } from '../coordination/lease.ts';
import type { Runner } from '../probes/exec.ts';
import { matchedLessons, reviewLessons } from '../artifacts/lessons.ts';
import { thrownText } from '../delivery/ship.ts';
import { failedMarkerPath, formalStem, publishCanonical, publishEnvelope, readCompleteEnvelope, reservationPath, writeRetainedJson } from '../review/formal-artifacts.ts';
import { buildReviewPrompt, changedLineRanges, citedReasonsOf, materialiseVerdictSchema, policyHash, runReviewPanel, type PanelResult, type PriorFinding } from '../review/pre-review.ts';
import { currentActor } from '../state/journal.ts';
import type { CardDirective, CardHost } from './card-host.ts';
import { type ReviewCommonDeps, admitReview, attemptProof as attemptProofOf, candidateDiff, collectDelta, commitReviewed, discardedDecision, findingIdentities, findingsSnapshot, formalAllowance, keepReceipt, lastReviewedSha, mutantEvidence as mutantEvidenceOf, pinDecided, preReviewEligibility, priorFindingsFor, recordResidualHandoff, refuseAmendedContract, refuseChangedCheckout, refuseReplacedCandidate, renewOwnLease, reviewCheckout, reviewInputs, reviewNextAction, reviewPolicy as reviewPolicyOf, secondPassDue, withContest, redTests } from './card-review-common.ts';
import { type FormalGateDeps, type FormalReviewer, formalAdmission, formalPool, formalReviewerFor, formalReviewerNow, refuseStandingPass } from './card-formal-gate.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type FormalReviewDeps = Pick<CardHost, 'store' | 'updateRun' | 'config' | 'paths' | 'queue' | 'journal' | 'deliverOwed' | 'lessonsFile' | 'git' | 'leases' | 'repo' | 'shipPath' | 'allowShip' | 'callAsyncRunner' | 'clock'> & ReviewCommonDeps & FormalGateDeps;

/**
 * The formal review waits (card T0-R3-POOL-WAIT): the shared review pool did not admit the request (`status` is the admission
 * status) or a matching request is already running (`status` `running`). `aidlc review r3` answers it with `waitDirective`.
 */
export class ReviewPoolWaitError extends Error {
  readonly cardId: string;
  readonly pool: string;
  readonly status: string;
  readonly key: string;
  readonly ahead: string[];
  readonly resetAt: string | undefined;
  constructor(message: string, wait: { cardId: string; pool: string; status: string; key: string; ahead?: string[]; resetAt?: string }) {
    super(message);
    this.name = 'ReviewPoolWaitError';
    this.cardId = wait.cardId;
    this.pool = wait.pool;
    this.status = wait.status;
    this.key = wait.key;
    this.ahead = wait.ahead ?? [];
    this.resetAt = wait.resetAt;
  }

  /** The `wait` directive `card next` gives for the same state, naming `aidlc review r3` as the command to run again. */
  waitDirective(): Extract<CardDirective, { kind: 'wait' }> {
    const again = `\`aidlc review r3 ${this.cardId}\` again`;
    if (this.status === 'running') return { kind: 'wait', cardId: this.cardId, on: `review:${this.key}`, pollSeconds: 60, narration: `A matching formal review is already running in review pool ${this.pool}; run ${again} once it completes.` };
    const until = this.resetAt ? ` until ${this.resetAt}` : this.status === 'behind' ? ` the request of ${this.ahead.join(', ')}` : '';
    return { kind: 'wait', cardId: this.cardId, on: `review-pool:${this.pool}:${this.status}`, pollSeconds: 120, narration: `Review pool ${this.pool} is ${this.status}${until}; waiting holds no active slot. Run ${again} once the pool admits the request (aidlc review status --pool ${JSON.stringify(this.pool)}).` };
  }
}

/** One formal (R3) result to commit: from the reviewer that just ran, or retained by a reservation whose commit did not land. */
interface FormalResult {
  invocationId: string;
  fileStem: string;
  reviewDir: string;
  candidateSha: string;
  candidateDigest: string;
  changedPaths?: string[];
  /** The findings as the reviewer received them at dispatch. */
  seen: Record<string, FindingSnapshot>;
  /** The R3 decision number the reviewer was dispatched with (card T1-EFF-R3-PROGRESS); absent on reservations written before it. */
  decision?: number;
  /** The findings a re-raise repeats, fixed at dispatch (card T1-EFF-R3-PROGRESS-2); absent on reservations written before it. */
  held?: string[];
  /** The one second pass of the run (card T1-R3-SECOND-PASS). */
  secondPass?: boolean;
  /** sha256 of the policy text the reviewer received. */
  policyHash?: string;
  /** Paths of the delta since the candidate the stage last reviewed; absent on a first decision. */
  deltaPaths?: string[];
  requestedAt: string;
  at: string;
  verdict?: Verdict;
  classified: ClassifiedVerdict;
  advisory: string[];
  verdictRef?: string;
  logRef?: string;
  durationMs: number;
  receiptSha256: string;
  holdUntil?: string;
  /** The reviewer that ran: the primary or the fallback, as its reservation recorded. */
  reviewer: string;
  /** The level `{effort}` expanded to, as its reservation recorded; absent when the argv carried no `{effort}`. */
  effort?: ReviewEffortLevel;
  /** A base-sync decision, as its reservation recorded it (T0-BASE-SYNC-REVIEW). */
  baseSync?: boolean;
  /** The timeout of the reviewer the decision was dispatched to, as its reservation recorded it (T0-R3-RECONCILE-TIMEOUT). */
  timeoutMs?: number;
  retained?: boolean;
  /** The pool request key of the envelope, for a recovery that settles it. */
  key?: string;
  /** The queue sequence of that request as admitted, for a recovery that settles only that request. */
  seq?: number;
}

/** A formal result recovered from a reservation: it always names the pool request to settle. */
type RetainedFormalResult = FormalResult & { key: string };

/** The advisory notes of the latest decided pre-review round on the candidate, handed to the formal review (R10). */
function advisoryNotesFor(run: CardRun, candidateSha: string, candidateDigest: string): string[] {
  return [...run.preReview.rounds].reverse().find((r) => (r.outcome === 'pass' || r.outcome === 'block') && ((r.candidateSha ?? r.candidateDigest) === candidateSha || r.candidateDigest === candidateDigest))?.advisory ?? [];
}

/**
 * Drop a pending formal-review reservation from the persisted run (the dispatch failed before a decision). Only an entry
 * still pending on the locked record is removed: a decision another window recovered under this invocation meanwhile
 * stays with its counters.
 */
function releaseReservation(deps: FormalReviewDeps, goal: Goal, card: Card, invocationId: string): void {
  if (!deps.store.getCardRun(goal.id, card.id)) return;
  deps.updateRun(goal.id, card.id, (current) => ({ ...current!, review: { ...current!.review, invocations: current!.review.invocations.filter((i) => !(i.invocationId === invocationId && i.outcome === 'pending')) } }));
}

/**
 * R7: once one formal reviewer is admitted for a candidate, the card will not run the other one for it again unless its
 * hold passes, so the other reviewer's queued or held request for the candidate (the one a hold left behind) is cancelled
 * when this card is its only requester: left in its pool, it would be admitted by the next card's review once the hold
 * passes and occupy the slot with no one to run it. The pool's reset time is kept; a request another card joined stays.
 * Best-effort, like the other pool cancellations: a failure is journaled and never fails the review this card reserved.
 */
function cancelOtherReviewerRequest(deps: FormalReviewDeps, goal: Goal, card: Card, candidateDigest: string, cfg: FormalReviewer, now: string): void {
  const formal = deps.config.formalReview;
  if (!formal.fallback) return;
  const other = cfg.reviewer === formal.reviewer ? formal.fallback : formal;
  const key = reviewRequestKey({ repository: goal.repository, candidateDigest, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: other.reviewer });
  const requester = `${goal.id}:${card.id}`;
  try {
    const request = deps.queue.get(key);
    if (!request || (request.state !== 'queued' && request.state !== 'retry-after') || !request.requesters.every((r) => r === requester)) return;
    deps.queue.cancel(key, `formal review of ${card.id} continued on ${cfg.reviewer}`, now);
    deps.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { reviewRequestCancelled: key, reviewer: other.reviewer, continuedOn: cfg.reviewer } });
  } catch (err) {
    try {
      deps.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { reviewRequestCancelFailed: key, reviewer: other.reviewer, error: (err as Error).message } });
    } catch {
      /* the request stays; the review this card reserved goes on */
    }
  }
}

/** The arguments of `codex exec` (alias `e`), joined with NUL: top-level options of codex-cli 0.179.0 with their values, then the subcommand. `-i` and `--image` take every argument up to the next option. */
// A form this does not know is no `codex exec`: its output keeps the quota rule.
const CODEX_EXEC = /^(?:--(?:approve-for-me|cloud|dangerously-bypass-approvals-and-sandbox|dangerously-bypass-hook-trust|no-alt-screen|no-daemon|oss|search|strict-config|worktree|yolo)\0|-[acCmps](?:\0(?!-)[^\0]*|[^\0]+)\0|--(?:add-dir|ask-for-approval|cd|config|disable|enable|env|local-provider|model|profile|remote|remote-auth-token-env|sandbox)(?:\0(?!-)|=)[^\0]*\0|(?:-i|--image)(?:\0(?!-)[^\0]*)+\0(?=-)|(?:-i|--image=)[^\0]+\0)*e(?:xec)?(?:\0|$)/;
const isCodexExec = ([cmd = '', ...args]: string[]): boolean => /(?:^|[\\/])codex(?:\.(?:exe|cmd))?$/i.test(cmd) && CODEX_EXEC.test(args.join('\0'));

/**
 * R3 as a command: run the formal reviewer on the committed candidate, write the candidate-bound
 * verdict file the ship paths read (`.review/<card>.json`) and record the decision through the
 * existing R3 ledger (`recordReviewOutcome`), so the decision allowance (`formalAllowance`, card
 * T1-EFF-R3-PROGRESS) and the single no-verdict retry apply.
 */
export async function formalReview(deps: FormalReviewDeps, goal: Goal, card: Card, run: CardRun): Promise<{ run: CardRun; classified: ClassifiedVerdict; verdict?: Verdict; advisory: string[]; verdictRef?: string; logRef?: string; durationMs: number; receiptSha256: string; reviewer: string }> {
  // Guards read the persisted run, not the caller's snapshot, so overlapping calls see each other's reservation.
  let persisted = deps.store.getCardRun(goal.id, card.id) ?? run;
  // R4: an owed event a lost append left is journaled before anything else, every refusal included (card T0-JOURNAL-FAULT-EVENTS).
  deps.deliverOwed(goal, card, persisted);
  if (!deps.config.formalReview.command.length) throw new Error('formalReview.command is not configured (aidlc.config.json)');
  const reviewDir = path.join(reviewCheckout(deps, persisted), '.review');
  // A result retained for a reservation of this card whose commit did not land (the card-run lock was held by another
  // writer at the time) is committed now, under the same invocation, without running the reviewer again. The recovery
  // comes before every guard of a new dispatch: a run stopped meanwhile commits it as evidence only (`commitReviewed`
  // releases the reservation), so neither the reservation nor its pool request stays occupied behind the stop.
  const stoppedBefore = Boolean(persisted.stop || persisted.state === 'STOP');
  const retained = retainedFormalResult(deps, goal, card, persisted, reviewDir);
  if (retained) {
    // The original pool request is settled first, under the key and queue sequence the envelope recorded (the key of the
    // reservation's own base, policy version and reviewer when no envelope exists): a newer request under the same
    // reusable key is another review's and is left alone.
    settlePoolRequest(deps, retained.key, retained.seq, retained.holdUntil, retained.verdictRef, retained.at);
    const committed = commitFormalResult(deps, goal, card, persisted, retained);
    // A result that stops the run itself (a second no-verdict, a repeated finding, the fourth decision) is that result; only a run stopped before
    // the recovery falls through to the stop below.
    if (!stoppedBefore) return committed;
    persisted = deps.store.getCardRun(goal.id, card.id) ?? committed.run;
  }
  const { now, cwd, baseRef, candidateSha, candidateDigest } = reviewInputs(deps, card, persisted);
  // The primary, or the fallback while the primary holds a quota hold (on the card when a fallback is configured); admission
  // re-checks it under the lock.
  const cfg = formalReviewerNow(deps, persisted, candidateDigest, now).cfg;
  // The base-sync reviewer is resolved only for a due base-sync decision; admission re-checks it on the locked record.
  const baseSyncDecision = cfg === deps.config.formalReview.baseSync;
  const capName = cfg === deps.config.formalReview ? 'formalReview.maxDiffBytes' : cfg === deps.config.formalReview.baseSync ? 'formalReview.baseSync.maxDiffBytes' : 'formalReview.fallback.maxDiffBytes';
  const reviewPolicy = reviewPolicyOf(deps, cwd, baseRef, candidateSha);
  const hash = policyHash(reviewPolicy);
  // The learned invariants are a prompt input like the policy and the diff: read here, with everything else this dispatch
  // sends, before its first mutation (T1-REVIEW-INPUTS), so a lesson written later never changes what the reviewer receives.
  const secondPass = secondPassDue(deps, persisted);
  // The mutant report is read with them, so a report written during the review never changes what this reviewer receives.
  const mutantEvidence = mutantEvidenceOf(cwd, card, candidateSha);
  const attemptProof = attemptProofOf(deps.paths.evidence, goal.id, card, persisted, candidateSha, candidateDigest);
  const redTestChanges = redTests(deps, cwd, persisted.mode, card, persisted.redReceipt, candidateSha);
  // The cap is checked first (R7): a candidate diff or a delta above it is refused before the hand-off, the release of a
  // failed reservation, the pool request and the reservation, so nothing records the refused review.
  const { changedPaths, diff } = candidateDiff(deps, cwd, baseRef, candidateSha, cfg.maxDiffBytes, capName);
  // A second pass takes the rules that match this diff, so it follows the diff and still comes before the first mutation.
  const lessons = secondPass ? matchedLessons(deps.lessonsFile(), { changedPaths, diff, history: deps.git.commitFiles(cwd, baseRef) }) : reviewLessons(deps.lessonsFile());
  // The changed lines a [pre-existing] reason is judged against (card T1-REVIEW-PRE-EXISTING), from the diff the reviewer receives.
  const changedLines = changedLineRanges(diff, changedPaths);
  // The effort level is an input like the diff and is counted from the pinned --text diff collected for the review (so a
  // file git treats as binary counts its shown hunks), with the dispatched reviewer's policy, before the first
  // mutation: a retry of the candidate on that reviewer runs at the same level, and a moved HEAD changes nothing.
  const effort: ReviewEffortLevel | undefined = cfg.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(cfg.effort, diff, changedPaths) : undefined;
  // The delta since the candidate the stage last decided on (R9), collected before the lock and bound to that decision under it.
  let since = lastReviewedSha(persisted, 'formal');
  // A second pass reads the whole diff, so it is not a follow-up to the pass before it.
  let delta = since && !secondPass ? collectDelta(deps, cwd, since, candidateSha, cfg.maxDiffBytes, capName) : undefined;
  persisted = releaseFailedReservation(deps, goal, card, persisted, reviewDir);
  // The release re-reads the record: a decision another window committed meanwhile moves the last reviewed candidate, and the delta follows it (under the same cap) before anything is reserved.
  if (lastReviewedSha(persisted, 'formal') !== since) {
    since = lastReviewedSha(persisted, 'formal');
    delta = since && !secondPass ? collectDelta(deps, cwd, since, candidateSha, cfg.maxDiffBytes, capName) : undefined;
  }
  // Exhausted rounds reach R3 through the command as through the gate: the hand-off is recorded once either way, and only
  // after the last cap check, so a refused review never records it; a decision landing during its write is caught by the
  // reservation lock below (the hand-off itself is R2 bookkeeping and stands).
  const eligibility = preReviewEligibility(deps, persisted, candidateDigest);
  if (eligibility.eligible && eligibility.exhausted) persisted = recordResidualHandoff(deps, goal, card, persisted, persisted.review.substantiveBlocks, candidateDigest);
  formalAdmission(deps, persisted, card, candidateSha, candidateDigest, now, cfg);
  refuseStandingPass(deps, persisted, card, candidateSha, candidateDigest, hash);
  // Only the lease owner at the run's generation may reserve a decision.
  if (persisted.ownerGeneration !== undefined) {
    renewOwnLease(deps, card.id, persisted, now);
    deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), persisted.ownerGeneration, currentActor(), now);
  }
  const schema = materialiseVerdictSchema(reviewDir);
  // Deterministic scope gate (dimension 1): no model call, no decision consumed.
  const outOfScope = changedPaths.filter((p) => !pathAllowed(p, card.allow_paths));
  if (outOfScope.length) throw new Error(`out of scope: ${outOfScope.join(', ')} outside allow_paths; revert the change or amend the card before the formal review (no decision consumed)`);
  // Card T1-SHIP-PUBLISH-WIRE: the ship path publishes the candidate once, after every refusal above and before the pool
  // request. The record rides on the reservation write; whatever the result, the review goes on as without it.
  let published: CardRun['publish'];
  if (deps.shipPath.publish && deps.config.github.publishAtReview !== false && deps.allowShip && persisted.mode === 'remote' && persisted.publish?.head !== candidateSha) {
    try {
      const text = attemptProofOf(deps.paths.evidence, goal.id, card, persisted, candidateSha, candidateDigest, 'pr-summary'); // a changed or missing file throws before the push
      const result = deps.shipPath.publish({ cardId: card.id, base: deps.config.base, mode: 'remote', candidateSha, ...(text === undefined ? {} : { prSummary: { text, sha: candidateSha } }) });
      published = { at: now, head: candidateSha, ...(result.ok && result.prNumber ? { prNumber: result.prNumber } : { error: result.detail }), ...(result.scan ? { scan: result.scan } : {}) };
    } catch (err) {
      published = { at: now, head: candidateSha, error: thrownText(err) };
    }
  }
  // Shared review admission (MS3): the command reviewer takes a pool slot like any other formal reviewer.
  const key = reviewRequestKey({ repository: goal.repository, candidateDigest, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: cfg.reviewer });
  // A request already stored under this key keeps its pool: enqueue and requeue never move it, so admission reads that pool.
  const pool = deps.queue.get(key)?.pool ?? formalPool(deps, goal, cfg);
  let enq = deps.queue.enqueue({ pool, repository: goal.repository, candidateDigest, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: cfg.reviewer, requester: `${goal.id}:${card.id}`, deadline: run.deadline, now });
  if (enq.status === 'completed') enq = { status: 'enqueued', request: deps.queue.requeue(key, now, run.deadline) };
  if (enq.status === 'joined' && enq.request.state === 'running') throw new ReviewPoolWaitError(`a matching formal review is already running in pool ${JSON.stringify(pool)}; join it, do not dispatch another`, { cardId: card.id, pool, status: 'running', key });
  const admit = admitReview(deps, goal, card, key, now, pool);
  if (admit.status !== 'admitted') {
    const wait = { cardId: card.id, pool, status: admit.status, key, ...(admit.status === 'behind' ? { ahead: admit.ahead.requesters } : {}), ...(admit.status === 'reset-pending' ? { resetAt: admit.resetAt } : {}) };
    throw new ReviewPoolWaitError(`review pool ${JSON.stringify(pool)} is ${admit.status === 'behind' ? `behind the request of ${admit.ahead.requesters.join(', ')}` : admit.status}; the formal review waits for admission (aidlc review status --pool ${JSON.stringify(pool)})`, wait);
  }
  const admittedSeq = admit.request.seq;
  // Reserve the invocation under the card-run lock before dispatch so a concurrent call cannot spend the same decision.
  // The guards are re-checked on the locked record (a dispute withdrawn or a decision recorded since the first read
  // refuses here), the owner's lease is renewed and fenced in the same transaction, and the numbering, the prior
  // findings and the snapshot the reviewer receives come from that record. A refused reservation frees the pool slot, and so
  // does a failed `REVIEW_ADMITTED` append, the first step after the admission.
  let fileStem = '';
  let invocationId = '';
  let decisionNo = 0;
  let maxDecisionsNo = MAX_SUBSTANTIVE_REVIEW_DECISIONS;
  let priorFindings: PriorFinding[] = [];
  let advisoryNotes: string[] = [];
  let seen: Record<string, FindingSnapshot> = {};
  let held: string[] = [];
  try {
    deps.journal(goal.id).append({ type: 'REVIEW_ADMITTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, seq: admittedSeq, reviewer: cfg.reviewer } });
    deps.updateRun(goal.id, card.id, (locked) => {
      const current = locked ?? persisted;
      refuseAmendedContract(card, current);
      refuseReplacedCandidate(current, card, 'formal', candidateSha, candidateDigest);
      refuseChangedCheckout(deps, current, cwd, candidateSha);
      formalAdmission(deps, current, card, candidateSha, candidateDigest, now, cfg);
      if (lastReviewedSha(current, 'formal') !== since) throw new Error('a formal decision was recorded since the delta was collected; run the command again');
      if (secondPassDue(deps, current) !== secondPass) throw new Error('the second pass changed since the review was prepared; run the command again');
      refuseStandingPass(deps, current, card, candidateSha, candidateDigest, hash);
      if (current.ownerGeneration !== undefined) {
        renewOwnLease(deps, card.id, current, now);
        deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), current.ownerGeneration, currentActor(), now);
      }
      const n = current.review.invocations.filter((i) => i.reviewer === cfg.reviewer).length + 1;
      fileStem = formalStem(card.id, n);
      invocationId = r3InvocationId(fileStem);
      decisionNo = current.review.substantiveDecisions + 1;
      maxDecisionsNo = formalAllowance(deps, current, card);
      advisoryNotes = secondPass ? [] : advisoryNotesFor(current, candidateSha, candidateDigest);
      seen = findingsSnapshot(current);
      held = heldFindings(current.findings, seen);
      priorFindings = priorFindingsFor(current, [...held, ...previousDecisionFindings(current.findings, decisionNo)]);
      const reservation: ReviewInvocation = { invocationId, candidateDigest, candidateSha, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: cfg.reviewer, requestedAt: now, outcome: 'pending', ...(secondPass ? { secondPass: true } : {}), decision: decisionNo, held, policyHash: hash, ...(effort ? { effort } : {}), ...(baseSyncDecision ? { baseSync: true } : {}), timeoutMs: cfg.timeoutMs };
      // What the reviewer receives is retained next to its verdict, so a commit from the retained result binds the same snapshot.
      writeRetainedJson(reservationPath(reviewDir, fileStem), { invocationId, candidateSha, candidateDigest, requestedAt: now, changedPaths, seen, policyHash: hash, deltaPaths: delta?.changedPaths, timeoutMs: cfg.timeoutMs });
      return { ...current, ...(published ? { publish: published } : {}), review: { ...current.review, invocations: [...current.review.invocations, reservation] } };
    });
  } catch (err) {
    try {
      deps.queue.cancel(key, `formal review not dispatched: ${(err as Error).message}`, now);
    } catch {
      /* the append's or the reservation's error is reported; the request stays running */
    }
    throw err;
  }
  // R7, once the dispatch is reserved: a refused reservation cancels nothing of the other reviewer.
  cancelOtherReviewerRequest(deps, goal, card, candidateDigest, cfg, now);
  // runReviewPanel passes includeDiff: false exactly when the reviewer's argv takes the prompt.
  const promptFor = (_perspective: string | undefined, includeDiff: boolean) => buildReviewPrompt({ stage: 'formal', includeDiff, reviewPolicy, lessons, mutantEvidence, attemptProof, redTests: redTestChanges, card, base: baseRef, head: candidateSha, changedPaths, diff, priorFindings, delta, advisoryNotes, round: decisionNo, maxRounds: Math.max(maxDecisionsNo, decisionNo), ...(baseSyncDecision ? { baseSync: true } : {}) });
  let panel: PanelResult | undefined;
  // Whether the reviewer process returned: a failure after that point is a lost result (charged as a no-verdict, the
  // reviewer ran), a failure before it a dispatch that never happened (released, nothing spent).
  let reviewerRan = false;
  const runner: Runner = async (command, args, options) => {
    const receipt = await deps.callAsyncRunner(command, args, options);
    reviewerRan = true;
    return receipt;
  };
  let lost: Error | undefined;
  try {
    // The formal review is never fanned out: one exhaustive pass per decision.
    panel = await runReviewPanel({ runner, command: cfg.command, perspectives: [], promptFor, vars: { schema, cwd, base: baseRef, head: candidateSha, card: card.id, ...(effort ? { effort } : {}) }, cwd, timeoutMs: cfg.timeoutMs, shell: cfg.shell, reviewDir, fileStem, head: candidateSha, reviewer: cfg.reviewer, changedPaths, changedLines, policyHash: hash, codexExec: isCodexExec(cfg.command) });
  } catch (err) {
    if (reviewerRan) lost = err as Error;
    else {
      // A dispatch that failed before any receipt. The failure is retained next to the reservation first (no lock needed),
      // naming the pool request it was admitted under, so the next command can finish what this cleanup cannot; the pool
      // request is cancelled next (a review that never ran holds no result to look up); the reservation is released last,
      // and only once the cancellation landed: a reservation whose request could not be cancelled stays, with its marker,
      // as the recoverable state `releaseFailedReservation` settles. None of it masks the dispatch error.
      try {
        writeRetainedJson(failedMarkerPath(reviewDir, fileStem), { invocationId, candidateSha, at: deps.clock(), error: (err as Error).message, key, seq: admittedSeq });
      } catch {
        /* the release below, or the expiry of the reservation, covers a marker that could not be written */
      }
      let cancelled = false;
      try {
        deps.queue.cancel(key, `formal review did not run: ${(err as Error).message}`, deps.clock());
        cancelled = true;
      } catch {
        /* the next command cancels the request from the marker before it releases the reservation */
      }
      if (cancelled) {
        try {
          releaseReservation(deps, goal, card, invocationId);
        } catch {
          /* the retained failure releases it on the next command */
        }
      }
      throw err;
    }
  }
  const after = deps.clock();
  const outcome: PanelResult['outcome'] = panel?.outcome ?? 'no-verdict';
  const runStatus: PanelResult['runStatus'] = panel?.runStatus ?? 'malformed';
  const reasons = panel?.reasons ?? [`the reviewer ran but its result was lost: ${lost?.message ?? 'retention failed'}`];
  const decided = outcome === 'pass' || outcome === 'block';
  // Keep the reviewer's own binding: an explicit sha or branch that is not this candidate is a stale verdict, never a pass.
  const verdict: Verdict | undefined = decided && panel?.verdict ? bindVerdict(panel.verdict, candidateSha, card.id, panel.runStatus) : undefined;
  const classified = classifyFormal(deps, card, candidateSha, verdict, outcome, runStatus, reasons);
  // Timed from the clock after the run: a review can outlast the hold it reports.
  const holdUntil = classified.outcome === 'quota-hold' ? addMs(after, panel?.retryAfterMs ?? DEFAULT_QUOTA_HOLD_MS) : undefined;
  const result: FormalResult = { invocationId, fileStem, reviewDir, candidateSha, candidateDigest, changedPaths, seen, decision: decisionNo, secondPass, held, policyHash: hash, deltaPaths: delta?.changedPaths, requestedAt: now, at: after, verdict, classified, advisory: panel?.advisory ?? [], verdictRef: panel?.verdictRef, logRef: panel?.logRef, durationMs: panel?.durationMs ?? 0, receiptSha256: panel?.receiptSha256 ?? '', holdUntil, reviewer: cfg.reviewer, effort, ...(baseSyncDecision ? { baseSync: true } : {}), timeoutMs: cfg.timeoutMs };
  // The complete result is published next to its verdict, atomically, before the pool request is settled and the decision
  // committed: a later step that does not land is redone from the envelope (`retainedFormalResult`), never from the log.
  publishEnvelope(result, key, admittedSeq, outcome, runStatus, reasons, panel?.retryAfterMs);
  settlePoolRequest(deps, key, admittedSeq, holdUntil, panel?.verdictRef, after);
  return commitFormalResult(deps, goal, card, persisted, result);
}

/**
 * The pool request of a formal review is completed (or held) once, and only the request the review was admitted under:
 * a request under the same reusable key with another queue sequence belongs to a later attempt of the candidate and is
 * left alone (a recovery without a sequence, from a reservation that left no envelope, settles by key). A request already
 * completed or cancelled is left alone; one on hold whose bookkeeping did not finish (the slot still held, the pool
 * deadline not persisted) is held again with its own deadline, which `ReviewQueue.hold` applies idempotently.
 */
function settlePoolRequest(deps: FormalReviewDeps, key: string, seq: number | undefined, holdUntil: string | undefined, verdictRef: string | undefined, at: string): void {
  const request = deps.queue.get(key);
  if (!request) return;
  if (seq !== undefined && request.seq !== seq) return;
  if (request.state === 'completed' || request.state === 'cancelled') return;
  if (request.state === 'retry-after') {
    if (holdUntil) deps.queue.hold(key, request.retryAfter ?? holdUntil, 'reviewer reported rate limit/quota (hold bookkeeping finished on recovery)', at);
    return;
  }
  if (holdUntil) deps.queue.hold(key, holdUntil, 'reviewer reported rate limit/quota', at);
  else deps.queue.complete(key, verdictRef ?? 'no-verdict', at);
}

/** The R3 classification of a verdict document against the candidate: a stale sha or branch is never a pass. */
function classifyFormal(deps: FormalReviewDeps, card: Card, candidateSha: string, verdict: Verdict | undefined, outcome: PanelResult['outcome'], runStatus: PanelResult['runStatus'], reasons: string[]): ClassifiedVerdict {
  let classified: ClassifiedVerdict;
  if (outcome === 'quota-hold') classified = { outcome: 'quota-hold', mergeBlocking: false, runStatus: 'tool_error', reasons, stale: false };
  else if (!verdict) classified = { outcome: 'no-verdict', mergeBlocking: false, runStatus, reasons: reasons.length ? reasons : ['missing or malformed verdict; never pass'], stale: false };
  else classified = classifyVerdict(verdict, { tier: card.tier, gateRequired: deps.config.gateRequired });
  if (verdict) classified = staleVerdict(verdict, candidateSha, card.id) ?? classified;
  return classified;
}

/**
 * The result retained for a pending formal reservation of this card whose reviewer finished but whose commit did not
 * land: the complete result envelope published at completion, or a no-verdict when the reservation is older than the
 * reviewer timeout and the grace and left no envelope, together with the snapshot the reviewer received and the pool
 * request to settle (the envelope's, else the key of the reservation's own base, policy version and reviewer, never the
 * configuration current at recovery time). Undefined while the reviewer is still running.
 */
function retainedFormalResult(deps: FormalReviewDeps, goal: Goal, card: Card, persisted: CardRun, reviewDir: string): RetainedFormalResult | undefined {
  // Any pending formal reservation of the card whose complete result envelope was published, whatever the candidate:
  // a result for a candidate the author replaced meanwhile is committed as history by `commitReviewed`, never left in
  // flight. Without an envelope the reservation is a review still finishing until it is older than the reviewer
  // timeout and the grace (from its request when no log exists, from the log otherwise): then the result is
  // unrecoverable and charged as a no-verdict (the reviewer ran, or nothing says it did not: a dispatch that failed
  // before any receipt leaves its own marker and is released by `releaseFailedReservation`).
  const pending = persisted.review.invocations.find((i) => i.outcome === 'pending' && r3Stem(i.invocationId) !== undefined);
  const fileStem = pending && r3Stem(pending.invocationId);
  if (!pending || fileStem === undefined) return undefined;
  const logRef = path.join(reviewDir, `${fileStem}.log`);
  const candidateSha = pending.candidateSha ?? pending.candidateDigest;
  const candidateDigest = pending.candidateDigest;
  const at = deps.clock();
  const envelope = readCompleteEnvelope(reviewDir, fileStem, pending);
  if (!envelope) {
    if (existsSync(failedMarkerPath(reviewDir, fileStem)) && !existsSync(logRef)) return undefined;
    const since = existsSync(logRef) ? statSync(logRef).mtimeMs : Date.parse(pending.requestedAt);
    const age = existsSync(logRef) ? Date.now() - since : Date.parse(at) - since;
    // The timeout the reservation recorded, whatever the configuration says now; a reservation written before the field
    // is reconciled against the live timeout of the reviewer it names (card T0-R3-RECONCILE-TIMEOUT).
    if (age <= (pending.timeoutMs ?? formalReviewerFor(deps, pending.reviewer).timeoutMs) + RECONCILE_GRACE_MS) return undefined;
    const classified = classifyFormal(deps, card, candidateSha, undefined, 'no-verdict', 'malformed', [existsSync(logRef) ? 'the reviewer ran but no result envelope was published' : 'no result and no receipt within the reviewer timeout and the grace']);
    const key = reviewRequestKey({ repository: goal.repository, candidateDigest, base: pending.base, policyVersion: pending.policyVersion, reviewer: pending.reviewer });
    return { invocationId: pending.invocationId, fileStem, reviewDir, candidateSha, candidateDigest, seen: {}, decision: pending.decision, secondPass: pending.secondPass, held: pending.held, policyHash: pending.policyHash, requestedAt: pending.requestedAt, at, verdict: undefined, classified, advisory: [], logRef: existsSync(logRef) ? logRef : undefined, durationMs: 0, receiptSha256: '', reviewer: pending.reviewer, effort: pending.effort, baseSync: pending.baseSync, timeoutMs: pending.timeoutMs, retained: true, key };
  }
  // The envelope is the whole result: its outcome, status and, for a decided outcome, the verdict it was classified from.
  // The sidecar beside it is retained evidence, never read back for a decision.
  const verdictFile = path.join(reviewDir, `${fileStem}.json`);
  const verdict: Verdict | undefined = envelope.verdict ? bindVerdict(envelope.verdict, candidateSha, persisted.cardId, envelope.verdict.run_status ?? 'success') : undefined;
  const classified = classifyFormal(deps, card, candidateSha, verdict, envelope.outcome, envelope.runStatus, envelope.reasons);
  // A recovered hold keeps the deadline the envelope recorded (from its completion, never from the recovery).
  const holdUntil = classified.outcome === 'quota-hold' ? (envelope.holdUntil ?? addMs(envelope.at, envelope.retryAfterMs ?? DEFAULT_QUOTA_HOLD_MS)) : undefined;
  return { invocationId: pending.invocationId, fileStem, reviewDir, candidateSha, candidateDigest, changedPaths: envelope.changedPaths, seen: envelope.seen, decision: pending.decision, secondPass: pending.secondPass, held: pending.held, policyHash: pending.policyHash ?? envelope.policyHash, deltaPaths: envelope.deltaPaths, requestedAt: pending.requestedAt, at, verdict: classified.outcome === 'quota-hold' ? undefined : verdict, classified, advisory: envelope.advisory, verdictRef: existsSync(verdictFile) ? verdictFile : undefined, logRef: existsSync(logRef) ? logRef : undefined, durationMs: envelope.durationMs, receiptSha256: envelope.receiptSha256, holdUntil, reviewer: pending.reviewer, effort: pending.effort, baseSync: pending.baseSync, timeoutMs: pending.timeoutMs, retained: true, key: envelope.key, seq: envelope.seq };
}

/**
 * A pending reservation whose dispatch failed before the reviewer ran (retained as `<stem>.failed.json`, no log) is
 * released here when the release at the time was refused or withheld, so the card is never left with a review in
 * flight that never ran; the reviewer is dispatched again by the admission that follows. The pool request the failed
 * dispatch was admitted under (named by the marker with its queue sequence) is cancelled first, when it is still that
 * request and still open, so the request of a reviewer that never started is never joined as a running review; a
 * cancellation that fails keeps the reservation for the next command.
 */
function releaseFailedReservation(deps: FormalReviewDeps, goal: Goal, card: Card, persisted: CardRun, reviewDir: string): CardRun {
  const markerOf = (i: ReviewInvocation) => failedMarkerPath(reviewDir, r3Stem(i.invocationId)!);
  const failed = persisted.review.invocations.filter((i) => i.outcome === 'pending' && r3Stem(i.invocationId) !== undefined && existsSync(markerOf(i)) && !existsSync(path.join(reviewDir, `${r3Stem(i.invocationId)}.log`)));
  if (!failed.length) return persisted;
  const releasable = failed.filter((i) => {
    let marker: { key?: unknown; seq?: unknown } | undefined;
    try {
      marker = JSON.parse(readFileSync(markerOf(i), 'utf8')) as { key?: unknown; seq?: unknown };
    } catch {
      marker = undefined;
    }
    // A marker from before the binding names no request: nothing to cancel, the reservation is released.
    if (typeof marker?.key !== 'string' || typeof marker.seq !== 'number') return true;
    const request = deps.queue.get(marker.key);
    if (!request || request.seq !== marker.seq || request.state === 'completed' || request.state === 'cancelled') return true;
    try {
      deps.queue.cancel(marker.key, `formal review ${i.invocationId} did not run`, deps.clock());
      return true;
    } catch {
      return false;
    }
  });
  if (!releasable.length) return persisted;
  const ids = new Set(releasable.map((i) => i.invocationId));
  // Only an entry still pending on the locked record is released (one decided meanwhile keeps its decision), and only a
  // released entry is journaled.
  const released: ReviewInvocation[] = [];
  const next = deps.updateRun(goal.id, card.id, (current) => {
    const latest = current ?? persisted;
    released.length = 0;
    released.push(...latest.review.invocations.filter((i) => ids.has(i.invocationId) && i.outcome === 'pending'));
    return { ...latest, review: { ...latest.review, invocations: latest.review.invocations.filter((i) => !(ids.has(i.invocationId) && i.outcome === 'pending')) } };
  });
  for (const i of released) deps.journal(goal.id).append({ type: 'REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { invocationId: i.invocationId, reviewer: i.reviewer, candidateDigest: i.candidateDigest, outcome: 'no-verdict', decision: 'released: the dispatch failed before the reviewer ran', findings: [], reraised: [], resolved: [], policyHash: i.policyHash } });
  return next;
}

/**
 * Commit a formal result (a live one, or one retained by a reservation whose commit lost the lock): the decision,
 * the findings and the state from the ledger locked at completion, the canonical document for a committed decision,
 * and the journal event.
 */
function commitFormalResult(deps: FormalReviewDeps, goal: Goal, card: Card, persisted: CardRun, r: FormalResult): { run: CardRun; classified: ClassifiedVerdict; verdict?: Verdict; advisory: string[]; verdictRef?: string; logRef?: string; durationMs: number; receiptSha256: string; reviewer: string } {
  const { invocationId, fileStem, reviewDir, candidateSha, candidateDigest, seen, verdict, classified, advisory, holdUntil, reviewer } = r;
  const after = r.at;
  const evidenceEntry = { id: r3EvidenceId(fileStem), kind: 'artifact' as const, createdAt: after, candidateDigest, note: `formal review ${reviewer} ${classified.outcome}${r.retained ? ' (committed from the retained verdict)' : ''}: ${classified.reasons.join(' | ')}`.slice(0, 500) };
  const dropReservation = (x: CardRun): ReviewLedger => ({ ...x.review, invocations: x.review.invocations.filter((i) => i.invocationId !== invocationId) });
  // The held findings this decision re-raises, from the set fixed at dispatch (card T1-EFF-R3-PROGRESS-2; a reservation
  // written before the field is judged on the record at completion); a base-sync decision keeps the second-block stop.
  // Only a finding that blocks under the active gate can repeat: without gateRequired a standards-only re-raise is a second
  // opinion and never stops the card for a ruling.
  const blocking = (reasons: string[]) => (deps.config.gateRequired ? reasons : reasons.filter(specAxisReason));
  const repeated = (latest: CardRun): string[] | undefined => (r.baseSync ? undefined : verdict ? repeatedFindings(blocking(citedReasonsOf(verdict, r.changedPaths)), r.held ?? heldFindings(latest.findings, seen)) : []);
  const result = { classified, verdict, advisory, verdictRef: r.verdictRef, logRef: r.logRef, durationMs: r.durationMs, receiptSha256: r.receiptSha256 };
  // The decision (counters and action), the finding round and the resulting state are computed from the ledger
  // locked at completion, so a decision another completion recorded meanwhile is counted, never overwritten.
  let decision: LedgerDecision | undefined;
  const pin = pinDecided(deps, classified.outcome, reviewCheckout(deps, persisted), candidateSha);
  // The identities of the cited reasons, read before the lock (card T1-FINDING-IDENTITY); a pass cites nothing.
  const identities = verdict && (classified.outcome === 'block-defect' || classified.outcome === 'block-advisory') ? findingIdentities(deps, reviewCheckout(deps, persisted), candidateSha, citedReasonsOf(verdict, r.changedPaths)) : {};
  const committed = commitReviewed(deps,
    goal,
    card,
    persisted,
    {
      candidateDigest,
      evidence: evidenceEntry,
      reserved: (latest) => latest.review.invocations.some((i) => i.invocationId === invocationId && i.outcome === 'pending'),
      // Only the pending reservation is ever released: a decision already committed under this invocation stays with its counters.
      release: (latest) => ({ ...latest, review: { ...latest.review, invocations: latest.review.invocations.filter((i) => !(i.invocationId === invocationId && i.outcome === 'pending')) } }),
      decide: (latest) => {
        const rec = recordReviewOutcome(dropReservation(latest), { invocationId, candidateDigest, candidateSha, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer, requestedAt: r.requestedAt, ...(r.secondPass ? { secondPass: true } : {}), verdictRef: r.verdictRef, holdUntil, mergeBlocking: classified.mergeBlocking, policyHash: r.policyHash, ...(r.effort ? { effort: r.effort } : {}), ...(r.baseSync ? { baseSync: true } : {}), ...(r.timeoutMs ? { timeoutMs: r.timeoutMs } : {}), ...(r.decision ? { decision: r.decision } : {}), ...(r.held ? { held: r.held } : {}), ...(advisory.length ? { advisory } : {}) }, classified, verdict, 0, repeated(latest), admittedDecisions(latest.continuations));
        decision = rec.decision;
        // Findings: every cited reason of a block (root or axis, advisory included) is recorded; a pass resolves the stage's open ones the reviewer received.
        // A routed skip is not a decision on the findings: it records and resolves nothing.
        const decidedOutcome = classified.outcome === 'block-defect' || classified.outcome === 'block-advisory' ? 'block' : classified.outcome === 'pass' ? 'pass' : 'no-verdict';
        const findingsInput: RecordFindingsInput = { stage: 'formal', round: rec.ledger.substantiveDecisions, candidateSha, at: after, outcome: decidedOutcome, reasons: decidedOutcome === 'block' && verdict ? citedReasonsOf(verdict, r.changedPaths) : [], advisory: classified.outcome === 'block-advisory', seen, deltaPaths: r.deltaPaths, identities };
        const withDecision = (x: CardRun): CardRun => ({ ...x, review: rec.ledger });
        return {
          findingsInput,
          history: withDecision,
          commit: (x) => {
            let next = withDecision(x);
            switch (rec.decision.action) {
              case 'review-fix': {
                // The review budget, not the ladder, paid for this block: the episode reopens and the repair is the next attempt.
                const effort = x.effort ? reopenAfterReviewBlock(x.effort, classified.reasons[0] ?? 'review block') : x.effort;
                next = { ...next, state: 'REVIEW_FIX', effort, dodReceipt: undefined, blocker: undefined, blockedReceipt: keepReceipt(x, { stage: 'formal', candidateSha }) };
                break;
              }
              case 'stop-review': {
                const stop = makeStop('review', withContest(rec.decision.detail, next.findings), reviewNextAction(card.id, next.review, 'return the retained verdict evidence for human adjudication; no counter reset'), { at: after, global: false });
                next = { ...next, state: 'STOP', stop };
                break;
              }
              case 'wait-quota':
                next = { ...next, state: 'WAIT' };
                break;
              default:
                next = { ...next, state: 'SHIP' };
            }
            return next;
          },
        };
      },
      event: (status, found) => ({ type: 'REVIEW_DECIDED', data: { invocationId, reviewer, candidateDigest, outcome: classified.outcome, mergeBlocking: classified.mergeBlocking, decision: discardedDecision(status) ?? decision?.action, runStatus: classified.runStatus, reasons: classified.reasons, advisory, findings: found.raised, reraised: found.reraised, resolved: found.resolved, verdictRef: r.verdictRef, receiptSha256: r.receiptSha256, durationMs: r.durationMs, holdUntil, retained: r.retained || undefined, policyHash: r.policyHash, secondPass: r.secondPass || undefined, ...pin } }),
    },
    after,
  );
  // The canonical document the ship paths read is published only for a successful, non-stale decision committed on the
  // current candidate; an advisory block is published as a consistent pass with every finding under `advisory`.
  const publishable = committed.status === 'committed' && verdict !== undefined && !classified.stale && classified.runStatus === 'success' && (classified.outcome === 'pass' || classified.outcome === 'block-defect' || classified.outcome === 'block-advisory');
  let publication: { published: boolean; error?: string } | undefined;
  if (publishable && verdict) {
    try {
      publishCanonical(card, reviewDir, verdict, classified.outcome === 'block-advisory', invocationId, r.policyHash, reviewer);
      publication = { published: true };
    } catch (err) {
      // The decision is committed either way: the event below records that the document did not land, and the gate
      // repairs it from the envelope before the ship (`repairCanonical`).
      publication = { published: false, error: (err as Error).message };
    }
  }
  // The owed REVIEW_DECIDED is appended after the commit, with the publication this command alone knows (card T0-JOURNAL-FAULT-EVENTS).
  deps.deliverOwed(goal, card, committed.run, { keys: [committed.owedKey], extra: { canonicalPublished: publication?.published, publicationError: publication?.error } });
  return { run: committed.run, ...result, reviewer };
}
