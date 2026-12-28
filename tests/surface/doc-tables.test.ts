// Card T0-DOC-TABLE-CELLS, issue 1654: GitHub hides the text of a table row behind the last column of its header, so an unescaped pipe in a cell cuts the row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { lineKinds } from '../../src/artifacts/run-records.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const cells = (line: string): number => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).length;

/** The rows of the tables of a Markdown text, outside fenced code, with another number of cells than the line below their header. The pipes at the ends of a row are optional. */
function cutRows(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const kinds = lines.map(lineKinds());
  const found: string[] = [];
  let want = 0;
  lines.forEach((line, k) => {
    const below = lines[k + 1] ?? '';
    if (kinds[k] === 'fence' || !line.trim() || /^\s*(?:#{1,6}\s|>|(?:[-*+]|\d{1,9}[.)])\s|([-*_])\1\1+\s*$|<!--|<\/?(?:details|div|p|summary|table)(?:[\s/>]|$))/.test(line)) want = 0;
    else if (want === 0 && below.includes('|') && /^\s*\|?(?:\s*:?-+:?\s*\|)*(?:\s*:?-+:?\s*)?$/.test(below)) want = cells(below);
    if (want && cells(line) !== want) found.push(`line ${k + 1}, ${cells(line)} cells for ${want} columns: ${line.slice(0, 60)}`);
  });
  return found;
}

test('T0-DOC-TABLE-CELLS acceptance 1: every table row of the docs has as many cells as its header [R1] [R2]', () => {
  const rule = '|---|---|';
  for (const [name, text, rows] of [
    ['a pipe in a cell', ['| a | b |', rule, '| `x|y` | 1 |', '| `x\\|y` | 2 |', '  | 1 | 2 |  '], [3]],
    ['a row with too few cells', ['| a | b |', rule, '| 1 |'], [3]],
    ['no pipes at the ends', ['a | b', '--- | :-:', '1 | 2', '1 | 2 | 3', '', '1 | 2 | 3'], [4]],
    ['a row without the first pipe', ['| a | b |', rule, '1 | 2 | 3', '| 1 | 2 |', '|---|---|---|'], [3, 5]],
    ['a header with another number of cells', ['| a | b |', '|---|:-:|---|', '| 1 | 2 | 3 |'], [1]],
    ['fences', ['````', '```', '| a |', rule, '~~~', '````', '| a | b |', rule, '| 1 |', '~~~', '| a |', rule, '~~~'], [9]],
    ['text right below a table, which GitHub shows as a row', ['| a | b |', rule, '| 1 | 2 |', 'text'], [4]],
    ['a cell that starts as a tag or another block does', ['a | b', '--- | ---', '<5 | b | c', '<id> | b | c', '<p@example.org> | b | c', '#x | b | c', '####### x | b | c', '1234567890. x | b | c', '--'], [3, 4, 5, 6, 7, 8, 9]],
    ['blocks that end a table', ['# h', '### h', '  > q', '- i', '* i', '+ i', '1. i', '10) i', '---', '***', '___', '<!-- c -->', '</details>', '<div>', '<summary>', '<table>', '<p', ''].flatMap((end) => ['| a | b |', rule, '| 1 | 2 |', end, 'text']), []],
    ['no table', ['a | b', 'c | d | e', '', '# a | b', '---'], []],
  ] as [string, string[], number[]][]) assert.deepEqual(cutRows(text.join('\r\n')).map((row) => Number(/^line (\d+),/.exec(row)![1])), rows, name);
  assert.deepEqual(cutRows(['| a | b |', rule, '| 1 |'].join('\n')), ['line 3, 1 cells for 2 columns: | 1 |']);
  const files = ['README.md', 'CLAUDE.md', 'REVIEW.md', ...['docs', 'templates', '.claude'].flatMap((dir) => readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f)))];
  assert.deepEqual(files.flatMap((f) => cutRows(readFileSync(path.join(root, f), 'utf8')).map((row) => `${f}: ${row}`)), []);
});
