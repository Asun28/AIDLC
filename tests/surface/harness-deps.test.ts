// Card T0-HARNESS-DEPS (issue 579): the scenario fixture shares one CardRunner dependency object, and a converted file does not restate it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { makeFixture } from '../scenarios/_harness.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SHARED = ['paths', 'repo', 'config', 'store', 'leases', 'queue', 'ops', 'now'] as const;
/** The files issue 579 has converted so far; a later card of the issue adds its own. */
const CONVERTED = [
  'tests/scenarios/accept-table.test.ts',
  'tests/scenarios/adopt-merge.test.ts',
  'tests/scenarios/amend-delta.test.ts',
  'tests/scenarios/base-sync-committed.test.ts',
  'tests/scenarios/candidate-withdraw.test.ts',
  'tests/scenarios/card-amend-command.test.ts',
  'tests/scenarios/card-amend-continue.test.ts',
  'tests/scenarios/card-amend.test.ts',
  'tests/scenarios/card-continue-auth.test.ts',
  'tests/scenarios/card-continue-ci.test.ts',
  'tests/scenarios/card-continue-command.test.ts',
  'tests/scenarios/card-continue-goal.test.ts',
  'tests/scenarios/card-continue.test.ts',
  'tests/scenarios/card-contract-gate.test.ts',
  'tests/scenarios/dispute-kind.test.ts',
  'tests/scenarios/fault-points.test.ts',
  'tests/scenarios/finding-identity.test.ts',
  'tests/scenarios/finding-repro.test.ts',
  'tests/scenarios/goal-owed.test.ts',
  'tests/scenarios/goal-update.test.ts',
  'tests/scenarios/journal-owed.test.ts',
  'tests/scenarios/mutants-review.test.ts',
  'tests/scenarios/narration-quote.test.ts',
  'tests/scenarios/op-intent-dup.test.ts',
  'tests/scenarios/pre-existing.test.ts',
  'tests/scenarios/r2-billing-hold.test.ts',
  'tests/scenarios/r2-fallback.test.ts',
  'tests/scenarios/repair-check.test.ts',
  'tests/scenarios/review-admit-foreign.test.ts',
  'tests/scenarios/review-admit-strand.test.ts',
  'tests/scenarios/review-block.test.ts',
  'tests/scenarios/review-limit.test.ts',
  'tests/scenarios/review-rule-goal.test.ts',
  'tests/scenarios/review-rule-ship.test.ts',
  'tests/scenarios/review-rule.test.ts',
  'tests/scenarios/run-driver.test.ts',
  'tests/scenarios/t0-flow.test.ts',
  'tests/scenarios/two-windows.test.ts',
  'tests/scenarios/web-card-skills.test.ts',
  'tests/surface/pre-review.test.ts',
  'tests/surface/reviewer-env.child.ts',
];

/** Each `new CardRunner({...})` whose literal gives all eight shared fields as `<k>: <id>.<k>` with one `<id>`, as `<file>:<line>`. */
function restatements(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out: string[] = [];
  const visit = (n: ts.Node): void => {
    const arg = ts.isNewExpression(n) && n.expression.getText(sf) === 'CardRunner' ? n.arguments?.[0] : undefined;
    if (arg && ts.isObjectLiteralExpression(arg)) {
      const owners = arg.properties.flatMap((p) =>
        ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && (SHARED as readonly string[]).includes(p.name.text) && ts.isPropertyAccessExpression(p.initializer) && ts.isIdentifier(p.initializer.expression) && p.initializer.name.text === p.name.text ? [p.initializer.expression.text] : []);
      if (owners.length === SHARED.length && new Set(owners).size === 1) out.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

test('fx.deps holds the eight shared fields, each the fixture\'s own value [R1]', () => {
  const fx = makeFixture();
  try {
    assert.deepEqual(Object.keys(fx.deps).sort(), [...SHARED].sort());
    for (const k of SHARED) assert.equal(fx.deps[k], fx[k], k);
  } finally { fx.cleanup(); }
});

test('the scan finds the eight fields on one line or several, not a spread or an override [R5]', () => {
  const all = SHARED.map((k) => `${k}: f.${k}`).join(', ');
  assert.deepEqual(restatements('x.ts', `new CardRunner({ ${all}, runner });\nnew CardRunner({\n  ${all.replaceAll(', ', ',\n  ')},\n});`), ['x.ts:1', 'x.ts:2']);
  const none = [
    'new CardRunner({ ...f.deps, runner });',
    `new CardRunner({ ${all.replace('config: f.config', 'config: { ...f.config }')}, shipPath: f.shipPath });`,
    `new GoalController({ ${all} });`,
    'new CardRunner(f.deps);',
    `new CardRunner({ ${all.replace('paths: f.paths', "'paths': f.paths")} });`,
    `new CardRunner({ ${all.replaceAll(': f.', ': f.x.')} });`,
    `new CardRunner({ ${all.replace('now: f.now', 'now: f.clock')} });`,
    `new CardRunner({ ${all.replace('now: f.now', 'now: g.now')} });`,
  ];
  assert.deepEqual(restatements('x.ts', none.join('\n')), []);
});

test('no converted file restates the eight fields [R3] [R5]', () => {
  assert.deepEqual(CONVERTED.flatMap((f) => restatements(f, readFileSync(path.join(ROOT, f), 'utf8'))), []);
});
