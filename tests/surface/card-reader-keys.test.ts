import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { Card } from '../../src/core/types.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const FILE = 'src/artifacts/card.ts';

/** The initializer of the `rawCard` variable in the card reader, read from its syntax tree. */
function rawCardInitializer(): { node: ts.Expression; source: ts.SourceFile } {
  const source = ts.createSourceFile(FILE, readFileSync(path.join(root, FILE), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let found: ts.Expression | undefined;
  const visit = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'rawCard' && n.initializer) found = n.initializer;
    ts.forEachChild(n, visit);
  };
  visit(source);
  assert.ok(found, `${FILE} declares no rawCard variable with an initializer`);
  return { node: found, source };
}

describe('card reader keys (card T0-CARD-READER-KEYS)', () => {
  test('the rawCard literal satisfies Record<Exclude<keyof Card, diagnosis>, unknown> [R1]', () => {
    const { node, source } = rawCardInitializer();
    assert.ok(ts.isSatisfiesExpression(node), `rawCard initializer is a ${ts.SyntaxKind[node.kind]}, not a satisfies expression`);
    assert.equal(node.type.getText(source).replace(/\s+/g, ' '), "Record<Exclude<keyof Card, 'diagnosis'>, unknown>");
    assert.ok(ts.isObjectLiteralExpression(node.expression), 'the expression inside satisfies is not an object literal');
  });

  test('the rawCard literal sets each key of the Card schema but diagnosis, once [R1]', () => {
    const { node, source } = rawCardInitializer();
    const literal = ts.isSatisfiesExpression(node) ? node.expression : node;
    assert.ok(ts.isObjectLiteralExpression(literal), 'rawCard initializer holds no object literal');
    const names = literal.properties.map((p) => p.name?.getText(source) ?? `<${ts.SyntaxKind[p.kind]}>`).sort();
    const keys = Object.keys(Card.shape).filter((k) => k !== 'diagnosis').sort();
    assert.deepEqual(names, keys);
  });
});
