// Card T1-OUTCOME-GITHUB: pull requests, check runs, reverts and branch commits read through gh and git (bench/outcome/github.ts), and their views.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { branchCommits, checkRuns, githubTables, pullRequests, reverts } from '../../bench/outcome/github.ts';
import { COLUMNS, GITHUB_COLUMNS, USAGE_COLUMNS, ingestState, writeTables, type Row, type Tables } from '../../bench/outcome/ingest.ts';
import { runSync, scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const temps: string[] = [];
after(() => temps.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** A temporary directory by its canonical path (the Windows runner's temp directory is an 8.3 short path), removed after the tests. */
function tempDir(): string {
  const dir = tmpDir('aidlc-outcome-gh-');
  temps.push(dir);
  return dir;
}

function put(file: string, text: string): string {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  return file;
}

const REPO = 'o/r';
const PULLS = `repos/${REPO}/pulls?state=all&per_page=100`;
const checksOf = (sha: string): string => `repos/${REPO}/commits/${sha}/check-runs?filter=all&per_page=100`;
const runsOf = (sha: string): string => `repos/${REPO}/actions/runs?head_sha=${sha}&per_page=100`;
const jobsOf = (run: number, attempt: number): string => `repos/${REPO}/actions/runs/${run}/attempts/${attempt}/jobs?per_page=100`;
const gh = (endpoint: string): string => `gh api --paginate --slurp ${endpoint}`;
/** `2026-01-<day>T<hh:mm>:00Z`. */
const at = (day: number, time = '00:00'): string => `2026-01-${String(day).padStart(2, '0')}T${time}:00Z`;

/** A scripted runner whose keys are whole command lines, and every command line it was given. */
function recording(script: Record<string, Partial<ExecReceipt>>): { runner: SyncRunner; calls: string[] } {
  const calls: string[] = [];
  const scripted = scriptedRunner(script);
  return { calls, runner: (command, args, options) => (calls.push([command, ...args].join(' ')), scripted(command, args, options)) };
}

/** A pull request as the REST API returns it, and the row it becomes. */
const pr = (number: number, ref: string, sha: string | null, merged_at: string | null, merge_commit_sha: string | null, rest: object = {}): object => ({ number, state: 'closed', created_at: at(1), merged_at, closed_at: merged_at ?? at(6), merge_commit_sha, head: { ref, sha }, base: { ref: 'main' }, ...rest });
const prRow = (number: number, headRef: string, headSha: string | null, mergedAt: string | null, mergeCommitSha: string | null, rest: Row = {}): Row => ({ number, headRef, baseRef: 'main', state: 'closed', createdAt: at(1), mergedAt, closedAt: mergedAt ?? at(6), mergeCommitSha, headSha, ...rest });
/** A check run as the REST API returns it: of workflow run `run` (its id is the id of its job), or of no workflow run. A null conclusion is a check still running. */
const check = (name: string, conclusion: string | null, started_at: string, run?: number, id = 7): object => ({ id, name, status: conclusion === null ? 'in_progress' : 'completed', conclusion, started_at, completed_at: conclusion === null ? null : started_at.replace(':00Z', ':59Z'), details_url: run === undefined ? 'https://ci.example/x' : `https://github.com/${REPO}/actions/runs/${run}/job/${id}` });
const checkPage = (...check_runs: object[]): object => ({ total_count: check_runs.length, check_runs });

test('T1-OUTCOME-GITHUB acceptance 1: pullRequests returns the rows of both pages with the nine fields, a pull request with a null merged_at included [R1]', () => {
  const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map((ch) => ch.repeat(40)) as [string, string, string, string, string];
  const pages = [[pr(1, 'T1-A', a, at(1, '02:00'), b), pr(2, 'T1-B', c, null, null, { state: 'open', closed_at: null })], [pr(3, 'x', d.toUpperCase(), at(3), e.toUpperCase(), { base: { ref: 'release' } })]];
  const { runner, calls } = recording({ [gh(PULLS)]: { stdout: JSON.stringify(pages) } });
  assert.deepEqual(pullRequests(runner, REPO), { rows: [prRow(1, 'T1-A', a, at(1, '02:00'), b), prRow(2, 'T1-B', c, null, null, { state: 'open', closedAt: null }), prRow(3, 'x', d, at(3), e, { baseRef: 'release' })], errors: [] });
  assert.deepEqual(calls, [gh(PULLS)]);
});

test('T1-OUTCOME-GITHUB acceptance 2: checkRuns gives a check run of a workflow run on attempt 2 runAttempt 2 and a check run of no workflow run null, each commit read once [R2]', () => {
  const { runner, calls } = recording({
    [gh(checksOf('s1'))]: { stdout: JSON.stringify([checkPage(check('ci', 'failure', at(1, '01:00'), 900, 11), check('ci', 'success', at(1, '01:20'), 900, 12)), checkPage(check('ext', null, at(1, '01:05')), check('lint', 'success', at(1, '01:00'), 901, 13))]) },
    [gh(jobsOf(900, 1))]: { stdout: JSON.stringify([{ total_count: 1, jobs: [{ id: 11, run_attempt: 1 }] }]) },
    [gh(jobsOf(900, 2))]: { stdout: JSON.stringify([{ total_count: 1, jobs: [{ id: 12, run_attempt: 2 }] }]) },
    [gh(runsOf('s1'))]: { stdout: JSON.stringify([{ total_count: 2, workflow_runs: [{ id: 901, run_attempt: 1 }, { id: 900, run_attempt: 2 }] }]) },
    [gh(checksOf('s2'))]: { stdout: JSON.stringify([checkPage(check('ext', 'success', at(2)))]) },
  });
  assert.deepEqual(checkRuns(runner, REPO, ['s1', 's2', 'S1']), {
    rows: [
      { sha: 's1', name: 'ci', status: 'completed', conclusion: 'failure', startedAt: at(1, '01:00'), completedAt: '2026-01-01T01:00:59Z', runAttempt: 1 },
      { sha: 's1', name: 'ci', status: 'completed', conclusion: 'success', startedAt: at(1, '01:20'), completedAt: '2026-01-01T01:20:59Z', runAttempt: 2 },
      { sha: 's1', name: 'ext', status: 'in_progress', conclusion: null, startedAt: at(1, '01:05'), completedAt: null, runAttempt: null },
      { sha: 's1', name: 'lint', status: 'completed', conclusion: 'success', startedAt: at(1, '01:00'), completedAt: '2026-01-01T01:00:59Z', runAttempt: 1 },
      { sha: 's2', name: 'ext', status: 'completed', conclusion: 'success', startedAt: at(2), completedAt: '2026-01-02T00:00:59Z', runAttempt: null },
    ],
    errors: [],
  });
  assert.deepEqual(calls, [gh(checksOf('s1')), gh(runsOf('s1')), gh(jobsOf(900, 1)), gh(jobsOf(900, 2)), gh(checksOf('s2'))], 'the jobs are read for the run with two attempts only');

  // `a` is in the jobs of attempt 1, which was read, though attempt 2 failed. `c` is in no attempt of a run whose attempts were
  // all read, and `d` in none while attempt 1 answered HTTP 429: null, never the run's latest attempt, and one error row each.
  const partial = recording({
    [gh(checksOf('s3'))]: { stdout: JSON.stringify([checkPage(check('a', 'success', at(1), 900, 11), check('b', 'success', at(1), 902, 21), check('c', 'success', at(1), 902, 22), check('d', 'success', at(1), 904, 41))]) },
    [gh(runsOf('s3'))]: { stdout: JSON.stringify([{ workflow_runs: [{ id: 900, run_attempt: 2 }, { id: 902, run_attempt: 2 }, { id: 904, run_attempt: 2 }] }]) },
    [gh(jobsOf(900, 1))]: { stdout: JSON.stringify([{ jobs: [{ id: 11 }] }]) },
    [gh(jobsOf(900, 2))]: { exitCode: 1, stderr: 'gh: Not Found (HTTP 404)' },
    [gh(jobsOf(902, 1))]: { stdout: JSON.stringify([{ jobs: [{ id: 21 }] }]) },
    [gh(jobsOf(902, 2))]: { stdout: JSON.stringify([{ jobs: [{ id: 99 }] }]) },
    [gh(jobsOf(904, 1))]: { exitCode: 1, stdout: '{"message":"API rate limit exceeded","status":"429"}', stderr: 'gh: API rate limit exceeded (HTTP 429)' },
    [gh(jobsOf(904, 2))]: { stdout: JSON.stringify([{ jobs: [{ id: 97 }] }]) },
  });
  const fallback = checkRuns(partial.runner, REPO, ['s3']);
  assert.deepEqual(fallback.rows.map((r) => [r['name'], r['runAttempt']]), [['a', 1], ['b', 1], ['c', null], ['d', null]]);
  assert.deepEqual(fallback.errors, [
    { command: gh(jobsOf(900, 2)), exit: 1, stderr: 'gh: Not Found (HTTP 404)', problem: 'did not exit 0' },
    { command: gh(jobsOf(904, 1)), exit: 1, stderr: 'gh: API rate limit exceeded (HTTP 429)', problem: 'did not exit 0' },
    { command: gh(runsOf('s3')), exit: 0, stderr: '', problem: 'check run 22 is in no attempt of workflow run 902' },
  ]);
});

/** Real git in `dir`, through the runner the readers take. */
const LOG = 'git log --format=%H %cI%n%P%n%(trailers:key=Co-Authored-By,valueonly,unfold,separator=%x2C)%n%B%x00';
const gitIn = (dir: string): SyncRunner => (command, args, options) => runSync(command, args, { ...options, cwd: dir });
const recordingGit = (dir: string): { runner: SyncRunner; calls: string[] } => {
  const calls: string[] = [];
  return { calls, runner: (command, args, options) => (calls.push([command, ...args].join(' ')), runSync(command, args, { ...options, cwd: dir })) };
};
let built: { dir: string; sha: Record<string, string> } | undefined;

/**
 * A real repository, built once. main: `c0`, then per branch its squash commit (`mA`, `mR`, `mV`, `mF`), then reverts of `mV`
 * after 2 days, `mA` after 15 days, `c0` after 3 days and `f1` (not on main), a commit whose subject starts with Revert and
 * whose body holds a sha without the reverts line, a merge of branch side, whose one commit reverts `mR`, and a revert of
 * that commit, which reached main through the merge's second parent, after 3 days, and a revert of `mR` after 20 days that
 * writes its sha in upper case, and last the two commits of branch ff (`ff1` without a trailer, `ff2` with one), which main reaches by a fast-forward. `f2` quotes a Co-Authored-By line in prose.
 * Branches from main: T1-A (`a1`, then `n1` lands on main and `aM` merges main into the branch), T1-RED (`r1`), T1-REV (`v1`), feature-x (`f1`, `f2`). It also holds the configuration
 * and the stand-in for `gh` that run.ts reads when started there.
 */
function repo(): { dir: string; sha: Record<string, string> } {
  if (built) return built;
  const dir = tempDir();
  const sha: Record<string, string> = {};
  const git = (args: string[], date = at(1)): string => {
    const r = spawnSync('git', args, { cwd: dir, env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }, encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const commit = (name: string, date: string, message: string): void => {
    git(['commit', '-q', '--allow-empty', '-m', message], date);
    sha[name] = git(['rev-parse', 'HEAD']);
  };
  const branch = (name: string, commits: [name: string, message: string][], squash: string, mergedAt: string, baseMerge?: string): void => {
    git(['checkout', '-q', '-b', name]);
    for (const [commitName, message] of commits) commit(commitName, at(1, '00:30'), message);
    git(['checkout', '-q', 'main']);
    if (baseMerge !== undefined) {
      commit('n1', at(1, '00:40'), 'on main while the branch is open');
      git(['checkout', '-q', name]);
      git(['merge', '-q', '--no-ff', '-m', 'Merge main into the branch', 'main'], at(1, '00:45'));
      sha[baseMerge] = git(['rev-parse', 'HEAD']);
      git(['checkout', '-q', 'main']);
    }
    commit(squash, mergedAt, `squash ${name}`);
  };
  git(['init', '-q', '-b', 'main']);
  for (const [key, value] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false']]) git(['config', key!, value!]);
  commit('c0', at(1), 'init');
  branch('T1-A', [['a1', 'a1\n\nCo-Authored-By: Claude Fable <noreply@anthropic.com>']], 'mA', at(1, '02:00'), 'aM');
  branch('T1-RED', [['r1', 'r1\n\nCo-Authored-By: Codex <codex@example.com>']], 'mR', at(2, '10:00'));
  branch('T1-REV', [['v1', 'v1\n\nCo-authored-by: GPT-6 <gpt@example.com>']], 'mV', at(4, '06:00'));
  branch('feature-x', [['f1', 'f1\n\nco-authored-by: CLAUDE <c@example.com>'], ['f2', 'f2\n\nCo-Authored-By: Claude <c@example.com>\nis the trailer the loop writes; this commit has none.']], 'mF', at(5));
  commit('revV', at(6, '06:00'), `Revert "squash T1-REV"\n\nThis reverts commit ${sha['mV']}.`);
  commit('revA', at(16, '02:00'), `Revert "squash T1-A"\n\nThis reverts commit ${sha['mA']}.`);
  commit('rev0', at(4), `Revert "init"\n\nThis reverts commit ${sha['c0']}.`);
  commit('revGone', at(7), `Revert "f1"\n\nThis reverts commit ${sha['f1']}.`);
  commit('plain', at(8), `Revert the plan\n\nSee ${sha['c0']}.`);
  git(['checkout', '-q', '-b', 'side']);
  commit('sideRevert', at(9), `Revert "squash T1-RED"\n\nThis reverts commit ${sha['mR']}.`);
  git(['checkout', '-q', 'main']);
  git(['merge', '-q', '--no-ff', '-m', 'Merge side', 'side'], at(9));
  commit('revSide', at(12), `Revert "side"\n\nThis reverts commit ${sha['sideRevert']}.`);
  commit('revUpper', at(22, '10:00'), `Revert "squash T1-RED"\n\nThis reverts commit ${sha['mR']!.toUpperCase()}.`);
  git(['checkout', '-q', '-b', 'ff']);
  commit('ff1', at(23), 'ff1');
  commit('ff2', at(23, '01:00'), 'ff2\n\nCo-Authored-By: Claude <c@example.com>');
  git(['checkout', '-q', 'main']);
  git(['merge', '-q', '--ff-only', 'ff'], at(23, '02:00'));
  put(path.join(dir, 'aidlc.config.json'), JSON.stringify({ repository: REPO, base: 'main', github: { requiredChecks: ['ci', 'scan'] } }));
  // The stand-in for gh: a copy of node named gh, which run.ts starts in this directory as `gh api ...`, so node runs api.js.
  // It answers an endpoint from the JSON file FAKE_GH names, else as gh does for HTTP 404, and logs each call.
  put(path.join(dir, 'api.js'), "const fs = require('node:fs');\nconst endpoint = process.argv[process.argv.length - 1];\nfs.appendFileSync(process.env.FAKE_GH + '.log', process.argv.slice(2).join(' ') + '\\n');\nconst answer = JSON.parse(fs.readFileSync(process.env.FAKE_GH, 'utf8'))[endpoint];\nif (answer === undefined) {\n  process.stderr.write('gh: Not Found (HTTP 404)\\n');\n  process.exit(1);\n}\nprocess.stdout.write(JSON.stringify(answer));\n");
  for (const name of ['bin', 'sub']) mkdirSync(path.join(dir, name));
  copyFileSync(process.execPath, path.join(dir, 'bin', process.platform === 'win32' ? 'gh.exe' : 'gh'));
  return (built = { dir, sha });
}

test('T1-OUTCOME-GITHUB acceptance 3: reverts finds a revert made 3 days after its target, ignores a subject that starts with Revert and has no reverts line, and gives null daysAfter for a sha that is not on the base [R3] [R5]', () => {
  const { dir, sha } = repo();
  const row = (name: string, date: string, target: string, daysAfter: number | null): Row => ({ sha: sha[name], date, revertedSha: sha[target], daysAfter });
  assert.deepEqual(reverts(gitIn(dir), 'main'), {
    rows: [row('revUpper', '2026-01-22T10:00:00.000Z', 'mR', 20), row('revSide', '2026-01-12T00:00:00.000Z', 'sideRevert', 3), row('revGone', '2026-01-07T00:00:00.000Z', 'f1', null), row('rev0', '2026-01-04T00:00:00.000Z', 'c0', 3), row('revA', '2026-01-16T02:00:00.000Z', 'mA', 15), row('revV', '2026-01-06T06:00:00.000Z', 'mV', 2)],
    errors: [],
  });
  const missing = reverts(gitIn(dir), 'no-such-branch');
  assert.deepEqual(missing.rows, []);
  assert.deepEqual(missing.errors.map((e) => [e['command'], e['exit'], e['problem']]), [['git rev-parse --verify --end-of-options no-such-branch^{commit}', 128, 'did not exit 0']]);
  assert.match(String(missing.errors[0]!['stderr']), /^fatal: /);
  // A base that git could read as an option: no file is written, no log is read, one error row.
  const option = recordingGit(dir);
  const injected = reverts(option.runner, '--output=x');
  assert.deepEqual([injected.rows, injected.errors.map((e) => e['command']), option.calls.length], [[], ['git rev-parse --verify --end-of-options --output=x^{commit}'], 1]);
  assert.equal(existsSync(path.join(dir, 'x')), false, 'git wrote the file the base names');
});

test('T1-OUTCOME-GITHUB acceptance 4: branchCommits lists the commits of each merged branch that were not on the base before the merge, merge true for a merge of the base into the branch, modelCoAuthor by the Co-Authored-By trailer in any letter case [R4] [R5]', () => {
  const { dir, sha } = repo();
  const s = (name: string): string => sha[name]!;
  const pulls = [
    prRow(11, 'T1-RED', s('aM'), at(1, '02:00'), s('mA')),
    prRow(20, 'still-open', s('f2'), null, null, { state: 'open' }),
    prRow(21, 'merged-elsewhere', s('f2'), at(5), s('mF'), { baseRef: 'release' }),
    prRow(22, 'head-gone', '0'.repeat(40), at(5), s('mF')),
    prRow(23, 'no-head', null, at(5), s('mF')),
    prRow(12, 'T1-RED', s('r1'), at(2, '10:00'), s('mR')),
    prRow(13, 'T1-REV', s('v1'), at(4, '06:00'), s('mV')),
    prRow(15, 'feature-x', s('f2'), at(5), s('mF')),
  ];
  const got = branchCommits(gitIn(dir), 'main', pulls);
  const row = (number: number, name: string, modelCoAuthor: boolean, merge = false): Row => ({ number, sha: s(name), date: merge ? '2026-01-01T00:45:00.000Z' : '2026-01-01T00:30:00.000Z', merge, modelCoAuthor });
  assert.deepEqual(got.rows, [row(11, 'aM', false, true), row(11, 'a1', true), row(12, 'r1', true), row(13, 'v1', true), row(15, 'f2', false), row(15, 'f1', true)]);
  assert.deepEqual(got.errors.map((e) => [e['command'], e['exit'], e['problem']]), [
    [`${LOG} --end-of-options ${'0'.repeat(40)} ^${s('mF')}^1 --`, 128, 'did not exit 0'],
    ['git log', null, 'merged pull request 23 has no 40-hex headSha and mergeCommitSha'],
  ]);
  assert.match(String(got.errors[0]!['stderr']), /^fatal: /);
});

/** The `github_errors` row of a merged pull request whose head is its merge commit. */
const sameSha = (number: number): Row => ({ command: 'git log', exit: null, stderr: '', problem: `merged pull request ${number} has the same headSha and mergeCommitSha (a fast-forward or indirect merge): the base before the merge cannot be read from git` });

test('T1-OUTCOME-GITHUB-2 acceptance 13: branchCommits gives a merged pull request whose headSha equals its mergeCommitSha, in either letter case, one github_errors row, no rows and no git call [R4]', () => {
  const { dir, sha } = repo();
  const ff2 = sha['ff2']!;
  // ff1 has no trailer and ff2 has one: `git log ff2 ^ff2^1` lists ff2 alone, which would read as a branch of model commits only.
  const git = recordingGit(dir);
  const got = branchCommits(git.runner, 'main', [prRow(30, 'ff', ff2, at(23, '02:00'), ff2), prRow(31, 'ff', ff2.toUpperCase(), at(23, '02:00'), ff2), prRow(13, 'T1-REV', sha['v1']!, at(4, '06:00'), sha['mV']!)]);
  assert.deepEqual(got, { rows: [{ number: 13, sha: sha['v1'], date: '2026-01-01T00:30:00.000Z', merge: false, modelCoAuthor: true }], errors: [sameSha(30), sameSha(31)] });
  assert.equal(git.calls.length, 1, 'only the pull request with two shas is read from git');
});

test('T1-OUTCOME-GITHUB acceptance 5: a runner exit of 1, a timeout, output that is not JSON and a 429 body each give one github_errors row beside the rows of the other commands, each command run once [R5]', () => {
  const ok = JSON.stringify([checkPage(check('ci', 'success', at(1)))]);
  const shas = ['s1', 's2', 's3', 's4', 's5', 's6'];
  const { runner, calls } = recording({
    [gh(checksOf('s1'))]: { stdout: ok },
    [gh(checksOf('s2'))]: { exitCode: 1, stdout: ok, stderr: '\ngh: Server Error (HTTP 502)\nsecond line\n' },
    [gh(checksOf('s3'))]: { exitCode: null, timedOut: true, stdout: ok },
    [gh(checksOf('s4'))]: { stdout: 'not json' },
    [gh(checksOf('s5'))]: { exitCode: 1, stdout: '{"message":"API rate limit exceeded","status":"429"}', stderr: 'gh: API rate limit exceeded (HTTP 429)' },
    [gh(checksOf('s6'))]: { stdout: ok },
  });
  const got = checkRuns(runner, REPO, shas);
  const error = (endpoint: string, exit: number | null, stderr: string, problem: string): Row => ({ command: gh(endpoint), exit, stderr, problem });
  assert.deepEqual(got.rows.map((r) => r['sha']), ['s1', 's6']);
  assert.deepEqual(got.errors, [error(checksOf('s2'), 1, 'gh: Server Error (HTTP 502)', 'did not exit 0'), error(checksOf('s3'), null, '', 'timeout'), error(checksOf('s4'), 0, '', 'not JSON'), error(checksOf('s5'), 1, 'gh: API rate limit exceeded (HTTP 429)', 'did not exit 0')]);
  assert.deepEqual(calls, shas.map((sha) => gh(checksOf(sha))));

  // Output of an exit 0 that is not the expected shape: one row per command, naming each part that was left out.
  const rateLimited = { message: 'API rate limit exceeded' };
  const shapes: [stdout: string, numbers: number[], problem: string][] = [
    ['', [], 'not JSON'],
    ['[]', [], 'not an array of pages'],
    [JSON.stringify(rateLimited), [], 'not an array of pages'],
    [JSON.stringify([[pr(1, 'a', null, null, null)], rateLimited, [{ title: 'no number' }, pr(2, 'b', null, null, null)]]), [1, 2], 'page 2 is not an array; page 3 holds a pull request without a number'],
  ];
  for (const [stdout, numbers, problem] of shapes) {
    const one = recording({ [gh(PULLS)]: { stdout } });
    const pulls = pullRequests(one.runner, REPO);
    assert.deepEqual([pulls.rows.map((r) => r['number']), pulls.errors, one.calls], [numbers, [error(PULLS, 0, '', problem)], [gh(PULLS)]], stdout);
  }
  const partial = recording({
    [gh(checksOf('s1'))]: { stdout: JSON.stringify([rateLimited, checkPage({ status: 'queued' }, check('ci', 'success', at(1), 900), check('lint', 'success', at(1), 901))]) },
    [gh(runsOf('s1'))]: { stdout: JSON.stringify([{ workflow_runs: [{ id: 901, run_attempt: 1 }, { id: 'x' }] }]) },
  });
  const checks = checkRuns(partial.runner, REPO, ['s1']);
  assert.deepEqual(checks.rows.map((r) => [r['name'], r['runAttempt']]), [['ci', null], ['lint', 1]]);
  assert.deepEqual(checks.errors, [
    error(checksOf('s1'), 0, '', 'page 1 has no check_runs array; page 2 holds a check run without a name'),
    error(runsOf('s1'), 0, '', 'page 1 holds a workflow run without id or run_attempt; workflow run 900 is not listed'),
  ]);
});

test('T1-OUTCOME-GITHUB acceptance 5 and 10: a failing ancestry or date call of a revert target, and a malformed jobs page, each give one github_errors row and keep the other rows [R2] [R3] [R5]', () => {
  const tip = 'f'.repeat(40);
  const targets = ['1', '2', '3', '4', '5', '6'].map((digit) => digit.repeat(40));
  const record = (index: number): string => `${String(index).repeat(39)}a 2026-01-05T00:00:00+00:00\n${tip}\n\nRevert\n\nThis reverts commit ${targets[index - 1]}.\n\0\n`;
  const ancestry = (index: number): string => `git rev-list --max-count=1 --end-of-options ${targets[index - 1]} ^${tip}`;
  const shown = (index: number): string => `git show -s --format=%cI --end-of-options ${targets[index - 1]}`;
  const git = recording({
    'git rev-parse': { stdout: `${tip}\n` },
    'git log': { stdout: [1, 2, 3, 4, 5, 6].map(record).join('') },
    [ancestry(1)]: { exitCode: 128, stderr: 'fatal: Not a valid commit name 1\n' },
    [ancestry(2)]: { exitCode: null, timedOut: true },
    [ancestry(3)]: {},
    [shown(3)]: { exitCode: 128, stderr: 'fatal: bad object 3\n' },
    [ancestry(4)]: {},
    [shown(4)]: { stdout: '\n' },
    [ancestry(5)]: {},
    [shown(5)]: { stdout: '2026-01-03T00:00:00+00:00\n' },
    // Not an ancestor: the call exits 0 and prints the commit that the base does not hold. Its date would give 4 days.
    [ancestry(6)]: { stdout: `${targets[5]}\n` },
    [shown(6)]: { stdout: '2026-01-01T00:00:00+00:00\n' },
  });
  const got = reverts(git.runner, 'main');
  assert.deepEqual(got.rows.map((r) => [r['revertedSha'], r['daysAfter']]), [[targets[0], null], [targets[1], null], [targets[2], null], [targets[3], null], [targets[4], 2], [targets[5], null]]);
  assert.deepEqual(got.errors, [
    { command: ancestry(1), exit: 128, stderr: 'fatal: Not a valid commit name 1', problem: 'did not exit 0' },
    { command: ancestry(2), exit: null, stderr: '', problem: 'timeout' },
    { command: shown(3), exit: 128, stderr: 'fatal: bad object 3', problem: 'did not exit 0' },
    { command: shown(4), exit: 0, stderr: '', problem: 'not a date' },
  ]);

  // A jobs page without a jobs array, and a job without an id: left out, one row for the call, the attempt unknown.
  const jobs = recording({
    [gh(checksOf('s1'))]: { stdout: JSON.stringify([checkPage(check('a', 'success', at(1), 900, 11), check('b', 'success', at(1), 903, 31))]) },
    [gh(runsOf('s1'))]: { stdout: JSON.stringify([{ workflow_runs: [{ id: 900, run_attempt: 2 }, { id: 903, run_attempt: 2 }] }]) },
    [gh(jobsOf(900, 1))]: { stdout: JSON.stringify([{ total_count: 0 }]) },
    [gh(jobsOf(900, 2))]: { stdout: JSON.stringify([{ jobs: [{ id: 98 }] }]) },
    [gh(jobsOf(903, 1))]: { stdout: JSON.stringify([{ jobs: [{ name: 'no id' }] }]) },
    [gh(jobsOf(903, 2))]: { stdout: JSON.stringify([{ jobs: [{ id: 99 }] }]) },
  });
  const checks = checkRuns(jobs.runner, REPO, ['s1']);
  assert.deepEqual(checks.rows.map((r) => [r['name'], r['runAttempt']]), [['a', null], ['b', null]]);
  assert.deepEqual(checks.errors, [
    { command: gh(jobsOf(900, 1)), exit: 0, stderr: '', problem: 'page 1 has no jobs array' },
    { command: gh(jobsOf(903, 1)), exit: 0, stderr: '', problem: 'page 1 holds a job without an id' },
  ]);
});

// run.ts over a fixture of four cards: T1-A (accepted, joined by prNumber to a pull request whose headRef names T1-RED,
// its only branch commit without a trailer a merge of the base),
// T1-RED (merged, required check ci red on the merge commit and green on the head), T1-REV (merged, joined by headRef, reverted
// after 2 days, two runs) and T1-D (a stopReview, a mergeVerified run, its pull request closed unmerged, superseded).
const cardText = (id: string, extra = ''): string => `---\nid: ${id}\ntitle: ${id}\nstatus: todo\nallow_paths:\n  - src/x.ts\ndod_command: npm test\n${extra}---\n\n# ${id}\n`;

function cards(successorOfD = 'T1-NEXT'): string {
  const dir = path.join(tempDir(), 'tasks');
  for (const id of ['T1-A', 'T1-RED', 'T1-REV', 'T1-NEXT']) put(path.join(dir, `${id}.md`), cardText(id));
  put(path.join(dir, 'T1-D.md'), cardText('T1-D', `superseded_by: ${successorOfD}\n`));
  return dir;
}

function state(prOfA = 11, verifiedD = true): string {
  const dir = path.join(tempDir(), 'state');
  const run = (goalId: string, cardId: string, startedAt: string, extra: object = {}): string => put(path.join(dir, 'cards', goalId, `${cardId}.json`), JSON.stringify({ goalId, cardId, cardRevision: 0, goalGeneration: 0, state: 'DONE', startedAt, deadline: at(30), updatedAt: at(9), ...extra }));
  const formal = { invocationId: 'i1', candidateDigest: 'd1', base: 'main', policyVersion: '1', reviewer: 'codex', requestedAt: at(5, '01:00'), outcome: 'pass' };
  run('g-a', 'T1-A', at(1), { mergeVerified: true, pr: { number: prOfA, state: 'MERGED' }, review: { substantiveDecisions: 1, invocations: [formal] } });
  run('g-r', 'T1-RED', at(2), { mergeVerified: true, pr: { number: 12, state: 'MERGED' } });
  run('g-r0', 'T1-RED', at(2, '05:00'), { pr: { number: 20, state: 'CLOSED' } });
  run('g-v0', 'T1-REV', at(3));
  run('g-v1', 'T1-REV', at(4));
  run('g-d', 'T1-D', at(5), { mergeVerified: verifiedD, pr: { number: 14, state: 'CLOSED' }, review: { substantiveDecisions: 1, substantiveBlocks: 1, invocations: [{ ...formal, outcome: 'block', stopReview: 'F1 raised again' }] } });
  mkdirSync(path.join(dir, 'journal'));
  return dir;
}

/** What the stand-in gh answers per endpoint: seven pull requests on two pages (17 is a second, later merged one of T1-REV), and the check runs of seven of the eight commits. */
function answers(s: Record<string, string>, scanOnA: object[] = [check('scan', 'success', at(1, '02:01'))], headOfA = s['aM']!, mergeOf13: string | null = s['mV']!): Record<string, unknown> {
  const green = [check('ci', 'success', at(5)), check('scan', 'success', at(5))];
  return {
    [PULLS]: [
      [pr(11, 'T1-RED', headOfA, at(1, '02:00'), s['mA']!), pr(12, 'T1-RED', s['r1']!, at(2, '10:00'), s['mR']!), pr(13, 'T1-REV', s['v1']!, at(4, '06:00'), mergeOf13)],
      [pr(14, 'T1-D', s['c0']!, null, null), pr(15, 'feature-x', s['f2']!, at(5), s['mF']!), pr(16, 'T1-D', s['c0']!, null, null, { state: 'open', closed_at: null }), pr(17, 'T1-REV', s['f2']!, at(6), s['mF']!), pr(18, 'T1-RED', s['c0']!, null, null), pr(19, 'T1-NEXT', s['c0']!, null, null), pr(20, 'retry-branch', s['c0']!, null, null), pr(21, 'other', s['c0']!, at(6), s['mF']!)],
    ],
    [checksOf(s['aM']!)]: [checkPage(check('ci', 'failure', at(1, '01:10'), 900, 1), check('ci', 'success', at(1, '01:30'), 900, 2), check('scan', 'success', at(1, '01:10')))],
    [runsOf(s['aM']!)]: [{ total_count: 1, workflow_runs: [{ id: 900, run_attempt: 2 }] }],
    [jobsOf(900, 1)]: [{ total_count: 1, jobs: [{ id: 1 }] }],
    [jobsOf(900, 2)]: [{ total_count: 1, jobs: [{ id: 2 }] }],
    [checksOf(s['mA']!)]: [checkPage(check('ci', 'failure', at(1, '02:01')), check('ci', 'success', at(1, '02:05')), check('docs', 'failure', at(1, '02:01')), ...scanOnA)],
    // ci on the head of 12: cancelled on attempt 1 with no startedAt, green on attempt 2.
    [checksOf(s['r1']!)]: [checkPage({ id: 51, name: 'ci', status: 'completed', conclusion: 'cancelled', started_at: null, completed_at: null, details_url: `https://github.com/${REPO}/actions/runs/905/job/51` }, check('ci', 'success', at(2), 905, 52), check('scan', 'success', at(2)), check('docs', 'failure', at(2)), check('lint', 'success', at(2), 901))],
    [runsOf(s['r1']!)]: [{ total_count: 2, workflow_runs: [{ id: 901, run_attempt: 1 }, { id: 905, run_attempt: 2 }] }],
    [jobsOf(905, 1)]: [{ total_count: 1, jobs: [{ id: 51 }] }],
    [jobsOf(905, 2)]: [{ total_count: 1, jobs: [{ id: 52 }] }],
    [checksOf(s['mR']!)]: [checkPage(check('ci', 'success', at(2, '10:01')), check('ci', 'failure', at(2, '10:05')), check('scan', 'success', at(2, '10:01')))],
    // scan on the head of 13, no workflow run: cancelled with no startedAt, then green. The run without a startedAt is the first.
    [checksOf(s['v1']!)]: [checkPage(check('ci', 'success', at(3)), { name: 'scan', status: 'completed', conclusion: 'cancelled', started_at: null, completed_at: null, details_url: null }, check('scan', 'success', at(3)))],
    // ci on the head of 21: green on attempt 1, cancelled with no startedAt on attempt 2. The first attempt is the success.
    [checksOf(s['c0']!)]: [checkPage(check('ci', 'success', at(6), 906, 61), { id: 62, name: 'ci', status: 'completed', conclusion: 'cancelled', started_at: null, completed_at: null, details_url: `https://github.com/${REPO}/actions/runs/906/job/62` }, check('scan', 'success', at(6)))],
    [runsOf(s['c0']!)]: [{ total_count: 1, workflow_runs: [{ id: 906, run_attempt: 2 }] }],
    [jobsOf(906, 1)]: [{ total_count: 1, jobs: [{ id: 61 }] }],
    [jobsOf(906, 2)]: [{ total_count: 1, jobs: [{ id: 62 }] }],
    [checksOf(s['mV']!)]: [checkPage(...green)],
    [checksOf(s['mF']!)]: [checkPage(...green)],
  };
}

/**
 * `node bench/outcome/run.ts` started in a subdirectory of the fixture repository, with the stand-in gh first on PATH and no variable aidlc reads.
 * It is given `--no-usage` and `--no-history`, or the `usage` arguments in their place: that run has every stage on.
 */
function outcome(args: string[], over: { state?: string; cards?: string; answers?: Record<string, unknown>; usage?: string[] } = {}): { status: number | null; stdout: string; stderr: string; out: string; ghCalls: string[] } {
  const { dir, sha } = repo();
  const out = path.join(tempDir(), 'out');
  const map = put(path.join(tempDir(), 'gh.json'), JSON.stringify(over.answers ?? answers(sha)));
  const kept = Object.entries(process.env).filter(([k]) => !/^(AIDLC_.*|NODE_OPTIONS|PATH)$/i.test(k));
  const env = { ...Object.fromEntries(kept), PATH: `${path.join(dir, 'bin')}${path.delimiter}${process.env['PATH'] ?? ''}`, FAKE_GH: map };
  const r = spawnSync(process.execPath, [path.join(root, 'bench', 'outcome', 'run.ts'), '--state', over.state ?? state(), '--cards', over.cards ?? cards(), '--out', out, ...(over.usage ?? ['--no-usage', '--no-history']), ...args], { cwd: path.join(dir, 'sub'), env, encoding: 'utf8', windowsHide: true });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, out, ghCalls: existsSync(`${map}.log`) ? readFileSync(`${map}.log`, 'utf8').trim().split('\n') : [] };
}

const GITHUB_FILES = ['prs', 'checks', 'reverts', 'branch_commits', 'github_errors', 'required_checks'].map((name) => `${name}.jsonl`);
const lines = (out: string, name: string): string[] => readFileSync(path.join(out, name), 'utf8').split('\n').filter((line) => line !== '');
const missingBin = (): string => path.join(tempDir(), 'missing-duckdb.exe');

test('T1-OUTCOME-GITHUB acceptance 5 through run.ts: a failing gh call is a row of github_errors.jsonl, and every other table is still written [R5] [R6]', () => {
  const { sha } = repo();
  const r = outcome(['--duckdb', missingBin()]);
  assert.equal(r.status, 2, r.stderr);
  assert.deepEqual(GITHUB_FILES.filter((name) => !existsSync(path.join(r.out, name))), [], 'the six files are written before DuckDB is started');
  const failed =`repos/${REPO}/commits/${sha['f2']}/check-runs?filter=all&per_page=100`;
  assert.deepEqual(lines(r.out, 'github_errors.jsonl'), [JSON.stringify({ command: gh(failed), exit: 1, stderr: 'gh: Not Found (HTTP 404)', problem: 'did not exit 0' })]);
  assert.deepEqual(GITHUB_FILES.map((name) => lines(r.out, name).length), [11, 25, 6, 8, 1, 2]);
  assert.deepEqual(lines(r.out, 'required_checks.jsonl'), ['{"name":"ci"}', '{"name":"scan"}']);
  assert.equal(lines(r.out, 'card_runs.jsonl').length, 6);
  assert.deepEqual([r.ghCalls.length, new Set(r.ghCalls).size], [19, 19], 'one pulls call, one check-runs call per commit of a merged pull request, one workflow-run call per commit with a workflow check, one jobs call per attempt of the three reruns');

  const noPulls = outcome(['--duckdb', missingBin()], { answers: {} });
  assert.equal(noPulls.status, 2, noPulls.stderr);
  assert.deepEqual(lines(noPulls.out, 'github_errors.jsonl'), [JSON.stringify({ command: gh(PULLS), exit: 1, stderr: 'gh: Not Found (HTTP 404)', problem: 'did not exit 0' })]);
  assert.deepEqual(GITHUB_FILES.map((name) => lines(noPulls.out, name).length), [0, 0, 6, 0, 1, 2]);
  assert.equal(lines(noPulls.out, 'cards.jsonl').length, 5);

  const unconfigured = githubTables(gitIn(repo().dir), undefined, 'main', ['ci']);
  assert.deepEqual([unconfigured.prs, unconfigured.checks, unconfigured.reverts.length, unconfigured.required_checks], [[], [], 6, [{ name: 'ci' }]]);
  assert.deepEqual(unconfigured.github_errors, [{ command: 'gh api', exit: null, stderr: '', problem: 'no repository in aidlc.config.json: pull requests and check runs are not read' }]);
});

const duckdb = process.env['DUCKDB_BIN'] ?? (spawnSync('duckdb', ['--version'], { windowsHide: true }).status === 0 ? 'duckdb' : undefined);
const views = (stdout: string): Map<string, Row[]> => new Map(stdout.trim().split('\n').map((line) => JSON.parse(line) as { view: string; rows: Row[] }).map((v) => [v.view, v.rows]));

test('T1-OUTCOME-GITHUB acceptance 6, 9 and 10: run.ts prints the PR success rate, the PR lead time, the CI shares and the reconciliation of the four-card fixture, noHumanCommit true, null and false, and --no-github writes none of the six files [R6] [R7] [R8]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const { sha } = repo();
  const r = outcome(['--duckdb', duckdb!]);
  assert.equal(r.status, 0, r.stderr);
  const got = views(r.stdout);
  const success = (rest: Row): Row[] => [{ card_attempts: 4, accepted: 0, pr_success_rate: 0, accepted_strict: 0, pr_success_rate_strict: 0, failing_merged: 1, failing_checksGreen: 1, failing_notReverted: 1, failing_noHumanCommit: 0, failing_noRuling: 1, unknown_noHumanCommit: 0, ...rest }];
  // Acceptance 9, first case: the merge of the base on T1-A's branch has no trailer and T1-A is accepted under both rates.
  assert.deepEqual(got.get('summary_pr_success'), success({ accepted: 1, pr_success_rate: 0.25, accepted_strict: 1, pr_success_rate_strict: 0.25 }));
  // Hours from the earliest run to mergedAt: T1-A 2, T1-RED 10, T1-REV 30 (6 from its later run). T1-D has a mergeVerified run and no merged pull request.
  assert.deepEqual(got.get('summary_lead_time_pr'), [{ p50_hours: 10, p90_hours: 26, n: 3, merged_cards_without_pr: 1 }]);
  // Of the six merged pull requests, 11, 12 and 21 have a head check on attempt 2. 21 is no first-attempt failure: its ci
  // was green on attempt 1 and its run without a startedAt is attempt 2. The others: 11 (ci failed first), 12 (ci cancelled on
  // attempt 1 with no startedAt, acceptance 11) and 13 (scan cancelled with no startedAt and no attempt, then green) a required check whose first run was no success.
  assert.deepEqual(got.get('summary_ci'), [{ merged_prs: 6, rerun_share: 0.5, first_attempt_failed_share: 0.5 }]);
  assert.deepEqual(got.get('summary_reconcile'), [
    // Closed unmerged: 14 of T1-D by its run's prNumber and by headRef, counted once; 19 of T1-NEXT, a registry card with no
    // run; 18 of T1-RED by headRef, its merged run naming 12, and 20 by the prNumber of its other run, its headRef no card id.
    { kind: 'closed_unmerged', cardId: 'T1-D', n: 1 },
    { kind: 'closed_unmerged', cardId: 'T1-NEXT', n: 1 },
    { kind: 'closed_unmerged', cardId: 'T1-RED', n: 2 },
    { kind: 'mergeVerified_without_merged_pr', cardId: 'T1-D', n: 1 },
    { kind: 'merged_pr_without_mergeVerified', cardId: 'T1-REV', n: 2 },
  ]);

  // One change each to T1-A: it succeeds a card with a stopReview; its pull request is the one with a commit that is
  // no merge and has no model co-author (acceptance 9: neither accepted nor acceptedStrict); its merge commit has no run
  // of the required check scan; the head of its pull request is a commit the repository does not hold, so its branch
  // commits cannot be read (acceptance 9: noHumanCommit null, accepted, not acceptedStrict, in the null count).
  const variant = (over: Parameters<typeof outcome>[1], view = 'summary_pr_success'): Row[] | undefined => {
    const v = outcome(['--duckdb', duckdb!], over);
    assert.equal(v.status, 0, v.stderr);
    return views(v.stdout).get(view);
  };
  assert.deepEqual(variant({ cards: cards('T1-A') }), success({ failing_noRuling: 2 }));
  assert.deepEqual(variant({ state: state(15) }), success({ failing_noHumanCommit: 1 }));
  assert.deepEqual(variant({ answers: answers(sha, []) }), success({ failing_checksGreen: 2 }));
  // Acceptance 10: an earlier success of scan and a queued rerun of it, which has no startedAt, is not green.
  const queued = { name: 'scan', status: 'queued', conclusion: null, started_at: null, completed_at: null, details_url: null };
  assert.deepEqual(variant({ answers: answers(sha, [check('scan', 'success', at(1, '02:01')), queued]) }), success({ failing_checksGreen: 2 }));
  // The same for a run still in progress that started after the success.
  assert.deepEqual(variant({ answers: answers(sha, [check('scan', 'success', at(1, '02:01')), check('scan', null, at(1, '02:30'))]) }), success({ failing_checksGreen: 2 }));
  // The same for a queued run that carries a startedAt earlier than the success: its status alone makes it the latest.
  assert.deepEqual(variant({ answers: answers(sha, [check('scan', 'success', at(1, '02:01')), { ...queued, started_at: at(1, '01:00') }]) }), success({ failing_checksGreen: 2 }));
  assert.deepEqual(variant({ answers: answers(sha, undefined, '0'.repeat(40)) }), success({ accepted: 1, pr_success_rate: 0.25, unknown_noHumanCommit: 1 }));
  // Without a mergeVerified run T1-D is not a merged card, so no merged card lacks a pull request.
  assert.deepEqual(variant({ state: state(11, false) }, 'summary_lead_time_pr'), [{ p50_hours: 10, p90_hours: 26, n: 3, merged_cards_without_pr: 0 }]);

  // T1-REV has two merged pull requests, 13 first and 17 later. With no mergeCommitSha on 13, its merge commit is unknown:
  // not green, no revert found, its branch commits not read (noHumanCommit null), and the lead time still ends at the mergedAt of 13. Taking the sha of 17 would make it
  // green and accepted.
  const noSha = outcome(['--duckdb', duckdb!], { answers: answers(sha, undefined, undefined, null) });
  assert.equal(noSha.status, 0, noSha.stderr);
  assert.deepEqual(views(noSha.stdout).get('summary_pr_success'), success({ accepted: 1, pr_success_rate: 0.25, accepted_strict: 1, pr_success_rate_strict: 0.25, failing_checksGreen: 2, failing_notReverted: 0, unknown_noHumanCommit: 1 }));
  assert.deepEqual(views(noSha.stdout).get('summary_lead_time_pr'), [{ p50_hours: 10, p90_hours: 26, n: 3, merged_cards_without_pr: 1 }]);

  const off = outcome(['--duckdb', duckdb!, '--no-github']);
  assert.equal(off.status, 0, off.stderr);
  assert.deepEqual(GITHUB_FILES.filter((name) => existsSync(path.join(off.out, name))), []);
  assert.deepEqual([...views(off.stdout).keys()], ['summary_lead_time', 'summary_review_by_week', 'summary_review_convergence', 'summary_stop_reasons', 'summary_successor_rate']);
  assert.deepEqual(off.ghCalls, []);
});

test('T1-OUTCOME-GITHUB-2 acceptance 13 through run.ts: a card whose merged pull request has one sha as head and merge commit has noHumanCommit null, is accepted, is not acceptedStrict and is in the null count [R4] [R7] [R8]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const { sha } = repo();
  const ff2 = sha['ff2']!;
  // Pull request 11 of T1-A is the fast-forward of branch ff: its required checks are green on ff2 and nothing reverts it.
  const given = answers(sha);
  const [first, second] = given[PULLS] as object[][];
  const r = outcome(['--duckdb', duckdb!], { answers: { ...given, [PULLS]: [[pr(11, 'T1-RED', ff2, at(1, '02:00'), ff2), ...first!.slice(1)], second], [checksOf(ff2)]: [checkPage(check('ci', 'success', at(23, '03:00')), check('scan', 'success', at(23, '03:00')))] } });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(views(r.stdout).get('summary_pr_success'), [{ card_attempts: 4, accepted: 1, pr_success_rate: 0.25, accepted_strict: 0, pr_success_rate_strict: 0, failing_merged: 1, failing_checksGreen: 1, failing_notReverted: 1, failing_noHumanCommit: 0, failing_noRuling: 1, unknown_noHumanCommit: 1 }]);
  assert.deepEqual(lines(r.out, 'branch_commits.jsonl').filter((line) => (JSON.parse(line) as Row)['number'] === 11), []);
  assert.equal(lines(r.out, 'github_errors.jsonl').includes(JSON.stringify(sameSha(11))), true, 'the error row of pull request 11');
});

test('T1-OUTCOME-GITHUB-2 acceptance 14: on a merge commit a required check cancelled with no startedAt on attempt 1 and green on attempt 2 is green, and one with an earlier success and a queued rerun is not [R7]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const { sha } = repo();
  const mA = sha['mA']!;
  const success = (rest: Row = {}): Row[] => [{ card_attempts: 4, accepted: 1, pr_success_rate: 0.25, accepted_strict: 1, pr_success_rate_strict: 0.25, failing_merged: 1, failing_checksGreen: 1, failing_notReverted: 1, failing_noHumanCommit: 0, failing_noRuling: 1, unknown_noHumanCommit: 0, ...rest }];
  const notGreen = success({ accepted: 0, pr_success_rate: 0, accepted_strict: 0, pr_success_rate_strict: 0, failing_checksGreen: 2 });
  /** `summary_pr_success` with the given runs of the required check scan on the merge commit of T1-A, and what gh answers for their workflow runs. */
  const withScan = (scan: object[], more: Record<string, unknown> = {}): Row[] | undefined => {
    const r = outcome(['--duckdb', duckdb!], { answers: { ...answers(sha, scan), ...more } });
    assert.equal(r.status, 0, r.stderr);
    return views(r.stdout).get('summary_pr_success');
  };
  const cancelled = (run?: number, id = 71): object => ({ id, name: 'scan', status: 'completed', conclusion: 'cancelled', started_at: null, completed_at: null, details_url: run === undefined ? null : `https://github.com/${REPO}/actions/runs/${run}/job/${id}` });
  const twoAttempts = { [runsOf(mA)]: [{ total_count: 1, workflow_runs: [{ id: 910, run_attempt: 2 }] }], [jobsOf(910, 1)]: [{ total_count: 1, jobs: [{ id: 71 }] }], [jobsOf(910, 2)]: [{ total_count: 1, jobs: [{ id: 72 }] }] };
  const oneAttempt = { [runsOf(mA)]: [{ total_count: 1, workflow_runs: [{ id: 910, run_attempt: 1 }] }] };

  // Cancelled before it started on attempt 1, green on attempt 2: the completed run of the highest attempt is the latest.
  assert.deepEqual(withScan([cancelled(910), check('scan', 'success', at(1, '02:10'), 910, 72)], twoAttempts), success());
  // The reverse, green on attempt 1 and cancelled before it started on attempt 2, is not green.
  assert.deepEqual(withScan([check('scan', 'success', at(1, '02:01'), 910, 71), cancelled(910, 72)], twoAttempts), notGreen);
  // No attempt on either run: the run with no startedAt is earlier than the one that has one.
  assert.deepEqual(withScan([cancelled(), check('scan', 'success', at(1, '02:10'))]), success());
  // A completed success with no startedAt is a success.
  assert.deepEqual(withScan([{ ...(cancelled() as Row), conclusion: 'success' }]), success());
  // A completed run with an attempt is later than one with none, whatever their startedAt.
  assert.deepEqual(withScan([check('scan', 'success', at(1, '02:01'), 910), check('scan', 'failure', at(1, '02:30'))], oneAttempt), success());
  assert.deepEqual(withScan([check('scan', 'failure', at(1, '02:01'), 910), check('scan', 'success', at(1, '02:30'))], oneAttempt), notGreen);
  // A run that is not completed is the latest, with or without a startedAt and after a success of a higher attempt.
  const queued = { id: 73, name: 'scan', status: 'queued', conclusion: null, started_at: null, completed_at: null, details_url: null };
  assert.deepEqual(withScan([check('scan', 'success', at(1, '02:01')), queued]), notGreen);
  assert.deepEqual(withScan([check('scan', 'success', at(1, '02:01'), 910, 72), queued], twoAttempts), notGreen);
});

const USAGE_FILES = ['usage.jsonl', 'usage_errors.jsonl'];
const CARD_VIEWS = ['summary_lead_time', 'summary_review_by_week', 'summary_review_convergence', 'summary_stop_reasons', 'summary_successor_rate'];
const GITHUB_VIEWS = ['summary_ci', 'summary_escaped', 'summary_lead_time_pr', 'summary_pr_success', 'summary_reconcile', 'summary_reverts_14d'];
const COST_VIEWS = ['summary_cache_by_stage', 'summary_cache_share', 'summary_cost_by_stage', 'summary_cost_per_card', 'summary_subagent_cache_gaps', 'summary_superseded_spend', 'summary_unattributed', 'summary_usage_by_model_stage'];

test('T1-OUTCOME-GITHUB-2 acceptance 12: with --no-usage alone run.ts writes the six GitHub files and no usage table, and with --no-usage --no-github it writes neither set, and with neither flag over fixture session directories it writes both sets, each exit 0 [R6]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  // `outcome` gives a run --no-usage unless it is given the usage arguments.
  const alone = outcome(['--duckdb', duckdb!]);
  assert.equal(alone.status, 0, alone.stderr);
  assert.deepEqual(GITHUB_FILES.filter((name) => existsSync(path.join(alone.out, name))), GITHUB_FILES);
  assert.deepEqual(USAGE_FILES.filter((name) => existsSync(path.join(alone.out, name))), []);
  assert.deepEqual([...views(alone.stdout).keys()], [...CARD_VIEWS, ...GITHUB_VIEWS].sort(), 'the views of 10-cards.sql and 30-github.sql, none of 20-cost.sql');

  const both = outcome(['--duckdb', duckdb!, '--no-github']);
  assert.equal(both.status, 0, both.stderr);
  assert.deepEqual([...GITHUB_FILES, ...USAGE_FILES].filter((name) => existsSync(path.join(both.out, name))), []);
  assert.equal(existsSync(path.join(both.out, 'cards.jsonl')), true);
  assert.deepEqual([...views(both.stdout).keys()], CARD_VIEWS);
  assert.deepEqual(both.ghCalls, []);

  // Neither flag: the session directories are empty ones of this test, so no log of the machine is read.
  const [claudeDir, codexDir] = [tempDir(), tempDir()];
  const all = outcome(['--duckdb', duckdb!], { usage: ['--claude-dir', claudeDir, '--codex-dir', codexDir] });
  assert.equal(all.status, 0, all.stderr);
  const HISTORY_FILES = ['rulings', 'ruling_set', 'repeat_blocks', 'finding_fixes', 'history_errors'].map((name) => `${name}.jsonl`);
  assert.deepEqual([...GITHUB_FILES, ...USAGE_FILES, ...HISTORY_FILES].filter((name) => existsSync(path.join(all.out, name))), [...GITHUB_FILES, ...USAGE_FILES, ...HISTORY_FILES]);
  assert.deepEqual([...views(all.stdout).keys()], [...CARD_VIEWS, ...GITHUB_VIEWS, ...COST_VIEWS, 'summary_repeat_blocks', 'summary_rulings', 'summary_second_pass_followup', 'summary_true_defects'].sort(), 'the views of the four files');
  assert.deepEqual(all.ghCalls.length, alone.ghCalls.length);
});

test('T1-OUTCOME-ESCAPED acceptance 2 - summary_escaped counts per UTC week the merged cards, the cards among them with a diagnosis, the reverts, and the bugfix cards and reverts that mention a merged card', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const out = tempDir();
  const empty = Object.fromEntries(Object.keys({ ...COLUMNS, ...USAGE_COLUMNS, ...GITHUB_COLUMNS }).map((name) => [name, []])) as unknown as Tables;
  const card = (id: string, diagnosis: boolean, mentions: string[]): Row => ({ id, status: 'merged', superseded_by: null, depends_on: [], tdd: true, budget: null, diagnosis, mentions });
  const ids = ['T1-A', 'T0-B', 'T0-C', 'T1-D', 'T1-E'];
  const mergedAt = ['2026-01-04T23:59:59Z', '2026-01-05T00:00:00Z', '2026-01-07T12:00:00Z', null, '2026-01-11T23:59:59Z'];
  writeTables({
    ...empty,
    cards: [card('T1-A', false, []), card('T0-B', true, ['T1-A']), card('T0-C', true, ['T1-D', 'T1-E']), card('T1-D', false, [])],
    card_runs: ids.map((cardId, i) => ({ goalId: 'g', cardId, startedAt: '2026-01-01T00:00:00Z', state: 'DONE', mergeVerified: mergedAt[i] !== null, prNumber: i + 1 })),
    prs: ids.map((headRef, i) => prRow(i + 1, headRef, 'h'.repeat(40), mergedAt[i] ?? null, String(i + 1).repeat(40))),
    reverts: [{ sha: 'a'.repeat(40), date: '2026-01-06T00:00:00.000Z', revertedSha: '1'.repeat(40), daysAfter: 1 }, { sha: 'b'.repeat(40), date: '2026-01-20T10:00:00.000Z', revertedSha: 'f'.repeat(40), daysAfter: null }],
  }, out);
  const sql = ['10-cards.sql', '30-github.sql'].map((name) => readFileSync(path.join(root, 'bench', 'outcome', 'views', name), 'utf8')).join('\n');
  // A session zone east of UTC: a Sunday-evening merge in UTC is a Monday there, and must stay in the earlier week.
  const r = spawnSync(duckdb!, ['-json', '-bail'], { cwd: out, input: `SET TimeZone = 'Asia/Tokyo';\n${sql}\nSELECT * FROM summary_escaped;\n`, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [
    { week: '2025-12-29', merged_cards: 1, bugfix_cards: 0, reverts: 0, mentions_a_merged_card: 0 },
    { week: '2026-01-05', merged_cards: 3, bugfix_cards: 2, reverts: 1, mentions_a_merged_card: 2 },
    { week: '2026-01-19', merged_cards: 0, bugfix_cards: 0, reverts: 1, mentions_a_merged_card: 0 },
  ]);
});

test('T1-OUTCOME-ESCAPED acceptance 4 - bench/outcome/escaped.json has the commit, the run time and the rows of summary_escaped in the stated layout', () => {
  const text = readFileSync(path.join(root, 'bench', 'outcome', 'escaped.json'), 'utf8');
  const file = JSON.parse(text) as { commit: string; ranAt: string; rows: Row[] };
  assert.deepEqual(Object.keys(file), ['commit', 'ranAt', 'rows']);
  assert.match(file.commit, /^[0-9a-f]{40}$/);
  assert.equal(new Date(file.ranAt).toISOString(), file.ranAt);
  assert.ok(file.rows.length >= 1);
  const counts = ['merged_cards', 'bugfix_cards', 'reverts', 'mentions_a_merged_card'];
  file.rows.forEach((row, i) => {
    assert.deepEqual(Object.keys(row), ['week', ...counts]);
    const week = String(row['week']);
    assert.match(week, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(`${week}T00:00:00Z`).getUTCDay(), 1, week);
    if (i > 0) assert.ok(week > String(file.rows[i - 1]!['week']), week);
    for (const key of counts) assert.ok(Number.isInteger(row[key]) && (row[key] as number) >= 0, `${week} ${key}`);
    const [merged, bugfix, reverts, mentions] = counts.map((key) => row[key] as number);
    assert.ok(bugfix! <= merged!, week);
    assert.ok(mentions! <= bugfix! + reverts!, week);
    assert.ok(merged! > 0 || reverts! > 0, week);
  });
  const lines = text.split('\n');
  assert.deepEqual([lines[0], lines[3], ...lines.slice(-3)], ['{', '  "rows": [', '  ]', '}', '']);
  assert.match(lines[1]!, /^ {2}"commit": "[0-9a-f]{40}",$/);
  assert.match(lines[2]!, /^ {2}"ranAt": "[^"]+",$/);
  const rowLines = lines.slice(4, -3);
  assert.equal(rowLines.length, file.rows.length);
  rowLines.forEach((line, i) => assert.equal(line, `    ${JSON.stringify(file.rows[i])}${i < rowLines.length - 1 ? ',' : ''}`));
});

test('T1-OUTCOME-ESCAPED R7 - mentions holds the ids of root_cause and same_class once each, sorted, and no id inside a longer token', () => {
  const dir = tempDir();
  put(path.join(dir, 'T1-Z.md'), cardText('T1-Z', 'diagnosis:\n  root_cause: T1-B broke T1-A, then T1-B again; XT1-C and T1-Ex are no ids\n  same_class: as in T1-D\n'));
  assert.deepEqual(ingestState({ stateDir: path.join(dir, 'state'), cardsDir: dir }).cards.map((c) => c['mentions']), [['T1-A', 'T1-B', 'T1-D']]);
});

test('T1-OUTCOME-ESCAPED R8 - a bugfix card merged at the same time as the card it mentions counts no mention', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const out = tempDir();
  const empty = Object.fromEntries(Object.keys({ ...COLUMNS, ...USAGE_COLUMNS, ...GITHUB_COLUMNS }).map((name) => [name, []])) as unknown as Tables;
  const card = (id: string, diagnosis: boolean, mentions: string[]): Row => ({ id, status: 'merged', diagnosis, mentions });
  writeTables({ ...empty, cards: [card('T1-A', false, []), card('T0-B', true, ['T1-A'])], card_runs: ['T1-A', 'T0-B'].map((cardId, i) => ({ goalId: 'g', cardId, prNumber: i + 1 })), prs: [prRow(1, 'T1-A', null, at(6), '1'.repeat(40)), prRow(2, 'T0-B', null, at(6), '2'.repeat(40))] }, out);
  const sql = ['10-cards.sql', '30-github.sql'].map((name) => readFileSync(path.join(root, 'bench', 'outcome', 'views', name), 'utf8')).join('\n');
  const r = spawnSync(duckdb!, ['-json', '-bail'], { cwd: out, input: `${sql}\nSELECT * FROM summary_escaped;\n`, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [{ week: '2026-01-05', merged_cards: 2, bugfix_cards: 1, reverts: 0, mentions_a_merged_card: 0 }]);
});

// Card T0-REVERT-RATE-14D: summary_reverts_14d over tables written here and the cutoff and base of revert_window.jsonl,
// in a session zone east of UTC, as in T1-OUTCOME-ESCAPED acceptance 2: the week is the Monday of the UTC date.
const sha40 = (ch: string): string => ch.repeat(40);
const mergedPr = (number: number, mergedAt: string, mergeCommitSha: string | null, baseRef = 'main'): Row => prRow(number, `T1-P${number}`, sha40('e'), mergedAt, mergeCommitSha, { baseRef });
const runOf = (cardId: string, prNumber: number): Row => ({ goalId: 'g', cardId, startedAt: '2026-01-01T00:00:00Z', state: 'DONE', mergeVerified: true, prNumber });
const revertOf = (ch: string, revertedSha: string, date: string): Row => ({ sha: sha40(ch), date, revertedSha, daysAfter: null });

function reverts14d(tables: Record<string, Row[]>, cutoff = '2026-01-20T00:00:00.000Z'): Row[] {
  const out = tempDir();
  const empty = Object.fromEntries(Object.keys({ ...COLUMNS, ...USAGE_COLUMNS, ...GITHUB_COLUMNS }).map((name) => [name, []])) as unknown as Tables;
  writeTables({ ...empty, ...tables }, out);
  put(path.join(out, 'revert_window.jsonl'), `${JSON.stringify({ cutoff, base: 'main' })}\n`);
  const sql = ['10-cards.sql', '30-github.sql', '35-reverts.sql'].map((name) => readFileSync(path.join(root, 'bench', 'outcome', 'views', name), 'utf8')).join('\n');
  const r = spawnSync(duckdb!, ['-json', '-bail'], { cwd: out, input: `SET TimeZone = 'Asia/Tokyo';\n${sql}\nSELECT * FROM summary_reverts_14d;\n`, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout) as Row[];
}

/** Pull requests 1 and 2 merged on January 4 UTC (2 a Monday in Tokyo), 1 named by two cards and reverted twice; 3 merged on January 18. */
const JANUARY = {
  card_runs: [runOf('T1-A', 1), runOf('T1-B', 1), runOf('T1-C', 2), runOf('T1-D', 3)],
  prs: [mergedPr(1, '2026-01-04T10:00:00Z', sha40('1')), mergedPr(2, '2026-01-04T23:00:00Z', sha40('2')), mergedPr(3, '2026-01-18T00:00:00Z', sha40('3'))],
  reverts: [revertOf('a', sha40('1'), '2026-01-07T00:00:00.000Z'), revertOf('b', sha40('1'), '2026-01-08T00:00:00.000Z')],
};
const JANUARY_ROWS = [{ week: '2025-12-29', mature_prs: 2, pending_prs: 0, unknown_prs: 0, reverted_prs: 1, reads_complete: true, revert_rate: 0.5 },
  { week: '2026-01-12', mature_prs: 0, pending_prs: 1, unknown_prs: 0, reverted_prs: 0, reads_complete: true, revert_rate: null }];

test('T0-REVERT-RATE-14D acceptance 1: per UTC merge week, each base pull request of card_merge once, 1 of 2 mature ones reverted, and a null rate for a week with no mature one [R4] [R5] [R6] [R8]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const rows = reverts14d(JANUARY);
  assert.deepEqual(rows, JANUARY_ROWS);
  assert.deepEqual(Object.keys(rows[0]!), ['week', 'mature_prs', 'pending_prs', 'unknown_prs', 'reverted_prs', 'reads_complete', 'revert_rate']);
});

test('T0-REVERT-RATE-14D acceptance 2: maturity at exactly 336 h before the cutoff, a revert 0 to 336 h after the merge, no merge sha unknown when mature, another base left out [R4] [R5] [R8]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const prs = [mergedPr(15, '2026-01-01T00:00:00Z', null), mergedPr(10, '2026-01-05T00:00:00Z', sha40('a')), mergedPr(11, '2026-01-05T00:00:00Z', sha40('b')), mergedPr(12, '2026-01-05T00:00:00Z', null),
    mergedPr(13, '2026-01-05T00:00:00Z', sha40('c'), 'release'), mergedPr(14, '2026-01-05T00:00:00Z', sha40('d')), mergedPr(16, '2026-01-18T00:00:00Z', sha40('6')), mergedPr(17, '2026-01-18T00:00:01Z', sha40('7')), mergedPr(18, '2026-01-19T00:00:00Z', null)];
  const reverts = [revertOf('1', sha40('a'), '2026-01-19T00:00:00.000Z'), revertOf('2', sha40('b'), '2026-01-19T00:00:01.000Z'), revertOf('3', sha40('c'), '2026-01-06T00:00:00.000Z'), revertOf('4', sha40('d'), '2026-01-04T23:59:59.000Z'), revertOf('5', sha40('7'), '2026-01-20T00:00:00.000Z')];
  const card_runs = prs.map((p) => runOf(`T1-P${String(p['number'])}`, p['number'] as number));
  assert.deepEqual(reverts14d({ prs, reverts, card_runs }, '2026-02-01T00:00:00.000Z'), [
    { week: '2025-12-29', mature_prs: 1, pending_prs: 0, unknown_prs: 1, reverted_prs: 0, reads_complete: true, revert_rate: null },
    { week: '2026-01-05', mature_prs: 4, pending_prs: 0, unknown_prs: 1, reverted_prs: 1, reads_complete: true, revert_rate: 1 / 3 },
    { week: '2026-01-12', mature_prs: 1, pending_prs: 1, unknown_prs: 0, reverted_prs: 0, reads_complete: true, revert_rate: 0 },
    { week: '2026-01-19', mature_prs: 0, pending_prs: 1, unknown_prs: 0, reverted_prs: 0, reads_complete: true, revert_rate: null },
  ]);
});

test('T0-REVERT-RATE-14D acceptance 3: a failed pull request read or revert log read gives reads_complete false and a null rate, and a failed check, ancestry, date or branch-commit read does not [R7] [R8]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const failed = (command: string): Row[] => reverts14d({ ...JANUARY, github_errors: [{ command, exit: 1, stderr: '', problem: 'did not exit 0' }] });
  const withheld = JANUARY_ROWS.map((row) => ({ ...row, reads_complete: false, revert_rate: null }));
  for (const command of [gh(PULLS), 'gh api', 'git rev-parse --verify --end-of-options main^{commit}', `${LOG} --first-parent --end-of-options ${sha40('9')} --`]) assert.deepEqual(failed(command), withheld, command);
  for (const command of [gh(checksOf(sha40('1'))), `git rev-list --max-count=1 --end-of-options ${sha40('1')} ^${sha40('9')}`, `git show -s --format=%cI --end-of-options ${sha40('1')}`, `${LOG} --end-of-options ${sha40('e')} ^${sha40('1')}^1 --`, 'git log']) assert.deepEqual(failed(command), JANUARY_ROWS, command);
});

test('T0-REVERT-RATE-14D acceptance 4: run.ts writes revert_window.jsonl with the ranAt of its --summary file and the configured base, counts it as no table, and with --no-github writes none [R1] [R2]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const summary = path.join(tempDir(), 'summary.json');
  const r = outcome(['--duckdb', duckdb!, '--summary', summary]);
  assert.equal(r.status, 0, r.stderr);
  const doc = JSON.parse(readFileSync(summary, 'utf8')) as { ranAt: string; tables: Record<string, number> };
  assert.deepEqual(lines(r.out, 'revert_window.jsonl'), [JSON.stringify({ cutoff: doc.ranAt, base: 'main' })]);
  assert.deepEqual(['revert_window' in doc.tables, r.stderr.includes('revert_window')], [false, false]);
  const off = outcome(['--duckdb', missingBin(), '--no-github']);
  assert.deepEqual([off.status, existsSync(path.join(off.out, 'revert_window.jsonl'))], [2, false], off.stderr);
});

test('T0-OUTCOME-EMPTY-RATES acceptance 1: on a state with no card run, run.ts with --no-github and with the stand-in gh exits 0 and writes a summary whose rates are null and whose counts are 0 [R1] [R2] [R3]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const dir = tempDir();
  mkdirSync(path.join(dir, 'state'));
  mkdirSync(path.join(dir, 'tasks'));
  /** The views of the summary file that run.ts writes over the empty state and registry, given `flags`. */
  const summaryViews = (flags: string[]): Record<string, Row[]> => {
    const summary = path.join(tempDir(), 'summary.json');
    const r = outcome(['--duckdb', duckdb!, '--summary', summary, ...flags], { state: path.join(dir, 'state'), cards: path.join(dir, 'tasks') });
    assert.equal(r.status, 0, r.stderr);
    return (JSON.parse(readFileSync(summary, 'utf8')) as { views: Record<string, Row[]> }).views;
  };
  const successor = [{ card_attempts: 0, failed: 0, merged: 0, successor_rate: null }];
  assert.deepEqual(summaryViews(['--no-github'])['summary_successor_rate'], successor);
  const all = summaryViews([]);
  assert.deepEqual([all['summary_successor_rate'], all['summary_pr_success']], [successor, [{ card_attempts: 0, accepted: 0, pr_success_rate: null, accepted_strict: 0, pr_success_rate_strict: null, failing_merged: 0, failing_checksGreen: 0, failing_notReverted: 0, failing_noHumanCommit: 0, failing_noRuling: 0, unknown_noHumanCommit: 0 }]]);
});

// Card T0-ESCAPE-PAIRS: outcome_links, the single links behind summary_escaped, over tables written here in a session zone east of UTC.
function linksAndWeeks(tables: Record<string, Row[]>): { links: Row[]; weeks: Row[]; out: string } {
  const out = tempDir();
  const empty = Object.fromEntries(Object.keys({ ...COLUMNS, ...USAGE_COLUMNS, ...GITHUB_COLUMNS }).map((name) => [name, []])) as unknown as Tables;
  writeTables({ ...empty, ...tables }, out);
  const sql = ['10-cards.sql', '30-github.sql'].map((name) => readFileSync(path.join(root, 'bench', 'outcome', 'views', name), 'utf8')).join('\n');
  const read = (view: string): Row[] => {
    const r = spawnSync(duckdb!, ['-json', '-bail'], { cwd: out, input: `SET TimeZone = 'Asia/Tokyo';\n${sql}\nSELECT * FROM ${view};\n`, encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout) as Row[];
  };
  return { links: read('outcome_links'), weeks: read('summary_escaped'), out };
}
const bugfix = (id: string, ...mentions: string[]): Row => ({ id, status: 'merged', diagnosis: true, mentions });
const merge = (number: number, day: number, sha: string | null): Row => prRow(number, `b${number}`, String(number).padStart(40, 'e'), at(day), sha);
/** What a row of outcome_links holds of a merged pull request. */
const pull = (pr: number, day: number, merge_sha: string | null, ...cards: string[]): Row => ({ pr, cards, merged_at: at(day), head_sha: String(pr).padStart(40, 'e'), merge_sha });

test('T0-ESCAPE-PAIRS acceptance 1: distinct earlier links preserve one weekly mention [R1] [R2] [R4]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  // T0-X names T1-A twice and T1-B once. T1-C shares the pull request of T1-A, and a second run of T1-A names it too.
  const { links, weeks } = linksAndWeeks({
    cards: [bugfix('T0-X', 'T1-C', 'T1-A', 'T1-B', 'T1-A')],
    card_runs: [runOf('T1-A', 1), { ...runOf('T1-A', 1), goalId: 'g2' }, runOf('T1-C', 1), runOf('T1-B', 2), runOf('T0-X', 3)],
    prs: [merge(1, 5, sha40('1')), merge(2, 6, sha40('2')), merge(3, 7, sha40('3'))],
  });
  const source = { kind: 'diagnosis', source_key: 'T0-X', source_at: at(7), source_pulls: [pull(3, 7, sha40('3'), 'T0-X')], not_earlier: [], ambiguity: 'unique' };
  assert.deepEqual(links, [
    { ...source, refs: ['T1-A', 'T1-C'], target: pull(1, 5, sha40('1'), 'T1-A', 'T1-C') },
    { ...source, refs: ['T1-B'], target: pull(2, 6, sha40('2'), 'T1-B') },
  ]);
  assert.deepEqual(weeks, [{ week: '2026-01-05', merged_cards: 4, bugfix_cards: 1, reverts: 0, mentions_a_merged_card: 1 }]);
});

test('T0-ESCAPE-PAIRS acceptance 2: full revert identity and unresolved cases stay unlabelled [R1] [R3]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const { links } = linksAndWeeks({
    cards: [bugfix('T0-P', 'T1-TWICE', 'T1-LATE', 'T1-NOSHA', 'T1-NONE', 'T1-SPLIT', 'T1-SPLIT-2'), bugfix('T0-Q', 'T1-A'), bugfix('T0-R', 'T1-A'), bugfix('T0-T', 'T1-A'), { ...bugfix('T0-S', 'T1-A'), diagnosis: false }],
    card_runs: [runOf('T1-A', 1), runOf('T1-TWICE', 2), runOf('T1-TWICE', 3), runOf('T1-LATE', 4), runOf('T1-LATE', 6), runOf('T1-SPLIT', 1), runOf('T1-SPLIT', 4), runOf('T1-SPLIT-2', 1), runOf('T1-SPLIT-2', 4), runOf('T1-NOSHA', 5), runOf('T0-P', 6), runOf('T0-R', 10), runOf('T0-R', 11), runOf('T0-S', 6), runOf('T0-T', 12)],
    // Pull requests 1 and 6 are listed again as they were earlier in the read: not merged, or without a merge sha.
    prs: [{ ...merge(1, 5, null), mergedAt: null }, merge(1, 5, null), { ...merge(6, 10, null), mergedAt: null }, merge(1, 5, sha40('1')), merge(2, 5, sha40('2')), merge(3, 6, sha40('2')), merge(4, 10, sha40('4')), merge(5, 5, null), merge(6, 10, sha40('a')), prRow(7, 'open', null, null, sha40('7')), merge(10, 8, sha40('8')), merge(11, 9, sha40('9')), merge(12, 9, null)],
    // In order: one earlier merge; two pull requests with one merge sha; a merge at the same time; a short sha; a head sha;
    // the merge sha GitHub gives an unmerged pull request; a revert commit that is the merge commit of two pull requests; a revert commit of no pull request; no date.
    reverts: [revertOf('a', sha40('1'), at(10)), revertOf('b', sha40('2'), at(10)), revertOf('c', sha40('4'), at(10)), revertOf('d', '1111111', at(10)), revertOf('e', '1'.padStart(40, 'e'), at(10)), revertOf('f', sha40('7'), at(10)), revertOf('2', sha40('1'), at(10)), revertOf('3', sha40('8'), at(10)), { ...revertOf('0', sha40('1'), at(10)), date: null }],
  });
  const prsOf = (list: unknown): string => (list as Row[]).map((p) => p['pr']).join();
  assert.deepEqual(links.map((l) => [l['source_key'], prsOf(l['source_pulls']), (l['refs'] as string[]).join(), (l['target'] as Row | null)?.['pr'] ?? null, prsOf(l['not_earlier']), l['ambiguity']]), [
    ['T0-P', '6', 'T1-LATE', null, '4,6', 'not_earlier'], ['T0-P', '6', 'T1-NONE', null, '', 'unmatched'], ['T0-P', '6', 'T1-SPLIT,T1-SPLIT-2', 1, '4', 'repeated'], ['T0-P', '6', 'T1-TWICE', 2, '', 'repeated'], ['T0-P', '6', 'T1-TWICE', 3, '', 'repeated'], ['T0-P', '6', 'T1-NOSHA', 5, '', 'missing_sha'],
    ['T0-Q', '', 'T1-A', null, '1', 'not_earlier'], ['T0-R', '10,11', 'T1-A', 1, '', 'repeated'], ['T0-T', '12', 'T1-A', 1, '', 'missing_sha'],
    [sha40('0'), '', sha40('1'), null, '1', 'not_earlier'], [sha40('2'), '2,3', sha40('1'), 1, '', 'repeated'], [sha40('3'), '', sha40('8'), 10, '', 'unique'], [sha40('a'), '6', sha40('1'), 1, '', 'unique'], [sha40('b'), '', sha40('2'), 2, '', 'repeated'], [sha40('b'), '', sha40('2'), 3, '', 'repeated'],
    [sha40('c'), '', sha40('4'), null, '4', 'not_earlier'], [sha40('d'), '', '1111111', null, '', 'unmatched'], [sha40('e'), '', '1'.padStart(40, 'e'), null, '', 'unmatched'], [sha40('f'), '', sha40('7'), null, '', 'unmatched'],
  ]);
  // The pull requests of a repeated source and the ones that are not earlier keep every field.
  const twice = links.find((l) => l['source_key'] === 'T0-R');
  assert.deepEqual([twice?.['source_at'], twice?.['source_pulls']], [at(8), [pull(10, 8, sha40('8'), 'T0-R'), pull(11, 9, sha40('9'), 'T0-R')]]);
  assert.deepEqual(links[0]?.['not_earlier'], [pull(4, 10, sha40('4'), 'T1-LATE', 'T1-SPLIT', 'T1-SPLIT-2'), pull(6, 10, sha40('a'), 'T0-P', 'T0-S', 'T1-LATE')]);
});

/** The README entry of outcome_links, and the arguments of its DuckDB command with the path of this checkout. */
const linksEntry = (): { entry: string; args: string[] } => {
  const entry = /^- `outcome_links`[\s\S]*?^```$/m.exec(readFileSync(path.join(root, 'bench', 'outcome', 'README.md'), 'utf8').replaceAll('\r\n', '\n'))?.[0] ?? '';
  const command = /^duckdb (.*)$/m.exec(entry)?.[1]?.replaceAll('<checkout>', root.replaceAll('\\', '/')) ?? '';
  return { entry, args: [...command.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]!) };
};
const linkColumns = ['kind', 'source_key', 'source_at', 'source_pulls', 'refs', 'target', 'not_earlier', 'ambiguity'];

test('T0-OUTCOME-LINKS-README acceptance 1: the README describes each column and each ambiguity value of outcome_links [R1]', () => {
  const sql = readFileSync(path.join(root, 'bench', 'outcome', 'views', '30-github.sql'), 'utf8');
  const view = /VIEW outcome_links AS[^;]*;/.exec(sql)![0];
  const values = [...view.matchAll(/(?:THEN|ELSE) '(\w+)'/g)].map((m) => m[1]!);
  assert.equal(values.length, 5);
  // A column stands before a colon and a value before its meaning in parentheses: `not_earlier` is both.
  const { entry } = linksEntry();
  assert.deepEqual([...entry.matchAll(/`(\w+)`:/g)].map((m) => m[1]), linkColumns);
  assert.deepEqual([...entry.matchAll(/`(\w+)` \(/g)].map((m) => m[1]), values);
});

test('T0-OUTCOME-LINKS-README acceptance 2: the README command prints the rows and the columns of outcome_links [R2]', { skip: duckdb === undefined ? 'no duckdb binary' : false }, () => {
  const { links, out } = linksAndWeeks({
    cards: [bugfix('T0-X', 'T1-A')],
    card_runs: [runOf('T1-A', 1), runOf('T0-X', 3)],
    prs: [merge(1, 5, sha40('1')), merge(3, 7, sha40('3'))],
  });
  const { args } = linksEntry();
  const views = `${root.replaceAll('\\', '/')}/bench/outcome/views`;
  // The whole list is compared before the start: the README text must not choose what DuckDB runs here.
  assert.deepEqual(args, ['-json', '-bail', '-c', `.read '${views}/10-cards.sql'`, '-c', `.read '${views}/30-github.sql'`, '-c', 'SELECT * FROM outcome_links']);
  const r = spawnSync(duckdb!, args, { cwd: out, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(links.length, 1);
  assert.deepEqual(JSON.parse(r.stdout), links);
  assert.deepEqual(Object.keys(links[0]!), linkColumns);
});
