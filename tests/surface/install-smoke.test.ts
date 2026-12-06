// Card T1-INSTALL-GIT-DEP: the install smoke script, the prepare script of package.json and the install-smoke job of ci.yml.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';
import * as m from '../../scripts/install-smoke.ts';
import type { ExecOptions, ExecReceipt, SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');

const SHA = '0123456789abcdef0123456789abcdef01234567';
const SHA256 = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const VERSION = '0.2.0';
const CHECKOUT = path.resolve('/checkout/aidlc');
const T0 = Date.parse('2026-11-17T00:00:00.000Z');
const DEADLINE_MS = 420000;
const STEP_MS = 1000;
const AT = '2026-11-17T00:00:00.000Z';

type Key = 'sha' | 'pack' | 'tarball install' | 'tarball start' | 'git install' | 'git start';
type Call = [string, string[], ExecOptions];
/** One scripted answer: a receipt override, the `.tgz` names a pack writes beside its log, and a clock that jumps to the deadline after the call. */
type Answer = Partial<ExecReceipt> & { tgz?: string[]; thenDeadline?: boolean };

/** The step a call belongs to, read from its first argument and the name of its working directory. */
function keyOf(args: string[], cwd: string): Key {
  if (args[0] === 'rev-parse') return 'sha';
  if (args[0] === 'pack') return 'pack';
  return `${path.basename(cwd) as 'tarball' | 'git'} ${args[0] === 'install' ? 'install' : 'start'}`;
}

/** A recording runner and a clock that moves STEP_MS for each call; each step answers its default unless `script` says otherwise. */
function fixture(script: Partial<Record<Key, Answer>> = {}, sha = SHA) {
  const calls: Call[] = [];
  const keys: Key[] = [];
  const files: Record<string, string> = {};
  let t = T0;
  const runner: SyncRunner = (command, args, options = {}) => {
    calls.push([command, args, options]);
    const cwd = options.cwd ?? '';
    const key = keyOf(args, cwd);
    keys.push(key);
    if (key === 'tarball install' || key === 'git install') files[key] = readFileSync(path.join(cwd, 'package.json'), 'utf8');
    const { tgz, thenDeadline, ...receipt } = script[key] ?? {};
    if (key === 'pack') for (const name of [...(tgz ?? [`aidlc-${VERSION}.tgz`]), 'pack.log']) writeFileSync(path.join(args[2]!, name), 'tarball');
    t = thenDeadline ? T0 + DEADLINE_MS : t + STEP_MS;
    const stdout = key === 'sha' ? `${sha}\n` : key.endsWith('start') ? `${VERSION}\n` : '';
    return { command, args, cwd, exitCode: 0, signal: null, timedOut: false, stdout, stderr: '', startedAt: AT, finishedAt: AT, durationMs: 0, outputSha256: '', ...receipt };
  };
  const tmpRoot = tmpDir('aidlc-smoke-test-');
  const run = () => m.smoke({ checkout: CHECKOUT, version: VERSION, runner, tmpRoot, now: () => t });
  return { calls, keys, files, tmpRoot, run };
}

test('T1-INSTALL-GIT-DEP acceptance 1 gitInstallSpec gives a git+file URL with the commit for a Windows path and a POSIX path', () => {
  assert.equal(m.gitInstallSpec('D:\\wt\\AIDLC\\x', SHA, true), `git+file:///D:/wt/AIDLC/x#${SHA}`);
  assert.equal(m.gitInstallSpec('/home/runner/work/AIDLC/AIDLC', SHA, false), `git+file:///home/runner/work/AIDLC/AIDLC#${SHA}`);
});

test('T1-INSTALL-GIT-DEP acceptance 2 smoke runs the six commands in order with killTree and the time left and reports both installs ok', () => {
  for (const sha of [SHA, SHA256]) {
    const f = fixture({}, sha);
    const result = f.run();
    const dest = f.calls[1]?.[1][2] ?? '';
    const dir = path.dirname(dest);
    assert.equal(path.dirname(dir), f.tmpRoot, 'the directory is made under tmpRoot');
    const opts = (cwd: string, i: number): ExecOptions => ({ cwd, timeoutMs: DEADLINE_MS - i * STEP_MS, killTree: true });
    const spec = `git+${pathToFileURL(CHECKOUT).href}#${sha}`;
    assert.deepEqual(f.calls, [
      ['git', ['rev-parse', 'HEAD'], opts(CHECKOUT, 0)],
      ['npm', ['pack', '--pack-destination', path.join(dir, 'pack')], opts(CHECKOUT, 1)],
      ['npm', ['install', '--no-audit', '--no-fund', path.join(dir, 'pack', `aidlc-${VERSION}.tgz`)], opts(path.join(dir, 'tarball'), 2)],
      ['npx', ['--no-install', 'aidlc', '--version'], opts(path.join(dir, 'tarball'), 3)],
      ['npm', ['install', '--no-audit', '--no-fund', spec], opts(path.join(dir, 'git'), 4)],
      ['npx', ['--no-install', 'aidlc', '--version'], opts(path.join(dir, 'git'), 5)],
    ]);
    assert.deepEqual(f.files, { 'tarball install': '{"name":"aidlc-smoke","private":true}', 'git install': '{"name":"aidlc-smoke","private":true}' });
    assert.deepEqual(result, { ok: true, lines: [`tarball: ok ${VERSION}`, `git ${sha}: ok ${VERSION}`] });
  }
});

test('T1-INSTALL-GIT-DEP acceptance 3 each failing step gives one FAILED line, skips the rest of that install, leaves the other install running and makes ok false', () => {
  const all: Key[] = ['sha', 'pack', 'tarball install', 'tarball start', 'git install', 'git start'];
  const without = (...skip: Key[]): Key[] => all.filter((k) => !skip.includes(k));
  const okTar = `tarball: ok ${VERSION}`;
  const okGit = `git ${SHA}: ok ${VERSION}`;
  const rows: Array<[rule: string, script: Partial<Record<Key, Answer>>, lines: string[], keys: Key[]]> = [
    ['a call 1 that exits non-zero', { sha: { exitCode: 128, stdout: '' } }, [okTar, 'git: FAILED sha (exit 128)'], without('git install', 'git start')],
    ['a call 1 whose stdout is not a commit id', { sha: { stdout: `${SHA.toUpperCase()}\n` } }, [okTar, 'git: FAILED sha (not a commit id)'], without('git install', 'git start')],
    ['a call 1 whose stdout is longer than a commit id', { sha: { stdout: `${SHA}0\n` } }, [okTar, 'git: FAILED sha (not a commit id)'], without('git install', 'git start')],
    ['a call 1 whose stdout is a short id', { sha: { stdout: `${SHA.slice(0, 39)}\n` } }, [okTar, 'git: FAILED sha (not a commit id)'], without('git install', 'git start')],
    ['a pack that times out', { pack: { timedOut: true, exitCode: null, tgz: [] } }, ['tarball: FAILED pack (timeout)', okGit], without('tarball install', 'tarball start')],
    ['a pack that writes no .tgz file', { pack: { tgz: [] } }, ['tarball: FAILED pack (0 .tgz files)', okGit], without('tarball install', 'tarball start')],
    ['a pack that leaves two .tgz files', { pack: { tgz: ['a.tgz', 'b.tgz'] } }, ['tarball: FAILED pack (2 .tgz files)', okGit], without('tarball install', 'tarball start')],
    ['an install with no exit code', { 'tarball install': { exitCode: null, signal: 'SIGTERM' } }, ['tarball: FAILED install (no exit code)', okGit], without('tarball start')],
    ['an install that exits non-zero', { 'git install': { exitCode: 1 } }, [okTar, `git ${SHA}: FAILED install (exit 1)`], without('git start')],
    ['a start that exits non-zero', { 'tarball start': { exitCode: 1, stdout: '' } }, ['tarball: FAILED start (exit 1)', okGit], all],
    ['a start that prints another version', { 'git start': { stdout: '0.1.9\n' } }, [okTar, `git ${SHA}: FAILED version (printed "0.1.9")`], all],
    ['a start that prints a long text', { 'git start': { stdout: `${'x'.repeat(100)}\n` } }, [okTar, `git ${SHA}: FAILED version (printed "${'x'.repeat(80)}")`], all],
    ['a call whose turn comes at the deadline', { 'tarball start': { thenDeadline: true } }, [okTar, `git ${SHA}: FAILED install (deadline)`], without('git install', 'git start')],
  ];
  for (const [rule, script, lines, keys] of rows) {
    const f = fixture(script);
    assert.deepEqual(f.run(), { ok: false, lines }, rule);
    assert.deepEqual(f.keys, keys, rule);
  }
});

test('T1-INSTALL-GIT-DEP acceptance 4 a step whose turn comes at or after the deadline is not started', () => {
  const f = fixture({ pack: { thenDeadline: true } });
  assert.deepEqual(f.run(), { ok: false, lines: ['tarball: FAILED install (deadline)', `git ${SHA}: FAILED install (deadline)`] });
  assert.deepEqual(f.keys, ['sha', 'pack']);
});

test('T1-INSTALL-GIT-DEP acceptance 5 the temporary directory is gone after a passing run, a failing run and a runner that throws', () => {
  const passing = fixture();
  assert.equal(passing.run().ok, true);
  assert.deepEqual(readdirSync(passing.tmpRoot), []);
  const failing = fixture({ 'git start': { exitCode: 1 } });
  assert.equal(failing.run().ok, false);
  assert.deepEqual(readdirSync(failing.tmpRoot), []);
  // A runner that throws at call 1, and one that throws at call 2 inside the tarball install.
  for (const at of ['rev-parse', 'pack']) {
    const tmpRoot = tmpDir('aidlc-smoke-test-');
    let seen = '';
    const runner: SyncRunner = (_command, args, options = {}) => {
      if (args[0] === 'pack') seen = path.dirname(args[2]!);
      if (args[0] === at) throw new Error(`runner failed at ${at}`);
      return { command: 'git', args, cwd: options.cwd ?? '', exitCode: 0, signal: null, timedOut: false, stdout: `${SHA}\n`, stderr: '', startedAt: AT, finishedAt: AT, durationMs: 0, outputSha256: '' };
    };
    assert.throws(() => m.smoke({ checkout: CHECKOUT, version: VERSION, runner, tmpRoot, now: () => T0 }), { message: `runner failed at ${at}` });
    assert.deepEqual(readdirSync(tmpRoot), [], at);
    if (at === 'pack') assert.ok(path.dirname(seen) === tmpRoot && !existsSync(seen), 'the pack destination was under tmpRoot and is gone');
  }
});

type Step = { uses?: string; run?: string; with?: Record<string, unknown> };
type Job = { if?: string; 'runs-on'?: string; strategy?: { 'fail-fast'?: boolean; matrix?: Record<string, unknown> }; steps?: Step[]; [key: string]: unknown };

test('T1-INSTALL-GIT-DEP acceptance 6 package.json builds in prepare and has no prepack, and ci.yml runs the script on both runners on pushes only', () => {
  const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;
  assert.equal(scripts['prepare'], 'npm run build');
  assert.ok(!('prepack' in scripts), 'no prepack script');
  const job = (YAML.parse(read('.github/workflows/ci.yml')) as { jobs: Record<string, Job> }).jobs['install-smoke'];
  assert.ok(job, 'ci.yml has an install-smoke job');
  assert.equal(job.if, "github.event_name == 'push'");
  assert.equal(job['runs-on'], '${{ matrix.os }}');
  assert.equal(job.strategy?.['fail-fast'], false);
  assert.deepEqual(job.strategy?.matrix?.['os'], ['ubuntu-latest', 'windows-latest']);
  assert.ok(!('permissions' in job), 'no permissions key on the job');
  const steps = job.steps ?? [];
  assert.equal(steps.find((s) => s.uses?.startsWith('actions/checkout@'))?.with?.['fetch-depth'], 0);
  const runs = steps.map((s) => s.run);
  assert.ok(runs.indexOf('npm ci') >= 0 && runs.indexOf('npm ci') < runs.indexOf('node scripts/install-smoke.ts'), 'npm ci comes before the script');
});

test('T1-INSTALL-GIT-DEP acceptance 7 aidlc.config.json requires no install-smoke check', () => {
  const checks = (JSON.parse(read('aidlc.config.json')) as { github: { requiredChecks: string[] } }).github.requiredChecks;
  assert.deepEqual(checks.filter((c) => c.includes('install-smoke')), []);
});
