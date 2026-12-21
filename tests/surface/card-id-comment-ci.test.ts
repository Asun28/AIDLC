// Card T0-CARD-ID-COMMENT-CI (issue 1385): scripts/card-id-comment-ci.ts fails on a reference that HEAD adds to a src comment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { git, tmpDir } from '../infra/helpers.ts';

const script = path.resolve(import.meta.dirname, '..', '..', 'scripts', 'card-id-comment-ci.ts');
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.toUpperCase().startsWith('GIT_'))); // a parent's GIT_DIR moves git off the fixture
const run = (cwd: string) => { const r = spawnSync(process.execPath, [script], { cwd: path.join(cwd, 'src'), encoding: 'utf8', env: { ...env, [process.platform === 'win32' ? 'Git_Diff_Opts' : 'GIT_DIFF_OPTS']: '--unified=3' } }); return [r.status, r.stdout, r.stderr]; };
const repo = () => { const dir = tmpDir('aidlc-id-ci-'); git(dir, ['init', '-q']); git(dir, ['config', 'diff.interHunkContext', '9']); git(dir, ['config', 'diff.relative', 'true']); mkdirSync(path.join(dir, 'src')); return dir; };
const commit = (dir: string, files: Record<string, string>) => { for (const [f, t] of Object.entries(files)) writeFileSync(path.join(dir, f), t); git(dir, ['add', '-A']); git(dir, ['commit', '-qm', 'c']); };

test('T0-CARD-ID-COMMENT-CI acceptance 1: only references on lines HEAD adds to a comment of src/**/*.ts fail, each with file, line and id [R1] [R2] [R3]', () => {
  const dir = repo();
  commit(dir, { 'src/keep.ts': '// T0-CUT\n/* a block that names T0-OLD\n   and ends here */\nconst a = 1;\n// T0-NEAR stays\nconst b = 1;\n', 'src/gone.ts': '// T0-GONE\n', 'src/move.ts': '// T0-MOVED\n', 'src/edit.ts': '// T0-EDIT\n// T0-KEPT\n' + 'const m = 1;\n'.repeat(6) });
  git(dir, ['rm', '-q', 'src/gone.ts']);
  git(dir, ['mv', 'src/move.ts', 'src/moved.ts']);
  git(dir, ['mv', 'src/edit.ts', 'src/edited.ts']);
  commit(dir, { 'src/keep.ts': '/* a block that names T0-OLD\n   a new line: T0-ADDED, a NUL \0 and  @@ -1 +1 @@\n   and ends here */\nconst a = 2; // [R3], acceptance 2, after the R3 review\n// T0-NEAR stays\nconst b = 2;\n',
    'src/edited.ts': '// T0-EDIT, an edited line\n// T0-KEPT\n' + 'const m = 1;\n'.repeat(6) + '// T0-RENAMED\n', 'src/new é .ts': "export const s = 'T0-STRING'; // T0-NEW\n", 'x.ts': '// T0-ROOT\n', 'src/x.md': '// T0-DOC\n' });
  assert.deepEqual(run(dir), [1, 'src/edited.ts:1: T0-EDIT\nsrc/edited.ts:9: T0-RENAMED\nsrc/keep.ts:2: T0-ADDED\nsrc/keep.ts:4: R3\nsrc/keep.ts:4: acceptance 2\nsrc/new é .ts:1: T0-NEW\n', '']);
});

test('T0-CARD-ID-COMMENT-CI acceptance 2: with no first parent of HEAD the check errs with exit 2, and with no added reference it exits 0 [R4] [R5]', () => {
  const dir = repo();
  commit(dir, { 'src/a.ts': '// T0-OLD\n' });
  const [status, stdout, stderr] = run(dir);
  assert.deepEqual([status, stdout], [2, '']);
  assert.match(String(stderr), /^card-id comment check error: \S/);
  commit(dir, { 'src/a.ts': '// T0-OLD\n// the R3 review of a rationale\n' });
  assert.deepEqual(run(dir), [0, '', '']);
  const clone = tmpDir('aidlc-id-ci-'); git(dir, ['config', 'uploadpack.allowFilter', 'true']); git(clone, ['clone', '-q', '--no-local', '--filter=blob:none', dir, '.']);
  assert.deepEqual(run(clone).slice(0, 2), [2, '']); // a partial clone lacks the blobs, and the check fetches none
});

test('T0-CARD-ID-COMMENT-GITLINK acceptance 1: a gitlink at a src/**/*.ts path, added, modified or renamed, is skipped, and a reference after it still fails (issue 1416) [R1] [R2]', () => {
  const dir = repo();
  commit(dir, { 'src/a.ts': '// T0-OLD\n' });
  const link = (file: string, id: string) => { git(dir, ['update-index', '--add', '--cacheinfo', `160000,${id},${file}`]); git(dir, ['commit', '-qm', 'g']); }; // a gitlink names a commit
  link('src/sub.ts', git(dir, ['rev-parse', 'HEAD']));
  assert.deepEqual(run(dir), [0, '', '']);
  link('src/sub.ts', git(dir, ['rev-parse', 'HEAD']));
  assert.deepEqual(run(dir), [0, '', '']);
  writeFileSync(path.join(dir, 'src', 'z.ts'), '// T0-NEW\n');
  git(dir, ['update-index', '--add', '--chmod=+x', 'src/z.ts']);
  git(dir, ['update-index', '--force-remove', 'src/sub.ts']);
  link('src/moved.ts', git(dir, ['rev-parse', 'HEAD:src/sub.ts']));
  assert.match(git(dir, ['diff', '--raw', '-M', 'HEAD^1', 'HEAD']), /^:160000 160000 \S+ \S+ R100\tsrc\/sub\.ts\tsrc\/moved\.ts\n:000000 100755 /);
  assert.deepEqual(run(dir), [1, 'src/z.ts:1: T0-NEW\n', '']);
});
