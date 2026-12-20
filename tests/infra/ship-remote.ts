// Card T0-SHIP-LOCAL-REMOTE-FIXTURE (issue 1103): a local bare origin, a main checkout and a linked card worktree, for ship tests over real git.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { git, tmpDir } from './helpers.ts';

/**
 * Under one temporary `root`: a bare origin whose `main` is the base commit `mainHead`, a main checkout of it, and a linked
 * worktree `wtRoot/<cardId>` of the branch `cardId`, one commit ahead at `sha`. `wtRoot` lies in no checkout, and `.review/`
 * is ignored. `remoteSha()` reads the origin's `refs/heads/<cardId>`, undefined while it is absent. The caller removes `root`.
 */
export function localRemote(cardId = 'T1-A') {
  const root = tmpDir('aidlc-remote-');
  const [origin, main, wtRoot] = [path.join(root, 'origin.git'), path.join(root, 'main'), path.join(root, 'wt')];
  const wt = path.join(wtRoot, cardId);
  git(root, ['init', '-q', '--bare', '-b', 'main', origin]);
  git(root, ['init', '-q', '-b', 'main', main]);
  writeFileSync(path.join(main, '.gitignore'), '.review/\n');
  git(main, ['add', '.gitignore']);
  git(main, ['commit', '-q', '-m', 'base']);
  git(main, ['remote', 'add', 'origin', origin]);
  git(main, ['push', '-q', 'origin', 'main']);
  git(main, ['worktree', 'add', '-q', '-b', cardId, wt]);
  git(wt, ['commit', '-q', '--allow-empty', '-m', cardId]);
  const remoteSha = (): string | undefined => git(origin, ['for-each-ref', '--format=%(objectname)', `refs/heads/${cardId}`]) || undefined;
  return { root, origin, main, wtRoot, wt, sha: git(wt, ['rev-parse', 'HEAD']), mainHead: git(main, ['rev-parse', 'HEAD']), remoteSha };
}
