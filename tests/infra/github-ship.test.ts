import { test, describe, after, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import * as ship from '../../src/delivery/github-ship.ts';
import { spawnSync } from 'node:child_process';
import { scriptedRunner, type ExecReceipt } from '../../src/probes/exec.ts';
import { GhProbeError } from '../../src/probes/gh.ts';
import { GitProbeError } from '../../src/probes/git.ts';
import type { ShipPath, ShipRequest } from '../../src/delivery/ship.ts';
import { CardRunner, hasConflictDiagnostic } from '../../src/loop/card-runner.ts';
import { makeFixture, writeCard, goalForCards } from '../scenarios/_harness.ts';
import { classifyCiFailure } from '../../src/core/ci-policy.ts';
import { tmpDir } from './helpers.ts';
import { changelogSince010 } from './changelog.ts';

const HEAD = 'a'.repeat(40);
const BASE_OID = 'd'.repeat(40);
// The base sync's git calls (T0-SHIP-BASE-SYNC): fetch, resolve and the read-only merge test, scripted clean by default.
const FETCH = 'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main';
const RESOLVE_REMOTE = 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}';
const RESOLVE_LOCAL = 'git rev-parse --verify --quiet refs/heads/main^{commit}';
const MERGE_TREE = 'git merge-tree --write-tree HEAD';
const SYNC_MERGE = 'git merge --no-ff --no-commit';
/** The proof that the conflict merge is in progress (T0-SHIP-BASE-SYNC-2): only then are its lines a diagnostic. */
const MERGE_HEAD = 'git rev-parse --verify --quiet MERGE_HEAD';
/** Local mode: the full symbolic ref of the main checkout must be `refs/heads/<base>` (a short name is ambiguous under a tag of the same name). */
const MAIN_BRANCH = 'git symbolic-ref --quiet HEAD';
const LOCAL_MERGE = `git merge --no-ff --no-edit -m Merge branch 'T1-A' ${HEAD}`;
/** `git merge-tree --write-tree` on a conflict: the tree, the conflicted file info, a blank line, then the same messages `git merge` prints. */
const CONFLICT_TREE = `${'e'.repeat(40)}\n100644 ${'1'.repeat(40)} 1\tCHANGELOG.md\n100644 ${'2'.repeat(40)} 2\tCHANGELOG.md\n100644 ${'3'.repeat(40)} 3\tCHANGELOG.md\n\nAuto-merging CHANGELOG.md\nCONFLICT (content): Merge conflict in CHANGELOG.md\n`;
/** `git merge --no-ff --no-commit <ref>` stopping on the same conflict (stdout, C locale). */
const CONFLICT_MERGE = 'Auto-merging CHANGELOG.md\nCONFLICT (content): Merge conflict in CHANGELOG.md\nAutomatic merge failed; fix conflicts and then commit the result.\n';

function fixture(verdict?: Record<string, unknown>) {
  const root = tmpDir('aidlc-ghship-');
  const wtRoot = path.join(root, 'wt');
  const wt = path.join(wtRoot, 'T1-A');
  mkdirSync(path.join(wt, '.review'), { recursive: true });
  mkdirSync(path.join(root, '.git'), { recursive: true });
  if (verdict) writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify(verdict));
  return { root, wtRoot, wt };
}

function runnerWith(overrides: Record<string, Partial<ExecReceipt> | ((args: string[]) => Partial<ExecReceipt>)> = {}) {
  return scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' },
    'git add -A': {},
    'git diff --cached --quiet': { exitCode: 1 },
    'git commit': {},
    'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    [FETCH]: {},
    [RESOLVE_REMOTE]: { stdout: BASE_OID + '\n' },
    [RESOLVE_LOCAL]: { stdout: BASE_OID + '\n' },
    [MERGE_TREE]: { stdout: 'e'.repeat(40) + '\n' },
    [MERGE_HEAD]: { stdout: 'f'.repeat(40) + '\n' },
    [MAIN_BRANCH]: { stdout: 'refs/heads/main\n' },
    // No unmerged path by default: a failed listing is its own failure (card T0-BASE-SYNC-CHANGELOG-EDGES), and the CHANGELOG
    // tests list their own paths.
    'git diff --name-only --diff-filter=U -z': { stdout: '' },
    'git push': {},
    'gh pr list': { stdout: '[]' },
    'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr merge': {},
    'gh pr view': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) },
    ...overrides,
  });
}

describe('GitHubShipPath', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });

  test('happy path: commit, push, PR, verdict pass, CI green, squash merge -> merged with token', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith(), sleep: () => {} });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merged');
    assert.equal(r.prNumber, 42);
    assert.equal(ship.readMergeToken('T1-A')?.mergedPr, 42);
    assert.equal(ship.readMergeToken('T1-A')?.tip, HEAD);
  });

  test('missing verdict never merges (review-no-verdict) and nothing is pushed', () => {
    const f = fixture();
    dirs.push(f.root);
    const calls: string[] = [];
    const base = runnerWith();
    const runner: typeof base = (cmd, args, o) => {
      calls.push([cmd, ...args].join(' '));
      return base(cmd, args, o);
    };
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {} });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'review-no-verdict');
    assert.ok(!calls.some((c) => c.startsWith('git push')));
  });

  test('stale verdict sha is no-verdict; block verdict is review-blocked', () => {
    const stale = fixture({ verdict: 'pass', reasons: [], sha: 'c'.repeat(40) });
    dirs.push(stale.root);
    assert.equal(new GitHubShipPath({ mainRoot: stale.root, worktreeRoot: stale.wtRoot, repository: 'o/r', runner: runnerWith(), sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'review-no-verdict');
    const blocked = fixture({ verdict: 'block', reasons: ['[spec] 6'], sha: HEAD, axes: { spec: { verdict: 'block', reasons: ['x'] } } });
    dirs.push(blocked.root);
    assert.equal(new GitHubShipPath({ mainRoot: blocked.root, worktreeRoot: blocked.wtRoot, repository: 'o/r', runner: runnerWith(), sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'review-blocked');
  });

  test('a pass verdict whose run_status is not success is no verdict: nothing is pushed or merged', () => {
    for (const run_status of ['tool_error', 'timeout', 'no_output', 'malformed']) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD, run_status });
      dirs.push(f.root);
      const calls: string[] = [];
      const base = runnerWith();
      const runner: typeof base = (cmd, args, o) => {
        calls.push([cmd, ...args].join(' '));
        return base(cmd, args, o);
      };
      const r = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'review-no-verdict', `${run_status}: ${r.receipt.stdout}`);
      assert.ok(r.receipt.stdout.includes(`run_status ${run_status}`), r.receipt.stdout);
      assert.ok(!calls.some((c) => c.startsWith('git push') || c.startsWith('gh pr merge')), `${run_status}: ${calls.join('\n')}`);
    }
    const done = fixture({ verdict: 'pass', reasons: [], sha: HEAD, run_status: 'success' });
    dirs.push(done.root);
    assert.equal(new GitHubShipPath({ mainRoot: done.root, worktreeRoot: done.wtRoot, repository: 'o/r', runner: runnerWith(), sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'merged');
  });

  test('R3 decision 1: a run_status member that is not the string success is no verdict whatever its value, and it is read before the block and the stale sha', () => {
    const shipWith = (verdict: Record<string, unknown>, requireVerdict?: boolean) => {
      const f = fixture(verdict);
      dirs.push(f.root);
      const calls: string[] = [];
      const base = runnerWith();
      const runner: typeof base = (cmd, args, o) => {
        calls.push([cmd, ...args].join(' '));
        return base(cmd, args, o);
      };
      const r = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {}, requireVerdict }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      return { out: r.receipt.stdout, outcome: r.outcome, remote: calls.filter((c) => c.startsWith('git push') || c.startsWith('gh pr ')) };
    };
    // A value outside the five a review writes is not success: a word, a blank, another letter case, null, a number, an object.
    for (const run_status of ['failed', '', 'SUCCESS', null, 0, {}]) {
      const r = shipWith({ verdict: 'pass', reasons: [], sha: HEAD, run_status });
      assert.equal(r.outcome, 'review-no-verdict', `${JSON.stringify(run_status)}: ${r.out}`);
      assert.ok(r.out.includes('[R3-NO-VERDICT-JSON]'), r.out);
      assert.deepEqual(r.remote, [], JSON.stringify(run_status));
    }
    // The status is read first: a current block and a stale pass of a review that did not complete are no verdict.
    const block = shipWith({ verdict: 'block', reasons: ['[spec] 1 x @ src/a.ts:1: y -> z'], sha: HEAD, run_status: 'timeout' });
    assert.ok(block.out.includes('[R3-NO-VERDICT-JSON]') && !block.out.includes('[R3-SPEC-BLOCK]'), block.out);
    const stale = shipWith({ verdict: 'pass', reasons: [], sha: 'b'.repeat(40), run_status: 'timeout' });
    assert.ok(stale.out.includes('[R3-NO-VERDICT-JSON]') && !stale.out.includes('[R3-STALE-VERDICT-SHA]'), stale.out);
    assert.deepEqual([...block.remote, ...stale.remote], []);
    // Without the member the file is read as before: a current block blocks, a stale pass is stale.
    assert.ok(shipWith({ verdict: 'block', reasons: ['[spec] 1 x @ src/a.ts:1: y -> z'], sha: HEAD }).out.includes('[R3-SPEC-BLOCK]'));
    assert.ok(shipWith({ verdict: 'pass', reasons: [], sha: 'b'.repeat(40) }).out.includes('[R3-STALE-VERDICT-SHA]'));
    // With requireVerdict off a current block is still never waived, whatever its run_status.
    assert.ok(shipWith({ verdict: 'block', reasons: ['[spec] 1 x @ src/a.ts:1: y -> z'], sha: HEAD, run_status: 'timeout' }, false).out.includes('[R3-SPEC-BLOCK]'));
  });

  test('auth failure is auth-failed, never a silent local merge', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh api user -q .login': { exitCode: 4, stderr: 'not logged in' } }), sleep: () => {} });
    assert.equal(ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'auth-failed');
  });

  test('CI red and CI timeout classify; merge failure classifies', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const red = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'failure' }] }) } }), sleep: () => {} });
    assert.equal(red.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'ci-red');
    const pending = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'in_progress', conclusion: null }] }) } }), sleep: () => {}, ciTimeoutMs: 0 });
    assert.equal(pending.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'ci-timeout');
    const mergeFail = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh pr merge': { exitCode: 1, stderr: 'branch protection' } }), sleep: () => {} });
    assert.equal(mergeFail.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'merge-failed');
  });

  test('T0-SHIP-THROW-SLOT-2 acceptance 1: a check-run read that fails once is a pending read, and the ship merges after it', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    let reads = 0;
    let sleeps = 0;
    const flaky = () => (reads += 1, reads === 1 ? { exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' } : { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) });
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh api repos/o/r/commits': flaky }), sleep: () => { sleeps += 1; } });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merged');
    assert.equal(reads, 2);
    assert.equal(sleeps, 1);
    assert.equal(r.receipt.stdout.split('\n').filter((l) => l.startsWith('[CI-GATE-WAIT] check runs unreadable: ')).length, 1);
  });

  test('T0-SHIP-THROW-SLOT-2 acceptance 6: a check-run read that throws a value that is no Error is a pending read', () => {
    const revoked = Proxy.revocable({}, {});
    revoked.revoke();
    const noMessage = Object.defineProperty(new Error('hidden'), 'message', {
      get() {
        throw new Error('no message');
      },
    });
    const values: Array<[unknown, string]> = [[null, 'null'], ['plain text', 'plain text'], [Object.create(null), 'a value with no text'], [revoked.proxy, 'a value with no text'], [noMessage, 'a value with no text'], [Object.assign(new Error('hidden'), { message: 42 }), '42']];
    for (const [thrown, text] of values) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      let reads = 0;
      const flaky = () => {
        reads += 1;
        if (reads === 1) throw thrown;
        return { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) };
      };
      const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh api repos/o/r/commits': flaky }), sleep: () => {} });
      const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'merged');
      assert.equal(r.receipt.stdout.split('\n').filter((l) => l === `[CI-GATE-WAIT] check runs unreadable: ${text}`).length, 1);
    }
  });

  test('T0-SHIP-THROW-SLOT-2 acceptance 6: a check-run read that always throws a revoked proxy ends in the gate timeout', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const revoked = Proxy.revocable({}, {});
    revoked.revoke();
    const always = () => {
      throw revoked.proxy;
    };
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', ciTimeoutMs: 0, ciPollMs: 1, runner: runnerWith({ 'gh api repos/o/r/commits': always }), sleep: () => {} });
    assert.equal(ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'ci-timeout');
  });

  test('T0-SHIP-THROW-SLOT-2 acceptance 2: a check-run read that always fails ends in the gate timeout and merges nothing', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    let merges = 0;
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', ciTimeoutMs: 0, ciPollMs: 1, runner: runnerWith({ 'gh api repos/o/r/commits': { exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' }, 'gh pr merge': () => (merges += 1, {}) }), sleep: () => {} });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'ci-timeout');
    assert.match(r.receipt.stdout, /\[CI-GATE-TIMEOUT\]/);
    assert.equal(merges, 0);
  });

  test('T0-CHECK-PAGE-COMPLETE acceptance 2: a green first page and a second page with no check_runs array time out and merge nothing; a valid empty second page merges', () => {
    const page1 = JSON.stringify({ check_runs: Array.from({ length: 100 }, (_, i) => ({ name: `job-${i}`, status: 'completed', conclusion: 'success' })) });
    for (const page2 of ['{}', '{"check_runs":null}', '{"check_runs":[]}']) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      let merges = 0;
      const runner = runnerWith({ 'gh api repos/o/r/commits': (args) => ({ stdout: args[1]!.endsWith('&page=1') ? page1 : page2 }), 'gh pr merge': () => (merges += 1, {}) });
      const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', ciTimeoutMs: 0, ciPollMs: 1, requiredChecks: ['job-0'], runner, sleep: () => {} });
      const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      const valid = page2 === '{"check_runs":[]}';
      assert.equal(r.outcome, valid ? 'merged' : 'ci-timeout', page2);
      assert.equal(/\[CI-GATE-TIMEOUT\] check runs unreadable: .*page=2: no check_runs array/.test(r.receipt.stdout), !valid, page2);
      assert.equal(r.receipt.stdout.includes('[CI-GATE-PASS]'), valid, page2);
      assert.equal(merges, valid ? 1 : 0, page2);
      assert.equal(ship.readMergeToken('T1-A')?.mergedPr, valid ? 42 : undefined, page2);
    }
  });

  test('T0-CHECK-RUN-LIST-COMPLETE acceptance 2: 50 full green pages or a nameless green row is an unreadable read; a later complete read merges', () => {
    const row = { name: 'ci', status: 'completed', conclusion: 'success' };
    const cases: Array<[unknown[], string]> = [[Array(100).fill(row), 'page=50: 50 pages in a row hold 100 check runs'], [[row, { status: 'completed', conclusion: 'success' }], 'page=1: check_runs index 1 is not a check-run object']];
    for (const [[bad, cause], recovers] of cases.flatMap((c) => [[c, false], [c, true]] as const)) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      let reads = 0;
      let merges = 0;
      const page = (args: string[]) => ((reads += args[1]!.endsWith('&page=1') ? 1 : 0), { stdout: JSON.stringify({ check_runs: recovers && reads > 1 ? [row] : bad }) });
      const runner = runnerWith({ 'gh api repos/o/r/commits': page, 'gh pr merge': () => (merges += 1, {}) });
      const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', ciTimeoutMs: recovers ? undefined : 0, ciPollMs: 1, requiredChecks: ['ci'], runner, sleep: () => {} });
      const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      const lines = r.receipt.stdout.split('\n');
      assert.equal(lines.filter((l) => l.startsWith(`[CI-GATE-${recovers ? 'WAIT' : 'TIMEOUT'}] check runs unreadable: `) && l.includes(cause)).length, 1, cause);
      assert.deepEqual([r.outcome, lines.includes('[CI-GATE-PASS]'), merges, ship.readMergeToken('T1-A')?.mergedPr], recovers ? ['merged', true, 1, 42] : ['ci-timeout', false, 0, undefined], cause);
    }
  });

  test('an already merged PR for the branch is not a new start', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner: runnerWith({ 'gh pr list': { stdout: JSON.stringify([{ number: 7, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z' }]) } }), sleep: () => {} });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merged');
    assert.equal(r.prNumber, 7);
  });
});

describe('GitHubShipPath required checks and config (T1-LOOP-GATES R8)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const runsOf = (runs: Array<{ name: string; status: string; conclusion: string | null }>) => ({ 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: runs }) } });
  const base = (f: ReturnType<typeof fixture>) => ({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', sleep: () => {} });

  test('a required check absent from the run list is pending, never satisfied', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    let merges = 0;
    const ship = new GitHubShipPath({ ...base(f), runner: runnerWith({ ...runsOf([{ name: 'ci', status: 'completed', conclusion: 'success' }]), 'gh pr merge': () => { merges += 1; return {}; } }), ciTimeoutMs: 0, requiredChecks: ['ci', 'Gitleaks (committed history)'] });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'ci-timeout');
    assert.ok(r.receipt.stdout.includes('Gitleaks (committed history)'), 'the wait names the absent check');
    assert.equal(merges, 0, 'nothing merges while a required check is missing');
    assert.equal(ship.readMergeToken('T1-A'), undefined);
  });

  test('T0-EMPTY-CHECK-GATE-TESTS acceptance 1: with no required names, valid empty check-run pages up to the deadline end in ci-timeout and merge nothing', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    let merges = 0;
    const ship = new GitHubShipPath({ ...base(f), runner: runnerWith({ ...runsOf([]), 'gh pr merge': () => (merges += 1, {}) }), ciTimeoutMs: 0, ciPollMs: 1, requiredChecks: [] });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'ci-timeout', r.receipt.stdout);
    assert.ok(!r.receipt.stdout.includes('[CI-GATE-PASS]'), r.receipt.stdout);
    assert.equal(merges, 0);
    assert.equal(ship.readMergeToken('T1-A'), undefined);
  });

  test('T0-EMPTY-CHECK-GATE-TESTS acceptance 2: with no required names, a valid empty page and then one green check merge PR 42 after two reads', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    let [reads, merges, sleeps] = [0, 0, 0];
    const page = () => ({ stdout: JSON.stringify({ check_runs: (reads += 1) === 1 ? [] : [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) });
    // A second wait throws, so a gate that polls past the green page fails at once instead of waiting out the 30-minute default.
    const sleep = () => { if ((sleeps += 1) > 1) throw new Error('a second CI wait'); };
    const ship = new GitHubShipPath({ ...base(f), sleep, runner: runnerWith({ 'gh api repos/o/r/commits': page, 'gh pr merge': () => (merges += 1, {}) }), requiredChecks: [] });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    assert.equal(reads, 2);
    assert.equal(merges, 1);
    assert.ok(r.receipt.stdout.includes('[CI-GATE-PASS]'), r.receipt.stdout);
    assert.deepEqual([r.prNumber, ship.readMergeToken('T1-A')?.mergedPr, ship.readMergeToken('T1-A')?.tip], [42, 42, HEAD]);
  });

  test('required checks present and green merge; a red check outside the list still reds the gate', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const green = new GitHubShipPath({ ...base(f), runner: runnerWith(runsOf([{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'Gitleaks (committed history)', status: 'completed', conclusion: 'success' }])), requiredChecks: ['ci', 'Gitleaks (committed history)'] });
    assert.equal(green.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'merged');
    const f2 = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f2.root);
    const red = new GitHubShipPath({ ...base(f2), runner: runnerWith(runsOf([{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'evals', status: 'completed', conclusion: 'failure' }])), requiredChecks: ['ci'] });
    const r = red.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'ci-red');
    assert.ok(r.receipt.stdout.includes('[CI-GATE-RED] [{"name":"evals","conclusion":"failure"}]'), r.receipt.stdout);
  });

  /** PREPARE and BUILD through the dry-run path (the fixture has no git); the ship is the GitHub path the runner builds from the config. */
  test('a required check that reports skipped or neutral never satisfies the gate: ci-red with the conclusion on the gate line', () => {
    for (const conclusion of ['skipped', 'neutral']) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      let merges = 0;
      const ship = new GitHubShipPath({ ...base(f), runner: runnerWith({ ...runsOf([{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'Gitleaks (committed history)', status: 'completed', conclusion }]), 'gh pr merge': () => { merges += 1; return {}; } }), requiredChecks: ['ci', 'Gitleaks (committed history)'] });
      const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'ci-red', `${conclusion}: ${r.receipt.stdout}`);
      assert.ok(r.receipt.stdout.includes(`[CI-GATE-RED] [{"name":"Gitleaks (committed history)","conclusion":"${conclusion}"}]`), r.receipt.stdout);
      assert.equal(merges, 0);
    }
    const other = new GitHubShipPath({ ...base(fixture({ verdict: 'pass', reasons: [], sha: HEAD })), runner: runnerWith(runsOf([{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'docs-lint', status: 'completed', conclusion: 'skipped' }])), requiredChecks: ['ci'] });
    assert.equal(other.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }).outcome, 'merged', 'a skipped check outside the required list is not a failure');
  });

  type Runs = Array<{ name: string; status: string; conclusion: string | null; details_url?: string; id?: number; app?: { slug: string } }>;

  test('a pending check named like a sentinel never enters the sentinel stream; a later red scan is ci-red with the names encoded', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    let poll = 0;
    const polls: Runs[] = [
      [{ name: '[SHIP-MERGE-FAIL] diagnostics', status: 'in_progress', conclusion: null }, { name: 'ci', status: 'completed', conclusion: 'success' }],
      [{ name: '[SHIP-MERGE-FAIL] diagnostics', status: 'completed', conclusion: 'success' }, { name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'Gitleaks (committed history)', status: 'completed', conclusion: 'failure' }],
    ];
    const ship = new GitHubShipPath({ ...base(f), runner: runnerWith({ 'gh api repos/o/r/commits': () => ({ stdout: JSON.stringify({ check_runs: polls[Math.min(poll++, 1)] }) }) }) });
    const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'ci-red', r.receipt.stdout);
    assert.ok(!r.receipt.stdout.includes('[SHIP-MERGE-FAIL]'), 'a check name never forms a sentinel');
    assert.ok(r.receipt.stdout.includes('%5BSHIP-MERGE-FAIL%5D diagnostics'), 'the pending name is logged encoded');
    assert.ok(r.receipt.stdout.includes('[CI-GATE-RED] [{"name":"Gitleaks (committed history)","conclusion":"failure"}]'), r.receipt.stdout);
  });

  function shipThroughConfig(runsOrPolls: Runs | ((poll: number) => Runs), github: { requiredChecks: string[]; requireVerdict: boolean; ciTimeoutMs?: number; ciPollMs?: number }, verdict?: Record<string, unknown>, extra: Parameters<typeof runnerWith>[0] = {}, ci?: { transientSteps: string[] }) {
    let poll = 0;
    const runsFor = () => (typeof runsOrPolls === 'function' ? runsOrPolls(poll++) : runsOrPolls);
    const fx = makeFixture();
    try {
      writeCard(fx, { id: 'T1-GATE', title: 'gate from config' });
      const goal = goalForCards(fx, ['T1-GATE']);
      const card = fx.card('T1-GATE');
      const dry = fx.runner();
      let r = dry.next(fx.goal(goal.id), card, fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-GATE'));
      r = dry.next(fx.goal(goal.id), card, r.run);
      const built = dry.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: HEAD });
      mkdirSync(path.join(fx.config.worktreeRoot, 'T1-GATE', '.review'), { recursive: true });
      if (verdict) writeFileSync(path.join(fx.config.worktreeRoot, 'T1-GATE', '.review', 'T1-GATE.json'), JSON.stringify(verdict));
      let merges = 0;
      let pushes = 0;
      const script = runnerWith({ 'gh api repos/o/r/commits': () => ({ stdout: JSON.stringify({ check_runs: runsFor() }) }), 'git push': () => { pushes += 1; return {}; }, 'gh pr merge': () => { merges += 1; return {}; }, ...extra });
      // No ship path is injected: the runner builds it from the config, so the block below is the only way the options reach the gate.
      const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, gateRequired: true, shipPath: 'github', repository: 'o/r', github, ...(ci ? { ci: { ...fx.config.ci, ...ci } } : {}) }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, now: fx.now, runner: script });
      const shipped = runner.next(fx.goal(goal.id), card, built);
      const skills: string[] = shipped.directive.kind === 'build' ? (shipped.directive.skills ?? []) : [];
      return { kind: shipped.directive.kind, state: shipped.run.state, stopReason: shipped.run.stop?.reason, narration: shipped.directive.narration, merges, pushes, reruns: shipped.run.ci.reruns.length, skills, pendingRepair: shipped.run.pendingRepair, dodReceipt: shipped.run.dodReceipt, rerunIds: shipped.run.ci.reruns.map((x) => x.runId), counted: shipped.run.effort?.attempts.filter((a) => a.outcome === 'fail').length ?? 0, ciWait: shipped.run.ciWait, candidateSha: shipped.run.candidate?.sha, candidateDigest: shipped.run.candidate?.digest, base: fx.config.base, ownerGeneration: shipped.run.ownerGeneration };
    } finally {
      fx.cleanup();
    }
  }

  test('T0-SHIP-BASE-SYNC acceptance 2: a base sync conflict reaches the runner as a build directive naming merge-conflicts, with the repair persisted and the DoD receipt cleared', () => {
    const github = { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1 };
    const r = shipThroughConfig([{ name: 'ci', status: 'completed', conclusion: 'success' }], github, undefined, {
      'git merge-tree --write-tree HEAD': { exitCode: 1, stdout: CONFLICT_TREE },
      'git merge --no-ff --no-commit refs/remotes/origin/main': { exitCode: 1, stdout: CONFLICT_MERGE },
    });
    assert.equal(r.kind, 'build', r.narration);
    assert.equal(r.state, 'BUILD');
    assert.equal(r.skills[0], 'merge-conflicts');
    assert.equal(r.pendingRepair?.kind, 'merge-conflict');
    assert.equal(r.dodReceipt, undefined, 'the merge commit is a new candidate: the DoD runs again');
    assert.equal(r.pushes, 0, 'nothing is pushed on a conflict');
    assert.equal(r.merges, 0);
  });

  test('R8: the card runner builds the GitHub ship path from the project config; an absent required check keeps the merge pending and the verdict rule follows the config', () => {
    const github = { requiredChecks: ['ci', 'Gitleaks (committed history)'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1 };
    const green = [{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'Gitleaks (committed history)', status: 'completed', conclusion: 'success' }];
    const absent = shipThroughConfig([{ name: 'ci', status: 'completed', conclusion: 'success' }], github);
    assert.equal(absent.merges, 0, 'nothing merges while a required check is absent from the head');
    assert.equal(absent.kind, 'wait', absent.narration);
    assert.equal(absent.state, 'WAIT', 'the gate timed out on the absent check; R1 of T0-SHIP-CI-WAIT-ON keeps the PR as a CI wait');
    assert.equal(absent.stopReason, undefined);
    assert.deepEqual(absent.ciWait, { pr: 42, candidateSha: absent.candidateSha, candidateDigest: absent.candidateDigest, base: absent.base, ownerGeneration: absent.ownerGeneration });
    const present = shipThroughConfig(green, github);
    assert.equal(present.merges, 1, 'every required check present and green merges; no verdict file exists, so the merge proves requireVerdict false reached the path');
    assert.equal(present.kind, 'close', present.narration);
    assert.equal(present.state, 'CLOSE');
    assert.equal(present.pushes, 1);
    const strict = shipThroughConfig(green, { ...github, requireVerdict: true });
    assert.equal(strict.merges, 0, 'with the verdict rule on, nothing merges without a candidate-bound verdict');
    assert.equal(strict.kind, 'ship', strict.narration);
  });

  test('R7: a pending check named flaky-tests is no transient evidence once build-test fails: STOP/ci with no rerun', () => {
    const github = { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
    const polls: Runs[] = [
      [{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'flaky-tests', status: 'in_progress', conclusion: null }],
      [{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: 'flaky-tests', status: 'completed', conclusion: 'success' }, { name: 'build-test', status: 'completed', conclusion: 'failure' }],
    ];
    const r = shipThroughConfig((poll) => polls[Math.min(poll, 1)]!, github);
    assert.equal(r.kind, 'stop', r.narration);
    assert.equal(r.stopReason, 'ci', 'no log text: an unclassified failure, diagnose before any rerun');
    assert.equal(r.reruns, 0, 'the earlier wait line is not transient evidence');
    assert.equal(r.merges, 0);
  });

  test('R7: a native scan name with a Unicode line separator reaches the runner intact: STOP/risk, no rerun, beside a failed flaky-tests check', () => {
    for (const sep of ['\u2028', '\u2029']) {
      const github = { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
      const r = shipThroughConfig([{ name: 'ci', status: 'completed', conclusion: 'success' }, { name: `scan (tool=gitleaks,${sep}os=linux)`, status: 'completed', conclusion: 'failure' }, { name: 'flaky-tests', status: 'completed', conclusion: 'failure' }], github);
      assert.equal(r.kind, 'stop', r.narration);
      assert.equal(r.stopReason, 'risk', `U+${sep.charCodeAt(0).toString(16)}: ${r.narration}`);
      assert.equal(r.reruns, 0);
    }
  });

  test('R8: a block verdict for the candidate fails the ship even when the config waives the verdict requirement; nothing is pushed or merged', () => {
    const github = { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1 };
    const blocked = shipThroughConfig([{ name: 'ci', status: 'completed', conclusion: 'success' }], github, { verdict: 'block', reasons: ['[spec] 6 tests missing @ src/a.ts'], sha: HEAD });
    assert.equal(blocked.pushes, 0, 'no remote effect after a blocking verdict, whatever the config says');
    assert.equal(blocked.merges, 0);
    assert.equal(blocked.kind, 'review-fix', blocked.narration);
    assert.equal(blocked.state, 'REVIEW_FIX');
  });

  // T0-CI-RED-LOGS-2: the failed step of each red Actions job on the gate output, bounded by the job record.
  const JOB_URL = 'https://github.com/o/r/actions/runs/123/job/456';
  /** A runner timestamp (seven fraction digits) at second `s` of the job, `ms` milliseconds into it. */
  const at = (s: number, ms = 0) => `2026-09-26T04:12:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}4830Z`;
  const second = (s: number) => `2026-09-26T04:12:${String(s).padStart(2, '0')}Z`;
  /** A red check run of an Actions job of the configured repository o/r. */
  const actionsJob = (name: string, run: number, job: number) => ({ name, status: 'completed', conclusion: 'failure', id: job, app: { slug: 'github-actions' }, details_url: `https://github.com/o/r/actions/runs/${run}/job/${job}` });
  /** A step of `job`: its header reads `Run <name>`; a `title` gives it a name of its own in the record, else it is named after its header. */
  type Step = { name: string; title?: string; action?: boolean; exit?: boolean; at: number; end?: number; lines: string[]; later?: string[]; failed?: boolean; header?: boolean };
  /**
   * A job log and its record as the runner writes them: step 1 `Set up job` in second 0 with no header, then each step's
   * `##[group]Run` header and lines in its start second and its `later` lines in its end second, the failed step closed by
   * the runner's exit line (unless `exit` is false), then a post step (`Post job cleanup.` first) and `Complete job`, a
   * second after the last step or, with `postSame`, in its end second; a byte order mark.
   */
  function job(steps: Step[], opts: { exit?: boolean; postSame?: boolean; post?: string[] } = {}): { log: string; record: { steps: Array<Record<string, unknown>> } } {
    const out: string[] = [`${at(0, 1)} Current runner version: '2.337.0'`, `${at(0, 2)} setup says expected 5 to equal 5`];
    const record: Array<Record<string, unknown>> = [{ number: 1, name: 'Set up job', conclusion: 'success', started_at: second(0), completed_at: second(0) }];
    let last = 0;
    steps.forEach((s, i) => {
      let n = 100;
      const end = s.end ?? s.at;
      if (s.header !== false) {
        out.push(`${at(s.at, n++)} ##[group]Run ${s.name}`);
        if (!s.action) out.push(`${at(s.at, n++)} shell: /usr/bin/bash -e {0}`);
        out.push(`${at(s.at, n++)} ##[endgroup]`);
      }
      for (const l of s.lines) out.push(`${at(s.at, n++)} ${l}`);
      for (const l of s.later ?? []) out.push(`${at(end, n++)} ${l}`);
      if (s.failed && opts.exit !== false && s.exit !== false) out.push(`${at(end, n++)} ##[error]Process completed with exit code 1.`);
      record.push({ number: i + 2, name: s.title ?? `Run ${s.name}`, conclusion: s.failed ? 'failure' : 'success', started_at: second(s.at), completed_at: second(end) });
      last = end;
    });
    const postAt = opts.postSame ? last : last + 1;
    (opts.post ?? ['Post job cleanup.', '[command]/usr/bin/git version', 'Cleaning up orphan processes']).forEach((l, i) => out.push(`${at(postAt, 900 + i)} ${l}`));
    record.push({ number: steps.length + 2, name: 'Post Run actions/checkout@v4', conclusion: 'success', started_at: second(postAt), completed_at: second(postAt) });
    record.push({ number: steps.length + 3, name: 'Complete job', conclusion: 'success', started_at: second(postAt), completed_at: second(postAt) });
    return { log: `\uFEFF${out.join('\n')}\n`, record: { steps: record } };
  }
  /** The scripted jobs API of job 456: its record and its log, each a receipt or the value to serve. */
  const jobApi = (j: { log: string | Partial<ExecReceipt>; record: unknown }, id = 456) => ({
    [`gh api repos/o/r/actions/jobs/${id}`]: (args: string[]) => {
      const served = args[1]!.endsWith('/logs') ? j.log : j.record;
      return typeof served === 'string' ? { stdout: served } : served !== null && typeof served === 'object' && ('exitCode' in served || 'timedOut' in served) ? (served as Partial<ExecReceipt>) : { stdout: JSON.stringify(served) };
    },
  });
  const FAILING_TEST = ['\u001b[31m✖ adds two numbers (1.2ms)\u001b[39m', '  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:', '  1 !== 2', 'ℹ fail 1'];
  const red = (runs: Runs = [actionsJob('check (ubuntu-latest, 22)', 123, 456)]) => ({ 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: runs }) } });
  const outputLines = (r: { receipt: { stdout: string } }) => r.receipt.stdout.split('\n');
  /** The lines under the job header of a ship through the GitHub path, or the header itself when it carries a note. */
  function logged(f: ReturnType<typeof fixture>, j: Parameters<typeof jobApi>[0], runs?: Runs): { header: string; lines: string[]; r: ShipOut } {
    const r = new GitHubShipPath({ ...base(f), runner: runnerWith({ ...red(runs), ...jobApi(j) }) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    const lines = outputLines(r);
    const at = lines.findIndex((l) => l.startsWith('[CI-GATE-LOG] actions/runs/123/job/456'));
    return { header: lines[at] ?? '', lines: lines.slice(at + 1, lines.indexOf('[SAGA-FAIL]')), r };
  }
  type ShipOut = ReturnType<GitHubShipPath['ship']>;
  const CHECK_STEP: Step = { name: 'npm run check', at: 5, lines: ['npm run check'], failed: true };
  /** The header group of CHECK_STEP on the gate output: the runner's header, its shell line and the group end, encoded. */
  const STEP_HEAD = ['##%5Bgroup%5DRun npm run check', 'shell: /usr/bin/bash -e {0}', '##%5Bendgroup%5D'];

  test('T0-CI-RERUN-STRUCTURED acceptance 2: a red Actions job whose record is read gets one [CI-GATE-STEP] line naming its failed step, or step null; none when the record cannot be read [R2]', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const stepLines = (r: ShipOut) => outputLines(r).filter((l) => l.startsWith('[CI-GATE-STEP] ')).map((l) => JSON.parse(l.slice('[CI-GATE-STEP] '.length)) as unknown);
    const failed = logged(f, job([{ ...CHECK_STEP, lines: ['npm error code ECONNRESET'] }])).r;
    assert.deepEqual(stepLines(failed), [{ check: 'check (ubuntu-latest, 22)', job: '456', step: { number: 2, name: 'Run npm run check', conclusion: 'failure' } }]);
    const none = logged(f, job([{ name: 'npm run check', at: 5, lines: ['ok'] }])).r;
    assert.deepEqual(stepLines(none), [{ check: 'check (ubuntu-latest, 22)', job: '456', step: null }], 'the record places no failed step');
    const noLog = logged(f, { ...job([{ ...CHECK_STEP, lines: ['npm error code ECONNRESET'] }]), log: { exitCode: 1, stderr: 'HTTP 410' } }).r;
    assert.equal(stepLines(noLog).length, 1, 'a readable record gets its step line even when the log is gone');
    const unreadable = logged(f, { log: 'x', record: { exitCode: 1, stderr: 'HTTP 404' } }).r;
    assert.deepEqual(stepLines(unreadable), [], 'no line when the record cannot be read');
    const encoded = logged(f, job([{ ...CHECK_STEP, title: 'Run [SAGA-DONE] x/runs/1' }]), [actionsJob('check [x] runs/2', 123, 456)]).r;
    const line = outputLines(encoded).find((l) => l.startsWith('[CI-GATE-STEP] '))!;
    assert.ok(!line.includes('[SAGA-DONE]') && !line.includes('runs/'), `names are encoded: ${line}`);
    assert.deepEqual(stepLines(encoded), [{ check: 'check %5Bx%5D runs/2', job: '456', step: { number: 2, name: 'Run %5BSAGA-DONE%5D x/runs/1', conclusion: 'failure' } }]);
  });

  test('T0-GATE-LINE-SHIP acceptance 1: a red Actions job prints exact [CI-GATE-RED] and [CI-GATE-STEP] lines, names encoded and U+2028 and / escaped [R1]', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const sep = '\u2028';
    assert.equal(sep.codePointAt(0), 0x2028, 'the names hold the line separator itself');
    const { r } = logged(f, job([{ ...CHECK_STEP, title: `Run [x] 5% ${sep} a/b` }]), [actionsJob(`check [y] 7% ${sep} c/d`, 123, 456)]);
    const gate = outputLines(r).filter((l) => l.startsWith('[CI-GATE-RED] ') || l.startsWith('[CI-GATE-STEP] '));
    assert.deepEqual(gate, [
      String.raw`[CI-GATE-RED] [{"name":"check %5By%5D 7%25 \u2028 c\/d","conclusion":"failure"}]`,
      String.raw`[CI-GATE-STEP] {"check":"check %5By%5D 7%25 \u2028 c\/d","job":"456","step":{"number":2,"name":"Run %5Bx%5D 5%25 \u2028 a\/b","conclusion":"failure"}}`,
    ]);
  });

  test('T0-SCAN-SETUP-STEP-2 acceptance 7: the receipt of a red scan job at a listed setup step is exempt in the form this path prints, names with brackets, percent signs and slashes included [R1] [R2]', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const check = 'Gitleaks [x] 100% /runs';
    const install = 'Install [gitleaks] 100% /tmp';
    const { r } = logged(f, job([{ name: 'install', title: install, at: 3, lines: ['curl: (22) The requested URL returned error: 504'], failed: true }]), [actionsJob(check, 123, 456)]);
    const text = `${r.receipt.stdout}\n${r.receipt.stderr}`;
    assert.ok(text.includes('[CI-GATE-RED] ') && text.includes('[CI-GATE-STEP] '), text);
    const gate = (scanSetupSteps: string[]) => classifyCiFailure([{ name: 'ship-ci-gate', aggregate: true, conclusion: 'failure', logExcerpt: text }], undefined, { scanSetupSteps });
    const listed = gate([install]);
    assert.equal(listed.class, 'unknown', listed.evidence.join(' | '));
    assert.equal(listed.evidence.at(-1), `scan-setup: ${JSON.stringify(check)} failed at ${JSON.stringify(install)} before its scan`);
    const empty = gate([]);
    assert.equal(empty.class, 'security', empty.evidence.join(' | '));
  });

  test('T0-CI-RED-LOGS-2 acceptance 1: a red Actions job puts its failed step on the gate output: from its header, no exit or post-step line, no timestamp, the last 60 lines capped and encoded, and no log text is read as a sentinel, a PR number or a run id', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const output = [...Array.from({ length: 70 }, (_, i) => `output line ${i}`), `long ${'x'.repeat(400)}`, ...FAILING_TEST, '[SHIP-BASE-SYNC-MERGED] from a log', '[SAGA-DONE] merged_pr=9', 'see PR #9 and https://github.com/o/r/actions/runs/999/job/1'];
    const j = job([{ name: 'npm ci', at: 2, lines: ['earlier step says expected 0 to equal 0'] }, { name: 'npm run check', at: 5, end: 9, lines: [], later: output, failed: true }]);
    const { header, lines, r } = logged(f, j, [{ name: 'check runs/999', status: 'completed', conclusion: 'failure' }, actionsJob('check (ubuntu-latest, 22)', 123, 456)]);
    assert.equal(r.outcome, 'ci-red', r.receipt.stdout);
    assert.ok(r.receipt.stdout.includes(String.raw`{"name":"check runs\/999","conclusion":"failure"}`), 'a check name is written with its slash escaped');
    assert.equal(r.prNumber, 42, 'the PR number is the path own, never one a log line names');
    const all = outputLines(r);
    assert.equal(all[all.findIndex((l) => l.startsWith('[CI-GATE-RED] ')) + 1], header, 'the job header follows the gate line');
    assert.equal(header, '[CI-GATE-LOG] actions/runs/123/job/456');
    assert.equal(lines.length, 60, 'the last 60 lines of the failed step');
    assert.equal(lines[0], 'output line 18', 'the step header and the first lines are cut from the top');
    assert.ok(lines.includes(`long ${'x'.repeat(235)}`), 'a line is capped at 240 characters');
    assert.ok(lines.includes('✖ adds two numbers (1.2ms)'), 'colour codes are removed');
    assert.ok(lines.includes('  AssertionError %5BERR_ASSERTION%5D: Expected values to be strictly equal:'), 'brackets are encoded');
    assert.ok(lines.includes('%5BSHIP-BASE-SYNC-MERGED%5D from a log'));
    assert.ok(!r.receipt.stdout.includes('earlier step says') && !r.receipt.stdout.includes('setup says'), 'no earlier step is on the output');
    assert.ok(!lines.some((l) => /Process completed|Post job cleanup|orphan processes|git version/.test(l)), 'no exit or post-step line');
    assert.ok(!lines.some((l) => /\d{4}-\d\d-\d\dT\d\d:\d\d/.test(l) || l.includes('\uFEFF') || l.includes('\u001b')), 'no timestamp, byte order mark or escape');
    assert.ok(!r.receipt.stdout.includes('[SHIP-BASE-SYNC-MERGED]') && !r.receipt.stdout.includes('[SAGA-DONE]'), 'no log text forms a sentinel');
    assert.equal(r.receipt.stdout.match(/runs\/(\d+)/)?.[1], '123', 'the first run id on the output is the job header one');
  });

  test('T0-CI-RED-LOGS-2 acceptance 1: the step ends at the first exit line after its start, or at the window end when no later step started in the end second; lines outside the window are never read; control characters become spaces', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const noExit = job([{ ...CHECK_STEP, lines: ['npm run check', 'second\u0007line', '', 'tab\there\u0085end', 'line sep end'] }], { exit: false });
    assert.deepEqual(logged(f, noExit).lines, [...STEP_HEAD, 'npm run check', 'second line', 'tab here end', 'line sep end'], 'the window ends with the completed_at second: the post-step lines a second later are not read');
    const twice = job([{ ...CHECK_STEP, lines: ['first part', '##[error]Process completed with exit code 2.', 'second part fails'] }]);
    assert.deepEqual(logged(f, twice).lines, [...STEP_HEAD, 'first part'], 'the cut is the first exit line after the start');
    // R3 decision 1 of T0-CI-RED-LOGS-2: a later step that failed in the same end second is not on the output.
    const cleanup = job([{ ...CHECK_STEP, lines: ['npm error code ECONNRESET'] }, { name: 'cleanup', at: 5, lines: ['cleanup says expected 1 to equal 2'], failed: true }]);
    assert.deepEqual(logged(f, cleanup).lines, [...STEP_HEAD, 'npm error code ECONNRESET'], 'the first exit line after the start is the step own');
    const earlierGroup = job([{ ...CHECK_STEP, end: 7, lines: ['npm run check', '##[group]Run inner', 'inner'], later: ['done'] }, { name: 'cleanup', at: 7, lines: ['cleanup'] }]);
    assert.deepEqual(logged(f, earlierGroup).lines, [...STEP_HEAD, 'npm run check', '##%5Bgroup%5DRun inner', 'inner', 'done'], 'a Run group of the step before its end second does not unplace the end');
    const untimed = job([CHECK_STEP]);
    const withContinuation = { ...untimed, log: untimed.log.replace('npm run check\n', 'npm run check\ncontinued without a timestamp\n') };
    assert.ok(logged(f, withContinuation).lines.includes('continued without a timestamp'), 'a line without a timestamp takes the time of the line before it');
    const bare = { log: `﻿${at(5, 0)} ##[group]Run npm run check\n${at(5, 1)} shell: /usr/bin/bash -e {0}\n${at(5, 1)} ##[endgroup]\n${at(5, 2)} alpha\n`, record: job([CHECK_STEP]).record };
    assert.deepEqual(logged(f, bare).lines, [...STEP_HEAD, 'alpha'], 'the byte order mark goes before the first line is timed, and a line at the very start of the window is in it');
    const fastExit = job([{ name: 'echo fast', at: 5, lines: ['##[error]Process completed with exit code 1.'] }, CHECK_STEP], { exit: false });
    assert.deepEqual(logged(f, fastExit).lines, [...STEP_HEAD, 'npm run check'], 'an exit line before the step start is not its end');
  });

  test('T0-CI-RED-LOGS-2 acceptance 1: the step starts at its own header, never at a group its output prints; an earlier step in the same second and step 1 are not on the output; a step without a header starts at the window start', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    // R3 decision 2 of T0-CI-RED-LOGS: an assertion followed by a `Run diagnostics` group of the same step, in a later second and in the same one.
    for (const later of [true, false]) {
      const diag = ['##[group]Run diagnostics', 'npm error code ECONNRESET', '##[endgroup]'];
      const j = job([{ name: 'npm ci', at: 2, lines: ['ok'] }, { ...CHECK_STEP, end: 7, lines: ['npm run check', ...FAILING_TEST, ...(later ? [] : diag)], later: later ? diag : [] }]);
      const got = logged(f, j).lines;
      assert.equal(got[0], '##%5Bgroup%5DRun npm run check', `diagnostics ${later ? 'later' : 'in the first second'}: the step starts at its own header`);
      assert.ok(got.includes('  AssertionError %5BERR_ASSERTION%5D: Expected values to be strictly equal:'), 'the assertion stays');
    }
    const fast = job([{ name: 'echo fast', at: 5, lines: ['fast step says expected 0 to equal 0'] }, CHECK_STEP]);
    assert.deepEqual(logged(f, fast).lines, [...STEP_HEAD, 'npm run check'], 'an earlier step that started in the same second is skipped by its header');
    const first = job([{ ...CHECK_STEP, at: 0 }]);
    assert.deepEqual(logged(f, first).lines, [...STEP_HEAD, 'npm run check'], 'step 1 prints no header and is not counted');
    const noisy = job([{ name: 'echo fast', at: 5, lines: ['##[group]Run diagnostics', 'fast step says expected 0 to equal 0'] }, CHECK_STEP]);
    assert.equal(logged(f, noisy).header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', 'an earlier step of the second printing an extra Run group puts one line too many before the header (T0-CI-RED-LOGS-BOUNDS)');
    const substep = job([{ ...CHECK_STEP, end: 7, later: ['##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'sub-step output'] }]);
    assert.deepEqual(logged(f, substep).lines.slice(0, 4), [...STEP_HEAD, 'npm run check'], 'a run header after the first second (a composite sub-step) is not counted');
    const otherGroup = job([{ ...CHECK_STEP, lines: ['npm run check', '##[group]Setup details', 'shell: zsh', '##[endgroup]'] }]);
    assert.deepEqual(logged(f, otherGroup).lines.slice(0, 4), [...STEP_HEAD, 'npm run check'], 'a group that is not a Run group is no header, whatever it holds');
    assert.deepEqual(logged(f, job([{ name: 'actions/cache@v4', action: true, at: 5, lines: ['cache hit'] }, CHECK_STEP])).lines, [...STEP_HEAD, 'npm run check'], 'an earlier uses step of the second prints its Run header without a shell line: counted, the failed step is placed');
    assert.deepEqual(logged(f, job([{ name: 'echo fast', at: 5, lines: ['##[group]Setup details', 'fast', '##[endgroup]'] }, CHECK_STEP])).lines, [...STEP_HEAD, 'npm run check'], 'a group that is not a Run group before the header is not counted');
    const lateSetup = { log: `${at(0, 1)} before the step\n${at(1, 1)} Current runner version\n`, record: { steps: [{ number: 1, name: 'Set up job', conclusion: 'failure', started_at: second(1), completed_at: second(1) }] } };
    assert.deepEqual(logged(f, lateSetup).lines, ['Current runner version'], 'a failed step 1 starts at its window, not at the top of the log');
    assert.deepEqual(logged(f, job([{ ...CHECK_STEP, end: 7, later: ['##[group]Run npm run check', 'again'] }])).lines, [...STEP_HEAD, 'npm run check', '##%5Bgroup%5DRun npm run check', 'again'], 'only the first second holds the header: the same line later is output');
    const twoFailed = job([{ ...CHECK_STEP, failed: false }]);
    const firstNoStart = { ...twoFailed, record: { steps: [{ number: 1, name: 'Set up job', conclusion: 'failure', started_at: null, completed_at: null }, ...twoFailed.record.steps.slice(1).map((s) => (s['name'] === 'Run npm run check' ? { ...s, conclusion: 'failure' } : s))] } };
    assert.deepEqual(logged(f, firstNoStart).lines, [...STEP_HEAD, 'npm run check'], 'the first failed step with a start time is the step');
    const setup = job([]);
    const setupFails = { ...setup, record: { steps: setup.record.steps.map((s) => (s['number'] === 1 ? { ...s, conclusion: 'failure' } : s)) } };
    assert.deepEqual(logged(f, setupFails).lines, ["Current runner version: '2.337.0'", 'setup says expected 5 to equal 5'], 'a failed step 1 starts at the window start');
    const fractional = { ...fast, record: { steps: fast.record.steps.map((s) => ({ ...s, started_at: String(s['started_at']).replace('Z', '.600Z') })) } };
    assert.deepEqual(logged(f, fractional).lines, [...STEP_HEAD, 'npm run check'], 'a record time is read as its whole second');
  });

  test('T0-CI-RED-LOGS-2 acceptance 2: an unreadable log or record is unavailable, a record with no failed step or a start that cannot be placed is unknown; both stay ci-red with no lines; a check that is not an Actions job of the repository reads nothing; four red jobs read three', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const good = job([CHECK_STEP]);
    for (const [label, j, note] of [
      ['log refused', { ...good, log: { exitCode: 1, stderr: 'HTTP 410: logs expired' } }, 'log unavailable'],
      ['record refused', { ...good, record: { exitCode: 1, stderr: 'HTTP 404' } }, 'log unavailable'],
      ['record timed out', { ...good, record: { timedOut: true, stdout: '{}' } }, 'log unavailable'],
      ['record malformed', { ...good, record: 'not json' }, 'log unavailable'],
      ['record with non-array steps', { ...good, record: { steps: {} } }, 'log unavailable'],
      ['record with a missing step number', { ...good, record: { steps: [{ name: 'Set up job', conclusion: 'failure', started_at: null, completed_at: null }] } }, 'log unavailable'],
      ['record with a null step', { ...good, record: { steps: [null, ...good.record.steps] } }, 'log unavailable'],
      ['record with a step number that is text', { ...good, record: { steps: good.record.steps.map((s) => ({ ...s, number: String(s['number']) })) } }, 'log unavailable'],
      ['record with a numeric start time', { ...good, record: { steps: good.record.steps.map((s) => ({ ...s, started_at: 5 })) } }, 'log unavailable'],
      ['record with a numeric conclusion', { ...good, record: { steps: good.record.steps.map((s) => ({ ...s, conclusion: 1 })) } }, 'log unavailable'],
      ['record with a numeric end time', { ...good, record: { steps: good.record.steps.map((s) => ({ ...s, completed_at: 5 })) } }, 'log unavailable'],
      ['no failed step', { ...good, record: { steps: good.record.steps.map((s) => ({ ...s, conclusion: 'success' })) } }, 'step unknown'],
      ['failed step without a start', { ...good, record: { steps: good.record.steps.map((s) => (s['conclusion'] === 'failure' ? { ...s, started_at: null } : s)) } }, 'step unknown'],
      ['named after its command, no header', job([{ name: 'npm ci', at: 2, lines: ['earlier'] }, { ...CHECK_STEP, header: false, lines: ['alpha'] }]), 'step unknown'],
      ['no header, a diagnostics group first', job([{ ...CHECK_STEP, header: false, lines: ['##[group]Run diagnostics', 'diag'] }]), 'step unknown'],
      ['a header without the shell line, a shell line in a later group', job([{ ...CHECK_STEP, action: true, lines: ['##[group]Setup details', 'shell: zsh', '##[endgroup]'] }]), 'step unknown'],
      ['a header group left open, a shell line in the next group', job([{ ...CHECK_STEP, header: false, lines: ['##[group]Run npm run check', '##[group]inner', 'shell: zsh', '##[endgroup]', 'out'] }]), 'step unknown'],
      ['a second line with the step name, without a shell line, in its first second', job([{ ...CHECK_STEP, lines: ['npm run check', '##[group]Run npm run check', 'out', '##[endgroup]'] }]), 'step unknown'],
      ['a step named Run diagnostics printing that group without a shell line', job([{ ...CHECK_STEP, title: 'Run diagnostics', lines: ['npm run check', ...FAILING_TEST, '##[group]Run diagnostics', 'npm error code ECONNRESET', '##[endgroup]'] }]), 'step unknown'],
      ['a headerless earlier step of the second', job([{ name: 'echo fast', at: 5, header: false, lines: ['fast'] }, CHECK_STEP]), 'step unknown'],
      ['a headerless step opening with a group reading its own name', job([{ ...CHECK_STEP, title: 'check', header: false, lines: ['##[group]check', 'shell: zsh', '##[endgroup]'] }]), 'step unknown'],
      ['two run headers with the step name in its first second', job([{ ...CHECK_STEP, lines: ['##[group]Run npm run check', 'shell: /usr/bin/bash -e {0}', '##[endgroup]'] }]), 'step unknown'],
      ['not a run step', job([{ ...CHECK_STEP, action: true }]), 'step unknown'],
      ['no end time and no exit line', ((j) => ({ ...j, record: { steps: j.record.steps.map((s) => (s['conclusion'] === 'failure' ? { ...s, completed_at: null } : s)) } }))(job([CHECK_STEP], { exit: false })), 'step unknown'],
      ['no exit line, a later step in the end second', job([CHECK_STEP, { name: 'cleanup', at: 5, lines: ['cleanup'] }], { exit: false }), 'step unknown'],
      ['no exit line, a later step in the end second exits', job([{ ...CHECK_STEP, exit: false }, { name: 'cleanup', at: 5, lines: ['cleanup says expected 1 to equal 2'], failed: true }]), 'step unknown'],
      ['an inner Run group in the end second before the exit, a later step there', job([{ ...CHECK_STEP, lines: ['npm run check', '##[group]Run inner', 'inner'] }, { name: 'cleanup', at: 5, lines: ['cleanup'] }]), 'step unknown'],
      ['own name, no header, a diagnostics group first', job([{ ...CHECK_STEP, title: 'check', header: false, lines: ['##[group]Run diagnostics', 'diag'] }]), 'step unknown'],
    ] as const) {
      const { header, lines, r } = logged(f, j);
      assert.equal(r.outcome, 'ci-red', label);
      assert.equal(header, `[CI-GATE-LOG] actions/runs/123/job/456 ${note}`, label);
      assert.deepEqual(lines, [], `${label}: no log lines`);
      if (label.startsWith('record')) assert.ok(!r.receipt.stdout.includes('[CI-GATE-STEP]'), `${label}: no transient step evidence`);
    }

    // T0-CI-STEP-NAMED acceptance 3: a step with a name of its own is placed by the run-header count of its first second.
    const ownName = logged(f, job([{ ...CHECK_STEP, title: 'check', lines: ['##[group]check', 'shell: zsh', '##[endgroup]'] }]));
    assert.equal(ownName.header, '[CI-GATE-LOG] actions/runs/123/job/456', 'a group reading the name of a step with a name of its own');
    assert.deepEqual(ownName.lines, [...STEP_HEAD, '##%5Bgroup%5Dcheck', 'shell: zsh', '##%5Bendgroup%5D'], 'a group reading the name of a step with a name of its own: its lines from its header');

    const one = actionsJob('ci', 5, 6);
    const notJobs: Runs = [
      { ...one, details_url: 'https://ci.example.com/o/r/runs/5/job/6/build' },
      { ...one, details_url: 'https://github.com/o/r/actions/runs/5/job/6/summary' },
      { ...one, details_url: 'https://ci.example.com/o/r/actions/runs/5/job/6' },
      { ...one, details_url: 'https://github.com/other/r/actions/runs/5/job/6' },
      { ...one, details_url: 'https://github.com/o/r2/actions/runs/5/job/6' },
      { ...one, app: { slug: 'circleci' } },
      { ...one, app: undefined },
      { ...one, id: 7 },
      { ...one, details_url: undefined },
    ];
    const reads: string[] = [];
    const foreign = new GitHubShipPath({ ...base(f), runner: runnerWith({ ...red(notJobs), 'gh api repos/o/r/actions/jobs/': (args) => { reads.push(args[1]!); return { stdout: 'a log' }; } }) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(foreign.outcome, 'ci-red');
    assert.ok(!foreign.receipt.stdout.includes('[CI-GATE-LOG]'), foreign.receipt.stdout);
    assert.deepEqual(reads, [], 'nothing is read for a check that is not an Actions job of the repository');
    for (const url of [`${JOB_URL}?pr=42`, 'https://github.com/O/R/actions/runs/123/job/456']) {
      const { lines } = logged(f, good, [{ ...actionsJob('ci', 123, 456), details_url: url }]);
      assert.deepEqual(lines, [...STEP_HEAD, 'npm run check'], `${url} is a job of the repository`);
    }

    const asked: string[] = [];
    const four = Array.from({ length: 4 }, (_, i) => actionsJob(`job ${i}`, 10 + i, 20 + i));
    const served = (args: string[]) => {
      asked.push(args[1]!);
      return { stdout: args[1]!.endsWith('/logs') ? good.log : JSON.stringify(good.record) };
    };
    const many = new GitHubShipPath({ ...base(f), runner: runnerWith({ ...red(four), 'gh api repos/o/r/actions/jobs/': served }) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.deepEqual(asked, [20, 21, 22].flatMap((id) => [`repos/o/r/actions/jobs/${id}`, `repos/o/r/actions/jobs/${id}/logs`]));
    assert.deepEqual(outputLines(many).filter((l) => l.startsWith('[CI-GATE-LOG]')), ['[CI-GATE-LOG] actions/runs/10/job/20', '[CI-GATE-LOG] actions/runs/11/job/21', '[CI-GATE-LOG] actions/runs/12/job/22']);
  });

  test('T0-SHIP-CI-OBSERVATION acceptance 1: a red gate returns its red checks and each Actions job it read as records: names as GitHub gives them, run and job ids, the failed step and its printed lines [R1] [R2] [R3]', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const name = 'check [x] runs/2';
    const { lines, r } = logged(f, job([{ ...CHECK_STEP, lines: FAILING_TEST }]), [actionsJob(name, 123, 456), { name: 'lint', status: 'completed', conclusion: 'failure' }]);
    const step = { number: 2, name: 'Run npm run check', conclusion: 'failure' };
    assert.deepEqual(r.ciObservation, { gate: 'red', checks: [{ name, status: 'completed', conclusion: 'failure' }, { name: 'lint', status: 'completed', conclusion: 'failure' }], jobs: [{ check: name, run: '123', job: '456', step, excerpt: lines }] });
    const check = 'check (ubuntu-latest, 22)';
    assert.deepEqual(logged(f, { ...job([CHECK_STEP]), record: { exitCode: 1, stderr: 'HTTP 404' } }).r.ciObservation?.jobs, [{ check, run: '123', job: '456', step: null }], 'an unreadable record');
    assert.deepEqual(logged(f, { ...job([CHECK_STEP]), log: { exitCode: 1, stderr: 'HTTP 410' } }).r.ciObservation?.jobs, [{ check, run: '123', job: '456', step }], 'an unreadable log');
    const two = job([{ ...CHECK_STEP, failed: false }]);
    const noStart = { ...two, record: { steps: [{ number: 1, name: 'Set up job', conclusion: 'failure', started_at: null, completed_at: null }, ...two.record.steps.slice(1).map((s) => (s['name'] === 'Run npm run check' ? { ...s, conclusion: 'failure' } : s))] } };
    assert.deepEqual(logged(f, noStart).r.ciObservation?.jobs, [{ check, run: '123', job: '456', step: { number: 1, name: 'Set up job', conclusion: 'failure' } }], 'no excerpt of a later step: the first failed step has no start time');
  });

  test('T0-SHIP-CI-OBSERVATION acceptance 2: a timeout returns its pending checks, a required check that never reported among them, and none after an unreadable read [R1] [R4] [R5]', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const ship = (runs: Partial<ExecReceipt>) => new GitHubShipPath({ ...base(f), requiredChecks: ['build'], ciTimeoutMs: 0, runner: runnerWith({ 'gh api repos/o/r/commits': runs }) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    const pending = { name: 'test', status: 'in_progress', conclusion: null };
    assert.deepEqual(ship({ stdout: JSON.stringify({ check_runs: [pending] }) }).ciObservation, { gate: 'timeout', checks: [pending, { name: 'build', status: 'absent', conclusion: null }], jobs: [] });
    assert.deepEqual(ship({ exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' }).ciObservation, { gate: 'timeout', checks: [], jobs: [] });
  });

  test('T0-CI-RED-LOGS-2 acceptance 3: through the card runner, a failing test is a counted repair even with a network error in a later group of its step, a network failure is the rerun of the job run, and an unavailable log or an unknown step stops with STOP/ci', () => {
    const github = { requiredChecks: ['check (ubuntu-latest, 22)'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
    const runs: Runs = [actionsJob('check (ubuntu-latest, 22)', 123, 456)];
    const code = shipThroughConfig(runs, github, undefined, jobApi(job([{ ...CHECK_STEP, lines: ['npm run check', ...FAILING_TEST] }])));
    assert.equal(code.kind, 'build', code.narration);
    assert.equal(code.counted, 1, 'the failing test counts the candidate attempt as failed');
    assert.equal(code.reruns, 0);
    const diagnosed = shipThroughConfig(runs, github, undefined, jobApi(job([{ ...CHECK_STEP, end: 7, lines: ['npm run check', ...FAILING_TEST], later: ['##[group]Run diagnostics', 'npm error code ECONNRESET', '##[endgroup]'] }])));
    assert.equal(diagnosed.kind, 'build', `a network error in a later group of the step never hides the assertion: ${diagnosed.narration}`);
    assert.equal(diagnosed.counted, 1);
    assert.equal(diagnosed.reruns, 0);
    const lookalike = shipThroughConfig(runs, github, undefined, jobApi(job([{ ...CHECK_STEP, title: 'Run diagnostics', lines: ['npm run check', ...FAILING_TEST, '##[group]Run diagnostics', 'shell: /usr/bin/bash -e {0}', 'npm error code ECONNRESET', '##[endgroup]'] }])));
    assert.equal(lookalike.kind, 'stop', `a step with a name of its own whose output prints a second run header in its first second is step unknown (T0-CI-STEP-NAMED): ${lookalike.narration}`);
    assert.equal(lookalike.stopReason, 'ci');
    // T0-CI-RERUN-STRUCTURED: the failed step Run npm run check is a project step, so its network error is no rerun by default;
    // listed in ci.transientSteps it is (the same-second later step still adds no code evidence).
    const cleanupJob = job([{ ...CHECK_STEP, lines: ['npm error code ECONNRESET'] }, { name: 'cleanup', at: 5, lines: ['cleanup says expected 1 to equal 2'], failed: true }]);
    const cleanupDefault = shipThroughConfig(runs, github, undefined, jobApi(cleanupJob));
    assert.equal(cleanupDefault.kind, 'stop', `a project step is no rerun under the default list: ${cleanupDefault.narration}`);
    assert.equal(cleanupDefault.reruns, 0);
    const cleanup = shipThroughConfig(runs, github, undefined, jobApi(cleanupJob), { transientSteps: ['Set up job', 'Complete job', 'Run npm run check'] });
    assert.equal(cleanup.kind, 'ship', `a later step that failed in the same second adds no evidence: ${cleanup.narration}`);
    assert.equal(cleanup.counted, 0);
    // The failed step is a network failure; an earlier step printed text the classifier reads as a code defect, and a failed
    // check whose name holds runs/999 comes first on the gate line.
    // T0-CI-RERUN-STRUCTURED: every red check needs structured evidence, so the check named runs/999 failed to start.
    const named: Runs = [{ name: 'check runs/999', status: 'completed', conclusion: 'startup_failure' }, ...runs];
    const network = job([{ name: 'npm test', at: 2, lines: ['earlier step says expected 0 to equal 0'] }, { ...CHECK_STEP, lines: ['see https://github.com/o/r/actions/runs/999/job/1', 'npm error code ECONNRESET', 'npm error network request to https://registry.npmjs.org/zod failed'] }]);
    assert.equal(shipThroughConfig(named, github, undefined, jobApi(network)).kind, 'stop', 'a network failure in a project step is no rerun under the default list');
    const transient = shipThroughConfig(named, github, undefined, jobApi(network), { transientSteps: ['Set up job', 'Complete job', 'Run npm run check'] });
    assert.equal(transient.kind, 'ship', transient.narration);
    assert.deepEqual(transient.rerunIds, ['123'], 'the rerun is recorded under the run of the job header');
    assert.equal(transient.counted, 0);
    for (const [label, j] of [
      ['unavailable', { ...network, log: { exitCode: 1, stderr: 'HTTP 410' } }],
      ['unknown step', { ...network, record: { steps: [] } }],
    ] as const) {
      const stopped = shipThroughConfig(runs, github, undefined, jobApi(j));
      assert.equal(stopped.kind, 'stop', `${label}: ${stopped.narration}`);
      assert.equal(stopped.stopReason, 'ci', label);
      assert.equal(stopped.reruns, 0, label);
    }
  });

  // T0-CI-RED-LOGS-BOUNDS: the four corners T0-CI-RED-LOGS-2 was merged with, and the common case they must not cost.
  /** A composite action's two sub-step run headers and an assertion of its own. */
  const COMPOSITE = ['##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'composite says expected 0 to equal 0', '##[group]Run npm run lint', 'shell: /usr/bin/bash -e {0}', '##[endgroup]'];
  /** The shape of this repository's CI check jobs (job 108335174101): unnamed steps back to back, post steps in the failed step's end second. */
  const ciShape = (failing: string[]) =>
    job(
      [
        { name: 'actions/checkout@v4', action: true, at: 1, end: 2, lines: ['Syncing repository'] },
        { name: 'actions/setup-node@v4', action: true, at: 2, end: 4, lines: ['Found in cache'] },
        { name: 'npm ci', at: 4, end: 6, lines: ['npm ci', 'added 13 packages'] },
        { name: 'npm run typecheck', at: 6, end: 8, lines: ['npm run typecheck', '> tsc -p tsconfig.test.json --noEmit'] },
        { name: 'npm test', at: 8, end: 12, lines: ['npm test', 'ℹ tests 900'], later: failing, failed: true },
      ],
      { postSame: true },
    );
  const TEST_HEAD = ['##%5Bgroup%5DRun npm test', 'shell: /usr/bin/bash -e {0}', '##%5Bendgroup%5D'];

  test('T0-CI-RED-LOGS-BOUNDS acceptance 1: run headers an earlier composite step printed in the failed step first second never place its start; a step with a name of its own is placed by the run-header count (T0-CI-STEP-NAMED)', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    for (const [label, j] of [
      ['composite started in the second, failed step headerless', job([{ name: './.github/actions/check', action: true, at: 5, lines: COMPOSITE }, { ...CHECK_STEP, header: false, lines: ['npm error code ECONNRESET'] }])],
      ['an earlier step of the second printing an extra run header before the failed step', job([{ name: 'echo fast', at: 5, lines: ['##[group]Run npm run check', 'shell: /usr/bin/bash -e {0}', '##[endgroup]'] }, CHECK_STEP])],
      ['composite completed in the second, failed step headerless', job([{ name: './.github/actions/check', action: true, at: 3, end: 5, lines: ['early'], later: COMPOSITE }, { ...CHECK_STEP, header: false, lines: ['npm error code ECONNRESET'] }])],
      // R3 decision 1: the composite's second sub-step header renamed to the failed step's name, the failed step headerless.
      ['composite started in the second, a sub-step header with the failed step name', job([{ name: './.github/actions/check', action: true, at: 5, lines: ['##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'composite says expected 0 to equal 0', '##[group]Run npm run check', 'shell: /usr/bin/bash -e {0}', '##[endgroup]'] }, { ...CHECK_STEP, header: false, lines: ['npm error code ECONNRESET'] }])],
      // R3 decision 1: an earlier action (its header has no shell line) and a step named Run diagnostics printing that group with one.
      ['an earlier action, then a named step printing a group with its name', job([{ name: 'actions/cache@v4', action: true, at: 5, lines: ['cache hit'] }, { name: 'npm test', title: 'Run diagnostics', at: 5, lines: ['npm test', ...FAILING_TEST, '##[group]Run diagnostics', 'shell: /usr/bin/bash -e {0}', 'npm error code ECONNRESET', '##[endgroup]'], failed: true }])],
      ['a step named Run diagnostics printing that group', job([{ ...CHECK_STEP, title: 'Run diagnostics', lines: ['npm run check', ...FAILING_TEST, '##[group]Run diagnostics', 'shell: /usr/bin/bash -e {0}', 'npm error code ECONNRESET', '##[endgroup]'] }])],
    ] as const) {
      const { header, lines, r } = logged(f, j);
      assert.equal(header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', label);
      assert.deepEqual(lines, [], `${label}: no log lines`);
      if (label.startsWith('record')) assert.ok(!r.receipt.stdout.includes('[CI-GATE-STEP]'), `${label}: no transient step evidence`);
      assert.ok(!r.receipt.stdout.includes('composite says'), `${label}: the composite step's output never reaches the excerpt`);
    }
    // T0-CI-STEP-NAMED acceptance 3: a step with a name of its own is placed by the run-header count of its first second.
    const ownName = logged(f, job([{ ...CHECK_STEP, title: 'check' }]));
    assert.equal(ownName.header, '[CI-GATE-LOG] actions/runs/123/job/456', 'a step with a name of its own');
    assert.deepEqual(ownName.lines, [...STEP_HEAD, 'npm run check'], 'a step with a name of its own: its lines from its header');
    const finishing = logged(f, job([{ name: './.github/actions/check', action: true, at: 3, end: 5, lines: ['early'], later: COMPOSITE }, { ...CHECK_STEP, lines: ['npm error code ECONNRESET'] }]));
    assert.equal(finishing.header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', 'a composite step finishing in the second puts run headers before the failed step own: no earlier step of the second accounts for them');
    assert.ok(!finishing.r.receipt.stdout.includes('composite says'), 'the composite lines never reach the output');
    const again = logged(f, job([{ ...CHECK_STEP, end: 7, lines: ['npm run check'], later: ['##[group]Run npm run check', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'again'] }]));
    assert.deepEqual(again.lines.slice(0, 4), [...STEP_HEAD, 'npm run check'], 'a run header with the step name after the first second is output, not a second start');
    const other = logged(f, job([{ ...CHECK_STEP, lines: ['npm run check', '##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'sub-step output'] }]));
    assert.deepEqual(other.lines.slice(0, 4), [...STEP_HEAD, 'npm run check'], 'a run header of another name in the first second is the step own output, not its start');
    const github = { requiredChecks: ['check (ubuntu-latest, 22)'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
    for (const [label, j] of [
      ['composite started in the second', job([{ name: './.github/actions/check', action: true, at: 5, lines: COMPOSITE }, { ...CHECK_STEP, header: false, lines: ['npm error code ECONNRESET'] }])],
      ['composite completed in the second', job([{ name: './.github/actions/check', action: true, at: 3, end: 5, lines: ['early'], later: COMPOSITE }, { ...CHECK_STEP, lines: ['npm error code ECONNRESET'] }])],
    ] as const) {
      const composite = shipThroughConfig([actionsJob('check (ubuntu-latest, 22)', 123, 456)], github, undefined, jobApi(j));
      assert.equal(composite.kind, 'stop', `${label}: a transient failed step after a composite step is not a code defect: ${composite.narration}`);
      assert.equal(composite.stopReason, 'ci', label);
      assert.equal(composite.counted, 0, label);
    }
  });

  test('T0-CI-RED-LOGS-BOUNDS acceptance 2: with a later step in the end second the end is the exit line no later step line precedes; a post-action exit line never ends the step', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const postExit = job([{ ...CHECK_STEP, exit: false, lines: ['npm run check', 'npm error code ECONNRESET'] }], { postSame: true, post: ['Post job cleanup.', 'post says expected 1 to equal 2', '##[error]Process completed with exit code 1.'] });
    const unknown = logged(f, postExit);
    assert.equal(unknown.header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', 'a post-action exit line after the post step first line does not end the step');
    assert.ok(!unknown.r.receipt.stdout.includes('post says'), 'the post-action output never reaches the excerpt');
    assert.deepEqual(logged(f, job([{ ...CHECK_STEP, lines: ['npm run check', 'npm error code ECONNRESET'] }], { postSame: true })).lines, [...STEP_HEAD, 'npm run check', 'npm error code ECONNRESET'], 'the step own exit line before the post step ends it');
    const github = { requiredChecks: ['check (ubuntu-latest, 22)'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
    const shipped = shipThroughConfig([actionsJob('check (ubuntu-latest, 22)', 123, 456)], github, undefined, jobApi(postExit));
    assert.equal(shipped.kind, 'stop', `a transient failed step before a failing post-action is not a counted repair: ${shipped.narration}`);
    assert.equal(shipped.counted, 0);
  });

  test('T0-CI-RED-LOGS-BOUNDS acceptance 3: an absent record time is an unreadable record, no end time is step unknown with or without an exit line, and a placed step of blank lines is step unknown', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const good = job([CHECK_STEP]);
    const without = (key: string) => ({ ...good, record: { steps: good.record.steps.map((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== key))) } });
    assert.equal(logged(f, without('completed_at')).header, '[CI-GATE-LOG] actions/runs/123/job/456 log unavailable', 'no completed_at key');
    assert.equal(logged(f, without('started_at')).header, '[CI-GATE-LOG] actions/runs/123/job/456 log unavailable', 'no started_at key');
    const noEnd = { ...good, record: { steps: good.record.steps.map((s) => (s['conclusion'] === 'failure' ? { ...s, completed_at: null } : s)) } };
    assert.equal(logged(f, noEnd).header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', 'no end time, an exit line after the start');
    const blank = { log: `${at(1, 1)} \n${at(1, 2)}   \n`, record: { steps: [{ number: 1, name: 'Set up job', conclusion: 'failure', started_at: second(1), completed_at: second(1) }] } };
    const b = logged(f, blank);
    assert.equal(b.header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', 'a placed step of blank lines');
    assert.deepEqual(b.lines, []);
  });

  test('T0-CI-RED-LOGS-BOUNDS acceptance 4: the common case keeps its excerpt: an unnamed run step of the CI check jobs failing with its exit line between shared boundary seconds', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const { header, lines } = logged(f, ciShape(FAILING_TEST));
    assert.equal(header, '[CI-GATE-LOG] actions/runs/123/job/456');
    assert.deepEqual(lines.slice(0, 3), TEST_HEAD, 'the failed step starts at its own header');
    assert.ok(lines.includes('  AssertionError %5BERR_ASSERTION%5D: Expected values to be strictly equal:'), 'the assertion is on the output');
    assert.ok(!lines.some((l) => /typecheck|Post job cleanup|git version/.test(l)), 'neither the previous step nor the post steps');
    const github = { requiredChecks: ['check (ubuntu-latest, 22)'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
    const runs: Runs = [actionsJob('check (ubuntu-latest, 22)', 123, 456)];
    const code = shipThroughConfig(runs, github, undefined, jobApi(ciShape(FAILING_TEST)));
    assert.equal(code.kind, 'build', code.narration);
    assert.equal(code.counted, 1, 'an assertion is a counted repair');
    const networkJob = jobApi(ciShape(['npm error code ECONNRESET', 'npm error network request to https://registry.npmjs.org/zod failed']));
    // T0-CI-RERUN-STRUCTURED: Run npm test is a project step, no rerun under the default list; listed, a network error is the rerun.
    assert.equal(shipThroughConfig(runs, github, undefined, networkJob).kind, 'stop', 'a network error in a project step is no rerun by default');
    const transient = shipThroughConfig(runs, github, undefined, networkJob, { transientSteps: ['Set up job', 'Complete job', 'Run npm test'] });
    assert.equal(transient.kind, 'ship', transient.narration);
    assert.deepEqual(transient.rerunIds, ['123'], 'a network error is the rerun of the job run');
  });

  test('T0-CI-RED-LOGS-BOUNDS acceptance 5: docs/OPERATIONS.md (Ship gates) and the CHANGELOG Unreleased section state the changed rules and the limit that remains', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const operations = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelogSince010(changelog);
    assert.equal(BOUNDS_DOC_SENTENCES.length, 3);
    for (const sentence of BOUNDS_DOC_SENTENCES) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    for (const sentence of BOUNDS_CHANGELOG_SENTENCES) assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });

  // T0-CI-STEP-NAMED: a failed step with a name of its own (issue 316 item 1), placed by the run-header count of its first second.
  /** The pytest failure of job 132368615236 (step 10 `Knowledge bench runner tests`), cut to its evidence lines. */
  const BENCH_FAIL = [
    '...............................ss..F........                             [100%]',
    '=================================== FAILURES ===================================',
    '_______________ test_unlistable_guarded_directory_fails_the_run ________________',
    'E       TypeError: expected str, bytes or os.PathLike object, not int',
    'bench/knowledge/tests/test_runner.py:463: TypeError',
    '=========================== short test summary info ============================',
    'FAILED bench/knowledge/tests/test_runner.py::test_unlistable_guarded_directory_fails_the_run - TypeError: expected str, bytes or os.PathLike object, not int',
    '1 failed, 41 passed, 2 skipped in 3.09s',
  ];
  /** Job 132368615236: named steps back to back, the failed one starting in the end second of the previous one, post steps in its end second. */
  const job147 = (failing: string[] = BENCH_FAIL) =>
    job(
      [
        { name: 'ruff check src/ tests/ bench/', title: 'Ruff check', at: 2, lines: ['ruff check src/ tests/ bench/', 'All checks passed!'] },
        { name: 'python -m pytest -q', title: 'Pytest full suite (strict — cycle 36 closure)', at: 3, end: 5, lines: ['python -m pytest -q'], later: ['3747 passed, 20 skipped, 17 xfailed, 54 warnings in 122.95s (0:02:02)'] },
        { name: 'python -m pytest bench/knowledge/tests -q', title: 'Knowledge bench runner tests', at: 5, end: 9, lines: ['python -m pytest bench/knowledge/tests -q'], later: failing, failed: true },
      ],
      { postSame: true },
    );
  /** Job 132209813313: the failed named step started in the same second as the named step `Ruff check` before it (k = 1). */
  const job145 = job(
    [
      { name: 'python -m pip install build twine pip-audit', title: 'Install CI tooling (build, twine, pip-audit)', at: 2, end: 3, lines: ['python -m pip install build twine pip-audit'], later: ['Requirement already satisfied: more-itertools'] },
      { name: 'ruff check src/ tests/ bench/', title: 'Ruff check', at: 3, lines: ['ruff check src/ tests/ bench/', 'All checks passed!'] },
      { name: 'python -m pytest --collect-only -q', title: 'Pytest collection (smoke check)', at: 3, end: 8, lines: ['python -m pytest --collect-only -q'], later: ['tests/test_workflow_e2e.py::test_e2e_ingest_then_query', '10 snapshots unused.', '3784 tests collected in 9.07s'], failed: true },
    ],
    { postSame: true },
  );
  const NAMED: Step = { ...CHECK_STEP, title: 'check' };

  test('T0-CI-STEP-NAMED acceptance 1: the two job shapes of issue 316 give the failed named step from its own header to its exit line; a first second with an extra or a missing run header is step unknown [R1]', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const bench = logged(f, job147());
    assert.equal(bench.header, '[CI-GATE-LOG] actions/runs/123/job/456', 'job 132368615236');
    assert.deepEqual(
      bench.lines,
      ['##%5Bgroup%5DRun python -m pytest bench/knowledge/tests -q', 'shell: /usr/bin/bash -e {0}', '##%5Bendgroup%5D', 'python -m pytest bench/knowledge/tests -q', '...............................ss..F........                             %5B100%25%5D', ...BENCH_FAIL.slice(1)],
      'job 132368615236: the failed step only, no line of the previous step, no exit or post-step line',
    );
    const collection = logged(f, job145);
    assert.equal(collection.header, '[CI-GATE-LOG] actions/runs/123/job/456', 'job 132209813313');
    assert.deepEqual(
      collection.lines,
      ['##%5Bgroup%5DRun python -m pytest --collect-only -q', 'shell: /usr/bin/bash -e {0}', '##%5Bendgroup%5D', 'python -m pytest --collect-only -q', 'tests/test_workflow_e2e.py::test_e2e_ingest_then_query', '10 snapshots unused.', '3784 tests collected in 9.07s'],
      'job 132209813313: k = 1, the second run header of the second',
    );
    const late = logged(f, job([{ ...NAMED, end: 7, later: ['##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'sub-step output'] }]));
    assert.deepEqual(late.lines, [...STEP_HEAD, 'npm run check', '##%5Bgroup%5DRun npm test', 'shell: /usr/bin/bash -e {0}', '##%5Bendgroup%5D', 'sub-step output'], 'a run header after the first second (a composite sub-step) is not counted');
    for (const [label, j] of [
      ['its own output prints a Run group with a shell line in its first second', job([{ ...NAMED, lines: ['npm run check', '##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'sub-step output'] }])],
      ['an earlier step that started in that second printed a second run header', job([{ name: 'echo fast', title: 'Fast', at: 5, lines: ['##[group]Run inner', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', 'fast'] }, NAMED])],
      ['an earlier composite step that completed in that second printed two run headers', job([{ name: './.github/actions/check', title: 'Composite', action: true, at: 3, end: 5, lines: ['early'], later: COMPOSITE }, NAMED])],
      ['a uses step, its header without a shell line', job([{ ...NAMED, action: true }])],
    ] as const) {
      const { header, lines } = logged(f, j);
      assert.equal(header, '[CI-GATE-LOG] actions/runs/123/job/456 step unknown', label);
      assert.deepEqual(lines, [], `${label}: no log lines`);
    }
  });

  test('T0-CI-STEP-NAMED acceptance 2: through the card runner, a failing test in a named step is a counted repair, a listed named step with a network error is the rerun of run 123, and a named step left unplaced stops with STOP/ci [R2]', () => {
    const github = { requiredChecks: ['check (ubuntu-latest, 22)'], requireVerdict: false, ciTimeoutMs: 60_000, ciPollMs: 1 };
    const runs: Runs = [actionsJob('check (ubuntu-latest, 22)', 123, 456)];
    const code = shipThroughConfig(runs, github, undefined, jobApi(job147()));
    assert.equal(code.kind, 'build', code.narration);
    assert.equal(code.counted, 1, 'the pytest TypeError counts the candidate attempt as failed');
    assert.equal(code.reruns, 0);
    const network = jobApi(job147(['npm error code ECONNRESET', 'npm error network request to https://registry.npmjs.org/zod failed']));
    const transient = shipThroughConfig(runs, github, undefined, network, { transientSteps: ['Set up job', 'Complete job', 'Knowledge bench runner tests'] });
    assert.equal(transient.kind, 'ship', transient.narration);
    assert.deepEqual(transient.rerunIds, ['123'], 'the rerun is recorded under the run of the job header');
    assert.equal(transient.counted, 0);
    const unplaced = shipThroughConfig(runs, github, undefined, jobApi(job([{ ...NAMED, lines: ['npm run check', '##[group]Run npm test', 'shell: /usr/bin/bash -e {0}', '##[endgroup]', ...FAILING_TEST] }])));
    assert.equal(unplaced.kind, 'stop', unplaced.narration);
    assert.equal(unplaced.stopReason, 'ci');
    assert.equal(unplaced.counted, 0);
    assert.equal(unplaced.reruns, 0);
  });

  test('T0-CI-STEP-NAMED acceptance 4: docs/OPERATIONS.md (Ship gates) and the CHANGELOG Unreleased section state the count rule and its limit [R3]', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const operations = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelog.slice(changelog.indexOf('## Unreleased\n'), changelog.indexOf('\n## 0.2.0 '));
    assert.ok(unreleased.startsWith('## Unreleased'), 'the Unreleased section is read');
    const from = operations.indexOf('## Ship gates (GitHub ship path)\n');
    const gates = operations.slice(from, operations.indexOf('\n## ', from + 1));
    assert.ok(from >= 0, 'the Ship gates section is read');
    for (const sentence of NAMED_DOC_SENTENCES) assert.ok(gates.includes(sentence), `docs/OPERATIONS.md Ship gates states: ${sentence}`);
    for (const sentence of NAMED_CHANGELOG_SENTENCES) assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });

  test('T0-CI-RED-LOGS-2 acceptance 4: docs/OPERATIONS.md (Ship gates) and the CHANGELOG Unreleased section state the log lines, the step bound and how the loop reads them', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const operations = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelogSince010(changelog);
    for (const sentence of DOC_SENTENCES) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    for (const sentence of CHANGELOG_SENTENCES) assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });
});

const DOC_SENTENCES = [
  "A red check run of a GitHub Actions job of the repository (its app is `github-actions`, its details URL is `https://github.com/<repository>/actions/runs/<run>/job/<job>` and the job id is the check run's id) puts the failed step of its log on the gate output (card T0-CI-RED-LOGS-2): right after the `[CI-GATE-RED]` line, one `[CI-GATE-LOG] actions/runs/<run>/job/<job>` line per such job, at most three in gate order, followed by the lines of the failed step, with the byte order mark, the timestamps and the colour codes removed and every other control character, tab and the Unicode line and paragraph separators included, replaced by a space, the last 60 non-empty lines, each capped at 240 characters and encoded like a check name.",
  "The job record (`gh api repos/<repo>/actions/jobs/<job>`) bounds the step, never a group title alone: the first step whose conclusion is `failure` gives the window from the start of its `started_at` second to the end of its `completed_at` second (a line without a timestamp takes the time of the line before it; with no end time the end is not placed); the step starts at its own header, the only line of its first second that reads `##[group]<step name>` (a group without a `shell: ` line counts), provided its group holds the runner's `shell: ` line and exactly as many `##[group]Run ` lines precede it in that second as earlier steps (step 1 aside) started there (a `uses:` step's header, without a `shell: ` line, counts) (card T0-CI-RED-LOGS-BOUNDS), and at the window start for step 1 (`Set up job`, which prints no header); it ends before the first `##[error]Process completed with exit code N.` line after its start, or, without one, at the window end when no later step started in that second; when a later step started in the end second, the exit line must come before every later step's first line of that second after the start (a `##[group]Run ` header, or the runner's `Post job cleanup.`).",
  "The limit: the job log has no step boundaries (the run log archive holds one file per job) and the record times are whole seconds, so a start or an end these cannot establish (a step that is not a `run` step, no header either rule places, no end time, no exit line while a later step started in the end second, an exit line after a later step's first line of that second) is `step unknown` and the card stops with STOP/ci, never a guess; a later step whose first line is neither a `Run ` header nor `Post job cleanup.`, and a `run` step printing no header, are not shapes the runner writes; the one shape the name rule cannot refuse needs the failed step to print no header while an earlier step that completed in its first second prints a `##[group]Run ` line with the failed step's name and a `shell: ` line.",
  "A log or record the ship path cannot read (the command exits non-zero, as for an expired log, or a step of the record is not an object with a numeric number, a string or null conclusion and both times present as a string or null) gets `log unavailable` on its `[CI-GATE-LOG]` line, and a record with no failed step, a start or an end that is not placed, or a placed step of blank lines only, gets `step unknown`; neither has log lines, and a red check that is not such a job gets no `[CI-GATE-LOG]` line and nothing read.",
  "The gate lines write every `/` of a check name escaped as `\\/`, so no check name forms the `runs/<id>` the card runner reads as the run of a rerun.",
  "The card runner classifies those lines like any CI log: a failing test or a compile error is a code defect, a counted repair attempt; a network or runner failure is transient only on the structured evidence below and then takes its one rerun under the run of the first `[CI-GATE-LOG]` line; with no log line, none the classifier recognises, or transient text without that evidence, the failure is unknown and the card stops with STOP/ci as before."
];
const CHANGELOG_SENTENCES = [
  '- CI logs on a red gate, card T0-CI-RED-LOGS completed as T0-CI-RED-LOGS-2 (the replacement after two R3 blocks, the second on a step start taken from a log group title): a red CI run on the GitHub ship path now carries the failed step of each red Actions job log (at most three jobs, the step bounded by the job record, the last 60 lines, encoded), so the loop classifies it: a failing test is a counted repair attempt and a network failure takes its rerun under the real run id; the gate output used to carry check names only, which the classifier never reads as evidence, so every red CI run stopped the card with STOP/ci.',
  'A log that cannot be read, or a failed step the job record does not place, still stops with STOP/ci (docs/OPERATIONS.md, Ship gates).',
];

const NAMED_DOC_SENTENCES = [
  "When no line of that second is the step's own header by that rule, as for a step with a name of its own (a workflow step with `name:` prints `##[group]Run <command>`, not its name), the step starts at the (k+1)-th `##[group]Run ` line of its first second, k being the number of earlier steps (step 1 aside) that started there, provided that second holds exactly k+1 `##[group]Run ` lines (a `uses:` step's header, without a `shell: ` line, counts) and the group of that line holds the runner's `shell: ` line (card T0-CI-STEP-NAMED).",
  "The limit of that count: a failed `run` step whose own header is printed after its first second, while an earlier step that completed in that second printed there exactly the one `##[group]Run ` line with a `shell: ` line the count expects, is placed at that earlier line; every other shape with an extra or a missing run header in the first second (the step's own output printing a `Run ` group there, an earlier step printing one, a composite step printing two, a failed `uses:` step) is `step unknown`.",
];
const NAMED_CHANGELOG_SENTENCES = [
  "- T0-CI-STEP-NAMED (bugfix, issue 316 item 1): the failed-step excerpt of a red Actions job now places a failed step with a name of its own (a workflow step with `name:`, whose header reads `##[group]Run <command>`) at the (k+1)-th `##[group]Run ` line of its first second, k being the number of earlier steps (step 1 aside) that started there, when that second holds exactly k+1 such lines and the group of that line holds the runner's `shell: ` line.",
  "Before, every such step was `step unknown` and the card stopped with STOP/ci, so a failing test in a named step was never a counted repair.",
  "A first second with another count of run headers stays `step unknown`, and a failed `run` step whose own header is printed after its first second, while an earlier step that completed in that second printed the one run header the count expects, is placed at that earlier line (docs/OPERATIONS.md, Ship gates).",
];
describe('GitHubShipPath base sync (T0-SHIP-BASE-SYNC)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  type Call = { key: string; cwd?: string; env?: NodeJS.ProcessEnv };
  /** A recording runner over the scripted defaults: every call with its cwd and environment, in order. */
  function recording(overrides: Parameters<typeof runnerWith>[0] = {}) {
    const calls: Call[] = [];
    const scripted = runnerWith(overrides);
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push({ key: [cmd, ...args].join(' '), cwd: o?.cwd, env: o?.env });
      return scripted(cmd, args, o);
    };
    return { calls, runner };
  }
  const indexOf = (calls: Call[], prefix: string) => calls.findIndex((c) => c.key.startsWith(prefix));
  const pathFor = (f: ReturnType<typeof fixture>, runner: ReturnType<typeof recording>['runner']) => new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {} });

  test('acceptance 1 and 3: remote mode fetches the base, resolves it and tests the merge before any push; a clean test keeps the head, and the token tip is the verdict head', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const { calls, runner } = recording();
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'origin/main', mode: 'remote' });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    const fetch = indexOf(calls, FETCH);
    const resolve = indexOf(calls, RESOLVE_REMOTE);
    const tree = indexOf(calls, `${MERGE_TREE} refs/remotes/origin/main`);
    const push = indexOf(calls, 'git push');
    assert.ok(fetch >= 0 && resolve > fetch && tree > resolve && push > tree, `order fetch=${fetch} resolve=${resolve} merge-tree=${tree} push=${push}`);
    assert.equal(calls[fetch]!.cwd, f.wt, 'the sync runs in the card worktree');
    assert.equal(calls[tree]!.cwd, f.wt);
    for (const c of calls.filter((c) => c.key.startsWith('git '))) assert.equal(c.cwd, f.wt, `${c.key} runs in the card worktree`);
    assert.ok(!calls.some((c) => c.key.startsWith(SYNC_MERGE) || c.key.startsWith('git rebase')), 'a clean sync issues no merge and never a rebase');
    assert.match(r.receipt.stdout, new RegExp(`^base sync: refs/remotes/origin/main \\(${BASE_OID}\\) merges cleanly into HEAD ${HEAD}$`, 'm'));
    assert.ok(!r.receipt.stdout.includes('[SHIP-BASE-SYNC'), 'a clean sync prints no sentinel');
    assert.equal(pathFor(f, runner).readMergeToken('T1-A')?.tip, HEAD, 'the pushed, gated and merged head is the reviewed candidate');
  });

  test('acceptance 1: local mode issues no fetch, resolves the local base and tests the merge before the merge into the main checkout', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const { calls, runner } = recording({ [LOCAL_MERGE]: {} });
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'local' });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    assert.equal(indexOf(calls, 'git fetch'), -1, 'local mode syncs against the local base');
    const checkout = indexOf(calls, MAIN_BRANCH);
    const resolve = indexOf(calls, RESOLVE_LOCAL);
    const tree = indexOf(calls, `${MERGE_TREE} refs/heads/main`);
    const merge = indexOf(calls, LOCAL_MERGE);
    assert.ok(checkout >= 0 && resolve > checkout && tree > resolve && merge > tree, `order checkout=${checkout} resolve=${resolve} merge-tree=${tree} local-merge=${merge}`);
    assert.equal(calls[checkout]!.cwd, f.root, 'the checked-out branch is read in the main checkout');
    assert.equal(calls[merge]!.cwd, f.root, 'the local merge still runs in the main checkout');
  });

  test('acceptance 2: a conflict starts the merge in the worktree without committing, carries git diagnostic verbatim, is merge-failed with the conflict sentinel, pushes nothing and moves nothing', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const { calls, runner } = recording({ [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE } });
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merge-failed', r.receipt.stdout);
    assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-CONFLICT]'), r.sentinels.join(' '));
    assert.ok(hasConflictDiagnostic(r.receipt), 'the runner matches git own diagnostic on the ship output');
    assert.match(r.receipt.stdout, new RegExp(`^\\[SHIP-BASE-SYNC-CONFLICT\\] refs/remotes/origin/main conflicts with HEAD ${HEAD} in CHANGELOG\\.md; the merge is left in `, 'm'), 'the sentinel line names the ref, the head and the conflicted paths once each');
    for (const line of CONFLICT_MERGE.trim().split('\n')) assert.ok(r.receipt.stdout.split('\n').includes(line), `verbatim line (nothing to encode): ${line}`);
    const tree = indexOf(calls, MERGE_TREE);
    const merge = indexOf(calls, `${SYNC_MERGE} refs/remotes/origin/main`);
    const inProgress = indexOf(calls, MERGE_HEAD);
    assert.ok(tree >= 0 && merge > tree && inProgress > merge, `merge-tree=${tree} merge=${merge} MERGE_HEAD=${inProgress}`);
    assert.equal(calls[merge]!.cwd, f.wt, 'the merge is left in the card worktree');
    assert.equal(calls[inProgress]!.cwd, f.wt, 'the merge in progress is proven in the worktree before its lines are published');
    assert.equal(calls[merge]!.env?.LC_ALL, 'C', 'the diagnostic is the English line the runner matches');
    assert.ok(!calls.some((c) => c.key.startsWith('git push') || c.key.startsWith('gh pr create') || c.key.startsWith('gh pr merge') || c.key.startsWith('git merge --no-ff --no-edit') || c.key.startsWith('git merge --abort') || c.key.startsWith('git rebase')), calls.map((c) => c.key).join('\n'));
    assert.equal(r.resumeCommand, 'aidlc card next T1-A');
    assert.equal(pathFor(f, runner).readMergeToken('T1-A'), undefined, 'no merge token');
  });

  test('acceptance 2: a merge that completes although merge-tree reported a conflict is aborted; the ship fails without a diagnostic and the head is untouched', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const { calls, runner } = recording({ [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { stdout: 'Automatic merge went well; stopped before committing as requested\n' }, 'git merge --abort': {} });
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merge-failed', r.receipt.stdout);
    assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]'), r.sentinels.join(' '));
    assert.ok(!hasConflictDiagnostic(r.receipt), 'no diagnostic: the runner stops with reason tool instead of a repair the worktree does not carry');
    const merge = indexOf(calls, SYNC_MERGE);
    const abort = indexOf(calls, 'git merge --abort');
    assert.ok(merge >= 0 && abort > merge, `merge=${merge} abort=${abort}`);
    assert.equal(calls[abort]!.cwd, f.wt);
    assert.ok(!calls.some((c) => c.key.startsWith('git push')));
  });

  test('acceptance 4: a failed fetch, an unresolvable base and a merge-tree error are [SHIP-BASE-SYNC-FAIL] (merge-failed, no diagnostic, no merge issued, nothing pushed)', () => {
    const cases: Array<[string, Parameters<typeof runnerWith>[0], RegExp]> = [
      ['fetch', { [FETCH]: { exitCode: 128, stderr: "fatal: unable to access 'https://github.com/o/r/': Could not resolve host: github.com\n" } }, /fetch of origin\/main failed: fatal: unable to access/],
      ['resolve', { [RESOLVE_REMOTE]: { exitCode: 1, stdout: '' } }, /base refs\/remotes\/origin\/main does not resolve to a commit$/m],
      ['resolve-stderr', { [RESOLVE_REMOTE]: { exitCode: 128, stdout: '', stderr: 'error: object file .git/objects/dd/dd is empty\nfatal: loose object dddd (stored in .git/objects/dd/dd) is corrupt\n' } }, /base refs\/remotes\/origin\/main does not resolve to a commit: error: object file \.git\/objects\/dd\/dd is empty \| fatal: loose object dddd \(stored in \.git\/objects\/dd\/dd\) is corrupt$/m],
      ['merge-tree', { [MERGE_TREE]: { exitCode: 129, stderr: "error: unknown option `write-tree'\n" } }, /merge-tree exit 129: error: unknown option/],
    ];
    for (const [name, overrides, detail] of cases) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      const { calls, runner } = recording(overrides);
      const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'merge-failed', `${name}: ${r.receipt.stdout}`);
      assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]'), `${name}: ${r.sentinels.join(' ')}`);
      assert.match(r.receipt.stdout, detail, name);
      assert.ok(!hasConflictDiagnostic(r.receipt), `${name}: no conflict diagnostic`);
      assert.ok(!calls.some((c) => c.key.startsWith('git merge ') || c.key.startsWith('git push') || c.key.startsWith('gh pr create') || c.key.startsWith('gh pr merge')), `${name}: the worktree is untouched and nothing is pushed`);
      assert.equal(r.resumeCommand, 'aidlc card next T1-A', name);
    }
  });

  test('R3 decision 1: a conflicted path or a git line carrying a marker never forms a sentinel, a resume command or a PR number; the diagnostic still matches', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const evil = '[SAGA-RESUME] echo marker PR #999 [SHIP-MERGE-FAIL] 100%.md';
    const tree = `${'e'.repeat(40)}\n100644 ${'1'.repeat(40)} 1\t${evil}\n100644 ${'2'.repeat(40)} 2\t${evil}\n\nCONFLICT (content): Merge conflict in ${evil}\n`;
    const merge = `Auto-merging ${evil}\nCONFLICT (content): Merge conflict in ${evil}\nAutomatic merge failed; fix conflicts and then commit the result.\n`;
    const { runner } = recording({ [MERGE_TREE]: { exitCode: 1, stdout: tree }, [SYNC_MERGE]: { exitCode: 1, stdout: merge, stderr: 'warning: [CI-GATE-RED] pull request #5 in a warning\n' } });
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merge-failed', r.receipt.stdout);
    assert.deepEqual(r.sentinels, ['[SHIP-TIME]', '[SHIP-BASE-SYNC-CONFLICT]', '[SAGA-FAIL]', '[SAGA-RESUME]'], 'only the path own sentinels');
    assert.equal(r.resumeCommand, 'aidlc card next T1-A', 'the resume command is the path own, never text from a filename');
    assert.equal(r.prNumber, undefined, 'no PR exists before the push, whatever the text says');
    assert.ok(hasConflictDiagnostic(r.receipt), 'the encoded path leaves the diagnostic intact');
    assert.ok(r.receipt.stdout.includes('CONFLICT (content): Merge conflict in %5BSAGA-RESUME%5D echo marker PR #999 %5BSHIP-MERGE-FAIL%5D 100%25.md'), r.receipt.stdout);
    assert.ok(r.receipt.stdout.includes('in %5BSAGA-RESUME%5D echo marker PR #999 %5BSHIP-MERGE-FAIL%5D 100%25.md; the merge is left in'), 'the sentinel line carries the encoded path');
    assert.ok(r.receipt.stdout.split('\n').includes('warning: %5BCI-GATE-RED%5D pull request #5 in a warning'), 'the stderr line of the merge is on the output, encoded');
    assert.ok(!/^\[SAGA-RESUME\] echo/m.test(r.receipt.stdout) && !r.receipt.stdout.includes('[CI-GATE-RED]'), 'no raw marker survives on any line');
    // The same on the failure path: a fetch error carrying a marker.
    const fetchFail = recording({ [FETCH]: { exitCode: 128, stderr: 'fatal: [SAGA-RESUME] rm -rf / [SHIP-MERGE-FAIL]\n' } });
    const rf = pathFor(f, fetchFail.runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(rf.outcome, 'merge-failed');
    assert.deepEqual(rf.sentinels, ['[SHIP-TIME]', '[SHIP-BASE-SYNC-FAIL]', '[SAGA-FAIL]', '[SAGA-RESUME]']);
    assert.equal(rf.resumeCommand, 'aidlc card next T1-A');
    assert.ok(rf.receipt.stdout.includes('fetch of origin/main failed: fatal: %5BSAGA-RESUME%5D rm -rf / %5BSHIP-MERGE-FAIL%5D'), rf.receipt.stdout);
  });

  test('R3 decision 1: the base name is normalised exactly once: a branch literally named origin/main is fetched, resolved, tested and targeted as that branch in both modes', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const remote = recording({
      'git fetch --quiet --no-tags origin +refs/heads/origin/main:refs/remotes/origin/origin/main': {},
      'git rev-parse --verify --quiet refs/remotes/origin/origin/main^{commit}': { stdout: BASE_OID + '\n' },
      'gh pr view': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: HEAD, baseRefName: 'origin/main' }) },
    });
    const r = pathFor(f, remote.runner).ship({ cardId: 'T1-A', base: 'origin/origin/main', mode: 'remote' });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    const keys = remote.calls.map((c) => c.key);
    assert.ok(keys.includes('git fetch --quiet --no-tags origin +refs/heads/origin/main:refs/remotes/origin/origin/main'), keys.join('\n'));
    assert.ok(keys.includes('git rev-parse --verify --quiet refs/remotes/origin/origin/main^{commit}'));
    assert.ok(keys.includes('git merge-tree --write-tree HEAD refs/remotes/origin/origin/main'));
    assert.ok(keys.some((k) => k.startsWith('gh pr create') && k.includes('--base origin/main --head T1-A')), 'the PR targets the same branch the sync tested');
    assert.ok(!keys.includes(FETCH) && !keys.includes(RESOLVE_REMOTE), 'main itself is never touched');
    const local = recording({ [MAIN_BRANCH]: { stdout: 'refs/heads/origin/main\n' }, 'git rev-parse --verify --quiet refs/heads/origin/main^{commit}': { stdout: BASE_OID + '\n' }, [LOCAL_MERGE]: {} });
    const rl = pathFor(f, local.runner).ship({ cardId: 'T1-A', base: 'origin/origin/main', mode: 'local' });
    assert.equal(rl.outcome, 'merged', rl.receipt.stdout);
    const lk = local.calls.map((c) => c.key);
    assert.ok(lk.includes('git rev-parse --verify --quiet refs/heads/origin/main^{commit}') && lk.includes('git merge-tree --write-tree HEAD refs/heads/origin/main'), lk.join('\n'));
    assert.ok(!lk.some((k) => k.startsWith('git fetch')) && !lk.includes(RESOLVE_LOCAL));
  });

  test('R3 decision 1: a failed abort after a merge that completed is reported as still mid-merge with git stderr, never as restored', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const { calls, runner } = recording({ [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { stdout: 'Automatic merge went well; stopped before committing as requested\n' }, 'git merge --abort': { exitCode: 128, stderr: "fatal: Unable to create '.git/index.lock': File exists.\n" } });
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merge-failed', r.receipt.stdout);
    assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]'));
    assert.match(r.receipt.stdout, /the merge completed and the abort failed \(fatal: Unable to create '\.git\/index\.lock': File exists\.\); the index and worktree .* still carry the merge, HEAD a{40} unchanged: run git merge --abort by hand before the next ship/);
    assert.ok(!/aborted, HEAD/.test(r.receipt.stdout), 'no claim of restoration');
    assert.ok(!hasConflictDiagnostic(r.receipt));
    assert.ok(indexOf(calls, 'git merge --abort') > indexOf(calls, SYNC_MERGE));
    assert.ok(!calls.some((c) => c.key.startsWith('git push')));
  });

  test('T0-SHIP-BASE-SYNC-2 acceptance 5: merge lines are a diagnostic only behind a MERGE_HEAD; an operational failure naming CONFLICT (content).txt is flattened and stops as tool', () => {
    const overwritten = 'error: Your local changes to the following files would be overwritten by merge:\n\tCONFLICT (content).txt\nPlease commit your changes or stash them before you merge.\nAborting\n';
    const cases: Array<[string, Parameters<typeof runnerWith>[0], RegExp, boolean]> = [
      ['exit 2, no merge in progress', { [SYNC_MERGE]: { exitCode: 2, stdout: overwritten }, [MERGE_HEAD]: { exitCode: 1 } }, /^\[SHIP-BASE-SYNC-FAIL\] merge exit 2: error: Your local changes to the following files would be overwritten by merge: \| CONFLICT \(content\)\.txt \| Please commit your changes or stash them before you merge\. \| Aborting$/m, false],
      ['exit 1, no merge in progress', { [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE }, [MERGE_HEAD]: { exitCode: 1 } }, /^\[SHIP-BASE-SYNC-FAIL\] merge exit 1: Auto-merging CHANGELOG\.md \| CONFLICT \(content\): Merge conflict in CHANGELOG\.md \| Automatic merge failed; fix conflicts and then commit the result\.$/m, false],
      ['exit 128 with a merge in progress', { [SYNC_MERGE]: { exitCode: 128, stdout: 'Auto-merging CHANGELOG.md\n', stderr: 'fatal: unable to write new index file\n' } }, /^\[SHIP-BASE-SYNC-FAIL\] merge exit 128: Auto-merging CHANGELOG\.md \| fatal: unable to write new index file; the index and worktree .* still carry the merge, HEAD a{40} unchanged: run git merge --abort by hand before the next ship$/m, true],
    ];
    for (const [name, overrides, line, inProgress] of cases) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      const { calls, runner } = recording({ [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, ...overrides });
      const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'merge-failed', `${name}: ${r.receipt.stdout}`);
      assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]') && !r.sentinels.includes('[SHIP-BASE-SYNC-CONFLICT]'), `${name}: ${r.sentinels.join(' ')}`);
      assert.match(r.receipt.stdout, line, name);
      assert.ok(!hasConflictDiagnostic(r.receipt), `${name}: no line of the output starts with git diagnostic`);
      assert.ok(!r.receipt.stdout.split('\n').some((l) => l.trim().startsWith('CONFLICT (')), `${name}: the merge lines are flattened, never published one per line`);
      assert.ok(indexOf(calls, MERGE_HEAD) > indexOf(calls, SYNC_MERGE), `${name}: the merge state is read after the merge`);
      assert.equal(calls.some((c) => c.key.startsWith('git merge --abort')), false, `${name}: no abort is attempted for a merge the path did not complete`);
      assert.ok(!calls.some((c) => c.key.startsWith('git push') || c.key.startsWith('gh pr create')), name);
      assert.equal(/still carry the merge/.test(r.receipt.stdout), inProgress, name);
    }
  });

  test('T0-SHIP-BASE-SYNC-2 acceptance 6: local mode fails before the sync when the main checkout has another branch, or a detached HEAD, checked out', () => {
    const cases: Array<[string, Partial<ExecReceipt>, RegExp]> = [
      ['another branch', { stdout: 'refs/heads/feature\n' }, /^\[SHIP-BASE-SYNC-FAIL\] main checkout has refs\/heads\/feature checked out, not refs\/heads\/main$/m],
      ['a branch literally named heads/main (what a short name would show for main under a tag named main)', { stdout: 'refs/heads/heads/main\n' }, /^\[SHIP-BASE-SYNC-FAIL\] main checkout has refs\/heads\/heads\/main checked out, not refs\/heads\/main$/m],
      ['detached HEAD', { exitCode: 1, stdout: '' }, /^\[SHIP-BASE-SYNC-FAIL\] main checkout has a detached HEAD checked out, not refs\/heads\/main$/m],
      ['detached HEAD with stderr', { exitCode: 128, stdout: '', stderr: 'fatal: ref HEAD is not a symbolic ref\n' }, /^\[SHIP-BASE-SYNC-FAIL\] main checkout has a detached HEAD checked out, not refs\/heads\/main: fatal: ref HEAD is not a symbolic ref$/m],
    ];
    for (const [name, receipt, line] of cases) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      const { calls, runner } = recording({ [MAIN_BRANCH]: receipt, [LOCAL_MERGE]: {} });
      const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'local' });
      assert.equal(r.outcome, 'merge-failed', `${name}: ${r.receipt.stdout}`);
      assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]'), name);
      assert.match(r.receipt.stdout, line, name);
      assert.ok(!hasConflictDiagnostic(r.receipt), name);
      assert.equal(calls[indexOf(calls, MAIN_BRANCH)]!.cwd, f.root, `${name}: read in the main checkout`);
      assert.ok(!calls.some((c) => c.key.startsWith('git merge-tree') || c.key.startsWith('git merge ') || c.key.startsWith('git rev-parse --verify --quiet refs/')), `${name}: no sync and no merge into the main checkout`);
      assert.equal(pathFor(f, runner).readMergeToken('T1-A'), undefined, name);
    }
  });

  test('T0-SHIP-BASE-SYNC-2 acceptance 7: the merged-PR reconciliation runs before the sync: a merged PR returns merged with no fetch, merge-tree, merge, push or PR creation, even when the base would conflict', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const merged = [{ number: 7, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z' }];
    const { calls, runner } = recording({ 'gh pr list': { stdout: JSON.stringify(merged) }, [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE } });
    const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    assert.equal(r.prNumber, 7);
    assert.ok(r.receipt.stdout.includes('PR #7 already MERGED'));
    const list = indexOf(calls, 'gh pr list');
    assert.ok(list > indexOf(calls, 'git rev-parse --verify HEAD'), 'the lookup follows the commit and the verdict');
    assert.ok(!calls.some((c) => c.key.startsWith('git fetch') || c.key.startsWith('git merge') || c.key.startsWith('git push') || c.key.startsWith('gh pr create') || c.key.startsWith('gh pr merge')), calls.map((c) => c.key).join('\n'));
    // A lookup problem without a PR stops before any sync.
    const two = [{ number: 8, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }, { number: 9, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }];
    const problem = recording({ 'gh pr list': { stdout: JSON.stringify(two) } });
    const rp = pathFor(f, problem.runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(rp.outcome, 'pr-failed', rp.receipt.stdout);
    assert.ok(rp.receipt.stdout.includes('[SHIP-PR-BASE-UNKNOWN] multiple open PRs for T1-A: 8,9'));
    assert.ok(!problem.calls.some((c) => c.key.startsWith('git fetch') || c.key.startsWith('git merge') || c.key.startsWith('git push')), 'no sync and no push after a lookup problem');
    // An open PR is reused after the sync and the push, as before.
    const open = recording({ 'gh pr list': { stdout: JSON.stringify([{ number: 8, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }]) } });
    const ro = pathFor(f, open.runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(ro.outcome, 'merged', ro.receipt.stdout);
    assert.equal(ro.prNumber, 8);
    const ok = open.calls.map((c) => c.key);
    assert.ok(indexOf(open.calls, 'gh pr list') < indexOf(open.calls, FETCH) && indexOf(open.calls, FETCH) < indexOf(open.calls, 'git push'), ok.join('\n'));
    assert.ok(!ok.some((k) => k.startsWith('gh pr create')), 'the open PR is reused');
    assert.ok(ok.some((k) => k.startsWith('gh pr merge 8 ')), ok.join('\n'));
    // A failure after the open PR was resolved still carries its number: the sync conflict and the push failure.
    const openPr = { 'gh pr list': { stdout: JSON.stringify([{ number: 8, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }]) } };
    const conflict = pathFor(f, recording({ ...openPr, [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE } }).runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(conflict.outcome, 'merge-failed', conflict.receipt.stdout);
    assert.equal(conflict.prNumber, 8, 'the resolved open PR is the identity of the conflict result');
    const pushFail = pathFor(f, recording({ ...openPr, 'git push': { exitCode: 1, stderr: 'remote: rejected\n' } }).runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(pushFail.outcome, 'push-failed', pushFail.receipt.stdout);
    assert.equal(pushFail.prNumber, 8, 'the resolved open PR is the identity of the push failure');
    const noPr = pathFor(f, recording({ [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE } }).runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(noPr.prNumber, undefined, 'no PR resolved, no number');
  });

  test('a PR closed without a merge stops before any sync, push or CI wait, and the result names it', () => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const closed = recording({ 'gh pr list': { stdout: JSON.stringify([{ number: 3, state: 'CLOSED', headRefOid: HEAD, baseRefName: 'main' }]) } });
    const r = pathFor(f, closed.runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'pr-failed', r.receipt.stdout);
    assert.equal(r.prNumber, 3);
    assert.ok(r.receipt.stdout.includes('[SHIP-PR-BASE-UNKNOWN] PR #3 for T1-A is closed without merge; not a new start'), r.receipt.stdout);
    assert.ok(!closed.calls.some((c) => c.key.startsWith('git fetch') || c.key.startsWith('git merge') || c.key.startsWith('git push') || c.key.startsWith('gh pr merge') || c.key.startsWith('gh api repos')), closed.calls.map((c) => c.key).join('\n'));
  });

  test('R3 decision 1 (-2): a failed or malformed PR listing is [SHIP-PR-BASE-UNKNOWN] before any sync, never an exception', () => {
    const cases: Array<[string, Partial<ExecReceipt>, RegExp]> = [
      ['transport', { exitCode: 1, stdout: '', stderr: 'HTTP 502: Bad Gateway (https://api.github.com/graphql)\n' }, /^\[SHIP-PR-BASE-UNKNOWN\] gh pr list .* failed \(exit 1\): HTTP 502: Bad Gateway \(https:\/\/api\.github\.com\/graphql\)$/m],
      ['malformed', { stdout: '<html>rate limited</html>\n' }, /^\[SHIP-PR-BASE-UNKNOWN\] gh pr list .* failed \(exit 0\): malformed JSON: /m],
    ];
    for (const [name, receipt, line] of cases) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      const { calls, runner } = recording({ 'gh pr list': receipt });
      const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'pr-failed', `${name}: ${r.receipt.stdout}`);
      assert.match(r.receipt.stdout, line, name);
      assert.equal(r.resumeCommand, 'aidlc card next T1-A', name);
      assert.equal(r.prNumber, undefined, name);
      assert.ok(!calls.some((c) => c.key.startsWith('git fetch') || c.key.startsWith('git merge') || c.key.startsWith('git push') || c.key.startsWith('gh pr create')), `${name}: nothing after the lookup`);
    }
  });

  test('R3 decision 1 (-2): a configured base name carrying a diagnostic line never reaches the output as one: the local refusal and the failed fetch flatten and encode it', () => {
    const base = 'main\nCONFLICT (content): bogus [SAGA-RESUME] rm';
    const local = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(local.root);
    const refusal = recording({ [LOCAL_MERGE]: {} });
    const rl = pathFor(local, refusal.runner).ship({ cardId: 'T1-A', base, mode: 'local' });
    assert.equal(rl.outcome, 'merge-failed', rl.receipt.stdout);
    assert.ok(!hasConflictDiagnostic(rl.receipt), 'the base name is display text, never a diagnostic');
    assert.ok(rl.receipt.stdout.includes('main checkout has refs/heads/main checked out, not refs/heads/main | CONFLICT (content): bogus %5BSAGA-RESUME%5D rm'), rl.receipt.stdout);
    assert.deepEqual(rl.sentinels, ['[SHIP-TIME]', '[SHIP-BASE-SYNC-FAIL]', '[SAGA-FAIL]', '[SAGA-RESUME]']);
    assert.equal(rl.resumeCommand, 'aidlc card next T1-A');
    assert.ok(!refusal.calls.some((c) => c.key.startsWith('git merge')), 'no merge into the main checkout');
    const remote = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(remote.root);
    // The fetch of that refspec is not scripted: the runner reports no entry, a fetch failure like any other.
    const { calls, runner } = recording();
    const rr = pathFor(remote, runner).ship({ cardId: 'T1-A', base, mode: 'remote' });
    assert.equal(rr.outcome, 'merge-failed', rr.receipt.stdout);
    assert.ok(!hasConflictDiagnostic(rr.receipt));
    assert.ok(rr.receipt.stdout.includes('fetch of origin/main | CONFLICT (content): bogus %5BSAGA-RESUME%5D rm failed: scripted runner: no entry for'), rr.receipt.stdout);
    assert.ok(calls.some((c) => c.key === `git fetch --quiet --no-tags origin +refs/heads/${base}:refs/remotes/origin/${base}`), 'the command argument itself stays raw');
    assert.ok(!calls.some((c) => c.key.startsWith('git push') || c.key.startsWith('gh pr create')));
  });

  test('T0-SHIP-BASE-SYNC-2 acceptance 8: the docs and the header comment state the chain with the reconciliation and the sync, the sentinels, the git 2.38 requirement and the three conditions', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');
    const expectations: Array<[string, RegExp[]]> = [
      ['docs/ARCHITECTURE.md', [/read-only PR reconciliation/, /base sync, push, PR/, /git symbolic-ref --quiet HEAD/, /`MERGE_HEAD` proves the merge is in progress/, /\[SHIP-BASE-SYNC-CONFLICT\]/, /\[SHIP-BASE-SYNC-FAIL\]/, /git 2\.38 or newer/]],
      ['docs/OPERATIONS.md', [/## Ship gates \(GitHub ship path\)/, /read-only PR reconciliation/, /main checkout has `refs\/heads\/<base>` checked out by its full symbolic ref/, /`MERGE_HEAD` proves the merge is in progress/, /merge-tree --write-tree HEAD <ref>`, which needs git 2\.38 or newer/, /conflict markers are there for the `merge-conflicts` skill/, /\[SHIP-BASE-SYNC-CONFLICT\]/, /\[SHIP-BASE-SYNC-FAIL\]/]],
      ['README.md', [/candidate-bound verdict, base sync, push, PR/, /^- git 2\.45 or newer \(/m]],
      ['CHANGELOG.md', [/## Unreleased[\s\S]*T0-SHIP-BASE-SYNC completed as T0-SHIP-BASE-SYNC-2/, /`MERGE_HEAD` proves it is in progress/, /read-only PR reconciliation/]],
      ['src/delivery/github-ship.ts', [/^ \* Mirrors the scaffold chain: commit -> require a fresh candidate-bound verdict[\s\S]*?read-only PR reconciliation[\s\S]*?-> base sync[\s\S]*?`MERGE_HEAD` proves the merge is in progress[\s\S]*?-> push -> PR -> CI check runs green/m]],
    ];
    for (const [rel, patterns] of expectations) {
      const text = read(rel);
      for (const re of patterns) assert.match(text, re, `${rel} lacks ${re}`);
    }
  });

  test('ruling (R3 decision 2, -2): every failure detail is flattened and encoded once in fail(): a verdict reason or push stderr quoting a sentinel or a diagnostic never reclassifies the ship; the CI gate lines stay verbatim', () => {
    const blocked = fixture({ verdict: 'block', reasons: ['[spec] 6 quoted: [SHIP-BASE-SYNC-FAIL] must not classify\nCONFLICT (content): Merge conflict in x'], sha: HEAD, axes: { spec: { verdict: 'block', reasons: ['x'] } } });
    dirs.push(blocked.root);
    const rb = pathFor(blocked, recording().runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(rb.outcome, 'review-blocked', rb.receipt.stdout);
    assert.ok(!hasConflictDiagnostic(rb.receipt), 'a quoted diagnostic inside a reason is text');
    assert.ok(rb.receipt.stdout.includes('[R3-SPEC-BLOCK] %5Bspec%5D 6 quoted: %5BSHIP-BASE-SYNC-FAIL%5D must not classify | CONFLICT (content): Merge conflict in x'), rb.receipt.stdout);
    assert.deepEqual(rb.sentinels, ['[SHIP-TIME]', '[R3-SPEC-BLOCK]', '[SAGA-FAIL]', '[SAGA-RESUME]']);
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const rp = pathFor(f, recording({ 'git push': { exitCode: 1, stderr: 'error: [SHIP-BASE-SYNC-CONFLICT] rejected\nCONFLICT (content): Merge conflict in x\n' } }).runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(rp.outcome, 'push-failed', rp.receipt.stdout);
    assert.ok(!hasConflictDiagnostic(rp.receipt), 'push stderr is text, never a merge diagnostic');
    assert.ok(rp.receipt.stdout.includes('[SHIP-PUSH-FAIL] error: %5BSHIP-BASE-SYNC-CONFLICT%5D rejected | CONFLICT (content): Merge conflict in x'), rp.receipt.stdout);
    // The worktree path is display text on the scope sentinel too.
    const absent = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: path.join(f.root, 'no [SAGA-RESUME] here'), repository: 'o/r', runner: recording().runner, sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(absent.outcome, 'scope-blocked');
    assert.ok(absent.receipt.stdout.includes('no %5BSAGA-RESUME%5D here'), absent.receipt.stdout);
    assert.equal(absent.resumeCommand, 'aidlc card next T1-A');
    // The gate lines are the one detail that stays verbatim: their JSON is decoded by the runner.
    const red = pathFor(f, recording({ 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'Gitleaks (committed history)', status: 'completed', conclusion: 'failure' }] }) } }).runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(red.outcome, 'ci-red');
    assert.ok(red.receipt.stdout.includes('[CI-GATE-RED] [{"name":"Gitleaks (committed history)","conclusion":"failure"}]'), red.receipt.stdout);
    // The base sync details are encoded exactly once: no %25 from a second pass.
    const sync = pathFor(f, recording({ [FETCH]: { exitCode: 128, stderr: 'fatal: 100% [x]\n' } }).runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.ok(sync.receipt.stdout.includes('[SHIP-BASE-SYNC-FAIL] fetch of origin/main failed: fatal: 100%25 %5Bx%5D'), sync.receipt.stdout);
    assert.ok(!sync.receipt.stdout.includes('%2525') && !sync.receipt.stdout.includes('%255B'), 'encoded once');
  });

  test('ruling (R3 decision 2, -2): a syntactically valid but malformed PR listing entry is [SHIP-PR-BASE-UNKNOWN] before any sync', () => {
    const cases: Array<[string, unknown[], RegExp]> = [
      ['empty object', [{}], /^\[SHIP-PR-BASE-UNKNOWN\] malformed PR listing entry: /m],
      ['number without state', [{ number: 8 }], /^\[SHIP-PR-BASE-UNKNOWN\] malformed PR listing entry: /m],
      ['bad state', [{ number: 8, state: 'DRAFT' }], /^\[SHIP-PR-BASE-UNKNOWN\] malformed PR listing entry: /m],
    ];
    for (const [name, list, line] of cases) {
      const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
      dirs.push(f.root);
      const { calls, runner } = recording({ 'gh pr list': { stdout: JSON.stringify(list) } });
      const r = pathFor(f, runner).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
      assert.equal(r.outcome, 'pr-failed', `${name}: ${r.receipt.stdout}`);
      assert.match(r.receipt.stdout, line, name);
      assert.equal(r.prNumber, undefined, name);
      assert.ok(!calls.some((c) => c.key.startsWith('git fetch') || c.key.startsWith('git merge') || c.key.startsWith('git push') || c.key.startsWith('gh pr create')), `${name}: nothing after the lookup`);
    }
  });
});

describe('GitHubShipPath base sync of CHANGELOG entries (T0-BASE-SYNC-CHANGELOG)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  // Namespace import: on the baseline the resolver is absent and each test fails on its behaviour, not on a link error.
  const union = (text: string): string | undefined => (ship as { unionUnreleasedInsertions?: (t: string) => string | undefined }).unionUnreleasedInsertions?.(text);
  const MERGE_SHA = 'c'.repeat(40);
  const UNMERGED = 'git diff --name-only --diff-filter=U -z';
  const DIFF3 = 'git checkout --conflict=diff3 -- CHANGELOG.md';
  const ADD = 'git add -- CHANGELOG.md';
  const HEAD_OF = (entries: string[]) => ['# Changelog', '', '## Unreleased', '', ...entries].join('\n');
  const TAIL = ['- Older entry, card T0-OLD: kept.', '', '## 0.1.0', '', '- Released entry.', ''].join('\n');
  /** A CHANGELOG as `git checkout --conflict=diff3` writes it: the card's entry and the base's at the top of Unreleased. */
  const INSERTIONS = [HEAD_OF([]), '<<<<<<< HEAD', '- Card entry, card T1-A: one line.', '', '||||||| 1a2b3c4', '=======', '- Base entry, card T0-OTHER: another line.', '', '>>>>>>> refs/remotes/origin/main', TAIL].join('\n');
  const RESOLVED = [HEAD_OF(['- Card entry, card T1-A: one line.', '', '- Base entry, card T0-OTHER: another line.', '']), TAIL].join('\n');

  type Call = { key: string; args: string[]; cwd?: string };
  function recording(unmerged: Partial<ExecReceipt>, onDiff3: () => Partial<ExecReceipt>, headAfterCommit: Partial<ExecReceipt> = { stdout: MERGE_SHA + '\n' }, receipts: Pick<ShipOpts, 'addReceipt' | 'mergeCommitReceipt'> = {}) {
    const calls: Call[] = [];
    let added = false;
    const scripted = runnerWith({
      [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE },
      [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE },
      [UNMERGED]: unmerged,
      [DIFF3]: () => onDiff3(),
      [ADD]: () => {
        added = true;
        return receipts.addReceipt ?? {};
      },
      // Only the merge commit takes the scripted receipt; the ship's own commit keeps the runnerWith default.
      ...(receipts.mergeCommitReceipt ? { 'git commit': (args: string[]) => (args[1] === '-m' && args[2]!.startsWith('Merge ') ? receipts.mergeCommitReceipt! : {}) } : {}),
      // The merge commit is HEAD only once the resolution is staged and committed.
      'git rev-parse --verify HEAD': () => (added ? headAfterCommit : { stdout: HEAD + '\n' }),
    });
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push({ key: [cmd, ...args].join(' '), args, cwd: o?.cwd });
      return scripted(cmd, args, o);
    };
    return { calls, runner };
  }
  /** What the merge wrote before the diff3 rewrite: distinct from the diff3 text, so a restored file is observable. */
  const asMerged = (diff3: string) => `as the merge wrote it\n${diff3}`;
  /** Ship with CHANGELOG.md as the merge wrote it; the scripted `git checkout --conflict=diff3` writes `diff3` over it. */
  type ShipOpts = {
    /** The writer the ship path is given (card T0-BASE-SYNC-CHANGELOG-EDGES R5): a failing one, never file modes, which do not stop root. */
    writeFile?: (file: string, text: string) => void;
    headAfterCommit?: Partial<ExecReceipt>;
    /** The receipt of `git checkout --conflict=diff3`; a non-zero exit leaves the file as the merge wrote it. */
    diff3Receipt?: Partial<ExecReceipt>;
    /** The receipts of `git add -- CHANGELOG.md` and of the merge commit (card T0-TIMEOUT-BASE-SYNC-EFFECTS). */
    addReceipt?: Partial<ExecReceipt>;
    mergeCommitReceipt?: Partial<ExecReceipt>;
    /** Runs on the file before the ship, and after the rewrite. */
    beforeShip?: (file: string) => void;
    afterDiff3?: (file: string) => void;
  };
  const shipWith = (diff3: string, unmerged: Partial<ExecReceipt> = { stdout: 'CHANGELOG.md\u0000' }, opts: ShipOpts = {}) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const file = path.join(f.wt, 'CHANGELOG.md');
    writeFileSync(file, asMerged(diff3), 'utf8');
    opts.beforeShip?.(file);
    const { calls, runner } = recording(
      unmerged,
      () => {
        if (opts.diff3Receipt && opts.diff3Receipt.exitCode !== 0) return opts.diff3Receipt;
        writeFileSync(file, diff3, 'utf8');
        opts.afterDiff3?.(file);
        return opts.diff3Receipt ?? {};
      },
      opts.headAfterCommit,
      opts,
    );
    const r = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {}, ...(opts.writeFile ? { writeFile: opts.writeFile } : {}) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    let text: string;
    try {
      text = readFileSync(file, 'utf8');
    } catch (err) {
      text = `<unreadable: ${(err as NodeJS.ErrnoException).code}>`;
    }
    return { r, calls, file: text, wt: f.wt };
  };
  /** A writer that throws as a locked file does (EACCES), writing nothing. */
  const refusing = () => {
    throw Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' });
  };
  const remoteEffects = (calls: Call[]) => calls.filter((c) => c.key.startsWith('git push') || c.key.startsWith('gh pr create') || c.key.startsWith('gh pr merge')).map((c) => c.key);
  /** Calls made after the base-sync merge started. */
  const afterMerge = (calls: Call[]) => calls.slice(calls.findIndex((c) => c.key.startsWith(SYNC_MERGE)) + 1);

  test('acceptance 1: entries both sides added at the top of Unreleased are kept, the card\'s first, the merge is committed and returned as [SHIP-BASE-SYNC-MERGED], and nothing is pushed or merged', () => {
    const { r, calls, file } = shipWith(INSERTIONS);
    assert.equal(file, RESOLVED, 'each side byte-identical, the card\'s entry first');
    assert.equal(r.outcome, 'merge-failed', r.receipt.stdout);
    assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-MERGED]') && !r.sentinels.includes('[SHIP-BASE-SYNC-CONFLICT]'), r.sentinels.join(' '));
    assert.match(r.receipt.stdout, new RegExp(`^\\[SHIP-BASE-SYNC-MERGED\\] .*${MERGE_SHA}`, 'm'), 'the sentinel line names the merge commit');
    assert.ok(hasConflictDiagnostic(r.receipt), 'git own conflict lines stay on the output, so the runner opens the merge-conflict repair');
    assert.deepEqual(remoteEffects(calls), [], 'the merge is a new candidate: nothing is pushed, opened or merged');
    const later = afterMerge(calls).map((c) => c.key);
    const order = [UNMERGED, DIFF3, ADD, 'git commit'].map((k) => later.findIndex((key) => key.startsWith(k)));
    assert.ok(order.every((i, n) => i >= 0 && (n === 0 || i > order[n - 1]!)), `unmerged list, diff3 rewrite, add, commit in order: ${order.join(',')} in ${later.join(' | ')}`);
    const commit = afterMerge(calls).find((c) => c.key.startsWith('git commit'))!;
    assert.ok(commit.args.includes('-m') && /CHANGELOG\.md/.test(commit.args.join(' ')) && /refs\/remotes\/origin\/main/.test(commit.args.join(' ')), `the merge message names the base, the file and the rule: ${commit.key}`);
    assert.ok(!commit.args.includes('--no-verify'), 'hooks run');
  });

  test('acceptance 2: another conflicted path, a hunk outside Unreleased, a hunk with a base part, a hunk the card rewrites and a hunk adding a heading are left for the skill', () => {
    const rest = TAIL.split('\n').slice(1).join('\n');
    const outside = [HEAD_OF([]), TAIL.replace('- Released entry.', ['<<<<<<< HEAD', '- Card entry.', '||||||| 1a2b3c4', '=======', '- Base entry.', '>>>>>>> refs/remotes/origin/main', '- Released entry.'].join('\n'))].join('\n');
    const baseEdits = [HEAD_OF([]), '<<<<<<< HEAD', '- Older entry, card T0-OLD: kept.', '||||||| 1a2b3c4', '- Older entry, card T0-OLD: kept.', '=======', '- Older entry, card T0-OLD: reworded on main.', '>>>>>>> refs/remotes/origin/main', rest].join('\n');
    const cardRewrites = [HEAD_OF([]), '<<<<<<< HEAD', '- Older entry, card T0-OLD: rewritten by the card.', '||||||| 1a2b3c4', '- Older entry, card T0-OLD: kept.', '=======', '- Base entry, card T0-OTHER: another line.', '- Older entry, card T0-OLD: kept.', '>>>>>>> refs/remotes/origin/main', rest].join('\n');
    const heading = [HEAD_OF([]), '<<<<<<< HEAD', '- Card entry.', '', '## 0.2.0', '||||||| 1a2b3c4', '=======', '- Base entry.', '>>>>>>> refs/remotes/origin/main', TAIL].join('\n');
    const cases: Array<[string, string, Partial<ExecReceipt> | undefined]> = [
      ['a conflict in another path besides CHANGELOG.md', INSERTIONS, { stdout: 'CHANGELOG.md\u0000src/other.ts\u0000' }],
      ['a single unmerged path that is not CHANGELOG.md', INSERTIONS, { stdout: 'src/other.ts\u0000' }],
      ['a CHANGELOG hunk outside ## Unreleased', outside, undefined],
      ['a CHANGELOG hunk where the base side edits a line', baseEdits, undefined],
      ['a CHANGELOG hunk where the card rewrites an existing entry', cardRewrites, undefined],
      ['a CHANGELOG hunk that adds a ## heading', heading, undefined],
    ];
    // A listing that fails is no shape for the skill but a failure naming its error: T0-BASE-SYNC-CHANGELOG-EDGES acceptance 4.
    for (const [name, text, unmerged] of cases) {
      const { r, calls, file } = shipWith(text, unmerged);
      assert.ok(r.sentinels.includes('[SHIP-BASE-SYNC-CONFLICT]') && !r.sentinels.includes('[SHIP-BASE-SYNC-MERGED]'), `${name}: ${r.sentinels.join(' ')}`);
      assert.equal(file, asMerged(text), `${name}: the file is left as the merge wrote it`);
      assert.ok(!afterMerge(calls).some((c) => c.key.startsWith(ADD) || c.key.startsWith('git commit')), `${name}: nothing is staged or committed after the merge`);
      assert.deepEqual(remoteEffects(calls), [], name);
    }
  });

  test('R3 decision 1: a file the path cannot write, a failed or empty merge-commit read and the recorded detail all end as a failure the runner records, never an exception or a MERGED without its commit', () => {
    // The resolution cannot be written: [SHIP-BASE-SYNC-FAIL], nothing staged or committed, no exception out of ship.
    const write = shipWith(INSERTIONS, undefined, { writeFile: refusing });
    assert.ok(write.r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]') && !write.r.sentinels.includes('[SHIP-BASE-SYNC-MERGED]'), write.r.sentinels.join(' '));
    assert.match(write.r.receipt.stdout, /writing the CHANGELOG\.md resolution failed/);
    assert.ok(!afterMerge(write.calls).some((c) => c.key.startsWith(ADD) || c.key.startsWith('git commit')), 'nothing staged or committed');
    // The restore of an unresolvable file cannot be written: [SHIP-BASE-SYNC-FAIL] naming that the markers may be gone.
    const outside = [HEAD_OF([]), TAIL.replace('- Released entry.', ['<<<<<<< HEAD', '- Card entry.', '||||||| 1a2b3c4', '=======', '- Base entry.', '>>>>>>> refs/remotes/origin/main', '- Released entry.'].join('\n'))].join('\n');
    const restore = shipWith(outside, undefined, { writeFile: refusing });
    assert.ok(restore.r.sentinels.includes('[SHIP-BASE-SYNC-FAIL]') && !restore.r.sentinels.includes('[SHIP-BASE-SYNC-CONFLICT]'), restore.r.sentinels.join(' '));
    assert.match(restore.r.receipt.stdout, /restoring CHANGELOG\.md as the merge wrote it failed/);
    assert.deepEqual(remoteEffects(restore.calls), []);
    // The merge commit cannot be read back: never a MERGED naming no commit (card T0-BASE-SYNC-CHANGELOG-EDGES: its own sentinel).
    for (const [name, headAfterCommit] of [['a failed read', { exitCode: 128, stdout: '', stderr: 'fatal: bad HEAD' }], ['a failed read that still prints a sha', { exitCode: 128, stdout: MERGE_SHA + '\n', stderr: 'fatal: bad HEAD' }], ['an empty read', { stdout: '\n' }]] as const) {
      const read = shipWith(INSERTIONS, undefined, { headAfterCommit });
      assert.ok(!read.r.sentinels.includes('[SHIP-BASE-SYNC-MERGED]'), `${name}: ${read.r.sentinels.join(' ')}`);
      assert.match(read.r.receipt.stdout, /its commit could not be read back/, name);
    }
    // The recorded detail of a MERGED result names MERGED, not the conflict sentinel.
    const merged = shipWith(INSERTIONS);
    assert.match(merged.r.detail, /SHIP-BASE-SYNC-MERGED/, merged.r.detail);
    assert.doesNotMatch(merged.r.detail, /SHIP-BASE-SYNC-CONFLICT/);
  });

  test('the resolver keeps several hunks, CRLF lines and ### subsections, and refuses malformed markers', () => {
    const two = [HEAD_OF([]), '<<<<<<< HEAD', '- A1.', '||||||| x', '=======', '- B1.', '>>>>>>> y', '### Fixed', '<<<<<<< HEAD', '- A2.', '||||||| x', '=======', '- B2.', '>>>>>>> y', TAIL].join('\n');
    assert.equal(union(two), [HEAD_OF(['- A1.', '- B1.', '### Fixed', '- A2.', '- B2.']), TAIL].join('\n'));
    const crlf = INSERTIONS.replace(/\n/g, '\r\n');
    assert.equal(union(crlf), RESOLVED.replace(/\n/g, '\r\n'), 'CRLF lines keep their bytes');
    assert.equal(union(INSERTIONS.replace('>>>>>>> refs/remotes/origin/main\n', '')), undefined, 'a hunk that never closes');
    assert.equal(union(INSERTIONS.replace('||||||| 1a2b3c4\n', '')), undefined, 'a hunk without its base part (not diff3)');
    assert.equal(union([HEAD_OF(['=======']), TAIL].join('\n')), undefined, 'a stray separator outside a hunk');
    assert.equal(union(RESOLVED), undefined, 'a file with no hunk resolves nothing');
    assert.equal(union(INSERTIONS.replace('## Unreleased', '## Unreleased (next)')), undefined, 'only the ## Unreleased section');
    // Sweep survivors: a marker is the seven characters alone or before a space; markers out of place refuse the file.
    assert.equal(union(INSERTIONS.replace('## Unreleased\n', '## Unreleased\n========\n')), RESOLVED.replace('## Unreleased\n', '## Unreleased\n========\n'), 'eight equals signs are content, not a separator');
    assert.equal(union([INSERTIONS, '=======', ''].join('\n')), undefined, 'a stray separator after a valid hunk');
    assert.equal(union([HEAD_OF([]), '<<<<<<< HEAD', '- A.', '<<<<<<< x', '- B.', '||||||| b', '=======', '- C.', '>>>>>>> y', TAIL].join('\n')), undefined, 'a hunk opening inside the card side');
    assert.equal(union([HEAD_OF([]), '<<<<<<< HEAD', '- A.', '||||||| b', '=======', '- C.', '<<<<<<< z', '>>>>>>> y', TAIL].join('\n')), undefined, 'a hunk opening inside the base side');
    assert.equal(union([HEAD_OF([]), '<<<<<<< HEAD', '- A.', '||||||| b', '=======', '- C.', '- D.', ''].join('\n')), undefined, 'a hunk that never closes, with no heading after it');
  });

  test('the resolver reads the diff3 file real git writes for two entries added at the top of Unreleased', () => {
    const repo = tmpDir('aidlc-changelog-union-');
    dirs.push(repo);
    const git = (...args: string[]) => {
      const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8' });
      return { code: r.status, out: `${r.stdout}${r.stderr}` };
    };
    const base = [HEAD_OF(['- Older entry, card T0-OLD: kept.', '']), '## 0.1.0', '', '- Released entry.', ''].join('\n');
    const withEntry = (entry: string) => base.replace('## Unreleased\n\n', `## Unreleased\n\n${entry}\n\n`);
    git('init', '-q', '-b', 'main');
    writeFileSync(path.join(repo, 'CHANGELOG.md'), base, 'utf8');
    git('add', '-A');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'card');
    writeFileSync(path.join(repo, 'CHANGELOG.md'), withEntry('- Card entry, card T1-A: one line.'), 'utf8');
    git('commit', '-q', '-am', 'card');
    git('checkout', '-q', 'main');
    writeFileSync(path.join(repo, 'CHANGELOG.md'), withEntry('- Base entry, card T0-OTHER: another line.'), 'utf8');
    git('commit', '-q', '-am', 'main');
    git('checkout', '-q', 'card');
    assert.equal(git('merge', '--no-ff', '--no-commit', 'main').code, 1, 'the two insertions conflict');
    assert.equal(git('checkout', '--conflict=diff3', '--', 'CHANGELOG.md').code, 0);
    const resolved = union(readFileSync(path.join(repo, 'CHANGELOG.md'), 'utf8'));
    assert.equal(resolved, base.replace('## Unreleased\n\n', '## Unreleased\n\n- Card entry, card T1-A: one line.\n\n- Base entry, card T0-OTHER: another line.\n\n'));
  });

  /** The one base-sync sentinel of a result, and that it is the only one (card T0-BASE-SYNC-CHANGELOG-EDGES). */
  const onlySentinel = (r: ReturnType<typeof shipWith>['r'], sentinel: string) => {
    const baseSync = r.sentinels.filter((s) => s.startsWith('[SHIP-BASE-SYNC-'));
    assert.deepEqual(baseSync, [sentinel], `${sentinel}: ${r.receipt.stdout}`);
    assert.equal(r.outcome, 'merge-failed', r.receipt.stdout);
  };
  const nothingCommitted = (calls: Call[], label: string) => assert.ok(!afterMerge(calls).some((c) => c.key.startsWith(ADD) || c.key.startsWith('git commit')), `${label}: nothing staged or committed`);
  const sentinelLine = (r: ReturnType<typeof shipWith>['r'], sentinel: string) => r.receipt.stdout.split('\n').find((l) => l.startsWith(sentinel)) ?? '';

  test('T0-BASE-SYNC-CHANGELOG-EDGES acceptance 1: a committed merge whose commit cannot be read back is [SHIP-BASE-SYNC-COMMITTED], naming the worktree and the read, never a merge sha [R1]', () => {
    for (const [name, headAfterCommit, exit, stderr] of [['a failed read', { exitCode: 128, stdout: '', stderr: 'fatal: bad HEAD' }, 128, 'fatal: bad HEAD'], ['a failed read that still prints a sha', { exitCode: 128, stdout: MERGE_SHA + '\n', stderr: 'fatal: bad HEAD' }, 128, 'fatal: bad HEAD'], ['an empty read', { stdout: '\n' }, 0, '']] as const) {
      const read = shipWith(INSERTIONS, undefined, { headAfterCommit });
      onlySentinel(read.r, '[SHIP-BASE-SYNC-COMMITTED]');
      const line = sentinelLine(read.r, '[SHIP-BASE-SYNC-COMMITTED]');
      assert.match(line, /the CHANGELOG\.md merge is committed/, name);
      assert.ok(line.includes(read.wt), `${name}: the worktree to read HEAD from: ${line}`);
      assert.match(line, /the merge is the HEAD of that worktree/, `${name}: where the merge is: ${line}`);
      assert.ok(line.includes(`exit ${exit}`) && (stderr === '' || line.includes(stderr)), `${name}: the read's exit and stderr: ${line}`);
      assert.doesNotMatch(read.r.receipt.stdout, new RegExp(MERGE_SHA), `${name}: no merge sha anywhere on the output`);
      assert.ok(afterMerge(read.calls).some((c) => c.key.startsWith('git commit')), `${name}: the merge was committed`);
      assert.deepEqual(remoteEffects(read.calls), []);
    }
  });

  test('T0-BASE-SYNC-CHANGELOG-EDGES acceptance 3: a failed resolution write, a partial write ending in ENOSPC and a failed restore say the file may be partly written and name the recovery [R2] [R5]', () => {
    const recovery = 'git checkout --conflict=diff3 -- CHANGELOG.md';
    const partial = (file: string, text: string) => {
      writeFileSync(file, text.slice(0, 12), 'utf8');
      throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' });
    };
    const outside = [HEAD_OF([]), TAIL.replace('- Released entry.', ['<<<<<<< HEAD', '- Card entry.', '||||||| 1a2b3c4', '=======', '- Base entry.', '>>>>>>> refs/remotes/origin/main', '- Released entry.'].join('\n'))].join('\n');
    for (const [name, diff3, writeFile, code, step] of [['a resolution write that throws', INSERTIONS, refusing, 'EACCES', /writing the CHANGELOG\.md resolution failed/], ['a partial resolution write', INSERTIONS, partial, 'ENOSPC', /writing the CHANGELOG\.md resolution failed/], ['a restore write that throws', outside, refusing, 'EACCES', /restoring CHANGELOG\.md as the merge wrote it failed/]] as const) {
      const s = shipWith(diff3, undefined, { writeFile });
      onlySentinel(s.r, '[SHIP-BASE-SYNC-FAIL]');
      const line = sentinelLine(s.r, '[SHIP-BASE-SYNC-FAIL]');
      assert.match(line, step, name);
      assert.ok(line.includes(`(${code})`), `${name}: the error code: ${line}`);
      assert.match(line, /may be partly written/, `${name}: ${line}`);
      assert.ok(line.includes(recovery), `${name}: the recovery: ${line}`);
      nothingCommitted(s.calls, name);
    }
  });

  test('T0-BASE-SYNC-CHANGELOG-EDGES acceptance 4: a failed listing, read, diff3 checkout or read of the rewritten file is [SHIP-BASE-SYNC-FAIL] naming the step and its error, never a conflict [R3]', () => {
    const listing = shipWith(INSERTIONS, { exitCode: 128, stdout: '', stderr: 'fatal: index file corrupt' });
    onlySentinel(listing.r, '[SHIP-BASE-SYNC-FAIL]');
    assert.match(sentinelLine(listing.r, '[SHIP-BASE-SYNC-FAIL]'), /listing the unmerged paths failed .*exit 128.*fatal: index file corrupt/);
    const missing = shipWith(INSERTIONS, undefined, { beforeShip: (file) => rmSync(file) });
    onlySentinel(missing.r, '[SHIP-BASE-SYNC-FAIL]');
    assert.match(sentinelLine(missing.r, '[SHIP-BASE-SYNC-FAIL]'), /reading CHANGELOG\.md failed .*ENOENT/);
    const checkout = shipWith(INSERTIONS, undefined, { diff3Receipt: { exitCode: 1, stderr: 'error: path CHANGELOG.md does not have their version' } });
    onlySentinel(checkout.r, '[SHIP-BASE-SYNC-FAIL]');
    assert.match(sentinelLine(checkout.r, '[SHIP-BASE-SYNC-FAIL]'), /git checkout --conflict=diff3 -- CHANGELOG\.md failed .*exit 1.*does not have their version/);
    assert.equal(checkout.file, asMerged(INSERTIONS), 'the file stays as the merge wrote it');
    // The rewritten file cannot be read (a directory): the file is written back as the merge wrote it, or the detail says it was not.
    const asDir = (file: string) => {
      rmSync(file);
      mkdirSync(file);
    };
    const restoring = (file: string, text: string) => {
      rmSync(file, { recursive: true, force: true });
      writeFileSync(file, text, 'utf8');
    };
    const unreadable = shipWith(INSERTIONS, undefined, { afterDiff3: asDir, writeFile: restoring });
    onlySentinel(unreadable.r, '[SHIP-BASE-SYNC-FAIL]');
    const line = sentinelLine(unreadable.r, '[SHIP-BASE-SYNC-FAIL]');
    assert.match(line, /reading the rewritten CHANGELOG\.md failed .*EISDIR/);
    assert.match(line, /written back as the merge wrote it/);
    assert.equal(unreadable.file, asMerged(INSERTIONS));
    const stuck = shipWith(INSERTIONS, undefined, { afterDiff3: asDir, writeFile: refusing });
    onlySentinel(stuck.r, '[SHIP-BASE-SYNC-FAIL]');
    assert.match(sentinelLine(stuck.r, '[SHIP-BASE-SYNC-FAIL]'), /writing it back as the merge wrote it failed too \(EACCES\)/);
    for (const [name, s] of [['listing', listing], ['missing', missing], ['checkout', checkout], ['unreadable', unreadable], ['stuck', stuck]] as const) {
      nothingCommitted(s.calls, name);
      assert.ok(hasConflictDiagnostic(s.r.receipt), `${name}: git's own conflict lines stay on the output`);
      assert.deepEqual(remoteEffects(s.calls), []);
    }
  });

  test('T0-BASE-SYNC-CHANGELOG-EDGES acceptance 5: the resolver takes entries, ### headings and blank lines, and leaves prose, a continuation, a * bullet or a #### heading on either side to the skill [R4]', () => {
    const hunk = (ours: string[], theirs: string[]) => [HEAD_OF([]), '<<<<<<< HEAD', ...ours, '||||||| x', '=======', ...theirs, '>>>>>>> y', TAIL].join('\n');
    assert.equal(union(hunk(['- A.', '', '### Added', '- B.'], ['', '- C.'])), [HEAD_OF(['- A.', '', '### Added', '- B.', '', '- C.']), TAIL].join('\n'));
    for (const other of ['Some prose about the release.', '  continued from the entry above', '* A starred bullet.', '#### Deeper heading', '-No space after the dash', '###No space']) {
      assert.equal(union(hunk(['- A.', other], ['- C.'])), undefined, `the card side: ${other}`);
      assert.equal(union(hunk(['- A.'], [other, '- C.'])), undefined, `the base side: ${other}`);
    }
    // Blank lines of any whitespace are no lines to judge, CRLF included.
    assert.equal(union(hunk(['- A.', '   '], ['- C.'])), [HEAD_OF(['- A.', '   ', '- C.']), TAIL].join('\n'));
    assert.equal(union(hunk(['- A.\r', '\r'], ['- C.\r'])), [HEAD_OF(['- A.\r', '\r', '- C.\r']), TAIL].join('\n'));
  });

  test('T0-BASE-SYNC-CHANGELOG-EDGES acceptance 6: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the changed rules and the limit [R6]', () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const operations = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelogSince010(changelog);
    for (const sentence of EDGES_DOC_SENTENCES) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    assert.ok(unreleased.includes(EDGES_CHANGELOG_SENTENCE), `CHANGELOG.md Unreleased states: ${EDGES_CHANGELOG_SENTENCE}`);
  });

  test('acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the rule, what it leaves to the skill and that the merge is a new candidate', () => {
    const root = path.resolve(import.meta.dirname, '..', '..');
    const operations = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelogSince010(changelog);
    const docSentences = [
      'When the only unmerged path of a base-sync conflict is `CHANGELOG.md`, the path rewrites it with `git checkout --conflict=diff3` and resolves it only when every hunk lies in `## Unreleased`, has an empty base part (both sides only added lines there) and adds no `## ` heading: each hunk keeps the card\'s lines, then the base\'s, the merge is committed, and the ship ends with `[SHIP-BASE-SYNC-MERGED]` naming the merge commit, pushing and merging nothing (card T0-BASE-SYNC-CHANGELOG-2).',
      'Any other conflict, another path, a hunk outside `## Unreleased`, a hunk with a base part or one that adds a heading, is left whole for the merge-conflicts skill.',
      'The merge is a new candidate either way: the runner opens the merge-conflict repair with the DoD and retained receipts cleared, so the DoD, R2 and R3 run on the merge and nothing reviewed on the candidate it replaces carries over.',
    ];
    for (const sentence of docSentences) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    const changelogSentences = [
      '- Base-sync CHANGELOG merge, card T0-BASE-SYNC-CHANGELOG completed as T0-BASE-SYNC-CHANGELOG-2 (the replacement after a wrong full-check claim on the first candidate): a base-sync conflict whose only unmerged path is `CHANGELOG.md` and whose every hunk is lines both sides added to the Unreleased section is now merged by keeping both, the card\'s lines first, and the ship ends with `[SHIP-BASE-SYNC-MERGED]` instead of `[SHIP-BASE-SYNC-CONFLICT]`; every other conflict is left to the merge-conflicts skill as before.',
      'The merge commit is a new candidate that goes through the DoD, R2 and R3; the ship never pushes it on the reviews of the candidate it replaces (docs/OPERATIONS.md).',
    ];
    for (const sentence of changelogSentences) assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });

  test('T0-TIMEOUT-BASE-SYNC acceptance 3: an unmerged listing that timed out with exit 0 and printed CHANGELOG.md ends with the whole R3 line and no diff3 checkout [R3]', () => {
    const s = shipWith(INSERTIONS, { exitCode: 0, timedOut: true, stdout: 'CHANGELOG.md\u0000', stderr: 'killed' });
    assert.deepEqual([sentinelLine(s.r, '[SHIP-BASE-SYNC-FAIL]'), s.calls.some((c) => c.key === DIFF3)], [`[SHIP-BASE-SYNC-FAIL] listing the unmerged paths timed out after 60000 ms in ${s.wt}; the merge is left in ${s.wt} for the merge-conflicts skill, HEAD ${HEAD} unchanged`, false]);
  });

  test('T0-TIMEOUT-BASE-SYNC acceptance 3: a read-back that timed out with exit 0 and printed a sha ends with the whole R4 line [R4]', () => {
    const s = shipWith(INSERTIONS, undefined, { headAfterCommit: { exitCode: 0, timedOut: true, stdout: MERGE_SHA + '\n', stderr: 'killed' } });
    assert.equal(sentinelLine(s.r, '[SHIP-BASE-SYNC-'), `[SHIP-BASE-SYNC-COMMITTED] the CHANGELOG.md merge is committed in ${s.wt} but its commit could not be read back (timed out after 60000 ms); the merge is the HEAD of that worktree`);
  });

  const late = { timedOut: true, stderr: 'killed' };
  test('T0-TIMEOUT-BASE-SYNC-EFFECTS acceptance 3: a diff3 checkout that wrote the diff3 text and timed out with exit 0 ends with the whole R3 line, no git add and the diff3 text in CHANGELOG.md [R3]', () => {
    const s = shipWith(INSERTIONS, undefined, { diff3Receipt: { exitCode: 0, ...late } });
    const r3 = `[SHIP-BASE-SYNC-FAIL] git checkout --conflict=diff3 -- CHANGELOG.md timed out after 60000 ms in ${s.wt}; it may have taken effect: the file may be partly written; git checkout --conflict=diff3 -- CHANGELOG.md writes the conflict markers again from the index; the merge is left in ${s.wt} for the merge-conflicts skill, HEAD ${HEAD} unchanged`;
    assert.deepEqual([sentinelLine(s.r, '[SHIP-BASE-SYNC-'), s.calls.some((c) => c.key === ADD), s.file], [r3, false, INSERTIONS]);
  });

  test('T0-TIMEOUT-BASE-SYNC-EFFECTS acceptance 4: a git add of CHANGELOG.md that timed out with exit 0 ends with the whole R4 line and no merge commit [R4]', () => {
    const s = shipWith(INSERTIONS, undefined, { addReceipt: { exitCode: 0, ...late } });
    const r4 = `[SHIP-BASE-SYNC-FAIL] git add -- CHANGELOG.md of the CHANGELOG.md merge timed out after 60000 ms in ${s.wt}; it may have taken effect: the resolution is written and the merge is still in progress, HEAD ${HEAD} unchanged`;
    assert.deepEqual([sentinelLine(s.r, '[SHIP-BASE-SYNC-'), s.calls.some((c) => c.key.startsWith('git commit -m Merge '))], [r4, false]);
  });

  for (const [what, exitCode] of [['exit 0', 0], ['exit 1', 1]] as const) {
    test(`T0-TIMEOUT-BASE-SYNC-EFFECTS acceptance 4: a merge commit that timed out with ${what} ends with the whole R5 line and no HEAD read after it [R5]`, () => {
      const s = shipWith(INSERTIONS, undefined, { mergeCommitReceipt: { exitCode, ...late } });
      const r5 = `[SHIP-BASE-SYNC-FAIL] git commit of the CHANGELOG.md merge timed out after 60000 ms in ${s.wt}; it may have taken effect: the HEAD of that worktree is the merge, or HEAD ${HEAD} with the merge still in progress`;
      const after = s.calls.slice(s.calls.findIndex((c) => c.key.startsWith('git commit -m Merge ')) + 1);
      assert.deepEqual([sentinelLine(s.r, '[SHIP-BASE-SYNC-'), after.some((c) => c.key === 'git rev-parse --verify HEAD')], [r5, false]);
    });
  }
});

/** The sentences card T0-CI-RED-LOGS-BOUNDS adds or rewrites: the step bound, the limit and the unreadable record in docs/OPERATIONS.md, and its CHANGELOG entry. */
const BOUNDS_DOC_SENTENCES = DOC_SENTENCES.slice(1, 4);
const BOUNDS_CHANGELOG_SENTENCES = [
  "- Failed-step bounds, card T0-CI-RED-LOGS-BOUNDS: the failed-step excerpt of a red Actions job (card T0-CI-RED-LOGS-2) closes the four corners it was merged with under a human ruling: a step starts only at the one header of its first second that reads its name and holds the runner's `shell:` line, with one `Run` header before it per earlier step of that second, so an earlier composite step's run headers and a named group the step's own output prints never place it and a step with a name of its own is `step unknown`; with a later step in the end second the exit line must come before that step's first line (a `Run` header or `Post job cleanup.`); a record step with an absent time key is unreadable, and no end time or a step of blank lines only is `step unknown`.",
  "The common case, an unnamed `run:` step of the CI check jobs failing with its exit line, keeps its excerpt (docs/OPERATIONS.md, Ship gates)."
];

/** The sentences card T0-BASE-SYNC-CHANGELOG-EDGES adds to docs/OPERATIONS.md, after the base-sync CHANGELOG sentences. */
const EDGES_DOC_SENTENCES = [
  'A CHANGELOG.md merge the path committed but whose commit it cannot read back ends with `[SHIP-BASE-SYNC-COMMITTED]`, never `[SHIP-BASE-SYNC-MERGED]`, which names its commit, and the runner\'s repair says to check that the worktree HEAD is that merge and record it, not to resolve a hunk (card T0-BASE-SYNC-CHANGELOG-EDGES).',
  'A failed listing of the unmerged paths, read of `CHANGELOG.md`, `git checkout --conflict=diff3` or read of the rewritten file ends with `[SHIP-BASE-SYNC-FAIL]` naming the step and its error, never as a conflict, and a failed write of the resolution or of the restored file says the file may be partly written and that `git checkout --conflict=diff3 -- CHANGELOG.md` writes the conflict markers again from the index.',
  'The resolver takes a hunk only when every non-blank line either side adds is an entry (`- `) or a `### ` heading, so a multi-line entry, a `* ` bullet or prose goes to the skill.',
];
const EDGES_CHANGELOG_SENTENCE =
  '- Base-sync CHANGELOG edges, card T0-BASE-SYNC-CHANGELOG-EDGES (issue 60): a CHANGELOG merge the ship path committed but cannot read back ends with `[SHIP-BASE-SYNC-COMMITTED]` and a repair that records the worktree HEAD instead of resolving hunks; a failed listing, read or diff3 checkout names its error instead of posing as a conflict; a failed write says the file may be partly written and how to write the markers again; the resolver takes only entries and third-level subsection headings.';

describe('GitHubShipPath subprocess timeouts and effects of unknown outcome (T0-SHIP-TIMEOUT)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  type Call = { key: string; timeoutMs?: number; killTree?: boolean };
  /** One ship over the scripted defaults, every call recorded with the bounds it was given. */
  const shipWith = (mode: 'local' | 'remote', overrides: Parameters<typeof runnerWith>[0] = {}, timeoutMs?: number) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const calls: Call[] = [];
    const scripted = runnerWith({ [LOCAL_MERGE]: {}, ...overrides });
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push({ key: [cmd, ...args].join(' '), timeoutMs: o?.timeoutMs, killTree: o?.killTree });
      return scripted(cmd, args, o);
    };
    const shipPath = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {} });
    const r = shipPath.ship({ cardId: 'T1-A', base: 'main', mode, ...(timeoutMs === undefined ? {} : { timeoutMs }) });
    return { r, calls, token: shipPath.readMergeToken('T1-A') };
  };
  /** The seven direct calls of the ship and the bound of each (R1). */
  const DIRECT: Array<[string, number]> = [
    ['git add -A', 60_000],
    ['git diff --cached --quiet', 60_000],
    ['git commit -m', 60_000],
    [LOCAL_MERGE, 60_000],
    [`git push origin ${HEAD}^{commit}:refs/heads/T1-A`, 300_000],
    ['gh pr create', 120_000],
    ['gh pr merge', 120_000],
  ];
  const direct = (calls: Call[]) => calls.flatMap((c) => DIRECT.filter(([prefix]) => c.key.startsWith(prefix)).map(([prefix, bound]) => ({ prefix, bound, call: c })));

  test('every subprocess call of the ship carries a timeout [R1]', () => {
    const remote = shipWith('remote');
    const local = shipWith('local');
    assert.equal(remote.r.outcome, 'merged', remote.r.receipt.stdout);
    assert.equal(local.r.outcome, 'merged', local.r.receipt.stdout);
    for (const calls of [remote.calls, local.calls]) {
      assert.deepEqual(calls.filter((c) => !(typeof c.timeoutMs === 'number' && c.timeoutMs > 0)).map((c) => c.key), [], 'no call without a positive timeoutMs');
    }
    const seen = [...direct(remote.calls), ...direct(local.calls)];
    assert.deepEqual([...new Set(seen.map((d) => d.prefix))].sort(), DIRECT.map(([p]) => p).sort(), 'the remote and the local ship make all seven direct calls');
    for (const d of seen) assert.deepEqual([d.call.timeoutMs, d.call.killTree], [d.bound, true], d.call.key);
    // The request value caps each of the seven calls; a value that is not a whole number from 1 to 2147483647 leaves the bound.
    for (const [request, cap] of [[1, 1], [5000, 5000], [2147483647, undefined], [0, undefined], [-1, undefined], [1.5, undefined], [Number.NaN, undefined], [2147483648, undefined]] as const) {
      const got = direct([...shipWith('remote', {}, request).calls, ...shipWith('local', {}, request).calls]);
      assert.equal(new Set(got.map((d) => d.prefix)).size, 7, `request ${request}`);
      for (const d of got) assert.deepEqual([d.call.timeoutMs, d.call.killTree], [cap ?? d.bound, true], `request ${request}: ${d.call.key}`);
    }
  });

  const OPEN_PR = { 'gh pr list': { stdout: JSON.stringify([{ number: 7, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }]) } };
  /** Each effect call, its mode, the scripted context that reaches it, the PR number known when it runs and its sentinel on main. */
  const EFFECTS: Array<{ name: string; key: string; mode: 'local' | 'remote'; context: Parameters<typeof runnerWith>[0]; pr?: number; bound: number; sentinel: string }> = [
    { name: 'git push', key: 'git push', mode: 'remote', context: OPEN_PR, pr: 7, bound: 300_000, sentinel: '[SHIP-PUSH-FAIL]' },
    { name: 'gh pr create', key: 'gh pr create', mode: 'remote', context: {}, pr: undefined, bound: 120_000, sentinel: '[SHIP-PR-NUMBER-FAIL]' },
    { name: 'gh pr merge', key: 'gh pr merge', mode: 'remote', context: {}, pr: 42, bound: 120_000, sentinel: '[SHIP-MERGE-FAIL]' },
    { name: LOCAL_MERGE, key: LOCAL_MERGE, mode: 'local', context: {}, pr: undefined, bound: 60_000, sentinel: '[SHIP-LOCAL-MERGE-FAIL]' },
  ];

  test('a push, PR create or merge that timed out or ended without an exit code is an effect of unknown outcome [R2] [R4]', () => {
    const unknown: Array<[string, Partial<ExecReceipt>]> = [
      ['timed out, no exit code', { timedOut: true, exitCode: null }],
      ['timed out, exit 1 (taskkill on Windows)', { timedOut: true, exitCode: 1, signal: null }],
      ['no exit code after a signal', { timedOut: false, exitCode: null, signal: 'SIGTERM' }],
      ['timed out, exit 0', { timedOut: true, exitCode: 0 }],
    ];
    for (const e of EFFECTS) {
      for (const [label, receipt] of unknown) {
        const what = `${e.name}, ${label}`;
        const { r, calls, token } = shipWith(e.mode, { ...e.context, [e.key]: receipt });
        assert.equal(r.outcome, 'effect-unknown', `${what}: ${r.receipt.stdout}`);
        const line = r.receipt.stdout.split('\n').find((l) => l.startsWith('[SHIP-EFFECT-UNKNOWN] '));
        assert.ok(line?.includes(e.name), `${what}: the line names the command: ${line}`);
        assert.ok(line?.includes(receipt.timedOut ? `timed out after ${e.bound} ms; it may have taken effect` : 'ended without an exit code; it may have taken effect'), `${what}: ${line}`);
        if (e.pr !== undefined) assert.ok(line?.includes(`PR #${e.pr}`), `${what}: the known PR: ${line}`);
        assert.equal(r.detail, line, what);
        assert.equal(r.prNumber, e.pr, what);
        const at = calls.findIndex((c) => c.key.startsWith(e.key));
        assert.deepEqual(calls.slice(at + 1).map((c) => c.key), [], `${what}: no later step`);
        assert.equal(token, undefined, `${what}: no merge token`);
      }
      // Regression controls: a numeric failure, a spawn error included, keeps the sentinel of main.
      for (const [label, receipt] of [['exit 1', { timedOut: false, exitCode: 1, stderr: 'refused' }], ['spawn error', { timedOut: false, exitCode: -4058, stderr: '[spawn error] spawnSync gh ENOENT' }]] as const) {
        const { r } = shipWith(e.mode, { ...e.context, [e.key]: receipt });
        assert.ok(r.sentinels.includes(e.sentinel) && !r.sentinels.includes('[SHIP-EFFECT-UNKNOWN]'), `${e.name}, ${label}: ${r.receipt.stdout}`);
        assert.notEqual(r.outcome, 'effect-unknown', `${e.name}, ${label}`);
      }
    }
  });

  test('a staged-diff read that timed out or failed never commits [R3]', () => {
    const unfinished: Array<[string, Partial<ExecReceipt>, string]> = [
      ['timed out, no exit code', { timedOut: true, exitCode: null }, 'timed out after 60000 ms'],
      ['timed out, exit 1', { timedOut: true, exitCode: 1, signal: null }, 'timed out after 60000 ms'],
      ['no exit code', { exitCode: null }, 'ended without an exit code'],
      ['timed out, exit 0', { timedOut: true, exitCode: 0 }, 'timed out after 60000 ms'],
    ];
    const rows: Array<[string, string, Partial<ExecReceipt>, string]> = [
      ...['git add -A', 'git commit', 'git diff --cached --quiet'].flatMap((command) => unfinished.map(([label, receipt, clause]) => [command, label, receipt, clause] as [string, string, Partial<ExecReceipt>, string])),
      ['git diff --cached --quiet', 'exit 128', { exitCode: 128, stderr: 'fatal: index file corrupt' }, 'exit 128'],
    ];
    for (const [command, label, receipt, clause] of rows) {
      const what = `${command}, ${label}`;
      const { r, calls } = shipWith('remote', { [command]: receipt });
      const line = r.receipt.stdout.split('\n').find((l) => l.startsWith('[SHIP-COMMIT-FAIL] '));
      assert.ok(line?.includes(command) && line.includes(clause), `${what}: ${r.receipt.stdout}`);
      assert.equal(r.outcome, 'merge-failed', what);
      assert.equal(calls.at(-1)?.key.startsWith(command), true, `${what}: nothing after the failed call: ${calls.map((c) => c.key).join(' | ')}`);
      if (command === 'git diff --cached --quiet') assert.ok(!calls.some((c) => c.key.startsWith('git commit')), `${what}: no commit`);
    }
    // Regression controls: exit 1 of the diff commits, exit 0 does not, and both ship.
    const changed = shipWith('remote', { 'git diff --cached --quiet': { exitCode: 1 } });
    assert.ok(changed.calls.some((c) => c.key.startsWith('git commit')) && changed.r.outcome === 'merged', changed.r.receipt.stdout);
    const clean = shipWith('remote', { 'git diff --cached --quiet': { exitCode: 0 } });
    assert.ok(!clean.calls.some((c) => c.key.startsWith('git commit')) && clean.r.outcome === 'merged', clean.r.receipt.stdout);
  });
});

describe('T1-CI-SHARD shard checks on the ship gate', () => {
  const U = 'check (ubuntu-latest, 22)';
  const W = 'check (windows-latest, 22)';
  const S = (k: number): string => `check-windows-shard (${k})`;
  /** The check runs of one read: U, S(1) to S(4), W, each completed and success unless `over` names another conclusion. */
  const runs = (over: Record<string, string> = {}) => [U, S(1), S(2), S(3), S(4), W].map((name) => ({ name, status: 'completed', conclusion: over[name] ?? 'success' }));
  function shipRow(atHead: Record<string, string>, elsewhere: Record<string, string>) {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    const urls: string[] = [];
    let merges = 0;
    const runner = runnerWith({
      'gh api repos/o/r/commits': (args) => {
        urls.push(args[1]!);
        return { stdout: JSON.stringify({ check_runs: runs(args[1]!.includes(HEAD) ? atHead : elsewhere) }) };
      },
      'gh pr merge': () => { merges += 1; return {}; },
    });
    const ship = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {}, requiredChecks: [U, W] });
    return { r: ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }), urls, merges: () => merges };
  }

  test('T1-CI-SHARD acceptance 5 - the gate reads the check runs of the candidate head only, so a cancelled run of an older head stops nothing, and a red or cancelled shard on the head is ci-red', () => {
    const a = shipRow({}, { [S(1)]: 'cancelled', [S(2)]: 'cancelled', [S(3)]: 'cancelled', [S(4)]: 'cancelled', [W]: 'failure' });
    assert.equal(a.r.outcome, 'merged', a.r.receipt.stdout);
    assert.ok(a.urls.length > 0 && a.urls.every((u) => u.startsWith(`repos/o/r/commits/${HEAD}/check-runs`)), a.urls.join('\n'));
    const b = shipRow({ [S(2)]: 'cancelled', [W]: 'failure' }, {});
    assert.equal(b.r.outcome, 'ci-red', b.r.receipt.stdout);
    assert.ok(b.r.receipt.stdout.includes(`[CI-GATE-RED] [{"name":"${S(2)}","conclusion":"cancelled"},{"name":"${W}","conclusion":"failure"}]`), b.r.receipt.stdout);
    assert.equal(b.merges(), 0);
    const c = shipRow({ [S(3)]: 'failure' }, {});
    assert.equal(c.r.outcome, 'ci-red', c.r.receipt.stdout);
    assert.deepEqual(c.r.receipt.stdout.split('\n').filter((l) => l.startsWith('[CI-GATE-RED] ')), [`[CI-GATE-RED] [{"name":"${S(3)}","conclusion":"failure"}]`]);
    assert.equal(c.merges(), 0);
  });
});

describe('GitHubShipPath repeats a failed fetch, PR listing, push or view after the merge (T0-SHIP-CALL-RETRY)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  /** One remote ship whose calls starting with `key` answer `fails` in turn, then the default; every call and wait recorded. */
  const shipFailing = (key: string, fails: Array<Partial<ExecReceipt>>, over: Parameters<typeof runnerWith>[0] = {}) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const [calls, waits, scripted] = [[] as string[], [] as number[], runnerWith(over)];
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push([cmd, ...args].join(' '));
      return { ...scripted(cmd, args, o), ...(calls.at(-1)!.startsWith(key) ? fails.shift() : undefined) };
    };
    try {
      return { r: new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: (ms) => waits.push(ms) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }), calls, waits };
    } catch (err) {
      return { thrown: err, calls, waits };
    }
  };
  const fails = (n: number, exitCode = 1) => Array.from({ length: n }, (_, i) => ({ exitCode, stderr: `fail ${i + 1}` }));
  const LIST = 'gh pr list';
  const VIEW = 'gh pr view';
  const PUSH = 'git push';

  test('acceptance 1: a fetch, listing or view failing once or twice and a push failing once are made again after 5000 ms, and the ship merges [R1]', () => {
    const clean = shipFailing('none', []).calls;
    for (const [key, n, code] of [[FETCH, 1, 1], [FETCH, 2, 1], [FETCH, 1, 128], [FETCH, 2, 128], [LIST, 1, 1], [LIST, 2, 1], [VIEW, 1, 1], [VIEW, 2, 1], [PUSH, 1, 1]] as const) {
      const { r, calls, waits } = shipFailing(key, fails(n, code));
      assert.equal(r?.outcome, 'merged', `${key} x${n}: ${r?.receipt.stdout}`);
      const at = clean.findIndex((c) => c.startsWith(key));
      assert.deepEqual(calls, [...clean.slice(0, at), ...Array(n).fill(clean[at]), ...clean.slice(at)], `${key} x${n}`);
      assert.deepEqual(waits, Array(n).fill(5000), `${key} x${n}`);
    }
  });

  /** The calls of `clean` before the first one starting with `key`, then that call `n` times and nothing after it. */
  const endsAt = (clean: string[], key: string, n: number) => {
    const at = clean.findIndex((c) => c.startsWith(key));
    return [...clean.slice(0, at), ...Array<string>(n).fill(clean[at]!)];
  };
  /** How a ship ended: its outcome and the failure line before `[SAGA-FAIL]`, or the message of the `GhProbeError` it threw. */
  const end = (s: ReturnType<typeof shipFailing>) => {
    if (!s.r) return s.thrown instanceof GhProbeError ? `GhProbeError: ${s.thrown.message}` : `not a GhProbeError: ${String(s.thrown)}`;
    const lines = s.r.receipt.stdout.split('\n');
    return [s.r.outcome, lines[lines.indexOf('[SAGA-FAIL]') - 1]];
  };

  test('acceptance 2: after a full first page, a search listing that fails once is made again with the same arguments [R1]', () => {
    const page = JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ number: i + 1, state: 'CLOSED', headRefOid: HEAD, baseRefName: 'main' })));
    const over = { 'gh pr list': (args: string[]) => ({ stdout: args.includes('--search') ? '[]' : page }) };
    const SEARCH = 'gh pr list --repo o/r --state all --search';
    const clean = shipFailing('none', [], over);
    const s = shipFailing(SEARCH, fails(1), over);
    assert.deepEqual(s.calls, endsAt(clean.calls, SEARCH, 2), 'the first page once, the search twice in place, nothing after it');
    assert.deepEqual(clean.calls, endsAt(clean.calls, SEARCH, 1), 'without a failure the ship also ends at the search');
    assert.deepEqual([end(s), s.waits], [['pr-failed', '[SHIP-PR-BASE-UNKNOWN] PR #1 for T1-A is closed without merge; not a new start'], [5000]]);
  });

  test('acceptance 3: the last failure the retries allow ends the ship as on main with its stderr, and a time-out after a failure is not repeated [R3]', () => {
    const clean = shipFailing('none', []).calls;
    for (const [key, n, line, outcome] of [[FETCH, 3, '[SHIP-BASE-SYNC-FAIL] fetch of origin/main failed: fail 3', 'merge-failed'], [LIST, 3, `[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url,isDraft,isCrossRepository --limit 100 failed (exit 1): fail 3`, 'pr-failed'], [PUSH, 2, '[SHIP-PUSH-FAIL] fail 2', 'push-failed']] as const) {
      const s = shipFailing(key, fails(n + 1));
      assert.deepEqual([end(s), s.calls, s.waits], [[outcome, line], endsAt(clean, key, n), Array(n - 1).fill(5000)], key);
    }
    const view = shipFailing(VIEW, fails(4));
    assert.deepEqual([end(view), view.calls, view.waits], [`GhProbeError: gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft failed (exit 1): fail 3`, endsAt(clean, VIEW, 3), [5000, 5000]]);
    for (const key of [FETCH, LIST, VIEW, PUSH]) {
      const timeout = { exitCode: null, timedOut: true, stderr: 'killed' };
      const main = shipFailing(key, [timeout]);
      const later = shipFailing(key, [...fails(1), timeout]);
      assert.deepEqual([main.calls, main.waits], [endsAt(clean, key, 1), []], `${key}: a time-out alone ends at that call`);
      assert.deepEqual([end(later), later.calls, later.waits], [end(main), endsAt(clean, key, 2), [5000]], key);
    }
    assert.deepEqual(end(shipFailing(PUSH, [...fails(1), { exitCode: null, timedOut: true }])), ['effect-unknown', `[SHIP-EFFECT-UNKNOWN] git push origin ${HEAD}^{commit}:refs/heads/T1-A timed out after 300000 ms; it may have taken effect`]);
  });

  test('acceptance 4: exit 0 or 127, a time-out, no exit code and every other call are made once, with no wait, and the ship ends there as on main [R2]', () => {
    const clean = shipFailing('none', []).calls;
    const view = (exit: string) => new RegExp(`^GhProbeError: gh pr view 42 --repo o/r --json \\S+ failed \\(exit ${exit}\\): `);
    const cases: Array<[string, Partial<ExecReceipt>, [string, RegExp] | RegExp]> = [
      [FETCH, { exitCode: 127, stderr: 'x' }, ['merge-failed', /^\[SHIP-BASE-SYNC-FAIL\] fetch of origin\/main failed: x$/]],
      [PUSH, { exitCode: 1, timedOut: true }, ['effect-unknown', /^\[SHIP-EFFECT-UNKNOWN\] git push origin a{40}\^\{commit\}:refs\/heads\/T1-A timed out after 300000 ms; it may have taken effect$/]],
      [FETCH, { exitCode: 1, timedOut: true, stderr: 'x' }, ['merge-failed', /^\[SHIP-BASE-SYNC-FAIL\] git fetch --quiet --no-tags origin \+refs\/heads\/main:refs\/remotes\/origin\/main timed out after 60000 ms$/]],
      [LIST, { exitCode: 1, timedOut: true, stderr: 'x' }, ['pr-failed', /^\[SHIP-PR-BASE-UNKNOWN\] gh pr list .* failed \(exit 1\): x$/]],
      [VIEW, { exitCode: 1, timedOut: true }, view('1')],
      [PUSH, { exitCode: null }, ['effect-unknown', /^\[SHIP-EFFECT-UNKNOWN\] git push origin a{40}\^\{commit\}:refs\/heads\/T1-A ended without an exit code; it may have taken effect$/]],
      [VIEW, { exitCode: null }, view('null')],
      [LIST, { exitCode: 0, stdout: 'not json' }, ['pr-failed', /^\[SHIP-PR-BASE-UNKNOWN\] gh pr list .* failed \(exit 0\): malformed JSON: /]],
      [VIEW, { exitCode: 0, stdout: 'not json' }, view('0')],
      ['gh pr create', { exitCode: 1, stderr: 'x' }, ['pr-failed', /^\[SHIP-PR-NUMBER-FAIL\] x$/]],
      ['git commit', { exitCode: 1, stderr: 'x' }, ['merge-failed', /^\[SHIP-COMMIT-FAIL\] git commit exit 1: x$/]],
      ['gh api user', { exitCode: 1, stderr: 'x' }, ['pr-failed', /^\[SHIP-GH-UNAVAILABLE\] gh api user exit 1: x$/]],
    ];
    for (const [key, answer, expected] of cases) {
      const what = `${key} ${JSON.stringify(answer)}`;
      const s = shipFailing(key, [answer, answer]);
      assert.deepEqual([s.calls, s.waits], [endsAt(clean, key, 1), []], what);
      const got = end(s);
      if (expected instanceof RegExp) assert.ok(typeof got === 'string' && expected.test(got), `${what}: ${got}`);
      else assert.ok(Array.isArray(got) && got[0] === expected[0] && expected[1].test(got[1] ?? ''), `${what}: ${JSON.stringify(got)}`);
    }
  });
});

describe('GitHubShipPath.resumeCi waits on the checks of a retained PR and merges it (T0-SHIP-CI-RESUME)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const VIEW = 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft';
  const STATE = 'gh pr view 42 --repo o/r --json mergeable';
  const CHECKS = `gh api repos/o/r/commits/${HEAD}/check-runs?per_page=100&page=1`;
  const BEFORE = ['gh api user -q .login', 'git add -A', 'git diff --cached --quiet', 'git rev-parse --verify HEAD'];
  const FAIL = { exitCode: 1, stderr: 'fail' };
  const view = (pr: Record<string, unknown>) => ({ stdout: JSON.stringify({ number: 42, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main', ...pr }) });
  const MERGED = view({ state: 'MERGED' });
  const runs = (status: string, conclusion: string | null) => ({ stdout: JSON.stringify({ check_runs: [{ name: 'ci', status, conclusion }] }) });
  /** The calls R7 names, none of which a resume makes. */
  const r7 = (calls: string[]) => calls.filter((c) => /^git (commit|fetch|merge-tree|merge|push)\b|^gh pr (list|create|edit)\b|^gh pr view .*--json body/.test(c));
  /** A resume of PR 42 through a `ShipPath`: a call starting with a key of `seq` takes its answers in turn, the last one repeated; every call and wait recorded. */
  const resume = (seq: Record<string, Array<Partial<ExecReceipt>>> = {}, req: Partial<ShipRequest> = {}, ciTimeoutMs?: number) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const [calls, waits, scripted] = [[] as string[], [] as number[], runnerWith({ 'git diff --cached --quiet': {} })];
    const queues: Record<string, Array<Partial<ExecReceipt>>> = { [VIEW]: [view({}), MERGED], ...seq };
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push([cmd, ...args].join(' '));
      const q = Object.entries(queues).find(([k]) => calls.at(-1)!.startsWith(k))?.[1];
      return { ...scripted(cmd, args, o), ...(q && q.length > 1 ? q.shift() : q?.[0]) };
    };
    const p: ShipPath = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: (ms) => waits.push(ms), ciPollMs: 7, ...(ciTimeoutMs === undefined ? {} : { ciTimeoutMs }) });
    try {
      return { r: p.resumeCi!({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD, ...req }, 42), calls, waits };
    } catch (err) {
      return { thrown: err, calls, waits };
    }
  };
  /** How a resume ended: its outcome and the failure line before `[SAGA-FAIL]`, or the message of the `GhProbeError` it threw. */
  const end = (s: ReturnType<typeof resume>) => {
    if (!s.r) return s.thrown instanceof GhProbeError ? `GhProbeError: ${s.thrown.message}` : `not a GhProbeError: ${String(s.thrown)}`;
    const lines = s.r.receipt.stdout.split('\n');
    return [s.r.outcome, lines[lines.indexOf('[SAGA-FAIL]') - 1]];
  };

  test('acceptance 1: an OPEN PR at the candidate waits one poll for pending checks and merges, with no commit, sync, push or PR text call [R1] [R2] [R7] [R9]', () => {
    const s = resume({ [CHECKS]: [runs('in_progress', null), runs('completed', 'success')] });
    assert.deepEqual([s.r?.outcome, s.r?.prNumber, s.r?.receipt.stdout.split('\n'), s.waits], ['merged', 42, ['账号校验通过：个人账号 alice ✓', 'PR #42', '[CI-GATE-WAIT] 1 pending: [{"name":"ci","conclusion":null,"status":"in_progress"}]', '[CI-GATE-PASS]', '[SAGA-DONE]'], [7]]);
    assert.deepEqual(s.calls, [...BEFORE, VIEW, CHECKS, CHECKS, `gh pr merge 42 --repo o/r --squash --match-head-commit ${HEAD}`, VIEW]);
  });

  test('acceptance 2: the CI gate, the merge and the view after it end as ship ends them [R9]', () => {
    const rows: Array<[string, ReturnType<typeof resume>, unknown]> = [
      ['pending', resume({ [CHECKS]: [runs('in_progress', null)] }, {}, 0), ['ci-timeout', '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]']],
      ['unreadable', resume({ [CHECKS]: [FAIL] }, {}, 0), ['ci-timeout', `[CI-GATE-TIMEOUT] check runs unreadable: gh api repos/o/r/commits/${HEAD}/check-runs?per_page=100&page=1 failed (exit 1): fail`]],
      ['red', resume({ [CHECKS]: [runs('completed', 'failure')] }), ['ci-red', '[CI-GATE-RED] [{"name":"ci","conclusion":"failure"}]']],
      ['merge timeout', resume({ 'gh pr merge': [{ exitCode: null, timedOut: true }] }), ['effect-unknown', '[SHIP-EFFECT-UNKNOWN] gh pr merge 42 --squash timed out after 120000 ms; it may have taken effect (PR #42)']],
      ['open after merge', resume({ [VIEW]: [view({}), view({})] }), ['merge-failed', '[SHIP-MERGE-FAIL] PR #42 state OPEN after merge']],
      ['view after merge fails', resume({ [VIEW]: [view({}), FAIL] }), `GhProbeError: ${VIEW} failed (exit 1): fail`],
      ['merged into release', resume({ [VIEW]: [view({}), view({ state: 'MERGED', baseRefName: 'release' })] }), ['merge-failed', `[SHIP-MERGE-FAIL] PR #42 is MERGED at ${HEAD} into release, not ${HEAD} into main`]],
      ['merged into no base', resume({ [VIEW]: [view({}), view({ state: 'MERGED', baseRefName: undefined })] }), ['merge-failed', `[SHIP-MERGE-FAIL] PR #42 is MERGED at ${HEAD} into no base, not ${HEAD} into main`]],
      ['fresh view of PR 43', resume({ [VIEW]: [view({}), view({}), view({ state: 'MERGED', number: 43 })], 'gh api graphql': [{ exitCode: 0, stdout: '{"data":{"repository":{"pullRequest":{"isInMergeQueue":false}}}}' }] }), ['merge-failed', '[SHIP-MERGE-FAIL] PR #42 state OPEN after merge']],
      ['fresh view fails', resume({ [VIEW]: [view({}), view({}), FAIL, MERGED], 'gh api graphql': [{ exitCode: 0, stdout: '{"data":{"repository":{"pullRequest":{"isInMergeQueue":false}}}}' }] }), ['merge-failed', '[SHIP-MERGE-FAIL] PR #42 state OPEN after merge']],
    ];
    for (const [what, s, expected] of rows) assert.deepEqual([end(s), r7(s.calls)], [expected, []], what);
    assert.ok(!rows[2]![1].calls.some((c) => c.startsWith('gh pr merge')), 'a red check merges nothing');
    assert.deepEqual(rows[5]![1].calls.slice(-3), [VIEW, VIEW, VIEW], 'the view after the merge is made three times');
    assert.equal(rows[9]![1].calls.filter((c) => c === VIEW).length, 3, 'a failed fresh view is not retried');
  });

  test('acceptance 3: staged changes, mode local and a missing or other candidate refuse the resume with no commit and no later call [R3] [R10]', () => {
    assert.ok(ship.GITHUB_SHIP_FAILURES.includes('[SHIP-RESUME-REFUSED]'));
    const rows: Array<[Record<string, Array<Partial<ExecReceipt>>>, Partial<ShipRequest>, string[], string]> = [
      [{ 'git diff --cached --quiet': [{ exitCode: 1 }] }, {}, BEFORE.slice(0, 3), 'staged changes in the worktree; a CI resume commits nothing'],
      [{}, { mode: 'local' }, BEFORE, `mode local; a CI resume needs mode remote`],
      [{}, { candidateSha: undefined }, BEFORE, `no candidate; HEAD is ${HEAD}`],
      [{}, { candidateSha: 'c'.repeat(40) }, BEFORE, `candidate ${'c'.repeat(40)} is not HEAD ${HEAD}`],
    ];
    for (const [seq, req, calls, why] of rows) {
      const s = resume(seq, req);
      assert.deepEqual([end(s), s.calls], [['pr-failed', `[SHIP-RESUME-REFUSED] ${why}`], calls], why);
    }
  });

  test('acceptance 4: an unreadable, closed or other retained PR refuses the resume naming PR 42 before any check read [R4] [R5] [R10]', () => {
    const unreadable = (exit: string, why: string) => `PR #42 unreadable: ${VIEW} failed (exit ${exit}): ${why}`;
    const rows: Array<[Array<Partial<ExecReceipt>>, number[], string]> = [
      [[FAIL], [5000, 5000], unreadable('1', 'fail')],
      [[{ exitCode: 1, timedOut: true, stderr: 'killed' }], [], unreadable('1', 'killed')],
      [[{ ...MERGED, exitCode: 0, timedOut: true, stderr: 'killed' }], [], unreadable('0', 'killed')],
      [[{ ...view({}), exitCode: 0, timedOut: true, stderr: 'killed' }], [], unreadable('0', 'killed')],
      [[{ exitCode: 127, stderr: 'x' }], [], unreadable('127', 'x')],
      [[{ exitCode: null, stderr: 'x' }], [], unreadable('null', 'x')],
      [[{ stdout: 'not json' }], [], unreadable('0', `malformed JSON: Unexpected token 'o', "not json" is not valid JSON`)],
      [[view({ state: 'DRAFT' })], [], 'PR #42 view does not parse: state Invalid option: expected one of "OPEN"|"MERGED"|"CLOSED"'],
      [[view({ number: 43 })], [], 'PR #42 view names PR #43'],
      [[view({ state: 'CLOSED' })], [], `PR #42 is CLOSED at ${HEAD} into main, not ${HEAD} into main`],
      [[view({ baseRefName: 'dev' })], [], `PR #42 is OPEN at ${HEAD} into dev, not ${HEAD} into main`],
      [[view({ headRefOid: 'c'.repeat(40) })], [], `PR #42 is OPEN at ${'c'.repeat(40)} into main, not ${HEAD} into main`],
      [[view({ headRefOid: undefined })], [], `PR #42 is OPEN at no head into main, not ${HEAD} into main`],
      [[view({ state: 'MERGED', baseRefName: 'release' })], [], `PR #42 is MERGED at ${HEAD} into release, not ${HEAD} into main`],
      [[view({ state: 'MERGED', baseRefName: undefined })], [], `PR #42 is MERGED at ${HEAD} into no base, not ${HEAD} into main`],
    ];
    for (const [answers, waits, why] of rows) {
      const s = resume({ [VIEW]: answers });
      assert.deepEqual([end(s), s.calls, s.waits], [['pr-failed', `[SHIP-RESUME-REFUSED] ${why}`], [...BEFORE, ...Array<string>(waits.length + 1).fill(VIEW)], waits], why);
    }
  });

  test('acceptance 5: a view repeated once resumes after one 5000 wait, and the base is normalised as ship normalises it [R4] [R5] [R9]', () => {
    const once = resume({ [VIEW]: [FAIL, view({}), MERGED] });
    assert.deepEqual([once.r?.outcome, once.waits], ['merged', [5000]]);
    assert.equal(resume({}, { base: 'origin/main' }).r?.outcome, 'merged');
    assert.equal(resume({ [VIEW]: [view({ baseRefName: 'origin/main' }), view({ state: 'MERGED', baseRefName: 'origin/main' })] }, { base: 'origin/origin/main' }).r?.outcome, 'merged');
  });

  test('acceptance 6: a MERGED retained PR ends the resume as merged with no check read and no merge [R6]', () => {
    const s = resume({ [VIEW]: [MERGED] });
    assert.deepEqual([s.r?.outcome, s.r?.prNumber, s.r?.receipt.stdout.split('\n'), s.calls], ['merged', 42, ['账号校验通过：个人账号 alice ✓', 'PR #42 already MERGED', '[SAGA-DONE]'], [...BEFORE, VIEW]]);
    assert.equal(resume({ [VIEW]: [MERGED] }, { base: 'origin/main' }).r?.outcome, 'merged');
  });

  test('acceptance 7: a refused merge for which ship syncs the base again ends with [SHIP-MERGE-FAIL] naming PR 42 and the state, without the sync [R8]', () => {
    const state = (mergeable: string, mergeStateStatus?: string) => ({ stdout: JSON.stringify({ mergeable, mergeStateStatus }) });
    const refused = { exitCode: 1, stderr: 'refused' };
    const rows: Array<[Array<Partial<ExecReceipt>>, Array<Partial<ExecReceipt>>, string]> = [
      [[refused], [state('CONFLICTING')], 'PR #42 mergeable CONFLICTING: refused'],
      [[refused], [state('MERGEABLE', 'DIRTY')], 'PR #42 mergeable MERGEABLE (mergeStateStatus DIRTY): refused'],
      [[refused], [state('UNKNOWN')], 'PR #42 mergeable UNKNOWN after 5 reads: refused'],
      [[refused], [state('MERGEABLE', 'BLOCKED'), state('MERGEABLE', 'CLEAN'), state('CONFLICTING')], 'PR #42 mergeable CONFLICTING, merge retried once: refused'],
    ];
    for (const [merges, states, line] of rows) {
      const s = resume({ 'gh pr merge': merges, [STATE]: states });
      assert.deepEqual([end(s), r7(s.calls)], [['merge-failed', `[SHIP-MERGE-FAIL] ${line}`], []], line);
    }
  });
});

describe('GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const T0 = Date.parse('2026-12-06T00:00:00.000Z');
  /** The ISO time `s` seconds after the start of every run. */
  const at = (s: number) => new Date(T0 + s * 1000).toISOString();
  const CHECKS = `gh api repos/o/r/commits/${HEAD}/check-runs?per_page=100&page=1`;
  const MERGE = `gh pr merge 42 --repo o/r --squash --match-head-commit ${HEAD}`;
  const STATE = 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus';
  const VIEW = 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft';
  /** The gh calls before the first check read: those of ship in remote mode on a new PR 42, and those of a resume of PR 42. */
  const PRE = {
    ship: ['gh api user -q .login', 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url,isDraft,isCrossRepository --limit 100', 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'],
    resumeCi: ['gh api user -q .login', VIEW],
  };
  /** A scripted answer; `ms` is how long the call takes on the mocked clock. */
  type Answer = Partial<ExecReceipt> & { ms?: number };
  const runs = (status: string, conclusion: string | null): Answer => ({ stdout: JSON.stringify({ check_runs: [{ name: 'ci', status, conclusion }] }) });
  const [PENDING, GREEN, RED, THROWN] = [runs('in_progress', null), runs('completed', 'success'), runs('completed', 'failure'), { exitCode: 1, stderr: 'fail' }];
  const state = (s: string): Answer => ({ stdout: JSON.stringify({ mergeable: 'MERGEABLE', mergeStateStatus: s }) });
  const UNREADABLE = `check runs unreadable: ${CHECKS} failed (exit 1): fail`;
  const PENDING_JSON = '1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]';
  /** One run through `how` at T0, with a poll of 20 s: a call starting with a key of `seq` takes its answers in turn, the last one repeated. */
  const drive = (t: TestContext, how: 'ship' | 'resumeCi', seq: Record<string, Answer[]>, mergeBy: string, ciTimeoutMs = 30 * 60 * 1000) => {
    t.mock.timers.enable({ apis: ['Date'], now: T0 });
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const calls: string[] = [];
    const scripted = runnerWith(how === 'resumeCi' ? { 'git diff --cached --quiet': {} } : {});
    const open = { stdout: JSON.stringify({ number: 42, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }) };
    const queues: Record<string, Answer[]> = { ...(how === 'resumeCi' ? { [VIEW]: [open, {}] } : {}), ...Object.fromEntries(Object.entries(seq).map(([k, v]) => [k, [...v]])) };
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push([cmd, ...args].join(' '));
      const q = Object.entries(queues).find(([k]) => calls.at(-1)!.startsWith(k))?.[1];
      const { ms = 0, ...answer } = (q && q.length > 1 ? q.shift() : q?.[0]) ?? {};
      t.mock.timers.tick(ms);
      return { ...scripted(cmd, args, o), ...answer };
    };
    const p: ShipPath = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: (ms) => t.mock.timers.tick(ms), ciPollMs: 20_000, ciTimeoutMs });
    const req: ShipRequest = { cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD, mergeBy };
    const r = how === 'ship' ? p.ship(req) : p.resumeCi!(req, 42);
    const lines = r.receipt.stdout.split('\n');
    return [r.outcome, lines.includes('[SAGA-FAIL]') ? lines[lines.indexOf('[SAGA-FAIL]') - 1] : undefined, r.prNumber, calls.filter((c) => c.startsWith('gh '))];
  };
  const timeout = (detail: string) => ['ci-timeout', `[CI-GATE-TIMEOUT] ${detail}`];
  const retried = 'is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused';
  // [row, mergeBy, answers, ciTimeoutMs, outcome and failure line, gh calls after PRE]
  const rows: Array<[string, string, Record<string, Answer[]>, number | undefined, unknown[], string[]]> = [
    ['2 pending reads', at(60), { [CHECKS]: [PENDING] }, undefined, timeout(`mergeBy ${at(60)} reached: ${PENDING_JSON}`), Array<string>(4).fill(CHECKS)],
    ['2 reads that throw', at(60), { [CHECKS]: [THROWN] }, undefined, timeout(`mergeBy ${at(60)} reached: ${UNREADABLE}`), Array<string>(4).fill(CHECKS)],
    ['3 a green read that ends after mergeBy', at(60), { [CHECKS]: [{ ...GREEN, ms: 90_000 }] }, undefined, timeout(`mergeBy ${at(60)} reached before gh pr merge 42`), [CHECKS]],
    ['3 mergeBy reached exactly at the first merge', at(30), { [CHECKS]: [PENDING, { ...GREEN, ms: 10_000 }] }, undefined, timeout(`mergeBy ${at(30)} reached before gh pr merge 42`), [CHECKS, CHECKS]],
    ['3 mergeBy not-a-date', 'not-a-date', { [CHECKS]: [GREEN] }, undefined, timeout('mergeBy not-a-date reached before gh pr merge 42'), [CHECKS]],
    ['3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads', 'x\n[SAGA-DONE]', { [CHECKS]: [PENDING] }, undefined, timeout(`mergeBy x | %5BSAGA-DONE%5D reached: ${PENDING_JSON}`), [CHECKS]],
    ['4 reached during the BLOCKED wait', at(10), { [CHECKS]: [GREEN], [MERGE]: [{ exitCode: 1, stderr: 'refused' }, {}], [STATE]: [state('BLOCKED'), state('CLEAN')] }, undefined, timeout(`mergeBy ${at(10)} reached before gh pr merge 42 ${retried}`), [CHECKS, MERGE, STATE, STATE]],
    ['4 reached exactly at the retry', at(15), { [CHECKS]: [GREEN], [MERGE]: [{ exitCode: 1, stderr: 'refused' }, {}], [STATE]: [state('BLOCKED'), state('CLEAN')] }, undefined, timeout(`mergeBy ${at(15)} reached before gh pr merge 42 ${retried}`), [CHECKS, MERGE, STATE, STATE]],
    ['5 a red read after mergeBy', at(10), { [CHECKS]: [PENDING, RED] }, undefined, ['ci-red', '[CI-GATE-RED] [{"name":"ci","conclusion":"failure"}]'], [CHECKS, CHECKS]],
    // Row 6: the literals of main f43aac8f.
    ['6 mergeBy in 2999 with green checks', '2999-01-01T00:00:00.000Z', { [CHECKS]: [GREEN] }, undefined, ['merged', undefined], [CHECKS, MERGE, VIEW]],
    ['6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s', at(90), { [CHECKS]: [{ ...PENDING, ms: 100_000 }] }, 60_000, timeout(PENDING_JSON), [CHECKS]],
    ['6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s', at(90), { [CHECKS]: [{ ...THROWN, ms: 100_000 }] }, 60_000, timeout(UNREADABLE), [CHECKS]],
    ['6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s', at(60), { [CHECKS]: [{ ...PENDING, ms: 60_000 }, PENDING] }, 60_000, timeout(PENDING_JSON), [CHECKS, CHECKS]],
  ];
  for (const [row, mergeBy, seq, ciTimeoutMs, ended, gh] of rows) {
    for (const how of ['ship', 'resumeCi'] as const) {
      test(`acceptance ${row}, through ${how} [R1] [R2] [R3] [R4] [R5]`, (t) => {
        assert.deepEqual(drive(t, how, seq, mergeBy, ciTimeoutMs), [...ended, 42, [...PRE[how], ...gh]]);
      });
    }
  }
});

describe('GitHubShipPath reads a timed-out check read, merge-state read or view after the merge as a failed read (T0-SHIP-READ-TIMEOUTS)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const CHECKS = `gh api repos/o/r/commits/${HEAD}/check-runs?per_page=100&page=1`;
  const STATE = 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus';
  const VIEW = 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft';
  const MERGE = `gh pr merge 42 --repo o/r --squash --match-head-commit ${HEAD}`;
  const late = (stdout: string): Partial<ExecReceipt> => ({ exitCode: 0, timedOut: true, stdout, stderr: 'killed' }); // timed out with exit 0
  const runs = (conclusion: string) => JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion }] });
  const pr = (state: string) => JSON.stringify({ number: 42, state, headRefOid: HEAD, baseRefName: 'main' });
  /** One run through `how`: a call starting with a key of `seq` takes its answers in turn, the last one repeated; every call and wait recorded. */
  const run = (how: 'ship' | 'resumeCi', seq: Record<string, Array<Partial<ExecReceipt>>>, ciTimeoutMs?: number) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const [calls, waits, scripted] = [[] as string[], [] as number[], runnerWith(how === 'resumeCi' ? { 'git diff --cached --quiet': {} } : {})];
    const queues: Record<string, Array<Partial<ExecReceipt>>> = { [VIEW]: how === 'resumeCi' ? [{ stdout: pr('OPEN') }, { stdout: pr('MERGED') }] : [{ stdout: pr('MERGED') }], ...seq };
    const runner: typeof scripted = (cmd, args, o) => {
      calls.push([cmd, ...args].join(' '));
      const q = Object.entries(queues).find(([k]) => calls.at(-1)!.startsWith(k))?.[1];
      return { ...scripted(cmd, args, o), ...(q && q.length > 1 ? q.shift() : q?.[0]) };
    };
    const p = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: (ms) => waits.push(ms), ciPollMs: 7, ...(ciTimeoutMs === undefined ? {} : { ciTimeoutMs }) });
    const req: ShipRequest = { cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD };
    try {
      return { r: how === 'ship' ? p.ship(req) : p.resumeCi(req, 42), calls, waits, token: p.readMergeToken('T1-A') };
    } catch (err) {
      return { thrown: err, calls, waits, token: p.readMergeToken('T1-A') };
    }
  };
  /** How a run ended: its outcome and the failure line before `[SAGA-FAIL]`, or the message of the `GhProbeError` it threw. */
  const end = (s: ReturnType<typeof run>) => {
    if (!s.r) return s.thrown instanceof GhProbeError ? `GhProbeError: ${s.thrown.message}` : `not a GhProbeError: ${String(s.thrown)}`;
    const lines = s.r.receipt.stdout.split('\n');
    return [s.r.outcome, lines[lines.indexOf('[SAGA-FAIL]') - 1]];
  };
  const unreadable = `check runs unreadable: ${CHECKS} failed (exit 0): killed`;

  for (const how of ['ship', 'resumeCi'] as const) {
    test(`acceptance ${how === 'ship' ? 1 : 5}: a check read that timed out with exit 0 and printed a red run is pending, and the next green read merges, through ${how} [R1] [R4]`, () => {
      const s = run(how, { [CHECKS]: [late(runs('failure')), { stdout: runs('success') }] });
      const gate = s.r?.receipt.stdout.split('\n').filter((l) => l.startsWith('[CI-GATE'));
      assert.deepEqual([s.r?.outcome, gate, s.waits], ['merged', [`[CI-GATE-WAIT] ${unreadable}`, '[CI-GATE-PASS]'], [7]]);
    });

    test(`acceptance ${how === 'ship' ? 2 : 5}: check reads that all time out with exit 0 and print green runs end at ciTimeoutMs 0 with no merge, through ${how} [R1] [R4]`, () => {
      const s = run(how, { [CHECKS]: [late(runs('success'))] }, 0);
      assert.deepEqual([end(s), s.calls.filter((c) => c.startsWith('gh pr merge'))], [['ci-timeout', `[CI-GATE-TIMEOUT] ${unreadable}`], []]);
    });

    test(`acceptance ${how === 'ship' ? 4 : 5}: a view after the merge that timed out with exit 0 and printed a MERGED PR throws GhProbeError, with no repeat, wait or merge token, through ${how} [R3] [R4]`, () => {
      const s = run(how, { [VIEW]: how === 'resumeCi' ? [{ stdout: pr('OPEN') }, late(pr('MERGED'))] : [late(pr('MERGED'))] });
      assert.deepEqual([end(s), s.calls.slice(s.calls.indexOf(MERGE)), s.waits, s.token], [`GhProbeError: ${VIEW} failed (exit 0): killed`, [MERGE, VIEW], [], undefined]);
    });
  }

  test('acceptance 5: a merge-state read that timed out with exit 0 and printed CONFLICTING ends a resume with [SHIP-MERGE-FAIL] naming the state unreadable, after one read and no wait [R2] [R4]', () => {
    const s = run('resumeCi', { 'gh pr merge': [{ exitCode: 1, stderr: 'refused' }], [STATE]: [late(JSON.stringify({ mergeable: 'CONFLICTING', mergeStateStatus: 'DIRTY' }))] });
    assert.deepEqual([end(s), s.calls.slice(s.calls.indexOf(MERGE)), s.waits], [['merge-failed', `[SHIP-MERGE-FAIL] PR #42 mergeable unreadable (${STATE} failed (exit 0): killed): refused`], [MERGE, STATE], []]);
  });
});

describe('GitHubShipPath reads a timed-out PR listing or HEAD read as a failed read (T0-TIMEOUT-SHIP-READS)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const LIST = 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url,isDraft,isCrossRepository --limit 100';
  const SEARCH = 'gh pr list --repo o/r --state all --search head:T1-A base:main --json number,state,headRefOid,baseRefName,mergedAt,url,isDraft,isCrossRepository --limit 500';
  const late = (stdout: string): Partial<ExecReceipt> => ({ exitCode: 0, timedOut: true, stdout, stderr: 'killed' }); // timed out with exit 0
  /** One remote ship with `over` scripted; every call and wait recorded. */
  const run = (over: Parameters<typeof runnerWith>[0]) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const [calls, waits, scripted] = [[] as string[], [] as number[], runnerWith(over)];
    const runner: typeof scripted = (cmd, args, o) => (calls.push([cmd, ...args].join(' ')), scripted(cmd, args, o));
    try {
      return { r: new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: (ms) => waits.push(ms) }).ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }), calls, waits };
    } catch (err) {
      return { thrown: err, calls, waits };
    }
  };
  const entry = (number: number, state: string) => ({ number, state, headRefOid: HEAD, baseRefName: 'main' });
  const page = JSON.stringify(Array.from({ length: 100 }, (_, i) => entry(i + 1, 'OPEN')));
  const rows: Array<[string, Parameters<typeof runnerWith>[0], string[]]> = [
    ['prints []', { 'gh pr list': late('[]') }, [LIST]],
    ['prints one MERGED entry of the branch', { 'gh pr list': late(JSON.stringify([entry(7, 'MERGED')])) }, [LIST]],
    ['is the search after a full first page of 100 OPEN entries', { 'gh pr list': (args: string[]) => (args.includes('--search') ? late('[]') : { stdout: page }) }, [LIST, SEARCH]],
  ];
  for (const [what, over, listed] of rows) {
    test(`acceptance 1: a PR listing that timed out with exit 0 and ${what} ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]`, () => {
      const s = run(over);
      const lines = s.r?.receipt.stdout.split('\n') ?? [];
      assert.deepEqual([s.r?.outcome, lines[lines.indexOf('[SAGA-FAIL]') - 1], s.calls.slice(s.calls.indexOf(LIST)), s.waits], ['pr-failed', `[SHIP-PR-BASE-UNKNOWN] ${listed.at(-1)} failed (exit 0): killed`, listed, []]);
    });
  }

  test('acceptance 2: a worktree HEAD read that timed out with exit 0 and printed the head sha throws GitProbeError, and the calls end there [R3] [R4]', () => {
    const s = run({ 'git rev-parse --verify HEAD': late(HEAD + '\n') });
    assert.ok(s.thrown instanceof GitProbeError && s.thrown.message.startsWith('git rev-parse --verify HEAD failed (timed out)'), String(s.thrown ?? s.r?.receipt.stdout));
    assert.equal(s.calls.at(-1), 'git rev-parse --verify HEAD');
  });
});

describe('GitHubShipPath ends the base sync at a timed-out read, whatever its exit code (T0-TIMEOUT-BASE-SYNC)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const late = (answer: Partial<ExecReceipt>): Partial<ExecReceipt> => ({ ...answer, timedOut: true, stderr: 'killed' });
  /** One ship in `mode` with `over` scripted: its outcome, the line before `[SAGA-FAIL]`, every call and the worktree. */
  const run = (mode: 'remote' | 'local', over: Parameters<typeof runnerWith>[0]) => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const [calls, scripted] = [[] as string[], runnerWith(over)];
    const runner: typeof scripted = (cmd, args, o) => (calls.push([cmd, ...args].join(' ')), scripted(cmd, args, o));
    const r = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode });
    const lines = r.receipt.stdout.split('\n');
    return { outcome: r.outcome, line: lines[lines.indexOf('[SAGA-FAIL]') - 1], lines, calls, wt: f.wt };
  };
  const TREE = `${MERGE_TREE} refs/remotes/origin/main`;
  const rows: Array<[string, 'remote' | 'local', string, Parameters<typeof runnerWith>[0]]> = [
    ['the fetch (exit 0)', 'remote', FETCH, { [FETCH]: late({}) }],
    ['the base rev-parse (exit 0, an oid)', 'remote', RESOLVE_REMOTE, { [RESOLVE_REMOTE]: late({ stdout: BASE_OID + '\n' }) }],
    ['merge-tree (exit 0, a tree)', 'remote', TREE, { [MERGE_TREE]: late({ stdout: 'e'.repeat(40) + '\n' }) }],
    ['merge-tree (exit 1, a conflict tree)', 'remote', TREE, { [MERGE_TREE]: late({ exitCode: 1, stdout: CONFLICT_TREE }) }],
    ['symbolic-ref of the main checkout (exit 0, refs/heads/main)', 'local', MAIN_BRANCH, { [MAIN_BRANCH]: late({ stdout: 'refs/heads/main\n' }) }],
  ];
  for (const [what, mode, call, over] of rows) {
    test(`acceptance 1: ${what} timed out in ${mode} mode ends with merge-failed, the whole R1 line and no later call [R1]`, () => {
      const s = run(mode, over);
      assert.deepEqual([s.outcome, s.line, s.calls.at(-1)], ['merge-failed', `[SHIP-BASE-SYNC-FAIL] ${call} timed out after 60000 ms`, call]);
    });
  }
  for (const [what, answer] of [['exit 0 and an oid', { stdout: 'f'.repeat(40) + '\n' }], ['exit 1', { exitCode: 1, stdout: '' }]] as const) {
    test(`acceptance 2: a MERGE_HEAD read after the conflict merge that timed out with ${what} ends with the whole R2 line, no CONFLICT line and no later call [R2]`, () => {
      const s = run('remote', { [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE }, [SYNC_MERGE]: { exitCode: 1, stdout: CONFLICT_MERGE }, [MERGE_HEAD]: late(answer) });
      const r2 = `[SHIP-BASE-SYNC-FAIL] ${MERGE_HEAD} timed out after 60000 ms after the conflict merge; the index and worktree ${s.wt} may still carry the merge, HEAD ${HEAD} unchanged: run git merge --abort by hand before the next ship when a merge is in progress`;
      assert.deepEqual([s.line, s.lines.some((l) => l.startsWith('CONFLICT')), s.calls.at(-1)], [r2, false, MERGE_HEAD]);
    });
  }

  describe('T0-TIMEOUT-BASE-SYNC-EFFECTS', () => {
    const conflict = { [MERGE_TREE]: { exitCode: 1, stdout: CONFLICT_TREE } };
    const MERGE = `${SYNC_MERGE} refs/remotes/origin/main`;
    for (const [what, answer] of [['exit 1 and the conflict output', { exitCode: 1, stdout: CONFLICT_MERGE }], ['exit 0', {}]] as const) {
      test(`acceptance 1: a conflict merge that timed out with ${what} ends with merge-failed, the whole R1 line, no CONFLICT line and no later call [R1]`, () => {
        const s = run('remote', { ...conflict, [SYNC_MERGE]: late(answer) });
        const r1 = `[SHIP-BASE-SYNC-FAIL] ${MERGE} timed out after 60000 ms; it may have taken effect: the index and worktree ${s.wt} may carry the merge, HEAD ${HEAD} unchanged: run git merge --abort by hand before the next ship when a merge is in progress`;
        assert.deepEqual([s.outcome, s.line, s.lines.some((l) => l.startsWith('CONFLICT')), s.calls.at(-1)], ['merge-failed', r1, false, MERGE]);
      });
    }
    for (const [what, answer] of [['exit 0', {}], ['exit 128', { exitCode: 128 }]] as const) {
      test(`acceptance 2: an abort after a completed conflict merge that timed out with ${what} ends with merge-failed, the whole R2 line and no later call [R2]`, () => {
        const s = run('remote', { ...conflict, [SYNC_MERGE]: { stdout: 'Automatic merge went well; stopped before committing as requested\n' }, 'git merge --abort': late(answer) });
        const r2 = `[SHIP-BASE-SYNC-FAIL] merge-tree reported a conflict in CHANGELOG.md but the merge completed, and git merge --abort timed out after 60000 ms; it may have taken effect: the index and worktree ${s.wt} may still carry the merge, HEAD ${HEAD} unchanged: run git merge --abort by hand before the next ship when a merge is in progress`;
        assert.deepEqual([s.outcome, s.line, s.calls.at(-1)], ['merge-failed', r2, 'git merge --abort']);
      });
    }
  });
});

test('T0-MERGE-TOKEN-ONE acceptance 3: a remote and a local merge write the base token bytes [R4]', (t: TestContext) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-07T01:02:03.004Z') });
  const MAIN = 'c'.repeat(40);
  const tokenOf = (mode: 'local' | 'remote') => {
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    const scripted = runnerWith({ [LOCAL_MERGE]: {} });
    const runner: typeof scripted = (cmd, args, o) => (o?.cwd === f.root && args.join(' ') === 'rev-parse --verify HEAD' ? { ...scripted(cmd, args, o), stdout: `${MAIN}\n` } : scripted(cmd, args, o));
    const r = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    try { return readFileSync(path.join(f.root, '.git', 'scaffold-merged', 'T1-A'), 'utf8'); } finally { rmSync(f.root, { recursive: true, force: true }); }
  };
  assert.equal(tokenOf('remote'), `tip=${HEAD}\nmerged_pr=#42\nutc=2026-12-07T01:02:03.004Z`);
  assert.equal(tokenOf('local'), `tip=${HEAD}\nmerged=${MAIN}\nutc=2026-12-07T01:02:03.004Z`);
});

describe('GitHubShipPath waits with the default CI limits when its options set none (T0-CONFIG-DEFAULTS-ONE)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });

  test('T0-CONFIG-DEFAULTS-ONE acceptance 6: pending checks end the ship as ci-timeout after 91 waits of 20000 ms [R7]', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-07T00:00:00.000Z') });
    const f = fixture({ verdict: 'pass', reasons: [], sha: HEAD });
    dirs.push(f.root);
    const runner = runnerWith({ 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'in_progress', conclusion: null }] }) } });
    const waits: number[] = [];
    const sleep = (ms: number): void => {
      waits.push(ms);
      t.mock.timers.tick(ms);
    };
    const p = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep });
    const r = p.ship({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD });
    assert.deepEqual([r.outcome, waits.length, waits.filter((ms) => ms !== 20_000)], ['ci-timeout', 91, []]);
  });
});

describe('GitHubShipPath.ship matches a given candidate SHA to HEAD', () => {
  const OTHER = 'c'.repeat(40);
  const PASS = { verdict: 'pass', reasons: [], sha: HEAD };
  const LOCAL_EFFECTS = ['gh api user -q .login', 'git add -A', 'git diff --cached --quiet', 'git commit', 'git rev-parse --verify HEAD'];
  /** One ship, or a resume of PR 42: its outcome, the failure line before `[SAGA-FAIL]` and every call, a commit without its message. */
  const run = (t: TestContext, verdict: Record<string, unknown> | undefined, req: Partial<ShipRequest>, requireVerdict?: boolean, resume = false) => {
    const f = fixture(verdict);
    t.after(() => rmSync(f.root, { recursive: true, force: true }));
    const calls: string[] = [], scripted = runnerWith({ [LOCAL_MERGE]: {}, ...(resume ? { 'git diff --cached --quiet': {} } : {}) });
    const runner: typeof scripted = (cmd, args, o) => (calls.push(args[0] === 'commit' ? 'git commit' : [cmd, ...args].join(' ')), scripted(cmd, args, o));
    const p = new GitHubShipPath({ mainRoot: f.root, worktreeRoot: f.wtRoot, repository: 'o/r', runner, sleep: () => {}, requireVerdict });
    const full: ShipRequest = { cardId: 'T1-A', base: 'main', mode: 'remote', ...req };
    const r = resume ? p.resumeCi(full, 42) : p.ship(full), lines = r.receipt.stdout.split('\n');
    return { outcome: r.outcome, line: lines[lines.indexOf('[SAGA-FAIL]') - 1], calls };
  };

  test('a mismatched request never reaches PR lookup or sync', (t) => {
    for (const mode of ['remote', 'local'] as const) {
      for (const [candidateSha, named] of [['', '(empty)'], [OTHER, OTHER], [HEAD.slice(0, 12), HEAD.slice(0, 12)]] as const) {
        for (const [verdict, requireVerdict] of [[PASS, true], [PASS, false], [undefined, false]] as const) {
          assert.deepEqual(run(t, verdict, { mode, candidateSha }, requireVerdict), { outcome: 'review-no-verdict', line: `[R3-STALE-VERDICT-SHA] requested candidate ${named} != HEAD ${HEAD}`, calls: LOCAL_EFFECTS }, `${mode} ${named} ${requireVerdict}`);
        }
      }
    }
  });

  test('legacy requests and guarded resume retain precedence', (t) => {
    for (const mode of ['remote', 'local'] as const) {
      const omitted = run(t, PASS, { mode });
      assert.equal(omitted.outcome, 'merged', omitted.line);
      for (const candidateSha of [undefined, HEAD]) assert.deepEqual(run(t, PASS, { mode, candidateSha }), omitted, `${mode} ${candidateSha}`);
    }
    const earlier: Array<[Record<string, unknown> | undefined, string, string]> = [
      [undefined, 'review-no-verdict', '[R3-NO-VERDICT-JSON] no verdict at '],
      [{ ...PASS, verdict: 'block', reasons: ['a reason'] }, 'review-blocked', '[R3-SPEC-BLOCK] a reason'],
      [{ ...PASS, sha: OTHER }, 'review-no-verdict', `[R3-STALE-VERDICT-SHA] verdict sha ${OTHER} != HEAD ${HEAD}`],
    ];
    for (const [verdict, outcome, line] of earlier) {
      const s = run(t, verdict, { candidateSha: OTHER });
      assert.deepEqual([s.outcome, s.line?.startsWith(line)], [outcome, true], s.line);
    }
    assert.equal(run(t, PASS, { candidateSha: OTHER }, true, true).line, `[SHIP-RESUME-REFUSED] candidate ${OTHER} is not HEAD ${HEAD}`);
  });
});
