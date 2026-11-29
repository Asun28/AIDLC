import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fixTaskMarkerPath } from '../../src/state/paths.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** True when a source text has a `path.join` or `path.resolve` call with the string literal `'fix-task'` as an argument,
 * read from its syntax tree [R1] [R2]. */
function joinsFixTask(text: string, fileName: string): boolean {
  let found = false;
  const visit = (n: ts.Node): void => {
    if (
      ts.isCallExpression(n)
      && ts.isPropertyAccessExpression(n.expression)
      && ts.isIdentifier(n.expression.expression)
      && n.expression.expression.text === 'path'
      && (n.expression.name.text === 'join' || n.expression.name.text === 'resolve')
      && n.arguments.some((a) => ts.isStringLiteralLike(a) && a.text === 'fix-task')
    ) found = true;
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS));
  return found;
}

/** Every `.ts` file under src/, as a posix path from the repository root. */
function sourceFiles(): string[] {
  return readdirSync(path.join(root, 'src'), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort();
}

describe('fix-task marker path', () => {
  test('the fix-task path segment is joined in src/state/paths.ts only [R1] [R2]', () => {
    const files = sourceFiles().filter((f) => joinsFixTask(readFileSync(path.join(root, f), 'utf8'), f));
    assert.deepEqual(files, ['src/state/paths.ts']);
  });

  test('the finder reports a path.join of the fix-task segment in a built source (positive control)', () => {
    assert.equal(joinsFixTask("import path from 'node:path';\nconst f = path.join(x, 'fix-task');\n", 'control.ts'), true);
    assert.equal(joinsFixTask("const f = 'fix-task';\n", 'control.ts'), false);
  });

  test('fixTaskMarkerPath puts the marker file fix-task in the state root [R1]', () => {
    assert.equal(fixTaskMarkerPath(path.join('repo', '.aidlc')), path.join('repo', '.aidlc', 'fix-task'));
  });
});
