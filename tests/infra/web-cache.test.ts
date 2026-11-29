import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, mkdirSync, readdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { scriptedRunner, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { completeInstalls, ensureInstall, recordLock, WEB_FAILURE_CLASSES, WebError, type WebDeps } from '../../src/delivery/web.ts';
import { tmpDir } from './helpers.ts';

const OWN_START = Date.parse('2026-11-29T00:00:00.000Z');
const NPMJS = 'registry.npmjs.org';
const PKG = 'modern-web-guidance';

interface Call { command: string; args: string[]; cwd: string | undefined }
interface Installed { version?: string; binName?: string; binPath?: string; writeBin?: boolean }
interface Setup {
  registry?: string;
  install?: Partial<ExecReceipt>;
  installed?: Installed;
  onInstall?: (cwd: string) => void;
  reject?: NodeJS.ErrnoException;
  alive?: Record<number, number | undefined>;
}

/** The files npm leaves in `cwd` for `<pkg>@<version>`: package.json and its bin file. */
function writePackage(cwd: string, pkg: string, version: string, binName: string, opts: Installed = {}): void {
  const dir = path.join(cwd, 'node_modules', pkg);
  mkdirSync(path.join(dir, 'bin'), { recursive: true });
  const binPath = opts.binPath ?? 'bin/cli.js';
  writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: pkg, version: opts.version ?? version, bin: { [opts.binName ?? binName]: binPath } }));
  if (opts.writeBin !== false) writeFileSync(path.join(dir, 'bin', 'cli.js'), '');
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
    'npm config get registry': { stdout: `${setup.registry ?? `https://${NPMJS}/`}\n` },
    'npm install': setup.install ?? {},
  });
  const runner: Runner = async (command, args, options = {}) => {
    calls.push({ command, args, cwd: options.cwd });
    if (setup.reject) throw setup.reject;
    if (args[0] === 'install' && options.cwd && (setup.install?.exitCode ?? 0) === 0) {
      const [pkg, version] = args[4]!.split('@') as [string, string];
      writePackage(options.cwd, pkg, version, pkg === PKG ? PKG : 'chrome-devtools', setup.installed);
      setup.onInstall?.(options.cwd);
    }
    return scripted(command, args, options);
  };
  let clock = OWN_START;
  const alive: Record<number, number | undefined> = { [process.pid]: OWN_START, ...setup.alive };
  const deps: WebDeps = {
    runner,
    now: () => (clock += 1000),
    probe: async (pid) => (pid in alive ? { alive: true, startMs: alive[pid] } : { alive: false }),
    cacheRoot: root,
    stateRoot: tmpDir('aidlc-web-state-'),
    env: { PATH: 'x' },
    limits: { lockPollMs: 1, installLockWaitMs: 5000 },
  };
  const installs = () => calls.filter((c) => c.args[0] === 'install');
  return { root, calls, installs, deps };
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
  assert.deepEqual(completeInstalls(deps, NPMJS, PKG), []);
  assert.equal(await ensureInstall(deps, PKG, '1.0.2'), dir);
  assert.equal(installs().length, 1);
  assert.equal(existsSync(path.join(dir, 'left-by-crash.txt')), false);
  assert.ok(existsSync(path.join(dir, 'aidlc-complete.json')));
});

test('acceptance 7: a version directory whose package.json holds another version is treated as incomplete [R6]', async () => {
  const { root, installs, deps } = fixture();
  const dir = seedComplete(root, NPMJS, '1.0.2');
  writeFileSync(path.join(dir, 'node_modules', PKG, 'package.json'), JSON.stringify({ name: PKG, version: '1.0.1', bin: { [PKG]: 'bin/cli.js' } }));
  assert.deepEqual(completeInstalls(deps, NPMJS, PKG), []);
  await ensureInstall(deps, PKG, '1.0.2');
  assert.equal(installs().length, 1);
  assert.equal(JSON.parse(readFileSync(path.join(dir, 'node_modules', PKG, 'package.json'), 'utf8')).version, '1.0.2');
});

test('acceptance 8: a complete version directory is reused with no install call, and 1.10.0 is listed before 1.9.0 [R6]', async () => {
  const { root, installs, deps } = fixture();
  seedComplete(root, NPMJS, '1.9.0');
  const dir = seedComplete(root, NPMJS, '1.10.0');
  assert.deepEqual(completeInstalls(deps, NPMJS, PKG), ['1.10.0', '1.9.0']);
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
