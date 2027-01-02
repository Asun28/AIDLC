// The shared git() helper of helpers.ts and the Git configuration of the machine (issue 1798).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, tmpDir } from './helpers.ts';

/** A process of its own for each user configuration. `plain` is git as the code under test starts it. */
const CHILD = `
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { git, tmpDir } from ${JSON.stringify(pathToFileURL(path.join(import.meta.dirname, 'helpers.ts')).href)};
const plain = (cwd, args) => { const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const environment = JSON.stringify(process.env);
const repo = tmpDir('aidlc-git-helper-'), byPlain = path.join(repo, 'plain'), byHelper = path.join(repo, 'helper');
git(repo, ['init', '-q']);
writeFileSync(path.join(repo, 'a.txt'), 'one\\ntwo\\n');
git(repo, ['add', '-A']);
const files = git(repo, ['ls-files']), settings = git(repo, ['config', '--list', '--show-scope']).split(/\\r?\\n/).filter((line) => /^(system|global)/.test(line));
git(repo, ['commit', '-q', '--allow-empty', '-m', 'a']);
plain(repo, ['worktree', 'add', '-q', '-b', 'plain', byPlain]);
git(repo, ['worktree', 'add', '-q', '-b', 'helper', byHelper]);
const checkedOut = [byPlain, byHelper].map((dir) => path.join(dir, 'a.txt')), crlf = checkedOut.map((file) => readFileSync(file, 'utf8').includes('\\r'));
for (const file of checkedOut) utimesSync(file, 1, 1); // With the time of the checkout, git can call a file unchanged and not read it.
const changed = [git(byPlain, ['status', '--porcelain']), plain(byHelper, ['status', '--porcelain'])];
git(repo, ['config', 'core.autocrlf', 'false']);
console.log(JSON.stringify({ files, settings, crlf, changed, ofRepository: git(repo, ['config', 'core.autocrlf']), environmentKept: JSON.stringify(process.env) === environment }));
`;

/** Runs CHILD with `config` as the configuration of the user. No inherited GIT_ name and no setting of the system joins. */
function runChild(config: string) {
  const home = tmpDir('aidlc-git-home-');
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_')));
  writeFileSync(path.join(home, '.gitconfig'), config);
  mkdirSync(path.join(home, 'git'));
  for (const file of ['ignored', 'git/ignore']) writeFileSync(path.join(home, file), 'a.txt\n');
  return spawnSync(process.execPath, ['--input-type=module', '-e', CHILD], { env: { ...inherited, GIT_CONFIG_NOSYSTEM: '1', HOME: home, XDG_CONFIG_HOME: home }, encoding: 'utf8', windowsHide: true });
}

const rows: Array<[name: string, config: string, crlf: boolean]> = [
  ['no core.autocrlf, and an ignore file at its default place', '', false],
  ['core.autocrlf true, and an ignore file that core.excludesFile names', '[core]\n\tautocrlf = true\n\texcludesFile = ~/ignored\n', true],
  ['core.autocrlf false', '[core]\n\tautocrlf = false\n', false],
  ['core.autocrlf input', '[core]\n\tautocrlf = input\n', false],
];
for (const [name, config, crlf] of rows) {
  test(`the git helper reads no setting of the machine, and it and plain git see the worktrees of each other unchanged: ${name}`, () => {
    const r = runChild(config);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { files: 'a.txt', settings: ['global\tcore.autocrlf=input', 'global\tcore.excludesfile='], crlf: [crlf, false], changed: ['', ''], ofRepository: 'false', environmentKept: true });
  });
}

test('T0-TEST-GIT-ENV-ALL: a module that imports helpers.ts starts git, its own and that of the code under test, without the GIT_ names of its parent', () => {
  const other = tmpDir('aidlc-git-other-'), cwd = tmpDir('aidlc-git-env-');
  git(other, ['init', '-q']);
  const head = readFileSync(path.join(other, '.git', 'HEAD'), 'utf8');
  const script = `
import ${JSON.stringify(pathToFileURL(path.join(import.meta.dirname, 'helpers.ts')).href)};
import { spawnSync } from 'node:child_process';
const plain = (...args) => spawnSync('git', args, { encoding: 'utf8', windowsHide: true }).stdout.trim();
plain('init', '-q');
plain('symbolic-ref', 'HEAD', 'refs/heads/fixture');
console.log(JSON.stringify({ names: Object.keys(process.env).filter((name) => /^GIT_|^GITX$|^X_GIT_$/i.test(name)).sort(), branch: plain('symbolic-ref', '--short', 'HEAD'), at: plain('rev-parse', '--git-dir') }));
`;
  const inherited = { GIT_DIR: path.join(other, '.git'), GIT_INDEX_FILE: path.join(other, 'index'), git_author_name: 'x', GIT_CONFIG_COUNT: '0', GIT_CONFIG_NOSYSTEM: '1', GITX: 'kept', X_GIT_: 'kept', HOME: cwd, XDG_CONFIG_HOME: cwd };
  const machine = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/GIT/i.test(name))); // Linux can hold gitx beside GITX
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd, env: { ...machine, ...inherited }, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { names: ['GITX', 'GIT_CONFIG_NOSYSTEM', 'X_GIT_'], branch: 'fixture', at: '.git' });
  assert.equal(readFileSync(path.join(other, '.git', 'HEAD'), 'utf8'), head, 'the repository of GIT_DIR stays as it was');
});
