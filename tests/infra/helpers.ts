import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs, { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { Card, CardRun, Goal, type ActorIdentity, type DeliveryTarget, type StageStatus } from '../../src/core/types.ts';
import type { StatePaths } from '../../src/state/paths.ts';

const tempDirs = new Set<string>();
let exitHandlerRegistered = false;

/**
 * Creates a directory under `parent` and registers it for removal when this process exits normally.
 * Ownership: the process that creates a directory through `tmpDir` owns its removal. A process it starts
 * with that directory as its working directory or argument must be done with it before the owner exits,
 * and a child process never creates through `tmpDir` a directory its parent reads after the child exits.
 * A process that is killed before its exit handler runs leaves its directories.
 */
export function tmpDir(prefix = 'aidlc-', parent = os.tmpdir()): string {
  const dir = mkdtempSync(path.join(realpathSync.native(parent), prefix));
  tempDirs.add(dir);
  if (!exitHandlerRegistered) {
    exitHandlerRegistered = true;
    process.once('exit', () => void removeTempDirs());
  }
  return dir;
}

/**
 * Removes every directory `tmpDir` recorded, synchronously. A removal that throws (on Windows EBUSY or EPERM
 * while a process still holds the directory) is reported on stderr and the directory is left, still recorded.
 * Returns the directories it left; never throws and never changes the exit code.
 */
export function removeTempDirs(remove: (dir: string) => void = (dir) => rmSync(dir, { recursive: true, force: true, maxRetries: 3 })): string[] {
  const left: string[] = [];
  for (const dir of [...tempDirs]) {
    try {
      remove(dir);
      tempDirs.delete(dir);
    } catch (error) {
      left.push(dir);
      try {
        const code = (error as { code?: unknown } | null)?.code;
        process.stderr.write(`aidlc tests: could not remove ${dir} (${typeof code === 'string' ? code : 'unknown'})
`);
      } catch {
        /* reporting is best effort */
      }
    }
  }
  return left;
}

export function cleanup(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  } catch {
    /* best effort */
  }
}

/** Create every state subdirectory; moved from src/state/paths.ts with the same body (card T1-SWEEP2-TEST-ONLY). */
export function ensureStatePaths(paths: StatePaths): StatePaths {
  for (const dir of Object.values(paths)) mkdirSync(dir, { recursive: true });
  return paths;
}

export function actor(session: string, pid = 1000): ActorIdentity {
  return { session, pid, processStart: '2026-09-11T00:00:00.000Z', host: 'test-host' };
}

export function iso(offsetMs = 0, base = '2026-09-11T10:00:00.000Z'): string {
  return new Date(Date.parse(base) + offsetMs).toISOString();
}

export function allStages(overrides: Partial<Record<DeliveryTarget, StageStatus>> = {}): Record<DeliveryTarget, StageStatus> {
  return {
    development: 'pending',
    package: 'not_requested',
    staging: 'not_requested',
    production: 'not_requested',
    migration: 'not_requested',
    operations: 'not_requested',
    ...overrides,
  };
}

export function makeGoal(id = 'goal-1', overrides: Partial<Goal> = {}): Goal {
  const now = iso();
  return Goal.parse({
    schemaVersion: 1,
    id,
    generation: 0,
    revision: 0,
    revisions: [{ revision: 0, at: now, reason: 'intake', request: { text: 'Build the widget feature', source: 'natural-language' } }],
    repository: 'D:/tmp/repo',
    routing: {
      size: 'T1',
      sizeSource: 'inferred',
      kind: 'feature',
      target: 'development',
      targetSource: 'default',
      cardCount: 'unknown',
      modules: ['router', 'arc', 'card-loop'],
      nextModule: 'arc',
      dataImpact: false,
      reasons: ['kind=feature'],
    },
    target: 'development',
    stages: allStages(),
    state: 'RUN',
    deadlines: { createdAt: now, goalDeadline: iso(12 * 60 * 60 * 1000) },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

export function makeCard(id: string, overrides: Partial<Card> = {}): Card {
  return Card.parse({
    id,
    title: `card ${id}`,
    status: 'todo',
    branch: id,
    worktree: `C:\\wt\\${id}`,
    allow_paths: [`src/${id.toLowerCase()}/`],
    dod_command: 'npm test',
    ...overrides,
  });
}

export function makeCardRun(goalId: string, cardId: string, overrides: Partial<CardRun> = {}): CardRun {
  const now = iso();
  return CardRun.parse({
    goalId,
    cardId,
    cardRevision: 0,
    goalGeneration: 0,
    state: 'BUILD',
    startedAt: now,
    deadline: iso(3 * 60 * 60 * 1000),
    updatedAt: now,
    ...overrides,
  });
}

/** `body` with `fs[name]` throwing `error` for the path `target` and calling the real function for any other; the real function is restored after. */
export function failingFs<T>(name: 'readFileSync' | 'readdirSync', target: string, error: unknown, body: () => T): T {
  const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = mod[name]!;
  mod[name] = (...args: unknown[]) => {
    if (args[0] === target) throw error;
    return real(...args);
  };
  syncBuiltinESMExports();
  try {
    return body();
  } finally {
    mod[name] = real;
    syncBuiltinESMExports();
  }
}

/** An error of a row: its message, and its code unless the row has none. */
export function fsError(code: string | undefined, message: string): Error {
  return code === undefined ? new Error(message) : Object.assign(new Error(message), { code });
}

/** The variable the `npm test` step of the required ci.yml `check` job sets to `1`: there no host contract may skip (issue 1110). */
export const REQUIRE_HOST_CONTRACTS = 'AIDLC_REQUIRE_HOST_CONTRACTS';

/** Skips the test of `t` with the platform and `reason`, or fails it where `env` sets `REQUIRE_HOST_CONTRACTS` to `1`. */
export function skipHostContract(t: { skip(message: string): void }, reason: string, env: NodeJS.ProcessEnv = process.env): void {
  const message = `${process.platform}: ${reason}`;
  assert.notEqual(env[REQUIRE_HOST_CONTRACTS], '1', `${REQUIRE_HOST_CONTRACTS}=1: this host contract must run, not skip (${message})`);
  t.skip(message);
}

let gitConfig: string | undefined;
/**
 * The configuration file that the `git` helper reads beside that of the repository: no ignore file, and the `core.autocrlf` of this machine.
 * Code under test starts git with the settings of the machine, and a helper with another `core.autocrlf` can see each file it checks out as changed.
 */
function gitConfigFile(): string {
  if (gitConfig === undefined) {
    // `bool-or-str` and not `bool`, which fails on an `input` in one file also where a later file sets true. Exit 1: the key is not set.
    // Only `git config` obeys `GIT_CONFIG`. The `GIT_DIR` that is no repository keeps out the value of a repository around the current folder.
    const { status, stdout, stderr, error } = spawnSync('git', ['config', '--type=bool-or-str', '--get', 'core.autocrlf'], { env: { ...process.env, GIT_CONFIG: undefined, GIT_DIR: os.devNull }, encoding: 'utf8', windowsHide: true });
    const value = status === 1 ? 'false' : String(stdout).trim();
    assert.match(value, /^(true|false|input)$/i, `core.autocrlf of this machine: ${error ?? (stderr || value)}`);
    gitConfig = path.join(tmpDir('aidlc-git-config-'), 'config');
    writeFileSync(gitConfig, `[core]\n\tautocrlf = ${value}\n\texcludesFile =\n`);
  }
  return gitConfig;
}

/** Runs git in `cwd` with a fixed test identity, signing off and no setting of the system or the user but `core.autocrlf`, asserts exit 0, and returns its trimmed stdout. */
export function git(cwd: string, args: string[]): string {
  // A parent's GIT_ name (a hook sets GIT_INDEX_FILE, GIT_AUTHOR_NAME) moves git off `cwd`; Windows reads the names in any case.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_')));
  Object.assign(env, { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: gitConfigFile() });
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, env, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
