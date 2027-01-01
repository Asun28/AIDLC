// Card T0-CONVENTION-CHECKS: a shell-string child process in src/ and a new real-time read in tests/, read from the syntax tree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fragmentEntry } from '../infra/changelog.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** The files under `tests/` that may read the real clock [R4]. */
const REAL_TIME_FILES = [
  'tests/infra/exec.test.ts', 'tests/infra/gh.test.ts', 'tests/infra/git-lookup-timeout.test.ts', 'tests/infra/goal-store.test.ts',
  'tests/infra/lease.test.ts', 'tests/infra/ledger-update.test.ts', 'tests/infra/ship.test.ts', 'tests/infra/toolchain-probe.test.ts',
  'tests/infra/update-json.test.ts', 'tests/infra/web-run-bin.test.ts', 'tests/scenarios/base-sync-committed.test.ts',
  'tests/scenarios/base-sync-review.test.ts', 'tests/scenarios/dispute-running-attempt.test.ts', 'tests/scenarios/run-driver.test.ts',
  'tests/scenarios/t0-flow.test.ts', 'tests/surface/doctor-interrupted-writes.test.ts', 'tests/surface/lesson-retire.test.ts', 'tests/surface/orch-cli.test.ts',
];

/** The direct git calls of each file without both settings of `OFFLINE`. Call git through `GitProbe`, or set both in the call. A number only falls. */
const DIRECT_GIT: Record<string, number> = {
  'bench/outcome/adjudicate.ts': 1, 'bench/outcome/arms.ts': 1, 'bench/outcome/clean.ts': 1, 'bench/outcome/github.ts': 4, 'bench/outcome/history.ts': 1,
  'bench/outcome/labels.ts': 1, 'bench/outcome/panel.ts': 2, 'bench/outcome/replay.ts': 1, 'bench/outcome/run.ts': 1, 'eval/text-ablation/scripts/inventory.ts': 1,
  'eval/text-ablation/scripts/pilot.ts': 2, 'scripts/install-smoke.ts': 2, 'scripts/move-check.ts': 1, 'scripts/prose-pins.ts': 1, 'scripts/strip-run-records.ts': 1,
  'src/delivery/github-ship.ts': 10, 'src/evals/runner.ts': 1, 'src/loop/card-attempt.ts': 1, 'src/loop/card-review-common.ts': 3, 'src/probes/git.ts': 5,
  'src/probes/toolchain.ts': 1, 'src/review/bench.ts': 6, 'src/review/mutants.ts': 2, 'src/review/pre-review.ts': 2, 'src/review/repro.ts': 1, 'src/state/paths.ts': 2,
};

/** The helpers, by file and name, that take `git` at a command's place and start no command. */
const NO_COMMAND = ['scripts/install-smoke.ts install', 'src/probes/toolchain.ts line'];

const OFFLINE = Object.entries({ GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' });

const CHILD_PROCESS = new Set(['node:child_process', 'child_process']);
const SHELL_STRING_EXPORTS = new Set(['exec', 'execSync']);

/** The expression inside parentheses, `as`, `satisfies`, `<T>` and `!`. */
const bare = (e: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isTypeAssertionExpression(e) || ts.isNonNullExpression(e) ? bare(e.expression) : e;

/** The text of a string or no-substitution template literal, else none. */
const literal = (n: ts.Node | undefined): string | undefined => (n && ts.isStringLiteralLike(n) ? n.text : undefined);

/** The name of a property, none for a computed name that is no literal. */
const keyText = (k: ts.PropertyName): string | undefined => (ts.isIdentifier(k) ? k.text : ts.isComputedPropertyName(k) ? literal(bare(k.expression)) : literal(k));

/** Whether `e`, without wrappers, is the identifier `name`. */
const isName = (e: ts.Expression, name: string): boolean => { const b = bare(e); return ts.isIdentifier(b) && b.text === name; };

/** The `<file>:<line>` of each node `pick` selects in the syntax tree of `text`. */
function lines(file: string, text: string, pick: (n: ts.Node) => ts.Node | undefined): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out: string[] = [];
  const visit = (n: ts.Node): void => {
    const hit = pick(n);
    if (hit) out.push(`${file}:${sf.getLineAndCharacterOfPosition(hit.getStart(sf)).line + 1}`);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/** R1: a namespace, default or `require` import of `child_process`, or a named import of `exec` or `execSync`. */
function importRefusals(file: string, text: string): string[] {
  return lines(file, text, (n) => {
    if (ts.isCallExpression(n) && isName(n.expression, 'require') && n.arguments[0] && CHILD_PROCESS.has(literal(bare(n.arguments[0])) ?? '')) return n;
    if (!ts.isImportClause(n) || !ts.isImportDeclaration(n.parent) || !ts.isStringLiteral(n.parent.moduleSpecifier) || !CHILD_PROCESS.has(n.parent.moduleSpecifier.text)) return undefined;
    if (n.name || (n.namedBindings && ts.isNamespaceImport(n.namedBindings))) return n;
    const named = n.namedBindings && ts.isNamedImports(n.namedBindings) ? n.namedBindings.elements : [];
    return named.find((e) => SHELL_STRING_EXPORTS.has((e.propertyName ?? e.name).text));
  });
}

/** R2: a `shell` property whose value is not the literal `false`, in an object passed to a process call; wrappers are read through. */
function shellRefusals(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const callees = new Set<string>();
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !CHILD_PROCESS.has(s.moduleSpecifier.text)) continue;
    const bindings = s.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) for (const e of bindings.elements) callees.add(e.name.text);
  }
  const imported = new Set(callees);
  const params = (n: ts.Node): void => {
    let type = ts.isParameter(n) ? n.type : undefined;
    while (type && ts.isParenthesizedTypeNode(type)) type = type.type;
    if (ts.isParameter(n) && ts.isIdentifier(n.name) && type && ts.isTypeQueryNode(type) && ts.isIdentifier(type.exprName) && imported.has(type.exprName.text)) callees.add(n.name.text);
    ts.forEachChild(n, params);
  };
  params(sf);
  /** Any member named `shell` (a value, a shorthand, a method or an accessor), except a value that is the literal `false`. */
  const isShell = (p: ts.ObjectLiteralElementLike): boolean =>
    !ts.isSpreadAssignment(p) && keyText(p.name) === 'shell' && !(ts.isPropertyAssignment(p) && p.initializer.kind === ts.SyntaxKind.FalseKeyword);
  return lines(file, text, (n) => {
    const callee = ts.isCallExpression(n) ? bare(n.expression) : undefined;
    if (!ts.isCallExpression(n) || !callee || !ts.isIdentifier(callee) || !callees.has(callee.text)) return undefined;
    return n.arguments.map(bare).flatMap((a) => (ts.isObjectLiteralExpression(a) ? a.properties.filter(isShell) : []))[0];
  });
}

/** R3: a call `Date.now()`, or `new Date()` with no argument. */
function realTimeReads(file: string, text: string): string[] {
  return lines(file, text, (n) => {
    const callee = ts.isCallExpression(n) ? bare(n.expression) : undefined;
    if (callee && ts.isPropertyAccessExpression(callee) && callee.name.text === 'now' && isName(callee.expression, 'Date')) return n;
    if (callee && ts.isElementAccessExpression(callee) && literal(bare(callee.argumentExpression)) === 'now' && isName(callee.expression, 'Date')) return n;
    if (ts.isNewExpression(n) && isName(n.expression, 'Date') && (n.arguments?.length ?? 0) === 0) return n;
    return undefined;
  });
}

/** The value of `key` in the object literal `e`; none when a later spread or computed name can replace it. */
function valueIn(e: ts.Expression | undefined, key: string): ts.Expression | undefined {
  const last = e && ts.isObjectLiteralExpression(e) ? e.properties.findLast((p) => ts.isSpreadAssignment(p) || [key, undefined].includes(keyText(p.name))) : undefined;
  return last && ts.isPropertyAssignment(last) && keyText(last.name) === key ? bare(last.initializer) : undefined;
}

/** A direct git call, as R3 of card T0-GIT-OFFLINE-DEFAULT defines it, unless the `env` of a later argument sets both of `OFFLINE`. */
function directGit(file: string, text: string): string[] {
  const offline = (a: ts.Expression): boolean => OFFLINE.every(([key, value]) => literal(valueIn(valueIn(a, 'env'), key)) === value);
  return lines(file, text, (n) => {
    if (!ts.isCallExpression(n) || NO_COMMAND.includes(`${file} ${n.expression.getText()}`)) return undefined;
    const args = n.arguments.map(bare), at = args.findIndex((a) => literal(a) === 'git');
    return (at === 0 || (at === 1 && args.length > 2)) && !args.slice(at + 1).some(offline) ? n : undefined;
  });
}

/** The `.ts` files under `<base>/<dir>`, or those that `ext` matches, as posix paths from `base` (the repository root by default), with their text. */
function tree(dir: 'src' | 'tests' | 'scripts' | 'bench' | 'eval', ext = /\.ts$/, base = root): [string, string][] {
  return readdirSync(path.join(base, dir), { recursive: true }).map((e) => `${dir}/${String(e).replace(/\\/g, '/')}`)
    .filter((f) => ext.test(f)).map((f) => [f, readFileSync(path.join(base, f), 'utf8')]);
}

/** The files that the count of direct git calls reads: each script extension under the four folders. */
const scriptTree = (base = root): [string, string][] => (['src', 'scripts', 'bench', 'eval'] as const).flatMap((dir) => tree(dir, /\.[cm]?[jt]s$/, base));

test('acceptance 1: no file under src/ refuses R1 or R2, and the real-time list equals the test files that read the clock [R1] [R2] [R3] [R4]', () => {
  const src = tree('src');
  assert.ok(src.some(([f]) => f === 'src/state/paths.ts'), 'the walk reads src/');
  assert.deepEqual(src.flatMap(([f, t]) => importRefusals(f, t)), [], 'R1: use spawn, spawnSync, execFile or execFileSync with an argv array');
  assert.deepEqual(src.filter(([f]) => f !== 'src/probes/exec.ts').flatMap(([f, t]) => shellRefusals(f, t)), [], 'R2: pass an argv array, no shell');
  const tests = tree('tests');
  const readers = tests.filter(([f, t]) => realTimeReads(f, t).length > 0).map(([f]) => f);
  assert.deepEqual(tests.filter(([f]) => !REAL_TIME_FILES.includes(f)).flatMap(([f, t]) => realTimeReads(f, t)), [], 'R3: use a fixed ISO timestamp');
  assert.deepEqual(REAL_TIME_FILES.filter((f) => !readers.includes(f)), [], 'R4: remove each listed file that no longer reads the clock');
});

test('T0-GIT-OFFLINE-DEFAULT acceptance 3: each file has the number of direct git calls that its list names, no more and no fewer [R3]', () => {
  const found = scriptTree().map(([f, t]) => [f, directGit(f, t).length] as const).filter(([, n]) => n > 0);
  const made = tmpDir();
  for (const dir of ['src', 'scripts', 'bench', 'eval']) {
    mkdirSync(path.join(made, dir));
    for (const ext of ['js', 'cjs', 'mjs', 'ts', 'cts', 'mts', 'json', 'md']) writeFileSync(path.join(made, dir, `made.${ext}`), '');
  }
  const scripts = ['src', 'scripts', 'bench', 'eval'].flatMap((dir) => ['js', 'cjs', 'mjs', 'ts', 'cts', 'mts'].map((ext) => `${dir}/made.${ext}`));
  assert.deepEqual(scriptTree(made).map(([f]) => f).sort(), scripts.sort(), 'the walk reads each script extension');
  assert.deepEqual(Object.fromEntries(found), DIRECT_GIT);
});

const fx = (body: string): string => `// fixture\n${body}`;
const IMPORT = "import { spawn, spawnSync } from 'node:child_process';\n";

test('acceptance 2: each refused form of section Forms reports <fixture>:<line>, and each permitted form reports nothing [R5]', () => {
  const cases: [(f: string, t: string) => string[], string, boolean][] = [
    [importRefusals, "import * as cp from 'node:child_process';", true],
    [importRefusals, "import cp from 'child_process';", true],
    [importRefusals, "const cp = require('node:child_process');", true],
    [importRefusals, "import { exec } from 'node:child_process';", true],
    [importRefusals, "import { spawn, execSync as run } from 'child_process';", true],
    [importRefusals, 'const cp = (require)((`node:child_process`) as string);', true],
    [importRefusals, "import { spawn, spawnSync, execFile, execFileSync, fork } from 'node:child_process';", false],
    [importRefusals, "import type { SpawnSyncReturns } from 'node:child_process';", false],
    [importRefusals, "import { exec } from './run.ts';", false],
    [importRefusals, "const fs = require('node:fs'), m = load('child_process');", false],
    [importRefusals, "// import * as cp from 'node:child_process'; require('child_process')\nconst s = \"import { exec } from 'child_process'\";", false],
    [shellRefusals, `spawn('git', [], { shell: true });\n${IMPORT}`, true],
    [shellRefusals, `spawnSync('git', [], { cwd: '.', shell });\nconst shell = true;\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { 'shell': 'bash' });\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { shell: flag });\n${IMPORT}`, true],
    [shellRefusals, `function f(run: typeof spawnSync = spawnSync) { return run('git', [], { shell: 1 }); }\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], ({ shell: true }));\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { shell: true } as const);\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { shell: true } satisfies object);\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], <object>{ shell: true }!);\n${IMPORT}`, true],
    [shellRefusals, `(spawn)('git', [], { [(\`shell\`)]: true });\n${IMPORT}`, true],
    [shellRefusals, `function f(run: ((typeof spawn)) = spawn) { return run('git', [], { shell: 1 }); }\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { get shell() { return true; } });\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { shell() { return 'bash'; } });\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { set shell(v: boolean) {}, cwd: '.' });\n${IMPORT}`, true],
    [shellRefusals, `spawn('git', [], { shell: false });\n${IMPORT}`, false],
    [shellRefusals, `spawn('git', [], ({ [shell]: true, ['cwd']: '.' }) as const);\n${IMPORT}`, false],
    [shellRefusals, `const shell = 'pwsh';\n${IMPORT}spawn(shell, []);`, false],
    [shellRefusals, `const metadata = { shell: 'pwsh' };\n${IMPORT}log({ shell: true });`, false],
    [shellRefusals, `spawn('git', [], { cwd, windowsHide: true, ...opts });\n${IMPORT}function f(run: typeof fetch) { return run('x', { shell: true }); }`, false],
    [shellRefusals, "spawn('git', [], { shell: true });", false],
    [directGit, "runner('git', args, { env: process.env });", true],
    [directGit, "this.runner(('git' as string), args);", true],
    [directGit, "start(runner, `git`, args);", true],
    [directGit, "runner('git', args, { env: { GIT_NO_LAZY_FETCH: '1' } });", true],
    [directGit, "runner('git', args, { env: { GIT_NO_LAZY_FETCH: '0', GIT_ALLOW_PROTOCOL: '' } }); // GIT_NO_LAZY_FETCH: '1'", true],
    [directGit, "runner('git', args, { env: { ...env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } });", false],
    [directGit, "spawnSync('git');", true],
    [directGit, "runner('git', args, { env: flag ? { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } : process.env });", true],
    [directGit, "runner('git', args, { env: { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '', ...process.env } });", true],
    [directGit, "runner('git', args, { env: { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '', [key]: '' } });", true],
    [directGit, "runner('git', args, { env: { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' }, ...opts });", true],
    [directGit, "runner('git', args, { [key]: { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } });", true],
    [directGit, "runner('git', args, ({ ...opts, 'env': ({ 'GIT_NO_LAZY_FETCH': '1' as const, ['GIT_ALLOW_PROTOCOL']: (``) }) }));", false],
    [directGit, "start({ env: { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } }, 'git', args);", true],
    [directGit, "execFile('git', args, { env: { GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } }, done);", false],
    [directGit, "line('git', args, receipt); // exempt in src/probes/toolchain.ts alone", true],
    [directGit, "runner('gh', ['git']); path.join(root, 'git'); check(fact, a, b, 'git'); // spawnSync('git', args)", false],
    [realTimeReads, 'const t = Date.now();', true],
    [realTimeReads, 'const d = new Date();', true],
    [realTimeReads, 'const d = new Date;', true],
    [realTimeReads, 'const t = ((Date).now)();', true],
    [realTimeReads, "const t = Date[('now')]();", true],
    [realTimeReads, 'const d = new (Date)();', true],
    [realTimeReads, "const a = new Date('2026-12-05T00:00:00Z'), b = new Date(t), c = Date.now, d = Date.parse(s), m = new Map(), n = clock['now'](), p = performance.now();", false],
    [realTimeReads, "// Date.now() and new Date()\nconst s = 'Date.now() new Date()';", false],
  ];
  for (const [reader, body, refused] of cases) assert.deepEqual(reader('fixture.ts', fx(body)), refused ? ['fixture.ts:2'] : [], `${reader.name}: ${body}`);
});

test('acceptance 3: changelog.d/T0-CONVENTION-CHECKS.md holds the entry of the card [R7]', () => {
  assert.match(fragmentEntry(root, 'T0-CONVENTION-CHECKS'), /^- T0-CONVENTION-CHECKS: \S/);
});
