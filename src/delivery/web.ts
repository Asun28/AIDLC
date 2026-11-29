/**
 * The `aidlc web` adapter (spec web-platform-tools, R5 R6 R9): its failure classes, its injectable dependencies, a holder
 * record lock and the verified install of a tool package in the OS cache. Every npm argument is a constant, a package of
 * the bin table or a version of three dot-separated numbers; the cache path reaches npm only as its working directory.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import type { ExecReceipt, Runner } from '../probes/exec.ts';
import { readDirNames, readJson, updateJson } from '../state/store.ts';

/** The classes of spec R9, in its order; `internal` is a failure no other class names. */
export const WEB_FAILURE_CLASSES = ['registry-unreachable', 'npm-missing', 'install-failed', 'guide-not-found', 'feature-gate', 'tool-failed', 'chrome-missing', 'daemon-unreachable', 'timeout', 'refused', 'internal'] as const;
export type WebFailureClass = (typeof WEB_FAILURE_CLASSES)[number];

export class WebError extends Error {
  readonly failureClass: WebFailureClass;
  constructor(failureClass: WebFailureClass, detail: string) {
    super(detail);
    this.name = 'WebError';
    this.failureClass = failureClass;
  }
}

/** The bin each installable package must provide; no other package is installed. */
const BINS = { 'modern-web-guidance': 'modern-web-guidance', 'chrome-devtools-mcp': 'chrome-devtools' } as const;
export type WebPackage = keyof typeof BINS;

/** Bounds in milliseconds (plan web-platform-tools, Defaults). */
const LIMITS = { registryMs: 30_000, installMs: 300_000, installLockWaitMs: 330_000, lockPollMs: 100 };
export type WebLimits = typeof LIMITS;

/** What a process probe reports for a pid: ended, or alive with its start time when the listing gives one. */
export type ProcessProbe = (pid: number) => Promise<{ alive: boolean; startMs?: number }>;

export interface WebDeps {
  runner: Runner;
  /** The clock, in epoch milliseconds. */
  now: () => number;
  probe: ProcessProbe;
  cacheRoot: string;
  stateRoot: string;
  env: NodeJS.ProcessEnv;
  limits?: Partial<WebLimits>;
}

const VERSION = /^\d+\.\d+\.\d+$/;
const MARKER = 'aidlc-complete.json';
/** A pid whose start differs from the recorded one by more than this belongs to another process. */
const START_TOLERANCE_MS = 2000;

const Holder = z.object({ pid: z.number().int(), pidStart: z.number().nullable(), nonce: z.string() });
type Holder = z.infer<typeof Holder>;

const limit = (deps: WebDeps, name: keyof WebLimits): number => deps.limits?.[name] ?? LIMITS[name];

/** Whether a holder may be replaced: its process has ended, or its pid now belongs to another process. */
async function replaceable(deps: WebDeps, holder: Holder): Promise<boolean> {
  const seen = await deps.probe(holder.pid);
  if (!seen.alive) return true;
  return seen.startMs !== undefined && holder.pidStart !== null && Math.abs(seen.startMs - holder.pidStart) > START_TOLERANCE_MS;
}

/**
 * Runs `body` while this process holds the record `file` ({pid, pidStart, nonce}, written through `updateJson`). A live
 * holder is never replaced, whatever its age; a waiter polls up to `waitMs` and then ends with class `timeout`. The release
 * removes the record only while it still holds this holder's nonce, and a release failure never replaces the result.
 */
export async function recordLock<T>(deps: WebDeps, file: string, waitMs: number, body: () => Promise<T>): Promise<T> {
  const mine: Holder = { pid: process.pid, pidStart: (await deps.probe(process.pid)).startMs ?? null, nonce: randomBytes(8).toString('hex') };
  const deadline = deps.now() + waitMs;
  mkdirSync(path.dirname(file), { recursive: true });
  for (;;) {
    const seen = readJson(file, Holder);
    if (seen === undefined || (await replaceable(deps, seen))) {
      const taken = updateJson(file, Holder, (current) => (current?.nonce === seen?.nonce ? mine : current));
      if (taken?.nonce === mine.nonce) break;
    }
    if (deps.now() >= deadline) throw new WebError('timeout', `${file} is held by pid ${seen?.pid ?? 'unknown'} after ${waitMs} ms`);
    await delay(limit(deps, 'lockPollMs'));
  }
  try {
    return await body();
  } finally {
    try {
      // A changed record makes updateJson call `within`, which removes the record under its lock in place of the write.
      updateJson(file, Holder, (current) => (current?.nonce === mine.nonce ? { ...current, nonce: '' } : current), { within: () => unlinkSync(file) });
    } catch {
      /* the result of the body stands; a record left behind names a process that has ended */
    }
  }
}

/** Whether `dir` is a complete install of `pkg` at `version`: the marker, and that version in the package's package.json. */
function complete(dir: string, pkg: string, version: string): boolean {
  try {
    return existsSync(path.join(dir, MARKER)) && JSON.parse(readFileSync(path.join(dir, 'node_modules', pkg, 'package.json'), 'utf8')).version === version;
  } catch {
    return false;
  }
}

/** The versions of `pkg` with a complete install under the registry host `host`, newest first. */
export function completeInstalls(deps: Pick<WebDeps, 'cacheRoot'>, host: string, pkg: WebPackage): string[] {
  const dir = path.join(deps.cacheRoot, host, pkg);
  const key = (v: string) => v.split('.').map(Number);
  return readDirNames(dir)
    .filter((v) => complete(path.join(dir, v), pkg, v))
    .sort((a, b) => {
      const [x, y] = [key(a), key(b)];
      const i = x.findIndex((n, j) => n !== y[j]);
      return i < 0 ? 0 : (y[i] ?? 0) - x[i]!;
    });
}

/** Runs npm and maps a failed receipt or a rejection to its class. */
async function npm(deps: WebDeps, args: string[], cwd: string | undefined, timeoutMs: number): Promise<ExecReceipt> {
  let r: ExecReceipt;
  try {
    r = await deps.runner('npm', args, { cwd, env: deps.env, timeoutMs });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    throw new WebError(code === 'ENOENT' ? 'npm-missing' : 'internal', `npm ${args[0]}: ${(err as Error).message}`);
  }
  if (r.timedOut) throw new WebError('timeout', `npm ${args[0]} passed its bound of ${timeoutMs} ms`);
  if (r.exitCode === null && r.stderr.includes('[spawn error]')) throw new WebError('npm-missing', `npm could not be started: ${r.stderr.trim()}`);
  if (r.exitCode !== 0) throw new WebError('install-failed', `npm ${args[0]} exited ${r.exitCode}: ${r.stderr.trim()}`);
  return r;
}

/** Checks the staged package version and its bin file, which must lie inside the package directory. */
function verify(staging: string, pkg: WebPackage, version: string): void {
  const pkgDir = path.join(staging, 'node_modules', pkg);
  const manifest = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8')) as { version?: unknown; bin?: Record<string, unknown> };
  if (manifest.version !== version) throw new WebError('install-failed', `npm installed ${pkg}@${String(manifest.version)}, not ${version}`);
  const bin = manifest.bin?.[BINS[pkg]];
  const file = typeof bin === 'string' ? path.resolve(pkgDir, bin) : '';
  const rel = path.relative(pkgDir, file);
  if (!file || rel.startsWith('..') || path.isAbsolute(rel) || !existsSync(file)) throw new WebError('install-failed', `${pkg}@${version} has no bin ${BINS[pkg]} inside its package`);
}

/**
 * The directory of a complete install of `pkg@version` in the cache: reused when complete, else installed in a staging
 * directory under the install lock, verified, marked and published by one rename. Every failure is a `WebError`.
 */
export async function ensureInstall(deps: WebDeps, pkg: WebPackage, version: string): Promise<string> {
  if (!Object.hasOwn(BINS, pkg) || !VERSION.test(version)) throw new WebError('refused', `${String(pkg)}@${version} is not an installable package version`);
  const registry = (await npm(deps, ['config', 'get', 'registry'], undefined, limit(deps, 'registryMs'))).stdout.trim();
  let host: string;
  try {
    host = new URL(registry).hostname;
  } catch {
    throw new WebError('install-failed', `npm config get registry printed no URL: ${registry}`);
  }
  const base = path.join(deps.cacheRoot, host, pkg);
  const target = path.join(base, version);
  if (complete(target, pkg, version)) return target;
  try {
    return await recordLock(deps, path.join(base, 'install.json'), limit(deps, 'installLockWaitMs'), async () => {
      if (complete(target, pkg, version)) return target;
      const staging = path.join(base, `.staging-${randomBytes(6).toString('hex')}`);
      try {
        mkdirSync(staging, { recursive: true });
        await npm(deps, ['install', '--prefix', '.', '--ignore-scripts', `${pkg}@${version}`], staging, limit(deps, 'installMs'));
        verify(staging, pkg, version);
        writeFileSync(path.join(staging, MARKER), JSON.stringify({ package: pkg, version, installedAt: new Date(deps.now()).toISOString() }));
        if (complete(target, pkg, version)) return target;
        rmSync(target, { recursive: true, force: true });
        renameSync(staging, target);
        return target;
      } finally {
        try {
          rmSync(staging, { recursive: true, force: true });
        } catch {
          /* the outcome is set; a staging directory left behind is never run */
        }
      }
    });
  } catch (err) {
    if (err instanceof WebError) throw err;
    throw new WebError('install-failed', `${pkg}@${version} in ${base}: ${(err as Error).message}`);
  }
}
