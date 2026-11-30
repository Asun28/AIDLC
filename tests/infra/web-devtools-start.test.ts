// Card T1-WEB-DEVTOOLS-START: startSession writes the ownership record, launches the daemon with the fixed settings (R14, R15).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import path from 'node:path';
import type { ExecOptions, ExecReceipt, Runner } from '../../src/probes/exec.ts';
import { WebError, type WebDeps, type WebSelection } from '../../src/delivery/web.ts';
import { captureDirPath, launchArgs, listSessions, readSession, sessionRecordPath, startSession, type DevtoolsSession, type StartOptions, type StopDeps } from '../../src/delivery/web-devtools.ts';
import { tmpDir } from './helpers.ts';

/** Where an install puts the bin, relative to the cache root. */
const BIN_PARTS = ['registry.npmjs.org', 'chrome-devtools-mcp', '1.14.0', 'node_modules', 'chrome-devtools-mcp', 'build', 'src', 'bin', 'chrome-devtools.js'];
const CHECKED = '2026-11-30T08:00:00.000Z';
const NOW = Date.parse('2026-11-30T10:00:00.000Z');
/** Never the pid of the test process, which the adapter refuses as a daemon. */
const DAEMON_PID = process.pid === 4321 ? 4323 : 4321;
const DAEMON_START = Date.parse('2026-11-30T10:00:01.000Z');
const PATTERNS = ['*://localhost:*/*', '*://127.0.0.1:*/*'];
const SELECTION: WebSelection = { package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'fresh', checkedAt: CHECKED };
/** Made-up tool text: no error detail may hold it. */
const TOOL_TEXT = 'tool-text-canary-58e1';

interface Call { args: string[]; options: ExecOptions }
interface Setup {
  start?: Partial<ExecReceipt>;
  status?: (sessionId: string, startArgs: string[]) => Partial<ExecReceipt>;
  probe?: WebDeps['probe'];
  /** Runs when the runner receives the `start` or the `status` call, before it answers. */
  onCall?: (verb: string, sessionId: string) => void;
  /** The number of the first `status` call that belongs to the stop of the guard: 2 by default, 1 for a start that fails. */
  stopFrom?: number;
  /** The answer to the stop's `status` call n (from 1); not running when not given. */
  stopStatus?: (n: number) => Partial<ExecReceipt>;
  /** The pids the listing of the stop shows, each with parent 1; the daemon pid when not given. */
  listed?: number[];
}
/** A listing or a clock read past this count throws, so a loop of the stop that does not end fails the test instead of hanging it. */
const FIXTURE_MAX = { listings: 400, sleeps: 400, clockReads: 20_000 };

/** The args array 1.14.0 reports for a daemon launched with `startArgs` (measured order and forms; the session id is not in it). */
function measuredArgs(startArgs: readonly string[]): string[] {
  const values = (option: string) => startArgs.flatMap((a, i) => (a === option ? [startArgs[i + 1]!] : []));
  return ['--viaCli', '--headless', '--isolated', ...values('--allowedUrlPattern').map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics',
    ...values('--workspace').map((w) => `--filesystem-root=${w}`)];
}
interface Daemon { version?: string; pid?: number; startDate?: string; socket?: string; args?: string[] }
/** The `status` output of a running 1.14.0 daemon of `sessionId` launched with `startArgs`, as measured on Windows; each field can be replaced. */
const running = (sessionId: string, startArgs: readonly string[], d: Daemon = {}): Partial<ExecReceipt> => ({
  stdout: `chrome-devtools-mcp daemon is running.\npid=${d.pid ?? DAEMON_PID} socket=${d.socket ?? `C:\\Temp\\chrome-devtools-mcp-${sessionId}-tester\\server.sock`} start-date=${d.startDate ?? '2026-11-30T10:00:01.000Z'} version=${d.version ?? '1.14.0'}\nargs=${JSON.stringify(d.args ?? measuredArgs(startArgs))}\n`,
});

function receipt(args: string[], partial: Partial<ExecReceipt>): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command: process.execPath, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

function fixture(setup: Setup = {}) {
  const calls: Call[] = [];
  /** Every call in order, `<verb> <session id>`, `probe <pid>` or `list`, with the record's bytes at it; `stopAt` is where the stop begins. */
  const log: Array<{ entry: string; record: string | undefined }> = [];
  const at = { stopAt: -1, status: 0, stopStatus: 0, probes: 0, listings: 0, sleeps: 0, clockReads: 0, mono: 0 };
  let sessionFile = '';
  const note = (entry: string) => log.push({ entry, record: sessionFile && existsSync(sessionFile) ? readFileSync(sessionFile, 'utf8') : undefined });
  let startArgs: string[] = [];
  const runner: Runner = async (_command, args, options = {}) => {
    calls.push({ args, options });
    // Card T1-WEB-DEVTOOLS-ALLOW-URL: the two probe calls after the launch carry the session id last; the first request is
    // blocked as offline, the second, to an allowed address, is refused (measured, Chrome 158, 1.14.0).
    if (args[1] === 'evaluate_script') {
      note(`evaluate_script ${args.at(-1)}`);
      return receipt(args, { stdout: ++at.probes % 2 === 1 ? 'net::ERR_INTERNET_DISCONNECTED' : 'net::ERR_CONNECTION_REFUSED' });
    }
    const [verb, , sessionId] = [args[1]!, args[2], args[3]!];
    sessionFile = sessionRecordPath(deps.stateRoot, sessionId);
    // The status calls are counted from the start call of each session.
    if (verb === 'start') [at.status, at.probes] = [0, 0];
    const ofStop = verb === 'stop' || (verb === 'status' && ++at.status >= (setup.stopFrom ?? 2));
    if (ofStop && at.stopAt < 0) at.stopAt = log.length;
    note(`${verb} ${sessionId}`);
    setup.onCall?.(verb, sessionId);
    if (verb === 'start') {
      startArgs = args.slice(2);
      return receipt(args, setup.start ?? {});
    }
    if (verb === 'stop') return receipt(args, {});
    if (ofStop) return receipt(args, setup.stopStatus?.(++at.stopStatus) ?? { stdout: 'chrome-devtools-mcp daemon is not running.\n' });
    return receipt(args, (setup.status ?? running)(sessionId, startArgs));
  };
  const probe = setup.probe ?? (async () => ({ alive: true, startMs: DAEMON_START }));
  const deps: StopDeps = {
    runner,
    now: () => NOW,
    // The session lock probes this process; every other pid is the daemon's and gets the probe of the test.
    probe: async (pid) => {
      if (pid === process.pid) return { alive: true, startMs: NOW - 60_000 };
      note(`probe ${pid}`);
      return probe(pid);
    },
    cacheRoot: tmpDir('start-cache-'),
    stateRoot: tmpDir('start-state-'),
    env: { PATH: 'x' },
    limits: { lockPollMs: 5 },
    listProcesses: async () => {
      if (++at.listings > FIXTURE_MAX.listings) throw new Error('the fixture stopped a loop that did not end');
      note('list');
      return (setup.listed ?? [DAEMON_PID]).map((pid) => ({ pid, ppid: 1, startMs: DAEMON_START, cpuMs: 0, command: TOOL_TEXT }));
    },
    monotonic: () => {
      if (++at.clockReads > FIXTURE_MAX.clockReads) throw new Error('the fixture stopped a loop that did not end');
      return at.mono;
    },
    sleep: async (ms) => {
      if (++at.sleeps > FIXTURE_MAX.sleeps) throw new Error('the fixture stopped a wait that did not end');
      at.mono += ms;
    },
  };
  const workspace = tmpDir('start-ws-');
  // The two PATTERNS are the defaults of every session (card T1-WEB-DEVTOOLS-ALLOW-URL); given again they would be launched twice.
  const options: StartOptions = { selection: SELECTION, binFile: '', workspace, allowedUrlPatterns: [], userName: 'tester', uid: -1 };
  const f = { calls, log, at, deps, workspace, options };
  placeBin(f);
  return f;
}

/** Writes the bin file under the cache root of `f`, as an install does, and gives it to the options. */
function placeBin(f: { deps: WebDeps; options: StartOptions }): void {
  f.options.binFile = path.join(f.deps.cacheRoot, ...BIN_PARTS);
  mkdirSync(path.dirname(f.options.binFile), { recursive: true });
  writeFileSync(f.options.binFile, '');
}

/** The class and detail a promise ends with. */
async function failure(promise: Promise<unknown>): Promise<{ cls: string; detail: string }> {
  try {
    await promise;
  } catch (err) {
    assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
    return { cls: err.failureClass, detail: err.message };
  }
  assert.fail('the call did not throw');
}

/** The session id the `start` call carried. */
const idOf = (calls: Call[]): string => calls.find((c) => c.args[1] === 'start')!.args[3]!;

// Card T1-WEB-DEVTOOLS-GUARD: a start that fails after the launch began runs the stop of the guard (R21).
type Fixture = ReturnType<typeof fixture>;
/** The calls of the launch, before the stop began, with the session id written as ID. */
const launchCalls = (f: Fixture): string[] => f.log.slice(0, f.at.stopAt).map((e) => e.entry.replace(idOf(f.calls), 'ID'));
/** The calls of the stop of the guard, in order, with the session id written as ID; none when no stop ran. */
const stopCalls = (f: Fixture): string[] => (f.at.stopAt < 0 ? [] : f.log.slice(f.at.stopAt).map((e) => e.entry.replace(idOf(f.calls), 'ID')));
/** The record as the stop of the guard found it at its first call: what the start left. */
const recordAtStop = (f: Fixture): DevtoolsSession | undefined => {
  const bytes = f.log[f.at.stopAt]?.record;
  return bytes === undefined ? undefined : (JSON.parse(bytes) as DevtoolsSession);
};
/** Whether the record of the session is gone. */
const removed = (f: Fixture): boolean => !existsSync(sessionRecordPath(f.deps.stateRoot, idOf(f.calls)));
/** The stop that confirms: status says no daemon runs, two listings show no pid of the session, status says so again. */
const STOP_CONFIRMED = ['status ID', 'list', 'list', 'status ID'];
/**
 * The stop that watches a pid the launch's status named, still listed: status says no daemon runs, then a listing every
 * 100 ms up to the 15000 ms bound (151 listings); the record stays and the detail names the pid.
 */
const STOP_WATCHED = ['status ID', ...Array.from({ length: 151 }, () => 'list')];
/** Whether a detail names the daemon pid as still listed. */
const namesDaemon = (detail: string): boolean => detail.includes(`still listed (1): ${DAEMON_PID}`);

// --- R14: the record before the launch ---

test('acceptance 1: when the start call begins, the record exists with every field and no pid [R14]', async () => {
  let seen: DevtoolsSession | undefined;
  const f = fixture({ onCall: (verb, id) => { if (verb === 'start') seen = readSession(f.deps, id); } });
  await startSession(f.deps, f.options);
  const id = idOf(f.calls);
  assert.deepEqual(seen, {
    sessionId: id, package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'fresh', checkedAt: CHECKED, binFile: f.options.binFile,
    workspace: f.workspace, captureDir: path.join(f.deps.cacheRoot, 'captures', id), allowedUrlPatterns: PATTERNS,
    userName: 'tester', uid: -1, startedAt: '2026-11-30T10:00:00.000Z', daemon: null, browsers: [],
  });
});

test('acceptance 2: after startSession the record holds the daemon pid and start time and parses with its schema [R14]', async () => {
  const f = fixture();
  const returned = await startSession(f.deps, f.options);
  const stored = readSession(f.deps, idOf(f.calls));
  assert.deepEqual([stored?.daemon, stored?.browsers, stored], [{ pid: DAEMON_PID, startMs: DAEMON_START, startDate: '2026-11-30T10:00:01.000Z' }, [], returned]);
});

// --- R15: the fixed launch settings ---

const SETTINGS: Array<[string, (id: string, ws: string, cap: string) => string[]]> = [
  ['--sessionId <id>', (id) => ['--sessionId', id]],
  ['--no-usage-statistics', () => ['--no-usage-statistics']],
  ['--no-performance-crux', () => ['--no-performance-crux']],
  ['--headless', () => ['--headless']],
  ['--isolated', () => ['--isolated']],
  ['--workspace <worktree>', (_id, ws) => ['--workspace', ws]],
  ['--workspace <capture directory>', (_id, _ws, cap) => ['--workspace', cap]],
  ...PATTERNS.map((p): [string, () => string[]] => [`--allowedUrlPattern ${p}`, () => ['--allowedUrlPattern', p]]),
];
for (const [name, entries] of SETTINGS) {
  test(`acceptance 3: the start argv holds ${name} as adjacent entries, once [R15]`, async () => {
    const f = fixture();
    await startSession(f.deps, f.options);
    const id = idOf(f.calls);
    const want = entries(id, f.workspace, path.join(f.deps.cacheRoot, 'captures', id));
    const argv = f.calls[0]!.args;
    const at = argv.flatMap((_a, i) => (want.every((w, j) => argv[i + j] === w) ? [i] : []));
    assert.equal(at.length, 1, JSON.stringify(argv));
  });
}

test('the start argv is exactly the bin, start and the fixed settings in order, each an entry of its own [R15]', async () => {
  const f = fixture();
  await startSession(f.deps, f.options);
  const id = idOf(f.calls);
  assert.deepEqual(f.calls[0]!.args, [
    f.options.binFile, 'start', '--sessionId', id, '--no-usage-statistics', '--no-performance-crux', '--headless', '--isolated',
    '--workspace', f.workspace, '--workspace', path.join(f.deps.cacheRoot, 'captures', id), '--allowedUrlPattern', PATTERNS[0], '--allowedUrlPattern', PATTERNS[1],
  ]);
});

test('the status argv is exactly the bin, status and --sessionId with the id as its own entry', async () => {
  const f = fixture();
  await startSession(f.deps, f.options);
  const id = idOf(f.calls);
  const probe = (address: string) => [f.options.binFile, 'evaluate_script', `() => fetch('${address}').then(() => 'fetched', (e) => 'failed: ' + String(e))`, '--pageId', '1', '--sessionId', id];
  assert.deepEqual(f.calls.map((c) => c.args), [f.calls[0]!.args, [f.options.binFile, 'status', '--sessionId', id], probe('http://127.0.0.2:59999/aidlc-probe'), probe('http://127.0.0.1:59999/aidlc-probe')]);
});

test('launchArgs of a record is the start argv after the bin and start [R15]', async () => {
  const f = fixture();
  const s = await startSession(f.deps, f.options);
  assert.deepEqual(launchArgs(s), f.calls[0]!.args.slice(2));
});

test('acceptance 4: the start argv holds two --workspace entries and one --allowedUrlPattern per pattern given, no other [R15]', async () => {
  const f = fixture();
  await startSession(f.deps, { ...f.options, allowedUrlPatterns: ['*://localhost:*/*'] });
  const id = idOf(f.calls);
  assert.deepEqual(f.calls[0]!.args, [
    f.options.binFile, 'start', '--sessionId', id, '--no-usage-statistics', '--no-performance-crux', '--headless', '--isolated', '--workspace', f.workspace,
    '--workspace', path.join(f.deps.cacheRoot, 'captures', id), '--allowedUrlPattern', PATTERNS[0], '--allowedUrlPattern', PATTERNS[1], '--allowedUrlPattern', '*://localhost:*/*',
  ]);
});

test('the bounds reach the runner: start 30000 ms and status 15000 ms by default', async () => {
  const f = fixture();
  await startSession(f.deps, f.options);
  assert.deepEqual(f.calls.map((c) => [c.args[1], c.options.timeoutMs]), [['start', 30_000], ['status', 15_000], ['evaluate_script', 60_000], ['evaluate_script', 60_000]]);
});

test('the bounds given in the options reach the runner', async () => {
  const f = fixture();
  await startSession(f.deps, { ...f.options, startTimeoutMs: 1234, statusTimeoutMs: 567 });
  assert.deepEqual(f.calls.map((c) => [c.args[1], c.options.timeoutMs]), [['start', 1234], ['status', 567], ['evaluate_script', 60_000], ['evaluate_script', 60_000]]);
});

test('the start and status calls run in the cache root, outside the worktree', async () => {
  const f = fixture();
  await startSession(f.deps, f.options);
  assert.deepEqual(f.calls.map((c) => [c.args[1], c.options.cwd]), [['start', f.deps.cacheRoot], ['status', f.deps.cacheRoot], ['evaluate_script', f.deps.cacheRoot], ['evaluate_script', f.deps.cacheRoot]]);
});

// --- R14: two sessions, the capture directory ---

test('acceptance 5: two startSession calls for one worktree give two session ids, two records and two capture directories [R14]', async () => {
  const f = fixture();
  const a = await startSession(f.deps, f.options);
  const b = await startSession(f.deps, f.options);
  const ids = listSessions(f.deps).map((s) => s.sessionId);
  assert.ok([a.sessionId, b.sessionId].every((id) => /^[a-f0-9-]+$/.test(id)));
  assert.deepEqual([ids.length, new Set(ids).size, a.sessionId !== b.sessionId, a.captureDir !== b.captureDir, [...ids].sort()], [2, 2, true, true, [a.sessionId, b.sessionId].sort()]);
});

test('acceptance 6: the capture directory exists under <cache root>/captures/<session id>, outside the worktree [R15]', async () => {
  const f = fixture();
  const s = await startSession(f.deps, f.options);
  const rel = path.relative(f.workspace, s.captureDir);
  assert.deepEqual([s.captureDir, statSync(s.captureDir).isDirectory(), rel.startsWith('..')], [path.join(f.deps.cacheRoot, 'captures', s.sessionId), true, true]);
});

test('a cache root inside the worktree is refused before any process or record', async () => {
  const f = fixture();
  f.deps.cacheRoot = path.join(f.workspace, 'cache');
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(f.deps.cacheRoot)], ['refused', 0, 0, false]);
});

test('a cache root that is the worktree is refused before any process or record', async () => {
  const f = fixture();
  f.deps.cacheRoot = f.workspace;
  placeBin(f);
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(path.join(f.workspace, 'captures'))], ['refused', 0, 0, false]);
});

test('a cache root linked into the worktree is refused before any process or record', async (t) => {
  const f = fixture();
  mkdirSync(path.join(f.workspace, 'cache'));
  f.deps.cacheRoot = path.join(tmpDir('start-link-'), 'cache');
  try {
    symlinkSync(path.join(f.workspace, 'cache'), f.deps.cacheRoot, process.platform === 'win32' ? 'junction' : 'dir');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EPERM') return t.skip('no privilege to create a link');
    throw err;
  }
  placeBin(f);
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(path.join(f.workspace, 'cache', 'captures'))], ['refused', 0, 0, false]);
});

test('a captures directory linked outside the cache root is refused before any process or record', async (t) => {
  const f = fixture();
  const outside = tmpDir('start-outside-');
  mkdirSync(f.deps.cacheRoot, { recursive: true });
  try {
    symlinkSync(outside, path.join(f.deps.cacheRoot, 'captures'), process.platform === 'win32' ? 'junction' : 'dir');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EPERM') return t.skip('no privilege to create a link');
    throw err;
  }
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length], ['refused', 0, 0]);
});

test('sessionRecordPath and captureDirPath name <state>/web/devtools/<id>.json and <cache>/captures/<id>', () => {
  const id = '0b7c3c1e-5a3d-4c2b-9f00-1a2b3c4d5e6f';
  assert.deepEqual([sessionRecordPath('S', id), captureDirPath('C', id)], [path.join('S', 'web', 'devtools', `${id}.json`), path.join('C', 'captures', id)]);
});

for (const id of ['../x', '0B7C3C1E-5A3D-4C2B-9F00-1A2B3C4D5E6F', '0b7c3c1e-5a3d-4c2b-9f00-1a2b3c4d5e6f/..', '']) {
  test(`a session id ${JSON.stringify(id)} that is not a lower-case UUID is refused as a file name`, () => {
    for (const fn of [() => sessionRecordPath('S', id), () => captureDirPath('C', id)]) {
      assert.throws(fn, (e: unknown) => e instanceof WebError && e.failureClass === 'refused' && !e.message.includes(id || '\u0000'));
    }
  });
}

test('a generated session id outside the UUID form is internal and starts nothing', async () => {
  const f = fixture();
  const r = await failure(startSession(f.deps, { ...f.options, newSessionId: () => '../escape' }));
  assert.deepEqual([r.cls, f.calls.length, existsSync(path.join(f.deps.cacheRoot, 'escape'))], ['internal', 0, false]);
});

// --- R14: failures after the launch ---

test('acceptance 7: a status output without pid= ends with daemon-unreachable and keeps the record written before the launch [R14]', async () => {
  const f = fixture({ status: () => ({ stdout: `chrome-devtools-mcp daemon is running.\nargs=["${TOOL_TEXT}"]\n` }) });
  const r = await failure(startSession(f.deps, f.options));
  const s = recordAtStop(f);
  assert.deepEqual([r.cls, s?.daemon, s?.sessionId, r.detail.includes(TOOL_TEXT), stopCalls(f), removed(f)], ['daemon-unreachable', null, idOf(f.calls), false, STOP_CONFIRMED, true]);
});

test('a status that says the daemon is not running ends with daemon-unreachable and keeps the record', async () => {
  const f = fixture({ status: () => ({ stdout: 'chrome-devtools-mcp daemon is not running.\n' }) });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, stopCalls(f), removed(f)], ['daemon-unreachable', null, STOP_CONFIRMED, true]);
});

test('a daemon pid the probe reports as ended gives daemon-unreachable and the record keeps no pid', async () => {
  const f = fixture({ probe: async () => ({ alive: false }) });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, launchCalls(f), stopCalls(f), removed(f), namesDaemon(r.detail)], ['daemon-unreachable', null, ['start ID', 'status ID', `probe ${DAEMON_PID}`], STOP_WATCHED, false, true]);
});

test('a probe that throws gives daemon-unreachable and the record keeps no pid', async () => {
  const f = fixture({ probe: async () => { throw new Error(TOOL_TEXT); } });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f), removed(f), namesDaemon(r.detail)], ['daemon-unreachable', null, false, ['start ID', 'status ID', `probe ${DAEMON_PID}`], STOP_WATCHED, false, true]);
});

test('a daemon that reports a version other than the one launched gives daemon-unreachable; the record keeps the launched version', async () => {
  const f = fixture({ status: (id, a) => running(id, a, { version: '1.15.0' }) });
  const r = await failure(startSession(f.deps, f.options));
  const s = recordAtStop(f);
  assert.deepEqual([r.cls, s?.version, s?.daemon, stopCalls(f), removed(f), namesDaemon(r.detail)], ['daemon-unreachable', '1.14.0', null, STOP_WATCHED, false, true]);
});

test('acceptance 8: a start output that holds the Chrome-missing phrase ends with chrome-missing, without its text [R14]', async () => {
  const f = fixture({ start: { exitCode: 1, stderr: `Error: Could not find Google Chrome executable for channel 'stable' at ${TOOL_TEXT}` }, stopFrom: 1 });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT), r.detail.includes('Could not find'), launchCalls(f), stopCalls(f)], ['chrome-missing', false, false, ['start ID'], STOP_CONFIRMED]);
});

test('the Chrome-missing phrase on standard output of a start that exits 0 is chrome-missing too', async () => {
  const f = fixture({ start: { stdout: 'Could not find Google Chrome executable' } });
  assert.equal((await failure(startSession(f.deps, f.options))).cls, 'chrome-missing');
});

test('a start that exits 3 is tool-failed with the exit code and without its output; the record is kept and status is not run', async () => {
  const f = fixture({ start: { exitCode: 3, stderr: TOOL_TEXT, stdout: TOOL_TEXT }, stopFrom: 1 });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, r.detail.includes('3'), r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f), recordAtStop(f)?.daemon, removed(f)], ['tool-failed', true, false, ['start ID'], STOP_CONFIRMED, null, true]);
});

test('a start that ends on a signal is tool-failed', async () => {
  const f = fixture({ start: { exitCode: null, signal: 'SIGTERM' } });
  assert.equal((await failure(startSession(f.deps, f.options))).cls, 'tool-failed');
});

test('a start past its bound is timeout with the record kept', async () => {
  const f = fixture({ start: { exitCode: null, timedOut: true }, stopFrom: 1 });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, launchCalls(f), stopCalls(f), recordAtStop(f)?.daemon, removed(f)], ['timeout', ['start ID'], STOP_CONFIRMED, null, true]);
});

test('a status past its bound is timeout with the record kept', async () => {
  const f = fixture({ status: () => ({ exitCode: null, timedOut: true }) });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, stopCalls(f), removed(f)], ['timeout', null, STOP_CONFIRMED, true]);
});

// --- R14: the record writes ---

test('acceptance 9: a record write that fails before the launch ends with internal and starts no process [R14]', async () => {
  const f = fixture();
  mkdirSync(path.join(f.deps.stateRoot, 'web'), { recursive: true });
  writeFileSync(path.join(f.deps.stateRoot, 'web', 'devtools'), 'a file where the directory goes');
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, f.calls.length], ['internal', 0]);
});

test('a record that does not parse at the update after the launch is internal and is not overwritten', async () => {
  let file = '';
  const f = fixture({ onCall: (verb, id) => { if (verb === 'status') writeFileSync((file = sessionRecordPath(f.deps.stateRoot, id)), '{"sessionId":1}'); } });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, readFileSync(file, 'utf8')], ['internal', '{"sessionId":1}']);
});

test('a record update that fails after the launch is internal and leaves the first record in place', async () => {
  let file = '';
  let before = '';
  const f = fixture({ onCall: (verb, id) => {
    if (verb !== 'status') return;
    file = sessionRecordPath(f.deps.stateRoot, id);
    before = readFileSync(file, 'utf8');
    writeFileSync(`${file}.lock`, 'pid=1 held by the test');
  } });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, readFileSync(file, 'utf8')], ['internal', before]);
});

test('a record removed before the update after the launch is internal and is not written again', async () => {
  let file = '';
  const f = fixture({ onCall: (verb, id) => { if (verb === 'status' && file === '') { file = sessionRecordPath(f.deps.stateRoot, id); unlinkSync(file); } } });
  const r = await failure(startSession(f.deps, f.options));
  // The stop of the guard writes the record from its identity (the daemon pid in browsers, no start time), and the pid stays
  // listed, so the stop cannot confirm and the record stays; a record written again by the start would hold the daemon.
  const s = recordAtStop(f);
  const calls = stopCalls(f);
  assert.deepEqual(
    [r.cls, s?.daemon, s?.browsers, calls, r.detail.includes(`still listed (1): ${DAEMON_PID}`), existsSync(file)],
    ['internal', null, [{ pid: DAEMON_PID, startMs: null }], STOP_WATCHED, true, true],
  );
});

test('a record that already names a daemon at the update after the launch is internal and keeps that daemon', async () => {
  const other = { pid: 9, startMs: 1, startDate: 'x' };
  const f = fixture({ onCall: (verb, id) => {
    if (verb !== 'status') return;
    const file = sessionRecordPath(f.deps.stateRoot, id);
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), daemon: other }));
  } });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, readSession(f.deps, idOf(f.calls))?.daemon], ['internal', other]);
});

test('a session id whose record exists already is internal, starts nothing and leaves that record', async () => {
  const f = fixture();
  const id = '0b7c3c1e-5a3d-4c2b-9f00-1a2b3c4d5e6f';
  const first = await startSession(f.deps, { ...f.options, newSessionId: () => id });
  const before = readFileSync(sessionRecordPath(f.deps.stateRoot, id), 'utf8');
  rmSync(first.captureDir, { recursive: true });
  const r = await failure(startSession(f.deps, { ...f.options, newSessionId: () => id }));
  assert.deepEqual([r.cls, f.calls.map((c) => c.args[1]), readFileSync(sessionRecordPath(f.deps.stateRoot, id), 'utf8')], ['internal', ['start', 'status', 'evaluate_script', 'evaluate_script'], before]);
});

test('readSession of a record that does not parse is internal', async () => {
  const f = fixture();
  const id = '0b7c3c1e-5a3d-4c2b-9f00-1a2b3c4d5e6f';
  mkdirSync(path.dirname(sessionRecordPath(f.deps.stateRoot, id)), { recursive: true });
  writeFileSync(sessionRecordPath(f.deps.stateRoot, id), '{"daemon":"x"}');
  assert.throws(() => readSession(f.deps, id), (e: unknown) => e instanceof WebError && e.failureClass === 'internal');
});

test('listSessions lists only <uuid>.json records and none for a missing directory', async () => {
  const f = fixture();
  assert.equal(listSessions(f.deps).length, 0);
  const s = await startSession(f.deps, f.options);
  writeFileSync(path.join(path.dirname(sessionRecordPath(f.deps.stateRoot, s.sessionId)), `${s.sessionId}.op.json`), '{}');
  assert.deepEqual(listSessions(f.deps).map((x) => x.sessionId), [s.sessionId]);
});

// --- Inputs from outside: the workspace ---

for (const [form, name] of [['a space', 'my work'], ['a percent sign', 'w%20x%']] as const) {
  test(`a workspace path with ${form} reaches the tool unchanged as one argv entry`, async () => {
    const f = fixture();
    const ws = path.join(f.workspace, name);
    mkdirSync(ws);
    await startSession(f.deps, { ...f.options, workspace: ws });
    assert.equal(f.calls[0]!.args[9], ws);
  });
}

for (const [form, ws] of [
  ['a leading dash (relative, so the tool would read it as an option)', '--headless'],
  ['a single leading dash', '-w'],
  ['relative', 'work'],
  ['empty', ''],
] as const) {
  test(`a workspace that is ${form} is refused before any record or process`, async () => {
    const f = fixture();
    const r = await failure(startSession(f.deps, { ...f.options, workspace: ws }));
    assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(path.join(f.deps.cacheRoot, 'captures'))], ['refused', 0, 0, false]);
  });
}

for (const [form, suffix] of [['a line feed', 'a\nb'], ['a carriage return', 'a\rb'], ['a control character', 'a\u0001b'], ['a line separator', 'a\u2028b']] as const) {
  test(`an absolute workspace with ${form} is refused and not quoted`, async () => {
    const f = fixture();
    const r = await failure(startSession(f.deps, { ...f.options, workspace: path.join(f.workspace, suffix) }));
    assert.deepEqual([r.cls, f.calls.length, r.detail.includes(suffix), r.detail.includes('control character')], ['refused', 0, false, true]);
  });
}

test('an absolute workspace that does not exist is refused before any record or process', async () => {
  const f = fixture();
  const r = await failure(startSession(f.deps, { ...f.options, workspace: path.join(f.workspace, 'missing') }));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length], ['refused', 0, 0]);
});

test('an absolute workspace that is a file is refused', async () => {
  const f = fixture();
  writeFileSync(path.join(f.workspace, 'file'), '');
  const r = await failure(startSession(f.deps, { ...f.options, workspace: path.join(f.workspace, 'file') }));
  assert.deepEqual([r.cls, f.calls.length], ['refused', 0]);
});

test('an absolute workspace with . and .. segments is passed in its resolved form', async () => {
  const f = fixture();
  await startSession(f.deps, { ...f.options, workspace: `${f.workspace}${path.sep}x${path.sep}..${path.sep}.` });
  assert.equal(f.calls[0]!.args[9], f.workspace);
});

// --- Inputs from outside: the patterns, the selection, the user ---

for (const [form, patterns] of [
  ['a pattern with a leading dash', ['--headless']],
  ['a pattern with a line feed', ['*://a:*/*\n--headless']],
  ['a pattern with a space', ['*://a:*/* x']],
  ['a pattern with a control character', ['*://a:*/*\u0001']],
  ['an empty pattern', ['']],
] as const) {
  test(`${form} is refused before any record or process`, async () => {
    const f = fixture();
    const r = await failure(startSession(f.deps, { ...f.options, allowedUrlPatterns: patterns }));
    assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(path.join(f.deps.cacheRoot, 'captures'))], ['refused', 0, 0, false]);
  });
}

test('no pattern starts a session with the two default patterns in the start argv and the record [R32]', async () => {
  const f = fixture();
  const s = await startSession(f.deps, { ...f.options, allowedUrlPatterns: [] });
  assert.deepEqual([f.calls[0]!.args.slice(12), s.allowedUrlPatterns], [['--allowedUrlPattern', PATTERNS[0], '--allowedUrlPattern', PATTERNS[1]], PATTERNS]);
});

test('a selection of another package is refused before any record or process', async () => {
  const f = fixture();
  const r = await failure(startSession(f.deps, { ...f.options, selection: { ...SELECTION, package: 'modern-web-guidance' } }));
  assert.deepEqual([r.cls, f.calls.length, existsSync(path.join(f.deps.cacheRoot, 'captures'))], ['refused', 0, false]);
});

test('a selection outside its form is internal before any record or process', async () => {
  const f = fixture();
  const r = await failure(startSession(f.deps, { ...f.options, selection: { ...SELECTION, version: '1.14' } }));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length], ['internal', 0, 0]);
});

test('a cached selection is recorded with its selection state and check time', async () => {
  const f = fixture();
  const s = await startSession(f.deps, { ...f.options, selection: { ...SELECTION, selectedAs: 'cached', checkedAt: null } });
  assert.deepEqual([s.selectedAs, s.checkedAt], ['cached', null]);
});

for (const [form, user] of [['an empty user name', { userName: '' }], ['a user name with a path separator', { userName: 'a/b' }], ['a uid below -1', { uid: -2 }], ['a uid that is not an integer', { uid: 1.5 }]] as const) {
  test(`${form} is refused before any record or process`, async () => {
    const f = fixture();
    const r = await failure(startSession(f.deps, { ...f.options, ...user }));
    assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(path.join(f.deps.cacheRoot, 'captures'))], ['refused', 0, 0, false]);
  });
}

test('a caller without a uid gives a record without one', async () => {
  const f = fixture();
  const { uid: _uid, ...rest } = f.options;
  const s = await startSession(f.deps, rest);
  assert.equal('uid' in s, false);
});

// --- Repair of R3 decision 1: F1 (a failed status receipt) and F2 (a reused pid) ---

/**
 * Runs a start that fails after the launch and returns its class, its detail, whether the first record kept its bytes up to
 * the stop of the guard (the bytes are read when the runner receives the launch's status call, and again at the stop's first
 * call), the calls of that stop and whether it removed the record. The daemon pid stays listed, so the stop removes the
 * record only when the start put no pid it refused into the identity.
 */
async function failsAfterLaunch(setup: Setup): Promise<{ cls: string; detail: string; kept: boolean; stop: string[]; removed: boolean }> {
  let before = '';
  const f = fixture({ ...setup, onCall: (verb, id) => { if (verb === 'status' && before === '') before = readFileSync(sessionRecordPath(f.deps.stateRoot, id), 'utf8'); } });
  const r = await failure(startSession(f.deps, f.options));
  const kept = before !== '' && f.log[f.at.stopAt]?.record === before && recordAtStop(f)?.daemon === null;
  return { ...r, kept, stop: stopCalls(f), removed: removed(f) };
}
/** A status that names no pid of this session: the stop confirms and removes the record. */
const unreachable = { cls: 'daemon-unreachable', kept: true, tool: false, stop: STOP_CONFIRMED, removed: true, named: false };
/** A status that named a pid of this session, refused later: the stop watches the listed pid, names it and keeps the record. */
const watched = { cls: 'daemon-unreachable', kept: true, tool: false, stop: STOP_WATCHED, removed: false, named: true };
const shape = (r: { cls: string; detail: string; kept: boolean; stop: string[]; removed: boolean }) => ({ cls: r.cls, kept: r.kept, tool: r.detail.includes(TOOL_TEXT), stop: r.stop, removed: r.removed, named: namesDaemon(r.detail) });
/** Running output that also carries the canary, so a detail that copied the output would hold it. */
const runningWithText = (id: string, a: string[]): Partial<ExecReceipt> => ({ ...running(id, a), stderr: TOOL_TEXT });

test('F1: a status that exits 3 after printing running output is daemon-unreachable, adds no pid and keeps the first record', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => ({ ...runningWithText(id, a), exitCode: 3 }) })), unreachable);
});

test('F1: a status that exits 0 with a signal recorded is daemon-unreachable and keeps the first record', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => ({ ...runningWithText(id, a), signal: 'SIGTERM' }) })), unreachable);
});

test('F1: a status ended by a signal is daemon-unreachable and keeps the first record', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => ({ ...runningWithText(id, a), exitCode: null, signal: 'SIGKILL' }) })), unreachable);
});

test('F1: a status that exits 0 with a not-running line is daemon-unreachable and keeps the first record', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ status: () => ({ stdout: 'chrome-devtools-mcp daemon is not running.\n', stderr: TOOL_TEXT }) })), unreachable);
});

test('F1: a status that exits 0 with its lines on standard error only is daemon-unreachable: standard output is read', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => ({ stdout: '', stderr: `${running(id, a).stdout}${TOOL_TEXT}` }) })), unreachable);
});

test('F1: a start that exits 0 with a signal recorded is tool-failed and status is not run', async () => {
  const f = fixture({ start: { signal: 'SIGTERM', stderr: TOOL_TEXT }, stopFrom: 1 });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f), recordAtStop(f)?.daemon, removed(f)], ['tool-failed', false, ['start ID'], STOP_CONFIRMED, null, true]);
});

test('F1: a start that exits 1 without the Chrome-missing phrase is tool-failed with the exit code', async () => {
  const f = fixture({ start: { exitCode: 1, stderr: TOOL_TEXT }, stopFrom: 1 });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, r.detail.includes('exited 1'), r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f)], ['tool-failed', true, false, ['start ID'], STOP_CONFIRMED]);
});

test('F2: a reused pid (the probe start 60 s after the reported start) is daemon-unreachable and nothing of it is recorded', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: DAEMON_START + 60_000 }) })), watched);
});

for (const delta of [2000, -2000]) {
  test(`F2: a probe start ${delta} ms from the reported start is the daemon and is recorded with the probe time`, async () => {
    const f = fixture({ probe: async () => ({ alive: true, startMs: DAEMON_START + delta }) });
    const s = await startSession(f.deps, f.options);
    assert.deepEqual(s.daemon, { pid: DAEMON_PID, startMs: DAEMON_START + delta, startDate: '2026-11-30T10:00:01.000Z' });
  });
}
for (const delta of [2001, -2001]) {
  test(`F2: a probe start ${delta} ms from the reported start is another process: daemon-unreachable, first record kept`, async () => {
    assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: DAEMON_START + delta }) })), watched);
  });
}

test('F2: a probe that gives no start time proves nothing: daemon-unreachable, first record kept', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true }) })), watched);
});

test('F2: a probe that reports the pid as ended is daemon-unreachable, first record kept', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: false }) })), watched);
});

test('F2: a probe that throws is daemon-unreachable, first record kept, its message not copied', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => { throw new Error(TOOL_TEXT); } })), watched);
});

for (const [form, date] of [['a word', 'yesterday'], ['an impossible date', '2026-13-45T10:00:01.000Z'], ['a time without a zone', '2026-11-30T10:00:01.000'], ['a number', '1796032801000'], ['a time without milliseconds', '2026-11-30T10:00:01Z']] as const) {
  test(`F2: a reported start-date that is ${form} is daemon-unreachable, first record kept`, async () => {
    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { startDate: date }) })), watched);
  });
}

for (const [form, ms] of [['later than now by 2001 ms', NOW + 2001], ['earlier than the session start by 2001 ms', NOW - 2001]] as const) {
  test(`F2: a reported start ${form} cannot be the daemon this call launched: daemon-unreachable, first record kept`, async () => {
    const date = new Date(ms).toISOString();
    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { startDate: date }), probe: async () => ({ alive: true, startMs: ms }) })), watched);
  });
}
for (const [form, ms] of [['later than now by 2000 ms', NOW + 2000], ['earlier than the session start by 2000 ms', NOW - 2000]] as const) {
  test(`F2: a reported start ${form} is inside the tolerance and is recorded`, async () => {
    const date = new Date(ms).toISOString();
    const f = fixture({ status: (id, a) => running(id, a, { startDate: date }), probe: async () => ({ alive: true, startMs: ms }) });
    const s = await startSession(f.deps, f.options);
    assert.deepEqual(s.daemon, { pid: DAEMON_PID, startMs: ms, startDate: date });
  });
}

for (const [form, pid] of [['the current process', process.pid], ['pid 1', 1], ['pid 0', 0]] as const) {
  test(`F2: a reported pid that is ${form} cannot be the launched daemon: daemon-unreachable, first record kept`, async () => {
    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { pid }) })), unreachable);
  });
}

test('F2: a record whose daemon has no probe start time does not parse: readSession is internal', async () => {
  const f = fixture();
  const s = await startSession(f.deps, f.options);
  const file = sessionRecordPath(f.deps.stateRoot, s.sessionId);
  writeFileSync(file, JSON.stringify({ ...s, daemon: { ...s.daemon, startMs: null } }));
  assert.throws(() => readSession(f.deps, s.sessionId), (e: unknown) => e instanceof WebError && e.failureClass === 'internal');
});

test('a start that exits 1 with the Chrome-missing phrase on standard output is chrome-missing', async () => {
  const f = fixture({ start: { exitCode: 1, stdout: `Could not find Google Chrome executable ${TOOL_TEXT}` } });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT)], ['chrome-missing', false]);
});

test('F2: a probe that reports the pid as ended with a matching start time is daemon-unreachable, first record kept', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: false, startMs: DAEMON_START }) })), watched);
});

// --- Attempt 3: acceptance 8 by its words, the phrase in a start output whatever the exit code ---

/**
 * A start that ends before status: its class, whether its detail copied tool text, the calls of the launch and of the stop of
 * the guard, whether the record kept its bytes up to that stop, and whether the stop removed it.
 */
async function startEnds(start: Partial<ExecReceipt>): Promise<{ cls: string; tool: boolean; launch: string[]; stop: string[]; kept: boolean; removed: boolean }> {
  let before = '';
  const f = fixture({ start, stopFrom: 1, onCall: (verb, id) => { if (verb === 'start') before = readFileSync(sessionRecordPath(f.deps.stateRoot, id), 'utf8'); } });
  const r = await failure(startSession(f.deps, f.options));
  return { cls: r.cls, tool: r.detail.includes(TOOL_TEXT), launch: launchCalls(f), stop: stopCalls(f), kept: before !== '' && f.log[f.at.stopAt]?.record === before, removed: removed(f) };
}
const PHRASE = 'Could not find Google Chrome executable';
const missing = { cls: 'chrome-missing', tool: false, launch: ['start ID'], stop: STOP_CONFIRMED, kept: true, removed: true };
const failed = { cls: 'tool-failed', tool: false, launch: ['start ID'], stop: STOP_CONFIRMED, kept: true, removed: true };

for (const [exit, stream] of [[0, 'stderr'], [0, 'stdout'], [1, 'stderr'], [1, 'stdout']] as const) {
  test(`acceptance 8: a start that exits ${exit} with the phrase on ${stream} is chrome-missing, record kept, no status call [R14]`, async () => {
    assert.deepEqual(await startEnds({ exitCode: exit, [stream]: `Error: ${PHRASE} for channel 'stable' ${TOOL_TEXT}` }), missing);
  });
}

test('a start that ends on a signal with the phrase is chrome-missing', async () => {
  assert.deepEqual(await startEnds({ exitCode: null, signal: 'SIGTERM', stderr: `${PHRASE} ${TOOL_TEXT}` }), missing);
});

test('a start that exits 1 without the phrase is tool-failed, record kept, no status call', async () => {
  assert.deepEqual(await startEnds({ exitCode: 1, stderr: TOOL_TEXT }), failed);
});

for (const [form, text] of [['in lower case', PHRASE.toLowerCase()], ['in upper case', PHRASE.toUpperCase()], ['with two spaces inside', 'Could not find  Google Chrome executable'], ['with a line break inside', 'Could not find Google\nChrome executable']] as const) {
  test(`the phrase ${form} is not the phrase: a start that exits 1 with it is tool-failed`, async () => {
    assert.deepEqual(await startEnds({ exitCode: 1, stderr: `${text} ${TOOL_TEXT}` }), failed);
  });
}

test('a phrase split across standard output and standard error is not the phrase: a start that exits 1 is tool-failed', async () => {
  assert.deepEqual(await startEnds({ exitCode: 1, stdout: 'Could not find Google ', stderr: 'Chrome executable' }), failed);
});

test('a start that exits 0 with the phrase in another letter case goes on to status', async () => {
  const f = fixture({ start: { stderr: PHRASE.toLowerCase() } });
  const s = await startSession(f.deps, f.options);
  assert.deepEqual([s.daemon?.pid, f.calls.map((c) => c.args[1])], [DAEMON_PID, ['start', 'status', 'evaluate_script', 'evaluate_script']]);
});

test('the phrase in a status that exits 0 and parses as running is not acceptance 8: the start goes on and records the pid', async () => {
  const f = fixture({ status: (id, a) => ({ stdout: `${running(id, a).stdout}${PHRASE}\n`, stderr: PHRASE }) });
  const s = await startSession(f.deps, f.options);
  assert.equal(s.daemon?.pid, DAEMON_PID);
});

test('acceptance 6: a worktree that is the captures directory of the cache root is refused, so no capture directory lies inside it [R15]', async () => {
  const f = fixture();
  const ws = path.join(f.deps.cacheRoot, 'captures');
  mkdirSync(ws);
  const r = await failure(startSession(f.deps, { ...f.options, workspace: ws }));
  assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, readdirSync(ws).length], ['refused', 0, 0, 0]);
});

// --- Attempt 4, R3 F3: everything status says must agree with this launch (verifyLaunch), and the other outside values ---

const OTHER_ID = '0b7c3c1e-5a3d-4c2b-9f00-1a2b3c4d5e6f';
/** The measured args array of `a` with `change` applied. */
const argsWith = (a: string[], change: (args: string[]) => string[]) => change(measuredArgs(a));

for (const [form, socket] of [
  ['of another session id (everything else matching)', () => `C:\\Temp\\chrome-devtools-mcp-${OTHER_ID}-tester\\server.sock`],
  ['of this session id and another user name', (id: string) => `C:\\Temp\\chrome-devtools-mcp-${id}-someone\\server.sock`],
  ['with this session id only in a parent directory', (id: string) => `C:\\Temp\\chrome-devtools-mcp-${id}-tester\\sub\\server.sock`],
  ['whose file is not server.sock', (id: string) => `C:\\Temp\\chrome-devtools-mcp-${id}-tester\\client.sock`],
] as const) {
  test(`F3: a status socket ${form} is daemon-unreachable, adds no pid and keeps the first record`, async () => {
    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { socket: socket(id) }) })), unreachable);
  });
}

const ARGS_FORMS: Array<[string, (args: string[]) => string[]]> = [
  ['of a daemon the tool started itself (only --viaCli)', () => ['--viaCli']],
  ...['--viaCli', '--headless', '--isolated', '--no-performance-crux', '--no-usage-statistics'].map((flag): [string, (args: string[]) => string[]] => [`without ${flag}`, (args) => args.filter((x) => x !== flag)]),
  ['with a third --filesystem-root=', (args) => [...args, '--filesystem-root=C:\\other']],
  ['with one of the two --filesystem-root= missing', (args) => args.filter((x, i) => !(x.startsWith('--filesystem-root=') && i === args.length - 1))],
  ['with a workspace that differs only in letter case', (args) => args.map((x) => (x.startsWith('--filesystem-root=') ? `--filesystem-root=${x.slice(18).toUpperCase()}` : x))],
  ['with an --allowed-url-pattern= missing', (args) => args.filter((x) => x !== `--allowed-url-pattern=${PATTERNS[1]}`)],
  ['with an extra --allowed-url-pattern=', (args) => [...args, '--allowed-url-pattern=*://example.test:*/*']],
];
for (const [form, change] of ARGS_FORMS) {
  test(`F3: a status args array ${form} is daemon-unreachable, adds no pid and keeps the first record`, async () => {
    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { args: argsWith(a, change) }) })), watched);
  });
}

test('F3: the measured Windows status form of this session and user is recorded', async () => {
  const f = fixture();
  const s = await startSession(f.deps, f.options);
  assert.deepEqual(s.daemon, { pid: DAEMON_PID, startMs: DAEMON_START, startDate: '2026-11-30T10:00:01.000Z' });
});

for (const [form, socket] of [
  ['the bare form', (id: string) => `/tmp/chrome-devtools-mcp-${id}/server.sock`],
  ['the user-name form', (id: string) => `/tmp/chrome-devtools-mcp-${id}-tester/server.sock`],
  ['the uid form', (id: string) => `/run/user/1000/chrome-devtools-mcp-${id}-1000/server.sock`],
] as const) {
  test(`F3: a POSIX socket in ${form} for a caller with uid 1000 is recorded`, async () => {
    const f = fixture({ status: (id, a) => running(id, a, { socket: socket(id) }) });
    const s = await startSession(f.deps, { ...f.options, uid: 1000 });
    assert.equal(s.daemon?.pid, DAEMON_PID);
  });
}

test('F3: a workspace given with forward slashes is passed resolved, and the daemon that echoes the start argv is recorded', async () => {
  const f = fixture();
  const s = await startSession(f.deps, { ...f.options, workspace: f.workspace.split(path.sep).join('/') });
  assert.deepEqual([f.calls[0]!.args[9], s.workspace, s.daemon?.pid], [f.workspace, f.workspace, DAEMON_PID]);
});

test('F3: a workspace with . and .. segments is the same string in the start argv, the record and the status check', async () => {
  const f = fixture();
  const s = await startSession(f.deps, { ...f.options, workspace: `${f.workspace}${path.sep}x${path.sep}..${path.sep}.` });
  assert.deepEqual([f.calls[0]!.args[9], f.calls[0]!.args[11], s.workspace, s.captureDir, s.daemon?.pid], [f.workspace, s.captureDir, f.workspace, s.captureDir, DAEMON_PID]);
});

test('F3: a user name as os.userInfo gives it is accepted when the socket names it', async () => {
  const name = userInfo().username;
  const f = fixture({ status: (id, a) => running(id, a, { socket: `C:\\Temp\\chrome-devtools-mcp-${id}-${name}\\server.sock` }) });
  const s = await startSession(f.deps, { ...f.options, userName: name });
  assert.equal(s.daemon?.pid, DAEMON_PID);
});

test('F3: a probe start time that is not a number is daemon-unreachable, first record kept', async () => {
  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: Number.NaN }) })), watched);
});

for (const [form, bin] of [
  ['missing', (f: { deps: WebDeps }) => path.join(f.deps.cacheRoot, 'missing.js')],
  ['a directory', (f: { deps: WebDeps }) => f.deps.cacheRoot],
  ['outside the cache root', () => { const d = tmpDir('start-bin-'); writeFileSync(path.join(d, 'cli.js'), ''); return path.join(d, 'cli.js'); }],
  ['relative', () => path.join('node_modules', 'chrome-devtools-mcp', 'cli.js')],
] as const) {
  test(`a bin file that is ${form} is refused before any record or process`, async () => {
    const f = fixture();
    const r = await failure(startSession(f.deps, { ...f.options, binFile: bin(f) }));
    assert.deepEqual([r.cls, f.calls.length, listSessions(f.deps).length, existsSync(path.join(f.deps.cacheRoot, 'captures'))], ['refused', 0, 0, false]);
  });
}

test('a relative bin file that names the bin from the cache root is refused: the check and the run must read one path', async () => {
  const f = fixture();
  const cwd = process.cwd();
  process.chdir(f.deps.cacheRoot);
  try {
    const r = await failure(startSession(f.deps, { ...f.options, binFile: path.join(...BIN_PARTS) }));
    assert.deepEqual([r.cls, f.calls.length], ['refused', 0]);
  } finally {
    process.chdir(cwd);
  }
});
