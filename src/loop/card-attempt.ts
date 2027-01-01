/**
 * The attempt commands of a card run: the record of an attempt outcome, with the DoD and RED receipts of a success, and
 * the author's withdrawal of a candidate.
 */
import { existsSync, lstatSync } from 'node:fs';
import { checkAdmission } from '../core/deadlines.ts';
import { afterShipFailure, createEpisode, finishAttempt, nextEffortAction, startAttempt } from '../core/effort.ts';
import { amendedDigest } from '../core/contract.ts';
import { type CardRun, cardOwedEvent, type Card, type Goal, type OwedEvent } from '../core/types.ts';
import { baselineEffort, implementerLadder } from '../core/roles.ts';
import { resourceKeys } from '../coordination/lease.ts';
import { OPEN_OPERATION_STATUSES } from '../coordination/reconcile.ts';
import { lineKinds } from '../artifacts/run-records.ts';
import { prSummaryBody } from '../delivery/github-ship.ts';
import { mutantsMarkerPath } from '../review/mutants.ts';
import { currentActor } from '../state/journal.ts';
import { type AttemptArtifactId, writeAttemptArtifact } from '../state/attempt-artifacts.ts';
import type { CardHost } from './card-host.ts';
import { type ReviewCommonDeps, contractGate, formalAllowance, inFlight, invocationBlocking, redTests, reviewCheckout, ruledPass } from './card-review-common.ts';

/**
 * What the functions of this file read through `deps`: members of `CardHost`, and what the functions they call in other
 * files read.
 */
export type AttemptDeps = Pick<CardHost, 'config' | 'paths' | 'repo' | 'git' | 'leases' | 'clock' | 'updateRun' | 'owe' | 'owedWith' | 'store' | 'save' | 'deliverOwed' | 'ops' | 'loopDod'> & ReviewCommonDeps;

/** A pending repair clears on a successful attempt; a rejected RED receipt clears only when the success brings a replacement receipt, so the rejected one is never reloaded as proof. */
export function clearsPendingRepair(pending: CardRun['pendingRepair'], input: { outcome: 'success' | 'fail' | 'not-counted'; redReceipt?: string }): boolean {
  if (!pending || input.outcome !== 'success') return false;
  if (pending.kind !== 'red-missing') return true;
  return input.redReceipt !== undefined && input.redReceipt !== pending.rejectedReceipt;
}

/** Record an attempt outcome and, on success, the DoD/RED receipts. */
export function recordAttempt(deps: AttemptDeps, goal: Goal, card: Card, run: CardRun, input: { outcome: 'success' | 'fail' | 'not-counted'; cause?: string; notCountedReason?: 'expected-red' | 'quota' | 'admission-hold' | 'tool-outage' | 'env-setup'; progress?: boolean; evidence?: string; dodReceipt?: string; redReceipt?: string; candidateSha?: string; checksGained?: string[]; checksLost?: string[]; artifacts?: Partial<Record<AttemptArtifactId['role'], string>>; prSummary?: string }): CardRun {
  const now = deps.clock();
  // The `--evidence "review:<proof>"` of a success is its review proof: a file, never inline evidence.
  if (input.outcome === 'success' && input.evidence?.startsWith('review:')) input = { ...input, evidence: undefined, artifacts: { ...input.artifacts, 'review-proof': input.evidence.slice(7) } };
  // The stored run, as everywhere: a caller's snapshot never writes its generation, a stop or older evidence back. This
  // writer applies no fence (see docs/OPERATIONS.md, Sessions): what it records lands on the stored run as it is.
  run = deps.store.getCardRun(goal.id, card.id) ?? run;
  // A marker means a source file may hold a mutant (card T1-VERIFY-MUTANTS-PROMPT), so nothing is recorded, not even an owed event.
  // Only whether something is at the path counts: no marker is read, and a dangling link is still something there.
  const mutantMarker = mutantsMarkerPath(reviewCheckout(deps, run), card.id);
  // ENOTDIR (the worktree path is a regular file; POSIX says so where Windows reports no entry) is no marker (card
  // T0-DIRTY-SUCCESS-2 R9); every other error propagates.
  let markerStat: ReturnType<typeof lstatSync> | undefined;
  try {
    markerStat = lstatSync(mutantMarker, { throwIfNoEntry: false });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOTDIR') throw err;
  }
  if (markerStat) throw new Error(`a mutant run is in progress or was interrupted: ${mutantMarker} exists, so a source file may hold a mutant; finish the sweep or run \`aidlc card mutants ${card.id} --restore\` first`);
  // R4: an owed event a lost append left is journaled before anything is recorded or refused (card T0-JOURNAL-FAULT-EVENTS).
  deps.deliverOwed(goal, card, run);
  // The contract gate (card T0-CONTRACT-GATE-2 R2) on the record read above, before the one write; an amendment recorded
  // after that read refuses the write as stale.
  const gate = contractGate(card, run);
  if (gate) throw new Error(gate);
  // A success that lost checks contradicts itself: lost checks are a failed check, recorded as one.
  if (input.outcome === 'success' && input.checksLost?.length) throw new Error(`a successful attempt cannot report lost checks (${input.checksLost.join(', ')}); record the attempt as fail with the cause`);
  // The PR summary is the public text of a success, checked whole as the ship checks a card's section, which a level 1 or 2 heading would end.
  const summary = input.prSummary, unfit = summary === undefined ? undefined : input.outcome !== 'success' ? `the outcome is ${input.outcome}` : summary.split(/\r?\n/).map(lineKinds()).includes('heading') ? 'a level 1 or 2 heading outside a fence' : prSummaryBody(summary, card.id, false).reason;
  if (unfit) throw new Error(`--pr-summary refused: ${unfit}; nothing was recorded`);
  if (summary !== undefined) input = { ...input, artifacts: { ...input.artifacts, 'pr-summary': summary } };
  // A success on a tdd card binds the candidate and ends the episode; without a RED receipt the card could never ship, so
  // it is refused before anything is recorded and the caller records it again with the receipt. The receipt checked is the
  // one the save below records, and a blank one is none (card T0-RED-RECEIPT-NONBLANK).
  const red = input.redReceipt ?? run.redReceipt;
  if (input.outcome === 'success' && card.tdd && !red?.trim()) throw new Error(`a successful attempt on tdd card ${card.id} needs a RED receipt: the one it would record, the attempt's or else the run's, is missing or blank, and nothing was recorded; record it again with --red-receipt "<sha>:<test>"`);
  const ladder = implementerLadder(goal.roleProfiles);
  let episode = run.effort ?? createEpisode(card.id, 'implementer', baselineEffort(card, ladder), ladder);
  const owed: OwedEvent[] = [];
  if (!episode.attempts.some((a) => a.outcome === 'running')) {
    // The agent skipped `card next`: open the attempt under the same bounded rules before finishing it.
    const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
    if (action.action !== 'attempt') throw new Error(action.action === 'stop' ? `no attempt may start: ${action.reason}: ${action.detail}` : `episode already succeeded; ship the candidate instead, or, while no R3 decision has decided it, withdraw it first with \`aidlc card withdraw ${card.id} --cause "<finding>"\``);
    episode = startAttempt(episode, action.effort, now);
    owed.push(deps.owe(goal, 'ATTEMPT_STARTED', { n: action.n, effort: action.effort, escalated: action.escalated, implicit: true, startedAt: now }));
  }
  const finishedN = episode.attempts.find((a) => a.outcome === 'running')?.n;
  const started = episode;
  episode = finishAttempt(episode, { finishedAt: now, outcome: input.outcome, cause: input.cause, notCountedReason: input.notCountedReason, progress: input.progress, evidence: input.evidence, checksGained: input.checksGained, checksLost: input.checksLost });
  const finishedEvent = owed.push(deps.owe(goal, 'ATTEMPT_FINISHED', { outcome: input.outcome, cause: input.cause, progress: input.progress, evidence: input.evidence })) - 1;
  let outcome = input.outcome;
  let candidate = run.candidate;
  if (input.outcome === 'success') {
    // What the probe of this call read, for the DoD record; a probe that threw, or none, leaves it unset.
    let probed: { sha: string; clean: boolean } | undefined, probeError: string | undefined;
    if (deps.config.shipPath !== 'dry-run' && run.worktree && existsSync(run.worktree)) {
      let entries: string[] = [];
      try {
        const c = deps.git.candidate(run.worktree);
        candidate = { sha: c.sha, dirty: c.dirty, untracked: c.untracked, digest: c.digest };
        probed = { sha: c.sha, clean: !c.dirty };
        entries = c.entries;
      } catch (err) {
        probeError = String(err); // the prior candidate stays; with a review gate the success is refused below
      }
      // A probe that returned entries refuses the success before the write (card T0-DIRTY-SUCCESS): a dirty candidate can
      // never be reviewed or shipped, and recording it would end the episode.
      if (entries.length) throw new Error(`the worktree ${run.worktree} has uncommitted or untracked changes (${entries.slice(0, 5).join(', ')}${entries.length > 5 ? ', ...' : ''}); nothing was recorded: commit, remove or ignore (for example in .gitignore) each entry, then record the attempt again`);
      // A receipt that starts like a commit has to name one that the candidate holds; without it no test of RED is compared. Other text is kept as given.
      // `--disambiguate` reads object ids alone: elsewhere git takes a branch or a tag with such a name, and a tag object for its commit.
      const named = card.tdd && probed ? /^\s*([0-9a-f]{7,40})\b/i.exec(red ?? '')?.[1] : undefined;
      const ids = named ? deps.git.runner('git', ['rev-parse', `--disambiguate=${named}`], { cwd: run.worktree, timeoutMs: 60_000 }).stdout.split(/\s+/) : [];
      if (named && !ids.some((id) => deps.git.objectType(run.worktree!, id) === 'commit' && deps.git.contains(run.worktree!, probed!.sha, id))) throw new Error(`the RED receipt starts with ${named}, which git does not find as a commit of the candidate ${probed!.sha.slice(0, 12)}; nothing was recorded: record the success again with --red-receipt "<sha>:<test>"`);
      // R3 is shown the lines that a test lost after RED; of a test that is gone nothing is left to compare.
      const gone = (probed && redTests(deps, run.worktree, run.mode, card, red, probed.sha)?.files.filter((f) => f.gone)) || [];
      if (gone.length) throw new Error(`the candidate lacks ${gone.map((f) => JSON.stringify(f.path)).join(', ')}, a test of its RED commit; nothing was recorded: restore it, or prove RED on a commit that lacks it too and record the success again with --red-receipt "<sha>:<test>"`);
    } else if (input.candidateSha) {
      candidate = { sha: input.candidateSha, dirty: false, untracked: [], digest: input.candidateSha };
    }
    // A digest this call computed takes `amendedDigest` once per amendment that invalidated `review` (card T1-CARD-AMEND R4).
    if (candidate && candidate !== run.candidate) candidate = { ...candidate, digest: amendedDigest(candidate.digest, (run.amendments ?? []).filter((a) => a.invalidated.includes('review')).length) };
    // A withdrawn candidate takes a repair: nothing is recorded until the success brings another candidate (card T0-CANDIDATE-WITHDRAW).
    if (run.pendingRepair?.kind === 'withdrawn' && candidate?.digest === run.pendingRepair.candidateDigest) throw new Error(`candidate ${(candidate?.sha ?? 'none').slice(0, 12)} is the withdrawn one (${run.pendingRepair.detail}); commit the repair and record the attempt again`);
    // The success that clears a merge-conflict repair records the merge of a moved base: a base-sync candidate
    // (T0-BASE-SYNC-REVIEW). So does the repair of a base-sync candidate no R3 decision has decided yet (an R2 block after
    // the merge): the base moved all the same, and the repaired merge is reviewed rather than stopped.
    const prior = run.candidate;
    const repairsBaseSync = prior?.baseSync === true && !run.review.invocations.some((i) => i.candidateDigest === prior.digest && (i.outcome === 'pass' || i.outcome === 'block'));
    // Only a success reaches this branch, and it must clear the merge-conflict repair (T0-BASE-SYNC-REVIEW R2): a failed or
    // not-counted attempt never records a base-sync candidate.
    const clearsMerge = run.pendingRepair?.kind === 'merge-conflict' && clearsPendingRepair(run.pendingRepair, input);
    // A clean merge of a base commit into the candidate R3 last passed is one too, once the gate finds the R3 allowance used for it (T0-BASE-SYNC-CLEAN-MERGE).
    let mergesBase = false;
    if (prior && probed && run.worktree && run.review.substantiveDecisions >= formalAllowance(deps, { ...run, candidate }, card) && [...run.review.invocations].reverse().find((i) => i.candidateDigest === prior.digest && (i.outcome === 'pass' || i.outcome === 'block'))?.outcome === 'pass') {
      // Commits after the merge that change only the card file, such as a lane's evidence lines, keep it one (T0-BASE-SYNC-CLEAN-MERGE-2).
      const merge = deps.git.firstAfter(run.worktree, prior.sha, probed.sha, `${deps.config.cardsDir}/${card.id}.md`);
      const second = merge && deps.git.cleanMergeParent(run.worktree, merge, prior.sha);
      const base = second && deps.git.resolveBase(run.worktree, deps.config.base);
      mergesBase = Boolean(second && base && deps.git.contains(run.worktree, base.ref, second));
    }
    if (candidate && (clearsMerge || repairsBaseSync || mergesBase)) candidate = { ...candidate, baseSync: true };
    // Each review gate finds its decisions by the candidate digest, so with a gate configured a success that binds no
    // candidate could never ship (card T0-SUCCESS-NO-CANDIDATE, issue 968): it is refused before the attempt is recorded.
    if (!candidate && (deps.config.preReview.command.length > 0 || deps.config.formalReview.command.length > 0)) throw new Error(`a successful attempt on card ${card.id} binds no candidate: the worktree ${run.worktree ?? '(none recorded)'} gave none and the run holds none, so no review decision could be found for it; no attempt was recorded. Record it again with --candidate-sha <sha> of the committed candidate, or from a worktree whose candidate the loop can read`);
    // The PR summary binds only a commit the probe of this call read, clean since a dirty one is refused above, the commit its loop DoD record names.
    if (summary !== undefined && !probed) throw new Error(`--pr-summary refused: no probe of this call read a clean commit in the worktree ${run.worktree ?? '(none recorded)'}; nothing was recorded`);
    // The DoD receipt is the session's own statement and has no default (card T0-DOD-RECEIPT-REQUIRED): after every refusal above, before the save.
    if (typeof input.dodReceipt !== 'string' || input.dodReceipt.trim() === '') throw new Error(`a successful attempt on card ${card.id} needs a DoD receipt: the attempt carries none or a blank one, and nothing was recorded; record it again with --dod-receipt "<command: exit code and counts>"`);
    // With a review gate, a candidate of an earlier call is no proof for this success (card T0-ATTEMPT-PROBE-REQUIRED, issue 1724).
    if (probeError !== undefined && (deps.config.preReview.command.length > 0 || deps.config.formalReview.command.length > 0)) throw new Error(`the candidate probe of the worktree ${run.worktree} failed (${probeError}), so the prior candidate ${(candidate?.sha ?? 'none').slice(0, 12)} is no proof of this success, and --candidate-sha does not replace the probe; nothing was recorded: record the attempt again after a fresh clean read of the worktree`);
    // Every refusal has passed: the loop runs the DoD once and records what it gave on the attempt; the record rides on
    // the one save below (card T1-DOD-RECORD).
    const loopDod = deps.loopDod(card, run.worktree, probed);
    // A DoD that ran and did not end with dod_exit refutes the success (card T1-DOD-GATE, issue 124): the attempt is finished
    // again from the episode before this call finished it, as a counted failure, and the stored candidate stays.
    const refuted = !loopDod.ran ? undefined : loopDod.timedOut ? `loop DoD timed out after ${loopDod.timeoutMs} ms` : loopDod.exitCode === null ? `loop DoD ended without an exit code, expected ${loopDod.expectedExit}` : loopDod.exitCode !== loopDod.expectedExit ? `loop DoD exit ${loopDod.exitCode}, expected ${loopDod.expectedExit}` : undefined;
    if (refuted) {
      const evidence = [input.evidence, `worker receipt: ${input.dodReceipt}`].filter((e) => e).join('; ');
      episode = finishAttempt(started, { finishedAt: now, outcome: 'fail', cause: refuted, progress: input.progress, evidence, checksGained: input.checksGained, checksLost: input.checksLost });
      // The event queued above keeps its key and place and takes the outcome of the refutation.
      owed[finishedEvent] = cardOwedEvent(owed[finishedEvent]!.key, 'ATTEMPT_FINISHED', goal.generation, { outcome: 'fail', cause: refuted, progress: input.progress, evidence, refutedBy: 'loop-dod' });
      outcome = 'fail';
      candidate = run.candidate;
    }
    episode = { ...episode, attempts: episode.attempts.map((a) => (a.n === finishedN ? { ...a, loopDod } : a)) };
  }
  // The files of a success that stands are written before the one save, keyed by its ATTEMPT_FINISHED, which keeps its key and place and names them (issue 1393).
  const finished = owed[finishedEvent]!, written = outcome === 'success' ? Object.entries(input.artifacts ?? {}).flatMap(([role, text]) => text === undefined ? [] : [[role, writeAttemptArtifact(deps.paths.evidence, { goalId: goal.id, cardId: card.id, attempt: finished.key, role: role as AttemptArtifactId['role'] }, text, candidate?.digest ?? '', now)] as const]) : [];
  if (written.length) owed[finishedEvent] = cardOwedEvent(finished.key, 'ATTEMPT_FINISHED', goal.generation, { ...finished.data, attempt: finished.key, n: finishedN, candidateSha: candidate?.sha, candidateDigest: candidate?.digest, artifacts: Object.fromEntries(written) });
  if (written.length) episode = { ...episode, attempts: episode.attempts.map((a) => (a.n === finishedN ? { ...a, artifactKey: finished.key } : a)) };
  // A failed check, or lost checks, leave no DoD evidence: neither the active receipt nor the one a block retained.
  const checksHold = input.outcome === 'not-counted' && !input.checksLost?.length;
  // The finished attempt and its owed events land in one write; the events are appended after it (card T0-JOURNAL-FAULT-EVENTS).
  const saved = deps.save({ ...run, effort: episode, dodReceipt: outcome === 'success' ? input.dodReceipt : checksHold ? run.dodReceipt : undefined, redReceipt: red, candidate, evidence: [...run.evidence, ...written.map(([, ref]) => ref)], pendingRepair: clearsPendingRepair(run.pendingRepair, { ...input, outcome }) ? undefined : run.pendingRepair, blockedReceipt: checksHold ? run.blockedReceipt : undefined, journalOwed: deps.owedWith(goal.id, run, ...owed) });
  deps.deliverOwed(goal, card, saved, { keys: owed.map((o) => o.key) });
  return saved;
}

/**
 * The author withdraws a bound candidate no R3 decision has decided (card T0-CANDIDATE-WITHDRAW, issue 128), or whose latest
 * R3 decision is an advisory block (card T0-ADVISORY-WITHDRAW). The finding
 * refutes the success that bound it as a failed ship does, so that attempt is a counted failure with the finding as its
 * cause and the repair is the ladder's next attempt: no review allowance pays for a withdrawal, so the ladder bounds it.
 * Every refusal is decided before the one write, which carries the owed event, and writes nothing: an event an earlier
 * command still owes waits for `card next`.
 */
export function withdrawCandidate(deps: AttemptDeps, goal: Goal, card: Card, caller: CardRun, cause: string): CardRun {
  const now = deps.clock();
  const finding = cause.trim();
  if (!finding) throw new Error('a withdrawal needs the finding that refutes the candidate: --cause "<finding>"');
  if ((deps.store.getGoal(goal.id) ?? goal).terminal) throw new Error(`goal ${goal.id} is terminal; nothing can be withdrawn`);
  let owed: OwedEvent | undefined;
  const saved = deps.updateRun(goal.id, card.id, (persisted) => {
    const current = persisted ?? caller;
    const refusal = withdrawalRefusal(deps, goal, card, current, now);
    if (refusal) throw new Error(refusal);
    const step = afterShipFailure(current.effort!, `withdrawn: ${finding}`, { harderProblem: true, limitsPermit: true });
    if (step.action.action !== 'attempt' || !step.refuted) throw new Error(`the effort ladder admits no repair attempt, so candidate ${current.candidate!.sha.slice(0, 12)} stays bound and goes to review: ${step.action.action === 'stop' ? `${step.action.reason}: ${step.action.detail}` : 'no success to refute'}`);
    if (current.ownerGeneration !== undefined) deps.leases.fence(resourceKeys.card(deps.repo.key, card.id), current.ownerGeneration, currentActor(), now);
    owed = deps.owe(goal, 'ATTEMPT_FINISHED', { n: step.refuted.n, outcome: 'fail', cause: step.refuted.cause, refutedBy: 'withdrawn' });
    return { ...current, state: 'BUILD', effort: step.episode, dodReceipt: undefined, blockedReceipt: undefined, pendingRepair: { kind: 'withdrawn', detail: finding, at: now, candidateDigest: current.candidate!.digest }, journalOwed: deps.owedWith(goal.id, current, owed) };
  });
  deps.deliverOwed(goal, card, saved, { keys: [owed!.key] });
  return saved;
}

/** Why the locked record admits no withdrawal; undefined when it admits one. */
function withdrawalRefusal(deps: AttemptDeps, goal: Goal, card: Card, run: CardRun, now: string): string | undefined {
  if (run.stop || run.state === 'STOP') return `card run is stopped (${run.stop?.reason ?? 'STOP'}); nothing can be withdrawn: ${run.stop?.nextAction ?? 'resolve the stop first'}`;
  if (run.mergeVerified) return 'the candidate is merged; a defect in it goes to a follow-up card';
  if (checkAdmission(run.deadline, now).phase !== 'open') return `the card deadline ${run.deadline} has passed, so no repair attempt may start`;
  const candidate = run.candidate;
  if (!candidate) return 'no candidate is bound to this run; nothing to withdraw';
  if (run.effort?.terminal !== 'succeeded') return 'the effort episode is open, so no success binds the candidate; repair it and record the attempt';
  if (run.pendingRepair) return `a ${run.pendingRepair.kind} repair is pending (${run.pendingRepair.detail}); finish it first`;
  const flight = inFlight(run, 'pre') ?? inFlight(run, 'formal');
  if (flight) return `${flight}; withdraw after its verdict lands`;
  // The latest R3 decision on the candidate refuses unless it is an advisory block (card T0-ADVISORY-WITHDRAW, issue 449): the
  // advisory finding may be an introduced defect, and its fix goes back through the DoD and its own R3 decision. A ruled pass is
  // the standing decision and refuses whatever invocation follows it.
  const decided = [...run.review.invocations].reverse().find((i) => i.candidateDigest === candidate.digest && (i.outcome === 'pass' || i.outcome === 'block'));
  if (ruledPass(run) || (decided && !(decided.outcome === 'block' && !invocationBlocking(deps, run, card, decided)))) return `R3 decided candidate ${candidate.sha.slice(0, 12)}, so it cannot be withdrawn; ship it, repair a block, or take the defect to a follow-up card`;
  const open = deps.ops.list({ goalId: goal.id, cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
  return open.length ? `operation(s) of this card are unresolved (${open.join(', ')}); reconcile them first` : undefined;
}
