/**
 * Card runner (plan v5 §5 card states, R14-R27, Q1/Q6/Q7/Q8/Q23).
 *
 * Gathers evidence with probes, selects the card state by precedence, and executes the
 * bounded action the state permits: PREPARE claims the card lease and starts/attaches the
 * worktree; BUILD checks RED/DoD receipts (the agent implements); SHIP runs the single ship
 * path with preserved base/mode and feeds the review/CI ledgers; REVIEW_FIX hands defects
 * back; CLOSE verifies closure predicates; DONE/STOP return. Every attempt is recorded in the
 * effort episode; every external mutation records intent first.
 */
import { existsSync, lstatSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { REVIEW_EXHAUSTED_REASON, SHIP_REASON, selectCardState, type CardDecision, type CardEvidence } from '../core/card-machine.ts';
import { checkAdmission } from '../core/deadlines.ts';
import { afterShipFailure, createEpisode, finishAttempt, ladderNumber, nextEffortAction, reopenAfterReviewBlock, settleDisputedRepair, startAttempt } from '../core/effort.ts';
import { acceptFinding, disputeFinding, findingsOfBlock, liftRuledStop, reviewExhausted as reviewExhaustedOf, ruleFinding, reviewRequestKey, type ClassifiedVerdict } from '../core/review-policy.ts';
import { hasUnreconciledRerun } from '../core/ci-policy.ts';
import { makeStop } from '../core/stop.ts';
import { envValue } from '../core/env-name.ts';
import { amendedDigest, changedContractFields, contractDigests, invalidatedBy } from '../core/contract.ts';
import { admittedDecisions, continueAuthStop, continueCiStop, continueReviewStop, type ContinuationAct } from '../core/continuation.ts';
import { ActorIdentity, CardRun, type CardState, type FindingRuling, cardOwedEvent, journalHoldsOwed, leaseEventFor, leaseLive, operationIdOf, sameLeaseOwner, takeoverIntentFor, type Card, type DisputeKind, type EffortEpisode, type EffortLevel, type Goal, type JournalEvent, type Lease, type LoopDod, type OperationRecord, type OwedEvent, type PreReviewRound, type ReviewFinding, type StopRecord, type Verdict } from '../core/types.ts';
import { baselineEffort, implementerLadder } from '../core/roles.ts';
import { LeaseStore, FencedError, resourceKeys, type ClaimResult } from '../coordination/lease.ts';
import { OPEN_OPERATION_STATUSES, OPEN_PAST_INTENT_STATUSES, OperationLedger } from '../coordination/reconcile.ts';
import { ReviewQueue } from '../coordination/review-queue.ts';
import { GitProbe } from '../probes/git.ts';
import { GhProbe } from '../probes/gh.ts';
import { run, runSync, type Runner, type SyncRunner } from '../probes/exec.ts';
import { cardWorktreePath, codeSpan, decideWorktree, shellArg, worktreeStartCommands } from '../delivery/worktree.ts';
import { lessonsPath, readLessons } from '../artifacts/lessons.ts';
import { DryRunShipPath, ScaffoldShipPath, thrownText, type ShipPath, type ShipResult } from '../delivery/ship.ts';
import { GitHubShipPath } from '../delivery/github-ship.ts';
import { dodCall, mutantsMarkerPath } from '../review/mutants.ts';
import { REPRO_REQUEST } from '../review/repro.ts';
import { policyHash, type PanelResult } from '../review/pre-review.ts';
import { Journal, currentActor } from '../state/journal.ts';
import { GoalStore } from '../state/goal-store.ts';
import { StoreError } from '../state/store.ts';
import { requireAuthority } from '../core/authorization.ts';
import type { StatePaths, RepoIdentity } from '../state/paths.ts';
import type { ProjectConfig } from '../config.ts';
import { resolveWorktreeRoot } from '../config.ts';
import type { CardDirective, CardHost, DispatchWriter } from './card-host.ts';
import { admitReview, blockAnswered, classRepairNote, collectDelta, contractChanged, contractGate, formalAllowance, inFlight as inFlightOf, invocationBlocking, lastFormalInvocation, lastReviewedSha, preReviewEligibility, quotedList, revalidateReloaded, reviewCheckout, reviewNextAction, reviewPolicy as reviewPolicyOf, ruledPass, withContest } from './card-review-common.ts';
import { preReview, preReviewGate } from './card-pre-review.ts';
import { formalReviewGate } from './card-formal-gate.ts';
import { formalReview } from './card-formal-review.ts';
import { adoptMerge, ciReconcile, close, markClosure } from './card-closure.ts';
import { applyShipResult } from './card-ship-result.ts';

export type { CardDirective } from './card-host.ts';
export { quotedList } from './card-review-common.ts';
export { ReviewPoolWaitError } from './card-formal-review.ts';
export { hasConflictDiagnostic, reopenEpisode } from './card-ship-result.ts';

export interface CardRunnerDeps {
  paths: StatePaths;
  repo: RepoIdentity;
  config: ProjectConfig;
  store?: GoalStore;
  leases?: LeaseStore;
  queue?: ReviewQueue;
  ops?: OperationLedger;
  git?: GitProbe;
  gh?: GhProbe;
  runner?: SyncRunner;
  /** Concurrent runner for review panels; defaults to the async spawn, or wraps `runner` when a scripted one is given. */
  asyncRunner?: Runner;
  shipPath?: ShipPath;
  /** Refuse shipping in a driver worker; ordinary card commands retain their default. */
  allowShip?: boolean;
  now?: () => string;
  /** How long the DoD a recorded success runs may take (card T1-DOD-RECORD); `LOOP_DOD_TIMEOUT_MS` when absent. */
  dodTimeoutMs?: number;
}

/** The DoD timeout of `card attempt --outcome success`: 9 minutes, so the attempt fits in one 10-minute shell call of the worker. */
export const LOOP_DOD_TIMEOUT_MS = 540_000;
/** The bytes of DoD output a recorded success keeps (card T1-DOD-RECORD R3). */
const LOOP_DOD_TAIL_BYTES = 4096;

/** What the build and formal repair narrations ask for before the final DoD run (card T0-ACCEPT-TABLE). No code reads the table. */
const ACCEPTANCE_TABLE = 'When allow_paths lists this card file, write a table in its `## Attempt evidence` section before the final DoD run, one row per acceptance item: the item number, the test or command that proves it, and its result. A row with no proof is unfinished work. Correct the table on every repair.';

/** What the same narrations ask for directly before the table (card T0-PR-SUMMARY-ASK): the section the GitHub ship path makes the pull request text (`prBody`). No gate reads its style. */
const PR_SUMMARY_ASK = 'When allow_paths lists this card file, write a `## PR summary` section in it before the final DoD run, for a person who reads the pull request: the headings `### What`, `### Why / Intent`, `### How / Behaviour`, `### System impact`, `### Security`, `### Tests and review`, `### Risk`, `### Ownership` and `### Docs` in that order, one to three short sentences under each, in ASD-STE100 style (at most 20 words a sentence, active voice, one meaning for each word) and New Zealand spelling, at most 6000 characters and no `@`. Where the repository holds `PR-TEMPLATE.md`, add each labelled line it names under its heading, with its answer, or with `Not applicable` or `Not verified` and the reason. The GitHub ship path makes it the text of the pull request it creates. Correct it on every repair.';

/** What a formal repair narration asks of whoever makes the repair (card T0-REPAIR-CHECK). No gate reads it. */
const REPAIR_CHECK = 'Before adding code, check whether removing the code the finding names fixes the defect at every site, and remove it if so. After the repair, read the repair hunks again for what they newly break: most later findings sit on or next to those lines. List in the attempt evidence each input form and failure path the repair hunks handle (for a parser, each kind of value it can be given; for I/O, each error it can raise), each with the test that covers it.';

/**
 * The `Attempt <n>` label of a build narration (card T0-ATTEMPT-NUMBER): `ladder`, the ladder number of the attempt at
 * `index`, and its record number (the stored `n`, or the length plus one for an attempt not opened) when the two differ.
 */
function attemptLabel(ladder: number, episode: EffortEpisode, index: number): string {
  const record = episode.attempts[index]?.n ?? episode.attempts.length + 1;
  if (record === ladder) return `Attempt ${ladder}`;
  return `Attempt ${ladder} (record ${record} of this run; ${episode.attempts.slice(0, index).filter((a) => a.outcome === 'not-counted').length} not counted)`;
}

/**
 * A dispatch write refused because the card lease is, at the moment of the write, a live lease of another session or host.
 * `is` tells one by identity, so a thrown value of any kind (a revoked proxy included) passes through untouched.
 */
class ForeignLeaseError extends Error {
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

/** The ship path a project config selects; the `github` block carries the required checks, the verdict rule and the CI polling limits. */
export function shipPathFor(config: ProjectConfig, mainRoot: string, runner: SyncRunner): ShipPath {
  if (config.shipPath === 'scaffold') return new ScaffoldShipPath({ mainRoot, worktreeRoot: resolveWorktreeRoot(config, mainRoot), runner });
  if (config.shipPath === 'github') {
    const gh = config.github;
    return new GitHubShipPath({ mainRoot, worktreeRoot: resolveWorktreeRoot(config, mainRoot), repository: config.repository ?? '', runner, requiredChecks: gh.requiredChecks, requireVerdict: gh.requireVerdict, ciTimeoutMs: gh.ciTimeoutMs, ciPollMs: gh.ciPollMs, cardsDir: config.cardsDir, secretScan: gh.secretScan });
  }
  return new DryRunShipPath();
}

/**
 * What is at `p`, links followed (card T0-PREPARE-WORKTREE R2): a directory, something else, nothing (stat reports ENOENT,
 * or ENOTDIR for a path under a file), or unknown (any other stat error, such as a denied read or an I/O error).
 */
function pathKind(p: string): 'directory' | 'other' | 'absent' | 'unknown' {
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

export class CardRunner {
  readonly paths: StatePaths;
  readonly repo: RepoIdentity;
  readonly config: ProjectConfig;
  readonly store: GoalStore;
  readonly leases: LeaseStore;
  readonly queue: ReviewQueue;
  readonly ops: OperationLedger;
  readonly git: GitProbe;
  readonly gh: GhProbe;
  readonly runner: SyncRunner;
  readonly asyncRunner: Runner;
  readonly shipPath: ShipPath;
  private readonly allowShip: boolean;
  private readonly clock: () => string;
  private readonly dodTimeoutMs: number;
  private readonly host: CardHost;

  constructor(deps: CardRunnerDeps) {
    this.paths = deps.paths;
    this.repo = deps.repo;
    this.config = deps.config;
    this.store = deps.store ?? new GoalStore(deps.paths);
    this.leases = deps.leases ?? new LeaseStore(deps.paths.leases);
    this.queue = deps.queue ?? new ReviewQueue(deps.paths.reviewQueue);
    this.ops = deps.ops ?? new OperationLedger(deps.paths.operations);
    this.runner = deps.runner ?? runSync;
    const scripted = deps.runner;
    this.asyncRunner = deps.asyncRunner ?? (scripted ? async (command, args, options) => scripted(command, args, options) : run);
    this.git = deps.git ?? new GitProbe(this.runner);
    this.gh = deps.gh ?? new GhProbe(this.runner);
    this.clock = deps.now ?? (() => new Date().toISOString());
    this.shipPath = deps.shipPath ?? shipPathFor(deps.config, deps.repo.mainRoot, this.runner);
    this.allowShip = deps.allowShip ?? true;
    this.dodTimeoutMs = deps.dodTimeoutMs ?? LOOP_DOD_TIMEOUT_MS;
    this.host = {
      config: this.config,
      repo: this.repo,
      git: this.git,
      leases: this.leases,
      runner: this.runner,
      clock: () => this.clock(),
      callRunner: (...args) => this.runner(...args),
      journal: (goalId) => this.journal(goalId),
      updateRun: (goalId, cardId, change, within) => this.updateRun(goalId, cardId, change, within),
      owe: (goal, type, data) => this.owe(goal, type, data),
      owedWith: (goalId, run, ...fresh) => this.owedWith(goalId, run, ...fresh),
      store: this.store,
      asyncRunner: this.asyncRunner,
      worktreePath: (cardId) => this.worktreePath(cardId),
      lessonsFile: () => this.lessonsFile(),
      buildSkills: (goal, card) => this.buildSkills(goal, card),
      save: (run) => this.save(run),
      storedReason: (reason) => this.storedReason(reason),
      waitOn: (run, card, on, pollSeconds, narration) => this.waitOn(run, card, on, pollSeconds, narration),
      deliverOwed: (goal, card, read, own) => this.deliverOwed(goal, card, read, own),
      queue: this.queue,
      shipPath: this.shipPath,
      allowShip: this.allowShip,
      callAsyncRunner: (...args) => this.asyncRunner(...args),
      paths: this.paths,
      ops: this.ops,
      gh: this.gh,
    };
  }

  /**
   * Run the card's DoD in the run's worktree, as the mutant sweep calls it, with the tree kill at the timeout (card
   * T1-DOD-RECORD R2-R5). `probe` is what the candidate probe of the same call read; without it no commit or clean is recorded.
   */
  private loopDod(card: Card, worktree: string | undefined, probe: { sha: string; clean: boolean } | undefined): LoopDod {
    const command = card.dod_command;
    if (!worktree) return { ran: false, command, reason: 'no-worktree' };
    if (pathKind(worktree) !== 'directory') return { ran: false, command, reason: 'no-directory' };
    // The worktree, then the main checkout, for a Python virtualenv (card T0-DOD-VENV): an untracked one is usually only in the main checkout.
    const [cmd, args, options] = dodCall(card, worktree, this.dodTimeoutMs, this.config.shipPath, [worktree, this.repo.mainRoot]);
    const receipt = this.runner(cmd, args, { ...options, killTree: true });
    const virtualenv = options.env ? envValue(options.env, 'VIRTUAL_ENV', process.platform) : undefined;
    const output = Buffer.from(receipt.stdout + receipt.stderr, 'utf8');
    return {
      ran: true,
      // The shell the call names (card T0-DOD-SCAFFOLD-SHELL): the platform shell, else the scaffold's pwsh.
      shell: options.shell ? 'platform' : 'pwsh',
      command,
      worktree,
      ...(virtualenv !== undefined ? { virtualenv } : {}),
      ...(probe ? { commit: probe.sha, clean: probe.clean } : {}),
      exitCode: receipt.timedOut ? null : receipt.exitCode,
      timedOut: receipt.timedOut,
      expectedExit: card.dod_exit,
      timeoutMs: this.dodTimeoutMs,
      durationMs: receipt.durationMs,
      outputSha256: createHash('sha256').update(receipt.stdout, 'utf8').update('\u0000').update(receipt.stderr, 'utf8').digest('hex'),
      outputTail: output.subarray(Math.max(0, output.length - LOOP_DOD_TAIL_BYTES)).toString('utf8'),
    };
  }

  /** The repository copy of the lessons file: read at PREPARE, appended at CLOSE. */
  private lessonsFile(): string {
    return lessonsPath(this.repo.mainRoot);
  }

  private journal(goalId: string): Journal {
    return Journal.forGoal(this.paths.journal, goalId);
  }

  worktreePath(cardId: string): string {
    return cardWorktreePath(resolveWorktreeRoot(this.config, this.repo.mainRoot), cardId);
  }

  /**
   * A receipt cleared by a block is evidence for the same candidate, base and inputs: it is reused when the
   * unchanged candidate goes back to review with every finding of the block disputed (a formal block only
   * with a command reviewer, since a ship-path reviewer receives no notes), or when the pre-review rounds
   * of the cycle are exhausted, so the gate decides (the residual ships to R3, or the card stops).
   */
  private reusableReceipt(run: CardRun): string | undefined {
    const kept = run.blockedReceipt;
    if (run.dodReceipt || !kept || run.candidate?.digest !== kept.candidateDigest) return undefined;
    if (kept.stage === 'formal') {
      const sha = kept.candidateSha ?? run.candidate?.sha;
      return this.config.formalReview.command.length && sha && blockAnswered(run, { stage: 'formal', candidateSha: sha }).answered ? kept.dodReceipt : undefined;
    }
    if (kept.round !== undefined && blockAnswered(run, { stage: 'pre', cycle: kept.cycle, round: kept.round }).answered) return kept.dodReceipt;
    const cfg = this.config.preReview;
    const blocks = run.preReview.rounds.filter((r) => r.cycle === run.review.substantiveBlocks && r.outcome === 'block').length;
    return cfg.command.length && blocks >= cfg.rounds ? kept.dodReceipt : undefined;
  }

  private guardFindingsMutation(run: CardRun): void {
    if (run.stop || run.state === 'STOP') throw new Error(`card run is stopped (${run.stop?.reason ?? 'STOP'}); findings cannot change: ${run.stop?.nextAction ?? 'resolve the stop first'}`);
  }

  /** The author disputes an open finding with a note; the next round or decision receives the note. */
  disputeFinding(goal: Goal, card: Card, run: CardRun, id: string, note: string, kind: DisputeKind = 'wrong'): CardRun {
    const now = this.clock();
    const next = this.changeFinding(goal, card, run, id, (findings) => disputeFinding(findings, id, note, now, kind));
    this.journal(goal.id).append({ type: 'FINDING_DISPUTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { finding: id.toUpperCase(), note: note.trim(), kind, disputes: next.findings.find((f) => f.id === id.toUpperCase())?.disputes.length ?? 0 } });
    return next;
  }

  /** The author withdraws a dispute: the finding is open again and the next round verifies it. */
  acceptFinding(goal: Goal, card: Card, run: CardRun, id: string): CardRun {
    const next = this.changeFinding(goal, card, run, id, (findings) => acceptFinding(findings, id));
    this.journal(goal.id).append({ type: 'FINDING_ACCEPTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { finding: id.toUpperCase() } });
    return next;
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
   * receipt or deadline moves.
   */
  ruleFinding(goal: Goal, card: Card, id: string, ruling: Omit<FindingRuling, 'at'>): CardRun {
    const at = this.clock();
    let owed: OwedEvent[] = [];
    const next = this.updateRun(goal.id, card.id, (persisted) => {
      if (!persisted) throw new Error(`card ${card.id} has no card run in goal ${goal.id}; nothing to rule on`);
      const findings = ruleFinding(persisted, id, { at, ...ruling });
      owed = [this.owe(goal, 'FINDING_RULED', { finding: id.toUpperCase(), ruling: { at, ...ruling } })];
      const lift = liftRuledStop(persisted.review, findings, at, ruling.by);
      if (!lift) return { ...persisted, findings, journalOwed: this.owedWith(goal.id, persisted, ...owed) };
      const { review, pass, ruled } = lift;
      owed.push(this.owe(goal, 'REVIEW_DECIDED', { invocationId: pass.invocationId, reviewer: pass.reviewer, candidateDigest: pass.candidateDigest, candidateSha: pass.candidateSha, outcome: 'pass', ruled: true, by: ruling.by, ruledFindings: ruled }));
      return { ...persisted, findings, review, state: 'SHIP', stop: undefined, blocker: undefined, journalOwed: this.owedWith(goal.id, persisted, ...owed) };
    });
    this.deliverOwed(goal, card, next, { keys: owed.map((o) => o.key) });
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
  continueStop(goal: Goal, card: Card, act: Omit<ContinuationAct, 'at'>): CardRun {
    const at = this.clock();
    let owed: OwedEvent[] = [];
    let hold: string[] = [];
    const next = this.updateRun(goal.id, card.id, (persisted) => {
      if (!persisted) throw new Error(`card ${card.id} has no card run in goal ${goal.id}; nothing to continue`);
      if (persisted.state === 'STOP' && persisted.stop?.reason === 'ci') {
        const { continuation, step } = continueCiStop(persisted, { ...act, at }, checkAdmission(persisted.deadline, at).phase === 'open');
        owed = [this.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { by: continuation.by, reason: continuation.reason, stop: 'ci' } })];
        if (step.refuted) owed.push(this.owe(goal, 'ATTEMPT_FINISHED', { n: step.refuted.n, outcome: 'fail', cause: step.refuted.cause, refutedBy: 'continuation' }));
        if (step.promoted && step.action.action === 'attempt') {
          const started = this.owe(goal, 'ATTEMPT_STARTED', { n: step.promoted.n, effort: step.promoted.effort, escalated: step.action.escalated, promoted: true, from: step.promoted.from, reason: 'ship-failure' });
          owed.push(started);
          hold = [started.key];
        }
        return { ...persisted, effort: step.episode, continuations: [...persisted.continuations, continuation], state: 'BUILD', stop: undefined, blocker: undefined, dodReceipt: undefined, blockedReceipt: undefined, journalOwed: this.owedWith(goal.id, persisted, ...owed) };
      }
      if (persisted.state === 'STOP' && persisted.stop?.reason === 'auth') {
        const continuation = continueAuthStop(persisted, { ...act, at });
        owed = [this.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { by: continuation.by, reason: continuation.reason, stop: 'auth' } })];
        return { ...persisted, continuations: [...persisted.continuations, continuation], state: 'BUILD', stop: undefined, blocker: undefined, journalOwed: this.owedWith(goal.id, persisted, ...owed) };
      }
      const { continuation, review } = continueReviewStop(persisted, { ...act, at }, this.config.formalReview.command.length > 0);
      const { by, reason, decisions, admits } = continuation;
      owed = [this.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { by, reason, stop: continuation.stop.reason, decisions, admits } })];
      return { ...persisted, review, continuations: [...persisted.continuations, continuation], state: 'BUILD', stop: undefined, blocker: undefined, journalOwed: this.owedWith(goal.id, persisted, ...owed) };
    });
    this.deliverOwed(goal, card, next, { keys: owed.map((o) => o.key), hold });
    return next;
  }

  /**
   * The owner's amendment of a started card (card T1-CARD-AMEND; docs/ARCHITECTURE.md): one locked update, every refusal decided
   * before it, that records the changed contract fields and drops the evidence they invalidate; it owes one NOTE event.
   */
  amendCard(goal: Goal, card: Card, act: { by: string; reason: string }): CardRun {
    const [at, by, reason] = [this.clock(), act.by.trim(), act.reason.trim()];
    let owed: OwedEvent[] = [];
    const next = this.updateRun(goal.id, card.id, (persisted) => {
      if (!persisted) throw new Error(`card ${card.id} has no card run in goal ${goal.id}; nothing to amend`);
      const refusal = this.amendmentRefusal(card, persisted, by, reason);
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
      owed = [this.owe(goal, 'NOTE', { amendment: { by, reason, revision, changed, invalidated } })];
      return { ...run, journalOwed: this.owedWith(goal.id, persisted, ...owed) };
    });
    this.deliverOwed(goal, card, next, { keys: owed.map((o) => o.key) });
    return next;
  }

  /** Why the locked record admits no amendment (R6); undefined when it admits one. */
  private amendmentRefusal(card: Card, run: CardRun, by: string, reason: string): string | undefined {
    if (run.state === 'DONE') return `the card run of ${card.id} is DONE; a change to the card goes to a follow-up card`;
    if (run.mergeVerified) return 'the candidate is merged; a change to the card goes to a follow-up card';
    const open = this.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
    if (open.length) return `operation(s) of this card are unresolved (${open.join(', ')}); reconcile them first`;
    const flight = inFlightOf(run, 'formal');
    if (flight) return `${flight}; amend after its verdict lands`;
    if (run.pendingRepair) return `a ${run.pendingRepair.kind} repair is pending (${run.pendingRepair.detail}); finish it first`;
    if (!run.contract) return 'the card run holds no contract (it was created before T1-CARD-CONTRACT-2), so no amendment can be recorded';
    if (!changedContractFields(run.contract, card).length) return "the run's contract equals the card's: no contract field changed";
    if (!by) return 'by is blank: name who amends the card';
    if (!reason) return 'reason is blank: say why the card changed';
    return undefined;
  }

  /** The inputs of the selection of `card` read outside its run record, each read on first use and kept (`SelectionFacts`). */
  private selectionFacts(goal: Goal, card: Card): SelectionFacts {
    let unresolved: OperationRecord[] | undefined;
    const kinds = new Map<string, ReturnType<typeof pathKind>>();
    return {
      unresolved: () => (unresolved ??= this.ops.unresolved(goal.id, card.id)),
      worktree: (p) => {
        const kind = kinds.get(p) ?? pathKind(p);
        kinds.set(p, kind);
        return kind;
      },
    };
  }

  /**
   * A disposition changes the persisted run under the card-run lock (`GoalStore.updateCardRun`), never the
   * caller's snapshot: the record is read inside the lock, a stop saved meanwhile refuses, the lease is
   * fenced at the run's generation, and only the changed finding is written back into that record, so no
   * disposition overwrites another window's.
   */
  private changeFinding(goal: Goal, card: Card, run: CardRun, id: string, change: (findings: ReviewFinding[]) => ReviewFinding[]): CardRun {
    return this.updateRun(goal.id, card.id, (persisted) => {
      const current = persisted ?? run;
      this.guardFindingsMutation(current);
      if (current.ownerGeneration !== undefined) this.leases.fence(resourceKeys.card(this.repo.key, card.id), current.ownerGeneration, currentActor(), this.clock());
      const changed = change(current.findings).find((f) => f.id === id.toUpperCase());
      return { ...current, findings: current.findings.map((f) => (changed && f.id === changed.id ? changed : f)) };
    });
  }

  /**
   * The existing run of a card, read only: the run in `goalId` when given, else the one goal that runs the
   * card; several candidate goals need an explicit choice. Nothing is created and no deadline starts.
   */
  findRun(cardId: string, goalId?: string): CardRun | undefined {
    if (goalId) return this.store.getCardRun(goalId, cardId);
    const runs = this.store
      .listGoals()
      .map((g) => this.store.getCardRun(g.id, cardId))
      .filter((r): r is CardRun => Boolean(r));
    if (runs.length > 1) throw new Error(`card ${cardId} runs in ${runs.length} goals (${runs.map((r) => r.goalId).join(', ')}); pass --goal <id>`);
    return runs[0];
  }

  /** Every finding of the run, in id order; readable on a stopped run too (the adjudicator reads it after a STOP). */
  listFindings(run: CardRun): ReviewFinding[] {
    return [...run.findings].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  }

  /**
   * Every write goes through the card-run lock (`GoalStore.saveCardRun`): the store merges the findings by
   * revision with the persisted record and refuses a write computed from a stale read (a round, a decision or
   * a hand-off recorded meanwhile, a pending entry decided meanwhile, a counter the write would regress), so
   * the command is re-run on the current record instead of dropping or undoing the entry. Paths that remove
   * an entry on purpose (a released reservation, an abandoned round) write through `updateCardRun` from the
   * locked record.
   */
  private save(run: CardRun): CardRun {
    return this.saveOwing(run, (r) => this.saveRun(r));
  }

  /**
   * The CARD_STATE a `card next` selection owes (card T0-CARD-STATE-OWED): set by `dispatch` once `assess` selected a new
   * state and cleared when the dispatch ends. The first card-run save of the card made while it is set stores it in the
   * run's `journalOwed` and, once that save lands, appends it (`saveOwing`), so a refused save leaves no CARD_STATE.
   */
  private stateOwed?: { goal: Goal; card: Card; owed: OwedEvent; writer?: DispatchWriter };

  /**
   * The SHIP or PREPARE branch `dispatch` is running (card T0-CARD-STATE-STORED): set once `assess` selected SHIP or PREPARE
   * and cleared when the dispatch ends. Such a branch may store another state than the selected one, or none before its
   * external effect, so no CARD_STATE of the selection is owed; instead each card-run write of the card made while it is set
   * that changes the stored state carries a CARD_STATE of that change and appends it once the write lands (`updateRun`,
   * `saveRun`).
   */
  private storedState?: { goal: Goal; card: Card; selected: CardState; reason: string; writer?: DispatchWriter; next?: string; deferred: string[] };

  /**
   * The reason of the directive a SHIP or PREPARE branch returns for the state its next write stores (R2): set right before
   * that write, used by the CARD_STATE it owes, and cleared there. Outside such a branch it does nothing.
   */
  private storedReason(reason: string): void {
    if (this.storedState) this.storedState.next = reason;
  }

  /**
   * Store WAIT and return the wait directive on `on`. The CARD_STATE of this WAIT carries the directive's reason (card
   * T0-CARD-STATE-STORED R2): `on` is that reason and the directive's `on` (card T0-WAIT-TOKEN-ONCE).
   */
  private waitOn(run: CardRun, card: Card, on: string, pollSeconds: number, narration: string): { run: CardRun; directive: CardDirective } {
    this.storedReason(on);
    const next = this.save({ ...run, state: 'WAIT' });
    return { run: next, directive: { kind: 'wait', cardId: card.id, on, pollSeconds, narration } };
  }

  /**
   * The CARD_STATE a write from `current` to `next` owes while a SHIP or PREPARE branch runs (`storedState`, R2): one when
   * the write changes the stored state, none otherwise. The reason is the selection's when the write stores the selected state,
   * else the one the branch set for that write (`storedReason`), else the stop's detail for a STOP.
   */
  private storedChange(current: CardRun | undefined, next: CardRun): OwedEvent | undefined {
    const branch = this.storedState;
    if (!branch || !current || next === current || next.goalId !== branch.goal.id || next.cardId !== branch.card.id || next.state === current.state) return undefined;
    // CLOSE to DONE is journaled by close itself, as on main (out of scope of card T0-CARD-STATE-STORED).
    if (next.state === 'DONE') return undefined;
    const reason = next.state === branch.selected ? branch.reason : branch.next ?? (next.state === 'STOP' && next.stop ? next.stop.detail : branch.reason);
    branch.next = undefined;
    return this.owe(branch.goal, 'CARD_STATE', { from: current.state, to: next.state, reason });
  }

  /**
   * Append the CARD_STATE `owed` of a landed write of a SHIP or PREPARE branch (R2), under the dispatch writer. A failed
   * append leaves it owed for the next command and does not throw (R4): the write landed, and after a ship's intent the
   * command settles the operation and the pool request as it does when the append succeeds. Its key is then held from every
   * later delivery of this dispatch (`deferred`, read by `deliverOwed`), so only the next command appends it. A refusal by
   * another session's live lease is not a failed append and still ends the dispatch.
   */
  private deliverStored(saved: CardRun, owed: OwedEvent): void {
    const branch = this.storedState;
    if (!branch) return;
    try {
      this.deliverOwed(branch.goal, branch.card, saved, { keys: [owed.key], hold: 'others', append: branch.writer?.append });
    } catch (err) {
      // A lease another session took ends the dispatch with its holder's stop and nothing more written (card
      // T0-FOREIGN-DISPATCH-NO-WRITE-2); any other failure leaves the event owed for the next card command (R4).
      if (ForeignLeaseError.is(err)) throw err;
      branch.deferred.push(owed.key);
    }
  }

  /** `GoalStore.updateCardRun`; while a SHIP or PREPARE branch runs, a change of the stored state carries its CARD_STATE (R2). */
  private updateRun(goalId: string, cardId: string, change: (current: CardRun | undefined) => CardRun, within?: (write: () => void) => void): CardRun {
    if (!this.storedState) return this.store.updateCardRun(goalId, cardId, change, within);
    let owed: OwedEvent | undefined;
    const branch = this.storedState;
    let saved: CardRun;
    try {
      saved = this.store.updateCardRun(goalId, cardId, (current) => {
        const next = change(current);
        owed = this.storedChange(current, next);
        return owed ? { ...next, journalOwed: this.owedWith(goalId, next, owed) } : next;
      }, within);
    } finally {
      // A reason set for this write (`storedReason`) is never carried to a later one.
      branch.next = undefined;
    }
    if (owed) this.deliverStored(saved, owed);
    return saved;
  }

  /**
   * `GoalStore.saveCardRun`; while a SHIP or PREPARE branch runs, a change of the stored state carries its CARD_STATE (R2).
   * The save is a compare-and-set on the revision, so a record read at the snapshot's revision is the one the save replaces
   * if it lands; a record at another revision makes the save refuse, and no event is owed (R3).
   */
  private saveRun(run: CardRun, within?: (write: () => void) => void): CardRun {
    const branch = this.storedState;
    if (!branch || run.goalId !== branch.goal.id || run.cardId !== branch.card.id) return this.store.saveCardRun(run, within);
    const before = this.store.getCardRun(run.goalId, run.cardId);
    const owed = before && before.revision === run.revision ? this.storedChange(before, run) : undefined;
    branch.next = undefined;
    const saved = this.store.saveCardRun(owed ? { ...run, journalOwed: this.owedWith(run.goalId, run, owed) } : run, within);
    if (owed) this.deliverStored(saved, owed);
    return saved;
  }

  /**
   * `persist` `run`; while a selection's CARD_STATE is owed for this card (`stateOwed`), the write carries it and, once it
   * lands, the CARD_STATE is appended as the command's own (R1), under the dispatch writer when there is one (R4).
   */
  private saveOwing(run: CardRun, persist: (run: CardRun) => CardRun): CardRun {
    const pending = this.stateOwed;
    if (!pending || run.goalId !== pending.goal.id || run.cardId !== pending.card.id) return persist(run);
    const carried = run.journalOwed?.some((o) => o.key === pending.owed.key) ? run : { ...run, journalOwed: this.owedWith(pending.goal.id, run, pending.owed) };
    const saved = persist(carried);
    this.stateOwed = undefined;
    this.deliverState(pending.goal, pending.card, saved, pending.owed, pending.writer);
    return saved;
  }

  /**
   * Append the CARD_STATE `owed` that `saved`, a landed write, stores (card T0-CARD-STATE-OWED R1): as the command's own,
   * with no `completed`; every other owed entry stays for its own command. The append is made under the dispatch writer
   * when there is one (R4). A failed append leaves it owed for the next command (R3).
   */
  private deliverState(goal: Goal, card: Card, saved: CardRun, owed: OwedEvent, writer?: DispatchWriter): void {
    this.deliverOwed(goal, card, saved, { keys: [owed.key], hold: 'others', append: writer?.append });
  }

  /** A fresh owed entry (R1); every type but the merge result carries its key in its data as `eventKey`. */
  private owe(goal: Goal, type: OwedEvent['type'], data: Record<string, unknown>): OwedEvent {
    return cardOwedEvent(randomUUID(), type, goal.generation, data);
  }

  /** R1: the owed entries of `run` the goal journal does not hold, then `fresh`. */
  private owedWith(goalId: string, run: CardRun, ...fresh: OwedEvent[]): OwedEvent[] {
    const pending = run.journalOwed ?? [];
    const events = pending.length ? this.journal(goalId).readAll() : [];
    return [...pending.filter((o) => !journalHoldsOwed(o, events)), ...fresh];
  }

  /** An owed event still to append: the journal does not hold it, a merge result's operation shows its status (R5), and a `CI_RERUN` waits for each result `list` owes (T0-SHIP-APPENDS-OWED). */
  private owedDue(owed: OwedEvent, events: JournalEvent[], list: OwedEvent[] = []): boolean {
    if (owed.type === 'CI_RERUN' && list.some((o) => o.type === 'OPERATION_RESULT' && !journalHoldsOwed(o, events))) return false;
    return !journalHoldsOwed(owed, events) && (owed.type !== 'OPERATION_RESULT' || this.ops.get(String(operationIdOf(owed.data)))?.status === owed.data['status']);
  }

  /**
   * R2 and R4: append each owed event the goal journal does not hold, in one card-run lock section that writes nothing, once
   * `read` (the run as the command read it) shows one due. The entries named in `own` are the calling command's commit,
   * appended with `extra`; every other one is completed for an earlier command (`completed: true`). The entries named in `hold`
   * stay owed for a later call (`continueStop`, card T1-CONTINUE-CI); `hold: 'others'` holds every entry not named in `own.keys`
   * (`deliverState`, card T0-CARD-STATE-OWED). `append` replaces the plain journal append (the dispatch writer's gated one, R4).
   */
  private deliverOwed(goal: Goal, card: Card, read: CardRun, own: { keys: string[]; extra?: Record<string, unknown>; hold?: string[] | 'others'; append?: DispatchWriter['append'] } = { keys: [] }): void {
    const journal = this.journal(goal.id);
    const append = own.append ?? ((event: Parameters<Journal['append']>[0]) => journal.append(event));
    const seen = read.journalOwed?.length ? journal.readAll() : [];
    // A CARD_STATE whose append failed in this SHIP or PREPARE branch waits for the next command (card T0-CARD-STATE-STORED R4).
    const deferred = this.storedState?.deferred ?? [];
    const held = (o: OwedEvent) => deferred.includes(o.key) || (own.hold === 'others' ? !own.keys.includes(o.key) : (own.hold?.includes(o.key) ?? false));
    if (!(read.journalOwed ?? []).some((o) => !held(o) && this.owedDue(o, seen, read.journalOwed))) return;
    this.updateRun(goal.id, card.id, (current) => {
      const events = journal.readAll();
      for (const owed of current?.journalOwed ?? []) {
        if (held(owed) || !this.owedDue(owed, events, current?.journalOwed)) continue;
        const data = own.keys.includes(owed.key) ? { ...owed.data, ...own.extra } : { ...owed.data, completed: true };
        events.push(append({ type: owed.type, goalId: goal.id, cardId: card.id, generation: owed.generation, data }));
      }
      return current as CardRun;
    });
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
  private assess(goal: Goal, card: Card, caller: CardRun, now: string, save: (run: CardRun) => CardRun = (run) => this.save(run), read?: { lease: Lease | undefined; dry?: boolean; writer?: DispatchWriter; record?: CardRun; facts?: SelectionFacts; gated?: boolean }): { run: CardRun; next: CardRun; decision: CardDecision; lease: Lease | undefined; owed?: OwedEvent } {
    const dry = read?.dry ?? false;
    if (dry) save = (run) => run;
    const append = (event: Parameters<Journal['append']>[0]): void => {
      if (dry) return;
      if (read?.writer) read.writer.append(event);
      else this.journal(goal.id).append(event);
    };
    // The stored run is the truth: a caller's snapshot (a window that kept the run it read before another session's
    // takeover, a blocking stop or a review decision landed) writes nothing back, and a stop already persisted there
    // stays. The caller's copy stands in only when no record exists yet.
    let run: CardRun = (dry ? read?.record : undefined) ?? this.store.getCardRun(goal.id, card.id) ?? caller;
    const key = resourceKeys.card(this.repo.key, card.id);
    const me = currentActor();
    let lease = read ? read.lease : this.leases.read(key);
    // The selection's inputs from outside the record, each read once, where the selection first needs it; a dry assessment
    // takes its caller's.
    const facts: SelectionFacts = read?.facts ?? this.selectionFacts(goal, card);
    // The contract gate (card T0-CONTRACT-GATE-2 R4) refuses BUILD, REVIEW_FIX and SHIP on the record just read, which every
    // save below is fenced against (`saveCardRun`, by revision). The dry assessment it asks shares this assessment's record,
    // lease, clock and `facts`, so the state it selects is the state selected below (R3 decision 1 F1: an operation that
    // completed between two ledger reads let a BUILD through). It assumes the lease renewal, the one input it cannot have
    // before the refusal; a renewal that does not land keeps an ownership stop, which selects STOP (WAIT on an unknown
    // operation), never a gated state. It saves nothing, appends nothing and renews no lease; in every other state the
    // dispatch goes on as before.
    const gate = read?.gated && !dry ? contractGate(card, run) : undefined;
    if (gate && ['BUILD', 'REVIEW_FIX', 'SHIP'].includes(this.assess(goal, card, run, now, undefined, { lease, dry: true, record: run, facts }).decision.state)) throw new Error(gate);
    // A merged card stopped for ownership is reconciled once the blocking lease is gone (released, expired or ours):
    // the replacement session may then reclaim the card in CLOSE instead of reading the old stop forever.
    if (run.stop?.reason === 'ownership' && run.mergeVerified && (!lease || lease.released || Date.parse(lease.expiresAt) < Date.parse(now) || sameLeaseOwner(lease.owner, me))) {
      // Its CARD_STATE is owed in the write that stores CLOSE and appended once that write lands (card T0-CARD-STATE-OWED R1).
      const reconciled = this.owe(goal, 'CARD_STATE', { from: 'STOP', to: 'CLOSE', reason: 'ownership stop reconciled: the blocking lease is gone' });
      run = save({ ...run, state: 'CLOSE', stop: undefined, journalOwed: this.owedWith(goal.id, run, reconciled) });
      if (!dry) this.deliverState(goal, card, run, reconciled, read?.writer);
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
      const renewal: ClaimResult = dry ? { status: 'renewed', lease } : this.leases.claim(key, { operation: lease.operation, now });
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
    const reusable = this.reusableReceipt(run);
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
    const reviewExhausted = reviewExhaustedOf(run, this.config.formalReview.command.length > 0, admittedDecisions(run.continuations));
    const episode = run.effort;
    const repairExhausted = episode?.terminal && episode.terminal !== 'succeeded' ? `effort episode ${episode.terminal}` : undefined;
    // R20-R21: remote autonomous delivery needs an existing blocking independent-review path. With the
    // scaffold's advisory ReviewGate only a Tier-S spec block stops a ship, so any other card could be
    // merged with a known defect before this loop reads the verdict. That is STOP/capability, not a
    // reason to change ReviewGate defaults silently.
    // A pre-ship check: a run whose merge is verified (an adopted merge, card T0-ADOPT-EXTERNAL-MERGE-3 R9) ships nothing more.
    const capabilityBlocker =
      !run.mergeVerified && this.config.shipPath === 'scaffold' && run.mode === 'remote' && !this.config.gateRequired && !(card.tier === 'S' && card.review_gate)
        ? `remote autonomous delivery needs a blocking independent review path: card ${card.id} is tier ${card.tier ?? 'computed'} under an advisory ReviewGate, so the ship could merge a known defect before this loop reads the verdict; set gateRequired=true (ReviewGate='required') or run a pre-ship blocking review`
        : undefined;

    // A recorded worktree counts only while it is a directory, so a run whose worktree was never made, is gone or is a file
    // goes back to PREPARE (card T0-PREPARE-WORKTREE R2); the dry-run ship path makes no worktree, and there the record
    // alone counts, as before (R3).
    const worktreeReady = run.worktree ? this.config.shipPath === 'dry-run' || facts.worktree(run.worktree) === 'directory' : false;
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
        const answered = this.config.formalReview.command.length > 0 && run.candidate?.sha ? blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }).answered : false;
        return invocationBlocking(this.host, run, card, lastBlock) && !answered;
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
    // A CI WAIT the run cannot resume is a STOP that keeps `ciWait`, decided before any save (card T0-SHIP-CI-WAIT-GUARDS R2 to R5).
    const ciStop = selected.ciWait !== undefined ? this.ciWaitStop(run, now) : undefined;
    // A stop the machine builds here from a recorded decision (`reviewStop`) has its generic text: the runner names the ruling.
    const decision: CardDecision = ciStop ? { state: 'STOP', reason: ciStop.detail, stop: ciStop, admitMutations: false } : selected.reason === REVIEW_EXHAUSTED_REASON && selected.stop ? { ...selected, stop: { ...selected.stop, nextAction: reviewNextAction(card.id, run.review, selected.stop.nextAction) } } : selected;
    let next: CardRun = { ...run, state: decision.state, stop: decision.stop ?? run.stop, blocker: decision.state === 'STOP' ? decision.reason : undefined };
    // The selection's CARD_STATE is owed, not appended (card T0-CARD-STATE-OWED R1): the write that stores the selected state
    // carries it, and it is appended once that write lands. The caller makes that write; a dry assessment owes nothing.
    const owed = !dry && (next.state !== run.state || ciStop) ? this.owe(goal, 'CARD_STATE', { from: run.state, to: next.state, reason: decision.reason }) : undefined;
    // A revalidated ownership stop is persisted with the re-derived state before any action: a ship issued from this call
    // reads the record as persisted and must not find the stop it cleared. That write stores the selected state, so it
    // carries the CARD_STATE and appends it.
    if (revalidatedStop) {
      next = save(owed ? { ...next, journalOwed: this.owedWith(goal.id, next, owed) } : next);
      if (owed) this.deliverState(goal, card, next, owed, read?.writer);
      return { run, next, decision, lease };
    }
    return { run, next, decision, lease, owed };
  }

  /**
   * Gather evidence and select the next card directive. Performs only the bounded action of the selected state. A write
   * refused because another session holds a live card lease at that moment ends the dispatch with the holder's stop, and
   * nothing more is written (card T0-FOREIGN-DISPATCH-NO-WRITE-2).
   */
  next(goal: Goal, card: Card, caller: CardRun, options: { effort?: EffortLevel } = {}): { run: CardRun; directive: CardDirective } {
    try {
      return this.dispatch(goal, card, caller, options);
    } catch (err) {
      if (!ForeignLeaseError.is(err)) throw err;
      return this.foreignDispatch(goal, card, this.store.getCardRun(goal.id, card.id) ?? caller, err.lease, this.clock());
    }
  }

  /**
   * The writer of a dispatch: until the dispatch holds a live lease of its own, each run save and journal append is made
   * under the card lease's lock after a read of the lease there, and a live lease of another session or host refuses it
   * with `ForeignLeaseError`.
   */
  private dispatchWriter(goal: Goal, card: Card, now: string): DispatchWriter {
    const key = resourceKeys.card(this.repo.key, card.id);
    let owned = false;
    const admit = <T>(write: () => T): T => {
      if (owned) return write();
      let written: T | undefined;
      this.leases.update(key, (held) => {
        if (held && !sameLeaseOwner(held.owner, currentActor()) && leaseLive(held, now)) throw new ForeignLeaseError(held);
        written = write();
        return held;
      });
      return written as T;
    };
    return { save: (run) => this.saveOwing(run, (r) => this.saveRun(r, admit)), append: (event) => admit(() => this.journal(goal.id).append(event)), own: () => (owned = true) };
  }

  private dispatch(goal: Goal, card: Card, caller: CardRun, options: { effort?: EffortLevel }): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    const write = this.dispatchWriter(goal, card, now);
    // The stored run, before anything reads it: a caller's snapshot (a window that kept the run it read before a takeover
    // cleared its stop) decides nothing here either; the caller's copy stands in only when no record exists yet.
    let run: CardRun = this.store.getCardRun(goal.id, card.id) ?? caller;
    // A T2 goal back in CARDS (a recovery re-entry after an extension or a resumed revision) whose plan checkpoint is not
    // approved for the current revision has not admitted its projection: no worker executes a card of it before `aidlc next` does.
    const checkpointMissing = (r: CardRun): boolean => goal.state === 'CARDS' && goal.routing.size === 'T2' && !r.stop && r.state !== 'DONE' && requireAuthority(goal.authorizations, 'plan-checkpoint', { goalRevision: goal.revision }, now).status === 'missing';
    const checkpointWait = (r: CardRun): { run: CardRun; directive: CardDirective } => ({ run: r, directive: { kind: 'wait', cardId: card.id, on: `goal:${goal.state}:plan-checkpoint`, pollSeconds: 60, narration: `goal ${goal.id} is in CARDS without a plan checkpoint for revision ${goal.revision}: run \`aidlc next --goal ${goal.id}\` and record the approval before this card continues` } });
    // One read of the card lease decides the dispatch. Under a live lease of another session or host this session only
    // reads the card, the plan checkpoint missing or not (cards T0-FOREIGN-DISPATCH-NO-WRITE and -2).
    const key = resourceKeys.card(this.repo.key, card.id);
    const lease = this.leases.read(key);
    if (lease && !sameLeaseOwner(lease.owner, currentActor()) && leaseLive(lease, now)) return this.foreignDispatch(goal, card, run, lease, now);
    // R4: an owed event a lost append left is journaled before anything else (card T0-JOURNAL-FAULT-EVENTS), under the card
    // lease's lock like every other dispatch write, so a lease another session holds or takes meanwhile refuses it (card
    // T0-CARD-STATE-OWED R4).
    this.deliverOwed(goal, card, run, { keys: [], append: write.append });
    if (checkpointMissing(run)) return checkpointWait(run);
    // A dispatch whose assessment selects PREPARE on a lease this session does not hold claims the lease before any
    // assessment write, so a lease another session takes after the read leaves the run and the journal as they were.
    const me = currentActor();
    let claimed: ClaimResult | undefined;
    if (!(lease && !lease.released && sameLeaseOwner(lease.owner, me))) {
      const selected = this.assess(goal, card, run, now, undefined, { lease, dry: true });
      if (selected.decision.state === 'PREPARE' && !checkpointMissing(selected.run)) {
        claimed = this.leases.claim(key, { operation: `card:${card.id}`, now });
        if (claimed.status === 'held') return this.foreignDispatch(goal, card, run, claimed.lease, now);
        if (claimed.status !== 'expired') write.own();
      }
    }
    const assessed = this.assess(goal, card, run, now, write.save, { lease, writer: write, gated: true });
    run = assessed.run;
    // The reconciliation may have lifted a stop (an ownership stop whose lease is gone): the guard is asked again on the
    // run as it stands now, before any action.
    if (checkpointMissing(run)) return checkpointWait(run);
    const { decision } = assessed;
    // A SHIP or PREPARE branch may store another state than the one selected, or none before its external effect: each of its
    // writes that changes the stored state journals that change (card T0-CARD-STATE-STORED); any other selection's CARD_STATE
    // rides the write that stores it (card T0-CARD-STATE-OWED).
    // A resume journals the CARD_STATE reasons of a ship of the same result (card T0-SHIP-CI-WAIT-RESULTS R2): its branch is
    // that of the SHIP that `selectCardState` gives the ready candidate without a CI wait.
    const branch = decision.ciWait !== undefined ? { selected: 'SHIP' as const, reason: SHIP_REASON } : { selected: decision.state, reason: decision.reason };
    if (decision.state === 'SHIP' || decision.state === 'PREPARE' || decision.ciWait !== undefined) this.storedState = { goal, card, ...branch, writer: write, deferred: [] };
    else if (assessed.owed) this.stateOwed = { goal, card, owed: assessed.owed, writer: write };
    try {
      return this.act(goal, card, run, assessed.next, decision, claimed, write, options);
    } finally {
      this.stateOwed = undefined;
      this.storedState = undefined;
    }
  }

  /** The stop of the CI WAIT of `run` (card T0-SHIP-CI-WAIT-GUARDS), in this order: `ci` for another owner generation (R2) or base, one
   * leading `origin/` removed from each (R3); `capability` for a ship path with no `resumeCi` (R4). None when the wait goes on (R6). */
  private ciWaitStop(run: CardRun, now: string): StopRecord | undefined {
    const wait = run.ciWait;
    if (!wait) return undefined;
    const kept = `the CI wait on PR ${wait.pr} is kept; no command moves it to another owner generation or base yet, so hand the card to the owner`;
    if (wait.ownerGeneration !== run.ownerGeneration) return makeStop('ci', `the CI wait on PR ${wait.pr} is bound to owner generation ${wait.ownerGeneration}, not the run's owner generation ${run.ownerGeneration ?? 'none'}`, kept, { at: now, global: false });
    const bare = (base: string) => base.replace(/^origin\//, '');
    if (bare(wait.base) !== bare(this.config.base)) return makeStop('ci', `the CI wait on PR ${wait.pr} is bound to base ${wait.base}, not the configured base ${this.config.base}`, kept, { at: now, global: false });
    if (!this.shipPath.resumeCi) return makeStop('capability', `ship path ${this.shipPath.name} has no resumeCi, so it cannot resume the CI wait on PR ${wait.pr}`, `configure a ship path that can resume CI (github); the CI wait on PR ${wait.pr} is kept`, { at: now, global: false });
    return undefined;
  }

  /** The bounded action of the state `dispatch` selected; `next` is the run as the selection would save it. */
  private act(goal: Goal, card: Card, run: CardRun, next: CardRun, decision: CardDecision, claimed: ClaimResult | undefined, write: DispatchWriter, options: { effort?: EffortLevel }): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    switch (decision.state) {
      case 'PREPARE':
        return this.prepare(goal, card, next, claimed, write);
      case 'BUILD':
        return this.build(goal, card, next, options.effort, write.save);
      case 'SHIP':
        return this.ship(goal, card, next);
      case 'REVIEW_FIX': {
        // The repair is a counted attempt of the same episode (MA2): start it here so `aidlc card attempt` can finish it.
        // A dispute the gate settled leaves the episode succeeded; once the author accepts the finding the block stands
        // again, and a succeeded episode would answer `done`: no attempt opens and none can be recorded. It reopens here,
        // as the pre-review hand-back reopens it; the review budget, not the ladder, paid for the block.
        let episode = next.effort?.terminal === 'succeeded' ? reopenAfterReviewBlock(next.effort, 'review block still pending') : next.effort;
        let attemptNote = '';
        let started: OwedEvent | undefined;
        if (episode && !episode.attempts.some((a) => a.outcome === 'running')) {
          const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
          if (action.action === 'stop') {
            const stop = makeStop('card', `${action.reason}: ${action.detail}`, 'record cause, evidence and the next needed action; no counter reset via another session', { at: now, global: false });
            const stopped = write.save({ ...next, state: 'STOP', stop, effort: { ...episode, terminal: action.reason } });
            return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: action.detail } };
          }
          if (action.action === 'attempt') {
            episode = startAttempt(episode, action.effort, now);
            attemptNote = ` ${attemptLabel(action.n, episode, episode.attempts.length - 1)} at effort ${action.effort}${action.escalated ? ' (escalated)' : ''}.`;
            started = this.owe(goal, 'ATTEMPT_STARTED', { n: action.n, effort: action.effort, escalated: action.escalated, reason: 'review-fix', startedAt: now });
          }
        }
        // The attempt and its owed ATTEMPT_STARTED land in one write; the event is appended after it (card T0-JOURNAL-FAULT-EVENTS).
        next = write.save({ ...next, effort: episode, ...(started ? { journalOwed: this.owedWith(goal.id, next, started) } : {}) });
        if (started) this.deliverOwed(goal, card, next, { keys: [started.key] });
        // The handoff (`review-fix`) was returned by the ship; from here on the repair is BUILD work.
        const running = episode?.attempts.find((a) => a.outcome === 'running');
        const reasons = run.review.lastVerdict?.reasons ?? [];
        const open = run.candidate?.sha ? blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }).open : [];
        const commandReviewer = this.config.formalReview.command.length > 0;
        const disputeHint = open.length
          ? ` Open finding(s): ${open.join(', ')}; a finding that does not hold is disputed with \`aidlc review dispute ${card.id} <id> --note "<why>"\`${commandReviewer ? ', and the next decision runs on the unchanged candidate once every finding of the block is disputed.' : '; the ship-path reviewer re-reads a verdict file and receives no notes, so a dispute is recorded for the human adjudicator and the candidate ships again only once it changes.'}`
          : !commandReviewer && run.candidate?.sha && findingsOfBlock(run.findings, { stage: 'formal', candidateSha: run.candidate.sha }).length
            ? ' The ship-path reviewer re-reads a verdict file and receives no notes: the disputes are recorded for the human adjudicator; repair the candidate to ship again.'
            : '';
        return {
          run: next,
          directive: {
            kind: 'build',
            cardId: card.id,
            worktree: run.worktree ?? this.worktreePath(card.id),
            tdd: card.tdd,
            redReceipt: run.redReceipt,
            dodCommand: card.dod_command,
            effort: running?.effort ?? episode?.baseline ?? 'medium',
            attempt: running && episode ? ladderNumber(episode, episode.attempts.indexOf(running)) : episode ? episode.attempts.length : 1,
            skills: this.buildSkills(goal, card),
            narration: `Review block to repair: ${quotedList(reasons) || 'see verdict'}. Fix the introduced defects within scope or revert the defective change; do not defer a required fix as a nit.${attemptNote} ${PR_SUMMARY_ASK} ${ACCEPTANCE_TABLE} Rerun the DoD and record \`aidlc card attempt ${card.id} --outcome success --candidate-sha <new sha> --dod-receipt ...\`; the repaired candidate ships with ${Math.max(0, formalAllowance(this.host, run, card) - run.review.substantiveDecisions)} substantive decision(s) left.${disputeHint} ${REPAIR_CHECK}${classRepairNote(run)} ${REPRO_REQUEST}`,
          },
        };
      }
      case 'WAIT': {
        // A CI WAIT that no stop of `assess` replaced resumes the retained PR through `ship` (card T0-SHIP-CI-WAIT-RESUME R1).
        if (decision.ciWait !== undefined) return this.ship(goal, card, next, decision.ciWait);
        next = write.save(next);
        return { run: next, directive: { kind: 'wait', cardId: card.id, on: decision.reason, pollSeconds: 60, narration: decision.reason } };
      }
      case 'CLOSE':
        return close(this.host, goal, card, next, write.save);
      case 'DONE': {
        next = write.save(next);
        return { run: next, directive: { kind: 'done', cardId: card.id, narration: 'Card DONE (child result). The parent still verifies and delivers the goal.' } };
      }
      case 'STOP':
      default: {
        next = write.save(next);
        return { run: next, directive: { kind: 'stop', cardId: card.id, stop: next.stop ?? makeStop('card', decision.reason, 'inspect the card run record', { at: now, global: false }), narration: decision.reason } };
      }
    }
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
  takeover(goal: Goal, card: Card, caller: CardRun): { run: CardRun; lease: Lease; completed: boolean; previousOwner?: ActorIdentity; previousGeneration?: number } {
    const now = this.clock();
    const key = resourceKeys.card(this.repo.key, card.id);
    const me = currentActor();
    const journal = this.journal(goal.id);
    // Every hint names the goal this command runs under: the default goal of a later command may be another one.
    const scoped = (command: string) => `\`aidlc card ${command} ${card.id} --goal ${goal.id}\``;
    const owns = (generation: number) => new Error(`this session owns card ${card.id} at generation ${generation}; run ${scoped('next')}`);
    // The handoff intent and the acquisition are looked up by resource and generation in this goal's journal and in the journal
    // of each other goal that holds a run of the card, since the lease is one resource per repository and card; no other journal
    // is read, so a line the schema refuses in an unrelated goal never reaches a takeover.
    const events = (type: 'NOTE' | 'LEASE_ACQUIRED', generation: number) => this.store.listGoals().filter((g) => g.id === goal.id || this.store.getCardRun(g.id, card.id)).flatMap((g) => Journal.forGoal(this.paths.journal, g.id).readAll().filter((e) => leaseEventFor(e, type, key, generation)));
    const stored = this.store.getCardRun(goal.id, card.id) ?? caller;
    let completed = false;
    let previous: { owner: ActorIdentity; generation: number } | undefined;
    const lease = this.leases.update(key, (existing) => {
      if (!existing) throw new Error(`card ${card.id} has no lease record; run ${scoped('next')} to claim it`);
      if (existing.released) throw new Error(`the lease of card ${card.id} is released (generation ${existing.generation}); run ${scoped('next')} to claim it`);
      completed = sameLeaseOwner(existing.owner, me);
      if (completed && stored.ownerGeneration === existing.generation) throw owns(existing.generation);
      const next = completed ? existing : this.leases.successor(key, existing, { operation: `card:${card.id}`, now });
      const unresolved = this.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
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
    const holding = (then?: () => void) => (write: () => void) => this.leases.update(key, (held) => {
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
    const owned = unlessLocked(() => this.updateRun(goal.id, card.id, (current) => {
      if ((current ?? caller).ownerGeneration === lease.generation) throw owns(lease.generation);
      return { ...(current ?? caller), ownerGeneration: lease.generation };
    }, holding(() => {
      const from = previous ? { previousOwner: previous.owner.session, previousGeneration: previous.generation } : {};
      if (!events('LEASE_ACQUIRED', lease.generation).length) journal.append({ type: 'LEASE_ACQUIRED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: lease.generation, takeover: true, ...from, ...(completed ? { completed: true } : {}) } });
      else if (completed) journal.append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { kind: 'card-takeover-completed', resource: key, leaseGeneration: lease.generation, ...from } });
    })), (refusal) => `the takeover of card ${card.id} took lease generation ${lease.generation}, but its run update was refused (${refusal}); run ${scoped('takeover')} again to complete it`);
    const saveHolding = (run: CardRun) => this.saveRun(run, holding());
    // The assessment, its lease renewal and its saves, runs once the run carries the generation.
    const { assessed, next } = unlessLocked(() => {
      const assessed = this.assess(goal, card, owned, now, saveHolding);
      // The selection's CARD_STATE rides in the write that stores the selected state and is appended after it (card T0-CARD-STATE-OWED R1).
      const owed = assessed.owed;
      const next = saveHolding(owed ? { ...assessed.next, journalOwed: this.owedWith(goal.id, assessed.next, owed) } : assessed.next);
      if (owed) this.deliverState(goal, card, next, owed);
      return { assessed, next };
    }, (refusal) => `the takeover of card ${card.id} is done and the run carries lease generation ${lease.generation}, but its assessment was refused (${refusal}); run ${scoped('next')} to go on`);
    return { run: next, lease: assessed.lease ?? lease, completed, previousOwner: previous?.owner, previousGeneration: previous?.generation };
  }

  /**
   * The answer to a dispatch under another session's live card lease (card T0-FOREIGN-DISPATCH-NO-WRITE): a stop that names
   * the holder, and no write to the run record, the goal journal or the lease, which belong to the holder. The returned run
   * is this session's view, not persisted; a stop other than ownership already on the stored run stays its stop.
   */
  private foreignDispatch(goal: Goal, card: Card, run: CardRun, lease: Lease, now: string): { run: CardRun; directive: CardDirective } {
    const held = makeStop('ownership', `card ${card.id} is held by session ${lease.owner.session} on host ${lease.owner.host} at lease generation ${lease.generation} until ${lease.expiresAt}`, `the holder continues the card; \`aidlc card takeover ${card.id} --goal ${goal.id}\` applies only once the lease has expired and the card's operations are reconciled`, { at: now, global: false });
    const stop = run.stop && run.stop.reason !== 'ownership' ? run.stop : held;
    return { run: { ...run, state: 'STOP', stop, blocker: stop.detail }, directive: { kind: 'stop', cardId: card.id, stop, narration: held.detail } };
  }

  private prepare(goal: Goal, card: Card, run: CardRun, claimed: ClaimResult | undefined, write: DispatchWriter): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    const key = resourceKeys.card(this.repo.key, card.id);
    const claim = claimed ?? this.leases.claim(key, { operation: `card:${card.id}`, now });
    if (claim.status === 'acquired' || claim.status === 'renewed') write.own();
    // A lease another session took after the assessment read it: the same stop as a foreign dispatch, and no write.
    if (claim.status === 'held') return this.foreignDispatch(goal, card, run, claim.lease, now);
    if (claim.status === 'expired') {
      const stop = makeStop('ownership', `card ${card.id} has an expired lease from session ${claim.lease.owner.session}`, `reconcile the old owner's in-flight operations (aidlc ops list --goal ${goal.id}), then \`aidlc card takeover ${card.id} --goal ${goal.id}\``, { at: now, global: false });
      const stopped = write.save({ ...run, state: 'STOP', stop });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    write.append({ type: claim.status === 'acquired' ? 'LEASE_ACQUIRED' : 'LEASE_RENEWED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: claim.lease.generation } });
    const worktreeRoot = resolveWorktreeRoot(this.config, this.repo.mainRoot);
    let decision: ReturnType<typeof decideWorktree>;
    if (this.config.shipPath === 'dry-run') {
      decision = { action: run.worktree ? 'attach' : 'start', path: cardWorktreePath(worktreeRoot, card.id), head: '', reason: 'dry-run' } as ReturnType<typeof decideWorktree>;
    } else {
      // A worktree git still registers for the card branch at the expected path with no directory there (deleted after an
      // attach, replaced by a file, or a locked worktree on a drive that is not mounted) would fail decideWorktree's
      // common-directory probe as a final tool stop. It is read first (card T0-PREPARE-WORKTREE R2): a failed listing is the
      // tool stop decideWorktree records for one; a stale registration is a start that names it, so the run stays in PREPARE
      // and `card next` asks again; anything else goes to decideWorktree unchanged.
      const expected = cardWorktreePath(worktreeRoot, card.id);
      decision = this.staleRegistration(card.id, expected) ?? decideWorktree(this.git, { mainRoot: this.repo.mainRoot, worktreeRoot, cardId: card.id, lease: claim.lease, session: currentActor().session });
    }
    if (decision.action === 'stop') {
      // A failed probe is a tool stop nothing lifts (issue 111); an ownership stop is lifted by the owner's `card next`.
      const tool = decision.stopReason === 'tool';
      const stop = makeStop(decision.stopReason, decision.reason, tool ? 'inspect the git error in the detail' : 'resolve the worktree/ownership conflict before starting', { at: now, global: false, ...(tool ? { finalFor: { goalId: goal.id, cardId: card.id, candidate: Boolean(run.candidate) } } : {}) });
      const stopped = write.save({ ...run, state: 'STOP', stop, ownerGeneration: claim.lease.generation });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: decision.reason } };
    }
    const lessons = readLessons(this.lessonsFile());
    // A start leaves the worktree to the agent or the scaffold: the run stays in PREPARE and records no worktree path, so
    // the next `card next` decides again (card T0-PREPARE-WORKTREE R1). An attach, and either decision of the dry-run ship
    // path, which makes no worktree (R3), records the path and opens BUILD.
    const start = decision.action === 'start' && this.config.shipPath !== 'dry-run';
    // A write that stores BUILD carries the reason of the prepare directive's worktree decision (card T0-CARD-STATE-STORED R2).
    if (!start) this.storedReason(`${decision.action} ${decision.path}: ${decision.reason}`);
    const next = write.save({ ...run, state: start ? 'PREPARE' : 'BUILD', worktree: start ? undefined : decision.path, branch: card.id, ownerGeneration: claim.lease.generation, stop: undefined, blocker: undefined });
    return {
      run: next,
      directive: {
        kind: 'prepare',
        cardId: card.id,
        action: decision.action,
        worktree: decision.path,
        skills: [],
        lessons,
        narration: `${lessons.count} lessons so far; the most recent are in this directive, and docs/LESSONS.md holds them all for reference. ` + (decision.action === 'start' ? this.startNarration(card.id, decision.path, decision.reason) : `Attach to existing worktree ${decision.path}: ${decision.reason}. Do not re-run start.`),
      },
    };
  }

  /**
   * The start sentence of a `prepare` directive. The scaffold path names its `task.ps1 -Phase start`; the github and dry-run
   * paths, which have no such script, name `git worktree add` from the base ref and the main checkout's `node_modules` link
   * when it has one (card T0-PREPARE-START-CMD, issue 376).
   */
  private startNarration(cardId: string, worktree: string, reason: string): string {
    if (this.config.shipPath === 'scaffold') return `Start a new worktree for ${cardId} at ${worktree} (scaffold: pwsh scripts/task.ps1 -TaskId ${cardId} -Phase start from the main checkout). ${reason}`;
    const ref = this.config.mode === 'local' ? this.config.base : `origin/${this.config.base}`;
    const linkModules = existsSync(path.join(this.repo.mainRoot, 'node_modules'));
    return `Start a new worktree for ${cardId} at ${worktree}: ${reason}. ` + worktreeStartCommands({ cardId, path: worktree, mainRoot: this.repo.mainRoot, ref, linkModules, platform: process.platform });
  }

  /**
   * The PREPARE decision for a stale worktree registration of branch `cardId` (card T0-PREPARE-WORKTREE R2). A listing that
   * fails is the tool stop decideWorktree records for one. One entry at `expected`, marked `prunable` or `locked` (git never
   * marks a locked entry prunable), with nothing at its path or something that is not a directory, is a start that names how
   * to clear it. No entry, a mismatch, an entry with neither mark, a directory, and a stat that cannot tell (any error but
   * ENOENT and ENOTDIR) give undefined, and decideWorktree decides as before this card.
   */
  private staleRegistration(cardId: string, expected: string): ReturnType<typeof decideWorktree> | undefined {
    let found: ReturnType<GitProbe['findWorktree']>;
    try {
      found = this.git.findWorktree(this.repo.mainRoot, cardId, expected);
    } catch (err) {
      return { action: 'stop', reason: `worktree probe failed: ${(err as Error).message}`, stopReason: 'tool' };
    }
    const { entry, mismatch } = found;
    const kind = entry && !mismatch && (entry.locked || entry.prunable) ? pathKind(entry.path) : undefined;
    if (kind !== 'absent' && kind !== 'other') return undefined;
    const obstruction = kind === 'other' ? 'something that is not a directory is at this path: move or delete it, then ' : '';
    if (this.config.shipPath === 'scaffold') {
      // The scaffold reason stays as before card T0-PREPARE-START-CMD, which leaves the scaffold ship path unchanged.
      const clear = entry!.locked ? `make the locked worktree's directory available again, or run \`git worktree unlock "${expected}"\` and \`git worktree prune\`` : 'run `git worktree prune`';
      return { action: 'start', path: expected, reason: `git still registers a worktree of branch ${cardId} at this path, but no directory is there: ${obstruction}${clear} from the main checkout, then make the worktree with \`git worktree add "${expected}" ${cardId}\`, since the branch exists` };
    }
    // Off the scaffold path the path is quoted for the shell of this platform, and each command is one whole code span
    // (card T0-PREPARE-START-CMD), as in the commands of worktreeStartCommands that follow this reason.
    const quoted = shellArg(expected, process.platform);
    const clear = entry!.locked ? `make the locked worktree's directory available again, or run ${codeSpan(`git worktree unlock ${quoted}`)} and \`git worktree prune\`` : 'run `git worktree prune`';
    return { action: 'start', path: expected, reason: `git still registers a worktree of branch ${cardId} at this path, but no directory is there: ${obstruction}${clear} from the main checkout, then make the worktree with ${codeSpan(`git worktree add ${quoted} ${cardId}`)}, since the branch exists` };
  }

  /** Companion skills for BUILD: the test-quality reference always, the diagnosis loop on bugfix evidence (goal kind or a card diagnosis). */
  private buildSkills(goal: Goal, card: Card): string[] {
    const bugfix = (goal.routing.skills ?? []).includes('diagnose') || goal.routing.size === 'T0-bugfix' || goal.routing.kind === 'bugfix' || goal.routing.kind === 'incident' || Boolean(card.diagnosis);
    const base = bugfix ? ['tdd', 'diagnose'] : ['tdd'];
    return [...base, ...webSkillsFor(goal, card).filter((name) => !base.includes(name))];
  }

  private build(goal: Goal, card: Card, run: CardRun, effortOverride?: EffortLevel, save: (run: CardRun) => CardRun = (r) => this.save(r)): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    const ladder = implementerLadder(goal.roleProfiles);
    let episode = run.effort ?? createEpisode(card.id, 'implementer', effortOverride ?? baselineEffort(card, ladder), ladder);
    const running = episode.attempts.find((a) => a.outcome === 'running');
    const attemptIndex = running ? episode.attempts.indexOf(running) : episode.attempts.length;
    let attemptNo = ladderNumber(episode, attemptIndex);
    let effort: EffortLevel = running?.effort ?? episode.baseline;
    let started: OwedEvent | undefined;
    if (!running) {
      const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
      if (action.action === 'stop') {
        const stop = makeStop('card', `${action.reason}: ${action.detail}`, 'record cause, evidence and the next needed action; no fifth attempt or counter reset via another session', { at: now, global: false });
        const stopped = save({ ...run, state: 'STOP', stop, effort: { ...episode, terminal: action.reason } });
        return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: action.detail } };
      }
      if (action.action === 'attempt') {
        episode = startAttempt(episode, action.effort, now);
        attemptNo = action.n;
        effort = action.effort;
        started = this.owe(goal, 'ATTEMPT_STARTED', { n: attemptNo, effort, escalated: action.escalated, startedAt: now });
      }
    }
    // Refresh the RED receipt from the scaffold worktree when available.
    let redReceipt = run.redReceipt;
    if (!redReceipt && this.shipPath instanceof ScaffoldShipPath) {
      const red = this.shipPath.readRedReceipt(card.id);
      const id = red ? `${red.sha}:${red.dodExit}` : undefined;
      // A receipt the ship path already rejected is never reloaded as proof; RED has to be established again.
      if (id && id !== run.pendingRepair?.rejectedReceipt) redReceipt = id;
    }
    const repairPrefix = run.pendingRepair ? `Pending ${run.pendingRepair.kind} repair: ${JSON.stringify(run.pendingRepair.detail)} ` : '';
    const next = save({ ...run, state: 'BUILD', effort: episode, redReceipt, ...(started ? { journalOwed: this.owedWith(goal.id, run, started) } : {}) });
    if (started) this.deliverOwed(goal, card, next, { keys: [started.key] });
    return {
      run: next,
      directive: {
        kind: 'build',
        cardId: card.id,
        worktree: run.worktree ?? this.worktreePath(card.id),
        tdd: card.tdd,
        redReceipt,
        dodCommand: card.dod_command,
        effort,
        attempt: attemptNo,
        skills: run.pendingRepair?.kind === 'merge-conflict' ? ['merge-conflicts', ...this.buildSkills(goal, card)] : this.buildSkills(goal, card),
        // `aidlc card red` records RED on the scaffold ship path only; elsewhere the success attempt carries it (card T0-RED-PATH-TEXT).
        narration: card.tdd && !redReceipt
          ? this.shipPath instanceof ScaffoldShipPath
            ? `${repairPrefix}${attemptLabel(attemptNo, episode, attemptIndex)} at effort ${effort}: establish behavioural RED first with \`aidlc card red ${card.id}\` (task.ps1 -Phase red writes .review/${card.id}.red), then implement within allow_paths and run the DoD. Record the result with \`aidlc card attempt ${card.id} --outcome success --dod-receipt "<command: exit code and counts>"\` or \`aidlc card attempt ${card.id} --outcome fail --cause ...\`. ${PR_SUMMARY_ASK} ${ACCEPTANCE_TABLE}`
            : `${repairPrefix}${attemptLabel(attemptNo, episode, attemptIndex)} at effort ${effort}: establish behavioural RED first, then implement within allow_paths and run the DoD. Record the result with \`aidlc card attempt ${card.id} --outcome success --dod-receipt "<command: exit code and counts>" --red-receipt "<sha>:<test>"\` or \`aidlc card attempt ${card.id} --outcome fail --cause ...\`. ${PR_SUMMARY_ASK} ${ACCEPTANCE_TABLE}`
          : `${repairPrefix}${attemptLabel(attemptNo, episode, attemptIndex)} at effort ${effort}: implement/repair within allow_paths, run \`${card.dod_command}\` and the affected checks, then record the attempt outcome (\`aidlc card attempt\`) with the DoD receipt (\`--dod-receipt "<command: exit code and counts>"\`). ${PR_SUMMARY_ASK} ${ACCEPTANCE_TABLE}`,
      },
    };
  }

  /** Record an attempt outcome and, on success, the DoD/RED receipts. */
  recordAttempt(goal: Goal, card: Card, run: CardRun, input: { outcome: 'success' | 'fail' | 'not-counted'; cause?: string; notCountedReason?: 'expected-red' | 'quota' | 'admission-hold' | 'tool-outage' | 'env-setup'; progress?: boolean; evidence?: string; dodReceipt?: string; redReceipt?: string; candidateSha?: string; checksGained?: string[]; checksLost?: string[] }): CardRun {
    const now = this.clock();
    // The stored run, as everywhere: a caller's snapshot never writes its generation, a stop or older evidence back. This
    // writer applies no fence (see docs/OPERATIONS.md, Sessions): what it records lands on the stored run as it is.
    run = this.store.getCardRun(goal.id, card.id) ?? run;
    // A marker means a source file may hold a mutant (card T1-VERIFY-MUTANTS-PROMPT), so nothing is recorded, not even an owed event.
    // Only whether something is at the path counts: no marker is read, and a dangling link is still something there.
    const mutantMarker = mutantsMarkerPath(reviewCheckout(this.host, run), card.id);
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
    this.deliverOwed(goal, card, run);
    // The contract gate (card T0-CONTRACT-GATE-2 R2) on the record read above, before the one write; an amendment recorded
    // after that read refuses the write as stale.
    const gate = contractGate(card, run);
    if (gate) throw new Error(gate);
    // A success that lost checks contradicts itself: lost checks are a failed check, recorded as one.
    if (input.outcome === 'success' && input.checksLost?.length) throw new Error(`a successful attempt cannot report lost checks (${input.checksLost.join(', ')}); record the attempt as fail with the cause`);
    // A success on a tdd card binds the candidate and ends the episode; without a RED receipt the card could never ship, so
    // it is refused before anything is recorded and the caller records it again with the receipt.
    if (input.outcome === 'success' && card.tdd && !run.redReceipt && !input.redReceipt) throw new Error(`a successful attempt on tdd card ${card.id} needs a RED receipt: none is recorded on the run and the attempt carries none; record it again with --red-receipt "<sha>:<test>"`);
    const ladder = implementerLadder(goal.roleProfiles);
    let episode = run.effort ?? createEpisode(card.id, 'implementer', baselineEffort(card, ladder), ladder);
    const owed: OwedEvent[] = [];
    if (!episode.attempts.some((a) => a.outcome === 'running')) {
      // The agent skipped `card next`: open the attempt under the same bounded rules before finishing it.
      const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
      if (action.action !== 'attempt') throw new Error(action.action === 'stop' ? `no attempt may start: ${action.reason}: ${action.detail}` : `episode already succeeded; ship the candidate instead, or, while no R3 decision has decided it, withdraw it first with \`aidlc card withdraw ${card.id} --cause "<finding>"\``);
      episode = startAttempt(episode, action.effort, now);
      owed.push(this.owe(goal, 'ATTEMPT_STARTED', { n: action.n, effort: action.effort, escalated: action.escalated, implicit: true, startedAt: now }));
    }
    const finishedN = episode.attempts.find((a) => a.outcome === 'running')?.n;
    const started = episode;
    episode = finishAttempt(episode, { finishedAt: now, outcome: input.outcome, cause: input.cause, notCountedReason: input.notCountedReason, progress: input.progress, evidence: input.evidence, checksGained: input.checksGained, checksLost: input.checksLost });
    const finishedEvent = owed.push(this.owe(goal, 'ATTEMPT_FINISHED', { outcome: input.outcome, cause: input.cause, progress: input.progress, evidence: input.evidence })) - 1;
    let outcome = input.outcome;
    let candidate = run.candidate;
    if (input.outcome === 'success') {
      // What the probe of this call read, for the DoD record; a probe that threw, or none, leaves it unset.
      let probed: { sha: string; clean: boolean } | undefined;
      if (this.config.shipPath !== 'dry-run' && run.worktree && existsSync(run.worktree)) {
        let entries: string[] = [];
        try {
          const c = this.git.candidate(run.worktree);
          candidate = { sha: c.sha, dirty: c.dirty, untracked: c.untracked, digest: c.digest };
          probed = { sha: c.sha, clean: !c.dirty };
          entries = c.entries;
        } catch {
          /* keep prior */
        }
        // A probe that returned entries refuses the success before the write (card T0-DIRTY-SUCCESS): a dirty candidate can
        // never be reviewed or shipped, and recording it would end the episode. A probe that threw keeps the prior candidate.
        if (entries.length) throw new Error(`the worktree ${run.worktree} has uncommitted or untracked changes (${entries.slice(0, 5).join(', ')}${entries.length > 5 ? ', ...' : ''}); nothing was recorded: commit, remove or ignore (for example in .gitignore) each entry, then record the attempt again`);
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
      if (candidate && (clearsMerge || repairsBaseSync)) candidate = { ...candidate, baseSync: true };
      // The DoD receipt is the session's own statement and has no default (card T0-DOD-RECEIPT-REQUIRED): after every refusal above, before the save.
      if (typeof input.dodReceipt !== 'string' || input.dodReceipt.trim() === '') throw new Error(`a successful attempt on card ${card.id} needs a DoD receipt: the attempt carries none or a blank one, and nothing was recorded; record it again with --dod-receipt "<command: exit code and counts>"`);
      // Every refusal has passed: the loop runs the DoD once and records what it gave on the attempt; the record rides on
      // the one save below (card T1-DOD-RECORD).
      const loopDod = this.loopDod(card, run.worktree, probed);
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
    // A failed check, or lost checks, leave no DoD evidence: neither the active receipt nor the one a block retained.
    const checksHold = input.outcome === 'not-counted' && !input.checksLost?.length;
    // The finished attempt and its owed events land in one write; the events are appended after it (card T0-JOURNAL-FAULT-EVENTS).
    const saved = this.save({ ...run, effort: episode, dodReceipt: outcome === 'success' ? input.dodReceipt : checksHold ? run.dodReceipt : undefined, redReceipt: input.redReceipt ?? run.redReceipt, candidate, pendingRepair: clearsPendingRepair(run.pendingRepair, { ...input, outcome }) ? undefined : run.pendingRepair, blockedReceipt: checksHold ? run.blockedReceipt : undefined, journalOwed: this.owedWith(goal.id, run, ...owed) });
    this.deliverOwed(goal, card, saved, { keys: owed.map((o) => o.key) });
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
  withdrawCandidate(goal: Goal, card: Card, caller: CardRun, cause: string): CardRun {
    const now = this.clock();
    const finding = cause.trim();
    if (!finding) throw new Error('a withdrawal needs the finding that refutes the candidate: --cause "<finding>"');
    if ((this.store.getGoal(goal.id) ?? goal).terminal) throw new Error(`goal ${goal.id} is terminal; nothing can be withdrawn`);
    let owed: OwedEvent | undefined;
    const saved = this.updateRun(goal.id, card.id, (persisted) => {
      const current = persisted ?? caller;
      const refusal = this.withdrawalRefusal(goal, card, current, now);
      if (refusal) throw new Error(refusal);
      const step = afterShipFailure(current.effort!, `withdrawn: ${finding}`, { harderProblem: true, limitsPermit: true });
      if (step.action.action !== 'attempt' || !step.refuted) throw new Error(`the effort ladder admits no repair attempt, so candidate ${current.candidate!.sha.slice(0, 12)} stays bound and goes to review: ${step.action.action === 'stop' ? `${step.action.reason}: ${step.action.detail}` : 'no success to refute'}`);
      if (current.ownerGeneration !== undefined) this.leases.fence(resourceKeys.card(this.repo.key, card.id), current.ownerGeneration, currentActor(), now);
      owed = this.owe(goal, 'ATTEMPT_FINISHED', { n: step.refuted.n, outcome: 'fail', cause: step.refuted.cause, refutedBy: 'withdrawn' });
      return { ...current, state: 'BUILD', effort: step.episode, dodReceipt: undefined, blockedReceipt: undefined, pendingRepair: { kind: 'withdrawn', detail: finding, at: now, candidateDigest: current.candidate!.digest }, journalOwed: this.owedWith(goal.id, current, owed) };
    });
    this.deliverOwed(goal, card, saved, { keys: [owed!.key] });
    return saved;
  }

  /** Why the locked record admits no withdrawal; undefined when it admits one. */
  private withdrawalRefusal(goal: Goal, card: Card, run: CardRun, now: string): string | undefined {
    if (run.stop || run.state === 'STOP') return `card run is stopped (${run.stop?.reason ?? 'STOP'}); nothing can be withdrawn: ${run.stop?.nextAction ?? 'resolve the stop first'}`;
    if (run.mergeVerified) return 'the candidate is merged; a defect in it goes to a follow-up card';
    if (checkAdmission(run.deadline, now).phase !== 'open') return `the card deadline ${run.deadline} has passed, so no repair attempt may start`;
    const candidate = run.candidate;
    if (!candidate) return 'no candidate is bound to this run; nothing to withdraw';
    if (run.effort?.terminal !== 'succeeded') return 'the effort episode is open, so no success binds the candidate; repair it and record the attempt';
    if (run.pendingRepair) return `a ${run.pendingRepair.kind} repair is pending (${run.pendingRepair.detail}); finish it first`;
    const flight = inFlightOf(run, 'pre') ?? inFlightOf(run, 'formal');
    if (flight) return `${flight}; withdraw after its verdict lands`;
    // The latest R3 decision on the candidate refuses unless it is an advisory block (card T0-ADVISORY-WITHDRAW, issue 449): the
    // advisory finding may be an introduced defect, and its fix goes back through the DoD and its own R3 decision. A ruled pass is
    // the standing decision and refuses whatever invocation follows it.
    const decided = [...run.review.invocations].reverse().find((i) => i.candidateDigest === candidate.digest && (i.outcome === 'pass' || i.outcome === 'block'));
    if (ruledPass(run) || (decided && !(decided.outcome === 'block' && !invocationBlocking(this.host, run, card, decided)))) return `R3 decided candidate ${candidate.sha.slice(0, 12)}, so it cannot be withdrawn; ship it, repair a block, or take the defect to a follow-up card`;
    const open = this.ops.list({ goalId: goal.id, cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
    return open.length ? `operation(s) of this card are unresolved (${open.join(', ')}); reconcile them first` : undefined;
  }

  /**
   * The directive for a review checkout whose HEAD is not the bound candidate, when the candidate's latest R3 decision is an
   * advisory block; undefined otherwise, or when HEAD cannot be read. A pass ships as before, and so does a ruled pass, the
   * standing decision whatever invocation follows it (owner's ruling).
   */
  private movedHead(card: Card, run: CardRun): CardDirective | undefined {
    const sha = run.candidate?.sha;
    if (!this.repo.isGit || sha === undefined || ruledPass(run)) return undefined;
    const decided = [...run.review.invocations].reverse().find((i) => i.candidateDigest === run.candidate?.digest && (i.outcome === 'pass' || i.outcome === 'block'));
    if (decided?.outcome !== 'block' || invocationBlocking(this.host, run, card, decided)) return undefined;
    let head: string;
    try {
      head = this.git.head(reviewCheckout(this.host, run));
    } catch {
      return undefined;
    }
    if (head === sha) return undefined;
    return { kind: 'wait', cardId: card.id, on: 'candidate-moved', pollSeconds: 0, narration: `Nothing was shipped: the checkout HEAD ${head.slice(0, 12)} is not the bound candidate ${sha.slice(0, 12)}. If the new commit fixes an advisory R3 finding, run \`aidlc card withdraw ${card.id} --cause "<finding>"\`, then \`aidlc card next ${card.id}\` to record the repair; otherwise check out the candidate ${sha.slice(0, 12)} and run \`aidlc card next ${card.id}\` again.` };
  }

  /** Ship the candidate, or with `resume` call `resumeCi` on that PR under the same checks and fence, with no review step (card T0-SHIP-CI-WAIT-RESUME). */
  private ship(goal: Goal, card: Card, run: CardRun, resume?: number): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    if (hasUnreconciledRerun(run.ci)) {
      return this.waitOn(run, card, 'ci-rerun', 90, 'A CI rerun is persisted but not reconciled; look it up (aidlc card ci-reconcile) before shipping again.');
    }
    // R2: a fresh pre-review pass for this candidate is required before any ship is issued. The gate may have
    // written the run (a dropped abandoned round, a recorded hand-off): the ship continues from that record.
    const gate = preReviewGate(this.host, goal, card, run);
    if (gate.directive) return { run: gate.run, directive: gate.directive };
    run = gate.run;
    // The gate may have reloaded the run from the locked record (a dropped round, a recorded hand-off): a stop or a
    // lost candidate recorded meanwhile is honoured here, before any further write or external effect.
    const reloaded = revalidateReloaded(this.host, card, run, true);
    if (reloaded) return { run, directive: reloaded };
    // R3 as a command: a fresh formal pass for this candidate before any ship is issued.
    const formal = formalReviewGate(this.host, goal, card, run);
    if (formal) return formal;
    // After an advisory R3 block, a HEAD R3 never read is not shipped (card T0-ADVISORY-WITHDRAW R3). Nothing is written, so the
    // stale verdict spends no retry; a HEAD read that throws ships as before.
    const moved = this.movedHead(card, run);
    if (moved) return { run, directive: moved };
    if (!this.allowShip) {
      const next = this.save({ ...run, state: 'SHIP', blocker: 'driver-ship-boundary' });
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'driver-ship-boundary', pollSeconds: 90, narration: 'Shipping requires a separate operator invocation outside aidlc run.' } };
    }
    // A ship-path decision is bound here, before any intent: the policy in force (R8) and the delta since the formal stage's
    // last reviewed candidate (R9); a delta above the cap refuses the dispatch with nothing recorded.
    const bindings = this.shipBindings(run);
    // Fence and record intent before the external mutation, in one section of the card lease lock, the lock the takeover's
    // ledger check holds: an intent recorded first refuses the takeover, a takeover first fences this ship before any intent.
    const cardKey = resourceKeys.card(this.repo.key, card.id);
    const candidateDigest = run.candidate?.digest ?? 'unknown';
    const intent = { kind: 'merge' as const, goalId: goal.id, cardId: card.id, target: this.config.base, candidateDigest, ownerGeneration: run.ownerGeneration ?? 0 };
    let duplicate: OperationRecord | undefined;
    let op: OperationRecord | undefined;
    // Whether this call recorded the intent; an intent taken over from an earlier ship that failed before its dispatch is not
    // this call's to cancel (card T0-OP-INTENT-DUP).
    let recorded = false;
    try {
      this.leases.update(cardKey, (lease) => {
        if (run.ownerGeneration !== undefined) this.leases.fence(cardKey, run.ownerGeneration, currentActor(), now);
        duplicate = this.ops.findDuplicate({ ...intent, timeoutMs: 1 });
        if (!duplicate || !OPEN_PAST_INTENT_STATUSES.includes(duplicate.status)) {
          // The earliest `intended` merge intent of this goal, card, target, candidate and owner generation is the one an earlier
          // ship recorded and never dispatched: this ship continues under it instead of recording a second one.
          op = this.ops
            .list({ goalId: goal.id, cardId: card.id, kind: 'merge', status: 'intended' })
            .find((r) => r.target === intent.target && r.candidateDigest === candidateDigest && r.ownerGeneration === intent.ownerGeneration);
          if (!op) {
            op = this.ops.recordIntent({ ...intent, timeoutMs: 60 * 60 * 1000, effects: resume === undefined ? ['push', 'pr', 'review', 'ci', 'merge'] : ['ci', 'merge'] }, now);
            recorded = true;
          }
        }
        return lease;
      });
    } catch (err) {
      if (!(err instanceof FencedError)) throw err;
      const stop = makeStop('ownership', err.message, 'revalidate ownership; a stale generation cannot commit an admitted effect', { at: now });
      const stopped = this.save({ ...run, state: 'STOP', stop });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    if (!op) {
      return this.waitOn(run, card, `operation:${duplicate!.id}`, 60, `A ship for this candidate is already ${duplicate!.status} (${duplicate!.id}); reconcile it instead of launching a second one.`);
    }
    const opId = op.id;
    if (recorded || !this.journal(goal.id).readAll().some((e) => e.type === 'OPERATION_INTENT' && operationIdOf(e.data) === opId)) {
      this.journal(goal.id).append({ type: 'OPERATION_INTENT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, kind: 'merge', candidateDigest } });
    }
    // Shared review admission (MS3): one request per candidate/base/policy/reviewer. A resume makes no review request (R4).
    const key = resume !== undefined ? undefined : reviewRequestKey({ repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: this.config.reviewer });
    if (key !== undefined) {
    let enq = this.queue.enqueue({ pool: goal.reviewPool, repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: this.config.reviewer, requester: `${goal.id}:${card.id}`, deadline: run.deadline, now });
    if (enq.status === 'completed') {
      // Same candidate shipped again (no-verdict retry or CI rerun): the request is requeued in order; the
      // ledger's allowances (one no-verdict retry, one rerun) decide whether it may run at all.
      enq = { status: 'enqueued', request: this.queue.requeue(key, now, run.deadline) };
    }
    this.journal(goal.id).append({ type: 'REVIEW_REQUESTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, status: enq.status } });
    if (enq.status === 'joined' && enq.request.state === 'running') {
      if (recorded) this.ops.markResult(op.id, 'cancelled', { error: 'joined running review request' }, now);
      return this.waitOn(run, card, `review:${key}`, 60, 'A matching review is already running in the shared pool; join it instead of launching another.');
    }
    const admit = admitReview(this.host, goal, card, key, now);
    // `admitReview` asks with its key, so an admission is always this request's own.
    if (admit.status !== 'admitted') {
      if (recorded) this.ops.markResult(op.id, 'cancelled', { error: `review not admitted: ${admit.status}` }, now);
      const until = admit.status === 'reset-pending' ? ` until ${admit.resetAt}` : admit.status === 'behind' ? ` the request of ${admit.ahead.requesters.join(', ')}` : '';
      return this.waitOn(run, card, `review-pool:${goal.reviewPool}:${admit.status}`, 120, `Review pool ${goal.reviewPool} is ${admit.status}${until}; waiting holds no active slot. Continue independent work within limits.`);
    }
    try {
      this.journal(goal.id).append({ type: 'REVIEW_ADMITTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, seq: admit.request.seq } });
    } catch (err) {
      // Nothing is dispatched: the admitted request is cancelled so its slot is freed, and the append's error is the caller's.
      // The merge intent stays `intended` (the next ship continues under it); a cancellation that fails leaves the request running.
      try {
        this.queue.cancel(key, `ship not dispatched: ${(err as Error).message}`, now);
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
      armed = this.updateRun(goal.id, card.id, (current) => current ?? run);
    } catch (err) {
      // Nothing was dispatched: the intent and the pool admission are withdrawn, each step on its own so none masks the
      // failure or skips the next; the failure is the caller's.
      const reason = `ship not dispatched: ${(err as Error).message}`;
      try {
        this.ops.markResult(op.id, 'cancelled', { error: reason }, now);
      } catch {
        /* the operation is reconciled from the ledger */
      }
      try {
        this.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, status: 'cancelled', reason: (err as Error).message } });
      } catch {
        /* the journal is reconciled from the ledger */
      }
      try {
        if (key !== undefined) this.queue.cancel(key, reason, now);
      } catch {
        /* the request is reconciled from the pool */
      }
      throw err;
    }
    const drift = this.shipDrift(card, armed, run);
    if (drift) {
      // Nothing is dispatched: the intent and the pool admission are withdrawn, each step on its own so none skips the
      // next or hides the drift; a step that failed is named in the directive and reconciled from its ledger.
      const failures: string[] = [];
      try {
        this.ops.markResult(op.id, 'cancelled', { error: `ship not dispatched: ${drift}` }, now);
      } catch (err) {
        failures.push(`operation ${op.id} not marked cancelled (${(err as Error).message})`);
      }
      try {
        this.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, status: 'cancelled', reason: drift } });
      } catch (err) {
        failures.push(`journal not appended (${(err as Error).message})`);
      }
      try {
        if (key !== undefined) this.queue.cancel(key, `ship not dispatched: ${drift}`, now);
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
    this.ops.markIssued(op.id, undefined, now);
    this.journal(goal.id).append({ type: 'OPERATION_ISSUED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id } });
    let result: ShipResult;
    try {
      // `assess` stops a CI WAIT whose ship path has no `resumeCi` (card T0-SHIP-CI-WAIT-GUARDS R4), so a resume has one here.
      result = resume !== undefined ? this.shipPath.resumeCi!({ cardId: card.id, base: this.config.base, mode: armed.mode, candidateSha: armed.candidate?.sha, mergeBy: armed.deadline }, resume) : this.shipPath.ship({ cardId: card.id, base: this.config.base, mode: armed.mode, skipRed: !card.tdd, timeoutMs: 60 * 60 * 1000, candidateSha: armed.candidate?.sha });
    } catch (err) {
      this.settleThrownShip(goal, card, op.id, key, err);
      throw err;
    }
    return this.applyShipResult(goal, card, armed, result, op.id, key ?? '', candidateDigest, bindings, resume);
  }

  /**
   * A ship that threw (card T0-SHIP-THROW-SLOT) no longer runs, so its slot is free, and its push, PR or merge may have landed, so
   * its operation is UNKNOWN until it is looked up. Each step runs whatever the others do, since one failed write must not keep the
   * slot or replace the thrown value, and each failure leaves what recovers it: the owed result for the next command, an `issued`
   * operation for `aidlc ops reconcile`, a running request for `aidlc review release`.
   */
  private settleThrownShip(goal: Goal, card: Card, operationId: string, key: string | undefined, thrown: unknown): void {
    const error = `ship threw: ${thrownText(thrown)}`;
    const result = this.owe(goal, 'OPERATION_RESULT', { operationId, status: 'UNKNOWN', outcome: 'ship-threw' });
    const attempt = (step: () => void): boolean => {
      try {
        step();
        return true;
      } catch {
        return false;
      }
    };
    const owed = attempt(() => this.updateRun(goal.id, card.id, (run) => ({ ...run!, journalOwed: this.owedWith(goal.id, run!, result) })));
    attempt(() => this.ops.markResult(operationId, 'UNKNOWN', { error }, this.clock()));
    attempt(() => key !== undefined && this.queue.cancel(key, error, this.clock()));
    attempt(() => {
      if (owed) this.deliverOwed(goal, card, this.store.getCardRun(goal.id, card.id)!, { keys: [result.key] });
      else this.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: result.data });
    });
  }

  /**
   * What binds a ship-path decision at dispatch (its reviewer receives no prompt): the sha256 of the REVIEW.md in force, recorded
   * when the verdict document names no `policy_hash`, and the paths of the delta since the candidate the formal stage last
   * reviewed, against which its new findings are marked: none before the stage's first decision, empty for the same commit,
   * the committed diff for another commit in a git repository (a delta above the cap refuses the dispatch), none elsewhere.
   */
  shipBindings(run: CardRun): { policyHash: string; deltaPaths?: string[] } {
    const since = lastReviewedSha(run, 'formal');
    const sha = run.candidate?.sha;
    const deltaPaths = since === undefined ? undefined : since === sha ? [] : this.repo.isGit && sha ? collectDelta(this.host, reviewCheckout(this.host, run), since, sha, this.config.formalReview.maxDiffBytes, 'formalReview.maxDiffBytes').changedPaths : undefined;
    return { policyHash: policyHash(reviewPolicyOf(this.host)), deltaPaths };
  }

  /** Why the record re-read before the ship dispatch is not the one the gate admitted; undefined when it still is. */
  private shipDrift(card: Card, armed: CardRun, issued: CardRun): string | undefined {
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
    const eligibility = preReviewEligibility(this.host, armed, digest);
    if (!eligibility.eligible) return `the candidate lost its pre-review eligibility (${eligibility.reason})`;
    const formal = this.config.formalReview;
    if (formal.command.length) {
      const last = ruledPass(armed) ?? lastFormalInvocation(this.host, armed.review.invocations, digest);
      const admitted = last?.outcome === 'pass' || (last?.outcome === 'block' && !invocationBlocking(this.host, armed, card, last));
      if (!admitted) return `the candidate lost its formal review admission (${last?.outcome ?? 'no decision'} recorded meanwhile)`;
    }
    return undefined;
  }

  /** Calls `formalReview` in `src/loop/card-formal-review.ts`. */
  formalReview(goal: Goal, card: Card, run: CardRun): Promise<{ run: CardRun; classified: ClassifiedVerdict; verdict?: Verdict; advisory: string[]; verdictRef?: string; logRef?: string; durationMs: number; receiptSha256: string; reviewer: string }> {
    return formalReview(this.host, goal, card, run);
  }

  /** Calls `preReview` in `src/loop/card-pre-review.ts`. */
  preReview(goal: Goal, card: Card, run: CardRun): Promise<{ run: CardRun; result: PanelResult; round: PreReviewRound }> {
    return preReview(this.host, goal, card, run);
  }

  /** Calls `applyShipResult` in `src/loop/card-ship-result.ts`. */
  applyShipResult(goal: Goal, card: Card, run: CardRun, result: ShipResult, operationId: string, reviewKey: string, candidateDigest: string, bindings: { policyHash?: string; deltaPaths?: string[] } = {}, resume?: number): { run: CardRun; directive: CardDirective } {
    return applyShipResult(this.host, goal, card, run, result, operationId, reviewKey, candidateDigest, bindings, resume);
  }

  /** Calls `ciReconcile` in `src/loop/card-closure.ts`. */
  ciReconcile(goal: Goal, card: Card, caller: CardRun, runId: string, lookup?: () => { status: string; conclusion: string | null; attempt: number }): CardRun {
    return ciReconcile(this.host, goal, card, caller, runId, lookup);
  }

  /** Calls `adoptMerge` in `src/loop/card-closure.ts`. */
  adoptMerge(goal: Goal, card: Card, caller: CardRun, pr: number): CardRun {
    return adoptMerge(this.host, goal, card, caller, pr);
  }

  /** Calls `markClosure` in `src/loop/card-closure.ts`. */
  markClosure(goal: Goal, card: Card, run: CardRun, requested: Partial<CardRun['closure']>, disposition: { lessonText?: string; skipped?: string; skipFollowups?: string } = {}): CardRun {
    return markClosure(this.host, goal, card, run, requested, disposition);
  }
}

const WEB_SKILLS = ['web-guidance', 'web-devtools'];
const WEB_EXTENSIONS = new Set(['.html', '.htm', '.css', '.scss', '.sass', '.less', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);
const WEB_SEGMENTS = new Set(['public', 'static', 'www', 'web', 'frontend', 'client']);

/**
 * The browser skills of a card: both names when the goal was routed with web-guidance, or when an allow_paths entry has a browser
 * extension (any case) or a browser directory segment (never the file name); else none. An entry is read as `pathAllowed` reads
 * it: a backslash is a slash and a leading `./` is dropped.
 */
export function webSkillsFor(goal: Goal, card: Card): string[] {
  if ((goal.routing.skills ?? []).includes('web-guidance')) return [...WEB_SKILLS];
  const browser = card.allow_paths.some((entry) => {
    const segments = entry.replace(/\\/g, '/').replace(/^\.\//, '').split('/');
    const name = segments.pop() ?? '';
    return WEB_EXTENSIONS.has(path.posix.extname(name).toLowerCase()) || segments.some((segment) => WEB_SEGMENTS.has(segment));
  });
  return browser ? [...WEB_SKILLS] : [];
}

/** A pending repair clears on a successful attempt; a rejected RED receipt clears only when the success brings a replacement receipt, so the rejected one is never reloaded as proof. */
export function clearsPendingRepair(pending: CardRun['pendingRepair'], input: { outcome: 'success' | 'fail' | 'not-counted'; redReceipt?: string }): boolean {
  if (!pending || input.outcome !== 'success') return false;
  if (pending.kind !== 'red-missing') return true;
  return input.redReceipt !== undefined && input.redReceipt !== pending.rejectedReceipt;
}
