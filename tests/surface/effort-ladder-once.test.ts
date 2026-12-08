// Card T0-EFFORT-LADDER-ONE (issue 567): the implementer's effort ladder and its fallback are read in one core function.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import * as roles from '../../src/core/roles.ts';
import type { EffortLevel, Role, RoleProfile } from '../../src/core/types.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const LADDER = ['low', 'medium', 'high'];

const profile = (role: Role, supportedEfforts: EffortLevel[]): RoleProfile => ({ role, provider: 'anthropic', model: 'claude-opus-5-5', supportedEfforts, tools: ['Read'], pool: 'anthropic:default', readOnly: false, roleCheck: 'not-run' });

/** Strip parentheses, `as`, `satisfies`, `<T>` and `!` around an expression. */
function unwrap(n: ts.Node): ts.Node {
  while (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n) || ts.isNonNullExpression(n)) n = n.expression;
  return n;
}

/** Each array literal of one file whose elements are exactly the strings low, medium and high, read from its syntax tree, as `<file>:<line>`. */
function ladderLiterals(file: string, text: string): string[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isArrayLiteralExpression(n)) {
      const texts = n.elements.map((e) => unwrap(e)).map((e) => (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e) ? e.text : undefined));
      if (texts.length === LADDER.length && texts.every((t, i) => t === LADDER[i])) out.push(`${file}:${source.getLineAndCharacterOfPosition(n.getStart(source)).line + 1}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(source);
  return out;
}

test('acceptance 1: implementerLadder returns the first implementer profile ladder, else a new low, medium, high array [R1]', () => {
  const own: EffortLevel[] = ['medium', 'xhigh'];
  const second: EffortLevel[] = ['low'];
  const withOne = [profile('planner', ['high']), profile('implementer', own)];
  assert.equal(roles.implementerLadder(withOne), own);
  assert.equal(roles.implementerLadder([...withOne, profile('implementer', second)]), own);
  assert.deepEqual(roles.implementerLadder([]), ['low', 'medium', 'high']);
  const none = [profile('planner', ['high']), profile('reviewer', ['max'])];
  assert.deepEqual(roles.implementerLadder(none), ['low', 'medium', 'high']);
  assert.notEqual(roles.implementerLadder(none), roles.implementerLadder(none));
});

test('acceptance 2: no .ts file directly in src/loop/ holds a low, medium, high array literal [R2]', () => {
  const dir = path.join(root, 'src', 'loop');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts')).sort();
  assert.ok(files.includes('controller.ts') && files.includes('card-runner.ts'), files.join(','));
  assert.deepEqual(files.flatMap((f) => ladderLiterals(`src/loop/${f}`, readFileSync(path.join(dir, f), 'utf8'))), []);
});

test('acceptance 3: the reader finds the literal through each wrapper and quote form and no other array [R2]', () => {
  const found: [string, string][] = [
    ['plain', `const a = ['low', 'medium', 'high'];`],
    ['parentheses', `const a = (['low', ('medium'), 'high']);`],
    ['as const', `const a = ['low', 'medium', 'high'] as const;`],
    ['satisfies', `const a = ['low', 'medium', 'high'] satisfies string[];`],
    ['<const>', `const a = <const>['low', <const>'medium', 'high'];`],
    ['non-null', `const a = x ?? ['low', 'medium' as const, 'high']!;`],
    ['double quotes', `const a = ["low", "medium", "high"];`],
    ['template literal', 'const a = [`low`, `medium`, `high`];'],
  ];
  for (const [name, text] of found) assert.deepEqual(ladderLiterals('x.ts', text), ['x.ts:1'], name);
  const notFound: [string, string][] = [
    ['another order', `const a = ['medium', 'low', 'high'];`],
    ['a fourth element', `const a = ['low', 'medium', 'high', 'xhigh'];`],
    ['one missing', `const a = ['low', 'medium'];`],
    ['a substitution', 'const a = [`low`, `${m}`, `high`];'],
  ];
  for (const [name, text] of notFound) assert.deepEqual(ladderLiterals('x.ts', text), [], name);
});

// Card T0-EFFORT-BASELINE (issue 567 part 1): a new episode opens at the assessed baseline, not at a medium fallback.
test('T0-EFFORT-BASELINE acceptance 4: no .ts file directly in src/loop/ holds the text includes(\'medium\') [R6]', () => {
  const dir = path.join(root, 'src', 'loop');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts')).sort();
  assert.ok(files.includes('card-runner.ts'), files.join(','));
  const matched = files.flatMap((f) => [...readFileSync(path.join(dir, f), 'utf8').matchAll(/includes\('medium'\)/g)].map((m) => `src/loop/${f}: ${m[0]}`));
  assert.deepEqual(matched, []);
});
