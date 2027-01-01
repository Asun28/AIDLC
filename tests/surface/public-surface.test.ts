// Card T0-PUBLIC-SURFACE-LIST: the runtime export names of `src/index.ts` equal the committed list, so a new or removed public name is a reviewed change of that list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as lib from '../../src/index.ts';

const LIST = 'tests/surface/public-surface.txt';
const root = path.resolve(import.meta.dirname, '..', '..');
const listed = (): string[] => parseList(readFileSync(path.join(root, LIST), 'utf8'));

/** The names of the list text, one per line; a refusal names the list file and its case. */
function parseList(text: string): string[] {
  if (text.includes('\r')) throw new Error(`${LIST}: a carriage return`);
  if (!text.endsWith('\n')) throw new Error(`${LIST}: the text does not end with a line feed`);
  const lines = text.slice(0, -1).split('\n');
  lines.forEach((line, i) => {
    if (line === '') throw new Error(`${LIST}:${i + 1}: an empty line`);
    if (/\s/.test(line)) throw new Error(`${LIST}:${i + 1}: a white-space character`);
  });
  return lines;
}

/** The exported names the list lacks, and the listed names not exported. */
function difference(exported: readonly string[], names: readonly string[]): { lacks: string[]; notExported: string[] } {
  const inList = new Set(names);
  const inExports = new Set(exported);
  return { lacks: exported.filter((n) => !inList.has(n)), notExported: names.filter((n) => !inExports.has(n)) };
}

/** Refuses exported names that are not the listed names in the same order; the error holds neither array, and the line feed keeps the TAP reporter from cutting a long message. */
function checkNames(exported: readonly string[], names: readonly string[]): void {
  let at = 0;
  while (at < exported.length && exported[at] === names[at]) at++;
  if (at === exported.length && at === names.length) return;
  const { lacks, notExported } = difference(exported, names);
  assert.fail(`update ${LIST} and list it in the allow_paths of the card; names the list lacks: ${JSON.stringify(lacks)}; listed names not exported: ${JSON.stringify(notExported)}\nexported ${exported.length}, listed ${names.length}, first mismatch at index ${at}`);
}

test('acceptance 1: the sorted runtime export names of src/index.ts equal the names of the list [R1] [R4]', () => {
  checkNames(Object.keys(lib).sort(), listed());
});

const thousand = Array.from({ length: 1000 }, (_, i) => `name${String(i).padStart(4, '0')}`);
test('a middle removal from 1000 names omits the 999 unchanged names', () => {
  const fault = (lacks: string[], notExported: string[], end: string) => ({ actual: undefined, expected: undefined, message: `update ${LIST} and list it in the allow_paths of the card; names the list lacks: [${lacks.map((n) => `"${n}"`)}]; listed names not exported: [${notExported.map((n) => `"${n}"`)}]\n${end}` });
  assert.throws(() => checkNames(thousand.toSpliced(500, 1), thousand), fault([], ['name0500'], 'exported 999, listed 1000, first mismatch at index 500'));
  assert.throws(() => checkNames(thousand, thousand.toSpliced(500, 1)), fault(['name0500'], [], 'exported 1000, listed 999, first mismatch at index 500'));
  assert.throws(() => checkNames(['a', 'b', 'x', 'y'], ['a', 'c', 'd', 'x']), fault(['b', 'y'], ['c', 'd'], 'exported 4, listed 4, first mismatch at index 1'));
  assert.throws(() => checkNames([...thousand, 'z'], thousand.toSpliced(500, 1)), fault(['name0500', 'z'], [], 'exported 1001, listed 999, first mismatch at index 500'));
  assert.throws(() => checkNames(['', 'x'], ['c', 'none', 'x']), fault([''], ['c', 'none'], 'exported 2, listed 3, first mismatch at index 0'));
});

test('order and prefix failures survive scalar comparison', () => {
  for (const [exported, names, at] of ([['a b', 'a c', 1], ['a b', 'a a b', 1], ['a a b', 'a b', 1], ['a b c', 'a c b', 1], ['a', 'a b', 1], ['a b', 'a', 1], ['n'.repeat(20_000) + 'a', 'n'.repeat(20_000) + 'b', 0]] as const).map(([e, n, i]) => [e.split(' '), n.split(' '), i] as const)) {
    assert.throws(() => assert.deepEqual(exported, names), assert.AssertionError);
    assert.throws(() => checkNames(exported, names), new RegExp(`exported ${exported.length}, listed ${names.length}, first mismatch at index ${at}$`));
  }
  for (const same of [[], ['a', 'b'], thousand]) checkNames([...same], same);
});

test('a single missing export retains an identifiable failure', () => {
  const [short, deep, long] = ([['checkNames', 0], ['assert.deepEqual', 0], ['checkNames', 20_000]] as const).map(([check, extra]) => {
    const fixture = `import { test } from 'node:test'; import assert from 'node:assert/strict'; const LIST = '${LIST}'; ${difference} ${checkNames}
      const names = Array.from({ length: 1000 }, (_, i) => 'name' + String(i).padStart(4, '0')); names[500] += 'n'.repeat(${extra}); test('export names', () => ${check}(names.toSpliced(500, 1), names));`;
    const r = spawnSync(process.execPath, ['--test-reporter=tap', '--input-type=module', '-e', fixture], { env: { ...process.env, NODE_TEST_CONTEXT: undefined }, encoding: 'utf8', timeout: 120_000 });
    assert.deepEqual([r.status, r.stdout.match(/^not ok .*$/gm)], [1, ['not ok 1 - export names']], `${r.error} ${r.stderr}`);
    return r.stdout;
  });
  assert.deepEqual([...new Set(short!.match(/name\d{4}/g))], ['name0500']);
  assert.ok(Buffer.byteLength(short!) < Buffer.byteLength(deep!), `${short!.length} against ${deep!.length}`);
  assert.match(long!, /name0500n{20000}"\]\n.*exported 999, listed 1000, first mismatch at index 500\n/);
});

test('acceptance 2: difference returns the names the list lacks and the listed names not exported [R1]', () => {
  assert.deepEqual(difference(['a', 'b'], ['a', 'b']), { lacks: [], notExported: [] });
  assert.deepEqual(difference(['a', 'b', 'c'], ['a', 'b']), { lacks: ['c'], notExported: [] });
  assert.deepEqual(difference(['a', 'b'], ['a', 'b', 'c']), { lacks: [], notExported: ['c'] });
});

/** The first line whose name does not follow the name before it in strict ascending code-unit order, or none. */
function orderFault(names: readonly string[]): string | undefined {
  const at = names.findIndex((n, i) => i > 0 && !(names[i - 1]! < n));
  return at < 0 ? undefined : `${LIST}:${at + 1}: ${names[at]} does not follow ${names[at - 1]}`;
}

test('acceptance 3: the names of the list are in ascending code-unit order and none occurs twice [R2]', () => {
  assert.deepEqual([orderFault(['B', 'a', 'b']), orderFault(['b', 'a']), orderFault(['a', 'a'])], [undefined, `${LIST}:2: a does not follow b`, `${LIST}:2: a does not follow a`]);
  assert.equal(orderFault(listed()), undefined);
});

test('acceptance 4: parseList accepts lines that each hold a name and end with a line feed [R3]', () => {
  assert.deepEqual(parseList('a\nb\n'), ['a', 'b']);
});

test('acceptance 4: parseList refuses a carriage return [R3]', () => {
  assert.throws(() => parseList('a\r\nb\r\n'), /public-surface\.txt: a carriage return/);
});

test('acceptance 4: parseList refuses text that does not end with a line feed [R3]', () => {
  assert.throws(() => parseList('a\nb'), /public-surface\.txt: the text does not end with a line feed/);
  assert.throws(() => parseList(''), /public-surface\.txt: the text does not end with a line feed/);
});

test('acceptance 4: parseList refuses an empty line [R3]', () => {
  assert.throws(() => parseList('a\n\nb\n'), /public-surface\.txt:2: an empty line/);
});

test('acceptance 4: parseList refuses a line with a space or a tab [R3]', () => {
  assert.throws(() => parseList(' a\n'), /public-surface\.txt:1: a white-space character/);
  assert.throws(() => parseList('a \n'), /public-surface\.txt:1: a white-space character/);
  assert.throws(() => parseList('a\tb\n'), /public-surface\.txt:1: a white-space character/);
});
