/**
 * Card T0-CLI-LIMIT-HOURS-VALIDATION (issue 1298): `aidlc goal new` refuses a `--limit-hours` value that is not a positive
 * number of hours of at least one millisecond, before it writes a goal, a lease or a journal record.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpDir } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

/** `goal new --size T1 --json` in a new repository whose aidlc.config.json sets `userLimitMs` to one hour: the result, the state entries and the goal's limit. */
async function goalNew(...options: string[]) {
  const [repo, state] = [tmpDir('aidlc-limit-repo-'), tmpDir('aidlc-limit-state-')];
  writeFileSync(path.join(repo, 'aidlc.config.json'), JSON.stringify({ userLimitMs: 3_600_000 }));
  assert.equal(spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: repo }).status, 0);
  const r = await runCliInProcess(['-C', repo, '--json', 'goal', 'new', 'write release notes', '--size', 'T1', ...options], { cwd: repo, env: { ...process.env, AIDLC_STATE_DIR: state } });
  const goal = r.status === 0 ? (JSON.parse(readFileSync(path.join(state, 'goals', `${(JSON.parse(r.stdout) as { goal: string }).goal}.json`), 'utf8')) as { deadlines: { createdAt: string; goalDeadline: string } }) : undefined;
  return { ...r, state: readdirSync(state), limitMs: goal && Date.parse(goal.deadlines.goalDeadline) - Date.parse(goal.deadlines.createdAt) };
}

test('T0-CLI-LIMIT-HOURS-VALIDATION acceptance 1: goal new refuses a blank, nonnumeric, nonpositive, infinite or sub-millisecond --limit-hours with exit 1 and writes nothing [R1]', async () => {
  for (const value of ['', ' ', String.fromCharCode(9, 10), 'oops', '0', '-1', 'NaN', 'Infinity', '-Infinity', '1e308', '2.5e-7']) {
    const r = await goalNew('--limit-hours', value);
    assert.deepEqual({ status: r.status, stdout: r.stdout, state: r.state }, { status: 1, stdout: '', state: [] }, `${JSON.stringify(value)}: ${r.stderr}`);
    assert.ok(r.stderr.includes(`goal new: --limit-hours must be a positive number of hours, at least 1 ms, not ${JSON.stringify(value)}`), r.stderr);
  }
});

test('T0-CLI-LIMIT-HOURS-VALIDATION acceptance 2: without --limit-hours the project limit of 1 h applies, 0.5 h gives 30 minutes and 2.777777777777778e-7 h gives exactly 1 ms [R2]', async () => {
  for (const [options, limitMs] of [[[], 3_600_000], [['--limit-hours', '0.5'], 1_800_000], [['--limit-hours', ' 0.5 '], 1_800_000], [['--limit-hours', '5e-1'], 1_800_000], [['--limit-hours', '2.777777777777778e-7'], 1]] as const) {
    const r = await goalNew(...options);
    assert.deepEqual({ status: r.status, limitMs: r.limitMs }, { status: 0, limitMs }, `${options.join(' ')}: ${r.stderr}`);
  }
});
