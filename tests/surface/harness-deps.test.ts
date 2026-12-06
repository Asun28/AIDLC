// Card T0-HARNESS-DEPS (issue 579): the scenario fixture shares one CardRunner dependency object, and no file under tests/ restates it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { makeFixture } from '../scenarios/_harness.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SHARED = ['paths', 'repo', 'config', 'store', 'leases', 'queue', 'ops', 'now'] as const;
/** Every `.ts` file under tests/, in path order. No allowlist: a literal that leaves out or overrides a shared field does not match. */
const SCANNED = (readdirSync(path.join(ROOT, 'tests'), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => `tests/${f.split(path.sep).join('/')}`).sort();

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

test('no file under tests/ restates the eight fields [R3] [R5]', () => {
  assert.deepEqual(['tests/scenarios/_harness.ts', 'tests/surface/reviewer-env.child.ts'].filter((f) => !SCANNED.includes(f)), []);
  assert.deepEqual(SCANNED.flatMap((f) => restatements(f, readFileSync(path.join(ROOT, f), 'utf8'))), []);
});
