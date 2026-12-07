// Card T0-LEDGER-OPEN-SETS: src/coordination/reconcile.ts exports the two open-status sets of the operation ledger, frozen.
// Card T0-LEDGER-OPEN-SETS-GUARD: no .ts file under src/ other than reconcile.ts writes either set as an array literal.
// Card T0-LEDGER-READS-STRICT: release-runner.ts reads the operation ledger only through OperationLedger.listStrict.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import * as reconcile from '../../src/coordination/reconcile.ts';

const sets = reconcile as unknown as Record<string, unknown>;
const root = path.resolve(import.meta.dirname, '..', '..');

test('reconcile.ts exports OPEN_OPERATION_STATUSES (intended, issued, running, UNKNOWN) and OPEN_PAST_INTENT_STATUSES (issued, running, UNKNOWN), both frozen', () => {
  assert.deepEqual(
    { open: sets.OPEN_OPERATION_STATUSES, pastIntent: sets.OPEN_PAST_INTENT_STATUSES, frozen: [Object.isFrozen(sets.OPEN_OPERATION_STATUSES), Object.isFrozen(sets.OPEN_PAST_INTENT_STATUSES)] },
    { open: ['intended', 'issued', 'running', 'UNKNOWN'], pastIntent: ['issued', 'running', 'UNKNOWN'], frozen: [true, true] },
  );
});

/** The two sets, each as the JSON text of its sorted members. */
const SETS = [reconcile.OPEN_OPERATION_STATUSES, reconcile.OPEN_PAST_INTENT_STATUSES].map((s) => JSON.stringify([...s].sort()));
/** An array literal of string literals in single or double quotes, over any spacing and line breaks, with an optional trailing comma. */
const ARRAY = /\[\s*(?:(['"])[^'"]*\1\s*,\s*)*(['"])[^'"]*\2\s*,?\s*\]/g;

/** The decoded values of the array literal expression whose `[` is at `pos`, or undefined when the parser finds none there (a string, a comment, a tuple type). */
function arrayAt(sf: ts.SourceFile, pos: number): string[] | undefined {
  let found: string[] | undefined;
  const visit = (n: ts.Node): void => {
    if (found || pos < n.pos || pos >= n.end) return;
    if (ts.isArrayLiteralExpression(n) && n.getStart(sf) === pos) found = n.elements.map((e) => (ts.isStringLiteral(e) ? e.text : e.getText(sf)));
    else ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

/** Each array literal in `text` whose members are those of either set, in any order, as `file:line` of its `[`. */
function scan(file: string, text: string): string[] {
  const hits: string[] = [];
  let sf: ts.SourceFile | undefined;
  for (const m of text.matchAll(ARRAY)) {
    sf ??= ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const values = arrayAt(sf, m.index);
    if (values && SETS.includes(JSON.stringify(values.sort()))) hits.push(`${file}:${sf.getLineAndCharacterOfPosition(m.index).line + 1}`);
  }
  return hits;
}

test('test 2, R2: the scan finds either set in any order, quotes, spacing or line breaks, at the line of its [', () => {
  const fixture = [
    "const a = ['UNKNOWN', 'running', 'intended', 'issued'];",
    "const b = ['issued',",
    '  "running",',
    "  'UNKNOWN',",
    '];',
    "const c = ['issued','running','UNKNOWN'];",
    "const d = ['issued', 'running'];",
    "const e = ['intended', 'issued', 'running'];",
    "const f = ['intended', 'issued', 'running', 'UNKNOWN', 'succeeded'];",
    "const g = ['UNKNOWN,issued', 'running'];",
    "const h = ['UNKNOWN', 'intended,issued', 'running'];",
  ].join('\r\n');
  assert.deepEqual(scan('f.ts', fixture), ['f.ts:1', 'f.ts:2', 'f.ts:6']);
  const cases: [string, string[]][] = [
    ["const i = ['\\x69ssued', 'running', 'UNKNOWN'];", ['f.ts:1']],
    ["const u = ['\\u0069ssued', '\\u{72}unning', 'UNKNOWN'];", ['f.ts:1']],
    ["const s = \"['issued', 'running', 'UNKNOWN']\";", []],
    ["// ['issued', 'running', 'UNKNOWN']", []],
    ["type T = ['issued', 'running', 'UNKNOWN'];", []],
    ["const k = ['issued', 'running', 'UNKNOWN'] as const;", ['f.ts:1']],
    ["const n = [\n  ['intended', 'issued', 'running', 'UNKNOWN'],\n];", ['f.ts:2']],
  ];
  for (const [text, hits] of cases) assert.deepEqual(scan('f.ts', text), hits, text);
});

test('test 3, R1 R2: under src/, only the two declarations in reconcile.ts write either set as an array literal', () => {
  const found: string[] = [];
  for (const entry of readdirSync(path.join(root, 'src'), { recursive: true })) {
    const rel = `src/${String(entry).replace(/\\/g, '/')}`;
    if (rel.endsWith('.ts')) found.push(...scan(rel, readFileSync(path.join(root, rel), 'utf8')));
  }
  assert.deepEqual(found.sort(), ['src/coordination/reconcile.ts:29', 'src/coordination/reconcile.ts:31']);
});

// Card T0-LEDGER-OPEN-SETS-LINES: the parser ends a line at CR, U+2028 and U+2029 as well as LF; the scan reports its line.
const ENDS = ['\r', '\u2028', '\u2029'];

test('T0-LEDGER-OPEN-SETS-LINES acceptance 1, R1: a set literal after a lone CR, U+2028 or U+2029 line end scans at line 2', () => {
  assert.deepEqual(ENDS.map((e) => [e.length, e.codePointAt(0)]), [[1, 0x0d], [1, 0x2028], [1, 0x2029]]);
  for (const end of ENDS) assert.deepEqual(scan('f.ts', `const z = 1;${end}const a = ['issued', 'running', 'UNKNOWN'];`), ['f.ts:2'], JSON.stringify(end));
});

test('T0-LEDGER-OPEN-SETS-LINES acceptance 2, R2: reconcile.ts scans the same with CR, CRLF, U+2028 or U+2029 for each line feed', () => {
  const text = readFileSync(path.join(root, 'src/coordination/reconcile.ts'), 'utf8').replace(/\r\n/g, '\n');
  const want = scan('r.ts', text);
  assert.equal(want.length, 2);
  for (const end of [...ENDS, '\r\n']) assert.deepEqual(scan('r.ts', text.replaceAll('\n', end)), want, JSON.stringify(end));
});

test('T0-LEDGER-READS-STRICT acceptance 4, R7: release-runner.ts holds no readdirSync, readFileSync or strictLedger', () => {
  const text = readFileSync(path.join(root, 'src/loop/release-runner.ts'), 'utf8');
  assert.deepEqual([...text.matchAll(/\b(?:readdirSync|readFileSync|strictLedger)\b/g)].map((m) => m[0]), []);
});
