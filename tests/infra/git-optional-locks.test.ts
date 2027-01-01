/**
 * The probe's git calls take no optional lock (card T0-GIT-PROBE-NO-LOCKS, issue 616): `status` and `ignored` give git the
 * inherited environment with GIT_OPTIONAL_LOCKS=0, so a `git status` beside a ship does not write `index.lock`.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { GitProbe } from '../../src/probes/git.ts';
import type { ExecOptions, ExecReceipt, SyncRunner } from '../../src/probes/exec.ts';

const cwd = process.platform === 'win32' ? 'C:/repo/wt' : '/repo/wt';

interface Call {
  args: string[];
  options: ExecOptions | undefined;
}

/** A runner that records each call and answers with an exit 0 and no output. */
function recorder(calls: Call[]): SyncRunner {
  return (command, args, options) => {
    calls.push({ args, options });
    const receipt: ExecReceipt = {
      command, args, cwd: options?.cwd ?? '', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '',
      startedAt: '2026-11-29T00:00:00.000Z', finishedAt: '2026-11-29T00:00:00.000Z', durationMs: 0, outputSha256: '',
    };
    return receipt;
  };
}

const probes: [string, (probe: GitProbe) => unknown, string[]][] = [
  ['status', (probe) => probe.status(cwd), ['status', '--porcelain=v1', '--untracked-files=all']],
  ['ignored', (probe) => probe.ignored(cwd), ['status', '--porcelain=v1', '--ignored', '--untracked-files=normal']],
];

/** Runs `call` with GIT_OPTIONAL_LOCKS set to `inherited` (unset for undefined) and puts the value of the test run back. */
function withInherited(inherited: string | undefined, call: () => void): void {
  const before = process.env['GIT_OPTIONAL_LOCKS'];
  try {
    if (inherited === undefined) delete process.env['GIT_OPTIONAL_LOCKS'];
    else process.env['GIT_OPTIONAL_LOCKS'] = inherited;
    call();
  } finally {
    if (before === undefined) delete process.env['GIT_OPTIONAL_LOCKS'];
    else process.env['GIT_OPTIONAL_LOCKS'] = before;
  }
}

describe('GitProbe read probes run git with GIT_OPTIONAL_LOCKS=0 (card T0-GIT-PROBE-NO-LOCKS)', () => {
  for (const [name, run, argv] of probes) {
    for (const inherited of [undefined, '1']) {
      test(`acceptance 1: ${name} with GIT_OPTIONAL_LOCKS ${inherited === undefined ? 'unset' : `=${inherited}`} in the inherited environment`, () => {
        withInherited(inherited, () => {
          const calls: Call[] = [];
          run(new GitProbe(recorder(calls)));
          assert.equal(calls.length, 1);
          const [call] = calls;
          assert.deepEqual(call!.args, argv);
          assert.equal(call!.options?.cwd, cwd);
          assert.equal(call!.options?.timeoutMs, 60_000);
          const env = call!.options?.env;
          assert.ok(env !== undefined, 'the runner is given an environment');
          assert.deepEqual(env, { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' });
        });
      });
    }
  }
});

/** The methods that are no read through `GitProbe.git`: the shared ones, `fetchBase`, the writes, and `leftoverFindings` with its own environment. */
const NO_READ = ['constructor', 'git', 'must', 'answer', 'fetchBase', 'pinCandidate', 'removeWorktree', 'leftoverFindings'];

test('T0-GIT-OFFLINE-DEFAULT acceptance 1: every read carries both settings and fetchBase carries neither [R1]', () => {
  const settings = (name: string) => {
    const calls: Call[] = [];
    const probe = new GitProbe(recorder(calls)) as unknown as Record<string, (...args: unknown[]) => unknown>;
    try { probe[name]!(cwd, 'a', 'b', ['c']); } catch { /* some methods refuse the empty answer of the recorder */ }
    return calls.map(({ options }) => [options?.env?.['GIT_NO_LAZY_FETCH'], options?.env?.['GIT_ALLOW_PROTOCOL']]);
  };
  for (const name of Object.getOwnPropertyNames(GitProbe.prototype).filter((n) => !NO_READ.includes(n))) {
    const found = settings(name);
    assert.ok(found.length > 0, `${name} calls git`);
    assert.deepEqual(found, found.map(() => ['1', '']), name);
  }
  assert.deepEqual(settings('fetchBase'), [[process.env['GIT_NO_LAZY_FETCH'], process.env['GIT_ALLOW_PROTOCOL']]]);
});
