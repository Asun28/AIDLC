// Card T0-GATE-LINE-CORE: the gate-line name encoding is written once, in src/core/ci-policy.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..', '..');

test('T0-GATE-LINE-CORE acceptance 4: under src/, only src/core/ci-policy.ts holds the text %5B [R6]', () => {
  const files = readdirSync(path.join(root, 'src'), { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .filter((f) => readFileSync(path.join(root, f), 'utf8').includes('%5B'))
    .sort();
  assert.deepEqual(files, ['src/core/ci-policy.ts']);
});

// Card T0-GATE-LINE-SHIP: the JSON escape of U+2028 for gate lines is written once, in the core printers.
/** The six characters of the JSON escape of U+2028: a backslash, then u2028. */
const ESCAPE = String.raw`\u2028`;

/** Each string literal or substitution-free template of `text` whose value is ESCAPE, as `file:line`. */
function escapeLiterals(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isStringLiteralLike(n) && n.text === ESCAPE) found.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

test('T0-GATE-LINE-SHIP acceptance 2: no .ts file under src/delivery/ holds a string literal whose value is the JSON escape of U+2028 [R2]', () => {
  const found = readdirSync(path.join(root, 'src', 'delivery'), { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .flatMap((f) => escapeLiterals(f, readFileSync(path.join(root, f), 'utf8')));
  assert.deepEqual(found, []);
});

test('T0-GATE-LINE-SHIP acceptance 3: the reader finds the escape in quotes and a plain template, not in a regex, a longer string or a template with a substitution [R2]', () => {
  assert.deepEqual([ESCAPE.length, ESCAPE.charCodeAt(0), ESCAPE.slice(1)], [6, 0x5c, 'u2028'], 'a backslash, then u2028');
  const fixture = [
    String.raw`const a = '\\u2028';`,
    String.raw`const b = "\\u2028";`,
    'const c = `' + String.raw`\\u2028` + '`;',
    String.raw`const r = /\\u2028/g;`,
    String.raw`const l = 'x\\u2028';`,
    'const t = `' + String.raw`\\u2028` + '${a}`;',
  ].join('\n');
  assert.deepEqual(escapeLiterals('fixture.ts', fixture), ['fixture.ts:1', 'fixture.ts:2', 'fixture.ts:3']);
});
