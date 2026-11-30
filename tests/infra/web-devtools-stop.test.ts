// Card T1-WEB-DEVTOOLS-STOP: stopSession ends the daemon and its browser by pid under the session lock and keeps the record when it cannot confirm (R20, R31).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { uptime } from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import type { ExecReceipt, Runner } from '../../src/probes/exec.ts';
import type { ProcessRow } from '../../src/probes/processes.ts';
import { WebError } from '../../src/delivery/web.ts';
import { verifyLaunch } from '../../src/delivery/web-devtools-checks.ts';
import { ownsSocket, sessionRecordPath, stopLocked, stopSession, type DevtoolsSession, type StopDeps, type StopIdentity } from '../../src/delivery/web-devtools.ts';
import { tmpDir } from './helpers.ts';

const ID = '3b2a1c0d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const OTHER_ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const NOW = Date.parse('2026-11-30T10:00:00.000Z');
/** Made-up pids, none of them the test process. */
const BASE = process.pid >= 700_000 && process.pid < 900_000 ? 300_000 : 700_000;
const [DAEMON, BROWSER, RENDERER, REPLACEMENT, CHILD] = [BASE + 1, BASE + 2, BASE + 3, BASE + 4, BASE + 5];
const DAEMON_DATE = '2026-11-30T09:00:01.000Z';
const DAEMON_START = Date.parse(DAEMON_DATE);
const LATER_DATE = '2026-11-30T09:30:00.000Z';
const LATER_START = Date.parse(LATER_DATE);
const BROWSER_START = Date.parse('2026-11-30T09:05:00.000Z');
const WS = '/work/tree';
const CAP = `/cache/captures/${ID}`;
const PATTERNS = ['*://localhost:*/*', '*://127.0.0.1:*/*'];
/** Made-up tool text: no error detail may hold it. */
const TOOL_TEXT = 'tool-text-canary-7c41';
/** A wait that polls more often than this throws, so a wait that never ends fails the test instead of hanging it. */
const MAX_POLLS = 400;

interface Proc { ppid: number; startMs: number | null }
interface Setup {
  /** Fields over the default record; null writes no record. */
  record?: Partial<DevtoolsSession> | null;
  procs?: Array<[number, Proc]>;
  status?: Partial<ExecReceipt>;
  /** The pids the tool's `stop` ends. */
  stopEnds?: number[];
  stop?: Partial<ExecReceipt>;
  /** The pids a signal does not end. */
  survivors?: number[];
  /** The pids whose signal throws (the process is gone or not ours to signal). */
  signalThrows?: number[];
  /** Changes the listing of call `n` (from 1). */
  listing?: (n: number, rows: ProcessRow[]) => ProcessRow[] | string;
  /** Clock milliseconds listing `n` takes. */
  listingMs?: (n: number) => number;
  /** Real milliseconds each runner call takes. */
  callMs?: number;
  /** The platform the stop is told it runs on; linux unless a test names another. */
  platform?: NodeJS.Platform;
  /** No injected listing: the stop uses its default listing, and the runner answers `ps` from the process table. */
  defaultListing?: boolean;
  /** Clock milliseconds each signal takes. */
  signalMs?: number;
  /** Milliseconds the wall clock stands ahead of the process clock (negative: behind); a listing can change it. */
  wallShift?: number;
}

const measured = ['--viaCli', '--headless', '--isolated', ...PATTERNS.map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics', `--filesystem-root=${WS}`, `--filesystem-root=${CAP}`];
/** The `status` output of a running 1.14.0 daemon of the session, as measured; each field can be replaced. */
const running = (pid: number, startDate: string, d: { socket?: string; args?: string[] } = {}): Partial<ExecReceipt> => ({
  stdout: `chrome-devtools-mcp daemon is running.\npid=${pid} socket=${d.socket ?? `C:\\Temp\\chrome-devtools-mcp-${ID}-tester\\server.sock`} start-date=${startDate} version=1.14.0\nargs=${JSON.stringify(d.args ?? measured)}\n`,
});
const NOT_RUNNING: Partial<ExecReceipt> = { stdout: 'chrome-devtools-mcp daemon is not running.\n' };

function receipt(command: string, args: string[], partial: Partial<ExecReceipt>): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

function fixture(setup: Setup = {}) {
  let t = NOW;
  const clock = { wallShift: setup.wallShift ?? 0, listArgs: [] as number[] };
  const stateRoot = tmpDir('stop-state-');
  const cacheRoot = tmpDir('stop-cache-');
  const binFile = path.join(cacheRoot, 'chrome-devtools.js');
  const procs = new Map<number, Proc>(setup.procs ?? []);
  const verbs: string[] = [];
  const argvs: string[][] = [];
  const bounds: Array<number | undefined> = [];
  /** Every call of the one-pid signal, in order: the lowest function, the production set logic runs above it. */
  const killed: Array<{ pid: number; at: number }> = [];
  const signals: string[] = [];
  /** The record's bytes at the moment of each signal. */
  const atSignal: Array<string | undefined> = [];
  /** The record's bytes when the tool's `stop` command starts. */
  const atStop: Array<string | undefined> = [];
  const log: string[] = [];
  const counts = { npm: 0, ps: 0, sleeps: 0, listings: 0, active: 0, maxActive: 0 };
  const runner: Runner = async (command, args, options = {}) => {
    counts.active++;
    counts.maxActive = Math.max(counts.maxActive, counts.active);
    try {
      if (setup.callMs) await delay(setup.callMs);
      if (command === 'ps') {
        counts.ps++;
        return receipt(command, args, { stdout: [...procs].map(([pid, p]) => `${pid} ${p.ppid} ${etime(t - (p.startMs ?? t))} 00:00:01 ${TOOL_TEXT}`).join('\n') });
      }
      if (command !== process.execPath) {
        counts.npm++;
        return receipt(command, args, { exitCode: 1, stderr: 'npm: the registry is unreachable' });
      }
      const verb = args[1]!;
      verbs.push(verb);
      argvs.push(args);
      bounds.push(options.timeoutMs);
      log.push(`${verb}:${t}`);
      if (verb === 'stop') {
        atStop.push(bytes());
        for (const pid of setup.stopEnds ?? []) procs.delete(pid);
        return receipt(command, args, setup.stop ?? {});
      }
      return receipt(command, args, setup.status ?? NOT_RUNNING);
    } finally {
      counts.active--;
    }
  };
  const deps: StopDeps = {
    runner,
    now: () => t + clock.wallShift,
    processNow: () => t,
    probe: async () => ({ alive: true, startMs: NOW }),
    cacheRoot,
    stateRoot,
    platform: setup.platform ?? 'linux',
    env: { PATH: 'x' },
    limits: { lockPollMs: 5 },
    listProcesses: async (nowMs: number) => {
      clock.listArgs.push(nowMs);
      counts.listings++;
      t += setup.listingMs?.(counts.listings) ?? 0;
      const rows = [...procs].map(([pid, p]): ProcessRow => ({ pid, ppid: p.ppid, startMs: p.startMs, cpuMs: 0, command: TOOL_TEXT }));
      return setup.listing ? setup.listing(counts.listings, rows) : rows;
    },
    signal: (pid, sig) => {
      killed.push({ pid, at: t });
      t += setup.signalMs ?? 0;
      atSignal.push(bytes());
      signals.push(sig);
      if ((setup.signalThrows ?? []).includes(pid)) {
        procs.delete(pid);
        throw Object.assign(new Error('kill ESRCH'), { code: 'ESRCH' });
      }
      if (!(setup.survivors ?? []).includes(pid)) procs.delete(pid);
    },
    sleep: async (ms) => {
      if (++counts.sleeps > MAX_POLLS) throw new Error('the fixture stopped a wait that did not end');
      t += ms;
    },
  };
  if (setup.defaultListing) delete deps.listProcesses;
  const file = sessionRecordPath(stateRoot, ID);
  const record: DevtoolsSession = {
    sessionId: ID, package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'cached', checkedAt: null, binFile, workspace: WS, captureDir: CAP,
    allowedUrlPatterns: PATTERNS, userName: 'tester', uid: -1, startedAt: '2026-11-30T09:00:00.000Z',
    daemon: { pid: DAEMON, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [], ...(setup.record ?? {}),
  };
  if (setup.record !== null) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(record));
  }
  const bytes = () => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
  return { now: () => t + clock.wallShift, clock, deps, file, record, procs, verbs, argvs, bounds, killed, log, counts, bytes, binFile, signals, atSignal, atStop, kills: () => killed.map((k) => k.pid) };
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

const live = (ppid: number, startMs: number | null): Proc => ({ ppid, startMs });
/** An elapsed time as `ps -o etime=` prints it, in whole seconds: [[hh:]mm:ss]. */
function etime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}

// --- R20: the stop ends the session's processes and removes the record ---

test('acceptance 1: with every npm call failing, stopSession makes no npm call, stops the daemon, removes the record and returns the pids [R20]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON] });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.counts.npm, f.verbs, f.procs.has(DAEMON), existsSync(f.file), result], [0, ['status', 'stop'], false, false, { daemonPids: [DAEMON], browserPids: [], killedPids: [], daemonEnded: false }]);
});

test('acceptance 2: a browser pid alive after the wait bound is ended by pid at the bound and confirmed ended [R20]', async () => {
  const f = fixture({
    record: { browsers: [{ pid: BROWSER, startMs: BROWSER_START }] },
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(1, BROWSER_START)]],
    status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON],
  });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.killed, f.procs.has(BROWSER), existsSync(f.file), result.killedPids, result.browserPids], [[{ pid: BROWSER, at: NOW + 15_000 }], false, false, [BROWSER], [BROWSER]]);
});

test('acceptance 3: a record without a pid whose status names a running daemon: that daemon and its descendants three levels deep are ended and the record removed [R20]', async () => {
  const f = fixture({
    record: { daemon: null },
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)], [RENDERER, live(BROWSER, BROWSER_START)]],
    status: running(DAEMON, DAEMON_DATE), stop: { exitCode: 1, stderr: TOOL_TEXT },
  });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), [...f.procs.keys()], existsSync(f.file), result.daemonPids, result.browserPids], [[DAEMON, BROWSER, RENDERER], [], false, [DAEMON], [BROWSER, RENDERER]]);
});

test('acceptance 4: a record whose daemon has ended while status says no daemon runs is removed, and the result says the daemon had ended [R20]', async () => {
  const f = fixture({ procs: [], status: NOT_RUNNING });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([existsSync(f.file), f.killed, result], [false, [], { daemonPids: [DAEMON], browserPids: [], killedPids: [], daemonEnded: true }]);
});

test('acceptance 5: a record whose daemon ended while status names a replacement of the session: the replacement and its descendants are ended and confirmed, the record removed [R20]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)], [CHILD, live(REPLACEMENT, LATER_START)]], status: running(REPLACEMENT, LATER_DATE) });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.procs.size, existsSync(f.file), result.daemonPids, result.daemonEnded], [[REPLACEMENT, CHILD], 0, false, [DAEMON, REPLACEMENT], false]);
});

test('the stop and status calls are the bin with the verb and --sessionId <id>, each bound at 15000 ms [R20]', async () => {
  const f = fixture({ procs: [], status: NOT_RUNNING });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.argvs, f.bounds], [[[f.binFile, 'status', '--sessionId', ID], [f.binFile, 'stop', '--sessionId', ID]], [15_000, 15_000]]);
});

test('a stop command that fails is followed by the kill, and the pid confirmation decides the outcome [R20]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stop: { exitCode: null, signal: 'SIGKILL' } });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.killedPids, existsSync(f.file)], [[DAEMON], false]);
});

test('the wait checks its bound before each poll: a daemon that stays alive is killed at 15000 ms after 150 polls, and the wait ends there', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE) });
  await stopSession(f.deps, ID);
  // 150 sleeps of the wait, then one of the end loop between the signal and the listing that confirms it.
  assert.deepEqual([f.killed, f.counts.sleeps], [[{ pid: DAEMON, at: NOW + 15_000 }], 151]);
});

test('a set that ends before the bound is not waited for further and nothing is killed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON] });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.killed, f.counts.sleeps, f.counts.listings], [[], 0, 2]);
});

test('stopLocked with an identity and no record ends the identified daemon and writes no file [R20]', async () => {
  const f = fixture({ record: null, procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE) });
  const identity: StopIdentity = { ...f.record, daemon: { pid: DAEMON, startMs: DAEMON_START } };
  const result = await stopLocked(f.deps, identity);
  assert.deepEqual([result.killedPids, existsSync(f.file), existsSync(path.dirname(f.file))], [[DAEMON], false, false]);
});

test('stopLocked reads the record as an addition: a browser only the record names is ended too [R20]', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[BROWSER, live(1, BROWSER_START)]], status: NOT_RUNNING });
  const result = await stopLocked(f.deps, { ...f.record, daemon: null, browsers: [] });
  assert.deepEqual([result.killedPids, existsSync(f.file)], [[BROWSER], false]);
});

// --- R31: process identity ---

test('acceptance 7: two listings of one live process whose start times differ by 1000 ms are one process: it is ended and confirmed [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING,
    listing: (n, rows) => (n === 1 ? rows : rows.map((r) => ({ ...r, startMs: r.startMs === null ? null : r.startMs + 1000 }))),
  });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.killedPids, f.procs.size, existsSync(f.file)], [[DAEMON], 0, false]);
});

test('a listing start exactly 2000 ms after the recorded one is the same process and is ended [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START + 2000)]], status: NOT_RUNNING });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.killedPids, existsSync(f.file)], [[DAEMON], false]);
});

test('acceptance 8: a pid of the record that now belongs to a process started 2001 ms later counts as ended and is not ended by the adapter [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START + 2001)]], status: NOT_RUNNING });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.killed, f.procs.has(DAEMON), existsSync(f.file), result.daemonEnded], [[], true, false, true]);
});

test('a pid of the record now held by a process started 2001 ms earlier is not ended and the stop keeps the record as daemon-unreachable [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START - 2001)]], status: NOT_RUNNING });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [], before]);
});

test('acceptance 9: a pid whose listing row has no start time is not ended, the stop is daemon-unreachable and the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, null)]], status: running(DAEMON, DAEMON_DATE) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [], before]);
});

test('F1: a descendant whose row has no start time, and its own child, receive no signal; the stop is daemon-unreachable [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, null)], [RENDERER, live(BROWSER, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [DAEMON], before]);
});

test('acceptance 10: a process listing that fails ends nothing, is daemon-unreachable and keeps the record [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: () => 'unknown: the process listing failed (exit 1)' });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes(), f.verbs], ['daemon-unreachable', [], before, ['status', 'stop']]);
});

test('a listing that fails only on its second call: the identified daemon is still ended, then daemon-unreachable and the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n === 2 ? 'unknown: the process listing timed out after 10000 ms' : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.procs.size, f.bytes()], ['daemon-unreachable', [DAEMON], 0, before]);
});

// The wait lists 2 to 151; at NOW + 15000 listing 152 is the fresh one before the signals; the confirmation lists from 153 on,
// every 100 ms, for 5000 ms.

test('F5: a listing that fails in the first round of the end loop sends no signal in that round; the next trusted round signals, and the stop stays unsure [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n === 152 ? 'unknown: the process listing could not be read' : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.counts.listings, f.bytes()], ['daemon-unreachable', [{ pid: DAEMON, at: NOW + 15_100 }], 154, before]);
});

test('F5: a daemon discovered by the first listing while every later listing fails receives no signal: daemon-unreachable [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n > 1 ? 'unknown: the process listing could not be read' : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.counts.listings, f.bytes()], ['daemon-unreachable', [], 201, before]);
});

test('F5: a pid the fresh listing before the signals shows with a start 2001 ms later is another process and receives no signal', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, listing: (n, rows) => (n === 152 ? rows.map((r) => ({ ...r, startMs: DAEMON_START + 2001 })) : rows) });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.killed, f.counts.listings, existsSync(f.file)], [[], 152, false]);
});

test('F3: a listing that fails for the whole confirmation bound is daemon-unreachable at the bound and the record stays [R31]', async () => {
  let last = 0;
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n > 152 ? (last = n, 'unknown: the process listing could not be read') : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), last, f.now(), f.bytes()], ['daemon-unreachable', [DAEMON], 201, NOW + 20_000, before]);
});

test('a killed pid still listed in the first confirmation listing and gone in the third is confirmed, and the record is removed after the third', async () => {
  const seenRecord: boolean[] = [];
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON],
    listing: (n, rows) => {
      if (n > 152) seenRecord.push(existsSync(f.file));
      return n >= 155 ? rows.filter((r) => r.pid !== DAEMON) : rows;
    },
  });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.killedPids, f.counts.listings, seenRecord, existsSync(f.file)], [[DAEMON], 155, [true, true, true], false]);
});

test('a killed pid listed for the whole confirmation bound is daemon-unreachable at exactly the bound, the record bytes unchanged [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.now(), f.counts.listings, f.bytes()], ['daemon-unreachable', NOW + 20_000, 201, before]);
});

test('the confirmation checks its bound after each listing too: a listing that takes the whole bound ends it with no further sleep [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON], platform: 'win32', listingMs: (n) => (n === 153 ? 5000 : 0) });
  const out = await failure(stopSession(f.deps, ID));
  // The slow listing starts at NOW + 15100, after the end loop's first sleep, and passes the bound: no sleep follows it.
  assert.deepEqual([out.cls, f.counts.sleeps, f.counts.listings, f.now()], ['daemon-unreachable', 151, 153, NOW + 20_100]);
});

test('F3: a confirmation listing that fails once stays unsure even when the next shows the pid gone: daemon-unreachable, bytes unchanged [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n === 153 ? 'unknown: the process listing timed out after 10000 ms' : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.counts.listings, f.bytes()], ['daemon-unreachable', [DAEMON], 154, before]);
});

test('F3: a confirmation row without a start time stays unsure even when the next listing shows the pid gone: daemon-unreachable, bytes unchanged [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON],
    listing: (n, rows) => (n === 153 ? rows.map((r) => ({ ...r, startMs: null })) : n > 153 ? [] : rows),
  });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.counts.listings, f.bytes()], ['daemon-unreachable', [DAEMON], 154, before]);
});

test('a killed pid that the confirmation finds held by another process (a start 5000 ms later) counts as ended', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON],
    listing: (n, rows) => (n > 152 ? rows.map((r) => ({ ...r, startMs: DAEMON_START + 5000 })) : rows),
  });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.killedPids, f.counts.listings, existsSync(f.file)], [[DAEMON], 153, false]);
});

test('the confirmation makes no listing when nothing was killed: the wait listing that showed the set ended is the confirmation', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON, BROWSER] });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.killedPids, f.counts.listings, f.counts.sleeps, existsSync(f.file)], [[], 2, 0, false]);
});

/** A listing whose rows each have one field replaced by its text, outside the row form. */
const asText = (field: 'pid' | 'ppid' | 'startMs') => (_n: number, rows: ProcessRow[]) => rows.map((r) => ({ ...r, [field]: String(r[field]) }) as unknown as ProcessRow);

test('a listing row whose start time is text, not a number, is a failed listing: daemon-unreachable, nothing ended [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, listing: asText('startMs') });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('a listing row whose pid is text, not a number, is a failed listing: daemon-unreachable and the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, listing: asText('pid') });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, existsSync(f.file)], ['daemon-unreachable', true]);
});

test('a listing row whose parent pid is text, not a number, is a failed listing: daemon-unreachable and the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: NOT_RUNNING, stopEnds: [DAEMON], listing: asText('ppid') });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, existsSync(f.file)], ['daemon-unreachable', true]);
});

test('a daemon alive in the first listing whose row later has no start time is not ended: daemon-unreachable, the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, listing: (n, rows) => (n === 1 ? rows : rows.map((r) => ({ ...r, startMs: null }))) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('the wait checks its bound after each listing too: a listing that takes the whole bound is followed by the kill, not a sleep', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, platform: 'win32', listingMs: (n) => (n === 2 ? 15_000 : 0) });
  await stopSession(f.deps, ID);
  // No sleep comes between the slow wait listing and the signal; the one sleep is the end loop's, after the signal.
  assert.deepEqual([f.killed, f.counts.sleeps], [[{ pid: DAEMON, at: NOW + 15_000 }], 1]);
});

test('a listing that names one pid twice is a failed listing: daemon-unreachable, nothing ended [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, listing: (_n, rows) => [...rows, ...rows] });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('acceptance 11: a pid that stays alive after the kill is daemon-unreachable, the detail names the pid and the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, out.detail.includes(String(DAEMON)), f.kills(), f.bytes()], ['daemon-unreachable', true, [DAEMON], before]);
});

// --- R20 with R31: what the status call may put in the stop set ---

test('acceptance 6: a status that exits 1 is not read: the record daemon is ended, the daemon it names is not, daemon-unreachable, the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [REPLACEMENT, live(1, LATER_START)]], status: { ...running(REPLACEMENT, LATER_DATE), exitCode: 1 } });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [DAEMON], before]);
});

test('acceptance 6: a status that cannot be parsed: the record daemon is ended, daemon-unreachable with no tool text, the record stays [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: { stdout: `${TOOL_TEXT}\n`, stderr: TOOL_TEXT } });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, out.detail.includes(TOOL_TEXT), f.kills(), f.bytes()], ['daemon-unreachable', false, [DAEMON], before]);
});

test('a status with exit code 0 and a signal is not read: the daemon it names is not ended and the stop is daemon-unreachable [R31]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)]], status: { ...running(REPLACEMENT, LATER_DATE), signal: 'SIGTERM' } });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('a status that passes its bound is daemon-unreachable and the daemon its output names is not ended [R31]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)]], status: { ...running(REPLACEMENT, LATER_DATE), timedOut: true, exitCode: null } });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('a status whose running lines are on standard error only is not read from there: daemon-unreachable, nothing ended [R31]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)]], status: { stdout: '', stderr: running(REPLACEMENT, LATER_DATE).stdout! } });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test("a status naming another session's socket never puts that daemon in the stop set: daemon-unreachable, the record stays [R31]", async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)]], status: running(REPLACEMENT, LATER_DATE, { socket: `C:\\Temp\\chrome-devtools-mcp-${OTHER_ID}-tester\\server.sock` }) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('F2: a replacement the tool started itself (args ["--viaCli"]) with a failing stop command is ended with its descendant, confirmed, the record removed [R20]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)], [CHILD, live(REPLACEMENT, LATER_START)]], status: running(REPLACEMENT, LATER_DATE, { args: ['--viaCli'] }), stop: { exitCode: 1 } });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.procs.size, existsSync(f.file), result.daemonPids], [[REPLACEMENT, CHILD], 0, false, [DAEMON, REPLACEMENT]]);
});

test('F2: a "--viaCli" daemon on the socket of another session with a failing stop command is not signalled and the stop is unsure [R31]', async () => {
  const f = fixture({
    procs: [[REPLACEMENT, live(1, LATER_START)], [CHILD, live(REPLACEMENT, LATER_START)]], stop: { exitCode: 1 },
    status: running(REPLACEMENT, LATER_DATE, { args: ['--viaCli'], socket: `C:\\Temp\\chrome-devtools-mcp-${OTHER_ID}-tester\\server.sock` }),
  });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.procs.size, f.bytes()], ['daemon-unreachable', [], 2, before]);
});

test('a status whose start-date is not an ISO time is daemon-unreachable and its pid is not ended [R31]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START)]], status: running(REPLACEMENT, '2026-11-30T09:30:00Z') });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, existsSync(f.file)], ['daemon-unreachable', [], true]);
});

test('on linux a status daemon whose listing start differs from its converted start-date by more than 2000 ms is not ended and the stop is unsure [R31]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START + 2001)]], status: running(REPLACEMENT, LATER_DATE), stopEnds: [] });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed], ['daemon-unreachable', []]);
});

test('on win32 a status daemon whose listing start differs from its start-date by more than 2000 ms is another process and is not ended [R31]', async () => {
  const f = fixture({ procs: [[REPLACEMENT, live(1, LATER_START + 2001)]], status: running(REPLACEMENT, LATER_DATE), stopEnds: [], platform: 'win32' });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.killed, result.daemonEnded], [[], true]);
});

// --- never end what is not in the stop set ---

test('the current process, pid 1 and pid 0 are never ended, even as descendants of the daemon, nor is a child of the current process; the stop is unsure', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [process.pid, live(DAEMON, DAEMON_START)], [CHILD, live(process.pid, DAEMON_START)], [1, live(DAEMON, DAEMON_START)], [0, live(DAEMON, DAEMON_START)]],
    status: running(DAEMON, DAEMON_DATE),
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.procs.has(CHILD)], ['daemon-unreachable', [DAEMON], true]);
});

test('a status that names the current process never puts it in the stop set: daemon-unreachable, nothing ended', async () => {
  const f = fixture({ record: { daemon: null }, procs: [[process.pid, live(1, LATER_START)]], status: running(process.pid, LATER_DATE) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed], ['daemon-unreachable', []]);
});

test('a record whose daemon pid is the current process listed inside the tolerance gets no signal: daemon-unreachable, the bytes stay', async () => {
  const f = fixture({ record: { daemon: { pid: process.pid, startMs: DAEMON_START, startDate: DAEMON_DATE } }, procs: [[process.pid, live(1, DAEMON_START)]], status: NOT_RUNNING });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.verbs, f.killed, f.bytes()], ['daemon-unreachable', ['status', 'stop'], [], before]);
});

test('a process that is not the daemon or its descendant is not ended', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [CHILD, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE) });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.procs.has(CHILD)], [[DAEMON], true]);
});

test('a cycle in the parent links of a listing ends the walk: each pid of the cycle is ended once', async () => {
  const f = fixture({ procs: [[DAEMON, live(RENDERER, DAEMON_START)], [BROWSER, live(DAEMON, DAEMON_START)], [RENDERER, live(BROWSER, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE) });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), result.browserPids], [[DAEMON, BROWSER, RENDERER], [BROWSER, RENDERER]]);
});

test('a listing of 100000 rows, a chain of descendants of the daemon, is read and the stop ends inside a second', async () => {
  const chain: Array<[number, Proc]> = Array.from({ length: 100_000 }, (_v, i) => [BASE + 10 + i, live(i === 0 ? DAEMON : BASE + 9 + i, BROWSER_START)]);
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], ...chain], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON, ...chain.map(([pid]) => pid)] });
  const started = performance.now();
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([result.browserPids.length, existsSync(f.file), performance.now() - started < 1000], [100_000, false, true]);
});

// --- inputs and the lock ---

test('a session id that is not a lower-case UUID is refused before any call', async () => {
  const f = fixture();
  const out = await failure(stopSession(f.deps, ID.toUpperCase()));
  assert.deepEqual([out.cls, f.verbs, f.counts.listings], ['refused', [], 0]);
});

test('a session with no record is refused and nothing is run', async () => {
  const f = fixture({ record: null });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.verbs, f.counts.listings], ['refused', [], 0]);
});

test('a record that does not parse is internal, nothing is run, its bytes stay and the detail holds none of its text', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]] });
  writeFileSync(f.file, TOOL_TEXT);
  const out = await failure(stopLocked(f.deps, { ...f.record }));
  assert.deepEqual([out.cls, out.detail.includes('tool-text'), f.verbs, f.killed, f.bytes()], ['internal', false, [], [], TOOL_TEXT]);
});

test('a record whose session id is not its file name is internal, nothing is run and its bytes stay', async () => {
  const f = fixture({ record: { sessionId: OTHER_ID }, procs: [[DAEMON, live(1, DAEMON_START)]] });
  const before = f.bytes();
  const out = await failure(stopLocked(f.deps, { ...f.record, sessionId: ID }));
  assert.deepEqual([out.cls, f.verbs, f.killed, f.bytes()], ['internal', [], [], before]);
});

test('acceptance 12: two concurrent stopSession calls of one session do not overlap, and the second finds no record [R20]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON], callMs: 20 });
  const [a, b] = await Promise.allSettled([stopSession(f.deps, ID), stopSession(f.deps, ID)]);
  const second = b.status === 'rejected' && b.reason instanceof WebError ? b.reason.failureClass : 'resolved';
  assert.deepEqual([a.status, second, f.verbs, f.counts.maxActive], ['fulfilled', 'refused', ['status', 'stop'], 1]);
});

// --- R3 decision 1: one signal per identified pid (F1, F4), edges by start time (F6), ownership (F2), the entry (F7, F8) ---

test('F4: each identified pid receives one SIGKILL of its own, in set order: the daemon, then its descendants breadth first [R20]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)], [RENDERER, live(BROWSER, BROWSER_START)]],
    status: running(DAEMON, DAEMON_DATE), stop: { exitCode: 1 },
  });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.signals], [[DAEMON, BROWSER, RENDERER], ['SIGKILL', 'SIGKILL', 'SIGKILL']]);
});

test('F6: a process whose ppid names the daemon but which started more than 2000 ms before it is not followed and receives no signal', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [CHILD, live(DAEMON, DAEMON_START - 2001)]], status: running(DAEMON, DAEMON_DATE) });
  const result = await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.procs.has(CHILD), result.browserPids, existsSync(f.file)], [[DAEMON], true, [], false]);
});

test('F6: a child that started exactly 2000 ms before the daemon is inside the tolerance and is followed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [CHILD, live(DAEMON, DAEMON_START - 2000)]], status: running(DAEMON, DAEMON_DATE) });
  await stopSession(f.deps, ID);
  assert.deepEqual(f.kills(), [DAEMON, CHILD]);
});

test('F6: a recorded browser orphaned as on Windows (its ppid still names the ended daemon) is signalled by its own identity, and its child as its descendant', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[BROWSER, live(DAEMON, BROWSER_START)], [RENDERER, live(BROWSER, BROWSER_START)]], status: NOT_RUNNING });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.procs.has(RENDERER)], [[BROWSER, RENDERER], false]);
});

test('a signal that throws makes the stop unsure: daemon-unreachable, the record bytes unchanged [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), signalThrows: [DAEMON] });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [DAEMON], before]);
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

test('F7: stopSession of a record whose file is A but which names B is internal: no runner call or listing, both records unchanged, B untouched', async () => {
  const f = fixture({ record: { sessionId: OTHER_ID }, procs: [[REPLACEMENT, live(1, LATER_START)]] });
  const other = sessionRecordPath(f.deps.stateRoot, OTHER_ID);
  writeFileSync(other, JSON.stringify({ ...f.record, sessionId: OTHER_ID, daemon: { pid: REPLACEMENT, startMs: LATER_START, startDate: LATER_DATE } }));
  const [beforeA, beforeB] = [f.bytes(), readFileSync(other, 'utf8')];
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.verbs, f.counts.listings, f.killed, f.bytes(), readFileSync(other, 'utf8')], ['internal', [], 0, [], beforeA, beforeB]);
});

test('F8: stopSession of a malformed record is internal and no error text, detail, stack or cause holds the record text', async () => {
  const f = fixture();
  const marker = 'zq7x';
  writeFileSync(f.file, `${marker}-record-text`);
  let err: unknown;
  await stopSession(f.deps, ID).catch((e: unknown) => (err = e));
  const e = err as WebError;
  const texts = [e.message, String(e), e.stack ?? '', String((e as { cause?: unknown }).cause ?? '')];
  assert.deepEqual([e instanceof WebError ? e.failureClass : 'not a WebError', texts.some((t) => t.includes(marker)), f.verbs, f.bytes()], ['internal', false, [], `${marker}-record-text`]);
});

/** Identities a caller could pass from memory that the stop refuses, each as `internal` before any call. */
const BAD_IDENTITIES: Array<[string, (i: StopIdentity) => StopIdentity]> = [
  ['an upper-case session id', (i) => ({ ...i, sessionId: ID.toUpperCase() })],
  ['a daemon pid 0', (i) => ({ ...i, daemon: { pid: 0, startMs: DAEMON_START } })],
  ['a negative daemon pid', (i) => ({ ...i, daemon: { pid: -3, startMs: DAEMON_START } })],
  ['a daemon pid that is not an integer', (i) => ({ ...i, daemon: { pid: 1.5, startMs: DAEMON_START } })],
  ['a daemon start that is NaN', (i) => ({ ...i, daemon: { pid: DAEMON, startMs: Number.NaN } })],
  ['a daemon start that is infinite', (i) => ({ ...i, daemon: { pid: DAEMON, startMs: Number.POSITIVE_INFINITY } })],
  ['a browser start that is NaN', (i) => ({ ...i, browsers: [{ pid: BROWSER, startMs: Number.NaN }] })],
];
for (const [what, change] of BAD_IDENTITIES) {
  test(`stopLocked refuses an identity with ${what} as internal before any call`, async () => {
    const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]] });
    const before = f.bytes();
    const out = await failure(stopLocked(f.deps, change({ ...f.record })));
    assert.deepEqual([out.cls, f.verbs, f.counts.listings, f.killed, f.bytes()], ['internal', [], 0, [], before]);
  });
}

test('F5: a round whose listing shows the pid without a start time sends it no signal; the next trusted round does, and the stop stays unsure [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, listing: (n, rows) => (n === 152 ? rows.map((r) => ({ ...r, startMs: null })) : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [{ pid: DAEMON, at: NOW + 15_100 }], before]);
});

test('stopLocked looks up a record on disk whose daemon pid is the current process, even when the identity holds none: no signal, unsure', async () => {
  const f = fixture({ record: { daemon: { pid: process.pid, startMs: DAEMON_START, startDate: DAEMON_DATE } }, procs: [[process.pid, live(1, DAEMON_START)]] });
  const before = f.bytes();
  const out = await failure(stopLocked(f.deps, { ...f.record, daemon: null }));
  assert.deepEqual([out.cls, f.verbs, f.killed, f.bytes()], ['daemon-unreachable', ['status', 'stop'], [], before]);
});

// --- slow POSIX listings: `ps` gives a start as the clock before the listing minus whole elapsed seconds ---

test('a POSIX discovery listing that takes 4 s has no start time to trust: the stop is unsure; later trusted listings record and end the session [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), listingMs: (n) => (n === 1 ? 4000 : 0) });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), recordBrowsers(f)], ['daemon-unreachable', [DAEMON, BROWSER], [BROWSER]]);
});

test('a POSIX discovery listing of 2.5 s whose derived starts lag by up to 2.4 s cannot read a live browser as ended: no signal, unsure [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON],
    listingMs: (n) => (n === 1 ? 2500 : 0),
    listing: (n, rows) => (n === 1 ? rows.map((r) => ({ ...r, startMs: r.startMs! - (r.pid === DAEMON ? 1600 : 2400) })) : rows),
  });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.procs.has(BROWSER), f.bytes()], ['daemon-unreachable', [], true, before]);
});

test('a POSIX listing that is slow in the first round of the end loop sends no signal in that round; the stop is unsure [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listingMs: (n) => (n === 152 ? 4000 : 0) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [{ pid: DAEMON, at: NOW + 19_100 }], before]);
});

test('a POSIX listing that is slow only during the confirmation leaves the stop unsure: daemon-unreachable, the record bytes unchanged [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON],
    listingMs: (n) => (n === 153 ? 4000 : 0), listing: (n, rows) => (n >= 154 ? rows.filter((r) => r.pid !== DAEMON) : rows),
  });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [DAEMON], before]);
});

test('a fast POSIX listing (100 ms each) keeps its start times: the daemon is signalled, confirmed and the record removed', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listingMs: () => 100 });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

test('a win32 listing that takes 4 s keeps its start times (the creation date does not depend on the listing time): the stop completes', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), platform: 'win32', listingMs: (n) => (n === 1 || n === 152 ? 4000 : 0) });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

test('a POSIX listing that takes exactly 500 ms keeps its start times: the stop completes', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listingMs: () => 500 });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

test('a POSIX listing that takes 501 ms has no start time to trust: no signal, daemon-unreachable, the record bytes unchanged [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listingMs: () => 501 });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [], before]);
});

test('the default listing on the injected platform linux runs ps through the runner, and its derived starts identify the daemon', async () => {
  // A real ps lists at least itself; the table keeps one unrelated process so the listing is never empty.
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [CHILD, live(1, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), defaultListing: true });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.counts.ps > 0, f.counts.npm, f.bytes()], [[DAEMON], true, 0, undefined]);
});

// --- R3 decision 2: reuse by the current process (F9), the set grows at every listing (F10), the record keeps what a retry needs (F11) ---

/** A listing row of a process the fixture table does not hold. */
const row = (pid: number, ppid: number, startMs: number): ProcessRow => ({ pid, ppid, startMs, cpuMs: 0, command: TOOL_TEXT });
/** The browser pids the record holds now. */
const recordBrowsers = (f: { bytes: () => string | undefined }): number[] => (JSON.parse(f.bytes() ?? '{"browsers":[]}') as DevtoolsSession).browsers.map((b) => b.pid);

test('F9: a recorded daemon pid now held by the current process with a later start counts as ended; the browser is still ended and the record removed [R31]', async () => {
  const f = fixture({ record: { daemon: { pid: process.pid, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[process.pid, live(1, NOW)], [BROWSER, live(1, BROWSER_START)]], status: NOT_RUNNING });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[BROWSER], undefined]);
});

test('F9: a recorded browser pid now held by the current process with a later start counts as ended; the daemon is still ended and the record removed [R31]', async () => {
  const f = fixture({ record: { browsers: [{ pid: process.pid, startMs: BROWSER_START }] }, procs: [[DAEMON, live(1, DAEMON_START)], [process.pid, live(1, NOW)]], status: running(DAEMON, DAEMON_DATE) });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

test('F9: a recorded daemon pid held by the current process inside the tolerance gets no signal and the stop is unsure; the browser is still ended [R31]', async () => {
  const f = fixture({ record: { daemon: { pid: process.pid, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[process.pid, live(1, DAEMON_START)], [BROWSER, live(1, BROWSER_START)]], status: NOT_RUNNING });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [BROWSER], before]);
});

test('F9: a recorded daemon pid 1 now held by a process started later counts as ended; the browser is still ended and the record removed [R31]', async () => {
  const f = fixture({ record: { daemon: { pid: 1, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[1, live(0, NOW)], [BROWSER, live(1, BROWSER_START)]], status: NOT_RUNNING });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[BROWSER], undefined]);
});

test('F9: a recorded daemon pid 1 listed inside the tolerance gets no signal and the stop is unsure; the browser is still ended [R31]', async () => {
  const f = fixture({ record: { daemon: { pid: 1, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[1, live(0, DAEMON_START)], [BROWSER, live(1, BROWSER_START)]], status: NOT_RUNNING });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [BROWSER], before]);
});

test('F10: a browser that first appears in the second wait listing while the tool stop fails is signalled after the bound, confirmed, and the record removed [R20]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stop: { exitCode: 1 },
    listing: (n, rows) => {
      if (n !== 2) return rows;
      f.procs.set(BROWSER, live(DAEMON, BROWSER_START));
      return [...rows, row(BROWSER, DAEMON, BROWSER_START)];
    },
  });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.counts.listings, f.procs.size, f.bytes()], [[DAEMON, BROWSER], 153, 0, undefined]);
});

test('F11: a stop that cannot end a browser found late keeps it in the record, and a second stopSession ends it through the record alone and removes the record [R20]', async () => {
  const survivors = [BROWSER];
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stop: { exitCode: 1 }, survivors,
    listing: (n, rows) => {
      if (n !== 2) return rows;
      f.procs.set(BROWSER, live(DAEMON, BROWSER_START));
      return [...rows, row(BROWSER, DAEMON, BROWSER_START)];
    },
  });
  const first = await failure(stopSession(f.deps, ID));
  const kept = recordBrowsers(f);
  survivors.length = 0;
  await stopSession(f.deps, ID);
  assert.deepEqual([first.cls, kept, f.kills(), f.bytes()], ['daemon-unreachable', [BROWSER], [DAEMON, BROWSER, BROWSER], undefined]);
});

test('the loop: a child that appears only in the listing after the first round of signals is signalled in the second round [R20]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON],
    listing: (n, rows) => {
      if (n === 153) {
        f.procs.set(CHILD, live(DAEMON, LATER_START));
        return [...rows, row(CHILD, DAEMON, LATER_START)];
      }
      return n >= 154 ? rows.filter((r) => r.pid !== DAEMON) : rows;
    },
  });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.counts.listings, f.bytes()], [[DAEMON, CHILD], 154, undefined]);
});

test('the loop: a daemon that spawns a new child at every listing ends as unsure at the bound, every child signalled, named and held by the record [R31]', async () => {
  const spawned: number[] = [];
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON],
    listing: (n, rows) => {
      if (n < 152) return rows;
      const pid = BASE + 1000 + n;
      spawned.push(pid);
      f.procs.set(pid, live(DAEMON, LATER_START));
      return [...rows, row(pid, DAEMON, LATER_START)];
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), recordBrowsers(f), spawned.every((p) => out.detail.includes(String(p))), f.counts.listings], ['daemon-unreachable', [DAEMON, ...spawned], spawned, true, 201]);
});

test('the loop: a child that appears and ends between two listings needs no signal and does not block the removal [R20]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n === 5 ? [...rows, row(CHILD, DAEMON, LATER_START)] : rows) });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

test('the write: the record holds a new descendant before the first signal is sent [R20]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), stop: { exitCode: 1 } });
  const before = recordBrowsers(f);
  await stopSession(f.deps, ID);
  const atFirst = (JSON.parse(f.atSignal[0]!) as DevtoolsSession).browsers;
  assert.deepEqual([before, atFirst, f.kills()], [[], [{ pid: BROWSER, startMs: BROWSER_START }], [DAEMON, BROWSER]]);
});

test('the write: a write that fails sends no signal and leaves the stop unsure, the record as the failure left it [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE),
    listing: (n, rows) => {
      if (n === 1) writeFileSync(f.file, '{"not":"a record"}');
      return rows;
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [], '{"not":"a record"}']);
});

test('the write: an identity the record holds already is not added again; the bytes at the first signal are the bytes before [R20]', async () => {
  const f = fixture({ record: { browsers: [{ pid: BROWSER, startMs: BROWSER_START }] }, procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE) });
  const before = f.bytes();
  await stopSession(f.deps, ID);
  assert.deepEqual([f.atSignal[0], f.kills()], [before, [DAEMON, BROWSER]]);
});

test('the write: with nothing new found the record is byte-identical at the signal', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE) });
  const before = f.bytes();
  await stopSession(f.deps, ID);
  assert.deepEqual([f.atSignal, f.kills()], [[before], [DAEMON]]);
});

/** Well-formed identities whose pid the stop never signals: looked up, not refused (rule G). */
const EXCLUDED_IDENTITIES: Array<[string, (i: StopIdentity) => StopIdentity]> = [
  ['a daemon pid 1', (i) => ({ ...i, daemon: { pid: 1, startMs: DAEMON_START } })],
  ['a daemon pid of the current process', (i) => ({ ...i, daemon: { pid: process.pid, startMs: DAEMON_START } })],
  ['a browser pid of the current process', (i) => ({ ...i, browsers: [{ pid: process.pid, startMs: BROWSER_START }] })],
];
for (const [what, change] of EXCLUDED_IDENTITIES) {
  test(`stopLocked looks up an identity with ${what}: the stop runs, that pid (not listed) counts as ended, the daemon is ended`, async () => {
    const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING });
    await stopLocked(f.deps, change({ ...f.record }));
    assert.deepEqual([f.verbs, f.kills(), f.bytes()], [['status', 'stop'], [DAEMON], undefined]);
  });
}

test('the write: a descendant the discovery listing finds is in the record before the tool stop command runs [R20]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), stopEnds: [DAEMON, BROWSER] });
  await stopSession(f.deps, ID);
  const atStop = (JSON.parse(f.atStop[0]!) as DevtoolsSession).browsers;
  assert.deepEqual([atStop, f.killed, f.bytes()], [[{ pid: BROWSER, startMs: BROWSER_START }], [], undefined]);
});

test('the write: a browser found in a wait listing is in the record although every listing of the end loop fails [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), stop: { exitCode: 1 },
    listing: (n, rows) => {
      if (n >= 152) return 'unknown: the process listing could not be read';
      if (n !== 2) return rows;
      f.procs.set(BROWSER, live(DAEMON, BROWSER_START));
      return [...rows, row(BROWSER, DAEMON, BROWSER_START)];
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, recordBrowsers(f)], ['daemon-unreachable', [], [BROWSER]]);
});

// --- the process clock: on a platform other than win32 a start is read against the time since boot, not the wall clock ---

/** A session recorded at process time; the daemon and its browser stay alive through the tool's stop. */
const clockSession = (setup: Partial<Setup>) => fixture({
  procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)], [CHILD, live(1, BROWSER_START)]],
  status: NOT_RUNNING, defaultListing: true, ...setup,
});

test('the wall clock set forward by 4 s after the session was recorded: on linux the daemon and browser are identified, signalled and confirmed, then the record is removed', async () => {
  const f = clockSession({ wallShift: 4000 });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.atSignal.every((b) => b !== undefined), f.bytes()], [[DAEMON, BROWSER], true, undefined]);
});

test('the wall clock set forward by one hour after the session was recorded: on linux the daemon and browser are identified, signalled and confirmed, then the record is removed', async () => {
  const f = clockSession({ wallShift: 3_600_000 });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.atSignal.every((b) => b !== undefined), f.bytes()], [[DAEMON, BROWSER], true, undefined]);
});

test('the wall clock set back by 4 s after the session was recorded: on linux the daemon and browser are identified, signalled and confirmed, then the record is removed', async () => {
  const f = clockSession({ wallShift: -4000 });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.atSignal.every((b) => b !== undefined), f.bytes()], [[DAEMON, BROWSER], true, undefined]);
});

test('the wall clock set back by 4 s: on linux a status daemon whose start-date now converts 4 s late is not read as ended; the stop is unsure [R31]', async () => {
  const f = fixture({ record: { daemon: null }, procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), wallShift: -4000 });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.killed, f.bytes()], ['daemon-unreachable', [], before]);
});

test('win32 with the wall clock set forward by 4 s between two listings: the stop completes unchanged', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), platform: 'win32', listing: (n, rows) => ((n === 5 ? (f.clock.wallShift += 4000) : 0), rows) });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

test('every listing of the stop receives the process clock, not the wall clock', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING });
  f.deps.processNow = () => 4242;
  await stopSession(f.deps, ID);
  assert.deepEqual([f.clock.listArgs.length, f.clock.listArgs.every((a) => a === 4242), f.kills()], [f.counts.listings, true, [DAEMON]]);
});

test('the listing trust rule measures the duration on the wall clock it is given, not on the process clock', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING });
  let p = NOW;
  f.deps.processNow = () => (p += 10_000);
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), f.bytes()], [[DAEMON], undefined]);
});

// --- guards of attempt 5 ---

test('a descendant whose start moves by 1000 ms between listings stays one identity and is signalled once [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: NOT_RUNNING, stop: { exitCode: 1 },
    listing: (n, rows) => (n === 1 ? rows : rows.map((r) => ({ ...r, startMs: r.startMs! + 1000 }))),
  });
  await stopSession(f.deps, ID);
  assert.deepEqual([f.kills(), recordBrowsers(f), f.bytes()], [[DAEMON, BROWSER], [], undefined]);
});

test('a record rewritten to name another session during the stop is not written to: the stop is unsure and the bytes stay as rewritten [R31]', async () => {
  let foreign = '';
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE),
    listing: (n, rows) => {
      if (n === 1) {
        foreign = JSON.stringify({ ...f.record, sessionId: OTHER_ID });
        writeFileSync(f.file, foreign);
      }
      return rows;
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.bytes() === foreign], ['daemon-unreachable', true]);
});

test('a write that fails once keeps the stop unsure although a later write succeeds and the session is ended [R31]', async () => {
  let good = '';
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE),
    listing: (n, rows) => {
      if (n === 1) {
        good = f.bytes()!;
        writeFileSync(f.file, '{"not":"a record"}');
      }
      if (n === 3) writeFileSync(f.file, good);
      return rows;
    },
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), recordBrowsers(f)], ['daemon-unreachable', [DAEMON, BROWSER], [BROWSER]]);
});

test('a discovery listing that fails keeps the stop unsure although later listings end the session [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), listing: (n, rows) => (n === 1 ? 'unknown: the process listing failed (exit 1)' : rows) });
  const before = f.bytes();
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills(), f.bytes()], ['daemon-unreachable', [DAEMON], before]);
});

test('an end-loop listing that fails and takes past the bound is followed by no sleep [R31]', async () => {
  const f = fixture({
    procs: [[DAEMON, live(1, DAEMON_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON], platform: 'win32',
    listingMs: (n) => (n === 153 ? 5000 : 0), listing: (n, rows) => (n === 153 ? 'unknown: the process listing timed out after 10000 ms' : rows),
  });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.counts.sleeps, f.counts.listings], ['daemon-unreachable', 151, 153]);
});

test('a signal that takes past the end bound stops the round: the next identity gets no signal and the stop is unsure [R31]', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)], [BROWSER, live(DAEMON, BROWSER_START)]], status: running(DAEMON, DAEMON_DATE), survivors: [DAEMON], signalMs: 5000 });
  const out = await failure(stopSession(f.deps, ID));
  assert.deepEqual([out.cls, f.kills()], ['daemon-unreachable', [DAEMON]]);
});

test('the process clock defaults to the time since boot on linux, not the wall clock', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING });
  delete f.deps.processNow;
  await stopSession(f.deps, ID).catch(() => undefined);
  const bootMs = uptime() * 1000;
  assert.deepEqual([f.clock.listArgs.length > 0, f.clock.listArgs.every((a) => Math.abs(a - bootMs) < 60_000)], [true, true]);
});

test('the process clock defaults to the wall clock on win32', async () => {
  const f = fixture({ procs: [[DAEMON, live(1, DAEMON_START)]], status: NOT_RUNNING, platform: 'win32', wallShift: 777 });
  delete f.deps.processNow;
  await stopSession(f.deps, ID);
  assert.deepEqual([f.clock.listArgs[0], f.kills()], [NOW + 777, [DAEMON]]);
});

test('a replacement known only from status is written to the record, on the listing clock, once a listing confirms it [R20]', async () => {
  const f = fixture({ record: { daemon: null }, procs: [[REPLACEMENT, live(1, LATER_START + 1500)]], status: running(REPLACEMENT, LATER_DATE), survivors: [REPLACEMENT] });
  const out = await failure(stopSession(f.deps, ID));
  const held = (JSON.parse(f.bytes()!) as DevtoolsSession).browsers;
  assert.deepEqual([out.cls, f.kills(), held], ['daemon-unreachable', [REPLACEMENT], [{ pid: REPLACEMENT, startMs: LATER_START + 1500 }]]);
});
