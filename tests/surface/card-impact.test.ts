/**
 * Card T0-CARDS-IMPACT-CORE: `cardImpact` lists, for each `allow_paths` item of a card, the test files that refer to it by a
 * relative `.ts` string, the other test files that hold its path as text and the other todo cards that list it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardImpact, type ImpactCard, type ImpactReaders, type PathKind } from '../../src/artifacts/card-impact.ts';
import { cardDrift, type DriftReader } from '../../src/artifacts/card-impact.ts';

const card = (id: string, allow_paths: string[], extra: Partial<ImpactCard> = {}): ImpactCard => ({ id, status: 'todo', allow_paths, ...extra });

/** In-memory readers: `files` maps a test file name to its text; a path not in `kinds` is a file. Every call is recorded. */
function readers(files: Record<string, string>, kinds: Record<string, PathKind> = {}, names = Object.keys(files)) {
  const calls: string[] = [];
  const r: ImpactReaders = {
    testFiles: () => (calls.push('list'), names),
    text: (f) => (calls.push(`text ${f}`), files[f] ?? ''),
    kind: (p) => (calls.push(`kind ${p}`), kinds[p] ?? 'file'),
  };
  return { r, calls };
}

function impact(paths: string[], files: Record<string, string> = {}, kinds: Record<string, PathKind> = {}, others: ImpactCard[] = []) {
  return cardImpact(card('T0-SELF', paths), others, readers(files, kinds).r);
}
const kinds = (paths: string[], k: Record<string, PathKind> = {}) => impact(paths, {}, k).map((e) => e.kind);
const refs = (path: string, files: Record<string, string>) => impact([path], files)[0]!.references;
const ments = (path: string, files: Record<string, string>) => impact([path], files)[0]!.mentions;

// Acceptance 1 [R1]
test('an item the reader reports as a file is a file entry', () => assert.deepEqual(kinds(['src/a.ts']), ['file']));
test('an item the reader reports as a directory is not expanded', () => assert.deepEqual(kinds(['src/lib'], { 'src/lib': 'directory' }), ['not-expanded']));
test('an item ending in a slash is not expanded', () => assert.deepEqual(kinds(['src/lib/']), ['not-expanded']));
test('the items ./ and .\\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing', () => {
  const { r, calls } = readers({ 'tests/a.test.ts': "import './a.ts';" });
  const out = cardImpact(card('T0-SELF', ['./', '.\\']), [], r);
  assert.deepEqual([out.map((e) => [e.kind, e.references, e.mentions]), calls.filter((c) => c !== 'list')], [[['not-expanded', [], []], ['not-expanded', [], []]], []]);
});
test('an item holding * is not expanded', () => assert.deepEqual(kinds(['src/*.ts']), ['not-expanded']));
test('an item holding ? is not expanded', () => assert.deepEqual(kinds(['src/a?.ts']), ['not-expanded']));
test('an item holding [ is not expanded', () => assert.deepEqual(kinds(['src/[ab].ts']), ['not-expanded']));
test('an absolute item is not expanded', () => assert.deepEqual(kinds(['/etc/a.ts', 'C:\\src\\a.ts']), ['not-expanded', 'not-expanded']));
test('an item with a .. segment is not expanded, a name that starts with .. is not such a segment', () => assert.deepEqual(kinds(['src/../a.ts', 'src/..a.ts']), ['not-expanded', 'file']));
test('an item the reader reports as absent is missing', () => assert.deepEqual(kinds(['src/new.ts'], { 'src/new.ts': 'missing' }), ['missing']));
test('backslashes read as slashes and one leading ./ is removed', () => {
  assert.deepEqual(impact(['.\\src\\a.ts', '././src/b.ts']).map((e) => e.path), ['src/a.ts', './src/b.ts']);
});

// Acceptance 2 [R2] [R5]
const P = 'src/a/b.ts';
test('a single-quoted relative .ts string that resolves to the path is a reference', () => {
  assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "import { a } from '../../src/a/b.ts';" }), ['tests/x/y.test.ts']);
});
test('the same string in double quotes or backticks is a reference', () => {
  assert.deepEqual(refs(P, { 'tests/x/d.test.ts': 'import "../../src/a/b.ts";', 'tests/x/t.test.ts': 'await import(`../../src/a/b.ts`);' }), ['tests/x/d.test.ts', 'tests/x/t.test.ts']);
});
test('a string holding ${ is not a reference', () => assert.deepEqual(refs('src/a/${x}.ts', { 'tests/x/y.test.ts': 'await import(`../../src/a/${x}.ts`);' }), []));
test('a string that resolves to another file is not a reference', () => assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "import '../../src/a/c.ts';" }), []));
test('a string that resolves above the repository root is not a reference', () => assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "import '../../../src/a/b.ts';" }), []));
test('a string in a comment is a reference', () => assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "// see '../../src/a/b.ts'" }), ['tests/x/y.test.ts']));
test('a file with two such strings is listed once', () => {
  assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "import '../../src/a/b.ts';\nimport './../../src/a/b.ts';" }), ['tests/x/y.test.ts']);
});
test('a string that starts with neither ./ nor ../ is not a reference', () => assert.deepEqual(refs(P, { 'tests/y.test.ts': "import 'x/../../src/a/b.ts';" }), []));
test('a string ending in .tsx is not a reference', () => assert.deepEqual(refs('src/a/b.tsx', { 'tests/x/y.test.ts': "import '../../src/a/b.tsx';" }), []));
test('a string that opens with a single quote and closes with a double quote is not a reference', () => {
  assert.deepEqual(refs(P, { 'tests/x/y.test.ts': 'import \'../../src/a/b.ts";' }), []);
});
test('a string that runs over two lines is not a reference', () => assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "import '../../src/a/\nb.ts';" }), []));
test('a quote left open on one line does not take in a reference on the next line', () => {
  assert.deepEqual(refs(P, { 'tests/x/y.test.ts': "const s = './x\nimport '../../src/a/b.ts';" }), ['tests/x/y.test.ts']);
});

// Acceptance 3 [R3]
test('a test file that holds the path in a string is a mention', () => {
  assert.deepEqual(ments('docs/OPERATIONS.md', { 'tests/a.test.ts': "readFileSync('docs/OPERATIONS.md', 'utf8');" }), ['tests/a.test.ts']);
});
test('a file that is a reference of a path is not also its mention', () => {
  const [e] = impact([P], { 'tests/x/y.test.ts': "import '../../src/a/b.ts'; // src/a/b.ts" });
  assert.deepEqual([e!.references, e!.mentions], [['tests/x/y.test.ts'], []]);
});
test('a file that builds the path from segments is not a mention', () => {
  assert.deepEqual(ments('docs/OPERATIONS.md', { 'tests/a.test.ts': "path.join(root, 'docs', 'OPERATIONS.md');" }), []);
});
test('a file under tests/ whose name does not end in .ts is neither a reference nor a mention', () => {
  const [e] = impact([P], { 'tests/x/y.json': '"../../src/a/b.ts" src/a/b.ts' });
  assert.deepEqual([e!.references, e!.mentions], [[], []]);
});

// Acceptance 4 [R4] [R5]
const cardsOf = (paths: string[], others: ImpactCard[], k: Record<string, PathKind> = {}) => impact(paths, {}, k, others).map((e) => e.cards);
test('another todo card with the same path is listed', () => assert.deepEqual(cardsOf(['src/a.ts'], [card('T0-OTHER', ['src/a.ts'])]), [['T0-OTHER']]));
test('a merged card is not listed', () => assert.deepEqual(cardsOf(['src/a.ts'], [card('T0-OTHER', ['src/a.ts'], { status: 'merged' })]), [[]]));
test('a card with superseded_by is not listed', () => {
  assert.deepEqual(cardsOf(['src/a.ts'], [card('T0-OTHER', ['src/a.ts'], { superseded_by: 'T0-NEXT' })]), [[]]);
});
test('the card itself is not listed', () => assert.deepEqual(cardsOf(['src/a.ts'], [card('T0-SELF', ['src/a.ts'])]), [[]]));
test('another card item .\\src\\a.ts matches src/a.ts', () => assert.deepEqual(cardsOf(['src/a.ts'], [card('T0-OTHER', ['.\\src\\a.ts'])]), [['T0-OTHER']]));
test('cards is filled for missing and not-expanded entries, whose references and mentions are empty', () => {
  const files = { 'tests/x/y.test.ts': "import '../../src/new.ts'; // src/lib/ src/new.ts" };
  const out = impact(['src/new.ts', 'src/lib/'], files, { 'src/new.ts': 'missing' }, [card('T0-OTHER', ['src/new.ts', 'src/lib/'])]);
  assert.deepEqual(out.map((e) => [e.kind, e.cards, e.references, e.mentions]), [['missing', ['T0-OTHER'], [], []], ['not-expanded', ['T0-OTHER'], [], []]]);
});

// Acceptance 5 [R1] [R5] [R6]
test('entries follow the card order and every list is sorted by code unit', () => {
  const files = { 'tests/x/z.test.ts': "import '../../src/b.ts';", 'tests/x/B.test.ts': "import '../../src/b.ts';", 'tests/x/a.test.ts': "import '../../src/b.ts';", 'tests/m.test.ts': 'src/b.ts', 'tests/C.test.ts': 'src/b.ts' };
  const others = [card('T0-ZED', ['src/b.ts']), card('T0-Bee', ['src/b.ts']), card('T0-AYE', ['src/b.ts'])];
  const out = impact(['src/b.ts', 'src/a.ts'], files, {}, others);
  assert.deepEqual(out.map((e) => [e.path, e.references, e.mentions, e.cards]), [
    ['src/b.ts', ['tests/x/B.test.ts', 'tests/x/a.test.ts', 'tests/x/z.test.ts'], ['tests/C.test.ts', 'tests/m.test.ts'], ['T0-AYE', 'T0-Bee', 'T0-ZED']],
    ['src/a.ts', [], [], []],
  ]);
});
test('a file the reader lists twice is listed once', () => {
  const files = { 'tests/x/r.test.ts': "import '../../src/a.ts';", 'tests/m.test.ts': 'src/a.ts' };
  const out = cardImpact(card('T0-SELF', ['src/a.ts']), [], readers(files, {}, ['tests/x/r.test.ts', 'tests/m.test.ts', 'tests/x/r.test.ts', 'tests/m.test.ts']).r);
  assert.deepEqual([out[0]!.references, out[0]!.mentions], [['tests/x/r.test.ts'], ['tests/m.test.ts']]);
});
const boom = new Error('reader failed');
test('a reader that throws for the file names makes the call throw that error', () => {
  const { r } = readers({});
  assert.throws(() => cardImpact(card('T0-SELF', ['src/a.ts']), [], { ...r, testFiles: () => { throw boom; } }), (e) => e === boom);
});
test('a reader that throws for the text of one file makes the call throw that error', () => {
  const { r } = readers({ 'tests/a.test.ts': '', 'tests/b.test.ts': '' });
  const text = (f: string) => { if (f === 'tests/b.test.ts') throw boom; return ''; };
  assert.throws(() => cardImpact(card('T0-SELF', ['src/a.ts']), [], { ...r, text }), (e) => e === boom);
});
test('a reader that throws for the kind of one path makes the call throw that error', () => {
  const { r } = readers({});
  const kind = (p: string): PathKind => { if (p === 'src/b.ts') throw boom; return 'file'; };
  assert.throws(() => cardImpact(card('T0-SELF', ['src/a.ts', 'src/b.ts']), [], { ...r, kind }), (e) => e === boom);
});
test('the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes', () => {
  const names = ['tests/a.test.ts', 'tests/b.test.ts', 'tests/a.test.ts', 'tests/c.json'];
  const { r, calls } = readers({ 'tests/a.test.ts': 'x', 'tests/b.test.ts': 'y', 'tests/c.json': 'z' }, { 'src/d': 'directory' }, names);
  cardImpact(card('T0-SELF', ['src/a.ts', '.\\src\\b.ts', 'src/d', '/abs.ts', 'src/../e.ts', 'src/f/', 'src/*.ts', 'src/?.ts', 'src/[g].ts', 'src/a.ts']), [], r);
  const count = (c: string) => calls.filter((x) => x === c).length;
  assert.deepEqual(
    [count('list'), count('text tests/a.test.ts'), count('text tests/b.test.ts'), count('text tests/c.json'), calls.filter((c) => c.startsWith('kind ')).sort()],
    [1, 1, 1, 0, ['kind src/a.ts', 'kind src/a.ts', 'kind src/b.ts', 'kind src/d']],
  );
});

// Card T0-CARD-DRIFT-CORE: cardDrift with a drift reader held in memory.
const [BASE, BASIS, CARD_FILE] = ['b'.repeat(40), 'a'.repeat(40), 'specs/tasks/T0-SELF.md'];
/** A drift reader: `basis` answers lastCommitOf and `changed` answers changedBetween; every call is recorded. */
function driftReader(basis: string | undefined, changed: string[] | undefined) {
  const calls: unknown[][] = [];
  const r: DriftReader = {
    lastCommitOf: (tip, file) => (calls.push(['last', tip, file]), basis),
    changedBetween: (from, to, files) => (calls.push(['between', from, to, [...files]]), changed),
  };
  return { r, calls };
}
const drift = (paths: string[], basis: string | undefined, changed: string[] | undefined, base: string | undefined) => cardDrift(CARD_FILE, paths, base, driftReader(basis, changed).r);
/** The reader calls of a compared run over `paths`. */
const driftCalls = (paths: string[]) => { const { r, calls } = driftReader(BASIS, []); cardDrift(CARD_FILE, paths, BASE, r); return calls; };

// Acceptance 3 [R3] [R4]
test('cardDrift given no base id is unknown for the reason base', () => assert.deepEqual(drift(['src/a.ts'], BASIS, [], undefined), { status: 'unknown', reason: 'base' }));
test('cardDrift is unknown for the reason card when the card file has no commit on the base', () => assert.deepEqual(drift(['src/a.ts'], undefined, [], BASE), { status: 'unknown', reason: 'card' }));
test('cardDrift is unknown for the reason compare when the comparison gives no answer', () => assert.deepEqual(drift(['src/a.ts'], BASIS, undefined, BASE), { status: 'unknown', reason: 'compare' }));
test('a compared answer lists each changed name once, sorted by code unit, without the card file', () =>
  assert.deepEqual(drift(['src/b.ts', 'src/a.ts', 'src/B.ts', CARD_FILE], BASIS, ['src/b.ts', CARD_FILE, 'src/a.ts', 'src/B.ts', 'src/b.ts'], BASE), {
    status: 'compared', base: BASE, basis: BASIS, changed: ['src/B.ts', 'src/a.ts', 'src/b.ts'], notCompared: [],
  }));
test('absolute, .. , trailing-slash and pattern items are not compared and none reaches the reader', () => {
  const items = ['/abs.ts', 'C:\\abs.ts', 'src/../e.ts', 'src/f/', './', '.\\', 'src/*.ts', 'src/?.ts', 'src/[g].ts'];
  const { r, calls } = driftReader(BASIS, []);
  const out = cardDrift(CARD_FILE, [...items, 'src/a.ts'], BASE, r);
  assert.deepEqual([out.status === 'compared' && out.notCompared, calls.filter((c) => c[0] === 'between')], [
    ['/abs.ts', 'C:/abs.ts', 'src/../e.ts', 'src/f/', '', '', 'src/*.ts', 'src/?.ts', 'src/[g].ts'],
    [['between', BASIS, BASE, ['src/a.ts']]],
  ]);
});
test('the item .\\src\\a.ts is compared as src/a.ts', () => assert.deepEqual(driftCalls(['.\\src\\a.ts'])[1], ['between', BASIS, BASE, ['src/a.ts']]));
test('a basis equal to the base gives a compared answer with no changed name', () =>
  assert.deepEqual(drift(['src/a.ts'], BASE, [], BASE), { status: 'compared', base: BASE, basis: BASE, changed: [], notCompared: [] }));
test('cardDrift asks for the last commit of the card file once, on the base id', () =>
  assert.deepEqual(driftCalls(['src/a.ts', 'src/b.ts']).filter((c) => c[0] === 'last'), [['last', BASE, CARD_FILE]]));
