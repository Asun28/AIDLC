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
`;
const FILES: Record<string, string> = {
  'README.md': '', 'CLAUDE.md': '', 'REVIEW.md': '', 'package.json': '', 'docs/guide.md': '', 'specs/tasks/T0-A.md': '', 'changelog.d/T0-A.md': '',
  'templates/x.md': '', '.claude/x.md': '', '.gitignore': '', 'docs/a b.md': '', 'bin/aidlc.js': '', 'src/x.ts': '', 'scripts/s.ts': '',
  'tests/surface/_docs.ts': HELPER, 'tests/surface/_cards.ts': CARDS, 'tests/surface/a.test.ts': TESTS,
  'tests/surface/_define.ts': "test('helper test', () => readFileSync('README.md'));\n",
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
});

test('T0-PROSE-PIN-FINDER acceptance 2: the CLI prints the list and the counts per group of the checkout of its working directory, and refuses an unknown argument and a directory outside a checkout [R8] [R9]', () => {
  const repo = tmpDir('prose-pins-');
  const outside = tmpDir('prose-pins-none-');
  try {
    const files: Record<string, string> = { ...FILES, 'tests/core/b.test.ts': "test('core', () => read('README.md'));\ntest('untracked', () => read('docs/untracked.md'));\n" };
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
    assert.equal(summary.stdout, 'tests/core\tpin 1\tmixed 0\ntests/surface\tpin 32\tmixed 9\ntotal\tpin 33\tmixed 9\n');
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
