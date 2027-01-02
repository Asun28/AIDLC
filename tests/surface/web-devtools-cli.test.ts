// Card T1-WEB-DEVTOOLS-CLI: `aidlc web devtools start|run|status|stop` on top of the session functions (R22): the version line,
// the status lines from the records and one listing, the failure lines of a long detail, the interrupt, and the daemon probe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import childProcess, { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { run, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { PROCESS_LIST_TIMEOUT_MS, type ProcessRow } from '../../src/probes/processes.ts';
import { devtools, devtoolsAction, sessionRecordPath, type DevtoolsCall, type DevtoolsEnv, type DevtoolsSession, type GuardDeps, type SignalSource } from '../../src/delivery/web-devtools.ts';
import { WebError, webDeps } from '../../src/delivery/web.ts';
import { runCliInProcess as runCli } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';

for (const name of Object.keys(process.env).filter((n) => /^GIT_/i.test(n))) delete process.env[name]; // such a name can set an option or move git off the fixture
process.env['HOME'] = process.env['XDG_CONFIG_HOME'] = path.join(import.meta.dirname, 'no-git-settings'); // absent: git reads no settings of the user

const NOW = Date.parse('2026-11-30T10:00:00.000Z');
const BASE = process.pid >= 700_000 && process.pid < 900_000 ? 300_000 : 700_000;
const DAEMON = BASE + 1;
const DAEMON_DATE = '2026-11-30T09:59:59.000Z';
const DAEMON_START = Date.parse(DAEMON_DATE);
const CHECKED = '2026-11-30T09:30:00.000Z';
const FRESH_LINE = '[web] chrome-devtools-mcp 1.14.0 fresh; last registry check 2026-11-30T10:00:00.000Z';
const RECORD_LINE = `[web] chrome-devtools-mcp 1.14.0 cached (freshness unverified); last registry check ${CHECKED}`;
const PKG = 'chrome-devtools-mcp';
const OFFLINE = 'net::ERR_INTERNET_DISCONNECTED';
const IDS = ['1a2b3c4d-0000-4000-8000-000000000001', '1a2b3c4d-0000-4000-8000-000000000002', '1a2b3c4d-0000-4000-8000-000000000003'];

function measuredArgs(startArgs: readonly string[]): string[] {
  const values = (option: string) => startArgs.flatMap((a, i) => (a === option ? [startArgs[i + 1]!] : []));
  return ['--viaCli', '--headless', '--isolated', ...values('--allowedUrlPattern').map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics',
    ...values('--workspace').map((w) => `--filesystem-root=${w}`)];
}
const runningText = (id: string, args: string[]) =>
  `chrome-devtools-mcp daemon is running.\npid=${DAEMON} socket=C:\\Temp\\chrome-devtools-mcp-${id}-tester\\server.sock start-date=${DAEMON_DATE} version=1.14.0\nargs=${JSON.stringify(args)}\n`;

function receipt(command: string, args: string[], partial: Partial<ExecReceipt>): ExecReceipt {
  const at = new Date(NOW).toISOString();
  return { command, args, cwd: '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '', ...partial };
}

/** A complete install of chrome-devtools-mcp 1.14.0 with its bin file, as the cache publishes it. */
function seedInstall(cacheRoot: string): void {
  const dir = path.join(cacheRoot, 'registry.npmjs.org', PKG, '1.14.0');
  const pkgDir = path.join(dir, 'node_modules', PKG);
  mkdirSync(path.join(pkgDir, 'build', 'src', 'bin'), { recursive: true });
  writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify({ name: PKG, version: '1.14.0', bin: { 'chrome-devtools': 'build/src/bin/chrome-devtools.js' } }));
  writeFileSync(path.join(pkgDir, 'build', 'src', 'bin', 'chrome-devtools.js'), '');
  writeFileSync(path.join(dir, 'aidlc-complete.json'), '{}');
  writeFileSync(path.join(dir, 'node_modules', '.package-lock.json'), JSON.stringify({ packages: { [`node_modules/${PKG}`]: { integrity: 'sha512-x' } } }));
}

interface Setup {
  platform?: NodeJS.Platform;
  /** No injected listing: the probes read `ps` through the runner. */
  realListing?: boolean;
  /** Rows lack a start time, every listing fails, or only the first listing (the daemon probe of a start) fails or lacks the daemon. */
  rows?: 'no-start' | 'fail' | 'fail-first' | 'no-daemon-first';
  /** Pids the tool's `stop` ends; default every listed pid. */
  stopEnds?: number[];
  procs?: number[];
  onCall?: (verb: string) => void;
}

function fixture(setup: Setup = {}) {
  const stateRoot = tmpDir('devcli-state-');
  const cacheRoot = tmpDir('devcli-cache-');
  const workspace = realpathSync(tmpDir('devcli-ws-'));
  seedInstall(cacheRoot);
  const procs = new Set<number>(setup.procs ?? []);
  const calls: Array<{ command: string; args: string[] }> = [];
  let startArgs: string[] = [];
  let probes = 0;
  let listings = 0;
  let mono = 1000;
  const listed = (): ProcessRow[] => [...procs].map((pid) => ({ pid, ppid: 1, startMs: setup.rows === 'no-start' ? null : DAEMON_START, cpuMs: 0, command: 'x' }));
  const runner: Runner = async (command, args) => {
    calls.push({ command, args });
    if (command === 'npm') return receipt(command, args, { stdout: args[0] === 'config' ? 'https://registry.npmjs.org/\n' : '1.14.0\n' });
    if (command === 'ps') return receipt(command, args, { stdout: [...procs].map((pid) => `${pid} 1 00:01 00:00:00 node chrome-devtools\n`).join('') });
    const verb = args[1]!;
    setup.onCall?.(verb);
    if (verb === 'start') {
      startArgs = args.slice(2);
      procs.add(DAEMON);
      return receipt(command, args, {});
    }
    if (verb === 'status') return receipt(command, args, { stdout: procs.has(DAEMON) ? runningText(args[3]!, measuredArgs(startArgs)) : 'chrome-devtools-mcp daemon is not running.\n' });
    if (verb === 'stop') {
      for (const pid of setup.stopEnds ?? [...procs]) procs.delete(pid);
      return receipt(command, args, {});
    }
    if (verb === 'evaluate_script') return receipt(command, args, { stdout: probes++ % 2 === 0 ? `${OFFLINE}\n` : 'net::ERR_CONNECTION_REFUSED\n' });
    return receipt(command, args, { stdout: `TOOL ${JSON.stringify(args.slice(2))}\n` });
  };
  const deps: GuardDeps = {
    runner,
    now: () => NOW,
    probe: async (pid) => (pid === process.pid ? { alive: true, startMs: NOW - 60_000 } : { alive: false }),
    cacheRoot,
    stateRoot,
    env: { PATH: 'x', AIDLC_SESSION: 'devcli' },
    limits: { lockPollMs: 5 },
    releases: { [PKG]: { '1.14.0': 'sha512-x' }, 'modern-web-guidance': {} },
    platform: setup.platform ?? 'win32',
    ...(setup.realListing ? {} : {
      listProcesses: async () => {
        listings++;
        if (setup.rows === 'fail' || (setup.rows === 'fail-first' && listings === 1)) return 'unknown: the process listing failed';
        if (setup.rows === 'no-daemon-first' && listings === 1) return [];
        return listed();
      },
    }),
    monotonic: () => mono,
    sleep: async (ms) => void (mono += ms),
  };
  const listeners = new Map<string, Set<() => void>>();
  const signals: SignalSource = {
    on: (s, fn) => void (listeners.get(s) ?? listeners.set(s, new Set()).get(s)!).add(fn),
    off: (s, fn) => void listeners.get(s)?.delete(fn),
  };
  const fire = (s: string) => [...(listeners.get(s) ?? [])].forEach((fn) => fn());
  const count = () => [...listeners.values()].reduce((n, set) => n + set.size, 0);
  const env: DevtoolsEnv = { deps: () => deps, workspace: () => workspace, user: () => ({ username: 'tester', uid: -1 }), signals };
  return { stateRoot, cacheRoot, workspace, procs, calls, env, fire, count, toolCalls: () => calls.filter((c) => c.command === process.execPath) };
}

async function go(call: DevtoolsCall, env: DevtoolsEnv): Promise<{ stdout: string; stderr: string; code: number }> {
  const out: string[] = [];
  const err: string[] = [];
  let code = 0;
  await devtoolsAction(() => devtools(call, env), { stdout: (t) => void out.push(t), stderr: (t) => void err.push(t), exitCode: (c) => void (code = c) });
  return { stdout: out.join(''), stderr: err.join(''), code };
}

function record(id: string, daemon: number | null, extra: Partial<DevtoolsSession> = {}): DevtoolsSession {
  return {
    sessionId: id, package: PKG, version: '1.14.0', selectedAs: 'cached', checkedAt: CHECKED, binFile: '/c/bin.js', workspace: '/w', captureDir: `/c/captures/${id}`,
    allowedUrlPatterns: ['*://localhost:*/*', '*://127.0.0.1:*/*'], userName: 'tester', startedAt: '2026-11-30T09:00:00.000Z',
    daemon: daemon === null ? null : { pid: daemon, startMs: DAEMON_START, startDate: DAEMON_DATE }, browsers: [], ...extra,
  };
}
function writeRecord(stateRoot: string, r: DevtoolsSession): void {
  const file = sessionRecordPath(stateRoot, r.sessionId);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(r));
}

test('acceptance 1: status prints a live, an ended and a daemon-less record, no version line and no npm call [R22]', async () => {
  const f = fixture({ procs: [DAEMON] });
  writeRecord(f.stateRoot, record(IDS[0]!, DAEMON));
  writeRecord(f.stateRoot, record(IDS[1]!, DAEMON + 5));
  writeRecord(f.stateRoot, record(IDS[2]!, null));
  const r = await go({ command: 'status' }, f.env);
  const at = '2026-11-30T09:00:00.000Z';
  assert.deepEqual({ ...r, npm: f.calls.filter((c) => c.command === 'npm').length }, {
    stdout: `${IDS[0]} 1.14.0 pid ${DAEMON} live started ${at}\n${IDS[1]} 1.14.0 pid ${DAEMON + 5} ended started ${at}\n${IDS[2]} 1.14.0 pid none unknown started ${at}\n`,
    stderr: '', code: 0, npm: 0,
  });
});

test('acceptance 1: a status line holds no control character of a record, so each record is one line [R22]', async () => {
  const f = fixture({ procs: [DAEMON] });
  writeRecord(f.stateRoot, record(IDS[0]!, DAEMON, { version: '1.14.0\nforged line' }));
  const r = await go({ command: 'status' }, f.env);
  assert.equal(r.stdout, `${IDS[0]} 1.14.0 forged line pid ${DAEMON} live started 2026-11-30T09:00:00.000Z\n`);
});

test('acceptance 2: status with no record prints no devtools sessions and exits 0, and reads no listing [R22]', async () => {
  const f = fixture({ rows: 'fail' });
  assert.deepEqual(await go({ command: 'status' }, f.env), { stdout: 'no devtools sessions\n', stderr: '', code: 0 });
});

test('acceptance 2: status with a listing that cannot be read prints no record line and ends daemon-unreachable [R22]', async () => {
  const f = fixture({ rows: 'fail' });
  writeRecord(f.stateRoot, record(IDS[0]!, DAEMON));
  const r = await go({ command: 'status' }, f.env);
  assert.deepEqual({ stdout: r.stdout, code: r.code, cls: /^web: daemon-unreachable: /.test(r.stderr) }, { stdout: '', code: 1, cls: true });
});

test('acceptance 3: start selects, installs, checks the bin and starts the session in the workspace for the user, then prints the version line and the session [R22]', async () => {
  const f = fixture();
  const r = await go({ command: 'start', allowUrl: ['http://dev.example:8080/*'] }, f.env);
  const id = /^session ([0-9a-f-]{36})$/m.exec(r.stdout)?.[1] ?? '';
  const start = f.toolCalls().find((c) => c.args[1] === 'start')!;
  const values = (o: string) => start.args.flatMap((a, i) => (a === o ? [start.args[i + 1]] : []));
  assert.deepEqual({ stdout: r.stdout, stderr: r.stderr, code: r.code, bin: path.basename(start.args[0]!), workspace: values('--workspace')[0], patterns: values('--allowedUrlPattern') }, {
    stdout: `${FRESH_LINE}\nsession ${id}\n`, stderr: '', code: 0, bin: 'chrome-devtools.js', workspace: f.workspace,
    patterns: ['*://localhost:*/*', '*://127.0.0.1:*/*', 'http://dev.example:8080/*'],
  });
});

for (const [name, bin, extra] of [['a bin outside its package', '../outside.js', 'node_modules/outside.js'], ['a bin that is a directory', 'build', '']] as const) {
  test(`acceptance 3: start with ${name} is install-failed and starts nothing [R22]`, async () => {
    const f = fixture();
    const dir = path.join(f.cacheRoot, 'registry.npmjs.org', PKG, '1.14.0');
    if (extra) writeFileSync(path.join(dir, extra), '');
    writeFileSync(path.join(dir, 'node_modules', PKG, 'package.json'), JSON.stringify({ name: PKG, version: '1.14.0', bin: { 'chrome-devtools': bin } }));
    const r = await go({ command: 'start', allowUrl: [] }, f.env);
    assert.deepEqual({ code: r.code, cls: r.stderr.startsWith('web: install-failed:'), tool: f.toolCalls().length }, { code: 1, cls: true, tool: 0 });
  });
}

test('acceptance 6: stop of a session with no record is refused [R22]', async () => {
  const f = fixture();
  assert.deepEqual(await go({ command: 'stop', session: IDS[0]! }, f.env), { stdout: '', stderr: 'web: refused: no record of the session exists\n', code: 1 });
});

test('acceptance 4: start --allow-url * is refused with no runner call and nothing under the state or cache root [R22]', async () => {
  const f = fixture();
  const before = readdirSync(f.cacheRoot);
  const r = await go({ command: 'start', allowUrl: ['*'] }, f.env);
  assert.deepEqual({ code: r.code, refused: r.stderr.startsWith('web: refused:'), calls: f.calls.length, state: readdirSync(f.stateRoot), cache: readdirSync(f.cacheRoot) }, { code: 1, refused: true, calls: 0, state: [], cache: before });
});

test('acceptance 5: run prints the version line of the record with no npm call, then the tool output of the arguments as given [R22]', async () => {
  const f = fixture();
  const started = await go({ command: 'start', allowUrl: [] }, f.env);
  const id = /^session (\S+)$/m.exec(started.stdout)![1]!;
  const npmBefore = f.calls.filter((c) => c.command === 'npm').length;
  const r = await go({ command: 'run', session: id, tool: 'navigate_page', args: ['1', '--url', 'http://localhost:3000/'] }, f.env);
  assert.deepEqual({ ...r, npm: f.calls.filter((c) => c.command === 'npm').length - npmBefore }, {
    stdout: `${FRESH_LINE}\nTOOL ${JSON.stringify(['1', '--url', 'http://localhost:3000/', '--sessionId', id])}\n`, stderr: '', code: 0, npm: 0,
  });
});

test('acceptance 6: stop prints the version line of the record, then the pids the stop watched, with the registry unreachable [R22]', async () => {
  const f = fixture({ procs: [DAEMON, DAEMON + 2] });
  writeRecord(f.stateRoot, record(IDS[0]!, DAEMON, { browsers: [{ pid: DAEMON + 2, startMs: null }] }));
  const r = await go({ command: 'stop', session: IDS[0]! }, f.env);
  assert.deepEqual({ ...r, npm: f.calls.filter((c) => c.command === 'npm').length }, { stdout: `${RECORD_LINE}\nstopped ${IDS[0]} daemon ${DAEMON} browser ${DAEMON + 2}\n`, stderr: '', code: 0, npm: 0 });
});

test('acceptance 6: stop of a record with no daemon and no browser prints none for both [R22]', async () => {
  const f = fixture();
  writeRecord(f.stateRoot, record(IDS[0]!, null));
  const r = await go({ command: 'stop', session: IDS[0]! }, f.env);
  assert.deepEqual(r, { stdout: `${RECORD_LINE}\nstopped ${IDS[0]} daemon none browser none\n`, stderr: '', code: 0 });
});

test('acceptance 7: a failed stop of 100 pids prints its failure line, then the rest in lines of at most 200 characters with every pid whole [R22]', async () => {
  const pids = Array.from({ length: 100 }, (_, i) => DAEMON + 10 + i);
  const f = fixture({ procs: [DAEMON, ...pids], stopEnds: [] });
  writeRecord(f.stateRoot, record(IDS[0]!, DAEMON, { browsers: pids.map((pid) => ({ pid, startMs: null })) }));
  const r = await go({ command: 'stop', session: IDS[0]! }, f.env);
  const lines = r.stderr.split('\n').slice(0, -1);
  const tokens = new Set(lines.flatMap((l, i) => (i === 0 ? l.replace(/\.\.\.$/, '') : l).split(/[\s;:,()]+/)));
  assert.deepEqual({
    code: r.code, stdout: r.stdout, first: /^web: daemon-unreachable: .{300}\.\.\.$/u.test(lines[0]!), more: lines.length > 1,
    short: lines.slice(1).every((l) => l.length <= 200 && l.trim() !== '' && !l.includes('...')), missing: [DAEMON, ...pids].filter((pid) => !tokens.has(String(pid))),
  }, { code: 1, stdout: '', first: true, more: true, short: true, missing: [] });
});

test('acceptance 7: a token cut by the failure line is repeated whole on the next line, which holds only the detail [R22]', async () => {
  const err: string[] = [];
  let code = 0;
  const detail = `${'a'.repeat(296)} 12345678 tail`;
  await devtoolsAction(async () => {
    throw new WebError('tool-failed', detail);
  }, { stdout: () => {}, stderr: (t) => void err.push(t), exitCode: (c) => void (code = c) });
  assert.deepEqual({ code, stderr: err.join('') }, { code: 1, stderr: `web: tool-failed: ${'a'.repeat(296)} 123...\n12345678 tail\n` });
});

for (const [name, detail, rest] of [
  ['a detail of exactly 300 characters has no line after the failure line', `${'a'.repeat(290)} 123456789`, ''],
  ['a cut at a space repeats no token', `${'a'.repeat(294)} 12345 tail`, 'tail\n'],
  ['a detail with no space is cut where the line cut it', 'b'.repeat(350), `${'b'.repeat(50)}\n`],
] as const) {
  test(`acceptance 7: ${name} [R22]`, async () => {
    const err: string[] = [];
    await devtoolsAction(async () => {
      throw new WebError('tool-failed', detail);
    }, { stdout: () => {}, stderr: (t) => void err.push(t), exitCode: () => {} });
    assert.equal(err.join('').split('\n').slice(1).join('\n'), rest);
  });
}

for (const [signal, during] of [['SIGINT', 'start'], ['SIGTERM', 'start'], ['SIGINT', 'run']] as const) {
  test(`acceptance 8: ${signal} during ${during} is delivered as refused, interrupted by ${signal}, and the listener is removed [R22]`, async () => {
    let armed = false;
    let peak = 0;
    const f = fixture({ onCall: (verb) => {
      peak = Math.max(peak, f.count());
      if (armed && verb === (during === 'start' ? 'status' : 'navigate_page')) (armed = false, f.fire(signal));
    } });
    let call: DevtoolsCall = { command: 'start', allowUrl: [] };
    if (during === 'run') {
      const id = /^session (\S+)$/m.exec((await go(call, f.env)).stdout)![1]!;
      call = { command: 'run', session: id, tool: 'navigate_page', args: ['1'] };
    }
    armed = true;
    const r = await go(call, f.env);
    assert.deepEqual({ ...r, peak: peak > 0, left: f.count() }, { stdout: '', stderr: `web: refused: interrupted by ${signal}\n`, code: 1, peak: true, left: 0 });
  });
}

test('acceptance 8: an interrupt whose stop cannot confirm prints the detail of the stop too [R22]', async () => {
  let armed = true;
  const f = fixture({ stopEnds: [], onCall: (verb) => {
    if (armed && verb === 'status') (armed = false, f.fire('SIGINT'));
  } });
  const r = await go({ command: 'start', allowUrl: [] }, f.env);
  assert.deepEqual({ code: r.code, head: r.stderr.startsWith('web: refused: interrupted by SIGINT; the stop after it ended'), left: f.count() }, { code: 1, head: true, left: 0 });
});

test('acceptance 8: a start with no interrupt removes its listener [R22]', async () => {
  const f = fixture();
  const r = await go({ command: 'start', allowUrl: [] }, f.env);
  assert.deepEqual({ code: r.code, left: f.count() }, { code: 0, left: 0 });
});

test('acceptance 9: on an injected linux platform the start handler completes with the daemon probe of the ps listing [R22]', async () => {
  const f = fixture({ platform: 'linux', realListing: true });
  const r = await go({ command: 'start', allowUrl: [] }, f.env);
  assert.deepEqual({ stderr: r.stderr, code: r.code, ps: f.calls.some((c) => c.command === 'ps') }, { stderr: '', code: 0, ps: true });
});

for (const [name, rows] of [['a listing that fails', 'fail-first'], ['a row without a start time', 'no-start'], ['a listing without the pid', 'no-daemon-first']] as const) {
  test(`acceptance 9: ${name} gives the daemon no start time, so the start ends daemon-unreachable [R22]`, async () => {
    const f = fixture({ rows });
    const r = await go({ command: 'start', allowUrl: [] }, f.env);
    assert.deepEqual({ code: r.code, cls: /^web: daemon-unreachable: /.test(r.stderr) }, { code: 1, cls: true });
  });
}

/**
 * `runCli`, with one process as the answer to the Windows listing. The tests through the CLI prove how arguments reach the tool, and
 * the first listing of a CI runner can pass the production limit of 10 s (issue 1804). The real listing has its own test below.
 */
const runCliInProcess: typeof runCli = (argv, options) => {
  const { spawn } = childProcess;
  const answer = () => {
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough() });
    child.stdout.once('end', () => child.emit('close', 0, null)).end('{"pid":4,"ppid":0,"start":null,"cpu":0,"cmd":null}');
    return child;
  };
  // Every program but node and git is the listing, so a listing by another program is not started either.
  childProcess.spawn = ((c: string, a: string[], o: object) => (process.platform !== 'win32' || c === process.execPath || c === 'git' ? spawn(c, a, o) : answer())) as typeof spawn;
  syncBuiltinESMExports();
  return runCli(argv, options).finally(() => ((childProcess.spawn = spawn), syncBuiltinESMExports()));
};

/** A git repository, a state directory and a cache root the CLI resolves on every platform. */
function repository() {
  const repo = realpathSync(tmpDir('devcli-repo-'));
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: repo, encoding: 'utf8' }).status, 0);
  const stateDir = tmpDir('devcli-cli-state-');
  const home = tmpDir('devcli-home-');
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: stateDir, AIDLC_SESSION: 'devcli-session', LOCALAPPDATA: home, XDG_CACHE_HOME: home, HOME: home };
  delete env['AIDLC_ENTRY_DEBUG'];
  return { repo, stateDir, home, env };
}

test('acceptance 10: aidlc web devtools run <id> start exits 1 with web: refused and no aidlc line [R22]', async () => {
  const { repo, env } = repository();
  const r = await runCliInProcess(['web', 'devtools', 'run', IDS[0]!, 'start'], { cwd: repo, env });
  assert.deepEqual({ status: r.status, stdout: r.stdout, refused: /^web: refused: /.test(r.stderr), aidlc: /^aidlc:/m.test(r.stderr) }, { status: 1, stdout: '', refused: true, aidlc: false });
});

test('acceptance 5: through the CLI, run passes 1 --url http://localhost:3000/ after the tool name unchanged and prints the record version line [R22]', async () => {
  const { repo, stateDir, home, env } = repository();
  const id = IDS[1]!;
  const cacheRoot = path.join(home, 'aidlc', 'web');
  const capture = path.join(cacheRoot, 'captures', id);
  mkdirSync(capture, { recursive: true });
  const r0 = record(id, DAEMON, { workspace: repo, captureDir: capture, binFile: path.join(home, 'bin.mjs') });
  const status = runningText(id, ['--viaCli', '--headless', '--isolated', ...r0.allowedUrlPatterns.map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics', `--filesystem-root=${repo}`, `--filesystem-root=${capture}`]);
  writeFileSync(r0.binFile, `const a = process.argv.slice(2);\nprocess.stdout.write(a[0] === 'status' ? ${JSON.stringify(status)} : 'ARGS ' + JSON.stringify(a) + '\\n');\n`);
  writeRecord(stateDir, r0);
  const r = await runCliInProcess(['web', 'devtools', 'run', id, 'navigate_page', '1', '--url', 'http://localhost:3000/'], { cwd: repo, env });
  assert.deepEqual({ status: r.status, stderr: r.stderr, stdout: r.stdout, kept: existsSync(sessionRecordPath(stateDir, id)) }, {
    status: 0, stderr: '', stdout: `${RECORD_LINE}\nARGS ${JSON.stringify(['navigate_page', '1', '--url', 'http://localhost:3000/', '--sessionId', id])}\n`, kept: true,
  });
});

/** A session record whose bin is a script that answers `status` as the daemon of the record and prints the argv of any other call. */
function cliSession(daemon = DAEMON) {
  const { repo, stateDir, home, env } = repository();
  const id = IDS[2]!;
  const capture = path.join(home, 'aidlc', 'web', 'captures', id);
  mkdirSync(capture, { recursive: true });
  const r0 = record(id, daemon, { workspace: repo, captureDir: capture, binFile: path.join(home, 'bin.mjs') });
  const status = runningText(id, ['--viaCli', '--headless', '--isolated', ...r0.allowedUrlPatterns.map((p) => `--allowed-url-pattern=${p}`), '--no-performance-crux', '--no-usage-statistics', `--filesystem-root=${repo}`, `--filesystem-root=${capture}`]).replace(`pid=${DAEMON}`, `pid=${daemon}`);
  writeFileSync(r0.binFile, `const a = process.argv.slice(2);\nprocess.stdout.write(a[0] === 'status' ? ${JSON.stringify(status)} : 'ARGS ' + JSON.stringify(a) + '\\n');\n`);
  writeRecord(stateDir, r0);
  return { repo, stateDir, home, env, id };
}

test('the real process listing: a run asks for it with the production limit and records this test as a process below its parent', async () => {
  const { repo, stateDir, home, env, id } = cliSession(process.ppid);
  const limits = new Set<unknown>();
  // The time of the listing is that of the machine, so it gets 240 s, as in tests/infra/stray-processes.test.ts.
  const runner: Runner = (c, a, o) => (c === process.execPath || limits.add(o?.timeoutMs), run(c, a, { ...o, timeoutMs: 240_000 }));
  const r = await go({ command: 'run', session: id, tool: 'navigate_page', args: [] }, { deps: () => webDeps(stateDir, { env, home, runner }), workspace: () => repo });
  assert.deepEqual({ stderr: r.stderr, code: r.code, limits: [...limits] }, { stderr: '', code: 0, limits: [PROCESS_LIST_TIMEOUT_MS] });
  const { browsers } = JSON.parse(readFileSync(sessionRecordPath(stateDir, id), 'utf8')) as DevtoolsSession;
  assert.ok(browsers.some((b) => b.pid === process.pid), `pid ${process.pid} is not in ${JSON.stringify(browsers)}`);
});

for (const tail of [['--version'], ['--help'], ['--json'], ['--no-json'], ['--cwd', 'HOME']]) {
  test(`R3 F1: through the CLI, ${tail[0]} after the tool name reaches the tool unchanged and the CLI does not read it [R22]`, async () => {
    const { repo, home, env, id } = cliSession();
    const args = tail.map((t) => (t === 'HOME' ? home : t));
    const r = await runCliInProcess(['web', 'devtools', 'run', id, 'navigate_page', ...args], { cwd: repo, env });
    assert.deepEqual({ status: r.status, stderr: r.stderr, stdout: r.stdout }, { status: 0, stderr: '', stdout: `${RECORD_LINE}\nARGS ${JSON.stringify(['navigate_page', ...args, '--sessionId', id])}\n` });
  });
}

for (const tail of [['-V'], ['-h'], ['-C', 'HOME']]) {
  test(`R3 F1: through the CLI, ${tail[0]} after the tool name reaches the argument check of runTool, which refuses it [R22]`, async () => {
    const { repo, home, env, id } = cliSession();
    const r = await runCliInProcess(['web', 'devtools', 'run', id, 'navigate_page', ...tail.map((t) => (t === 'HOME' ? home : t))], { cwd: repo, env });
    assert.deepEqual({ status: r.status, stdout: r.stdout, refused: /^web: refused: a dash-led argument [^\n]*\n$/.test(r.stderr) }, { status: 1, stdout: '', refused: true });
  });
}

test('R3 F2: a stop that removes the record after the tool call released the session lock leaves the run its version line and output [R22]', async () => {
  const f = fixture();
  const id = /^session (\S+)$/m.exec((await go({ command: 'start', allowUrl: [] }, f.env)).stdout)![1]!;
  const file = sessionRecordPath(f.stateRoot, id);
  // The listener of the run is removed after runTool returned, so after its lock was released: the stop completes there.
  const signals: SignalSource = { on: f.env.signals!.on, off: (s, fn) => {
    f.env.signals!.off(s, fn);
    if (existsSync(file)) unlinkSync(file);
  } };
  const r = await go({ command: 'run', session: id, tool: 'navigate_page', args: ['1'] }, { ...f.env, signals });
  assert.deepEqual({ ...r, removed: !existsSync(file) }, { stdout: `${FRESH_LINE}\nTOOL ${JSON.stringify(['1', '--sessionId', id])}\n`, stderr: '', code: 0, removed: true });
});

test('R3 F1: through the CLI, with -C before web, --json after the tool name still reaches the tool unchanged [R22]', async () => {
  const { repo, env, id } = cliSession();
  const r = await runCliInProcess(['-C', repo, 'web', 'devtools', 'run', id, 'navigate_page', '--json'], { cwd: repo, env });
  assert.deepEqual({ status: r.status, stderr: r.stderr, stdout: r.stdout }, { status: 0, stderr: '', stdout: `${RECORD_LINE}\nARGS ${JSON.stringify(['navigate_page', '--json', '--sessionId', id])}\n` });
});

// R3 decision 2, F1 again: global options at any place before the tool name, and the tail after it read by no parser.
const PLACEMENTS: Array<[string, (id: string, repo: string, tail: string[]) => string[]]> = [
  ['--json before web', (id, _r, t) => ['--json', 'web', 'devtools', 'run', id, 'navigate_page', ...t]],
  ['--no-json between web and devtools', (id, _r, t) => ['web', '--no-json', 'devtools', 'run', id, 'navigate_page', ...t]],
  ['--json between devtools and run', (id, _r, t) => ['web', 'devtools', '--json', 'run', id, 'navigate_page', ...t]],
  ['-C <dir> between run and the session', (id, r, t) => ['web', 'devtools', 'run', '-C', r, id, 'navigate_page', ...t]],
  ['--cwd=<dir> between the session and the tool', (id, r, t) => ['web', 'devtools', 'run', id, `--cwd=${r}`, 'navigate_page', ...t]],
];
for (const [place, argvOf] of PLACEMENTS) {
  for (const tail of [['--version'], ['--help'], ['--json']]) {
    test(`R3 F1 (decision 2): through the CLI, with ${place}, ${tail[0]} after the tool name reaches the tool unchanged [R22]`, async () => {
      const { repo, env, id } = cliSession();
      const r = await runCliInProcess(argvOf(id, repo, tail), { cwd: repo, env });
      assert.deepEqual({ status: r.status, stderr: r.stderr, stdout: r.stdout }, { status: 0, stderr: '', stdout: `${RECORD_LINE}\nARGS ${JSON.stringify(['navigate_page', ...tail, '--sessionId', id])}\n` });
    });
  }
}

for (const [name, before] of [['an option the CLI does not know', '--bogus'], ['the -- separator', '--']] as const) {
  test(`R3 F1 (decision 2): through the CLI, ${name} before the tool name is refused and nothing after the tool is read [R22]`, async () => {
    const { repo, env, id } = cliSession();
    const r = await runCliInProcess(['web', 'devtools', 'run', before, id, 'navigate_page', '--version'], { cwd: repo, env });
    assert.deepEqual({ status: r.status, stdout: r.stdout, refused: /^web: refused: [^\n]*\n$/.test(r.stderr) }, { status: 1, stdout: '', refused: true });
  });
}

// R3 decision 2, P0: a refusal that needs no process comes before the deps (the CLI's repository lookup runs git) and any runner call.
for (const [name, call] of [
  ['run of the lifecycle tool start', { command: 'run', session: IDS[0]!, tool: 'start', args: [] }],
  ['run of the lifecycle tool stop', { command: 'run', session: IDS[0]!, tool: 'stop', args: [] }],
  ['run of the lifecycle tool status', { command: 'run', session: IDS[0]!, tool: 'status', args: [] }],
  ['run with the launch argument --workspace=/', { command: 'run', session: IDS[0]!, tool: 'navigate_page', args: ['--workspace=/'] }],
  ['run with the one-dash group -u', { command: 'run', session: IDS[0]!, tool: 'navigate_page', args: ['-u'] }],
  ['run with a session id outside the UUID form', { command: 'run', session: 'not-a-session', tool: 'navigate_page', args: [] }],
  ['stop with a session id outside the UUID form', { command: 'stop', session: '../x' }],
  ['start with the pattern *', { command: 'start', allowUrl: ['*'] }],
] as Array<[string, DevtoolsCall]>) {
  test(`R3 P0: ${name} is refused before the deps are built and with no process call [R22]`, async () => {
    const f = fixture();
    const built: string[] = [];
    const env: DevtoolsEnv = { ...f.env, deps: () => (built.push('deps'), f.env.deps()), workspace: () => (built.push('workspace'), f.env.workspace()), user: () => (built.push('user'), f.env.user!()) };
    const r = await go(call, env);
    assert.deepEqual({ code: r.code, refused: r.stderr.startsWith('web: refused:'), built, calls: f.calls.length }, { code: 1, refused: true, built: [], calls: 0 });
  });
}

test('R3 F1 (decision 2): through the CLI, -C<dir> as one token before the tool name is read by the CLI and the tail reaches the tool [R22]', async () => {
  const { repo, env, id } = cliSession();
  const r = await runCliInProcess(['web', 'devtools', 'run', `-C${repo}`, id, 'navigate_page', '--version'], { cwd: repo, env });
  assert.deepEqual({ status: r.status, stderr: r.stderr, stdout: r.stdout }, { status: 0, stderr: '', stdout: `${RECORD_LINE}\nARGS ${JSON.stringify(['navigate_page', '--version', '--sessionId', id])}\n` });
});

test('R3 F1 (decision 2): through the CLI, an argv of another devtools command is left to Commander whole, so its --help prints its help [R22]', async () => {
  const { repo, env, id } = cliSession();
  const r = await runCliInProcess(['web', 'devtools', 'stop', id, 'extra', '--help'], { cwd: repo, env });
  assert.deepEqual({ status: r.status, help: r.stdout.startsWith('Usage: aidlc web devtools stop') }, { status: 0, help: true });
});

const VERSION = (JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'package.json'), 'utf8')) as { version: string }).version;
for (const [flag, shows] of [['--version', `${VERSION}\n`], ['-V', `${VERSION}\n`], ['--help', 'Usage: aidlc web devtools run'], ['-h', 'Usage: aidlc web devtools run']] as const) {
  test(`R3 F1 (decision 2): through the CLI, ${flag} before the tool name is read by aidlc and the tool does not run [R22]`, async () => {
    const { repo, env, id } = cliSession();
    const r = await runCliInProcess(['web', 'devtools', 'run', id, flag, 'navigate_page', '--json'], { cwd: repo, env });
    assert.deepEqual({ status: r.status, shows: r.stdout.startsWith(shows), tool: r.stdout.includes('ARGS') }, { status: 0, shows: true, tool: false });
  });
}
