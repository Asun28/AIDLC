/**
 * aidlc doctor toolchain lines (card T0-DOCTOR-PROBE-TIMEOUT, issue 371): a version probe that does not exit is ended at
 * the bound and reported as unknown, not as MISSING.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { run, type ExecOptions, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { TOOLCHAIN_PROBE_TIMEOUT_MS, toolchainReport } from '../../src/probes/toolchain.ts';

/** A child that never exits. */
const HANG = 'setInterval(() => {}, 1000);';

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

function receipt(command: string, args: string[], over: Partial<ExecReceipt>): ExecReceipt {
  return { command, args, cwd: '.', exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: '', finishedAt: '', durationMs: 0, outputSha256: '', ...over };
}

describe('toolchainReport (card T0-DOCTOR-PROBE-TIMEOUT)', () => {
  test('acceptance 1: a tool that never exits is ended at the bound and reported as unknown, not MISSING', { timeout: 20_000 }, async (t) => {
    const hanging: Runner = (_command, _args, options) =>
      // A runner given no bound (the rule of main) still ends the child at 16 s, so that rule fails the assertions, not the run.
      run(process.execPath, ['-e', HANG], { ...options, timeoutMs: options?.timeoutMs ?? 16_000 });
    // Each pid comes from the spawn: on a busy machine a child can be ended before it runs its first line.
    const spawned = t.mock.method(childProcess, 'spawn');
    t.after(() => (spawned.mock.restore(), syncBuiltinESMExports()));
    syncBuiltinESMExports();
    const started = Date.now();
    const report = await toolchainReport(hanging, 500);
    assert.ok(Date.now() - started < 15_000, 'the report resolves within 15 s');
    assert.deepEqual(report, {
      git: 'unknown: git --version did not exit within 500 ms',
      gh: 'unknown: gh --version did not exit within 500 ms',
      pwsh: 'unknown: pwsh -v did not exit within 500 ms',
    });
    const pids = spawned.mock.calls.map((call) => Number(call.result?.pid));
    assert.equal(pids.length, 3);
    for (const pid of pids) {
      assert.ok(Number.isInteger(pid) && pid > 0, `the spawn gave the pid ${pid}`);
      assert.equal(alive(pid), false, `pid ${pid} is no longer running`);
    }
  });

  test('acceptance 2: the three calls, the default bound and each outcome of a receipt', async () => {
    const calls: [string, string[], ExecOptions | undefined][] = [];
    const scripted = (over: Record<string, Partial<ExecReceipt>>): Runner => async (command, args, options) => {
      calls.push([command, args, options]);
      return receipt(command, args, over[command] ?? {});
    };
    const report = await toolchainReport(
      scripted({
        git: { stdout: 'git version 2.50.0\nsecond line\n' },
        gh: { stdout: '', stderr: '  gh version 2.87.0 (2026-02-18)\r\nhttps://example.invalid\r\n' },
        pwsh: { exitCode: 0, timedOut: true, stdout: 'PowerShell 7.6.0' },
      }),
    );
    assert.equal(TOOLCHAIN_PROBE_TIMEOUT_MS, 120_000);
    assert.deepEqual(calls, [
      ['git', ['--version'], { timeoutMs: 120_000 }],
      ['gh', ['--version'], { timeoutMs: 120_000 }],
      ['pwsh', ['-v'], { timeoutMs: 120_000 }],
    ]);
    assert.deepEqual(report, {
      git: 'git version 2.50.0',
      gh: 'gh version 2.87.0 (2026-02-18)',
      pwsh: 'unknown: pwsh -v did not exit within 120000 ms',
    });

    calls.length = 0;
    const failed = await toolchainReport(
      scripted({
        git: { exitCode: 1, stdout: 'git version 2.50.0' },
        gh: { exitCode: null, stderr: '\n[spawn error] spawn gh ENOENT' },
        pwsh: { exitCode: 127 },
      }),
      700,
    );
    assert.deepEqual(calls.map((c) => c[2]), [{ timeoutMs: 700 }, { timeoutMs: 700 }, { timeoutMs: 700 }]);
    assert.deepEqual(failed, { git: 'MISSING', gh: 'MISSING (needed for remote ship)', pwsh: 'MISSING (needed for scaffold ship path)' });

    const timedOut = await toolchainReport(scripted({ git: { timedOut: true, exitCode: null }, gh: { timedOut: true, exitCode: 1 }, pwsh: { timedOut: true } }), 700);
    assert.deepEqual(timedOut, {
      git: 'unknown: git --version did not exit within 700 ms',
      gh: 'unknown: gh --version did not exit within 700 ms',
      pwsh: 'unknown: pwsh -v did not exit within 700 ms',
    });
  });

  test('T1-GIT-MIN-VERSION acceptance 6: the git line is marked on exit 0 only', async () => {
    const gitLine = async (over: Partial<ExecReceipt>): Promise<string> =>
      (await toolchainReport(async (command, args) => receipt(command, args, command === 'git' ? over : {}), 700)).git;
    assert.equal(await gitLine({ stdout: 'git version 2.44.2\n' }), 'git version 2.44.2 (UNSUPPORTED: aidlc needs git 2.45 or newer)');
    assert.equal(await gitLine({ stdout: '' }), 'UNREADABLE: "" names no git version; aidlc needs git 2.45 or newer');
    assert.equal(await gitLine({ exitCode: 1, stdout: 'git version 2.44.2' }), 'MISSING');
    assert.equal(await gitLine({ timedOut: true, stdout: 'git version 2.44.2' }), 'unknown: git --version did not exit within 700 ms');
  });
});
