// Card T1-BUG-PROPERTY-INDEX: docs/reliability/bug-properties.json lists each fixed bug, the class of each cause and the test that covers it today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { z } from 'zod';
import { loadCardRegistry } from '../../src/artifacts/card.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
/** The twenty classes of the card's Context, in order. */
const CLASS_IDS = [...Array.from({ length: 18 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`), 'N1', 'N2'] as const;
/** The four cards that fixed a bug issue with no `diagnosis:` field (card Context). */
const NAMED = ['T0-HOOK-FAIL-CLOSED', 'T0-HOOK-LOAD-FAIL-CLOSED', 'T0-SHIP-MERGE-BLOCKED-WAIT', 'T0-ADOPT-MERGE-STOPPED-GOAL'];

const text = z.string().min(1);
const ClassId = z.enum(CLASS_IDS);
const Cause = z.discriminatedUnion('coverage', [
  z.strictObject({ class: ClassId, coverage: z.literal('property'), file: text, test: text, input: text }),
  z.strictObject({ class: ClassId, coverage: z.literal('example'), file: text, test: text }),
  z.strictObject({ class: ClassId, coverage: z.literal('none'), reason: text }),
]);
const Bug = z.strictObject({ card: text, causes: z.array(Cause).min(1) });
const Invariant = z.strictObject({ id: text, statement: text, reliesOn: z.array(text).min(1), method: text, domain: text, test: text });
const Index = z.strictObject({ classes: z.array(z.strictObject({ id: ClassId, name: text })), bugs: z.array(Bug), invariants: z.array(Invariant) });
type Index = z.infer<typeof Index>;

/**
 * The names of the `it`, `test` and `describe` calls of a source, read from its syntax tree: text in a comment or a string is
 * no call. A template with substitutions is named by its text between the backticks, as written.
 */
function testNames(source: string): Set<string> {
  const names = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['it', 'test', 'describe'].includes(node.expression.text)) {
      const first = node.arguments[0];
      if (first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first))) names.add(first.text);
      else if (first && ts.isTemplateExpression(first)) names.add(first.getText().slice(1, -1));
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile('t.ts', source, ts.ScriptTarget.Latest, true));
  return names;
}

/** The source of `file` when it is a normalised relative path of an existing .ts file under `<root>/tests`, else undefined. */
function repoRead(file: string): string | undefined {
  if (file.includes('\\') || path.posix.normalize(file) !== file || !file.startsWith('tests/') || !file.endsWith('.ts')) return undefined;
  const abs = path.join(root, file);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : undefined;
}

/** Every problem of R6, each naming its row: the card, or `bugs[<i>]` for a row with no card. */
function problems(raw: unknown, eligible: Set<string>, read: (file: string) => string | undefined): string[] {
  const rowName = (i: unknown): string => {
    const card = (raw as { bugs?: Array<{ card?: unknown }> })?.bugs?.[Number(i)]?.card;
    return typeof card === 'string' ? card : `bugs[${String(i)}]`;
  };
  const parsed = Index.safeParse(raw);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => (issue.path[0] === 'bugs' && issue.path.length > 1 ? `${rowName(issue.path[1])}: ` : '') + `${issue.path.join('.')}: ${issue.message}`);
  }
  const index = parsed.data;
  const out: string[] = [];
  const ids = index.classes.map((c) => c.id);
  if (ids.join(' ') !== CLASS_IDS.join(' ')) out.push(`classes: ${ids.join(' ')} is not the twenty classes in order`);
  const names = new Map<string, Set<string> | undefined>();
  const namesOf = (file: string) => {
    if (!names.has(file)) { const source = read(file); names.set(file, source === undefined ? undefined : testNames(source)); }
    return names.get(file);
  };
  const seen = new Set<string>();
  for (const bug of index.bugs) {
    if (seen.has(bug.card)) out.push(`${bug.card}: a second row`);
    seen.add(bug.card);
    if (!eligible.has(bug.card)) out.push(`${bug.card}: not a merged card with diagnosis: nor one of the four named cards`);
    for (const cause of bug.causes) {
      if (cause.coverage === 'none') continue;
      const found = namesOf(cause.file);
      if (found === undefined) out.push(`${bug.card}: no test file ${cause.file}`);
      else if (!found.has(cause.test)) out.push(`${bug.card}: ${cause.file} has no it, test or describe named ${cause.test}`);
    }
  }
  for (const inv of index.invariants) if (namesOf(inv.test) === undefined) out.push(`${inv.id}: no test file ${inv.test}`);
  return out;
}

/** The eligible cards of R7 that have no row, in registry order. */
const gaps = (index: Index, eligible: Set<string>): string[] => [...eligible].filter((id) => !index.bugs.some((b) => b.card === id));

/** R1: the merged cards with `diagnosis:` and the merged named cards of the registry. */
const eligibleCards = (): Set<string> => new Set(loadCardRegistry(path.join(root, 'specs', 'tasks')).cards
  .map((p) => p.card).filter((c) => c.status === 'merged' && (c.diagnosis !== undefined || NAMED.includes(c.id))).map((c) => c.id));
const rawIndex = (): unknown => JSON.parse(readFileSync(path.join(root, 'docs/reliability/bug-properties.json'), 'utf8'));
const copy = <T>(v: T): T => structuredClone(v);

test('T1-BUG-PROPERTY-INDEX acceptance 1: the index parses, and each row names an eligible card, its causes and existing tests [R1] [R2] [R3] [R4] [R5] [R6]', () => {
  assert.deepEqual(problems(rawIndex(), eligibleCards(), repoRead), []);
  for (const id of NAMED) assert.ok(Index.parse(rawIndex()).bugs.some((b) => b.card === id), `a row for ${id}`);
  assert.ok(repoRead('tests/surface/bug-properties.test.ts'), 'a test file of this repository');
  // A backslash is refused: on win32 path.join reads tests/x\..\..\src\config.ts as src/config.ts.
  for (const bad of ['tests/x\\..\\..\\src\\config.ts', path.join(root, 'tests/surface/bug-properties.test.ts'), '/tests/surface/bug-properties.test.ts',
    'tests/../tests/surface/bug-properties.test.ts', 'src/config.ts', 'tests/surface/public-surface.txt', 'tests/surface/no-such.test.ts']) assert.equal(repoRead(bad), undefined, bad);
});

test('T1-BUG-PROPERTY-INDEX acceptance 2: each of the twelve faults is refused and names its row [R6]', () => {
  const eligible = new Set(['T0-A', 'T0-B']);
  const SRC = ["test('it holds', () => {});", "// test('in a comment', () => {});", "const s = \"test('in a string', () => {})\";", "submit('not a call');"].join('\n');
  const read = (file: string) => (file === 'tests/a.test.ts' ? SRC : undefined);
  const ok = {
    classes: CLASS_IDS.map((id) => ({ id, name: `class ${id}` })),
    bugs: [
      { card: 'T0-A', causes: [{ class: 'C01', coverage: 'example', file: 'tests/a.test.ts', test: 'it holds' }] },
      { card: 'T0-B', causes: [{ class: 'C06', coverage: 'property', file: 'tests/a.test.ts', test: 'it holds', input: 'x' }, { class: 'N2', coverage: 'none', reason: 'r' }] },
    ],
    invariants: [] as unknown[],
  };
  assert.deepEqual(problems(ok, eligible, read), []);
  const faults: Array<[string, string, (v: typeof ok) => void]> = [
    ['duplicate card', 'T0-A', (v) => { v.bugs.push(copy(v.bugs[0]!)); }],
    ['unknown card', 'T0-C', (v) => { v.bugs[0]!.card = 'T0-C'; }],
    ['unknown class', 'T0-A', (v) => { v.bugs[0]!.causes[0]!.class = 'C19'; }],
    ['unknown coverage', 'T0-A', (v) => { v.bugs[0]!.causes[0]!.coverage = 'partial'; }],
    ['unknown key', 'T0-B', (v) => { Object.assign(v.bugs[1]!.causes[1]!, { file: 'tests/a.test.ts' }); }],
    ['empty cause list', 'T0-A', (v) => { v.bugs[0]!.causes = []; }],
    ['cause missing its test', 'T0-A', (v) => { delete (v.bugs[0]!.causes[0] as { test?: string }).test; }],
    ['property missing its input', 'T0-B', (v) => { delete (v.bugs[1]!.causes[0] as { input?: string }).input; }],
    ['none missing its reason', 'T0-B', (v) => { delete (v.bugs[1]!.causes[1] as { reason?: string }).reason; }],
    ['nonexistent test file', 'T0-A', (v) => { v.bugs[0]!.causes[0]!.file = 'tests/b.test.ts'; }],
    ['nonexistent test name', 'T0-A', (v) => { v.bugs[0]!.causes[0]!.test = 'it fails'; }],
    ['a name only in a comment or a string', 'T0-B', (v) => { v.bugs[1]!.causes[0]!.test = 'in a comment'; v.bugs[0]!.causes[0]!.test = 'in a string'; }],
  ];
  for (const [fault, row, apply] of faults) {
    const v = copy(ok);
    apply(v);
    const found = problems(v, eligible, read);
    assert.ok(found.some((p) => p.startsWith(`${row}: `)), `${fault}: ${JSON.stringify(found)}`);
  }
  const v = copy(ok);
  v.bugs[0]!.causes[0]!.test = 'in a string';
  assert.deepEqual(problems(v, eligible, read), ['T0-A: tests/a.test.ts has no it, test or describe named in a string']);
  // Guards beside the twelve: another call, an empty value, a row or top-level key, a row with no card, the class list.
  const extra: Array<[string, (v: typeof ok) => void, RegExp]> = [
    ['a call of another name', (w) => { w.bugs[0]!.causes[0]!.test = 'not a call'; }, /^T0-A: /],
    ['an empty reason', (w) => { (w.bugs[1]!.causes[1] as { reason: string }).reason = ''; }, /^T0-B: /],
    ['a row key', (w) => { Object.assign(w.bugs[0]!, { note: 'x' }); }, /^T0-A: /],
    ['a top-level key', (w) => { Object.assign(w, { note: 'x' }); }, /^: Unrecognized key/],
    ['a row with no card', (w) => { w.bugs.push({ causes: [] } as never); }, /^bugs\[2\]: /],
    ['the classes out of order', (w) => { w.classes.reverse(); }, /^classes: /],
  ];
  for (const [fault, apply, want] of extra) {
    const w = copy(ok);
    apply(w);
    const found = problems(w, eligible, read);
    assert.ok(found.some((p) => want.test(p)), `${fault}: ${JSON.stringify(found)}`);
  }
});

test('T1-BUG-PROPERTY-INDEX acceptance 3: an eligible card with no row passes and the diagnostic names it [R7]', (t) => {
  const index = Index.parse(rawIndex());
  const eligible = new Set([...eligibleCards(), 'T0-NEW-BUG']);
  assert.deepEqual(problems(index, eligible, repoRead), []);
  assert.deepEqual(gaps(index, eligible), ['T0-NEW-BUG']);
  const missing = gaps(index, eligibleCards());
  t.diagnostic(`merged cards with diagnosis: and no row: ${missing.length ? missing.join(' ') : 'none'}`);
});

test('T1-BUG-PROPERTY-INDEX acceptance 6: the invariants list is empty, and a row lacking any of its six fields is refused [R5]', () => {
  const index = Index.parse(rawIndex());
  assert.deepEqual(index.invariants, []);
  const row = { id: 'I1', statement: 's', reliesOn: ['src/core/arc.ts:140'], method: 'exhaustive', domain: 'd', test: 'tests/surface/bug-properties.test.ts' };
  assert.equal(Invariant.safeParse(row).success, true);
  assert.equal(Invariant.safeParse({ ...row, reliesOn: [] }).success, false, 'a row that relies on no file:line');
  assert.deepEqual(problems({ ...index, invariants: [row] }, eligibleCards(), repoRead), []);
  for (const key of Object.keys(row)) {
    const lacking: Record<string, unknown> = { ...row };
    delete lacking[key];
    assert.equal(Invariant.safeParse(lacking).success, false, `a row without ${key}`);
  }
  assert.deepEqual(problems({ ...index, invariants: [{ ...row, test: 'tests/none.test.ts' }] }, eligibleCards(), repoRead), ['I1: no test file tests/none.test.ts']);
});
