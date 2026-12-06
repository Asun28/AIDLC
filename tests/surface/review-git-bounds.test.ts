// Card T0-REVIEW-GIT-BOUNDS (issue 617): the git reads of the review diff collector and the mutant run are bounded.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { ExecOptions, ExecReceipt, Runner, SyncRunner } from '../../src/probes/exec.ts';
import { collectCandidateDiff } from '../../src/review/pre-review.ts';
import { runMutants } from '../../src/review/mutants.ts';
import { tmpDir } from '../infra/helpers.ts';

const AT = '2026-11-29T00:00:00.000Z';
const CANDIDATE = 'c0ffee0000000000000000000000000000000000';
const READ_ONLY = ['--no-optional-locks', '-c', 'core.fsmonitor=false'];
const MUTANT_DIFF = ['-c', 'core.quotePath=false', 'diff', '--text', '--unified=0', '--inter-hunk-context=0', '--find-renames', '--src-prefix=a/', '--dst-prefix=b/', '--no-color', '--no-ext-diff', '--no-textconv'];

/** The argv of main for each read, in the order each function makes them. */
const COLLECT_ARGV = [
  ['diff', '--name-only', '-z', 'main...HEAD', '--no-renames'],
  ['diff', '--text', 'main...HEAD', '--no-color', '--no-ext-diff', '--no-textconv', '--irreversible-delete'],
];
const MUTANT_ARGV = [
  [...READ_ONLY, 'status', '--porcelain=v1', '--untracked-files=all'],
  [...READ_ONLY, 'rev-parse', '--verify', 'HEAD'],
  [...READ_ONLY, ...MUTANT_DIFF, `main...${CANDIDATE}`],
  [...READ_ONLY, 'ls-tree', '-r', '-z', CANDIDATE, '--', 'src'],
];

interface Call {
  command: string;
  args: string[];
  options: ExecOptions;
}

function receipt(command: string, args: string[], cwd: string, partial: Partial<ExecReceipt>): ExecReceipt {
  return { command, args, cwd, exitCode: 0, signal: null, timedOut: false, stdout: '', stderr: '', startedAt: AT, finishedAt: AT, durationMs: 0, outputSha256: '', ...partial };
}

/** A runner that records each call and answers the n-th call with `answers[n]`; a later `rev-parse` names the candidate. */
function recording(answers: Partial<ExecReceipt>[]): { runner: SyncRunner; calls: Call[] } {
  const calls: Call[] = [];
  const runner: SyncRunner = (command, args, options = {}) => {
    calls.push({ command, args, options });
    const fallback = args.includes('rev-parse') ? { stdout: `${CANDIDATE}
` } : {};
    return receipt(command, args, options.cwd ?? '', answers[calls.length - 1] ?? fallback);
  };
  return { runner, calls };
}

function recordingDod(): { runner: Runner; calls: string[] } {
  const calls: string[] = [];
  const runner: Runner = async (command, args, options = {}) => {
    calls.push(command);
    return receipt(command, args, options.cwd ?? '', {});
  };
  return { runner, calls };
}

const MUTANT_OK: Partial<ExecReceipt>[] = [{}, { stdout: `${CANDIDATE}\n` }, {}, {}];

function mutantRun(git: SyncRunner, dod: Runner) {
  return runMutants({ card: { id: 'T0-REVIEW-GIT-BOUNDS', dod_command: 'dod', dod_exit: 0 }, worktree: tmpDir('aidlc-git-bounds-'), base: 'main' }, { git, dod, now: () => AT });
}

const TIMED_OUT_ROWS: Partial<ExecReceipt>[] = [
  { exitCode: null, timedOut: true, stderr: '' },
  { exitCode: 0, timedOut: true, stderr: '' },
];

describe('T0-REVIEW-GIT-BOUNDS', () => {
  test('acceptance 1: collectCandidateDiff asks for a 60 s timeout with tree cleanup on both reads, argv as on main [R1]', () => {
    const { runner, calls } = recording([{ stdout: 'src/a.ts\u0000' }, { stdout: 'x' }]);
    collectCandidateDiff(runner, 'D:/wt', 'main', 100);
    assert.deepEqual(
      calls.map((c) => ({ command: c.command, args: c.args, cwd: c.options.cwd, timeoutMs: c.options.timeoutMs, killTree: c.options.killTree })),
      COLLECT_ARGV.map((args) => ({ command: 'git', args, cwd: 'D:/wt', timeoutMs: 60000, killTree: true })),
    );
  });

  test('acceptance 1: runMutants makes its diff and ls-tree reads with a 60 s timeout and tree cleanup, argv as on main [R1]', async () => {
    const { runner, calls } = recording(MUTANT_OK);
    await mutantRun(runner, recordingDod().runner);
    assert.deepEqual(calls.slice(0, 4).map((c) => c.args), MUTANT_ARGV);
    assert.deepEqual(
      calls.slice(2, 4).map((c) => ({ timeoutMs: c.options.timeoutMs, killTree: c.options.killTree })),
      [{ timeoutMs: 60000, killTree: true }, { timeoutMs: 60000, killTree: true }],
    );
  });

  for (const [index, command] of ['git diff --name-only main...HEAD', 'git diff main...HEAD'].entries()) {
    for (const row of TIMED_OUT_ROWS) {
      test(`acceptance 2: collectCandidateDiff throws when read ${index + 1} (${command}) times out with exit ${row.exitCode} and makes no later read [R2]`, () => {
        const answers: Partial<ExecReceipt>[] = [{ stdout: 'src/a.ts\u0000' }, { stdout: 'x' }];
        answers[index] = row;
        const { runner, calls } = recording(answers);
        assert.throws(() => collectCandidateDiff(runner, 'D:/wt', 'main', 100), (err: Error) => err.message.includes('timed out') && err.message.includes(command));
        assert.equal(calls.length, index + 1);
      });
    }
  }

  for (const [index, command] of [[2, `git diff main...${CANDIDATE}`], [3, `git ls-tree ${CANDIDATE}`]] as const) {
    for (const row of TIMED_OUT_ROWS) {
      test(`acceptance 2: runMutants throws when its read ${command} times out with exit ${row.exitCode}, with no later read and no DoD [R2]`, async () => {
        const answers = [...MUTANT_OK];
        answers[index] = row;
        const { runner, calls } = recording(answers);
        const dod = recordingDod();
        await assert.rejects(mutantRun(runner, dod.runner), (err: Error) => err.message.includes('timed out') && err.message.includes(command));
        assert.deepEqual({ reads: calls.length, dod: dod.calls }, { reads: index + 1, dod: [] });
      });
    }
  }
});
