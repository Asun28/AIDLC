// Card T0-SHIP-REVIEWED-REMOTE-SHA (issue 1103): a remote ship over real git pushes the reviewed card commit from the card worktree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { runSync, scriptedRunner, type SyncRunner } from '../../src/probes/exec.ts';
import { cleanup } from './helpers.ts';
import { localRemote } from './ship-remote.ts';

test('T0-SHIP-REVIEWED-REMOTE-SHA acceptance 1: before gh pr merge, the bare origin holds the reviewed card commit, not the main checkout HEAD [R1] [R2]', () => {
  const f = localRemote();
  try {
    mkdirSync(path.join(f.wt, '.review'));
    writeFileSync(path.join(f.wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: f.sha }));
    const atMerge: Array<string | undefined> = [];
    const gh = scriptedRunner({
      'gh api user -q .login': { stdout: 'alice\n' },
      'gh pr list': { stdout: '[]' },
      'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
      'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
      // The merge succeeds only while the origin's card branch names the reviewed commit.
      'gh pr merge': () => {
        atMerge.push(f.remoteSha());
        return atMerge.at(-1) === f.sha ? {} : { exitCode: 1, stderr: 'origin does not hold the reviewed commit\n' };
      },
      'gh pr view': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: f.sha, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) },
    });
    // Git runs for real; only gh is scripted.
    const runner: SyncRunner = (command, args, options) => (command === 'git' ? runSync(command, args, options) : gh(command, args, options));
    const p = new GitHubShipPath({ mainRoot: f.main, worktreeRoot: f.wtRoot, repository: 'o/r', runner, ciTimeoutMs: 0, sleep: () => {} });
    const r = p.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
    assert.equal(r.outcome, 'merged', r.receipt.stdout);
    assert.deepEqual(atMerge, [f.sha], 'one gh pr merge, with the reviewed commit on the origin');
    assert.notEqual(atMerge[0], f.mainHead);
    assert.deepEqual([f.remoteSha(), p.readMergeToken('T1-A')?.tip], [f.sha, f.sha]);
  } finally {
    cleanup(f.root);
  }
});
