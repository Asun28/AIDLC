/**
 * Removing card worktrees: the copy of `.review/` and `git worktree remove` the cleanup step of `card close` uses, and the
 * sweep over every linked worktree (card T0-WORKTREE-RECLAIM-2). The sweep writes no record. The goals, runs, leases,
 * operations and git decide what may go, and every branch stays, so `git worktree add` undoes a removal.
 */
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, rmdirSync, unlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadCardRegistry } from '../artifacts/card.ts';
import { resolveWorktreeRoot, type ProjectConfig } from '../config.ts';
import { LeaseStore, resourceKeys } from '../coordination/lease.ts';
import { cardWorktreePath } from '../delivery/worktree.ts';
import { OperationLedger } from '../coordination/reconcile.ts';
import { goalEnded, leaseLive, sameLeaseOwner, type CardRun, type Goal } from '../core/types.ts';
import { runSync } from '../probes/exec.ts';
import { GitProbe, oneLine, type WorktreeEntry } from '../probes/git.ts';
import type { GoalStore } from '../state/goal-store.ts';
import { currentActor } from '../state/journal.ts';
import type { RepoIdentity, StatePaths } from '../state/paths.ts';

/** Ignored paths a removal may take: `.review/` is copied first and a command rebuilds the other two. */
const REPLACEABLE = new Set(['.review/', 'node_modules/', 'dist/']);

/** `findWorktree` folds case, which on a case-sensitive filesystem joins two directories; their real paths stay apart. */
export function sameDirectory(a: string, b: string): boolean {
  try {
    return realpathSync.native(a) === realpathSync.native(b);
  } catch {
    return false;
  }
}

/** `p` resolved, with the real path of its parent directory and its own name as written; the resolved text when that read throws. */
function parentResolved(p: string): string {
  const abs = path.resolve(p);
  try {
    return path.join(realpathSync.native(path.dirname(abs)), path.basename(abs));
  } catch {
    return abs;
  }
}

/**
 * Whether git lists a worktree at `dir`, one of the `names` the listing of the root gave (card T0-RECLAIM-ROOT-FOLDERS). Only
 * the parent directories are read, so a child that cannot be read still matches, a root reached through a link included.
 * A listed name that differs from the entry's in letter case alone is that entry only on a file system that folds case: the
 * listing gave no entry of that name, and `lstat` of it finds the entry or cannot read it. Where case is kept, that name is
 * an entry of its own, or `lstat` finds nothing there, a worktree removed earlier in the sweep included.
 */
function listedAt(listedPath: string, dir: string, names: string[]): boolean {
  const [a, b] = [parentResolved(listedPath), parentResolved(dir)];
  if (a === b) return true;
  const name = path.basename(a);
  if (path.dirname(a) !== path.dirname(b) || name.toLowerCase() !== path.basename(b).toLowerCase() || names.includes(name)) return false;
  try {
    lstatSync(a);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException | undefined)?.code !== 'ENOENT';
  }
}

/** The files directly under `.review/` go to `kept` under their own names, outside the manifest, then git removes the worktree. */
export function retireWorktree(git: GitProbe, mainRoot: string, worktree: string, kept: string): void {
  keepReview(worktree, kept);
  git.removeWorktree(mainRoot, worktree);
}

/** The files directly under `.review/` of `worktree` copied to `kept`, each read back. */
function keepReview(worktree: string, kept: string): void {
  const reviewDir = path.join(worktree, '.review');
  if (existsSync(reviewDir)) {
    mkdirSync(kept, { recursive: true });
    const files = readdirSync(reviewDir, { withFileTypes: true, encoding: 'buffer' }).filter((f) => f.isFile()).map((f) => f.name);
    const at = (root: string, name: Buffer) => Buffer.concat([Buffer.from(root + path.sep), name]);
    for (const name of files) copyFileSync(at(reviewDir, name), at(kept, name));
    // Two names the worktree keeps apart can reach one file here, so each copy is read back before the removal.
    for (const name of files) {
      if (!readFileSync(at(reviewDir, name)).equals(readFileSync(at(kept, name)))) throw new Error(`the copy of .review/${name.toString()} in ${kept} differs from the file; another name may have reached it`);
    }
  }
}

/** Why a leftover stays before any git call (card T0-CLEANUP-LEFTOVER-REMOVE): a `.git` directory or link, a link at any depth, or a `.git` file whose `gitdir:` target exists, read as git reads it after the scan, so no lookup passes a link; `lstat` reads each entry by its name bytes and enters no link. */
export function repositoryOrLink(dir: string): string | undefined {
  const dotGit = path.join(dir, '.git');
  const at = lstatSync(dotGit, { throwIfNoEntry: false });
  if (at && !at.isFile()) return `${dotGit} names a repository`;
  const walk = (from: Buffer): Buffer | undefined => {
    for (const name of readdirSync(from, { encoding: 'buffer' })) {
      const entry = Buffer.concat([from, Buffer.from(path.sep), name]);
      const s = lstatSync(entry);
      const found = s.isSymbolicLink() ? entry : s.isDirectory() ? walk(entry) : undefined;
      if (found) return found;
    }
    return undefined;
  };
  const link = walk(Buffer.from(dir));
  if (link) return `${link.toString()} is a link`;
  const text = at ? readFileSync(dotGit) : Buffer.alloc(0);
  const target = text.subarray(8, text.length - (/[\r\n]*$/.exec(text.toString('latin1'))?.[0].length ?? 0));
  const full = path.isAbsolute(target.toString('latin1')) ? target : Buffer.concat([Buffer.from(dir + path.sep), target]);
  return text.subarray(0, 8).toString('latin1') === 'gitdir: ' && lstatSync(full, { throwIfNoEntry: false }) ? `${dotGit} names a repository` : undefined;
}

/** A leftover that `repositoryOrLink` and `leftoverReason` give no reason for: its `.review/` files go to `kept`, then the directory is removed. */
export function removeCheckedLeftover(dir: string, kept: string): void {
  keepReview(dir, kept);
  rmSync(dir, { recursive: true });
}

/**
 * The directory git can leave at a removed worktree's path (card T0-CLOSE-LEFTOVER-DIR): when one listing shows no entry or
 * only a `node_modules` link, the link itself goes, never what it points to, then the empty directory. Any other content
 * returns false and nothing is removed. With `dryRun` it only returns whether it would remove.
 */
export function removeLeftover(dir: string, dryRun = false): boolean {
  const names = readdirSync(dir);
  if (names.length > 1) return false;
  if (names.length === 1) {
    const link = path.join(dir, names[0]!);
    if (names[0] !== 'node_modules' || !lstatSync(link).isSymbolicLink()) return false;
    if (!dryRun) unlinkSync(link);
  }
  if (!dryRun) rmdirSync(dir);
  return true;
}

/** Why a leftover stays (card T0-CLEANUP-LEFTOVER-CHECK): a resolved `os.tmpdir()` inside `dir` or `mainRoot`, with no git call; else `<n> findings: <the first three>` of `leftoverFindings`, whose index is in a new temporary directory removed after, the one-line error of a failed git call, or undefined. */
export function leftoverReason(git: GitProbe, mainRoot: string, dir: string, branch: string): string | undefined {
  const tmp = realpathSync.native(os.tmpdir());
  const inside = (tree: string) => { const rel = path.relative(realpathSync.native(tree), tmp); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
  const tree = [dir, mainRoot].find(inside);
  if (tree) return `the temporary directory ${tmp} is inside ${tree}`;
  const temp = mkdtempSync(path.join(os.tmpdir(), 'aidlc-leftover-'));
  try {
    const findings = git.leftoverFindings(mainRoot, dir, branch, path.join(temp, 'index'));
    return findings.length ? `${findings.length} findings: ${findings.slice(0, 3).join(', ')}` : undefined;
  } catch (err) {
    return oneLine((err as Error).message);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

/**
 * Whether `dir` is still there after a `git worktree remove` of the sweep that exited 0 (card T0-RECLAIM-LEFTOVER-DIR): a
 * directory git left, itself no link and no listed worktree, goes by `removeLeftover`; any other path stays as it is.
 */
function keptAfterRemoval(git: GitProbe, mainRoot: string, dir: string): boolean {
  // `lstat` finds a link whose target is gone and reads a link as no directory, so a file or a link at the path stays.
  const at = lstatSync(dir, { throwIfNoEntry: false });
  if (!at) return false;
  const held = !at.isDirectory() || git.worktrees(mainRoot).some((e) => sameDirectory(e.path, dir));
  return held || !removeLeftover(dir);
}

export interface ReclaimDeps {
  paths: StatePaths;
  repo: RepoIdentity;
  config: ProjectConfig;
  store: GoalStore;
  leases?: LeaseStore;
  ops?: OperationLedger;
  git?: GitProbe;
  now?: () => string;
}

export interface ReclaimRow {
  cardId: string;
  path: string;
  action: 'removed' | 'would remove' | 'skipped' | 'failed';
  reason: string;
}

/** A goal holding a run of the card, the latest goal first. */
interface Held {
  goal: Goal;
  run: CardRun;
}

type Decision = { skip: string } | { finished: string; goalId: string };

/** The conditions of card R2, then R3, with git last because it is the slowest; the first that fails names the skip. */
function decide(deps: Required<Pick<ReclaimDeps, 'leases' | 'ops' | 'git' | 'now'>> & ReclaimDeps, entry: WorktreeEntry, root: string, cards: Map<string, { status: string; superseded_by?: string }>, goals: Goal[], held: Held[]): Decision {
  const cardId = entry.branch;
  if (!cardId || !sameDirectory(entry.path, cardWorktreePath(root, cardId))) return { skip: `not a card worktree at ${root}` };
  const card = cards.get(cardId);
  if (!card) return { skip: `no card file for ${cardId}` };
  const live = goals.find((g) => !goalEnded(g) && (g.cards.includes(cardId) || held.some((h) => h.goal.id === g.id)));
  if (live) return { skip: `goal ${live.id} is not terminal` };
  const first = held[0];
  if (!first) return { skip: `no run of ${cardId}` };
  // The newest goal that names the card decides, one that stopped before its run included.
  const latest = goals.find((g) => g.cards.includes(cardId) || held.some((h) => h.goal.id === g.id)) ?? first.goal;
  const run = held.find((h) => h.goal.id === latest.id)?.run;
  const finished = card.superseded_by ? `superseded by ${card.superseded_by}` : card.status === 'merged' || run?.state === 'DONE' ? 'merged' : latest.stop?.reason === 'cancelled' ? `goal ${latest.id} was cancelled` : undefined;
  if (!finished) return { skip: `not merged, superseded or cancelled: goal ${latest.id} is ${latest.state}, a ruling may resume it` };
  const lease = deps.leases.read(resourceKeys.card(deps.repo.key, cardId));
  const me = currentActor();
  if (lease && !lease.released && leaseLive(lease, deps.now()) && !sameLeaseOwner(lease.owner, me)) return { skip: `lease held by ${lease.owner.session} until ${lease.expiresAt}` };
  const open = held.flatMap((h) => deps.ops.unresolved(h.goal.id, cardId));
  if (open[0]) return { skip: `unresolved operation ${open[0].id}` };
  if (entry.locked) return { skip: 'locked worktree' };
  if (deps.git.status(entry.path).dirty) return { skip: 'modified or untracked files' };
  const lost = deps.git.ignored(entry.path).filter((p) => !REPLACEABLE.has(p));
  const reviewDir = path.join(entry.path, '.review');
  const review = lstatSync(reviewDir, { throwIfNoEntry: false });
  // A committed link is clean to git, and the copy would follow it out of the worktree.
  if (review && !review.isDirectory()) return { skip: '.review is not a directory' };
  if (review) lost.push(...readdirSync(reviewDir, { withFileTypes: true }).filter((f) => !f.isFile()).map((f) => `.review/${f.name}`));
  if (lost.length) return { skip: `ignored paths the removal would delete: ${lost.join(', ')}` };
  return { finished, goalId: latest.id };
}

/**
 * One row for each linked worktree, the main checkout left out, then one for each directory of the root git lists no worktree at. A failure on one worktree is its row and the sweep goes
 * on. No lock spans the check and the removal: a stopped card often holds an expired lease only a takeover could claim.
 */
export function sweepWorktrees(deps: ReclaimDeps, options: { dryRun?: boolean } = {}): ReclaimRow[] {
  const { repo, config, paths, store } = deps;
  if (config.shipPath === 'dry-run' || !repo.isGit) return [];
  const git = deps.git ?? new GitProbe(runSync);
  const listed = git.worktrees(repo.mainRoot);
  const linked = listed.filter((e) => !e.bare && !sameDirectory(e.path, repo.mainRoot));
  const root = resolveWorktreeRoot(config, repo.mainRoot);
  // The entries directly under the root (card T0-RECLAIM-ROOT-FOLDERS); each one is read inside its own row below.
  const names = existsSync(root) ? readdirSync(root) : [];
  const entries = names.map((name) => path.join(root, name));
  if (linked.length === 0 && entries.length === 0) return [];
  const full = { ...deps, git, leases: deps.leases ?? new LeaseStore(paths.leases), ops: deps.ops ?? new OperationLedger(paths.operations), now: deps.now ?? (() => new Date().toISOString()) };
  const cards = new Map(loadCardRegistry(path.join(repo.mainRoot, config.cardsDir), path.join(repo.mainRoot, config.archiveDir)).cards.map((p) => [p.card.id, p.card]));
  // With no linked worktree no goal decides a row, so a goal record that cannot be read changes none.
  const goals = linked.length === 0 ? [] : store.listGoals();
  const held = new Map<string, Held[]>();
  for (const goal of goals) {
    for (const run of store.listCardRuns(goal.id)) held.set(run.cardId, [...(held.get(run.cardId) ?? []), { goal, run }]);
  }
  const rows = linked.map((entry) => {
    const cardId = entry.branch ?? path.basename(entry.path);
    const row = (action: ReclaimRow['action'], reason: string): ReclaimRow => ({ cardId, path: entry.path, action, reason });
    try {
      const decision = decide(full, entry, root, cards, goals, held.get(cardId) ?? []);
      if ('skip' in decision) return row('skipped', decision.skip);
      if (options.dryRun) return row('would remove', decision.finished);
      retireWorktree(git, repo.mainRoot, entry.path, path.join(paths.evidence, decision.goalId, 'review', cardId));
      if (keptAfterRemoval(git, repo.mainRoot, entry.path)) return row('failed', `git worktree remove exited 0 and ${entry.path} is still there; the sweep left it as it is`);
      return row('removed', decision.finished);
    } catch (err) {
      return row('failed', oneLine((err as Error).message));
    }
  });
  // A directory goes only when its card is merged and it is empty or holds only the node_modules link; the link is not followed.
  const leftovers = entries.flatMap((dir): ReclaimRow[] => {
    const cardId = path.basename(dir);
    const row = (action: ReclaimRow['action'], reason: string): ReclaimRow[] => [{ cardId, path: dir, action, reason }];
    try {
      // A path git lists gets no row (R4), and a link or a file neither.
      if (listed.some((e) => listedAt(e.path, dir, names))) return [];
      if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) return [];
      const card = cards.get(cardId);
      if (!card) return row('skipped', `no card file for ${cardId}`);
      if (card.status !== 'merged') return row('skipped', `card ${cardId} is ${card.status}, not merged`);
      if (!removeLeftover(dir, options.dryRun)) return row('skipped', 'not empty and not only a node_modules link');
      return row(options.dryRun ? 'would remove' : 'removed', 'merged, no worktree listed');
    } catch (err) {
      return row('failed', oneLine(err instanceof Error ? err.message : String(err)));
    }
  });
  return [...rows, ...leftovers];
}
