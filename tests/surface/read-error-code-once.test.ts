// Card T0-READ-ERROR-CODE-ONE: `readErrorCode` and its three read codes are declared once, in src/state/store.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import * as store from '../../src/state/store.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const READ_CODES = ['READ_FAILED', 'MALFORMED_JSON', 'SCHEMA_VIOLATION'];

const parse = (file: string, text: string): ts.SourceFile => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);

/** An expression with its parentheses, `as`, `satisfies`, `<T>` and `!` wrappers removed. */
function unwrap(n: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n) || ts.isNonNullExpression(n)) n = n.expression;
  return n;
}

/** Whether a source text holds an array literal whose string elements include all three read codes. */
function holdsReadCodes(file: string, text: string): boolean {
  let found = false;
  const visit = (n: ts.Node): void => {
    if (ts.isArrayLiteralExpression(n)) {
      const strings = n.elements.map(unwrap).filter((e) => ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)).map((e) => (e as ts.StringLiteralLike).text);
      if (READ_CODES.every((code) => strings.includes(code))) found = true;
    }
    ts.forEachChild(n, visit);
  };
  visit(parse(file, text));
  return found;
}

/** Every `.ts` file under src/ that holds the set, as a posix path from the repository root. */
function filesWithReadCodes(): string[] {
  return (readdirSync(path.join(root, 'src'), { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts'))
    .map((f) => `src/${f.split(path.sep).join('/')}`)
    .filter((f) => holdsReadCodes(f, readFileSync(path.join(root, f), 'utf8')))
    .sort();
}

test('acceptance 1: under src/, only src/state/store.ts holds an array literal of the three read codes [R2]', () => {
  assert.deepEqual(filesWithReadCodes(), ['src/state/store.ts']);
});

test('acceptance 2: the reader finds the set through each wrapper form and no array that lacks one code [R2]', () => {
  const found = [
    "const a = new Set(['READ_FAILED', 'MALFORMED_JSON', 'SCHEMA_VIOLATION']);",
    "const a = (['READ_FAILED', ('MALFORMED_JSON'), 'SCHEMA_VIOLATION']);",
    "const a = ['READ_FAILED', 'MALFORMED_JSON' as const, 'SCHEMA_VIOLATION'] as const;",
    "const a = ['READ_FAILED', 'MALFORMED_JSON', 'SCHEMA_VIOLATION' satisfies string] satisfies string[];",
    "const a = <const>['READ_FAILED', <const>'MALFORMED_JSON', 'SCHEMA_VIOLATION'];",
    "const a = ['READ_FAILED'!, 'MALFORMED_JSON', 'SCHEMA_VIOLATION']!;",
    'const a = [`READ_FAILED`, "MALFORMED_JSON", `SCHEMA_VIOLATION`];',
  ];
  for (const text of found) assert.equal(holdsReadCodes('f.ts', text), true, text);
  const missed = [
    "const a = ['READ_FAILED', 'MALFORMED_JSON'];",
    "const a = ['READ_FAILED', 'MALFORMED_JSON', 'SCHEMA'];",
    "const a = ['READ_FAILED']; const b = ['MALFORMED_JSON', 'SCHEMA_VIOLATION'];",
  ];
  for (const text of missed) assert.equal(holdsReadCodes('f.ts', text), false, text);
});

test('acceptance 3: store.readErrorCode returns a read code of a StoreError, and UNREADABLE for any other value [R1]', () => {
  const codes = READ_CODES.map((code) => store.readErrorCode(new store.StoreError(code, 'f', 'm')));
  assert.deepEqual(codes, READ_CODES);
  const others = [new store.StoreError('LOCKED', 'f', 'm'), new store.StoreError('NOT_FOUND', 'f', 'm'), Object.assign(new Error('m'), { code: 'READ_FAILED' }), 'READ_FAILED'];
  assert.deepEqual(others.map((err) => store.readErrorCode(err)), ['UNREADABLE', 'UNREADABLE', 'UNREADABLE', 'UNREADABLE']);
});

let options: ts.CompilerOptions | undefined;

/** The files under the root that the compiler resolves the import and export specifiers of a source text to, as posix paths
 * (`ts.resolveModuleName` with the options of tsconfig.json, CommonJS mode, as in layers.test.ts), so `./claims.js`,
 * `./claims.jsx` and `./../state/claims.ts` each become `src/state/claims.ts`. */
function importedFiles(file: string, text: string): string[] {
  options ??= ts.parseJsonConfigFileContent(ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile).config, ts.sys, root).options;
  return parse(file, text).statements
    .flatMap((s) => ((ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) && s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier) ? [s.moduleSpecifier.text] : []))
    .map((spec) => ts.resolveModuleName(spec, path.join(root, file), options!, ts.sys, undefined, undefined, ts.ModuleKind.CommonJS).resolvedModule?.resolvedFileName)
    .filter((resolved): resolved is string => resolved !== undefined)
    .map((resolved) => path.relative(root, resolved).split(path.sep).join('/'));
}

test('acceptance 4: neither src/state/board.ts nor src/state/bounds.ts imports src/state/claims.ts, by any spelling the compiler resolves [R3]', () => {
  const aliases = ["import { a } from './claims.ts';", "import { a } from './claims.js';", "import { a } from './claims.jsx';", "import { a } from './../state/claims.ts';", "export { a } from './claims.ts';"];
  for (const text of aliases) assert.deepEqual(importedFiles('src/state/board.ts', text), ['src/state/claims.ts'], text);
  for (const file of ['src/state/board.ts', 'src/state/bounds.ts']) {
    assert.deepEqual(importedFiles(file, readFileSync(path.join(root, file), 'utf8')).filter((f) => f === 'src/state/claims.ts'), [], file);
  }
});
