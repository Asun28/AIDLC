// Card T0-SOURCE-COMMENT-REFERENCE-BUDGET (issue 1394): the src/**/*.ts comment lines that hold a card, requirement or acceptance
// reference, each counted once, stay at or below BASELINE. After a change removes some, lower BASELINE by hand to the printed count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { findCardIdComments } from '../../scripts/card-id-comments.ts';
import { tmpDir } from '../infra/helpers.ts';

/** The count of acceptance 2 at b888b216. Lower it by hand; no tool changes it. */
const BASELINE = 925;

/** The count of distinct `<file>:<line>` with a reference in a comment of a `.ts` file under `src/` of `files`, and whether it is at most `baseline`. */
function budget(files: Record<string, string>, baseline: number): { count: number; ok: boolean } {
  const lines = new Set(Object.entries(files).filter(([f]) => f.startsWith('src/') && f.endsWith('.ts')).flatMap(([f, text]) => findCardIdComments(text).map(({ line }) => `${f}:${line}`)));
  return { count: lines.size, ok: lines.size <= baseline };
}

/** The text of each regular `.ts` file under `src/` of `root`, by its path from `root` with `/`. The recursive listing enters a linked directory, so what lies below a link is left out. */
function sources(root: string): Record<string, string> {
  const entries = readdirSync(path.join(root, 'src'), { recursive: true, withFileTypes: true }).map((e) => ({ e, f: path.join(e.parentPath, e.name) }));
  const links = entries.filter(({ e }) => e.isSymbolicLink()).map(({ f }) => f + path.sep);
  return Object.fromEntries(entries.filter(({ e, f }) => e.isFile() && f.endsWith('.ts') && !links.some((l) => f.startsWith(l)))
    .map(({ f }) => [path.relative(root, f).split(path.sep).join('/'), readFileSync(f, 'utf8')]));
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

test('T0-SOURCE-COMMENT-REFERENCE-BUDGET acceptance 2, the walk: a linked directory adds no file, a directory named like a file is read through, and a name keeps its characters [R3]', () => {
  const root = tmpDir();
  const files: Record<string, string> = { 'src/a.ts': 'a', 'src/dir.ts/b.ts': 'b', 'src/link.ts': 'l', ...(path.sep === '/' ? { 'src/c\\d.ts': 'c' } : {}) };
  for (const [f, text] of Object.entries({ ...files, 'tests/e.ts': 'e', 'src/f.md': 'f' })) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), text);
  }
  symlinkSync(path.join(root, 'tests'), path.join(root, 'src', 'link'), 'junction');
  assert.deepEqual(sources(root), files);
});
