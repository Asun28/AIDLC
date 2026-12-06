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
import { existsSync, lstatSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { selectCardState, type CardDecision, type CardEvidence } from '../core/card-machine.ts';
import { checkAdmission } from '../core/deadlines.ts';
import { afterShipFailure, createEpisode, finishAttempt, ladderNumber, nextEffortAction, reopenAfterReviewBlock, repairAction, settleDisputedRepair, startAttempt, type ShipFailureStep } from '../core/effort.ts';
import { acceptFinding, blockClasses, classRepairText, classifyVerdict, decideStanding, findingIdentity, findingMarker, followupFindings, followupIssueBody, describeContested, describeDeadlock, disputeFinding, findingsOfBlock, findingsOfCandidate, nonAcceptanceRounds, parseVerdict, r3EvidenceId, r3InvocationId, r3Stem, previousDecisionFindings, recordFindings, recordReviewOutcome, heldFindings, liftRuledStop, stoppingDecision, repeatedFindings, rerunAllowed, reviewExhausted as reviewExhaustedOf, ruleFinding, reviewRequestKey, snapshotFindings, type BlockSelector, type ClassifiedVerdict, type FindingSnapshot, type LedgerDecision, type RecordFindingsInput, type RecordFindingsResult } from '../core/review-policy.ts';
import { classifyCiFailure, canRerun, recordRerunIntent, reconcileRerun, hasUnreconciledRerun, type RerunDecision } from '../core/ci-policy.ts';
import { makeStop } from '../core/stop.ts';
import { envValue } from '../core/env-name.ts';
import { amendedDigest, changedContractFields, contractDigests, invalidatedBy } from '../core/contract.ts';
import { admittedDecisions, continueAuthStop, continueCiStop, continueReviewStop, type ContinuationAct } from '../core/continuation.ts';
import { ActorIdentity, CardRun, type CardState, type FindingRuling, MAX_NO_VERDICT_RETRIES, MAX_R3_DECISIONS, MAX_SUBSTANTIVE_REVIEW_DECISIONS, MUTATION_OPERATORS, MutantReport, RECONCILE_GRACE_MS, RunStatus, ShippedFacts, addMs, type BlockedReceipt, type Card, type DisputeKind, type EffortEpisode, type EffortLevel, type FindingStage, type Goal, type JournalEvent, type Lease, type LoopDod, type OperationRecord, type OwedEvent, type PrInfo, PreReviewOutcome, type PreReviewRound, type ReviewFinding, type ReviewEffortLevel, type ReviewInvocation, type ReviewLedger, type ShipMode, type StopRecord, type Verdict } from '../core/types.ts';
import { selectReviewEffortFromDiff } from '../core/review-effort.ts';
import { pathAllowed } from '../core/path-match.ts';
import { LeaseStore, FencedError, resourceKeys, type ClaimResult } from '../coordination/lease.ts';
import { OPEN_OPERATION_STATUSES, OPEN_PAST_INTENT_STATUSES, OperationLedger } from '../coordination/reconcile.ts';
import { ReviewQueue } from '../coordination/review-queue.ts';
import { EvidenceStore } from '../audit/manifest.ts';
import { removeLeftover, retireWorktree, sameDirectory } from './worktree-reclaim.ts';
import { GitProbe, oneLine } from '../probes/git.ts';
import { GhProbe } from '../probes/gh.ts';
import { run, runSync, type Runner, type SyncRunner } from '../probes/exec.ts';
import { cardWorktreePath, codeSpan, decideWorktree, shellArg, worktreeStartCommands } from '../delivery/worktree.ts';
import { appendLesson, findLesson, formatLesson, hasLesson, lessonFromText, lessonsPath, matchedLessons, parseLessonLine, readLessons, reviewLessons, type LessonsContext } from '../artifacts/lessons.ts';
import { DryRunShipPath, ScaffoldShipPath, thrownText, type ShipPath, type ShipResult } from '../delivery/ship.ts';
import { GitHubShipPath } from '../delivery/github-ship.ts';
import { dodCall, mutantsMarkerPath, mutantsReportPath } from '../review/mutants.ts';
import { REPRO_REQUEST } from '../review/repro.ts';
import { COVERAGE_ANGLE, MUTANT_REPORT_MAX_BYTES, MUTANT_REPORT_MAX_MUTANTS, PRE_EXISTING_TAG, buildReviewPrompt, changedLineRanges, citedReasonsOf, collectCandidateDiff, materialiseVerdictSchema, policyHash, runReviewPanel, stripAdvisoryTags, type ChangedLines, type MutantEvidence, type PanelResult, type PriorFinding, type ReviewDelta } from '../review/pre-review.ts';
import { Journal, currentActor } from '../state/journal.ts';
import { GoalStore } from '../state/goal-store.ts';
import { StoreError, atomicWriteJson, atomicWriteText } from '../state/store.ts';
import { withCardStatus } from '../artifacts/card.ts';
import { requireAuthority } from '../core/authorization.ts';
import type { StatePaths, RepoIdentity } from '../state/paths.ts';
import type { FormalReviewConfig, ProjectConfig } from '../config.ts';
import { resolveWorktreeRoot } from '../config.ts';
import { preReviewFallbackSettings, type PreReviewer } from '../config.ts';

/** One formal reviewer's settings: the primary `formalReview`, its `fallback` or its `baseSync` reviewer. */
type FormalReviewer = Omit<FormalReviewConfig, 'fallback' | 'baseSync'>;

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

export type CardDirective =
  | { kind: 'prepare'; cardId: string; action: 'start' | 'attach'; worktree: string; skills?: string[]; lessons?: LessonsContext; narration: string }
  | { kind: 'build'; cardId: string; worktree: string; tdd: boolean; redReceipt?: string; dodCommand: string; effort: EffortLevel; attempt: number; skills?: string[]; narration: string }
  | { kind: 'ship'; cardId: string; base: string; mode: ShipMode; narration: string }
  | { kind: 'review-fix'; cardId: string; reasons: string[]; remainingDecisions: number; narration: string }
  | { kind: 'pre-review'; cardId: string; round: number; maxRounds: number; reviewer: string; narration: string }
  | { kind: 'review'; cardId: string; reviewer: string; decision: number; maxDecisions: number; narration: string }
  | { kind: 'wait'; cardId: string; on: string; pollSeconds: number; narration: string }
  | { kind: 'close'; cardId: string; missing: string[]; narration: string }
  | { kind: 'done'; cardId: string; narration: string }
  | { kind: 'stop'; cardId: string; stop: StopRecord; narration: string };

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

/** A formal result recovered from a reservation: it always names the pool request to settle. */
type RetainedFormalResult = FormalResult & { key: string };

/**
 * Whether the goal journal holds an owed event (card T0-JOURNAL-FAULT-EVENTS, R3): an attempt, R2 or R3 event by the key it
 * carries as `eventKey`, a merge result by an `OPERATION_RESULT` or `OPERATION_RECONCILED` that names its operation.
 */
function journalHolds(owed: OwedEvent, events: JournalEvent[]): boolean {
  if (owed.type !== 'OPERATION_RESULT') return events.some((e) => e.type === owed.type && e.data['eventKey'] === owed.key);
  return events.some((e) => (e.type === 'OPERATION_RESULT' || e.type === 'OPERATION_RECONCILED') && e.data['operationId'] === owed.data['operationId']);
}

/** A card lease that is unreleased, not past `expiresAt` and owned by a session or host other than the acting one. */
function foreignLive(lease: Lease, now: string): boolean {
  const me = currentActor();
  return !lease.released && Date.parse(lease.expiresAt) >= Date.parse(now) && !(lease.owner.session === me.session && lease.owner.host === me.host);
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

/**
 * The run saves and journal appends of a `card next` dispatch, each admitted under the card lease's lock until the dispatch
 * holds a live lease of its own (`own`, after its renewal or claim), which no other session can take while it is live.
 */
interface DispatchWriter {
  save: (run: CardRun) => CardRun;
  append: (event: Parameters<Journal['append']>[0]) => JournalEvent;
  own: () => void;
}

/** The journal's `decision` text for a result that did not commit; undefined for a committed one. */
function discardedDecision(status: CommitReviewStatus): string | undefined {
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

/** The ship path a project config selects; the `github` block carries the required checks, the verdict rule and the CI polling limits. */
export function shipPathFor(config: ProjectConfig, mainRoot: string, runner: SyncRunner): ShipPath {
  if (config.shipPath === 'scaffold') return new ScaffoldShipPath({ mainRoot, worktreeRoot: resolveWorktreeRoot(config, mainRoot), runner });
  if (config.shipPath === 'github') {
    const gh = config.github;
    return new GitHubShipPath({ mainRoot, worktreeRoot: resolveWorktreeRoot(config, mainRoot), repository: config.repository ?? '', runner, requiredChecks: gh.requiredChecks, requireVerdict: gh.requireVerdict, ciTimeoutMs: gh.ciTimeoutMs, ciPollMs: gh.ciPollMs, cardsDir: config.cardsDir });
  }
  return new DryRunShipPath();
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

/** The label of the follow-up issues (card T1-REVIEW-FOLLOWUP-ISSUE-2). */
const FOLLOWUP_LABEL = 'review-followup';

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

  /** The checkout a review reads: the card worktree when it exists, else the main checkout. */
  private reviewCheckout(run: CardRun): string {
    return run.worktree && existsSync(run.worktree) ? run.worktree : this.repo.mainRoot;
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
  private findingIdentities(checkout: string, candidateSha: string | undefined, reasons: string[]): Record<string, string> {
    const identities: Record<string, string> = {};
    if (!candidateSha) return identities;
    const files = new Map<string, string[] | undefined>();
    const readLines = (file: string, from: number, to: number): string[] | undefined => {
      if (!files.has(file)) {
        // A cited path comes from the reviewer: one the runner refuses (a NUL byte) or any other throw is an unread file, never an error of the decision.
        let lines: string[] | undefined;
        try {
          const shown = this.runner('git', ['--no-lazy-fetch', 'cat-file', 'blob', `${candidateSha}:${file}`], { cwd: checkout, timeoutMs: 30_000 });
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
   * The state of the mutant report of the candidate under review (cards T1-VERIFY-MUTANTS-PROMPT, T0-MUTANT-EVIDENCE-STATE), as
   * evidence for the formal prompt: the report never fails or gates a review. A path inside a checkout is chosen by the candidate,
   * so a report reached through a link, one past a size limit, one that cannot be read or parsed and one with more mutants than it
   * generated are unusable; `missing` is no entry at the path. The limits run before the schema, whose issues per element of an
   * array cost far more memory than the file: its two arrays are bounded.
   */
  private mutantEvidence(checkout: string, cardId: string, candidateSha: string): MutantEvidence {
    const file = mutantsReportPath(checkout, cardId);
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
  private pinDecided(outcome: string, cwd: string, sha: string | undefined): { candidatePinned?: boolean; pinError?: string } {
    if (!this.repo.isGit || !sha || !(outcome === 'pass' || outcome === 'block-defect' || outcome === 'block-advisory')) return {};
    try {
      this.git.pinCandidate(cwd, sha);
      return { candidatePinned: true };
    } catch (err) {
      return { candidatePinned: false, pinError: pinFailure(err) };
    }
  }

  /** The candidate a review is bound to: the pinned sha, verified against the checkout HEAD in a git repository. */
  private pinnedCandidate(run: CardRun, cwd: string): string {
    // Every review dispatch reads the candidate here, first and under the lock, so a dispatch racing a withdrawal refuses too.
    if (run.pendingRepair?.kind === 'withdrawn') throw new Error(`the candidate was withdrawn (${run.pendingRepair.detail}); repair it and record the attempt, then run \`aidlc card next ${run.cardId}\``);
    const pinned = run.candidate?.sha;
    if (this.repo.isGit) {
      const head = this.git.head(cwd);
      if (pinned && head !== pinned) throw new Error(`checkout ${cwd} is at ${head.slice(0, 12)}, not the pinned candidate ${pinned.slice(0, 12)}; check out the candidate before the review`);
      return pinned ?? head;
    }
    if (!pinned) throw new Error('no candidate recorded for this run; record the attempt with --candidate-sha first');
    return pinned;
  }

  private reviewPolicy(): string {
    const policyFile = path.join(this.repo.mainRoot, 'REVIEW.md');
    return existsSync(policyFile)
      ? readFileSync(policyFile, 'utf8')
      : 'Must-block: out of scope, hard boundaries, frozen contracts, license, non-original code, missing or fake tests. Two axes, spec and standards. Output the JSON verdict as the last line.';
  }

  /**
   * R2 eligibility for R3, shared by the gate and the command: the candidate holds a pre-review pass
   * (from any cycle: a pass stays valid for the candidate it reviewed), or the current cycle's rounds
   * are exhausted and the policy hands the residual findings on.
   */
  private preReviewEligibility(run: CardRun, candidateDigest: string): { eligible: boolean; reason: string; exhausted?: boolean } {
    const cfg = this.config.preReview;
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

  /**
   * The residual hand-off of exhausted pre-review rounds to R3 (`onExhausted: ship`), journaled once per
   * cycle and candidate whether the gate or the R3 command reaches it first; the deadlock is named there.
   */
  private recordResidualHandoff(goal: Goal, card: Card, run: CardRun, cycle: number, candidateDigest: string): CardRun {
    if (run.preReview.handoffs.some((h) => h.cycle === cycle && h.candidateDigest === candidateDigest)) return run;
    // The marker is persisted under the lock first; the event is journaled only for the write that inserted it.
    let inserted = false;
    const next = this.updateRun(goal.id, card.id, (persisted) => {
      const current = persisted ?? run;
      if (current.preReview.handoffs.some((h) => h.cycle === cycle && h.candidateDigest === candidateDigest)) return current;
      inserted = true;
      return { ...current, preReview: { ...current.preReview, handoffs: [...current.preReview.handoffs, { cycle, candidateDigest, at: this.clock() }] } };
    });
    if (inserted) {
      const blocks = next.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome === 'block');
      const residual = blocks[blocks.length - 1]?.reasons ?? [];
      const residualFindings = next.findings.filter((f) => f.stage === 'pre' && !f.resolvedAt).map((f) => f.id);
      const deadlock = describeDeadlock(next.findings);
      this.journal(goal.id).append({ type: 'PRE_REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { cycle, exhausted: true, action: 'ship', residual, residualFindings, findings: [], reraised: [], resolved: [], deadlock: deadlock || undefined, policyHash: blocks[blocks.length - 1]?.policyHash } });
    }
    return next;
  }

  /**
   * A review reads the committed candidate: the recorded candidate and the review checkout as it is now (a file
   * edited or added after the attempt was recorded leaves HEAD unchanged) must both be clean.
   */
  private refuseDirtyCandidate(run: CardRun, cwd: string): void {
    if (run.candidate?.dirty || run.candidate?.untracked.length) throw new Error(`the candidate has uncommitted or untracked inputs (${run.candidate.untracked.join(', ') || 'dirty worktree'}); commit them, record the attempt, then review`);
    if (!this.repo.isGit) return;
    const status = this.git.status(cwd);
    if (status.dirty) throw new Error(`the review checkout ${cwd} has uncommitted or untracked changes (${status.entries.slice(0, 5).join(', ')}${status.entries.length > 5 ? ', ...' : ''}); commit them, record the attempt, then review`);
  }

  /** The run's unresolved findings as the prompt renders them: open ones to verify, disputed ones with the author's note. */
  private priorFindingsFor(run: CardRun, keep: string[] = []): PriorFinding[] {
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

  /** The class list a formal repair narration appends (card T1-REVIEW-CLASS-SWEEP): the classes of the block's open findings on the run's candidate. */
  private classRepairNote(run: CardRun): string {
    return run.candidate?.sha ? classRepairText(blockClasses(findingsOfBlock(run.findings, { stage: 'formal', candidateSha: run.candidate.sha }))) : '';
  }

  /** The findings as a reviewer receives them at dispatch: disposition and dispute count of every unresolved finding. */
  private findingsSnapshot(run: CardRun): Record<string, FindingSnapshot> {
    return snapshotFindings(run.findings);
  }

  /**
   * The committed sha the stage last decided on (a pass or a block, whichever reviewer recorded it); undefined before the stage's
   * first decision, and undefined when that decision was requested no later than an amendment that invalidated review (card
   * T0-AMEND-DELTA), so the next decision is judged as a first one: no delta, no finding marked outside it.
   */
  private lastReviewedSha(run: CardRun, stage: FindingStage): string | undefined {
    const decisions: Array<{ outcome: string; candidateSha?: string; requestedAt: string }> = stage === 'pre' ? run.preReview.rounds : run.review.invocations;
    const last = [...decisions].reverse().find((d) => (d.outcome === 'pass' || d.outcome === 'block') && d.candidateSha);
    if (!last || run.amendments.some((a) => a.invalidated.includes('review') && last.requestedAt <= a.at)) return undefined;
    return last.candidateSha;
  }

  /**
   * The delta since the candidate the stage last reviewed (R9): the same commit gives an empty delta, another commit its committed diff
   * under the candidate diff's cap. In a git repository only a merge count of exactly 0 for the interval permits it (card
   * T0-DELTA-NO-MERGE): a merge, or a probe that fails, times out or prints no count, omits it with the reason.
   */
  private collectDelta(cwd: string, sinceSha: string, candidateSha: string, maxBytes: number, cap: string): ReviewDelta {
    if (sinceSha === candidateSha) return { sinceSha, changedPaths: [], diff: '' };
    if (this.repo.isGit) {
      // Bounded as the collector's reads (60 s, tree cleanup).
      const probe = this.runner('git', ['rev-list', '--min-parents=2', '--count', `${sinceSha}..${candidateSha}`], { cwd, timeoutMs: 60_000, killTree: true });
      const count = probe.stdout.trim();
      const omitted = probe.timedOut ? 'the merge probe timed out' : probe.exitCode !== 0 ? `the merge probe failed (exit ${probe.exitCode})` : count === '0' ? undefined : /^[1-9]\d*$/.test(count) ? `the interval holds ${count} merge commit(s), so it carries changes of other branches` : 'the merge probe printed no count';
      if (omitted) return { sinceSha, omitted };
    }
    const { changedPaths, diff } = collectCandidateDiff(this.runner, cwd, sinceSha, maxBytes, this.repo.isGit ? candidateSha : 'HEAD', cap);
    return { sinceSha, changedPaths, diff };
  }

  /** The advisory notes of the latest decided pre-review round on the candidate, handed to the formal review (R10). */
  private advisoryNotesFor(run: CardRun, candidateSha: string, candidateDigest: string): string[] {
    return [...run.preReview.rounds].reverse().find((r) => (r.outcome === 'pass' || r.outcome === 'block') && ((r.candidateSha ?? r.candidateDigest) === candidateSha || r.candidateDigest === candidateDigest))?.advisory ?? [];
  }

  /** The DoD receipt a block clears, kept for the candidate it was bound to. */
  private keepReceipt(run: CardRun, block: Omit<BlockedReceipt, 'dodReceipt' | 'candidateDigest'>): BlockedReceipt | undefined {
    if (!run.dodReceipt || !run.candidate?.digest) return run.blockedReceipt;
    return { dodReceipt: run.dodReceipt, candidateDigest: run.candidate.digest, ...block };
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
      return this.config.formalReview.command.length && sha && this.blockAnswered(run, { stage: 'formal', candidateSha: sha }).answered ? kept.dodReceipt : undefined;
    }
    if (kept.round !== undefined && this.blockAnswered(run, { stage: 'pre', cycle: kept.cycle, round: kept.round }).answered) return kept.dodReceipt;
    const cfg = this.config.preReview;
    const blocks = run.preReview.rounds.filter((r) => r.cycle === run.review.substantiveBlocks && r.outcome === 'block').length;
    return cfg.command.length && blocks >= cfg.rounds ? kept.dodReceipt : undefined;
  }

  /**
   * Same-candidate rule: a block is answered when every finding it raised or re-raised is disputed, so a
   * new round or decision on the unchanged candidate receives new information. A block that recorded no
   * finding is never answered: the candidate must change.
   */
  private blockAnswered(run: CardRun, block: BlockSelector): { answered: boolean; open: string[] } {
    if (!findingsOfBlock(run.findings, block).length) return { answered: false, open: [] };
    const { allowed, open } = rerunAllowed(run.findings, block);
    return { answered: allowed, open };
  }

  /** Whether a recorded block invocation stops the ship: its own record, else (records written before the field) the run's last verdict. */
  private invocationBlocking(run: CardRun, card: Card, invocation: { mergeBlocking?: boolean } | undefined): boolean {
    if (!invocation) return false;
    if (invocation.mergeBlocking !== undefined) return invocation.mergeBlocking;
    return run.review.lastVerdict ? classifyVerdict(run.review.lastVerdict, { candidateSha: run.candidate?.sha, tier: card.tier, gateRequired: this.config.gateRequired }).mergeBlocking : true;
  }

  /** The refusal text for a round or decision on a blocked, unchanged candidate. */
  private sameCandidateRefusal(card: Card, candidateSha: string, blockedBy: string, open: string[]): string {
    const ids = open.length ? open.join(', ') : 'none recorded';
    return `candidate ${candidateSha.slice(0, 12)} was blocked by ${blockedBy} and is unchanged; open finding(s): ${ids}. Repair it and record the attempt with the new candidate sha, or dispute each finding with \`aidlc review dispute ${card.id} <id> --note "<why it does not hold>"\`; the round runs on the unchanged candidate only when every finding of the block is disputed`;
  }

  /** A stop detail with the deadlocked or contested findings named after it. */
  private withContest(detail: string, findings: ReviewFinding[]): string {
    const named = describeDeadlock(findings) || describeContested(findings);
    return named ? `${detail}; ${named}` : detail;
  }

  /**
   * The `nextAction` of a stop for review (card T1-REVIEW-RULE-GOAL-2, R5): `base`, and after it the ruling guidance exactly
   * when `review` holds a block decision recorded with `stopReview` that no ruling has lifted, the stop `aidlc review rule`
   * acts on. Every site that builds or materializes a stop for review takes its `nextAction` from here.
   */
  private reviewNextAction(cardId: string, review: ReviewLedger, base: string): string {
    if (stoppingDecision(review)?.outcome !== 'block') return base;
    return `${base}. The ruling on each finding is the owner's: only on the owner's instruction in the session, record it with \`aidlc review rule ${cardId} <finding> --reject|--defer --by <who> --reason "<text>"\` (--reject: the finding does not hold; --defer: it holds and is left to follow-up work); a finding left unruled keeps the stop`;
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
    const flight = this.inFlight(run, 'formal');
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
   * The contract gate (card T0-CONTRACT-GATE-2 R1): the contract fields, in the order of `CONTRACT_FIELDS`, in which `card`
   * differs from the contract `run` recorded, when the run holds a `contract`, no `mergeVerified` and is not DONE; empty on
   * every other record. It reads the card and that one record and nothing else (no operation, no review in flight, no
   * pending repair), so it does not depend on whether `amendmentRefusal` would admit the owner's amendment.
   */
  private contractChanged(card: Card, run: CardRun): string[] {
    return !run.contract || run.mergeVerified || run.state === 'DONE' ? [] : changedContractFields(run.contract, card);
  }

  /**
   * The gate on the record locked where `preReview` reserves its round or `formalReview` its decision (card T0-CONTRACT-GATE-2
   * R5): the call holds the card it read, so a change found here is an amendment another caller recorded during the call.
   */
  private refuseAmendedContract(card: Card, locked: CardRun): void {
    const changed = this.contractChanged(card, locked);
    if (changed.length) throw new Error(`the contract of card ${card.id} was amended after this command read the run (${changed.join(', ')}); run the command again`);
  }

  /** The refusal of `next`, `recordAttempt`, `preReview` and `formalReview` while the gate applies (card T0-CONTRACT-GATE-2 R6). */
  private contractGate(card: Card, run: CardRun): string | undefined {
    const changed = this.contractChanged(card, run);
    if (!changed.length) return undefined;
    return `card ${card.id} differs from the contract its run recorded in ${changed.join(', ')}: nothing is recorded, reviewed, shipped or built on it until the owner's amendment is recorded with \`aidlc card amend ${card.id} --by <who> --reason <text>\` or the card text is restored to the recorded contract, which is the way on where the amendment is refused`;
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

  /** Renew the card lease when this session owns it at the run's generation (a review can outlast the TTL). */
  private renewOwnLease(cardId: string, run: CardRun, now: string): void {
    const key = resourceKeys.card(this.repo.key, cardId);
    const lease = this.leases.read(key);
    const me = currentActor();
    if (lease && !lease.released && lease.owner.session === me.session && lease.owner.host === me.host && run.ownerGeneration === lease.generation) this.leases.claim(key, { operation: lease.operation, now });
  }

  /**
   * Drop a pending formal-review reservation from the persisted run (the dispatch failed before a decision). Only an entry
   * still pending on the locked record is removed: a decision another window recovered under this invocation meanwhile
   * stays with its counters.
   */
  private releaseReservation(goal: Goal, card: Card, invocationId: string): void {
    if (!this.store.getCardRun(goal.id, card.id)) return;
    this.updateRun(goal.id, card.id, (current) => ({ ...current!, review: { ...current!.review, invocations: current!.review.invocations.filter((i) => !(i.invocationId === invocationId && i.outcome === 'pending')) } }));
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
    const key = randomUUID();
    return { key, type, generation: goal.generation, data: type === 'OPERATION_RESULT' ? data : { ...data, eventKey: key } };
  }

  /** R1: the owed entries of `run` the goal journal does not hold, then `fresh`. */
  private owedWith(goalId: string, run: CardRun, ...fresh: OwedEvent[]): OwedEvent[] {
    const pending = run.journalOwed ?? [];
    const events = pending.length ? this.journal(goalId).readAll() : [];
    return [...pending.filter((o) => !journalHolds(o, events)), ...fresh];
  }

  /** An owed event still to append: the journal does not hold it, and a merge result's operation shows its status (R5). */
  private owedDue(owed: OwedEvent, events: JournalEvent[]): boolean {
    return !journalHolds(owed, events) && (owed.type !== 'OPERATION_RESULT' || this.ops.get(String(owed.data['operationId']))?.status === owed.data['status']);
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
    if (!(read.journalOwed ?? []).some((o) => !held(o) && this.owedDue(o, seen))) return;
    this.updateRun(goal.id, card.id, (current) => {
      const events = journal.readAll();
      for (const owed of current?.journalOwed ?? []) {
        if (held(owed) || !this.owedDue(owed, events)) continue;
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
    const gate = read?.gated && !dry ? this.contractGate(card, run) : undefined;
    if (gate && ['BUILD', 'REVIEW_FIX', 'SHIP'].includes(this.assess(goal, card, run, now, undefined, { lease, dry: true, record: run, facts }).decision.state)) throw new Error(gate);
    // A merged card stopped for ownership is reconciled once the blocking lease is gone (released, expired or ours):
    // the replacement session may then reclaim the card in CLOSE instead of reading the old stop forever.
    if (run.stop?.reason === 'ownership' && run.mergeVerified && (!lease || lease.released || Date.parse(lease.expiresAt) < Date.parse(now) || (lease.owner.session === me.session && lease.owner.host === me.host))) {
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
    if (lease && !lease.released && lease.owner.session === me.session && lease.owner.host === me.host && run.ownerGeneration === lease.generation) {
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
      const disputed = kept?.stage === 'formal' || (kept?.round !== undefined && this.blockAnswered(run, { stage: 'pre', cycle: kept.cycle, round: kept.round }).answered);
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
        const answered = this.config.formalReview.command.length > 0 && run.candidate?.sha ? this.blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }).answered : false;
        return this.invocationBlocking(run, card, lastBlock) && !answered;
      })(),
      reviewExhausted,
      reviewStop: recordedStop ? this.withContest(recordedStop, run.findings) : undefined,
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
    const decision: CardDecision = ciStop ? { state: 'STOP', reason: ciStop.detail, stop: ciStop, admitMutations: false } : selected.reason === 'review allowance exhausted' && selected.stop ? { ...selected, stop: { ...selected.stop, nextAction: this.reviewNextAction(card.id, run.review, selected.stop.nextAction) } } : selected;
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
        if (held && foreignLive(held, now)) throw new ForeignLeaseError(held);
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
    if (lease && foreignLive(lease, now)) return this.foreignDispatch(goal, card, run, lease, now);
    // R4: an owed event a lost append left is journaled before anything else (card T0-JOURNAL-FAULT-EVENTS), under the card
    // lease's lock like every other dispatch write, so a lease another session holds or takes meanwhile refuses it (card
    // T0-CARD-STATE-OWED R4).
    this.deliverOwed(goal, card, run, { keys: [], append: write.append });
    if (checkpointMissing(run)) return checkpointWait(run);
    // A dispatch whose assessment selects PREPARE on a lease this session does not hold claims the lease before any
    // assessment write, so a lease another session takes after the read leaves the run and the journal as they were.
    const me = currentActor();
    let claimed: ClaimResult | undefined;
    if (!(lease && !lease.released && lease.owner.session === me.session && lease.owner.host === me.host)) {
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
    const branch = decision.ciWait !== undefined ? { selected: 'SHIP' as const, reason: 'dispatch/resume the existing ship path with preserved base and mode' } : { selected: decision.state, reason: decision.reason };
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
        const open = run.candidate?.sha ? this.blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }).open : [];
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
            narration: `Review block to repair: ${quotedList(reasons) || 'see verdict'}. Fix the introduced defects within scope or revert the defective change; do not defer a required fix as a nit.${attemptNote} ${PR_SUMMARY_ASK} ${ACCEPTANCE_TABLE} Rerun the DoD and record \`aidlc card attempt ${card.id} --outcome success --candidate-sha <new sha> --dod-receipt ...\`; the repaired candidate ships with ${Math.max(0, this.formalAllowance(run, card) - run.review.substantiveDecisions)} substantive decision(s) left.${disputeHint} ${REPAIR_CHECK}${this.classRepairNote(run)} ${REPRO_REQUEST}`,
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
        return this.close(goal, card, next, write.save);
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
    const events = (type: 'NOTE' | 'LEASE_ACQUIRED', generation: number) => this.store.listGoals().filter((g) => g.id === goal.id || this.store.getCardRun(g.id, card.id)).flatMap((g) => Journal.forGoal(this.paths.journal, g.id).readAll().filter((e) => e.type === type && e.data['resource'] === key && e.data['leaseGeneration'] === generation));
    const stored = this.store.getCardRun(goal.id, card.id) ?? caller;
    let completed = false;
    let previous: { owner: ActorIdentity; generation: number } | undefined;
    const lease = this.leases.update(key, (existing) => {
      if (!existing) throw new Error(`card ${card.id} has no lease record; run ${scoped('next')} to claim it`);
      if (existing.released) throw new Error(`the lease of card ${card.id} is released (generation ${existing.generation}); run ${scoped('next')} to claim it`);
      completed = existing.owner.session === me.session && existing.owner.host === me.host;
      if (completed && stored.ownerGeneration === existing.generation) throw owns(existing.generation);
      const next = completed ? existing : this.leases.successor(key, existing, { operation: `card:${card.id}`, now });
      const unresolved = this.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
      if (unresolved.length) throw new Error(`takeover refused: old owner effects not reconciled (${unresolved.join(',')}); reconcile with \`aidlc ops reconcile\` first`);
      if (completed) {
        // The previous owner comes from the intent journaled before the lease write, when that write is the acquisition this
        // session holds: the intent names the acquiring session and the acquisition time the lease carries.
        const intent = events('NOTE', existing.generation).reverse().find((e) => {
          const acquirer = e.data['acquirer'] as { session?: unknown; host?: unknown } | undefined;
          return e.data['kind'] === 'card-takeover-intent' && acquirer?.session === me.session && acquirer?.host === me.host && e.data['acquiredAt'] === existing.acquiredAt;
        });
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
      if (!held || held.released || held.generation !== lease.generation || held.owner.session !== me.session || held.owner.host !== me.host) {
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
    const profile = goal.roleProfiles.find((p) => p.role === 'implementer');
    const ladder = profile?.supportedEfforts ?? ['low', 'medium', 'high'];
    let episode = run.effort ?? createEpisode(card.id, 'implementer', effortOverride ?? (ladder.includes('medium') ? 'medium' : ladder[0]!), ladder);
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
    const mutantMarker = mutantsMarkerPath(this.reviewCheckout(run), card.id);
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
    const gate = this.contractGate(card, run);
    if (gate) throw new Error(gate);
    // A success that lost checks contradicts itself: lost checks are a failed check, recorded as one.
    if (input.outcome === 'success' && input.checksLost?.length) throw new Error(`a successful attempt cannot report lost checks (${input.checksLost.join(', ')}); record the attempt as fail with the cause`);
    // A success on a tdd card binds the candidate and ends the episode; without a RED receipt the card could never ship, so
    // it is refused before anything is recorded and the caller records it again with the receipt.
    if (input.outcome === 'success' && card.tdd && !run.redReceipt && !input.redReceipt) throw new Error(`a successful attempt on tdd card ${card.id} needs a RED receipt: none is recorded on the run and the attempt carries none; record it again with --red-receipt "<sha>:<test>"`);
    const ladder = goal.roleProfiles.find((p) => p.role === 'implementer')?.supportedEfforts ?? ['low', 'medium', 'high'];
    let episode = run.effort ?? createEpisode(card.id, 'implementer', ladder.includes('medium') ? 'medium' : ladder[0]!, ladder);
    const owed: OwedEvent[] = [];
    if (!episode.attempts.some((a) => a.outcome === 'running')) {
      // The agent skipped `card next`: open the attempt under the same bounded rules before finishing it.
      const action = nextEffortAction(episode, { harderProblem: true, limitsPermit: checkAdmission(run.deadline, now).phase === 'open' });
      if (action.action !== 'attempt') throw new Error(action.action === 'stop' ? `no attempt may start: ${action.reason}: ${action.detail}` : `episode already succeeded; ship the candidate instead, or, while no R3 decision has decided it, withdraw it first with \`aidlc card withdraw ${card.id} --cause "<finding>"\``);
      episode = startAttempt(episode, action.effort, now);
      owed.push(this.owe(goal, 'ATTEMPT_STARTED', { n: action.n, effort: action.effort, escalated: action.escalated, implicit: true, startedAt: now }));
    }
    const finishedN = episode.attempts.find((a) => a.outcome === 'running')?.n;
    episode = finishAttempt(episode, { finishedAt: now, outcome: input.outcome, cause: input.cause, notCountedReason: input.notCountedReason, progress: input.progress, evidence: input.evidence, checksGained: input.checksGained, checksLost: input.checksLost });
    owed.push(this.owe(goal, 'ATTEMPT_FINISHED', { outcome: input.outcome, cause: input.cause, progress: input.progress, evidence: input.evidence }));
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
      // Every refusal has passed: the loop runs the DoD once and records what it gave on the attempt; nothing reads the
      // record, and it rides on the one save below (card T1-DOD-RECORD).
      const loopDod = this.loopDod(card, run.worktree, probed);
      episode = { ...episode, attempts: episode.attempts.map((a) => (a.n === finishedN ? { ...a, loopDod } : a)) };
    }
    // A failed check, or lost checks, leave no DoD evidence: neither the active receipt nor the one a block retained.
    const checksHold = input.outcome === 'not-counted' && !input.checksLost?.length;
    // The finished attempt and its owed events land in one write; the events are appended after it (card T0-JOURNAL-FAULT-EVENTS).
    const saved = this.save({ ...run, effort: episode, dodReceipt: input.outcome === 'success' ? input.dodReceipt : checksHold ? run.dodReceipt : undefined, redReceipt: input.redReceipt ?? run.redReceipt, candidate, pendingRepair: clearsPendingRepair(run.pendingRepair, input) ? undefined : run.pendingRepair, blockedReceipt: checksHold ? run.blockedReceipt : undefined, journalOwed: this.owedWith(goal.id, run, ...owed) });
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
    const flight = this.inFlight(run, 'pre') ?? this.inFlight(run, 'formal');
    if (flight) return `${flight}; withdraw after its verdict lands`;
    // The latest R3 decision on the candidate refuses unless it is an advisory block (card T0-ADVISORY-WITHDRAW, issue 449): the
    // advisory finding may be an introduced defect, and its fix goes back through the DoD and its own R3 decision. A ruled pass is
    // the standing decision and refuses whatever invocation follows it.
    const decided = [...run.review.invocations].reverse().find((i) => i.candidateDigest === candidate.digest && (i.outcome === 'pass' || i.outcome === 'block'));
    if (this.ruledPass(run) || (decided && !(decided.outcome === 'block' && !this.invocationBlocking(run, card, decided)))) return `R3 decided candidate ${candidate.sha.slice(0, 12)}, so it cannot be withdrawn; ship it, repair a block, or take the defect to a follow-up card`;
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
    if (!this.repo.isGit || sha === undefined || this.ruledPass(run)) return undefined;
    const decided = [...run.review.invocations].reverse().find((i) => i.candidateDigest === run.candidate?.digest && (i.outcome === 'pass' || i.outcome === 'block'));
    if (decided?.outcome !== 'block' || this.invocationBlocking(run, card, decided)) return undefined;
    let head: string;
    try {
      head = this.git.head(this.reviewCheckout(run));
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
      // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
      this.storedReason('ci-rerun');
      const next = this.save({ ...run, state: 'WAIT' });
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'ci-rerun', pollSeconds: 90, narration: 'A CI rerun is persisted but not reconciled; look it up (aidlc card ci-reconcile) before shipping again.' } };
    }
    // R2: a fresh pre-review pass for this candidate is required before any ship is issued. The gate may have
    // written the run (a dropped abandoned round, a recorded hand-off): the ship continues from that record.
    const gate = this.preReviewGate(goal, card, run);
    if (gate.directive) return { run: gate.run, directive: gate.directive };
    run = gate.run;
    // The gate may have reloaded the run from the locked record (a dropped round, a recorded hand-off): a stop or a
    // lost candidate recorded meanwhile is honoured here, before any further write or external effect.
    const reloaded = this.revalidateReloaded(card, run, true);
    if (reloaded) return { run, directive: reloaded };
    // R3 as a command: a fresh formal pass for this candidate before any ship is issued.
    const formal = this.formalReviewGate(goal, card, run);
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
      // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
      this.storedReason(`operation:${duplicate!.id}`);
      const next = this.save({ ...run, state: 'WAIT' });
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: `operation:${duplicate!.id}`, pollSeconds: 60, narration: `A ship for this candidate is already ${duplicate!.status} (${duplicate!.id}); reconcile it instead of launching a second one.` } };
    }
    const opId = op.id;
    if (recorded || !this.journal(goal.id).readAll().some((e) => e.type === 'OPERATION_INTENT' && e.data['operationId'] === opId)) {
      this.journal(goal.id).append({ type: 'OPERATION_INTENT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId: op.id, kind: 'merge', candidateDigest } });
    }
    // Shared review admission (MS3): one request per candidate/base/policy/reviewer. A resume makes no review request (R4).
    const key = resume !== undefined ? undefined : reviewRequestKey({ repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: this.config.reviewer });
    if (key !== undefined) {
    let enq = this.queue.enqueue({ pool: goal.reviewPool, repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: this.config.reviewer, requester: `${goal.id}:${card.id}`, deadline: run.deadline, now });
    if (enq.status === 'completed') {
      // Same candidate shipped again (no-verdict retry or CI rerun): the request is requeued in order; the
      // ledger's allowances (one no-verdict retry, one rerun) decide whether it may run at all.
      enq = { status: 'enqueued', request: this.queue.requeue(key, now) };
    }
    this.journal(goal.id).append({ type: 'REVIEW_REQUESTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, status: enq.status } });
    if (enq.status === 'joined' && enq.request.state === 'running') {
      if (recorded) this.ops.markResult(op.id, 'cancelled', { error: 'joined running review request' }, now);
      // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
      this.storedReason(`review:${key}`);
      const next = this.save({ ...run, state: 'WAIT' });
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: `review:${key}`, pollSeconds: 60, narration: 'A matching review is already running in the shared pool; join it instead of launching another.' } };
    }
    const admit = this.admitReview(goal, card, key, now);
    // `admitReview` asks with its key, so an admission is always this request's own.
    if (admit.status !== 'admitted') {
      if (recorded) this.ops.markResult(op.id, 'cancelled', { error: `review not admitted: ${admit.status}` }, now);
      // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
      this.storedReason(`review-pool:${goal.reviewPool}:${admit.status}`);
      const next = this.save({ ...run, state: 'WAIT' });
      const until = admit.status === 'reset-pending' ? ` until ${admit.resetAt}` : admit.status === 'behind' ? ` the request of ${admit.ahead.requesters.join(', ')}` : '';
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: `review-pool:${goal.reviewPool}:${admit.status}`, pollSeconds: 120, narration: `Review pool ${goal.reviewPool} is ${admit.status}${until}; waiting holds no active slot. Continue independent work within limits.` } };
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
    const since = this.lastReviewedSha(run, 'formal');
    const sha = run.candidate?.sha;
    const deltaPaths = since === undefined ? undefined : since === sha ? [] : this.repo.isGit && sha ? this.collectDelta(this.reviewCheckout(run), since, sha, this.config.formalReview.maxDiffBytes, 'formalReview.maxDiffBytes').changedPaths : undefined;
    return { policyHash: policyHash(this.reviewPolicy()), deltaPaths };
  }

  /** Why the record re-read before the ship dispatch is not the one the gate admitted; undefined when it still is. */
  private shipDrift(card: Card, armed: CardRun, issued: CardRun): string | undefined {
    // An adoption committed after this ship read the run (card T0-ADOPT-EXTERNAL-MERGE-3 R10): the merge is done, nothing ships.
    if (armed.mergeVerified) return 'the merge of the card was verified meanwhile (adopt-merge)';
    if (armed.stop || armed.state === 'STOP') return `the card run was stopped (${armed.stop?.reason ?? 'STOP'})`;
    // The contract gate on the record re-read under the lock (card T0-CONTRACT-GATE-2 R5): the ship holds the card it read,
    // so a change found here is an amendment another caller recorded after the dispatch read the run.
    const amended = this.contractChanged(card, armed);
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
    const eligibility = this.preReviewEligibility(armed, digest);
    if (!eligibility.eligible) return `the candidate lost its pre-review eligibility (${eligibility.reason})`;
    const formal = this.config.formalReview;
    if (formal.command.length) {
      const last = this.ruledPass(armed) ?? this.lastFormalInvocation(armed.review.invocations, digest);
      const admitted = last?.outcome === 'pass' || (last?.outcome === 'block' && !this.invocationBlocking(armed, card, last));
      if (!admitted) return `the candidate lost its formal review admission (${last?.outcome ?? 'no decision'} recorded meanwhile)`;
    }
    return undefined;
  }

  /**
   * A run reloaded from the locked record inside SHIP is not the caller's snapshot any more: a stop recorded meanwhile
   * ends the call as it stands, and a candidate no longer ready (a receipt cleared by a failed check meanwhile) sends
   * the caller back to `card next`, which re-derives the state from the record.
   */
  private revalidateReloaded(card: Card, run: CardRun, evidence: boolean): CardDirective | undefined {
    if (run.stop || run.state === 'STOP') {
      const stop = run.stop ?? makeStop('card', 'the card run was stopped while the ship gate ran', 'inspect the card run record', { at: this.clock(), global: false });
      return { kind: 'stop', cardId: card.id, stop, narration: stop.detail };
    }
    if (evidence && (!run.dodReceipt || (card.tdd && !run.redReceipt) || run.candidate?.dirty)) {
      return { kind: 'wait', cardId: card.id, on: 'evidence-changed', pollSeconds: 0, narration: `The card run changed while the ship gate ran (the candidate is no longer ready); run \`aidlc card next ${card.id}\` again.` };
    }
    return undefined;
  }

  /**
   * Pre-review gate inside SHIP (R2). Rounds are counted per R3 cycle (substantive R3 blocks so
   * far), so an R3 block restarts the cycle. A pass on the current candidate opens the ship; a block
   * was already handed back to BUILD by `preReview`; blocks beyond `rounds` apply `onExhausted`.
   */
  private preReviewGate(goal: Goal, card: Card, run: CardRun): { run: CardRun; directive?: CardDirective } {
    const cfg = this.config.preReview;
    if (!cfg.command.length) return { run };
    const now = this.clock();
    const cycle = run.review.substantiveBlocks; // an R3 block restarts the pre-review cycle; an R3 pass does not
    const digest = run.candidate?.digest;
    // A round in flight parks the card; one abandoned past the reviewer timeout and the reconciliation grace is dropped.
    const pending = run.preReview.rounds.find((r) => r.outcome === 'pending');
    if (pending) {
      // A round whose dispatch failed before any receipt (its retained failure marker, no log) never ran: it expires at once.
      const reviewDir = path.join(this.reviewCheckout(run), '.review');
      const failedBeforeDispatch = (r: PreReviewRound) => r.reservationId !== undefined && existsSync(path.join(reviewDir, `${r.reservationId}.failed.json`)) && !existsSync(path.join(reviewDir, `${r.reservationId}.log`)) && !existsSync(path.join(reviewDir, `${r.reservationId}.json`));
      // A round runs under the timeout its reservation recorded, whatever the configuration says now; a round with none
      // recorded (dispatched without a fallback configured) under the primary's (card T0-R2-FALLBACK-3). A round whose angles
      // may rerun on the fallback runs under both timeouts (card T1-EFF-R2-ANGLE-FALLBACK).
      const timeoutOf = (r: PreReviewRound) => (r.timeoutMs ?? cfg.timeoutMs) + (r.fallbackTimeoutMs ?? 0);
      const expiry = (r: PreReviewRound) => (failedBeforeDispatch(r) ? Date.parse(r.requestedAt) : Date.parse(r.requestedAt) + timeoutOf(r) + RECONCILE_GRACE_MS);
      if (Date.parse(now) < expiry(pending)) {
        // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
        this.storedReason(`pre-review:${pending.reservationId ?? pending.requestedAt}`);
        const next = this.save({ ...run, state: 'WAIT' });
        return { run: next, directive: { kind: 'wait', cardId: card.id, on: `pre-review:${pending.reservationId ?? pending.requestedAt}`, pollSeconds: 60, narration: `A pre-review round of this candidate is in flight (requested ${pending.requestedAt}); wait for it instead of dispatching another. A round is dropped ${Math.round((timeoutOf(pending) + RECONCILE_GRACE_MS) / 60_000)} minutes after its dispatch when nothing came back.` } };
      }
      // Abandonment is decided on the locked record: only a round still pending and still expired there is dropped, and
      // only that drop is journaled; a round decided meanwhile stays and drives the gate from here on.
      let cancelled: PreReviewRound | undefined;
      run = this.updateRun(goal.id, card.id, (current) => {
        const latest = current ?? run;
        const still = latest.preReview.rounds.find((r) => r.outcome === 'pending' && r.reservationId === pending.reservationId && r.requestedAt === pending.requestedAt);
        if (!still || Date.parse(now) < expiry(still)) return latest;
        cancelled = still;
        return { ...latest, preReview: { ...latest.preReview, rounds: latest.preReview.rounds.filter((r) => r !== still) } };
      });
      if (cancelled) this.journal(goal.id).append({ type: 'PRE_REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { cycle: cancelled.cycle, round: cancelled.round, reviewer: cancelled.reviewer, candidateDigest: digest, outcome: 'no-verdict', decision: 'abandoned: no result within the timeout and the grace', reservationId: cancelled.reservationId, findings: [], reraised: [], resolved: [], policyHash: cancelled.policyHash } });
      // The gate's own logic handles the reloaded evidence (a decided round, a cleared receipt); only a stop ends it here.
      const reloaded = this.revalidateReloaded(card, run, false);
      if (reloaded) return { run, directive: reloaded };
      // The reloaded record may hold another candidate or another cycle: the gate reads them from it, never from the caller's copy.
      if (run.candidate?.digest !== digest || run.review.substantiveBlocks !== cycle) {
        return { run, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The card run changed while the ship gate ran (${run.candidate?.digest !== digest ? 'the candidate' : 'the review cycle'} moved on); run \`aidlc card next ${card.id}\` again.` } };
      }
    }
    // A ruled candidate takes no pre-review round: the stopping R3 block opened a cycle that holds none, and a candidate handed
    // to R3 by exhausted rounds holds no pass. The in-flight check above stays; the formal gate admits the ship (card T1-REVIEW-RULE-SHIP).
    if (this.ruledPass(run)) return { run };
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
        const handed = this.recordResidualHandoff(goal, card, run, cycle, digest ?? 'unknown');
        const reloaded = this.revalidateReloaded(card, handed, true);
        if (reloaded) return { run: handed, directive: reloaded };
        if (handed.candidate?.digest !== digest || handed.review.substantiveBlocks !== cycle) {
          return { run: handed, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The card run changed while the ship gate ran (${handed.candidate?.digest !== digest ? 'the candidate' : 'the review cycle'} moved on); run \`aidlc card next ${card.id}\` again.` } };
        }
        return { run: handed };
      }
      const stop = makeStop('review', `pre-review rounds exhausted (${blocks.length}/${cfg.rounds} blocks in R3 cycle ${cycle}); last block: ${quotedList(residual) || 'see the retained verdicts'}${deadlock ? `; ${deadlock}` : ''}`, this.reviewNextAction(card.id, run.review, `read the retained verdicts under .review/${card.id}.pre.*; fix within scope and re-run, or set preReview.onExhausted to "ship" to hand the residual findings to R3`), { at: now, global: false });
      const stopped = this.save({ ...run, state: 'STOP', stop });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    const last = [...rounds].reverse().find((r) => r.candidateDigest === digest);
    let disputedNote = '';
    if (last?.outcome === 'block') {
      const answered = this.blockAnswered(run, { stage: 'pre', cycle, round: last.round });
      if (!answered.answered) {
        // Reaching SHIP with a blocked, unrepaired candidate: hand it back with the reasons and the open finding ids.
        // The episode reopens so the repair can be recorded; the review budget, not the ladder, paid for the block.
        this.storedReason('pre-review block still pending');
        const next = this.save({ ...run, state: 'BUILD', dodReceipt: undefined, effort: run.effort ? reopenAfterReviewBlock(run.effort, 'pre-review block still pending') : run.effort, blockedReceipt: this.keepReceipt(run, { stage: 'pre', cycle, round: last.round, candidateSha: run.candidate?.sha }) });
        const admitted = run.effort ? repairAction(run.effort, { harderProblem: true, limitsPermit: true }) : undefined;
        const ids = answered.open.length ? ` Open finding(s): ${answered.open.join(', ')}; dispute one with \`aidlc review dispute ${card.id} <id> --note "<why>"\`, and the round runs on the unchanged candidate once every finding of the block is disputed.` : '';
        return { run: next, directive: { kind: 'build', cardId: card.id, worktree: run.worktree ?? this.worktreePath(card.id), tdd: card.tdd, redReceipt: run.redReceipt, dodCommand: card.dod_command, effort: admitted?.action === 'attempt' ? admitted.effort : (run.effort?.baseline ?? 'medium'), attempt: admitted?.action === 'attempt' ? admitted.n : run.effort ? ladderNumber(run.effort, run.effort.attempts.length) : 1, skills: this.buildSkills(goal, card), narration: `Pre-review block still pending on candidate ${digest ?? 'unknown'}: ${quotedList(last.reasons) || 'see the retained verdict'}. Fix within scope, rerun the DoD, record the attempt with the new candidate sha, then \`aidlc review pre ${card.id}\`.${ids}` } };
      }
      disputedNote = ` Every finding of round ${last.round} is disputed; the round runs on the unchanged candidate with the author's notes.`;
    }
    // The pre-reviewer of this dispatch: the primary, or its fallback while the primary holds (card T0-R2-FALLBACK).
    const { cfg: reviewer, waitUntil } = this.preReviewerNow(run, digest, now);
    // A quota hold is WAIT, never a decision: park the card until the hold clears; no round is consumed.
    if (waitUntil) {
      // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
      this.storedReason('pre-review-quota');
      const next = this.save({ ...run, state: 'WAIT' });
      const pollSeconds = Math.max(60, Math.ceil((Date.parse(waitUntil) - Date.parse(now)) / 1000));
      const held = cfg.fallback ? `Pre-reviewers ${cfg.reviewer} and fallback ${cfg.fallback.reviewer} both reported a quota/rate limit` : `Pre-reviewer ${cfg.reviewer} reported a quota/rate limit`;
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'pre-review-quota', pollSeconds, narration: `${held}; holding until ${waitUntil} (no round consumed). Continue independent work within limits, then run \`aidlc card next ${card.id}\`.` } };
    }
    // One no-verdict retry per cycle (initial run plus one retry), like R3.
    const noVerdicts = rounds.filter((r) => r.outcome === 'no-verdict').length;
    if (last?.outcome === 'no-verdict' && noVerdicts > 1) {
      // With a fallback the two no-verdicts can come from either reviewer: the stop names the one whose round was last.
      const stop = makeStop('tool', `pre-reviewer ${cfg.fallback ? last.reviewer : reviewer.reviewer} produced no usable verdict twice in R3 cycle ${cycle} (${last.runStatus ?? 'unknown'})`, `inspect the retained output under .review/${card.id}.pre.*.log and fix the pre-review command (or clear preReview.command to skip R2)`, { at: now, global: false, finalFor: { goalId: goal.id, cardId: card.id } });
      const stopped = this.save({ ...run, state: 'STOP', stop });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    const round = decided.length + 1;
    const switched = reviewer.reviewer !== cfg.reviewer ? ` (the primary ${cfg.reviewer} is on a quota hold; its fallback runs)` : '';
    const retry = last?.outcome === 'no-verdict' ? (cfg.fallback && last.reviewer !== reviewer.reviewer ? ` (retry: the previous run, by ${last.reviewer}, produced no verdict)` : ' (retry: the previous run produced no verdict)') : last?.outcome === 'quota-hold' && !switched && (!cfg.fallback || last.reviewer === reviewer.reviewer) ? ' (the previous run reported a quota hold; retry once it clears)' : '';
    const next = this.save({ ...run, state: 'SHIP' });
    return { run: next, directive: { kind: 'pre-review', cardId: card.id, round, maxRounds: Math.max(cfg.rounds, round), reviewer: reviewer.reviewer, narration: `Pre-review round ${round}/${Math.max(cfg.rounds, round)} (R2, ${reviewer.reviewer}) before the ship${retry}${switched}: run \`aidlc review pre ${card.id}\`. A pass hands the candidate to the ship and R3; a block returns to BUILD with the reasons.${disputedNote}` } };
  }

  /**
   * The R3 decisions the allowance admits for this run (card T1-EFF-R3-PROGRESS): with a command reviewer whose latest
   * decided decision is a merge-blocking block, up to MAX_R3_DECISIONS, so a repaired candidate gets the next decision;
   * otherwise the two-decision allowance, so a review needed after two decisions whose last passed still stops for review.
   */
  private formalAllowance(run: CardRun, card: Card): number {
    if (!this.config.formalReview.command.length) return MAX_SUBSTANTIVE_REVIEW_DECISIONS;
    // A continuation's admitted count replaces both allowances from the act on (card T1-CONTINUE-REVIEW-2).
    const admitted = admittedDecisions(run.continuations);
    if (admitted !== undefined) return admitted;
    if (this.secondPassDue(run)) return MAX_R3_DECISIONS;
    const decided = run.review.invocations.filter((i) => i.outcome === 'pass' || i.outcome === 'block');
    const last = decided[decided.length - 1];
    return last?.outcome === 'block' && this.invocationBlocking(run, card, last) ? MAX_R3_DECISIONS : MAX_SUBSTANTIVE_REVIEW_DECISIONS;
  }

  /** The allowance a stop detail or a refusal names: the continuation's admitted count, the one for repairs, or the two decisions. */
  private allowanceName(run: CardRun, allowance: number, noun: string): string {
    if (admittedDecisions(run.continuations) !== undefined) return `the continuation's admitted count of ${allowance} decisions`;
    return allowance === MAX_R3_DECISIONS ? `the ${MAX_R3_DECISIONS}-decision ${noun} for repairs` : `the two-decision ${noun}`;
  }

  /**
   * R3 gate inside SHIP when the formal reviewer is a configured command. The ledger rules apply (decisions up to
   * `formalAllowance`, one no-verdict retry); a block was already handed to
   * REVIEW_FIX by `formalReview`; a quota hold dispatches the fallback when one is configured and not held, else parks the card
   * until the earlier hold clears.
   */
  private formalReviewGate(goal: Goal, card: Card, run: CardRun): { run: CardRun; directive: CardDirective } | undefined {
    const primary = this.config.formalReview;
    if (!primary.command.length) return undefined;
    const now = this.clock();
    const digest = run.candidate?.digest;
    // A pass by ruling admits the ship of its candidate with no review and no second pass (card T1-REVIEW-RULE-SHIP R4).
    const ruled = this.ruledPass(run);
    if (ruled) {
      this.publishRuled(card, run, ruled);
      return undefined;
    }
    // A decision by either configured reviewer decides the candidate; the reviewer that runs next is resolved below.
    const last = this.lastFormalInvocation(run.review.invocations, digest);
    if (last?.outcome === 'pass') {
      // The ship paths read the canonical document: a publication that did not land at commit time is repaired here.
      this.repairCanonical(goal, card, run, last);
      if (!this.secondPassDue(run)) return undefined;
    }
    let disputedNote = '';
    if (last?.outcome === 'block') {
      // Only a merge-blocking block is pending; advisory findings are retained and never become a silent merge bar, and the
      // advisory decision's canonical document (a pass with every finding under advisory) is repaired like a pass.
      if (!this.invocationBlocking(run, card, last)) {
        this.repairCanonical(goal, card, run, last);
        return undefined;
      }
      const answered = run.candidate?.sha ? this.blockAnswered(run, { stage: 'formal', candidateSha: run.candidate.sha }) : { answered: false, open: [] };
      if (!answered.answered) {
        this.storedReason('resolve candidate defects or document dispute within remaining review allowance');
        const next = this.save({ ...run, state: 'REVIEW_FIX', dodReceipt: undefined, blockedReceipt: this.keepReceipt(run, { stage: 'formal', candidateSha: run.candidate?.sha }) });
        const ids = answered.open.length ? ` Open finding(s): ${answered.open.join(', ')}; dispute one with \`aidlc review dispute ${card.id} <id> --note "<why>"\`, and the next decision runs on the unchanged candidate once every finding of the block is disputed.` : '';
        return { run: next, directive: { kind: 'review-fix', cardId: card.id, reasons: run.review.lastVerdict?.reasons ?? [], remainingDecisions: Math.max(0, this.formalAllowance(run, card) - run.review.substantiveDecisions), narration: `Formal review block still pending on candidate ${digest ?? 'unknown'}: fix within scope or revert, rebuild, and record the attempt with the new candidate sha.${ids}${this.classRepairNote(run)} ${REPRO_REQUEST}` } };
      }
      disputedNote = ` Every finding of the last decision on this candidate is disputed; the next decision runs on the unchanged candidate with the author's notes.`;
    }
    const { cfg, waitUntil: held } = this.formalReviewerNow(run, digest, now);
    // The reviewer's pool can keep a later reset than its own hold (issue 54): the wait names the hold the pool keeps.
    const waitUntil = held && this.queue.heldUntil(this.formalPool(goal, cfg), held, now);
    if (waitUntil) {
      // The CARD_STATE of this WAIT carries the directive's reason (card T0-CARD-STATE-STORED R2).
      this.storedReason('review-quota');
      const next = this.save({ ...run, state: 'WAIT' });
      const pollSeconds = Math.max(60, Math.ceil((Date.parse(waitUntil) - Date.parse(now)) / 1000));
      // The held reviewer is the one resolved above: a due base-sync decision waits on the base-sync reviewer alone.
      const held = cfg === primary.baseSync
        ? `Base-sync reviewer ${cfg.reviewer} reported a quota/rate limit`
        : primary.fallback
          ? `Formal reviewers ${primary.reviewer} and fallback ${primary.fallback.reviewer} both reported a quota/rate limit`
          : `Formal reviewer ${cfg.reviewer} reported a quota/rate limit`;
      return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'review-quota', pollSeconds, narration: `${held}; holding until ${waitUntil} (not a decision). Then run \`aidlc card next ${card.id}\`.` } };
    }
    // R3 policy: a further required review beyond the allowance is STOP/review, except the one base-sync decision a
    // base-sync candidate gets from `formalReview.baseSync` (T0-BASE-SYNC-REVIEW). The allowance is two decisions, or up to
    // MAX_R3_DECISIONS while the last decision was a merge-blocking block (card T1-EFF-R3-PROGRESS).
    const baseSyncDecision = this.baseSyncDue(run);
    const allowance = this.formalAllowance(run, card);
    if (run.review.substantiveDecisions >= allowance && !baseSyncDecision) {
      const stop = makeStop('review', `a further required review of candidate ${digest ?? 'unknown'} exceeds ${this.allowanceName(run, allowance, 'allowance')} (${run.review.substantiveDecisions} used)`, this.reviewNextAction(card.id, run.review, 'return the retained verdict evidence for human adjudication; no counter reset'), { at: now, global: false });
      const stopped = this.save({ ...run, state: 'STOP', stop });
      return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
    }
    const decision = run.review.substantiveDecisions + 1;
    const retry = last?.outcome === 'no-verdict' ? ' (retry: the previous run produced no verdict)' : '';
    const next = this.save({ ...run, state: 'SHIP' });
    if (this.secondPassDue(run)) {
      return { run: next, directive: { kind: 'review', cardId: card.id, reviewer: cfg.reviewer, decision, maxDecisions: allowance, narration: `Second R3 pass (${cfg.reviewer}) before the ship: this candidate passed, and one more R3 runs on it with rules matched to its diff${retry}: run \`aidlc review r3 ${card.id}\`. A pass hands the candidate to the ship and spends no decision; a merge-blocking block returns it to REVIEW_FIX.` } };
    }
    if (baseSyncDecision) {
      return { run: next, directive: { kind: 'review', cardId: card.id, reviewer: cfg.reviewer, decision, maxDecisions: decision, narration: `Base-sync decision (R3, ${cfg.reviewer}) before the ship: both decisions are used and this candidate merges a moved base, so it gets one more decision of its own${retry}: run \`aidlc review r3 ${card.id}\`. A pass hands the candidate to the ship; a block stops the card for review.` } };
    }
    return { run: next, directive: { kind: 'review', cardId: card.id, reviewer: cfg.reviewer, decision, maxDecisions: allowance, narration: `Formal review (R3, ${cfg.reviewer}) before the ship, decision ${decision}/${allowance}${retry}: run \`aidlc review r3 ${card.id}\`. A pass hands the candidate to the ship; a merge-blocking block returns it to REVIEW_FIX and the repaired candidate restarts the pre-review cycle.${disputedNote}` } };
  }

  /**
   * The review pool a formal reviewer queues in. The base-sync reviewer always queues in its own pool, `<pool>/<reviewer>`,
   * since its quota is its own. The primary and the fallback queue in the goal's pool, or with a fallback configured in one
   * pool each (`<pool>/<reviewer>`), since a quota hold resets the whole pool it lands in and the two reviewers hold
   * separate quotas. The ship's own admission stays in the goal's pool either way.
   */
  private formalPool(goal: Goal, cfg: FormalReviewer): string {
    // The base-sync reviewer always queues in its own pool (its quota is its own); the primary moves only with a fallback,
    // so a base-sync reviewer alone leaves the primary, its pool limits and its holds where they were (T0-BASE-SYNC-REVIEW).
    return this.config.formalReview.fallback !== undefined || cfg === this.config.formalReview.baseSync ? `${goal.reviewPool}/${cfg.reviewer}` : goal.reviewPool;
  }

  /**
   * R7: once one formal reviewer is admitted for a candidate, the card will not run the other one for it again unless its
   * hold passes, so the other reviewer's queued or held request for the candidate (the one a hold left behind) is cancelled
   * when this card is its only requester: left in its pool, it would be admitted by the next card's review once the hold
   * passes and occupy the slot with no one to run it. The pool's reset time is kept; a request another card joined stays.
   * Best-effort, like the other pool cancellations: a failure is journaled and never fails the review this card reserved.
   */
  private cancelOtherReviewerRequest(goal: Goal, card: Card, candidateDigest: string, cfg: FormalReviewer, now: string): void {
    const formal = this.config.formalReview;
    if (!formal.fallback) return;
    const other = cfg.reviewer === formal.reviewer ? formal.fallback : formal;
    const key = reviewRequestKey({ repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: other.reviewer });
    const requester = `${goal.id}:${card.id}`;
    try {
      const request = this.queue.get(key);
      if (!request || (request.state !== 'queued' && request.state !== 'retry-after') || !request.requesters.every((r) => r === requester)) return;
      this.queue.cancel(key, `formal review of ${card.id} continued on ${cfg.reviewer}`, now);
      this.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { reviewRequestCancelled: key, reviewer: other.reviewer, continuedOn: cfg.reviewer } });
    } catch (err) {
      try {
        this.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { reviewRequestCancelFailed: key, reviewer: other.reviewer, error: (err as Error).message } });
      } catch {
        /* the request stays; the review this card reserved goes on */
      }
    }
  }

  /** The names of the configured formal reviewers: the primary, and the fallback and the base-sync reviewer when configured. */
  private formalReviewerNames(): Set<string> {
    const formal = this.config.formalReview;
    return new Set([formal.reviewer, ...(formal.fallback ? [formal.fallback.reviewer] : []), ...(formal.baseSync ? [formal.baseSync.reviewer] : [])]);
  }

  /**
   * A base-sync decision is due on the run's candidate (T0-BASE-SYNC-REVIEW): `formalReview.baseSync` is configured, the
   * candidate is a base-sync candidate, both decisions are used, and no decision was taken on it yet. A base that moved makes
   * a new solution, and it is reviewed rather than carried; any other candidate past the allowance still stops for review.
   */
  private baseSyncDue(run: CardRun): boolean {
    const candidate = run.candidate;
    if (!this.config.formalReview.baseSync || !candidate?.baseSync) return false;
    if (run.review.substantiveDecisions < MAX_SUBSTANTIVE_REVIEW_DECISIONS) return false;
    return !run.review.invocations.some((i) => i.candidateDigest === candidate.digest && (i.outcome === 'pass' || i.outcome === 'block'));
  }

  /**
   * The one second pass of a card run is due (card T1-R3-SECOND-PASS): the last decision on the candidate is a pass, no second
   * pass was decided in this run, and a block from it leaves a decision for the repaired candidate. After a first pass at
   * decision MAX_R3_DECISIONS - 1 or later none is due (card T0-R3-SECOND-PASS-ROOM): a block there would be the last decision,
   * which can only stop the card. A no-verdict or a quota hold decides nothing, so it stays due.
   */
  private secondPassDue(run: CardRun): boolean {
    if (!this.config.formalReview.secondPass || run.review.substantiveDecisions >= (admittedDecisions(run.continuations) ?? MAX_R3_DECISIONS) - 1) return false;
    const decided = run.review.invocations.filter((i) => i.outcome === 'pass' || i.outcome === 'block');
    if (decided.some((i) => i.secondPass)) return false;
    const last = [...decided].reverse().find((i) => i.candidateDigest === run.candidate?.digest);
    return last?.outcome === 'pass' && !this.ruledPass(run);
  }

  /**
   * The pass by ruling recorded for the run's candidate digest (card T1-REVIEW-RULE-SHIP R4), found by its own identity: `ruled`
   * and that digest. It is the candidate's standing decision whatever invocation the ledger holds after it, under any reviewer
   * name, since `formalAdmission` admits no review of a ruled candidate. A candidate with another digest has none.
   */
  private ruledPass(run: CardRun): ReviewInvocation | undefined {
    return [...run.review.invocations].reverse().find((i) => i.ruled && i.candidateDigest === run.candidate?.digest);
  }

  /**
   * The canonical document of a pass by ruling (card T1-REVIEW-RULE-SHIP R5), written by the gate before the ship: a pass for the
   * candidate sha with one `advisory` entry per ruled finding of that candidate (decision, `by`, reason).
   */
  private publishRuled(card: Card, run: CardRun, pass: ReviewInvocation): void {
    const sha = pass.candidateSha ?? run.candidate?.sha;
    const entries = (sha ? findingsOfCandidate(run.findings, 'formal', sha) : []).flatMap((f) => (f.ruling ? [`${f.id} ruled ${f.ruling.decision}${f.ruling.issue ? ` (issue ${f.ruling.issue})` : ''} by ${f.ruling.by}: ${f.ruling.reason}; the finding: ${f.reason}`] : []));
    this.publishCanonical(card, path.join(this.reviewCheckout(run), '.review'), { verdict: 'block', reasons: entries, sha, branch: card.id, run_status: 'success' }, true, pass.invocationId, undefined, pass.reviewer);
  }

  /** The latest invocation on a candidate by either configured formal reviewer, whatever its outcome (pending included). */
  private lastFormalInvocation(invocations: ReviewInvocation[], candidateDigest: string | undefined): ReviewInvocation | undefined {
    const names = this.formalReviewerNames();
    return [...invocations].reverse().find((i) => names.has(i.reviewer) && i.candidateDigest === candidateDigest);
  }

  /**
   * The settings of the formal reviewer an invocation names, looked up by the name it records: the base-sync reviewer under
   * its own name, else the configured fallback under its own name, else the primary.
   */
  private formalReviewerFor(name: string | undefined): FormalReviewer {
    const primary = this.config.formalReview;
    if (primary.baseSync && name === primary.baseSync.reviewer) return primary.baseSync;
    return primary.fallback && name === primary.fallback.reviewer ? primary.fallback : primary;
  }

  /**
   * The formal reviewer to dispatch for a candidate: the primary unless it holds an unexpired quota hold, then the
   * configured fallback unless it holds one too. With every configured reviewer held, `waitUntil` is the earlier hold and
   * `cfg` the reviewer whose hold clears first. With a fallback, a reviewer's hold is its latest invocation of the card on
   * any candidate, since a quota belongs to the reviewer and a repaired candidate has no invocation of its own yet;
   * without one it is the primary's latest invocation on the candidate, as before the fallback existed.
   */
  private formalReviewerNow(run: CardRun, candidateDigest: string | undefined, now: string): { cfg: FormalReviewer; waitUntil?: string } {
    const primary = this.config.formalReview;
    // A due base-sync decision goes to the base-sync reviewer alone; its hold is its latest invocation on the card.
    const baseSync = primary.baseSync;
    if (baseSync && this.baseSyncDue(run)) {
      const last = [...run.review.invocations].reverse().find((i) => i.reviewer === baseSync.reviewer);
      const hold = last?.outcome === 'quota-hold' && last.holdUntil && Date.parse(last.holdUntil) > Date.parse(now) ? last.holdUntil : undefined;
      return hold ? { cfg: baseSync, waitUntil: hold } : { cfg: baseSync };
    }
    const holdOf = (name: string): string | undefined => {
      const last = [...run.review.invocations].reverse().find((i) => i.reviewer === name && (primary.fallback !== undefined || i.candidateDigest === candidateDigest));
      return last?.outcome === 'quota-hold' && last.holdUntil && Date.parse(last.holdUntil) > Date.parse(now) ? last.holdUntil : undefined;
    };
    const primaryHold = holdOf(primary.reviewer);
    if (!primaryHold) return { cfg: primary };
    const fallback = primary.fallback;
    if (!fallback) return { cfg: primary, waitUntil: primaryHold };
    const fallbackHold = holdOf(fallback.reviewer);
    if (!fallbackHold) return { cfg: fallback };
    return Date.parse(fallbackHold) < Date.parse(primaryHold) ? { cfg: fallback, waitUntil: fallbackHold } : { cfg: primary, waitUntil: primaryHold };
  }

  /**
   * The candidate a review was prepared for (its diff collected, its guards checked) must still be the record's candidate
   * when the round or decision is reserved: a candidate recorded meanwhile refuses the reservation, and the command is
   * run again for the current candidate.
   */
  private refuseReplacedCandidate(current: CardRun, card: Card, stage: 'pre' | 'formal', candidateSha: string, candidateDigest: string): void {
    const sha = current.candidate?.sha;
    const digest = current.candidate?.digest ?? sha;
    if ((sha !== undefined && sha !== candidateSha) || (digest !== undefined && digest !== candidateDigest)) {
      throw new Error(`the candidate changed since the review was prepared (${candidateSha.slice(0, 12)} prepared, ${(sha ?? digest ?? 'none').slice(0, 12)} recorded meanwhile); run \`aidlc review ${stage === 'pre' ? 'pre' : 'r3'} ${card.id}\` again for the current candidate`);
    }
  }

  /**
   * The checkout as it is right before dispatch: still at the pinned candidate and still clean. The diff was collected
   * before the reservation; a change since then would send inputs the recorded candidate does not have.
   */
  private refuseChangedCheckout(current: CardRun, cwd: string, candidateSha: string): void {
    this.refuseDirtyCandidate(current, cwd);
    const head = this.pinnedCandidate(current, cwd);
    if (head !== candidateSha) throw new Error(`checkout ${cwd} moved to ${head.slice(0, 12)} since the review was prepared for ${candidateSha.slice(0, 12)}; check out the candidate and run the review again`);
  }

  /** One round or decision in flight per card, whatever the candidate: a reservation for any candidate refuses a second dispatch. */
  private inFlight(current: CardRun, stage: 'pre' | 'formal'): string | undefined {
    if (stage === 'pre') {
      const pending = current.preReview.rounds.find((r) => r.outcome === 'pending');
      return pending ? `a pre-review round of this card is in flight (candidate ${(pending.candidateSha ?? pending.candidateDigest).slice(0, 12)}, reservation ${pending.reservationId ?? 'unknown'}, requested ${pending.requestedAt}); wait for it, do not dispatch another` : undefined;
    }
    const pending = current.review.invocations.find((i) => i.outcome === 'pending');
    return pending ? `a formal review of this card is in flight (candidate ${(pending.candidateSha ?? pending.candidateDigest).slice(0, 12)}, ${pending.invocationId}, requested ${pending.requestedAt}); wait for it, do not dispatch another` : undefined;
  }

  /** The R3 guards over one record: stop, R2 eligibility, an in-flight decision, a quota hold, the same-candidate rule, the allowances. */
  private formalAdmission(current: CardRun, card: Card, candidateSha: string, candidateDigest: string, now: string, cfg: FormalReviewer): void {
    if (current.stop || current.state === 'STOP') throw new Error(`card run is stopped (${current.stop?.reason ?? 'STOP'}); no review may run: ${current.stop?.nextAction ?? 'resolve the stop first'}`);
    // A decision recorded as a stop ends the review even when its commit landed only as history behind a newer candidate:
    // no further decision is admitted, here and on the record locked at reservation (card T1-EFF-R3-PROGRESS-2).
    const recordedStop = current.review.invocations.find((i) => i.stopReview && !i.stopLifted)?.stopReview;
    if (recordedStop) throw new Error(`a formal decision of this card recorded a stop for a ruling (${recordedStop}); no review may run: return the retained verdict evidence for human adjudication`);
    // A candidate that passed by ruling takes no further decision and no second pass (card T1-REVIEW-RULE-SHIP, forbid).
    const ruled = this.ruledPass(current);
    if (ruled) throw new Error(`candidate ${candidateSha.slice(0, 12)} passed by ruling (${ruled.reviewer}); no review may run: ship it with \`aidlc card next ${card.id}\``);
    const eligibility = this.preReviewEligibility(current, candidateDigest);
    if (!eligibility.eligible) throw new Error(`pre-review pass required first (${eligibility.reason}): run \`aidlc review pre ${card.id}\` on candidate ${candidateSha.slice(0, 12)} before the formal review`);
    const ledger = current.review;
    const forCandidate = ledger.invocations.filter((i) => i.reviewer === cfg.reviewer && i.candidateDigest === candidateDigest);
    const inFlight = this.inFlight(current, 'formal');
    if (inFlight) throw new Error(inFlight);
    const lastForCandidate = forCandidate[forCandidate.length - 1];
    if (lastForCandidate?.outcome === 'quota-hold' && lastForCandidate.holdUntil && Date.parse(lastForCandidate.holdUntil) > Date.parse(now)) {
      throw new Error(`formal reviewer ${cfg.reviewer} is on a quota hold until ${lastForCandidate.holdUntil}; do not re-run before it clears`);
    }
    // The reviewer resolved on this record must be the one the dispatch was prepared for: a hold recorded or cleared meanwhile moves it.
    const active = this.formalReviewerNow(current, candidateDigest, now);
    if (active.waitUntil) throw new Error(`formal reviewer ${active.cfg.reviewer} is on a quota hold until ${active.waitUntil}; do not re-run before it clears`);
    if (active.cfg.reviewer !== cfg.reviewer) throw new Error(`the formal reviewer changed since the review was prepared (${cfg.reviewer} prepared, ${active.cfg.reviewer} due now); run the command again`);
    // Same-candidate rule, keyed by the committed sha (`ofCurrentCandidate`) and independent of the reviewer's name: a blocked, unchanged
    // candidate (an advisory block included) is re-decided only with every finding of the block disputed.
    const lastDecided = [...ledger.invocations].reverse().find((i) => this.ofCurrentCandidate(current, i, candidateSha, candidateDigest) && (i.outcome === 'pass' || i.outcome === 'block'));
    if (lastDecided?.outcome === 'block') {
      const answered = this.blockAnswered(current, { stage: 'formal', candidateSha });
      if (!answered.answered) throw new Error(this.sameCandidateRefusal(card, candidateSha, 'its last formal decision', answered.open));
    }
    // A decision in flight for another candidate is spent as far as the allowance is concerned.
    const pendingDecisions = ledger.invocations.filter((i) => i.outcome === 'pending').length;
    // The one base-sync decision of a base-sync candidate is outside the allowance (T0-BASE-SYNC-REVIEW): `active` above
    // resolves the base-sync reviewer only for a due base-sync decision and requires it to be the reviewer prepared for.
    const baseSyncDecision = cfg === this.config.formalReview.baseSync;
    const allowance = this.formalAllowance(current, card);
    if (ledger.substantiveDecisions + pendingDecisions >= allowance && !baseSyncDecision) {
      throw new Error(`${this.allowanceName(current, allowance, 'review allowance')} is used (${ledger.substantiveDecisions} decided${pendingDecisions ? `, ${pendingDecisions} in flight` : ''}); ${this.lastFormalInvocation(ledger.invocations, candidateDigest)?.outcome === 'pass' ? 'the current candidate already holds its pass, ship it' : 'a further required review is STOP/review'}, not another run`);
    }
    if (ledger.noVerdictRetriesUsed > MAX_NO_VERDICT_RETRIES) {
      throw new Error(`no verdict after the single retry (${ledger.noVerdictRetriesUsed} used); the card is STOP/review, not another run`);
    }
  }

  /**
   * R3 as a command: run the formal reviewer on the committed candidate, write the candidate-bound
   * verdict file the ship paths read (`.review/<card>.json`) and record the decision through the
   * existing R3 ledger (`recordReviewOutcome`), so the decision allowance (`formalAllowance`, card
   * T1-EFF-R3-PROGRESS) and the single no-verdict retry apply.
   */
  async formalReview(goal: Goal, card: Card, run: CardRun): Promise<{ run: CardRun; classified: ClassifiedVerdict; verdict?: Verdict; advisory: string[]; verdictRef?: string; logRef?: string; durationMs: number; receiptSha256: string; reviewer: string }> {
    // Guards read the persisted run, not the caller's snapshot, so overlapping calls see each other's reservation.
    let persisted = this.store.getCardRun(goal.id, card.id) ?? run;
    // R4: an owed event a lost append left is journaled before anything else, every refusal included (card T0-JOURNAL-FAULT-EVENTS).
    this.deliverOwed(goal, card, persisted);
    if (!this.config.formalReview.command.length) throw new Error('formalReview.command is not configured (aidlc.config.json)');
    const reviewDir = path.join(this.reviewCheckout(persisted), '.review');
    // A result retained for a reservation of this card whose commit did not land (the card-run lock was held by another
    // writer at the time) is committed now, under the same invocation, without running the reviewer again. The recovery
    // comes before every guard of a new dispatch: a run stopped meanwhile commits it as evidence only (`commitReviewed`
    // releases the reservation), so neither the reservation nor its pool request stays occupied behind the stop.
    const stoppedBefore = Boolean(persisted.stop || persisted.state === 'STOP');
    const retained = this.retainedFormalResult(goal, card, persisted, reviewDir);
    if (retained) {
      // The original pool request is settled first, under the key and queue sequence the envelope recorded (the key of the
      // reservation's own base, policy version and reviewer when no envelope exists): a newer request under the same
      // reusable key is another review's and is left alone.
      this.settlePoolRequest(retained.key, retained.seq, retained.holdUntil, retained.verdictRef, retained.at);
      const committed = this.commitFormalResult(goal, card, persisted, retained);
      // A result that stops the run itself (a second no-verdict, a repeated finding, the fourth decision) is that result; only a run stopped before
      // the recovery falls through to the stop below.
      if (!stoppedBefore) return committed;
      persisted = this.store.getCardRun(goal.id, card.id) ?? committed.run;
    }
    if (persisted.stop || persisted.state === 'STOP') throw new Error(`card run is stopped (${persisted.stop?.reason ?? 'STOP'}); no review may run: ${persisted.stop?.nextAction ?? 'resolve the stop first'}`);
    // The contract gate (card T0-CONTRACT-GATE-2 R3) after the commit of a retained result and the stop refusal, before any
    // reservation or pool request; it is asked again on the record locked for the reservation (R5).
    const gate = this.contractGate(card, persisted);
    if (gate) throw new Error(gate);
    const now = this.clock();
    const cwd = this.reviewCheckout(persisted);
    this.refuseDirtyCandidate(persisted, cwd);
    const baseRef = persisted.base?.oid ?? this.config.base;
    const candidateSha = this.pinnedCandidate(persisted, cwd);
    const candidateDigest = persisted.candidate?.digest ?? candidateSha;
    // The primary, or the fallback while the primary holds a quota hold (on the card when a fallback is configured); admission
    // re-checks it under the lock.
    const cfg = this.formalReviewerNow(persisted, candidateDigest, now).cfg;
    // The base-sync reviewer is resolved only for a due base-sync decision; admission re-checks it on the locked record.
    const baseSyncDecision = cfg === this.config.formalReview.baseSync;
    const capName = cfg === this.config.formalReview ? 'formalReview.maxDiffBytes' : cfg === this.config.formalReview.baseSync ? 'formalReview.baseSync.maxDiffBytes' : 'formalReview.fallback.maxDiffBytes';
    const reviewPolicy = this.reviewPolicy();
    const hash = policyHash(reviewPolicy);
    // The learned invariants are a prompt input like the policy and the diff: read here, with everything else this dispatch
    // sends, before its first mutation (T1-REVIEW-INPUTS), so a lesson written later never changes what the reviewer receives.
    const secondPass = this.secondPassDue(persisted);
    // The mutant report is read with them, so a report written during the review never changes what this reviewer receives.
    const mutantEvidence = this.mutantEvidence(cwd, card.id, candidateSha);
    // The cap is checked first (R7): a candidate diff or a delta above it is refused before the hand-off, the release of a
    // failed reservation, the pool request and the reservation, so nothing records the refused review.
    const { changedPaths, diff } = collectCandidateDiff(this.runner, cwd, baseRef, cfg.maxDiffBytes, this.repo.isGit ? candidateSha : 'HEAD', capName);
    if (!diff.trim()) throw new Error(`no committed candidate diff against ${baseRef} in ${cwd}; commit the candidate first`);
    // A second pass takes the rules that match this diff, so it follows the diff and still comes before the first mutation.
    const lessons = secondPass ? matchedLessons(this.lessonsFile(), { changedPaths, diff, history: this.git.commitFiles(cwd, baseRef) }) : reviewLessons(this.lessonsFile());
    // The changed lines a [pre-existing] reason is judged against (card T1-REVIEW-PRE-EXISTING), from the diff the reviewer receives.
    const changedLines = changedLineRanges(diff, changedPaths);
    // The effort level is an input like the diff and is counted from the pinned --text diff collected for the review (so a
    // file git treats as binary counts its shown hunks), with the dispatched reviewer's policy, before the first
    // mutation: a retry of the candidate on that reviewer runs at the same level, and a moved HEAD changes nothing.
    const effort: ReviewEffortLevel | undefined = cfg.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(cfg.effort, diff, changedPaths) : undefined;
    // The delta since the candidate the stage last decided on (R9), collected before the lock and bound to that decision under it.
    let since = this.lastReviewedSha(persisted, 'formal');
    // A second pass reads the whole diff, so it is not a follow-up to the pass before it.
    let delta = since && !secondPass ? this.collectDelta(cwd, since, candidateSha, cfg.maxDiffBytes, capName) : undefined;
    persisted = this.releaseFailedReservation(goal, card, persisted, reviewDir);
    // The release re-reads the record: a decision another window committed meanwhile moves the last reviewed candidate, and the delta follows it (under the same cap) before anything is reserved.
    if (this.lastReviewedSha(persisted, 'formal') !== since) {
      since = this.lastReviewedSha(persisted, 'formal');
      delta = since && !secondPass ? this.collectDelta(cwd, since, candidateSha, cfg.maxDiffBytes, capName) : undefined;
    }
    // Exhausted rounds reach R3 through the command as through the gate: the hand-off is recorded once either way, and only
    // after the last cap check, so a refused review never records it; a decision landing during its write is caught by the
    // reservation lock below (the hand-off itself is R2 bookkeeping and stands).
    const eligibility = this.preReviewEligibility(persisted, candidateDigest);
    if (eligibility.eligible && eligibility.exhausted) persisted = this.recordResidualHandoff(goal, card, persisted, persisted.review.substantiveBlocks, candidateDigest);
    this.formalAdmission(persisted, card, candidateSha, candidateDigest, now, cfg);
    // Only the lease owner at the run's generation may reserve a decision.
    if (persisted.ownerGeneration !== undefined) {
      this.renewOwnLease(card.id, persisted, now);
      this.leases.fence(resourceKeys.card(this.repo.key, card.id), persisted.ownerGeneration, currentActor(), now);
    }
    const schema = materialiseVerdictSchema(reviewDir);
    // Deterministic scope gate (dimension 1): no model call, no decision consumed.
    const outOfScope = changedPaths.filter((p) => !pathAllowed(p, card.allow_paths));
    if (outOfScope.length) throw new Error(`out of scope: ${outOfScope.join(', ')} outside allow_paths; revert the change or amend the card before the formal review (no decision consumed)`);
    // Shared review admission (MS3): the command reviewer takes a pool slot like any other formal reviewer.
    const key = reviewRequestKey({ repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: cfg.reviewer });
    // A request already stored under this key keeps its pool: enqueue and requeue never move it, so admission reads that pool.
    const pool = this.queue.get(key)?.pool ?? this.formalPool(goal, cfg);
    let enq = this.queue.enqueue({ pool, repository: goal.repository, candidateDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: cfg.reviewer, requester: `${goal.id}:${card.id}`, deadline: run.deadline, now });
    if (enq.status === 'completed') enq = { status: 'enqueued', request: this.queue.requeue(key, now) };
    if (enq.status === 'joined' && enq.request.state === 'running') throw new ReviewPoolWaitError(`a matching formal review is already running in pool ${JSON.stringify(pool)}; join it, do not dispatch another`, { cardId: card.id, pool, status: 'running', key });
    const admit = this.admitReview(goal, card, key, now, pool);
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
      this.journal(goal.id).append({ type: 'REVIEW_ADMITTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key, seq: admittedSeq, reviewer: cfg.reviewer } });
      this.updateRun(goal.id, card.id, (locked) => {
        const current = locked ?? persisted;
        this.refuseAmendedContract(card, current);
        this.refuseReplacedCandidate(current, card, 'formal', candidateSha, candidateDigest);
        this.refuseChangedCheckout(current, cwd, candidateSha);
        this.formalAdmission(current, card, candidateSha, candidateDigest, now, cfg);
        if (this.lastReviewedSha(current, 'formal') !== since) throw new Error('a formal decision was recorded since the delta was collected; run the command again');
        if (this.secondPassDue(current) !== secondPass) throw new Error('the second pass changed since the review was prepared; run the command again');
        if (current.ownerGeneration !== undefined) {
          this.renewOwnLease(card.id, current, now);
          this.leases.fence(resourceKeys.card(this.repo.key, card.id), current.ownerGeneration, currentActor(), now);
        }
        const n = current.review.invocations.filter((i) => i.reviewer === cfg.reviewer).length + 1;
        fileStem = `${card.id}.r3.${n}.${randomUUID().slice(0, 8)}`;
        invocationId = r3InvocationId(fileStem);
        decisionNo = current.review.substantiveDecisions + 1;
        maxDecisionsNo = this.formalAllowance(current, card);
        advisoryNotes = secondPass ? [] : this.advisoryNotesFor(current, candidateSha, candidateDigest);
        seen = this.findingsSnapshot(current);
        held = heldFindings(current.findings, seen);
        priorFindings = this.priorFindingsFor(current, [...held, ...previousDecisionFindings(current.findings, decisionNo)]);
        const reservation: ReviewInvocation = { invocationId, candidateDigest, candidateSha, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: cfg.reviewer, requestedAt: now, outcome: 'pending', ...(secondPass ? { secondPass: true } : {}), decision: decisionNo, held, policyHash: hash, ...(effort ? { effort } : {}), ...(baseSyncDecision ? { baseSync: true } : {}), timeoutMs: cfg.timeoutMs };
        // What the reviewer receives is retained next to its verdict, so a commit from the retained result binds the same snapshot.
        writeFileSync(path.join(reviewDir, `${fileStem}.reservation.json`), JSON.stringify({ invocationId, candidateSha, candidateDigest, requestedAt: now, changedPaths, seen, policyHash: hash, deltaPaths: delta?.changedPaths, timeoutMs: cfg.timeoutMs }, null, 2) + '\n', 'utf8');
        return { ...current, review: { ...current.review, invocations: [...current.review.invocations, reservation] } };
      });
    } catch (err) {
      try {
        this.queue.cancel(key, `formal review not dispatched: ${(err as Error).message}`, now);
      } catch {
        /* the append's or the reservation's error is reported; the request stays running */
      }
      throw err;
    }
    // R7, once the dispatch is reserved: a refused reservation cancels nothing of the other reviewer.
    this.cancelOtherReviewerRequest(goal, card, candidateDigest, cfg, now);
    const promptInArgv = cfg.command.some((a) => a.includes('{instructions}'));
    const promptFor = () => buildReviewPrompt({ stage: 'formal', includeDiff: !promptInArgv, reviewPolicy, lessons, mutantEvidence, card, base: baseRef, head: candidateSha, changedPaths, diff, priorFindings, delta, advisoryNotes, round: decisionNo, maxRounds: Math.max(maxDecisionsNo, decisionNo), ...(baseSyncDecision ? { baseSync: true } : {}) });
    let panel: PanelResult | undefined;
    // Whether the reviewer process returned: a failure after that point is a lost result (charged as a no-verdict, the
    // reviewer ran), a failure before it a dispatch that never happened (released, nothing spent).
    let reviewerRan = false;
    const runner: Runner = async (command, args, options) => {
      const receipt = await this.asyncRunner(command, args, options);
      reviewerRan = true;
      return receipt;
    };
    let lost: Error | undefined;
    try {
      // The formal review is never fanned out: one exhaustive pass per decision.
      panel = await runReviewPanel({ runner, command: cfg.command, perspectives: [], promptFor, vars: { schema, cwd, base: baseRef, head: candidateSha, card: card.id, ...(effort ? { effort } : {}) }, cwd, timeoutMs: cfg.timeoutMs, shell: cfg.shell, reviewDir, fileStem, head: candidateSha, reviewer: cfg.reviewer, changedPaths, changedLines, policyHash: hash });
    } catch (err) {
      if (reviewerRan) lost = err as Error;
      else {
        // A dispatch that failed before any receipt. The failure is retained next to the reservation first (no lock needed),
        // naming the pool request it was admitted under, so the next command can finish what this cleanup cannot; the pool
        // request is cancelled next (a review that never ran holds no result to look up); the reservation is released last,
        // and only once the cancellation landed: a reservation whose request could not be cancelled stays, with its marker,
        // as the recoverable state `releaseFailedReservation` settles. None of it masks the dispatch error.
        try {
          writeFileSync(path.join(reviewDir, `${fileStem}.failed.json`), JSON.stringify({ invocationId, candidateSha, at: this.clock(), error: (err as Error).message, key, seq: admittedSeq }, null, 2) + '\n', 'utf8');
        } catch {
          /* the release below, or the expiry of the reservation, covers a marker that could not be written */
        }
        let cancelled = false;
        try {
          this.queue.cancel(key, `formal review did not run: ${(err as Error).message}`, this.clock());
          cancelled = true;
        } catch {
          /* the next command cancels the request from the marker before it releases the reservation */
        }
        if (cancelled) {
          try {
            this.releaseReservation(goal, card, invocationId);
          } catch {
            /* the retained failure releases it on the next command */
          }
        }
        throw err;
      }
    }
    const after = this.clock();
    const outcome: PanelResult['outcome'] = panel?.outcome ?? 'no-verdict';
    const runStatus: PanelResult['runStatus'] = panel?.runStatus ?? 'malformed';
    const reasons = panel?.reasons ?? [`the reviewer ran but its result was lost: ${lost?.message ?? 'retention failed'}`];
    const decided = outcome === 'pass' || outcome === 'block';
    // Keep the reviewer's own binding: an explicit sha or branch that is not this candidate is a stale verdict, never a pass.
    const verdict: Verdict | undefined = decided && panel?.verdict ? { ...panel.verdict, sha: panel.verdict.sha ?? candidateSha, branch: panel.verdict.branch ?? card.id, run_status: panel.runStatus } : undefined;
    const classified = this.classifyFormal(card, candidateSha, verdict, outcome, runStatus, reasons);
    // Timed from the clock after the run: a review can outlast the hold it reports.
    const holdUntil = classified.outcome === 'quota-hold' ? addMs(after, panel?.retryAfterMs ?? 15 * 60 * 1000) : undefined;
    const result: FormalResult = { invocationId, fileStem, reviewDir, candidateSha, candidateDigest, changedPaths, seen, decision: decisionNo, secondPass, held, policyHash: hash, deltaPaths: delta?.changedPaths, requestedAt: now, at: after, verdict, classified, advisory: panel?.advisory ?? [], verdictRef: panel?.verdictRef, logRef: panel?.logRef, durationMs: panel?.durationMs ?? 0, receiptSha256: panel?.receiptSha256 ?? '', holdUntil, reviewer: cfg.reviewer, effort, ...(baseSyncDecision ? { baseSync: true } : {}), timeoutMs: cfg.timeoutMs };
    // The complete result is published next to its verdict, atomically, before the pool request is settled and the decision
    // committed: a later step that does not land is redone from the envelope (`retainedFormalResult`), never from the log.
    this.publishEnvelope(result, key, admittedSeq, outcome, runStatus, reasons, panel?.retryAfterMs);
    this.settlePoolRequest(key, admittedSeq, holdUntil, panel?.verdictRef, after);
    return this.commitFormalResult(goal, card, persisted, result);
  }

  /**
   * The canonical verdict document the ship paths read (`.review/<card>.json`), written atomically and naming the decision
   * it publishes; an advisory block is published as a consistent pass with every finding under `advisory`.
   */
  private publishCanonical(card: Card, reviewDir: string, verdict: Verdict, advisoryBlock: boolean, invocationId: string, hash: string | undefined, reviewer: string): void {
    const canonical = advisoryBlock
      ? { ...verdict, verdict: 'pass' as const, reasons: [], axes: { spec: { verdict: 'pass' as const, reasons: [] }, standards: { verdict: 'pass' as const, reasons: [] } }, advisory: [...new Set([...verdict.reasons, ...(verdict.axes?.spec?.reasons ?? []), ...(verdict.axes?.standards?.reasons ?? [])])] }
      : verdict;
    atomicWriteJson(path.join(reviewDir, `${card.id}.json`), { ...canonical, reviewer, invocationId, policy_hash: hash });
  }

  /**
   * The canonical verdict document of a committed, publishable decision (a pass, or an advisory block published as a pass),
   * repaired when the publication at commit time did not land: the file is missing, names another sha, or still carries an
   * earlier decision on the same sha (the block a disputed re-review then passed). The document is rebuilt from the
   * decision's committed result envelope (`<stem>.result.json`, bound to the invocation and agreeing with its outcome) with
   * the classification the ledger recorded, never from the verdict sidecar beside the envelope; a decision committed before
   * envelopes existed falls back to a sidecar whose verdict agrees with the recorded outcome. A repair that writes is
   * journaled once; a document that already publishes this decision is left alone.
   */
  private repairCanonical(goal: Goal, card: Card, run: CardRun, decided: ReviewInvocation): void {
    const stem = r3Stem(decided.invocationId);
    if (stem === undefined) return;
    const reviewDir = path.join(this.reviewCheckout(run), '.review');
    const canonicalFile = path.join(reviewDir, `${card.id}.json`);
    const sha = decided.candidateSha ?? run.candidate?.sha;
    try {
      if (existsSync(canonicalFile)) {
        const current = JSON.parse(readFileSync(canonicalFile, 'utf8')) as { sha?: string; verdict?: string; invocationId?: string };
        // Intact: this sha, published as a pass, by this decision (a document from before the binding existed is kept when it is a pass for this sha).
        if (current.sha === sha && current.verdict === 'pass' && (current.invocationId === undefined || current.invocationId === decided.invocationId)) return;
      }
    } catch {
      /* unreadable: repaired below */
    }
    const readDoc = (file: string): Record<string, unknown> | undefined => {
      try {
        return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : undefined;
      } catch {
        return undefined;
      }
    };
    let verdict: Verdict | undefined;
    let source: 'envelope' | 'sidecar' | undefined;
    const envelope = this.completeEnvelope(readDoc(path.join(reviewDir, `${stem}.result.json`)), decided);
    if (envelope) {
      if (envelope.outcome === decided.outcome && envelope.verdict) {
        verdict = envelope.verdict;
        source = 'envelope';
      }
    } else {
      const raw = readDoc(path.join(reviewDir, `${stem}.json`));
      const parsed = raw ? parseVerdict(raw) : undefined;
      if (parsed && parsed.verdict === decided.outcome) {
        verdict = parsed;
        source = 'sidecar';
      }
    }
    // No agreeing document: the ship path reads the missing or stale file and refuses; the decision stays committed.
    if (!verdict || !source) return;
    try {
      this.publishCanonical(card, reviewDir, { ...verdict, sha: verdict.sha ?? sha, branch: verdict.branch ?? card.id, run_status: verdict.run_status ?? 'success' }, decided.outcome === 'block', decided.invocationId, decided.policyHash ?? envelope?.policyHash, decided.reviewer);
    } catch {
      return;
    }
    this.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { canonicalRepaired: decided.invocationId, file: canonicalFile, source } });
  }

  /** The result envelope of a formal review, written atomically (`<stem>.result.json`), naming the pool request it was admitted under. */
  private publishEnvelope(r: FormalResult, key: string, seq: number, outcome: PanelResult['outcome'], runStatus: PanelResult['runStatus'], reasons: string[], retryAfterMs: number | undefined): void {
    // The verdict the decision was classified from travels inside the envelope: a recovery classifies from it alone.
    atomicWriteJson(path.join(r.reviewDir, `${r.fileStem}.result.json`), { invocationId: r.invocationId, candidateSha: r.candidateSha, candidateDigest: r.candidateDigest, at: r.at, key, seq, outcome, runStatus, reasons, retryAfterMs, holdUntil: r.holdUntil, advisory: r.advisory, verdict: r.verdict, verdictRef: r.verdictRef, logRef: r.logRef, durationMs: r.durationMs, receiptSha256: r.receiptSha256, changedPaths: r.changedPaths, seen: r.seen, policyHash: r.policyHash, deltaPaths: r.deltaPaths });
  }

  /**
   * The pool request of a formal review is completed (or held) once, and only the request the review was admitted under:
   * a request under the same reusable key with another queue sequence belongs to a later attempt of the candidate and is
   * left alone (a recovery without a sequence, from a reservation that left no envelope, settles by key). A request already
   * completed or cancelled is left alone; one on hold whose bookkeeping did not finish (the slot still held, the pool
   * deadline not persisted) is held again with its own deadline, which `ReviewQueue.hold` applies idempotently.
   */
  private settlePoolRequest(key: string, seq: number | undefined, holdUntil: string | undefined, verdictRef: string | undefined, at: string): void {
    const request = this.queue.get(key);
    if (!request) return;
    if (seq !== undefined && request.seq !== seq) return;
    if (request.state === 'completed' || request.state === 'cancelled') return;
    if (request.state === 'retry-after') {
      if (holdUntil) this.queue.hold(key, request.retryAfter ?? holdUntil, 'reviewer reported rate limit/quota (hold bookkeeping finished on recovery)', at);
      return;
    }
    if (holdUntil) this.queue.hold(key, holdUntil, 'reviewer reported rate limit/quota', at);
    else this.queue.complete(key, verdictRef ?? 'no-verdict', at);
  }

  /** The R3 classification of a verdict document against the candidate: a stale sha or branch is never a pass. */
  private classifyFormal(card: Card, candidateSha: string, verdict: Verdict | undefined, outcome: PanelResult['outcome'], runStatus: PanelResult['runStatus'], reasons: string[]): ClassifiedVerdict {
    let classified: ClassifiedVerdict;
    if (outcome === 'quota-hold') classified = { outcome: 'quota-hold', mergeBlocking: false, runStatus: 'tool_error', reasons, stale: false };
    else if (!verdict) classified = { outcome: 'no-verdict', mergeBlocking: false, runStatus, reasons: reasons.length ? reasons : ['missing or malformed verdict; never pass'], stale: false };
    else classified = classifyVerdict(verdict, { candidateSha, tier: card.tier, gateRequired: this.config.gateRequired });
    if (verdict && verdict.branch !== card.id) classified = { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', reasons: [`stale verdict branch ${verdict.branch}`], stale: true };
    return classified;
  }

  /**
   * The result retained for a pending formal reservation of this card whose reviewer finished but whose commit did not
   * land: the complete result envelope published at completion, or a no-verdict when the reservation is older than the
   * reviewer timeout and the grace and left no envelope, together with the snapshot the reviewer received and the pool
   * request to settle (the envelope's, else the key of the reservation's own base, policy version and reviewer, never the
   * configuration current at recovery time). Undefined while the reviewer is still running.
   */
  private retainedFormalResult(goal: Goal, card: Card, persisted: CardRun, reviewDir: string): RetainedFormalResult | undefined {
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
    const readDoc = (file: string): Record<string, unknown> | undefined => {
      try {
        return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : undefined;
      } catch {
        return undefined;
      }
    };
    const at = this.clock();
    const envelope = this.completeEnvelope(readDoc(path.join(reviewDir, `${fileStem}.result.json`)), pending);
    if (!envelope) {
      if (existsSync(path.join(reviewDir, `${fileStem}.failed.json`)) && !existsSync(logRef)) return undefined;
      const since = existsSync(logRef) ? statSync(logRef).mtimeMs : Date.parse(pending.requestedAt);
      const age = existsSync(logRef) ? Date.now() - since : Date.parse(at) - since;
      // The timeout the reservation recorded, whatever the configuration says now; a reservation written before the field
      // is reconciled against the live timeout of the reviewer it names (card T0-R3-RECONCILE-TIMEOUT).
      if (age <= (pending.timeoutMs ?? this.formalReviewerFor(pending.reviewer).timeoutMs) + RECONCILE_GRACE_MS) return undefined;
      const classified = this.classifyFormal(card, candidateSha, undefined, 'no-verdict', 'malformed', [existsSync(logRef) ? 'the reviewer ran but no result envelope was published' : 'no result and no receipt within the reviewer timeout and the grace']);
      const key = reviewRequestKey({ repository: goal.repository, candidateDigest, base: pending.base, policyVersion: pending.policyVersion, reviewer: pending.reviewer });
      return { invocationId: pending.invocationId, fileStem, reviewDir, candidateSha, candidateDigest, seen: {}, decision: pending.decision, secondPass: pending.secondPass, held: pending.held, policyHash: pending.policyHash, requestedAt: pending.requestedAt, at, verdict: undefined, classified, advisory: [], logRef: existsSync(logRef) ? logRef : undefined, durationMs: 0, receiptSha256: '', reviewer: pending.reviewer, effort: pending.effort, baseSync: pending.baseSync, timeoutMs: pending.timeoutMs, retained: true, key };
    }
    // The envelope is the whole result: its outcome, status and, for a decided outcome, the verdict it was classified from.
    // The sidecar beside it is retained evidence, never read back for a decision.
    const verdictFile = path.join(reviewDir, `${fileStem}.json`);
    const verdict: Verdict | undefined = envelope.verdict ? { ...envelope.verdict, sha: envelope.verdict.sha ?? candidateSha, branch: envelope.verdict.branch ?? persisted.cardId, run_status: envelope.verdict.run_status ?? 'success' } : undefined;
    const classified = this.classifyFormal(card, candidateSha, verdict, envelope.outcome, envelope.runStatus, envelope.reasons);
    // A recovered hold keeps the deadline the envelope recorded (from its completion, never from the recovery).
    const holdUntil = classified.outcome === 'quota-hold' ? (envelope.holdUntil ?? addMs(envelope.at, envelope.retryAfterMs ?? 15 * 60 * 1000)) : undefined;
    return { invocationId: pending.invocationId, fileStem, reviewDir, candidateSha, candidateDigest, changedPaths: envelope.changedPaths, seen: envelope.seen, decision: pending.decision, secondPass: pending.secondPass, held: pending.held, policyHash: pending.policyHash ?? envelope.policyHash, deltaPaths: envelope.deltaPaths, requestedAt: pending.requestedAt, at, verdict: classified.outcome === 'quota-hold' ? undefined : verdict, classified, advisory: envelope.advisory, verdictRef: existsSync(verdictFile) ? verdictFile : undefined, logRef: existsSync(logRef) ? logRef : undefined, durationMs: envelope.durationMs, receiptSha256: envelope.receiptSha256, holdUntil, reviewer: pending.reviewer, effort: pending.effort, baseSync: pending.baseSync, timeoutMs: pending.timeoutMs, retained: true, key: envelope.key, seq: envelope.seq };
  }

  /**
   * The result envelope as published, when it is complete, bound to this reservation and consistent with itself; undefined
   * otherwise. Bound: the invocation, the candidate digest and the candidate sha the reservation pinned. Complete: the pool
   * request key the review was admitted under and the snapshot the reviewer received. Consistent: an outcome and a run
   * status of their enums that agree (a decision ran to success, a no-verdict or a hold did not), and a decided outcome
   * carrying the verdict it was classified from, that verdict agreeing with it, a non-decided one carrying none.
   */
  private completeEnvelope(doc: Record<string, unknown> | undefined, pending: ReviewInvocation): { outcome: PanelResult['outcome']; runStatus: PanelResult['runStatus']; reasons: string[]; at: string; retryAfterMs?: number; holdUntil?: string; advisory: string[]; durationMs: number; receiptSha256: string; changedPaths?: string[]; seen: Record<string, FindingSnapshot>; key: string; seq?: number; verdict?: Verdict; policyHash?: string; deltaPaths?: string[] } | undefined {
    if (!doc) return undefined;
    const outcome = doc['outcome'];
    const runStatus = doc['runStatus'];
    const at = doc['at'];
    const key = doc['key'];
    const seen = doc['seen'];
    if (doc['invocationId'] !== pending.invocationId) return undefined;
    if (doc['candidateDigest'] !== pending.candidateDigest) return undefined;
    if (doc['candidateSha'] !== (pending.candidateSha ?? pending.candidateDigest)) return undefined;
    if (typeof key !== 'string' || !key) return undefined;
    if (typeof seen !== 'object' || seen === null || Array.isArray(seen)) return undefined;
    // The hash the envelope names must be the reservation's: a recovered result never claims another applied policy; an
    // envelope from before the field names none and recovers under the reserved hash.
    const policyHash = typeof doc['policyHash'] === 'string' ? doc['policyHash'] : undefined;
    if (policyHash !== undefined && pending.policyHash !== undefined && policyHash !== pending.policyHash) return undefined;
    if (typeof outcome !== 'string' || !PreReviewOutcome.options.includes(outcome as PreReviewOutcome)) return undefined;
    if (typeof runStatus !== 'string' || !RunStatus.options.includes(runStatus as RunStatus) || typeof at !== 'string' || !Array.isArray(doc['reasons'])) return undefined;
    const decided = outcome === 'pass' || outcome === 'block';
    if (decided ? runStatus !== 'success' : runStatus === 'success') return undefined;
    // A decided outcome carries the verdict it was classified from, and that verdict agrees with it; a non-decided outcome
    // carries none. Anything else is an inconsistent artifact, never a decision.
    const verdict = doc['verdict'] !== undefined ? parseVerdict(doc['verdict']) : undefined;
    if (decided) {
      if (!verdict || verdict.verdict !== outcome) return undefined;
    } else if (doc['verdict'] !== undefined) return undefined;
    return {
      verdict,
      outcome: outcome as PanelResult['outcome'],
      runStatus: runStatus as PanelResult['runStatus'],
      reasons: (doc['reasons'] as unknown[]).filter((r): r is string => typeof r === 'string'),
      at,
      retryAfterMs: typeof doc['retryAfterMs'] === 'number' ? doc['retryAfterMs'] : undefined,
      holdUntil: typeof doc['holdUntil'] === 'string' ? doc['holdUntil'] : undefined,
      advisory: Array.isArray(doc['advisory']) ? (doc['advisory'] as unknown[]).filter((r): r is string => typeof r === 'string') : [],
      durationMs: typeof doc['durationMs'] === 'number' ? doc['durationMs'] : 0,
      receiptSha256: typeof doc['receiptSha256'] === 'string' ? doc['receiptSha256'] : '',
      changedPaths: Array.isArray(doc['changedPaths']) ? (doc['changedPaths'] as unknown[]).filter((r): r is string => typeof r === 'string') : undefined,
      seen: seen as Record<string, FindingSnapshot>,
      key,
      seq: typeof doc['seq'] === 'number' ? doc['seq'] : undefined,
      policyHash,
      deltaPaths: Array.isArray(doc['deltaPaths']) ? (doc['deltaPaths'] as unknown[]).filter((r): r is string => typeof r === 'string') : undefined,
    };
  }

  /**
   * A pending reservation whose dispatch failed before the reviewer ran (retained as `<stem>.failed.json`, no log) is
   * released here when the release at the time was refused or withheld, so the card is never left with a review in
   * flight that never ran; the reviewer is dispatched again by the admission that follows. The pool request the failed
   * dispatch was admitted under (named by the marker with its queue sequence) is cancelled first, when it is still that
   * request and still open, so the request of a reviewer that never started is never joined as a running review; a
   * cancellation that fails keeps the reservation for the next command.
   */
  private releaseFailedReservation(goal: Goal, card: Card, persisted: CardRun, reviewDir: string): CardRun {
    const markerOf = (i: ReviewInvocation) => path.join(reviewDir, `${r3Stem(i.invocationId)}.failed.json`);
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
      const request = this.queue.get(marker.key);
      if (!request || request.seq !== marker.seq || request.state === 'completed' || request.state === 'cancelled') return true;
      try {
        this.queue.cancel(marker.key, `formal review ${i.invocationId} did not run`, this.clock());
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
    const next = this.updateRun(goal.id, card.id, (current) => {
      const latest = current ?? persisted;
      released.length = 0;
      released.push(...latest.review.invocations.filter((i) => ids.has(i.invocationId) && i.outcome === 'pending'));
      return { ...latest, review: { ...latest.review, invocations: latest.review.invocations.filter((i) => !(ids.has(i.invocationId) && i.outcome === 'pending')) } };
    });
    for (const i of released) this.journal(goal.id).append({ type: 'REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { invocationId: i.invocationId, reviewer: i.reviewer, candidateDigest: i.candidateDigest, outcome: 'no-verdict', decision: 'released: the dispatch failed before the reviewer ran', findings: [], reraised: [], resolved: [], policyHash: i.policyHash } });
    return next;
  }

  /**
   * Commit a formal result (a live one, or one retained by a reservation whose commit lost the lock): the decision,
   * the findings and the state from the ledger locked at completion, the canonical document for a committed decision,
   * and the journal event.
   */
  private commitFormalResult(goal: Goal, card: Card, persisted: CardRun, r: FormalResult): { run: CardRun; classified: ClassifiedVerdict; verdict?: Verdict; advisory: string[]; verdictRef?: string; logRef?: string; durationMs: number; receiptSha256: string; reviewer: string } {
    const { invocationId, fileStem, reviewDir, candidateSha, candidateDigest, seen, verdict, classified, advisory, holdUntil, reviewer } = r;
    const after = r.at;
    const evidenceEntry = { id: r3EvidenceId(fileStem), kind: 'artifact' as const, createdAt: after, candidateDigest, note: `formal review ${reviewer} ${classified.outcome}${r.retained ? ' (committed from the retained verdict)' : ''}: ${classified.reasons.join(' | ')}`.slice(0, 500) };
    const dropReservation = (x: CardRun): ReviewLedger => ({ ...x.review, invocations: x.review.invocations.filter((i) => i.invocationId !== invocationId) });
    // The held findings this decision re-raises, from the set fixed at dispatch (card T1-EFF-R3-PROGRESS-2; a reservation
    // written before the field is judged on the record at completion); a base-sync decision keeps the second-block stop.
    // Only a finding that blocks under the active gate can repeat: without gateRequired a standards-only re-raise is a second
    // opinion and never stops the card for a ruling.
    const blocking = (reasons: string[]) => (this.config.gateRequired ? reasons : reasons.filter((x) => /^\s*\[spec\]/i.test(x)));
    const repeated = (latest: CardRun): string[] | undefined => (r.baseSync ? undefined : verdict ? repeatedFindings(blocking(citedReasonsOf(verdict, r.changedPaths)), r.held ?? heldFindings(latest.findings, seen)) : []);
    const result = { classified, verdict, advisory, verdictRef: r.verdictRef, logRef: r.logRef, durationMs: r.durationMs, receiptSha256: r.receiptSha256 };
    // The decision (counters and action), the finding round and the resulting state are computed from the ledger
    // locked at completion, so a decision another completion recorded meanwhile is counted, never overwritten.
    let decision: LedgerDecision | undefined;
    const pin = this.pinDecided(classified.outcome, this.reviewCheckout(persisted), candidateSha);
    // The identities of the cited reasons, read before the lock (card T1-FINDING-IDENTITY); a pass cites nothing.
    const identities = verdict && (classified.outcome === 'block-defect' || classified.outcome === 'block-advisory') ? this.findingIdentities(this.reviewCheckout(persisted), candidateSha, citedReasonsOf(verdict, r.changedPaths)) : {};
    const committed = this.commitReviewed(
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
          const rec = recordReviewOutcome(dropReservation(latest), { invocationId, candidateDigest, candidateSha, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer, requestedAt: r.requestedAt, ...(r.secondPass ? { secondPass: true } : {}), verdictRef: r.verdictRef, holdUntil, mergeBlocking: classified.mergeBlocking, policyHash: r.policyHash, ...(r.effort ? { effort: r.effort } : {}), ...(r.baseSync ? { baseSync: true } : {}), ...(r.timeoutMs ? { timeoutMs: r.timeoutMs } : {}), ...(r.decision ? { decision: r.decision } : {}), ...(r.held ? { held: r.held } : {}), ...(advisory.length ? { advisory } : {}) }, classified, verdict, 0, repeated(latest), admittedDecisions(latest.continuations));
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
                  next = { ...next, state: 'REVIEW_FIX', effort, dodReceipt: undefined, blocker: undefined, blockedReceipt: this.keepReceipt(x, { stage: 'formal', candidateSha }) };
                  break;
                }
                case 'stop-review': {
                  const stop = makeStop('review', this.withContest(rec.decision.detail, next.findings), this.reviewNextAction(card.id, next.review, 'return the retained verdict evidence for human adjudication; no counter reset'), { at: after, global: false });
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
        this.publishCanonical(card, reviewDir, verdict, classified.outcome === 'block-advisory', invocationId, r.policyHash, reviewer);
        publication = { published: true };
      } catch (err) {
        // The decision is committed either way: the event below records that the document did not land, and the gate
        // repairs it from the envelope before the ship (`repairCanonical`).
        publication = { published: false, error: (err as Error).message };
      }
    }
    // The owed REVIEW_DECIDED is appended after the commit, with the publication this command alone knows (card T0-JOURNAL-FAULT-EVENTS).
    this.deliverOwed(goal, card, committed.run, { keys: [committed.owedKey], extra: { canonicalPublished: publication?.published, publicationError: publication?.error } });
    return { run: committed.run, ...result, reviewer };
  }

  /**
   * Commit a review result under the card-run lock, from the record as persisted at that moment, in this order:
   * a stopped run keeps the result as evidence only and releases the reservation; a reservation released meanwhile
   * (abandoned by the gate) is never resurrected; the owner's lease is renewed and fenced before anything is written
   * (a review can outlast the lease TTL; a lost lease releases the reservation and stops the run); the findings and
   * the decision are computed from the locked record; a result for a candidate the author replaced meanwhile is
   * recorded as history without touching the newer candidate's receipts, effort or state.
   */
  private commitReviewed(goal: Goal, card: Card, expected: CardRun, input: CommitReviewInput, now: string): { run: CardRun; found: RecordFindingsResult; status: CommitReviewStatus; owedKey: string } {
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
        this.renewOwnLease(card.id, latest, now);
        try {
          this.leases.fence(resourceKeys.card(this.repo.key, card.id), latest.ownerGeneration, currentActor(), now);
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
    const run = this.updateRun(goal.id, card.id, (persisted) => {
      const next = change(persisted);
      const event = input.event(outcome.status, found);
      const entry = this.owe(goal, event.type, event.data);
      owedKey = entry.key;
      return { ...next, journalOwed: this.owedWith(goal.id, persisted ?? expected, entry) };
    });
    if (outcome.status === 'stopped') this.journal(goal.id).append({ type: 'CARD_STATE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { from: run.state, to: 'STOP', reason: 'a stop was saved while the review result was being committed; the result is kept as evidence only' } });
    return { run, found, status: outcome.status, owedKey };
  }

  /**
   * The pre-reviewer to dispatch for a candidate (card T0-R2-FALLBACK), the R2 twin of `formalReviewerNow`: the primary
   * unless it holds an unexpired quota hold, then the configured fallback unless it holds one too. With both held,
   * `waitUntil` is the earlier hold and `cfg` the reviewer whose hold clears first. With a fallback, a reviewer's hold is its
   * latest round of the card on any candidate, since a quota belongs to the reviewer and a repaired candidate has no round
   * of its own yet; without one it is the latest round of the cycle on the candidate, as before the fallback existed.
   */
  private preReviewerNow(run: CardRun, candidateDigest: string | undefined, now: string): { cfg: PreReviewer; waitUntil?: string } {
    const primary = this.config.preReview;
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

  /**
   * Whether a review invocation or pre-review round is a decision of the current candidate in the same-candidate rules (card
   * T1-CARD-AMEND): its digest is the candidate's, or its commit is and no amendment of the run invalidated `review`; once one
   * has, a record under an earlier digest of the same commit belongs to an earlier candidate. No record is rewritten.
   */
  private ofCurrentCandidate(run: CardRun, entry: { candidateSha?: string; candidateDigest: string }, candidateSha: string, candidateDigest: string): boolean {
    if (entry.candidateDigest === candidateDigest) return true;
    return (entry.candidateSha ?? entry.candidateDigest) === candidateSha && !run.amendments.some((a) => a.invalidated.includes('review'));
  }

  /** The R2 guards over one record: stop, an in-flight round, a quota hold, exhausted rounds, the same-candidate rule. Returns the round numbering and the pre-reviewer to run. */
  private preReviewAdmission(current: CardRun, card: Card, candidateSha: string, candidateDigest: string, now: string): { cycle: number; round: number; attemptNo: number; reviewer: PreReviewer } {
    const cfg = this.config.preReview;
    if (current.stop || current.state === 'STOP') throw new Error(`card run is stopped (${current.stop?.reason ?? 'STOP'}); no review may run: ${current.stop?.nextAction ?? 'resolve the stop first'}`);
    // As for R3 (`formalAdmission`): a candidate that passed by ruling takes no pre-review round, so none can be in flight or block it (card T1-REVIEW-RULE-SHIP).
    if (this.ruledPass(current)) throw new Error(`candidate ${candidateSha.slice(0, 12)} passed by ruling; no review may run: ship it with \`aidlc card next ${card.id}\``);
    const cycle = current.review.substantiveBlocks; // an R3 block restarts the pre-review cycle; an R3 pass does not
    const forCandidate = current.preReview.rounds.filter((r) => this.ofCurrentCandidate(current, r, candidateSha, candidateDigest));
    const inFlight = this.inFlight(current, 'pre');
    if (inFlight) throw new Error(inFlight);
    const rounds = current.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome !== 'pending');
    const pendingInCycle = current.preReview.rounds.filter((r) => r.cycle === cycle && r.outcome === 'pending').length;
    const { cfg: reviewer, waitUntil } = this.preReviewerNow(current, candidateDigest, now);
    if (waitUntil) throw new Error(`pre-reviewer ${reviewer.reviewer} is on a quota hold until ${waitUntil}; do not re-run before it clears`);
    // The rounds cap holds whatever the dispositions: exhausted rounds are decided by the gate (STOP, or the hand-off to R3).
    const blocksSoFar = rounds.filter((r) => r.outcome === 'block').length;
    if (blocksSoFar >= cfg.rounds) throw new Error(`the pre-review rounds of cycle ${cycle} are exhausted (${blocksSoFar}/${cfg.rounds} blocks); run \`aidlc card next ${card.id}\`: the gate stops the card or hands the residual findings to R3, it never dispatches another round`);
    // Same-candidate rule, keyed by the committed sha (`ofCurrentCandidate`): a pass stays valid; a block is re-reviewed unchanged only with every finding disputed.
    const lastDecided = [...forCandidate].reverse().find((r) => r.outcome === 'pass' || r.outcome === 'block');
    if (lastDecided?.outcome === 'pass') throw new Error(`candidate ${candidateSha.slice(0, 12)} already holds a pre-review pass (round ${lastDecided.round} of cycle ${lastDecided.cycle}); run \`aidlc card next ${card.id}\` instead of another round`);
    if (lastDecided?.outcome === 'block') {
      const answered = this.blockAnswered(current, { stage: 'pre', cycle: lastDecided.cycle, round: lastDecided.round });
      if (!answered.answered) throw new Error(this.sameCandidateRefusal(card, candidateSha, `pre-review round ${lastDecided.round}`, answered.open));
    }
    return { cycle, round: rounds.filter((r) => r.outcome === 'pass' || r.outcome === 'block').length + pendingInCycle + 1, attemptNo: forCandidate.length + 1, reviewer };
  }

  /** R2: run the configured pre-reviewer on the committed candidate and record the round. */
  async preReview(goal: Goal, card: Card, run: CardRun): Promise<{ run: CardRun; result: PanelResult; round: PreReviewRound }> {
    const primary = this.config.preReview;
    // Guards, prior findings and the snapshot come from the persisted run, never from the caller's copy.
    const persisted = this.store.getCardRun(goal.id, card.id) ?? run;
    // R4: an owed event a lost append left is journaled before the round is reserved or refused (card T0-JOURNAL-FAULT-EVENTS).
    this.deliverOwed(goal, card, persisted);
    if (!primary.command.length) throw new Error('preReview.command is not configured (aidlc.config.json)');
    if (persisted.stop || persisted.state === 'STOP') throw new Error(`card run is stopped (${persisted.stop?.reason ?? 'STOP'}); no review may run: ${persisted.stop?.nextAction ?? 'resolve the stop first'}`);
    // The contract gate (card T0-CONTRACT-GATE-2 R3) after the stop refusal, before the round is reserved; it is asked again
    // on the record locked for the reservation (R5).
    const gate = this.contractGate(card, persisted);
    if (gate) throw new Error(gate);
    const now = this.clock();
    const cwd = this.reviewCheckout(persisted);
    this.refuseDirtyCandidate(persisted, cwd);
    const baseRef = persisted.base?.oid ?? this.config.base;
    const candidateSha = this.pinnedCandidate(persisted, cwd);
    const candidateDigest = persisted.candidate?.digest ?? candidateSha;
    // The primary, or its fallback while the primary holds (card T0-R2-FALLBACK); re-checked on the locked record below.
    const cfg = this.preReviewAdmission(persisted, card, candidateSha, candidateDigest, now).reviewer;
    const capName = cfg.reviewer === primary.reviewer ? 'preReview.maxDiffBytes' : 'preReview.fallback.maxDiffBytes';
    const reviewPolicy = this.reviewPolicy();
    const hash = policyHash(reviewPolicy);
    // The learned invariants are a prompt input like the policy and the diff: read here, with everything else this dispatch
    // sends, before its first mutation (T1-REVIEW-INPUTS), so a lesson written later never changes what the reviewer receives.
    const lessons = reviewLessons(this.lessonsFile());
    // A diff above the cap is refused here, before the reservation: no round, receipt or event records it (R7).
    const { changedPaths, diff } = collectCandidateDiff(this.runner, cwd, baseRef, cfg.maxDiffBytes, this.repo.isGit ? candidateSha : 'HEAD', capName);
    if (!diff.trim()) throw new Error(`no committed candidate diff against ${baseRef} in ${cwd}; commit the candidate first`);
    // The changed lines a [pre-existing] reason is judged against (card T1-REVIEW-PRE-EXISTING), from the diff the reviewer receives; an R2 angle rerun on the fallback reads them too.
    const changedLines = changedLineRanges(diff, changedPaths);
    // `{effort}` in the fallback's argv expands to the level its policy selects over the collected diff, as for R3; the primary
    // has no effort policy, and its argv is dispatched as before.
    const effort = cfg.reviewer !== primary.reviewer && cfg.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(cfg.effort, diff, changedPaths) : undefined;
    // The delta since the candidate the stage last decided on (R9), collected before the lock and bound to that decision under it.
    const since = this.lastReviewedSha(persisted, 'pre');
    const delta = since ? this.collectDelta(cwd, since, candidateSha, cfg.maxDiffBytes, capName) : undefined;
    // The in-round fallback (card T1-EFF-R2-ANGLE-FALLBACK): a round on the primary hands the panel preReview.fallback when one
    // is configured and the diff and the delta fit its cap, so an angle without a verdict reruns on it; otherwise the round runs
    // as before and nothing is refused.
    const fallbackCfg = cfg.reviewer === primary.reviewer ? preReviewFallbackSettings(primary) : undefined;
    const angleFallback = fallbackCfg && [diff, delta?.diff ?? ''].every((text) => Buffer.byteLength(text, 'utf8') <= fallbackCfg.maxDiffBytes) ? fallbackCfg : undefined;
    const fallbackEffort = angleFallback?.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(angleFallback.effort, diff, changedPaths) : undefined;
    const reviewDir = path.join(cwd, '.review');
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
    this.updateRun(goal.id, card.id, (locked) => {
      const current = locked ?? persisted;
      this.refuseAmendedContract(card, current);
      this.refuseReplacedCandidate(current, card, 'pre', candidateSha, candidateDigest);
      this.refuseChangedCheckout(current, cwd, candidateSha);
      const admitted = this.preReviewAdmission(current, card, candidateSha, candidateDigest, now);
      // The reviewer is re-read on the locked record at the clock of the lock: a hold recorded, or one that expired while the
      // diff was collected, since the first read hands the dispatch back.
      const atLock = this.preReviewerNow(current, candidateDigest, this.clock()).cfg.reviewer;
      if (atLock !== cfg.reviewer) throw new Error(`the pre-reviewer changed since the first read (${cfg.reviewer}, now ${atLock}: a hold was recorded or cleared meanwhile); run the command again`);
      numbering = { cycle: admitted.cycle, round: admitted.round, attemptNo: admitted.attemptNo };
      if (this.lastReviewedSha(current, 'pre') !== since) throw new Error('a pre-review round was decided since the delta was collected; run the command again');
      if (current.ownerGeneration !== undefined) {
        this.renewOwnLease(card.id, current, now);
        this.leases.fence(resourceKeys.card(this.repo.key, card.id), current.ownerGeneration, currentActor(), now);
      }
      fileStem = `${card.id}.pre.${numbering.cycle}.${numbering.round}.${numbering.attemptNo}.${randomUUID().slice(0, 8)}`;
      reservation = { round: numbering.round, cycle: numbering.cycle, reviewer: cfg.reviewer, candidateDigest, candidateSha, requestedAt: now, durationMs: 0, outcome: 'pending', reasons: [], reservationId: fileStem, policyHash: hash, advisory: [], ...(effort ? { effort } : {}), ...(primary.fallback ? { timeoutMs: cfg.timeoutMs } : {}), ...(angleFallback ? { fallbackTimeoutMs: angleFallback.timeoutMs } : {}) };
      priorFindings = this.priorFindingsFor(current);
      seen = this.findingsSnapshot(current);
      return { ...current, preReview: { ...current.preReview, rounds: [...current.preReview.rounds, reservation] } };
    });
    if (!reservation) throw new Error('pre-review round not reserved');
    const reserved: PreReviewRound = reservation;
    const { cycle, round, attemptNo } = numbering;
    const dropReservation = () => this.updateRun(goal.id, card.id, (locked) => ({ ...(locked ?? persisted), preReview: { ...(locked ?? persisted).preReview, rounds: (locked ?? persisted).preReview.rounds.filter((r) => r.reservationId !== fileStem) } }));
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
      // Each reviewer's prompt follows its own argv: a prompt passed in argv carries no diff.
      const promptsFor = (command: string[]) => (perspective?: string) => buildReviewPrompt({ stage: 'pre', includeDiff: !command.some((a) => a.includes('{instructions}')), perspective, reviewPolicy, lessons, coverage, card, base: baseRef, head: candidateSha, changedPaths, diff, priorFindings, delta, round, maxRounds: Math.max(cfg.rounds, round) });
      const vars = { cwd, base: baseRef, head: candidateSha, card: card.id };
      const fallback = angleFallback ? { command: angleFallback.command, reviewer: angleFallback.reviewer, timeoutMs: angleFallback.timeoutMs, shell: angleFallback.shell, answerMarker: angleFallback.answerMarker, vars: { ...vars, ...(fallbackEffort ? { effort: fallbackEffort } : {}) }, promptFor: promptsFor(angleFallback.command) } : undefined;
      try {
        result = await runReviewPanel({ runner: this.asyncRunner, command: cfg.command, perspectives: cfg.perspectives, promptFor: promptsFor(cfg.command), vars: { ...vars, ...(effort ? { effort } : {}) }, cwd, timeoutMs: cfg.timeoutMs, shell: cfg.shell, reviewDir, fileStem, head: candidateSha, reviewer: cfg.reviewer, changedPaths, changedLines, policyHash: hash, coverage: coverage ? { expected: card.acceptance.length } : undefined, answerMarker: cfg.answerMarker, fallback });
      } catch (err) {
        // The failure is retained next to the reservation first (no lock needed), so the gate drops the round at once even
        // when the drop below is refused; neither masks the panel's own error.
        try {
          mkdirSync(reviewDir, { recursive: true });
          writeFileSync(path.join(reviewDir, `${fileStem}.failed.json`), JSON.stringify({ reservationId: fileStem, candidateSha, at: this.clock(), error: (err as Error).message }, null, 2) + '\n', 'utf8');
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
    const after = this.clock();
    // Timed from the clock after the run: a review can outlast the hold it reports.
    const holdUntil = result.outcome === 'quota-hold' ? addMs(after, result.retryAfterMs ?? 15 * 60 * 1000) : undefined;
    // A rerun angle records the fallback that decided it and its primary run (card T1-EFF-R2-ANGLE-FALLBACK).
    const perspectives = result.perspectives.map((p) => ({ name: p.perspective, outcome: p.outcome, runStatus: p.runStatus, reasons: p.reasons, durationMs: p.durationMs, verdictRef: p.verdictRef, receiptSha256: p.receiptSha256, ...(p.fallback ? { fallback: { reviewer: p.fallback.reviewer, ...(fallbackEffort ? { effort: fallbackEffort } : {}), primaryRunStatus: p.fallback.primaryRunStatus, primaryReceiptSha256: p.fallback.primaryReceiptSha256 } } : {}) }));
    const fallbackAngles = perspectives.flatMap((p) => (p.fallback ? [{ name: p.name, outcome: p.outcome, reviewer: p.fallback.reviewer, ...(p.fallback.effort ? { effort: p.fallback.effort } : {}), primaryRunStatus: p.fallback.primaryRunStatus }] : []));
    const record: PreReviewRound = { ...reserved, durationMs: result.durationMs, outcome: result.outcome, runStatus: result.runStatus, reasons: result.reasons, advisory: result.advisory ?? [], verdictRef: result.verdictRef, receiptSha256: result.receiptSha256, holdUntil, perspectives, coverage: result.coverage };
    const evidenceEntry = { id: `pre-review-${cycle}-${round}-${attemptNo}`, kind: 'artifact' as const, createdAt: after, candidateDigest, note: `pre-review ${cfg.reviewer}${effort ? ` (effort ${effort})` : ''} ${result.outcome}: ${result.reasons.join(' | ')}`.slice(0, 500) };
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
    const committed = this.commitReviewed(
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
              next = { ...next, state: 'BUILD', effort, dodReceipt: undefined, blocker: undefined, blockedReceipt: this.keepReceipt(current, { stage: 'pre', cycle, round, candidateSha }) };
            }
            return next;
          },
        }),
        event: (status, found) => ({ type: 'PRE_REVIEW_DECIDED', data: { cycle, round, reviewer: cfg.reviewer, candidateDigest, outcome: result.outcome, decision: discardedDecision(status), runStatus: result.runStatus, reasons: result.reasons, advisory: result.advisory ?? [], findings: found.raised, reraised: found.reraised, resolved: found.resolved, verdictRef: result.verdictRef, receiptSha256: result.receiptSha256, durationMs: record.durationMs, holdUntil, perspectives: perspectives.map((p) => `${p.name}:${p.outcome}`), policyHash: hash, coverage: record.coverage, ...(record.effort ? { effort: record.effort } : {}), ...(fallbackAngles.length ? { fallbackAngles } : {}) } }),
      },
      after,
    );
    const { run: saved } = committed;
    this.deliverOwed(goal, card, saved, { keys: [committed.owedKey] });
    return { run: saved, result, round: record };
  }

  /**
   * Pool admission in queue order, for this card's own request only (card T0-REVIEW-ADMIT-FOREIGN). A stale request of
   * this same card ahead of it (an earlier candidate that never ran, left by a refused admission) is superseded; another
   * requester's request ahead is waited for (`behind`).
   */
  private admitReview(goal: Goal, card: Card, key: string, now: string, pool: string = goal.reviewPool): ReturnType<ReviewQueue['admit']> {
    const requester = `${goal.id}:${card.id}`;
    let admit = this.queue.admit(pool, currentActor(), now, key);
    for (let guard = 0; admit.status === 'behind' && admit.ahead.requesters.every((r) => r === requester) && guard < 10; guard += 1) {
      this.queue.complete(admit.ahead.key, 'superseded by a newer candidate of the same card', now);
      admit = this.queue.admit(pool, currentActor(), now, key);
    }
    return admit;
  }

  /**
   * The changed lines a ship-path document's [pre-existing] reasons are judged against (card T1-REVIEW-PRE-EXISTING): the
   * candidate diff against the run's base, pinned to the candidate, under `formalReview.maxDiffBytes`, collected only for a
   * document that carries the tag. A failed, empty or oversized collection returns none, so the tag is ignored and the document is
   * classified as it was before.
   */
  private shipChangedLines(run: CardRun, verdict: Verdict): ChangedLines | undefined {
    const reasons = [...verdict.reasons, ...(verdict.axes?.spec?.reasons ?? []), ...(verdict.axes?.standards?.reasons ?? [])];
    if (!reasons.some((r) => PRE_EXISTING_TAG.test(r))) return undefined;
    try {
      const head = this.repo.isGit && run.candidate?.sha ? run.candidate.sha : 'HEAD';
      const { changedPaths, diff } = collectCandidateDiff(this.runner, this.reviewCheckout(run), run.base?.oid ?? this.config.base, this.config.formalReview.maxDiffBytes, head, 'formalReview.maxDiffBytes');
      // A diff with no hunk text (an empty answer from git) reads nothing: no map, so the tag is ignored and a block stands.
      return diff.trim() ? changedLineRanges(diff, changedPaths) : undefined;
    } catch {
      return undefined;
    }
  }

  applyShipResult(goal: Goal, card: Card, run: CardRun, result: ShipResult, operationId: string, reviewKey: string, candidateDigest: string, bindings: { policyHash?: string; deltaPaths?: string[] } = {}, resume?: number): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    const verdictInfo = this.shipPath.readVerdict(card.id);
    // R10 on the ship path: the document is classified with its tagged reasons moved to advisory notes (a block carried only
    // by [question] or [suggestion] reasons, or by [pre-existing] reasons on unchanged lines, is a pass with the notes, no block
    // consumed); the artifact identity below keeps the document as written.
    const stripped = verdictInfo.verdict ? stripAdvisoryTags(verdictInfo.verdict, this.shipChangedLines(run, verdictInfo.verdict)) : undefined;
    const shipVerdict = stripped?.verdict;
    const shipAdvisory = stripped?.advisory ?? [];
    const classified = classifyVerdict(shipVerdict, { candidateSha: run.candidate?.sha, tier: card.tier, gateRequired: this.config.gateRequired, receipt: result.receipt });
    const invocationId = `ship:${operationId}`;
    let review = run.review;
    let reviewDecision: ReturnType<typeof recordReviewOutcome>['decision'] | undefined;
    // The document the command-run formal reviewer already decided for this candidate, re-read by the ship
    // path, is the same artifact and never a second decision; any other ship review outcome is recorded.
    const formal = this.config.formalReview;
    const commandReviewers = formal.command.length ? this.formalReviewerNames() : undefined;
    const decidedByCommand = commandReviewers !== undefined && run.review.invocations.some((i) => commandReviewers.has(i.reviewer) && i.candidateDigest === candidateDigest && (i.outcome === 'pass' || i.outcome === 'block'));
    const rawDoc = (() => {
      try {
        return verdictInfo.raw ? (JSON.parse(verdictInfo.raw) as { reviewer?: string; sha?: string; policy_hash?: unknown }) : undefined;
      } catch {
        return undefined;
      }
    })();
    // The hash the document names is the hash of the policy its reviewer applied (R8); a document naming none is bound to the
    // policy in force at dispatch (only a record from before the field carries none).
    const shipPolicyHash = typeof rawDoc?.policy_hash === 'string' ? rawDoc.policy_hash : bindings.policyHash;
    const last = run.review.lastVerdict;
    // Identity is the document itself: same reviewer (when the raw document names one), same sha, same verdict and
    // reasons as the command's recorded decision (an advisory block is published as a pass with `advisory`).
    const commandVerdict = last?.verdict === 'block' && !classifyVerdict(last, { candidateSha: run.candidate?.sha, tier: card.tier, gateRequired: this.config.gateRequired }).mergeBlocking ? 'pass' : last?.verdict;
    const commandReasons = commandVerdict === 'pass' ? [] : (last?.reasons ?? []);
    const sameArtifact =
      decidedByCommand &&
      last !== undefined &&
      verdictInfo.verdict !== undefined &&
      verdictInfo.verdict.sha === run.candidate?.sha &&
      (!rawDoc || (rawDoc.reviewer !== undefined && commandReviewers?.has(rawDoc.reviewer) === true && rawDoc.sha === run.candidate?.sha)) &&
      verdictInfo.verdict.verdict === commandVerdict &&
      JSON.stringify(verdictInfo.verdict.reasons) === JSON.stringify(commandReasons);
    // The canonical document of a pass by ruling (`publishRuled`), re-read by the ship path, is that ruled pass and never a
    // new decision: a ship pass recorded after it would become the candidate's latest decision and hide it (card T1-REVIEW-RULE-SHIP).
    const ruled = this.ruledPass(run);
    const ruledArtifact = ruled !== undefined && verdictInfo.verdict?.verdict === 'pass' && verdictInfo.verdict.sha === run.candidate?.sha && (!rawDoc || (rawDoc.reviewer === ruled.reviewer && rawDoc.sha === run.candidate?.sha));
    // Record a substantive decision only when a verdict exists or the ship outcome is review-related; a
    // merge without a readable verdict is noted as evidence, never counted as a decision or a retry.
    // A ship-path verdict file re-read for the same candidate (a CI retry re-reading an unchanged advisory verdict) is the
    // same decision: it is recorded once.
    const artifactDigest = verdictInfo.verdict ? createHash('sha256').update(JSON.stringify(verdictInfo.verdict)).digest('hex') : undefined;
    const standingFor = (ledger: ReviewLedger): ReviewInvocation | undefined => (artifactDigest !== undefined ? [...ledger.invocations].reverse().find((i) => i.candidateDigest === candidateDigest && i.artifactDigest === artifactDigest && (i.outcome === 'pass' || i.outcome === 'block')) : undefined);
    // A resume (`resume`, card T0-SHIP-CI-WAIT-RESUME R4) records no review decision and makes no pool step.
    if (resume === undefined && !sameArtifact && !ruledArtifact && (verdictInfo.verdict || ['review-blocked', 'review-no-verdict'].includes(result.outcome))) {
      // The decision, its counters and its findings are recorded in one locked update against the record as it is at
      // completion: a failure after the write leaves a consistent ledger, and the same artifact (a CI retry re-reading an
      // unchanged verdict, a replay of this operation) is never a second decision or a second finding. The ship-path
      // reviewer receives no prompt, so it delivered no findings: a re-raise answers no dispute and a pass resolves nothing.
      let rec: ReturnType<typeof recordReviewOutcome> | undefined;
      let recorded = false;
      let found: RecordFindingsResult = { findings: run.findings, raised: [], reraised: [], resolved: [] };
      const pin = this.pinDecided(classified.outcome, this.reviewCheckout(run), run.candidate?.sha);
      const identities = shipVerdict && (classified.outcome === 'block-defect' || classified.outcome === 'block-advisory') ? this.findingIdentities(this.reviewCheckout(run), run.candidate?.sha, citedReasonsOf(shipVerdict)) : {};
      const locked = this.updateRun(goal.id, card.id, (persisted) => {
        const current = persisted ?? run;
        rec = undefined;
        recorded = false;
        found = { findings: current.findings, raised: [], reraised: [], resolved: [] };
        if (standingFor(current.review)) return current;
        rec = recordReviewOutcome(current.review, { invocationId, candidateDigest, candidateSha: run.candidate?.sha, artifactDigest, base: this.config.base, policyVersion: this.config.reviewPolicyVersion, reviewer: this.config.reviewer, requestedAt: now, mergeBlocking: classified.mergeBlocking, policyHash: shipPolicyHash, ...(shipAdvisory.length ? { advisory: shipAdvisory } : {}) }, classified, shipVerdict, verdictInfo.rounds !== undefined ? Math.max(0, verdictInfo.rounds - current.review.scriptCounter) : 0);
        recorded = rec.ledger.invocations.length > current.review.invocations.length;
        if (!recorded) return current;
        // Findings of a ship-path decision: every cited reason of a block (root or axis, advisory included), ids allocated on
        // the locked record (a dispute saved during the ship is kept).
        const decidedOutcome = classified.outcome === 'block-defect' || classified.outcome === 'block-advisory' ? 'block' : classified.outcome === 'pass' ? 'pass' : 'no-verdict'; // a routed skip decides nothing about the findings
        const input: RecordFindingsInput = { stage: 'formal', round: rec.ledger.substantiveDecisions, candidateSha: run.candidate?.sha, at: now, outcome: decidedOutcome, reasons: decidedOutcome === 'block' && shipVerdict ? citedReasonsOf(shipVerdict) : [], advisory: classified.outcome === 'block-advisory', seen: {}, deltaPaths: bindings.deltaPaths, identities };
        found = recordFindings(current.findings, input);
        return { ...current, review: rec.ledger, findings: found.findings };
      });
      run = { ...run, review: locked.review, findings: locked.findings };
      review = locked.review;
      const standing = standingFor(review);
      // The ledger's standing decision for an artifact already recorded decides again; nothing new is recorded.
      reviewDecision = rec ? rec.decision : standing ? (standing.outcome === 'block' && classified.mergeBlocking ? decideStanding(review, classified) : { action: 'proceed-merge' }) : undefined;
      if (recorded && rec) this.journal(goal.id).append({ type: 'REVIEW_DECIDED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { invocationId, outcome: classified.outcome, mergeBlocking: classified.mergeBlocking, decision: rec.decision.action, runStatus: classified.runStatus, findings: found.raised, reraised: found.reraised, resolved: found.resolved, advisory: shipAdvisory, policyHash: shipPolicyHash, ...pin } });
    }
    // The queue slot and the operation are settled before the outcome is applied. Only a review-no-verdict outcome holds the
    // pool on a quota message: the receipt is the output of the whole ship command (git, gh, the CI gate log), so any other
    // outcome settles its request whatever quota words it carries, and a merged or CI-red ship never leaves its request held.
    let holdUntil = new Date(Date.parse(now) + 15 * 60 * 1000).toISOString();
    if (resume !== undefined) {
      // A resume made no review request (R4): there is none to settle.
    } else if (result.outcome === 'review-no-verdict' && classified.outcome === 'quota-hold') {
      this.queue.hold(reviewKey, holdUntil, 'reviewer reported rate limit/quota', now);
      // The pool can keep a later reset than this hold (issue 54): the wait below names the hold the pool keeps.
      holdUntil = this.queue.heldUntil(goal.reviewPool, holdUntil, now);
      this.journal(goal.id).append({ type: 'REVIEW_HOLD', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { key: reviewKey } });
    } else if (result.outcome === 'unclassified' && result.receipt.timedOut) {
      this.queue.markLost(reviewKey, 'ship timed out; look up the review before releasing the slot');
    } else {
      this.queue.complete(reviewKey, verdictInfo.file ?? 'no-verdict', now);
    }
    const evidenceEntry = { id: `ship-${operationId}`, kind: 'artifact' as const, createdAt: now, candidateDigest, note: `ship ${result.outcome}: ${result.sentinels.join(' ')}`.slice(0, 500) };
    // The outcome is applied to the record locked at that moment, never to the snapshot the ship was issued from: a
    // dispute or a decision recorded during the ship survives, and a candidate recorded meanwhile (a new attempt during
    // a long ship) or a stop saved meanwhile is never overwritten by the shipped candidate's outcome. That outcome is then
    // history: the decision, the findings, the evidence and the operation result stay with the shipped candidate and the
    // run is left where the newer candidate or the stop put it.
    // The patch of each outcome is computed from the locked record (its ledger, receipts and effort as they are at that
    // moment, a decision or a failed check recorded meanwhile included); the ledger written in the decision transaction
    // above is never replaced by the copy captured then.
    const history = { superseded: false, stopped: false, newer: 'none' };
    const finish = (patchOf: (latest: CardRun) => Partial<CardRun>, then: (saved: CardRun) => { run: CardRun; directive: CardDirective }): { run: CardRun; directive: CardDirective } => {
      const saved = this.updateRun(goal.id, card.id, (current) => {
        const latest = current ?? run;
        const evidence = [...latest.evidence, evidenceEntry];
        if ((latest.candidate?.digest ?? 'unknown') !== candidateDigest) {
          history.superseded = true;
          history.newer = latest.candidate?.digest?.slice(0, 12) ?? 'none';
          return { ...latest, evidence };
        }
        if (latest.stop || latest.state === 'STOP') {
          history.stopped = true;
          return { ...latest, evidence };
        }
        // A resume result other than these three ends the CI wait (card T0-SHIP-CI-WAIT-RESULTS R1).
        const endsWait = resume !== undefined && !['ci-timeout', 'review-blocked', 'review-no-verdict'].includes(result.outcome);
        return { ...latest, ...patchOf(latest), ...(endsWait ? { ciWait: undefined } : {}), evidence };
      });
      if (!history.superseded && !history.stopped) return then(saved);
      const why = history.superseded ? `candidate ${candidateDigest.slice(0, 12)} was replaced by ${history.newer}` : `the card run was stopped (${saved.stop?.reason ?? 'STOP'})`;
      const status = result.outcome === 'merged' || result.outcome === 'merge-unconfirmed' || result.outcome === 'effect-unknown' ? 'UNKNOWN' : 'failed';
      this.ops.markResult(operationId, status, { evidenceRef: `ship-${operationId}`, error: `ship ${result.outcome}: ${why} while the ship was in flight` }, now);
      this.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId, status, outcome: result.outcome, superseded: history.superseded, stoppedMeanwhile: history.stopped } });
      const merged = status === 'UNKNOWN' ? ', and its merge is an unresolved operation to reconcile' : '';
      if (history.stopped) {
        const stop = saved.stop ?? makeStop('card', `stopped while the ship was in flight; the ship result (${result.outcome}) is history${merged}`, 'inspect the card run record', { at: now, global: false });
        return { run: saved, directive: { kind: 'stop', cardId: card.id, stop, narration: `${stop.detail}. The ship result (${result.outcome}) is recorded as history for candidate ${candidateDigest.slice(0, 12)}${merged}.` } };
      }
      return { run: saved, directive: { kind: 'wait', cardId: card.id, on: 'candidate-changed', pollSeconds: 0, narration: `The candidate changed while the ship was in flight (${candidateDigest.slice(0, 12)} shipped, ${history.newer} recorded meanwhile): the ship result (${result.outcome}) is recorded as history for the shipped candidate${merged}; run \`aidlc card next ${card.id}\` for the current candidate.` } };
    };

    if (result.outcome === 'merged' || result.outcome === 'merge-unconfirmed') {
      // An exit 0 without the adapter's merge contract (card T0-EXIT-ZERO-NOT-MERGED) is reconciled, never read as a merge:
      // gh's PR view decides when gh answers, the merge token only when it does not, and a PR gh reads as not merged at the
      // candidate stops the card.
      const unconfirmed = result.outcome === 'merge-unconfirmed';
      const token = this.shipPath.readMergeToken(card.id);
      const pr = result.prNumber ?? token?.mergedPr;
      // The PR as GitHub reports it: the merge check when the token does not settle it, and the facts of a verified merge.
      let view: PrInfo | undefined;
      if (pr && this.config.repository) {
        try {
          view = this.gh.prView(this.config.repository, pr, this.repo.mainRoot);
        } catch {
          view = undefined;
        }
      }
      let mergeVerified = false;
      const sha = run.candidate?.sha;
      // gh answers a ship only with the PR it asked for, in a known state, at a named head; any other answer counts as none
      // (T0-EXIT-ZERO-NOT-MERGED-3 R3 decision 1 F3, F4; card T0-MERGED-VIEW-CHECK for a merged ship).
      const answered = pr !== undefined && view && view.number === pr && ['OPEN', 'MERGED', 'CLOSED'].includes(view.state) && typeof view.headRefOid === 'string' && view.headRefOid !== '' ? view : undefined;
      // The facts of a ship belong to the verified candidate or to nobody: only a valid view MERGED at it gives them.
      const checked = answered && !!sha && answered.state === 'MERGED' && answered.headRefOid === sha ? answered : undefined;
      // An unconfirmed ship is verified as main verified a merged one where main's evidence was sound: the dry-run path, which
      // merges nothing, and a token at the candidate, the scaffold's merge contract, whatever gh answers; otherwise a valid gh
      // answer decides (T0-EXIT-ZERO-NOT-MERGED-3).
      if (unconfirmed) mergeVerified = this.config.shipPath === 'dry-run' || (!!sha && token?.tip === sha) || (!!answered && !!sha && answered.state === 'MERGED' && answered.headRefOid === sha);
      else if (this.config.shipPath === 'dry-run') mergeVerified = true;
      else if (token?.tip && run.candidate?.sha && token.tip === run.candidate.sha) mergeVerified = true;
      else if (answered) mergeVerified = answered.state === 'MERGED' && (!sha || answered.headRefOid === sha);
      // The facts ride in the merge's one result (card T1-AUDIT-FACTS-2), from gh and git only, never from the ship output or the
      // token: the merge commit reaches the checkout through a fetch of the base, then its tree is read. A fact that cannot be
      // read leaves the result without facts; audit verify names the card (FACT_MISSING).
      let facts: ShippedFacts | undefined;
      if (mergeVerified && checked?.mergeCommit && this.git.fetchBase(this.repo.mainRoot, this.config.base).exitCode === 0) {
        facts = ShippedFacts.safeParse({ headSha: checked.headRefOid, mergeSha: checked.mergeCommit, tree: this.git.treeOf(this.repo.mainRoot, checked.mergeCommit), pr: checked.number }).data;
      }
      // Without a candidate sha no head gh reports is refuted: only OPEN or CLOSED is then a non-merge (T0-EXIT-ZERO-NOT-MERGED-2).
      if (unconfirmed && answered && !mergeVerified && (answered.state !== 'MERGED' || !!sha)) {
        const seen = answered;
        const stop = makeStop('tool', `ship exited 0 without its merge contract and gh reads PR #${pr} as ${seen.state} at ${seen.headRefOid !== undefined ? JSON.stringify(seen.headRefOid) : 'an unreported head'}, not merged at the candidate ${sha ?? '(no candidate sha)'}`, `merge PR #${pr} by hand once its head is the candidate, or find why the ship path exited 0 without merging`, { at: now, global: false, finalFor: { goalId: goal.id, cardId: card.id } });
        return finish(() => ({ state: 'STOP', stop }), (next) => {
          this.ops.markResult(operationId, 'failed', { evidenceRef: `ship-${operationId}`, error: `merge-unconfirmed: PR #${pr} ${seen.state} at ${seen.headRefOid ?? 'an unreported head'}` }, now);
          this.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId, status: 'failed', outcome: result.outcome } });
          return { run: next, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
        });
      }
      // The merge result is owed in `finish`'s write and appended after `markResult`, while the ledger shows it (card T0-JOURNAL-FAULT-EVENTS).
      const owedResult = this.owe(goal, 'OPERATION_RESULT', { operationId, status: mergeVerified ? 'succeeded' : 'UNKNOWN', ...facts });
      // The CARD_STATE of this write carries the reason of the directive it leads to (card T0-CARD-STATE-STORED R2).
    this.storedReason(mergeVerified ? 'merge verified; complete only missing closure steps' : `merge-verify:${operationId}`);
    return finish((latest) => ({ state: mergeVerified ? 'CLOSE' : 'WAIT', mergeVerified, pr: pr && mergeVerified ? { number: pr, state: 'MERGED' as const, headRefOid: unconfirmed ? sha : token?.tip ?? run.candidate?.sha } : latest.pr, journalOwed: this.owedWith(goal.id, latest, owedResult) }), (next) => {
        const noSha = unconfirmed && !sha ? `; the run has no candidate sha to compare the head of PR #${pr ?? '?'} with` : '';
        this.ops.markResult(operationId, mergeVerified ? 'succeeded' : 'UNKNOWN', { evidenceRef: `ship-${operationId}`, error: mergeVerified ? undefined : `merge reported but not verified against the intended base${noSha}` }, now);
        this.deliverOwed(goal, card, next, { keys: [owedResult.key] });
        return mergeVerified ? this.close(goal, card, next) : { run: next, directive: { kind: 'wait', cardId: card.id, on: `merge-verify:${operationId}`, pollSeconds: 60, narration: `Ship exited 0 but the merge is not verified on the intended base; reconcile the PR/merge token before CLOSE${noSha}.` } };
      });
    }

    if (result.outcome === 'effect-unknown') {
      // A push, PR create or merge that timed out may have taken effect (card T0-SHIP-TIMEOUT): the operation is UNKNOWN and counts
      // no attempt. As for a merge, the result is owed in `finish`'s write and appended after `markResult`, while the ledger shows it.
      const owedResult = this.owe(goal, 'OPERATION_RESULT', { operationId, status: 'UNKNOWN', outcome: result.outcome, detail: result.detail });
      this.storedReason(`operation:${operationId}`);
    return finish((latest) => ({ state: 'WAIT', journalOwed: this.owedWith(goal.id, latest, owedResult) }), (next) => {
        this.ops.markResult(operationId, 'UNKNOWN', { evidenceRef: `ship-${operationId}`, error: result.detail }, now);
        this.deliverOwed(goal, card, next, { keys: [owedResult.key] });
        return { run: next, directive: { kind: 'wait', cardId: card.id, on: `operation:${operationId}`, pollSeconds: 60, narration: `The ship stopped on an effect of unknown outcome: ${result.detail}. Look up whether it took effect and record it with \`aidlc ops reconcile ${operationId} --status succeeded|failed|cancelled\`, then run \`aidlc card next ${card.id}\`, which ships again under a new operation.` } };
      });
    }

    this.ops.markResult(operationId, 'failed', { error: `${result.outcome}: ${result.detail}` }, now);
    this.journal(goal.id).append({ type: 'OPERATION_RESULT', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { operationId, status: 'failed', outcome: result.outcome } });
    const stopWith = (stop: StopRecord, extra: Partial<CardRun> = {}) => finish(() => ({ ...extra, state: 'STOP', stop }), (next) => ({ run: next, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } }));
    // A verdict that changed under the standing pass of a resume stops the card for a person (card T0-SHIP-CI-WAIT-RESUME R5).
    if (resume !== undefined && (result.outcome === 'review-blocked' || result.outcome === 'review-no-verdict')) return stopWith(makeStop('review', `resumeCi on PR ${resume} returned ${result.outcome} under the standing review pass of candidate ${candidateDigest.slice(0, 12)}`, `read the verdict of the candidate and decide the review; the CI wait on PR ${resume} is kept`, { at: now, global: false }));
    const buildDirective = (next: CardRun, narration: string, effort?: EffortLevel, skills?: string[], attempt?: number): CardDirective => {
      const runningIndex = next.effort?.attempts.findIndex((a) => a.outcome === 'running') ?? -1;
      return { kind: 'build', cardId: card.id, worktree: next.worktree ?? this.worktreePath(card.id), tdd: card.tdd, redReceipt: next.redReceipt, dodCommand: card.dod_command, effort: effort ?? next.effort?.baseline ?? 'medium', attempt: attempt ?? (next.effort ? ladderNumber(next.effort, runningIndex >= 0 ? runningIndex : next.effort.attempts.length) : 1), skills: skills ?? this.buildSkills(goal, card), narration };
    };
    const buildWith = (patchOf: (latest: CardRun) => Partial<CardRun>, narration: string, effort?: EffortLevel, skills?: string[]) => finish((latest) => (this.storedReason(narration), { ...patchOf(latest), state: 'BUILD' }), (next) => ({ run: next, directive: buildDirective(next, narration, effort, skills) }));
    // A ship that fails on the candidate's own code (T0-SHIP-REPAIR-ATTEMPT): the success that bound the candidate is a
    // counted failure whose cause names the outcome, the episode reopens, and the next step is the ladder's on the locked
    // record (the repair attempt, the one justified escalation, or STOP/card), the same one `card attempt` admits.
    let refutation: ShipFailureStep | undefined;
    const refutePatch = (latest: CardRun, cause: string): Partial<CardRun> => {
      refutation = latest.effort ? afterShipFailure(latest.effort, cause, { harderProblem: true, limitsPermit: checkAdmission(latest.deadline, now).phase === 'open' }) : undefined;
      // The CARD_STATE of a BUILD this write stores carries the failure the repair directive names (card T0-CARD-STATE-STORED R2).
      if (refutation?.action.action !== 'stop') this.storedReason(cause);
      if (refutation?.action.action !== 'stop') return { state: 'BUILD', effort: refutation?.episode ?? latest.effort, dodReceipt: undefined, blockedReceipt: undefined };
      const stop = makeStop('card', `${JSON.stringify(cause)}; the effort ladder admits no repair attempt: ${refutation.action.reason}: ${refutation.action.detail}`, 'record cause, evidence and the next needed action; no fifth attempt or counter reset via another session', { at: now, global: false });
      return { state: 'STOP', stop, effort: refutation.episode, dodReceipt: undefined, blockedReceipt: undefined };
    };
    const refuteDirective = (next: CardRun, narration: string): { run: CardRun; directive: CardDirective } => {
      const step = refutation;
      if (step?.refuted) this.journal(goal.id).append({ type: 'ATTEMPT_FINISHED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { n: step.refuted.n, outcome: 'fail', cause: step.refuted.cause, refutedBy: `ship ${result.outcome}` } });
      // The running repair the step promoted is journaled at its new effort, so its latest start matches the episode.
      if (step?.promoted && step.action.action === 'attempt') this.journal(goal.id).append({ type: 'ATTEMPT_STARTED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { n: step.promoted.n, effort: step.promoted.effort, escalated: step.action.escalated, promoted: true, from: step.promoted.from, reason: 'ship-failure' } });
      if (next.state === 'STOP' && next.stop) return { run: next, directive: { kind: 'stop', cardId: card.id, stop: next.stop, narration: next.stop.detail } };
      // The ladder's step names the attempt (the running repair's ladder number when one runs), the one build() names next
      // (T0-SHIP-NOTHING-REFUTED); only a refuted success is a counted failure.
      const attempt = step?.action.action === 'attempt' ? step.action : undefined;
      const counted = step?.refuted ? 'The failure counts as a failed attempt on the effort ladder.' : 'The ship failure refuted no recorded success, so it counts no attempt on the effort ladder.';
      return { run: next, directive: buildDirective(next, `${narration} ${counted}`, attempt?.effort, undefined, attempt?.n) };
    };

    switch (result.outcome) {
      case 'review-blocked': {
        // The action follows the ledger locked at this moment: a block recorded meanwhile makes this one the second.
        return finish(
          (latest) => {
            if (classified.outcome === 'pass') {
              // R10: the document blocked on advisory notes only. The loop recorded a pass, no block was consumed and the
              // candidate keeps its receipts; the ship path still refused the merge, so a human decides, not a repair.
              const stop = makeStop('review', `the ship path refused the merge on reasons the loop reads as advisory notes, never a block: ${quotedList(shipAdvisory) || 'none named'}`, this.reviewNextAction(card.id, latest.review, 'answer the notes or adjust the ship path reviewer; the candidate and its DoD receipt stand, no decision or block was consumed'), { at: now, global: false });
              return { state: 'STOP', stop };
            }
            if (latest.review.substantiveBlocks >= MAX_SUBSTANTIVE_REVIEW_DECISIONS || reviewDecision?.action === 'stop-review') {
              const stop = makeStop('review', this.withContest(reviewDecision?.action === 'stop-review' ? reviewDecision.detail : 'second substantive block', latest.findings), this.reviewNextAction(card.id, latest.review, 'return the PR and retained verdict evidence for human adjudication; no counter reset'), { at: now, global: false });
              return { state: 'STOP', stop };
            }
            // The two R3 decisions are the formal review's own budget: the episode reopens and the repair is the next attempt.
            const effort = latest.effort ? reopenAfterReviewBlock(latest.effort, classified.reasons[0] ?? 'review block') : latest.effort;
            this.storedReason('resolve candidate defects or document dispute within remaining review allowance');
        return { state: 'REVIEW_FIX', effort, dodReceipt: undefined, blockedReceipt: this.keepReceipt(latest, { stage: 'formal', candidateSha: latest.candidate?.sha }) };
          },
          (next) =>
            next.state === 'STOP' && next.stop
              ? { run: next, directive: { kind: 'stop', cardId: card.id, stop: next.stop, narration: next.stop.detail } }
              : { run: next, directive: { kind: 'review-fix', cardId: card.id, reasons: classified.reasons, remainingDecisions: Math.max(0, MAX_SUBSTANTIVE_REVIEW_DECISIONS - next.review.substantiveDecisions), narration: `Substantive block: fix within scope or revert; then rebuild and ship the repaired candidate (run \`aidlc card next\` to open the repair attempt).${this.classRepairNote(next)} ${REPRO_REQUEST}` } },
        );
      }
      case 'review-no-verdict': {
        // A quota hold is WAIT on the pool hold set above, never a no-verdict: no retry or decision is spent, and `card next`
        // ships the same candidate again once the hold has passed.
        if (classified.outcome === 'quota-hold') {
          const pollSeconds = Math.max(60, Math.ceil((Date.parse(holdUntil) - Date.parse(now)) / 1000));
          return finish(() => (this.storedReason('review-quota'), { state: 'WAIT' }), (next) => ({ run: next, directive: { kind: 'wait', cardId: card.id, on: 'review-quota', pollSeconds, narration: `The ship-path reviewer reported a quota/rate limit; review pool ${goal.reviewPool} is held until ${holdUntil} (not a decision, no retry spent). Then run \`aidlc card next ${card.id}\`.` } }));
        }
        if (reviewDecision?.action === 'retry-review') {
          return finish(() => ({ state: 'SHIP' }), (next) => ({ run: next, directive: { kind: 'ship', cardId: card.id, base: this.config.base, mode: run.mode, narration: `No verdict (${classified.runStatus}); raw evidence preserved. One retry remains across script and driver: re-run the same ship command.` } }));
        }
        return stopWith(makeStop('review', 'missing/malformed/stale verdict after the single retry', this.reviewNextAction(card.id, run.review, 'preserve raw output; never pass; hand off for adjudication'), { at: now, global: false }));
      }
      case 'ci-red':
      case 'ci-timeout': {
        const text = `${result.receipt.stdout}\n${result.receipt.stderr}`;
        // The classifier reads the structured gate lines for names and keeps wait lines and payloads out of the log patterns.
        const cls = classifyCiFailure([{ name: 'ship-ci-gate', aggregate: true, conclusion: result.outcome === 'ci-timeout' ? 'timed_out' : 'failure', logExcerpt: text }], undefined, { transientSteps: this.config.ci.transientSteps, scanSetupSteps: this.config.ci.scanSetupSteps });
        this.journal(goal.id).append({ type: 'CI_CLASSIFIED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { class: cls.class, evidence: cls.evidence.slice(0, 5) } });
        const runId = text.match(/runs\/(\d+)/)?.[1] ?? `ship-${operationId}`;
        if (cls.class === 'security') {
          // A red secret or security scan is never rerun and never repaired blind: STOP/risk naming the check.
          const finding = cls.evidence.find((e) => e.startsWith('security: '))?.slice('security: '.length) ?? cls.failedJobs.join(',');
          return stopWith(makeStop('risk', `security gate red: ${JSON.stringify(finding)}`, 'remove the finding from the change or the history, then ship a new candidate; the gate is never rerun or bypassed', { at: now, global: false }), { dodReceipt: undefined, blockedReceipt: undefined });
        }
        // The rerun allowance, granted or denied, and the directive that follows are decided on the CI ledger locked at
        // completion, never on the snapshot the ship was issued from: a rerun another window persisted meanwhile is kept and
        // counted (that window's rerun is reconciled first), and one it cancelled meanwhile no longer consumes the allowance.
        const rerunOn = (ci: CardRun['ci']) => canRerun(ci, runId, 1, candidateDigest, cls.class);
        const snapshotAllowed = rerunOn(run.ci).allowed;
        let decided: RerunDecision | undefined;
        const codeDefect = `CI code defect (${JSON.stringify(cls.evidence[0] ?? '')}): repair in BUILD and ship a new candidate.`;
        const applied = finish(
          (latest) => {
            decided = rerunOn(latest.ci);
            if (decided.allowed) return { state: 'SHIP', ci: recordRerunIntent(latest.ci, runId, 1, candidateDigest, now) };
            if (cls.class === 'code-defect') return refutePatch(latest, `ship ${result.outcome}: CI code defect (${cls.evidence[0] ?? ''})`);
            if (snapshotAllowed) this.storedReason('record-changed');
            if (snapshotAllowed) return { state: 'WAIT' };
            return { state: 'STOP', stop: makeStop('ci', decided.reason, 'diagnose the failure before any further rerun', { at: now, global: false }) };
          },
          (next) => {
            if (decided?.allowed) return { run: next, directive: { kind: 'ship', cardId: card.id, base: this.config.base, mode: run.mode, narration: `Transient CI failure (${cls.evidence[0] !== undefined ? JSON.stringify(cls.evidence[0]) : 'evidence'}): one same-origin rerun permitted and persisted; rerun the ship/CI for the same candidate and reconcile (aidlc card ci-reconcile ${card.id} --run ${runId}).` } };
            if (cls.class === 'code-defect') return refuteDirective(next, codeDefect);
            if (snapshotAllowed) return { run: next, directive: { kind: 'wait', cardId: card.id, on: 'record-changed', pollSeconds: 0, narration: `The rerun allowance of this candidate was consumed while the ship result was applied (${decided?.reason ?? rerunOn(next.ci).reason}); run \`aidlc card next ${card.id}\` again.` } };
            const stop = next.stop ?? makeStop('ci', decided?.reason ?? rerunOn(next.ci).reason, 'diagnose the failure before any further rerun', { at: now, global: false });
            return { run: next, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
          },
        );
        if (decided?.allowed && applied.directive.kind === 'ship') this.journal(goal.id).append({ type: 'CI_RERUN', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { runId, candidateDigest, persistedBeforeRequest: true } });
        return applied;
      }
      case 'dod-failed':
      case 'verify-failed':
      case 'scope-blocked':
      case 'budget-over': {
        return finish((latest) => refutePatch(latest, `ship ${result.outcome}: ${result.detail}`), (next) => refuteDirective(next, `${result.outcome}: ${JSON.stringify(result.detail)}. Repair within scope (never weaken a test or widen allow_paths to pass a gate) and re-run the DoD.`));
      }
      case 'red-missing': {
        // The ship path rejected the RED receipt: not a code fault, so a succeeded episode is reopened rather than counted,
        // provided the episode can still admit an attempt; the rejected receipt is never reused as proof.
        const admission = checkAdmission(run.deadline, now);
        if (admission.phase !== 'open') {
          return stopWith(makeStop('time', `RED receipt rejected (${JSON.stringify(result.detail)}) after the card deadline (${admission.phase}); no repair attempt may start`, 'hand off with the branch and the retained ship output; extend only explicitly', { at: now, global: false }));
        }
        const reopened = reopenEpisode(run.effort);
        const inadmissible = reopened ? repairAction(reopened, { harderProblem: true, limitsPermit: true }) : undefined;
        if (inadmissible && inadmissible.action !== 'attempt') {
          return stopWith(makeStop('card', `RED receipt rejected (${JSON.stringify(result.detail)}) but the effort episode cannot admit a repair attempt: ${inadmissible.action === 'stop' ? `${inadmissible.reason}: ${inadmissible.detail}` : 'episode already terminal'}`, 'amend the goal with a replacement card to open a linked episode, or resume with a fresh generation', { at: now, global: false }));
        }
        const repairEffort = inadmissible?.action === 'attempt' ? inadmissible.effort : (run.effort?.baseline ?? 'medium');
        return buildWith((latest) => ({ dodReceipt: undefined, blockedReceipt: undefined, redReceipt: undefined, effort: reopenEpisode(latest.effort), pendingRepair: { kind: 'red-missing', detail: result.detail, at: now, rejectedReceipt: latest.redReceipt } }), `${result.outcome}: ${JSON.stringify(result.detail)}. Establish the RED receipt again within scope and re-run the DoD.`, repairEffort);
      }
      case 'auth-failed': {
        return stopWith(makeStop('auth', 'GitHub account/permission guard failed', `run \`gh auth login\` for the configured personal account, then, on the owner's instruction, \`aidlc card continue ${card.id} --by <who> --reason <text>\`; never downgrade to local mode silently`, { at: now }));
      }
      case 'no-reviewer': {
        return stopWith(makeStop('capability', 'a blocking review is required but no reviewer backend is configured', 'configure ReviewCommand/codex or choose a blocking path', { at: now, global: false }));
      }
      case 'secrets-blocked':
      case 'license-blocked': {
        return stopWith(makeStop('risk', `${result.outcome}: ${JSON.stringify(result.detail)}`, 'remove the offending content/dependency; these gates are never bypassed', { at: now, global: false }));
      }
      case 'merge-failed':
      default: {
        // Only a real conflict returns to BUILD, and only on an affirmative diagnostic in the ship output: git's CONFLICT
        // markers or GitHub's clean-merge failure. A policy or status-check refusal, or the word inside a card id or a
        // resume command, never counts.
        if (result.outcome === 'merge-failed' && hasConflictDiagnostic(result.receipt)) {
          const admission = checkAdmission(run.deadline, now);
          if (admission.phase !== 'open') {
            return stopWith(makeStop('time', `merge conflict on the base sync after the card deadline (${admission.phase}); no repair attempt may start`, 'hand off with the branch and the retained ship output; extend only explicitly', { at: now, global: false }));
          }
          const reopened = reopenEpisode(run.effort);
          const inadmissible = reopened ? repairAction(reopened, { harderProblem: true, limitsPermit: true }) : undefined;
          if (inadmissible && inadmissible.action !== 'attempt') {
            return stopWith(makeStop('card', `merge conflict on the base sync but the effort episode cannot admit a repair attempt: ${inadmissible.action === 'stop' ? `${inadmissible.reason}: ${inadmissible.detail}` : 'episode already terminal'}`, 'amend the goal with a replacement card to open a linked episode, or resume with a fresh generation', { at: now, global: false }));
          }
          const detail = `merge conflict on the base sync (${result.detail})`;
          const repairEffort = inadmissible?.action === 'attempt' ? inadmissible.effort : (run.effort?.baseline ?? 'medium');
          // A CHANGELOG merge the ship path committed itself (T0-BASE-SYNC-CHANGELOG) is the same repair with the merge done; one
          // whose commit it could not read back names no commit, so the worktree HEAD is the merge (T0-BASE-SYNC-CHANGELOG-EDGES).
          const step = result.sentinels.includes('[SHIP-BASE-SYNC-MERGED]')
            ? `the ship path merged the entries both sides added to CHANGELOG.md Unreleased and committed the merge; check it, rerun the DoD on it and record it as the attempt`
            : result.sentinels.includes('[SHIP-BASE-SYNC-COMMITTED]')
              ? `the ship path committed the CHANGELOG.md merge but could not read its commit back; check that the worktree HEAD is that merge, rerun the DoD on it and record it as the attempt`
              : `resolve every hunk by intent with the merge-conflicts skill (merge only, never rebase), rerun the DoD and record the attempt`;
          return buildWith((latest) => ({ dodReceipt: undefined, blockedReceipt: undefined, effort: reopenEpisode(latest.effort), pendingRepair: { kind: 'merge-conflict', detail, at: now } }), `Merge conflict on the base sync (${JSON.stringify(result.detail)}): ${step}. The merge commit is a new candidate: it costs an R2 round and, once R3 has decided, the second R3 decision.`, repairEffort, ['merge-conflicts', ...this.buildSkills(goal, card)]);
        }
        // The line the sentinel rule matched is quoted, since no ship receipt is retained (card T0-SHIP-FAILURE-TEXT).
        const quoted = result.failureText !== undefined ? `; failure text: ${JSON.stringify(result.failureText)}` : '';
        const stop = makeStop('tool', `unclassified ship outcome (exit ${result.receipt.exitCode}): ${JSON.stringify(result.detail)}${quoted}${result.resumeCommand ? `; the ship path's resume marker, a diagnostic that does not lift this stop: ${JSON.stringify(result.resumeCommand)}` : ''}`, result.failureText !== undefined ? "read the ship failure text in this stop's detail" : 'inspect the ship output and the retained receipt', { at: now, global: false, finalFor: { goalId: goal.id, cardId: card.id } });
        // A refused merge names the adoption of a merge made outside the loop (card T0-ADOPT-MERGE-STOPPED-GOAL R6).
        const adopt = result.outcome === 'merge-failed' ? `; when the card's PR was merged outside the loop, run \`aidlc card adopt-merge ${card.id} --pr ${result.prNumber ?? '<n>'}\` in place of the replacement card` : '';
        return stopWith({ ...stop, nextAction: `${stop.nextAction}${adopt}` });
      }
    }
  }

  /** Reconcile a persisted CI rerun by looking up its actual attempt (Q7). */
  ciReconcile(goal: Goal, card: Card, caller: CardRun, runId: string, lookup?: () => { status: string; conclusion: string | null; attempt: number }): CardRun {
    const now = this.clock();
    // The stored run, as every writer of this runner: a caller's snapshot never writes its generation or a stop back.
    const run = this.store.getCardRun(goal.id, card.id) ?? caller;
    let outcome: 'queued' | 'in_progress' | 'success' | 'failure' | 'lost' = 'lost';
    try {
      const view = lookup ? lookup() : this.config.repository ? this.gh.runView(this.config.repository, runId, this.repo.mainRoot) : undefined;
      if (view) {
        if (view.status === 'completed') outcome = view.conclusion === 'success' ? 'success' : 'failure';
        else if (view.status === 'queued') outcome = 'queued';
        else outcome = 'in_progress';
      }
    } catch {
      outcome = 'lost';
    }
    const ci = reconcileRerun(run.ci, runId, 1, outcome, now);
    this.journal(goal.id).append({ type: 'OPERATION_RECONCILED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { runId, outcome } });
    return this.save({ ...run, ci, state: outcome === 'success' ? 'SHIP' : outcome === 'failure' ? 'BUILD' : 'WAIT' });
  }

  private close(goal: Goal, card: Card, caller: CardRun, save: (run: CardRun) => CardRun = (r) => this.save(r)): { run: CardRun; directive: CardDirective } {
    const now = this.clock();
    // The stored run is the truth: a card next that read before a concurrent card close never undoes a recorded disposition.
    const run = this.store.getCardRun(goal.id, card.id) ?? caller;
    const missing = Object.entries(run.closure).filter(([, v]) => !v).map(([k]) => k);
    let ownerGeneration = run.ownerGeneration;
    if (missing.length) {
      // The closing session holds the card lease: the owner renews it, a replacement takes over an expired one once no
      // delivery operation of the card is unresolved, and a live lease of another session stops the card.
      const key = resourceKeys.card(this.repo.key, card.id);
      const claim = this.leases.claim(key, { operation: `card:${card.id}:close`, now });
      if (claim.status === 'held') {
        const stop = makeStop('ownership', `card ${card.id} is owned by session ${claim.lease.owner.session} (generation ${claim.lease.generation}) while it closes`, 'let the owner close it, or take over after its lease expires and its operations are reconciled', { at: now, global: false });
        const stopped = save({ ...run, state: 'STOP', stop });
        return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
      }
      if (claim.status === 'expired') {
        const unresolved = this.ops.list({ goalId: goal.id, cardId: card.id }).filter((o) => OPEN_PAST_INTENT_STATUSES.includes(o.status)).map((o) => o.id);
        try {
          const taken = this.leases.takeover(key, () => ({ reconciled: unresolved.length === 0, unresolvedOperations: unresolved }), { operation: `card:${card.id}:close`, now });
          ownerGeneration = taken.lease.generation;
          this.journal(goal.id).append({ type: 'LEASE_ACQUIRED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: taken.lease.generation, takeover: true, previousOwner: claim.lease.owner.session } });
        } catch (err) {
          const stop = makeStop('ownership', `card ${card.id}: ${(err as Error).message}`, 'reconcile the unresolved operations, then close the card again', { at: now, global: false });
          const stopped = save({ ...run, state: 'STOP', stop });
          return { run: stopped, directive: { kind: 'stop', cardId: card.id, stop, narration: stop.detail } };
        }
      } else {
        ownerGeneration = claim.lease.generation;
        this.journal(goal.id).append({ type: claim.status === 'acquired' ? 'LEASE_ACQUIRED' : 'LEASE_RENEWED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { resource: key, leaseGeneration: claim.lease.generation } });
      }
    }
    const next = save({ ...run, state: missing.length ? 'CLOSE' : 'DONE', ownerGeneration });
    if (!missing.length) {
      const key = resourceKeys.card(this.repo.key, card.id);
      try {
        if (run.ownerGeneration !== undefined) this.leases.release(key, run.ownerGeneration);
      } catch {
        /* lease already gone */
      }
      this.journal(goal.id).append({ type: 'CARD_STATE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { from: 'CLOSE', to: 'DONE' } });
      return { run: next, directive: { kind: 'done', cardId: card.id, narration: 'Closure verified; card DONE.' } };
    }
    // The lesson step has its own flags and `--lesson` writes its line; every other step is marked by its own name, and
    // the flags of cleanup and metadata do their step, and the evidence flag checks the manifest.
    const flagged = missing.filter((m) => m !== 'lessons');
    const performed = flagged.some((m) => m === 'cleanup' || m === 'metadata') ? ' `--cleanup` and `--metadata` do their step: cleanup copies `.review/` into the evidence tree and removes the worktree, metadata writes the status, which the session commits on main. Run `--cleanup` or `--all` after the doc_sync, findings and evidence steps, because it removes the worktree that holds `.review/`.' : '';
    const checked = flagged.includes('evidence') ? ` \`--evidence\` checks that the goal manifest holds an intact file retained with \`aidlc evidence retain --card ${card.id}\`; \`aidlc audit seal\` also needs \`--candidate <digest>\` on each retained \`dod-receipt\`, \`review-verdict\`, \`ci-run\`, \`test-output\` or \`health\` file.` : '';
    const steps = flagged.length ? ` Complete only the missing closure steps (${flagged.join(', ')}), then mark them with \`aidlc card close ${card.id} --${flagged[0]}\`.${performed}${checked}` : '';
    const followupHint = missing.includes('followups') ? ` \`--followups\`, which \`--all\` includes, records the GitHub issue of the advisory and deferred findings, found by its marker or submitted once, or why there is none; \`--skip-followups "<why>"\` records the step with no issue and no gh call.` : '';
    const lessonHint = missing.includes('lessons') ? ` Record the lesson step with \`aidlc card close ${card.id} --lesson "<NEVER|ALWAYS|NOTE> <rule> (source: <ref>)"\`, which appends the line to docs/LESSONS.md itself (do not write it by hand), or \`--skip-lesson "<why>"\`; --all never records it. A lesson that supersedes or replaces an earlier line is followed, in the closure commit, by \`aidlc lessons retire --line <old> --by <new> --reason "<why>"\` run in the main checkout.` : '';
    return { run: next, directive: { kind: 'close', cardId: card.id, missing, narration: `Merge verified.${steps}${followupHint}${lessonHint}` } };
  }

  /**
   * `aidlc card adopt-merge` (card T0-ADOPT-EXTERNAL-MERGE, issue 358): a merge made outside a ship operation of the loop is
   * recorded once gh shows PR `pr` as a PR of the card's branch into the base, MERGED there with a head and a merge commit,
   * and git shows that merge commit on the fetched base with a tree. The run is written once under the card-run lock with
   * `mergeVerified`, state CLOSE and its stop removed (a final stop too: the verified merge supersedes it), with
   * `MERGE_ADOPTED` owed in that write and appended after it. Every refusal throws before the write.
   */
  adoptMerge(goal: Goal, card: Card, caller: CardRun, pr: number): CardRun {
    const now = this.clock();
    const refuse: (why: string) => never = (why) => {
      throw new Error(`adopt-merge ${card.id} PR #${pr}: ${why}`);
    };
    if (!goal.cards.includes(card.id)) refuse(`${card.id} is not listed in goal ${goal.id} (${goal.cards.join(', ')})`);
    const cardKey = resourceKeys.card(this.repo.key, card.id);
    const me = currentActor();
    const verified = `the merge is already verified; run aidlc card next ${card.id} --goal ${goal.id}`;
    // R2 (b), (c) and (d): checked before gh is asked, and again in the lease section that holds the write.
    const guard = (current: CardRun, lease: Lease | undefined) => {
      if (current.mergeVerified) refuse(verified);
      // Every goal's operations of the card. An `intended` one counts too: `ship` issues it later outside both locks, so only
      // refusing it keeps an admitted ship from issuing between this check and the write (R3).
      const open = this.ops.list({ cardId: card.id }).filter((o) => OPEN_OPERATION_STATUSES.includes(o.status)).map((o) => o.id);
      if (open.length) refuse(`unresolved operation ${open.join(', ')}; reconcile with aidlc ops reconcile first`);
      if (lease && !lease.released && !(lease.owner.session === me.session && lease.owner.host === me.host) && Date.parse(lease.expiresAt) >= Date.parse(now)) refuse(`the card lease is held by session ${lease.owner.session} (generation ${lease.generation}) until ${lease.expiresAt}`);
    };
    const run = this.store.getCardRun(goal.id, card.id) ?? caller;
    guard(run, this.leases.read(cardKey));
    const repository = this.config.repository;
    if (!repository) refuse('no repository is configured (repository in aidlc.config.json), so gh cannot be asked');
    // A non-empty run branch wins; an absent or empty one falls back to the card's.
    const branch = run.branch || card.branch;
    if (!branch) refuse('the run names no branch and the card names no branch');
    const base = this.config.base.replace(/^origin\//, '');
    const ask = <T>(what: string, read: () => T): T => {
      try {
        return read();
      } catch (err) {
        return refuse(`gh ${what} failed: ${oneLine((err as Error).message)}`);
      }
    };
    const listed = ask('pr list', () => this.gh.prsForBranch(repository, branch, base, this.repo.mainRoot));
    if (!listed.some((p) => p.number === pr)) refuse(`PR #${pr} is not a PR of branch ${branch} into ${base} (gh lists ${listed.map((p) => `#${p.number}`).join(', ') || 'none'})`);
    const view = ask('pr view', () => this.gh.prView(repository, pr, this.repo.mainRoot));
    const oid = /^[0-9a-f]{40}$/;
    if (view.number !== pr) refuse(`gh answered number ${view.number} for it`);
    if (view.state !== 'MERGED') refuse(`PR #${pr} is ${view.state}, not MERGED`);
    if (view.baseRefName !== base) refuse(`it targets base ${view.baseRefName ?? '(unreported)'}, not ${base}`);
    const headSha = view.headRefOid;
    const mergeSha = view.mergeCommit;
    if (!headSha || !oid.test(headSha)) refuse(`gh reports head ${JSON.stringify(headSha ?? null)}, not a lowercase 40-character object id`);
    if (!mergeSha || !oid.test(mergeSha)) refuse(`gh reports merge commit ${JSON.stringify(mergeSha ?? null)}, not a lowercase 40-character object id`);
    if (this.git.fetchBase(this.repo.mainRoot, base).exitCode !== 0) refuse(`git fetch of ${base} failed`);
    if (this.git.contains(this.repo.mainRoot, `origin/${base}`, mergeSha) !== true) refuse(`merge commit ${mergeSha} is not on origin/${base}`);
    const tree = this.git.treeOf(this.repo.mainRoot, mergeSha);
    if (!tree) refuse(`git cannot read the tree of merge commit ${mergeSha}`);
    const owed = this.owe(goal, 'MERGE_ADOPTED', { pr, headSha, mergeSha, tree, branch, base });
    // R3: the record as persisted decides what the adoption supersedes, and the write runs inside the card lease's section
    // (card-run lock first, then the lease lock), where `ship` records its merge intent and claims and takeovers run, so no
    // lease or operation is admitted between the re-check and the write.
    let current: CardRun = run;
    const written = this.updateRun(
      goal.id,
      card.id,
      (persisted) => {
        current = persisted ?? run;
        const { stop, blocker, ...rest } = current;
        void blocker;
        const candidateSha = current.candidate?.sha ?? null;
        const event = { ...owed, data: { ...owed.data, candidateSha, headMatchesCandidate: candidateSha === headSha, priorState: current.state, priorStop: stop?.reason ?? null } };
        return { ...rest, state: 'CLOSE', mergeVerified: true, pr: { number: pr, state: 'MERGED', headRefOid: headSha, baseRefName: view.baseRefName, mergeCommit: mergeSha, mergedAt: view.mergedAt, url: view.url }, journalOwed: this.owedWith(goal.id, current, event), updatedAt: now };
      },
      (write) => {
        this.leases.update(cardKey, (lease) => {
          guard(current, lease);
          write();
          return lease;
        });
      },
    );
    this.deliverOwed(goal, card, written, { keys: [owed.key] });
    return this.store.getCardRun(goal.id, card.id) ?? written;
  }

  /**
   * Closure flags for a card whose merge is verified. The card lease is the serialisation: the run is reloaded, its merge
   * evidence and a present lease generation are required, and the lease is fenced (a stale or foreign session refused);
   * only a CLOSE run of a live goal accepts flags, and the persisted goal is read again right before anything is written.
   * `lessons` needs a disposition: one lesson line appended to docs/LESSONS.md or a reason to skip. A lesson is journaled
   * as pending before the file changes and as recorded once the closure is saved; a retry reuses the pending line, so a
   * completed append is recognised even across a date rollover and no line is written twice. A line the file already
   * holds for the same card, kind, rule and source, under any date (written by hand or by an earlier close), is the
   * lesson: nothing is appended and that line is recorded. Every write merges its changes into the run as stored under the
   * card-run lock and the card lease lock. The follow-up step (`followups`, or `disposition.skipFollowups` with the reason
   * it files no issue) runs after the other steps are recorded, so its failure takes none of them back.
   */
  markClosure(goal: Goal, card: Card, run: CardRun, requested: Partial<CardRun['closure']>, disposition: { lessonText?: string; skipped?: string; skipFollowups?: string } = {}): CardRun {
    const { followups, ...flags } = requested;
    const skipFollowups = disposition.skipFollowups?.trim();
    if (skipFollowups === '') throw new Error('--skip-followups needs a reason: --skip-followups "<why>"');
    if (skipFollowups !== undefined && followups) throw new Error('--skip-followups is not combined with --followups or --all');
    const now = this.clock();
    const assertLiveGoal = () => {
      const persisted = this.store.getGoal(goal.id) ?? goal;
      if (persisted.terminal) throw new Error(`goal ${goal.id} is terminal (${persisted.state}); closure cannot change`);
      if (persisted.generation !== goal.generation) throw new Error(`goal ${goal.id} is at generation ${persisted.generation}, the caller holds ${goal.generation}; reload the goal before closing`);
    };
    assertLiveGoal();
    const current = this.store.getCardRun(goal.id, card.id) ?? run;
    if (current.state !== 'CLOSE' || !current.mergeVerified) throw new Error(`card ${card.id} is ${current.state}${current.mergeVerified ? '' : ' without a verified merge'}; closure flags apply to a CLOSE run with its merge verified`);
    if (current.ownerGeneration === undefined) throw new Error(`card ${card.id} holds no card lease; run aidlc card next ${card.id} to hold it before closing`);
    const generation = current.ownerGeneration;
    this.leases.fence(resourceKeys.card(this.repo.key, card.id), generation, currentActor(), now);
    const failures: string[] = [];
    // A call that asks for the follow-up step alone records nothing else.
    const only = Object.keys(flags).length === 0 && (followups === true || skipFollowups !== undefined);
    let saved = only ? current : this.recordClosure(goal, card, current, generation, flags, disposition, assertLiveGoal, failures);
    if (followups || skipFollowups !== undefined) {
      try {
        saved = this.recordFollowups(goal, card, generation, skipFollowups);
      } catch (err) {
        failures.push(`followups: ${(err as Error).message}`);
      }
    }
    if (failures.length) throw new Error(failures.join('; '));
    return saved;
  }

  /** The steps of `markClosure` but the follow-up step: a step that fails goes to `failures` and the others are recorded. */
  private recordClosure(goal: Goal, card: Card, current: CardRun, generation: number, flags: Partial<CardRun['closure']>, disposition: { lessonText?: string; skipped?: string }, assertLiveGoal: () => void, failures: string[]): CardRun {
    const now = this.clock();
    const file = this.lessonsFile();
    const data: Record<string, unknown> = {};
    if (flags.lessons) {
      if (disposition.lessonText && disposition.skipped) throw new Error('record either a lesson or a reason to skip, not both');
      if (disposition.lessonText) {
        const entry = lessonFromText(disposition.lessonText, card.id, now.slice(0, 10));
        const pending = this.journal(goal.id)
          .filter((e) => e.type === 'EVIDENCE_RETAINED' && e.cardId === card.id && typeof e.data['lessonPending'] === 'string')
          .map((e) => String(e.data['lessonPending']))
          .reverse()
          .find((l) => {
            const p = parseLessonLine(l);
            return p !== undefined && p.ref === entry.ref && p.kind === entry.kind && p.rule === entry.rule && p.source === entry.source;
          });
        const line = findLesson(file, entry) ?? pending ?? formatLesson(entry);
        if (!hasLesson(file, line)) {
          assertLiveGoal();
          if (!pending) this.journal(goal.id).append({ type: 'EVIDENCE_RETAINED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { closure: current.closure, lessonPending: line } });
          appendLesson(file, parseLessonLine(line) ?? entry);
        }
        data['lesson'] = line;
      } else if (disposition.skipped?.trim()) data['lessonSkipped'] = disposition.skipped.trim();
      else throw new Error('the lessons closure step needs --lesson "<NEVER|ALWAYS|NOTE> <rule> (source: <ref>)" or --skip-lesson "<why>"');
    }
    const recorded = { ...flags };
    const lowered: Partial<CardRun['closure']> = {};
    const perform = (step: 'evidence' | 'cleanup' | 'metadata', work: () => void) => {
      if (!flags[step]) return;
      assertLiveGoal();
      try {
        work();
      } catch (err) {
        recorded[step] = false;
        lowered[step] = false;
        failures.push(`${step}: ${(err as Error).message}`);
      }
    };
    perform('evidence', () => this.checkRetained(goal, card, current));
    // The removal takes the files a retain command reads, so it waits for the evidence step and its flag keeps its last result.
    if (lowered.evidence === false) delete recorded.cleanup;
    else perform('cleanup', () => this.reclaimWorktree(goal, card));
    perform('metadata', () => this.writeMergedStatus(card));
    if (failures.length) data['closureFailures'] = failures;
    const closure = { ...current.closure, ...recorded };
    assertLiveGoal();
    // A failed step lowers its flag before the journal write, so a journal that fails too leaves no earlier true behind.
    if (failures.length) this.writeClosure(goal, card, generation, (stored) => ({ ...stored, closure: { ...stored.closure, ...lowered } }));
    try {
      this.journal(goal.id).append({ type: 'EVIDENCE_RETAINED', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { closure, ...data } });
    } catch (err) {
      if (!failures.length) throw err;
      throw new Error(`${failures.join('; ')}; journal: ${(err as Error).message}`);
    }
    return this.writeClosure(goal, card, generation, (stored) => ({ ...stored, closure: { ...stored.closure, ...recorded } }));
  }

  /**
   * One closure write (card T1-REVIEW-FOLLOWUP-ISSUE-2): `change` receives the run as stored under the card-run lock, which
   * must still be a CLOSE run with its merge verified at the caller's lease generation. The write runs inside the card lease
   * section, after a fence on a clock read there; `before` runs there too, right before the write.
   */
  private writeClosure(goal: Goal, card: Card, generation: number, change: (stored: CardRun) => CardRun, before?: (next: CardRun) => void): CardRun {
    const key = resourceKeys.card(this.repo.key, card.id);
    let next: CardRun;
    return this.updateRun(
      goal.id,
      card.id,
      (stored) => {
        if (!stored || stored.state !== 'CLOSE' || !stored.mergeVerified) throw new Error(`card ${card.id} is ${stored?.state ?? 'without a run'}${stored?.mergeVerified ? '' : ' without a verified merge'} now; nothing is written`);
        if (stored.ownerGeneration !== generation) throw new Error(`card ${card.id} is at lease generation ${stored.ownerGeneration ?? 'none'} now, this close started at ${generation}; nothing is written`);
        return (next = change(stored));
      },
      (write) => {
        this.leases.update(key, (lease) => {
          this.leases.fence(key, generation, currentActor(), this.clock());
          before?.(next);
          write();
          return lease;
        });
      },
    );
  }

  /**
   * A write of the follow-up step: `writeClosure` on a run whose step is open, with the persisted goal live and at the
   * caller's generation inside the lock sections.
   */
  private writeFollowups(goal: Goal, card: Card, generation: number, change: (stored: CardRun) => CardRun, before?: (next: CardRun) => void): CardRun {
    return this.writeClosure(
      goal,
      card,
      generation,
      (stored) => {
        if (stored.closure.followups) throw new Error(`the step was recorded meanwhile (${stored.followupIssue ? `issue #${stored.followupIssue}` : (stored.followupNote ?? 'no issue')})`);
        return change(stored);
      },
      (next) => {
        const persisted = this.store.getGoal(goal.id);
        if (!persisted || persisted.terminal) throw new Error(`goal ${goal.id} is terminal (${persisted?.state ?? 'no record'}); closure cannot change`);
        if (persisted.generation !== goal.generation) throw new Error(`goal ${goal.id} is at generation ${persisted.generation}, the caller holds ${goal.generation}; reload the goal before closing`);
        before?.(next);
      },
    );
  }

  /**
   * The follow-up step (card T1-REVIEW-FOLLOWUP-ISSUE-2): one GitHub issue of the run's advisory and deferred findings. The
   * issue is looked up by its marker among the issues of the label; with none found, `followupPending` is stored and the
   * issue submitted once. A submission whose outcome is unknown leaves `followupPending`, and from then on the step only looks
   * the issue up, in the stored repository and by the stored marker, until the operator skips the step with a reason.
   */
  private recordFollowups(goal: Goal, card: Card, generation: number, skip: string | undefined): CardRun {
    const run = this.store.getCardRun(goal.id, card.id);
    if (!run) throw new Error(`card ${card.id} has no run in goal ${goal.id}`);
    if (run.closure.followups) return run;
    type Target = { repository: string; marker: string };
    /** `target` is what the caller looked up; null when it decided on a run with no pending record; undefined for a skip. */
    const dispose = (issue: number | null, note: string | undefined, target: Target | null | undefined): CardRun =>
      this.writeFollowups(
        goal,
        card,
        generation,
        (stored) => {
          const { followupNote, followupPending: pending, ...rest } = stored;
          void followupNote;
          if (pending && target !== undefined && !(target && pending.repository === target.repository && pending.marker === target.marker)) throw new Error(`a submission for ${pending.marker} in ${pending.repository} was stored meanwhile by session ${pending.by}`);
          return { ...rest, closure: { ...stored.closure, followups: true }, followupIssue: issue, ...(note === undefined ? {} : { followupNote: note }) };
        },
        (next) => void this.journal(goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: card.id, generation: goal.generation, data: { kind: 'followups-recorded', closure: next.closure, followupIssue: issue, ...(note === undefined ? {} : { followupNote: note }) } }),
      );
    if (skip !== undefined) return dispose(null, skip, undefined);
    const pending = run.followupPending;
    let target: Target;
    let sha = '';
    if (pending) target = { repository: pending.repository, marker: pending.marker };
    else {
      const repository = this.config.repository;
      if (this.config.shipPath !== 'github') return dispose(null, `no issue: the ship path is ${this.config.shipPath}, not github`, null);
      if (!repository) return dispose(null, 'no issue: no repository is configured', null);
      if (!followupFindings(run).length) return dispose(null, 'no issue: the run has no advisory or deferred finding', null);
      sha = run.candidate?.sha ?? run.pr?.headRefOid ?? '';
      if (!sha) throw new Error(`the run has neither a candidate nor a PR head, so no marker names its issue; record the step with \`aidlc card close ${card.id} --skip-followups "<why>"\``);
      target = { repository, marker: findingMarker(card.id, run.pr?.number, sha, 'review followups') };
    }
    const record = (issue: number): CardRun => {
      try {
        return dispose(issue, undefined, target);
      } catch (err) {
        throw new Error(`issue #${issue} of ${target.repository} holds the follow-ups and is not recorded: ${(err as Error).message}`);
      }
    };
    const main = this.repo.mainRoot;
    const found = this.gh
      .issuesWithLabel(target.repository, FOLLOWUP_LABEL, main)
      .filter((issue) => issue.body.split(/\r?\n/).findLast((line) => line !== '') === target.marker)
      .map((issue) => issue.number);
    if (found.length) return record(Math.min(...found));
    const recovery = `run \`aidlc card close ${card.id} --followups\` again later, which records the issue once it is listed, or \`aidlc card close ${card.id} --skip-followups "<why>"\``;
    if (pending) throw new Error(`no issue of ${pending.repository} ends with ${pending.marker}, which session ${pending.by} submitted at ${pending.at} with an unknown outcome; nothing is submitted again: ${recovery}`);
    this.gh.ensureLabel(target.repository, FOLLOWUP_LABEL, main);
    const reserved = this.writeFollowups(goal, card, generation, (stored) => {
      if (stored.followupPending) throw new Error(`a submission for ${stored.followupPending.marker} was stored meanwhile by session ${stored.followupPending.by}`);
      return { ...stored, followupPending: { ...target, at: this.clock(), by: currentActor().session } };
    });
    let issue: number;
    try {
      issue = this.gh.submitIssue(target.repository, `Review follow-ups: ${card.id}`, followupIssueBody(card.id, run.pr?.number, sha, followupFindings(reserved), target.marker), FOLLOWUP_LABEL, main);
    } catch (err) {
      throw new Error(`the submission for ${target.marker} in ${target.repository} may have filed the issue: ${(err as Error).message}; ${recovery}`);
    }
    return record(issue);
  }

  /**
   * The evidence step of a closing card: the goal manifest holds an intact file retained for the card. The manifest and
   * the evidence tree decide it and nothing is written. A failure names the retain command, with the verdict of the last
   * passing decision where that file still exists.
   */
  private checkRetained(goal: Goal, card: Card, run: CardRun): void {
    if (this.config.shipPath === 'dry-run') return;
    const evidence = new EvidenceStore(this.paths.evidence, goal.id);
    let state: string;
    try {
      const entries = evidence.load(goal.id, goal.generation, goal.revision, this.clock()).entries.filter((e) => e.cardId === card.id);
      if (entries.some((e) => evidence.intact(e))) return;
      state = entries.length ? `the files retained for ${card.id} are missing or altered` : `the manifest of ${goal.id} holds no file retained for ${card.id}`;
    } catch (err) {
      // A retain loads the same file, so it fails the same way until the file is restored.
      state = `the manifest of ${goal.id} cannot be read, so restore it first (${oneLine((err as Error).message)})`;
    }
    const passed = run.review.invocations.filter((i) => i.outcome === 'pass').at(-1);
    const verdict = passed?.verdictRef;
    const file = verdict ? [verdict, path.join(evidence.dir, 'review', card.id, path.basename(verdict))].find((f) => existsSync(f)) : undefined;
    throw new Error(`${state}; run aidlc evidence retain --goal ${goal.id} --card ${card.id} --id ${card.id}.verdict --kind review-verdict --file ${file ? `"${file}"` : '<file>'} --candidate ${passed?.candidateDigest ?? '<digest>'}`);
  }

  /**
   * The cleanup step of a closing card: the files directly under `.review/` go to their own directory of the evidence
   * tree, outside the manifest, then git removes the worktree. Nothing at the expected path means an earlier call
   * finished the step, so a retry after a crash succeeds. A directory there that git does not list, empty or holding only
   * the `node_modules` link, is removed, before or after this call's own removal (card T0-CLOSE-LEFTOVER-DIR); any other
   * path there is left for the operator, not recorded as clean.
   */
  private reclaimWorktree(goal: Goal, card: Card): void {
    if (this.config.shipPath === 'dry-run') return;
    const expected = cardWorktreePath(resolveWorktreeRoot(this.config, this.repo.mainRoot), card.id);
    const found = this.git.findWorktree(this.repo.mainRoot, card.id, expected);
    if (found.mismatch) throw new Error(found.mismatch);
    const leftover = (): void => {
      if (!existsSync(expected)) return;
      // `lstat` reads a link as no directory, so a file or a link at the path is refused like a worktree git lists there.
      const held = !lstatSync(expected).isDirectory() || this.git.worktrees(this.repo.mainRoot).some((e) => sameDirectory(e.path, expected));
      if (held || !removeLeftover(expected)) throw new Error(`${expected} exists and git lists no worktree of branch ${card.id} there`);
    };
    if (!found.entry) return leftover();
    if (!sameDirectory(found.entry.path, expected)) throw new Error(`worktree for ${card.id} is at ${found.entry.path}, expected ${expected}`);
    retireWorktree(this.git, this.repo.mainRoot, found.entry.path, path.join(this.paths.evidence, goal.id, 'review', card.id));
    leftover();
  }

  /** The metadata step: `status: merged` in the card file of the main checkout, which the session commits. */
  private writeMergedStatus(card: Card): void {
    if (this.config.shipPath === 'dry-run') return;
    const file = path.join(this.repo.mainRoot, this.config.cardsDir, `${card.id}.md`);
    const text = readFileSync(file, 'utf8');
    const merged = withCardStatus(text, 'merged');
    if (merged !== text) atomicWriteText(file, merged);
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

/**
 * Text the loop read from outside (a reviewer's reason, a ship or CI output line, a gh field, an intent line) in a narration or a
 * stop detail: each value is a JSON string, so a quote or a line break inside it cannot end it and it never reads as the loop's
 * own words (card T0-NARRATION-QUOTE). The stored records keep the value as it is.
 */
export function quotedList(values: string[], separator = ' | '): string {
  return values.map((v) => JSON.stringify(v)).join(separator);
}

/**
 * True only when a line of the ship output is git's or GitHub's own merge-conflict diagnostic, anchored at the start of
 * the line: `CONFLICT (...)`, `Automatic merge failed; fix conflicts and then commit the result.`, `Merge conflict in ...`,
 * or gh's `Pull request #N is not mergeable: the merge commit cannot be cleanly created` (optionally behind gh's failure
 * glyph). A quoted message, a resume command or a card id never starts a line that way, so they never count, while a
 * genuine diagnostic that happens to mention a file such as `resume.ts` still does.
 */
export function hasConflictDiagnostic(receipt: { stdout: string; stderr: string }): boolean {
  const diagnostic = [
    /^CONFLICT \(/,
    /^Automatic merge failed; fix conflicts and then commit the result\.$/,
    /^Merge conflict in /,
    /^(?:X |\u2717 )?Pull request #\d+ is not mergeable: the merge commit cannot be cleanly created/,
  ];
  return `${receipt.stdout}\n${receipt.stderr}`
    .split(/\r?\n/)
    .map((l) => l.trim())
    .some((line) => diagnostic.some((re) => re.test(line)));
}

/** A pending repair clears on a successful attempt; a rejected RED receipt clears only when the success brings a replacement receipt, so the rejected one is never reloaded as proof. */
export function clearsPendingRepair(pending: CardRun['pendingRepair'], input: { outcome: 'success' | 'fail' | 'not-counted'; redReceipt?: string }): boolean {
  if (!pending || input.outcome !== 'success') return false;
  if (pending.kind !== 'red-missing') return true;
  return input.redReceipt !== undefined && input.redReceipt !== pending.rejectedReceipt;
}

/** A ship-side setback that is not the code's fault (a merge conflict, a rejected RED receipt) reopens a succeeded episode so the next attempt is admitted without counting a failure. */
export function reopenEpisode(episode: NonNullable<CardRun['effort']> | undefined): NonNullable<CardRun['effort']> | undefined {
  if (!episode || episode.terminal !== 'succeeded') return episode;
  return { ...episode, terminal: undefined };
}
