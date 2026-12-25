import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { scriptedRunner, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { completeInstalls, ensureInstall, recordLock, WEB_FAILURE_CLASSES, WebError, type WebDeps } from '../../src/delivery/web.ts';
import { tmpDir } from './helpers.ts';

const OWN_START = Date.parse('2026-11-29T00:00:00.000Z');
const NPMJS = 'registry.npmjs.org';
const NPMJS_URL = `https://${NPMJS}/`;
const PKG = 'modern-web-guidance';
/** The registry a repository's `.npmrc` would set; npm prints it only in a project directory, never at the cache root. */
const PROJECT_REGISTRY = 'https://project-registry.example.test/';
/** More probes of a live holder than any bound of these tests allows: a missing deadline check fails at once, never hangs. */
const MAX_PROBES = 10;

interface Call { command: string; args: string[]; cwd: string | undefined; env: NodeJS.ProcessEnv | undefined }
interface Installed { version?: string; binName?: string; binPath?: string; writeBin?: boolean }
interface Setup {
  registry?: string;
  install?: Partial<ExecReceipt>;
  installed?: Installed;
  onInstall?: (cwd: string) => void;
  reject?: NodeJS.ErrnoException;
  alive?: Record<number, number | undefined>;
  /** Called with each new clock reading. */
  onTick?: (ms: number) => void;
}

/** The files npm leaves in `cwd` for `<pkg>@<version>`: package.json and its bin file. */
function writePackage(cwd: string, pkg: string, version: string, binName: string, opts: Installed = {}): void {
  const dir = path.join(cwd, 'node_modules', pkg);
  mkdirSync(path.join(dir, 'bin'), { recursive: true });
  const binPath = opts.binPath ?? 'bin/cli.js';
  writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: pkg, version: opts.version ?? version, bin: { [opts.binName ?? binName]: binPath } }));
  if (opts.writeBin !== false) writeFileSync(path.join(dir, 'bin', 'cli.js'), '');
  writeFileSync(path.join(cwd, 'node_modules', '.package-lock.json'), JSON.stringify({ packages: { [`node_modules/${pkg}`]: { integrity: 'sha512-x' } } }));
}

/** A complete version directory as an earlier install published it. */
function seedComplete(root: string, host: string, version: string): string {
  const dir = path.join(root, host, PKG, version);
  writePackage(dir, PKG, version, PKG);
  writeFileSync(path.join(dir, 'aidlc-complete.json'), '{}');
  return dir;
}

function fixture(setup: Setup = {}) {
  const root = tmpDir('aidlc-web-cache-');
  const calls: Call[] = [];
  const scripted = scriptedRunner({
    'npm config get registry': {},
    'npm install': setup.install ?? {},
  });
  const runner: Runner = async (command, args, options = {}) => {
    calls.push({ command, args, cwd: options.cwd, env: options.env });
    if (setup.reject) throw setup.reject;
    if (args[0] === 'install' && options.cwd && (setup.install?.exitCode ?? 0) === 0) {
      const [pkg, version] = args[4]!.split('@') as [string, string];
      writePackage(options.cwd, pkg, version, pkg === PKG ? PKG : 'chrome-devtools', setup.installed);
      setup.onInstall?.(options.cwd);
    }
    const receipt = scripted(command, args, options);
    if (args[0] === 'config') receipt.stdout = `${options.cwd === deps.cacheRoot ? (setup.registry ?? `https://${NPMJS}/`) : PROJECT_REGISTRY}\n`;
    return receipt;
  };
  let clock = OWN_START;
  const alive: Record<number, number | undefined> = { [process.pid]: OWN_START, ...setup.alive };
  const probes: Record<number, number> = {};
  const deps: WebDeps = {
    runner,
    now: () => {
      clock += 1000;
      setup.onTick?.(clock);
      return clock;
    },
    probe: async (pid) => {
      if (pid !== process.pid && (probes[pid] = (probes[pid] ?? 0) + 1) > MAX_PROBES) throw new Error(`pid ${pid} probed more than ${MAX_PROBES} times`);
      return pid in alive ? { alive: true, startMs: alive[pid] } : { alive: false };
    },
    cacheRoot: root,
    stateRoot: tmpDir('aidlc-web-state-'),
    env: { PATH: 'x' },
    limits: { lockPollMs: 1, installLockWaitMs: 5000 },
    releases: { [PKG]: { '1.0.2': 'sha512-x', '1.10.0': 'sha512-x', '1.0.2&calc': 'sha512-x' }, 'chrome-devtools-mcp': { '1.14.0': 'sha512-x' } },
  };
  const installs = () => calls.filter((c) => c.args[0] === 'install');
  const elapsed = () => clock - OWN_START;
  const advance = (ms: number) => void (clock += ms);
  return { root, calls, installs, deps, elapsed, advance };
}

async function failure(promise: Promise<unknown>): Promise<WebError> {
  try {
    await promise;
  } catch (err) {
    assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
    return err;
  }
  assert.fail('expected a WebError');
}

const holder = (root: string, host: string, rec: { pid: number; pidStart: number | null; nonce: string }): string => {
  const file = path.join(root, host, PKG, 'install.json');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(rec));
  return file;
};

test('acceptance 1: ensureInstall reads the registry, runs one npm install with fixed argv in a staging cwd and leaves a marked version directory [R5] [R6]', async () => {
  const { root, calls, deps } = fixture();
  const dir = await ensureInstall(deps, PKG, '1.0.2');
  assert.deepEqual(calls.map((c) => [c.command, ...c.args]), [
    ['npm', 'config', 'get', 'registry'],
    ['npm', 'install', '--prefix', '.', '--ignore-scripts', `${PKG}@1.0.2`],
  ]);
  const cwd = calls[1]!.cwd!;
  assert.equal(path.dirname(cwd), path.join(root, NPMJS, PKG));
  assert.match(path.basename(cwd), /^\.staging-/);
  assert.equal(calls.some((c) => c.args.some((a) => a.includes(root))), false);
  assert.equal(dir, path.join(root, NPMJS, PKG, '1.0.2'));
  assert.ok(existsSync(path.join(dir, 'aidlc-complete.json')));
});

test('acceptance 2: a registry of another host puts the install under a directory named for that host [R6]', async () => {
  const { root, deps } = fixture({ registry: 'https://npm.example.test/' });
  const dir = await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(dir, path.join(root, 'npm.example.test', PKG, '1.0.2'));
});

test('acceptance 3: a holder whose process is alive is never replaced, however old, and the waiter ends with timeout at the bound [R5]', async () => {
  const { root, installs, deps } = fixture({ alive: { 424242: OWN_START - 1500 } });
  const file = holder(root, NPMJS, { pid: 424242, pidStart: OWN_START - 1000, nonce: 'held' });
  utimesSync(file, new Date('2020-01-01T00:00:00.000Z'), new Date('2020-01-01T00:00:00.000Z'));
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'timeout');
  assert.equal(installs().length, 0);
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).nonce, 'held');
});

test('acceptance 4: a holder whose process has ended is replaced, the install runs and the release removes the record [R5]', async () => {
  const { root, installs, deps } = fixture();
  const file = holder(root, NPMJS, { pid: 424243, pidStart: OWN_START, nonce: 'gone' });
  await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(installs().length, 1);
  assert.equal(existsSync(file), false);
});

test('acceptance 4: a holder whose pid now belongs to another process (start outside the tolerance) is replaced [R5]', async () => {
  const { root, installs, deps } = fixture({ alive: { 424244: OWN_START + 5000 } });
  holder(root, NPMJS, { pid: 424244, pidStart: OWN_START, nonce: 'reused-pid' });
  await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(installs().length, 1);
});

test('acceptance 5: a release with another nonce than the record holds leaves the record unchanged [R5]', async () => {
  const { root, deps } = fixture();
  const file = path.join(root, 'locks', 'session.op.json');
  const other = { pid: 424245, pidStart: OWN_START, nonce: 'someone-else' };
  const result = await recordLock(deps, file, 5000, async () => {
    writeFileSync(file, JSON.stringify(other));
    return 'body-result';
  });
  assert.equal(result, 'body-result');
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), other);
});

test('acceptance 6: a version directory without the marker is not listed, not returned and is replaced by the next install [R6]', async () => {
  const { root, installs, deps } = fixture();
  const dir = seedComplete(root, NPMJS, '1.0.2');
  fs.rmSync(path.join(dir, 'aidlc-complete.json'));
  writeFileSync(path.join(dir, 'left-by-crash.txt'), '');
  assert.deepEqual(completeInstalls(deps, NPMJS_URL, PKG), []);
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), dir);
  assert.equal(installs().length, 1);
  assert.equal(existsSync(path.join(dir, 'left-by-crash.txt')), false);
  assert.ok(existsSync(path.join(dir, 'aidlc-complete.json')));
});

test('acceptance 7: a version directory whose package.json holds another version is treated as incomplete [R6]', async () => {
  const { root, installs, deps } = fixture();
  const dir = seedComplete(root, NPMJS, '1.0.2');
  writeFileSync(path.join(dir, 'node_modules', PKG, 'package.json'), JSON.stringify({ name: PKG, version: '1.0.1', bin: { [PKG]: 'bin/cli.js' } }));
  assert.deepEqual(completeInstalls(deps, NPMJS_URL, PKG), []);
  await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(installs().length, 1);
  assert.equal(JSON.parse(readFileSync(path.join(dir, 'node_modules', PKG, 'package.json'), 'utf8')).version, '1.0.2');
});

test('acceptance 8: a complete version directory is reused with no install call, and 1.10.0 is listed before 1.9.0 [R6]', async () => {
  const { root, installs, deps } = fixture();
  seedComplete(root, NPMJS, '1.9.0');
  const dir = seedComplete(root, NPMJS, '1.10.0');
  assert.deepEqual(completeInstalls(deps, NPMJS_URL, PKG), ['1.10.0', '1.9.0']);
  assert.equal(await ensureInstall(deps, PKG, '1.10.0'), dir);
  assert.equal(installs().length, 0);
});

test('acceptance 9: an npm install that exits 1 gives install-failed and leaves no version and no staging directory [R5]', async () => {
  const { root, deps } = fixture({ install: { exitCode: 1, stderr: 'npm ERR! 404' } });
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'install-failed');
  assert.deepEqual(readdirSync(path.join(root, NPMJS, PKG)).filter((n) => n !== 'install.json'), []);
});

test('acceptance 10: a receipt of a command that could not be started gives npm-missing [R5]', async () => {
  const { deps } = fixture({ install: { exitCode: null, timedOut: false, stderr: '\n[spawn error] spawn npm ENOENT' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'npm-missing');
});

test('acceptance 10: a runner rejection with code ENOENT gives npm-missing [R5]', async () => {
  const { deps } = fixture({ reject: Object.assign(new Error('spawn npm ENOENT'), { code: 'ENOENT' }) });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'npm-missing');
});

test('acceptance 11: a receipt with timedOut true gives timeout [R5]', async () => {
  const { deps } = fixture({ install: { exitCode: null, timedOut: true } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'timeout');
});

test('acceptance 11: a rename that throws gives install-failed and leaves no version directory [R5]', async () => {
  const { root, deps } = fixture();
  const target = path.join(root, NPMJS, PKG, '1.0.2');
  const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = mod.renameSync!;
  mod.renameSync = (...args: unknown[]) => {
    if (args[1] === target) throw Object.assign(new Error('EPERM: rename'), { code: 'EPERM' });
    return real(...args);
  };
  syncBuiltinESMExports();
  let err: WebError;
  try {
    err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  } finally {
    mod.renameSync = real;
    syncBuiltinESMExports();
  }
  assert.equal(err.failureClass, 'install-failed');
  assert.deepEqual(readdirSync(path.join(root, NPMJS, PKG)).filter((n) => n !== 'install.json'), []);
});

test('acceptance 12: WEB_FAILURE_CLASSES holds the eleven classes of spec R9 in order [R5]', () => {
  assert.deepEqual([...WEB_FAILURE_CLASSES], ['registry-unreachable', 'npm-missing', 'install-failed', 'guide-not-found', 'feature-gate', 'tool-failed', 'chrome-missing', 'daemon-unreachable', 'timeout', 'refused', 'internal']);
});

test('acceptance 1 guard: a version that is not three dot-separated numbers is refused before any npm call [R5]', async () => {
  const { calls, deps } = fixture();
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2&calc'))).failureClass, 'refused');
  assert.equal(calls.length, 0);
});

test('acceptance 1 guard: a package outside the bin table is refused before any npm call [R5]', async () => {
  const { calls, deps } = fixture();
  assert.equal((await failure(ensureInstall(deps, 'left-pad' as typeof PKG, '1.0.2'))).failureClass, 'refused');
  assert.equal(calls.length, 0);
});

test('acceptance 1 guard: chrome-devtools-mcp is verified by its bin chrome-devtools [R5]', async () => {
  const { root, deps } = fixture();
  assert.equal(await ensureInstall(deps, 'chrome-devtools-mcp', '1.14.0'), path.join(root, NPMJS, 'chrome-devtools-mcp', '1.14.0'));
});

test('acceptance 1 guard: an install that put another version in package.json gives install-failed and publishes nothing [R5]', async () => {
  const { root, deps } = fixture({ installed: { version: '1.0.1' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
  assert.equal(existsSync(path.join(root, NPMJS, PKG, '1.0.2')), false);
});

test('acceptance 1 guard: an install without the bin file gives install-failed [R5]', async () => {
  const { deps } = fixture({ installed: { writeBin: false } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('acceptance 1 guard: an install without the bin name in its bin table gives install-failed [R5]', async () => {
  const { deps } = fixture({ installed: { binName: 'other' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('acceptance 1 guard: a bin path outside the package directory gives install-failed [R5]', async () => {
  // `../../../install.json` is the lock record, a file that exists during the install, outside the package directory.
  const { deps } = fixture({ installed: { binPath: '../../../install.json' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('acceptance 6 guard: a complete target that appeared during the install is reused and the staging directory removed [R6]', async () => {
  const { root, deps } = fixture({ onInstall: () => writeFileSync(path.join(seedComplete(root, NPMJS, '1.0.2'), 'first.txt'), '') });
  const dir = await ensureInstall(deps, PKG, '1.0.2');
  assert.ok(existsSync(path.join(dir, 'first.txt')));
  assert.deepEqual(readdirSync(path.join(root, NPMJS, PKG)).filter((n) => n.startsWith('.staging-')), []);
});

test('acceptance 3 guard: a live holder without a recorded start time is not replaced [R5]', async () => {
  const { root, installs, deps } = fixture({ alive: { 424246: OWN_START + 60_000 } });
  holder(root, NPMJS, { pid: 424246, pidStart: null, nonce: 'no-start' });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'timeout');
  assert.equal(installs().length, 0);
});

test('acceptance 3 guard: a live holder that took the record after it was read is not replaced [R5]', async () => {
  const { root, installs, deps } = fixture({ alive: { 424248: OWN_START } });
  const file = holder(root, NPMJS, { pid: 424247, pidStart: OWN_START, nonce: 'ended' });
  const probe = deps.probe;
  deps.probe = async (pid) => {
    if (pid === 424247) writeFileSync(file, JSON.stringify({ pid: 424248, pidStart: OWN_START, nonce: 'took-over' }));
    return probe(pid);
  };
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'timeout');
  assert.equal(installs().length, 0);
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).nonce, 'took-over');
});

test('acceptance 6 guard: an install another process completed while this one waited for the lock is reused with no install call [R6]', async () => {
  const { root, installs, deps } = fixture();
  holder(root, NPMJS, { pid: 424249, pidStart: OWN_START, nonce: 'finishing' });
  const probe = deps.probe;
  deps.probe = async (pid) => {
    if (pid === 424249) seedComplete(root, NPMJS, '1.0.2');
    return probe(pid);
  };
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), path.join(root, NPMJS, PKG, '1.0.2'));
  assert.equal(installs().length, 0);
});

test('acceptance 10 guard: a receipt ended by a signal without a spawn error gives install-failed, not npm-missing [R5]', async () => {
  const { deps } = fixture({ install: { exitCode: null, signal: 'SIGKILL', stderr: '' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('acceptance 2 guard: a registry setting that is not a URL gives install-failed and no install [R6]', async () => {
  const { installs, deps } = fixture({ registry: 'undefined' });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
  assert.equal(installs().length, 0);
});

test('acceptance 8 guard: a complete version directory is reused while a live process holds the install lock [R6]', async () => {
  const { root, installs, deps } = fixture({ alive: { 424250: OWN_START } });
  holder(root, NPMJS, { pid: 424250, pidStart: OWN_START, nonce: 'installing-another' });
  const dir = seedComplete(root, NPMJS, '1.0.2');
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), dir);
  assert.equal(installs().length, 0);
});

// Repair of the R3 block, decision 1 (findings F1 to F8).

test('F1: an alive holder ends the waiter with timeout once the injected bound has passed, after a bounded number of polls [R5]', async () => {
  const { root, deps, elapsed } = fixture({ alive: { 424251: OWN_START } });
  holder(root, NPMJS, { pid: 424251, pidStart: OWN_START, nonce: 'held' });
  let polls = 0;
  const probe = deps.probe;
  deps.probe = async (pid) => {
    if (pid === 424251) polls += 1;
    return probe(pid);
  };
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'timeout');
  assert.ok(elapsed() >= 5000 && elapsed() <= 10_000, `timeout after ${elapsed()} ms of injected time`);
  assert.ok(polls >= 1 && polls <= 6, `${polls} polls`);
});

test('F6: a holder whose process ends while the waiter probes past the bound gives timeout and the body never runs [R5]', async () => {
  const { root, deps, advance, elapsed } = fixture();
  const file = holder(root, NPMJS, { pid: 424252, pidStart: OWN_START, nonce: 'held' });
  deps.probe = async (pid) => {
    if (pid === process.pid) return { alive: true, startMs: OWN_START };
    advance(3000);
    return elapsed() >= 7000 ? { alive: false } : { alive: true, startMs: OWN_START };
  };
  let ran = false;
  const err = await failure(recordLock(deps, file, 5000, async () => void (ran = true)));
  assert.equal(err.failureClass, 'timeout');
  assert.equal(ran, false);
});

test('F6: a holder that releases the record during the wait after the bound gives timeout and the body never runs [R5]', async () => {
  let file = '';
  const { root, deps } = fixture({
    alive: { 424253: OWN_START },
    onTick: (ms) => {
      if (ms - OWN_START >= 5000 && existsSync(file)) unlinkSync(file);
    },
  });
  file = holder(root, NPMJS, { pid: 424253, pidStart: OWN_START, nonce: 'held' });
  let ran = false;
  const err = await failure(recordLock(deps, file, 5000, async () => void (ran = true)));
  assert.equal(err.failureClass, 'timeout');
  assert.equal(ran, false);
});

/** Asserts that a registry value is refused with install-failed, no install call and no file-system change. */
async function refusedRegistry(registry: string): Promise<void> {
  const parent = tmpDir('aidlc-web-parent-');
  const { installs, deps } = fixture({ registry });
  deps.cacheRoot = path.join(parent, 'cache');
  mkdirSync(deps.cacheRoot);
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
  assert.equal(installs().length, 0);
  assert.deepEqual(readdirSync(parent), ['cache']);
  assert.deepEqual(readdirSync(deps.cacheRoot), []);
}

test('F2: registry https://../ is refused with install-failed and no file-system change [R6]', () => refusedRegistry('https://../'));
test('F2: registry https://%2e%2e/ is refused with install-failed and no file-system change [R6]', () => refusedRegistry('https://%2e%2e/'));
test('F2: registry https://./ is refused with install-failed and no file-system change [R6]', () => refusedRegistry('https://./'));
test('F2: an empty registry line is refused with install-failed and no file-system change [R6]', () => refusedRegistry(''));
test('F2: a file: registry URL is refused with install-failed and no file-system change [R6]', () => refusedRegistry('file:///c:/registry'));
test('F2: a registry host with a trailing dot is refused with install-failed and no file-system change [R6]', () => refusedRegistry('https://npm.example.test./'));
test('F2: a registry host with an empty label is refused with install-failed and no file-system change [R6]', () => refusedRegistry('https://npm..test/'));
test('F2: a registry host with an underscore is refused with install-failed and no file-system change [R6]', () => refusedRegistry('https://npm_x.test/'));
test('F2: a bracketed IPv6 registry host is refused with install-failed and no file-system change [R6]', () => refusedRegistry('http://[::1]:4873/'));

test('F2: a registry with a port gets the directory <host>_<port> [R6]', async () => {
  const { root, deps } = fixture({ registry: 'http://localhost:4873/' });
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), path.join(root, 'localhost_4873', PKG, '1.0.2'));
});

test('F2: a registry with the default port of its scheme gets the directory of the host alone [R6]', async () => {
  const { root, deps } = fixture({ registry: 'https://registry.npmjs.org:443/' });
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), path.join(root, NPMJS, PKG, '1.0.2'));
});

test('F2: a registry URL with a path gets the directory of its host [R6]', async () => {
  const { root, deps } = fixture({ registry: 'https://reg.example.test/npm/private/' });
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), path.join(root, 'reg.example.test', PKG, '1.0.2'));
});

test('F2: an upper-case registry host gets the directory of its lower-case form [R6]', async () => {
  const { root, deps } = fixture({ registry: 'https://NPM.Example.TEST/' });
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), path.join(root, 'npm.example.test', PKG, '1.0.2'));
});

test('F2: an IPv4 registry host with a port gets the directory <address>_<port> [R6]', async () => {
  const { root, deps } = fixture({ registry: 'http://127.0.0.1:4873/' });
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), path.join(root, '127.0.0.1_4873', PKG, '1.0.2'));
});

test('F3: completeInstalls refuses registry https://../ with install-failed and lists nothing outside the cache root [R6]', () => {
  const { root, deps } = fixture();
  deps.cacheRoot = path.join(root, 'cache');
  mkdirSync(deps.cacheRoot);
  seedComplete(root, '', '1.0.2');
  assert.throws(() => completeInstalls(deps, 'https://../', PKG), (err) => err instanceof WebError && err.failureClass === 'install-failed');
});

test('F3: completeInstalls lists the versions of a registry with a port under <host>_<port> [R6]', () => {
  const { root, deps } = fixture();
  seedComplete(root, 'localhost_4873', '1.0.2');
  assert.deepEqual(completeInstalls(deps, 'http://localhost:4873/', PKG), ['1.0.2']);
});

test('F4: the install receives the registry the directory is named for in its environment, with the argv unchanged [R5] [R6]', async () => {
  const { installs, deps } = fixture({ registry: 'https://npm.example.test/' });
  await ensureInstall(deps, PKG, '1.0.2');
  const call = installs()[0]!;
  assert.deepEqual(call.args, ['install', '--prefix', '.', '--ignore-scripts', `${PKG}@1.0.2`]);
  assert.equal(call.env?.npm_config_registry, 'https://npm.example.test/');
});

test('F4: another spelling of npm_config_registry in the deps environment is not passed, and neither environment changes [R5]', async () => {
  const { installs, deps } = fixture({ registry: 'https://npm.example.test/' });
  deps.env = { PATH: 'x', NPM_CONFIG_REGISTRY: 'https://other.example.test/' };
  const before = process.env.npm_config_registry;
  await ensureInstall(deps, PKG, '1.0.2');
  const env = installs()[0]!.env!;
  assert.deepEqual(Object.keys(env).filter((k) => k.toLowerCase() === 'npm_config_registry'), ['npm_config_registry']);
  assert.deepEqual(deps.env, { PATH: 'x', NPM_CONFIG_REGISTRY: 'https://other.example.test/' });
  assert.equal(process.env.npm_config_registry, before);
});

test('F5: a bin of "." (the package directory) gives install-failed [R5]', async () => {
  const { deps } = fixture({ installed: { binPath: '.' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('F5: a bin that names an existing subdirectory gives install-failed [R5]', async () => {
  const { deps } = fixture({ installed: { binPath: 'bin' } });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('F5: a bin reached through a link that leaves the package directory gives install-failed [R5]', async () => {
  const outside = tmpDir('aidlc-web-outside-');
  writeFileSync(path.join(outside, 'cli.js'), '');
  const { deps } = fixture({ installed: { binPath: 'out/cli.js' }, onInstall: (cwd) => symlinkSync(outside, path.join(cwd, 'node_modules', PKG, 'out'), 'junction') });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('F7: a probe that rejects leaves recordLock as a WebError of class internal [R5]', async () => {
  const { root, deps } = fixture();
  const file = holder(root, NPMJS, { pid: 424254, pidStart: OWN_START, nonce: 'held' });
  deps.probe = async (pid) => {
    if (pid === 424254) throw new Error('process listing failed');
    return { alive: true, startMs: OWN_START };
  };
  assert.equal((await failure(recordLock(deps, file, 5000, async () => 1))).failureClass, 'internal');
});

test('F7: a malformed holder record leaves recordLock as a WebError of class internal [R5]', async () => {
  const { root, deps } = fixture();
  const file = path.join(root, 'lock.json');
  writeFileSync(file, '{not json');
  assert.equal((await failure(recordLock(deps, file, 5000, async () => 1))).failureClass, 'internal');
});

test('F7: a lock directory that cannot be created leaves recordLock as a WebError of class internal [R5]', async () => {
  const { root, deps } = fixture();
  writeFileSync(path.join(root, 'a-file'), '');
  assert.equal((await failure(recordLock(deps, path.join(root, 'a-file', 'lock.json'), 5000, async () => 1))).failureClass, 'internal');
});

test('F7: a body that throws a plain error leaves recordLock as a WebError of class internal and the record is released [R5]', async () => {
  const { root, deps } = fixture();
  const file = path.join(root, 'lock.json');
  const err = await failure(
    recordLock(deps, file, 5000, async () => {
      throw new Error('boom');
    }),
  );
  assert.equal(err.failureClass, 'internal');
  assert.equal(existsSync(file), false);
});

test('F7: a WebError of the body leaves recordLock unchanged [R5]', async () => {
  const { root, deps } = fixture();
  const thrown = new WebError('refused', 'no');
  const err = await failure(
    recordLock(deps, path.join(root, 'lock.json'), 5000, async () => {
      throw thrown;
    }),
  );
  assert.equal(err, thrown);
});

test('F7: a cache root that is a file gives install-failed from ensureInstall [R5]', async () => {
  const { root, deps } = fixture();
  deps.cacheRoot = path.join(root, 'a-file');
  writeFileSync(deps.cacheRoot, '');
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
});

test('F8: a package directory that cannot be listed gives install-failed from completeInstalls [R6]', () => {
  const { root, deps } = fixture();
  mkdirSync(path.join(root, NPMJS));
  writeFileSync(path.join(root, NPMJS, PKG), '');
  assert.throws(() => completeInstalls(deps, NPMJS_URL, PKG), (err) => err instanceof WebError && err.failureClass === 'install-failed');
});

test('F2 guard: a registry URL of another scheme with a plain host is refused with install-failed and no file-system change [R6]', () => refusedRegistry('ftp://npm.example.test/'));

// Repair of the R3 block, decision 2 (findings F1, F4, F6 raised again, F9 and F10).

/** Runs `body` with `fs[name]` replaced by `fake`, which receives the real function; the real one is restored after. */
async function withFs<T>(name: 'mkdirSync' | 'openSync', fake: (real: (...args: unknown[]) => unknown, ...args: unknown[]) => unknown, body: () => Promise<T>): Promise<T> {
  const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = mod[name]!;
  mod[name] = (...args: unknown[]) => fake(real, ...args);
  syncBuiltinESMExports();
  try {
    return await body();
  } finally {
    mod[name] = real;
    syncBuiltinESMExports();
  }
}

const eacces = (): Error => Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' });
const failOn = (target: string) => (real: (...args: unknown[]) => unknown, ...args: unknown[]): unknown => {
  if (args[0] === target) throw eacces();
  return real(...args);
};

/** A synthetic password: a canary that no error text, path or cache file may contain. */
const CANARY = 'synthetic-secret';

/** Asserts that an error and every name and file under `root` hold neither the canary nor a user name. */
function noCredential(err: WebError, root: string): void {
  const text = `${err.message}\n${String(err)}\n${err.stack ?? ''}`;
  assert.equal(text.includes(CANARY), false, text);
  assert.equal(text.includes('user:'), false, text);
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [e.name, ...files(path.join(dir, e.name))] : [e.name, readFileSync(path.join(dir, e.name), 'utf8')]));
  assert.equal(files(root).some((s) => s.includes(CANARY) || s.includes('user:')), false);
}

test('F4: the registry call runs at the cache root, and a project registry reaches no path, environment or call [R5] [R6]', async () => {
  const { root, calls, deps } = fixture({ registry: 'https://user-registry.example.test/' });
  const dir = await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(calls[0]!.cwd, root);
  assert.equal(dir, path.join(root, 'user-registry.example.test', PKG, '1.0.2'));
  assert.equal(calls[1]!.env?.npm_config_registry, 'https://user-registry.example.test/');
  assert.equal(JSON.stringify(calls).includes('project-registry'), false);
  assert.equal(readdirSync(root).includes('project-registry.example.test'), false);
});

test('F4: a cache root that does not exist yet is created before the registry call runs in it [R6]', async () => {
  const { root, calls, deps } = fixture();
  deps.cacheRoot = path.join(root, 'new', 'cache');
  let existed = false;
  const runner = deps.runner;
  deps.runner = async (command, args, options) => {
    if (args[0] === 'config') existed = existsSync(options?.cwd ?? '');
    return runner(command, args, options);
  };
  await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(calls[0]!.cwd, deps.cacheRoot);
  assert.equal(existed, true);
});

test('F9: a registry URL with a user name and password is refused and neither reaches the error or the cache [R6]', async () => {
  const { root, installs, deps } = fixture({ registry: `https://user:${CANARY}@registry.example.test/` });
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'install-failed');
  assert.equal(installs().length, 0);
  noCredential(err, root);
});

test('F9: a registry URL with a user name alone is refused with install-failed [R6]', async () => {
  const { installs, deps } = fixture({ registry: 'https://someone@registry.example.test/' });
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'install-failed');
  assert.equal(installs().length, 0);
});

test('F9: a credential-bearing IPv6 registry URL is refused and the credential reaches no error [R6]', async () => {
  const { root, deps } = fixture({ registry: `https://user:${CANARY}@[::1]/` });
  noCredential(await failure(ensureInstall(deps, PKG, '1.0.2')), root);
});

test('F9: a malformed registry value that holds a credential is refused and the credential reaches no error [R6]', async () => {
  const { root, deps } = fixture({ registry: `user:${CANARY} not a url` });
  noCredential(await failure(ensureInstall(deps, PKG, '1.0.2')), root);
});

test('F9: an npm failure whose stderr holds a credential gives install-failed and the credential reaches no error [R5]', async () => {
  const { root, deps } = fixture({ install: { exitCode: 1, stderr: `npm ERR! 401 https://user:${CANARY}@registry.example.test/` } });
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'install-failed');
  noCredential(err, root);
});

test('F9: a spawn failure whose stderr holds a credential gives npm-missing and the credential reaches no error [R5]', async () => {
  const { root, deps } = fixture({ install: { exitCode: null, stderr: `user:${CANARY}\n[spawn error] spawn npm ENOENT` } });
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'npm-missing');
  noCredential(err, root);
});

test('F9: a runner rejection whose message holds a credential gives internal and the credential reaches no error [R5]', async () => {
  const { root, deps } = fixture({ reject: Object.assign(new Error(`spawn failed for user:${CANARY}`), { code: 'E2BIG' }) });
  const err = await failure(ensureInstall(deps, PKG, '1.0.2'));
  assert.equal(err.failureClass, 'internal');
  noCredential(err, root);
});

test('F6: a record-update lock held past the bound and then released ends the waiter with timeout, not as holder [R5]', async () => {
  const { root, deps, advance } = fixture();
  const file = path.join(root, 'lock.json');
  const lock = `${file}.lock`;
  writeFileSync(lock, 'pid=424255 at=2026-11-29T00:00:00.000Z nonce=other');
  let attempts = 0;
  let ran = false;
  const err = await withFs(
    'openSync',
    (real, ...args) => {
      if (args[0] === lock && args[1] === 'wx' && ++attempts <= 3) {
        advance(2000);
        if (attempts === 3) unlinkSync(lock);
      }
      return real(...args);
    },
    () => failure(recordLock(deps, file, 5000, async () => void (ran = true))),
  );
  assert.equal(err.failureClass, 'timeout');
  assert.equal(ran, false);
  assert.equal(existsSync(file), false);
});

test('F10: EACCES on the lock directory through ensureInstall gives install-failed [R5]', async () => {
  const { root, deps } = fixture();
  const err = await withFs('mkdirSync', failOn(path.join(root, NPMJS, PKG)), () => failure(ensureInstall(deps, PKG, '1.0.2')));
  assert.equal(err.failureClass, 'install-failed');
});

test('F10: EACCES on the lock directory through recordLock alone gives internal [R5]', async () => {
  const { root, deps } = fixture();
  const base = path.join(root, NPMJS, PKG);
  const err = await withFs('mkdirSync', failOn(base), () => failure(recordLock(deps, path.join(base, 'install.json'), 5000, async () => 1)));
  assert.equal(err.failureClass, 'internal');
});

test('F10: EACCES on the lock record through ensureInstall gives install-failed [R5]', async () => {
  const { root, deps } = fixture();
  const err = await withFs('openSync', failOn(path.join(root, NPMJS, PKG, 'install.json.lock')), () => failure(ensureInstall(deps, PKG, '1.0.2')));
  assert.equal(err.failureClass, 'install-failed');
});

test('F10: a probe failure of the install lock stays internal through ensureInstall [R5]', async () => {
  const { root, deps } = fixture();
  holder(root, NPMJS, { pid: 424257, pidStart: OWN_START, nonce: 'held' });
  deps.probe = async (pid) => {
    if (pid === 424257) throw new Error('process listing failed');
    return { alive: true, startMs: OWN_START };
  };
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'internal');
});

// Contention on the record-update lock (open point after R3 decision 2): a LOCKED from the store is a missed acquisition.

/** A clock hook that ends a run reading the clock far past every bound of these tests, so a mutant fails and never hangs. */
const clockLimit = (ms: number): void => {
  if (ms - OWN_START > 60_000) throw new Error('the clock was read past 60000 ms of injected time');
};

/** Holds the record-update lock of `file` as another writer would. */
const holdStoreLock = (file: string): string => {
  const lock = `${file}.lock`;
  mkdirSync(path.dirname(lock), { recursive: true });
  writeFileSync(lock, 'pid=424258 at=2026-11-29T00:00:00.000Z nonce=writer');
  return lock;
};

test('LOCKED: a record-update lock held for the whole wait ends recordLock with timeout at the injected bound and the body never runs [R5]', async () => {
  const { root, deps, elapsed } = fixture({ onTick: clockLimit });
  const file = path.join(root, 'lock.json');
  holdStoreLock(file);
  let ran = false;
  const err = await failure(recordLock(deps, file, 5000, async () => void (ran = true)));
  assert.equal(err.failureClass, 'timeout');
  assert.equal(ran, false);
  assert.ok(elapsed() >= 5000 && elapsed() <= 10_000, `timeout after ${elapsed()} ms of injected time`);
});

test('LOCKED: a record-update lock held for the whole wait ends ensureInstall with timeout and no install [R5]', async () => {
  const { root, installs, deps } = fixture({ onTick: clockLimit });
  holdStoreLock(path.join(root, NPMJS, PKG, 'install.json'));
  assert.equal((await failure(ensureInstall(deps, PKG, '1.0.2'))).failureClass, 'timeout');
  assert.equal(installs().length, 0);
});

test('LOCKED: a record-update lock freed after two polls, before the bound, makes the waiter the holder and runs its body once [R5]', async () => {
  let lock = '';
  let reads = 0;
  const { root, deps } = fixture({
    onTick: (ms) => {
      clockLimit(ms);
      if (++reads === 3) unlinkSync(lock);
    },
  });
  const file = path.join(root, 'lock.json');
  lock = holdStoreLock(file);
  let runs = 0;
  const started = performance.now();
  assert.equal(await recordLock(deps, file, 5000, async () => ++runs), 1);
  const waitedMs = performance.now() - started;
  assert.equal(runs, 1);
  assert.ok(reads > 3, 'the waiter polled while the store lock was held');
  // Real time: each poll waits for the store lock about one poll interval, never the store's default 2000 ms.
  assert.ok(waitedMs < 1500, `two polls took ${waitedMs} ms of real time`);
});

test('LOCKED: a store error with another code during acquisition keeps class internal through recordLock [R5]', async () => {
  const { root, deps } = fixture({ onTick: clockLimit });
  const file = path.join(root, 'lock.json');
  mkdirSync(file);
  assert.equal((await failure(recordLock(deps, file, 5000, async () => 1))).failureClass, 'internal');
});

test('LOCKED: EACCES on the record-update lock during acquisition keeps class internal through recordLock [R5]', async () => {
  const { root, deps } = fixture({ onTick: clockLimit });
  const file = path.join(root, 'lock.json');
  const err = await withFs('openSync', failOn(`${file}.lock`), () => failure(recordLock(deps, file, 5000, async () => 1)));
  assert.equal(err.failureClass, 'internal');
});

test('LOCKED guard: a store error with another code inside the record update keeps class internal, even when it would clear on a retry [R5]', async () => {
  let file = '';
  let broken = false;
  const valid = JSON.stringify({ pid: 424259, pidStart: OWN_START, nonce: 'ended' });
  const { root, deps } = fixture({
    onTick: (ms) => {
      clockLimit(ms);
      if (broken) writeFileSync(file, valid);
    },
  });
  file = path.join(root, 'lock.json');
  writeFileSync(file, valid);
  const probe = deps.probe;
  deps.probe = async (pid) => {
    if (pid === 424259 && !broken) {
      broken = true;
      writeFileSync(file, '{not json');
    }
    return probe(pid);
  };
  let ran = false;
  const err = await failure(recordLock(deps, file, 5000, async () => void (ran = true)));
  assert.equal(err.failureClass, 'internal');
  assert.equal(ran, false);
});

test('T0-WEB-LISTED-RELEASES acceptance 3: a release outside the list is refused with no process and no write, and the built-in list holds one release of each package [R3]', async () => {
  for (const [pkg, version, integrity] of [
    [PKG, '1.0.5', 'sha512-/v3qjzCq5qJJT2WfILhMpBGwmkcYTYPW7RiXvdasHzjaAOZyhzdy7aVUb3/PxL43AcT8VJEIDnG1WE6YSyxqfQ=='],
    ['chrome-devtools-mcp', '1.17.0', 'sha512-ak40ip3Q5hp9U45Dta4nKM1rmG1PhKO66JoQvR1jCdfqK8m/HWPxEhXC9LZT4VVenAUkNjkfnYCjrisX53rHPg=='],
  ] as const) {
    const f = fixture({ onInstall: (cwd) => writeFileSync(path.join(cwd, 'node_modules', '.package-lock.json'), JSON.stringify({ packages: { [`node_modules/${pkg}`]: { integrity } } })) });
    for (const deps of [f.deps, { ...f.deps, releases: undefined }]) assert.equal((await failure(ensureInstall(deps, pkg, '999.0.0'))).failureClass, 'refused');
    assert.deepEqual([f.calls, readdirSync(f.root)], [[], []]);
    assert.equal(await ensureInstall({ ...f.deps, releases: undefined }, pkg, version), path.join(f.root, NPMJS, pkg, version));
  }
});

test('T0-WEB-LISTED-RELEASES acceptance 4: an install that is not the listed tarball alone is not published, and one in the cache is replaced once [R4]', async () => {
  const own = `node_modules/${PKG}`;
  const forms = { 'another tarball': { [own]: { integrity: 'sha512-y' } }, 'no integrity': { [own]: {} }, 'a second package': { [own]: { integrity: 'sha512-x' }, 'node_modules/y': {} }, 'no record': undefined };
  for (const [name, packages] of Object.entries(forms)) {
    const record = (dir: string, file = path.join(dir, 'node_modules', '.package-lock.json')) => (packages ? writeFileSync(file, JSON.stringify({ packages })) : unlinkSync(file));
    const f = fixture({ onInstall: record });
    assert.deepEqual([(await failure(ensureInstall(f.deps, PKG, '1.0.2'))).failureClass, existsSync(path.join(f.root, NPMJS, PKG, '1.0.2'))], ['install-failed', false], name);
    const g = fixture();
    const dir = seedComplete(g.root, NPMJS, '1.0.2');
    record(dir);
    for (let call = 0; call < 2; call++) assert.equal(await ensureInstall(g.deps, PKG, '1.0.2'), dir, name);
    assert.equal(g.installs().length, 1, name);
  }
});

test('T0-WEB-LISTED-RELEASES acceptance 5: an http registry of another computer and another scheme on this one are refused before the install [R5]', async () => {
  for (const registry of ['http://registry.example.test/', 'http://localhost.example.test/', 'ftp://localhost/']) await refusedRegistry(registry);
});
