// Card T0-TEST-GIT-HELPER: tests/infra/helpers.ts holds the shared git(cwd, args) helper; every other top-level git helper under tests/ is a listed variant that differs from it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SHARED = 'tests/infra/helpers.ts#git';
/** The top-level git helpers that differ from the shared one: another signature, identity, environment, runner or return (issue 578). */
const VARIANTS = [
  'tests/infra/dod-shell.test.ts#git', 'tests/infra/paths.test.ts#git',
  'tests/scenarios/card-state-stored.test.ts#git', 'tests/scenarios/card-terminal-goal.test.ts#git', 'tests/scenarios/delta-no-merge.test.ts#git',
  'tests/scenarios/finding-repro.test.ts#git', 'tests/scenarios/ops-cwd.test.ts#git', 'tests/scenarios/prepare-start-command.test.ts#git',
  'tests/scenarios/prepare-worktree.test.ts#git', 'tests/scenarios/review-no-run.test.ts#git', 'tests/scenarios/review-r3-wait.test.ts#git',
  'tests/surface/evals-exit.test.ts#git', 'tests/surface/evals.test.ts#git', 'tests/surface/init-base-ci.test.ts#git', 'tests/surface/mutants.test.ts#git',
  'tests/surface/review-bench-export.test.ts#git', 'tests/surface/review-bench-formal-command.test.ts#git', 'tests/surface/review-bench-order-pre.test.ts#git',
  'tests/surface/review-bench-rounds.test.ts#git', 'tests/surface/review-bench.test.ts#git', 'tests/surface/web-guidance.test.ts#git',
];

interface Helper { site: string; shape: string }

/** Each top-level `git` of a source: a function declaration with a body, or a variable whose initializer is an arrow function or function expression; its shape is the parameter, return type and body text. */
function topLevelGit(file: string, text: string): Helper[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const helper = (fn: ts.SignatureDeclaration & { body?: ts.Node }): Helper => ({ site: `${file}#git`, shape: [...fn.parameters, fn.type, fn.body].map((n) => n?.getText(sf) ?? '').join('|') });
  const found: Helper[] = [];
  for (const stmt of sf.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name?.text === 'git' && stmt.body) found.push(helper(stmt));
    if (!ts.isVariableStatement(stmt)) continue;
    for (const d of stmt.declarationList.declarations) {
      const init = d.initializer;
      if (ts.isIdentifier(d.name) && d.name.text === 'git' && init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) found.push(helper(init));
    }
  }
  return found;
}

test('T0-TEST-GIT-HELPER acceptance 1: the top-level git helpers under tests/ are the shared one and the listed variants, none with its parameters and body [R3]', () => {
  const files = (readdirSync(path.join(ROOT, 'tests'), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => `tests/${f.split(path.sep).join('/')}`);
  // Only a text with `git` before `=`, `:`, `(` or `<` can declare it; the others are not parsed.
  const found = files.map((file): [string, string] => [file, readFileSync(path.join(ROOT, file), 'utf8')]).filter(([, text]) => /\bgit\s*[=:(<]/.test(text)).flatMap(([file, text]) => topLevelGit(file, text));
  assert.deepEqual(found.map((h) => h.site).sort(), [SHARED, ...VARIANTS].sort());
  const shared = found.find((h) => h.site === SHARED)!.shape;
  assert.deepEqual(found.filter((h) => h.site !== SHARED && h.shape === shared).map((h) => h.site), []);
});

test('T0-TEST-GIT-HELPER acceptance 2: the scan reports a top-level declaration or function-valued variable named git, and nothing else [R3]', () => {
  const rows: Array<[text: string, reported: boolean]> = [
    ['function git(cwd: string): string {\n  return cwd;\n}\n', true],
    ['export function git(): void {}\n', true],
    ['const git = (cwd: string) => cwd;\n', true],
    ['export let git = function (cwd: string) { return cwd; };\n', true],
    ['function outer() {\n  function git() {}\n  return git;\n}\n', false],
    ['const git = makeGit(true);\n', false],
    ['class C {\n  git() {}\n}\n', false],
    ["// function git() {}\nconst s = 'function git() {}';\n", false],
    ['declare function git(cwd: string): string;\n', false],
  ];
  for (const [text, reported] of rows) assert.deepEqual(topLevelGit('tests/x.ts', text).map((h) => h.site), reported ? ['tests/x.ts#git'] : [], text);
});

test('T0-TEST-GIT-HELPER acceptance 2: helpers that differ only in parameters, return type or body have different shapes [R3]', () => {
  const sources = [
    'function git(a: string): string { return a; }\n',
    'function git(...a: string[]): string { return a; }\n',
    'function git(a: string): unknown { return a; }\n',
    'function git(a: string): string { return a.trim(); }\n',
  ];
  assert.equal(new Set(sources.map((s) => topLevelGit('tests/x.ts', s)[0]!.shape)).size, sources.length);
});
