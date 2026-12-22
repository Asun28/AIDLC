// Card T0-MARKDOWN-CONTAINER-PREFIX: markdownContainers reads the list items and block quotes of Markdown lines in order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownContainers } from '../../src/artifacts/markdown-containers.ts';

/** Each row: what it shows, the lines, the indexes of the lines read with `literal` set, and per line `!` when it continued not every container, then its content. */
const check = (rows: Array<[string, string, number[], string[]]>): void => {
  for (const [name, text, literal, expected] of rows) {
    const read = markdownContainers();
    assert.deepEqual(text.split('\n').map((line, i) => { const r = read(line, literal.includes(i)); return `${r.continued ? '' : '!'}${r.content}`; }), expected, name);
  }
};

test('T0-MARKDOWN-CONTAINER-PREFIX acceptance 1: tab stops, marker indentation, list padding, list markers and thematic breaks [R1] [R2] [R3] [R4] [R9]', () => {
  check([
    ['a tab after a marker and in an indentation goes to the next multiple of four columns', '-\t~~~md\n    ## Design\n  \tx\n\t## Mutants', [], ['~~~md', '## Design', 'x', '## Mutants']],
    ['a quote marker takes one column of a tab', '>\t\tfoo', [], ['      foo']],
    ['a character outside the Basic Multilingual Plane takes one column before a tab', '- \u{1D44E}\tx', [], ['\u{1D44E} x']],
    ['up to three spaces before a marker; the item width counts them', '   - a\n     b\n\n    - c', [], ['a', 'b', '', '!    - c']],
    ['one and two spaces before a list marker', ' - a\n   b\n  - c\n    d', [], ['a', 'b', '!c', 'd']],
    ['four spaces before a marker open nothing', '    - a\n    > b', [], ['    - a', '    > b']],
    ['one to three spaces before a quote marker', '   > a\n  > b\n > c', [], ['a', 'b', 'c']],
    ['four spaces of padding', '-    a\n     b', [], ['a', 'b']],
    ['five spaces of padding: the width is the marker and one space', '-     a\n  b', [], ['    a', 'b']],
    ['an empty item: the width is the marker and one space', '-\n  b', [], ['', 'b']],
    ['an ordered marker of two digits and two spaces', '10)  a\n\n     b\n\n    c', [], ['a', '', 'b', '', '!    c']],
    ['each bullet and both ordered delimiters', '+ a\n* b\n1. c\n2) d', [], ['a', '!b', '!c', '!d']],
    ['no marker: ten digits, no space after it', '1234567890. a\n-a\n1.a', [], ['1234567890. a', '-a', '1.a']],
    ['a thematic break opens no item', '- - -\n* * *\n___', [], ['- - -', '* * *', '___']],
    ['a thematic break in an item', '- * * *\n  x', [], ['* * *', 'x']],
    ['two marks, or three marks and text, are no thematic break', '- -\n- - - x', [], ['', '!x']],
  ]);
});

test('T0-MARKDOWN-CONTAINER-PREFIX acceptance 2: nested items and quotes keep each ancestor content column; a line ends the first container it does not continue and every one inside it [R5] [R6] [R7] [R9]', () => {
  check([
    ['nested items, then the inner one ends, then the outer one', '- - a\n\n    b\n\n  c\n\nd', [], ['a', '', 'b', '', '!c', '', '!d']],
    ['the parent content column after the child ends', '1. parent\n   1. child\n\n    ~~~\n   ## Design\n   ~~~\n\n## Mutants', [], ['parent', 'child', '', '! ~~~', '## Design', '~~~', '', '!## Mutants']],
    ['nested quotes; a blank line ends a quote', '> a\n>b\n> > c\n>\n> d\n\ne', [], ['a', 'b', 'c', '!', 'd', '!', 'e']],
    ['an item in a quote', '> - a\n>\n>   b\n\n  c', [], ['a', '', 'b', '!', '  c']],
    ['a quote in an item', '- > a\n  > b\n\n  c', [], ['a', 'b', '!', 'c']],
    ['a sibling item ends the item before it', '- a\n- b\n  c', [], ['a', '!b', 'c']],
  ]);
});

test('T0-MARKDOWN-CONTAINER-PREFIX acceptance 3: a literal line that continues every container opens none; one that does not opens them [R8] [R9]', () => {
  check([
    ['in an item: a marker, a blank line, an indented line', '- ~~~\n  - x\n\n    y\nz', [1, 2, 3], ['~~~', '- x', '', '  y', '!z']],
    ['at the top level', '~~~\n> x\n- y', [1, 2], ['~~~', '> x', '- y']],
    ['a literal line that ends a quote opens an item', '> ~~~\n- x', [1], ['~~~', '!x']],
  ]);
});

test('T0-MARKDOWN-CONTAINER-LINEAR acceptance 1: at the edges of the line-end bounds, thematic breaks, blank lines and long lines read as before [R3]', () => {
  check([
    ['a thematic break after items of another mark', '- - * * *', [], ['* * *']],
    ['up to three spaces before a thematic break, at the top level and after a quote marker', '   - - -\n>  * * *', [], ['   - - -', ' * * *']],
    ['spaces after a thematic break', '* * *   ', [], ['* * *   ']],
    ['a line of fewer spaces than the item width is blank', '- a\n \n  b', [], ['a', '', 'b']],
    ['a line that ends in marks is not blank', '- a\n- -', [], ['a', '!']],
    ['three million marks after text', `x${'-'.repeat(3_000_000)}`, [], [`x${'-'.repeat(3_000_000)}`]],
  ]);
});

test('T0-MARKDOWN-CONTAINER-LINEAR acceptance 2: lines that open and continue 8,000 items take under six times as long as lines of the same length that open them anew [R1] [R2]', () => {
  const n = 8000;
  const docs = [['- '.repeat(n) + '* * *', '  '.repeat(n) + 'y', ' '.repeat(2 * n)], ['+ '.repeat(n) + '* * *', '+ '.repeat(n) + 'y', '+ '.repeat(n)]];
  // The least of five rounds taken in turn leaves out a pause of a loaded machine; the ratio leaves out its speed (issue 1437).
  const least = [Infinity, Infinity];
  for (let round = 0; round < 5; round += 1) {
    docs.forEach((lines, i) => {
      const read = markdownContainers();
      const start = performance.now();
      const contents = lines.map((line) => read(line, false).content);
      least[i] = Math.min(least[i]!, performance.now() - start);
      assert.deepEqual(contents, ['* * *', 'y', '']);
    });
  }
  assert.ok(least[0]! < 6 * least[1]!, `${least[0]} ms against ${least[1]} ms`);
});
