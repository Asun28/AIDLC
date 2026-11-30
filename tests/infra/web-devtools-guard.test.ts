// Card T1-WEB-DEVTOOLS-GUARD: guardSession stops a session whose start fails, passes a bound or is interrupted after the
// launch began, from the record and the identity in memory together, and keeps the class of the failure (R21).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ExecReceipt, Runner } from '../../src/probes/exec.ts';
import type { ProcessRow } from '../../src/probes/processes.ts';
import { WebError, type WebSelection } from '../../src/delivery/web.ts';
import * as devtools from '../../src/delivery/web-devtools.ts';
import { sessionRecordPath, startSession, stopSession, type DevtoolsSession, type StartOptions, type StopDeps } from '../../src/delivery/web-devtools.ts';
import { tmpDir } from './helpers.ts';

const ID = '5c4b3a29-1d0e-4f6a-8b7c-2d3e4f5a6b7c';
const NOW = Date.parse('2026-11-30T10:00:00.000Z');
/** Made-up pids, none of them the test process. */
const BASE = process.pid >= 700_000 && process.pid < 900_000 ? 300_000 : 700_000;
const [DAEMON, REPLACEMENT] = [BASE + 1, BASE + 2];
const DAEMON_DATE = '2026-11-30T10:00:01.000Z';
const DAEMON_START = Date.parse(DAEMON_DATE);
const PATTERNS = ['*://localhost:*/*', '*://127.0.0.1:*/*'];
const SELECTION: WebSelection = { package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'fresh', checkedAt: '2026-11-30T08:00:00.000Z' };
const BIN_PARTS = ['registry.npmjs.org', 'chrome-devtools-mcp', '1.14.0', 'node_modules', 'chrome-devtools-mcp', 'build', 'src', 'bin', 'chrome-devtools.js'];
/** Made-up text of the tool: no error may hold it. */
const MARKER = 'guard-canary-7c1d';
/** Each fixture loop throws past these counts, so a loop that does not end fails the test instead of hanging it. */
const MAX = { calls: 300, listings: 400, sleeps: 400, clockReads: 20_000 };

type Status = Partial<ExecReceipt>;
/** A labelled answer of the tool; the label is what the log shows for the call that received it. */
type Answer = [label: string, reply: (startArgs: string[]) => Status];

/** The args array 1.14.0 reports for a daemon launched with `startArgs` (measured order and forms). */
function measuredArgs(startArgs: readonly string[]): string[] {
  const values = (option: string) => startArgs.flatMap((a, i) => (a === option ? [startArgs[i + 1]!] : []));
  return ['--viaCli', '--headless', '--isolated', ...values('--allowedUrlPattern').map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics',
    ...values('--workspace').map((w) => `--filesystem-root=${w}`)];
}
const running = (pid: number): Answer => [`running ${pid}`, (a) => ({
  stdout: `chrome-devtools-mcp daemon is running.\npid=${pid} socket=C:\\Temp\\chrome-devtools-mcp-${ID}-tester\\server.sock start-date=${DAEMON_DATE} version=1.14.0\nargs=${JSON.stringify(measuredArgs(a))}\n`,
})];
const NOT_RUNNING: Answer = ['not running', () => ({ stdout: 'chrome-devtools-mcp daemon is not running.\n' })];
const FAILS: Answer = ['exits 1', () => ({ exitCode: 1, stdout: MARKER, stderr: MARKER })];
const PAST_BOUND: Answer = ['past its bound', () => ({ exitCode: null, timedOut: true, stderr: MARKER })];

interface Setup {
  /** The answer to `start`; exit 0 when not given. */
  start?: Answer;
  /** The answer of `status` call n at index n - 1; not running after the list. */
  status?: Answer[];
  /** Pids listed (parent 1) at the beginning. */
  procs?: number[];
  /** The pids the tool's `stop` ends. */
  stopEnds?: number[];
  /** Runs when the runner receives a call, after the log entry and before the answer. */
  onCall?: (entry: string) => void | Promise<void>;
  /** Runs when the daemon pid is probed, before the probe answers. */
  onProbe?: () => void;
  /** The answer of the probe of the daemon pid; alive with its start time when not given. */
  probe?: { alive: boolean; startMs?: number };
  /** Runs before listing n (from 1) reads the table. */
  beforeList?: (n: number) => void;
  /** Listing n (from 1) fails. */
  listFails?: (n: number) => boolean;
  /** The parent pid of a listed pid; 1 when not given. */
  parents?: Record<number, number>;
}

function receipt(args: string[], partial: Status): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command: process.execPath, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

function fixture(setup: Setup = {}) {
  let mono = 1000;
  const counts = { calls: 0, status: 0, probes: 0, listings: 0, sleeps: 0, clockReads: 0 };
  const procs = new Set<number>(setup.procs ?? []);
  const stateRoot = tmpDir('guard-state-');
  const cacheRoot = tmpDir('guard-cache-');
  const file = sessionRecordPath(stateRoot, ID);
  /** Every call in order, `<verb> <session id> -> <answer label>`, `probe <pid>` or `list`, with the record's bytes at it. */
  const log: Array<{ entry: string; record: string | undefined }> = [];
  const bytes = () => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
  const note = (entry: string) => log.push({ entry, record: bytes() });
  let startArgs: string[] = [];
  const runner: Runner = async (_command, args) => {
    if (++counts.calls > MAX.calls) throw new Error('the fixture stopped a loop that did not end');
    const [verb, id] = [args[1]!, args[1] === 'evaluate_script' ? args.at(-1)! : args[3]!];
    let label = 'exits 0';
    let reply: Status = {};
    if (verb === 'start') {
      startArgs = args.slice(2);
      const [l, r] = setup.start ?? ['exits 0', () => ({})];
      [label, reply] = [l, r(startArgs)];
    } else if (verb === 'stop') {
      for (const pid of setup.stopEnds ?? []) procs.delete(pid);
    } else if (verb === 'evaluate_script') {
      // Card T1-WEB-DEVTOOLS-ALLOW-URL: the two probe calls after the launch; the first request is blocked as offline, the
      // second, to an allowed address, is refused (measured, Chrome 158, 1.14.0).
      [label, reply] = ++counts.probes === 1 ? ['offline', { stdout: 'net::ERR_INTERNET_DISCONNECTED' }] : ['refused', { stdout: 'net::ERR_CONNECTION_REFUSED' }];
    } else {
      const [l, r] = setup.status?.[counts.status++] ?? NOT_RUNNING;
      [label, reply] = [l, r(startArgs)];
    }
    const entry = `${verb} ${id} -> ${label}`;
    note(entry);
    await setup.onCall?.(entry);
    return receipt(args, reply);
  };
  const deps: StopDeps & { onInterrupt?: (deliver: (error: unknown) => void) => void } = {
    runner,
    now: () => NOW,
    probe: async (pid) => {
      if (pid === process.pid) return { alive: true, startMs: NOW - 60_000 };
      note(`probe ${pid}`);
      setup.onProbe?.();
      return setup.probe ?? { alive: true, startMs: DAEMON_START };
    },
    cacheRoot,
    stateRoot,
    env: { PATH: 'x' },
    limits: { lockPollMs: 5 },
    listProcesses: async () => {
      if (++counts.listings > MAX.listings) throw new Error('the fixture stopped a loop that did not end');
      setup.beforeList?.(counts.listings);
      note('list');
      if (setup.listFails?.(counts.listings)) return 'unknown: the process listing failed (exit 1)';
      return [...procs].map((pid): ProcessRow => ({ pid, ppid: setup.parents?.[pid] ?? 1, startMs: DAEMON_START, cpuMs: 0, command: MARKER }));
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
  const binFile = path.join(cacheRoot, ...BIN_PARTS);
  mkdirSync(path.dirname(binFile), { recursive: true });
  writeFileSync(binFile, '');
  const options: StartOptions = { selection: SELECTION, binFile, workspace: tmpDir('guard-ws-'), allowedUrlPatterns: PATTERNS, userName: 'tester', uid: -1, newSessionId: () => ID };
  /** The entries of the log after the first one that starts with `head`. */
  const after = (head: string): string[] => {
    const at = log.findIndex((e) => e.entry.startsWith(head));
    assert.ok(at >= 0, `no log entry starts with ${head}`);
    return log.slice(at + 1).map((e) => e.entry);
  };
  /** The record as it was when the tool's `stop` call arrived. */
  const atStop = (): DevtoolsSession | undefined => {
    const at = log.find((e) => e.entry.startsWith('stop '));
    return at?.record === undefined ? undefined : (JSON.parse(at.record) as DevtoolsSession);
  };
  /** The pids in `browsers` of the record at listing n (from 1); undefined when there was no record. */
  const heldAtList = (n: number): number[] | undefined => {
    const at = log.filter((e) => e.entry === 'list')[n - 1];
    return at?.record === undefined ? undefined : (JSON.parse(at.record) as DevtoolsSession).browsers.map((b) => b.pid).sort((a, b) => a - b);
  };
  const lockFile = path.join(path.dirname(file), `${ID}.op.json`);
  return { deps, options, file, lockFile, log, procs, bytes, after, atStop, heldAtList };
}

/** The stop of a session whose tool stop ends the daemon: status names it, the tool's stop runs, two status calls say none runs. */
const stopOf = (pid: number) => [`status ${ID} -> running ${pid}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> not running`, 'list', `status ${ID} -> not running`];

/** The record a launch writes first, as the identity of a guard that a test runs directly. */
function firstRecord(f: ReturnType<typeof fixture>, daemon: DevtoolsSession['daemon']): DevtoolsSession {
  const record: DevtoolsSession = {
    sessionId: ID, package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'fresh', checkedAt: SELECTION.checkedAt, binFile: f.options.binFile,
    workspace: f.options.workspace, captureDir: path.join(f.deps.cacheRoot, 'captures', ID), allowedUrlPatterns: PATTERNS, userName: 'tester', uid: -1,
    startedAt: new Date(NOW).toISOString(), daemon, browsers: [],
  };
  mkdirSync(path.dirname(f.file), { recursive: true });
  writeFileSync(f.file, JSON.stringify(record));
  return record;
}

/** The error a promise rejects with. */
async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  assert.fail('the call did not throw');
}
/** The class and detail of a WebError rejection. */
async function failure(promise: Promise<unknown>): Promise<{ cls: string; detail: string }> {
  const err = await rejection(promise);
  assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
  return { cls: err.failureClass, detail: err.message };
}
/** `n` listings in a row: a watch that polls every 100 ms. */
const lists = (n: number): string[] => Array.from({ length: n }, () => 'list');
/** A WebError the guard built: its class, message and cause. */
function wrapped(err: unknown): { cls: string; message: string; cause: unknown } {
  assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
  return { cls: err.failureClass, message: err.message, cause: err.cause };
}
const ticks = async (n: number) => {
  for (let i = 0; i < n; i++) await new Promise((resolve) => setImmediate(resolve));
};

// --- 1, 2: a failure after the launch ---

test('acceptance 1: a startSession whose status fails once after the launch is cleaned up and ends with the class of the status failure [R21]', async () => {
  const f = fixture({ status: [FAILS, running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON] });
  const out = await failure(startSession(f.deps, f.options));
  assert.deepEqual(
    [out.cls, out.detail.includes(MARKER), f.after(`status ${ID} -> exits 1`), [...f.procs], f.bytes()],
    ['daemon-unreachable', false, stopOf(DAEMON), [], undefined],
  );
});

test('acceptance 2: a startSession whose record update after the launch throws once is cleaned up, and the pid it could not write is in the set of the stop [R21]', async () => {
  let held = false;
  const f = fixture({
    status: [running(DAEMON), running(REPLACEMENT)], procs: [DAEMON, REPLACEMENT], stopEnds: [DAEMON, REPLACEMENT],
    // The update of the pid finds the record's lock held and throws; the lock is gone when the stop's first call arrives.
    onProbe: () => writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held-by-the-test`),
    onCall: (entry) => {
      if (entry === `status ${ID} -> running ${REPLACEMENT}` && existsSync(`${f.file}.lock`)) {
        held = true;
        unlinkSync(`${f.file}.lock`);
      }
    },
  });
  const out = await failure(startSession(f.deps, f.options));
  const pidsAtStop = [f.atStop()?.daemon, f.atStop()?.browsers.map((b) => b.pid).sort((a, b) => a - b)];
  assert.deepEqual(
    [out.cls, held, f.after(`probe ${DAEMON}`), pidsAtStop, [...f.procs], f.bytes()],
    ['internal', true, stopOf(REPLACEMENT), [null, [DAEMON, REPLACEMENT].sort((a, b) => a - b)], [], undefined],
  );
});

// --- 3: an interrupt ---

test('acceptance 3: an interrupt delivered during the start call: no further call of the launch, the start call ends, the session is cleaned up, the guard rejects with the interrupt error [R21]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let delivered = false;
  const f = fixture({
    status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON],
    onCall: async (entry) => {
      if (!entry.startsWith('start ')) return;
      delivered = deliver !== undefined;
      deliver?.(interrupt);
      await ticks(5);
      f.log.push({ entry: 'the start call returns', record: f.bytes() });
    },
  });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(startSession(f.deps, f.options));
  assert.deepEqual([err === interrupt, delivered, f.after('the start call returns'), f.bytes()], [true, true, stopOf(DAEMON), undefined]);
});

test('acceptance 3: an interrupt delivered between two steps of a guarded action: the stop does not wait for the action, the second step does not start, the session is cleaned up, the guard rejects with the interrupt error [R21]', { timeout: 10_000 }, async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  // The action is still waiting between its steps when the stop begins: the gate opens at the stop's first call.
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON], onCall: (entry) => {
    if (entry.startsWith('status ')) release();
  } });
  f.deps.onInterrupt = (d) => (deliver = d);
  const record = firstRecord(f, null);
  const guarded = devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async (step) => {
    await step(async () => void f.log.push({ entry: 'step 1', record: f.bytes() }), () => []);
    await gate;
    await step(async () => void f.log.push({ entry: 'step 2', record: f.bytes() }), () => []);
  });
  await ticks(3);
  const between = f.log.map((e) => e.entry);
  deliver?.(interrupt);
  f.log.push({ entry: 'interrupt delivered', record: f.bytes() });
  const err = await rejection(guarded);
  await ticks(3);
  assert.deepEqual([between, err === interrupt, f.after('interrupt delivered'), f.bytes()], [['step 1'], true, stopOf(DAEMON), undefined]);
});

test('acceptance 3: an interrupt delivered during the probe of the daemon pid ends with the interrupt error, not with the failure the probe step turns it into [R21]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON], onProbe: () => deliver?.(interrupt) });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(startSession(f.deps, f.options));
  // The record as the stop's first call found it: the update of the pid did not run after the interrupt.
  const atStopStart = JSON.parse(f.log[f.log.findIndex((e) => e.entry === `probe ${DAEMON}`) + 1]!.record!) as DevtoolsSession;
  assert.deepEqual([err === interrupt, f.after(`probe ${DAEMON}`), atStopStart.daemon, f.bytes()], [true, stopOf(DAEMON), null, undefined]);
});

test('acceptance 3: an interrupt delivered during the status call of the launch: the status call ends before the stop, the probe does not start, the session is cleaned up, the guard rejects with the interrupt error [R21]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let delivered = false;
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON], onCall: async (entry) => {
    if (!entry.startsWith('status ') || delivered) return;
    delivered = deliver !== undefined;
    deliver?.(interrupt);
    await ticks(5);
    f.log.push({ entry: 'the status call returns', record: f.bytes() });
  } });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(startSession(f.deps, f.options));
  assert.deepEqual([err === interrupt, delivered, f.after('the status call returns'), f.bytes()], [true, true, stopOf(DAEMON), undefined]);
});

test('acceptance 3: a second interrupt does not replace the first: the guard rejects with the first error [R21]', async () => {
  const [first, second] = [new Error('the first interrupt'), new Error('the second interrupt')];
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON] });
  let deliver: ((error: unknown) => void) | undefined;
  f.deps.onInterrupt = (d) => (deliver = d);
  const record = firstRecord(f, null);
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [] }, async (step) => {
    await step(async () => {
      deliver?.(first);
      deliver?.(second);
    }, () => []);
  }));
  assert.deepEqual([err === first, f.log.map((e) => e.entry), f.bytes()], [true, stopOf(DAEMON), undefined]);
});

// --- 4: a bound that passed ---

test('acceptance 4: a startSession whose launch passes its bound is cleaned up and ends with class timeout [R21]', async () => {
  const f = fixture({ start: PAST_BOUND, status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON] });
  const out = await failure(startSession(f.deps, f.options));
  assert.deepEqual([out.cls, out.detail.includes(MARKER), f.after(`start ${ID} -> past its bound`), [...f.procs], f.bytes()], ['timeout', false, stopOf(DAEMON), [], undefined]);
});

// --- 5: a stop that cannot confirm ---

test('acceptance 5: when a pid stays listed after the stop of the guard, startSession ends with the original failure and class, the detail names the pid, the record stays [R21]', async () => {
  const f = fixture({ status: [PAST_BOUND, running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [] });
  const out = await failure(startSession(f.deps, f.options));
  const record = f.bytes() === undefined ? undefined : (JSON.parse(f.bytes()!) as DevtoolsSession);
  assert.deepEqual(
    [out.cls, out.detail.startsWith('the bin passed its bound of 15000 ms; '), out.detail.includes(`still listed (1): ${DAEMON}`), out.detail.includes(MARKER), f.after(`status ${ID} -> past its bound`), record?.sessionId, record?.browsers.map((b) => b.pid)],
    ['timeout', true, true, false, [`status ${ID} -> running ${DAEMON}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> running ${DAEMON}`, ...lists(150)], ID, [DAEMON]],
  );
});

test('acceptance 5: when the stop of the guard is unsure, the guard ends with the original failure and class, the detail names the pid that stays, the record stays [R21]', async () => {
  const f = fixture({ status: [FAILS, FAILS, FAILS, FAILS, FAILS], procs: [DAEMON], stopEnds: [] });
  const record = firstRecord(f, null);
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async () => {
    throw original;
  }));
  const stays = f.bytes() === undefined ? undefined : (JSON.parse(f.bytes()!) as DevtoolsSession);
  const out = wrapped(err);
  assert.deepEqual(
    [out.cause === original, out.cls, out.message.startsWith('the call of the action failed; '), out.message.includes('unsure: status'), out.message.includes(`still listed (1): ${DAEMON}`), out.message.includes(MARKER), stays?.browsers.map((b) => b.pid)],
    [true, 'tool-failed', true, true, true, false, [DAEMON]],
  );
});

test('acceptance 5: a stop that fails with an error that is not a WebError leaves the original failure and class, with fixed words and none of its text [R21]', async () => {
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON] });
  f.deps.monotonic = () => {
    throw new Error(MARKER);
  };
  const record = firstRecord(f, null);
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async () => {
    throw original;
  }));
  const out = wrapped(err);
  assert.deepEqual(
    [out.cause === original, out.cls, out.message, f.log.map((e) => e.entry), f.bytes() !== undefined],
    [true, 'tool-failed', `the call of the action failed; the stop after it ended daemon-unreachable: the stop could not confirm that the session ended; the record is kept; the stop ended unexpectedly (no detail); still listed (1): ${DAEMON}`, [`status ${ID} -> running ${DAEMON}`, 'list', `stop ${ID} -> exits 0`], true],
  );
});

// Finding F2 of R3 decision 1 replaced the test "acceptance 5: an action that rejects with a value that is not an Error
// ends with that value unchanged when the stop cannot confirm; the record stays [R21]": the pids that stay must be named.
const NOT_ERRORS: Array<[string, unknown]> = [['a string', 'not an Error'], ['undefined', undefined], ['an object', { said: MARKER }]];
for (const [kind, value] of NOT_ERRORS) {
  test(`acceptance 5: an action that rejects with ${kind}, and a pid stays: internal, the value as the cause, the pid named, the record stays [R21]`, async () => {
    const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [] });
    const record = firstRecord(f, null);
    const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async () => {
      throw value;
    }));
    assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
    assert.deepEqual(
      [err.failureClass, 'cause' in err, err.cause === value, err.message.startsWith('the run failed with a value that is not an Error or has no message; '), err.message.includes(`still listed (1): ${DAEMON}`), err.message.includes(MARKER), f.bytes() !== undefined],
      ['internal', true, true, true, true, false, true],
    );
  });
}

test('acceptance 5: an action that rejects with an Error that is not a WebError, and a pid stays: a new internal error with it as cause, the pid named, the record stays [R21]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [] });
  const record = firstRecord(f, null);
  const original = new Error('the caller failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async () => {
    throw original;
  }));
  const out = wrapped(err);
  assert.deepEqual([out.cause === original, out.cls, original.message, out.message.startsWith('the caller failed; the stop after it ended daemon-unreachable: '), out.message.includes(`still listed (1): ${DAEMON}`), f.bytes() !== undefined], [true, 'internal', 'the caller failed', true, true, true]);
});

test('acceptance 5: a stop whose every listing fails names no pid itself: the detail names the pids of the identity as not confirmed, the record stays [R21]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON], listFails: () => true });
  const record = firstRecord(f, null);
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async () => {
    throw original;
  }));
  const out = wrapped(err);
  assert.deepEqual(
    [out.cause === original, out.cls, out.message.includes('unsure: listing'), out.message.includes('still listed'), out.message.endsWith(`; joined after the last listing, not confirmed (1): ${DAEMON}`), f.bytes() !== undefined],
    [true, 'tool-failed', true, false, true, true],
  );
});

test('acceptance 5: a stop that found a pid by its own status and read no listing names that pid, though the identity holds none; the record stays [R21]', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [], listFails: () => true });
  const record = firstRecord(f, null);
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [] }, async () => {
    throw original;
  }));
  const out = wrapped(err);
  assert.deepEqual(
    [out.cause === original, out.cls, out.message.includes(`joined after the last listing, not confirmed (1): ${DAEMON}`), f.bytes() !== undefined],
    [true, 'tool-failed', true, true],
  );
});

test('an interrupt delivered during the stop of the guard is not read: the stop runs to its end and the guard rejects with the original failure [R21]', async () => {
  let deliver: ((error: unknown) => void) | undefined;
  let delivered = false;
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON], onCall: (entry) => {
    if (entry.startsWith('status ') && !delivered) {
      delivered = deliver !== undefined;
      deliver?.(new Error('interrupted during the stop'));
    }
  } });
  f.deps.onInterrupt = (d) => (deliver = d);
  const record = firstRecord(f, null);
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [] }, async () => {
    throw original;
  }));
  assert.deepEqual([err === original, original.message, delivered, f.log.map((e) => e.entry), f.bytes()], [true, 'the call of the action failed', true, stopOf(DAEMON), undefined]);
});

// --- Finding F1 of R3 decision 1: what a completed step learned stays in the identity ---

test('F1: an interrupt during a probe that succeeds, and the cleanup status names a replacement: both pids are watched, the record stays while the first daemon is listed and goes when neither is [R21]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let inProbe = false;
  const f = fixture({
    status: [running(DAEMON), running(REPLACEMENT)], procs: [DAEMON, REPLACEMENT], stopEnds: [REPLACEMENT],
    onProbe: () => {
      inProbe = deliver !== undefined;
      deliver?.(interrupt);
    },
    beforeList: (n) => n === 4 && f.procs.delete(DAEMON),
  });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(startSession(f.deps, f.options));
  assert.deepEqual(
    [err === interrupt, inProbe, f.atStop()?.browsers.map((b) => b.pid).sort((a, b) => a - b), f.heldAtList(3), f.bytes()],
    [true, true, [DAEMON, REPLACEMENT].sort((a, b) => a - b), [DAEMON, REPLACEMENT].sort((a, b) => a - b), undefined],
  );
});

test('F1: an interrupt during the status call that returns a pid: the pid is watched though the cleanup status says no daemon runs, the record goes when the pid is no longer listed [R21]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let delivered = false;
  const f = fixture({
    status: [running(DAEMON)], procs: [DAEMON],
    onCall: async (entry) => {
      if (!entry.startsWith('status ') || delivered) return;
      delivered = deliver !== undefined;
      deliver?.(interrupt);
      await ticks(5);
      f.log.push({ entry: 'the status call returns', record: f.bytes() });
    },
    beforeList: (n) => n === 3 && f.procs.delete(DAEMON),
  });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(startSession(f.deps, f.options));
  assert.deepEqual([err === interrupt, delivered, f.after('the status call returns'), f.heldAtList(2), f.bytes()], [true, true, [`status ${ID} -> not running`, 'list', 'list', 'list', `status ${ID} -> not running`], [DAEMON], undefined]);
});

test('F1: a probe that refuses the daemon identity: the start keeps its class, the pid is still watched, the record goes when it is no longer listed [R21]', async () => {
  let probed = false;
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON], probe: { alive: false }, onProbe: () => (probed = true), beforeList: (n) => n === 3 && f.procs.delete(DAEMON) });
  const out = await failure(startSession(f.deps, f.options));
  assert.deepEqual([out.cls, out.detail, probed, f.heldAtList(2), f.bytes()], ['daemon-unreachable', 'the daemon of the session pid is not a live process; the record is kept for a stop', true, [DAEMON], undefined]);
});

test('F1: a step that reports values that are not positive integers adds none of them, so the stop still runs on the pids it learned [R21]', async () => {
  const f = fixture({ procs: [DAEMON], beforeList: (n) => n === 3 && f.procs.delete(DAEMON) });
  const record = firstRecord(f, null);
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [] }, async (step) => {
    await step(async () => 'reported', () => [0, -3, 1.5, Number.NaN, DAEMON]);
    throw original;
  }));
  assert.deepEqual([err === original, original.message, f.heldAtList(2), f.bytes()], [true, 'the call of the action failed', [DAEMON], undefined]);
});

test('F1: an interrupt delivered after the last step returned and before the action resolves: the pid that step learned is watched [R21]', { timeout: 10_000 }, async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  const f = fixture({ procs: [DAEMON], onCall: (entry) => void (entry.startsWith('status ') && release()), beforeList: (n) => n === 3 && f.procs.delete(DAEMON) });
  f.deps.onInterrupt = (d) => (deliver = d);
  const record = firstRecord(f, null);
  const guarded = devtools.guardSession(f.deps, { record, pids: [] }, async (step) => {
    await step(async () => (f.log.push({ entry: 'the last step returns', record: f.bytes() }), DAEMON), (pid) => [pid]);
    await gate;
    return 'resolved';
  });
  await ticks(3);
  const before = f.log.map((e) => e.entry);
  deliver?.(interrupt);
  f.log.push({ entry: 'interrupt delivered', record: f.bytes() });
  const err = await rejection(guarded);
  assert.deepEqual([before, err === interrupt, f.after('interrupt delivered'), f.heldAtList(2), f.bytes()], [['the last step returns'], true, [`status ${ID} -> not running`, 'list', 'list', 'list', `status ${ID} -> not running`], [DAEMON], undefined]);
});

// --- 6: a failure before the launch ---

test('acceptance 6: a startSession whose first record write throws runs no stop [R21]', async () => {
  const f = fixture();
  const existing = firstRecord(f, null);
  const before = f.bytes();
  const out = await failure(startSession(f.deps, f.options));
  assert.deepEqual([out.cls, existing.sessionId, f.log.map((e) => e.entry), f.bytes()], ['internal', ID, [], before]);
});

// --- 7: a replaced daemon ---

test('acceptance 7: a guarded action that fails after the tool replaced the daemon: both daemon pids are in the set of the stop and the session is cleaned up [R21]', async () => {
  const f = fixture({ status: [running(REPLACEMENT)], procs: [DAEMON, REPLACEMENT], stopEnds: [DAEMON, REPLACEMENT] });
  const record = firstRecord(f, { pid: DAEMON, startMs: DAEMON_START, startDate: DAEMON_DATE });
  const original = new WebError('tool-failed', 'the call of the action failed');
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [] }, async () => {
    throw original;
  }));
  assert.deepEqual(
    [err === original, original.message, f.log.map((e) => e.entry), f.atStop()?.daemon?.pid, f.atStop()?.browsers.map((b) => b.pid), [...f.procs], f.bytes()],
    [true, 'the call of the action failed', stopOf(REPLACEMENT), DAEMON, [REPLACEMENT], [], undefined],
  );
});

// --- the session lock ---

test('a stopSession of the same id started during a guarded start waits for the start to end under the session lock', { timeout: 20_000 }, async () => {
  let pending: Promise<unknown> | undefined;
  const f = fixture({
    status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON],
    onCall: (entry) => {
      if (entry.startsWith('start ')) pending = stopSession(f.deps, ID);
    },
  });
  const started = await startSession(f.deps, f.options);
  await pending;
  const second = f.log.filter((e) => e.entry.startsWith('status '))[1]!;
  assert.deepEqual(
    [pending !== undefined, started.daemon?.pid, f.log.map((e) => e.entry), (JSON.parse(second.record!) as DevtoolsSession).daemon?.pid, f.bytes()],
    [true, DAEMON, [`start ${ID} -> exits 0`, `status ${ID} -> running ${DAEMON}`, `probe ${DAEMON}`, `evaluate_script ${ID} -> offline`, 'list', `evaluate_script ${ID} -> refused`, 'list', ...stopOf(DAEMON)], DAEMON, undefined],
  );
});

test('the session lock is held during the launch and its file is gone after a failed start', async () => {
  let heldAtStart = false;
  const f = fixture({ start: FAILS, onCall: (entry) => {
    if (entry.startsWith('start ')) heldAtStart = existsSync(f.lockFile);
  } });
  const out = await failure(startSession(f.deps, f.options));
  assert.deepEqual([out.cls, heldAtStart, existsSync(f.lockFile)], ['tool-failed', true, false]);
});

// --- R3 decision 2, findings 1 and 2: every way out of the stop names the pids it could not confirm ---

const CHILD = BASE + 3;
/** The pids in `browsers` of the record as it is now. */
const heldNow = (f: ReturnType<typeof fixture>): number[] | undefined =>
  f.bytes() === undefined ? undefined : (JSON.parse(f.bytes()!) as DevtoolsSession).browsers.map((b) => b.pid).sort((a, b) => a - b);
/** A clock that throws at read `n` (from 1) and reads 1000 before it. */
function clockThrowsAt(n: number): () => number {
  let reads = 0;
  return () => {
    if (++reads >= n) throw new Error(MARKER);
    return 1000;
  };
}

test('A: decision 2 finding 1: status names a replacement after an empty successful listing, then every listing fails: the replacement is named as not confirmed, the daemon that listing showed gone is not', async () => {
  const f = fixture({ status: [running(DAEMON), running(REPLACEMENT)], procs: [], listFails: (n) => n >= 2 });
  const record = firstRecord(f, null);
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual(
    [out.cls, out.detail.includes(`joined after the last listing, not confirmed (1): ${REPLACEMENT}`), out.detail.includes(String(DAEMON)), heldNow(f), f.log.map((e) => e.entry)],
    ['daemon-unreachable', true, false, [DAEMON, REPLACEMENT], [`status ${ID} -> running ${DAEMON}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> running ${REPLACEMENT}`, ...lists(150)]],
  );
});

test('A: decision 2 finding 2: an empty identity, a daemon and its child found by the stop, and the clock throws: both are named as still listed, with fixed words and none of the clock error text', async () => {
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON, CHILD], parents: { [CHILD]: DAEMON } });
  f.deps.monotonic = clockThrowsAt(1);
  const record = firstRecord(f, null);
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual(
    [out.cls, out.detail.includes('; the stop ended unexpectedly (no detail)'), out.detail.includes(`still listed (2): ${DAEMON} ${CHILD}`), out.detail.includes(MARKER), heldNow(f), f.log.map((e) => e.entry)],
    ['daemon-unreachable', true, true, false, [DAEMON, CHILD], [`status ${ID} -> running ${DAEMON}`, 'list', `stop ${ID} -> exits 0`]],
  );
});

test('A: an empty set and the clock throws: daemon-unreachable with fixed words and no pid, the record stays', async () => {
  const f = fixture({ procs: [] });
  f.deps.monotonic = clockThrowsAt(1);
  const record = firstRecord(f, null);
  const before = f.bytes();
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual(
    [out.cls, out.detail, f.bytes(), f.log.map((e) => e.entry)],
    ['daemon-unreachable', 'the stop could not confirm that the session ended; the record is kept; the stop ended unexpectedly (no detail)', before, [`status ${ID} -> not running`, 'list']],
  );
});

test('A: pids of the record and the record cannot be read (the store throws): no call, the pids are named as not confirmed, the record is left as it is', async () => {
  const f = fixture({ procs: [DAEMON] });
  const record = firstRecord(f, { pid: DAEMON, startMs: DAEMON_START, startDate: DAEMON_DATE });
  writeFileSync(f.file, `{"not":"a record ${MARKER}"}`);
  const before = f.bytes();
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual(
    [out.cls, out.detail.includes('; the stop ended unexpectedly (the session record could not be read or does not parse; it is kept)'), out.detail.includes(`joined after the last listing, not confirmed (1): ${DAEMON}`), out.detail.includes(MARKER), f.bytes(), f.log.map((e) => e.entry)],
    ['daemon-unreachable', true, true, false, before, []],
  );
});

test('A: a pid found before the last successful listing and one found after it, then the clock throws: the first is named as still listed, the second as not confirmed', async () => {
  const f = fixture({ status: [running(DAEMON), running(REPLACEMENT)], procs: [DAEMON], stopEnds: [DAEMON] });
  f.deps.monotonic = clockThrowsAt(3);
  const record = firstRecord(f, null);
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual(
    [out.cls, out.detail.includes(`still listed (1): ${DAEMON}`), out.detail.includes(`joined after the last listing, not confirmed (1): ${REPLACEMENT}`), heldNow(f), f.log.map((e) => e.entry)],
    ['daemon-unreachable', true, true, [DAEMON, REPLACEMENT], [`status ${ID} -> running ${DAEMON}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> running ${REPLACEMENT}`]],
  );
});

test('A: a pid of the record that a successful listing showed gone is not named when the clock throws after it', async () => {
  const f = fixture({ procs: [] });
  f.deps.monotonic = clockThrowsAt(1);
  const record = firstRecord(f, { pid: DAEMON, startMs: DAEMON_START, startDate: DAEMON_DATE });
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual([out.cls, out.detail.includes(String(DAEMON)), out.detail.includes('the stop ended unexpectedly'), f.log.map((e) => e.entry)], ['daemon-unreachable', false, true, [`status ${ID} -> not running`, 'list']]);
});

// --- R3 decision 2, finding 3: the guard never writes to a failure it does not own ---

/** A guarded action whose stop cannot confirm (the daemon stays listed), failing with `fail()`. */
async function stopKeeps(fail: (deliver: ((error: unknown) => void) | undefined) => Promise<never> | never): Promise<{ err: unknown; f: ReturnType<typeof fixture> }> {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [] });
  let deliver: ((error: unknown) => void) | undefined;
  f.deps.onInterrupt = (d) => (deliver = d);
  const record = firstRecord(f, null);
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async (step) => {
    await step(async () => undefined, () => []);
    return fail(deliver);
  }));
  return { err, f };
}

test('B: decision 2 finding 3: a DOMException AbortError delivered as the interrupt, and the stop cannot confirm: a new internal error with the AbortError as cause and the pid named', async () => {
  const abort = new DOMException('This operation was aborted', 'AbortError');
  let deliveredInStep = false;
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [DAEMON], stopEnds: [] });
  let deliver: ((error: unknown) => void) | undefined;
  f.deps.onInterrupt = (d) => (deliver = d);
  const record = firstRecord(f, null);
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [DAEMON] }, async (step) => {
    await step(async () => {
      deliveredInStep = deliver !== undefined;
      deliver?.(abort);
    }, () => []);
  }));
  const out = wrapped(err);
  assert.deepEqual(
    [deliveredInStep, out.cls, out.cause === abort, abort.message, out.message.startsWith('This operation was aborted; the stop after it ended daemon-unreachable: '), out.message.includes(`still listed (1): ${DAEMON}`)],
    [true, 'internal', true, 'This operation was aborted', true, true],
  );
});

test('B: a frozen Error and a stop that cannot confirm: a new internal error, the frozen error unchanged as cause, the pid named', async () => {
  const frozen = Object.freeze(new Error('a frozen error'));
  const { err } = await stopKeeps(() => {
    throw frozen;
  });
  const out = wrapped(err);
  assert.deepEqual([out.cls, out.cause === frozen, frozen.message, out.message.startsWith('a frozen error; the stop after it ended daemon-unreachable: '), out.message.includes(`still listed (1): ${DAEMON}`)], ['internal', true, 'a frozen error', true, true]);
});

test('B: an Error whose message getter throws and a stop that cannot confirm: fixed words for the message, none of the getter error text, the pid named', async () => {
  const odd = new Error('unused');
  Object.defineProperty(odd, 'message', { get: () => { throw new Error(MARKER); } });
  const { err } = await stopKeeps(() => {
    throw odd;
  });
  const out = wrapped(err);
  assert.deepEqual(
    [out.cls, out.cause === odd, out.message.startsWith('the run failed with an error whose message could not be read; the stop after it ended daemon-unreachable: '), out.message.includes(MARKER), out.message.includes(`still listed (1): ${DAEMON}`)],
    ['internal', true, true, false, true],
  );
});

test('B: a WebError and a stop that cannot confirm: a new error of the same class and file-system mark, the original unchanged as cause, the pid named', async () => {
  const original = new WebError('tool-failed', 'the call of the action failed', { fileSystem: true });
  const { err } = await stopKeeps(() => {
    throw original;
  });
  assert.ok(err instanceof WebError);
  assert.deepEqual(
    [err === original, err.failureClass, err.fileSystem, err.cause === original, original.message, err.message.startsWith('the call of the action failed; the stop after it ended daemon-unreachable: '), err.message.includes(`still listed (1): ${DAEMON}`)],
    [false, 'tool-failed', true, true, 'the call of the action failed', true, true],
  );
});

test('B: a string and a stop that confirms: the guard has nothing to add and the string leaves unchanged', async () => {
  const f = fixture({ status: [running(DAEMON)], procs: [DAEMON], stopEnds: [DAEMON] });
  const record = firstRecord(f, null);
  const err = await rejection(devtools.guardSession(f.deps, { record, pids: [] }, async () => {
    throw 'a string';
  }));
  assert.deepEqual([err, f.log.map((e) => e.entry), f.bytes()], ['a string', stopOf(DAEMON), undefined]);
});

test('A: a pid a listing showed gone that status reports again, then every listing fails: it is named as not confirmed', async () => {
  const f = fixture({ status: [running(DAEMON), running(DAEMON)], procs: [], listFails: (n) => n >= 2 });
  const record = firstRecord(f, null);
  const out = await failure(devtools.stopLocked(f.deps, { record, pids: [] }));
  assert.deepEqual(
    [out.cls, out.detail.includes(`joined after the last listing, not confirmed (1): ${DAEMON}`), f.log.map((e) => e.entry)],
    ['daemon-unreachable', true, [`status ${ID} -> running ${DAEMON}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> running ${DAEMON}`, ...lists(150)]],
  );
});
