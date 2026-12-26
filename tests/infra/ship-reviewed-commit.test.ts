// Card T0-SHIP-REVIEWED-COMMIT: the ship pushes and merges the commit of the verdict, also when the card branch is at a later one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { runSync, scriptedRunner, type SyncRunner } from '../../src/probes/exec.ts';
import { git, tmpDir } from './helpers.ts';

// The ship runs git with the environment of this process: a GIT_ name of a parent (a hook) would move it off the test repository.
for (const name of Object.keys(process.env)) if (name.toUpperCase().startsWith('GIT_')) delete process.env[name];

for (const mode of ['local', 'remote'] as const) {
  test(`T0-SHIP-REVIEWED-COMMIT acceptance 1: mode ${mode} ships the reviewed commit, not the later commit of the branch [R1]`, () => {
    const root = path.join(tmpDir('aidlc-reviewed-'), 'repo');
    const origin = path.join(root, '..', 'origin.git');
    const wt = path.join(root, '..', 'wt', 'T1-A');
    const commit = (dir: string, name: string): string => {
      writeFileSync(path.join(dir, name), `${name}\n`);
      for (const args of [['add', '-A'], ['commit', '-q', '-m', name]]) git(dir, args);
      return git(dir, ['rev-parse', 'HEAD']);
    };
    mkdirSync(root);
    git(root, ['init', '-q', '-b', 'main']);
    for (const [key, value] of [['user.name', 't'], ['user.email', 't@example.com'], ['commit.gpgsign', 'false'], ['core.hooksPath', path.join(root, '.git', 'hooks')]] as const) git(root, ['config', key, value]);
    writeFileSync(path.join(root, '.git', 'info', 'exclude'), '.review/\n');
    commit(root, 'base.txt');
    for (const args of [['init', '-q', '--bare', origin], ['remote', 'add', 'origin', origin], ['push', '-q', 'origin', 'main'], ['worktree', 'add', '-q', '-b', 'T1-A', wt]]) git(root, args);
    const reviewed = commit(wt, 'reviewed.txt');
    const later = commit(wt, 'later.txt');
    git(wt, ['checkout', '-q', reviewed]);
    git(root, ['update-ref', `refs/tags/${reviewed}`, later]); // `git push <sha>:<ref>` takes a tag of that name before the commit
    mkdirSync(path.join(wt, '.review'));
    writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: reviewed }));
    const gh = scriptedRunner({
      'gh api user': { stdout: 'alice\n' },
      'gh pr list': { stdout: '[]' },
      'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
      'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
      'gh pr merge': {},
      'gh pr view': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: reviewed, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) },
    });
    const runner: SyncRunner = (cmd, args, opts) => (cmd === 'git' ? runSync : gh)(cmd, args, opts);
    const r = new GitHubShipPath({ mainRoot: root, worktreeRoot: path.dirname(wt), repository: 'o/r', runner, sleep: () => {} }).ship({ cardId: 'T1-A', base: 'main', mode });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    if (mode === 'remote') assert.equal(git(origin, ['rev-parse', 'refs/heads/T1-A']), reviewed);
    else assert.deepEqual([git(root, ['rev-parse', 'HEAD^2']), git(root, ['log', '-1', '--format=%s'])], [reviewed, "Merge branch 'T1-A'"]);
    assert.equal(git(root, ['rev-parse', 'refs/heads/T1-A']), later, 'the later commit stays on the branch');
  });
}

test('T0-RED-TESTS-BASE acceptance 3: publish pushes the candidate, not a tag that has its sha as a name [R2]', () => {
  const root = path.join(tmpDir('aidlc-published-'), 'repo'), origin = path.join(root, '..', 'origin.git'), wt = path.join(root, '..', 'wt', 'T1-A');
  mkdirSync(root);
  const commit = (dir: string): string => (git(dir, ['commit', '-q', '--allow-empty', '-m', 'c']), git(dir, ['rev-parse', 'HEAD']));
  git(root, ['init', '-q', '-b', 'main']);
  const base = commit(root);
  for (const args of [['init', '-q', '--bare', origin], ['remote', 'add', 'origin', origin], ['push', '-q', 'origin', 'main'], ['worktree', 'add', '-q', '-b', 'T1-A', wt]]) git(root, args);
  const candidateSha = commit(wt);
  git(root, ['update-ref', `refs/tags/${candidateSha}`, base]);
  const other = scriptedRunner({ 'gh api user': { stdout: 'alice\n' }, 'gh pr list': { stdout: '[]' }, 'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' }, scan: {} });
  const r = new GitHubShipPath({ mainRoot: root, worktreeRoot: path.dirname(wt), repository: 'o/r', runner: (cmd, args, opts) => (cmd === 'git' ? runSync : other)(cmd, args, opts), secretScan: { command: ['scan'], timeoutMs: 1000, findingExitCode: 2 } }).publish!({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha });
  assert.equal(r.ok, true, r.detail);
  assert.equal(git(origin, ['rev-parse', 'refs/heads/T1-A']), candidateSha);
});
