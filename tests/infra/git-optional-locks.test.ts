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

const without = (env: NodeJS.ProcessEnv, key: string) => Object.fromEntries(Object.entries(env).filter(([k]) => k !== key));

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
          assert.equal(env['GIT_OPTIONAL_LOCKS'], '0');
          assert.deepEqual(without(env, 'GIT_OPTIONAL_LOCKS'), without(process.env, 'GIT_OPTIONAL_LOCKS'));
        });
      });
    }
  }
});
