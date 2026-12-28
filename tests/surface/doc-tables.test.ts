// Card T0-DOC-TABLE-CELLS, issue 1654: GitHub hides the text of a table row behind the last column of its header, so an unescaped pipe in a cell cuts the row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { markdownContainers } from '../../src/artifacts/markdown-containers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const cells = (line: string): number => line.replace(/^ *\|?|\|$/g, '').split(/(?<!\\)\|/).length;

/** The starts of fenced code and of the seven HTML blocks (CommonMark 0.31.2, 4.5 and 4.6), each HTML block with its end. The last one cannot end a paragraph. */
const LITERAL: [RegExp, RegExp?][] = [
  [/^(?:`{3,}[^`]*$|~{3})/], [/^<(?:pre|script|style|textarea)(?: |>|$)/i, /<\/(?:pre|script|style|textarea)>/i],
  [/^<!--/, /-->/], [/^<\?/, /\?>/], [/^<![a-z]/i, />/], [/^<!\[CDATA\[/, /\]\]>/],
  [/^<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?: |\/?>|$)/i, /^$/],
  [/^<(?:[a-z][a-z\d-]*(?: +[a-z_:][\w.:-]*(?: *= *(?:[^ "'=<>`]+|'[^']*'|"[^"]*"))?)* *\/?|\/[a-z][a-z\d-]* *)>$/i, /^$/],
];
/** The rows of the tables of a Markdown text, also in quotes and list items, with another number of cells than the line below their header. The pipes at the ends of a row are optional. */
function cutRows(text: string): string[] {
  const read = markdownContainers();
  const found: string[] = [];
  let [want, header, end]: [number, string, RegExp?] = [0, ''];
  const check = (row: string, n: number): void => { if (cells(row) !== want) found.push(`line ${n}, ${cells(row)} cells for ${want} columns: ${row.slice(0, 60)}`); };
  text.split(/\r\n?|\n/).forEach((bare, k) => {
    const { content, continued } = read(bare, true);
    if (!continued) end = undefined;
    const inner = continued && !end && !(header && /^ {0,3}(?:[-+*]|\d{1,9}[.)]) *$|^ {0,3}(?!0*1[.)])\d{1,9}[.)] /.test(content)) ? read(bare, false).content : content; // An empty item or a number other than 1 ends no paragraph.
    if (!continued || inner !== content) [want, header] = [0, ''];
    const line = inner.replace(/^ {1,3}| +$/g, '');
    if (end) return void (end.test(line) && (end = undefined));
    const literal = LITERAL.slice(0, header ? -1 : undefined).find(([start]) => start.test(line));
    if (literal) end = literal[1] ? (literal[1].test(line) ? undefined : literal[1]) : new RegExp(`^${/^(.)\1*/.exec(line)![0]}+$`);
    if (literal || !line || (line.startsWith(' ') && !header) || /^(?:#{1,6}(?: |$)|([-*_])(?: *\1){2,}$)/.test(line) || (header && /^(?:=+|-+)$/.test(line))) [want, header] = [0, ''];
    else if (want) check(line, k + 1);
    else if (header && /^(?! )(?=.*-)\|?(?: *:?-+:? *\|)*(?: *:?-+:?)?$/.test(line)) { want = cells(line); check(header, k); header = ''; }
    else header = line;
  });
  return found;
}

test('T0-DOC-TABLE-CELLS acceptance 1: every table row of the docs has as many cells as its header [R1] [R2]', () => {
  const rule = '|---|---|';
  for (const [name, text, rows] of [
    ['a pipe in a cell', ['| a | b |', rule, '| `x|y` | 1 |', '| `x\\|y` | 2 |', '  | 1 | 2 |  ', '', 'text', '     | a | b |', rule, '| 1 |'], [3, 10]],
    ['a row with too few cells', ['| a | b |', rule, '   | 1 |'], [3]],
    ['no pipes at the ends', ['a | b', '--- | :-:', '1 | 2', '1 | 2 | 3', '', '1 | 2 | 3', '> text', '> a | b', '> --- | ---', '> 1 | 2 | 3', '1 | 2 | 3', '- a | b', '  --- | ---', '  1 | 2 | 3', '1 | 2 | 3', '', '10) i', '', '    a | b', '    --- | ---', '    1 | 2 | 3', '', 'text', '2. a | b', '--- | ---', '1 | 2 | 3', '', 'text', '1. a | b', '   --- | ---', '   1 | 2 | 3', '', 'text', '*', '1.', '       a | b', '--- | ---', '1 | 2 | 3'], [4, 10, 14, 21, 26, 31, 38]],
    ['a row without the first pipe', ['| a | b |', rule, '1 | 2 | 3', '| 1 | 2 |', '|---|---|---|'], [3, 5]],
    ['a header with another number of cells', ['| a | b |', '|---|:-:|---|', '| 1 | 2 | 3 |'], [1]],
    ['fences and other text that is no table', ['````', '```', '| a |', rule, '~~~', '`````', '| a | b |', rule, '| 1 |', '~~~', '~~~x', '| a |', rule, '~~~', '', '    | a |', `    ${rule}`, '<!--', '', '| a |', rule, '-->', '<?', '', '- x', '| a |', rule, '?>', '<!X', '', '| a |', rule, '>', '<![CDATA[', '', '| a |', rule, ']]>', '<PRE>', '', '| a |', rule, '</PRE>', '<div>', '| a |', rule, '', '<x-y a="1" b>', '| a |', rule, '', '> ```', '| a |', rule, 'text', '<b>', '| a |', rule, '', '<!-- c -->', '| a |', rule, '', '````', '| a |', rule, '````', '| a |', rule], [9, 53, 55, 61, 68]],
    ['text right below a table, which GitHub shows as a row', ['| a | b |', rule, '| 1 | 2 |', 'text'], [4]],
    ['a cell that starts as a tag or another block does', ['a | b', '--- | ---', '<5 | b | c', '<id> | b | c', '<p@example.org> | b | c', '<p/foo | b | c', '```x``` | b | c', '~~ | b | c', '#x | b | c', '####### x | b | c', '1234567890. x | b | c', '--', '<pre\u00a0x | b | c', '<p\u00a0x | b | c', '<x\u00a0a="1|b|c">', '#\u00a0x | b | c', '\u00a0', '-\u00a0-\u00a0-'], [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]],
    ['blocks that end a table', ['# h', '  ### h', '#', '  > q', '- i', '* i', '+ i', '1. i', '10) i', '---', '***  ', '_ _ _', '<!-- c -->\n', '</details\n', '<DIV> text\n', '<section/> text\n', '<summary> text\n', '<table> text\n', '<p x\n', '<x-y>\n', '<p\n', '    code', ''].flatMap((end) => ['| a | b |', rule, '| 1 | 2 |', end, 'text']), []],
    ['no table', ['a | b', 'c | d | e', '', '# a | b', '---', rule, '| 1 | 2 | 3 |', '', 'a | b', '--', '', 'a | b', '|', 'text', '', 'a | b', '    --- | ---', 'text', '', 'Title', '===', '    a | b', '--- | ---', 'text', '', 'Title', '--', '<x-y>', 'a | b', '--- | ---', '1 | 2 | 3', '', 'a | b', '-', '    --- | ---', 'text', '', 'text', '01. # a | b', '--- | ---', '1 | 2 | 3'], []],
  ] as [string, string[], number[]][]) assert.deepEqual(cutRows(text.join('\r\n')).map((row) => Number(/^line (\d+),/.exec(row)![1])), rows, name);
  for (const eol of ['\n', '\r']) assert.deepEqual(cutRows(['| a | b |', rule, '| 1 |'].join(eol)), ['line 3, 1 cells for 2 columns: | 1 |']);
  const files = ['README.md', 'CLAUDE.md', 'REVIEW.md', ...['docs', 'templates', '.claude'].flatMap((dir) => readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f)))];
  assert.deepEqual(files.flatMap((f) => cutRows(readFileSync(path.join(root, f), 'utf8')).map((row) => `${f}: ${row}`)), []);
});
