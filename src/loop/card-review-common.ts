/**
 * Checks and reads of a card run that both review stages share: the stop, contract and candidate checks, the findings a review
 * receives, the same-candidate rule and the receipt a block keeps, which take every input as an argument; and the review
 * checkout, the review inputs, the candidate diff and the commit of a reviewed decision, which read members of `CardRunner`
 * through `deps`.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describeDeadlock, findingsOfBlock, nonAcceptanceRounds, recordFindings, stoppingDecision, rerunAllowed, snapshotFindings, type BlockSelector, type FindingSnapshot, type RecordFindingsInput, type RecordFindingsResult } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import { changedContractFields } from '../core/contract.ts';
import { sameLeaseOwner, type CardRun, type BlockedReceipt, type Card, type FindingStage, type Goal, type ReviewInvocation, type ReviewLedger } from '../core/types.ts';
import { resourceKeys, type FencedError } from '../coordination/lease.ts';
import { collectCandidateDiff, type PriorFinding, type ReviewDelta } from '../review/pre-review.ts';
import { currentActor } from '../state/journal.ts';
import type { CardDirective, CardHost } from './card-host.ts';

/** What the functions of this file read through `deps`: members of `CardHost`. */
export type ReviewCommonDeps = Pick<CardHost, 'config' | 'repo' | 'git' | 'leases' | 'runner' | 'clock' | 'callRunner' | 'journal' | 'updateRun' | 'owe' | 'owedWith'>;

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

/** One review result to commit under the card-run lock (`CardRunner.commitReviewed`). */
interface CommitReviewInput {
  /** The candidate the result is bound to; a record whose candidate moved on keeps the result as history only. */
  candidateDigest: string;
  evidence: CardRun['evidence'][number];
  /** Whether the locked record still carries the reservation this result completes. */
  reserved: (latest: CardRun) => boolean;
  /** The locked record without the reservation (a stopped run, a lost lease). */
  release: (latest: CardRun) => CardRun;
  /** The decision computed from the locked record: the findings input, the full commit and the history-only commit. */
  decide: (latest: CardRun) => { findingsInput: RecordFindingsInput; commit: (run: CardRun, found: RecordFindingsResult) => CardRun; history: (run: CardRun, found: RecordFindingsResult) => CardRun };
  /** The decision event the commit owes the journal, for whatever status it reaches (card T0-JOURNAL-FAULT-EVENTS). */
  event: (status: CommitReviewStatus, found: RecordFindingsResult) => { type: 'PRE_REVIEW_DECIDED' | 'REVIEW_DECIDED'; data: Record<string, unknown> };
}

type CommitReviewStatus = 'committed' | 'stopped' | 'abandoned' | 'fenced' | 'superseded';

/** The journal's `decision` text for a result that did not commit; undefined for a committed one. */
export function discardedDecision(status: CommitReviewStatus): string | undefined {
  switch (status) {
    case 'stopped':
      return 'discarded: card run stopped meanwhile';
    case 'abandoned':
      return 'discarded: reservation abandoned meanwhile';
    case 'fenced':
      return 'discarded: ownership lost';
    case 'superseded':
      return 'superseded: the candidate changed meanwhile';
    default:
      return undefined;
  }
}

/** The checkout a review reads: the card worktree when it exists, else the main checkout. */
export function reviewCheckout(deps: ReviewCommonDeps, run: CardRun): string {
  return run.worktree && existsSync(run.worktree) ? run.worktree : deps.repo.mainRoot;
}

/** The candidate a review is bound to: the pinned sha, verified against the checkout HEAD in a git repository. */
function pinnedCandidate(deps: ReviewCommonDeps, run: CardRun, cwd: string): string {
  // Every review dispatch reads the candidate here, first and under the lock, so a dispatch racing a withdrawal refuses too.
  if (run.pendingRepair?.kind === 'withdrawn') throw new Error(`the candidate was withdrawn (${run.pendingRepair.detail}); repair it and record the attempt, then run \`aidlc card next ${run.cardId}\``);
  const pinned = run.candidate?.sha;
  if (deps.repo.isGit) {
    const head = deps.git.head(cwd);
    if (pinned && head !== pinned) throw new Error(`checkout ${cwd} is at ${head.slice(0, 12)}, not the pinned candidate ${pinned.slice(0, 12)}; check out the candidate before the review`);
    return pinned ?? head;
  }
  if (!pinned) throw new Error('no candidate recorded for this run; record the attempt with --candidate-sha first');
  return pinned;
}

export function reviewPolicy(deps: ReviewCommonDeps): string {
  const policyFile = path.join(deps.repo.mainRoot, 'REVIEW.md');
  return existsSync(policyFile)
    ? readFileSync(policyFile, 'utf8')
    : 'Must-block: out of scope, hard boundaries, frozen contracts, license, non-original code, missing or fake tests. Two axes, spec and standards. Output the JSON verdict as the last line.';
}

/**
 * The residual hand-off of exhausted pre-review rounds to R3 (`onExhausted: ship`), journaled once per
 * cycle and candidate whether the gate or the R3 command reaches it first; the deadlock is named there.
 */
export function recordResidualHandoff(deps: ReviewCommonDeps, goal: Goal, card: Card, run: CardRun, cycle: number, candidateDigest: string): CardRun {
  if (run.preReview.handoffs.some((h) => h.cycle === cycle && h.candidateDigest === candidateDigest)) return run;
  // The marker is persisted under the lock first; the event is journaled only for the write that inserted it.
  let inserted = false;
  const next = deps.updateRun(goal.id, card.id, (persisted) => {
    const current = persisted ?? run;
    if (current.preReview.handoffs.some((h) => h.cycle === cycle && h.candidateDigest === candidateDigest)) return current;
    inserted = true;
    return { ...current, preReview: { ...current.preReview, handoffs: [...current.preReview.handoffs, { cycle, candidateDigest, at: deps.clock() }] } };
  });
  if (inserted) {
    const blocks = next.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome === 'block');
    const residual = blocks[blocks.length - 1]?.reasons ?? [];
    const residualFindings = next.findings.filter((f) => f.stage === 'pre' && !f.resolvedAt).map((f) => f.id);
    const deadlock = describeDeadlock(next.findings);
    deps.journal(goal.id).append({ type: 'PRE_REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { cycle, exhausted: true, action: 'ship', residual, residualFindings, findings: [], reraised: [], resolved: [], deadlock: deadlock || undefined, policyHash: blocks[blocks.length - 1]?.policyHash } });
  }
  return next;
}

/**
 * A review reads the committed candidate: the recorded candidate and the review checkout as it is now (a file
 * edited or added after the attempt was recorded leaves HEAD unchanged) must both be clean.
 */
function refuseDirtyCandidate(deps: ReviewCommonDeps, run: CardRun, cwd: string): void {
  if (run.candidate?.dirty || run.candidate?.untracked.length) throw new Error(`the candidate has uncommitted or untracked inputs (${run.candidate.untracked.join(', ') || 'dirty worktree'}); commit them, record the attempt, then review`);
  if (!deps.repo.isGit) return;
  const status = deps.git.status(cwd);
  if (status.dirty) throw new Error(`the review checkout ${cwd} has uncommitted or untracked changes (${status.entries.slice(0, 5).join(', ')}${status.entries.length > 5 ? ', ...' : ''}); commit them, record the attempt, then review`);
}

/** The read-only inputs both review stages share, read after the recovery of a retained result or an owed event and before a new
 * reservation or pool request. The contract gate (card T0-CONTRACT-GATE-2 R3) runs again under the reservation lock (R5). */
export function reviewInputs(deps: ReviewCommonDeps, card: Card, run: CardRun): { now: string; cwd: string; baseRef: string; candidateSha: string; candidateDigest: string } {
  refuseStopped(run);
  const gate = contractGate(card, run);
  if (gate) throw new Error(gate);
  const now = deps.clock();
  const cwd = reviewCheckout(deps, run);
  refuseDirtyCandidate(deps, run, cwd);
  const baseRef = run.base?.oid ?? deps.config.base;
  const candidateSha = pinnedCandidate(deps, run, cwd);
  return { now, cwd, baseRef, candidateSha, candidateDigest: run.candidate?.digest ?? candidateSha };
}

/** The committed candidate diff a review receives, under its cap; an empty diff is refused. */
export function candidateDiff(deps: ReviewCommonDeps, cwd: string, baseRef: string, candidateSha: string, maxBytes: number, capName: string): ReturnType<typeof collectCandidateDiff> {
  const collected = collectCandidateDiff(deps.runner, cwd, baseRef, maxBytes, deps.repo.isGit ? candidateSha : 'HEAD', capName);
  if (!collected.diff.trim()) throw new Error(`no committed candidate diff against ${baseRef} in ${cwd}; commit the candidate first`);
  return collected;
}

/**
 * The delta since the candidate the stage last reviewed (R9): the same commit gives an empty delta, another commit its committed diff
 * under the candidate diff's cap. In a git repository only a merge count of exactly 0 for the interval permits it (card
 * T0-DELTA-NO-MERGE): a merge, or a probe that fails, times out or prints no count, omits it with the reason.
 */
export function collectDelta(deps: ReviewCommonDeps, cwd: string, sinceSha: string, candidateSha: string, maxBytes: number, cap: string): ReviewDelta {
  if (sinceSha === candidateSha) return { sinceSha, changedPaths: [], diff: '' };
  if (deps.repo.isGit) {
    // Bounded as the collector's reads (60 s, tree cleanup).
    const probe = deps.callRunner('git', ['rev-list', '--min-parents=2', '--count', `${sinceSha}..${candidateSha}`], { cwd, timeoutMs: 60_000, killTree: true });
    const count = probe.stdout.trim();
    const omitted = probe.timedOut ? 'the merge probe timed out' : probe.exitCode !== 0 ? `the merge probe failed (exit ${probe.exitCode})` : count === '0' ? undefined : /^[1-9]\d*$/.test(count) ? `the interval holds ${count} merge commit(s), so it carries changes of other branches` : 'the merge probe printed no count';
    if (omitted) return { sinceSha, omitted };
  }
  const { changedPaths, diff } = collectCandidateDiff(deps.runner, cwd, sinceSha, maxBytes, deps.repo.isGit ? candidateSha : 'HEAD', cap);
  return { sinceSha, changedPaths, diff };
}

/** Renew the card lease when this session owns it at the run's generation (a review can outlast the TTL). */
export function renewOwnLease(deps: ReviewCommonDeps, cardId: string, run: CardRun, now: string): void {
  const key = resourceKeys.card(deps.repo.key, cardId);
  const lease = deps.leases.read(key);
  const me = currentActor();
  if (lease && !lease.released && sameLeaseOwner(lease.owner, me) && run.ownerGeneration === lease.generation) deps.leases.claim(key, { operation: lease.operation, now });
}

/**
 * A run reloaded from the locked record inside SHIP is not the caller's snapshot any more: a stop recorded meanwhile
 * ends the call as it stands, and a candidate no longer ready (a receipt cleared by a failed check meanwhile) sends
 * the caller back to `card next`, which re-derives the state from the record.
 */
export function revalidateReloaded(deps: ReviewCommonDeps, card: Card, run: CardRun, evidence: boolean): CardDirective | undefined {
  if (run.stop || run.state === 'STOP') {
    const stop = run.stop ?? makeStop('card', 'the card run was stopped while the ship gate ran', 'inspect the card run record', { at: deps.clock(), global: false });
    return { kind: 'stop', cardId: card.id, stop, narration: stop.detail };
  }
  if (evidence && (!run.dodReceipt || (card.tdd && !run.redReceipt) || run.candidate?.dirty)) {
    return { kind: 'wait', cardId: card.id, on: 'evidence-changed', pollSeconds: 0, narration: `The card run changed while the ship gate ran (the candidate is no longer ready); run \`aidlc card next ${card.id}\` again.` };
  }
  return undefined;
}

/**
 * The checkout as it is right before dispatch: still at the pinned candidate and still clean. The diff was collected
 * before the reservation; a change since then would send inputs the recorded candidate does not have.
 */
export function refuseChangedCheckout(deps: ReviewCommonDeps, current: CardRun, cwd: string, candidateSha: string): void {
  refuseDirtyCandidate(deps, current, cwd);
  const head = pinnedCandidate(deps, current, cwd);
  if (head !== candidateSha) throw new Error(`checkout ${cwd} moved to ${head.slice(0, 12)} since the review was prepared for ${candidateSha.slice(0, 12)}; check out the candidate and run the review again`);
}

/**
 * Commit a review result under the card-run lock, from the record as persisted at that moment, in this order:
 * a stopped run keeps the result as evidence only and releases the reservation; a reservation released meanwhile
 * (abandoned by the gate) is never resurrected; the owner's lease is renewed and fenced before anything is written
 * (a review can outlast the lease TTL; a lost lease releases the reservation and stops the run); the findings and
 * the decision are computed from the locked record; a result for a candidate the author replaced meanwhile is
 * recorded as history without touching the newer candidate's receipts, effort or state.
 */
export function commitReviewed(deps: ReviewCommonDeps, goal: Goal, card: Card, expected: CardRun, input: CommitReviewInput, now: string): { run: CardRun; found: RecordFindingsResult; status: CommitReviewStatus; owedKey: string } {
  let found: RecordFindingsResult = { findings: [], raised: [], reraised: [], resolved: [] };
  const outcome: { status: CommitReviewStatus } = { status: 'committed' };
  let owedKey = '';
  const change = (persisted: CardRun | undefined): CardRun => {
    const latest = persisted ?? expected;
    const evidence = [...latest.evidence, input.evidence];
    if (latest.stop || latest.state === 'STOP') {
      outcome.status = 'stopped';
      return { ...input.release(latest), evidence };
    }
    if (!input.reserved(latest)) {
      outcome.status = 'abandoned';
      return { ...latest, evidence };
    }
    if (latest.ownerGeneration !== undefined) {
      renewOwnLease(deps, card.id, latest, now);
      try {
        deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), latest.ownerGeneration, currentActor(), now);
      } catch (err) {
        outcome.status = 'fenced';
        const stop = makeStop('ownership', (err as FencedError).message, 'revalidate ownership; a stale generation cannot commit a review result', { at: now });
        return { ...input.release(latest), state: 'STOP', stop, evidence };
      }
    }
    const decision = input.decide(latest);
    // The findings are recomputed against the locked record: a disposition recorded during the review survives.
    found = recordFindings(latest.findings, decision.findingsInput);
    const withFindings: CardRun = { ...latest, findings: found.findings, evidence };
    if (latest.candidate?.digest !== input.candidateDigest) {
      outcome.status = 'superseded';
      return decision.history(withFindings, found);
    }
    return { ...decision.commit(withFindings, found), ownerGeneration: latest.ownerGeneration };
  };
  // The decision event of whatever status the write reaches is owed in that same write (card T0-JOURNAL-FAULT-EVENTS, R1).
  const run = deps.updateRun(goal.id, card.id, (persisted) => {
    const next = change(persisted);
    const event = input.event(outcome.status, found);
    const entry = deps.owe(goal, event.type, event.data);
    owedKey = entry.key;
    return { ...next, journalOwed: deps.owedWith(goal.id, persisted ?? expected, entry) };
  });
  if (outcome.status === 'stopped') deps.journal(goal.id).append({ type: 'CARD_STATE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { from: run.state, to: 'STOP', reason: 'a stop was saved while the review result was being committed; the result is kept as evidence only' } });
  return { run, found, status: outcome.status, owedKey };
}
