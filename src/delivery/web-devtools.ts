/**
 * A DevTools session of `aidlc web devtools` (spec web-platform-tools, R14 R15): the ownership record, the fixed launch
 * settings and `startSession`, which writes the record before the launch and adds the daemon pid after it; `stopSession` and
 * `stopLocked` (R20 R31) run the stop of the tool and watch the listing, with no signal; `guardSession` (R21) runs that stop
 * when a start fails, passes a bound or is interrupted after the launch began. R32 to R34: the allowed URL patterns are the two
 * loopback defaults and the caller's patterns in a closed form, and a probe after the launch ends a start whose browser does
 * not enforce them.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, statSync, unlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import type { ExecReceipt } from '../probes/exec.ts';
import { listProcesses, type ProcessRow } from '../probes/processes.ts';
import { listJsonFiles, readJson, updateJson } from '../state/store.ts';
import { parseStatus, refuseToolArgs, verifyLaunch } from './web-devtools-checks.ts';
import { ensureInstall, failureLine, recordLock, runBin, selectVersion, versionLine, WebError, type ProcessProbe, type WebDeps, type WebIo, type WebSelection } from './web.ts';

/** The form of `crypto.randomUUID()`, the only session ids the adapter creates or names a file with. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** C0 and C1 control characters and the Unicode line and paragraph separators. */
const CONTROL = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]');
/** The fixed phrase of 1.14.0 for a missing browser; it is matched, never copied. */
const CHROME_MISSING = 'Could not find Google Chrome executable';
/** Bounds in milliseconds (plan web-platform-tools, Defaults). */
export const DEVTOOLS_LIMITS = { startMs: 30_000, statusMs: 15_000, toolMs: 150_000 };
/** Two start times of one process differ by at most this (plan web-platform-tools, Process identity). */
const START_TOLERANCE_MS = 2000;
/** The allowed URL patterns of every session (R32); the caller's patterns follow them. */
const DEFAULT_PATTERNS = ['*://localhost:*/*', '*://127.0.0.1:*/*'];
/** The closed form of a caller pattern (R33): `<scheme>://<host>[:<port>]/<path>`, the host in group 1. */
const PATTERN_FORM = /^(?:https?|\*):\/\/([A-Za-z0-9.-]+)(?::(?:[0-9]+|\*))?\/[A-Za-z0-9/._*-]*$/;
const IPV4 = /^([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/;
/** The probe (R34): the allowed address of its second call, its bound, and the fixed phrase of a request the browser blocked. */
const PROBE = { allowed: 'http://127.0.0.1:59999/aidlc-probe', boundMs: 60_000, blocked: 'net::ERR_INTERNET_DISCONNECTED' };

/**
 * The ownership record `<state>/web/devtools/<session id>.json`; `daemon` is null until the launch is confirmed. `startedAt` is
 * the clock read before the record is written, so before the launch. `daemon.startMs` is the start time the process probe
 * gave for the pid, the form a later listing is compared with; `daemon.startDate` is the `start-date=` that `status` reported.
 */
export const DevtoolsSession = z.object({
  sessionId: z.string().regex(UUID),
  package: z.literal('chrome-devtools-mcp'),
  version: z.string(),
  selectedAs: z.enum(['fresh', 'cached']),
  checkedAt: z.string().nullable(),
  binFile: z.string().min(1),
  workspace: z.string().min(1),
  captureDir: z.string().min(1),
  allowedUrlPatterns: z.array(z.string()).min(1),
  userName: z.string().min(1).refine((n) => !/[\\/]/.test(n)),
  uid: z.number().int().min(-1).optional(),
  startedAt: z.string(),
  daemon: z.object({ pid: z.number().int().positive(), startMs: z.number(), startDate: z.string() }).nullable(),
  browsers: z.array(z.object({ pid: z.number().int().positive(), startMs: z.number().nullable() })),
});
export type DevtoolsSession = z.infer<typeof DevtoolsSession>;

export interface StartOptions {
  selection: WebSelection;
  /** The bin file of the selected install. */
  binFile: string;
  /** The worktree: an absolute path of an existing directory. */
  workspace: string;
  /** The caller's patterns, each in the closed form of `checkAllowUrlPatterns`; the record holds them after the two defaults. */
  allowedUrlPatterns: readonly string[];
  /** `os.userInfo().username` and `.uid` of the caller (the tool names its socket with them). */
  userName: string;
  uid?: number;
  startTimeoutMs?: number;
  statusTimeoutMs?: number;
  /** Tests only; `randomUUID` otherwise. */
  newSessionId?: () => string;
}

const refused = (detail: string) => new WebError('refused', detail);

function checkId(id: string, cls: 'refused' | 'internal'): string {
  if (!UUID.test(id)) throw new WebError(cls, 'the session id is not a lower-case UUID');
  return id;
}
export const sessionRecordPath = (stateRoot: string, id: string): string => path.join(stateRoot, 'web', 'devtools', `${checkId(id, 'refused')}.json`);
export const captureDirPath = (cacheRoot: string, id: string): string => path.join(cacheRoot, 'captures', checkId(id, 'refused'));

/** Whether `p` is `root` or lies inside it. */
const within = (root: string, p: string): boolean => {
  const rel = path.relative(root, p);
  return rel === '' || (rel.split(path.sep)[0] !== '..' && !path.isAbsolute(rel));
};

/** A store or file-system failure as class `internal`, never with tool text (the store names only our own files). */
function internal<T>(op: () => T): T {
  try {
    return op();
  } catch (err) {
    throw err instanceof WebError ? err : new WebError('internal', err instanceof Error ? err.message : String(err), { fileSystem: true });
  }
}

/** The record of one session, undefined when there is none; a record that does not parse is `internal`. */
export const readSession = (deps: Pick<WebDeps, 'stateRoot'>, id: string): DevtoolsSession | undefined =>
  internal(() => readJson(sessionRecordPath(deps.stateRoot, id), DevtoolsSession));

/** Every session record, by file name; `<id>.op.json` and other names are skipped. */
export const listSessions = (deps: Pick<WebDeps, 'stateRoot'>): DevtoolsSession[] =>
  internal(() => listJsonFiles(path.join(deps.stateRoot, 'web', 'devtools')))
    .filter((f) => UUID.test(path.basename(f, '.json')))
    .flatMap((f) => readSession(deps, path.basename(f, '.json')) ?? []);

/** The one definition of the fixed launch settings (R15), each option and each value its own argv entry. */
export const launchArgs = (r: Pick<DevtoolsSession, 'sessionId' | 'workspace' | 'captureDir' | 'allowedUrlPatterns'>): string[] => [
  '--sessionId', r.sessionId, '--no-usage-statistics', '--no-performance-crux', '--headless', '--isolated',
  '--workspace', r.workspace, '--workspace', r.captureDir, ...r.allowedUrlPatterns.flatMap((p) => ['--allowedUrlPattern', p]),
];

/**
 * Refuses, with class `refused`, a pattern outside `<scheme>://<host>[:<port>]/<path>` of at most 200 characters: the scheme
 * `http`, `https` or `*`; a host of letters, digits, dots and dashes that holds a letter or is a full IPv4 address (four
 * parts of 0 to 255); a port of digits or `*`; a path of letters, digits and `/ . _ - *`.
 */
export function checkAllowUrlPatterns(patterns: readonly string[]): void {
  for (const p of patterns) {
    const host = p.length <= 200 ? PATTERN_FORM.exec(p)?.[1] : undefined;
    const ip = host === undefined ? null : IPV4.exec(host);
    const hostOk = host !== undefined && (/[A-Za-z]/.test(host) || (ip !== null && ip.slice(1).every((n) => Number(n) <= 255)));
    if (!hostOk) throw refused('an allowed URL pattern is outside the form <scheme>://<host>[:<port>]/<path> of at most 200 characters');
  }
}

/** The host as the browser reads it, a URL host (`0x7f.0.0.2` and `127.0.0.002` are `127.0.0.2`); undefined when the URL parser refuses it. */
function urlHost(host: string): string | undefined {
  try {
    return new URL(`http://${host}/`).hostname;
  } catch {
    return undefined;
  }
}

/**
 * The first of 127.0.0.2 to 127.0.0.254 that is the URL host of no pattern, as the probe address; none left is `refused`, and
 * so is a pattern whose host the URL parser refuses (the closed form lets `a.0.0.1` through), since it cannot be compared.
 * Each candidate `127.0.0.<n>` is already the form the parser gives for it. The URL hosts are for this comparison only: the launch argv and
 * the record keep the text the caller gave.
 */
function probeAddress(patterns: readonly string[]): string {
  const hosts = patterns.map((p) => urlHost(PATTERN_FORM.exec(p)?.[1] ?? ''));
  if (hosts.includes(undefined)) throw refused('an allowed URL pattern has a host that is not a URL host');
  for (let n = 2; n <= 254; n++) if (!hosts.includes(`127.0.0.${n}`)) return `http://127.0.0.${n}:59999/aidlc-probe`;
  throw refused('the allowed URL patterns name every host from 127.0.0.2 to 127.0.0.254, so no probe address is left');
}

/** The descendants of `root` in a listing, each once, by passes to a fixed point (at most one pass per row). */
function descendants(rows: Map<number, ProcessRow>, root: number): number[] {
  const found = new Set([root]);
  for (let pass = 0, grew = true; grew && pass < rows.size; pass++) {
    grew = false;
    for (const r of rows.values()) {
      if (found.has(r.ppid) && !found.has(r.pid)) (found.add(r.pid), (grew = true));
    }
  }
  found.delete(root);
  return [...found];
}

/** Checks the caller values the record schema does not, before any write; the workspace is an existing absolute directory, given in resolved form. */
function checkInputs(o: StartOptions): { workspace: string; allowed: string[]; probeAt: string } {
  versionLine(o.selection);
  // An absolute path never starts with a dash, so the tool cannot read the workspace as an option.
  if (CONTROL.test(o.workspace)) throw refused('the workspace holds a control character');
  if (!path.isAbsolute(o.workspace)) throw refused('the workspace is not an absolute path');
  const workspace = path.resolve(o.workspace);
  let dir = false;
  try {
    dir = statSync(workspace).isDirectory();
  } catch {
    /* refused below */
  }
  if (!dir) throw refused('the workspace is not an existing directory');
  // A pattern is the value after --allowedUrlPattern: the closed form starts with a letter or `*`, never a dash.
  checkAllowUrlPatterns(o.allowedUrlPatterns);
  const allowed = [...DEFAULT_PATTERNS, ...o.allowedUrlPatterns];
  return { workspace, allowed, probeAt: probeAddress(allowed) };
}

/**
 * Starts a DevTools daemon for `options.workspace` (R14, R15): checks the inputs and the record, creates the capture directory
 * under the cache root, writes the ownership record without a pid, runs `start` with `launchArgs`, reads `status` with `parseStatus`,
 * probes the reported pid and adds it to the record. A `start` whose standard output or error holds the Chrome-missing phrase
 * ends as `chrome-missing` whatever its exit code; else only a `start` that exited 0 with no signal goes on. Only a `status`
 * that exited 0 with no signal has its standard output read, and `verifyLaunch` must find its socket and arguments to be
 * exactly this launch. The pid is recorded only
 * when the reported start lies between the session start and now, and the probe finds it alive with a start time, both
 * within `START_TOLERANCE_MS`. The session lock is held from before the first write to the end. From the launch on, the run
 * is inside `guardSession`: a failure, a bound that passed or an interrupt runs `stopLocked` and keeps its own error. Every
 * failure is a `WebError` but an interrupt's `Error`, which leaves as the caller gave it; no detail holds the tool's output.
 * After the pid is recorded, the probe (R34) runs two `evaluate_script` calls; after each, the browser pids join the record.
 */
export async function startSession(deps: GuardDeps, options: StartOptions): Promise<DevtoolsSession> {
  const inputs = checkInputs(options);
  const sessionId = checkId((options.newSessionId ?? randomUUID)(), 'internal');
  return locked(deps, sessionId, () => prepare(deps, options, inputs, sessionId));
}

/**
 * Runs `body` under the session lock (`<id>.op.json`, wait `STOP_LIMITS.lockWaitMs`). recordLock makes any error that is not a
 * WebError `internal`; an error of the body passes around it unchanged, so the interrupt's error leaves as the caller gave it.
 */
async function locked<T>(deps: GuardDeps, sessionId: string, body: () => Promise<T>): Promise<T> {
  const passed: unknown[] = [];
  const done = await recordLock(deps, lockPath(deps, sessionId), STOP_LIMITS.lockWaitMs, () => body().catch((err: unknown) => {
    passed.push(err);
    return undefined;
  }));
  if (passed.length > 0) throw passed[0];
  return done!;
}

/** The cache root with links followed, created when missing: the working directory of every call of `startSession` and `runTool`. */
const resolvedCacheRoot = (deps: Pick<WebDeps, 'cacheRoot'>): string => internal(() => (mkdirSync(deps.cacheRoot, { recursive: true }), realpathSync(deps.cacheRoot)));

/** The part of `startSession` under the session lock, up to the launch. */
async function prepare(deps: GuardDeps, options: StartOptions, inputs: ReturnType<typeof checkInputs>, sessionId: string): Promise<DevtoolsSession> {
  const { workspace, allowed, probeAt } = inputs;
  const outside = 'the cache root or the capture directory lies inside the workspace, or the capture directory resolves outside the cache root';
  if (within(workspace, path.resolve(deps.cacheRoot))) throw refused(outside);
  const root = resolvedCacheRoot(deps);
  const realWorkspace = internal(() => realpathSync(workspace));
  if (within(realWorkspace, root)) throw refused(outside);
  let binOk = false;
  try {
    binOk = path.isAbsolute(options.binFile) && within(root, realpathSync(options.binFile)) && statSync(options.binFile).isFile();
  } catch {
    /* refused below */
  }
  if (!binOk) throw refused('the bin file is not an existing file inside the cache root');
  const captureDir = captureDirPath(root, sessionId);
  const { selection: s, binFile, userName, uid } = options;
  const sessionStart = deps.now();
  const parsed = DevtoolsSession.safeParse({
    sessionId, package: s.package, version: s.version, selectedAs: s.selectedAs, checkedAt: s.checkedAt, binFile, workspace, captureDir,
    allowedUrlPatterns: allowed, userName, ...(uid === undefined ? {} : { uid }), startedAt: new Date(sessionStart).toISOString(), daemon: null, browsers: [],
  });
  if (!parsed.success) throw refused(`the session record is outside its form at ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`);
  const record = parsed.data;
  internal(() => mkdirSync(path.dirname(captureDir), { recursive: true }));
  const realCaptures = internal(() => realpathSync(path.dirname(captureDir)));
  // Acceptance 6: the capture directory lies under the cache root and outside the worktree, after links are followed.
  if (!within(root, realCaptures) || within(realWorkspace, path.join(realCaptures, sessionId))) throw refused(outside);
  internal(() => mkdirSync(captureDir));
  const file = sessionRecordPath(deps.stateRoot, sessionId);
  internal(() => updateJson(file, DevtoolsSession, (cur) => {
    if (cur) throw new WebError('internal', 'a record of the new session id exists already');
    return record;
  }));
  // The launch begins when the guard calls `launch`: its first call is the start call. The identity grows from here.
  const identity: GuardIdentity = { record, pids: [] };
  return guardSession(deps, identity, (step) => launch(deps, options, { root, record, sessionStart, file, probeAt }, step));
}

/** A listing of the action that failed or could not be read: what it would have shown is unknown, so the action ends. */
const listingFailed = (after: string) => new WebError('daemon-unreachable', `the process listing after ${after} failed or could not be read; the record is kept for a stop`);
/** Runs `op` and holds its failure as a value, so the steps after it still run. */
const hold = (op: () => void): { error: unknown } | undefined => {
  try {
    op();
    return undefined;
  } catch (error) {
    return { error };
  }
};
/**
 * The order of every decision after a call that returned, shared by the probe calls and the tool call: the receipt of the
 * call first (exit code, then signal: `tool-failed`; acceptance 9 of T1-WEB-DEVTOOLS-ALLOW-URL, Design 4 of
 * T1-WEB-DEVTOOLS-RUN), then the held failures of the steps after the call, in the order the steps ran. The caller then reads
 * what was gathered. The earlier fact decides.
 */
function decideReceiptFirst(call: string, r: ExecReceipt, held: ReadonlyArray<{ error: unknown } | undefined>): void {
  if (r.exitCode !== 0) throw new WebError('tool-failed', `${call} ${ended(r)}`);
  if (r.signal !== null) throw new WebError('tool-failed', `${call} ${ended(r)}`);
  for (const h of held) if (h) throw h.error;
}
/** How a receipt ended, in fixed words. */
const ended = (r: { exitCode: number | null; signal: string | null }) => `exited ${r.exitCode ?? 'with no code'}${r.signal === null ? '' : ` on signal ${r.signal}`}`;
/** The launch settings of a record, as `verifyLaunch` compares them. */
const settingsOf = (r: DevtoolsSession) => ({ sessionId: r.sessionId, workspaces: [r.workspace, r.captureDir], allowedUrlPatterns: r.allowedUrlPatterns, userName: r.userName, uid: r.uid });
/** Adds the pids the record lacks to its `browsers`, each once, with no start time; a record that is gone is `internal` with `gone`. */
const addBrowsers = (file: string, pids: readonly number[], gone: string): DevtoolsSession => internal(() => updateJson(file, DevtoolsSession, (cur) => {
  if (!cur) throw new WebError('internal', gone);
  const have = new Set(pidsOf(cur));
  return { ...cur, browsers: [...cur.browsers, ...[...new Set(pids)].filter((pid) => !have.has(pid)).map((pid) => ({ pid, startMs: null }))] };
}))!;

/**
 * The guarded launch of `startSession` and of `runTool` for a daemon that is not running, from the start call to the record
 * that holds the pid and the probe after it; every awaited call is a step. `record.daemon` is the daemon the record names
 * before the launch, which the write of the new one replaces.
 */
async function launch(deps: GuardDeps, options: Pick<StartOptions, 'startTimeoutMs' | 'statusTimeoutMs'>, at: { root: string; record: DevtoolsSession; sessionStart: number; file: string; probeAt: string }, step: GuardStep): Promise<DevtoolsSession> {
  const { root, record, sessionStart, file, probeAt } = at;
  const { sessionId, binFile } = record;
  const opts = { cwd: root };
  // What each step learns joins the identity when the call returns: the start call reports no pid, `status` its pid.
  const started = await step(() => runBin(deps, binFile, ['start', ...launchArgs(record)], { ...opts, timeoutMs: options.startTimeoutMs ?? DEVTOOLS_LIMITS.startMs }), () => []);
  // Acceptance 8: the phrase on either stream ends the start whatever the exit code; it is matched as quoted, never copied.
  if ([started.stdout, started.stderr].some((text) => text.includes(CHROME_MISSING))) throw new WebError('chrome-missing', 'the start call found no Google Chrome executable');
  if (started.exitCode !== 0 || started.signal !== null) throw new WebError('tool-failed', `the start call ${ended(started)}`);
  const st = await step(() => runBin(deps, binFile, ['status', '--sessionId', sessionId], { ...opts, timeoutMs: options.statusTimeoutMs ?? DEVTOOLS_LIMITS.statusMs }), (r) => reportedPid(r, record));
  const unreachable = (why: string) => new WebError('daemon-unreachable', `the daemon of the session ${why}; the record is kept for a stop`);
  if (st.exitCode !== 0 || st.signal !== null) throw unreachable(`gave a status call that ${ended(st)}`);
  // The tool prints the status lines on standard output and its notices on standard error (measured, 1.14.0).
  const status = parseStatus(st.stdout);
  if (status.running !== true) throw unreachable(status.running === false ? 'is not running' : 'gave a status that could not be read');
  // The inputs were checked above in the forms verifyLaunch accepts, so it cannot throw here; its reason is not passed on.
  if (!verifyLaunch(status, settingsOf(record)).match) throw unreachable('reports a socket or launch arguments other than this launch');
  // The session keeps the version it launched with; a daemon that reports another one is not the one launched.
  if (status.version !== record.version) throw unreachable('reports another version than the one launched');
  // An identity is a pid with a start time: neither this process nor init is a daemon this call launched.
  if (status.pid === process.pid || status.pid === 1) throw unreachable('reports a pid that cannot be the daemon launched');
  const reported = Date.parse(status.startDate);
  if (!Number.isFinite(reported) || new Date(reported).toISOString() !== status.startDate) throw unreachable('reports a start-date that is not an ISO time');
  if (reported < sessionStart - START_TOLERANCE_MS || reported > deps.now() + START_TOLERANCE_MS) throw unreachable('reports a start outside this launch');
  let seen: Awaited<ReturnType<WebDeps['probe']>>;
  try {
    // An interrupt during the probe is caught here too; the guard ends with the interrupt's error, not this one.
    seen = await step(() => (deps.daemonProbe ?? deps.probe)(status.pid), () => []);
  } catch {
    throw unreachable('pid could not be probed');
  }
  if (!seen.alive) throw unreachable('pid is not a live process');
  if (seen.startMs === undefined || !(Math.abs(seen.startMs - reported) <= START_TOLERANCE_MS)) throw unreachable('pid belongs to a process whose start is unknown or differs from the reported one');
  const daemon = { pid: status.pid, startMs: seen.startMs, startDate: status.startDate };
  let done = internal(() => updateJson(file, DevtoolsSession, (cur) => {
    if (cur?.sessionId !== sessionId || cur.daemon?.pid !== record.daemon?.pid) throw new WebError('internal', 'the session record is gone or changed after the launch');
    // R20: a status that says no daemon runs does not show the old process ended; its pid stays in the record.
    const old = cur.daemon && !cur.browsers.some((b) => b.pid === cur.daemon!.pid) ? [{ pid: cur.daemon.pid, startMs: null }] : [];
    return { ...cur, daemon, browsers: [...cur.browsers, ...old] };
  }))!;
  // R34: a request to a loopback address outside the patterns must be blocked, and one to an allowed address must not.
  for (const [address, blocked] of [[probeAt, true], [PROBE.allowed, false]] as const) {
    const script = `() => fetch('${address}').then(() => 'fetched', (e) => 'failed: ' + String(e))`;
    const r = await step(() => runBin(deps, binFile, ['evaluate_script', script, '--pageId', '1', '--sessionId', sessionId], { ...opts, timeoutMs: PROBE.boundMs }), () => []);
    // The browsers the call started join the identity when the listing returns, then the record, before the output is read.
    let browsers: number[] = [];
    const rows = await step(() => listing(deps), (found) => (browsers = found ? descendants(found, daemon.pid) : []));
    // A failed listing or write is held: the decision reads the probe receipt first, then the listing, then the write, then
    // the output (acceptance 9 of T1-WEB-DEVTOOLS-ALLOW-URL; R3 decision 2 of T1-WEB-DEVTOOLS-RUN).
    const written = hold(() => {
      done = addBrowsers(file, browsers, 'the session record is gone or changed after the launch');
    });
    decideReceiptFirst('a probe call', r, [rows ? undefined : { error: listingFailed('a probe call') }, written]);
    // The phrase is matched on either stream, never copied.
    if ([r.stdout, r.stderr].some((text) => text.includes(PROBE.blocked)) !== blocked) {
      throw new WebError('chrome-missing', 'the browser does not enforce the allowed URL patterns; Chrome 149 or newer is needed');
    }
  }
  return done;
}

// The stop (R20, R31; owner's decision of 2026-11-30, "Never signal, report leftovers"): it runs the stop of the tool and
// watches the listing, sends no signal to a pid it watches, and lets no start time decide anything.

/** Bounds in milliseconds (plan web-platform-tools, Defaults): the stop of the tool, the watch, the session lock wait, the poll. */
export const STOP_LIMITS = { stopMs: 15_000, watchMs: 15_000, lockWaitMs: 180_000, pollMs: 100 };

/** Injectable: the listing (default `listProcesses` on `platform`), the monotonic clock of the bound (default `performance.now()`), the delay. */
export interface StopDeps extends WebDeps {
  listProcesses?: () => Promise<ProcessRow[] | string>;
  monotonic?: () => number;
  sleep?: (ms: number) => Promise<void>;
  platform?: NodeJS.Platform;
}
/** What a caller that holds the session lock hands over: the record as `startSession` first wrote it, and the pids it learned. */
export interface StopIdentity { record: DevtoolsSession; pids: readonly number[] }
/** The pids the stop watched, and whether `status` said before the call that no daemon runs. */
export interface StopResult { daemonPids: number[]; browserPids: number[]; daemonEnded: boolean }

const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const pidsOf = (r: DevtoolsSession): number[] => [...(r.daemon ? [r.daemon.pid] : []), ...r.browsers.map((b) => b.pid)];

/** Whether a `status` socket is `server.sock` in `chrome-devtools-mcp-<id>`, `-<id>-<user>` or `-<id>-<uid>` (the names `verifyLaunch` accepts). */
export function ownsSocket(socket: string, s: { sessionId: string; userName: string; uid?: number }): boolean {
  const parts = socket.split(/[\\/]/);
  const base = `chrome-devtools-mcp-${s.sessionId}`;
  const names = [base, `${base}-${s.userName}`, ...(s.uid !== undefined && s.uid >= 0 ? [`${base}-${s.uid}`] : [])];
  return parts.at(-1) === 'server.sock' && names.includes(parts.at(-2) ?? '');
}

/** The record of `id`, or undefined; any failure, or a record that names another session, is `internal` with fixed text. */
function readRecord(deps: StopDeps, id: string): DevtoolsSession | undefined {
  let record: DevtoolsSession | undefined;
  try {
    record = readSession(deps, id);
  } catch {
    throw new WebError('internal', 'the session record could not be read or does not parse; it is kept', { fileSystem: true });
  }
  if (record && record.sessionId !== id) throw new WebError('internal', 'the session record names another session; it is kept');
  return record;
}

/** The rows by pid, or undefined for a listing that failed or holds a pid or a parent pid outside its form. */
async function listing(deps: StopDeps): Promise<Map<number, ProcessRow> | undefined> {
  let rows: ProcessRow[] | string;
  try {
    rows = await (deps.listProcesses ?? (() => listProcesses(deps.runner, deps.platform ?? process.platform, deps.env, deps.now())))();
  } catch {
    return undefined;
  }
  if (!Array.isArray(rows)) return undefined;
  const byPid = new Map<number, ProcessRow>();
  for (const r of rows) {
    if (!isCount(r?.pid) || !isCount(r.ppid)) return undefined;
    byPid.set(r.pid, r);
  }
  return byPid;
}

/** A detail of numbers and fixed words: every pid of each list, in ascending order (how a long line prints is the CLI's). */
const detail = (head: string, lists: Array<[string, number[]]>): string =>
  head + lists.filter(([, pids]) => pids.length > 0).map(([label, pids]) => `; ${label} (${pids.length}): ${pids.join(' ')}`).join('');

/**
 * Stops a session for a caller that holds its lock, in the order of the card's Design. Removes the record only when the last
 * listing showed no pid of the set, a `status` after it said no daemon runs, both inside the bound, and nothing was unsure.
 */
export async function stopLocked(deps: StopDeps, identity: StopIdentity): Promise<StopResult> {
  const exit: StopExit = { mine: new WeakSet() };
  try {
    return await stopRun(deps, identity, exit);
  } catch (err) {
    // Once the set exists, every way out that `stopRun` did not build itself (a throw of the clock, the store or any other
    // dependency) goes through `end`: one more record write, then `daemon-unreachable` naming the groups of the set.
    if (!exit.end || exit.mine.has(err as object)) throw err;
    throw exit.end(err instanceof WebError ? err.message : undefined);
  }
}

/** The one way out of `stopRun` for an exception, registered once the set exists; `mine` holds the errors it built itself. */
interface StopExit { end?: (unexpected?: string) => WebError; mine: WeakSet<object> }

async function stopRun(deps: StopDeps, identity: StopIdentity, exit: StopExit): Promise<StopResult> {
  const given = DevtoolsSession.safeParse(identity.record);
  if (!given.success || !identity.pids.every((p) => Number.isSafeInteger(p) && p > 0)) throw new WebError('internal', 'the stop identity is outside its form');
  const id = given.data.sessionId;
  const file = sessionRecordPath(deps.stateRoot, id);
  const mono = deps.monotonic ?? (() => performance.now());
  const sleep = deps.sleep ?? delay;
  const never = new Set([process.pid, 0, 1]);
  const unsure = new Set<string>();
  // The set, and for each pid the number of successful listings taken before it was last reported: a pid is confirmed
  // gone only by a successful listing taken after that report.
  const set = new Set<number>();
  const joinedAt = new Map<number, number>();
  let seen = 0;
  const daemons = new Set<number>();
  const join = (pid: number, daemon: boolean) => {
    if (never.has(pid)) return;
    joinedAt.set(pid, seen);
    set.add(pid);
    if (daemon) daemons.add(pid);
  };
  let tool = given.data;
  const inRecord = new Set<number>();
  let exists = false;
  let stopFailed = false;
  let late = false;
  /** Writes every pid of the set that the record lacks to its `browsers`, with no start time; false when the write failed. */
  const write = (): boolean => {
    const missing = [...set].filter((pid) => !inRecord.has(pid));
    if (missing.length === 0 && exists) return true;
    try {
      updateJson(file, DevtoolsSession, (cur) => {
        const base = cur ?? (exists ? undefined : given.data);
        if (base?.sessionId !== id) throw new Error('the record is gone or names another session');
        const have = new Set(pidsOf(base));
        return { ...base, browsers: [...base.browsers, ...missing.filter((pid) => !have.has(pid)).map((pid) => ({ pid, startMs: null }))] };
      });
      exists = true;
      for (const pid of [...missing, ...pidsOf(given.data)]) inRecord.add(pid);
      return true;
    } catch {
      unsure.add('record write');
      return false;
    }
  };
  /** `stopped`, `running` (its pid joins as a daemon) or `unsure`: a `status` that fails, cannot be parsed or names another socket. */
  const status = async (timeoutMs: number): Promise<'stopped' | 'running' | 'unsure'> => {
    try {
      const st = await runBin(deps, tool.binFile, ['status', '--sessionId', id], { cwd: deps.cacheRoot, timeoutMs });
      const s = st.exitCode === 0 && st.signal === null ? parseStatus(st.stdout) : undefined;
      if (s?.running === false) return 'stopped';
      if (s?.running === true && ownsSocket(s.socket, tool)) {
        join(s.pid, true);
        return 'running';
      }
    } catch {
      /* unsure below */
    }
    unsure.add('status');
    return 'unsure';
  };
  let lastRows: Map<number, ProcessRow> | undefined;
  /** Every row whose parent pid is in the set joins, to a fixed point; the walk never grows past the listing. */
  const watch = async (): Promise<Map<number, ProcessRow> | undefined> => {
    const rows = await listing(deps);
    if (!rows) {
      unsure.add('listing');
      return undefined;
    }
    seen++;
    lastRows = rows;
    const children = new Map<number, number[]>();
    for (const r of rows.values()) (children.get(r.ppid) ?? children.set(r.ppid, []).get(r.ppid)!).push(r.pid);
    const queue = [...set];
    for (let i = 0; i < queue.length && queue.length <= set.size + rows.size; i++) {
      for (const child of children.get(queue[i]!) ?? []) {
        if (set.has(child) || never.has(child)) continue;
        join(child, false);
        queue.push(child);
      }
    }
    return rows;
  };
  const result = (): StopResult => ({
    daemonPids: [...daemons].sort((a, b) => a - b), browserPids: [...set].filter((p) => !daemons.has(p)).sort((a, b) => a - b), daemonEnded,
  });
  const end = (unexpected?: string) => (write(), fail(unexpected));
  /** The one detail of a stop that could not confirm, built from the set and the listings that confirm. */
  const fail = (unexpected?: string) => {
    const head = `the stop could not confirm that the session ended; the record is kept${unexpected === undefined ? '' : `; the stop ended unexpectedly (${unexpected})`}${unsure.size ? `; unsure: ${[...unsure].join(', ')}` : ''}${late ? '; a listing or status returned past the bound' : ''}${stopFailed ? '; the stop of the tool failed' : ''}`;
    const sorted = (keep: (pid: number) => boolean) => [...set].filter(keep).sort((a, b) => a - b);
    const err = new WebError('daemon-unreachable', detail(head, [
      ['still listed', sorted((p) => lastRows?.has(p) === true)],
      ['joined after the last listing, not confirmed', sorted((p) => lastRows?.has(p) !== true && joinedAt.get(p)! >= seen)],
      ['not in the record, a later stop cannot find them', sorted((p) => !inRecord.has(p))],
    ]));
    exit.mine.add(err);
    return err;
  };
  exit.end = (unexpected) => end(unexpected ?? 'no detail');
  if (given.data.daemon) join(given.data.daemon.pid, true);
  for (const pid of [...pidsOf(given.data), ...identity.pids]) join(pid, false);
  const found = readRecord(deps, id);
  if (found) {
    tool = found;
    exists = true;
    if (found.daemon) join(found.daemon.pid, true);
    for (const pid of pidsOf(found)) (join(pid, false), inRecord.add(pid));
  }
  if (!exists && !write()) throw fail();
  const first = await status(DEVTOOLS_LIMITS.statusMs);
  const daemonEnded = first === 'stopped';
  await watch();
  if (!write()) throw end();
  if (first !== 'stopped') {
    try {
      const r = await runBin(deps, tool.binFile, ['stop', '--sessionId', id], { cwd: deps.cacheRoot, timeoutMs: STOP_LIMITS.stopMs });
      stopFailed = r.exitCode !== 0 || r.signal !== null;
    } catch {
      stopFailed = true;
    }
  }
  // The watch: monotonic clock reads only; a `status` gets the smaller of its bound and what is left, in whole milliseconds.
  const deadline = mono() + STOP_LIMITS.watchMs;
  const capped = async () => {
    const ms = Math.floor(Math.min(DEVTOOLS_LIMITS.statusMs, deadline - mono()));
    const s = ms < 1 ? 'unsure' : await status(ms);
    if (ms < 1 || mono() > deadline) late = true;
    return s;
  };
  if (first !== 'stopped') {
    await capped();
    write();
  }
  // A late listing or `status` still grows the set; `end` writes it. A late result only cannot confirm that nothing is left.
  while (!late && mono() < deadline) {
    const rows = await watch();
    if (mono() > deadline) late = true;
    if (late) break;
    write();
    if (rows && ![...set].some((pid) => rows.has(pid))) {
      const s = await capped();
      if (late) break;
      write();
      if (s === 'stopped' && unsure.size === 0) {
        try {
          updateJson(file, DevtoolsSession, (cur) => (cur ? { ...cur } : cur), { within: () => unlinkSync(file) });
        } catch {
          // Confirmed: no pid of the set is left unconfirmed, so this error keeps its class.
          const err = new WebError('internal', 'the session record could not be removed; it is kept', { fileSystem: true });
          exit.mine.add(err);
          throw err;
        }
        return result();
      }
      if (s === 'stopped') break;
    }
    const left = deadline - mono();
    try {
      if (left > 0) await sleep(Math.min(STOP_LIMITS.pollMs, left));
    } catch {
      break;
    }
  }
  throw end();
}

/** Stops a session under its lock (`<id>.op.json`, wait `STOP_LIMITS.lockWaitMs`); a session with no record is `refused`. */
export async function stopSession(deps: StopDeps, sessionId: string): Promise<StopResult> {
  return recordLock(deps, lockPath(deps, sessionId), STOP_LIMITS.lockWaitMs, async () => {
    const record = readRecord(deps, sessionId);
    if (!record) throw new WebError('refused', 'no record of the session exists');
    return stopLocked(deps, { record, pids: [] });
  });
}

/** The session lock `<state>/web/devtools/<id>.op.json`, the holder record that `startSession` and `stopSession` take. */
const lockPath = (deps: Pick<WebDeps, 'stateRoot'>, id: string): string => path.join(path.dirname(sessionRecordPath(deps.stateRoot, id)), `${id}.op.json`);

/** What the guard stops from: the record as first written, and every pid learned after it; the action adds to `pids`. */
export interface GuardIdentity { record: DevtoolsSession; pids: number[] }
/**
 * Runs one awaited call of the action. `learn` names the pids its result reports; they join the identity when the call
 * returns, before an interrupt is checked. After an interrupt no call starts and a returned result is not handed on.
 */
export type GuardStep = <R>(call: () => Promise<R>, learn: (result: R) => readonly number[]) => Promise<R>;

/** The pid of a `status` answer the stop itself would accept: exit 0, no signal, running, a socket of this session. */
const reportedPid = (st: { exitCode: number | null; signal: string | null; stdout: string }, owner: DevtoolsSession): number[] => {
  const s = st.exitCode === 0 && st.signal === null ? parseStatus(st.stdout) : undefined;
  return s?.running === true && ownsSocket(s.socket, owner) ? [s.pid] : [];
};
/**
 * `onInterrupt` is called once, when the guard begins, with `deliver`; the caller calls `deliver(error)` on an interrupt and
 * the guard ends with that error. A call after the first, or after the guard decided its ending, does nothing.
 */
export interface GuardDeps extends StopDeps { onInterrupt?: (deliver: (error: unknown) => void) => void; daemonProbe?: ProcessProbe }

/**
 * Runs `action` (R21). On its error (a bound that passed is the `timeout` of `runBin`) or an interrupt, it waits for the step
 * in flight to end inside its own bound, runs `stopLocked` with `identity`, and rejects with the original error, or with the
 * interrupt's error. A stop that cannot confirm adds its detail (fixed words and pids) to that error and changes no class.
 * The caller holds the session lock.
 */
export async function guardSession<T>(deps: GuardDeps, identity: GuardIdentity, action: (step: GuardStep) => Promise<T>): Promise<T> {
  let interrupt: { error: unknown } | undefined;
  let inFlight: Promise<unknown> = Promise.resolve();
  let wake = () => {};
  const woken = new Promise<void>((resolve) => (wake = resolve));
  deps.onInterrupt?.((error) => {
    interrupt ??= { error };
    wake();
  });
  const halt = () => {
    if (interrupt) throw interrupt.error;
  };
  const step: GuardStep = async (call, learn) => {
    halt();
    const running = call();
    inFlight = running.catch(() => undefined);
    const out = await running;
    identity.pids.push(...learn(out).filter((pid) => Number.isSafeInteger(pid) && pid > 0));
    halt();
    return out;
  };
  let failure: { error: unknown };
  try {
    // An interrupt does not wait for the action, only for the step in flight: the action starts no further step.
    const out = await Promise.race([action(step), woken.then(() => inFlight)]);
    if (!interrupt) return out as T;
    failure = interrupt;
  } catch (err) {
    // The action rejects only after its step in flight ended; after an interrupt it ends with the interrupt's error.
    failure = interrupt ?? { error: err };
  }
  try {
    await stopLocked(deps, identity);
  } catch (stopErr) {
    // The guard never writes to the failure. It throws a new WebError: the class of a WebError, else `internal` (neither the
    // tool nor a bound produced it); the original message, read without assuming its form, then the stop's detail (fixed
    // words and the pids it could not confirm); the original as `cause`.
    const original = failure.error;
    const why = stopErr instanceof WebError ? `ended ${stopErr.failureClass}: ${stopErr.message}` : 'ended unexpectedly';
    const err = new WebError(original instanceof WebError ? original.failureClass : 'internal', `${messageOf(original)}; the stop after it ${why}`, { fileSystem: original instanceof WebError && original.fileSystem });
    throw Object.assign(err, { cause: original });
  }
  throw failure.error;
}

/** The message of a failure: an Error's string message, else fixed words; a message that cannot be read is not read again. */
function messageOf(value: unknown): string {
  try {
    const message: unknown = value instanceof Error ? value.message : undefined;
    return typeof message === 'string' ? message : 'the run failed with a value that is not an Error or has no message';
  } catch {
    return 'the run failed with an error whose message could not be read';
  }
}

/**
 * Runs one tool call of a session (R17 R18 R19) and gives its standard output unchanged. `refuseToolArgs` runs before any
 * process. Under the session lock it reads the record (none is `refused`) and runs the rest inside `guardSession`: a `status`
 * before the call, and a launch, acceptance and probe as `startSession` runs them when no daemon of the session runs; the
 * call `<tool> <args...> --sessionId <id>`; then `status`, the listing and the record write of the pids found, and only then
 * the checks of the tool receipt and of the daemon. Any other ending runs the stop of the guard; no error holds tool output.
 */
export async function runTool(deps: GuardDeps, sessionId: string, tool: string, args: readonly string[]): Promise<string> {
  refuseToolArgs(tool, args);
  return locked(deps, sessionId, async () => {
    const record = readRecord(deps, sessionId);
    if (!record) throw refused('no record of the session exists');
    const identity: GuardIdentity = { record, pids: [] };
    return guardSession(deps, identity, (step) => callTool(deps, record, tool, args, step));
  });
}

/** The guarded part of `runTool`; every awaited call is a step that names what it learned. */
async function callTool(deps: GuardDeps, record: DevtoolsSession, tool: string, args: readonly string[], step: GuardStep): Promise<string> {
  const { sessionId, binFile } = record;
  const file = sessionRecordPath(deps.stateRoot, sessionId);
  const root = resolvedCacheRoot(deps);
  const opts = { cwd: root };
  const unreachable = (why: string) => new WebError('daemon-unreachable', `the daemon of the session ${why}; the record is kept for a stop`);
  const statusCall = () => runBin(deps, binFile, ['status', '--sessionId', sessionId], { ...opts, timeoutMs: DEVTOOLS_LIMITS.statusMs });
  // Before the call: a status that reports no daemon of the session launches one; the daemon of the record goes on; anything else is a mismatch.
  const before = await step(statusCall, (r) => reportedPid(r, record));
  if (before.exitCode !== 0) throw unreachable(`gave a status call before the tool call that ${ended(before)}`);
  if (before.signal !== null) throw unreachable(`gave a status call before the tool call that ${ended(before)}`);
  const seen = parseStatus(before.stdout);
  let current = record;
  if (seen.running === false) {
    current = await launch(deps, {}, { root, record, sessionStart: deps.now(), file, probeAt: probeAddress(record.allowedUrlPatterns) }, step);
  } else if (seen.running !== true || seen.pid !== record.daemon?.pid || !verifyLaunch(seen, settingsOf(record)).match) {
    throw unreachable('before the tool call is not the daemon of the record, or gave a status that could not be read');
  }
  const recorded = current.daemon!.pid;
  const r = await step(() => runBin(deps, binFile, [tool, ...args, '--sessionId', sessionId], { ...opts, timeoutMs: DEVTOOLS_LIMITS.toolMs }), () => []);
  // After the call, whatever it returned: status, the listing and the record write each run and learn; a failure of one is
  // held, not thrown, and does not skip the next. Only an interrupt (thrown by `step`) ends the gathering early.
  let reported: number[] = [];
  const st = await step(() => statusCall().then((value) => ({ value }), (error: unknown) => ({ error })), (s) => ('value' in s ? (reported = reportedPid(s.value, current)) : []));
  let found: number[] = [];
  const rows = await step(() => listing(deps), (m) => (found = m ? [recorded, ...reported].flatMap((pid) => descendants(m, pid)) : []));
  const written = hold(() => void addBrowsers(file, [...reported, ...found], 'the session record is gone after the tool call'));
  return decideAfterCall(r, st, rows !== undefined, written, current, recorded);
}

/**
 * The one decision after the tool call, from what was gathered, in the order of Design 4: the tool receipt (exit code, then
 * signal: `tool-failed`); then the gathering steps in the order they ran (`status`: a call that threw keeps its class, an
 * exit code or a signal is `daemon-unreachable`; the listing, `daemon-unreachable`; the record write, `internal`); then
 * `verifyLaunch`; then the pid. The earlier fact decides; the output is returned only when nothing failed.
 */
function decideAfterCall(r: ExecReceipt, st: { value: ExecReceipt } | { error: unknown }, listed: boolean, written: { error: unknown } | undefined, current: DevtoolsSession, recorded: number): string {
  const unreachable = (why: string) => new WebError('daemon-unreachable', `the daemon of the session ${why}; the record is kept for a stop`);
  const failedStatus = (v: ExecReceipt) => ({ error: unreachable(`gave a status call after the tool call that ${ended(v)}`) });
  const heldStatus = 'error' in st ? st : st.value.exitCode !== 0 ? failedStatus(st.value) : st.value.signal !== null ? failedStatus(st.value) : undefined;
  decideReceiptFirst('the tool call', r, [heldStatus, listed ? undefined : { error: listingFailed('the tool call') }, written]);
  // Past the decision above, the status call returned with exit 0 and no signal.
  const after = parseStatus((st as { value: ExecReceipt }).value.stdout);
  if (after.running !== true || !verifyLaunch(after, settingsOf(current)).match) {
    throw unreachable('after the tool call is not running, or reports a socket or launch arguments other than the record, or a status that could not be read');
  }
  if (after.pid !== recorded) throw unreachable('after the tool call reports another pid than the record');
  return r.stdout;
}

// The commands `aidlc web devtools start|run|status|stop` (card T1-WEB-DEVTOOLS-CLI, R22): one handler per command, run by
// `devtoolsAction`, which prints the failure line and the rest of a detail that line cut.

/** The process signals `start` and `run` listen for while they run; injectable. */
export interface SignalSource {
  on: (signal: 'SIGINT' | 'SIGTERM', listener: () => void) => void;
  off: (signal: 'SIGINT' | 'SIGTERM', listener: () => void) => void;
}
const PROCESS_SIGNALS: SignalSource = { on: (s, fn) => void process.on(s, fn), off: (s, fn) => void process.off(s, fn) };
export type DevtoolsCall =
  | { command: 'start'; allowUrl: readonly string[] }
  | { command: 'run'; session: string; tool: string; args: readonly string[] }
  | { command: 'status' }
  | { command: 'stop'; session: string };
/** The deps of the state root of the repository, the worktree root as the workspace, the user, the signals. */
export interface DevtoolsEnv {
  deps: () => GuardDeps;
  workspace: () => string;
  user?: () => { username: string; uid: number };
  signals?: SignalSource;
}

/** The characters of a detail `failureLine` keeps (`DETAIL_MAX` of web.ts), and the most characters of a line after it. */
const DETAIL_KEPT = 300;
const REST_MAX = 200;
const CONTROLS = new RegExp(CONTROL.source, 'g');

/**
 * The part of a detail that `failureLine` cut, on lines of at most `REST_MAX` characters of the detail only. The token the cut
 * fell in starts the first line, whole; a later line ends before a token that does not fit, so no pid is cut. Only a token
 * longer than a line is cut.
 */
export function detailRest(error: unknown): string[] {
  let text = '';
  try {
    if (error instanceof Error) text = typeof error.message === 'string' ? error.message : '';
    else if (typeof error === 'string') text = error;
  } catch {
    /* failureLine printed no detail either */
  }
  const chars = Array.from(text.replace(CONTROLS, ' '));
  if (chars.length <= DETAIL_KEPT) return [];
  let at = DETAIL_KEPT;
  if (chars[at] !== ' ' && chars[at - 1] !== ' ') {
    const space = chars.lastIndexOf(' ', at - 1);
    if (space >= 0) at = space + 1;
  }
  const lines: string[] = [];
  for (;;) {
    while (chars[at] === ' ') at++;
    if (at >= chars.length) return lines;
    let end = Math.min(at + REST_MAX, chars.length);
    if (end < chars.length && chars[end] !== ' ') {
      const space = chars.lastIndexOf(' ', end - 1);
      if (space > at) end = space;
    }
    lines.push(chars.slice(at, end).join('').trimEnd());
    at = end;
  }
}

const PROCESS_IO: WebIo = { stdout: (t) => void process.stdout.write(t), stderr: (t) => void process.stderr.write(t), exitCode: (c) => void (process.exitCode = c) };
/** The wrapper of the DevTools commands: the output once the outcome is known; any error prints its failure line, the rest of its detail, and sets exit code 1. */
export async function devtoolsAction(fn: () => Promise<string>, io: WebIo = PROCESS_IO): Promise<void> {
  try {
    io.stdout(await fn());
  } catch (err) {
    io.stderr([failureLine(err), ...detailRest(err)].map((l) => `${l}\n`).join(''));
    io.exitCode(1);
  }
}

/** The probe of the daemon: one listing of the deps; a listing that fails, or a row without a start time, gives no start time. */
const daemonProbe = (deps: StopDeps): ProcessProbe => async (pid) => {
  const rows = await listing(deps);
  if (!rows) return { alive: true };
  const row = rows.get(pid);
  if (!row) return { alive: false };
  return row.startMs === null ? { alive: true } : { alive: true, startMs: row.startMs };
};

/** Runs `body` with the daemon probe and an `onInterrupt` that delivers SIGINT and SIGTERM as `refused`; the listeners go when it ends. */
async function interruptible<T>(env: DevtoolsEnv, deps: GuardDeps, body: (d: GuardDeps) => Promise<T>): Promise<T> {
  const signals = env.signals ?? PROCESS_SIGNALS;
  const added: Array<['SIGINT' | 'SIGTERM', () => void]> = [];
  const onInterrupt = (deliver: (error: unknown) => void) => {
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      const fn = () => deliver(new WebError('refused', `interrupted by ${signal}`));
      signals.on(signal, fn);
      added.push([signal, fn]);
    }
  };
  try {
    return await body({ ...deps, daemonProbe: daemonProbe(deps), onInterrupt });
  } finally {
    for (const [signal, fn] of added) signals.off(signal, fn);
  }
}

/** The bin `chrome-devtools` of an install: a regular file inside the package directory after links are followed. */
function installedBin(dir: string, version: string): string {
  const pkgDir = path.join(dir, 'node_modules', 'chrome-devtools-mcp');
  try {
    const bin = (JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8')) as { bin?: Record<string, unknown> }).bin?.['chrome-devtools'];
    const file = typeof bin === 'string' ? realpathSync(path.resolve(pkgDir, bin)) : undefined;
    if (file && within(realpathSync(pkgDir), file) && statSync(file).isFile()) return file;
  } catch {
    /* install-failed below */
  }
  throw new WebError('install-failed', `chrome-devtools-mcp@${version} has no bin file chrome-devtools inside its package`);
}

/** The version line of a record (R10), with no registry call. */
const recordLine = (r: DevtoolsSession): string => versionLine({ package: r.package, version: r.version, selectedAs: r.selectedAs, checkedAt: r.checkedAt });
const pidList = (pids: readonly number[]): string => (pids.length === 0 ? 'none' : pids.join(' '));

/** One DevTools command; every failure is thrown to `devtoolsAction`. */
export async function devtools(call: DevtoolsCall, env: DevtoolsEnv): Promise<string> {
  if (call.command === 'start') {
    // The patterns are checked before any process, record or directory.
    checkAllowUrlPatterns(call.allowUrl);
    const deps = env.deps();
    const selection = await selectVersion(deps, 'chrome-devtools-mcp');
    const binFile = installedBin(await ensureInstall(deps, selection.package, selection.version), selection.version);
    const user = (env.user ?? os.userInfo)();
    const s = await interruptible(env, deps, (d) => startSession(d, { selection, binFile, workspace: env.workspace(), allowedUrlPatterns: call.allowUrl, userName: user.username, uid: user.uid }));
    return `${versionLine(selection)}\nsession ${s.sessionId}\n`;
  }
  // Spec R16: a refusal that needs no process comes before the deps, whose repository lookup runs git in the CLI.
  if (call.command === 'run') refuseToolArgs(call.tool, call.args);
  if (call.command !== 'status') checkId(call.session, 'refused');
  const deps = env.deps();
  if (call.command === 'run') {
    // The version line is read before the call: once runTool releases the session lock, a stop may remove the record.
    const record = readSession(deps, call.session);
    if (!record) throw refused('no record of the session exists');
    const line = recordLine(record);
    const output = await interruptible(env, deps, (d) => runTool(d, call.session, call.tool, call.args));
    return `${line}\n${output}`;
  }
  if (call.command === 'stop') {
    const record = readSession(deps, call.session);
    if (!record) throw refused('no record of the session exists');
    const line = recordLine(record);
    const r = await stopSession(deps, call.session);
    return `${line}\nstopped ${record.sessionId} daemon ${pidList(r.daemonPids)} browser ${pidList(r.browserPids)}\n`;
  }
  const records = listSessions(deps);
  if (records.length === 0) return 'no devtools sessions\n';
  const rows = await listing(deps);
  if (!rows) throw new WebError('daemon-unreachable', 'the process listing failed or could not be read');
  const state = (r: DevtoolsSession) => (r.daemon ? `${r.daemon.pid} ${rows.has(r.daemon.pid) ? 'live' : 'ended'}` : 'none unknown');
  return records.map((r) => `${`${r.sessionId} ${r.version} pid ${state(r)} started ${r.startedAt}`.replace(CONTROLS, ' ')}\n`).join('');
}
