// The shared git() helper of helpers.ts and the Git configuration of the machine (issue 1798).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpDir } from './helpers.ts';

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

/**
 * Runs CHILD with `config` in the [core] section of the user. No inherited GIT_ name and no setting of the system joins.
 * The child and its temp folder are in a repository whose value is `other`, which is no setting of the machine, and `GIT_CONFIG` names that file for `git config` alone.
 */
function runChild(config: string, other: string) {
  const home = tmpDir('aidlc-git-home-'), repoConfig = path.join(home, '.git', 'config');
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_')));
  const env = { ...inherited, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG: repoConfig, HOME: home, XDG_CONFIG_HOME: home, TEMP: home, TMP: home, TMPDIR: home };
  spawnSync('git', ['init', '-q'], { cwd: home, env, windowsHide: true });
  appendFileSync(repoConfig, `[core]\n\tautocrlf = ${other}\n`);
  writeFileSync(path.join(home, '.gitconfig'), `[core]\n${config}[init]\n\tdefaultBranch = other\n`);
  mkdirSync(path.join(home, 'git'));
  for (const file of ['ignored', 'git/ignore']) writeFileSync(path.join(home, file), 'a.txt\n');
  return spawnSync(process.execPath, ['--input-type=module', '-e', CHILD], { cwd: home, env, encoding: 'utf8', windowsHide: true });
}

const rows: Array<[name: string, config: string, autocrlf: string]> = [
  ['no core.autocrlf, and an ignore file at its default place', '', 'false'],
  ['an ignore file that core.excludesFile names, and core.autocrlf true', '\texcludesFile = ~/ignored\n\tautocrlf = true\n', 'true'],
  ['core.autocrlf with no value, which is true', '\tautocrlf\n', 'true'],
  ['core.autocrlf false', '\tautocrlf = false\n', 'false'],
  ['core.autocrlf input', '\tautocrlf = input\n', 'input'],
  ['core.autocrlf Input, which git reads in any case', '\tautocrlf = Input\n', 'Input'],
  ['core.autocrlf input, and a later true that wins', '\tautocrlf = input\n\tautocrlf = true\n', 'true'],
];
for (const [name, config, autocrlf] of rows) {
  test(`the git helper reads no setting of the machine but core.autocrlf, and it and plain git see the worktrees of each other unchanged: ${name}`, () => {
    const r = runChild(config, autocrlf === 'true' ? 'false' : 'true');
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { files: 'a.txt', keys: ['global\tcore.autocrlf', 'global\tcore.excludesfile'], autocrlf, changed: ['', ''] });
  });
}
for (const [name, config] of [['holds a section of its own', '\tautocrlf = "true\\n\\n[core]\\n\\thooksPath = true"\n'], ['ends in a space', '\tautocrlf = "input "\n'], ['stands in a file that git cannot read', '\tautocrlf = true\n[\n']] as const) {
  test(`the git helper stops on a core.autocrlf that ${name}`, () => assert.match(runChild(config, 'true').stderr, /AssertionError.*: core\.autocrlf of this machine: /));
}
