// Cards T0-CHECK-TREE and T0-TYPECHECK-TREE: the check:tree script, the typecheck script that runs it, and the line of this repository's card template that names it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
const scripts = () => (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;

const RUN = 'node --test --test-reporter=./scripts/quiet-reporter.ts ';
const FILES = [
  'tests/core/goal-finished.test.ts',
  'tests/core/parse-guard.test.ts',
  'tests/core/verdict-binding.test.ts',
  'tests/infra/goal-update.test.ts',
  'tests/infra/update-json.test.ts',
  'tests/surface/card-runner-family.test.ts',
  'tests/surface/check-tree.test.ts',
  'tests/surface/claude-md-dupes.test.ts',
  'tests/surface/claude-md-size.test.ts',
  'tests/surface/continue-act-checks.test.ts',
  'tests/surface/convention-checks.test.ts',
  'tests/surface/export-importers.test.ts',
  'tests/surface/fix-task-path.test.ts',
  'tests/surface/gate-line-once.test.ts',
  'tests/surface/harness-deps.test.ts',
  'tests/surface/layers.test.ts',
  'tests/surface/lease-ttl-once.test.ts',
  'tests/surface/ledger-open-sets.test.ts',
  'tests/surface/mirror.test.ts',
  'tests/surface/module-map.test.ts',
  'tests/surface/path-match-core.test.ts',
  'tests/surface/prompt-transport.test.ts',
  'tests/surface/prose.test.ts',
  'tests/surface/public-surface.test.ts',
  'tests/surface/read-error-code-once.test.ts',
  'tests/surface/readme.test.ts',
  'tests/surface/repository-specs.test.ts',
  'tests/surface/review-allowance-literals.test.ts',
  'tests/surface/review-ids-once.test.ts',
  'tests/surface/review-reasons-once.test.ts',
  'tests/surface/route-reasons-once.test.ts',
  'tests/surface/source-comment-references.test.ts',
  'tests/surface/task-ps1-argv.test.ts',
  'tests/surface/temp-checkout-once.test.ts',
  'tests/surface/test-audit.test.ts',
  'tests/surface/test-git-helper.test.ts',
  'tests/surface/test-temp.test.ts',
  'tests/surface/worktree-path-once.test.ts',
];
const LINES = [
  "dod_command: npm run typecheck && node --test <tests>   # the card's own tests and fast static checks; the full suite runs in CI; only tools CI already has, or that the card installs",
  '# in this repository `npm run typecheck` also runs `npm run check:tree`: the tests that read whole directories of the tree or pin a document that any card can change',
];

/** The call form of a test that reads `src/` or `tests/` whole. */
const CALL_FORM = /readdirSync\(path\.join\(\w+, '(?:src|tests)'\), \{[^}]*recursive: true/;

/** The paths whose text holds the call form and that `listed` does not name. */
function unlisted(texts: Record<string, string>, listed: readonly string[]): string[] {
  return Object.keys(texts).filter((p) => CALL_FORM.test(texts[p]!) && !listed.includes(p));
}

test('acceptance 1: check:tree runs the twenty-four test files, and each exists [R2]', () => {
  assert.equal(scripts()['check:tree'], `${RUN}${FILES.join(' ')}`);
  for (const file of FILES) assert.ok(existsSync(path.join(root, file)), file);
});

test('acceptance 2: the dod_command line of the card template of this repository and the line after it name check:tree, and the installed template does not [R3]', () => {
  const lines = read('specs/tasks/_TEMPLATE.md').split('\n');
  const at = lines.findIndex((l) => l.startsWith('dod_command:'));
  assert.ok(at >= 0, 'the template has a dod_command line');
  assert.deepEqual(lines.slice(at, at + 2), LINES);
  assert.ok(!read('templates/cards/_TEMPLATE.md').includes('check:tree'));
});

test('acceptance 3: the typecheck script runs the compiler and then check:tree [R1]', () => {
  assert.equal(scripts()['typecheck'], 'tsc -p tsconfig.test.json --noEmit && npm run check:tree');
});

test('acceptance 4: no test file with the whole-tree call form is outside check:tree [R4]', () => {
  const form = (dir: string) => `readdirSync(path.join(root, '${dir}'), { withFileTypes: true, recursive: true })`;
  assert.deepEqual(unlisted({ 'a.ts': form('tests'), 'b.ts': form('src'), 'c.ts': "readdirSync(path.join(root, 'src'), {}); walk({ recursive: true })" }, ['b.ts']), ['a.ts']);
  assert.deepEqual(unlisted({ 'd.ts': form('src'), 'e.ts': form('docs') }, []), ['d.ts']);
  const texts: Record<string, string> = {};
  for (const entry of readdirSync(path.join(root, 'tests'), { recursive: true })) {
    const rel = `tests/${String(entry).replace(/\\/g, '/')}`;
    if (rel.endsWith('.ts')) texts[rel] = read(rel);
  }
  const listed = scripts()['check:tree']!.replace(RUN, '').split(' ');
  const missing = unlisted(texts, listed);
  assert.deepEqual(missing, [], `add each file to check:tree in package.json and to the list of this test: ${missing.join(', ')}`);
});

test('the report of check:tree names each failed, skipped and todo test with its message, and counts the passed ones', () => {
  const cwd = tmpDir();
  writeFileSync(path.join(cwd, 'a.test.mjs'), `import { after, describe, test } from 'node:test';
test('good', () => {});
test('bad', () => { throw new Error('message of bad'); });
test('left out', { skip: 'no tool' }, () => {});
test('later', { todo: true }, () => {});
test('later bad', { todo: 'issue' }, () => { throw new Error('message of later'); });
test('group', async (t) => { await t.test('inner good', () => {}); await t.test('inner bad', () => { throw new Error('message of inner'); }); });
describe('good suite', () => { test('good member', () => {}); });
describe('hook', () => { after(() => { throw new Error('message of hook'); }); test('good before hook', () => {}); });
`);
  writeFileSync(path.join(cwd, 'b.test.mjs'), "import './absent.mjs';\n");
  // The flags of the script itself, with a path of the repository made absolute for the temporary directory.
  const flags = scripts()['check:tree']!.split(' tests/')[0]!.split(' ').slice(1).map((flag) => flag.replace('=./', () => `=${pathToFileURL(root).href}/`));
  const r = spawnSync(process.execPath, [...flags, 'a.test.mjs', 'b.test.mjs'], { cwd, env: { ...process.env, NODE_TEST_CONTEXT: undefined }, encoding: 'utf8', timeout: 120_000 });
  assert.equal(r.status, 1, r.stderr);
  assert.deepEqual(r.stdout.match(/^ *(?:not )?ok .*$/gm), ['not ok 2 - bad', 'ok 3 - left out # SKIP no tool', 'ok 4 - later # TODO', 'not ok 5 - later bad # TODO issue', '    not ok 2 - inner bad', 'not ok 6 - group', 'not ok 8 - hook', 'not ok 2 - b.test.mjs']);
  for (const text of ['message of bad', 'message of later', 'message of inner', 'message of hook', 'absent.mjs', '# tests 11', '# suites 2', '# pass 4', '# fail 4', '# skipped 1', '# todo 2']) assert.ok(r.stdout.includes(text), `${text}\n${r.stdout}`);
  assert.doesNotMatch(r.stdout, /^ *# Subtest: .*good/m);
});
