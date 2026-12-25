// Card T0-CLI-SECTIONS (issue 1563): each group of commands of the CLI is a function of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

test('T0-CLI-SECTIONS acceptance 1: mainProgram adds no command itself and calls each function that adds commands once [R1]', () => {
  const sf = ts.createSourceFile('main.ts', readFileSync(new URL('../../src/cli/main.ts', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true);
  const calls = (root: ts.Node): string[] => {
    const found: string[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n)) found.push(ts.isPropertyAccessExpression(n.expression) ? `.${n.expression.name.text}` : n.expression.getText(sf));
      ts.forEachChild(n, visit);
    };
    visit(root);
    return found;
  };
  const functions = sf.statements.filter(ts.isFunctionDeclaration).map((f) => ({ name: f.name!.text, calls: calls(f) }));
  const adding = functions.filter((f) => f.calls.includes('.command')).map((f) => f.name);
  assert.equal(adding.length, 11, adding.join(', '));
  const main = functions.find((f) => f.name === 'mainProgram')!;
  assert.deepEqual(main.calls.filter((name) => name === '.command' || adding.includes(name)), adding);
});
