// Card T0-SHIP-LOCAL-REMOTE-FIXTURE (issue 1103): the fixture of ship-remote.ts pushes over real git and reads its bare origin back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, git } from './helpers.ts';
import { localRemote } from './ship-remote.ts';

test('T0-SHIP-LOCAL-REMOTE-FIXTURE acceptance 1: a push from the linked card worktree puts the card commit on the bare origin [R1] [R2] [R3] [R4] [R5]', () => {
  const f = localRemote();
  try {
    assert.equal(path.resolve(git(f.wt, ['rev-parse', '--path-format=absolute', '--git-common-dir'])), path.join(f.main, '.git'), 'a linked worktree');
    assert.notEqual(spawnSync('git', ['rev-parse', '--git-dir'], { cwd: f.wtRoot, windowsHide: true }).status, 0, 'git finds no repository from the worktree root');
    mkdirSync(path.join(f.wt, '.review'));
    writeFileSync(path.join(f.wt, '.review', 'T1-A.json'), '{}');
    assert.equal(git(f.wt, ['status', '--porcelain']), '', 'a verdict file stages nothing');
    assert.deepEqual([git(f.origin, ['rev-parse', 'refs/heads/main']), f.remoteSha()], [f.mainHead, undefined], 'the origin holds the base and no card branch');
    assert.notEqual(f.sha, f.mainHead);
    git(f.wt, ['push', '-q', 'origin', 'T1-A']);
    assert.equal(f.remoteSha(), f.sha);
  } finally {
    cleanup(f.root);
  }
  assert.deepEqual([existsSync(f.root), existsSync(f.wt)], [false, false], 'cleanup of the root removes the whole fixture');
});
