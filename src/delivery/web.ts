/**
 * The `aidlc web` adapter (spec web-platform-tools, R5 R6 R9): its failure classes, its injectable dependencies, a holder
 * record lock and the verified install of a tool package in the OS cache. Every npm argument is a constant, a package of
 * the bin table or a version of three dot-separated numbers; the cache path reaches npm only as its working directory.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import type { ExecReceipt, Runner } from '../probes/exec.ts';
import { readDirNames, readJson, StoreError, updateJson } from '../state/store.ts';

/** The classes of spec R9, in its order; `internal` is a failure no other class names. */
export const WEB_FAILURE_CLASSES = ['registry-unreachable', 'npm-missing', 'install-failed', 'guide-not-found', 'feature-gate', 'tool-failed', 'chrome-missing', 'daemon-unreachable', 'timeout', 'refused', 'internal'] as const;
export type WebFailureClass = (typeof WEB_FAILURE_CLASSES)[number];

export class WebError extends Error {
  readonly failureClass: WebFailureClass;
  /** The failure came from a file-system call (a cache directory, the lock record or its lock). */
  readonly fileSystem: boolean;
  constructor(failureClass: WebFailureClass, detail: string, options: { fileSystem?: boolean } = {}) {
    super(detail);
    this.name = 'WebError';
    this.failureClass = failureClass;
    this.fileSystem = options.fileSystem ?? false;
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

/** A failure as it leaves an exported function: a `WebError` unchanged, anything else as a `WebError` of class `cls`. */
const asWebError = (err: unknown, cls: WebFailureClass): WebError => (err instanceof WebError ? err : new WebError(cls, err instanceof Error ? err.message : String(err)));

/** Whether `p` resolves to a path strictly inside `root`. */
function inside(root: string, p: string): boolean {
  const rel = path.relative(path.resolve(root), path.resolve(p));
  return rel !== '' && rel.split(path.sep)[0] !== '..' && !path.isAbsolute(rel);
}

/** One label of a registry host name: lower-case letters, digits and dashes, starting and ending with a letter or digit. */
const LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/**
 * The cache directory of a registry URL, `<cacheRoot>/<host>` or `<cacheRoot>/<host>_<port>` for a port other than the
 * scheme's default, and the URL as the install receives it. Only an http or https URL whose host name is dot-separated
 * labels is accepted; anything else is refused with class `install-failed` before any file-system call.
 */
function registryDir(cacheRoot: string, registry: string): { dir: string; url: string } {
  let url: URL | undefined;
  try {
    url = new URL(registry);
  } catch {
    /* refused below */
  }
  // No refusal quotes the value: it can hold a user name and password.
  const refused = () => new WebError('install-failed', 'the registry value of the npm configuration is not a plain http or https URL');
  if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname.split('.').every((l) => LABEL.test(l))) throw refused();
  if (url.username || url.password) throw new WebError('install-failed', 'the registry URL of the npm configuration holds a user name or password');
  const dir = path.join(cacheRoot, url.port ? `${url.hostname}_${url.port}` : url.hostname);
  if (!inside(cacheRoot, dir)) throw refused();
  return { dir, url: url.href };
}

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
 * The injected clock decides the bound: it is read inside the record update, right before this caller would become the
 * holder, and after every missed acquisition. Every failure leaves as a `WebError`: one of the body unchanged, any other
 * failure of the lock, the record, the probe or the body as `internal`, a file-system one marked `fileSystem`.
 */
export async function recordLock<T>(deps: WebDeps, file: string, waitMs: number, body: () => Promise<T>): Promise<T> {
  let mine: Holder;
  try {
    mine = { pid: process.pid, pidStart: (await deps.probe(process.pid)).startMs ?? null, nonce: randomBytes(8).toString('hex') };
    const deadline = deps.now() + waitMs;
    const timeout = (seen: Holder | undefined) => new WebError('timeout', `${file} is held by pid ${seen?.pid ?? 'unknown'} after ${waitMs} ms`);
    const fsOp = <R>(op: () => R): R => {
      try {
        return op();
      } catch (err) {
        throw err instanceof WebError ? err : new WebError('internal', err instanceof Error ? err.message : String(err), { fileSystem: true });
      }
    };
    fsOp(() => mkdirSync(path.dirname(file), { recursive: true }));
    for (;;) {
      const seen = fsOp(() => readJson(file, Holder));
      if (seen === undefined || (await replaceable(deps, seen))) {
        // The deadline is read under the record-update lock, after any wait for it, and a late caller writes nothing.
        const take = (current: Holder | undefined): Holder | undefined => {
          if (current?.nonce !== seen?.nonce) return current;
          if (deps.now() >= deadline) throw timeout(seen);
          return mine;
        };
        // The store waits for its own lock at most one poll interval; a LOCKED (another writer holds the record-update
        // lock) is a missed acquisition, polled again under the injected clock. Any other store error keeps its class.
        const taken = fsOp(() => {
          try {
            return updateJson(file, Holder, take, { timeoutMs: limit(deps, 'lockPollMs') });
          } catch (err) {
            if (err instanceof StoreError && err.code === 'LOCKED') return undefined;
            throw err;
          }
        });
        if (taken?.nonce === mine.nonce) break;
      }
      if (deps.now() >= deadline) throw timeout(seen);
      await delay(limit(deps, 'lockPollMs'));
    }
  } catch (err) {
    throw asWebError(err, 'internal');
  }
  try {
    return await body();
  } catch (err) {
    throw asWebError(err, 'internal');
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

/** The versions of `pkg` with a complete install from the registry URL `registry`, newest first; a failure is `install-failed`. */
export function completeInstalls(deps: Pick<WebDeps, 'cacheRoot'>, registry: string, pkg: WebPackage): string[] {
  const dir = path.join(registryDir(deps.cacheRoot, registry).dir, pkg);
  const key = (v: string) => v.split('.').map(Number);
  let names: string[];
  try {
    names = readDirNames(dir);
  } catch (err) {
    throw asWebError(err, 'install-failed');
  }
  return names
    .filter((v) => complete(path.join(dir, v), pkg, v))
    .sort((a, b) => {
      const [x, y] = [key(a), key(b)];
      const i = x.findIndex((n, j) => n !== y[j]);
      return i < 0 ? 0 : (y[i] ?? 0) - x[i]!;
    });
}

/** Runs npm and maps a failed receipt or a rejection to its class. */
async function npm(deps: WebDeps, args: string[], cwd: string | undefined, timeoutMs: number, env: NodeJS.ProcessEnv = deps.env): Promise<ExecReceipt> {
  let r: ExecReceipt;
  try {
    r = await deps.runner('npm', args, { cwd, env, timeoutMs });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    throw new WebError(code === 'ENOENT' ? 'npm-missing' : 'internal', `npm ${args[0]} could not be run (${typeof code === 'string' ? code : 'no error code'})`);
  }
  // npm's own output is never quoted: it can print a registry URL with a user name and password.
  if (r.timedOut) throw new WebError('timeout', `npm ${args[0]} passed its bound of ${timeoutMs} ms`);
  if (r.exitCode === null && r.stderr.includes('[spawn error]')) throw new WebError('npm-missing', 'npm could not be started');
  if (r.exitCode !== 0) throw new WebError('install-failed', `npm ${args[0]} exited ${r.exitCode ?? `on signal ${r.signal ?? 'unknown'}`}`);
  return r;
}

/** Checks the staged package version and its bin, a regular file inside the package directory after links are followed. */
function verify(staging: string, pkg: WebPackage, version: string): void {
  const pkgDir = path.join(staging, 'node_modules', pkg);
  const manifest = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8')) as { version?: unknown; bin?: Record<string, unknown> };
  if (manifest.version !== version) throw new WebError('install-failed', `npm installed ${pkg}@${String(manifest.version)}, not ${version}`);
  const bin = manifest.bin?.[BINS[pkg]];
  const file = typeof bin === 'string' ? realpathSync(path.resolve(pkgDir, bin)) : undefined;
  if (!file || !inside(realpathSync(pkgDir), file) || !statSync(file).isFile()) throw new WebError('install-failed', `${pkg}@${version} has no bin file ${BINS[pkg]} inside its package`);
}

/**
 * The directory of a complete install of `pkg@version` in the cache: reused when complete, else installed in a staging
 * directory under the install lock, verified, marked and published by one rename. Every failure is a `WebError`.
 */
export async function ensureInstall(deps: WebDeps, pkg: WebPackage, version: string): Promise<string> {
  if (!Object.hasOwn(BINS, pkg) || !VERSION.test(version)) throw new WebError('refused', `${String(pkg)}@${version} is not an installable package version`);
  try {
    mkdirSync(deps.cacheRoot, { recursive: true });
  } catch (err) {
    throw new WebError('install-failed', err instanceof Error ? err.message : String(err), { fileSystem: true });
  }
  // The registry is read at the cache root, where the install runs too: a repository's .npmrc selects neither.
  const registry = registryDir(deps.cacheRoot, (await npm(deps, ['config', 'get', 'registry'], deps.cacheRoot, limit(deps, 'registryMs'))).stdout.trim());
  const base = path.join(registry.dir, pkg);
  const target = path.join(base, version);
  if (complete(target, pkg, version)) return target;
  // The install fetches from the registry its directory is named for: the URL goes in the child's environment, never in argv.
  const env = Object.fromEntries(Object.entries(deps.env).filter(([k]) => k.toLowerCase() !== 'npm_config_registry'));
  env.npm_config_registry = registry.url;
  return recordLock(deps, path.join(base, 'install.json'), limit(deps, 'installLockWaitMs'), install).catch((err: unknown) => {
    // A file-system failure of the lock directory or record is a failure of the cache here; every other class stays.
    if (err instanceof WebError && err.fileSystem) throw new WebError('install-failed', err.message, { fileSystem: true });
    throw err;
  });

  async function install(): Promise<string> {
    if (complete(target, pkg, version)) return target;
    const staging = path.join(base, `.staging-${randomBytes(6).toString('hex')}`);
    try {
      mkdirSync(staging, { recursive: true });
      await npm(deps, ['install', '--prefix', '.', '--ignore-scripts', `${pkg}@${version}`], staging, limit(deps, 'installMs'), env);
      verify(staging, pkg, version);
      writeFileSync(path.join(staging, MARKER), JSON.stringify({ package: pkg, version, installedAt: new Date(deps.now()).toISOString() }));
      if (complete(target, pkg, version)) return target;
      rmSync(target, { recursive: true, force: true });
      renameSync(staging, target);
      return target;
    } catch (err) {
      throw asWebError(err, 'install-failed');
    } finally {
      try {
        rmSync(staging, { recursive: true, force: true });
      } catch {
        /* the outcome is set; a staging directory left behind is never run */
      }
    }
  }
}
