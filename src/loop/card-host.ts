/**
 * The members of `CardRunner` that the functions of the `card-*.ts` files take as `deps`, and the types those files and
 * `CardRunner` share.
 */
import type { CardRun, Card, EffortLevel, Goal, JournalEvent, LoopDod, OwedEvent, ShipMode, StopRecord } from '../core/types.ts';
import type { LeaseStore } from '../coordination/lease.ts';
import type { OperationLedger } from '../coordination/reconcile.ts';
import type { ReviewQueue } from '../coordination/review-queue.ts';
import type { GitProbe } from '../probes/git.ts';
import type { GhProbe } from '../probes/gh.ts';
import type { Runner, SyncRunner } from '../probes/exec.ts';
import type { LessonsContext } from '../artifacts/lessons.ts';
import type { ShipPath, ShipResult } from '../delivery/ship.ts';
import type { Journal } from '../state/journal.ts';
import type { GoalStore } from '../state/goal-store.ts';
import type { StatePaths, RepoIdentity } from '../state/paths.ts';
import type { ProjectConfig } from '../config.ts';

/** The fields and methods of `CardRunner` that a moved function reads through `deps`. `CardRunner` builds one in its constructor. */
export interface CardHost {
  readonly config: ProjectConfig;
  readonly repo: RepoIdentity;
  readonly git: GitProbe;
  readonly leases: LeaseStore;
  readonly runner: SyncRunner;
  readonly clock: () => string;
  readonly callRunner: SyncRunner;
  journal(goalId: string): Journal;
  updateRun(goalId: string, cardId: string, change: (current: CardRun | undefined) => CardRun, within?: (write: () => void) => void): CardRun;
  owe(goal: Goal, type: OwedEvent['type'], data: Record<string, unknown>): OwedEvent;
  owedWith(goalId: string, run: CardRun, ...fresh: OwedEvent[]): OwedEvent[];
  readonly store: GoalStore;
  readonly asyncRunner: Runner;
  worktreePath(cardId: string): string;
  lessonsFile(): string;
  buildSkills(goal: Goal, card: Card): string[];
  save(run: CardRun): CardRun;
  storedReason(reason: string): void;
  waitOn(run: CardRun, card: Card, on: string, pollSeconds: number, narration: string): { run: CardRun; directive: CardDirective };
  deliverOwed(goal: Goal, card: Card, read: CardRun, own?: { keys: string[]; extra?: Record<string, unknown>; hold?: string[] | 'others'; append?: DispatchWriter['append'] }): void;
  readonly queue: ReviewQueue;
  readonly shipPath: ShipPath;
  readonly allowShip: boolean;
  readonly callAsyncRunner: Runner;
  readonly paths: StatePaths;
  readonly ops: OperationLedger;
  readonly gh: GhProbe;
  shipBindings(run: CardRun, policy?: string): { policyHash: string; deltaPaths?: string[] };
  applyShipResult(goal: Goal, card: Card, run: CardRun, result: ShipResult, operationId: string, reviewKey: string, candidateDigest: string, bindings?: { policyHash?: string; deltaPaths?: string[] }, resume?: number): { run: CardRun; directive: CardDirective };
  saveRun(run: CardRun, within?: (write: () => void) => void): CardRun;
  deliverState(goal: Goal, card: Card, saved: CardRun, owed: OwedEvent, writer?: DispatchWriter): void;
  loopDod(card: Card, worktree: string | undefined, probe: { sha: string; clean: boolean } | undefined): LoopDod;
}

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
 * The run saves and journal appends of a `card next` dispatch, each admitted under the card lease's lock until the dispatch
 * holds a live lease of its own (`own`, after its renewal or claim), which no other session can take while it is live.
 */
export interface DispatchWriter {
  save: (run: CardRun) => CardRun;
  append: (event: Parameters<Journal['append']>[0]) => JournalEvent;
  own: () => void;
}
