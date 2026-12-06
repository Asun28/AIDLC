// Card T0-PUBLIC-SURFACE-LIST: the runtime export names of `src/index.ts` equal the committed list, so a new or removed public name is a reviewed change of that list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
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

test('acceptance 1: the sorted runtime export names of src/index.ts equal the names of the list [R1] [R4]', () => {
  const exported = Object.keys(lib).sort();
  const names = listed();
  const { lacks, notExported } = difference(exported, names);
  const message = `update ${LIST} and list it in the allow_paths of the card; names the list lacks: ${lacks.join(', ') || 'none'}; listed names not exported: ${notExported.join(', ') || 'none'}`;
  assert.deepEqual(exported, names, message);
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
