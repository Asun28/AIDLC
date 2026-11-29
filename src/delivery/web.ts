/**
 * The `aidlc web` adapter (spec web-platform-tools, R5 R6 R8 R9 R10): its failure classes, its injectable dependencies, a holder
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

/** The variables of spec R8, each set to `1` in the environment of a bin's child only. */
const PRIVACY = ['DISABLE_TELEMETRY', 'CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS', 'CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS', 'CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY'];
/** The largest delay a Node timer keeps; a bound outside 1 to this is refused, because the runner treats 0 as no bound. */
const MAX_BOUND_MS = 2_147_483_647;
/** An error code as the system gives it; any other value is not quoted. */
const ERRNO = /^E[A-Z0-9_]{1,30}$/;

/**
 * Runs `node <binFile> ...args` through the runner: `process.execPath`, an argv array, no shell, the bound `timeoutMs`
 * and a copy of the deps environment in which each R8 variable is `1` under its exact name (every other letter case of
 * it removed). Returns the receipt of a bin that ran, whatever its exit code. Throws `timeout` past the bound and
 * `tool-failed` for a bin that could not be started; no detail quotes the tool's output or a rejection's message.
 */
export async function runBin(deps: Pick<WebDeps, 'runner' | 'env'>, binFile: string, args: readonly string[], options: { cwd?: string; timeoutMs: number }): Promise<ExecReceipt> {
  const { cwd, timeoutMs } = options;
  try {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_BOUND_MS) throw new WebError('internal', `runBin needs a bound of 1 to ${MAX_BOUND_MS} ms`);
    const env: NodeJS.ProcessEnv = Object.fromEntries(Object.entries(deps.env).filter(([k]) => !PRIVACY.includes(k.toUpperCase())));
    for (const name of PRIVACY) env[name] = '1';
    let r: ExecReceipt;
    try {
      r = await deps.runner(process.execPath, [binFile, ...args], { shell: false, cwd, timeoutMs, env });
    } catch (err) {
      if (err instanceof WebError) throw err;
      const code: unknown = (err as { code?: unknown } | null | undefined)?.code;
      throw new WebError('tool-failed', `the bin could not be started (${typeof code === 'string' && ERRNO.test(code) ? code : 'no error code'})`);
    }
    if (r.timedOut) throw new WebError('timeout', `the bin passed its bound of ${timeoutMs} ms`);
    if (r.exitCode === null && r.stderr.includes('[spawn error]')) {
      const code = / (E[A-Z0-9_]{1,30})\s*$/.exec(r.stderr)?.[1];
      throw new WebError('tool-failed', `the bin could not be started (${code ?? 'no error code'})`);
    }
    return r;
  } catch (err) {
    throw err instanceof WebError ? err : new WebError('internal', `runBin failed unexpectedly (${err instanceof Error ? err.name : typeof err})`);
  }
}

/** The longest detail `failureLine` prints, in code points; a longer one is cut there and ends with `...`. */
const DETAIL_MAX = 300;
/** C0 and C1 control characters and the Unicode line and paragraph separators. */
const CONTROL = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]', 'g');

/**
 * The one line spec R9 prints for any failure: `web: <class>: <detail>`. A `WebError` gives its class and message; any
 * other error has the class `internal`: an `Error` gives its message, a string itself, any other value a fixed text naming
 * its type. Nothing else of the error (stack, cause, code) is read. Every control character becomes a space.
 */
export function failureLine(error: unknown): string {
  const cls = error instanceof WebError && (WEB_FAILURE_CLASSES as readonly string[]).includes(error.failureClass) ? error.failureClass : 'internal';
  let text = '';
  try {
    if (error instanceof Error) text = typeof error.message === 'string' ? error.message : '';
    else text = typeof error === 'string' ? error : `a thrown ${error === null ? 'null' : typeof error} value`;
  } catch {
    /* a message getter that throws gives no detail */
  }
  const chars = Array.from(text.replace(CONTROL, ' '));
  const detail = chars.length > DETAIL_MAX ? `${chars.slice(0, DETAIL_MAX).join('')}...` : chars.join('');
  return `web: ${cls}: ${detail.trim() === '' ? 'no detail' : detail}`;
}

/** The version a command runs: `fresh` after a registry check, `cached` from the cache, and the time of the last check. */
export interface WebSelection {
  package: WebPackage;
  version: string;
  selectedAs: 'fresh' | 'cached';
  checkedAt: string | null;
}

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * The line spec R10 prints before a tool's output. It assumes a package of the bin table, a version of three numbers, a
 * `toISOString` time and, for `fresh`, a check time; anything else is refused with class `internal` and is not quoted.
 */
export function versionLine(s: WebSelection): string {
  const known = Object.hasOwn(BINS, s.package) && VERSION.test(s.version) && (s.checkedAt === null || ISO_TIME.test(s.checkedAt));
  if (!known || !(s.selectedAs === 'cached' || (s.selectedAs === 'fresh' && s.checkedAt !== null))) throw new WebError('internal', 'versionLine was given a selection outside its form');
  return `[web] ${s.package} ${s.version} ${s.selectedAs === 'fresh' ? 'fresh' : 'cached (freshness unverified)'}; last registry check ${s.checkedAt ?? 'none'}`;
}
