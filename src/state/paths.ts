/**
 * Canonical state location.
 *
 * Runtime state must live outside feature worktrees and be visible to every session that
 * works on the same repository (plan v5 MS1/MS5). For a git repository that means the main
 * checkout's directory (the parent of `git rev-parse --git-common-dir`), so every linked
 * worktree resolves to the same `.aidlc/` directory. `AIDLC_STATE_DIR` overrides it.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { hostname } from 'node:os';
import path from 'node:path';
import { ENV_NAMES } from '../core/env-name.ts';

export interface StatePaths {
  root: string;
  goals: string;
  cards: string;
  journal: string;
  leases: string;
  reviewQueue: string;
  operations: string;
  evidence: string;
  board: string;
  releases: string;
  incidents: string;
}

export interface RepoIdentity {
  /** Canonical main checkout path (git common dir parent), or cwd when not a repository. */
  mainRoot: string;
  /** Worktree root for the current working directory. */
  worktreeRoot: string;
  isGit: boolean;
  /** Short stable key derived from the canonical path. */
  key: string;
}

/**
 * How long the repository lookup's `git` may run (card T0-DOCTOR-PROBE-TIMEOUT, issue 371): long enough for a cold start
 * on Windows CI, where the first doctor of a job takes 17-32 s.
 */
export const GIT_LOOKUP_TIMEOUT_MS = 120_000;

/** A git that did not exit within its bound; `resolveRepoIdentity` keeps its message for the directory (card T0-HOOK-GIT-ONCE). */
class GitTimeoutError extends Error {}
const notExited = (args: string[], timeoutMs: number, cwd: string): string => `git ${args.join(' ')} did not exit within ${timeoutMs} ms in ${cwd}`;

/**
 * Runs git through `spawner` (a test seam) and returns its trimmed stdout on exit 0, else undefined. A git that does not exit
 * within `timeoutMs` is ended by `spawnSync` and throws a `GitTimeoutError` that names the command, the bound and the directory.
 */
export function gitOut(args: string[], cwd: string, spawner: typeof spawnSync = spawnSync, timeoutMs: number = GIT_LOOKUP_TIMEOUT_MS): string | undefined {
  const res = spawner('git', args, { cwd, encoding: 'utf8', windowsHide: true, timeout: timeoutMs });
  if ((res.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT') throw new GitTimeoutError(notExited(args, timeoutMs, cwd));
  if (res.status !== 0) return undefined;
  return res.stdout.trim();
}

/**
 * Repository identity is asked for several times per CLI call (context, state paths, session id, hooks);
 * it costs one `git rev-parse` per process and cwd. The cache is per process, and the CLI never resets it: an
 * identity resolved before a repository was created in that directory stays until the process ends. Only tests
 * reset it, through `resetRepoIdentityForTests`.
 */
const identityCache = new Map<string, RepoIdentity>();
/** A timed-out lookup's message by key: later lookups of that key throw it and start no git (card T0-HOOK-GIT-ONCE, issue 667). */
const timeouts = new Map<string, string>();

/** One spawn for both refs: git prints them in argument order. */
const IDENTITY_ARGS = ['rev-parse', '--git-common-dir', '--show-toplevel'];

/** The identity of `cwd` from the output of `git rev-parse` (`IDENTITY_ARGS`); `out` is undefined when git failed. */
function identityFrom(cwd: string, out: string | undefined): RepoIdentity {
  const key = path.resolve(cwd);
  const [common, top] = out ? out.split(/\r?\n/).map((line) => line.trim()) : [];
  if (!common || !top) return { mainRoot: key, worktreeRoot: key, isGit: false, key: shortKey(key) };
  const commonAbs = canonical(path.resolve(cwd, common));
  const mainRoot = canonical(path.resolve(commonAbs, '..'));
  const worktreeRoot = canonical(path.resolve(top));
  return { mainRoot, worktreeRoot, isGit: true, key: shortKey(mainRoot) };
}

export function resolveRepoIdentity(cwd: string = process.cwd()): RepoIdentity {
  const key = path.resolve(cwd);
  const cached = identityCache.get(key);
  if (cached) return cached;
  const timeout = timeouts.get(key);
  if (timeout !== undefined) throw new Error(timeout);
  let out: string | undefined;
  try {
    out = gitOut(IDENTITY_ARGS, cwd);
  } catch (err) {
    if (err instanceof GitTimeoutError) timeouts.set(key, err.message);
    throw err;
  }
  const identity = identityFrom(cwd, out);
  identityCache.set(key, identity);
  return identity;
}

/** `spawnSync`'s default `maxBuffer`: one count over stdout and stderr together; more output than this ends the child, and the call reads none. */
const MAX_OUTPUT = 1024 * 1024;

/**
 * A finished lookup: `answered` when git ran, with its output read as `gitOut` reads it; not answered when the spawn itself
 * failed (a throw, an `error` event, no output streams), which caches nothing (R3 decision 1).
 */
type Lookup = { answered: true; out: string | undefined } | { answered: false; timeout?: string };

/** The lookup `prefetchRepoIdentity` started, for the one cwd it was started in. */
let prefetch: { key: string; lookup: Promise<Lookup> } | undefined;

/** Tests only (the in-process CLI helper): empties the identity cache and drops a pending prefetch, whose git child still runs to its end. */
export function resetRepoIdentityForTests(): void {
  identityCache.clear();
  timeouts.clear();
  prefetch = undefined;
}

/** Ends a child and stops reading it. Each step runs whatever the one before did, and a failure of any step changes nothing. */
function endChild(steps: (() => void)[]): void {
  for (const step of steps) {
    try {
      step();
    } catch {
      /* the lookup is already settled, and the process exit ends what is left */
    }
  }
}

/**
 * Starts the `git rev-parse` of `resolveRepoIdentity` for `cwd` without waiting for it, so git runs while the caller loads
 * its modules (the hook entry, card T0-HOOK-GIT-PREFETCH). The same arguments, environment and window flag as the
 * synchronous call, and its output read as that call reads it: exit status 0 and stdout trimmed, and no output when stdout
 * and stderr together pass `MAX_OUTPUT` (the child is ended and reading stops, as `spawnSync` does, and at most `MAX_OUTPUT`
 * bytes stay buffered). A failed read of a stream leaves the exit status and the bytes read, as it does for `spawnSync`. A
 * spawn that fails in any way is no lookup, so the identity is then asked of git synchronously as before. Every outcome is
 * settled before any cleanup, so a kill that errors or throws cannot change it or leave it pending (R3 decision 2). A git
 * still running at `timeoutMs` (`GIT_LOOKUP_TIMEOUT_MS` by default) settles with its timeout, then the child is ended
 * (card T0-PREFETCH-TIMEOUT, issue 456); `settleRepoIdentity` keeps that timeout (card T0-HOOK-GIT-ONCE). `spawner` is a test seam.
 */
export function prefetchRepoIdentity(cwd: string, spawner: typeof spawn = spawn, timeoutMs: number = GIT_LOOKUP_TIMEOUT_MS): void {
  if (prefetch) return;
  const lookup = new Promise<Lookup>((resolve) => {
    const unanswered = () => resolve({ answered: false });
    const ignore = () => {
      /* the `close` event still reports the exit status */
    };
    try {
      const child = spawner('git', IDENTITY_ARGS, { cwd, windowsHide: true });
      let timer: ReturnType<typeof setTimeout> | undefined;
      const stopTimer = () => clearTimeout(timer);
      child.on('error', () => {
        stopTimer();
        unanswered();
      });
      const { stdout, stderr, stdin } = child;
      if (!stdout || !stderr || !stdin) {
        unanswered();
        endChild([() => child.kill()]);
        return;
      }
      const chunks: Buffer[] = [];
      let bytes = 0;
      /** Counts a chunk of either stream; past the limit the lookup is settled, then the child is ended. */
      const withinLimit = (d: Buffer): boolean => {
        bytes += d.length;
        if (bytes <= MAX_OUTPUT) return true;
        stopTimer();
        resolve({ answered: true, out: undefined });
        endChild([() => child.kill(), () => stdout.destroy(), () => stderr.destroy()]);
        return false;
      };
      stdout.on('error', ignore);
      stderr.on('error', ignore);
      stdin.on('error', ignore);
      stdout.on('data', (d: Buffer) => {
        if (withinLimit(d)) chunks.push(d);
      });
      stderr.on('data', withinLimit);
      child.on('close', (code) => {
        stopTimer();
        resolve({ answered: true, out: code === 0 ? Buffer.concat(chunks).toString('utf8').trim() : undefined });
      });
      /** Past the bound the lookup is settled with its timeout, then the child is ended; the timer alone keeps no process alive. */
      timer = setTimeout(() => {
        resolve({ answered: false, timeout: notExited(IDENTITY_ARGS, timeoutMs, cwd) });
        endChild([() => child.kill(), () => stdout.destroy(), () => stderr.destroy()]);
      }, timeoutMs);
      timer.unref();
      stdin.end();
    } catch {
      unanswered();
    }
  });
  prefetch = { key: path.resolve(cwd), lookup };
}

/**
 * Waits for the lookup `prefetchRepoIdentity` started and caches its identity when `cwd` resolves to the directory it ran
 * in and git answered, or keeps its timeout, so `resolveRepoIdentity(cwd)` spawns nothing; for any other cwd, a spawn that failed, or with no
 * lookup started, nothing changes and the identity is asked of git synchronously as before.
 */
export async function settleRepoIdentity(cwd: string): Promise<void> {
  if (!prefetch || prefetch.key !== path.resolve(cwd) || identityCache.has(prefetch.key)) return;
  const lookup = await prefetch.lookup;
  if (lookup.answered) identityCache.set(prefetch.key, identityFrom(cwd, lookup.out));
  else if (lookup.timeout !== undefined) timeouts.set(prefetch.key, lookup.timeout);
}

/** Canonical filesystem path (resolves 8.3 short names, symlinks and drive-letter case) when it exists. */
export function canonical(p: string): string {
  try {
    return realpathSync.native(p);
  } catch {
    return path.resolve(p);
  }
}

export function shortKey(input: string): string {
  const normalised = input.replace(/\\/g, '/').toLowerCase();
  return createHash('sha256').update(normalised).digest('hex').slice(0, 16);
}

export function resolveStatePaths(cwd: string = process.cwd(), env: NodeJS.ProcessEnv = process.env): StatePaths {
  const override = env[ENV_NAMES.stateDir];
  const root = override ? path.resolve(override) : path.join(resolveRepoIdentity(cwd).mainRoot, '.aidlc');
  return statePathsFromRoot(root);
}

/** The fix-task marker file in a state root: `aidlc card fix-task` writes it and the protect-tests hook reads it. */
export function fixTaskMarkerPath(root: string): string {
  return path.join(root, 'fix-task');
}

export function statePathsFromRoot(root: string): StatePaths {
  return {
    root,
    goals: path.join(root, 'goals'),
    cards: path.join(root, 'cards'),
    journal: path.join(root, 'journal'),
    leases: path.join(root, 'leases'),
    reviewQueue: path.join(root, 'review-queue'),
    operations: path.join(root, 'operations'),
    evidence: path.join(root, 'evidence'),
    board: path.join(root, 'board'),
    releases: path.join(root, 'releases'),
    incidents: path.join(root, 'incidents'),
  };
}

export function hostName(): string {
  try {
    return hostname();
  } catch {
    return 'unknown-host';
  }
}
