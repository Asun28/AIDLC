// Card T1-WEB-DEVTOOLS-STOP (amended 2026-11-30, "Never signal, report leftovers"): stopSession runs the stop of the
// tool, watches the process listing, sends no signal to a pid it watches, and keeps the record while a pid of the
// session is listed or the stop is unsure (R20, R31).
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import type { ExecReceipt, Runner } from '../../src/probes/exec.ts';
import type { ProcessRow } from '../../src/probes/processes.ts';
import { failureLine, WebError } from '../../src/delivery/web.ts';
import { verifyLaunch } from '../../src/delivery/web-devtools-checks.ts';
import { ownsSocket, sessionRecordPath, stopLocked, stopSession, type DevtoolsSession, type StopDeps } from '../../src/delivery/web-devtools.ts';
import { tmpDir } from './helpers.ts';

// Every signal any test of this file would send is recorded here instead of sent. Signal 0 sends no signal (the store's
// liveness check of a lock owner, src/state/store.ts `processAlive`), so it goes to the real function.
const realKill = process.kill;
const signalled: Array<{ pid: number; signal: unknown }> = [];
process.kill = ((pid: number, signal?: string | number) => {
  if (signal === 0) return realKill.call(process, pid, 0);
  signalled.push({ pid, signal });
  return true;
}) as typeof process.kill;
after(() => {
  process.kill = realKill;
});

const ID = '3b2a1c0d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const OTHER_ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const NOW = Date.parse('2026-11-30T10:00:00.000Z');
/** Made-up pids, none of them the test process. */
const BASE = process.pid >= 700_000 && process.pid < 900_000 ? 300_000 : 700_000;
const [DAEMON, BROWSER, RENDERER, REPLACEMENT, CHILD, GRANDCHILD] = [BASE + 1, BASE + 2, BASE + 3, BASE + 4, BASE + 5, BASE + 6];
const DAEMON_DATE = '2026-11-30T09:00:01.000Z';
const DAEMON_START = Date.parse(DAEMON_DATE);
const WS = '/work/tree';
const CAP = `/cache/captures/${ID}`;
const PATTERNS = ['*://localhost:*/*', '*://127.0.0.1:*/*'];
/** Made-up text of the tool or the record: no error may hold it. */
const MARKER = 'zq7x-canary';
/** A wait that polls more often than this throws, so a wait that never ends fails the test instead of hanging it. */
const MAX_POLLS = 400;

interface Proc { ppid: number; startMs: number | null }
type Status = Partial<ExecReceipt>;
interface Setup {
  /** Fields over the default record; null writes no record. */
  record?: Partial<DevtoolsSession> | null;
  procs?: Array<[number, Proc]>;
  /** The receipt of `status` call n (from 1); not running when not given. */
  status?: (n: number) => Status;
  /** Monotonic milliseconds `status` call n takes. */
  statusMs?: (n: number) => number;
  stop?: Status;
  /** The pids the tool's `stop` ends. */
  stopEnds?: number[];
  /** Changes the listing of call n (from 1), after the table is read. */
  listing?: (n: number, rows: ProcessRow[]) => ProcessRow[] | string;
  /** Monotonic milliseconds listing n takes. */
  listMs?: (n: number) => number;
  /** Runs before listing n reads the table. */
  beforeList?: (n: number) => void;
  /** Milliseconds the wall clock is moved at listing n. */
  wallStep?: (n: number) => number;
  /** No injected listing: the default listing runs `ps` through the runner on linux. */
  defaultListing?: boolean;
  /** Real milliseconds each runner call takes. */
  callMs?: number;
  /** Runs when the runner receives `status` call n. */
  onStatus?: (n: number) => void;
  /** `status` call n rejects (the runner throws). */
  statusThrows?: (n: number) => boolean;
  /** The tool's `stop` call rejects (the runner throws). */
  stopThrows?: boolean;
  /** Listing n rejects. */
  listThrows?: (n: number) => boolean;
  /** Delay n rejects. */
  sleepThrows?: (n: number) => boolean;
}

const measured = ['--viaCli', '--headless', '--isolated', ...PATTERNS.map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics', `--filesystem-root=${WS}`, `--filesystem-root=${CAP}`];
const SOCKET = `C:\\Temp\\chrome-devtools-mcp-${ID}-tester\\server.sock`;
/** The `status` output of a running daemon, as measured on 1.14.0. */
const running = (pid: number, socket = SOCKET): Status => ({
  stdout: `chrome-devtools-mcp daemon is running.\npid=${pid} socket=${socket} start-date=${DAEMON_DATE} version=1.14.0\nargs=${JSON.stringify(measured)}\n`,
});
const NOT_RUNNING: Status = { stdout: 'chrome-devtools-mcp daemon is not running.\n' };
const FAILS: Status = { exitCode: 1, stdout: `chrome-devtools-mcp daemon is not running.\n${MARKER}\n`, stderr: MARKER };
const UNPARSABLE: Status = { stdout: `${MARKER}\n` };
const FOREIGN: Status = running(REPLACEMENT, `C:\\Temp\\chrome-devtools-mcp-${OTHER_ID}-tester\\server.sock`);
/** `status` that names `pid` up to and including call `upTo`, then says no daemon runs. */
const runningUntil = (pid: number, upTo: number) => (n: number): Status => (n <= upTo ? running(pid) : NOT_RUNNING);

function receipt(command: string, args: string[], partial: Status): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

/** An elapsed time as `ps -o etime=` prints it: [[hh:]mm:ss]. */
function etime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}

function fixture(setup: Setup = {}) {
  let wall = NOW;
  let mono = 1000;
  const stateRoot = tmpDir('stop-state-');
  const cacheRoot = tmpDir('stop-cache-');
  const binFile = path.join(cacheRoot, 'chrome-devtools.js');
  const procs = new Map<number, Proc>(setup.procs ?? []);
  const file = sessionRecordPath(stateRoot, ID);
  /** Every event in order: `status`, `stop`, `list`, `other:<command>`; with the record's bytes at each. */
  const events: Array<{ kind: string; record: string | undefined }> = [];
  const commands: string[] = [];
  const bounds: Array<{ verb: string; timeoutMs: number | undefined }> = [];
  const sleeps: number[] = [];
  /** The monotonic time at which each listing, each `status` and the tool's `stop` returned. */
  const done = { list: [] as number[], status: [] as number[], stop: [] as number[] };
  const counts = { npm: 0, status: 0, listings: 0, active: 0, maxActive: 0, clockReads: 0 };
  const bytes = () => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
  const runner: Runner = async (command, args, options = {}) => {
    counts.active++;
    counts.maxActive = Math.max(counts.maxActive, counts.active);
    try {
      if (setup.callMs) await delay(setup.callMs);
      if (command === 'ps') {
        commands.push('ps');
        events.push({ kind: 'list', record: bytes() });
        return receipt(command, args, { stdout: [...procs].map(([pid, p]) => `${pid} ${p.ppid} ${etime(wall - (p.startMs ?? wall))} 00:00:01 ${MARKER}`).join('\n') });
      }
      if (command !== process.execPath) {
        counts.npm++;
        commands.push(`other:${command}`);
        return receipt(command, args, { exitCode: 1, stderr: 'the registry is unreachable' });
      }
      const verb = args[1]!;
      commands.push(verb);
      bounds.push({ verb, timeoutMs: options.timeoutMs });
      events.push({ kind: verb, record: bytes() });
      if (verb === 'stop') {
        for (const pid of setup.stopEnds ?? []) procs.delete(pid);
        done.stop.push(mono);
        if (setup.stopThrows) throw Object.assign(new Error('spawn failed'), { code: 'EMFILE' });
        return receipt(command, args, setup.stop ?? {});
      }
      const n = ++counts.status;
      setup.onStatus?.(n);
      mono += setup.statusMs?.(n) ?? 0;
      done.status.push(mono);
      if (setup.statusThrows?.(n)) throw Object.assign(new Error('spawn failed'), { code: 'EMFILE' });
      return receipt(command, args, (setup.status ?? (() => NOT_RUNNING))(n));
    } finally {
      counts.active--;
    }
  };
  const deps: StopDeps = {
    runner,
    now: () => wall,
    monotonic: () => {
      if (++counts.clockReads > 20_000) throw new Error('the fixture stopped a loop that did not end');
      return mono;
    },
    probe: async () => ({ alive: true, startMs: NOW }),
    cacheRoot,
    stateRoot,
    env: { PATH: 'x' },
    platform: 'linux',
    limits: { lockPollMs: 5 },
    listProcesses: async () => {
      const n = ++counts.listings;
      setup.beforeList?.(n);
      wall += setup.wallStep?.(n) ?? 0;
      mono += setup.listMs?.(n) ?? 0;
      events.push({ kind: 'list', record: bytes() });
      done.list.push(mono);
      if (setup.listThrows?.(n)) throw new Error('the listing rejected');
      const rows = [...procs].map(([pid, p]): ProcessRow => ({ pid, ppid: p.ppid, startMs: p.startMs, cpuMs: 0, command: MARKER }));
      return setup.listing ? setup.listing(n, rows) : rows;
    },
    sleep: async (ms) => {
      sleeps.push(ms);
      if (sleeps.length > MAX_POLLS) throw new Error('the fixture stopped a wait that did not end');
      if (setup.sleepThrows?.(sleeps.length)) throw new Error('the delay rejected');
      mono += ms;
      wall += ms;
    },
  };
  if (setup.defaultListing) delete deps.listProcesses;
  const record: DevtoolsSession = {
    sessionId: ID, package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'cached', checkedAt: null, binFile, workspace: WS, captureDir: CAP,
    allowedUrlPatterns: PATTERNS, userName: 'tester', uid: -1, startedAt: '2026-11-30T09:00:00.000Z',
    daemon: { pid: DAEMON, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [], ...(setup.record ?? {}),
  };
  if (setup.record !== null) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(record));
  }
  const held = (): number[] => (bytes() === undefined ? [] : (JSON.parse(bytes()!) as DevtoolsSession).browsers.map((b) => b.pid));
  const verbs = () => commands.filter((c) => c === 'status' || c === 'stop');
  /** The end of the watch: 15000 ms after the tool's `stop` returned. */
  const bound = () => done.stop[0]! + 15_000;
  return { deps, file, record, procs, events, commands, bounds, sleeps, counts, bytes, held, verbs, binFile, done, bound, mono: () => mono, setWall: (ms: number) => (wall = ms) };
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

const live = (ppid: number, startMs: number | null = DAEMON_START): Proc => ({ ppid, startMs });
const row = (pid: number, ppid: number, startMs: number | null = DAEMON_START): ProcessRow => ({ pid, ppid, startMs, cpuMs: 0, command: MARKER });
/** The bytes of the record at the moment of the tool's `stop` call. */
const atStop = (f: ReturnType<typeof fixture>): DevtoolsSession => JSON.parse(f.events.find((e) => e.kind === 'stop')!.record!) as DevtoolsSession;
/** A daemon the tool's `stop` ends, with `status` naming it until that stop. */
const ended = (extra: Partial<Setup> = {}): Setup => ({ procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], ...extra });

// --- 1 ---

test('1: with every npm call failing, stopSession makes no npm call', async () => {
  const f = fixture(ended());
  await stopSession(f.deps, ID);
  assert.equal(f.counts.npm, 0);
});

test('1: stopSession runs the stop of the tool once', async () => {
  const f = fixture(ended());
  await stopSession(f.deps, ID);
  assert.deepEqual(f.commands.filter((c) => c === 'stop'), ['stop']);
});

test('1: the record is removed when status then says that no daemon runs and the listing shows no pid of the set', async () => {
  const f = fixture(ended());
  await stopSession(f.deps, ID);
  assert.deepEqual([f.bytes(), f.events.at(-1)?.kind, f.events.at(-2)?.kind], [undefined, 'status', 'list']);
});

test('1: stopSession returns the pids it watched', async () => {
  const f = fixture(ended({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], stopEnds: [DAEMON, BROWSER] }));
  const result = await stopSession(f.deps, ID);
  assert.deepEqual(result, { daemonPids: [DAEMON], browserPids: [BROWSER], daemonEnded: false });
});

// --- 2 ---

test('2: a browser pid still listed at the bound gets no signal; daemon-unreachable, the detail names it, the record stays and holds it', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON] });
  const before = signalled.length;
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, out.detail.includes(String(BROWSER)), f.held(), signalled.length - before], ['daemon-unreachable', true, [BROWSER], 0]);
});

test('2: nothing is recorded by process.kill when the stop of the tool passes its bound and a pid stays listed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), stop: { timedOut: true, exitCode: null, signal: 'SIGTERM' } });
  const before = signalled.length;
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, signalled.length - before, f.procs.has(DAEMON), out.detail.includes('the stop of the tool failed')], ['daemon-unreachable', 0, true, true]);
});

test('2: the runner sees no command other than the tool with status or stop and the process listing', async () => {
  const f = fixture(ended({ defaultListing: true, procs: [[DAEMON, live(1)], [CHILD, live(1)]] }));
  await stopSession(f.deps, ID);
  assert.deepEqual([...new Set(f.commands)].sort(), ['ps', 'status', 'stop']);
});

test('2: src/delivery/web-devtools.ts holds no call of process.kill or killProcessTree', () => {
  const source = readFileSync(path.join(import.meta.dirname, '..', '..', 'src', 'delivery', 'web-devtools.ts'), 'utf8');
  assert.deepEqual([source.includes('process.kill('), source.includes('killProcessTree')], [false, false]);
});

test('2: the stop of the tool reaches the runner with its bound of 15000 ms, so the runner ends that command when it passes the bound', async () => {
  const f = fixture(ended());
  await stopSession(f.deps, ID);
  assert.deepEqual(f.bounds.filter((b) => b.verb === 'stop'), [{ verb: 'stop', timeoutMs: 15_000 }]);
});

// --- 3 ---

test('3: a record without a daemon pid whose status names a running daemon: that pid and its descendants are in the record before the stop of the tool runs', async () => {
  const f = fixture({ record: { daemon: null }, procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, BROWSER] });
  await stopSession(f.deps, ID);
  assert.deepEqual(atStop(f).browsers, [{ pid: DAEMON, startMs: null }, { pid: BROWSER, startMs: null }]);
});

test('3: a record without a daemon pid: the record is removed when that daemon and its descendants are no longer listed', async () => {
  const f = fixture({ record: { daemon: null }, procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, BROWSER] });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.bytes(), result.daemonPids, result.browserPids], [undefined, [DAEMON], [BROWSER]]);
});

test('3: with an identity from the caller the set holds the pids of the record and of the identity together', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: null }] }, procs: [[DAEMON, live(1)], [BROWSER, live(1)], [CHILD, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, BROWSER, CHILD] });
  const result = await stopLocked(f.deps, { record: { ...f.record, browsers: [] }, pids: [CHILD] });
  assert.deepEqual([result.browserPids, atStop(f).browsers.map((b) => b.pid)], [[BROWSER, CHILD], [BROWSER, CHILD]]);
});

test('3: with an identity and no record the stop writes one from the identity, with the pids, before the stop of the tool runs', async () => {
  const f = fixture({ record: null, procs: [[DAEMON, live(1)], [CHILD, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, CHILD] });
  const identity = { record: { ...f.record, daemon: null }, pids: [CHILD] };
  await stopLocked(f.deps, identity);
  const written = atStop(f);
  assert.deepEqual([written.sessionId, written.daemon, written.browsers.map((b) => b.pid).sort((a, b) => a - b), f.bytes()], [ID, null, [DAEMON, CHILD].sort((a, b) => a - b), undefined]);
});

// --- 4 ---

test('4: a record whose status says that no daemon runs: the stop of the tool is not run', async () => {
  const f = fixture({ procs: [] });
  await stopSession(f.deps, ID);
  assert.deepEqual(f.commands.filter((c) => c === 'stop'), []);
});

test('4: the record is removed when no pid of the set is listed and nothing was unsure; the result says that the daemon had ended', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: null }] }, procs: [] });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.bytes(), result], [undefined, { daemonPids: [DAEMON], browserPids: [BROWSER], daemonEnded: true }]);
});

test('4: a recorded browser that is still listed keeps the record', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: 5 }] }, procs: [[BROWSER, live(1)]] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes(), f.commands.includes('stop')], ['daemon-unreachable', before, false]);
});

test('4: with status saying that no daemon runs, an unsure listing keeps the record although nothing of the set is listed later', async () => {
  const f = fixture({ procs: [], listing: (n, rows) => (n === 1 ? 'unknown: the process listing failed (exit 1)' : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes(), out.detail.includes('unsure: listing'), f.counts.listings > 1], ['daemon-unreachable', before, true, true]);
});

// --- 5 ---

/** The recorded daemon is gone; `status` names a replacement until the tool's stop, which ends it and its child. */
const replaced = (extra: Partial<Setup> = {}): Setup => ({
  procs: [[REPLACEMENT, live(1)], [CHILD, live(REPLACEMENT)]], status: runningUntil(REPLACEMENT, 1), stopEnds: [REPLACEMENT, CHILD], ...extra,
});

test('5: a replacement named by status and its descendants join the set and the record before the stop of the tool', async () => {
  const f = fixture(replaced());
  await stopSession(f.deps, ID);
  assert.deepEqual(atStop(f).browsers.map((b) => b.pid), [REPLACEMENT, CHILD]);
});

test('5: the record is removed when the stop of the tool has run and the replacement and its descendants are no longer listed', async () => {
  const f = fixture(replaced());
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.bytes(), f.commands.filter((c) => c === 'stop').length, result.daemonPids], [undefined, 1, [DAEMON, REPLACEMENT]]);
});

test('5: status is read again directly after the stop of the tool, whatever is still listed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON) });
  await failure(stopSession(f.deps, ID));
  const kinds = f.events.map((e) => e.kind);
  assert.equal(kinds[kinds.indexOf('stop') + 1], 'status');
});

/** The kind of the event that follows listing `n` (from 1). */
function afterListing(f: ReturnType<typeof fixture>, n: number): string | undefined {
  const at = f.events.map((e, i) => [e.kind, i] as const).filter(([k]) => k === 'list')[n - 1]![1];
  return f.events[at + 1]?.kind;
}

test('5: status is read again after each listing that shows no pid of the set', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: (n) => (n <= 3 ? running(DAEMON) : NOT_RUNNING), listing: (n, rows) => (n === 3 || n === 5 ? rows.filter((r) => r.pid !== DAEMON) : rows) });
  await stopSession(f.deps, ID);
  assert.deepEqual([afterListing(f, 2), afterListing(f, 3), afterListing(f, 4), afterListing(f, 5)], ['list', 'status', 'list', 'status']);
});

test('5: a daemon named by status after the stop of the tool joins the set and the record', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [REPLACEMENT, live(1)]], status: (n) => (n === 2 ? running(REPLACEMENT) : n === 1 ? running(DAEMON) : NOT_RUNNING), stopEnds: [DAEMON], beforeList: (n) => n === 3 && f.procs.delete(REPLACEMENT) });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.daemonPids, f.bytes()], [[DAEMON, REPLACEMENT], undefined]);
});

test('5: a daemon named by status after the stop of the tool and still listed at the bound gives daemon-unreachable and the record stays holding it', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [REPLACEMENT, live(1)]], status: (n) => (n === 1 ? running(DAEMON) : running(REPLACEMENT)), stopEnds: [DAEMON] });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, out.detail.includes(String(REPLACEMENT)), f.held()], ['daemon-unreachable', true, [REPLACEMENT]]);
});

test('5: a daemon named by status after a listing that shows no pid of the set joins the set and keeps the record while it is listed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: (n) => (n <= 2 ? running(DAEMON) : running(REPLACEMENT)), stopEnds: [DAEMON], beforeList: (n) => n === 3 && f.procs.set(REPLACEMENT, live(1)) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.held().includes(REPLACEMENT)], ['daemon-unreachable', true]);
});

// --- 6 ---

const BAD_STATUS: Array<[string, Status]> = [['fails', FAILS], ['cannot be parsed', UNPARSABLE], ['names a socket without the session id', FOREIGN]];
const POINTS: Array<[string, (bad: Status) => (n: number) => Status]> = [
  ['before the stop of the tool', (bad) => (n) => (n === 1 ? bad : NOT_RUNNING)],
  ['directly after the stop of the tool', (bad) => (n) => (n === 1 ? running(DAEMON) : n === 2 ? bad : NOT_RUNNING)],
  ['after a listing that shows no pid of the set', (bad) => (n) => (n === 1 ? running(DAEMON) : n === 3 ? bad : NOT_RUNNING)],
];
for (const [what, bad] of BAD_STATUS) {
  for (const [when, at] of POINTS) {
    test(`6: a status that ${what} ${when}: the stop of the tool runs once, daemon-unreachable, the record stays though no pid of the set is listed afterwards`, async () => {
      const f = fixture({ procs: [[DAEMON, live(1)]], status: at(bad), stopEnds: [DAEMON] });
      const before = f.bytes();
      const out = await failure(stopSession(f.deps, ID));
      assert.deepEqual([out.cls, f.commands.filter((c) => c === 'stop').length, f.bytes(), out.detail.includes('unsure: status')], ['daemon-unreachable', 1, before, true]);
    });
  }
}

// --- 7 ---

/** A daemon the tool's `stop` does not end, with the rows of `extra` after it; the stop ends unsure at the bound. */
async function watched(extra: Array<[number, Proc]>, listing?: Setup['listing']): Promise<number[]> {
  const f = fixture({ procs: [[DAEMON, live(1)], ...extra], status: () => running(DAEMON), listing });
  await failure(stopSession(f.deps, ID));
  return f.held();
}

test('7: a child listed before its parent joins the set', async () => {
  assert.deepEqual(await watched([], (_n, rows) => [row(BROWSER, DAEMON), ...rows]), [BROWSER]);
});

test('7: a child listed after its parent joins the set', async () => {
  assert.deepEqual(await watched([[BROWSER, live(DAEMON)]]), [BROWSER]);
});

test('7: a chain of three listed in reverse order joins the set to the end', async () => {
  assert.deepEqual(await watched([], (_n, rows) => [row(GRANDCHILD, RENDERER), row(RENDERER, BROWSER), row(BROWSER, DAEMON), ...rows]), [BROWSER, RENDERER, GRANDCHILD]);
});

test('7: a child whose parent of the set has no row joins the set', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: null }] }, procs: [[CHILD, live(BROWSER)]] });
  await failure(stopSession(f.deps, ID));
  assert.deepEqual(f.held(), [BROWSER, CHILD]);
});

test('7: a row with no start time joins the set', async () => {
  assert.deepEqual(await watched([[BROWSER, live(DAEMON, null)]]), [BROWSER]);
});

test('7: a browser that first appears after the stop of the tool under a daemon no longer listed joins the set and the record and keeps the record while listed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], beforeList: (n) => n === 2 && f.procs.set(BROWSER, live(DAEMON)) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.held(), out.detail.includes(String(BROWSER))], ['daemon-unreachable', [BROWSER], true]);
});

test('7: a cycle in the parent links of a listing ends: each pid of the cycle joins once', async () => {
  assert.deepEqual(await watched([], (_n, rows) => [row(DAEMON, RENDERER), row(BROWSER, DAEMON), row(RENDERER, BROWSER), ...rows.filter((r) => r.pid !== DAEMON)]), [BROWSER, RENDERER]);
});

test('7: a listing of 100000 rows, a chain under the daemon, joins every row and the stop, a record write of 100000 pids included, ends inside three seconds', async () => {
  const chain: Array<[number, Proc]> = Array.from({ length: 100_000 }, (_v, i) => [BASE + 10 + i, live(i === 0 ? DAEMON : BASE + 9 + i)]);
  const f = fixture({ procs: [[DAEMON, live(1)], ...chain], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, ...chain.map(([pid]) => pid)] });
  const started = performance.now();
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.browserPids.length, f.bytes(), performance.now() - started < 3000], [100_000, undefined, true]);
});

// --- 8 ---

const STARTS: Array<[string, number | null]> = [['an earlier start', DAEMON_START - 600_000], ['a later start', DAEMON_START + 600_000], ['the same start', DAEMON_START], ['no start time', null]];
for (const [what, startMs] of STARTS) {
  test(`8: a listed pid of the set whose row has ${what} keeps the record`, async () => {
    const f = fixture({ procs: [[DAEMON, live(1, startMs)]], status: runningUntil(DAEMON, 1) });
    const before = f.bytes();
    const out = await failure(stopSession(f.deps, ID));
    assert.deepEqual([out.cls, f.bytes() === before], ['daemon-unreachable', true]);
  });
  test(`8: a pid of the set whose row had ${what} is no longer listed: the record is removed`, async () => {
    const f = fixture({ procs: [[DAEMON, live(1, startMs)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON] });
    await stopSession(f.deps, ID);
    assert.equal(f.bytes(), undefined);
  });
}

test('8: the current process, pid 0 and pid 1 never join the set and are never followed as a parent', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1)], [process.pid, live(DAEMON)], [CHILD, live(process.pid)], [0, live(DAEMON)], [GRANDCHILD, live(0)], [1, live(DAEMON)], [RENDERER, live(1)]],
    status: runningUntil(DAEMON, 1), stopEnds: [DAEMON],
  });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.browserPids, f.bytes()], [[], undefined]);
});

test('8: a recorded daemon pid that equals the current process was taken by this command: it is not watched and the record is removed', async () => {
  const f = fixture({ record: { daemon: { pid: process.pid, startMs: DAEMON_START, startDate: DAEMON_DATE } }, procs: [[process.pid, live(1)]] });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.daemonPids, f.bytes()], [[], undefined]);
});

// --- 9 ---

test('9: every pid that joins the set is in the browsers of the record, with no start time, before the stop of the tool runs', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)], [RENDERER, live(BROWSER)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, BROWSER, RENDERER] });
  await stopSession(f.deps, ID);
  assert.deepEqual(atStop(f).browsers, [{ pid: BROWSER, startMs: null }, { pid: RENDERER, startMs: null }]);
});

test('9: a pid that joins later is in the record before the next listing', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), beforeList: (n) => n === 3 && f.procs.set(BROWSER, live(DAEMON)) });
  await failure(stopSession(f.deps, ID));
  const lists = f.events.filter((e) => e.kind === 'list');
  const held = (e: { record: string | undefined }) => (JSON.parse(e.record!) as DevtoolsSession).browsers.map((b) => b.pid);
  assert.deepEqual([held(lists[2]!), held(lists[3]!)], [[], [BROWSER]]);
});

test('9: a record write that fails before the stop of the tool: that stop does not run and the class is daemon-unreachable', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: () => running(DAEMON), beforeList: (n) => n === 1 && writeFileSync(f.file, '{"not":"a record"}') });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.commands.includes('stop'), f.bytes(), out.detail.includes(`not in the record, a later stop cannot find them (1): ${BROWSER}`), out.detail.includes('unsure: record write')], ['daemon-unreachable', false, '{"not":"a record"}', true, true]);
});

test('9: a record write that fails later: daemon-unreachable and the record stays', async () => {
  let kept = '';
  const f = fixture({
    procs: [[DAEMON, live(1)]], status: () => running(DAEMON),
    beforeList: (n) => {
      if (n !== 3) return;
      f.procs.set(BROWSER, live(DAEMON));
      kept = JSON.stringify({ ...JSON.parse(f.bytes()!), sessionId: OTHER_ID });
      writeFileSync(f.file, kept);
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.commands.includes('stop'), f.bytes() === kept, out.detail.includes(`not in the record, a later stop cannot find them (1): ${BROWSER}`)], ['daemon-unreachable', true, true, true]);
});

test('9: a write that fails before the stop: the detail names every pid of the set not in the record and says a later stop cannot find those', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: () => running(DAEMON), beforeList: (n) => n === 1 && writeFileSync(f.file, '{"not":"a record"}') });
  const out = await failure(stopSession(f.deps, ID));
  assert.ok(out.detail.includes(`not in the record, a later stop cannot find them (1): ${BROWSER}`), out.detail);
});

test('9: a write that fails later: the detail names every pid of the set not in the record and says a later stop cannot find those', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1)]], status: () => running(DAEMON),
    beforeList: (n) => {
      if (n !== 3) return;
      f.procs.set(BROWSER, live(DAEMON));
      writeFileSync(f.file, '{"not":"a record"}');
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.ok(out.detail.includes(`not in the record, a later stop cannot find them (1): ${BROWSER}`), out.detail);
});

test('9: a second stopSession after one that ended daemon-unreachable watches every pid the first wrote, also one whose parent is no longer listed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON] });
  await failure(stopSession(f.deps, ID));
  const second = await failure(stopSession(f.deps, ID));
  f.procs.delete(BROWSER);
  const third = await stopSession(f.deps, ID);
  assert.deepEqual([second.cls, second.detail.includes(String(BROWSER)), third.browserPids, f.bytes()], ['daemon-unreachable', true, [BROWSER], undefined]);
});

test('9: after a write that failed before the stop of the tool, a second stopSession on a readable record runs the stop once and tracks the unrecorded child', async () => {
  let good = '';
  const f = fixture({
    procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 2), stopEnds: [DAEMON],
    beforeList: (n) => {
      if (n !== 1) return;
      good = f.bytes()!;
      writeFileSync(f.file, '{"not":"a record"}');
    },
  });
  const first = await failure(stopLocked(f.deps, { record: f.record, pids: [] }));
  const stopsAfterFirst = f.commands.filter((c) => c === 'stop').length;
  writeFileSync(f.file, good);
  const second = await failure(stopSession(f.deps, ID));
  assert.deepEqual(
    [first.cls, stopsAfterFirst, first.detail.includes(`not in the record, a later stop cannot find them (1): ${BROWSER}`), f.commands.filter((c) => c === 'stop').length, atStop(f).browsers.map((b) => b.pid), second.detail.includes(`still listed (1): ${BROWSER}`)],
    ['daemon-unreachable', 0, true, 1, [BROWSER], true],
  );
});

test('9: a write of the record from an identity that fails: the stop of the tool does not run and the class is daemon-unreachable', async () => {
  const f = fixture({ record: null, procs: [[DAEMON, live(1)]], status: () => running(DAEMON) });
  mkdirSync(path.dirname(f.file), { recursive: true });
  writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held`);
  const out = await failure(stopLocked(f.deps, { record: f.record, pids: [CHILD] }));
  assert.deepEqual([out.cls, f.commands, out.detail.includes(`not in the record, a later stop cannot find them (2): ${DAEMON} ${CHILD}`), f.bytes()], ['daemon-unreachable', [], true, undefined]);
});

// --- 10 ---

test('10: a process listing that fails at the first listing ends with daemon-unreachable and keeps the record although a later listing shows no pid', async () => {
  const f = fixture(ended({ listing: (n, rows) => (n === 1 ? 'unknown: the process listing failed (exit 1)' : rows) }));
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes()], ['daemon-unreachable', before]);
});

test('10: a process listing that fails during the watch ends with daemon-unreachable and keeps the record although a later listing shows no pid', async () => {
  const f = fixture(ended({ listing: (n, rows) => (n === 2 ? 'unknown: the process listing timed out after 10000 ms' : rows) }));
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes()], ['daemon-unreachable', before]);
});

// --- 11 ---

test('11: with the wall clock set forward during the watch, the stop watches for 15000 ms of the monotonic clock', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), wallStep: (n) => (n === 3 ? 3_600_000 : 0) });
  const start = f.mono();
  await failure(stopSession(f.deps, ID));
  assert.equal(f.sleeps.reduce((a, b) => a + b, 0), 15_000);
  assert.ok(f.mono() - start >= 15_000);
});

test('11: with the wall clock set back during the watch, the stop watches for 15000 ms of the monotonic clock', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), wallStep: (n) => (n === 3 ? -3_600_000 : 0) });
  await failure(stopSession(f.deps, ID));
  assert.equal(f.sleeps.reduce((a, b) => a + b, 0), 15_000);
});

test('11: a status call is capped by what is left of the bound', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], listMs: (n) => (n === 2 ? 14_000 : 0) });
  await stopSession(f.deps, ID);
  assert.deepEqual(f.bounds.filter((b) => b.verb === 'status').map((b) => b.timeoutMs), [15_000, 15_000, 1000]);
});

test('11: with less than 1 ms of the bound left, status is not called and nothing is confirmed: the record stays', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], listMs: (n) => (n === 2 ? 14_999.5 : 0) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.counts.status, f.bytes()], ['daemon-unreachable', 2, before]);
});

test('11: a listing that returns after the bound confirms nothing: the record stays and the class is daemon-unreachable', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], listMs: (n) => (n === 2 ? 16_000 : 0) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes(), f.done.list.at(-1)! > f.bound(), out.detail.includes('past the bound')], ['daemon-unreachable', before, true, true]);
});

test('11: a status that returns after the bound confirms nothing: the record stays and the class is daemon-unreachable', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], statusMs: (n) => (n === 3 ? 16_000 : 0) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes(), f.done.status.at(-1)! > f.bound(), out.detail.includes('past the bound')], ['daemon-unreachable', before, true, true]);
});

test('11: each delay is capped by what is left of the bound', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), listMs: (n) => (n === 2 ? 50 : 0) });
  await failure(stopSession(f.deps, ID));
  assert.deepEqual([Math.max(...f.sleeps) <= 100, f.sleeps.at(-1), f.sleeps.reduce((a, b) => a + b, 0)], [true, 50, 14_950]);
});

// --- 12 ---

test('12: two concurrent stopSession calls of one session: the runner calls of the second start after those of the first end, and the second finds no record', async () => {
  const f = fixture({ ...ended(), callMs: 20 });
  const [a, b] = await Promise.allSettled([stopSession(f.deps, ID), stopSession(f.deps, ID)]);
  const second = b.status === 'rejected' && b.reason instanceof WebError ? b.reason.failureClass : 'resolved';
  assert.deepEqual([a.status, second, f.counts.maxActive, f.commands.filter((c) => c === 'stop').length, f.counts.status, f.counts.listings], ['fulfilled', 'refused', 1, 1, 3, 2]);
});

test('12: a record that holds another session id than the one asked for: no call of the tool, nothing written, and an error', async () => {
  const f = fixture({ record: { sessionId: OTHER_ID }, procs: [[DAEMON, live(1)]] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.commands, f.counts.listings, f.bytes()], ['internal', [], 0, before]);
});

test('12: no error of the stop holds text of the record file', async () => {
  const f = fixture();
  writeFileSync(f.file, `${MARKER}-record-text`);
  let err: unknown;
  await stopSession(f.deps, ID).catch((e: unknown) => (err = e));
  const e = err as Error;
  assert.deepEqual([e instanceof WebError, [e.message, String(e), e.stack ?? '', failureLine(e)].some((t) => t.includes('zq7x'))], [true, false]);
});

test('12: no error of the stop holds text of the output of the tool', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => UNPARSABLE, stop: { exitCode: 1, stdout: MARKER, stderr: MARKER } });
  const out = await failure(stopSession(f.deps, ID));
  assert.equal(out.detail.includes('zq7x'), false);
});

// --- the detail, the entry and the identity ---

const MANY: number[] = Array.from({ length: 60 }, (_v, i) => BASE + 100 + i);

test('2: the detail names every pid still listed at the bound, in ascending order, with no cap, also past 300 characters', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], ...MANY.map((pid): [number, Proc] => [pid, live(DAEMON)])], status: () => running(DAEMON) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.detail.length > 300, out.detail.includes(`still listed (61): ${[DAEMON, ...MANY].join(' ')}`), /more/.test(out.detail)], [true, true, false]);
});

test('9: a write failure names every pid not in the record, in ascending order, with no cap, also past 300 characters', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], ...MANY.map((pid): [number, Proc] => [pid, live(DAEMON)])], status: () => running(DAEMON), beforeList: (n) => n === 1 && writeFileSync(f.file, '{"not":"a record"}') });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.detail.length > 300, out.detail.includes(`not in the record, a later stop cannot find them (60): ${MANY.join(' ')}`), f.commands.includes('stop')], [true, true, false]);
});

test('detail: a failed stop of the tool is named in the detail of a daemon-unreachable', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), stop: { exitCode: 1 } });
  const out = await failure(stopSession(f.deps, ID));
  assert.match(out.detail, /the stop of the tool failed/);
});

test('a failed stop of the tool is not an outcome by itself: the watch confirms and the record is removed', async () => {
  const f = fixture(ended({ stop: { exitCode: 1 } }));
  await stopSession(f.deps, ID);
  assert.deepEqual([f.commands.filter((c) => c === 'stop').length, f.done.stop.length, f.bytes()], [1, 1, undefined]);
});

test('a session id that is not a lower-case UUID is refused before any call', async () => {
  const f = fixture();
  const out = await failure(stopSession(f.deps, ID.toUpperCase()));
  assert.deepEqual([out.cls, f.commands, f.counts.listings], ['refused', [], 0]);
});

test('a session with no record is refused and nothing is run', async () => {
  const f = fixture({ record: null });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.commands, f.counts.listings], ['refused', [], 0]);
});

for (const [what, pids] of [['a pid 0', [0]], ['a negative pid', [-3]], ['a pid that is not an integer', [1.5]]] as const) {
  test(`stopLocked refuses an identity with ${what} as internal before any call`, async () => {
    const f = fixture();
    const before = f.bytes();
    const out = await failure(stopLocked(f.deps, { record: f.record, pids: [...pids] }));
    assert.deepEqual([out.cls, f.commands, f.bytes()], ['internal', [], before]);
  });
}

test('stopLocked refuses an identity whose record is outside its schema as internal before any call', async () => {
  const f = fixture();
  const out = await failure(stopLocked(f.deps, { record: { ...f.record, sessionId: 'not-a-uuid' }, pids: [] }));
  assert.deepEqual([out.cls, f.commands], ['internal', []]);
});

// --- guards and kept behaviour ---

test('the status and stop calls are the bin with the verb and --sessionId <id>, run in the cache root', async () => {
  const f = fixture(ended());
  const seen: string[][] = [];
  const runner = f.deps.runner;
  f.deps.runner = async (command, args, options) => (seen.push(args), runner(command, args, options));
  await stopSession(f.deps, ID);
  assert.deepEqual(seen.slice(0, 3), [[f.binFile, 'status', '--sessionId', ID], [f.binFile, 'stop', '--sessionId', ID], [f.binFile, 'status', '--sessionId', ID]]);
});

test('10: a listing row whose pid is text, not a number, is a failed listing: daemon-unreachable, the record stays', async () => {
  const f = fixture(ended({ listing: (_n, rows) => rows.map((r) => ({ ...r, pid: String(r.pid) }) as unknown as ProcessRow) }));
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes()], ['daemon-unreachable', before]);
});

test('10: a listing row whose parent pid is text, not a number, is a failed listing: daemon-unreachable, the record stays', async () => {
  const f = fixture(ended({ listing: (_n, rows) => rows.map((r) => ({ ...r, ppid: String(r.ppid) }) as unknown as ProcessRow) }));
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes()], ['daemon-unreachable', before]);
});

test('6: a status that exits 0 with a signal is not read: daemon-unreachable, the record stays', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: (n) => (n === 2 ? { ...NOT_RUNNING, signal: 'SIGTERM' } : n === 1 ? running(DAEMON) : NOT_RUNNING), stopEnds: [DAEMON] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes()], ['daemon-unreachable', before]);
});

test('6: a status whose lines are on standard error only is not read from there: daemon-unreachable, the record stays', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: (n) => (n === 2 ? { stdout: '', stderr: NOT_RUNNING.stdout! } : n === 1 ? running(DAEMON) : NOT_RUNNING), stopEnds: [DAEMON] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes()], ['daemon-unreachable', before]);
});

test('5: a replacement that reports only --viaCli joins the set and the record, and the record is removed when it is gone', async () => {
  const viaCli: Status = { stdout: `chrome-devtools-mcp daemon is running.\npid=${REPLACEMENT} socket=${SOCKET} start-date=${DAEMON_DATE} version=1.14.0\nargs=["--viaCli"]\n` };
  const f = fixture({ procs: [[REPLACEMENT, live(1)]], status: (n) => (n === 1 ? viaCli : NOT_RUNNING), stopEnds: [REPLACEMENT], stop: { exitCode: 1 } });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([atStop(f).browsers.map((b) => b.pid), result.daemonPids, f.bytes()], [[REPLACEMENT], [DAEMON, REPLACEMENT], undefined]);
});

test('8: a status that names the current process: that pid never joins the set', async () => {
  const f = fixture({ record: { daemon: null }, procs: [[process.pid, live(1)]], status: (n) => (n === 1 ? running(process.pid) : NOT_RUNNING) });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.daemonPids, f.bytes()], [[], undefined]);
});

test('7: a child that appears and ends between two listings joins and does not keep the record', async () => {
  const f = fixture(ended({ listing: (n, rows) => (n === 2 ? [...rows, row(CHILD, DAEMON)] : rows), stopEnds: [] , status: (n) => (n === 1 ? running(DAEMON) : NOT_RUNNING), beforeList: (n) => n === 3 && f.procs.delete(DAEMON) }));
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.browserPids, f.bytes()], [[CHILD], undefined]);
});

test('9: a pid already in the record is not written again: the bytes at the stop of the tool are the bytes before', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: 12 }] }, procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, BROWSER] });
  const before = f.bytes();
  await stopSession(f.deps, ID);
  assert.equal(f.events.find((e) => e.kind === 'stop')!.record, before);
});

test('9: a daemon named by status after a listing that shows no pid of the set is in the record before the next listing', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: (n) => (n <= 2 ? running(DAEMON) : running(REPLACEMENT)), stopEnds: [DAEMON], beforeList: (n) => n === 3 && f.procs.set(REPLACEMENT, live(1)) });
  await failure(stopSession(f.deps, ID));
  const third = f.events.filter((e) => e.kind === 'list')[2]!;
  assert.deepEqual((JSON.parse(third.record!) as DevtoolsSession).browsers.map((b) => b.pid), [REPLACEMENT]);
});

test('9: a record write that fails later keeps the record although nothing of the set is listed afterwards', async () => {
  let kept = '';
  const f = fixture({
    procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON],
    listing: (n, rows) => (n === 2 ? [...rows, row(BROWSER, DAEMON)] : rows),
    beforeList: (n) => {
      if (n !== 2) return;
      kept = JSON.stringify({ ...JSON.parse(f.bytes()!), sessionId: OTHER_ID });
      writeFileSync(f.file, kept);
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes() === kept, out.detail.includes(`not in the record, a later stop cannot find them (1): ${BROWSER}`)], ['daemon-unreachable', true, true]);
});

test('9: a write of the record from an identity that fails ends the call although a later write would succeed', async () => {
  const f = fixture({ record: null, procs: [[DAEMON, live(1)]], status: () => running(DAEMON), onStatus: () => rmSync(`${f.file}.lock`, { force: true }) });
  mkdirSync(path.dirname(f.file), { recursive: true });
  writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held`);
  const out = await failure(stopLocked(f.deps, { record: f.record, pids: [CHILD] }));
  assert.deepEqual([out.cls, f.commands, f.counts.status, out.detail.includes('unsure: record write')], ['daemon-unreachable', [], 0, true]);
});

const corpusPipe = (dir: string) => String.raw`\\.\pipe\chrome-devtools-mcp-` + `${dir}\\server.sock`;
/** Socket, user name, uid and whether the socket is this session's for that user (the forms of the checks test). */
const SOCKETS: Array<[string, string, number | undefined, boolean]> = [
  [corpusPipe(`${ID}-tester`), 'tester', -1, true],
  [corpusPipe(`${ID}-mary-ann`), 'mary-ann', undefined, true],
  [corpusPipe(`${ID}-7`), '7', undefined, true],
  [`/run/user/1000/chrome-devtools-mcp-${ID}/server.sock`, 'alice', 1000, true],
  [`/tmp/chrome-devtools-mcp-${ID}-1000/server.sock`, 'alice', 1000, true],
  [`/var/folders/xy/T/chrome-devtools-mcp-${ID}/server.sock`, 'alice', 501, true],
  [corpusPipe(`${OTHER_ID}-tester`), 'tester', -1, false],
  [corpusPipe(`${ID}-bob`), 'alice', undefined, false],
  [corpusPipe(`${ID}-tester`), 'Tester', -1, false],
  [corpusPipe(`${ID}0-tester`), 'tester', -1, false],
  [corpusPipe(`${ID}-7-alice`), 'alice', undefined, false],
  [`/tmp/chrome-devtools-mcp-${ID}/other/server.sock`, 'alice', 1000, false],
  [corpusPipe(`${ID}-tester`).replace('server.sock', 'other.sock'), 'tester', -1, false],
  [`/tmp/chrome-devtools-mcp-${ID}-1000/server.sock`, 'alice', -1, false],
  [`/tmp/chrome-devtools-mcp-${ID}-1000/server.sock`, 'alice', undefined, false],
  [`/tmp/chrome-devtools-mcp-${ID}-1001/server.sock`, 'alice', 1000, false],
  [`/tmp/chrome-devtools-mcp-${ID}--1/server.sock`, 'alice', -1, false],
  [`/run/user/1000/chrome-devtools-mcp-${OTHER_ID}/server.sock`, 'alice', 1000, false],
];

test('F2: ownsSocket accepts exactly the sockets for which verifyLaunch matches with the right arguments, and the corpus answers', () => {
  const own = SOCKETS.map(([socket, userName, uid]) => ownsSocket(socket, { sessionId: ID, userName, uid }));
  const verified = SOCKETS.map(([socket, userName, uid]) => verifyLaunch(
    { running: true, pid: DAEMON, socket, startDate: DAEMON_DATE, version: '1.14.0', args: measured },
    { sessionId: ID, workspaces: [WS, CAP], allowedUrlPatterns: PATTERNS, userName, uid },
  ).match);
  const expected = SOCKETS.map(([, , , ok]) => ok);
  assert.deepEqual([own, verified], [expected, expected]);
});

test('F7: stopSession of a record whose file is A but which names B: no call, and both records stay unchanged', async () => {
  const f = fixture({ record: { sessionId: OTHER_ID }, procs: [[REPLACEMENT, live(1)]] });
  const other = sessionRecordPath(f.deps.stateRoot, OTHER_ID);
  writeFileSync(other, JSON.stringify({ ...f.record, sessionId: OTHER_ID, daemon: { pid: REPLACEMENT, startMs: DAEMON_START, startDate: DAEMON_DATE } }));
  const [beforeA, beforeB] = [f.bytes(), readFileSync(other, 'utf8')];
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.commands, f.counts.listings, f.bytes(), readFileSync(other, 'utf8')], ['internal', [], 0, beforeA, beforeB]);
});

test('no test of this file recorded a signal', () => {
  assert.deepEqual(signalled, []);
});

// --- F15, F16: a pid that joined is written whenever the result came back ---

const browserRow = (n: number, at: number) => (rows: ProcessRow[]) => (n === at ? [...rows, row(BROWSER, DAEMON)] : rows);

test('9: a listing that returns after the bound with a new browser: the first stop keeps it in the record, a second stop watches it with its parent gone and status saying no daemon runs', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON], listMs: (n) => (n === 2 ? 16_000 : 0),
    beforeList: (n) => n === 2 && f.procs.set(BROWSER, live(DAEMON)),
  });
  const first = await failure(stopSession(f.deps, ID));
  const lateList = f.done.list[1]! > f.bound();
  const kept = f.held();
  const second = await failure(stopSession(f.deps, ID));
  assert.deepEqual([first.cls, lateList, kept, second.cls, second.detail.includes(`still listed (1): ${BROWSER}`), f.held()], ['daemon-unreachable', true, [BROWSER], 'daemon-unreachable', true, [BROWSER]]);
});

test('9: a status that returns after the bound naming a replacement: the first stop keeps it in the record, a second stop watches it while status says no daemon runs', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1)]], status: (n) => (n === 1 ? running(DAEMON) : n === 3 ? running(REPLACEMENT) : NOT_RUNNING), stopEnds: [DAEMON], statusMs: (n) => (n === 3 ? 16_000 : 0),
    onStatus: (n) => n === 3 && f.procs.set(REPLACEMENT, live(1)),
  });
  const first = await failure(stopSession(f.deps, ID));
  const lateStatus = f.done.status[2]! > f.bound();
  const kept = f.held();
  const second = await failure(stopSession(f.deps, ID));
  assert.deepEqual([first.cls, lateStatus, kept, second.detail.includes(`still listed (1): ${REPLACEMENT}`), f.held()], ['daemon-unreachable', true, [REPLACEMENT], true, [REPLACEMENT]]);
});

test('9: a browser that joins in the listing taken just before the bound is in the record when the stop ends', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), listMs: (n) => (n === 2 ? 14_800 : 0), listing: (n, rows) => browserRow(n, 3)(rows) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.done.list[2]! <= f.bound(), f.held()], ['daemon-unreachable', true, [BROWSER]]);
});

test('9: a replacement named by the status read directly after the stop of the tool is in the record before the next listing', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [REPLACEMENT, live(1)]], status: (n) => (n === 1 ? running(DAEMON) : running(REPLACEMENT)), stopEnds: [DAEMON] });
  const out = await failure(stopSession(f.deps, ID));
  const second = f.events.filter((e) => e.kind === 'list')[1]!;
  assert.deepEqual([out.cls, (JSON.parse(second.record!) as DevtoolsSession).browsers.map((b) => b.pid)], ['daemon-unreachable', [REPLACEMENT]]);
});

test('9: when the stop of the tool passes its bound, a browser in the last listing before the bound is in the record', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), stop: { timedOut: true, exitCode: null }, listMs: (n) => (n === 2 ? 14_800 : 0), listing: (n, rows) => browserRow(n, 3)(rows) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, out.detail.includes('the stop of the tool failed'), f.held()], ['daemon-unreachable', true, [BROWSER]]);
});

test('9: the stop of the tool rejects: a browser that joined in the listing before it is in the record', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: () => running(DAEMON), stopThrows: true });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.done.stop.length, atStop(f).browsers.map((b) => b.pid), out.detail.includes('the stop of the tool failed')], ['daemon-unreachable', 1, [BROWSER], true]);
});

test('9: the status after the stop of the tool rejects: a browser that joined in the listing before it is in the record', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: () => running(DAEMON), statusThrows: (n) => n === 2 });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.done.status.length >= 2, out.detail.includes('unsure: status'), f.held()], ['daemon-unreachable', true, true, [BROWSER]]);
});

test('9: a listing rejects: a browser that joined in the listing before it is in the record', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), listing: (n, rows) => browserRow(n, 2)(rows), listThrows: (n) => n === 3 });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.counts.listings >= 3, out.detail.includes('unsure: listing'), f.held()], ['daemon-unreachable', true, true, [BROWSER]]);
});

test('9: a delay rejects: a browser that joined in the listing just before it is in the record and the stop ends daemon-unreachable', async () => {
  const f = fixture({ procs: [[DAEMON, live(1)]], status: () => running(DAEMON), listing: (n, rows) => browserRow(n, 2)(rows), sleepThrows: (n) => n === 1 });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.sleeps.length, f.counts.listings, f.held()], ['daemon-unreachable', 1, 2, [BROWSER]]);
});

test('9: the removal of the record fails: the error is internal, with fixed text, and every pid of the set was in the record before', async () => {
  let before = '';
  const f = fixture({ procs: [[DAEMON, live(1)], [BROWSER, live(DAEMON)]], status: runningUntil(DAEMON, 1), stopEnds: [DAEMON, BROWSER], onStatus: (n) => {
    if (n !== 3) return;
    before = f.bytes()!;
    writeFileSync(f.file, `${MARKER}-record-text`);
  } });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, out.detail.includes('zq7x'), (JSON.parse(before) as DevtoolsSession).browsers.map((b) => b.pid)], ['internal', false, [BROWSER]]);
});
