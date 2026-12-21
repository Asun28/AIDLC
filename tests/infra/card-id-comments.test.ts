// Card T0-CARD-ID-COMMENT-DETECTOR (issue 1384): findCardIdComments on fixture TypeScript text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findCardIdComments } from '../../scripts/card-id-comments.ts';

const refs = (rows: Array<[number, string]>) => rows.map(([line, id]) => ({ line, id }));

test('T0-CARD-ID-COMMENT-DETECTOR acceptance 1: leading, trailing, multiline, JSDoc and end-of-file comments give each id once, on its LF-counted line [R1] [R2] [R3]', () => {
  const lines = ['// T0-LEAD names a card: specs/tasks/T0-PATH.md, `T0-TICK`', 'const a = 1; // T0-TRAIL', '/* a block', '   whose second line names T0-MULTI */', '/**', ' * JSDoc: T1-DOC and T2-TWO-IDS',
    ' * @returns // T0-TAG', ' */', 'export function f(): number { return a; /* T0-INNER */ } // T0-AFTER', '// T0-EOF'];
  const expected = refs([[1, 'T0-LEAD'], [1, 'T0-PATH'], [1, 'T0-TICK'], [2, 'T0-TRAIL'], [4, 'T0-MULTI'], [6, 'T1-DOC'], [6, 'T2-TWO-IDS'], [7, 'T0-TAG'], [9, 'T0-INNER'], [9, 'T0-AFTER'], [10, 'T0-EOF']]);
  for (const eol of ['\n', '\r\n']) assert.deepEqual(findCardIdComments(lines.join(eol)), expected);
  assert.deepEqual(findCardIdComments('/* lone CR\r U+2028\u2028 U+2029\u2029 */ // T0-SEP\n// T0-NEXT'), refs([[1, 'T0-SEP'], [2, 'T0-NEXT']]));
  assert.deepEqual([findCardIdComments('/* T0-ONLY */'), findCardIdComments('')], [refs([[1, 'T0-ONLY']]), []]);
  assert.deepEqual(findCardIdComments(`const s = ${"'a' + ".repeat(9000)}'a'; // T0-END`), refs([[1, 'T0-END']])); // a deep tree, walked without recursion
});

test('T0-CARD-ID-COMMENT-DETECTOR acceptance 2: requirement and acceptance references count, and strings, templates, regex literals, review stages and partial tokens do not [R4] [R5] [R6]', () => {
  const text = ["const s = 'T0-STRING [R1] acceptance 4', d = \"// T0-DOUBLE\";", 'const t = `/* T0-TEMPLATE */ ${s /* T0-IN-SUBST */} // T0-TAIL`;',
    'const r = /[//] T0-REGEX/, q = /[/][*] T0-REGEX-2 [*][/]/g;', '// rationale: the receipt binds the candidate sha', '// @ts-expect-error a number', '/* eslint-disable no-console */',
    '/// <reference types="node" />', '// xT0-PARTIAL T0-LOWER-case T0-HYPHEN- T0_UNDERSCORE xR1 R1x R2D2 acceptance 4a acceptance item 4 acceptances 4 prerequirement R2 non-requirements R3 acceptance items 1 to 3',
    '// R1 [R3] requirement R2 Requirements R3 acceptance 4 Acceptance\t12 R12', '// R3 decision 1, R2 review, an R3 block, the R2 round, (R3), R3.', '// card T0-EXAMPLE R3; R2 and R4; [R2]', '/* acceptance\n5 */'];
  assert.deepEqual(findCardIdComments(text.join('\n')), refs([[2, 'T0-IN-SUBST'], [9, 'R1'], [9, 'R3'], [9, 'R2'], [9, 'R3'], [9, 'acceptance 4'], [9, 'acceptance 12'], [9, 'R12'], [11, 'T0-EXAMPLE'], [11, 'R4'], [11, 'R2']]));
});
