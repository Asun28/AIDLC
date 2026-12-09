// Card T1-WEB-DEVTOOLS-ALLOW-URL: the allowed URL patterns of a DevTools session (two loopback defaults and the closed form of
// a caller pattern) and the probe after the launch that ends a start whose browser does not enforce them (R32, R33, R34).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ExecOptions, ExecReceipt, Runner } from '../../src/probes/exec.ts';
import type { ProcessRow } from '../../src/probes/processes.ts';
import { WebError, type WebSelection } from '../../src/delivery/web.ts';
import * as devtools from '../../src/delivery/web-devtools.ts';
import { sessionRecordPath, startSession, type DevtoolsSession, type StartOptions, type StopDeps } from '../../src/delivery/web-devtools.ts';
import { tmpDir } from './helpers.ts';

const ID = '7d2e9a40-3b1c-4e5f-9a6b-1c2d3e4f5a6b';
const NOW = Date.parse('2026-11-30T10:00:00.000Z');
/** Made-up pids, none of them the test process. */
const BASE = process.pid >= 700_000 && process.pid < 900_000 ? 300_000 : 700_000;
const [DAEMON, B1, B2, OTHER] = [BASE + 1, BASE + 2, BASE + 3, BASE + 4];
const DAEMON_DATE = '2026-11-30T10:00:01.000Z';
const DAEMON_START = Date.parse(DAEMON_DATE);
const LOCALHOST = '*://localhost:*/*';
const LOOPBACK = '*://127.0.0.1:*/*';
const SELECTION: WebSelection = { package: 'chrome-devtools-mcp', version: '1.14.0', selectedAs: 'fresh', checkedAt: '2026-11-30T08:00:00.000Z' };
const BIN_PARTS = ['registry.npmjs.org', 'chrome-devtools-mcp', '1.14.0', 'node_modules', 'chrome-devtools-mcp', 'build', 'src', 'bin', 'chrome-devtools.js'];
/** Made-up text of the tool: no error and no record may hold it. */
const MARKER = 'allow-url-canary-3f9a';
const OFFLINE = 'net::ERR_INTERNET_DISCONNECTED';
const CHROME_149 = 'the browser does not enforce the allowed URL patterns; Chrome 149 or newer is needed';
/** Each fixture loop throws past these counts, so a loop that does not end fails the test instead of hanging it. */
const MAX = { calls: 300, listings: 400, sleeps: 400, clockReads: 20_000 };

type Status = Partial<ExecReceipt>;
/** A labelled answer of the tool; the label is what the log shows for the call that received it. */
type Answer = [label: string, reply: (startArgs: string[]) => Status];

function measuredArgs(startArgs: readonly string[]): string[] {
  const values = (option: string) => startArgs.flatMap((a, i) => (a === option ? [startArgs[i + 1]!] : []));
  return ['--viaCli', '--headless', '--isolated', ...values('--allowedUrlPattern').map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics',
    ...values('--workspace').map((w) => `--filesystem-root=${w}`)];
}
const RUNNING: Answer = [`running ${DAEMON}`, (a) => ({
  stdout: `chrome-devtools-mcp daemon is running.\npid=${DAEMON} socket=C:\\Temp\\chrome-devtools-mcp-${ID}-tester\\server.sock start-date=${DAEMON_DATE} version=1.14.0\nargs=${JSON.stringify(measuredArgs(a))}\n`,
})];
const NOT_RUNNING: Answer = ['not running', () => ({ stdout: 'chrome-devtools-mcp daemon is not running.\n' })];
/** The measured answers of the two probe calls of a browser that enforces the patterns (Chrome 158, 1.14.0). */
const BLOCKED: Answer = ['offline', () => ({ stdout: `failed: TypeError: Failed to fetch ${MARKER}\n${OFFLINE}\n` })];
const REFUSED: Answer = ['refused', () => ({ stdout: `failed: TypeError: Failed to fetch ${MARKER}\nnet::ERR_CONNECTION_REFUSED\n` })];
const out = (label: string, reply: Status): Answer => [label, () => reply];

interface Setup {
  /** The answer of `status` call n at index n - 1; not running after the list. */
  status?: Answer[];
  /** The answer of probe call n at index n - 1; BLOCKED then REFUSED when not given. */
  probes?: Answer[];
  /** Pids listed at the beginning, with their parents (1 when not given). */
  procs?: number[];
  parents?: Record<number, number>;
  /** The pids the tool's `stop` ends. */
  stopEnds?: number[];
  /** Runs before listing n (from 1) reads the table. */
  beforeList?: (n: number) => void;
  /** What listing n (from 1) does instead of answering: return text, or throw. */
  listFails?: (n: number) => 'text' | 'throw' | undefined;
  onCall?: (entry: string) => void;
}

function receipt(args: string[], partial: Status): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command: process.execPath, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

function fixture(setup: Setup = {}) {
  let mono = 1000;
  const counts = { calls: 0, status: 0, probes: 0, listings: 0, sleeps: 0, clockReads: 0 };
  const procs = new Set<number>(setup.procs ?? [DAEMON]);
  const parents: Record<number, number> = { ...setup.parents };
  const stateRoot = tmpDir('allow-state-');
  const cacheRoot = tmpDir('allow-cache-');
  const file = sessionRecordPath(stateRoot, ID);
  /** Every call in order, `<verb> <session id> -> <answer label>`, `probe <pid>` or `list`, with the record's bytes at it. */
  const log: Array<{ entry: string; record: string | undefined }> = [];
  const calls: Array<{ args: string[]; options: ExecOptions }> = [];
  const bytes = () => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
  const note = (entry: string) => log.push({ entry, record: bytes() });
  let startArgs: string[] = [];
  const runner: Runner = async (_command, args, options = {}) => {
    if (++counts.calls > MAX.calls) throw new Error('the fixture stopped a loop that did not end');
    calls.push({ args, options });
    const verb = args[1]!;
    let [label, reply]: [string, Status] = ['exits 0', {}];
    if (verb === 'start') {
      startArgs = args.slice(2);
    } else if (verb === 'stop') {
      for (const pid of setup.stopEnds ?? [DAEMON, B1, B2]) procs.delete(pid);
    } else if (verb === 'evaluate_script') {
      const [l, r] = (setup.probes ?? [BLOCKED, REFUSED])[counts.probes++] ?? ['no answer', () => ({ exitCode: 9 })];
      [label, reply] = [l, r(startArgs)];
    } else {
      const [l, r] = setup.status?.[counts.status++] ?? NOT_RUNNING;
      [label, reply] = [l, r(startArgs)];
    }
    const entry = `${verb} ${verb === 'start' ? args[3] : args.at(-1)} -> ${label}`;
    note(entry);
    setup.onCall?.(entry);
    return receipt(args, reply);
  };
  const deps: StopDeps & { onInterrupt?: (deliver: (error: unknown) => void) => void } = {
    runner,
    now: () => NOW,
    probe: async (pid) => {
      if (pid === process.pid) return { alive: true, startMs: NOW - 60_000 };
      note(`probe ${pid}`);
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
      if (fails === 'text') return `unknown: the process listing failed ${MARKER}`;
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
  const binFile = path.join(cacheRoot, ...BIN_PARTS);
  mkdirSync(path.dirname(binFile), { recursive: true });
  writeFileSync(binFile, '');
  const workspace = tmpDir('allow-ws-');
  const options: StartOptions = { selection: SELECTION, binFile, workspace, allowedUrlPatterns: [], userName: 'tester', uid: -1, newSessionId: () => ID };
  /** The entries of the log after the first one that starts with `head`. */
  const after = (head: string): string[] => {
    const at = log.findIndex((e) => e.entry.startsWith(head));
    assert.ok(at >= 0, `no log entry starts with ${head}`);
    return log.slice(at + 1).map((e) => e.entry);
  };
  /** The record at the first log entry that starts with `head`. */
  const recordAt = (head: string): DevtoolsSession | undefined => {
    const at = log.find((e) => e.entry.startsWith(head));
    return at?.record === undefined ? undefined : (JSON.parse(at.record) as DevtoolsSession);
  };
  /** The record at listing n (from 1). */
  const recordAtList = (n: number): DevtoolsSession | undefined => {
    const at = log.filter((e) => e.entry === 'list')[n - 1];
    return at?.record === undefined ? undefined : (JSON.parse(at.record) as DevtoolsSession);
  };
  return { deps, options, file, log, calls, procs, parents, bytes, after, recordAt, recordAtList, cacheRoot, workspace, binFile };
}
type Fixture = ReturnType<typeof fixture>;

/** The start argv of a session with `patterns` as its allowed patterns, in launch order. */
const startArgv = (f: Fixture, patterns: string[]): string[] => [
  f.binFile, 'start', '--sessionId', ID, '--no-usage-statistics', '--no-performance-crux', '--headless', '--isolated',
  '--workspace', f.workspace, '--workspace', path.join(realpathSync(f.cacheRoot), 'captures', ID), ...patterns.flatMap((p) => ['--allowedUrlPattern', p]),
];
/** The argv of a probe call to `address`, as the card's Design gives it. */
const probeArgv = (f: Fixture, address: string): string[] => [
  f.binFile, 'evaluate_script', `() => fetch('${address}').then(() => 'fetched', (e) => 'failed: ' + String(e))`, '--pageId', '1', '--sessionId', ID,
];
const PROBE_2 = 'http://127.0.0.2:59999/aidlc-probe';
const ALLOWED = 'http://127.0.0.1:59999/aidlc-probe';
/** The log of a start that completes, up to its last call. */
const launchLog = (first: string, second: string) => [`start ${ID} -> exits 0`, `status ${ID} -> running ${DAEMON}`, `probe ${DAEMON}`, `evaluate_script ${ID} -> ${first}`, 'list', `evaluate_script ${ID} -> ${second}`, 'list'];
/** The stop of the guard when the tool's stop ends the daemon (T1-WEB-DEVTOOLS-GUARD): status names it, stop, two status calls say none runs. */
const stopOf = (pid: number) => [`status ${ID} -> running ${pid}`, 'list', `stop ${ID} -> exits 0`, `status ${ID} -> not running`, 'list', `status ${ID} -> not running`];
const browsers = (s: DevtoolsSession | undefined) => s?.browsers;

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
const refusedBy = (fn: () => unknown) => assert.throws(fn, (e: unknown) => e instanceof WebError && e.failureClass === 'refused');

// --- R32: the defaults and a caller pattern in the launch and the record ---

test('acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]', async () => {
  const f = fixture({ status: [RUNNING] });
  const s = await startSession(f.deps, f.options);
  assert.deepEqual([f.calls[0]!.args, s.allowedUrlPatterns, devtools.readSession(f.deps, ID)?.allowedUrlPatterns], [startArgv(f, [LOCALHOST, LOOPBACK]), [LOCALHOST, LOOPBACK], [LOCALHOST, LOOPBACK]]);
});

test('acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]', async () => {
  const f = fixture({ status: [RUNNING] });
  const s = await startSession(f.deps, { ...f.options, allowedUrlPatterns: ['https://staging.example.test/*'] });
  const want = [LOCALHOST, LOOPBACK, 'https://staging.example.test/*'];
  assert.deepEqual([f.calls[0]!.args, s.allowedUrlPatterns], [startArgv(f, want), want]);
});

// --- R33: the closed form of a caller pattern ---

const REFUSED_FORMS: Array<[string, string]> = [
  ['a lone *', '*'],
  ['a host that is *', '*://*/*'],
  ['a regular-expression group (a|b)', '*://a.test/(a|b)'],
  ['a named group :port', '*://a.test::port/*'],
  ['a partial IPv4 wildcard', '*://127.0.0.*/*'],
  ['a host in brackets', '*://[::1]:*/*'],
  ['a space', '*://a.test/a b'],
  ['a leading dash', '-*://a.test/*'],
  ['a control character', '*://a.test/\u0001'],
  ['201 characters', `https://a.test/${'a'.repeat(201 - 'https://a.test/'.length)}`],
];
for (const [form, pattern] of REFUSED_FORMS) {
  test(`acceptance 3: checkAllowUrlPatterns refuses a pattern with ${form}: class refused [R33]`, () => {
    refusedBy(() => devtools.checkAllowUrlPatterns([pattern]));
  });
}

/** Further forms outside the closed form, one for each part of it that the ten forms above leave unloosened. */
const REFUSED_PARTS: Array<[string, string]> = [
  ['a host with a * and letters', '*://*.example.test/*'],
  ['the scheme ftp', 'ftp://a.test/*'],
  ['the scheme in upper case', 'HTTP://a.test/*'],
  ['no path', 'https://a.test'],
  ['a host of digits that is not a full IPv4 address (three parts)', 'http://127.0.0/'],
  ['a host of digits that is not a full IPv4 address (five parts)', 'http://127.0.0.1.2/'],
  ['an IPv4 part above 255', 'http://127.0.0.256/'],
  ['a host of digits only', 'http://1234/'],
  ['a port of letters', 'http://a.test:ab/'],
  ['a query in the path', 'http://a.test/?a'],
  ['a trailing line feed', 'http://a.test/\n'],
  ['an empty pattern', ''],
];
for (const [form, pattern] of REFUSED_PARTS) {
  test(`checkAllowUrlPatterns refuses a pattern with ${form}: class refused [R33]`, () => {
    refusedBy(() => devtools.checkAllowUrlPatterns([pattern]));
  });
}

test('checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]', () => {
  refusedBy(() => devtools.checkAllowUrlPatterns(['https://a.test/*', '*']));
});

const ACCEPTED: Array<[string, string]> = [
  ['the scheme http', 'http://a.test/*'],
  ['the scheme https', 'https://a.test/*'],
  ['the scheme *', '*://a.test/*'],
  ['a host of one letter', 'http://a/'],
  ['a host that is a full IPv4 address', 'http://10.1.2.3/'],
  ['the IPv4 parts 0 and 255', 'http://255.0.255.0/'],
  ['a port of digits', 'http://a.test:8080/x'],
  ['a port that is *', 'http://a.test:*/x'],
  ['a host with a dash and a digit', 'https://staging-2.example.test/*'],
  ['a path of every allowed character', 'https://a.test/Az09/._-*'],
  ['an empty path', 'https://a.test/'],
  ['200 characters', `https://a.test/${'a'.repeat(200 - 'https://a.test/'.length)}`],
  ['the default *://localhost:*/*', LOCALHOST],
  ['the default *://127.0.0.1:*/*', LOOPBACK],
];
for (const [form, pattern] of ACCEPTED) {
  test(`checkAllowUrlPatterns accepts a pattern with ${form} [R33]`, () => {
    assert.equal(devtools.checkAllowUrlPatterns([pattern]), undefined);
  });
}

test('checkAllowUrlPatterns accepts an empty list [R33]', () => {
  assert.equal(devtools.checkAllowUrlPatterns([]), undefined);
});

test('acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]', async () => {
  const f = fixture({ status: [RUNNING] });
  const r = await failure(startSession(f.deps, { ...f.options, allowedUrlPatterns: ['*://*/*'] }));
  assert.deepEqual([r.cls, f.calls, f.log, existsSync(f.file), existsSync(path.join(f.cacheRoot, 'captures'))], ['refused', [], [], false, false]);
});

// --- R34: the probe address ---

test('acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]', async () => {
  const f = fixture({ status: [RUNNING] });
  const s = await startSession(f.deps, f.options);
  const root = realpathSync(f.cacheRoot);
  assert.deepEqual(
    [f.log.map((e) => e.entry), f.calls.slice(2).map((c) => [c.args, c.options.cwd, c.options.timeoutMs]), s.daemon?.pid, f.bytes() === undefined],
    [launchLog('offline', 'refused'), [[probeArgv(f, PROBE_2), root, 60_000], [probeArgv(f, ALLOWED), root, 60_000]], DAEMON, false],
  );
});

test('acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]', async () => {
  const f = fixture({ status: [RUNNING] });
  const s = await startSession(f.deps, { ...f.options, allowedUrlPatterns: ['http://127.0.0.2:*/*'] });
  assert.deepEqual([f.calls.slice(2).map((c) => c.args), s.daemon?.pid], [[probeArgv(f, 'http://127.0.0.3:59999/aidlc-probe'), probeArgv(f, ALLOWED)], DAEMON]);
});

test('a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]', async () => {
  const f = fixture({ status: [RUNNING] });
  await startSession(f.deps, { ...f.options, allowedUrlPatterns: ['https://127.0.0.3/*'] });
  assert.deepEqual(f.calls.slice(2).map((c) => c.args), [probeArgv(f, PROBE_2), probeArgv(f, ALLOWED)]);
});

test('patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]', async () => {
  const f = fixture({ status: [RUNNING] });
  const patterns = Array.from({ length: 252 }, (_v, i) => `http://127.0.0.${i + 2}/`);
  await startSession(f.deps, { ...f.options, allowedUrlPatterns: patterns });
  assert.deepEqual(f.calls.slice(2).map((c) => c.args), [probeArgv(f, 'http://127.0.0.254:59999/aidlc-probe'), probeArgv(f, ALLOWED)]);
});

test('a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]', async () => {
  const f = fixture({ status: [RUNNING] });
  const patterns = Array.from({ length: 253 }, (_v, i) => `http://127.0.0.${i + 2}/`);
  const r = await failure(startSession(f.deps, { ...f.options, allowedUrlPatterns: patterns }));
  assert.deepEqual([r.cls, f.calls, existsSync(f.file)], ['refused', [], false]);
});

// --- R34: what the probe outputs prove ---

/** A start whose probe ends it: class, detail, the calls after the probe of the daemon pid, the pids left, whether the record is gone. */
async function probeEnds(setup: Setup): Promise<{ cls: string; detail: string; after: string[]; left: number[]; removed: boolean }> {
  const f = fixture({ status: [RUNNING, RUNNING], ...setup });
  const r = await failure(startSession(f.deps, f.options));
  return { ...r, after: f.after(`probe ${DAEMON}`), left: [...f.procs], removed: f.bytes() === undefined };
}

test('acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]', async () => {
  assert.deepEqual(
    await probeEnds({ probes: [BLOCKED, out('offline too', { stdout: OFFLINE })] }),
    { cls: 'chrome-missing', detail: CHROME_149, after: [`evaluate_script ${ID} -> offline`, 'list', `evaluate_script ${ID} -> offline too`, 'list', ...stopOf(DAEMON)], left: [], removed: true },
  );
});

for (const [form, reply] of [
  ['net::ERR_CONNECTION_REFUSED', { stdout: `failed: TypeError: Failed to fetch\nnet::ERR_CONNECTION_REFUSED ${MARKER}\n` }],
  ['fetched', { stdout: `fetched ${MARKER}\n` }],
  ['net::ERR_NAME_NOT_RESOLVED', { stdout: `failed: TypeError: Failed to fetch\nnet::ERR_NAME_NOT_RESOLVED ${MARKER}\n` }],
  ['only is blocked by blocklist/allowlist rules', { stdout: `Navigation to ${PROBE_2} is blocked by blocklist/allowlist rules. ${MARKER}\n` }],
] as const) {
  test(`acceptance 8: a first probe output that holds ${form} is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]`, async () => {
    assert.deepEqual(
      await probeEnds({ probes: [out(form, reply), REFUSED] }),
      { cls: 'chrome-missing', detail: CHROME_149, after: [`evaluate_script ${ID} -> ${form}`, 'list', ...stopOf(DAEMON)], left: [], removed: true },
    );
  });
}

test('a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]', async () => {
  const f = fixture({ status: [RUNNING], probes: [out('offline on stderr', { stderr: OFFLINE }), REFUSED] });
  const s = await startSession(f.deps, f.options);
  assert.deepEqual([s.daemon?.pid, f.log.map((e) => e.entry)], [DAEMON, launchLog('offline on stderr', 'refused')]);
});

test('a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]', async () => {
  assert.deepEqual(
    await probeEnds({ probes: [BLOCKED, out('offline on stderr', { stdout: 'net::ERR_CONNECTION_REFUSED', stderr: OFFLINE })] }),
    { cls: 'chrome-missing', detail: CHROME_149, after: [`evaluate_script ${ID} -> offline`, 'list', `evaluate_script ${ID} -> offline on stderr`, 'list', ...stopOf(DAEMON)], left: [], removed: true },
  );
});

// --- R34: a probe call that fails ---

const FAILED_CALLS: Array<[string, Status, string]> = [
  ['exits 1', { exitCode: 1, stdout: OFFLINE, stderr: MARKER }, 'tool-failed'],
  ['exits 0 with a signal', { signal: 'SIGTERM', stdout: OFFLINE }, 'tool-failed'],
  ['ends by a signal', { exitCode: null, signal: 'SIGKILL', stdout: OFFLINE }, 'tool-failed'],
];
for (const call of [1, 2]) {
  for (const [form, reply, cls] of FAILED_CALLS) {
    test(`acceptance 9: probe call ${call} that ${form} ends with class ${cls}, after the listing, and the guard runs the stop once [R34]`, async () => {
      const probes = call === 1 ? [out(form, reply), REFUSED] : [BLOCKED, out(form, reply)];
      const before = call === 1 ? [] : [`evaluate_script ${ID} -> offline`, 'list'];
      const r = await probeEnds({ probes });
      assert.deepEqual([r.cls, r.detail.includes(MARKER), r.after, r.left, r.removed], [cls, false, [...before, `evaluate_script ${ID} -> ${form}`, 'list', ...stopOf(DAEMON)], [], true]);
    });
  }
  test(`acceptance 9: probe call ${call} that passes its bound ends with class timeout and the guard runs the stop once [R34]`, async () => {
    const past = out('past its bound', { exitCode: null, timedOut: true, stdout: OFFLINE });
    const probes = call === 1 ? [past, REFUSED] : [BLOCKED, past];
    const before = call === 1 ? [] : [`evaluate_script ${ID} -> offline`, 'list'];
    const r = await probeEnds({ probes });
    assert.deepEqual([r.cls, r.after, r.left, r.removed], ['timeout', [...before, `evaluate_script ${ID} -> past its bound`, ...stopOf(DAEMON)], [], true]);
  });
}

// --- R34: the browser pids in the record ---

test('acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]', async () => {
  const f = fixture({
    status: [RUNNING], procs: [OTHER, DAEMON, B1], parents: { [B1]: DAEMON },
    // The second listing shows a grandchild of the daemon, listed before its parent.
    beforeList: (n) => {
      if (n !== 2) return;
      f.procs.clear();
      for (const pid of [B2, OTHER, DAEMON, B1]) f.procs.add(pid);
      f.parents[B2] = B1;
    },
  });
  const s = await startSession(f.deps, f.options);
  assert.deepEqual(
    [browsers(f.recordAt('evaluate_script')), browsers(f.recordAtList(2)), s.browsers, devtools.readSession(f.deps, ID), f.log.map((e) => e.entry)],
    [[], [{ pid: B1, startMs: null }], [{ pid: B1, startMs: null }, { pid: B2, startMs: null }], s, launchLog('offline', 'refused')],
  );
});

test('acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]', async () => {
  const f = fixture({ status: [RUNNING, RUNNING], procs: [DAEMON, B1], parents: { [B1]: DAEMON }, probes: [out('fetched', { stdout: 'fetched' }), REFUSED] });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual([r.cls, browsers(f.recordAtList(2)), browsers(f.recordAt('stop ')), f.after(`probe ${DAEMON}`)], ['chrome-missing', [{ pid: B1, startMs: null }], [{ pid: B1, startMs: null }],[`evaluate_script ${ID} -> fetched`, 'list', ...stopOf(DAEMON)]]);
});

test('acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]', async () => {
  const interrupt = new Error('interrupted by the test');
  let deliver: ((error: unknown) => void) | undefined;
  let delivered = false;
  const f = fixture({
    status: [RUNNING, RUNNING], procs: [DAEMON, B1], parents: { [B1]: DAEMON },
    beforeList: (n) => {
      if (n === 1) {
        delivered = deliver !== undefined;
        deliver?.(interrupt);
      }
      // From the stop's first listing on, B1 is no longer a child of the daemon: only the identity names it.
      if (n === 2) f.parents[B1] = 1;
    },
  });
  f.deps.onInterrupt = (d) => (deliver = d);
  const err = await rejection(startSession(f.deps, f.options));
  assert.deepEqual(
    [err === interrupt, delivered, browsers(f.recordAtList(2)), browsers(f.recordAtList(3)), f.after(`probe ${DAEMON}`), f.bytes()],
    [true, true, [], [{ pid: B1, startMs: null }],[`evaluate_script ${ID} -> offline`, 'list', ...stopOf(DAEMON)], undefined],
  );
});

for (const [form, fails] of [['returns text', 'text'], ['throws', 'throw']] as const) {
  test(`acceptance 10: a listing after a probe call that ${form} ends the start with class daemon-unreachable, and the guard runs the stop once [R34]`, async () => {
    const r = await probeEnds({ listFails: (n) => (n === 1 ? fails : undefined) });
    assert.deepEqual(
      [r.cls, r.detail.includes(MARKER), r.after, r.left, r.removed],
      ['daemon-unreachable', false, [`evaluate_script ${ID} -> offline`, 'list', ...stopOf(DAEMON)], [], true],
    );
  });
}

test('acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]', async () => {
  let held = false;
  const f = fixture({
    status: [RUNNING, RUNNING], procs: [DAEMON, B1], parents: { [B1]: DAEMON },
    beforeList: (n) => {
      if (n === 1) writeFileSync(`${f.file}.lock`, `pid=${process.pid} at=2026-11-30T10:00:00.000Z nonce=held-by-the-test`);
      if (n === 2) f.parents[B1] = 1;
    },
    onCall: (entry) => {
      if (entry === `status ${ID} -> running ${DAEMON}` && existsSync(`${f.file}.lock`)) {
        held = true;
        unlinkSync(`${f.file}.lock`);
      }
    },
  });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual(
    [r.cls, held, browsers(f.recordAt('stop ')), f.after(`probe ${DAEMON}`), [...f.procs], f.bytes()],
    ['internal', true, [{ pid: B1, startMs: null }], [`evaluate_script ${ID} -> offline`, 'list', ...stopOf(DAEMON)], [], undefined],
  );
});

test('a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]', async () => {
  let gone = false;
  const f = fixture({
    status: [RUNNING, RUNNING], procs: [DAEMON, B1], parents: { [B1]: DAEMON },
    beforeList: (n) => {
      if (n === 1) {
        unlinkSync(f.file);
        gone = true;
      }
    },
  });
  const r = await failure(startSession(f.deps, f.options));
  assert.deepEqual(
    [r.cls, r.detail, gone, f.recordAt('stop ')?.daemon, browsers(f.recordAt('stop ')), [...f.procs], f.bytes()],
    ['internal', 'the session record is gone or changed after the launch', true, null, [{ pid: DAEMON, startMs: null }, { pid: B1, startMs: null }], [], undefined],
  );
});

// --- R3 decision 1, finding F1: the probe address is chosen by the host as the browser reads it (a URL host) ---

const PROBE_3 = 'http://127.0.0.3:59999/aidlc-probe';
/** A start with `patterns`: the probe argv of the two calls, the start argv and the patterns of the record. */
async function probedWith(patterns: string[]): Promise<{ probes: string[][]; start: string[]; recorded: string[] | undefined; f: Fixture }> {
  const f = fixture({ status: [RUNNING] });
  await startSession(f.deps, { ...f.options, allowedUrlPatterns: patterns });
  return { probes: f.calls.slice(2).map((c) => c.args), start: f.calls[0]!.args, recorded: devtools.readSession(f.deps, ID)?.allowedUrlPatterns, f };
}

for (const pattern of ['http://127.0.0.002:*/*', 'http://0x7f.0.0.2:*/*']) {
  test(`F1: the caller pattern ${pattern} names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]`, async () => {
    const r = await probedWith([pattern]);
    const want = [LOCALHOST, LOOPBACK, pattern];
    assert.deepEqual([r.probes, r.start, r.recorded], [[probeArgv(r.f, PROBE_3), probeArgv(r.f, ALLOWED)], startArgv(r.f, want), want]);
  });
}

/** Spellings of 127.0.0.2 that a URL parser reads as 127.0.0.2, and whether the closed form of the card accepts them. */
const ALIASES: Array<[string, 'accepted' | 'refused']> = [
  ['127.0.0.002', 'accepted'], // four parts of at most three digits, each at most 255
  ['0x7f.0.0.2', 'accepted'], // holds a letter
  ['0x7f000002', 'accepted'], // holds a letter
  ['127.2', 'refused'], // no letter and not four parts
  ['127.0.0.2.', 'refused'], // no letter and a trailing dot
  ['0177.0.0.2', 'refused'], // no letter and a part of four digits
  ['2130706434', 'refused'], // no letter and not a dotted address
];
for (const [alias, form] of ALIASES) {
  if (form === 'accepted') {
    test(`F1: the closed form accepts the alias ${alias} of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]`, async () => {
      const r = await probedWith([`http://${alias}/`]);
      assert.deepEqual(r.probes, [probeArgv(r.f, PROBE_3), probeArgv(r.f, ALLOWED)]);
    });
  } else {
    test(`F1: the closed form refuses the alias ${alias} of 127.0.0.2: class refused [R33]`, () => {
      refusedBy(() => devtools.checkAllowUrlPatterns([`http://${alias}/`]));
    });
  }
}

for (const alias of ['127.0.0.003', '0x7f.0.0.3']) {
  test(`F1: 127.0.0.2 and the alias ${alias} of 127.0.0.3 make 127.0.0.4 the probe address [R34]`, async () => {
    const r = await probedWith(['http://127.0.0.2/', `http://${alias}/`]);
    assert.deepEqual(r.probes, [probeArgv(r.f, 'http://127.0.0.4:59999/aidlc-probe'), probeArgv(r.f, ALLOWED)]);
  });
}

test('F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]', async () => {
  const f = fixture({ status: [RUNNING] });
  const patterns = Array.from({ length: 253 }, (_v, i) => `http://0x7f.0.0.${i + 2}/`);
  const r = await failure(startSession(f.deps, { ...f.options, allowedUrlPatterns: patterns }));
  assert.deepEqual([r.cls, f.calls, existsSync(f.file)], ['refused', [], false]);
});

for (const pattern of ['http://LOCALHOST/', 'http://127.0.0.001/', 'http://0x7f000001/']) {
  test(`F1: the caller pattern ${pattern}, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]`, async () => {
    const r = await probedWith([pattern]);
    assert.deepEqual([r.probes, r.recorded], [[probeArgv(r.f, PROBE_2), probeArgv(r.f, ALLOWED)], [LOCALHOST, LOOPBACK, pattern]]);
  });
}

// Issue 920: the URL parser of Node 22 refuses the host xn--zz and that of Node 24 accepts it, so its row follows the running parser.
const xnParses = URL.canParse('http://xn--zz/');
const xnMeasured = ({ 22: false, 24: true } as Record<string, boolean>)[process.versions.node.split('.')[0]!];
test('T0-ALLOW-URL-NODE24 acceptance 1: the URL parser refuses xn--zz on Node 22 and accepts it on Node 24', () => assert.equal(xnParses, xnMeasured ?? xnParses));
for (const host of ['a.0.0.1', '0x7g.0.0.1']) {
  test(`F1: a pattern whose host ${host} the closed form accepts and the URL parser refuses is refused before any call or record [R34]`, async () => {
    const f = fixture({ status: [RUNNING] });
    const r = await failure(startSession(f.deps, { ...f.options, allowedUrlPatterns: [`http://${host}/`] }));
    assert.deepEqual([r.cls, f.calls, existsSync(f.file)], ['refused', [], false]);
  });
}
test('T0-ALLOW-URL-NODE24 acceptance 2: http://xn--zz/ is refused before any call or record where the URL parser refuses its host, else probed and recorded [R34]', async () => {
  if (xnParses) {
    const r = await probedWith(['http://xn--zz/']);
    return assert.deepEqual([r.probes, r.recorded], [[probeArgv(r.f, PROBE_2), probeArgv(r.f, ALLOWED)], [LOCALHOST, LOOPBACK, 'http://xn--zz/']]);
  }
  const f = fixture({ status: [RUNNING] });
  const r = await failure(startSession(f.deps, { ...f.options, allowedUrlPatterns: ['http://xn--zz/'] }));
  assert.deepEqual([r.cls, f.calls, existsSync(f.file)], ['refused', [], false]);
});
