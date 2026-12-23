/**
 * The assessment of a card run: the evidence from the persisted facts, the renewal of the owner's lease and the selection
 * of the state, the stop of a CI wait, the answer to a dispatch under another session's live lease and the takeover of an
 * expired lease.
 */
import { statSync } from 'node:fs';
import { REVIEW_EXHAUSTED_REASON, selectCardState, type CardDecision, type CardEvidence } from '../core/card-machine.ts';
import { settleDisputedRepair } from '../core/effort.ts';
import { reviewExhausted as reviewExhaustedOf } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import { admittedDecisions } from '../core/continuation.ts';
import { ActorIdentity, type CardRun, leaseEventFor, sameLeaseOwner, takeoverIntentFor, type Card, type Goal, type Lease, type OperationRecord, type OwedEvent, type StopRecord } from '../core/types.ts';
import { resourceKeys, type ClaimResult } from '../coordination/lease.ts';
import { OPEN_OPERATION_STATUSES } from '../coordination/reconcile.ts';
import { Journal, currentActor } from '../state/journal.ts';
import { StoreError } from '../state/store.ts';
import type { CardDirective, CardHost, DispatchWriter } from './card-host.ts';
import { type ReviewCommonDeps, blockAnswered, contractGate, invocationBlocking, reviewNextAction, withContest } from './card-review-common.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type AssessDeps = Pick<CardHost, 'config' | 'repo' | 'leases' | 'clock' | 'journal' | 'updateRun' | 'owe' | 'owedWith' | 'store' | 'save' | 'shipPath' | 'paths' | 'ops' | 'saveRun' | 'deliverState'> & ReviewCommonDeps;

/**
 * A dispatch write refused because the card lease is, at the moment of the write, a live lease of another session or host.
 * `is` tells one by identity, so a thrown value of any kind (a revoked proxy included) passes through untouched.
 */
export class ForeignLeaseError extends Error {
  private static readonly raised = new WeakSet<object>();
  readonly lease: Lease;
  constructor(lease: Lease) {
    super(`the card lease is held by session ${lease.owner.session} at generation ${lease.generation}`);
    this.lease = lease;
    ForeignLeaseError.raised.add(this);
  }
  static is(value: unknown): value is ForeignLeaseError {
    return typeof value === 'object' && value !== null && ForeignLeaseError.raised.has(value);
  }
}

/**
 * What is at `p`, links followed (card T0-PREPARE-WORKTREE R2): a directory, something else, nothing (stat reports ENOENT,
 * or ENOTDIR for a path under a file), or unknown (any other stat error, such as a denied read or an I/O error).
 */
export function pathKind(p: string): 'directory' | 'other' | 'absent' | 'unknown' {
  try {
    return statSync(p).isDirectory() ? 'directory' : 'other';
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    return code === 'ENOENT' || code === 'ENOTDIR' ? 'absent' : 'unknown';
  }
}

/**
 * The inputs of a card's state selection that are read outside its run record: the unresolved operations of the card and the
 * kind of a worktree path (read only off the dry-run ship path). Each is read on its first use and kept, so the assessments
 * that share one `SelectionFacts` select on the same reads (card T0-CONTRACT-GATE-2 R4, R3 decision 1 F1).
 */
interface SelectionFacts {
  unresolved: () => OperationRecord[];
  worktree: (p: string) => ReturnType<typeof pathKind>;
}

/**
 * A receipt cleared by a block is evidence for the same candidate, base and inputs: it is reused when the
 * unchanged candidate goes back to review with every finding of the block disputed (a formal block only
 * with a command reviewer, since a ship-path reviewer receives no notes), or when the pre-review rounds
 * of the cycle are exhausted, so the gate decides (the residual ships to R3, or the card stops).
 */
function reusableReceipt(deps: AssessDeps, run: CardRun): string | undefined {
  const kept = run.blockedReceipt;
  if (run.dodReceipt || !kept || run.candidate?.digest !== kept.candidateDigest) return undefined;
  if (kept.stage === 'formal') {
    const sha = kept.candidateSha ?? run.candidate?.sha;
    return deps.config.formalReview.command.length && sha && blockAnswered(run, { stage: 'formal', candidateSha: sha }).answered ? kept.dodReceipt : undefined;
  }
  if (kept.round !== undefined && blockAnswered(run, { stage: 'pre', cycle: kept.cycle, round: kept.round }).answered) return kept.dodReceipt;
  const cfg = deps.config.preReview;
  const blocks = run.preReview.rounds.filter((r) => r.cycle === run.review.substantiveBlocks && r.outcome === 'block').length;
  return cfg.command.length && blocks >= cfg.rounds ? kept.dodReceipt : undefined;
}

/** The inputs of the selection of `card` read outside its run record, each read on first use and kept (`SelectionFacts`). */
function selectionFacts(deps: AssessDeps, goal: Goal, card: Card): SelectionFacts {
  let unresolved: OperationRecord[] | undefined;
  const kinds = new Map<string, ReturnType<typeof pathKind>>();
  return {
    unresolved: () => (unresolved ??= deps.ops.unresolved(goal.id, card.id)),
    worktree: (p) => {
      const kind = kinds.get(p) ?? pathKind(p);
      kinds.set(p, kind);
      return kind;
    },
  };
}

/**
 * Evidence from the persisted facts alone (lease record, operation ledger, run record; no probe), the owner's lease
 * renewal and the state selection, shared by `next`, which then performs the selected state's action, and by
 * `takeover`, which persists the selected state without one. `run` is returned as this block leaves it (a merged
 * card's ownership stop reconciled, an owner's stop revalidated), `next` as the selection would save it. A dispatch
 * under another session's live card lease never reaches it: `next` returns that stop first and writes nothing.
 * `read` hands in the lease `next` read, so the dispatch decides on one read; `dry` makes no save and no journal
 * append and only selects the state; on a lease this session holds it claims nothing and selects as the renewal would.
 * `record` and `facts` are the run and the other inputs a dry assessment selects on, read by its caller, so it reads none.
 * `gated` (the dispatch of `next`) applies the contract gate to the selection this assessment makes, before any write of it
 * (card T0-CONTRACT-GATE-2 R4).
 */
export function assess(deps: AssessDeps, goal: Goal, card: Card, caller: CardRun, now: string, save: (run: CardRun) => CardRun = (run) => deps.save(run), read?: { lease: Lease | undefined; dry?: boolean; writer?: DispatchWriter; record?: CardRun; facts?: SelectionFacts; gated?: boolean }): { run: CardRun; next: CardRun; decision: CardDecision; lease: Lease | undefined; owed?: OwedEvent } {
  const dry = read?.dry ?? false;
  if (dry) save = (run) => run;
  const append = (event: Parameters<Journal['append']>[0]): void => {
    if (dry) return;
    if (read?.writer) read.writer.append(event);
    else deps.journal(goal.id).append(event);
  };
  // The stored run is the truth: a caller's snapshot (a window that kept the run it read before another session's
  // takeover, a blocking stop or a review decision landed) writes nothing back, and a stop already persisted there
  // stays. The caller's copy stands in only when no record exists yet.
  let run: CardRun = (dry ? read?.record : undefined) ?? deps.store.getCardRun(goal.id, card.id) ?? caller;
  const key = resourceKeys.card(deps.repo.key, card.id);
  const me = currentActor();
  let lease = read ? read.lease : deps.leases.read(key);
  // The selection's inputs from outside the record, each read once, where the selection first needs it; a dry assessment
  // takes its caller's.
  const facts: SelectionFacts = read?.facts ?? selectionFacts(deps, goal, card);
  // The contract gate (card T0-CONTRACT-GATE-2 R4) refuses BUILD, REVIEW_FIX and SHIP on the record just read, which every
  // save below is fenced against (`saveCardRun`, by revision). The dry assessment it asks shares this assessment's record,
  // lease, clock and `facts`, so the state it selects is the state selected below (R3 decision 1 F1: an operation that
  // completed between two ledger reads let a BUILD through). It assumes the lease renewal, the one input it cannot have
  // before the refusal; a renewal that does not land keeps an ownership stop, which selects STOP (WAIT on an unknown
  // operation), never a gated state. It saves nothing, appends nothing and renews no lease; in every other state the
  // dispatch goes on as before.
  const gate = read?.gated && !dry ? contractGate(card, run) : undefined;
  if (gate && ['BUILD', 'REVIEW_FIX', 'SHIP'].includes(assess(deps, goal, card, run, now, undefined, { lease, dry: true, record: run, facts }).decision.state)) throw new Error(gate);
  // A merged card stopped for ownership is reconciled once the blocking lease is gone (released, expired or ours):
  // the replacement session may then reclaim the card in CLOSE instead of reading the old stop forever.
  if (run.stop?.reason === 'ownership' && run.mergeVerified && (!lease || lease.released || Date.parse(lease.expiresAt) < Date.parse(now) || sameLeaseOwner(lease.owner, me))) {
    // Its CARD_STATE is owed in the write that stores CLOSE and appended once that write lands (card T0-CARD-STATE-OWED R1).
    const reconciled = deps.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'CLOSE', reason: 'ownership stop reconciled: the blocking lease is gone' });
    run = save({ ...run, state: 'CLOSE', stop: undefined, journalOwed: deps.owedWith(goal.id, run, reconciled) });
    if (!dry) deps.deliverState(goal, card, run, reconciled, read?.writer);
  }
  // An unmerged run stopped for ownership whose blocking lease is gone (absent or released; never merely expired, which
  // proves nothing) is reconciled the same way: the stop is lifted and the selection proceeds, so the claim is reachable.
  if (run.stop?.reason === 'ownership' && !run.mergeVerified && (!lease || lease.released)) {
    append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { kind: 'ownership-stop-reconciled', reason: 'the blocking lease is gone', released: Boolean(lease?.released) } });
    run = { ...run, stop: undefined, blocker: undefined };
  }
  // Heartbeat: the owner's own `card next` renews the card lease it holds at the run's generation; nothing renews
  // the goal lease. Expiry alone never proves the owner stopped; only a takeover changes the generation, and
  // that case still fails the fence in ship(). A stop caused only by the owner's own expiry is
  // revalidated by the renewal.
  let revalidatedStop = false;
  if (lease && !lease.released && sameLeaseOwner(lease.owner, me) && run.ownerGeneration === lease.generation) {
    const wasExpired = Date.parse(lease.expiresAt) < Date.parse(now);
    // A dry assessment renews nothing: it selects the state as the renewal would leave it.
    const renewal: ClaimResult = dry ? { status: 'renewed', lease } : deps.leases.claim(key, { operation: lease.operation, now });
    if (renewal.status === 'renewed') {
      read?.writer?.own();
      lease = renewal.lease;
      revalidatedStop = run.stop?.reason === 'ownership';
      if (wasExpired || revalidatedStop) append({ type: 'LEASE_RENEWED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: lease.generation, wasExpired, revalidated: revalidatedStop } });
      if (revalidatedStop) run = { ...run, stop: undefined, blocker: undefined };
    } else if (read && renewal.status === 'held') {
      // Another session took this session's expired lease before the renewal: the dispatch writes nothing.
      throw new ForeignLeaseError(renewal.lease);
    }
  }
  const ownershipCurrent = !lease || lease.released || lease.owner.session === me.session || Date.parse(lease.expiresAt) < Date.parse(now);
  const reusable = reusableReceipt(deps, run);
  if (reusable) {
    // The unchanged candidate goes back to review with its kept receipt (consumed: a later check failure never resurrects
    // it). Only when every finding of the kept block is disputed (a formal block is reused on no other ground) is the repair
    // BUILD opened after the block settled as not counted, the candidate's success standing (card T0-DISPUTE-RUNNING-ATTEMPT);
    // exhausted pre-review rounds reuse the receipt with the finding open, and settle nothing (R3 decision 1 F1).
    const kept = run.blockedReceipt;
    const disputed = kept?.stage === 'formal' || (kept?.round !== undefined && blockAnswered(run, { stage: 'pre', cycle: kept.cycle, round: kept.round }).answered);
    const repair = disputed ? run.effort?.attempts.find((a) => a.outcome === 'running') : undefined;
    run = save({ ...run, dodReceipt: reusable, blockedReceipt: undefined, effort: repair && run.effort ? settleDisputedRepair(run.effort, now) : run.effort });
    if (repair && !run.effort?.attempts.some((a) => a.outcome === 'running')) append({ type: 'ATTEMPT_FINISHED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { n: repair.n, outcome: 'not-counted', reason: 'review-disputed' } });
  }
  const unknownOps = facts.unresolved().filter((o) => o.status === 'UNKNOWN' || o.status === 'issued' || o.status === 'running');
  const runningOp = facts.unresolved().find((o) => o.status === 'running' || o.status === 'issued');
  // A command reviewer's second block alone stops nothing (card T1-EFF-R3-PROGRESS): its ledger decision stops the run on a
  // re-raised finding or the fourth decision; this predicate backs a run left in REVIEW_FIX with no decision left, and a
  // decision recorded as a stop, which stops the card with its own detail even when its commit landed only as history
  // behind a newer candidate (card T1-EFF-R3-PROGRESS-2).
  const recordedStop = run.review.invocations.find((i) => i.stopReview && !i.stopLifted)?.stopReview;
  const reviewExhausted = reviewExhaustedOf(run, deps.config.formalReview.command.length > 0, admittedDecisions(run.continuations));
  const episode = run.effort;
  const repairExhausted = episode?.terminal && episode.terminal !== 'succeeded' ? `effort episode ${episode.terminal}` : undefined;
  // R20-R21: remote autonomous delivery needs an existing blocking independent-review path. With the
  // scaffold's advisory ReviewGate only a Tier-S spec block stops a ship, so any other card could be
  // merged with a known defect before this loop reads the verdict. That is STOP/capability, not a
  // reason to change ReviewGate defaults silently.
  // A pre-ship check: a run whose merge is verified (an adopted merge, card T0-ADOPT-EXTERNAL-MERGE-3 R9) ships nothing more.
  // The dry-run path runs no reviewer: with a required review and no reviewer command, its simulated merge would close the card unreviewed.
  const capabilityBlocker =
    !run.mergeVerified && deps.config.shipPath === 'scaffold' && run.mode === 'remote' && !deps.config.gateRequired && !(card.tier === 'S' && card.review_gate)
      ? `remote autonomous delivery needs a blocking independent review path: card ${card.id} is tier ${card.tier ?? 'computed'} under an advisory ReviewGate, so the ship could merge a known defect before this loop reads the verdict; set gateRequired=true (ReviewGate='required') or run a pre-ship blocking review`
      : !run.mergeVerified && deps.config.shipPath === 'dry-run' && run.mode === 'remote' && deps.config.gateRequired && deps.config.formalReview.command.length === 0
        ? `gateRequired is true and formalReview.command is empty, so the dry-run ship path would record card ${card.id} as merged with no review; set formalReview.command in aidlc.config.json`
        : undefined;

  // A recorded worktree counts only while it is a directory, so a run whose worktree was never made, is gone or is a file
  // goes back to PREPARE (card T0-PREPARE-WORKTREE R2); the dry-run ship path makes no worktree, and there the record
  // alone counts, as before (R3).
  const worktreeReady = run.worktree ? deps.config.shipPath === 'dry-run' || facts.worktree(run.worktree) === 'directory' : false;
  const evidence: CardEvidence = {
    now,
    deadline: run.deadline,
    graceMs: goal.deadlines.graceMs,
    unknownOperations: unknownOps.filter((o) => o.status === 'UNKNOWN').map((o) => o.id),
    runningOperation: runningOp?.id,
    terminal: run.stop,
    prepared: worktreeReady && Boolean(lease && !lease.released && lease.owner.session === me.session),
    mergeVerified: run.mergeVerified,
    // A run persisted as DONE keeps its closure complete: DONE is derived from a verified merge and a complete closure and never patched, so a record that predates the lessons predicate stays DONE.
    closureComplete: run.state === 'DONE' || Object.values(run.closure).every(Boolean),
    // A block stays pending only while the reviewed candidate is still the current candidate; a new
    // candidate (new sha/digest after the fix) moves the card back through BUILD/SHIP, and so does a
    // block whose every finding the author disputed (the next decision runs on the unchanged candidate).
    reviewBlockPending: (() => {
      // The candidate's latest decision, whichever reviewer recorded it: a pass after a block on the same candidate is no pending block.
      const lastBlock = [...run.review.invocations].reverse().find((i) => i.candidateDigest === run.candidate?.digest && (i.outcome === 'block' || i.outcome === 'pass'));
      if (!lastBlock || lastBlock.outcome !== 'block' || reviewExhausted) return false;
      // Disputes reach a reviewer only through the command path; a ship-path reviewer re-reads a verdict file.
      const answered = deps.config.formalReview.command.length > 0 && run.candidate?.sha ? blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }).answered : false;
      return invocationBlocking(deps, run, card, lastBlock) && !answered;
    })(),
    reviewExhausted,
    reviewStop: recordedStop ? withContest(recordedStop, run.findings) : undefined,
    buildIncomplete: !run.dodReceipt || (card.tdd && !run.redReceipt) || (run.candidate?.dirty ?? false),
    candidateReady: Boolean(run.dodReceipt) && (!card.tdd || Boolean(run.redReceipt)) && !(run.candidate?.dirty ?? false),
    ownershipCurrent,
    repairExhausted,
    capabilityBlocker,
    // A stored CI wait counts only while it is bound to the run's candidate (card T0-SHIP-CI-WAIT R4).
    ciWait: run.ciWait && run.ciWait.candidateSha === run.candidate?.sha && run.ciWait.candidateDigest === run.candidate?.digest ? run.ciWait.pr : undefined,
  };
  const selected = selectCardState(evidence);
  selected.operations = unknownOps;
  // A CI WAIT the run cannot resume is a STOP that keeps `ciWait`, decided before any save (card T0-SHIP-CI-WAIT-GUARDS R2 to R5).
  const ciStop = selected.ciWait !== undefined ? ciWaitStop(deps, run, now) : undefined;
  // A stop the machine builds here from a recorded decision (`reviewStop`) has its generic text: the runner names the ruling.
  const decision: CardDecision = ciStop ? { state: 'STOP', reason: ciStop.detail, stop: ciStop, admitMutations: false } : selected.reason === REVIEW_EXHAUSTED_REASON && selected.stop ? { ...selected, stop: { ...selected.stop, nextAction: reviewNextAction(card.id, run.review, selected.stop.nextAction) } } : selected;
  let next: CardRun = { ...run, state: decision.state, stop: decision.stop ?? run.stop, blocker: decision.state === 'STOP' ? decision.reason : undefined };
  // The selection's CARD_STATE is owed, not appended (card T0-CARD-STATE-OWED R1): the write that stores the selected state
  // carries it, and it is appended once that write lands. The caller makes that write; a dry assessment owes nothing.
  const owed = !dry && (next.state !== run.state || ciStop) ? deps.owe(goal, 'CARD_STATE', { from: run.state, to: next.state, reason: decision.reason }) : undefined;
  // A revalidated ownership stop is persisted with the re-derived state before any action: a ship issued from this call
  // reads the record as persisted and must not find the stop it cleared. That write stores the selected state, so it
  // carries the CARD_STATE and appends it.
  if (revalidatedStop) {
    next = save(owed ? { ...next, journalOwed: deps.owedWith(goal.id, next, owed) } : next);
    if (owed) deps.deliverState(goal, card, next, owed, read?.writer);
    return { run, next, decision, lease };
  }
  return { run, next, decision, lease, owed };
}

/** The stop of the CI WAIT of `run` (card T0-SHIP-CI-WAIT-GUARDS), in this order: `ci` for another owner generation (R2) or base, one
 * leading `origin/` removed from each (R3); `capability` for a ship path with no `resumeCi` (R4). None when the wait goes on (R6). */
function ciWaitStop(deps: AssessDeps, run: CardRun, now: string): StopRecord | undefined {
  const wait = run.ciWait;
  if (!wait) return undefined;
  const kept = `the CI wait on PR ${wait.pr} is kept; no command moves it to another owner generation or base yet, so hand the card to the owner`;
  if (wait.ownerGeneration !== run.ownerGeneration) return makeStop('ci', `the CI wait on PR ${wait.pr} is bound to owner generation ${wait.ownerGeneration}, not the run's owner generation ${run.ownerGeneration ?? 'none'}`, kept, { at: now, global: false });
  const bare = (base: string) => base.replace(/^origin\//, '');
  if (bare(wait.base) !== bare(deps.config.base)) return makeStop('ci', `the CI wait on PR ${wait.pr} is bound to base ${wait.base}, not the configured base ${deps.config.base}`, kept, { at: now, global: false });
  if (!deps.shipPath.resumeCi) return makeStop('capability', `ship path ${deps.shipPath.name} has no resumeCi, so it cannot resume the CI wait on PR ${wait.pr}`, `configure a ship path that can resume CI (github); the CI wait on PR ${wait.pr} is kept`, { at: now, global: false });
  return undefined;
}

/**
 * Take over the card lease of another session (MS2): only once that lease has expired and no operation of the card is
 * unresolved in any goal (the lease is one resource per repository and card). One lease section (`LeaseStore.update`)
 * checks the record and the ledger, journals the handoff intent and writes the next generation, so a ship, whose fence
 * and intent take the same lock, is either named here or fenced afterwards. A lease this session already holds at a
 * generation the run does not carry is an interrupted takeover (or an interrupted claim), completed without another
 * advance; one the run carries refuses, since `card next` renews it. A missing or released lease, a live lease of another
 * session and an unresolved operation refuse before any write. After the lease write the run takes the generation under
 * the card-run lock and, inside it, the lease lock, both held until the run record is on disk; one acquisition per
 * generation is journaled there, and only while the locked run does not carry the generation yet and the lease is still
 * this session's acquisition (otherwise the takeover refuses and writes nothing more); a stop saved meanwhile stays, and
 * the state is selected again through `assess`, whose saves and the final one revalidate and hold the lease the same way.
 * A process that ends between the lease write and the run update leaves a takeover this command, run again, completes.
 * The goal lease is not touched (`aidlc goal takeover`).
 */
export function takeover(deps: AssessDeps, goal: Goal, card: Card, caller: CardRun): { run: CardRun; lease: Lease; completed: boolean; previousOwner?: ActorIdentity; previousGeneration?: number } {
  const now = deps.clock();
  const key = resourceKeys.card(deps.repo.key, card.id);
  const me = currentActor();
  const journal = deps.journal(goal.id);
  // Every hint names the goal this command runs under: the default goal of a later command may be another one.
  const scoped = (command: string) => `\`aidlc card ${command} ${card.id} --goal ${goal.id}\``;
  const owns = (generation: number) => new Error(`this session owns card ${card.id} at generation ${generation}; run ${scoped('next')}`);
  // The handoff intent and the acquisition are looked up by resource and generation in this goal's journal and in the journal
  // of each other goal that holds a run of the card, since the lease is one resource per repository and card; no other journal
  // is read, so a line the schema refuses in an unrelated goal never reaches a takeover.
  const events = (type: 'NOTE' | 'LEASE_ACQUIRED', generation: number) => deps.store.listGoals().filter((g) => g.id === goal.id || deps.store.getCardRun(g.id, card.id)).flatMap((g) => Journal.forGoal(deps.paths.journal, g.id).readAll().filter((e) => leaseEventFor(e, type, key, generation)));
  const stored = deps.store.getCardRun(goal.id, card.id) ?? caller;
  let completed = false;
  let previous: { owner: ActorIdentity; generation: number } | undefined;
  const lease = deps.leases.update(key, (existing) => {
    if (!existing) throw new Error(`card ${card.id} has no lease record; run ${scoped('next')} to claim it`);
    if (existing.released) throw new Error(`the lease of card ${card.id} is released (generation ${existing.generation}); run ${scoped('next')} to claim it`);
    completed = sameLeaseOwner(existing.owner, me);
    if (completed && stored.ownerGeneration === existing.generation) throw owns(existing.generation);
    const next = completed ? existing : deps.leases.successor(key, existing, { operation: `card:${card.id}`, now });
    const unresolved = deps.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
    if (unresolved.length) throw new Error(`takeover refused: old owner effects not reconciled (${unresolved.join(',')}); reconcile with \`aidlc ops reconcile\` first`);
    if (completed) {
      // The previous owner comes from the intent journaled before the lease write, when that write is the acquisition this
      // session holds: the intent names the acquiring session and the acquisition time the lease carries.
      const intent = events('NOTE', existing.generation).reverse().find((e) => takeoverIntentFor(e, 'card-takeover-intent', { resource: key, generation: existing.generation, acquiredAt: existing.acquiredAt, owner: me }));
      const owner = intent ? ActorIdentity.safeParse(intent.data['previousOwner']) : undefined;
      if (intent && owner?.success && typeof intent.data['previousGeneration'] === 'number') previous = { owner: owner.data, generation: intent.data['previousGeneration'] };
    } else {
      // The handoff intent precedes the lease write, bound to the acquisition it precedes: a process that ends between the
      // write and the run update leaves the previous owner for the completion, and an intent whose write never landed matches no lease.
      previous = { owner: existing.owner, generation: existing.generation };
      journal.append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { kind: 'card-takeover-intent', resource: key, previousOwner: existing.owner, previousGeneration: existing.generation, leaseGeneration: next.generation, acquirer: { session: me.session, host: me.host }, acquiredAt: now } });
    }
    return next;
  })!;
  // Every run write of the takeover, the assessment's saves included, runs under the card-run lock and then the lease lock
  // (never the reverse), both held until the run record is on disk, and only while the lease is still this session's
  // acquisition: otherwise nothing more is journaled or written.
  const holding = (then?: () => void) => (write: () => void) => deps.leases.update(key, (held) => {
    if (!held || held.released || held.generation !== lease.generation || !sameLeaseOwner(held.owner, me)) {
      throw new Error(`card ${card.id} changed hands after this takeover acquired generation ${lease.generation}: the lease is ${held ? `${held.released ? 'released' : `held by session ${held.owner.session}`} at generation ${held.generation}` : 'gone'}; the run is left as it is, run ${scoped('status')}`);
    }
    then?.();
    write();
    return held;
  });
  // A held lock after the lease write (T0-TAKEOVER-LOCKED-HINT, issue 87) stays LOCKED and names the generation taken and the
  // command that goes on from there: the takeover again while the run does not carry it, `card next` once it does.
  const unlessLocked = <T>(write: () => T, refused: (refusal: string) => string): T => {
    try {
      return write();
    } catch (err) {
      if (err instanceof StoreError && err.code === 'LOCKED') throw new StoreError('LOCKED', err.file, refused(err.message));
      throw err;
    }
  };
  // The run update refuses when the run read under the lock carries the generation already. One acquisition per generation
  // across goals, whatever journaled it (PREPARE's claim journals one before it saves the generation): a completion after
  // one journals the completion instead of a second acquisition.
  const owned = unlessLocked(() => deps.updateRun(goal.id, card.id, (current) => {
    if ((current ?? caller).ownerGeneration === lease.generation) throw owns(lease.generation);
    return { ...(current ?? caller), ownerGeneration: lease.generation };
  }, holding(() => {
    const from = previous ? { previousOwner: previous.owner.session, previousGeneration: previous.generation } : {};
    if (!events('LEASE_ACQUIRED', lease.generation).length) journal.append({ type: 'LEASE_ACQUIRED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: lease.generation, takeover: true, ...from, ...(completed ? { completed: true } : {}) } });
    else if (completed) journal.append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { kind: 'card-takeover-completed', resource: key, leaseGeneration: lease.generation, ...from } });
  })), (refusal) => `the takeover of card ${card.id} took lease generation ${lease.generation}, but its run update was refused (${refusal}); run ${scoped('takeover')} again to complete it`);
  const saveHolding = (run: CardRun) => deps.saveRun(run, holding());
  // The assessment, its lease renewal and its saves, runs once the run carries the generation.
  const { assessed, next } = unlessLocked(() => {
    const assessed = assess(deps, goal, card, owned, now, saveHolding);
    // The selection's CARD_STATE rides in the write that stores the selected state and is appended after it (card T0-CARD-STATE-OWED R1).
    const owed = assessed.owed;
    const next = saveHolding(owed ? { ...assessed.next, journalOwed: deps.owedWith(goal.id, assessed.next, owed) } : assessed.next);
    if (owed) deps.deliverState(goal, card, next, owed);
    return { assessed, next };
  }, (refusal) => `the takeover of card ${card.id} is done and the run carries lease generation ${lease.generation}, but its assessment was refused (${refusal}); run ${scoped('next')} to go on`);
  return { run: next, lease: assessed.lease ?? lease, completed, previousOwner: previous?.owner, previousGeneration: previous?.generation };
}

/**
 * The answer to a dispatch under another session's live card lease (card T0-FOREIGN-DISPATCH-NO-WRITE): a stop that names
 * the holder, and no write to the run record, the goal journal or the lease, which belong to the holder. The returned run
 * is this session's view, not persisted; a stop other than ownership already on the stored run stays its stop.
 */
export function foreignDispatch(goal: Goal, card: Card, run: CardRun, lease: Lease, now: string): { run: CardRun; directive: CardDirective } {
  const held = makeStop('ownership', `card ${card.id} is held by session ${lease.owner.session} on host ${lease.owner.host} at lease generation ${lease.generation} until ${lease.expiresAt}`, `the holder continues the card; \`aidlc card takeover ${card.id} --goal ${goal.id}\` applies only once the lease has expired and the card's operations are reconciled`, { at: now, global: false });
  const stop = run.stop && run.stop.reason !== 'ownership' ? run.stop : held;
  return { run: { ...run, state: 'STOP', stop, blocker: stop.detail }, directive: { kind: 'stop', cardId: card.id, stop, narration: held.detail } };
}
