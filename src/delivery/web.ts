/**
 * The `aidlc web` adapter (spec web-platform-tools, R5 R6 R8 R9 R10): its failure classes, its injectable dependencies, a holder
 * record lock and the verified install of a tool package in the OS cache. Every npm argument is a constant, a package of
 * the bin table or a version of three dot-separated numbers; the cache path reaches npm only as its working directory.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import { ENV_NAMES, envValue } from '../core/env-name.ts';
import { CARD_ID_REGEX } from '../core/types.ts';
import { run, type ExecReceipt, type Runner } from '../probes/exec.ts';
import { listProcesses } from '../probes/processes.ts';
import { resolveSessionId } from '../state/journal.ts';
import { shortKey } from '../state/paths.ts';
import { processAlive, readDirNames, readJson, StoreError, updateJson } from '../state/store.ts';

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
/** The releases that run, each with the integrity of its tarball; only a change of this list adds one. */
const RELEASES: Record<WebPackage, Record<string, string>> = {
  'chrome-devtools-mcp': { '1.17.0': 'sha512-ak40ip3Q5hp9U45Dta4nKM1rmG1PhKO66JoQvR1jCdfqK8m/HWPxEhXC9LZT4VVenAUkNjkfnYCjrisX53rHPg==' },
  'modern-web-guidance': { '1.0.5': 'sha512-/v3qjzCq5qJJT2WfILhMpBGwmkcYTYPW7RiXvdasHzjaAOZyhzdy7aVUb3/PxL43AcT8VJEIDnG1WE6YSyxqfQ==' },
};

/** Bounds in milliseconds (plan web-platform-tools, Defaults); `selectWaitMs` covers a holder's two npm calls of `registryMs` and its writes. */
const LIMITS = { guidanceMs: 60_000, registryMs: 30_000, installMs: 300_000, installLockWaitMs: 330_000, lockPollMs: 100, recordWaitMs: 5_000, selectWaitMs: 75_000 };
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
  releases?: typeof RELEASES;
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
 * scheme's default, and the URL as the install receives it. Only https, or http on this computer, with a host name of
 * dot-separated labels is accepted; anything else is refused with class `install-failed` before any file-system call.
 */
function registryDir(cacheRoot: string, registry: string): { dir: string; url: string } {
  let url: URL | undefined;
  try {
    url = new URL(registry);
  } catch {
    /* refused below */
  }
  // No refusal quotes the value: it can hold a user name and password.
  const refused = () => new WebError('install-failed', 'the registry value of the npm configuration is not a plain https URL, nor an http one of localhost or 127.0.0.1');
  if (!url || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) || !url.hostname.split('.').every((l) => LABEL.test(l))) throw refused();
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
            return updateJson(file, Holder, take, { timeoutMs: limit(deps, 'lockPollMs'), dropUnknown: true });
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

/** Whether npm recorded in `dir` that it installed `pkg` alone, from a tarball with this integrity. Files changed after the install are not seen. */
function fromTarball(dir: string, pkg: string, integrity: string): boolean {
  try {
    const { packages } = JSON.parse(readFileSync(path.join(dir, 'node_modules', '.package-lock.json'), 'utf8')) as { packages: Record<string, { integrity?: unknown }> };
    return Object.keys(packages).length === 1 && packages[`node_modules/${pkg}`]?.integrity === integrity;
  } catch {
    return false;
  }
}

/**
 * Newest first, with no precision lost: a name of the `VERSION` form by the value of each group (leading zeros dropped, then
 * the longer group is larger, then the characters decide), equal values by the plain string order of the whole name; every
 * other name after those, in plain string order.
 */
function newerFirst(a: string, b: string): number {
  const [va, vb] = [VERSION.test(a), VERSION.test(b)];
  if (va !== vb) return va ? -1 : 1;
  if (va) {
    const [x, y] = [a, b].map((v) => v.split('.').map((g) => g.replace(/^0+(?=\d)/, ''))) as [string[], string[]];
    for (let i = 0; i < 3; i++) {
      if (x[i]!.length !== y[i]!.length) return y[i]!.length - x[i]!.length;
      if (x[i] !== y[i]) return x[i]! < y[i]! ? 1 : -1;
    }
  }
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The versions of `pkg` with a complete install from the registry URL `registry`, newest first; a failure is `install-failed`. */
export function completeInstalls(deps: Pick<WebDeps, 'cacheRoot'>, registry: string, pkg: WebPackage): string[] {
  const dir = path.join(registryDir(deps.cacheRoot, registry).dir, pkg);
  let names: string[];
  try {
    names = readDirNames(dir);
  } catch (err) {
    throw asWebError(err, 'install-failed');
  }
  return names.filter((v) => complete(path.join(dir, v), pkg, v)).sort(newerFirst);
}

/** A copy of `env` whose one npm_config_registry, under that exact name, is `url`. */
function registryEnv(env: NodeJS.ProcessEnv, url: string): NodeJS.ProcessEnv {
  return { ...Object.fromEntries(Object.entries(env).filter(([k]) => k.toLowerCase() !== 'npm_config_registry')), npm_config_registry: url };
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

/** Checks the staged package version and its bin, a regular file inside the package directory after links are followed; returns that file. */
function verify(staging: string, pkg: WebPackage, version: string): string {
  const pkgDir = path.join(staging, 'node_modules', pkg);
  const manifest = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8')) as { version?: unknown; bin?: Record<string, unknown> };
  if (manifest.version !== version) throw new WebError('install-failed', `npm installed ${pkg}@${String(manifest.version)}, not ${version}`);
  const bin = manifest.bin?.[BINS[pkg]];
  const file = typeof bin === 'string' ? realpathSync(path.resolve(pkgDir, bin)) : undefined;
  if (!file || !inside(realpathSync(pkgDir), file) || !statSync(file).isFile()) throw new WebError('install-failed', `${pkg}@${version} has no bin file ${BINS[pkg]} inside its package`);
  return file;
}

/**
 * The directory of a complete install of `pkg@version` in the cache: reused when complete, else installed in a staging
 * directory under the install lock, verified, marked and published by one rename. Every failure is a `WebError`.
 * Only a listed release from its tarball is installed or reused; another one is `refused` before any process or write.
 */
export async function ensureInstall(deps: WebDeps, pkg: WebPackage, version: string): Promise<string> {
  if (!Object.hasOwn(BINS, pkg) || !VERSION.test(version)) throw new WebError('refused', `${String(pkg)}@${version} is not an installable package version`);
  const integrity = (deps.releases ?? RELEASES)[pkg][version];
  if (integrity === undefined) throw new WebError('refused', `${pkg}@${version} is not a listed release`);
  try {
    mkdirSync(deps.cacheRoot, { recursive: true });
  } catch (err) {
    throw new WebError('install-failed', err instanceof Error ? err.message : String(err), { fileSystem: true });
  }
  // The registry is read at the cache root, where the install runs too: a repository's .npmrc selects neither.
  const registry = registryDir(deps.cacheRoot, (await npm(deps, ['config', 'get', 'registry'], deps.cacheRoot, limit(deps, 'registryMs'))).stdout.trim());
  const base = path.join(registry.dir, pkg);
  const target = path.join(base, version);
  const ready = (): boolean => complete(target, pkg, version) && fromTarball(target, pkg, integrity);
  if (ready()) return target;
  // The install fetches from the registry its directory is named for: the URL goes in the child's environment, never in argv.
  const env = registryEnv(deps.env, registry.url);
  return recordLock(deps, path.join(base, 'install.json'), limit(deps, 'installLockWaitMs'), install).catch((err: unknown) => {
    // A file-system failure of the lock directory or record is a failure of the cache here; every other class stays.
    if (err instanceof WebError && err.fileSystem) throw new WebError('install-failed', err.message, { fileSystem: true });
    throw err;
  });

  async function install(): Promise<string> {
    if (ready()) return target;
    const staging = path.join(base, `.staging-${randomBytes(6).toString('hex')}`);
    try {
      mkdirSync(staging, { recursive: true });
      await npm(deps, ['install', '--prefix', '.', '--ignore-scripts', `${pkg}@${version}`], staging, limit(deps, 'installMs'), env);
      verify(staging, pkg, version);
      if (!fromTarball(staging, pkg, integrity!)) throw new WebError('install-failed', `${pkg}@${version} did not come alone from the listed tarball`);
      writeFileSync(path.join(staging, MARKER), JSON.stringify({ package: pkg, version, installedAt: new Date(deps.now()).toISOString() }));
      if (ready()) return target;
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

/** A freshness record answers while it is younger than 60 minutes (spec R2; intent, Proposed outcome 2). */
const FRESH_MS = 60 * 60_000;

const IsoTime = z.string().refine((s) => ISO_TIME.test(s) && Number.isFinite(Date.parse(s)) && new Date(Date.parse(s)).toISOString() === s);
const Freshness = z.record(z.string(), z.strictObject({ version: z.string().regex(VERSION), checkedAt: IsoTime }));
/** One pin; `at` is the time of the last successful check the selection reports, `null` for a cached one without any. */
const PinEntry = z.strictObject({ version: z.string().regex(VERSION), selectedAs: z.enum(['fresh', 'cached']), at: IsoTime.nullable() }).refine((p) => p.selectedAs === 'cached' || p.at !== null);
type PinEntry = z.infer<typeof PinEntry>;
const PinRecord = z.strictObject({ session: z.string(), pins: z.record(z.string(), PinEntry) });

/** A failure of a record as it leaves `selectVersion`: class `internal`, with the store or errno code and no record text. */
function recordError(err: unknown, what: string): WebError {
  if (err instanceof WebError) return err;
  const code: unknown = err instanceof StoreError ? err.code : (err as { code?: unknown } | null | undefined)?.code;
  const parse = code === 'MALFORMED_JSON' || code === 'SCHEMA_VIOLATION';
  const shown = typeof code === 'string' && /^[A-Z][A-Z0-9_]{0,30}$/.test(code) ? code : 'no error code';
  return new WebError('internal', `the ${what} ${parse ? 'does not parse with its schema' : 'cannot be read or written'} (${shown})`, { fileSystem: !parse });
}

function readRecord<T>(file: string, schema: z.ZodType<T>, what: string): T | undefined {
  try {
    return readJson(file, schema);
  } catch (err) {
    throw recordError(err, what);
  }
}

/**
 * The one write of a record, through `updateJson`. The store waits for its lock one poll interval; a `LOCKED` is polled again
 * until the injected clock passes `recordWaitMs`, then ends with `timeout`. The bound is read again inside the update, right
 * before the change, so a store lock freed during a wait that crossed it writes nothing. Any other failure is `internal`.
 */
async function writeRecord<T>(deps: WebDeps, file: string, schema: z.ZodType<T>, change: (current: T | undefined) => T, what: string): Promise<T> {
  const deadline = deps.now() + limit(deps, 'recordWaitMs');
  const late = () => new WebError('timeout', `the ${what} was held by another writer past ${limit(deps, 'recordWaitMs')} ms`);
  const inTime = (current: T | undefined): T => {
    if (!(deps.now() < deadline)) throw late();
    return change(current);
  };
  for (;;) {
    try {
      mkdirSync(path.dirname(file), { recursive: true });
      return updateJson(file, schema, inTime, { timeoutMs: limit(deps, 'lockPollMs') })!;
    } catch (err) {
      if (!(err instanceof StoreError && err.code === 'LOCKED')) throw recordError(err, what);
    }
    if (!(deps.now() < deadline)) throw late();
    await delay(limit(deps, 'lockPollMs'));
  }
}

/** A failed npm call of the check: `npm-missing` and `timeout` stay, anything else is `registry-unreachable`, with no npm text. */
const checkFailure = (err: unknown, call: string): WebError =>
  err instanceof WebError && (err.failureClass === 'npm-missing' || err.failureClass === 'timeout') ? err : new WebError('registry-unreachable', `${call} failed`);

/**
 * The version of `pkg` a command of this session runs (spec R1 R2 R3 R4 R7). In order: the session's pin; else a freshness
 * record younger than 60 minutes by the injected clock (a check time later than the clock included), which is pinned; else one
 * `npm view <pkg> dist-tags.latest --prefer-online` at the cache root with the registry npm names there in the child's
 * environment, whose value is recorded and pinned. A value other than three groups of digits and one line end is `refused`
 * with no record and no fallback. A check that could not run or failed selects the newest complete install from that
 * registry, pinned as `cached` with no freshness write, else ends with the class of the check. A registry that cannot be
 * resolved ends the call with no fallback: its cache directory is unknown. A record failure is `internal`; no detail quotes
 * npm output, a registry value or a record.
 * Only a listed release counts: for another latest value the newest listed one is taken, and a pin, a record or an install of another one is passed over.
 */
export async function selectVersion(deps: WebDeps, pkg: WebPackage): Promise<WebSelection> {
  if (!Object.hasOwn(BINS, pkg)) throw new WebError('refused', 'the package is not one of the bin table');
  try {
    return await select(deps, pkg);
  } catch (err) {
    throw err instanceof WebError ? err : new WebError('internal', `selectVersion failed unexpectedly (${err instanceof Error ? err.name : typeof err})`);
  }
}

async function select(deps: WebDeps, pkg: WebPackage): Promise<WebSelection> {
  // The journal's identity; its default session lives in the state directory of these records.
  const session = resolveSessionId({ ...deps.env, [ENV_NAMES.stateDir]: deps.stateRoot }).session;
  const releases = (deps.releases ?? RELEASES)[pkg];
  const listed = <T extends { version: string }>(e: T | undefined): T | undefined => (e && Object.hasOwn(releases, e.version) ? e : undefined);
  const pinFile = path.join(deps.stateRoot, 'web', 'pins', `${shortKey(session)}.json`);
  const freshFile = path.join(deps.stateRoot, 'web', 'freshness.json');
  const otherSession = () => new WebError('internal', 'the pin file of this session holds another session');
  const selection = (e: PinEntry): WebSelection => ({ package: pkg, version: e.version, selectedAs: e.selectedAs, checkedAt: e.at });
  const pin = async (entry: PinEntry): Promise<WebSelection> => {
    const record = await writeRecord(deps, pinFile, PinRecord, (current) => {
      if (current && current.session !== session) throw otherSession();
      // A pin another call of this session wrote first stands.
      return listed(current?.pins[pkg]) ? current! : { session, pins: { ...current?.pins, [pkg]: entry } };
    }, 'pin record');
    return selection(record.pins[pkg]!);
  };

  const pinOf = (): PinEntry | undefined => {
    const pinned = readRecord(pinFile, PinRecord, 'pin record');
    if (pinned && pinned.session !== session) throw otherSession();
    return listed(pinned?.pins[pkg]);
  };
  const clock = (): number => {
    const t = deps.now();
    if (!Number.isSafeInteger(t)) throw new WebError('internal', 'the clock gave no time');
    return t;
  };

  // A record directory that exists and is not a directory ends the call here, before any npm call or write, on every
  // platform: a read below a file fails with ENOENT on Windows and ENOTDIR elsewhere, so that code must not decide it.
  // `web` is checked first, so the stat of `pins` never runs below a file.
  for (const dir of [path.dirname(freshFile), path.dirname(pinFile)]) {
    let kind: ReturnType<typeof statSync> | undefined;
    try {
      kind = statSync(dir, { throwIfNoEntry: false });
    } catch (err) {
      throw recordError(err, 'record directory');
    }
    if (kind && !kind.isDirectory()) throw new WebError('internal', 'a record directory of the state is not a directory', { fileSystem: true });
  }

  // A pin takes no lock: the store writes a record whole by rename, and a pin of a listed release, once written, is never changed or removed.
  const own = pinOf();
  if (own) return selection(own);
  // The clock is checked before the wait too: a lock bound of no time would never end.
  clock();
  return recordLock(deps, path.join(deps.stateRoot, 'web-locks', `${pkg}.json`), limit(deps, 'selectWaitMs'), async () => {
    // Under the lock both records are read again: a caller that waited finds the pin or the fresh record of the holder.
    const again = pinOf();
    return again ? selection(again) : check(clock());
  });

  async function check(now: number): Promise<WebSelection> {
    const last = listed(readRecord(freshFile, Freshness, 'freshness record')?.[pkg]);
    // R2: "WHILE the record of the last successful check of a package is younger than 60 minutes". A checkedAt later than
    // the clock is younger, so it answers too, until the clock passes checkedAt plus 60 minutes.
    if (last && now - Date.parse(last.checkedAt) < FRESH_MS) return pin({ version: last.version, selectedAs: 'fresh', at: last.checkedAt });

    try {
      mkdirSync(deps.cacheRoot, { recursive: true });
    } catch (err) {
      throw recordError(err, 'cache root');
    }
    let configured: string;
    try {
      configured = (await npm(deps, ['config', 'get', 'registry'], deps.cacheRoot, limit(deps, 'registryMs'))).stdout;
    } catch (err) {
      throw checkFailure(err, 'npm config get registry');
    }
    let registry: { dir: string; url: string };
    try {
      registry = registryDir(deps.cacheRoot, configured.trim());
    } catch (err) {
      throw new WebError('refused', asWebError(err, 'refused').message);
    }
    let failed: WebError | undefined;
    let stdout = '';
    try {
      stdout = (await npm(deps, ['view', pkg, 'dist-tags.latest', '--prefer-online'], deps.cacheRoot, limit(deps, 'registryMs'), registryEnv(deps.env, registry.url))).stdout;
    } catch (err) {
      failed = checkFailure(err, 'npm view');
    }
    if (!failed) {
      // One line end, `\n` or `\r\n`, may follow the value; nothing else may. `VERSION` then needs the whole rest: in
      // JavaScript `$` without the `m` flag matches only at the end of the text, and `\d` is the ASCII digits 0 to 9.
      let version = stdout.endsWith('\r\n') ? stdout.slice(0, -2) : stdout.endsWith('\n') ? stdout.slice(0, -1) : stdout;
      if (!VERSION.test(version)) throw new WebError('refused', `the latest dist-tag of ${pkg} is not three dot-separated numbers`);
      if (!listed({ version })) version = Object.keys(releases).sort(newerFirst)[0]!;
      // The check time is the time of the validated answer, read after both npm calls.
      const checkedAt = new Date(clock()).toISOString();
      await writeRecord(deps, freshFile, Freshness, (current) => ({ ...current, [pkg]: { version, checkedAt } }), 'freshness record');
      return pin({ version, selectedAs: 'fresh', at: checkedAt });
    }
    let newest: string | undefined;
    try {
      // completeInstalls lists every complete install, those of the VERSION form first and newest first; only that form is selected.
      newest = completeInstalls(deps, registry.url, pkg).find((v) => VERSION.test(v) && Object.hasOwn(releases, v) && fromTarball(path.join(registry.dir, pkg, v), pkg, releases[v]!));
    } catch {
      throw new WebError('internal', 'the cache directory of the package cannot be listed', { fileSystem: true });
    }
    if (newest === undefined) throw failed;
    return pin({ version: newest, selectedAs: 'cached', at: last?.checkedAt ?? null });
  }
}

/**
 * The cache root of the plan (Defaults): `%LOCALAPPDATA%\aidlc\web` on win32, `~/Library/Caches/aidlc/web` on darwin,
 * `$XDG_CACHE_HOME/aidlc/web` else `~/.cache/aidlc/web` elsewhere. A variable or home that is empty or not absolute for the
 * platform is not used; with no usable base the root is unknown, class `internal`, and no other directory is chosen.
 */
export function webCacheRoot(platform: NodeJS.Platform, env: NodeJS.ProcessEnv, home: string): string {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const absolute = (v: string | undefined): string | undefined => (v && p.isAbsolute(v) ? v : undefined);
  const unknown = (what: string) => new WebError('internal', `the cache root of aidlc web is unknown: ${what} is not an absolute path`);
  if (platform === 'win32') {
    const base = absolute(envValue(env, 'LOCALAPPDATA', platform));
    if (!base) throw unknown('LOCALAPPDATA');
    return p.join(base, 'aidlc', 'web');
  }
  const xdg = platform === 'darwin' ? undefined : absolute(envValue(env, 'XDG_CACHE_HOME', platform));
  if (xdg) return p.join(xdg, 'aidlc', 'web');
  const h = absolute(home);
  if (!h) throw unknown('the home directory');
  return platform === 'darwin' ? p.join(h, 'Library', 'Caches', 'aidlc', 'web') : p.join(h, '.cache', 'aidlc', 'web');
}

/**
 * The production deps of an `aidlc web` command: the runner `run`, the clock `Date.now`, the cache root of `webCacheRoot`,
 * and the probe of the locks (`recordLock`). A pid that is not a positive safe integer is no process. On win32 the probe
 * reads one process listing: a pid it lists is alive with its creation date as the start time, a value the system stores that
 * does not move when the clock is set; one it lacks has ended; a listing that cannot be read leaves the pid alive. Elsewhere a
 * start time could only be a clock reading minus an elapsed time, and two callers cannot see a clock change between them, so
 * the probe starts no process, reads no clock and gives no start time: a pid is alive while a process has it (`processAlive`,
 * which counts a process this one may not signal). A lock holder there is never replaced while any process has its pid, since
 * a later process with the same number cannot be told from it; if the pid is reused, waiters end with `timeout` and the
 * holder record has to be removed by hand.
 */
export function webDeps(stateRoot: string, options: { platform?: NodeJS.Platform; env?: NodeJS.ProcessEnv; home?: string; runner?: Runner; now?: () => number } = {}): WebDeps {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const runner = options.runner ?? run;
  const probe: ProcessProbe = async (pid) => {
    if (!Number.isSafeInteger(pid) || pid <= 0) return { alive: false };
    if (platform !== 'win32') return { alive: processAlive(pid) };
    // The time argument is read only for a `ps` listing; a win32 row's start is its creation date.
    const rows = await listProcesses(runner, platform, env, 0);
    if (typeof rows === 'string') return { alive: true };
    const row = rows.find((r) => r.pid === pid);
    if (!row) return { alive: false };
    return row.startMs === null ? { alive: true } : { alive: true, startMs: row.startMs };
  };
  return { runner, now: options.now ?? Date.now, probe, cacheRoot: webCacheRoot(platform, env, options.home ?? os.homedir()), stateRoot, env };
}

/** Where an action prints, and how it sets the exit code. */
export interface WebIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  exitCode: (code: number) => void;
}
const PROCESS_IO: WebIo = { stdout: (t) => void process.stdout.write(t), stderr: (t) => void process.stderr.write(t), exitCode: (c) => void (process.exitCode = c) };

/**
 * The wrapper of every `aidlc web` action (spec R9): the text `fn` resolves to goes to standard output only once the outcome
 * is known; any error at all prints `failureLine` of it on standard error and sets exit code 1, so none reaches the outer
 * handler of the CLI.
 */
export async function webAction(fn: () => Promise<string>, io: WebIo = PROCESS_IO): Promise<void> {
  try {
    io.stdout(await fn());
  } catch (err) {
    io.stderr(`${failureLine(err)}\n`);
    io.exitCode(1);
  }
}

/** Card T1-WEB-GUIDANCE-CMD, Design: the closed forms, each tested on the whole value (no `m` flag, anchors at both ends). */
const QUERY = /^[\p{L}\p{Nd}][\p{L}\p{Nd} .,:_+()\/-]*$/u;
const QUERY_MAX = 200;
/** Ids of `[a-z0-9-]+` separated by commas; acceptance 1 refuses a leading dash of the list. */
const IDS = /^(?!-)[a-z0-9-]+(?:,[a-z0-9-]+)*$/;
const IDS_MAX = 500;
const NETWORK = /\bnetwork\b/i;
/** The line upstream 1.0.2 prints for a retrieval it saved; `s`: a path holding a line break still matches, and is refused below. */
const SAVED = /^Output \(\d+(?:\.\d+)? KB, \d+ lines\) saved to (.+) to prevent CLI stdout truncation\.$/s;
const ONE_CONTROL = new RegExp(CONTROL.source);
const SIGNAL = /^SIG[A-Z0-9]{1,10}$/;

export type GuidanceCommand = 'search' | 'retrieve';
export interface GuidanceCall {
  command: GuidanceCommand;
  /** The query of `search` or the id list of `retrieve`. */
  value: string;
  card?: string;
  /** The worktree root: the tool reads its `.mwgrc` there. */
  cwd: string;
}
export interface GuidanceEnv {
  /** Built only once the value and the card are accepted. */
  deps: () => WebDeps;
  /** The card of the registry with that id, or undefined. */
  card: (id: string) => { forbid?: unknown } | undefined;
}

/**
 * `aidlc web guidance search|retrieve` (spec R10 to R13): the text to print, or a `WebError`. The value and the `--card` id
 * are checked before any process, record or cache directory; a card whose `forbid` names the network gives the skip line.
 */
export async function guidance(call: GuidanceCall, env: GuidanceEnv): Promise<string> {
  try {
    return await runGuidance(call, env);
  } catch (err) {
    throw asWebError(err, 'internal');
  }
}

async function runGuidance(call: GuidanceCall, env: GuidanceEnv): Promise<string> {
  const { command, value, card } = call;
  if (command === 'search' ? !QUERY.test(value) || Array.from(value).length > QUERY_MAX : !IDS.test(value) || value.length > IDS_MAX) {
    throw new WebError('refused', command === 'search' ? `the query is not 1 to ${QUERY_MAX} letters, digits, spaces and . , : _ + ( ) / - starting with a letter or digit` : `the id list is not ids of a-z, 0-9 and - separated by commas, at most ${IDS_MAX} characters, with no leading dash`);
  }
  if (card !== undefined) {
    if (!CARD_ID_REGEX.test(card)) throw new WebError('refused', '--card is not a card id');
    const found = env.card(card);
    if (!found) throw new WebError('refused', `no card has the id ${card}`);
    const forbid = found.forbid ?? [];
    if (!Array.isArray(forbid) || !forbid.every((f) => typeof f === 'string')) throw new WebError('refused', `the forbid list of card ${card} is not a list of strings`);
    if (forbid.some((f: string) => NETWORK.test(f))) return `[web] skipped guidance ${command} for card ${card}: its forbid names the network\n`;
  }
  const deps = env.deps();
  const selection = await selectVersion(deps, 'modern-web-guidance');
  const dir = await ensureInstall(deps, selection.package, selection.version);
  let bin: string;
  try {
    bin = verify(dir, selection.package, selection.version);
  } catch (err) {
    throw asWebError(err, 'install-failed');
  }
  const r = await runBin(deps, bin, [command, value], { cwd: call.cwd, timeoutMs: limit(deps, 'guidanceMs') });
  // Exit code and signal decide first; the tool's output is searched only after a failed exit, and never quoted.
  if (r.exitCode !== 0 || r.signal !== null) {
    if (r.signal !== null) throw new WebError('tool-failed', `modern-web-guidance ${command} ended on signal ${SIGNAL.test(r.signal) ? r.signal : 'unknown'}`);
    const holds = (phrase: string) => r.stdout.includes(phrase) || r.stderr.includes(phrase);
    const cls = holds('No guide found for use case') ? 'guide-not-found' : holds('[!CAUTION]') ? 'feature-gate' : 'tool-failed';
    throw new WebError(cls, `modern-web-guidance ${command} exited ${Number.isSafeInteger(r.exitCode) ? r.exitCode : 'with no exit code'}`);
  }
  let saved = '';
  if (command === 'retrieve') {
    const paths = r.stdout.split('\n').flatMap((l) => SAVED.exec(l.endsWith('\r') ? l.slice(0, -1) : l)?.[1] ?? []);
    if (paths.length > 1) throw new WebError('tool-failed', 'modern-web-guidance retrieve reported more than one saved retrieval');
    const file = paths[0];
    if (file !== undefined) {
      if (!path.isAbsolute(file) || ONE_CONTROL.test(file)) throw new WebError('tool-failed', 'modern-web-guidance retrieve reported a saved retrieval whose path is not one absolute path on one line');
      saved = `${r.stdout === '' || r.stdout.endsWith('\n') ? '' : '\n'}[web] saved retrieval: ${file}\n`;
    }
  }
  return `${versionLine(selection)}\n${r.stdout}${saved}`;
}
