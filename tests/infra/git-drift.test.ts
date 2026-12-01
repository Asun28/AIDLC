// Card T0-CARD-DRIFT-CORE: GitProbe.lastCommitOf and changedBetween on a temporary repository, and the arguments they hand to git.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitProbe } from '../../src/probes/git.ts';
import { runSync, type SyncRunner } from '../../src/probes/exec.ts';
import { git, tmpDir } from './helpers.ts';

/** A probe on the real runner that records the arguments of each call. */
function probe() {
  const calls: string[][] = [];
  const runner: SyncRunner = (command, args, options) => (calls.push(args), runSync(command, args, options));
  return { p: new GitProbe(runner), calls };
}
/** A new repository; `commit` writes each file (null deletes it), commits and returns the commit id. */
function repo(config: string[] = []) {
  const dir = tmpDir('aidlc-drift-');
  git(dir, ['init', '-q']);
  if (config.length) git(dir, ['config', ...config]);
  const commit = (files: Record<string, string | null>): string => {
    for (const [f, text] of Object.entries(files)) if (text === null) rmSync(path.join(dir, f)); else writeFileSync(path.join(dir, f), text);
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'c']);
    return git(dir, ['rev-parse', 'HEAD']);
  };
  return { dir, commit };
}

const L = repo();
L.commit({ 'a.md': '1' });
const L2 = L.commit({ 'a.md': '2' });
const L3 = L.commit({ 'b.md': '1' });
const B1 = L.commit({ '[a].md': '1' });
const B2 = L.commit({ 'a.md': '3' });

// Acceptance 1 [R1]
test('lastCommitOf gives the newer of two commits that change a file', () => assert.equal(probe().p.lastCommitOf(L.dir, L3, 'a.md'), L2));
test('lastCommitOf gives nothing for a file no commit changes', () => assert.equal(probe().p.lastCommitOf(L.dir, L3, 'none.md'), undefined));
test('lastCommitOf gives nothing for a tip that does not exist', () => assert.equal(probe().p.lastCommitOf(L.dir, 'refs/heads/none', 'a.md'), undefined));
test('lastCommitOf reads [a].md literally: the commit that changes it, not the newer one that changes only a.md', () => assert.equal(probe().p.lastCommitOf(L.dir, B2, '[a].md'), B1));

const D = repo();
const D1 = D.commit({ 'keep.md': '1', 'chg.md': '1', 'del.md': '1', 'flip.md': '1', 'a b.md': '1', 'a.md': '1', '[a].md': '1' });
D.commit({ 'flip.md': '2' });
const D3 = D.commit({ 'chg.md': '2', 'del.md': null, 'add.md': '1', 'flip.md': '1', 'a b.md': '2', 'a.md': '2' });
const between = (files: string[], from = D1) => probe().p.changedBetween(D.dir, from, D3, files);

// Acceptance 2 [R2]
test('changedBetween lists a changed, a deleted and an added file', () => assert.deepEqual(between(['chg.md', 'del.md', 'add.md']), ['add.md', 'chg.md', 'del.md']));
test('changedBetween leaves out an unchanged file', () => assert.deepEqual(between(['keep.md', 'chg.md']), ['chg.md']));
test('changedBetween leaves out a file changed and changed back between the two commits', () => assert.deepEqual(between(['flip.md']), []));
test('changedBetween returns a name with a space unquoted', () => assert.deepEqual(between(['a b.md']), ['a b.md']));
test('changedBetween reads [a].md literally', () => assert.deepEqual(between(['[a].md']), []));
test('changedBetween gives nothing for an id git does not know', () => assert.equal(between(['chg.md'], 'f'.repeat(40)), undefined));
test('changedBetween returns a renamed file under its old and its new name when diff.renames is true', () => {
  const R = repo(['diff.renames', 'true']);
  const from = R.commit({ 'old.md': 'line one\nline two\nline three\n' });
  const to = R.commit({ 'old.md': null, 'new.md': 'line one\nline two\nline three\n' });
  assert.deepEqual(probe().p.changedBetween(R.dir, from, to, ['old.md', 'new.md']), ['new.md', 'old.md']);
});
test('changedBetween of no files returns an empty list and calls git not at all', () => {
  const { p, calls } = probe();
  assert.deepEqual([p.changedBetween(D.dir, D1, D3, []), calls], [[], []]);
});

// Acceptance 4 [R1] [R2]
test('the two reads hand git exactly the arguments of R1 and R2', () => {
  const { p, calls } = probe();
  p.lastCommitOf(L.dir, L3, 'a.md');
  p.changedBetween(D.dir, D1, D3, ['chg.md', 'a b.md']);
  assert.deepEqual(calls, [
    ['--literal-pathspecs', 'log', '-1', '--format=%H', L3, '--', 'a.md'],
    ['--literal-pathspecs', 'diff', '--name-only', '-z', '--no-renames', D1, D3, '--', 'chg.md', 'a b.md'],
  ]);
});
