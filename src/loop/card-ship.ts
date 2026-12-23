/**
 * The SHIP step of a card run: the gates before the ship call, the ship call with its recorded intent, and what a thrown
 * ship leaves.
 */
import { reviewRequestKey } from '../core/review-policy.ts';
import { hasUnreconciledRerun } from '../core/ci-policy.ts';
import { makeStop } from '../core/stop.ts';
import { type CardRun, operationIdOf, type Card, type Goal, type OperationRecord, type ReviewRequest } from '../core/types.ts';
import { FencedError, resourceKeys } from '../coordination/lease.ts';
import { OPEN_PAST_INTENT_STATUSES } from '../coordination/reconcile.ts';
import { thrownText, type ShipResult } from '../delivery/ship.ts';
import { shellArg } from '../delivery/worktree.ts';
import { policyHash } from '../review/pre-review.ts';
import { currentActor } from '../state/journal.ts';
import type { CardDirective, CardHost } from './card-host.ts';
import { type ReviewCommonDeps, admitReview, attemptProof, collectDelta, contractChanged, invocationBlocking, lastFormalInvocation, lastReviewedSha, preReviewEligibility, revalidateReloaded, reviewCheckout, reviewPolicy, ruledPass } from './card-review-common.ts';
import { type PreReviewDeps, preReviewGate } from './card-pre-review.ts';
import { type FormalGateDeps, formalReviewGate } from './card-formal-gate.ts';
import { ownerEnded } from './wait-text.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type ShipDeps = Pick<CardHost, 'repo' | 'config' | 'paths' | 'store' | 'leases' | 'queue' | 'ops' | 'git' | 'shipPath' | 'allowShip' | 'clock' | 'journal' | 'save' | 'waitOn' | 'updateRun' | 'owe' | 'owedWith' | 'deliverOwed' | 'shipBindings' | 'applyShipResult'> & ReviewCommonDeps & PreReviewDeps & FormalGateDeps;

/**
 * The directive for a review checkout whose HEAD is not the bound candidate, when the candidate's latest R3 decision is an
 * advisory block; undefined otherwise, or when HEAD cannot be read. A pass ships as before, and so does a ruled pass, the
 * standing decision whatever invocation follows it (owner's ruling).
 */
function movedHead(deps: ShipDeps, card: Card, run: CardRun): CardDirective | undefined {
  const sha = run.candidate?.sha;
  if (!deps.repo.isGit || sha === undefined || ruledPass(run)) return undefined;
  const decided = [...run.review.invocations].reverse().find((i) => i.candidateDigest === run.candidate?.digest && (i.outcome === 'pass' || i.outcome === 'block'));
  if (decided?.outcome !== 'block' || invocationBlocking(deps, run, card, decided)) return undefined;
  let head: string;
  try {
    head = deps.git.head(reviewCheckout(deps, run));
  } catch {
    return undefined;
  }
  if (head === sha) return undefined;
  return { kind: 'wait', cardId: card.id, on: 'candidate-moved', pollSeconds: 0, narration: `Nothing was shipped: the checkout HEAD ${head.slice(0, 12)} is not the bound candidate ${sha.slice(0, 12)}. If the new commit fixes an advisory R3 finding, run \`aidlc card withdraw ${card.id} --cause "<finding>"\`, then \`aidlc card next ${card.id}\` to record the repair; otherwise check out the candidate ${sha.slice(0, 12)} and run \`aidlc card next ${card.id}\` again.` };
}

/** Ship the candidate, or with `resume` call `resumeCi` on that PR under the same checks and fence, with no review step (card T0-SHIP-CI-WAIT-RESUME). */
export function ship(deps: ShipDeps, goal: Goal, card: Card, run: CardRun, resume?: number): { run: CardRun; directive: CardDirective } {
  const now = deps.clock();
  // R4: the policy is read before the gates, which can record a hand-off, so a failed read refuses with nothing recorded.
  const policy = reviewPolicy(deps, reviewCheckout(deps, run), run.base?.oid ?? deps.config.base, run.candidate?.sha ?? 'HEAD');
  if (hasUnreconciledRerun(run.ci)) {
    return deps.waitOn(run, card, 'ci-rerun', 90, 'A CI rerun is persisted but not reconciled; look it up (aidlc card ci-reconcile) before shipping again.');
  }
  // R2: a fresh pre-review pass for this candidate is required before any ship is issued. The gate may have
  // written the run (a dropped abandoned round, a recorded hand-off): the ship continues from that record.
  const gate = preReviewGate(deps, goal, card, run);
  if (gate.directive) return { run: gate.run, directive: gate.directive };
  run = gate.run;
  // The gate may have reloaded the run from the locked record (a dropped round, a recorded hand-off): a stop or a
  // lost candidate recorded meanwhile is honoured here, before any further write or external effect.
  const reloaded = revalidateReloaded(deps, card, run, true);
  if (reloaded) return { run, directive: reloaded };
  // R3 as a command: a fresh formal pass for this candidate before any ship is issued.
  const formal = formalReviewGate(deps, goal, card, run);
  if (formal) return formal;
  // After an advisory R3 block, a HEAD R3 never read is not shipped (card T0-ADVISORY-WITHDRAW R3). Nothing is written, so the
  // stale verdict spends no retry; a HEAD read that throws ships as before.
  const moved = movedHead(deps, card, run);
  if (moved) return { run, directive: moved };
  if (!deps.allowShip) {
    const next = deps.save({ ...run, state: 'SHIP', blocker: 'driver-ship-boundary' });
    return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'driver-ship-boundary', pollSeconds: 90, narration: 'Shipping requires a separate operator invocation outside aidlc run.' } };
  }
  // A ship-path decision is bound here, before any intent: the policy in force (R8) and the delta since the formal stage's
  // last reviewed candidate (R9); a delta above the cap refuses the dispatch with nothing recorded.
  const bindings = deps.shipBindings(run, policy);
  const text = resume === undefined && run.mode === 'remote' && run.candidate ? attemptProof(deps.paths.evidence, goal.id, card, run, run.candidate.sha, run.candidate.digest, 'pr-summary') : undefined; // a changed or missing file throws before the intent
  // Fence and record intent before the external mutation, in one section of the card lease lock, the lock the takeover's
  // ledger check holds: an intent recorded first refuses the takeover, a takeover first fences this ship before any intent.
  const cardKey = resourceKeys.card(deps.repo.key, card.id);
  const candidateDigest = run.candidate?.digest ?? 'unknown';
  const intent = { kind: 'merge' as const, goalId: goal.id, cardId: card.id, target: deps.config.base, candidateDigest, ownerGeneration: run.ownerGeneration ?? 0 };
  let duplicate: OperationRecord | undefined;
  let op: OperationRecord | undefined;
  // Whether this call recorded the intent; an intent taken over from an earlier ship that failed before its dispatch is not
  // this call's to cancel (card T0-OP-INTENT-DUP).
  let recorded = false;
  try {
    deps.leases.update(cardKey, (lease) => {
      if (run.ownerGeneration !== undefined) deps.leases.fence(cardKey, run.ownerGeneration, currentActor(), now);
      duplicate = deps.ops.findDuplicate({ ...intent, timeoutMs: 1 });
      if (!duplicate || !OPEN_PAST_INTENT_STATUSES.includes(duplicate.status)) {
        // The earliest `intended` merge intent of this goal, card, target, candidate and owner generation is the one an earlier
        // ship recorded and never dispatched: this ship continues under it instead of recording a second one.
        op = deps.ops
          .list({ goalId: goal.id, cardId: card.id, kind: 'merge', status: 'intended' })
          .find((r) => r.target === intent.target && r.candidateDigest === candidateDigest && r.ownerGeneration === intent.ownerGeneration);
        if (!op) {
          op = deps.ops.recordIntent({ ...intent, timeoutMs: 60 * 60 * 1000, effects: resume === undefined ? ['push', 'pr', 'review', 'ci', 'merge'] : ['ci', 'merge'] }, now);
          recorded = true;
        }
      }
      return lease;
    });
  } catch (err) {
    if (!(err instanceof FencedError)) throw err;
    const stop = makeStop('ownership', err.message, 'revalidate ownership; a stale generation cannot commit an admitted effect', { at: now });
    const stopped = deps.save({ ...run, state: 'STOP', stop });
    return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
  }
  if (!op) {
    return deps.waitOn(run, card, `operation:${duplicate!.id}`, 60, `A ship for this candidate is already ${duplicate!.status} (${duplicate!.id}); reconcile it instead of launching a second one.`);
  }
  const opId = op.id;
  if (recorded || !deps.journal(goal.id).readAll().some((e) => e.type === 'OPERATION_INTENT' && operationIdOf(e.data) === opId)) {
    deps.journal(goal.id).append({ type: 'OPERATION_INTENT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, kind: 'merge', candidateDigest } });
  }
  // Shared review admission (MS3): one request per candidate/base/policy/reviewer. A resume makes no review request (R4).
  const parts = { repository: goal.repository, candidateDigest, base: deps.config.base, policyVersion: deps.config.reviewPolicyVersion, reviewer: deps.config.reviewer };
  const requester = `${goal.id}:${card.id}`;
  const key = resume !== undefined ? undefined : reviewRequestKey({ ...parts, stage: 'ship' });
  if (key !== undefined) {
  // The key without the stage is a formal request's, or one an earlier version's ship shared with it (card T0-SHIP-REQUEST-STAGE).
  const sharedKey = reviewRequestKey(parts);
  const shared = deps.queue.get(sharedKey);
  // The holder of a running request settles it; once that process has ended, only `aidlc review release` frees its slot.
  const joinRunning = (on: string, { slotOwner }: ReviewRequest) => deps.waitOn(run, card, `review:${on}`, 60, ownerEnded(slotOwner)
    ? `A matching review still holds its slot in the shared pool, but the process that holds it (pid ${slotOwner.pid}) has ended, so waiting does not free it. Free it with \`aidlc review release ${shellArg(on, process.platform)} --reason "<why>"\`, then run \`aidlc card next ${card.id}\`.`
    : 'A matching review is already running in the shared pool; join it instead of launching another.');
  if (shared?.state === 'running') {
    if (recorded) deps.ops.markResult(op.id, 'cancelled', { error: 'joined running review request' }, now);
    return joinRunning(sharedKey, shared);
  }
  if ((shared?.state === 'queued' || shared?.state === 'retry-after') && shared.requesters.every((r) => r === requester)) deps.queue.cancel(sharedKey, 'superseded by the ship request of the same candidate', now);
  let enq = deps.queue.enqueue({ ...parts, pool: goal.reviewPool, stage: 'ship', requester, deadline: run.deadline, now });
  if (enq.status === 'completed') {
    // Same candidate shipped again (no-verdict retry or CI rerun): the request is requeued in order; the
    // ledger's allowances (one no-verdict retry, one rerun) decide whether it may run at all.
    enq = { status: 'enqueued', request: deps.queue.requeue(key, now, run.deadline) };
  }
  deps.journal(goal.id).append({ type: 'REVIEW_REQUESTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, status: enq.status } });
  if (enq.status === 'joined' && enq.request.state === 'running') {
    if (recorded) deps.ops.markResult(op.id, 'cancelled', { error: 'joined running review request' }, now);
    return joinRunning(key, enq.request);
  }
  const admit = admitReview(deps, goal, card, key, now);
  // `admitReview` asks with its key, so an admission is always this request's own.
  if (admit.status !== 'admitted') {
    if (recorded) deps.ops.markResult(op.id, 'cancelled', { error: `review not admitted: ${admit.status}` }, now);
    const until = admit.status === 'reset-pending' ? ` until ${admit.resetAt}` : admit.status === 'behind' ? ` the request of ${admit.ahead.requesters.join(', ')}` : '';
    return deps.waitOn(run, card, `review-pool:${goal.reviewPool}:${admit.status}`, 120, `Review pool ${goal.reviewPool} is ${admit.status}${until}; waiting holds no active slot. Continue independent work within limits.`);
  }
  try {
    deps.journal(goal.id).append({ type: 'REVIEW_ADMITTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, seq: admit.request.seq } });
  } catch (err) {
    // Nothing is dispatched: the admitted request is cancelled so its slot is freed, and the append's error is the caller's.
    // The merge intent stays `intended` (the next ship continues under it); a cancellation that fails leaves the request running.
    try {
      deps.queue.cancel(key, `ship not dispatched: ${(err as Error).message}`, now);
    } catch {
      /* the append's error is reported; the request stays running */
    }
    throw err;
  }
  }
  // The record is re-read under the card-run lock right before the external effect: the candidate this ship was issued
  // for must still be the record's, with its receipts, no stop, no round or decision reserved meanwhile and the same
  // owner generation; anything else cancels the intent and the pool request and sends the caller back to `card next`.
  let armed: CardRun;
  try {
    armed = deps.updateRun(goal.id, card.id, (current) => current ?? run);
  } catch (err) {
    // Nothing was dispatched: the intent and the pool admission are withdrawn, each step on its own so none masks the
    // failure or skips the next; the failure is the caller's.
    const reason = `ship not dispatched: ${(err as Error).message}`;
    try {
      deps.ops.markResult(op.id, 'cancelled', { error: reason }, now);
    } catch {
      /* the operation is reconciled from the ledger */
    }
    try {
      deps.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, status: 'cancelled', reason: (err as Error).message } });
    } catch {
      /* the journal is reconciled from the ledger */
    }
    try {
      if (key !== undefined) deps.queue.cancel(key, reason, now);
    } catch {
      /* the request is reconciled from the pool */
    }
    throw err;
  }
  const drift = shipDrift(deps, card, armed, run);
  if (drift) {
    // Nothing is dispatched: the intent and the pool admission are withdrawn, each step on its own so none skips the
    // next or hides the drift; a step that failed is named in the directive and reconciled from its ledger.
    const failures: string[] = [];
    try {
      deps.ops.markResult(op.id, 'cancelled', { error: `ship not dispatched: ${drift}` }, now);
    } catch (err) {
      failures.push(`operation ${op.id} not marked cancelled (${(err as Error).message})`);
    }
    try {
      deps.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, status: 'cancelled', reason: drift } });
    } catch (err) {
      failures.push(`journal not appended (${(err as Error).message})`);
    }
    try {
      if (key !== undefined) deps.queue.cancel(key, `ship not dispatched: ${drift}`, now);
    } catch (err) {
      failures.push(`pool request ${key} not cancelled (${(err as Error).message})`);
    }
    const cleanup = failures.length ? ` Cleanup left to reconcile: ${failures.join('; ')}.` : '';
    if (armed.stop || armed.state === 'STOP') {
      const stop = armed.stop ?? makeStop('card', drift, 'inspect the card run record', { at: now, global: false });
      return { run: armed, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    return { run: armed, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The card run changed after the ship gate (${drift}); nothing was dispatched. Run \`aidlc card next ${card.id}\` again.${cleanup}` } };
  }
  deps.ops.markIssued(op.id, undefined, now);
  deps.journal(goal.id).append({ type: 'OPERATION_ISSUED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id } });
  let result: ShipResult;
  try {
    // `assess` stops a CI WAIT whose ship path has no `resumeCi` (card T0-SHIP-CI-WAIT-GUARDS R4), so a resume has one here.
    result = resume !== undefined ? deps.shipPath.resumeCi!({ cardId: card.id, base: deps.config.base, mode: armed.mode, candidateSha: armed.candidate?.sha, mergeBy: armed.deadline, ...(armed.ciWait?.queued ? { queued: true } : {}) }, resume) : deps.shipPath.ship({ cardId: card.id, base: deps.config.base, mode: armed.mode, skipRed: !card.tdd, timeoutMs: 60 * 60 * 1000, candidateSha: armed.candidate?.sha, ...(text === undefined ? {} : { prSummary: { text, sha: run.candidate!.sha } }), ...(ruledPass(armed) ? { blockLifted: true } : {}) });
  } catch (err) {
    settleThrownShip(deps, goal, card, op.id, key, err);
    throw err;
  }
  return deps.applyShipResult(goal, card, armed, result, op.id, key ?? '', candidateDigest, bindings, resume);
}

/**
 * A ship that threw (card T0-SHIP-THROW-SLOT) no longer runs, so its slot is free, and its push, PR or merge may have landed, so
 * its operation is UNKNOWN until it is looked up. Each step runs whatever the others do, since one failed write must not keep the
 * slot or replace the thrown value, and each failure leaves what recovers it: the owed result for the next command, an `issued`
 * operation for `aidlc ops reconcile`, a running request for `aidlc review release`.
 */
function settleThrownShip(deps: ShipDeps, goal: Goal, card: Card, operationId: string, key: string | undefined, thrown: unknown): void {
  const error = `ship threw: ${thrownText(thrown)}`;
  const result = deps.owe(goal, 'OPERATION_RESULT', { operationId, status: 'UNKNOWN', outcome: 'ship-threw' });
  const attempt = (step: () => void): boolean => {
    try {
      step();
      return true;
    } catch {
      return false;
    }
  };
  const owed = attempt(() => deps.updateRun(goal.id, card.id, (run) => ({ ...run!, journalOwed: deps.owedWith(goal.id, run!, result) })));
  attempt(() => deps.ops.markResult(operationId, 'UNKNOWN', { error }, deps.clock()));
  attempt(() => key !== undefined && deps.queue.cancel(key, error, deps.clock()));
  attempt(() => {
    if (owed) deps.deliverOwed(goal, card, deps.store.getCardRun(goal.id, card.id)!, { keys: [result.key] });
    else deps.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: result.data });
  });
}

/**
 * What binds a ship-path decision at dispatch (its reviewer receives no prompt): the sha256 of the REVIEW.md in force (`policy`, the text ship() read, else read here), recorded
 * when the verdict document names no `policy_hash`, and the paths of the delta since the candidate the formal stage last
 * reviewed, against which its new findings are marked: none before the stage's first decision, empty for the same commit,
 * the committed diff for another commit in a git repository (a delta above the cap refuses the dispatch), none elsewhere.
 */
export function shipBindings(deps: ShipDeps, run: CardRun, policy?: string): { policyHash: string; deltaPaths?: string[] } {
  const since = lastReviewedSha(run, 'formal');
  const sha = run.candidate?.sha;
  const deltaPaths = since === undefined ? undefined : since === sha ? [] : deps.repo.isGit && sha ? collectDelta(deps, reviewCheckout(deps, run), since, sha, deps.config.formalReview.maxDiffBytes, 'formalReview.maxDiffBytes').changedPaths : undefined;
  return { policyHash: policyHash(policy ?? reviewPolicy(deps, reviewCheckout(deps, run), run.base?.oid ?? deps.config.base, sha ?? 'HEAD')), deltaPaths };
}

/** Why the record re-read before the ship dispatch is not the one the gate admitted; undefined when it still is. */
function shipDrift(deps: ShipDeps, card: Card, armed: CardRun, issued: CardRun): string | undefined {
  // An adoption committed after this ship read the run (card T0-ADOPT-EXTERNAL-MERGE-3 R10): the merge is done, nothing ships.
  if (armed.mergeVerified) return 'the merge of the card was verified meanwhile (adopt-merge)';
  if (armed.stop || armed.state === 'STOP') return `the card run was stopped (${armed.stop?.reason ?? 'STOP'})`;
  // The contract gate on the record re-read under the lock (card T0-CONTRACT-GATE-2 R5): the ship holds the card it read,
  // so a change found here is an amendment another caller recorded after the dispatch read the run.
  const amended = contractChanged(card, armed);
  if (amended.length) return `the contract of the card was amended meanwhile (${amended.join(', ')})`;
  if ((armed.candidate?.digest ?? 'unknown') !== (issued.candidate?.digest ?? 'unknown')) return `the candidate changed (${(issued.candidate?.digest ?? 'unknown').slice(0, 12)} admitted, ${(armed.candidate?.digest ?? 'none').slice(0, 12)} recorded meanwhile)`;
  if (!armed.dodReceipt || (card.tdd && !armed.redReceipt) || armed.candidate?.dirty) return 'the candidate is no longer ready (a receipt was cleared meanwhile)';
  const round = armed.preReview.rounds.find((r) => r.outcome === 'pending');
  if (round) return `a pre-review round was reserved meanwhile (${round.reservationId ?? round.requestedAt})`;
  const decision = armed.review.invocations.find((i) => i.outcome === 'pending');
  if (decision) return `a formal review was reserved meanwhile (${decision.invocationId})`;
  if (armed.ownerGeneration !== issued.ownerGeneration) return `the owner generation changed (${issued.ownerGeneration ?? 'none'} admitted, ${armed.ownerGeneration ?? 'none'} recorded meanwhile)`;
  // The review gates are recomputed on the reloaded record, not carried over from the admitted snapshot: a decision
  // recorded meanwhile moves the ledger (a block advances the cycle, and a candidate admitted on the exhausted hand-off
  // of the previous cycle holds no round in the new one), and a formal pass recorded meanwhile is not the one admitted.
  if (armed.review.substantiveBlocks !== issued.review.substantiveBlocks || armed.review.substantiveDecisions !== issued.review.substantiveDecisions) {
    return `the review ledger changed (cycle ${issued.review.substantiveBlocks}, ${issued.review.substantiveDecisions} decision(s) admitted; cycle ${armed.review.substantiveBlocks}, ${armed.review.substantiveDecisions} decision(s) recorded meanwhile)`;
  }
  const digest = armed.candidate?.digest ?? 'unknown';
  const eligibility = preReviewEligibility(deps, armed, digest);
  if (!eligibility.eligible) return `the candidate lost its pre-review eligibility (${eligibility.reason})`;
  const formal = deps.config.formalReview;
  if (formal.command.length) {
    const last = ruledPass(armed) ?? lastFormalInvocation(deps, armed.review.invocations, digest);
    const admitted = last?.outcome === 'pass' || (last?.outcome === 'block' && !invocationBlocking(deps, armed, card, last));
    if (!admitted) return `the candidate lost its formal review admission (${last?.outcome ?? 'no decision'} recorded meanwhile)`;
  }
  return undefined;
}
