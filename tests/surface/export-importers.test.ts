// Card T0-EXPORT-IMPORTERS: each exported value of a src/ module that src/index.ts does not re-export has an importer, read from the syntax tree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..', '..');
type Files = Record<string, string>; type Group = { module: string; names: string[]; reason: string };
const ALL = Symbol('every name'); // the mark of a form that clears every name: a symbol, since `*` is a valid export name
/** The names that bin/ or a `require` loads [R2]. */
const ROOTS: Record<string, string[]> = { 'src/cli/main.ts': ['main'], 'src/hooks/entry.ts': ['main'], 'src/state/claims.ts': ['planningClaims', 'uncommittedPlanningFiles', 'quotePath', 'quoteId'] };
/** The exported values that only tests import, with what the tests do with them [R3]. */
const TEST_ONLY: Group[] = [
  { module: 'src/artifacts/lessons.ts', reason: 'the lesson tests match lines with these patterns and call these helpers; a namespace import reaches the names they do not read', names: ['LESSON_KINDS', 'LESSON_LINE', 'LESSON_TEXT', 'lessonProblem', 'RETIRED_LINE', 'lessonRetirements', 'retiredPath', 'appendRetirement', 'REVIEW_LESSONS_MAX_BYTES', 'lessonTerms'] },
  { module: 'src/artifacts/markdown-containers.ts', reason: 'the container tests read Markdown lines with it until the fence card of issue 1418 reads it in lineKinds', names: ['markdownContainers'] },
  { module: 'src/cli/main.ts', reason: 'the CLI tests call these helpers in process instead of through a child CLI', names: ['resolvePathArg', 'adoptMergeReport', 'watchLoop', 'providerFor', 'runProviderFor', 'preReviewSummaryText', 'findingLine', 'Goal'] },
  { module: 'src/core/review-effort.ts', reason: 'the review-effort tests call these functions with fixture diffs', names: ['selectReviewEffort', 'countDiffLines'] },
  { module: 'src/delivery/web-devtools-checks.ts', reason: 'the web-devtools tests compare this list with the option names of the card', names: ['LAUNCH_OPTIONS'] },
  { module: 'src/hooks/entry.ts', reason: 'the hook fail-closed tests call this function with events it cannot read', names: ['hookNamesFor'] },
  { module: 'src/loop/context-pack.ts', reason: 'the context-pack tests call this function with fixture sources', names: ['contextPack'] },
  { module: 'src/probes/processes.ts', reason: 'the stray-process tests pin these limits and call the entry filter on fixture rows', names: ['PROCESS_LIST_TIMEOUT_MS', 'STRAY_AGE_MS', 'STRAY_CPU_RATIO', 'strayEntries'] },
  { module: 'src/probes/toolchain.ts', reason: 'the toolchain-probe test pins this timeout', names: ['TOOLCHAIN_PROBE_TIMEOUT_MS'] },
  { module: 'src/review/bench.ts', reason: 'the review-bench tests read a checkout with this function', names: ['checkoutLines'] },
  { module: 'src/review/pre-review.ts', reason: 'the review tests pin these contracts and limits and call these steps of a review on fixture verdicts', names: ['SURVIVING_MUTANTS_MAX_BYTES', 'ruleFilesIn', 'ADVISORY_TAG', 'preExistingAdvisory', 'renderPriorFindings', 'VERDICT_CONTRACT', 'COVERAGE_CONTRACT', 'VERDICT_SCHEMA', 'expandCommand', 'PERSPECTIVES', 'readVerdict', 'citedReason', 'enforceCitations', 'classifyPreReview', 'finalizeReview', 'reviewerEnv', 'validatePerspectives', 'joinCoverage', 'aggregateVerdicts'] },
  { module: 'src/state/attempt-artifacts.ts', reason: 'the attempt-artifact tests read the files of an attempt with it until the review of issue 1376 reads them', names: ['readAttemptArtifact'] },
  { module: 'src/state/bounds.ts', reason: 'the bounds test imports the module as a namespace and reads none of it by this name', names: ['BOUNDS'] },
  { module: 'src/state/claims.ts', reason: 'the claims tests call these path and listing helpers', names: ['checkoutRelative', 'formatWorkingTree'] },
];
const parse = (file: string, text: string) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /\.[cm]?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS);
const has = (s: ts.Statement, kind: ts.SyntaxKind) => ts.canHaveModifiers(s) && (ts.getModifiers(s) ?? []).some((m) => m.kind === kind);
/** The exported values of a module: an exported function, class, enum or variable, a default export as `default`, and each value name of `export { }` with no `from`. */
function exportedValues(file: string, text: string): string[] {
  const out = new Set<string>(), bind = (b: ts.BindingName): void => { if (ts.isIdentifier(b)) out.add(b.text); else for (const e of b.elements) if (!ts.isOmittedExpression(e)) bind(e.name); };
  for (const s of parse(file, text).statements) {
    if (ts.isExportDeclaration(s) && !s.moduleSpecifier && !s.isTypeOnly && s.exportClause && ts.isNamedExports(s.exportClause)) s.exportClause.elements.forEach((e) => e.isTypeOnly || out.add(e.name.text));
    else if (ts.isExportAssignment(s) && !s.isExportEquals) out.add('default');
    else if (has(s, ts.SyntaxKind.ExportKeyword) && ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) bind(d.name);
    else if (has(s, ts.SyntaxKind.ExportKeyword) && (ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isEnumDeclaration(s))) out.add(has(s, ts.SyntaxKind.DefaultKeyword) ? 'default' : s.name!.text);
  }
  return [...out];
}
/** Each module a literal relative specifier of `file` names, with the names that form clears; `ALL` clears every name. */
function importsOf(file: string, text: string): [string, (string | symbol)[]][] {
  const out: [string, (string | symbol)[]][] = [];
  const add = (spec: ts.Node | undefined, names: (string | symbol)[]) => { if (spec && ts.isStringLiteralLike(spec) && spec.text.startsWith('.')) out.push([path.posix.join(path.posix.dirname(file), spec.text), names]); };
  const listed = (b: ts.NamedImports | ts.NamedExports) => b.elements.map((e) => (e.propertyName ?? e.name).text);
  const visit = (n: ts.Node): void => {
    const b = ts.isImportDeclaration(n) ? n.importClause?.namedBindings : undefined;
    if (ts.isImportDeclaration(n)) add(n.moduleSpecifier, [...(n.importClause?.name ? ['default'] : []), ...(!b ? [] : ts.isNamespaceImport(b) ? [ALL] : listed(b))]);
    else if (ts.isExportDeclaration(n)) add(n.moduleSpecifier, n.exportClause && ts.isNamedExports(n.exportClause) ? listed(n.exportClause) : [ALL]);
    else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) add(n.arguments[0], [ALL]);
    ts.forEachChild(n, visit);
  };
  visit(parse(file, text)); return out;
}
/** The report over `files` (repository path to text) for the entry roots and the test-only list [R1] [R3]. */
function check(files: Files, roots: Record<string, string[]>, testOnly: Group[]): string[] {
  const reexported = new Set(parse('src/index.ts', files['src/index.ts'] ?? '').statements.flatMap((s) => ts.isExportDeclaration(s) && s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier) ? [path.posix.join('src', s.moduleSpecifier.text)] : []));
  const scope = Object.keys(files).filter((f) => f.startsWith('src/') && f.endsWith('.ts') && f !== 'src/index.ts' && !reexported.has(f));
  const cleared = { src: new Map<string, Set<string | symbol>>(), tests: new Map<string, Set<string | symbol>>() };
  for (const [file, text] of Object.entries(files)) for (const [target, names] of importsOf(file, text)) {
    const map = !file.startsWith('tests/') ? cleared.src : file.endsWith('.ts') ? cleared.tests : undefined;
    if (map && target !== file) map.set(target, new Set([...(map.get(target) ?? []), ...names]));
  }
  const hit = (map: Map<string, Set<string | symbol>>, m: string, n: string) => !!(map.get(m)?.has(n) || map.get(m)?.has(ALL));
  const exported = scope.flatMap((m) => exportedValues(m, files[m]!).map((n) => [m, n] as const));
  const isListed = (m: string, n: string) => testOnly.some((g) => g.module === m && g.names.includes(n));
  const report = exported.filter(([m, n]) => !hit(cleared.src, m, n) && !roots[m]?.includes(n) && !isListed(m, n)).map(([m, n]) => `no importer: ${m} ${n}`);
  for (const g of testOnly) for (const n of g.names) { const m = g.module, key = `${m} ${n}`;
    if (!exported.some(([em, en]) => em === m && en === n)) report.push(`listed, not exported: ${key}`);
    if (hit(cleared.src, m, n)) report.push(`listed, imported outside tests: ${key}`);
    if (!hit(cleared.tests, m, n)) report.push(`listed, no test imports it: ${key}`);
    if (!g.reason.trim()) report.push(`listed, no reason: ${key}`);
  }
  return report.sort();
}
/** The script files under src/, bin/, scripts/, bench/ and tests/. */
function tree(): Files {
  const files: Files = {};
  for (const dir of ['src', 'bin', 'scripts', 'bench', 'tests']) for (const e of readdirSync(path.join(root, dir), { withFileTypes: true, recursive: true })) {
    const rel = path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/');
    if (e.isFile() && /\.[cm]?[jt]s$/.test(e.name)) files[rel] = readFileSync(path.join(root, rel), 'utf8');
  }
  return files;
}
test('acceptance 1: no exported value of a module in scope is left without an importer [R4] [R5]', () => {
  assert.deepEqual(check(tree(), ROOTS, TEST_ONLY), []);
});
/** The names of `src/m.ts` that `files` leave reported, with no roots and no list. */
const M = 'export const a = 1, b = 2, c = 3, d = 4, e = 5;', left = (files: Files) => check({ 'src/index.ts': '', 'src/m.ts': M, ...files }, {}, []).map((l) => l.replace(/^no importer: src\/m\.ts /, ''));
test('acceptance 2: an exported value with no importer is reported, and a type export is not [R1]', () => {
  const m = 'export const c = 1;\nexport let { d, e: [f, , g] } = o;\nexport function h() {}\nexport class K {}\nexport enum E { A }\nconst x = 1, y = 2;\nexport { x, y as z, type T as V };\nexport { q } from "./r.ts";\nexport type T = 1;\nexport interface I {}\nexport type { T as U };\nconst o = { d: 1, e: [2, 3, 4] };';
  const files = { 'src/index.ts': "export * from './r.ts';\nexport const k = 1;\nexport { k as kk };", 'src/r.ts': 'export const q = 1;', 'src/m.ts': m, 'src/j.js': 'export const j = 1;', 'bin/b.js': 'export const w = 1;', 'src/d1.ts': 'export default function () {}', 'src/d2.ts': 'export default class {}', 'src/d3.ts': 'const v = 1;\nexport default v;', 'src/d4.ts': 'const u = 1;\nexport = u;', 'src/my m.ts': 'export const s = 1;', 'src/u.ts': "import { s } from './my m.ts';" };
  assert.deepEqual(check(files, {}, []), ['src/d1.ts default', 'src/d2.ts default', 'src/d3.ts default', ...['E', 'K', 'c', 'd', 'f', 'g', 'h', 'x', 'z'].map((n) => `src/m.ts ${n}`)].map((k) => `no importer: ${k}`));
});
test('acceptance 3: each importer form clears the names it covers from src, bin, scripts and bench; a test file clears none [R1]', () => {
  assert.deepEqual(left({ 'src/x.ts': "import { a } from './m.ts';", 'bin/y.js': "export { b as bb } from '../src/m.ts';", 'scripts/z.ts': "import type { c } from '../src/m.ts';", 'bench/w.ts': "import { type d } from '../src/m.ts';" }), ['e']);
  const all = ["import * as n from '../src/m.ts';", "export * from '../src/m.ts';", "export * as n from '../src/m.ts';", "const n = import('../src/m.ts');"];
  for (const dir of ['src', 'bin', 'scripts', 'bench']) for (const text of all) assert.deepEqual(left({ [`${dir}/x.ts`]: text }), [], `${dir}: ${text}`);
  for (const text of [...all, "import { a, b, c, d, e } from '../src/m.ts';"]) assert.deepEqual(left({ 'tests/x.test.ts': text }), ['a', 'b', 'c', 'd', 'e'], text);
  const none = ["import x from './m.ts';", "import './m.ts';", "import * as n from '../m.ts';", "import * as n from 'm.ts';", "const n = import(`./${'m'}.ts`);", "const n = require('./m.ts');"];
  for (const text of none) assert.deepEqual(left({ 'src/x.ts': text }), ['a', 'b', 'c', 'd', 'e'], text);
  assert.deepEqual(left({ 'src/m.ts': `${M}\nimport * as me from './m.ts';` }), ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(check({ 'src/index.ts': '', 'src/f.ts': 'export default function f() {}', 'src/g.ts': 'export default class G {}', 'src/x.ts': "import { default as f } from './f.ts';\nimport G from './g.ts';", 'src/s.ts': 'const used = 1;\nexport { used as "*" };\nexport const unused = 1;', 'src/y.ts': "import { '*' as used } from './s.ts';" }, {}, []), ['no importer: src/s.ts unused']);
});
test('acceptance 4: a list entry is reported when it is not exported, a non-test file imports it, no test imports it or its reason is empty [R3]', () => {
  const files = { 'src/index.ts': "export * from './r.ts';", 'src/r.ts': 'export const q = 1;', 'src/m.ts': 'export const a = 1, b = 2, c = 3;', 'src/n.ts': 'export const a = 1;', 'bin/b.js': 'export const w = 1;', 'src/x.ts': "import { b } from './m.ts';", 'tests/t.test.ts': "import { a, b, z } from '../src/m.ts';\nimport * as n from '../src/n.ts';\nimport { w } from '../bin/b.js';\nimport { q } from '../src/r.ts';", 'tests/check.js': "import { c } from '../src/m.ts';" };
  const list = [{ module: 'src/m.ts', names: ['a', 'b', 'c', 'z'], reason: 'r' }, { module: 'src/n.ts', names: ['a'], reason: ' ' }, { module: 'src/n.ts', names: ['a'], reason: 'r' }, { module: 'bin/b.js', names: ['w'], reason: 'r' }, { module: 'src/r.ts', names: ['q'], reason: 'r' }];
  assert.deepEqual(check(files, {}, list), ['listed, imported outside tests: src/m.ts b', 'listed, imported outside tests: src/r.ts q', 'listed, no reason: src/n.ts a', 'listed, no test imports it: src/m.ts c', 'listed, not exported: bin/b.js w', 'listed, not exported: src/m.ts z', 'listed, not exported: src/r.ts q']);
});
test('acceptance 5: over the tree, no entry roots add exactly the six roots to the report [R2]', () => {
  const files = tree(), roots = Object.entries(ROOTS).flatMap(([m, names]) => names.map((n) => `no importer: ${m} ${n}`));
  assert.equal(roots.length, 6);
  assert.deepEqual(check(files, {}, TEST_ONLY), [...check(files, ROOTS, TEST_ONLY), ...roots].sort());
});
