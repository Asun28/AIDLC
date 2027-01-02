// Card T0-SOURCE-COMMENT-REFERENCE-BUDGET (issue 1394): the src/**/*.ts comment lines that hold a card, requirement or acceptance
// reference, each counted once, stay at or below BASELINE. After a change removes some, lower BASELINE by hand to the printed count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { findCardIdComments } from '../../scripts/card-id-comments.ts';
import { git, tmpDir } from '../infra/helpers.ts';

/** The count of acceptance 2 at b244e896. Lower it by hand; no tool changes it. */
const BASELINE = 925;

/** The count of distinct `<file>:<line>` with a reference in a comment of a `.ts` file under `src/` of `files`, and whether it is at most `baseline`. */
function budget(files: Record<string, string>, baseline: number): { count: number; ok: boolean } {
  const lines = new Set(Object.entries(files).filter(([f]) => f.startsWith('src/') && f.endsWith('.ts')).flatMap(([f, text]) => findCardIdComments(text).map(({ line }) => `${f}:${line}`)));
  return { count: lines.size, ok: lines.size <= baseline };
}

/** The text of each regular `.ts` file under `src/` of `root`, by its path from `root` with `/`. No link is entered; Node's recursive listing would enter one. */
function sources(root: string): Record<string, string> {
  const files: Record<string, string> = {}, dirs = [path.join(root, 'src')];
  for (const dir of dirs) for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) dirs.push(f);
    else if (e.isFile() && f.endsWith('.ts')) files[path.relative(root, f).split(path.sep).join('/')] = readFileSync(f, 'utf8');
  }
  return files;
}

test('T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 1: each src/**/*.ts comment line with a reference counts once, and only a count above the baseline fails [R1] [R2]', () => {
  const base = { 'src/a.ts': '// T0-ONE\nconst a = 1;\n', 'src/b/c.ts': "// [R3] of card T0-TWO\nconst s = 'T0-STRING';\n" };
  const at = (files: Record<string, string>) => budget({ ...base, ...files }, 2);
  assert.deepEqual([at({}), at({ 'src/a.ts': '// T0-ONE\nconst a = 1; // T0-EXAMPLE\n' }), at({ 'src/d.ts': '// requirement R2\n' }), at({ 'src/d.ts': '/* acceptance 3 */\n' }),
    at({ 'src/d.ts': '// T0-EXAMPLE, R4 and acceptance 2\n' }), at({ 'src/a.ts': 'const a = 1;\n' }), at({ 'src/d.ts': '// rationale: the receipt binds the sha\n' }),
    at({ 'tests/e.test.ts': '// T0-TEST\n', 'scripts/f.ts': '// T0-SCRIPT\n', 'src/g.js': '// T0-JS\n', 'src/h.tsx': '// T0-TSX\n', 'src/i.md': '// T0-MD\n', 'tests/src/j.ts': '// T0-NESTED\n', 'src/k.ts.md': '// T0-SUFFIX\n' })],
  [{ count: 2, ok: true }, { count: 3, ok: false }, { count: 3, ok: false }, { count: 3, ok: false }, { count: 3, ok: false }, { count: 1, ok: true }, { count: 2, ok: true }, { count: 2, ok: true }]);
});

test('T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2: the src/**/*.ts comment lines with a reference are at most BASELINE [R3]', (t) => {
  const files = sources(path.resolve(import.meta.dirname, '..', '..'));
  assert.ok('src/core/types.ts' in files, 'the walk reads src/ and its subdirectories');
  const { count, ok } = budget(files, BASELINE);
  t.diagnostic(`src comment lines with a reference: ${count}; BASELINE ${BASELINE}`);
  assert.ok(ok, `${count} src/**/*.ts comment lines hold a card, requirement or acceptance reference, above BASELINE ${BASELINE}: remove the new one`);
});

test('T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2, the walk: a linked directory adds no file and need not be readable, a directory named like a file is read through, and a name keeps its characters [R3]', () => {
  const root = tmpDir();
  const files: Record<string, string> = { 'src/a.ts': 'a', 'src/dir.ts/b.ts': 'b', ...(path.sep === '/' ? { 'src/c\\d.ts': 'c' } : {}) };
  for (const [f, text] of Object.entries({ ...files, 'tests/e.ts': 'e', 'src/f.md': 'f' })) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), text);
  }
  symlinkSync(path.join(root, 'tests'), path.join(root, 'src', 'link.ts'), 'junction');
  chmodSync(path.join(root, 'tests'), 0o000); // no effect on Windows
  try {
    assert.deepEqual(sources(root), files);
  } finally {
    chmodSync(path.join(root, 'tests'), 0o700);
  }
});

/** The exit status and the output of the script of the pull request step with `ref` in `root`, without the Git settings of the system and the user. */
function referencesSince(root: string, ref: string): { status: number | null; out: string } {
  const r = spawnSync(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'scripts', 'card-id-comment-ci.ts'), ref], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 30, env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } });
  return { status: r.status, out: r.error?.message ?? r.stdout + r.stderr };
}

/** What the script finds in the commits of `root` after its merge base with `origin/main`; null where `root` is no checkout or has no such ref, as in the checkout of a pull request, where the step itself runs. */
function branchReferences(root: string): ReturnType<typeof referencesSince> | null {
  return readdirSync(root).includes('.git') && git(root, ['branch', '-r', '--list', 'origin/main']) !== '' ? referencesSince(root, 'refs/remotes/origin/main') : null;
}

test('T0-CARD-ID-COMMENT-BRANCH acceptance 1: a reference that an earlier commit of the branch adds is found, one of main is not, and an absent origin/main gives no result [R1] [R4]', (t) => {
  const root = tmpDir(), home = process.env.HOME;
  t.after(() => { if (home === undefined) delete process.env.HOME; else process.env.HOME = home; });
  writeFileSync(path.join(process.env.HOME = root, '.gitconfig'), '[diff]\n\torderFile = absent\n'); // a user setting that stops each git diff
  const commit = (file: string, text: string) => { writeFileSync(path.join(root, file), text); git(root, ['add', '-A']); git(root, ['commit', '-qm', 'c']); return git(root, ['rev-parse', 'HEAD']); };
  const main = (sha: string) => git(root, ['update-ref', 'refs/remotes/origin/main', sha]);
  assert.equal(branchReferences(root), null);
  git(root, ['init', '-q']);
  mkdirSync(path.join(root, 'src'));
  const fork = commit('src/a.ts', '// T0-OLD\n');
  commit('src/b.ts', '// T0-NEW\n');
  const branch = commit('src/c.ts', 'const c = 1;\n');
  assert.equal(branchReferences(root), null);
  main(fork);
  assert.deepEqual(branchReferences(root), { status: 1, out: 'src/b.ts:1: T0-NEW\n' });
  git(root, ['checkout', '-q', '--detach', fork]);
  main(commit('src/a.ts', '// another text\n'));
  git(root, ['checkout', '-q', '--detach', branch]);
  assert.deepEqual(branchReferences(root), { status: 1, out: 'src/b.ts:1: T0-NEW\n' }, 'the merge base, not the tip of main, is the other side');
  commit('src/b.ts', `// T0-${'N'.repeat(2 << 20)}\n`);
  assert.ok(branchReferences(root)!.out === `src/b.ts:1: T0-${'N'.repeat(2 << 20)}\n`, 'a report above the default output limit of spawnSync is whole');
  commit('src/b.ts', '// a reason\n');
  assert.deepEqual(branchReferences(root), { status: 0, out: '' });
  main(git(root, ['rev-parse', 'HEAD']));
  assert.deepEqual(branchReferences(root), { status: 0, out: '' }, 'HEAD is the merge base');
  for (const ref of ['', 'absent', '--fork-point']) assert.equal(referencesSince(root, ref).status, 2, `the ref "${ref}"`);
  main(git(root, ['commit-tree', '-m', 'no common history', `${fork}^{tree}`]));
  const { status, out } = branchReferences(root)!;
  assert.equal(status, 2, out);
  assert.match(out, /^card-id comment check error: /);
});

test('T0-CARD-ID-COMMENT-BRANCH acceptance 2: no commit of this branch adds a reference to a src comment [R3] [R4]', (t) => {
  const found = branchReferences(path.resolve(import.meta.dirname, '..', '..'));
  if (found === null) t.diagnostic('no origin/main here: the pull request step makes this check');
  assert.deepEqual(found ?? { status: 0, out: '' }, { status: 0, out: '' }, 'write the reason in the comment, not the id, and commit');
});
