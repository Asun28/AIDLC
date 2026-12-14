/**
 * The commands on the findings and the contract of a started card run: the author's dispute of a finding and its
 * withdrawal, the owner's ruling on a finding, the owner's continuation of a stopped run and amendment of the card, and
 * the read of a card's run.
 */
import { checkAdmission } from '../core/deadlines.ts';
import { reopenAfterReviewBlock } from '../core/effort.ts';
import { acceptFinding as acceptFindingOf, disputeFinding as disputeFindingOf, liftRuledStop, ruleFinding as ruleFindingOf } from '../core/review-policy.ts';
import { amendedDigest, changedContractFields, contractDigests, invalidatedBy } from '../core/contract.ts';
import { continueAuthStop, continueCiStop, continueReviewStop, type ContinuationAct } from '../core/continuation.ts';
import type { CardRun, FindingRuling, Card, DisputeKind, Goal, OwedEvent, ReviewFinding } from '../core/types.ts';
import { resourceKeys } from '../coordination/lease.ts';
import { OPEN_OPERATION_STATUSES } from '../coordination/reconcile.ts';
import { currentActor } from '../state/journal.ts';
import type { CardHost } from './card-host.ts';
import { inFlight } from './card-review-common.ts';

/** What the functions of this file read through `deps`: members of `CardHost`. */
export type FindingsDeps = Pick<CardHost, 'config' | 'repo' | 'leases' | 'clock' | 'updateRun' | 'owe' | 'owedWith' | 'store' | 'deliverOwed' | 'ops'>;

function guardFindingsMutation(run: CardRun): void {
  if (run.stop || run.state === 'STOP') throw new Error(`card run is stopped (${run.stop?.reason ?? 'STOP'}); findings cannot change: ${run.stop?.nextAction ?? 'resolve the stop first'}`);
}

/** The author disputes an open finding with a note; the next round or decision receives the note. */
export function disputeFinding(deps: FindingsDeps, goal: Goal, card: Card, run: CardRun, id: string, note: string, kind: DisputeKind = 'wrong'): CardRun {
  const now = deps.clock();
  return changeFinding(deps, goal, card, run, id, (findings) => disputeFindingOf(findings, id, note, now, kind));
}

/** The author withdraws a dispute: the finding is open again and the next round verifies it. */
export function acceptFinding(deps: FindingsDeps, goal: Goal, card: Card, run: CardRun, id: string): CardRun {
  return changeFinding(deps, goal, card, run, id, (findings) => acceptFindingOf(findings, id));
}

/**
 * The owner's ruling on a finding of the R3 decision that stopped the card (card T1-REVIEW-RULE-2): one locked update, judged on
 * the record read inside the lock (`ruleFinding` in review-policy), then one FINDING_RULED event. The run stays stopped and no
 * lease is fenced: the ruling comes after the stop. The update owes the event (`journalOwed`, card T0-JOURNAL-FAULT-EVENTS), so
 * an append that fails here is made once by the next `card next` on the card (`deliverOwed`), which a stopped run reaches too.
 *
 * The ruling that leaves no unruled merge-blocking finding of the stopping decision lifts the stop in the same update (card
 * T1-REVIEW-RULE-SHIP): `liftRuledStop` marks that decision and appends the ruled pass, the run's `stop` is cleared and its state
 * is SHIP, and the update also owes one REVIEW_DECIDED, whose `ruled`, `by` and finding ids are in the persisted data. No counter,
 * receipt or deadline moves. The recorded ruling given again on a stop whose merge-blocking findings all hold rulings (issue 906)
 * records no ruling and owes no FINDING_RULED; the same update lifts the stop.
 */
export function ruleFinding(deps: FindingsDeps, goal: Goal, card: Card, id: string, ruling: Omit<FindingRuling, 'at'>): CardRun {
  const at = deps.clock();
  let owed: OwedEvent[] = [];
  const next = deps.updateRun(goal.id, card.id, (persisted) => {
    if (!persisted) throw new Error(`card ${card.id} has no card run in goal ${goal.id}; nothing to rule on`);
    const findings = ruleFindingOf(persisted, id, { at, ...ruling });
    // A finding that held a ruling passed `ruleFindingOf` only as the recorded ruling given again (issue 906): no FINDING_RULED, and the lift below applies.
    const recorded = persisted.findings.some((f) => f.id === id.toUpperCase() && f.ruling);
    owed = recorded ? [] : [deps.owe(goal, 'FINDING_RULED', { finding: id.toUpperCase(), ruling: { at, ...ruling } })];
    const lift = liftRuledStop(persisted.review, findings, at, ruling.by);
    if (!lift) return { ...persisted, findings, journalOwed: deps.owedWith(goal.id, persisted, ...owed) };
    const { review, pass, ruled } = lift;
    owed.push(deps.owe(goal, 'REVIEW_DECIDED', { invocationId: pass.invocationId, reviewer: pass.reviewer, candidateDigest: pass.candidateDigest, candidateSha: pass.candidateSha, outcome: 'pass', ruled: true, by: ruling.by, ruledFindings: ruled }));
    return { ...persisted, findings, review, state: 'SHIP', stop: undefined, blocker: undefined, journalOwed: deps.owedWith(goal.id, persisted, ...owed) };
  });
  deps.deliverOwed(goal, card, next, { keys: owed.map((o) => o.key) });
  return next;
}

/**
 * The owner's continuation of a run stopped for review (card T1-CONTINUE-REVIEW-2): one locked update of the record read inside the
 * lock (`continueReviewStop`), state BUILD for `selectCardState`, no counter, finding, receipt or deadline moved, and one owed
 * CARD_STATE event with the continuation in its persisted data (`deliverOwed`). A refusal writes and appends nothing.
 *
 * A run stopped for ci (card T1-CONTINUE-CI, `continueCiStop`) takes what a CI code defect does in `refutePatch`: the episode
 * `afterShipFailure` returns, no DoD or blocked receipt, the CI ledger, review, findings, candidate and deadline as they were. The
 * update also owes the ATTEMPT_FINISHED of the refuted success (`refutedBy` `continuation`) and the ATTEMPT_STARTED of a promoted
 * running repair, with the data `refuteDirective` journals. The act appends the first two; the promotion stays owed and the next
 * `card next` appends it, after the controller's GOAL_STATE re-admission, so the audit counts no work after the goal's stop.
 *
 * A run stopped for auth (card T0-CONTINUE-AUTH-STOP, `continueAuthStop`) loses its stop and blocker, every receipt, the candidate,
 * the review ledger, findings, CI ledger, effort episode and deadline kept, and the update owes the one CARD_STATE: the next
 * `card next` selects the run's state from that evidence, a ship of a reviewed candidate included, and starts no attempt.
 */
export function continueStop(deps: FindingsDeps, goal: Goal, card: Card, act: Omit<ContinuationAct, 'at'>): CardRun {
  const at = deps.clock();
  let owed: OwedEvent[] = [];
  let hold: string[] = [];
  const next = deps.updateRun(goal.id, card.id, (persisted) => {
    if (!persisted) throw new Error(`card ${card.id} has no card run in goal ${goal.id}; nothing to continue`);
    if (persisted.state === 'STOP' && persisted.stop?.reason === 'ci') {
      const { continuation, step } = continueCiStop(persisted, { ...act, at }, checkAdmission(persisted.deadline, at).phase === 'open');
      owed = [deps.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { by: continuation.by, reason: continuation.reason, stop: 'ci' } })];
      if (step.refuted) owed.push(deps.owe(goal, 'ATTEMPT_FINISHED', { n: step.refuted.n, outcome: 'fail', cause: step.refuted.cause, refutedBy: 'continuation' }));
      if (step.promoted && step.action.action === 'attempt') {
        const started = deps.owe(goal, 'ATTEMPT_STARTED', { n: step.promoted.n, effort: step.promoted.effort, escalated: step.action.escalated, promoted: true, from: step.promoted.from, reason: 'ship-failure' });
        owed.push(started);
        hold = [started.key];
      }
      return { ...persisted, effort: step.episode, continuations: [...persisted.continuations, continuation], state: 'BUILD', stop: undefined, blocker: undefined, dodReceipt: undefined, blockedReceipt: undefined, journalOwed: deps.owedWith(goal.id, persisted, ...owed) };
    }
    if (persisted.state === 'STOP' && persisted.stop?.reason === 'auth') {
      const continuation = continueAuthStop(persisted, { ...act, at });
      owed = [deps.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { by: continuation.by, reason: continuation.reason, stop: 'auth' } })];
      return { ...persisted, continuations: [...persisted.continuations, continuation], state: 'BUILD', stop: undefined, blocker: undefined, journalOwed: deps.owedWith(goal.id, persisted, ...owed) };
    }
    const { continuation, review } = continueReviewStop(persisted, { ...act, at }, deps.config.formalReview.command.length > 0);
    const { by, reason, decisions, admits } = continuation;
    owed = [deps.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { by, reason, stop: continuation.stop.reason, decisions, admits } })];
    return { ...persisted, review, continuations: [...persisted.continuations, continuation], state: 'BUILD', stop: undefined, blocker: undefined, journalOwed: deps.owedWith(goal.id, persisted, ...owed) };
  });
  deps.deliverOwed(goal, card, next, { keys: owed.map((o) => o.key), hold });
  return next;
}

/**
 * The owner's amendment of a started card (card T1-CARD-AMEND; docs/ARCHITECTURE.md): one locked update, every refusal decided
 * before it, that records the changed contract fields and drops the evidence they invalidate; it owes one NOTE event.
 */
export function amendCard(deps: FindingsDeps, goal: Goal, card: Card, act: { by: string; reason: string }): CardRun {
  const [at, by, reason] = [deps.clock(), act.by.trim(), act.reason.trim()];
  let owed: OwedEvent[] = [];
  const next = deps.updateRun(goal.id, card.id, (persisted) => {
    if (!persisted) throw new Error(`card ${card.id} has no card run in goal ${goal.id}; nothing to amend`);
    const refusal = amendmentRefusal(deps, card, persisted, by, reason);
    if (refusal) throw new Error(refusal);
    const changed = changedContractFields(persisted.contract!, card);
    const invalidated = invalidatedBy(changed);
    const revision = persisted.cardRevision + 1;
    let run: CardRun = { ...persisted, cardRevision: revision, contract: contractDigests(card), amendments: [...persisted.amendments, { at, by, reason, revision, changed, invalidated }] };
    if (invalidated.includes('dod')) run = { ...run, dodReceipt: undefined, blockedReceipt: undefined, effort: run.effort?.terminal === 'succeeded' ? reopenAfterReviewBlock(run.effort, `amendment ${revision}`) : run.effort };
    if (invalidated.includes('review')) {
      const old = run.candidate?.digest;
      const digest = old === undefined ? undefined : amendedDigest(old, 1);
      run = { ...run, blockedReceipt: undefined, candidate: run.candidate && digest ? { ...run.candidate, digest } : run.candidate, ci: { ...run.ci, reruns: run.ci.reruns.map((r) => (digest && r.candidate === old ? { ...r, candidate: digest } : r)) } };
    }
    owed = [deps.owe(goal, 'NOTE', { amendment: { by, reason, revision, changed, invalidated } })];
    return { ...run, journalOwed: deps.owedWith(goal.id, persisted, ...owed) };
  });
  deps.deliverOwed(goal, card, next, { keys: owed.map((o) => o.key) });
  return next;
}

/** Why the locked record admits no amendment (R6); undefined when it admits one. */
function amendmentRefusal(deps: FindingsDeps, card: Card, run: CardRun, by: string, reason: string): string | undefined {
  if (run.state === 'DONE') return `the card run of ${card.id} is DONE; a change to the card goes to a follow-up card`;
  if (run.mergeVerified) return 'the candidate is merged; a change to the card goes to a follow-up card';
  const open = deps.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
  if (open.length) return `operation(s) of this card are unresolved (${open.join(', ')}); reconcile them first`;
  const flight = inFlight(run, 'formal');
  if (flight) return `${flight}; amend after its verdict lands`;
  if (run.pendingRepair) return `a ${run.pendingRepair.kind} repair is pending (${run.pendingRepair.detail}); finish it first`;
  if (!run.contract) return 'the card run holds no contract (it was created before T1-CARD-CONTRACT-2), so no amendment can be recorded';
  if (!changedContractFields(run.contract, card).length) return "the run's contract equals the card's: no contract field changed";
  if (!by) return 'by is blank: name who amends the card';
  if (!reason) return 'reason is blank: say why the card changed';
  return undefined;
}

/**
 * A disposition changes the persisted run under the card-run lock (`GoalStore.updateCardRun`), never the
 * caller's snapshot: the record is read inside the lock, a stop saved meanwhile refuses, the lease is
 * fenced at the run's generation, and only the changed finding is written back into that record, so no
 * disposition overwrites another window's. The write owes the event of the disposition it stores (card T0-FINDING-EVENTS-OWED):
 * FINDING_DISPUTED for a disputed finding, FINDING_ACCEPTED for one open again. The command appends it after the write; an
 * append that fails is made once by the next card command that delivers owed events.
 */
function changeFinding(deps: FindingsDeps, goal: Goal, card: Card, run: CardRun, id: string, change: (findings: ReviewFinding[]) => ReviewFinding[]): CardRun {
  let owed: OwedEvent | undefined;
  const next = deps.updateRun(goal.id, card.id, (persisted) => {
    const current = persisted ?? run;
    guardFindingsMutation(current);
    if (current.ownerGeneration !== undefined) deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), current.ownerGeneration, currentActor(), deps.clock());
    const changed = change(current.findings).find((f) => f.id === id.toUpperCase())!;
    const last = changed.disputes.at(-1)!;
    owed = changed.disposition === 'disputed' ? deps.owe(goal, 'FINDING_DISPUTED', { finding: changed.id, note: last.note, kind: last.kind, disputes: changed.disputes.length }) : deps.owe(goal, 'FINDING_ACCEPTED', { finding: changed.id });
    return { ...current, findings: current.findings.map((f) => (f.id === changed.id ? changed : f)), journalOwed: deps.owedWith(goal.id, current, owed) };
  });
  deps.deliverOwed(goal, card, next, { keys: [owed!.key] });
  return next;
}

/**
 * The existing run of a card, read only: the run in `goalId` when given, else the one goal that runs the
 * card; several candidate goals need an explicit choice. Nothing is created and no deadline starts.
 */
export function findRun(deps: FindingsDeps, cardId: string, goalId?: string): CardRun | undefined {
  if (goalId) return deps.store.getCardRun(goalId, cardId);
  const runs = deps.store
    .listGoals()
    .map((g) => deps.store.getCardRun(g.id, cardId))
    .filter((r): r is CardRun => Boolean(r));
  if (runs.length > 1) throw new Error(`card ${cardId} runs in ${runs.length} goals (${runs.map((r) => r.goalId).join(', ')}); pass --goal <id>`);
  return runs[0];
}
