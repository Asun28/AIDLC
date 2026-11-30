/**
 * A DevTools session of `aidlc web devtools` (spec web-platform-tools, R14 R15): the ownership record, the fixed launch
 * settings and `startSession`, which writes the record before the launch and adds the daemon pid after it; `stopSession` and
 * `stopLocked` (R20 R31) end the session's processes by pid. The cleanup of a failed start and the default URL patterns
 * belong to later cards.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, realpathSync, statSync, unlinkSync } from 'node:fs';
import { uptime } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import { listProcesses, type ProcessRow } from '../probes/processes.ts';
import { listJsonFiles, readJson, updateJson } from '../state/store.ts';
import { parseStatus, verifyLaunch } from './web-devtools-checks.ts';
import { recordLock, runBin, versionLine, WebError, type WebDeps, type WebSelection } from './web.ts';

/** The form of `crypto.randomUUID()`, the only session ids the adapter creates or names a file with. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** C0 and C1 control characters and the Unicode line and paragraph separators. */
const CONTROL = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]');
/** The fixed phrase of 1.14.0 for a missing browser; it is matched, never copied. */
const CHROME_MISSING = 'Could not find Google Chrome executable';
/** Bounds in milliseconds (plan web-platform-tools, Defaults). */
export const DEVTOOLS_LIMITS = { startMs: 30_000, statusMs: 15_000 };
/** Two start times of one process differ by at most this (plan web-platform-tools, Process identity). */
const START_TOLERANCE_MS = 2000;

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

/** Checks the caller values the record schema does not, before any write; the workspace is an existing absolute directory, given in resolved form. */
function checkInputs(o: StartOptions): string {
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
  // A pattern is the value after --allowedUrlPattern: a leading dash would be read as an option.
  if (o.allowedUrlPatterns.some((p) => !/^[^\s-]\S*$/.test(p) || CONTROL.test(p))) {
    throw refused('an allowed URL pattern starts with a dash or holds white space or a control character');
  }
  return workspace;
}

/**
 * Starts a DevTools daemon for `options.workspace` (R14, R15): checks the inputs and the record, creates the capture directory
 * under the cache root, writes the ownership record without a pid, runs `start` with `launchArgs`, reads `status` with `parseStatus`,
 * probes the reported pid and adds it to the record. A `start` whose standard output or error holds the Chrome-missing phrase
 * ends as `chrome-missing` whatever its exit code; else only a `start` that exited 0 with no signal goes on. Only a `status`
 * that exited 0 with no signal has its standard output read, and `verifyLaunch` must find its socket and arguments to be
 * exactly this launch. The pid is recorded only
 * when the reported start lies between the session start and now, and the probe finds it alive with a start time, both
 * within `START_TOLERANCE_MS`. Every failure is a `WebError`; one after the record is written keeps the record as it stands,
 * and no detail holds the tool's output.
 */
export async function startSession(deps: WebDeps, options: StartOptions): Promise<DevtoolsSession> {
  const workspace = checkInputs(options);
  const sessionId = checkId((options.newSessionId ?? randomUUID)(), 'internal');
  const outside = 'the cache root or the capture directory lies inside the workspace, or the capture directory resolves outside the cache root';
  if (within(workspace, path.resolve(deps.cacheRoot))) throw refused(outside);
  const root = internal(() => (mkdirSync(deps.cacheRoot, { recursive: true }), realpathSync(deps.cacheRoot)));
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
  const { selection: s, binFile, allowedUrlPatterns, userName, uid } = options;
  const sessionStart = deps.now();
  const parsed = DevtoolsSession.safeParse({
    sessionId, package: s.package, version: s.version, selectedAs: s.selectedAs, checkedAt: s.checkedAt, binFile, workspace, captureDir,
    allowedUrlPatterns: [...allowedUrlPatterns], userName, ...(uid === undefined ? {} : { uid }), startedAt: new Date(sessionStart).toISOString(), daemon: null, browsers: [],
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

  const opts = { cwd: root };
  const started = await runBin(deps, binFile, ['start', ...launchArgs(record)], { ...opts, timeoutMs: options.startTimeoutMs ?? DEVTOOLS_LIMITS.startMs });
  const ended = (r: { exitCode: number | null; signal: string | null }) => `exited ${r.exitCode ?? 'with no code'}${r.signal === null ? '' : ` on signal ${r.signal}`}`;
  // Acceptance 8: the phrase on either stream ends the start whatever the exit code; it is matched as quoted, never copied.
  if ([started.stdout, started.stderr].some((text) => text.includes(CHROME_MISSING))) throw new WebError('chrome-missing', 'the start call found no Google Chrome executable');
  if (started.exitCode !== 0 || started.signal !== null) throw new WebError('tool-failed', `the start call ${ended(started)}`);
  const st = await runBin(deps, binFile, ['status', '--sessionId', sessionId], { ...opts, timeoutMs: options.statusTimeoutMs ?? DEVTOOLS_LIMITS.statusMs });
  const unreachable = (why: string) => new WebError('daemon-unreachable', `the daemon of the session ${why}; the record is kept for a stop`);
  if (st.exitCode !== 0 || st.signal !== null) throw unreachable(`gave a status call that ${ended(st)}`);
  // The tool prints the status lines on standard output and its notices on standard error (measured, 1.14.0).
  const status = parseStatus(st.stdout);
  if (status.running !== true) throw unreachable(status.running === false ? 'is not running' : 'gave a status that could not be read');
  // The inputs were checked above in the forms verifyLaunch accepts, so it cannot throw here; its reason is not passed on.
  const launched = { sessionId, workspaces: [record.workspace, record.captureDir], allowedUrlPatterns: record.allowedUrlPatterns, userName: record.userName, uid: record.uid };
  if (!verifyLaunch(status, launched).match) throw unreachable('reports a socket or launch arguments other than this launch');
  // The session keeps the version it launched with; a daemon that reports another one is not the one launched.
  if (status.version !== record.version) throw unreachable('reports another version than the one launched');
  // An identity is a pid with a start time: neither this process nor init is a daemon this call launched.
  if (status.pid === process.pid || status.pid === 1) throw unreachable('reports a pid that cannot be the daemon launched');
  const reported = Date.parse(status.startDate);
  if (!Number.isFinite(reported) || new Date(reported).toISOString() !== status.startDate) throw unreachable('reports a start-date that is not an ISO time');
  if (reported < sessionStart - START_TOLERANCE_MS || reported > deps.now() + START_TOLERANCE_MS) throw unreachable('reports a start outside this launch');
  let seen: Awaited<ReturnType<WebDeps['probe']>>;
  try {
    seen = await deps.probe(status.pid);
  } catch {
    throw unreachable('pid could not be probed');
  }
  if (!seen.alive) throw unreachable('pid is not a live process');
  if (seen.startMs === undefined || !(Math.abs(seen.startMs - reported) <= START_TOLERANCE_MS)) throw unreachable('pid belongs to a process whose start is unknown or differs from the reported one');
  const daemon = { pid: status.pid, startMs: seen.startMs, startDate: status.startDate };
  const done = internal(() => updateJson(file, DevtoolsSession, (cur) => {
    if (cur?.sessionId !== sessionId || cur.daemon !== null) throw new WebError('internal', 'the session record is gone or changed after the launch');
    return { ...cur, daemon };
  }));
  return done!;
}

/*
 * The stop model (R20, R31; R3 decisions 1 and 2 of T1-WEB-DEVTOOLS-STOP):
 * A. A process is signalled only as a single pid, never as a tree, and only when a trusted listing taken in the same
 *    round shows the pid with a start inside the tolerance of the start the stop holds for it. The current process,
 *    pid 0 and pid 1 are never signalled: such an identity listed inside the tolerance makes the stop unsure.
 * B. The signal goes through `StopDeps.signal`, one pid at a time (`process.kill`, SIGKILL on every platform).
 * C. The set is a list of identities (pid and start): the daemons of the identity, the record and `status`, the browsers
 *    of the identity and the record, and every descendant found in any listing. An identity leaves the live part of the
 *    set only when a trusted listing shows its pid absent or held by a process started more than the tolerance later.
 * D. An edge parent to child is followed only when both rows have a start and the child's start is not earlier than the
 *    parent's start minus the tolerance; a child without a start under a live parent makes the stop unsure.
 * E. A daemon `status` names belongs to the session when the receipt exited 0 with no signal, `parseStatus` reads it as
 *    running, its socket is this session's (`ownsSocket`) and its start-date is an ISO time; its arguments do not matter.
 * F. Uncertainty is sticky: a failed or untrusted listing, a row of the set without a start, a status that cannot be read
 *    or decided, a write or a signal that failed, an identity of the current process, 0 or 1 still listed, or a live
 *    identity when the end bound passes. An unsure stop ends as `daemon-unreachable` with the record kept.
 * G. Shape and exclusion are two checks: only a malformed identity (pid not a positive safe integer, start not finite,
 *    session id not a lower-case UUID) is `internal`; a pid of the current process, 0 or 1 is looked up like any other.
 * H. The set grows at every trusted listing (discovery, each wait poll, each round of the end loop): each live identity
 *    other than the current process, 0 or 1 is a parent whose children are looked up by rule D, and each new child
 *    joins with its own identity.
 * I. After the wait the end loop runs in rounds until a trusted listing shows every identity ended, or `confirmMs`
 *    passes (unsure): list, grow, write, then signal each live identity once. The bound is checked before each
 *    listing, each write and each signal.
 * J. Before anything is ended a later stop must be able to find it: every live identity the record lacks is added to
 *    its `browsers` through `updateJson`, the bound checked inside the change; a failed write means no signal in that
 *    round. With no record on disk nothing is written and the error names the pids.
 * K. The record is removed only when the flag is clear and a trusted listing after the last signal shows every identity
 *    of the set ended.
 * L. Two clocks. Deadlines, bounds and the listing-trust rule use the injected `now`. Process identities use
 *    `processNow`, which the listing receives: on win32 the wall clock (the start is the creation date the system stores,
 *    and `listProcesses` does not use the value), elsewhere the time since boot (`os.uptime()`), which does not move when
 *    the wall clock is set. A start the tool reports as a wall date is converted with the offset of the moment; on a
 *    platform other than win32 such a converted start that disagrees is unknown, never "another process", until a
 *    listing gives the pid's own start.
 */

/**
 * Bounds of a stop in milliseconds (plan web-platform-tools, Defaults), the poll of its waits, and the bound of the end
 * loop after the wait: a process just ended can stay listed until its parent reaps it.
 */
export const STOP_LIMITS = { stopMs: 15_000, waitMs: 15_000, confirmMs: 5000, lockWaitMs: 180_000, pollMs: 100 };
/** The one signal a stop sends; on Windows `process.kill` ends the process whatever the signal. */
export const STOP_SIGNAL: NodeJS.Signals = 'SIGKILL';

/** The deps of a stop: the process listing, the one-pid signal (the shape of `ProcessKiller`) and the sleep are injectable. */
export interface StopDeps extends WebDeps {
  /** A listing: receives the process clock (`processNow`), the time against which a POSIX start is derived. */
  listProcesses?: (nowMs: number) => Promise<ProcessRow[] | string>;
  /** The clock of process identities in milliseconds: the wall clock on win32, the time since boot elsewhere. */
  processNow?: () => number;
  signal?: (pid: number, signal: NodeJS.Signals) => unknown;
  sleep?: (ms: number) => Promise<void>;
  /** The platform of the listing and of its start times; `process.platform` when not given. */
  platform?: NodeJS.Platform;
}
/** What a stop needs, as a value: a record or the identity a caller holds in memory. */
export type StopIdentity = Pick<DevtoolsSession, 'sessionId' | 'version' | 'binFile' | 'workspace' | 'captureDir' | 'allowedUrlPatterns' | 'userName' | 'uid' | 'browsers'> & {
  daemon: { pid: number; startMs: number } | null;
};
/** The daemon pids (held, then reported), the other pids of the set (browsers and descendants), the pids signalled in order. */
export interface StopResult { daemonPids: number[]; browserPids: number[]; killedPids: number[]; daemonEnded: boolean }

/** An identity; `wall` marks a start converted from a wall date, which on POSIX proves no reuse (rule L). */
interface Known { pid: number; startMs: number | null; wall?: boolean }
const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const NEVER = () => new Set([process.pid, 0, 1]);
/** One process: the same pid and the same start, or two starts inside the tolerance. */
const same = (a: Known, b: Known): boolean =>
  a.pid === b.pid && (a.startMs === b.startMs || (a.startMs !== null && b.startMs !== null && Math.abs(a.startMs - b.startMs) <= START_TOLERANCE_MS));

/**
 * Whether a `status` socket names this session and user: the file `server.sock` in a directory named
 * `chrome-devtools-mcp-<id>`, `-<id>-<user name>` or, for a uid from 0, `-<id>-<uid>` (the names `verifyLaunch` accepts).
 */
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

/** Refuses, as `internal`, an identity outside its shape: a session id that is not a lower-case UUID, a pid that is not a positive safe integer, or a start that is not finite. */
function checkShape(i: StopIdentity): void {
  const pidOk = (p: unknown) => Number.isSafeInteger(p) && (p as number) > 0;
  const ok = UUID.test(i.sessionId) && (i.daemon === null || (pidOk(i.daemon.pid) && Number.isFinite(i.daemon.startMs)))
    && i.browsers.every((b) => pidOk(b.pid) && (b.startMs === null || Number.isFinite(b.startMs)));
  if (!ok) throw new WebError('internal', 'the stop identity is outside its form (session id, pids or start times)');
}

/**
 * The longest listing whose POSIX start times the stop trusts. `ps` gives a start as the clock read before the listing
 * minus the elapsed time in whole seconds when `ps` ran, so the error lies between minus the listing's duration and plus
 * 1000 ms of rounding. Within this limit it stays within 1000 ms either way, inside the 2000 ms tolerance with a clear
 * margin; the clock read after the listing would give an error from 0 to the duration plus 1000 ms, so the read before is
 * passed. A win32 start is the creation date and does not depend on the listing time.
 */
const LISTING_TRUST_MS = 500;

/**
 * Every listing of the stop: the rows by pid, or undefined for a listing that failed, a row outside its form, or a pid
 * listed twice. On a platform other than win32 a listing longer than `LISTING_TRUST_MS` on the injected clock gives its rows
 * with no start time, which the stop treats as unknown; the pids it lists or omits still count.
 */
/** The clock of process identities (rule L). */
const processClock = (deps: StopDeps): (() => number) =>
  deps.processNow ?? ((deps.platform ?? process.platform) === 'win32' ? deps.now : () => uptime() * 1000);

async function listing(deps: StopDeps): Promise<Map<number, ProcessRow> | undefined> {
  const platform = deps.platform ?? process.platform;
  const before = deps.now();
  let rows: ProcessRow[] | string;
  try {
    const at = processClock(deps)();
    rows = await (deps.listProcesses ?? ((nowMs: number) => listProcesses(deps.runner, platform, deps.env, nowMs)))(at);
  } catch {
    return undefined;
  }
  const untrusted = platform !== 'win32' && deps.now() - before > LISTING_TRUST_MS;
  if (!Array.isArray(rows)) return undefined;
  const byPid = new Map<number, ProcessRow>();
  for (const r of rows) {
    if (!isCount(r?.pid) || !isCount(r.ppid) || !(r.startMs === null || Number.isFinite(r.startMs)) || byPid.has(r.pid)) return undefined;
    byPid.set(r.pid, untrusted ? { ...r, startMs: null } : r);
  }
  return byPid;
}

/** `alive`: the pid with a start inside the tolerance; `gone`: no row, or a start more than the tolerance later; else `unknown`. */
function seen(rows: Map<number, ProcessRow>, k: Known): 'alive' | 'gone' | 'unknown' {
  const row = rows.get(k.pid);
  if (!row) return 'gone';
  if (row.startMs === null || k.startMs === null) return 'unknown';
  const later = row.startMs - k.startMs;
  if (Math.abs(later) <= START_TOLERANCE_MS) return 'alive';
  return later > START_TOLERANCE_MS && !k.wall ? 'gone' : 'unknown';
}

/**
 * Stops a session for a caller that holds its lock, by the model above: `status`, the discovery listing, the tool's
 * `stop`, a wait of up to `STOP_LIMITS.waitMs`, then the end loop of up to `STOP_LIMITS.confirmMs`. A sure stop removes
 * the record when there is one; an unsure one throws `daemon-unreachable` naming the pids, the record kept.
 */
export async function stopLocked(deps: StopDeps, identity: StopIdentity): Promise<StopResult> {
  checkShape(identity);
  const id = identity.sessionId;
  const file = sessionRecordPath(deps.stateRoot, id);
  const record = readRecord(deps, id);
  if (record) checkShape(record);
  const never = NEVER();
  const sleep = deps.sleep ?? delay;
  let unsure = false;
  const daemons: Known[] = [identity.daemon, record?.daemon].flatMap((d) => (d ? [{ pid: d.pid, startMs: d.startMs }] : []));
  const opts = { cwd: deps.cacheRoot };
  try {
    const st = await runBin(deps, identity.binFile, ['status', '--sessionId', id], { ...opts, timeoutMs: DEVTOOLS_LIMITS.statusMs });
    // Exit code and signal first; only then standard output, never standard error.
    const status = st.exitCode === 0 && st.signal === null ? parseStatus(st.stdout) : undefined;
    const reported = status?.running === true ? Date.parse(status.startDate) : NaN;
    if (status?.running === true && ownsSocket(status.socket, identity) && Number.isFinite(reported) && new Date(reported).toISOString() === status.startDate) {
      // The reported date is a wall time: convert it to the process clock with the offset of this moment.
      const platform = deps.platform ?? process.platform;
      daemons.push({ pid: status.pid, startMs: reported - (deps.now() - processClock(deps)()), wall: platform !== 'win32' });
    } else if (status?.running !== false) unsure = true;
  } catch {
    unsure = true;
  }
  // The set, indexed by pid; `ended` holds the identities a trusted listing showed ended.
  const set: Known[] = [];
  const byPid = new Map<number, Known[]>();
  const ended = new Set<Known>();
  const join = (k: Known) => {
    if ((byPid.get(k.pid) ?? []).some((s) => same(s, k))) return false;
    set.push(k);
    (byPid.get(k.pid) ?? byPid.set(k.pid, []).get(k.pid)!).push(k);
    return true;
  };
  for (const k of [...daemons, ...identity.browsers, ...(record?.browsers ?? [])]) join({ pid: k.pid, startMs: k.startMs, ...('wall' in k && k.wall ? { wall: true } : {}) });
  const live = () => set.filter((k) => !ended.has(k));
  /** Marks what a trusted listing shows ended and grows the set from each live identity (rules C, D, H). */
  const observe = (rows: Map<number, ProcessRow>) => {
    const children = new Map<number, number[]>();
    for (const r of rows.values()) (children.get(r.ppid) ?? children.set(r.ppid, []).get(r.ppid)!).push(r.pid);
    const queue = live();
    // Each new identity joins once, so the queue grows by at most the listing; the second bound stops a loop if it did not.
    for (let i = 0, cap = queue.length + rows.size; i < queue.length && queue.length <= cap; i++) {
      const parent = queue[i]!;
      const state = seen(rows, parent);
      if (state === 'gone') ended.add(parent);
      if (state === 'unknown') unsure = true;
      if (state !== 'alive') continue;
      // The current process, 0 or 1 listed as this identity cannot be ended, and nothing below it is followed.
      if (never.has(parent.pid)) {
        unsure = true;
        continue;
      }
      const parentStart = rows.get(parent.pid)!.startMs!;
      // A converted start confirmed by the listing takes the listing's own start, on the process clock.
      if (parent.wall) {
        parent.startMs = parentStart;
        delete parent.wall;
      }
      for (const pid of children.get(parent.pid) ?? []) {
        const startMs = rows.get(pid)!.startMs;
        if (startMs === null) {
          unsure = true;
          continue;
        }
        // A child older than its parent is not that parent's child: its ppid names an earlier holder of the pid.
        if (startMs < parentStart - START_TOLERANCE_MS) continue;
        const child = { pid, startMs };
        if (join(child)) queue.push(child);
      }
    }
  };
  // The identities the record holds, by pid, so that a write of many descendants stays linear in their number.
  const inRecord = new Map<number, Known[]>();
  const held = (index: Map<number, Known[]>, k: Known) => (index.get(k.pid) ?? []).some((r) => same(r, k));
  const index = (into: Map<number, Known[]>, ks: Known[]) => ks.forEach((k) => (into.get(k.pid) ?? into.set(k.pid, []).get(k.pid)!).push(k));
  if (record) index(inRecord, [...(record.daemon ? [record.daemon] : []), ...record.browsers]);
  /** Adds every live identity the record lacks to its `browsers` (rule J); false when the write failed. */
  const persist = (bound: number): boolean => {
    const fresh = record ? live().filter((k) => !k.wall && !held(inRecord, k)) : [];
    if (fresh.length === 0) return true;
    try {
      updateJson(file, DevtoolsSession, (cur) => {
        if (cur?.sessionId !== id) throw new Error('the record is gone');
        if (deps.now() >= bound) throw new Error('the bound passed');
        const current = new Map<number, Known[]>();
        index(current, cur.browsers);
        const add = fresh.filter((k) => !held(current, k));
        return add.length === 0 ? cur : { ...cur, browsers: [...cur.browsers, ...add.map((k) => ({ pid: k.pid, startMs: k.startMs }))] };
      });
      index(inRecord, fresh);
      return true;
    } catch {
      unsure = true;
      return false;
    }
  };
  const first = await listing(deps);
  if (!first) unsure = true;
  else {
    observe(first);
    persist(Number.POSITIVE_INFINITY);
  }
  const daemonEnded = !first || !daemons.some((d) => seen(first, d) === 'alive');
  try {
    await runBin(deps, identity.binFile, ['stop', '--sessionId', id], { ...opts, timeoutMs: STOP_LIMITS.stopMs });
  } catch {
    /* a failed stop command is followed by the end loop: the pid confirmation decides the outcome */
  }
  const deadline = deps.now() + STOP_LIMITS.waitMs;
  while (live().length > 0 && deps.now() < deadline) {
    const rows = await listing(deps);
    if (!rows) unsure = true;
    else {
      observe(rows);
      persist(deadline);
    }
    if (live().length === 0 || deps.now() >= deadline) break;
    await sleep(STOP_LIMITS.pollMs);
  }
  // The end loop: list, grow, write, then signal each live identity once; quiet when a trusted listing shows all ended.
  const signalled = new Set<Known>();
  const until = deps.now() + STOP_LIMITS.confirmMs;
  let quiet = live().length === 0;
  while (!quiet && deps.now() < until) {
    const rows = await listing(deps);
    if (!rows) unsure = true;
    else {
      observe(rows);
      quiet = live().length === 0;
      if (quiet || deps.now() >= until) break;
      if (persist(until)) {
        for (const k of live()) {
          if (signalled.has(k) || seen(rows, k) !== 'alive') continue;
          if (never.has(k.pid)) {
            unsure = true;
            continue;
          }
          if (deps.now() >= until) break;
          signalled.add(k);
          try {
            (deps.signal ?? ((pid, sig) => process.kill(pid, sig)))(k.pid, STOP_SIGNAL);
          } catch {
            unsure = true;
          }
        }
      }
    }
    if (deps.now() >= until) break;
    await sleep(STOP_LIMITS.pollMs);
  }
  if (!quiet) unsure = true;
  const daemonPids = [...new Set(daemons.map((d) => d.pid))];
  const result = {
    daemonPids, browserPids: [...new Set(set.map((k) => k.pid))].filter((p) => !daemonPids.includes(p)).sort((a, b) => a - b),
    killedPids: [...signalled].map((k) => k.pid), daemonEnded,
  };
  const named = (xs: number[]) => xs.join(' ') || 'none';
  if (unsure) {
    throw new WebError('daemon-unreachable', `the stop could not confirm by pid and start time that the processes of the session ended (daemon ${named(result.daemonPids)}, browser ${named(result.browserPids)}, signalled ${named(result.killedPids)}); the record is kept`);
  }
  if (record) internal(() => updateJson(file, DevtoolsSession, (cur) => (cur ? { ...cur } : cur), { within: () => unlinkSync(file) }));
  return result;
}

/** Stops a session under its lock (`<id>.op.json`, wait `STOP_LIMITS.lockWaitMs`); a session with no record is `refused`. */
export async function stopSession(deps: StopDeps, sessionId: string): Promise<StopResult> {
  const file = sessionRecordPath(deps.stateRoot, sessionId);
  return recordLock(deps, path.join(path.dirname(file), `${sessionId}.op.json`), STOP_LIMITS.lockWaitMs, async () => {
    const record = readRecord(deps, sessionId);
    if (!record) throw new WebError('refused', 'no record of the session exists');
    return stopLocked(deps, record);
  });
}
