import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { taskPs1Args } from '../../src/delivery/ship.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

function sourceFiles(dir: string, rel: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sourceFiles(path.join(dir, e.name), `${rel}/${e.name}`) : e.name.endsWith('.ts') ? [`${rel}/${e.name}`] : []);
}

function parse(file: string): ts.SourceFile {
  return ts.createSourceFile(file, readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}

/** Whether the syntax tree holds a string literal with exactly this text. */
function holdsLiteral(sf: ts.SourceFile, text: string): boolean {
  let found = false;
  const visit = (n: ts.Node): void => {
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text === text) found = true;
    else ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

describe('task.ps1 argv (T0-TASK-PS1-ARGV)', () => {
  test('1. one file under src/ holds the -ExecutionPolicy literal, src/delivery/ship.ts [R2]', () => {
    const files = sourceFiles(path.join(root, 'src'), 'src');
    assert.ok(files.includes('src/delivery/ship.ts') && files.includes('src/cli/main.ts'), 'the listing walks src/');
    const holders = files.filter((f) => holdsLiteral(parse(f), '-ExecutionPolicy'));
    assert.deepEqual(holders, ['src/delivery/ship.ts']);
  });

  test('2. taskPs1Args puts the fixed flags, the script, the task id and the phase before the extra flags [R1]', () => {
    assert.deepEqual(taskPs1Args('S', 'T1-X', 'ship', ['-Base', 'b', '-Local']),
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'S', '-TaskId', 'T1-X', '-Phase', 'ship', '-Base', 'b', '-Local']);
    assert.deepEqual(taskPs1Args('S', 'T1-X', 'ship'), ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'S', '-TaskId', 'T1-X', '-Phase', 'ship']);
  });

  test('3. the card phase action spawns pwsh with an argv from taskPs1Args and inherited stdio [R2] [R3]', () => {
    const sf = parse('src/cli/main.ts');
    const spawns: ts.CallExpression[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'spawnSync'
        && n.arguments[0] !== undefined && ts.isStringLiteral(n.arguments[0]) && n.arguments[0].text === 'pwsh') spawns.push(n);
      ts.forEachChild(n, visit);
    };
    visit(sf);
    assert.equal(spawns.length, 1, "one spawnSync('pwsh', ...) call in src/cli/main.ts");
    const [, argv, options] = spawns[0]!.arguments;
    const isBuilderCall = (e: ts.Expression | undefined): boolean =>
      e !== undefined && ts.isCallExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 'taskPs1Args';
    let fromBuilder = isBuilderCall(argv);
    if (!fromBuilder && argv !== undefined && ts.isIdentifier(argv)) {
      // The argv is a variable: find its declaration in the enclosing function body.
      let scope: ts.Node = spawns[0]!;
      while (!ts.isFunctionLike(scope) && scope.parent !== undefined) scope = scope.parent;
      const find = (n: ts.Node): void => {
        if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === argv.text) fromBuilder = isBuilderCall(n.initializer);
        else ts.forEachChild(n, find);
      };
      find(scope);
    }
    assert.ok(fromBuilder, 'the pwsh argv comes from a taskPs1Args call');
    assert.ok(options !== undefined && ts.isObjectLiteralExpression(options), 'the options are an object literal');
    const stdio = options.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'stdio');
    assert.ok(stdio !== undefined && ts.isStringLiteral(stdio.initializer) && stdio.initializer.text === 'inherit', 'stdio stays inherit');
  });
});

test('T0-MERGE-TOKEN-ONE acceptance 4: one file under src/ holds the scaffold-merged literal, src/delivery/ship.ts [R5]', () => {
  const holders = sourceFiles(path.join(root, 'src'), 'src').filter((f) => holdsLiteral(parse(f), 'scaffold-merged'));
  assert.deepEqual(holders, ['src/delivery/ship.ts']);
});

test('T0-JOURNAL-PAYLOAD-AUDIT acceptance 5: src/audit/verifier.ts holds no eventKey, operationId or leaseGeneration literal [R5]', () => {
  const sf = parse('src/audit/verifier.ts');
  assert.deepEqual(['eventKey', 'operationId', 'leaseGeneration'].filter((key) => holdsLiteral(sf, key)), []);
});

test('T0-JOURNAL-PAYLOAD-GOAL acceptance 6: src/loop/controller.ts holds no eventKey, operationId or leaseGeneration literal [R7]', () => {
  const sf = parse('src/loop/controller.ts');
  assert.deepEqual(['eventKey', 'operationId', 'leaseGeneration'].filter((key) => holdsLiteral(sf, key)), []);
});

test('T0-JOURNAL-PAYLOAD-CARD acceptance 1: of the src files only src/core/types.ts holds an eventKey, operationId or leaseGeneration literal [R2]', () => {
  const holders = sourceFiles(path.join(root, 'src'), 'src').filter((f) => ['eventKey', 'operationId', 'leaseGeneration'].some((key) => holdsLiteral(parse(f), key)));
  assert.deepEqual(holders, ['src/core/types.ts']);
});

test('T0-ENV-NAMES-ONE acceptance 2: outside src/core/env-name.ts no src literal or identifier is an environment variable name of aidlc [R2]', () => {
  const files = sourceFiles(path.join(root, 'src'), 'src');
  assert.ok(files.includes('src/state/journal.ts') && files.includes('src/cli/main.ts'), 'the listing walks src/');
  const name = /^(AIDLC_[A-Z_]+|CLAUDE_CODE_SESSION_ID|RELEASE_APPROVAL)$/;
  const found: Array<[string, string]> = [];
  for (const file of files.filter((f) => f !== 'src/core/env-name.ts')) {
    const visit = (n: ts.Node): void => {
      if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isIdentifier(n)) && name.test(n.text)) found.push([file, n.text]);
      ts.forEachChild(n, visit);
    };
    visit(parse(file));
  }
  assert.deepEqual(found, []);
});
