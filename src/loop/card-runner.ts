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
import { createHash } from 'node:crypto';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { SHIP_REASON } from '../core/card-machine.ts';
import type { ClassifiedVerdict } from '../core/review-policy.ts';
import { envValue } from '../core/env-name.ts';
import type { ContinuationAct } from '../core/continuation.ts';
import { type ActorIdentity, CardRun, type CardState, type FindingRuling, cardOwedEvent, journalHoldsOwed, leaseLive, operationIdOf, sameLeaseOwner, type Card, type DisputeKind, type EffortLevel, type Goal, type JournalEvent, type Lease, type LoopDod, type OwedEvent, type PreReviewRound, type ReviewFinding, type Verdict } from '../core/types.ts';
import { LeaseStore, resourceKeys, type ClaimResult } from '../coordination/lease.ts';
import { OperationLedger } from '../coordination/reconcile.ts';
import { ReviewQueue } from '../coordination/review-queue.ts';
import { GitProbe } from '../probes/git.ts';
import { GhProbe } from '../probes/gh.ts';
import { run, runSync, type Runner, type SyncRunner } from '../probes/exec.ts';
import { cardWorktreePath } from '../delivery/worktree.ts';
import { lessonsPath } from '../artifacts/lessons.ts';
import { DryRunShipPath, ScaffoldShipPath, type ShipPath, type ShipResult } from '../delivery/ship.ts';
import { GitHubShipPath } from '../delivery/github-ship.ts';
import { dodCall } from '../review/mutants.ts';
import type { PanelResult } from '../review/pre-review.ts';
import { Journal, currentActor } from '../state/journal.ts';
import { GoalStore } from '../state/goal-store.ts';
import { requireAuthority } from '../core/authorization.ts';
import type { StatePaths, RepoIdentity } from '../state/paths.ts';
import type { ProjectConfig } from '../config.ts';
import { resolveWorktreeRoot } from '../config.ts';
import type { CardDirective, CardHost, DispatchWriter } from './card-host.ts';
import { preReview } from './card-pre-review.ts';
import { formalReview } from './card-formal-review.ts';
import { adoptMerge, ciReconcile, markClosure } from './card-closure.ts';
import { applyShipResult } from './card-ship-result.ts';
import { shipBindings } from './card-ship.ts';
import { acceptFinding, amendCard, continueStop, disputeFinding, findRun, ruleFinding } from './card-findings.ts';
import { ForeignLeaseError, assess, foreignDispatch, pathKind, takeover } from './card-assess.ts';
import { recordAttempt, withdrawCandidate } from './card-attempt.ts';
import { act as actOf } from './card-act.ts';
import { formalAllowance } from './card-review-common.ts';

export type { CardDirective } from './card-host.ts';
export { quotedList } from './card-review-common.ts';
export { ReviewPoolWaitError } from './card-formal-review.ts';
export { hasConflictDiagnostic, reopenEpisode } from './card-ship-result.ts';
export { clearsPendingRepair } from './card-attempt.ts';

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

/** The ship path a project config selects; the `github` block carries the required checks, the verdict rule and the CI polling limits. */
export function shipPathFor(config: ProjectConfig, mainRoot: string, runner: SyncRunner): ShipPath {
  if (config.shipPath === 'scaffold') return new ScaffoldShipPath({ mainRoot, worktreeRoot: resolveWorktreeRoot(config, mainRoot), runner });
  if (config.shipPath === 'github') {
    const gh = config.github;
    return new GitHubShipPath({ mainRoot, worktreeRoot: resolveWorktreeRoot(config, mainRoot), repository: config.repository ?? '', runner, requiredChecks: gh.requiredChecks, requireVerdict: gh.requireVerdict, ciTimeoutMs: gh.ciTimeoutMs, ciPollMs: gh.ciPollMs, cardsDir: config.cardsDir, secretScan: gh.secretScan });
  }
  return new DryRunShipPath();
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
      shipBindings: (run, policy) => this.shipBindings(run, policy),
      applyShipResult: (goal, card, run, result, operationId, reviewKey, candidateDigest, bindings, resume) => this.applyShipResult(goal, card, run, result, operationId, reviewKey, candidateDigest, bindings, resume),
      saveRun: (run, within) => this.saveRun(run, within),
      deliverState: (goal, card, saved, owed, writer) => this.deliverState(goal, card, saved, owed, writer),
      loopDod: (card, worktree, probe) => this.loopDod(card, worktree, probe),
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

  /** Calls `disputeFinding` in `src/loop/card-findings.ts`. */
  disputeFinding(goal: Goal, card: Card, run: CardRun, id: string, note: string, kind: DisputeKind = 'wrong'): CardRun {
    return disputeFinding(this.host, goal, card, run, id, note, kind);
  }

  /** Calls `acceptFinding` in `src/loop/card-findings.ts`. */
  acceptFinding(goal: Goal, card: Card, run: CardRun, id: string): CardRun {
    return acceptFinding(this.host, goal, card, run, id);
  }

  /** Calls `ruleFinding` in `src/loop/card-findings.ts`. */
  ruleFinding(goal: Goal, card: Card, id: string, ruling: Omit<FindingRuling, 'at'>): CardRun {
    return ruleFinding(this.host, goal, card, id, ruling);
  }

  /** Calls `continueStop` in `src/loop/card-findings.ts`. */
  continueStop(goal: Goal, card: Card, act: Omit<ContinuationAct, 'at'>): CardRun {
    return continueStop(this.host, goal, card, act);
  }

  /** Whether no R3 decision is left for a new candidate of this run, so that the gate stops it for review unless it gets the base-sync decision. A reviewer inside the ship script has no such gate. */
  stopsNewCandidate(run: CardRun, card: Card): boolean {
    // No stored record can match: an invocation never holds an empty digest, and the sha differs from the last verdict's.
    const candidate = { sha: `not ${run.review.lastVerdict?.sha}`, digest: '', dirty: false, untracked: [] };
    return this.config.formalReview.command.length > 0 && run.review.substantiveDecisions >= formalAllowance(this.host, { ...run, candidate }, card);
  }

  /** Calls `amendCard` in `src/loop/card-findings.ts`. */
  amendCard(goal: Goal, card: Card, act: { by: string; reason: string }): CardRun {
    return amendCard(this.host, goal, card, act);
  }

  /** Calls `findRun` in `src/loop/card-findings.ts`. */
  findRun(cardId: string, goalId?: string): CardRun | undefined {
    return findRun(this.host, cardId, goalId);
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
   * Gather evidence and select the next card directive. Performs only the bounded action of the selected state. A write
   * refused because another session holds a live card lease at that moment ends the dispatch with the holder's stop, and
   * nothing more is written (card T0-FOREIGN-DISPATCH-NO-WRITE-2).
   */
  next(goal: Goal, card: Card, caller: CardRun, options: { effort?: EffortLevel } = {}): { run: CardRun; directive: CardDirective } {
    try {
      return this.dispatch(goal, card, caller, options);
    } catch (err) {
      if (!ForeignLeaseError.is(err)) throw err;
      return foreignDispatch(goal, card, this.store.getCardRun(goal.id, card.id) ?? caller, err.lease, this.clock());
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
    if (lease && !sameLeaseOwner(lease.owner, currentActor()) && leaseLive(lease, now)) return foreignDispatch(goal, card, run, lease, now);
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
      const selected = assess(this.host, goal, card, run, now, undefined, { lease, dry: true });
      if (selected.decision.state === 'PREPARE' && !checkpointMissing(selected.run)) {
        claimed = this.leases.claim(key, { operation: `card:${card.id}`, now });
        if (claimed.status === 'held') return foreignDispatch(goal, card, run, claimed.lease, now);
        if (claimed.status !== 'expired') write.own();
      }
    }
    const assessed = assess(this.host, goal, card, run, now, write.save, { lease, writer: write, gated: true });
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
      return actOf(this.host, goal, card, run, assessed.next, decision, claimed, write, options);
    } finally {
      this.stateOwed = undefined;
      this.storedState = undefined;
    }
  }

  /** Calls `takeover` in `src/loop/card-assess.ts`. */
  takeover(goal: Goal, card: Card, caller: CardRun): { run: CardRun; lease: Lease; completed: boolean; previousOwner?: ActorIdentity; previousGeneration?: number } {
    return takeover(this.host, goal, card, caller);
  }

  /** Companion skills for BUILD: the test-quality reference always, the diagnosis loop on bugfix evidence (goal kind or a card diagnosis). */
  private buildSkills(goal: Goal, card: Card): string[] {
    const bugfix = (goal.routing.skills ?? []).includes('diagnose') || goal.routing.size === 'T0-bugfix' || goal.routing.kind === 'bugfix' || goal.routing.kind === 'incident' || Boolean(card.diagnosis);
    const base = bugfix ? ['tdd', 'diagnose'] : ['tdd'];
    return [...base, ...webSkillsFor(goal, card).filter((name) => !base.includes(name))];
  }

  /** Calls `recordAttempt` in `src/loop/card-attempt.ts`. */
  recordAttempt(goal: Goal, card: Card, run: CardRun, input: Parameters<typeof recordAttempt>[4]): CardRun {
    return recordAttempt(this.host, goal, card, run, input);
  }

  /** Calls `withdrawCandidate` in `src/loop/card-attempt.ts`. */
  withdrawCandidate(goal: Goal, card: Card, caller: CardRun, cause: string): CardRun {
    return withdrawCandidate(this.host, goal, card, caller, cause);
  }

  /** Calls `shipBindings` in `src/loop/card-ship.ts`. */
  shipBindings(run: CardRun, policy?: string): { policyHash: string; deltaPaths?: string[] } {
    return shipBindings(this.host, run, policy);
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
