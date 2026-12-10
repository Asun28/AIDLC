/**
 * The members of `CardRunner` that the functions of the `card-*.ts` files take as `deps`, and the types those files and
 * `CardRunner` share.
 */
import type { CardRun, EffortLevel, Goal, OwedEvent, ShipMode, StopRecord } from '../core/types.ts';
import type { LeaseStore } from '../coordination/lease.ts';
import type { GitProbe } from '../probes/git.ts';
import type { SyncRunner } from '../probes/exec.ts';
import type { LessonsContext } from '../artifacts/lessons.ts';
import type { Journal } from '../state/journal.ts';
import type { RepoIdentity } from '../state/paths.ts';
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
