/**
 * A DevTools session of `aidlc web devtools` (spec web-platform-tools, R14 R15): the ownership record, the fixed launch
 * settings and `startSession`, which writes the record before the launch and adds the daemon pid after it; `stopSession` and
 * `stopLocked` (R20 R31) run the stop of the tool and watch the listing, with no signal. The cleanup of a failed start
 * and the default URL patterns belong to later cards.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, realpathSync, statSync, unlinkSync } from 'node:fs';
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

// The stop (R20, R31; owner's decision of 2026-11-30, "Never signal, report leftovers"): it runs the stop of the tool and
// watches the listing, sends no signal to a pid it watches, and lets no start time decide anything.

/** Bounds in milliseconds (plan web-platform-tools, Defaults): the stop of the tool, the watch, the session lock wait, the poll. */
export const STOP_LIMITS = { stopMs: 15_000, watchMs: 15_000, lockWaitMs: 180_000, pollMs: 100 };
/** The longest detail of a failure, so that `failureLine` (300 characters with its prefix) never cuts it. */
const DETAIL_MAX = 270;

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

/** A detail of numbers and fixed words: each list in ascending order, named while the line has room, the rest counted. */
function detail(head: string, lists: Array<[string, number[]]>): string {
  let out = head;
  const shown = lists.filter(([, pids]) => pids.length > 0);
  shown.forEach(([label, pids], i) => {
    out += `; ${label} (${pids.length}):`;
    const reserve = shown.slice(i + 1).reduce((n, [l]) => n + l.length + 30, 0) + 20;
    let named = 0;
    for (const pid of pids) {
      if (out.length + String(pid).length + 1 + reserve > DETAIL_MAX) break;
      out += ` ${pid}`;
      named++;
    }
    if (named < pids.length) out += ` and ${pids.length - named} more`;
  });
  return out;
}

/**
 * Stops a session for a caller that holds its lock, in the order of the card's Design. Removes the record only when the last
 * listing showed no pid of the set, a `status` after it said no daemon runs, both inside the bound, and nothing was unsure.
 */
export async function stopLocked(deps: StopDeps, identity: StopIdentity): Promise<StopResult> {
  const given = DevtoolsSession.safeParse(identity.record);
  if (!given.success || !identity.pids.every((p) => Number.isSafeInteger(p) && p > 0)) throw new WebError('internal', 'the stop identity is outside its form');
  const id = given.data.sessionId;
  const file = sessionRecordPath(deps.stateRoot, id);
  const mono = deps.monotonic ?? (() => performance.now());
  const sleep = deps.sleep ?? delay;
  const never = new Set([process.pid, 0, 1]);
  const unsure = new Set<string>();
  const set = new Set<number>();
  const daemons = new Set<number>();
  const join = (pid: number, daemon: boolean) => {
    if (never.has(pid)) return;
    set.add(pid);
    if (daemon) daemons.add(pid);
  };
  const found = readRecord(deps, id);
  const tool = found ?? given.data;
  for (const r of [given.data, found]) if (r?.daemon) join(r.daemon.pid, true);
  for (const pid of [...pidsOf(given.data), ...(found ? pidsOf(found) : []), ...identity.pids]) join(pid, false);
  const inRecord = new Set(found ? pidsOf(found) : []);
  let exists = found !== undefined;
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
    return (lastRows = rows);
  };
  let stopFailed = false;
  let late = false;
  const result = (): StopResult => ({
    daemonPids: [...daemons].sort((a, b) => a - b), browserPids: [...set].filter((p) => !daemons.has(p)).sort((a, b) => a - b), daemonEnded,
  });
  const fail = () => {
    const words = [...unsure, ...(late ? ['past the bound'] : [])];
    const head = `the stop could not confirm that the session ended; the record is kept${words.length ? `; unsure: ${words.join(', ')}` : ''}${stopFailed ? '; the stop of the tool failed' : ''}`;
    return new WebError('daemon-unreachable', detail(head, [
      ['still listed', [...set].filter((p) => lastRows?.has(p)).sort((a, b) => a - b)],
      ['not in the record, a later stop cannot find them', [...set].filter((p) => !inRecord.has(p)).sort((a, b) => a - b)],
    ]));
  };
  if (!exists && !write()) throw fail();
  const first = await status(DEVTOOLS_LIMITS.statusMs);
  const daemonEnded = first === 'stopped';
  await watch();
  if (!write()) throw fail();
  if (first !== 'stopped') {
    try {
      const r = await runBin(deps, tool.binFile, ['stop', '--sessionId', id], { cwd: deps.cacheRoot, timeoutMs: STOP_LIMITS.stopMs });
      stopFailed = r.exitCode !== 0 || r.signal !== null;
    } catch {
      stopFailed = true;
    }
  }
  // The watch: monotonic clock reads only; a `status` gets the smaller of its bound and what is left, in whole milliseconds.
  const end = mono() + STOP_LIMITS.watchMs;
  const capped = async () => {
    const ms = Math.floor(Math.min(DEVTOOLS_LIMITS.statusMs, end - mono()));
    const s = ms < 1 ? 'unsure' : await status(ms);
    if (ms < 1 || mono() > end) late = true;
    return s;
  };
  if (first !== 'stopped') {
    await capped();
    write();
  }
  while (!late && mono() < end) {
    const rows = await watch();
    if (mono() > end) late = true;
    if (late) break;
    write();
    if (rows && ![...set].some((pid) => rows.has(pid))) {
      const s = await capped();
      if (late) break;
      if (s === 'stopped' && unsure.size === 0) {
        internal(() => updateJson(file, DevtoolsSession, (cur) => (cur ? { ...cur } : cur), { within: () => unlinkSync(file) }));
        return result();
      }
      write();
      if (s === 'stopped') break;
    }
    const left = end - mono();
    if (left > 0) await sleep(Math.min(STOP_LIMITS.pollMs, left));
  }
  throw fail();
}

/** Stops a session under its lock (`<id>.op.json`, wait `STOP_LIMITS.lockWaitMs`); a session with no record is `refused`. */
export async function stopSession(deps: StopDeps, sessionId: string): Promise<StopResult> {
  const file = sessionRecordPath(deps.stateRoot, sessionId);
  return recordLock(deps, path.join(path.dirname(file), `${sessionId}.op.json`), STOP_LIMITS.lockWaitMs, async () => {
    const record = readRecord(deps, sessionId);
    if (!record) throw new WebError('refused', 'no record of the session exists');
    return stopLocked(deps, { record, pids: [] });
  });
}
