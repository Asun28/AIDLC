import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { canOpenIntegrationRepair } from '../../src/core/arc.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** Every node of one source file under src/, read from its syntax tree. */
function nodesOf(file: string): ts.Node[] {
  const out: ts.Node[] = [];
  const visit = (n: ts.Node): void => { out.push(n); ts.forEachChild(n, visit); };
  visit(ts.createSourceFile(file, readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
  return out;
}

const nameOf = (e: ts.Expression | undefined): string | undefined =>
  e && ts.isIdentifier(e) ? e.text : e && ts.isPropertyAccessExpression(e) ? e.name.text : undefined;

/** The template of the board's Counters line: its literal texts and the expressions between them, in order. */
function countersTemplate(): { texts: string[]; exprs: (string | undefined)[] } {
  const t = nodesOf('src/state/board.ts').find((n): n is ts.TemplateExpression => ts.isTemplateExpression(n) && n.head.text.startsWith('- **Counters**'));
  assert.ok(t, 'the Counters line template is in src/state/board.ts');
  return { texts: [t.head.text, ...t.templateSpans.map((s) => s.literal.text)], exprs: t.templateSpans.map((s) => nameOf(s.expression)) };
}

/** The expression the Counters template places right after the counter `counter` (its denominator). */
function denominatorOf(counter: string): string | undefined {
  const { exprs } = countersTemplate();
  const i = exprs.indexOf(counter);
  assert.ok(i >= 0, `the Counters line shows ${counter}`);
  return exprs[i + 1];
}

/** The right sides of the `>=` comparisons in src/state/bounds.ts whose left side is the counter `counter`. */
function boundsOf(counter: string): (string | undefined)[] {
  return nodesOf('src/state/bounds.ts')
    .filter((n): n is ts.BinaryExpression => ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.GreaterThanEqualsToken && nameOf(n.left) === counter)
    .map((n) => nameOf(n.right) ?? n.right.getText());
}

describe('planning and integration-repair limits read their constants', () => {
  test('the admission default of canOpenIntegrationRepair is MAX_INTEGRATION_REPAIR_CYCLES [R1]', () => {
    const fn = nodesOf('src/core/arc.ts').find((n): n is ts.FunctionDeclaration => ts.isFunctionDeclaration(n) && n.name?.text === 'canOpenIntegrationRepair');
    const max = fn?.parameters.find((p) => ts.isIdentifier(p.name) && p.name.text === 'max');
    assert.equal(max?.initializer && ts.isIdentifier(max.initializer) ? max.initializer.text : max?.initializer?.getText(), 'MAX_INTEGRATION_REPAIR_CYCLES');
  });

  test('the Counters planning denominator is MAX_PLANNING_INVOCATIONS [R2]', () => {
    assert.equal(denominatorOf('planningInvocations'), 'MAX_PLANNING_INVOCATIONS');
    assert.ok(!countersTemplate().texts.some((s) => s.includes('/2')), 'no /2 literal in the Counters line');
  });

  test('the Counters integration-repair denominator is MAX_INTEGRATION_REPAIR_CYCLES [R2]', () => {
    assert.equal(denominatorOf('integrationRepairCycles'), 'MAX_INTEGRATION_REPAIR_CYCLES');
    assert.ok(!countersTemplate().texts.some((s) => s.includes('/1')), 'no /1 literal in the Counters line');
  });

  test('the planning bound compares planningInvocations with MAX_PLANNING_INVOCATIONS [R3]', () => {
    assert.deepEqual(boundsOf('planningInvocations'), ['MAX_PLANNING_INVOCATIONS']);
  });

  test('the repair bound compares integrationRepairCycles with MAX_INTEGRATION_REPAIR_CYCLES [R3]', () => {
    assert.deepEqual(boundsOf('integrationRepairCycles'), ['MAX_INTEGRATION_REPAIR_CYCLES']);
  });

  test('an explicit max still decides and the default admits one repair cycle [R1] [R4]', () => {
    assert.equal(canOpenIntegrationRepair(1, 2).allowed, true);
    assert.equal(canOpenIntegrationRepair(2, 2).allowed, false);
    assert.match(canOpenIntegrationRepair(1).detail, /\(1\/1\)/);
  });
});
