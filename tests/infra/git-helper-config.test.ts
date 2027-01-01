// The shared git() helper of helpers.ts and the Git configuration of the machine (issue 1798).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, tmpDir } from './helpers.ts';

/** A process of its own for each user configuration: the helper reads the machine once. `plain` is git as the code under test starts it. */
const CHILD = `
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { git, tmpDir } from ${JSON.stringify(pathToFileURL(path.join(import.meta.dirname, 'helpers.ts')).href)};
const plain = (cwd, args) => { const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true }); return r.status === 0 ? r.stdout.trim() : r.stderr; };
const repo = tmpDir('aidlc-git-helper-'), byPlain = path.join(repo, 'plain'), byHelper = path.join(repo, 'helper');
git(repo, ['init', '-q']);
writeFileSync(path.join(repo, 'a.txt'), 'one\\ntwo\\n');
git(repo, ['add', '-A']);
const files = git(repo, ['ls-files']), keys = git(repo, ['config', '--list', '--show-scope', '--name-only']).split(/\\r?\\n/).filter((line) => /^(system|global)/.test(line));
git(repo, ['commit', '-q', '--allow-empty', '-m', 'a']);
plain(repo, ['worktree', 'add', '-q', '-b', 'plain', byPlain]);
git(repo, ['worktree', 'add', '-q', '-b', 'helper', byHelper]);
console.log(JSON.stringify({ files, keys, autocrlf: git(repo, ['config', 'core.autocrlf']), changed: [git(byPlain, ['status', '--porcelain']), plain(byHelper, ['status', '--porcelain'])] }));
`;

/** No inherited GIT_ name moves a git of the child, and no setting of the system joins the row. */
const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_')));
const rows: Array<[name: string, config: string, autocrlf: string]> = [
  ['no core.autocrlf, and an ignore file at its default place', '', 'false'],
  ['an ignore file that core.excludesFile names, and core.autocrlf true', '\texcludesFile = ~/ignored\n\tautocrlf = true\n', 'true'],
  ['core.autocrlf with no value, which is true', '\tautocrlf\n', 'true'],
  ['core.autocrlf false', '\tautocrlf = false\n', 'false'],
  ['core.autocrlf input', '\tautocrlf = input\n', 'input'],
  ['core.autocrlf input, and a later true that wins', '\tautocrlf = input\n\tautocrlf = true\n', 'true'],
];
for (const [name, config, autocrlf] of rows) {
  test(`the git helper reads no setting of the machine but core.autocrlf, and it and plain git see the worktrees of each other unchanged: ${name}`, () => {
    const home = tmpDir('aidlc-git-home-');
    // The child and its temp folder are in a repository with a value of its own, which is no setting of the machine.
    git(home, ['init', '-q']);
    git(home, ['config', 'core.autocrlf', autocrlf === 'true' ? 'false' : 'true']);
    writeFileSync(path.join(home, '.gitconfig'), `[core]\n${config}[init]\n\tdefaultBranch = other\n`);
    mkdirSync(path.join(home, 'git'));
    for (const file of ['ignored', 'git/ignore']) writeFileSync(path.join(home, file), 'a.txt\n');
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', CHILD], { cwd: home, env: { ...inherited, GIT_CONFIG_NOSYSTEM: '1', HOME: home, XDG_CONFIG_HOME: home, TEMP: home, TMP: home, TMPDIR: home }, encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { files: 'a.txt', keys: ['global\tcore.autocrlf', 'global\tcore.excludesfile'], autocrlf, changed: ['', ''] });
  });
}
