// Card T0-WORKTREE-PATH-ONE: under src/, one call joins the worktree root with a card id, in src/delivery/worktree.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import * as worktreeApi from '../../src/delivery/worktree.ts';
import * as lib from '../../src/index.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** True when `n` is the identifier `cardId`, a property named `cardId`, or `card.id`. */
function isCardId(n: ts.Node): boolean {
  if (ts.isIdentifier(n)) return n.text === 'cardId';
  if (!ts.isPropertyAccessExpression(n)) return false;
  return n.name.text === 'cardId' || (n.name.text === 'id' && ts.isIdentifier(n.expression) && n.expression.text === 'card');
}

/** Each `path.join` call of `text` with two arguments whose second argument is a card id, as `file:line`. */
function cardJoins(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found: string[] = [];
  const visit = (n: ts.Node): void => {
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      ts.isIdentifier(n.expression.expression) &&
      n.expression.expression.text === 'path' &&
      n.expression.name.text === 'join' &&
      n.arguments.length === 2 &&
      isCardId(n.arguments[1]!)
    ) {
      found.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

test('acceptance 1: under src/, the one two-argument path.join with a card id is in src/delivery/worktree.ts [R2]', () => {
  const found = readdirSync(path.join(root, 'src'), { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort()
    .flatMap((f) => cardJoins(f, readFileSync(path.join(root, f), 'utf8')));
  assert.deepEqual(found.map((site) => site.replace(/:\d+$/, '')), ['src/delivery/worktree.ts'], found.join(', '));
});

test('acceptance 2: the reader finds a two-argument path.join with cardId, a cardId property or card.id, and no other call [R2]', () => {
  const fixture = [
    'path.join(r, cardId);',
    'path.join(r, input.cardId);',
    'path.join(r(), card.id);',
    "path.join(r, 'x', cardId);",
    'path.join(r, card.name);',
    'other.join(r, cardId);',
    'path.join(r, other.id);',
    'path.join(r, cardIds);',
    'path.resolve(r, cardId);',
  ].join('\n');
  assert.deepEqual(cardJoins('fixture.ts', fixture), ['fixture.ts:1', 'fixture.ts:2', 'fixture.ts:3']);
});

test('acceptance 3: cardWorktreePath joins the worktree root with the card id, from its module and from the library [R1]', () => {
  assert.equal(worktreeApi.cardWorktreePath('R', 'T1-A'), path.join('R', 'T1-A'));
  assert.equal(lib.cardWorktreePath('R', 'T1-A'), path.join('R', 'T1-A'));
});
