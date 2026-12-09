// Card T0-REVIEW-ALLOWANCE-CONST: outside src/core/, no number literal stands beside a review counter; the allowance constants stand there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { cardFamily } from '../infra/card-family.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const COUNTERS = new Set(['substantiveDecisions', 'substantiveBlocks', 'noVerdictRetriesUsed']);
const K = ts.SyntaxKind;
const COMPARE = new Set([K.LessThanToken, K.LessThanEqualsToken, K.GreaterThanToken, K.GreaterThanEqualsToken, K.EqualsEqualsToken, K.EqualsEqualsEqualsToken, K.ExclamationEqualsToken, K.ExclamationEqualsEqualsToken]);

const strip = (e: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(e) ? strip(e.expression) : e);
const isCounter = (e: ts.Expression): boolean => {
  const s = strip(e);
  return (ts.isIdentifier(s) && COUNTERS.has(s.text)) || (ts.isPropertyAccessExpression(s) && COUNTERS.has(s.name.text));
};
const isNumber = (e: ts.Expression): boolean => ts.isNumericLiteral(strip(e));

/** Each comparison of a review counter with a number literal, and each subtraction of a counter from one, as `file:line expression`. */
function scan(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.kind;
      const hit = COMPARE.has(op)
        ? (isCounter(n.left) && isNumber(n.right)) || (isNumber(n.left) && isCounter(n.right))
        : op === K.MinusToken && isNumber(n.left) && isCounter(n.right);
      if (hit) out.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} ${n.getText(sf)}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

test('acceptance 1: the scan flags a number literal beside a review counter and nothing else [R2]', () => {
  const flagged = ['x.substantiveBlocks >= 2', '2 <= x.substantiveDecisions', 'noVerdictRetriesUsed > 1', '(x.noVerdictRetriesUsed) === 0', '2 - x.substantiveDecisions'];
  const clean = ['x.substantiveDecisions >= MAX_SUBSTANTIVE_REVIEW_DECISIONS', 'x.substantiveDecisions + 1', 'x.substantiveBlocks !== cycle', 'x.substantiveDecisions >= (a ?? MAX_R3_DECISIONS) - 1', 'x.attempts >= 2'];
  for (const fixture of flagged) assert.deepEqual(scan('f.ts', `const v = ${fixture};\n`), [`f.ts:1 ${fixture}`], fixture);
  for (const fixture of clean) assert.deepEqual(scan('f.ts', `const v = ${fixture};\n`), [], fixture);
});

test('acceptance 2: no .ts file under src/ outside src/core/ sets a number literal beside a review counter [R1] [R2]', () => {
  const found: string[] = [];
  for (const entry of readdirSync(path.join(root, 'src'), { recursive: true })) {
    const rel = `src/${String(entry).replace(/\\/g, '/')}`;
    if (rel.endsWith('.ts') && !rel.startsWith('src/core/')) found.push(...scan(rel, readFileSync(path.join(root, rel), 'utf8')));
  }
  assert.deepEqual(found, [], `read the allowance constant of src/core/types.ts in place of each literal: ${found.join('; ')}`);
});

test('T0-REVIEW-INPUT-STEPS acceptance 1: no src/ file holds the quota-hold literal; card-runner.ts reads the constant and keeps one copy of each review input step [R1] [R2] [R3] [R5] [R6] [R7]', async () => {
  const held = readdirSync(path.join(root, 'src'), { recursive: true }).map((e) => `src/${String(e).replace(/\\/g, '/')}`).filter((rel) => rel.endsWith('.ts') && readFileSync(path.join(root, rel), 'utf8').includes('15 * 60 * 1000'));
  assert.deepEqual(held, []);
  // Counted over every file of the card runner (src/loop/card-*.ts), import declarations left out: each file that reads the
  // constant imports it. A call of refuseDirtyCandidate counts with or without `this.`; its declaration does not.
  const code = cardFamily(root).map((file) => readFileSync(path.join(root, file), 'utf8').replace(/^import\b[^;]*;/gm, '')).join('\n');
  const counts = [/\bDEFAULT_QUOTA_HOLD_MS\b/g, /no review may run: \$\{/g, /no committed candidate diff against/g, /collectCandidateDiff\(/g, /(?<!(?:private|function) )\brefuseDirtyCandidate\(/g].map((re) => code.match(re)?.length ?? 0);
  assert.deepEqual(counts, [4, 1, 1, 3, 2]);
  assert.equal(((await import('../../src/core/types.ts')) as Record<string, unknown>)['DEFAULT_QUOTA_HOLD_MS'], 900000);
});
