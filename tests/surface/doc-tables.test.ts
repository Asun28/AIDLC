// Card T0-DOC-TABLE-CELLS, issue 1654: GitHub hides the text of a table row behind the last column of its header, so an unescaped pipe in a cell cuts the row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const cells = (line: string): number => line.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).length;

/** The headers and rows with another number of cells than their delimiter line, read by "The rule" of the card: a rule on the text alone, not a Markdown parser. */
function cutRows(text: string): string[] {
  const found: string[] = [];
  let [fence, want, before] = ['', 0, ''];
  const check = (row: string, n: number): void => { if (cells(row) !== want) found.push(`line ${n}, ${cells(row)} cells for ${want} columns: ${row.slice(0, 60)}`); };
  text.split(/\r\n?|\n/).forEach((raw, k) => {
    const line = raw.replace(/^[ \t]+|[ \t]+$/g, '');
    const mark = /^[> \t]*(`{3,}|~{3,})/.exec(line)?.[1] ?? '';
    if (fence || mark) {
      if (!fence) fence = mark;
      else if (mark.startsWith(fence)) fence = '';
      [want, before] = [0, ''];
      return;
    }
    if (!line || /^(?:- |#|<!--)/.test(line)) want = 0;
    if (want) check(line, k + 1);
    else if (before && /^[|:> \t-]+$/.test(line) && line.includes('-') && line.includes('|')) {
      want = cells(line);
      check(before, k);
    }
    before = line;
  });
  return found;
}

test('T0-DOC-TABLE-CELLS acceptance 1: every table row of the docs has as many cells as its header [R1] [R2]', () => {
  const rule = '|---|---|', table = ['| a | b |', rule];
  for (const [name, text, rows] of [
    ['spaces and tabs at the ends of a line', ['\t | a | b | \t', ' \t|---|---|', ' \t| 1 | 2 | \t', ' | 1 |', '\u00a0', ' \t# h', '| 1 |'], [4, 5]],
    ['1: a fence of backticks', ['````', '~~~', '| a |', rule, '```', '> `````js', ...table, '| 1 |'], [9]],
    ['1: a fence of tildes', ['>\t ~~~~', '~~~', '| a |', rule, '~~~', '| a |', rule, '~~~~~', ...table, '| 1 |'], [11]],
    ...['````', '````js', '`````'].flatMap((close) => [['````', close], ['~~~~', close.replaceAll('`', '~')]]).map((fence) => [`1: ${fence.join(' is closed by ')}`, [...fence, ...table, '| 1 |'], [5]]),
    ...['```', '~~~', '~~~~', '~~~~~'].flatMap((other) => [['````', other], ['~~~~', other.replace(/./g, (c) => (c === '~' ? '`' : '~'))]]).map((fence) => [`1: ${fence.join(' is not closed by ')}`, ['a', ...fence, '| a |', rule], []]),
    ['1: a fence ends a table and is no header', [...table, '```', '```', '| 1 |', '', 'a', '~~~', '~~~', rule, '| 1 |'], []],
    ['1: a fence without a closing marker', [...table, '| 1 |', '```', '| a |', rule, ''], [3]],
    ['1: no fence', ['``', rule, '', '~~', rule, '', 'x ```', rule], [1, 4, 7]],
    ['2: an empty line', [...table, '| 1 |', '', '| 1 |', ' ', rule, '| 1 |'], [3]],
    ['3: lines that end a table', ['- i', '#h', '<!-- c -->'].flatMap((end) => [...table, end, 'text', '']), []],
    ['3: lines that are rows', [...table, '-i', '* i', '> q', '1. i', '<p>', 'a - # <!--'], [3, 4, 5, 6, 7, 8]],
    ['4: a header', ['| a |', rule, '| 1 | 2 |', '# h', rule, '', '- a | b', rule, '1 | 2 | 3'], [1, 4, 9]],
    ['4: a delimiter line', ['> a | b', '>\t:-: | ---', '> 1 | 2', '> 1', '|---|'], [4, 5]],
    ['4: no delimiter line', ['a | b', '--- | x', '', 'a | b', '---', '', 'a | b', '| : |', '|', 'text'], []],
    ['cells', [...table, '1 | 2', '| `x\\|y` | 2 |', '| `x|y` | 1 |', '| 1 | 2\\|', '\\| 1 | 2', '|| 1 | 2 |', '| 1 | 2 ||'], [5, 8, 9]],
  ] as [string, string[], number[]][]) for (const eol of ['\r\n', '\n', '\r']) assert.deepEqual(cutRows(text.join(eol)).map((row) => Number(/^line (\d+),/.exec(row)![1])), rows, name);
  assert.deepEqual(cutRows([...table, '| 1 |'].join('\n')), ['line 3, 1 cells for 2 columns: | 1 |']);
  const files = ['README.md', 'CLAUDE.md', 'REVIEW.md', ...['docs', 'templates', '.claude'].flatMap((dir) => readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f)))];
  assert.deepEqual(files.flatMap((f) => cutRows(readFileSync(path.join(root, f), 'utf8')).map((row) => `${f}: ${row}`)), []);
});
