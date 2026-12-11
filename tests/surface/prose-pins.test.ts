// Card T0-PROSE-PIN-FINDER: scripts/prose-pins.ts lists the candidate prose pins of the test audit (docs/reliability/test-audit.md, Prose pins).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { cleanup, git, tmpDir } from '../infra/helpers.ts';

type Finder = typeof import('../../scripts/prose-pins.ts');
const SCRIPT = path.resolve(import.meta.dirname, '..', '..', 'scripts', 'prose-pins.ts');
/** The script is loaded in each test, so each test fails on its own while the script does not exist. */
const finder = async (): Promise<Finder> => (await import(pathToFileURL(SCRIPT).href)) as Finder;

const HELPER = `import { readFileSync } from 'node:fs';
export const guide = () => readFileSync('docs/guide.md', 'utf8');
export const cli = () => ['bin/aidlc.js'];
export { card } from './_cards.ts';
`;
const CARDS = "import { readFileSync } from 'node:fs';\nexport function card(id: string) { return readFileSync(`specs/tasks/${id}.md`, 'utf8'); }\n";
const TESTS = `import { describe, it, test, before } from 'node:test';
import path from 'node:path';
import * as docs from './_docs.ts';
import { guide, cli, card } from './_docs.ts';
import type { T } from '../../src/x.ts';
import { parse, Base } from '../../src/x.ts';
import { gone } from './_gone.ts';
import def from './_default.ts';
import named from './_named.ts';
import { ns } from './_ns.ts';
import * as re from './_reexport.ts';
import * as cyc from './_cycle.ts';
import * as tn from './_types.ts';
import * as es from './_extstar.ts';
import * as nh from './_nsh.ts';
import * as xs from '../../src/x.ts';
import * as tstar from './_typestar.ts';
import { c as chained } from './_c0.ts';
class Local extends Base {}
const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');
let later = '';
before(() => { later = read('changelog.d/T0-A.md'); });
function byRef() { return read('README.md'); }
test('own literal', () => read('docs/guide.md'));
test('no prose', () => read('package.json'));
test('helper literal', () => guide());
test('helper code path', () => { read('docs/guide.md'); cli(); });
test('instruction files only', () => { read('CLAUDE.md'); read('REVIEW.md'); });
test('instruction file and doc', () => { read('CLAUDE.md'); read('docs/guide.md'); });
test('templates and claude', () => { read('templates/x.md'); read('.claude/x.md'); read('README.md'); });
test('src call', () => parse(read('docs/guide.md')));
test('type only', () => { const t: T | typeof parse = read('docs/guide.md'); return t; });
test('untracked path', () => read('intent/x.md'));
test('template literal', () => readFileSync(\`\${root}/docs/guide.md\`));
test('join parts', () => readFileSync(path.join(root, 'docs', 'guide.md')));
test('callback by reference', byRef);
test('assigned in a hook', () => later);
test('namespace member', () => docs.guide());
test('re-export', () => card('T0-A'));
describe('group', () => { it('nested', () => read('README.md')); });
for (const name of ['x']) test(name, () => read('README.md'));
test('dynamic src import', async () => { await import('../../src/x.ts'); read('README.md'); });
test('script import', async () => { await import('../../scripts/s.ts'); read('README.md'); });
test('cli run', () => { spawnSync(process.execPath, [path.join(root, 'bin', 'aidlc.js')]); read('README.md'); });
test('call parts', () => read('docs', 'guide.md'));
test('computed file name', () => ['guide.md'].map((f) => readFileSync(path.join(root, 'docs', f))));
test('prose directory only', () => mkdirSync(path.join(tmp, 'specs', 'tasks')));
test('other directory', () => { read('src'); read('README.md'); });
for (const f of ['docs/guide.md']) test('loop variable', () => read(f));
describe('local', () => { const own = () => read('README.md'); it('describe helper', () => own()); });
describe('hooked', () => { let text = ''; before(() => { text = read('README.md'); }); it('describe hook', () => text); });
test('options first', { timeout: 5 }, () => read('README.md'));
test('shadowed name', () => { const later = 'x'; return later; });
test('heritage', () => { new Local(); read('README.md'); });
const outer = read('README.md');
test('outer binding', () => { [1].map((outer) => outer); return outer; });
test('array parts', () => [['docs', 'guide.md']].map((p) => read(p.join('/'))));
test('concatenation', () => ['guide'].map((n) => read('docs/' + n + '.md')));
test('caught error', () => { try { read('README.md'); } catch (later) { return later; } });
test('for counter', () => { for (let later = 0; later < 1; later++) read('README.md'); });
test('named function', function later() { return read('README.md') || later; });
let kept = read('README.md');
function unrelated() { let kept = ''; kept = read('CLAUDE.md'); return kept; }
test('module assignment scope', () => kept);
describe('scoped', () => { let held = read('README.md'); const other = () => { let held = ''; held = read('CLAUDE.md'); return held; }; it('block assignment scope', () => held); });
describe('hoisting', () => { if (Date.now()) { var early = read('README.md'); } it('hoisted var', () => early); });
if (Date.now()) { var top = read('docs/guide.md'); }
test('module hoisted var', () => top);
const file = 'docs/guide.md';
function suite(file: string) { test('parameter', () => read(file)); }
test('untracked helper', () => { gone(); read('README.md'); });
test('placeholders only', () => { read(\`\${root}.\${root}\`); read('README.md'); });
function inner() { var deep = read('README.md'); return deep; }
test('nested function var', () => deep);
if (Date.now()) { let blocked = read('README.md'); }
test('block let', () => blocked);
describe('late', () => { it('later helper', () => helper()); const helper = () => read('README.md'); });
test('spaced name', () => read('docs/a b.md'));
test('import outside the checkout', async () => { await import('../../../outside.ts'); read('README.md'); });
test('default import', () => def());
test('named default', () => named());
test('namespace re-export', () => ns.guide());
const consume = (m: unknown) => m;
test('namespace value', () => consume(re));
const sw = 'README.md';
test('switch scope', () => { switch (1) { default: const sw = 'none'; return sw; } });
function Cls() { return read('README.md'); }
test('class expression name', () => new (class Cls { m() { return Cls; } })());
class Holder { static { var held = read('README.md'); test('static block', () => held); } }
for (var lv of ['none']) { lv = 'README.md'; }
test('loop var assignment', () => lv);
describe('redeclared', () => { var rd; var rd = read('README.md'); it('var redeclared', () => rd); });
var md = read('README.md'); var md;
test('module var redeclared', () => md);
let ds = ''; [ds] = ['README.md'];
test('destructuring assignment', () => ds);
let la; la ??= 'README.md';
test('logical assignment', () => la);
let fo; for (fo of ['README.md']) {}
test('for target', () => fo);
describe('reassigned', () => { function rf() { return ''; } rf = () => read('README.md'); it('function reassigned', () => rf()); });
const key = 'README.md';
test('binding property name', () => { const { key: value } = { key: 1 }; return value; });
test('label and getter', () => { key: for (;;) break key; return { get key() { return 1; } }; });
test('interface heritage', () => { interface S extends Base {} read('README.md'); });
test('implements', () => { class I implements Base {} read('README.md'); });
test('interface property', () => { interface P { 'docs/guide.md': string } return 1; });
test('outer test', async () => { await test('inner test', () => read('README.md')); });
test('member of a named import', () => Base.of(read('README.md')));
const { dest } = { dest: read('README.md') };
test('destructured declaration', () => dest);
function withDefault(p = 'docs/guide.md') { test('parameter default', () => read(p)); }
const sh = read('README.md');
test('shorthand property', () => ({ sh }));
let ob; ({ ob } = { ob: 'README.md' });
test('shorthand assignment', () => ob);
test('script file import', async () => { await import('./_script.ts'); });
test('namespace cycle', () => consume(cyc));
test('missing member', () => docs.missing());
class Kp { a = read('README.md'); }
const viaType = (k: Kp) => k.a;
test('property through a type', () => viaType);
test('type-only re-export', () => { consume(tn); read('README.md'); });
let asx, ta, sa; (asx as string) = 'README.md'; (<string>ta) = 'docs/guide.md'; (sa satisfies string) = 'changelog.d/T0-A.md';
test('assertion target', () => [asx, ta, sa]);
let nn; nn! = 'README.md';
test('non-null target', () => nn);
test('external star', () => { consume(es); read('README.md'); });
test('external star member', () => es.parse(read('README.md')));
test('leading wildcard', () => read(\`\${dir}/guide.md\`));
test('concatenated suffix', () => read('README.md' + '.bak'));
test('join suffix', () => read(path.join(root, 'README.md', g)));
test('long chain', () => chained());
test('namespace chain', () => nh.inner.good());
test('element access', () => nh['inner']['good']());
test('external namespace chain', () => xs.a.b(read('README.md')));
test('star patterns', () => [read(\`\${x}ME.md\`), read(\`\${x}/g\${x}.md\`), read(\`R\${x}\`)]);
test('mixed pattern', () => [read('R*.md'), read('docs/guide.md')]);
test('literal key', () => ({ 'README.md': 1 }));
test('resolve parts', () => read(path.resolve(root, 'docs', g)));
test('type-only external star', () => { consume(tstar); read('README.md'); });
test('external star two members', () => [es.parse(read('README.md')), es.other()]);
const sep = 'a\u2028b\u2029c';
test('after separator', () => read('README.md'));
`;
const FILES: Record<string, string> = {
  'README.md': '', 'CLAUDE.md': '', 'REVIEW.md': '', 'package.json': '', 'docs/guide.md': '', 'specs/tasks/T0-A.md': '', 'changelog.d/T0-A.md': '',
  'templates/x.md': '', '.claude/x.md': '', '.gitignore': '', 'docs/a b.md': '', 'bin/aidlc.js': '', 'src/x.ts': '', 'scripts/s.ts': '',
  'tests/surface/_docs.ts': HELPER, 'tests/surface/_cards.ts': CARDS, 'tests/surface/a.test.ts': TESTS,
  'tests/surface/_define.ts': "test('helper test', () => readFileSync('README.md'));\n",
  'tests/surface/_default.ts': "export default () => readFileSync('README.md');\nexport const unrelated = () => readFileSync('CLAUDE.md');\n",
  'tests/surface/_named.ts': "export default function named() { return readFileSync('README.md'); }\nexport const unrelated = () => readFileSync('CLAUDE.md');\n",
  'tests/surface/_ns.ts': "export * as ns from './_docs.ts';\n", 'tests/surface/_reexport.ts': "export { guide } from './_docs.ts';\n",
  'tests/surface/_types.ts': "export type { T } from '../../src/x.ts';\n", 'tests/surface/_extstar.ts': "export * from './_extstar2.ts';\n", 'tests/surface/_typestar.ts': "export type * from '../../src/x.ts';\n", 'tests/surface/_extstar2.ts': "export * from '../../src/x.ts';\n",
  'tests/surface/_nsh.ts': "export * as inner from './_inner.ts';\n",
  'tests/surface/_inner.ts': "export const good = () => readFileSync('README.md');\nexport const bad = () => readFileSync('CLAUDE.md');\n",
  'tests/surface/g1.test.ts': "var gp = 'README.md';\n", 'tests/surface/g2.test.ts': "var gp = 'none';\ntest('own global', () => gp);\n",
  ...Object.fromEntries(Array.from({ length: 66 }, (_, i) => [`tests/surface/_c${i}.ts`,
    i < 65 ? `export { c } from './_c${i + 1}.ts';\n` : "export const c = () => readFileSync('README.md');\n"])),
  'tests/surface/_script.ts': "import type { T } from '../../src/x.ts';\nreadFileSync('README.md');\n",
  'tests/surface/_cycle.ts': "export * as self from './_cycle.ts';\nexport * from './_cycle.ts';\nexport const c = () => readFileSync('README.md');\n",
};
const H = (p: string) => `${p} (tests/surface/_docs.ts)`;
/** Each listed test of TESTS: kind, prose paths, other paths, code reached. A test of TESTS not named here is not listed. */
const EXPECTED: Record<string, [string, string[], string[], string[]]> = {
  'own literal': ['pin', ['docs/guide.md'], [], []],
  'helper literal': ['pin', [H('docs/guide.md')], [], []],
  'helper code path': ['mixed', ['docs/guide.md'], [H('bin/aidlc.js')], []],
  'instruction file and doc': ['mixed', ['docs/guide.md'], ['CLAUDE.md'], []],
  'templates and claude': ['mixed', ['README.md'], ['.claude/x.md', 'templates/x.md'], []],
  'src call': ['mixed', ['docs/guide.md'], [], ['parse (src/x.ts)']],
  'type only': ['pin', ['docs/guide.md'], [], []],
  'template literal': ['pin', ['docs/guide.md'], [], []],
  'join parts': ['pin', ['docs/guide.md'], [], []],
  'callback by reference': ['pin', ['README.md'], [], []],
  'assigned in a hook': ['pin', ['changelog.d/T0-A.md'], [], []],
  'namespace member': ['pin', [H('docs/guide.md')], [], []],
  're-export': ['pin', ['specs/tasks/*.md (tests/surface/_cards.ts)'], [], []],
  nested: ['pin', ['README.md'], [], []],
  '(computed) name': ['pin', ['README.md'], [], []],
  'dynamic src import': ['mixed', ['README.md'], [], ['* (src/x.ts)']],
  'script import': ['mixed', ['README.md'], [], ['* (scripts/s.ts)']],
  'cli run': ['mixed', ['README.md'], ['bin/aidlc.js'], []],
  'call parts': ['pin', ['docs/guide.md'], [], []],
  'computed file name': ['pin', ['docs/*'], [], []],
  'other directory': ['mixed', ['README.md'], ['src'], []],
  'loop variable': ['pin', ['docs/guide.md'], [], []],
  'describe helper': ['pin', ['README.md'], [], []],
  'describe hook': ['pin', ['README.md'], [], []],
  'options first': ['pin', ['README.md'], [], []],
  heritage: ['mixed', ['README.md'], [], ['Base (src/x.ts)']],
  'outer binding': ['pin', ['README.md'], [], []],
  'array parts': ['pin', ['docs/guide.md'], [], []],
  concatenation: ['pin', ['docs/*.md'], [], []],
  'caught error': ['pin', ['README.md'], [], []],
  'for counter': ['pin', ['README.md'], [], []],
  'named function': ['pin', ['README.md'], [], []],
  'module assignment scope': ['pin', ['README.md'], [], []],
  'block assignment scope': ['pin', ['README.md'], [], []],
  'hoisted var': ['pin', ['README.md'], [], []],
  'module hoisted var': ['pin', ['docs/guide.md'], [], []],
  'untracked helper': ['pin', ['README.md'], [], []],
  'placeholders only': ['pin', ['README.md'], [], []],
  'later helper': ['pin', ['README.md'], [], []],
  'spaced name': ['pin', ['docs/a b.md'], [], []],
  'import outside the checkout': ['pin', ['README.md'], [], []],
  'default import': ['pin', ['README.md (tests/surface/_default.ts)'], [], []],
  'named default': ['pin', ['README.md (tests/surface/_named.ts)'], [], []],
  'namespace re-export': ['pin', [H('docs/guide.md')], [], []],
  'namespace value': ['pin', [H('docs/guide.md')], [], []],
  'static block': ['pin', ['README.md'], [], []],
  'loop var assignment': ['pin', ['README.md'], [], []],
  'var redeclared': ['pin', ['README.md'], [], []],
  'module var redeclared': ['pin', ['README.md'], [], []],
  'destructuring assignment': ['pin', ['README.md'], [], []],
  'logical assignment': ['pin', ['README.md'], [], []],
  'for target': ['pin', ['README.md'], [], []],
  'function reassigned': ['pin', ['README.md'], [], []],
  'interface heritage': ['pin', ['README.md'], [], []],
  implements: ['pin', ['README.md'], [], []],
  'outer test': ['pin', ['README.md'], [], []],
  'inner test': ['pin', ['README.md'], [], []],
  'member of a named import': ['mixed', ['README.md'], [], ['Base (src/x.ts)']],
  'destructured declaration': ['pin', ['README.md'], [], []],
  'parameter default': ['pin', ['docs/guide.md'], [], []],
  'shorthand property': ['pin', ['README.md'], [], []],
  'shorthand assignment': ['pin', ['README.md'], [], []],
  'script file import': ['pin', ['README.md (tests/surface/_script.ts)'], [], []],
  'namespace cycle': ['pin', ['README.md (tests/surface/_cycle.ts)'], [], []],
  'type-only re-export': ['pin', ['README.md'], [], []],
  'assertion target': ['pin', ['README.md', 'changelog.d/T0-A.md', 'docs/guide.md'], [], []],
  'non-null target': ['pin', ['README.md'], [], []],
  'external star': ['mixed', ['README.md'], [], ['* (src/x.ts)']],
  'external star member': ['mixed', ['README.md'], [], ['parse (src/x.ts)']],
  'leading wildcard': ['pin', ['*/guide.md'], [], []],
  'long chain': ['pin', ['README.md (tests/surface/_c65.ts)'], [], []],
  'namespace chain': ['pin', ['README.md (tests/surface/_inner.ts)'], [], []],
  'element access': ['pin', ['README.md (tests/surface/_inner.ts)'], [], []],
  'external namespace chain': ['mixed', ['README.md'], [], ['a (src/x.ts)']],
  'mixed pattern': ['mixed', ['docs/guide.md'], ['R*.md'], []],
  'literal key': ['pin', ['README.md'], [], []],
  'resolve parts': ['pin', ['docs/*'], [], []],
  'type-only external star': ['pin', ['README.md'], [], []],
  'external star two members': ['mixed', ['README.md'], [], ['other (src/x.ts)', 'parse (src/x.ts)']],
  'after separator': ['pin', ['README.md'], [], []],
};

/** The number of the first line of TESTS that holds the test name in quotes. */
const line = (name: string) => TESTS.split('\n').findIndex((l) => l.includes(`'${name}'`)) + 1;

test('T0-PROSE-PIN-FINDER acceptance 1: each test that reaches a prose file or pattern is listed as pin or mixed with the paths and code it reaches [R1] [R2] [R3] [R4] [R5] [R6] [R7]', async () => {
  const { proseCandidates } = await finder();
  const got = proseCandidates(Object.keys(FILES), (p) => FILES[p]!);
  const byName = Object.fromEntries(got.map((c) => [c.test, [c.kind, c.prose, c.other, c.code]]));
  for (const [name, want] of Object.entries(EXPECTED)) assert.deepEqual(byName[name], want, name);
  assert.deepEqual(Object.keys(byName).sort(), Object.keys(EXPECTED).sort(), 'no test outside EXPECTED is listed');
  assert.ok(got.every((c) => c.file === 'tests/surface/a.test.ts'), 'helpers are not test files');
  assert.deepEqual(got.map((c) => c.line), [...got.map((c) => c.line)].sort((a, b) => a - b), 'in line order');
  assert.equal(got.find((c) => c.test === 'own literal')!.line, line('own literal'));
  assert.equal(got.find((c) => c.test === 'after separator')!.line, line('after separator'), 'U+2028 and U+2029 are no line breaks [R14]');
});

test('T0-PROSE-PIN-FINDER acceptance 2: the CLI prints the list and the counts per group of the checkout of its working directory, and refuses an unknown argument and a directory outside a checkout [R8] [R9]', () => {
  const repo = tmpDir('prose-pins-');
  const outside = tmpDir('prose-pins-none-');
  try {
    const files: Record<string, string> = { ...FILES, 'tests/core/b.test.ts': "test('core', () => read('README.md'));\ntest('untracked', () => read('docs/untracked.md'));\n", 'tests/infra/c.test.ts': "test('none', () => read('package.json'));\n", 'tests/helpers/_h.ts': '', 'tests/deep/x/d.test.ts': "test('deep', () => read('package.json'));\n" };
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
      writeFileSync(path.join(repo, f), text);
    }
    git(repo, ['init', '-q']);
    git(repo, ['add', '-A']);
    writeFileSync(path.join(repo, 'docs', 'untracked.md'), '');
    const env = { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(repo) };
    const run = (cwd: string, ...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', windowsHide: true, env });
    const list = run(path.join(repo, 'tests'));
    assert.equal(list.status, 0, list.stderr);
    const lines = list.stdout.trimEnd().split('\n');
    assert.equal(lines.length, Object.keys(EXPECTED).length + 1);
    assert.equal(lines[0], 'pin\ttests/core/b.test.ts:1\tcore\tREADME.md\t\t');
    assert.ok(lines.includes(`mixed\ttests/surface/a.test.ts:${line('src call')}\tsrc call\tdocs/guide.md\t\tparse (src/x.ts)`));
    const summary = run(repo, '--summary');
    assert.equal(summary.status, 0, summary.stderr);
    assert.equal(summary.stdout, 'tests/core\tpin 1\tmixed 0\ntests/deep\tpin 0\tmixed 0\ntests/infra\tpin 0\tmixed 0\ntests/surface\tpin 65\tmixed 15\ntotal\tpin 66\tmixed 15\n');
    const bad = run(repo, '--bogus');
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /--bogus/);
    assert.equal(bad.stdout, '');
    assert.equal(run(repo, '--summary', '--summary').status, 2, 'an argument twice');
    const none = run(outside);
    assert.equal(none.status, 2, none.stdout);
    assert.match(none.stderr, /^prose-pins: git rev-parse/);
  } finally {
    cleanup(repo);
    cleanup(outside);
  }
});

test('T0-PROSE-PIN-BRACKET-KEY acceptance 1: a string key in brackets on a namespace import is path text where the export exists, where it is missing and where the namespace leaves tests/ [R1] [R2]', async () => {
  const { proseCandidates } = await finder();
  // Prose paths this repository does not track, so the finder lists no line for this test.
  const files: Record<string, string> = {
    'docs/one.md': '', 'docs/two.md': '', 'src/x.ts': '',
    'tests/surface/_keys.ts': "const one = () => 'none';\nexport { one as 'docs/one.md' };\n",
    'tests/surface/k.test.ts': "import * as keys from './_keys.ts';\nimport * as xs from '../../src/x.ts';\n"
      + "test('export key', () => keys['docs/one.md']());\ntest('missing key', () => keys['docs/two.md']);\ntest('external key', () => xs['docs/one.md']);\n",
  };
  const got = proseCandidates(Object.keys(files), (p) => files[p]!).map((c) => [c.test, c.kind, c.prose, c.other, c.code]);
  assert.deepEqual(got, [
    ['export key', 'pin', ['docs/one.md'], [], []],
    ['missing key', 'pin', ['docs/two.md'], [], []],
    ['external key', 'mixed', ['docs/one.md'], [], ['docs/one.md (src/x.ts)']],
  ]);
});

test('T0-PROSE-PIN-BRACKET-KEY guard: a dotted member on a namespace import is no path text [R1]', async () => {
  const files: Record<string, string> = { docs: '', 'tests/surface/_keys.ts': 'export const docs = 1;\n', 'tests/surface/k.test.ts': "import * as keys from './_keys.ts';\ntest('dotted', () => keys.docs);\n" };
  assert.deepEqual((await finder()).proseCandidates(Object.keys(files), (p) => files[p]!), []);
});
