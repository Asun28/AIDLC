/**
 * Checks and reads of a card run that both review stages share: the stop, contract and candidate checks, the findings a review
 * receives, the same-candidate rule and the receipt a block keeps, which take every input as an argument; and the review
 * checkout, the review inputs, the candidate diff and the commit of a reviewed decision, which read members of `CardRunner`
 * through `deps`.
 */
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { blockClasses, classRepairText, classifyVerdict, describeContested, describeDeadlock, findingIdentity, findingsOfBlock, nonAcceptanceRounds, recordFindings, stoppingDecision, rerunAllowed, snapshotFindings, type BlockSelector, type FindingSnapshot, type RecordFindingsInput, type RecordFindingsResult } from '../core/review-policy.ts';
import { makeStop } from '../core/stop.ts';
import { changedContractFields } from '../core/contract.ts';
import { admittedDecisions } from '../core/continuation.ts';
import { MAX_R3_DECISIONS, MAX_SUBSTANTIVE_REVIEW_DECISIONS, MUTATION_OPERATORS, MutantReport, sameLeaseOwner, type CardRun, type BlockedReceipt, type Card, type FindingStage, type Goal, type OwedEvent, type ReviewFinding, type ReviewInvocation, type ReviewLedger } from '../core/types.ts';
import { resourceKeys, type FencedError } from '../coordination/lease.ts';
import type { ReviewQueue } from '../coordination/review-queue.ts';
import { thrownText } from '../delivery/ship.ts';
import { oneLine } from '../probes/git.ts';
import { mutantsReportPath } from '../review/mutants.ts';
import { CONFIG_FILE, ConfigError, DEFAULT_TEST_PATH_PATTERNS } from '../config.ts';
import { MUTANT_REPORT_MAX_BYTES, MUTANT_REPORT_MAX_MUTANTS, collectCandidateDiff, type MutantEvidence, type PriorFinding, type RedTests, type ReviewDelta } from '../review/pre-review.ts';
import { type AttemptArtifactId, readAttemptArtifact } from '../state/attempt-artifacts.ts';
import { currentActor } from '../state/journal.ts';
import type { CardDirective, CardHost } from './card-host.ts';

/** What the functions of this file read through `deps`: members of `CardHost`. */
export type ReviewCommonDeps = Pick<CardHost, 'config' | 'repo' | 'git' | 'leases' | 'runner' | 'clock' | 'callRunner' | 'journal' | 'updateRun' | 'owe' | 'owedWith' | 'deliverOwed' | 'queue'>;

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

/** The REVIEW.md a review applies: in a git repository the file of the merge base of `baseRef` and the candidate, read with git; else the main checkout's file; else the built-in text. */
export function reviewPolicy(deps: ReviewCommonDeps, cwd: string, baseRef: string, candidateSha: string): string {
  const policyFile = path.join(deps.repo.mainRoot, 'REVIEW.md');
  const text = deps.repo.isGit ? deps.git.fileAtMergeBase(cwd, baseRef, candidateSha, 'REVIEW.md') : existsSync(policyFile) ? readFileSync(policyFile, 'utf8') : undefined;
  return text ?? 'Must-block: out of scope, hard boundaries, frozen contracts, license, non-original code, missing or fake tests. Two axes, spec and standards. Output the JSON verdict as the last line.';
}

/**
 * The residual hand-off of exhausted pre-review rounds to R3 (`onExhausted: ship`), journaled once per
 * cycle and candidate whether the gate or the R3 command reaches it first; the deadlock is named there.
 */
export function recordResidualHandoff(deps: ReviewCommonDeps, goal: Goal, card: Card, run: CardRun, cycle: number, candidateDigest: string): CardRun {
  if (run.preReview.handoffs.some((h) => h.cycle === cycle && h.candidateDigest === candidateDigest)) return run;
  // The write that inserts the marker owes its event, appended after the write (card T0-PRE-REVIEW-OWED).
  let owed: OwedEvent | undefined;
  const next = deps.updateRun(goal.id, card.id, (persisted) => {
    const current = persisted ?? run;
    if (current.preReview.handoffs.some((h) => h.cycle === cycle && h.candidateDigest === candidateDigest)) return current;
    const blocks = current.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome === 'block');
    const residual = blocks[blocks.length - 1]?.reasons ?? [];
    const residualFindings = current.findings.filter((f) => f.stage === 'pre' && !f.resolvedAt).map((f) => f.id);
    const deadlock = describeDeadlock(current.findings);
    owed = deps.owe(goal, 'PRE_REVIEW_DECIDED', { cycle, exhausted: true, action: 'ship', residual, residualFindings, findings: [], reraised: [], resolved: [], deadlock: deadlock || undefined, policyHash: blocks[blocks.length - 1]?.policyHash });
    return { ...current, preReview: { ...current.preReview, handoffs: [...current.preReview.handoffs, { cycle, candidateDigest, at: deps.clock() }] }, journalOwed: deps.owedWith(goal.id, current, owed) };
  });
  if (owed) deps.deliverOwed(goal, card, next, { keys: [owed.key], hold: 'others' });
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

/** One nonempty line for whatever a failed pin threw. It never throws itself, since a failed pin never changes a review. */
function pinFailure(thrown: unknown): string {
  try {
    return oneLine(thrown instanceof Error ? thrown.message : String(thrown)) || 'the pin threw an empty message';
  } catch {
    return 'the pin threw a value with no text';
  }
}

/**
 * The identity of each cited reason of a formal decision (card T1-FINDING-IDENTITY), with the cited lines read by
 * `git --no-lazy-fetch cat-file blob <candidateSha>:<file>` in the review checkout: the blob `git show` would print, and
 * nothing else. A tree, a gitlink or any other non-blob is refused, and `--no-lazy-fetch` makes an object a partial clone
 * lacks an error instead of a fetch from its promisor remote, so no identity read touches the network. A missing sha, a
 * read git refuses (a file the commit does not hold, a path that leaves the repository, a missing object, a git without
 * the option) or a runner that throws (an argument it refuses, such as a NUL byte in the path) gives the reason no
 * identity and no error. Reads only; writes nothing.
 */
export function findingIdentities(deps: ReviewCommonDeps, checkout: string, candidateSha: string | undefined, reasons: string[]): Record<string, string> {
  const identities: Record<string, string> = {};
  if (!candidateSha) return identities;
  const files = new Map<string, string[] | undefined>();
  const readLines = (file: string, from: number, to: number): string[] | undefined => {
    if (!files.has(file)) {
      // A cited path comes from the reviewer: one the runner refuses (a NUL byte) or any other throw is an unread file, never an error of the decision.
      let lines: string[] | undefined;
      try {
        const shown = deps.callRunner('git', ['--no-lazy-fetch', 'cat-file', 'blob', `${candidateSha}:${file}`], { cwd: checkout, timeoutMs: 30_000 });
        lines = shown.exitCode === 0 && !shown.timedOut ? shown.stdout.split(/\r?\n/) : undefined;
      } catch {
        lines = undefined;
      }
      files.set(file, lines);
    }
    return files.get(file)?.slice(from - 1, to);
  };
  for (const reason of reasons) {
    const identity = findingIdentity(reason, readLines);
    if (identity) identities[reason] = identity;
  }
  return identities;
}

/**
 * The test files (`hooks.testPathPatterns`) that the branch changed up to the commit its RED receipt starts with and that `head` holds
 * otherwise. The branch is read against the base branch of the run's `mode`: the local one can be behind origin, or ahead of it.
 * Undefined for a card without `tdd` or a receipt; no `red` when it starts with no commit of the branch, or git fails.
 */
export function redTests(deps: ReviewCommonDeps, cwd: string, mode: CardRun['mode'], card: Card, receipt: string | undefined, head: string): RedTests | undefined {
  if (!card.tdd || !receipt) return undefined;
  const red = /^\s*([0-9a-f]{7,40})\b/i.exec(receipt)?.[1];
  const patterns = (deps.config.hooks.testPathPatterns ?? DEFAULT_TEST_PATH_PATTERNS).map((p, i) => {
    try {
      return new RegExp(p, 'i');
    } catch (err) {
      throw new ConfigError(path.join(deps.repo.mainRoot, CONFIG_FILE), `hooks.testPathPatterns.${i} is not a valid regular expression`, { cause: err });
    }
  });
  const name = deps.config.base.replace(/^origin\//, ''); // once: `resolveBase` takes a branch `origin/x` for the branch `x` of origin
  const refs = [`refs/heads/${name}`, `refs/remotes/origin/${name}`];
  // `show-ref --verify` reads the exact ref: for an absent `refs/heads/main`, `rev-parse` and `cat-file` take a tag of that name.
  const show = (ref: string) => deps.git.runner('git', ['show-ref', '--verify', '--hash', ref], { cwd, timeoutMs: 60_000 });
  const base = red && (mode === 'local' ? refs : refs.reverse()).map(show).find((r) => r.exitCode === 0)?.stdout.trim();
  const changed = base && deps.git.changedSince(cwd, base, red, head);
  return changed ? { red, files: changed.filter((f) => patterns.some((p) => p.test(f.path))) } : { files: [] };
}

/** The `role` text, the review proof by default, of the latest success or failure, only for a success whose loop DoD passed clean on this candidate; a missing or changed file throws an error that names its digest and the way on. */
export function attemptProof(evidenceDir: string, goalId: string, card: Card, run: CardRun, candidateSha: string, candidateDigest: string, role: AttemptArtifactId['role'] = 'review-proof'): string | undefined {
  const a = run.effort?.attempts.findLast((x) => x.outcome === 'success' || x.outcome === 'fail'), d = a?.loopDod;
  if (a?.outcome !== 'success' || !a.artifactKey || !d?.ran || d.timedOut || d.clean !== true || d.commit !== candidateSha || d.command !== card.dod_command || d.expectedExit !== card.dod_exit || d.exitCode !== card.dod_exit) return undefined;
  const ref = run.evidence.find((e) => e.id === `attempt-${a.artifactKey}-${role}`);
  if (!ref || ref.candidateDigest !== candidateDigest) return undefined;
  try {
    return readAttemptArtifact(evidenceDir, { goalId, cardId: card.id, attempt: a.artifactKey, role }, candidateDigest, ref);
  } catch (err) {
    throw new Error(`${thrownText(err)}. If the file is changed or missing, restore the bytes with SHA-256 ${ref.sha256} from any copy, then run \`aidlc card next ${card.id}\`. With no copy, run \`aidlc card withdraw ${card.id} --cause "<finding>"\`; if that is refused, ask the owner (docs/OPERATIONS.md, Attempt file recovery)`, { cause: err });
  }
}

/**
 * The state of the mutant report of the candidate under review (cards T1-VERIFY-MUTANTS-PROMPT, T0-MUTANT-EVIDENCE-STATE), as
 * evidence for the formal prompt: the report never fails or gates a review. A path inside a checkout is chosen by the candidate,
 * so a report reached through a link, one past a size limit, one that cannot be read or parsed and one with more mutants than it
 * generated are unusable; `missing` is no entry at the path. The limits run before the schema, whose issues per element of an
 * array cost far more memory than the file: its two arrays are bounded. A report of the candidate that names another card or
 * another `dod_command` is unusable too (card T0-MUTANT-EVIDENCE-IDENTITY).
 */
export function mutantEvidence(checkout: string, card: Card, candidateSha: string): MutantEvidence {
  const file = mutantsReportPath(checkout, card.id);
  try {
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) return { state: 'missing' };
    if (!lstatSync(path.dirname(file)).isDirectory() || !stat.isFile() || stat.nlink > 1 || stat.size > MUTANT_REPORT_MAX_BYTES) return { state: 'unusable' };
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    const { mutants, operators } = parsed as { mutants?: unknown; operators?: unknown };
    if (!Array.isArray(mutants) || mutants.length > MUTANT_REPORT_MAX_MUTANTS || !Array.isArray(operators) || operators.length > MUTATION_OPERATORS.length) return { state: 'unusable' };
    const report = MutantReport.safeParse(parsed);
    if (!report.success || report.data.generated < report.data.mutants.length) return { state: 'unusable' };
    if (report.data.candidateSha !== candidateSha) return { state: 'other-candidate' };
    if (report.data.cardId !== card.id || report.data.dodCommand !== card.dod_command) return { state: 'unusable' };
    return { state: 'current', generated: report.data.generated, mutants: report.data.mutants };
  } catch {
    return { state: 'unusable' };
  }
}

/**
 * Keep a commit R3 decides on before the decision is written (card T0-REVIEW-CANDIDATE-PINS): a squash merge leaves it on its
 * branch alone, so a deleted branch and a gc would lose a commit the ledger names. A failure never changes the review; the
 * decision's event carries it. A pass or a block is a decision here; a no-verdict and a quota hold name no decision.
 */
export function pinDecided(deps: ReviewCommonDeps, outcome: string, cwd: string, sha: string | undefined): { candidatePinned?: boolean; pinError?: string } {
  if (!deps.repo.isGit || !sha || !(outcome === 'pass' || outcome === 'block-defect' || outcome === 'block-advisory')) return {};
  try {
    deps.git.pinCandidate(cwd, sha);
    return { candidatePinned: true };
  } catch (err) {
    return { candidatePinned: false, pinError: pinFailure(err) };
  }
}

/**
 * R2 eligibility for R3, shared by the gate and the command: the candidate holds a pre-review pass
 * (from any cycle: a pass stays valid for the candidate it reviewed), or the current cycle's rounds
 * are exhausted and the policy hands the residual findings on.
 */
export function preReviewEligibility(deps: ReviewCommonDeps, run: CardRun, candidateDigest: string): { eligible: boolean; reason: string; exhausted?: boolean } {
  const cfg = deps.config.preReview;
  if (!cfg.command.length) return { eligible: true, reason: 'pre-review not configured' };
  // A candidate digest that passed by ruling needs no pre-review round (card T1-REVIEW-RULE-SHIP); another digest gets nothing from it.
  if (run.review.invocations.some((i) => i.ruled && i.candidateDigest === candidateDigest)) return { eligible: true, reason: 'the candidate passed by ruling' };
  const cycle = run.review.substantiveBlocks;
  const passed = [...run.preReview.rounds].reverse().find((r) => r.candidateDigest === candidateDigest && r.outcome === 'pass');
  if (passed) return { eligible: true, reason: `pre-review round ${passed.round} of cycle ${passed.cycle} passed` };
  const rounds = run.preReview.rounds.filter((r) => r.cycle === cycle);
  const latest = [...rounds].reverse().find((r) => r.candidateDigest === candidateDigest && r.outcome !== 'pending');
  const blocks = rounds.filter((r) => r.outcome === 'block').length;
  if (blocks >= cfg.rounds && cfg.onExhausted === 'ship') return { eligible: true, reason: 'pre-review rounds exhausted; residual findings handed to R3', exhausted: true };
  return { eligible: false, reason: latest ? `latest pre-review outcome for this candidate is ${latest.outcome}` : 'no pre-review round for this candidate' };
}

/** The class list a formal repair narration appends (card T1-REVIEW-CLASS-SWEEP): the classes of the block's open findings on the run's candidate. */
export function classRepairNote(run: CardRun): string {
  return run.candidate?.sha ? classRepairText(blockClasses(findingsOfBlock(run.findings, { stage: 'formal', candidateSha: run.candidate.sha }))) : '';
}

/** Whether a recorded block invocation stops the ship: its own record, else (records written before the field) the run's last verdict. */
export function invocationBlocking(deps: ReviewCommonDeps, run: CardRun, card: Card, invocation: { mergeBlocking?: boolean } | undefined): boolean {
  if (!invocation) return false;
  if (invocation.mergeBlocking !== undefined) return invocation.mergeBlocking;
  return run.review.lastVerdict ? classifyVerdict(run.review.lastVerdict, { candidateSha: run.candidate?.sha, tier: card.tier, gateRequired: deps.config.gateRequired }).mergeBlocking : true;
}

/** A stop detail with the deadlocked or contested findings named after it. */
export function withContest(detail: string, findings: ReviewFinding[]): string {
  const named = describeDeadlock(findings) || describeContested(findings);
  return named ? `${detail}; ${named}` : detail;
}

/**
 * The R3 decisions the allowance admits for this run (card T1-EFF-R3-PROGRESS): with a command reviewer whose latest
 * decided decision is a merge-blocking block, up to MAX_R3_DECISIONS, so a repaired candidate gets the next decision;
 * otherwise the two-decision allowance, so a review needed after two decisions whose last passed still stops for review.
 */
export function formalAllowance(deps: ReviewCommonDeps, run: CardRun, card: Card): number {
  if (!deps.config.formalReview.command.length) return MAX_SUBSTANTIVE_REVIEW_DECISIONS;
  // A continuation's admitted count replaces both allowances from the act on (card T1-CONTINUE-REVIEW-2).
  const admitted = admittedDecisions(run.continuations);
  if (admitted !== undefined) return admitted;
  if (secondPassDue(deps, run)) return MAX_R3_DECISIONS;
  const decided = run.review.invocations.filter((i) => i.outcome === 'pass' || i.outcome === 'block');
  const last = decided[decided.length - 1];
  return last?.outcome === 'block' && invocationBlocking(deps, run, card, last) ? MAX_R3_DECISIONS : MAX_SUBSTANTIVE_REVIEW_DECISIONS;
}

/** The names of the configured formal reviewers: the primary, and the fallback and the base-sync reviewer when configured. */
export function formalReviewerNames(deps: ReviewCommonDeps): Set<string> {
  const formal = deps.config.formalReview;
  return new Set([formal.reviewer, ...(formal.fallback ? [formal.fallback.reviewer] : []), ...(formal.baseSync ? [formal.baseSync.reviewer] : [])]);
}

/**
 * The one second pass of a card run is due (card T1-R3-SECOND-PASS): the last decision on the candidate is a pass, no second
 * pass was decided in this run, and a block from it leaves a decision for the repaired candidate. After a first pass at
 * decision MAX_R3_DECISIONS - 1 or later none is due (card T0-R3-SECOND-PASS-ROOM): a block there would be the last decision,
 * which can only stop the card. A no-verdict or a quota hold decides nothing, so it stays due.
 */
export function secondPassDue(deps: ReviewCommonDeps, run: CardRun): boolean {
  if (!deps.config.formalReview.secondPass || run.review.substantiveDecisions >= (admittedDecisions(run.continuations) ?? MAX_R3_DECISIONS) - 1) return false;
  const decided = run.review.invocations.filter((i) => i.outcome === 'pass' || i.outcome === 'block');
  if (decided.some((i) => i.secondPass)) return false;
  const last = [...decided].reverse().find((i) => i.candidateDigest === run.candidate?.digest);
  return last?.outcome === 'pass' && !ruledPass(run);
}

/** The latest invocation on a candidate by either configured formal reviewer, whatever its outcome (pending included). */
export function lastFormalInvocation(deps: ReviewCommonDeps, invocations: ReviewInvocation[], candidateDigest: string | undefined): ReviewInvocation | undefined {
  const names = formalReviewerNames(deps);
  return [...invocations].reverse().find((i) => names.has(i.reviewer) && i.candidateDigest === candidateDigest);
}

/**
 * Pool admission in queue order, for this card's own request only (card T0-REVIEW-ADMIT-FOREIGN). A stale request of
 * this same card ahead of it (an earlier candidate that never ran, left by a refused admission) is superseded; another
 * requester's request ahead is waited for (`behind`).
 */
export function admitReview(deps: ReviewCommonDeps, goal: Goal, card: Card, key: string, now: string, pool: string = goal.reviewPool): ReturnType<ReviewQueue['admit']> {
  const requester = `${goal.id}:${card.id}`;
  let admit = deps.queue.admit(pool, currentActor(), now, key);
  for (let guard = 0; admit.status === 'behind' && admit.ahead.requesters.every((r) => r === requester) && guard < 10; guard += 1) {
    deps.queue.complete(admit.ahead.key, 'superseded by a newer candidate of the same card', now);
    admit = deps.queue.admit(pool, currentActor(), now, key);
  }
  return admit;
}
