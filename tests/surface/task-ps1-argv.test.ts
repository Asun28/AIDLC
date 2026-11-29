import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..', '..');

function sourceFiles(dir: string, rel: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sourceFiles(path.join(dir, e.name), `${rel}/${e.name}`) : e.name.endsWith('.ts') ? [`${rel}/${e.name}`] : []);
}

function parse(file: string): ts.SourceFile {
  return ts.createSourceFile(file, readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}

/** Whether the syntax tree holds a string literal with exactly this text. */
function holdsLiteral(sf: ts.SourceFile, text: string): boolean {
  let found = false;
  const visit = (n: ts.Node): void => {
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text === text) found = true;
    else ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

describe('task.ps1 argv (T0-TASK-PS1-ARGV)', () => {
  test('1. one file under src/ holds the -ExecutionPolicy literal, src/delivery/ship.ts [R2]', () => {
    const files = sourceFiles(path.join(root, 'src'), 'src');
    assert.ok(files.includes('src/delivery/ship.ts') && files.includes('src/cli/main.ts'), 'the listing walks src/');
    const holders = files.filter((f) => holdsLiteral(parse(f), '-ExecutionPolicy'));
    assert.deepEqual(holders, ['src/delivery/ship.ts']);
  });
});
