// Card T1-WEB-DEVTOOLS-RUN: runTool holds the session lock, launches a missing daemon with the settings and version of the
// record before the call, and stops the session and any replacement daemon when the read-back does not match (R17 R18 R19).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, realpathSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ExecOptions, ExecReceipt, Runner } from '../../src/probes/exec.ts';
import type { ProcessRow } from '../../src/probes/processes.ts';
import { WebError } from '../../src/delivery/web.ts';
import * as devtools from '../../src/delivery/web-devtools.ts';
import { sessionRecordPath, startSession, stopSession, type DevtoolsSession, type GuardDeps } from '../../src/delivery/web-devtools.ts';
import { tmpDir } from './helpers.ts';

const ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const OTHER_ID = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
const NOW = Date.parse('2026-11-30T10:00:00.000Z');
/** Made-up pids, none of them the test process. */
const BASE = process.pid >= 700_000 && process.pid < 900_000 ? 300_000 : 700_000;
const [DAEMON, REPLACEMENT, B1, B2, OTHER, NEW, NEW2] = [BASE + 1, BASE + 2, BASE + 3, BASE + 4, BASE + 5, BASE + 6, BASE + 7];
const DAEMON_DATE = '2026-11-30T10:00:01.000Z';
const DAEMON_START = Date.parse(DAEMON_DATE);
const LOCALHOST = '*://localhost:*/*';
const LOOPBACK = '*://127.0.0.1:*/*';
const STAGING = 'https://staging.example.test/*';
const BIN_PARTS = ['registry.npmjs.org', 'chrome-devtools-mcp', '1.14.0', 'node_modules', 'chrome-devtools-mcp', 'build', 'src', 'bin', 'chrome-devtools.js'];
/** Made-up text of the tool: no error and no record may hold it. */
const MARKER = 'run-canary-5b2e';
const TOOL = 'take_snapshot';
const OUTPUT = `snapshot of the page ${MARKER}\n`;
/** Each fixture loop throws past these counts, so a loop that does not end fails the test instead of hanging it. */
const MAX = { calls: 300, listings: 400, sleeps: 400, clockReads: 20_000, nowReads: 50_000 };

type Status = Partial<ExecReceipt>;
/** A labelled answer of the tool; the reply gets the record the fixture wrote first. */
type Answer = [label: string, reply: (r: DevtoolsSession) => Status];

/** The args array 1.14.0 reports for a daemon launched with the settings of `r` (measured order and forms). */
const measuredArgs = (r: DevtoolsSession): string[] => ['--viaCli', '--headless', '--isolated', ...r.allowedUrlPatterns.map((p) => `--allowed-url-pattern=${p}`),
  '--no-performance-crux', '--no-usage-statistics', `--filesystem-root=${r.workspace}`, `--filesystem-root=${r.captureDir}`];
const statusText = (pid: number, socketId: string, version: string, args: string[]) =>
  `chrome-devtools-mcp daemon is running.\npid=${pid} socket=C:\\Temp\\chrome-devtools-mcp-${socketId}-tester\\server.sock start-date=${DAEMON_DATE} version=${version}\nargs=${JSON.stringify(args)}\n`;
const running = (pid: number): Answer => [`running ${pid}`, (r) => ({ stdout: statusText(pid, ID, '1.14.0', measuredArgs(r)) })];
/** A daemon the tool started itself on a tool call: the one-entry array `--viaCli`. */
const viaCli = (pid: number): Answer => [`viaCli ${pid}`, () => ({ stdout: statusText(pid, ID, '1.14.0', ['--viaCli']) })];
const NOT_RUNNING: Answer = ['not running', () => ({ stdout: 'chrome-devtools-mcp daemon is not running.\n' })];
const FAILS: Answer = ['exits 1', () => ({ exitCode: 1, stdout: MARKER, stderr: MARKER })];
const out = (label: string, reply: Status): Answer => [label, () => reply];
const BLOCKED = out('offline', { stdout: 'net::ERR_INTERNET_DISCONNECTED' });
const REFUSED = out('refused', { stdout: 'net::ERR_CONNECTION_REFUSED' });

interface Setup {
  /** The daemon of the record; DAEMON when not given. */
  daemon?: number | null;
  patterns?: string[];
  /** The answer of `status` call n at index n - 1; not running after the list. */
  status?: Answer[];
  /** The answer of probe call n at index n - 1; blocked as offline, then refused, when not given (measured, Chrome 158, 1.14.0). */
  probes?: Answer[];
  /** The answer of the tool call n at index n - 1; exit 0 with OUTPUT after the list. */
  tool?: Answer[];
  /** Pids listed at the beginning, with their parents (1 when not given). */
  procs?: number[];
  parents?: Record<number, number>;
  /** The pids the tool's `stop` ends. */
  stopEnds?: number[];
  /** Runs before listing n (from 1) reads the table. */
  beforeList?: (n: number) => void;
  /** The browsers of the record as first written; none when not given. */
  browsers?: number[];
  /** No record is written first: the fixture serves a startSession of the session id. */
  noRecord?: boolean;
  /** Runs when a pid other than the test process is probed, before the probe answers. */
  onProbe?: () => void;
  /** Listing n (from 1) answers text in place of rows (true or 'text'), or throws ('throw'). */
  listFails?: (n: number) => boolean | 'text' | 'throw';
  /** Runs when the runner receives a call, after the log entry and before the answer. */
  onCall?: (entry: string) => void | Promise<void>;
}

function receipt(args: string[], partial: Status): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command: process.execPath, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

function fixture(setup: Setup = {}) {
  let mono = 1000;
  const counts = { calls: 0, status: 0, tool: 0, probes: 0, listings: 0, sleeps: 0, clockReads: 0, nowReads: 0 };
  const procs = new Set<number>(setup.procs ?? [DAEMON]);
  const parents: Record<number, number> = { ...setup.parents };
  const stateRoot = tmpDir('run-state-');
  const cacheRoot = tmpDir('run-cache-');
  const workspace = tmpDir('run-ws-');
  const file = sessionRecordPath(stateRoot, ID);
  const binFile = path.join(cacheRoot, ...BIN_PARTS);
  mkdirSync(path.dirname(binFile), { recursive: true });
  writeFileSync(binFile, '');
  const daemonPid = setup.daemon === undefined ? DAEMON : setup.daemon;
  const record: DevtoolsSession = {
    sessionId: ID, package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'cached', checkedAt: '2026-11-30T08:00:00.000Z', binFile, workspace,
    captureDir: path.join(cacheRoot, 'captures', ID), allowedUrlPatterns: setup.patterns ?? [LOCALHOST, LOOPBACK], userName: 'tester', uid: -1,
    startedAt: new Date(NOW - 60_000).toISOString(), daemon: daemonPid === null ? null : { pid: daemonPid, startMs: DAEMON_START, startDate: DAEMON_DATE },
    browsers: (setup.browsers ?? []).map((pid) => ({ pid, startMs: null })),
  };
  mkdirSync(path.dirname(file), { recursive: true });
  if (!setup.noRecord) writeFileSync(file, JSON.stringify(record));
  /** Every call in order, `<verb> <session id> -> <answer label>`, `probe <pid>` or `list`, with the record's bytes at it. */
  const log: Array<{ entry: string; record: string | undefined }> = [];
  const calls: Array<{ command: string; args: string[]; options: ExecOptions }> = [];
  const bytes = () => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
  const note = (entry: string) => log.push({ entry, record: bytes() });
  const runner: Runner = async (command, args, options = {}) => {
    if (++counts.calls > MAX.calls) throw new Error('the fixture stopped a loop that did not end');
    calls.push({ command, args, options });
    const verb = args[1]!;
    let [label, reply]: [string, Status] = ['exits 0', {}];
    if (verb === 'start') {
      /* exit 0 */
    } else if (verb === 'stop') {
      for (const pid of setup.stopEnds ?? [DAEMON]) procs.delete(pid);
    } else if (verb === 'evaluate_script') {
      const [l, r] = (setup.probes ?? [BLOCKED, REFUSED])[counts.probes++] ?? out('no answer', { exitCode: 9 });
      [label, reply] = [l, r(record)];
    } else if (verb === 'status') {
      const [l, r] = setup.status?.[counts.status++] ?? NOT_RUNNING;
      [label, reply] = [l, r(record)];
    } else {
      const [l, r] = setup.tool?.[counts.tool++] ?? out('exits 0', { stdout: OUTPUT });
      [label, reply] = [l, r(record)];
    }
    const entry = `${verb} ${verb === 'start' ? args[3] : args.at(-1)} -> ${label}`;
    note(entry);
    await setup.onCall?.(entry);
    return receipt(args, reply);
  };
  const deps: GuardDeps = {
    runner,
    now: () => {
      if (++counts.nowReads > MAX.nowReads) throw new Error('the fixture stopped a loop that did not end');
      return NOW;
    },
    probe: async (pid) => {
      if (pid === process.pid) return { alive: true, startMs: NOW - 60_000 };
      note(`probe ${pid}`);
      setup.onProbe?.();
      return { alive: true, startMs: DAEMON_START };
    },
    cacheRoot,
    stateRoot,
    env: { PATH: 'x' },
    limits: { lockPollMs: 5 },
    listProcesses: async () => {
      if (++counts.listings > MAX.listings) throw new Error('the fixture stopped a loop that did not end');
      setup.beforeList?.(counts.listings);
      note('list');
      const fails = setup.listFails?.(counts.listings);
      if (fails === 'throw') throw new Error(MARKER);
      if (fails) return `unknown: the process listing failed ${MARKER}`;
      return [...procs].map((pid): ProcessRow => ({ pid, ppid: parents[pid] ?? 1, startMs: DAEMON_START, cpuMs: 0, command: MARKER }));
    },
    monotonic: () => {
      if (++counts.clockReads > MAX.clockReads) throw new Error('the fixture stopped a loop that did not end');
      return mono;
    },
    sleep: async (ms) => {
      if (++counts.sleeps > MAX.sleeps) throw new Error('the fixture stopped a wait that did not end');
      mono += ms;
    },
  };
  /** The entries of the log after the first one that starts with `head`. */
  const after = (head: string): string[] => {
    const at = log.findIndex((e) => e.entry.startsWith(head));
    assert.ok(at >= 0, `no log entry starts with ${head}`);
    return log.slice(at + 1).map((e) => e.entry);
  };
  const parse = (b: string | undefined) => (b === undefined ? undefined : (JSON.parse(b) as DevtoolsSession));
  /** The record as it was at log entry `n` (from 0) of those equal to `entry`. */
  const recordAt = (entry: string, n = 0): DevtoolsSession | undefined => parse(log.filter((e) => e.entry === entry)[n]?.record);
  /** The record as it was when the tool's `stop` call arrived. */
  const atStop = (): DevtoolsSession | undefined => parse(log.find((e) => e.entry.startsWith('stop '))?.record);
  const now = () => parse(bytes());
  return { deps, record, file, log, calls, procs, parents, bytes, after, recordAt, atStop, now, cacheRoot, binFile };
}
type Fixture = ReturnType<typeof fixture>;

/** The run of one valid call on the daemon of the record: status, the tool call, status, the listing. */
const runOf = (pid: number, tool = 'exits 0', after = `running ${pid}`) => [`status ${ID} -> running ${pid}`, `${TOOL} ${ID} -> ${tool}`, `status ${ID} -> ${after}`, 'list'];
/** The stop of the guard when the tool's stop ends the daemon (T1-WEB-DEVTOOLS-GUARD): status names it, stop, two status calls say none runs. */
const stopOf = (pid: number, label = `running ${pid}`) => [`status ${ID} -> ${label}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> not running`, 'list', `status ${ID} -> not running`];
const ARGS = ['1', '--url', 'http://localhost:3000/', '-', '-5'];
const toolArgv = (f: Fixture, args: string[] = ARGS) => [f.binFile, TOOL, ...args, '--sessionId', ID];
const statusArgv = (f: Fixture) => [f.binFile, 'status', '--sessionId', ID];
const pidsIn = (s: DevtoolsSession | undefined) => s?.browsers.map((b) => b.pid);
const lists = (n: number): string[] => Array.from({ length: n }, () => 'list');
const ticks = async (n: number) => {
  for (let i = 0; i < n; i++) await new Promise((resolve) => setImmediate(resolve));
};

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  assert.fail('the call did not throw');
}
async function failure(promise: Promise<unknown>): Promise<{ cls: string; detail: string }> {
  const err = await rejection(promise);
  assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
  return { cls: err.failureClass, detail: err.message };
}
const run = (f: Fixture, args: string[] = ARGS) => devtools.runTool(f.deps, ID, TOOL, args);

// --- 1: refusals before any process ---

test('acceptance 1: a call with the tool stop ends with class refused and no runner call [R17]', async () => {
  const f = fixture({ status: [running(DAEMON)] });
  const r = await failure(devtools.runTool(f.deps, ID, 'stop', []));
  assert.deepEqual([r.cls, f.calls, f.log], ['refused', [], []]);
});

test('acceptance 1: a call with the argument --workspace=/ ends with class refused and no runner call [R17]', async () => {
  const f = fixture({ status: [running(DAEMON)] });
  const r = await failure(devtools.runTool(f.deps, ID, TOOL, ['--workspace=/']));
  assert.deepEqual([r.cls, f.calls, f.log], ['refused', [], []]);
});

// --- 2: a daemon that is not running is launched, accepted and probed before the call ---

test('acceptance 2: status says no daemon runs: launch with launchArgs, the version and bin of the record and its patterns once, accept, write, probe twice with a listing after each, then the call; no registry call [R17]', async () => {
  const f = fixture({ patterns: [LOCALHOST, LOOPBACK, STAGING], status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW, B1], parents: { [B1]: NEW } });
  const output = await run(f);
  const captureDir = path.join(f.cacheRoot, 'captures', ID);
  const probe = (address: string) => [f.binFile, 'evaluate_script', `() => fetch('${address}').then(() => 'fetched', (e) => 'failed: ' + String(e))`, '--pageId', '1', '--sessionId', ID];
  assert.deepEqual(
    [output, f.log.map((e) => e.entry), f.calls.map((c) => [c.command, ...c.args]), f.recordAt(`evaluate_script ${ID} -> offline`)?.daemon, f.now()?.daemon, pidsIn(f.now())],
    [
      OUTPUT,
      [`status ${ID} -> not running`, `start ${ID} -> exits 0`, `status ${ID} -> running ${NEW}`, `probe ${NEW}`, `evaluate_script ${ID} -> offline`, 'list', `evaluate_script ${ID} -> refused`, 'list',
        `${TOOL} ${ID} -> exits 0`, `status ${ID} -> running ${NEW}`, 'list'],
      [
        [process.execPath, ...statusArgv(f)],
        [process.execPath, f.binFile, 'start', '--sessionId', ID, '--no-usage-statistics', '--no-performance-crux', '--headless', '--isolated', '--workspace', f.record.workspace, '--workspace', captureDir,
          '--allowedUrlPattern', LOCALHOST, '--allowedUrlPattern', LOOPBACK, '--allowedUrlPattern', STAGING],
        [process.execPath, ...statusArgv(f)],
        [process.execPath, ...probe('http://127.0.0.2:59999/aidlc-probe')],
        [process.execPath, ...probe('http://127.0.0.1:59999/aidlc-probe')],
        [process.execPath, ...toolArgv(f)],
        [process.execPath, ...statusArgv(f)],
      ],
      { pid: NEW, startMs: DAEMON_START, startDate: DAEMON_DATE },
      { pid: NEW, startMs: DAEMON_START, startDate: DAEMON_DATE },
      // Attempt 2: the daemon the record named before the relaunch stays in `browsers` (R20).
      [DAEMON, B1],
    ],
  );
});

// --- attempt 2, point 1 (R20): a relaunch keeps the pid of the daemon the record named ---

test('R20: after a relaunch that succeeds, the record holds the old daemon pid in browsers and the new daemon as daemon', async () => {
  const f = fixture({ status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW] });
  await run(f);
  assert.deepEqual(
    [f.now()?.daemon, f.now()?.browsers, f.recordAt(`evaluate_script ${ID} -> offline`)?.browsers],
    [{ pid: NEW, startMs: DAEMON_START, startDate: DAEMON_DATE }, [{ pid: DAEMON, startMs: null }], [{ pid: DAEMON, startMs: null }]],
  );
});

test('R20: a stopSession after a relaunch, with the old daemon pid still listed, keeps the record and names that pid', async () => {
  const f = fixture({ status: [NOT_RUNNING, running(NEW), running(NEW), running(NEW)], procs: [NEW, DAEMON], stopEnds: [NEW] });
  await run(f);
  const r = await failure(stopSession(f.deps, ID));
  assert.deepEqual(
    [r.cls, r.detail, f.now()?.daemon?.pid, f.now()?.browsers],
    ['daemon-unreachable', `the stop could not confirm that the session ended; the record is kept; still listed (1): ${DAEMON}`, NEW, [{ pid: DAEMON, startMs: null }]],
  );
});

test('R20: a stopSession after a relaunch, with the old daemon pid gone from the listing, removes the record', async () => {
  const f = fixture({ status: [NOT_RUNNING, running(NEW), running(NEW), running(NEW)], procs: [NEW], stopEnds: [NEW] });
  await run(f);
  const held = f.now();
  await stopSession(f.deps, ID);
  assert.deepEqual([held?.browsers, f.after(`${TOOL} ${ID} -> exits 0`), f.bytes()], [[{ pid: DAEMON, startMs: null }], [`status ${ID} -> running ${NEW}`, 'list', ...stopOf(NEW)], undefined]);
});

test('R20: a second relaunch keeps both earlier daemon pids in browsers, each once', async () => {
  const f = fixture({
    status: [NOT_RUNNING, running(NEW), running(NEW), NOT_RUNNING, running(NEW2), running(NEW2)], probes: [BLOCKED, REFUSED, BLOCKED, REFUSED], procs: [NEW, NEW2],
  });
  await run(f);
  await run(f);
  assert.deepEqual(
    [f.now()?.daemon, f.now()?.browsers],
    [{ pid: NEW2, startMs: DAEMON_START, startDate: DAEMON_DATE }, [{ pid: DAEMON, startMs: null }, { pid: NEW, startMs: null }]],
  );
});

test('R20: a relaunch whose record already holds the old daemon pid in browsers does not add it again', async () => {
  const f = fixture({ browsers: [DAEMON], status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW] });
  await run(f);
  assert.deepEqual([f.now()?.daemon?.pid, f.now()?.browsers], [NEW, [{ pid: DAEMON, startMs: null }]]);
});

test('R20: a relaunch whose write of the new daemon fails hands the old daemon pid to the stop, which watches it until it is no longer listed', async () => {
  let held = false;
  const f = fixture({
    status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW, DAEMON], stopEnds: [NEW],
    // The write after the probe of the new pid finds the record's lock held; the lock is gone when the stop's first call arrives.
    onProbe: () => writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held-by-the-test`),
    onCall: (entry) => {
      if (entry === `status ${ID} -> running ${NEW}` && existsSync(`${f.file}.lock`) && f.log.some((e) => e.entry === `probe ${NEW}`)) {
        held = true;
        unlinkSync(`${f.file}.lock`);
      }
    },
    beforeList: (n) => n === 3 && f.procs.delete(DAEMON),
  });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, held, f.atStop()?.daemon?.pid, f.after(`probe ${NEW}`), f.bytes()],
    ['internal', true, DAEMON, [`status ${ID} -> running ${NEW}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> not running`, 'list', 'list', `status ${ID} -> not running`], undefined],
  );
});

// --- attempt 2, point 3: every call of a relaunch and the tool call run in the resolved cache root, as startSession runs its calls ---

test('a cache root given through a link: every call of a relaunch and of the tool call runs in the resolved cache root', async (t) => {
  const f = fixture({ status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW] });
  const link = path.join(tmpDir('run-link-'), 'cache');
  try {
    symlinkSync(f.cacheRoot, link, process.platform === 'win32' ? 'junction' : 'dir');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EPERM') return t.skip('no privilege to create a link');
    throw err;
  }
  f.deps.cacheRoot = link;
  const real = realpathSync(link);
  await run(f);
  assert.deepEqual(
    [real === link, f.calls.map((c) => [c.args[1], c.options.cwd])],
    [false, [['status', real], ['start', real], ['status', real], ['evaluate_script', real], ['evaluate_script', real], [TOOL, real], ['status', real]]],
  );
});

test('acceptance 2: a launched daemon is accepted as startSession accepts one: a status after the launch that reports another version gives no probe and no tool call, the stop runs, class daemon-unreachable [R17]', async () => {
  const otherVersion: Answer = [`running ${NEW} version 1.13.0`, (r) => ({ stdout: statusText(NEW, ID, '1.13.0', measuredArgs(r)) })];
  const f = fixture({ status: [NOT_RUNNING, otherVersion, running(NEW)], procs: [NEW], stopEnds: [NEW] });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, r.detail, f.log.map((e) => e.entry), f.bytes()],
    ['daemon-unreachable', 'the daemon of the session reports another version than the one launched; the record is kept for a stop',
      [`status ${ID} -> not running`, `start ${ID} -> exits 0`, `status ${ID} -> running ${NEW} version 1.13.0`, ...stopOf(NEW)], undefined],
  );
});

test('acceptance 2: a launched daemon whose probe finds the patterns not enforced makes no tool call, class chrome-missing, and the stop runs [R17]', async () => {
  // The second probe call is blocked as offline too: the browser blocks everything, so it does not read the patterns.
  const f = fixture({ status: [NOT_RUNNING, running(NEW), running(NEW)], probes: [BLOCKED, out('offline too', { stdout: 'net::ERR_INTERNET_DISCONNECTED' })], procs: [NEW], stopEnds: [NEW] });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, f.after(`probe ${NEW}`), f.bytes()],
    ['chrome-missing', [`evaluate_script ${ID} -> offline`, 'list', `evaluate_script ${ID} -> offline too`, 'list', ...stopOf(NEW)], undefined],
  );
});

// --- 3: a valid call ---

test('acceptance 3: a valid call reaches the tool as its name, the arguments unchanged, --sessionId and the id, in the cache root with a bound of 150000 ms; the output is returned unchanged and the browsers found after the call are recorded [R17]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON, B1, B2], parents: { [B1]: DAEMON, [B2]: B1 } });
  const output = await run(f);
  assert.deepEqual(
    [output, f.log.map((e) => e.entry), f.calls.map((c) => [c.args, c.options.cwd, c.options.timeoutMs]), f.now()?.browsers, f.now()?.daemon?.pid],
    [OUTPUT, runOf(DAEMON), [[statusArgv(f), f.cacheRoot, 15_000], [toolArgv(f), f.cacheRoot, 150_000], [statusArgv(f), f.cacheRoot, 15_000]], [{ pid: B1, startMs: null }, { pid: B2, startMs: null }], DAEMON],
  );
});

test('acceptance 3: a browser the record holds already is not recorded twice [R17]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON), running(DAEMON), running(DAEMON)], procs: [DAEMON, B1], parents: { [B1]: DAEMON } });
  await run(f);
  const output = await run(f);
  assert.deepEqual([output, f.now()?.browsers], [OUTPUT, [{ pid: B1, startMs: null }]]);
});

// --- 4: a daemon before the call that is not the one of the record ---

test('acceptance 4: a status before the call that names a running daemon of the session under another pid: no tool call, the pid joins the identity, the stop runs, class daemon-unreachable [R18]', async () => {
  // The stop's own status says no daemon runs: only the identity names REPLACEMENT, which stays listed up to listing 2.
  const f = fixture({ status: [running(REPLACEMENT)], procs: [REPLACEMENT], beforeList: (n) => n === 3 && f.procs.delete(REPLACEMENT) });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, f.log.map((e) => e.entry), pidsIn(f.recordAt('list', 1)), f.bytes()],
    ['daemon-unreachable', [`status ${ID} -> running ${REPLACEMENT}`, `status ${ID} -> not running`, 'list', 'list', 'list', `status ${ID} -> not running`], [REPLACEMENT], undefined],
  );
});

test('acceptance 4: a status before the call that names the recorded pid with the launch arguments --viaCli only: no tool call, the stop runs, class daemon-unreachable [R18]', async () => {
  const f = fixture({ status: [viaCli(DAEMON), running(DAEMON)] });
  const r = await failure(run(f));
  assert.deepEqual([r.cls, f.log.map((e) => e.entry), f.bytes()], ['daemon-unreachable', [`status ${ID} -> viaCli ${DAEMON}`, ...stopOf(DAEMON)], undefined]);
});

test('acceptance 4: a record with no daemon and a status before the call that names a running daemon of the session: no tool call, class daemon-unreachable [R18]', async () => {
  const f = fixture({ daemon: null, status: [running(DAEMON), running(DAEMON)] });
  const r = await failure(run(f));
  assert.deepEqual([r.cls, f.log.map((e) => e.entry), f.bytes()], ['daemon-unreachable', [`status ${ID} -> running ${DAEMON}`, ...stopOf(DAEMON)], undefined]);
});

for (const [form, answer] of [
  ['exits 1 while it says no daemon runs', out('exits 1', { exitCode: 1, stdout: 'chrome-devtools-mcp daemon is not running.\n', stderr: MARKER })],
  ['exits 0 with a signal while it says no daemon runs', out('a signal', { signal: 'SIGTERM', stdout: 'chrome-devtools-mcp daemon is not running.\n' })],
  ['cannot be parsed', out('unparsed', { stdout: `chrome-devtools-mcp daemon is running.\npid=${DAEMON} socket=x\n` })],
] as const) {
  test(`acceptance 4: a status before the call that ${form} is a mismatch: no launch and no tool call, the stop runs, class daemon-unreachable [R18]`, async () => {
    const f = fixture({ status: [answer, running(DAEMON)] });
    const r = await failure(run(f));
    assert.deepEqual([r.cls, r.detail.includes(MARKER), f.log.map((e) => e.entry), f.bytes()], ['daemon-unreachable', false, [`status ${ID} -> ${answer[0]}`, ...stopOf(DAEMON)], undefined]);
  });
}

// --- 5 to 8: the read-back after the call ---

test('acceptance 5: a status after the call that reports --viaCli under another pid: that pid joins the identity and the record before the failure, both daemons are in the set of the stop, no tool output, class daemon-unreachable [R18]', async () => {
  const f = fixture({ status: [running(DAEMON), viaCli(REPLACEMENT), viaCli(REPLACEMENT)], procs: [DAEMON, REPLACEMENT], stopEnds: [DAEMON, REPLACEMENT] });
  const err = await rejection(run(f));
  assert.ok(err instanceof WebError);
  assert.deepEqual(
    [err.failureClass, err.message, f.log.map((e) => e.entry), f.recordAt(`status ${ID} -> viaCli ${REPLACEMENT}`, 1)?.daemon?.pid, pidsIn(f.recordAt(`status ${ID} -> viaCli ${REPLACEMENT}`, 1)), [...f.procs], f.bytes()],
    ['daemon-unreachable', 'the daemon of the session after the tool call is not running, or reports a socket or launch arguments other than the record, or a status that could not be read; the record is kept for a stop',
      [...runOf(DAEMON, 'exits 0', `viaCli ${REPLACEMENT}`), ...stopOf(REPLACEMENT, `viaCli ${REPLACEMENT}`)], DAEMON, [REPLACEMENT], [], undefined],
  );
});

test('acceptance 5: a status after the call that reports the settings of the record under another pid: class daemon-unreachable, both daemons are in the set of the stop [R18]', async () => {
  const f = fixture({ status: [running(DAEMON), running(REPLACEMENT), running(REPLACEMENT)], procs: [DAEMON, REPLACEMENT], stopEnds: [DAEMON, REPLACEMENT] });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, r.detail, pidsIn(f.atStop()), [...f.procs], f.bytes()],
    ['daemon-unreachable', 'the daemon of the session after the tool call reports another pid than the record; the record is kept for a stop', [REPLACEMENT], [], undefined],
  );
});

test('acceptance 6: a status after the call whose socket= value lacks the session id: no pid is learned from it, no tool output, the stop runs, class daemon-unreachable [R18]', async () => {
  const foreign: Answer = [`running ${OTHER} of another session`, (r) => ({ stdout: statusText(OTHER, OTHER_ID, '1.14.0', measuredArgs(r)) })];
  const f = fixture({ status: [running(DAEMON), foreign, running(DAEMON)], procs: [DAEMON, OTHER] });
  const r = await failure(run(f));
  // OTHER stays listed: had it joined the set, the stop could not confirm and the record would stay.
  assert.deepEqual(
    [r.cls, r.detail.includes(MARKER), f.log.map((e) => e.entry), pidsIn(f.atStop()), [...f.procs], f.bytes()],
    ['daemon-unreachable', false, [...runOf(DAEMON, 'exits 0', `running ${OTHER} of another session`), ...stopOf(DAEMON)], [], [OTHER], undefined],
  );
});

const NO_PID: Array<[string, Answer]> = [
  ['fails (exit 1) while it names a pid', [`exits 1 naming ${REPLACEMENT}`, (r) => ({ exitCode: 1, stdout: statusText(REPLACEMENT, ID, '1.14.0', measuredArgs(r)) })]],
  ['exits 0 with a signal while it names a pid', [`a signal naming ${REPLACEMENT}`, (r) => ({ signal: 'SIGTERM', stdout: statusText(REPLACEMENT, ID, '1.14.0', measuredArgs(r)) })]],
  ['cannot be parsed (no args= line)', [`unparsed naming ${REPLACEMENT}`, () => ({ stdout: `chrome-devtools-mcp daemon is running.\npid=${REPLACEMENT} socket=C:\\Temp\\chrome-devtools-mcp-${ID}-tester\\server.sock start-date=${DAEMON_DATE} version=1.14.0\n` })]],
];
for (const [form, answer] of NO_PID) {
  test(`acceptance 7: a status after the call that ${form}: no pid is taken from it, no tool output, the stop runs, class daemon-unreachable [R18]`, async () => {
    const f = fixture({ status: [running(DAEMON), answer, running(DAEMON)], procs: [DAEMON, REPLACEMENT] });
    const r = await failure(run(f));
    assert.deepEqual(
      [r.cls, r.detail.includes(MARKER), f.log.map((e) => e.entry), pidsIn(f.atStop()), [...f.procs], f.bytes()],
      ['daemon-unreachable', false, [...runOf(DAEMON, 'exits 0', answer[0]), ...stopOf(DAEMON)], [], [REPLACEMENT], undefined],
    );
  });
}

for (const [form, answer] of [
  ['exits 1', [`exits 1 naming ${DAEMON}`, (r) => ({ exitCode: 1, stdout: statusText(DAEMON, ID, '1.14.0', measuredArgs(r)) })]],
  ['exits 0 with a signal', [`a signal naming ${DAEMON}`, (r) => ({ signal: 'SIGTERM', stdout: statusText(DAEMON, ID, '1.14.0', measuredArgs(r)) })]],
] as Array<[string, Answer]>) {
  test(`acceptance 7: a status after the call that ${form} while its output names the daemon and settings of the record: no tool output, the stop runs, class daemon-unreachable [R18]`, async () => {
    const f = fixture({ status: [running(DAEMON), answer, running(DAEMON)] });
    const r = await failure(run(f));
    assert.deepEqual([r.cls, r.detail.includes(MARKER), f.log.map((e) => e.entry), f.bytes()], ['daemon-unreachable', false, [...runOf(DAEMON, 'exits 0', answer[0]), ...stopOf(DAEMON)], undefined]);
  });
}

test('acceptance 7: a status after the call that fails, and every status of the stop fails too: class daemon-unreachable, no tool output, the record stays [R18]', async () => {
  const f = fixture({ status: Array.from({ length: 6 }, (_v, i) => (i === 0 ? running(DAEMON) : FAILS)), stopEnds: [DAEMON] });
  const r = await failure(run(f));
  const stays = f.now();
  assert.deepEqual(
    [r.cls, r.detail.includes(MARKER), r.detail.includes('unsure: status'), stays?.sessionId, stays?.daemon?.pid, f.log.slice(0, 6).map((e) => e.entry)],
    ['daemon-unreachable', false, true, ID, DAEMON, [...runOf(DAEMON, 'exits 0', 'exits 1'), `status ${ID} -> exits 1`, 'list']],
  );
});

test('acceptance 8: after the call the reported pid and the descendants of the recorded and of the reported daemon are in the record before the check fails, so the stop finds every one of them [R18]', async () => {
  const f = fixture({
    status: [running(DAEMON), viaCli(REPLACEMENT), viaCli(REPLACEMENT)], procs: [DAEMON, B1, REPLACEMENT, B2], parents: { [B1]: DAEMON, [B2]: REPLACEMENT },
    stopEnds: [DAEMON, B1, REPLACEMENT, B2],
  });
  const r = await failure(run(f));
  // The record as the stop's first call found it: the stop writes nothing before that call, so runTool wrote these pids.
  assert.deepEqual(
    [r.cls, f.log.map((e) => e.entry), pidsIn(f.recordAt(`status ${ID} -> viaCli ${REPLACEMENT}`, 1)), [...f.procs], f.bytes()],
    ['daemon-unreachable', [...runOf(DAEMON, 'exits 0', `viaCli ${REPLACEMENT}`), ...stopOf(REPLACEMENT, `viaCli ${REPLACEMENT}`)], [REPLACEMENT, B1, B2], [], undefined],
  );
});

const LISTING_FAILED = 'the process listing after the tool call failed or could not be read; the record is kept for a stop';

test('acceptance 8: a listing after the call that fails while status reports a replacement: the replacement is still in the record, and the failed listing ends the run with class daemon-unreachable [R18]', async () => {
  const f = fixture({ status: [running(DAEMON), viaCli(REPLACEMENT), viaCli(REPLACEMENT)], procs: [DAEMON, REPLACEMENT], stopEnds: [DAEMON, REPLACEMENT], listFails: (n) => n === 1 });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, r.detail, f.log.map((e) => e.entry), pidsIn(f.recordAt(`status ${ID} -> viaCli ${REPLACEMENT}`, 1)), [...f.procs], f.bytes()],
    ['daemon-unreachable', LISTING_FAILED, [...runOf(DAEMON, 'exits 0', `viaCli ${REPLACEMENT}`), ...stopOf(REPLACEMENT, `viaCli ${REPLACEMENT}`)], [REPLACEMENT], [], undefined],
  );
});

for (const [form, fails] of [['answers text', 'text'], ['throws', 'throw']] as const) {
  test(`a listing after a tool call that succeeded ${form}: no tool output, the stop runs, class daemon-unreachable with a fixed detail [R18]`, async () => {
    const f = fixture({ status: [running(DAEMON), running(DAEMON), running(DAEMON)], listFails: (n) => (n === 1 ? fails : false) });
    const r = await failure(run(f));
    assert.deepEqual([r.cls, r.detail, f.log.map((e) => e.entry), f.bytes()], ['daemon-unreachable', LISTING_FAILED, [...runOf(DAEMON), ...stopOf(DAEMON)], undefined]);
  });
}

test('a listing during a relaunch that fails: no tool call, the stop runs, class daemon-unreachable [R17]', async () => {
  const f = fixture({ status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW], stopEnds: [NEW], listFails: (n) => n === 1 });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, r.detail, f.after(`probe ${NEW}`), f.bytes()],
    ['daemon-unreachable', 'the process listing after a probe call failed or could not be read; the record is kept for a stop', [`evaluate_script ${ID} -> offline`, 'list', ...stopOf(NEW)], undefined],
  );
});

test('a listing after the call that succeeds without a row of the daemon is a listing that was read: the browsers whose parent is the daemon pid are recorded, and the status read-back decides [R18]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [B1], parents: { [B1]: DAEMON } });
  const output = await run(f);
  assert.deepEqual([output, f.log.map((e) => e.entry), f.now()?.browsers], [OUTPUT, runOf(DAEMON), [{ pid: B1, startMs: null }]]);
});

test('acceptance 8: a tool call that fails after browsers were found: they are in the record before the failure is decided, and the stop ends them [R18]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON), running(DAEMON)], tool: [out('exits 2', { exitCode: 2, stdout: MARKER })], procs: [DAEMON, B1], parents: { [B1]: DAEMON }, stopEnds: [DAEMON, B1] });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, pidsIn(f.recordAt(`status ${ID} -> running ${DAEMON}`, 2)), f.log.map((e) => e.entry), [...f.procs], f.bytes()],
    ['tool-failed', [B1], [...runOf(DAEMON, 'exits 2'), ...stopOf(DAEMON)], [], undefined],
  );
});

// --- 9, 10: the session lock ---

test('acceptance 9: two concurrent runTool calls of one session: the runner calls of the second start after those of the first end [R19]', { timeout: 20_000 }, async () => {
  let second: Promise<unknown> | undefined;
  const f = fixture({ status: Array.from({ length: 4 }, () => running(DAEMON)), onCall: (entry) => {
    if (entry.startsWith(`${TOOL} `) && second === undefined) second = run(f).then((o) => f.log.push({ entry: `second settled ${o === OUTPUT}`, record: undefined }));
  } });
  await run(f).then((o) => f.log.push({ entry: `first settled ${o === OUTPUT}`, record: undefined }));
  await second;
  assert.deepEqual([second !== undefined, f.log.map((e) => e.entry)], [true, [...runOf(DAEMON), 'first settled true', ...runOf(DAEMON), 'second settled true']]);
});

test('acceptance 10: a runTool that takes the lock first completes before a stopSession of the session starts [R19]', { timeout: 20_000 }, async () => {
  let stop: Promise<unknown> | undefined;
  const f = fixture({ status: [running(DAEMON), running(DAEMON), running(DAEMON)], onCall: (entry) => {
    if (entry.startsWith(`${TOOL} `) && stop === undefined) stop = stopSession(f.deps, ID);
  } });
  await run(f).then((o) => f.log.push({ entry: `run settled ${o === OUTPUT}`, record: undefined }));
  await stop;
  assert.deepEqual([stop !== undefined, f.log.map((e) => e.entry), f.bytes()], [true, [...runOf(DAEMON), 'run settled true', ...stopOf(DAEMON)], undefined]);
});

test('acceptance 10: a stopSession that takes the lock first and removes the record: the runTool started during it ends with class refused and makes no call [R19]', { timeout: 20_000 }, async () => {
  let pending: Promise<{ cls: string; detail: string }> | undefined;
  const f = fixture({ status: [running(DAEMON)], onCall: (entry) => {
    if (entry.startsWith('status ') && pending === undefined) {
      pending = failure(run(f)).then((r) => (f.log.push({ entry: `run settled ${r.cls}`, record: undefined }), r));
    }
  } });
  await stopSession(f.deps, ID);
  const r = await pending;
  assert.deepEqual([r?.cls, f.log.map((e) => e.entry)], ['refused', [...stopOf(DAEMON), 'run settled refused']]);
});

// --- 11 to 15: failures of the call and the cleanup ---

for (const [form, reply] of [
  ['exits with code 2', { exitCode: 2, stdout: MARKER, stderr: MARKER }],
  ['ends by a signal', { exitCode: null, signal: 'SIGKILL', stdout: MARKER }],
  ['exits 0 with a signal', { signal: 'SIGTERM', stdout: MARKER }],
] as const) {
  test(`acceptance 11: a tool call that ${form} ends with class tool-failed, no tool output, and the session is cleaned up [R19]`, async () => {
    const f = fixture({ status: [running(DAEMON), running(DAEMON), running(DAEMON)], tool: [out(form, reply)] });
    const r = await failure(run(f));
    assert.deepEqual([r.cls, r.detail.includes(MARKER), f.log.map((e) => e.entry), [...f.procs], f.bytes()], ['tool-failed', false, [...runOf(DAEMON, form), ...stopOf(DAEMON)], [], undefined]);
  });
}

test('acceptance 11: a tool call that passes its bound ends with class timeout, no tool output, and the session is cleaned up [R19]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], tool: [out('past its bound', { exitCode: null, timedOut: true, stdout: MARKER })] });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, r.detail, f.log.map((e) => e.entry), [...f.procs], f.bytes()],
    ['timeout', 'the bin passed its bound of 150000 ms', [`status ${ID} -> running ${DAEMON}`, `${TOOL} ${ID} -> past its bound`, ...stopOf(DAEMON)], [], undefined],
  );
});

test('acceptance 12: a tool call that passes its bound while the tool started a replacement: the replacement and its descendants are in the set of the stop [R19]', async () => {
  const f = fixture({
    status: [running(DAEMON), running(REPLACEMENT)], tool: [out('past its bound', { exitCode: null, timedOut: true })],
    procs: [DAEMON, REPLACEMENT, B1], parents: { [B1]: REPLACEMENT }, stopEnds: [DAEMON, REPLACEMENT, B1],
  });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, f.log.map((e) => e.entry), f.atStop()?.daemon?.pid, pidsIn(f.atStop()), [...f.procs], f.bytes()],
    ['timeout', [`status ${ID} -> running ${DAEMON}`, `${TOOL} ${ID} -> past its bound`, ...stopOf(REPLACEMENT)], DAEMON, [REPLACEMENT, B1], [], undefined],
  );
});

test('acceptance 13: a pid that stays listed after the stop: the failure keeps its class, its detail names the group still listed, the record stays [R19]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON), running(DAEMON), running(DAEMON)], tool: [out('exits 2', { exitCode: 2, stdout: MARKER })], stopEnds: [] });
  const err = await rejection(run(f));
  assert.ok(err instanceof WebError);
  assert.deepEqual(
    [err.failureClass, err.message, err.cause instanceof WebError && err.cause.failureClass, f.now()?.daemon?.pid],
    ['tool-failed', `the tool call exited 2; the stop after it ended daemon-unreachable: the stop could not confirm that the session ended; the record is kept; still listed (1): ${DAEMON}`, 'tool-failed', DAEMON],
  );
});

test('acceptance 13: a status that cannot be read in the stop and listings that fail: the failure keeps its class, its detail names the pids not confirmed, the record stays [R19]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON), FAILS, FAILS, FAILS], tool: [out('exits 2', { exitCode: 2, stdout: MARKER })], listFails: (n) => n >= 2 });
  const err = await rejection(run(f));
  assert.ok(err instanceof WebError);
  assert.deepEqual(
    [err.failureClass, err.message, f.now()?.daemon?.pid, f.log.map((e) => e.entry)],
    ['tool-failed', `the tool call exited 2; the stop after it ended daemon-unreachable: the stop could not confirm that the session ended; the record is kept; unsure: status, listing; joined after the last listing, not confirmed (1): ${DAEMON}`,
      DAEMON, [...runOf(DAEMON, 'exits 2'), `status ${ID} -> exits 1`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> exits 1`, ...lists(150)]],
  );
});

test('acceptance 14: an interrupt during the tool call: the call ends, what the launch before it learned is watched, no further call or record write starts, the session is cleaned up [R19]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let delivered = false;
  const f = fixture({
    status: [NOT_RUNNING, running(NEW), running(NEW)], procs: [NEW, B1], parents: { [B1]: NEW }, stopEnds: [NEW, B1],
    onCall: async (entry) => {
      if (!entry.startsWith(`${TOOL} `)) return;
      delivered = deliver !== undefined;
      deliver?.(interrupt);
      await ticks(5);
      f.log.push({ entry: 'the tool call returns', record: f.bytes() });
    },
  });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(run(f));
  const before = f.log.find((e) => e.entry.startsWith(`${TOOL} `))?.record;
  assert.deepEqual(
    [err === interrupt, delivered, f.after('the tool call returns'), before !== undefined && JSON.stringify(f.recordAt(`status ${ID} -> running ${NEW}`, 1)) === JSON.stringify(JSON.parse(before)), f.atStop()?.daemon?.pid, pidsIn(f.atStop()), [...f.procs], f.bytes()],
    // Attempt 2: the relaunch moved the old daemon into `browsers` before the probe listings, so it comes first (R20).
    [true, true, stopOf(NEW), true, NEW, [DAEMON, B1], [], undefined],
  );
});

test('acceptance 15: a record write after the call that fails once: the pids learned are in the identity, class internal, no tool output, the session is cleaned up [R19]', async () => {
  let held = false;
  const f = fixture({
    status: [running(DAEMON), running(DAEMON), running(DAEMON)], procs: [DAEMON, B1], parents: { [B1]: DAEMON }, stopEnds: [DAEMON, B1],
    beforeList: (n) => {
      // The write after the post-call listing finds the record's lock held; from the stop's listing on, B1 is no child of the daemon.
      if (n === 1) writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held-by-the-test`);
      if (n === 2) f.parents[B1] = 1;
    },
    onCall: (entry) => {
      if (entry === `status ${ID} -> running ${DAEMON}` && existsSync(`${f.file}.lock`) && f.log.filter((e) => e.entry === 'list').length === 1) {
        held = true;
        unlinkSync(`${f.file}.lock`);
      }
    },
  });
  const r = await failure(run(f));
  assert.deepEqual(
    [r.cls, r.detail.includes(MARKER), held, pidsIn(f.recordAt(`status ${ID} -> running ${DAEMON}`, 2)), pidsIn(f.atStop()), f.log.map((e) => e.entry), [...f.procs], f.bytes()],
    ['internal', false, true, [], [B1], [...runOf(DAEMON), ...stopOf(DAEMON)], [], undefined],
  );
});

// --- attempt 3, R3 decision 1 finding F1: two things that fail after the call; the earlier fact of the decision order decides ---
// The order as built: the tool receipt (exit code, then signal), then the steps in the order Design 4 runs them (status: a
// call that threw keeps its class, an exit code or a signal is daemon-unreachable; the listing; the record write, internal),
// then verifyLaunch (an unreadable status, a status that is not running, other socket or arguments), then the pid.

type Fails = 'exit' | 'signal' | 'exit0signal' | 'status-bound' | 'status-exit' | 'unparsed' | 'mismatch' | 'listing' | 'write';
const TOOL_FAILS: Partial<Record<Fails, Answer>> = {
  exit: out('exits 2', { exitCode: 2, stdout: MARKER, stderr: MARKER }),
  signal: out('ends by a signal', { exitCode: null, signal: 'SIGKILL', stdout: MARKER }),
  exit0signal: out('exits 0 with a signal', { signal: 'SIGTERM', stdout: MARKER }),
};
const STATUS_FAILS: Partial<Record<Fails, Answer>> = {
  'status-bound': out('past its bound', { exitCode: null, timedOut: true, stdout: MARKER }),
  'status-exit': [`exits 1 naming ${REPLACEMENT}`, (r) => ({ exitCode: 1, stdout: statusText(REPLACEMENT, ID, '1.14.0', measuredArgs(r)) })],
  unparsed: NO_PID[2]![1],
  mismatch: viaCli(REPLACEMENT),
};

/**
 * A run whose call is followed by the failures `fails` (at most one of the tool, one of status, the listing, the write). The
 * daemon has a browser B1; the listing after the call learns it unless the listing fails. Returns the error, the fixture and
 * whether the record write was held off.
 */
async function failsAfterCall(fails: Fails[]) {
  const tool = fails.map((k) => TOOL_FAILS[k]).find((a) => a !== undefined);
  const status = fails.map((k) => STATUS_FAILS[k]).find((a) => a !== undefined);
  const mismatch = fails.includes('mismatch');
  let held = false;
  const f = fixture({
    status: [running(DAEMON), status ?? running(DAEMON), mismatch ? viaCli(REPLACEMENT) : running(DAEMON)],
    tool: tool ? [tool] : undefined,
    procs: mismatch ? [DAEMON, B1, REPLACEMENT] : [DAEMON, B1], parents: { [B1]: DAEMON }, stopEnds: [DAEMON, B1, REPLACEMENT],
    listFails: (n) => n === 1 && fails.includes('listing'),
    beforeList: (n) => {
      if (n === 1 && fails.includes('write')) writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held-by-the-test`);
    },
    onCall: (entry) => {
      if (entry.startsWith('status ') && existsSync(`${f.file}.lock`) && f.log.some((e) => e.entry === 'list')) {
        held = true;
        unlinkSync(`${f.file}.lock`);
      }
    },
  });
  const err = await rejection(run(f));
  assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
  // What the steps after the call could learn: the pid a readable status of the session reports (REPLACEMENT for the
  // mismatch; DAEMON is the record's daemon), then B1 when the listing was read. The record holds them at the stop's first
  // call unless the write failed; the stop's set holds them in every case, so they are in the record at its stop call.
  const learned = [...(mismatch ? [REPLACEMENT] : []), ...(fails.includes('listing') ? [] : [B1])];
  const stopFirst = mismatch ? `viaCli ${REPLACEMENT}` : `running ${DAEMON}`;
  const atStopStart = f.log.filter((e) => e.entry.startsWith('status '))[2]?.record;
  return {
    seen: [err.failureClass, err.message, err.message.includes(MARKER), held, f.log.map((e) => e.entry),
      atStopStart === undefined ? undefined : pidsIn(JSON.parse(atStopStart) as DevtoolsSession), pidsIn(f.atStop()), [...f.procs], f.bytes()],
    want: (cls: string, detail: string | undefined) => [cls, detail ?? err.message, false, fails.includes('write'),
      [`status ${ID} -> running ${DAEMON}`, `${TOOL} ${ID} -> ${tool?.[0] ?? 'exits 0'}`, `status ${ID} -> ${status?.[0] ?? `running ${DAEMON}`}`, 'list', ...stopOf(mismatch ? REPLACEMENT : DAEMON, stopFirst)],
      fails.includes('write') ? [] : learned, mismatch ? [REPLACEMENT, B1] : [B1], [], undefined],
  };
}

const TOOL_DETAIL: Partial<Record<Fails, string>> = {
  exit: 'the tool call exited 2', signal: 'the tool call exited with no code on signal SIGKILL', exit0signal: 'the tool call exited 0 on signal SIGTERM',
};
for (const toolFails of ['exit', 'signal', 'exit0signal'] as const) {
  for (const other of ['status-bound', 'status-exit', 'unparsed', 'mismatch', 'listing', 'write'] as const) {
    test(`F1: a tool call that ${TOOL_FAILS[toolFails]![0]} and then ${other}: class tool-failed, no tool output, the learned pids reach the stop [R19]`, async () => {
      const r = await failsAfterCall([toolFails, other]);
      assert.deepEqual(r.seen, r.want('tool-failed', TOOL_DETAIL[toolFails]));
    });
  }
}

const STATUS_EXIT_DETAIL = 'the daemon of the session gave a status call after the tool call that exited 1; the record is kept for a stop';
const PAIRS: Array<[Fails, Fails, string, string | undefined]> = [
  ['status-bound', 'listing', 'timeout', 'the bin passed its bound of 15000 ms'],
  ['status-exit', 'listing', 'daemon-unreachable', STATUS_EXIT_DETAIL],
  ['status-bound', 'write', 'timeout', 'the bin passed its bound of 15000 ms'],
  ['status-exit', 'write', 'daemon-unreachable', STATUS_EXIT_DETAIL],
  ['unparsed', 'listing', 'daemon-unreachable', LISTING_FAILED],
  ['unparsed', 'write', 'internal', undefined],
  ['mismatch', 'listing', 'daemon-unreachable', LISTING_FAILED],
  ['mismatch', 'write', 'internal', undefined],
  ['listing', 'write', 'daemon-unreachable', LISTING_FAILED],
];
for (const [first, second, cls, detail] of PAIRS) {
  test(`F1: after a tool call that succeeded, ${first} and ${second}: class ${cls}, no tool output, the learned pids reach the stop [R18]`, async () => {
    const r = await failsAfterCall([first, second]);
    assert.deepEqual(r.seen, r.want(cls, detail));
  });
}

test('F1: a status after the call that passes its bound does not skip the listing or the write: class timeout, B1 is in the record at the stop [R18]', async () => {
  const r = await failsAfterCall(['status-bound']);
  assert.deepEqual(r.seen, r.want('timeout', 'the bin passed its bound of 15000 ms'));
});

// --- attempt 4, R3 decision 2 (F1 again): two things that fail after a probe call, on the relaunch and on the start path ---
// The order as built (T1-WEB-DEVTOOLS-ALLOW-URL acceptance 9 and Design 4 of this card): the receipt of the probe call (exit
// code, then signal: tool-failed), then a listing that failed (daemon-unreachable), then a write that failed (internal), then
// the output read against what the call must prove (chrome-missing).

type ProbeFails = 'exit' | 'signal' | 'killed' | 'listing' | 'write' | 'proof';
const PROBE_RECEIPT: Partial<Record<ProbeFails, Status>> = { exit: { exitCode: 2 }, signal: { signal: 'SIGTERM' }, killed: { exitCode: null, signal: 'SIGKILL' } };
const PROBE_DETAIL: Partial<Record<ProbeFails, string>> = {
  exit: 'a probe call exited 2', signal: 'a probe call exited 0 on signal SIGTERM', killed: 'a probe call exited with no code on signal SIGKILL',
};
const PROBE_LISTING = 'the process listing after a probe call failed or could not be read; the record is kept for a stop';
const CHROME_149 = 'the browser does not enforce the allowed URL patterns; Chrome 149 or newer is needed';
const OFFLINE = 'net::ERR_INTERNET_DISCONNECTED';

/**
 * A relaunch (runTool) or a start (startSession) whose probe call `call` is followed by `fails`. The new daemon NEW has a
 * browser B1. Returns what was seen and what the order of the decision expects.
 */
async function probeFails(path_: 'relaunch' | 'start', call: 1 | 2, fails: ProbeFails[]) {
  const receipt = fails.map((k) => PROBE_RECEIPT[k]).find((r) => r !== undefined) ?? {};
  // What call 1 must show is a blocked request, and call 2 one that was not blocked; 'proof' gives the other answer.
  const proves = call === 1 ? `failed: TypeError: Failed to fetch ${MARKER}\n${OFFLINE}\n` : `failed: TypeError: Failed to fetch ${MARKER}\nnet::ERR_CONNECTION_REFUSED\n`;
  const disproves = call === 1 ? `fetched ${MARKER}\n` : `failed ${MARKER}\n${OFFLINE}\n`;
  const label = fails.join(' and ');
  const answer = out(label, { stdout: fails.includes('proof') ? disproves : proves, ...receipt });
  let held = false;
  const f = fixture({
    noRecord: path_ === 'start',
    status: path_ === 'relaunch' ? [NOT_RUNNING, running(NEW), running(NEW)] : [running(NEW), running(NEW)],
    probes: call === 1 ? [answer, REFUSED] : [BLOCKED, answer],
    procs: [NEW, B1], parents: { [B1]: NEW }, stopEnds: [NEW, B1],
    listFails: (n) => n === call && fails.includes('listing'),
    beforeList: (n) => {
      if (n === call && fails.includes('write')) writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held-by-the-test`);
    },
    onCall: (entry) => {
      if (entry.startsWith('status ') && existsSync(`${f.file}.lock`) && f.log.some((e) => e.entry === 'list')) {
        held = true;
        unlinkSync(`${f.file}.lock`);
      }
    },
  });
  const promise = path_ === 'relaunch' ? run(f) : startSession(f.deps, {
    selection: { package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'cached', checkedAt: '2026-11-30T08:00:00.000Z' }, binFile: f.binFile,
    workspace: f.record.workspace, allowedUrlPatterns: [], userName: 'tester', uid: -1, newSessionId: () => ID,
  });
  const err = await rejection(promise);
  assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
  const first = fails.find((k) => PROBE_RECEIPT[k]);
  const [cls, detail] = first ? ['tool-failed', PROBE_DETAIL[first]] : fails.includes('listing') ? ['daemon-unreachable', PROBE_LISTING] : fails.includes('write') ? ['internal', undefined] : ['chrome-missing', CHROME_149];
  const before = path_ === 'relaunch' ? [`status ${ID} -> not running`, `start ${ID} -> exits 0`] : [`start ${ID} -> exits 0`];
  return {
    seen: [err.failureClass, err.message, err.message.includes(MARKER), held, f.log.map((e) => e.entry), f.atStop()?.daemon?.pid, pidsIn(f.atStop()), [...f.procs], f.bytes()],
    // The stop's set at its stop call: B1 (learned by the listing, or found by the stop's own walk when the listing failed),
    // after the old daemon of a relaunch, which the write of NEW moved into browsers.
    want: [cls, detail ?? err.message, false, fails.includes('write'),
      [...before, `status ${ID} -> running ${NEW}`, `probe ${NEW}`, ...(call === 2 ? [`evaluate_script ${ID} -> offline`, 'list'] : []), `evaluate_script ${ID} -> ${label}`, 'list', ...stopOf(NEW)],
      NEW, path_ === 'relaunch' ? [DAEMON, B1] : [B1], [], undefined],
  };
}

const PROBE_PAIRS: ProbeFails[][] = [
  ['exit', 'listing'], ['killed', 'listing'], ['signal', 'listing'], ['exit', 'write'], ['signal', 'write'], ['exit', 'proof'], ['signal', 'proof'],
  ['killed'], ['listing', 'write'], ['listing', 'proof'], ['write', 'proof'],
];
for (const path_ of ['relaunch', 'start'] as const) {
  for (const call of [1, 2] as const) {
    for (const fails of PROBE_PAIRS) {
      test(`F1 round 2: on the ${path_} path, probe call ${call} with ${fails.join(' and ')}: the earlier fact of the probe decision decides, no tool text, the stop watches NEW and B1 [R17]`, async () => {
        const r = await probeFails(path_, call, fails);
        assert.deepEqual(r.seen, r.want);
      });
    }
  }
}
