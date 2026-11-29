/**
 * A DevTools session of `aidlc web devtools` (spec web-platform-tools, R14 R15): the ownership record, the fixed launch
 * settings and `startSession`, which writes the record before the launch and adds the daemon pid after it. The session
 * lock, the cleanup of a failed start and the default URL patterns belong to later cards.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { listJsonFiles, readJson, updateJson } from '../state/store.ts';
import { parseStatus, verifyLaunch } from './web-devtools-checks.ts';
import { runBin, versionLine, WebError, type WebDeps, type WebSelection } from './web.ts';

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
