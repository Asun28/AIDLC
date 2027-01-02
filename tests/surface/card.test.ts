import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { computeTier, loadCardRegistry, MAX_CODE_CARD_BUDGET, parseCardText, renderCard, validateRegistry, type CardFinding } from '../../src/artifacts/card.ts';
import { contractDigests } from '../../src/core/contract.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';
import { changelogSince010 } from '../infra/changelog.ts';

function templateCard(overrides: Partial<Record<string, string>> = {}, extraFm = ''): string {
  const fm: Record<string, string> = {
    id: 'T1-FOO',
    title: 'one-sentence deliverable',
    status: 'todo            # todo | in-progress | in-review | merged',
    branch: 'T1-FOO',
    worktree: 'C:\\wt\\T1-FOO   # = <WorktreeRoot>\\<id>',
    allow_paths: '            # the paths this card may change\n  # A new tool in dod_command means the manifest sits here too.\n  - src/foo.ts',
    dod_command: 'node --test tests/foo.test.ts   # only tools CI already has',
    dod_exit: '0',
    review_gate: 'codex {verdict:pass}   # optional',
    acceptance: '\n  - 1. foo returns bar for baz input. [dod arm 1]\n  - 2. foo rejects null input. [dod arm 2]',
    ...overrides,
  };
  const lines = ['---', '# id naming (machine-checked): T<stage>-<UPPER-KEBAB>'];
  for (const [k, v] of Object.entries(fm)) {
    if (v === '') continue;
    lines.push(v.startsWith('\n') || v.startsWith(' ') ? `${k}:${v}` : `${k}: ${v}`);
  }
  lines.push('# depends_on: []       # prerequisite card ids');
  if (extraFm) lines.push(extraFm);
  lines.push('---', '', `# ${fm['id']}`, '', '## Deliverable', 'The single deliverable.', '', '## Acceptance', '```powershell', 'node --test tests/foo.test.ts', '```', '- Expected exit code: 0', '');
  return lines.join('\n');
}

function blocks(findings: CardFinding[]): string[] {
  return findings.filter((f) => f.severity === 'block').map((f) => f.sentinel);
}

function sentinels(findings: CardFinding[]): string[] {
  return findings.map((f) => f.sentinel);
}

test('scaffold-style card with comment lines parses without blocking findings', () => {
  const r = parseCardText(templateCard(), 'D:/x/specs/tasks/T1-FOO.md');
  assert.ok(!('error' in r), JSON.stringify(r));
  assert.equal(r.card.id, 'T1-FOO');
  assert.equal(r.card.status, 'todo');
  assert.equal(r.card.dod_command, 'node --test tests/foo.test.ts');
  assert.deepEqual(r.card.allow_paths, ['src/foo.ts']);
  assert.equal(r.card.review_gate, 'codex {verdict:pass}');
  assert.equal(r.card.acceptance.length, 2);
  assert.equal(r.card.tdd, true);
  assert.deepEqual(blocks(r.findings), []);
  assert.ok(!sentinels(r.findings).includes('[CARD-FM-GARBAGE]'));
  assert.ok(r.body.includes('## Deliverable'));
});

test('no front matter is an error', () => {
  const r = parseCardText('# T1-FOO\nno front matter');
  assert.ok('error' in r);
  assert.equal(r.findings[0]?.sentinel, '[CARD-FM-MISSING]');
});

test('garbage front-matter line is blocking', () => {
  const r = parseCardText(templateCard({}, 'this line has no colon'), 'T1-FOO.md');
  assert.ok(!('error' in r));
  assert.ok(blocks(r.findings).includes('[CARD-FM-GARBAGE]'));
});

test('id must equal file name', () => {
  const r = parseCardText(templateCard(), 'D:/x/T1-BAR.md');
  assert.ok(!('error' in r));
  assert.ok(blocks(r.findings).includes('[CARD-ID-FILENAME]'));
});

test('branch and worktree drift are blocking', () => {
  const b = parseCardText(templateCard({ branch: 'T1-OTHER' }), 'T1-FOO.md');
  assert.ok(!('error' in b));
  assert.ok(blocks(b.findings).includes('[CARD-BRANCH-DRIFT]'));
  const w = parseCardText(templateCard({ worktree: 'C:\\wt\\OTHER' }), 'T1-FOO.md');
  assert.ok(!('error' in w));
  assert.ok(blocks(w.findings).includes('[CARD-WORKTREE-DRIFT]'));
});

test('dod_command traps: no-op, block scalar, nested pwsh variable', () => {
  const noop = parseCardText(templateCard({ dod_command: 'echo ok' }), 'T1-FOO.md');
  assert.ok(!('error' in noop));
  assert.ok(blocks(noop.findings).includes('[CARD-DOD-NOOP]'));
  const block = parseCardText(templateCard({ dod_command: '|' }), 'T1-FOO.md');
  assert.ok(!('error' in block));
  assert.ok(blocks(block.findings).includes('[CARD-DOD-BLOCK-SCALAR]'));
  const nested = parseCardText(templateCard({ dod_command: 'pwsh -Command "node run.js $Target"' }), 'T1-FOO.md');
  assert.ok(!('error' in nested));
  assert.ok(blocks(nested.findings).includes('[CARD-DOD-NESTED-VAR]'));
});

test('a block-list item of allow_paths or resources that is one quoted string is reported', () => {
  const found = (fm: Partial<Record<string, string>>, extra = '') => parseCardText(templateCard(fm, extra), 'T1-FOO.md').findings.filter((f) => f.sentinel === '[CARD-LIST-QUOTED]').map((f) => `${f.severity} ${f.message}`);
  const both = (item: string, fm = {}, extra = '') => found({ ...fm, allow_paths: `\n  - src/a.ts\n  - ${item}`, resources: `\n  - db\n  - ${item}` }, extra);
  const texts = (severity: string, item: string) => ['allow_paths', 'resources'].map((key) => `${severity} ${key}: the item ${item} is read with its quotes; write it unquoted`);
  for (const item of ['"src/foo.ts"', "'src/foo.ts'"]) {
    assert.deepEqual(both(item), texts('block', item), item);
    assert.deepEqual(both(`${item}   # a note`), texts('block', item), `${item} with a comment after it`);
  }
  assert.deepEqual(both('"src/foo.ts"', { status: 'merged' }), texts('warn', '"src/foo.ts"'), 'merged');
  assert.deepEqual(both('"src/foo.ts"', {}, 'superseded_by: T1-BAR'), texts('warn', '"src/foo.ts"'), 'superseded');
  for (const item of ['src/foo.ts', '"src/a b".ts', 'src/"a b"', "'src/a b'.ts", "src/'a b'", '"src/a" "src/b"', "'src/a' 'src/b'"]) assert.deepEqual(both(item), [], item);
  for (const list of ['["src/foo.ts"]', `['"src/foo.ts"']`]) assert.deepEqual(found({ allow_paths: list, resources: list }), [], `inline ${list}`);
});

test('cards validate prints, for a card that fails the schema, the message of each finding with the field it names', async () => {
  const repo = tmpDir('aidlc-card-schema-');
  const dirs = ['specs/tasks', 'specs/archive/tasks'].map((dir) => path.join(repo, dir)); // an archived card gives no error
  for (const dir of dirs) mkdirSync(dir, { recursive: true });
  // GIT_DIR names a folder that is no repository, so no git setting or parent repository decides what the command reads.
  const env = { ...process.env, GIT_DIR: repo, AIDLC_STATE_DIR: tmpDir('aidlc-card-schema-state-') };
  const status = 'status: Invalid option: expected one of "todo"|"in-progress"|"in-review"|"merged"';
  const rows: Array<[Record<string, string>, string, string]> = [
    [{ status: 'done' }, 'budget: 150 lines', `${status}; budget: Invalid input: expected number, received NaN [CARD-SCHEMA] [CARD-SCHEMA]`],
    [{ allow_paths: 'src/foo.ts' }, 'depends_on: [T1-foo]', 'allow_paths: Too small: expected array to have >=1 items; depends_on.0: card id must match ^T\\d+-[A-Z0-9]+(-[A-Z0-9]+)*$ [CARD-SCHEMA] [CARD-SCHEMA]'],
    [{ dod_command: '', allow_paths: '\n  - "src/foo.ts"' }, '', 'dod_command: Invalid input: expected string, received undefined; allow_paths: the item "src/foo.ts" is read with its quotes; write it unquoted [CARD-SCHEMA] [CARD-LIST-QUOTED]'],
    [{ status: 'done' }, 'tier: 7\nno colon here', `front-matter line without a colon: "no colon here"; tier "7" is not S, 1 or 0; ${status} [CARD-FM-GARBAGE] [CARD-TIER-BADVALUE] [CARD-SCHEMA]`],
    // A terminal acts on a raw control character, and JSON leaves U+009B raw; other text that is not ASCII stays as written.
    [{ dod_command: '', allow_paths: '\n  - "src/für\u001b[2J\u0007\u009b31m.ts"' }, 'tier: 7号\u001b[2J\u0007\u009b31m\nno colon é 中文 🚀 \u001b]52;c;QQ\u0007\u009b31m\u202e\u2028', 'front-matter line without a colon: "no colon é 中文 🚀 \\u001b]52;c;QQ\\u0007\\u009b31m\\u202e\\u2028"; tier "7号\\u001b[2J\\u0007\\u009b31m" is not S, 1 or 0; dod_command: Invalid input: expected string, received undefined; allow_paths: the item "src/für\\u001b[2J\\u0007\\u009b31m.ts" is read with its quotes; write it unquoted [CARD-FM-GARBAGE] [CARD-TIER-BADVALUE] [CARD-SCHEMA] [CARD-LIST-QUOTED]'],
  ];
  for (const [fields, extra, text] of rows) {
    for (const dir of dirs) writeFileSync(path.join(dir, 'T1-FOO.md'), templateCard(fields, extra));
    const error = `T1-FOO.md: card schema violation; ${text}`;
    const json = await runCliInProcess(['cards', 'validate'], { cwd: repo, env });
    assert.deepEqual([json.status, JSON.parse(json.stdout).errors], [1, [error]]);
    const plain = await runCliInProcess(['cards', 'validate', '--no-json'], { cwd: repo, env });
    assert.deepEqual([plain.status, plain.stdout], [1, `ERROR ${error}\ncheck-cards: FAIL\n`]);
  }
  assert.match(loadCardRegistry(dirs[0]!).errors[0]!.findings[0]!.message, /"no colon é 中文 🚀 \u001b\]52;c;QQ\u0007\u009b31m\u202e\u2028"$/); // the findings keep the text of the file
});

test('more than five allow_paths requires a sweep', () => {
  const six = '\n  - a/1\n  - a/2\n  - a/3\n  - a/4\n  - a/5\n  - a/6';
  const r = parseCardText(templateCard({ allow_paths: six }), 'T1-FOO.md');
  assert.ok(!('error' in r));
  assert.ok(blocks(r.findings).includes('[CARD-SWEEP]'));
  const ok = parseCardText(templateCard({ allow_paths: six, sweep: '"grep -r foo; found 3 faces"' }), 'T1-FOO.md');
  assert.ok(!('error' in ok));
  assert.ok(!blocks(ok.findings).includes('[CARD-SWEEP]'));
});

test('template token literal and missing acceptance with review_gate are blocking', () => {
  const tok = parseCardText(templateCard({ title: 'deliver {{PROJECT_NAME}}' }), 'T1-FOO.md');
  assert.ok(!('error' in tok));
  assert.ok(blocks(tok.findings).includes('[CARD-TOKEN-LITERAL]'));
  const acc = parseCardText(templateCard({ acceptance: '' }), 'T1-FOO.md');
  assert.ok(!('error' in acc));
  assert.ok(blocks(acc.findings).includes('[CARD-ACCEPTANCE]'));
});

test('dangling [R<n>] citation blocks; declared requirement passes', () => {
  const dangling = parseCardText(templateCard({ requirements: '\n  - R1. The system shall store the record.', acceptance: '\n  - 1. record is stored. [R2]' }), 'T1-FOO.md');
  assert.ok(!('error' in dangling));
  assert.ok(blocks(dangling.findings).includes('[CARD-REQ-DANGLING]'));
  const ok = parseCardText(templateCard({ requirements: '\n  - R1. The system shall store the record.', acceptance: '\n  - 1. record is stored. [R1]' }), 'T1-FOO.md');
  assert.ok(!('error' in ok));
  assert.ok(!blocks(ok.findings).includes('[CARD-REQ-DANGLING]'));
});

const STORE = 'R1. The system shall store the record.';
const LIST = 'R2. The system shall list the records.';
const duplicate = (id: string) => ({ sentinel: '[CARD-REQ-DUPLICATE]', severity: 'block', message: `requirement ${id} is declared more than once; give each requirement its own id` });
function withRequirements(requirements: string[], acceptance: string, overrides: Record<string, string> = {}, extraFm = '', options: { strict?: boolean } = {}) {
  const r = parseCardText(templateCard({ requirements: requirements.map((item) => `\n  - ${item}`).join(''), acceptance, ...overrides }, extraFm), 'T1-FOO.md', options);
  assert.ok(!('error' in r), JSON.stringify(r));
  return r;
}

test('T0-CARD-UNIQUE-REQ-IDS acceptance 1: each id declared more than once gives one blocking [CARD-REQ-DUPLICATE] naming it, in the order of first repeat, on any card [R1] [R2] [R3] [R4]', () => {
  const rows: Array<[string, string[], string, string[]]> = [
    ['contradictory', ['R2. The system shall store the record.', 'R2. The system shall delete the record.'], '[R2]', ['R2']],
    ['identical', [STORE, STORE], '[R1]', ['R1']],
    ['two ids', [STORE, LIST, LIST, STORE, STORE], '[R1]', ['R2', 'R1']],
  ];
  for (const [row, requirements, cite, ids] of rows) {
    const r = withRequirements(requirements, `\n  - 1. the record is stored. ${cite}`);
    assert.deepEqual(r.findings.filter((f) => f.severity === 'block'), ids.map(duplicate), row);
    assert.deepEqual(r.card.requirements, requirements, row);
  }
  const kinds: Array<[string, Record<string, string>, string, { strict?: boolean }]> = [['merged', { status: 'merged' }, '', {}], ['superseded', {}, 'superseded_by: T1-BAR', {}], ['advisory contract', {}, '', { strict: false }]];
  for (const [row, overrides, extraFm, options] of kinds) {
    const r = withRequirements([STORE, STORE], '\n  - 1. stored. [R1]', overrides, extraFm, options);
    assert.deepEqual(r.findings.filter((f) => f.sentinel === '[CARD-REQ-DUPLICATE]'), [duplicate('R1')], row);
  }
});

test('T0-CARD-UNIQUE-REQ-IDS acceptance 2: distinct ids, a shared citation, R1 beside R01 and no requirements give no [CARD-REQ-DUPLICATE] and no blocking finding [R5]', () => {
  const rows: Array<[string, string[], string]> = [
    ['distinct', [STORE, LIST], '\n  - 1. stored. [R1]\n  - 2. listed. [R2]'],
    ['shared citation', [STORE], '\n  - 1. stored. [R1]\n  - 2. stored once. [R1]'],
    ['leading zero', [STORE, 'R01. The system shall list the records.'], '\n  - 1. stored. [R1]\n  - 2. listed. [R01]'],
    ['absent', [], '\n  - 1. foo returns bar. [dod arm 1]'],
    ['empty item', [STORE, 'R1.', 'R1.   '], '\n  - 1. stored. [R1]'],
  ];
  for (const [row, requirements, acceptance] of rows) {
    const r = withRequirements(requirements, acceptance);
    assert.deepEqual([blocks(r.findings), sentinels(r.findings).includes('[CARD-REQ-DUPLICATE]')], [[], false], row);
  }
  assert.deepEqual(withRequirements([STORE, 'R1.', 'R1.   '], '\n  - 1. stored. [R1]').card.requirements, [STORE, 'R1.', 'R1.'], 'empty item');
});

const ISSUE_1381 = '\n  - 1. Returns an id. [R1]\n  - 1. Logs the outcome. [R2]';
const accDuplicate = (n: number, severity = 'block') => ({ sentinel: '[CARD-ACC-DUPLICATE]', severity, message: `acceptance number ${n} is given to more than one item; give each acceptance item its own number` });
const accFindings = (acceptance: string, overrides: Record<string, string> = {}, extraFm = '', options: { strict?: boolean } = {}) => withRequirements([STORE, LIST], acceptance, overrides, extraFm, options).findings.filter((f) => f.sentinel === '[CARD-ACC-DUPLICATE]');

test('T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 1: each acceptance number given to more than one item, read as the projection reads it, gives one finding, blocking on an active card and a warning on a merged or superseded one', () => {
  const rows: Array<[string, string, Record<string, string>, string, { strict?: boolean }, ReturnType<typeof accDuplicate>[]]> = [
    ['issue', ISSUE_1381, {}, '', {}, [accDuplicate(1)]],
    ['zero-padded', '\n  - 1. Returns an id. [R1]\n  - 01. Logs the outcome. [R2]', {}, '', {}, [accDuplicate(1)]],
    ['threefold', '\n  - 2. a. [R1]\n  - 1. b. [R2]\n  - 02. c. [R1]\n  - 1. d. [R2]\n  - 002. e. [R1]', {}, '', {}, [accDuplicate(2), accDuplicate(1)]],
    ['repeat order', '\n  - 2. a. [R1]\n  - 1. b. [R2]\n  - 1. c. [R1]\n  - 2. d. [R2]', {}, '', {}, [accDuplicate(1), accDuplicate(2)]],
    ['merged', ISSUE_1381, { status: 'merged' }, '', {}, [accDuplicate(1, 'warn')]],
    ['superseded', ISSUE_1381, {}, 'superseded_by: T1-BAR', {}, [accDuplicate(1, 'warn')]],
    ['advisory contract', ISSUE_1381, {}, '', { strict: false }, [accDuplicate(1)]],
  ];
  for (const [row, acceptance, overrides, extraFm, options, expected] of rows) assert.deepEqual(accFindings(acceptance, overrides, extraFm, options), expected, row);
});

test('T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 2: distinct, gapped and unnumbered items give no [CARD-ACC-DUPLICATE] and no blocking finding', () => {
  const rows: Array<[string, string]> = [
    ['distinct', '\n  - 1. a. [R1]\n  - 2. b. [R2]'],
    ['gapped', '\n  - 1. a. [R1]\n  - 10. b. [R2]'],
    ['unnumbered', '\n  - a. 1. [R1]\n  - a. 1. [R2]\n  - . f. [R1]\n  - . g. [R2]\n  - 1) b. [R1]\n  - 1) c. [R2]\n  - 1 d. [R1]\n  - 1. e. [R2]'],
  ];
  for (const [row, acceptance] of rows) {
    const r = withRequirements([STORE, LIST], acceptance);
    assert.deepEqual([blocks(r.findings), sentinels(r.findings).includes('[CARD-ACC-DUPLICATE]')], [[], false], row);
  }
});

test('tier value outside S/1/0 is refused', () => {
  const r = parseCardText(templateCard({ tier: '2' }), 'T1-FOO.md');
  assert.ok(!('error' in r));
  assert.ok(blocks(r.findings).includes('[CARD-TIER-BADVALUE]'));
  assert.equal(r.card.tier, undefined);
});

test('placeholder and instruction-shaped acceptance are warnings', () => {
  const ph = parseCardText(templateCard({ allow_paths: '\n  - path/to/thing' }), 'T1-FOO.md');
  assert.ok(!('error' in ph));
  const w = ph.findings.find((f) => f.sentinel === '[CARD-PLACEHOLDER]');
  assert.equal(w?.severity, 'warn');
  const verb = parseCardText(templateCard({ acceptance: '\n  - 1. Verify the thing works. [dod arm 1]' }), 'T1-FOO.md');
  assert.ok(!('error' in verb));
  assert.equal(verb.findings.find((f) => f.sentinel === '[CARD-ACC-VERB]')?.severity, 'warn');
});

test('acceptance paths and named test proofs are facts while opening verbs warn', () => {
  const facts = ['test/foo.test.ts :: accepts input', 'test/foo.test.ts passes', 'test\\foo.test.ts passes', 'test-utils/foo.test.ts passes', 'test.ts :: accepts input', 'tests/foo.test.ts :: accepts input', 'spec/foo.test.ts :: accepts input', 'test.ts :: [rejects empty input] [R1]', 'test.ts :: [Rejects empty input]', 'test.ts :: [dod arm one]', 'test.ts :: [r1] [R1]', 'test.ts :: [dod arms ,] [R1]'];
  const verbs = ['test that X', 'Verify that X', 'confirm X', 'check X', 'ensure X', 'test that X :: accepts input', 'test:: accepts input', 'test.ts ::accepts input', 'test.ts :: [R1]', 'test.ts :: [R2] [dod arms 1, 2]'];
  for (const item of [...facts, ...verbs]) {
    const r = parseCardText(templateCard({ acceptance: `\n  - 1. ${item} [dod arm 1]` }), 'T1-FOO.md');
    assert.ok(!('error' in r), item);
    assert.equal(r.findings.find((f) => f.sentinel === '[CARD-ACC-VERB]')?.severity, facts.includes(item) ? undefined : 'warn', `1. ${item} [dod arm 1]`);
  }
  const blank = parseCardText(templateCard({ acceptance: '\n  - 1. test.ts ::' }), 'T1-FOO.md');
  assert.equal('error' in blank ? 'error' : blank.findings.find((f) => f.sentinel === '[CARD-ACC-VERB]')?.severity, 'warn');
});

test('every arm-list form is a citation, so a citation-only proof warns and a named proof does not', () => {
  const verbWarning = (item: string) => {
    const r = parseCardText(templateCard({ acceptance: `\n  - 1. ${item}` }), 'T1-FOO.md');
    return 'error' in r ? 'error' : r.findings.find((f) => f.sentinel === '[CARD-ACC-VERB]')?.severity;
  };
  for (const list of ['dod arm 2', 'dod arms 1, 2', 'dod arms 1, 2, 3', 'dod arms 1, 2, 3, 4', 'dod arms 1, 2, 3, 4, 5', 'dod arms 3-7', 'dod arms 2 to 8', 'dod arms 1, 5 and 6', 'dod arms 1, 3-12', 'dod arm 1 or 3', 'dod arms 1, 2, and 3', 'dod arms 1, 2, or 3']) {
    assert.equal(verbWarning(`test.ts :: [R1] [${list}]`), 'warn', `citation only: [${list}]`);
    assert.equal(verbWarning(`test.ts :: rejects input [R1] [${list}]`), undefined, `named: [${list}]`);
  }
  for (const name of ['dod arms 3-', 'dod arms -7', 'dod arms 1,5', 'dod arms 1,  5', 'dod arms 1, to 2', 'dod arms 1 plus 3', 'dod arms 1 to', 'dod arm 1 or', 'R1, R2', 'DoD arm 1']) assert.equal(verbWarning(`test.ts :: [${name}] [R1]`), undefined, `name: [${name}]`);
});

test('schema violation (bad status) is an error with CARD-SCHEMA findings', () => {
  const r = parseCardText(templateCard({ status: 'done' }), 'T1-FOO.md');
  assert.ok('error' in r);
  assert.ok(r.findings.some((f) => f.sentinel === '[CARD-SCHEMA]' && f.message.startsWith('status')));
});

// BUG: inline flow lists (`depends_on: [T1-A]`) parse to [] because blockList returns an empty
// array (not undefined) when the key exists, so `?? parseInlineList(...)` never runs. The scaffold
// template itself documents the inline form (`depends_on: []`, `parallelizable_with: []`).
test('inline depends_on list is parsed', () => {
  const r = parseCardText(templateCard({ depends_on: '[T1-A, T1-B]' }), 'T1-FOO.md');
  assert.ok(!('error' in r));
  assert.deepEqual(r.card.depends_on, ['T1-A', 'T1-B']);
});

test('computeTier: S wins, all Tier-0 => 0, else 1, empty TierS list => S, frozen fragment => S', () => {
  const tierPaths = { tierS: ['scripts/task.ps1', '.github/workflows/'], tier0: ['docs/', '*.md'], frozen: ['android/core/src/main/sqldelight/'] };
  assert.equal(computeTier(['scripts/task.ps1'], tierPaths), 'S');
  assert.equal(computeTier(['scripts/'], tierPaths), 'S'); // containment in both directions
  assert.equal(computeTier(['docs/x.md', 'README.md'], tierPaths), '0');
  assert.equal(computeTier(['src/a.ts'], tierPaths), '1');
  assert.equal(computeTier(['src/a.ts', 'docs/x.md'], tierPaths), '1');
  assert.equal(computeTier(['android/core/src/main/sqldelight/Foo.sq'], tierPaths), 'S');
  assert.equal(computeTier(['src/a.ts'], {}), 'S');
});

test('registry: dangling depends_on, parallel overlap, computed tier and declared-lower', () => {
  const dir = tmpDir('aidlc-cards-');
  const tasks = path.join(dir, 'tasks');
  const archive = path.join(dir, 'archive');
  mkdirSync(tasks);
  mkdirSync(archive);
  writeFileSync(path.join(tasks, '_TEMPLATE.md'), templateCard({ id: 'T?-EXAMPLE' }), 'utf8');
  writeFileSync(path.join(tasks, 'T1-A.md'), templateCard({ id: 'T1-A', branch: 'T1-A', worktree: 'C:\\wt\\T1-A', allow_paths: '\n  - src/a/', parallelizable_with: '\n  - T1-B' }), 'utf8');
  writeFileSync(path.join(tasks, 'T1-B.md'), templateCard({ id: 'T1-B', branch: 'T1-B', worktree: 'C:\\wt\\T1-B', allow_paths: '\n  - src/a/inner.ts', depends_on: '\n  - T1-MISSING' }), 'utf8');
  writeFileSync(path.join(tasks, 'T1-C.md'), templateCard({ id: 'T1-C', branch: 'T1-C', worktree: 'C:\\wt\\T1-C', allow_paths: '\n  - scripts/task.ps1', tier: '0' }), 'utf8');
  writeFileSync(path.join(tasks, 'T1-D.md'), templateCard({ id: 'T1-D', branch: 'T1-D', worktree: 'C:\\wt\\T1-D', allow_paths: '\n  - docs/notes.md' }), 'utf8');
  writeFileSync(path.join(archive, 'T0-OLD.md'), templateCard({ id: 'T0-OLD', branch: 'T0-OLD', worktree: 'C:\\wt\\T0-OLD', status: 'merged', depends_on: '\n  - T0-GONE' }), 'utf8');

  const reg = loadCardRegistry(tasks, archive);
  assert.equal(reg.errors.length, 0, JSON.stringify(reg.errors));
  assert.deepEqual(reg.cards.map((c) => c.card.id).sort(), ['T0-OLD', 'T1-A', 'T1-B', 'T1-C', 'T1-D']);
  const findings = validateRegistry(reg, { tierS: ['scripts/task.ps1'], tier0: ['docs/', '*.md'] });

  const b = findings.get('T1-B')!;
  assert.ok(b.some((f) => f.sentinel === '[CARD-REF-DANGLING]' && f.severity === 'block' && f.message.includes('T1-MISSING')));
  const a = findings.get('T1-A')!;
  assert.ok(a.some((f) => f.sentinel === '[CARD-PARALLEL-OVERLAP]' && f.severity === 'block'));
  const c = findings.get('T1-C')!;
  assert.ok(c.some((f) => f.sentinel === '[CARD-TIER-LOWER]' && f.severity === 'block'));
  const d = findings.get('T1-D')!;
  assert.ok(d.some((f) => f.sentinel === '[CARD-TIER]' && f.message.includes('tier=0')));
  assert.ok(a.some((f) => f.sentinel === '[CARD-TIER]' && f.message.includes('tier=1')));
  // archived cards keep history: no dangling-ref check, no findings
  assert.deepEqual(findings.get('T0-OLD'), []);
});

test('registry: a card id carried by two files is a block on the active card, and no card overwrites the findings of another', () => {
  const dir = tmpDir('aidlc-cards-');
  const tasks = path.join(dir, 'tasks');
  const archive = path.join(dir, 'archive');
  mkdirSync(tasks);
  mkdirSync(archive);
  writeFileSync(path.join(tasks, 'T1-B.md'), templateCard({ id: 'T1-B', branch: 'T1-B', worktree: 'C:\\wt\\T1-B', allow_paths: '\n  - src/b/', depends_on: '\n  - T1-MISSING' }), 'utf8');
  writeFileSync(path.join(tasks, 'T1-OK.md'), templateCard({ id: 'T1-OK', branch: 'T1-OK', worktree: 'C:\\wt\\T1-OK', allow_paths: '\n  - src/ok/' }), 'utf8');
  // An archived copy of the active card loads last: it must not replace the active card's blocks with its empty list.
  writeFileSync(path.join(archive, 'T1-B.md'), templateCard({ id: 'T1-B', branch: 'T1-B', worktree: 'C:\\wt\\T1-B', status: 'merged' }), 'utf8');
  const findings = validateRegistry(loadCardRegistry(tasks, archive));
  const b = findings.get('T1-B')!;
  assert.ok(b.some((f) => f.sentinel === '[CARD-REF-DANGLING]' && f.severity === 'block'), JSON.stringify(b));
  const duplicate = b.filter((f) => f.sentinel === '[CARD-ID-DUPLICATE]');
  assert.equal(duplicate.length, 1, JSON.stringify(b));
  assert.equal(duplicate[0]!.severity, 'block');
  assert.ok(duplicate[0]!.message.includes(path.join(archive, 'T1-B.md')), duplicate[0]!.message);
  assert.ok(!findings.get('T1-OK')!.some((f) => f.severity === 'block'), 'a card with its own id is untouched');
});

test('renderCard output re-parses with zero blocking findings; T0-CARD-SINGLE-DOD acceptance 1: the DoD is stated once, and a legacy body changes no finding or digest', () => {
  const [cmd, assertion] = ['node --test --test-name-pattern=q7dod tests/new.test.ts', 'q7assert holds'];
  const text = renderCard({
    id: 'T2-NEW',
    title: 'New thing works end to end',
    allowPaths: ['src/new.ts', 'tests/new.test.ts'],
    dodCommand: cmd,
    acceptance: ['1. new returns the expected value. [dod arm 1]', '2. rejects bad input. [R1]'],
    requirements: ['R1. The system shall reject malformed input.'],
    dependsOn: ['T1-FOO'],
    planRef: 'docs/plans/PLAN.md#new',
    budget: 120,
    nonGoals: ['no UI'],
    tdd: false,
    freeze: true,
    resources: ['port:8080'],
    deliverable: 'The new module.',
    dodAssert: assertion,
  });
  const r = parseCardText(text, 'D:/x/T2-NEW.md');
  assert.ok(!('error' in r), JSON.stringify(r));
  assert.deepEqual(blocks(r.findings), [], JSON.stringify(r.findings));
  assert.equal(r.card.id, 'T2-NEW');
  assert.equal(r.card.branch, 'T2-NEW');
  assert.equal(r.card.budget, 120);
  assert.equal(r.card.tdd, false);
  assert.equal(r.card.freeze, true);
  assert.deepEqual(r.card.depends_on, ['T1-FOO']);
  assert.deepEqual(r.card.resources, ['port:8080']);
  assert.deepEqual([text.split(cmd).length - 1, text.split(assertion).length - 1, r.card.dod_command, r.card.dod_exit, r.card.dod_assert, r.body], [1, 1, cmd, 0, assertion, '\n# T2-NEW\n\n## Deliverable\nThe new module.\n']);
  const legacy = parseCardText(`${text}\n## Acceptance (DoD = command + exit code + assertion; paired with the closed \`acceptance:\` list)\n\`\`\`powershell\n${cmd}\n\`\`\`\n- Expected exit code: 0\n- Assertion: ${assertion}\n`, 'D:/x/T2-NEW.md');
  assert.ok(!('error' in legacy), JSON.stringify(legacy));
  assert.deepEqual([legacy.findings, contractDigests(legacy.card)], [r.findings, contractDigests(r.card)]);
  assert.throws(() => renderCard({ id: 'bad-id', title: 't', allowPaths: ['x'], dodCommand: 'node x', acceptance: [], deliverable: 'd' }));
});

test('T0-CARD-SINGLE-DOD acceptance 2: both card templates state the DoD in front matter only, and the body ends after the Deliverable', () => {
  for (const rel of ['specs/tasks/_TEMPLATE.md', 'templates/cards/_TEMPLATE.md']) {
    const r = parseCardText(readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/T\?-EXAMPLE/g, 'T0-EXAMPLE'), 'T0-EXAMPLE.md');
    assert.ok(!('error' in r), rel);
    assert.deepEqual([r.card.dod_exit, r.body], [0, "\n# T0-EXAMPLE\n\n## Deliverable\n(The single deliverable, matching this card's section of the plan.)\n"], rel);
  }
});

describe('[CARD-FM-COMMENT-CUT] (T0-FM-COMMENT-CUT, issue 97)', () => {
  const H = '#';
  /** The three known cases of the issue, as they were written. */
  const KNOWN: Array<[string, string, string]> = [
    ['T1-PARSE-GUARD acceptance 7', `7. Each of the six items of issue ${H}45 has a test with the decided outcome (a timeout with quota text on stderr stays \`timeout\`), and the ${H}41 cases (capitalised abbreviations, the numbered-list branch, capitalised With and Subagent, opening quotes) have prose-lint tests (tests/core/parse-guard.test.ts, tests/surface/prose.test.ts). [R4] [dod arm 1]`, '7. Each of the six items of issue'],
    ['T1-STORE-CAS-2 acceptance 14', `14. Issue ${H}87 item 1: a lock file that cannot be read at the ownership check or the release leaves the change's return value or its thrown error as the result of \`updateJson\` (tests/infra/update-json.test.ts). [R8] [dod arm 1]`, '14. Issue'],
    ['T1-STORE-CAS-2 acceptance 15', `15. Issue ${H}87 item 2: an exclusive create that fails with EPERM while the lock path does not exist propagates the error instead of waiting for \`LOCKED\` (tests/infra/update-json.test.ts). [R9] [dod arm 1]`, '15. Issue'],
  ];
  const cuts = (r: ReturnType<typeof parseCardText>) => ('error' in r ? r.findings : r.findings).filter((f) => f.sentinel === '[CARD-FM-COMMENT-CUT]');
  const message = (key: string, raw: string, kept: string) => {
    const at = raw.length - raw.slice(kept.length).trimStart().length;
    return `${key}: the comment "${raw.slice(at)}" cuts "${raw}" to "${kept}"; write the number without the hash sign, or quote the value`;
  };
  const withItem = (item: string, overrides: Partial<Record<string, string>> = {}, extra = '') => parseCardText(templateCard({ acceptance: `\n  - 1. foo returns bar for baz input. [dod arm 1]\n  - ${item}`, ...overrides }, extra), 'D:/x/specs/tasks/T1-FOO.md');

  test('the three known cases give one finding each, naming the item with its raw and kept text; quoted, they keep the hash and give none [R1] [R2]', () => {
    for (const [label, item, kept] of KNOWN) {
      const r = withItem(item);
      assert.ok(!('error' in r), label);
      assert.deepEqual(cuts(r).map((f) => ({ severity: f.severity, message: f.message })), [{ severity: 'block', message: message('acceptance item 2', item, kept) }], label);
      assert.equal(r.card.acceptance[1], kept, `${label}: the reader keeps what YAML keeps`);
      const quoted = withItem(`"${item.replace(/"/g, '\\"')}"`);
      assert.ok(!('error' in quoted), label);
      assert.deepEqual(cuts(quoted), [], `${label}, quoted: no finding`);
      assert.ok(quoted.card.acceptance[1]!.includes(`${H}87`) || quoted.card.acceptance[1]!.includes(`${H}45`), `${label}, quoted: the hash is kept`);
    }
  });

  test('blocking on a todo, in-progress or in-review card; a warning on a merged or superseded card [R2]', () => {
    const [, item] = KNOWN[1]!;
    for (const status of ['todo', 'in-progress', 'in-review']) assert.deepEqual(cuts(withItem(item, { status })).map((f) => f.severity), ['block'], status);
    assert.deepEqual(cuts(withItem(item, { status: 'merged' })).map((f) => f.severity), ['warn'], 'merged');
    assert.deepEqual(cuts(withItem(item, {}, 'superseded_by: T1-BAR')).map((f) => f.severity), ['warn'], 'superseded');
  });

  test('a title, a nested diagnosis key and an inline flow list are reported under their key; a hash-space comment gives no finding [R2]', () => {
    const title = parseCardText(templateCard({ title: `fix the cut (issue ${H}97)` }), 'D:/x/specs/tasks/T1-FOO.md');
    assert.deepEqual(cuts(title).map((f) => f.message), [message('title', `fix the cut (issue ${H}97)`, 'fix the cut (issue')]);
    const crlf = parseCardText(templateCard({ title: `fix the cut (issue ${H}97)` }, `notes: |\n  - issue ${H}45\n  inner:see ${H}50\n"quoted key": see ${H}103`).replace(/\n/g, '\r\n'), 'D:/x/specs/tasks/T1-FOO.md');
    assert.deepEqual(cuts(crlf).map((f) => f.message), [message('title', `fix the cut (issue ${H}97)`, 'fix the cut (issue'), message('"quoted key"', `see ${H}103`, 'see')], 'a CRLF card: the offsets of the lexer tokens hold');
    const nested = parseCardText(templateCard({}, `diagnosis:\n  root_cause: "the reader cuts at a hash"\n  same_class: see issue ${H}97 and ${H}45`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.deepEqual(cuts(nested).map((f) => f.message), [message('diagnosis.same_class', `see issue ${H}97 and ${H}45`, 'see issue')]);
    const inline = parseCardText(templateCard({}, `non_goals: [the plain item ${H}5, "the quoted item ${H}6"]`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.deepEqual(cuts(inline).map((f) => f.message), [message('non_goals', `[the plain item ${H}5, "the quoted item ${H}6"]`, '[the plain item')]);
    const quotedInline = parseCardText(templateCard({}, `non_goals: ["the quoted item ${H}6", 'another ${H}7']`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.deepEqual(cuts(quotedInline), []);
    assert.ok(!('error' in quotedInline) && quotedInline.card.non_goals?.[0] === `the quoted item ${H}6`, 'a quoted flow-list item keeps its hash');
    assert.deepEqual(cuts(parseCardText(templateCard(), 'D:/x/specs/tasks/T1-FOO.md')), [], 'the scaffold template card annotates its keys with hash-space comments');
  });

  test('a key written without a space after its colon is reported, top-level and nested, as the readers read and cut it [R2]', () => {
    const r = parseCardText(templateCard({}, `sweep:see issue ${H}12\nhygiene :see issue ${H}13\ndiagnosis:\n  root_cause: "the reader cuts at a hash"\n  same_class:see issue ${H}97`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.ok(!('error' in r));
    assert.equal(r.card.sweep, 'see issue', 'the reader reads the top-level key and cuts it');
    assert.equal(r.card.hygiene, 'see issue', 'the reader reads a key with a space before its colon and none after it');
    assert.equal(r.card.diagnosis?.same_class, 'see issue', 'the reader reads the nested key and cuts it');
    assert.deepEqual(cuts(r).map((f) => f.message), [message('sweep', `see issue ${H}12`, 'see issue'), message('hygiene', `see issue ${H}13`, 'see issue'), message('diagnosis.same_class', `see issue ${H}97`, 'see issue')]);
  });

  test('the body of a literal or a folded block scalar is text under a plain key, a quoted key, a key with an anchor or a tag, a nested key, a list item and a key inside a list item, and the lines after it are read again [R2]', () => {
    for (const header of ['|', '>-', '|2+', `| ${H} a note`]) {
      const fm = `notes: ${header}\n  - issue ${H}45\n\n  - more ${H}46 text\n  inner:see ${H}50\n"quoted": ${header}\n  - see ${H}47\nanchored: &memo ${header}\n  - see ${H}48\ntagged: !!str ${header}\n  - see ${H}49\ndiagnosis:\n  root_cause: "x"\n  same_class: ${header}\n    see ${H}97\nnon_goals:\n  - ${header}\n    - see ${H}98\n  - plain ${H}99\n  - note: ${header}\n      - see ${H}100\n    other: x ${H}101\n  - "issue${H}97": ${header}\n      - see ${H}102\nsweep: see ${H}12`;
      const r = parseCardText(templateCard({}, fm), 'D:/x/specs/tasks/T1-FOO.md');
      assert.deepEqual(cuts(r).map((f) => f.message), [message('non_goals item 2', `plain ${H}99`, 'plain'), message('non_goals.other', `x ${H}101`, 'x'), message('sweep', `see ${H}12`, 'see')], header);
    }
  });

  test('a key written without a space after its colon is read from its value as the reader reads it: a quoted value is kept, and the second of two such lines is reported (T0-FM-COMMENT-CUT-2) [R1] [R2]', () => {
    const quoted = parseCardText(templateCard({ title: '' }, `title:"issue ${H}97"\nforbid:["a ${H}1", b]\ndiagnosis:\n  root_cause:"see ${H}98"`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.ok(!('error' in quoted));
    assert.equal(quoted.card.title, `"issue ${H}97"`);
    assert.deepEqual(quoted.card.forbid, [`a ${H}1`, 'b']);
    assert.equal(quoted.card.diagnosis?.root_cause, `"see ${H}98"`);
    assert.deepEqual(cuts(quoted), [], 'a quoted value the reader keeps whole gives no finding');
    const spanning = parseCardText(templateCard({}, `sweep:see it\nhygiene:see ${H}2\ndiagnosis:\n  root_cause:ok\n  same_class:see issue ${H}97`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.ok(!('error' in spanning));
    assert.equal(spanning.card.hygiene, 'see');
    assert.equal(spanning.card.diagnosis?.same_class, 'see issue');
    assert.deepEqual(cuts(spanning).map((f) => f.message), [message('hygiene', `see ${H}2`, 'see'), message('diagnosis.same_class', `see issue ${H}97`, 'see issue')], 'the lexer reads each pair of lines as one plain scalar; the readers read two keys');
  });

  test('a key right after an empty literal or folded block scalar is reported, quoted or plain, top-level or nested (T0-FM-COMMENT-CUT-2, R3 decision 2 ruling) [R2]', () => {
    for (const header of ['|', '>-']) {
      const r = parseCardText(templateCard({}, `notes: ${header}\n"quoted key": see ${H}12\nmemo: ${header}\nsweep: see ${H}14\ndiagnosis:\n  root_cause: x\n  same_class: ${header}\n  "quoted nested": see ${H}13`), 'D:/x/specs/tasks/T1-FOO.md');
      assert.deepEqual(cuts(r).map((f) => f.message), [message('"quoted key"', `see ${H}12`, 'see'), message('sweep', `see ${H}14`, 'see'), message('diagnosis."quoted nested"', `see ${H}13`, 'see')], header);
    }
  });

  test('a comment after a block-scalar header is reported under its key or list item, and the body stays text (T0-FM-COMMENT-CUT-2) [R2]', () => {
    const r = parseCardText(templateCard({}, `sweep: | ${H}97\n  text ${H}98\nnon_goals:\n  - >- ${H}3\n    see ${H}4`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.deepEqual(cuts(r).map((f) => f.message), [message('sweep', `| ${H}97`, '|'), message('non_goals item 1', `>- ${H}3`, '>-')]);
  });

  test('a quoted key is a key line, and an inline list reads a colon inside a plain item as YAML does (T0-FM-COMMENT-CUT-2) [R1] [R2]', () => {
    // An inline list left open ends at the next key, where the lexer adds a marker of no length: the offsets after it hold.
    const r = parseCardText(templateCard({}, `forbid: [a, b\n"quoted key": see ${H}103\n'single key': see ${H}104\nhygiene: ${H}45 first\nnon_goals: [a:"b, c", d]\ndiagnosis:\n  root_cause: x\n  "quoted nested": see ${H}105`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.ok(!('error' in r));
    assert.deepEqual(r.card.non_goals, ['a:"b', 'c"', 'd']);
    assert.equal(r.card.hygiene, `${H}45 first`, 'a hash at the value start is text, as before');
    assert.deepEqual(cuts(r).map((f) => f.message), [message('"quoted key"', `see ${H}103`, 'see'), message("'single key'", `see ${H}104`, 'see'), message('diagnosis."quoted nested"', `see ${H}105`, 'see')]);
  });

  test('a quoted inline item holding a comma is read whole with its hash and gives no finding [R1] [R2]', () => {
    const r = parseCardText(templateCard({}, `non_goals: ["see issue, ${H}45", 'a, b ${H}46', plain]`), 'D:/x/specs/tasks/T1-FOO.md');
    assert.ok(!('error' in r));
    assert.deepEqual(r.card.non_goals, [`see issue, ${H}45`, `a, b ${H}46`, 'plain']);
    assert.deepEqual(cuts(r), []);
  });

  test('a hash after a non-breaking space is text: the title is read whole and gives no finding [R1] [R2]', () => {
    const r = parseCardText(templateCard({ title: `fix the cut\u00a0${H}97` }), 'D:/x/specs/tasks/T1-FOO.md');
    assert.ok(!('error' in r));
    assert.equal(r.card.title, `fix the cut\u00a0${H}97`);
    assert.deepEqual(cuts(r), []);
  });

  // MyInspection T0-SELFTEST-GIT-DEADLINE (issue 1450): the dod_command a comment cut (cfb3d42a^), quoted (cfb3d42a) and with [char]35 (2bd93f04).
  const SEL = 'pwsh -NoProfile -Command "if (-not (Select-String -LiteralPath scripts/selftest.ps1 -SimpleMatch -Quiet -Pattern ';
  const TAIL = ` { Write-Host '[DOD-FAIL] the git hang of T37-CIGATE/DEADLINE does not outlast a 90 s deadline'; exit 1 }; if (-not (Select-String -LiteralPath scripts/selftest.ps1 -SimpleMatch -Quiet -Pattern 'T37-CIGATE/DEADLINE OK (')) { Write-Host '[DOD-FAIL] the T37-CIGATE/DEADLINE OK line prints no git times'; exit 1 }; exit 0" && pwsh -NoProfile -File scripts/selftest.ps1 -Only 1,7 && echo [DOD-PASS]`;
  const CUT = `${SEL}'Start-Sleep -Seconds 180   ${H} outlasts the 90 s shared deadline'))${TAIL}`;
  const found = (r: ReturnType<typeof parseCardText>) => ('error' in r ? r.findings : r.findings).filter((f) => f.sentinel === '[CARD-FM-COMMENT-CUT]' || f.sentinel === '[CARD-DOD-QUOTED]').map((f) => [f.sentinel, f.severity, f.message]);
  const dod = (value: string, overrides: Partial<Record<string, string>> = {}, extra = '') => parseCardText(templateCard({ dod_command: value, ...overrides }, extra), 'D:/x/specs/tasks/T1-FOO.md');
  const opened = (key: string, raw: string, kept: string) => message(key, raw, kept).replace(/; write the number.*$/, `, which leaves a quote or a code span open; write the hash sign with no blank before it (pwsh: [char]35)${key === 'dod_command' ? '' : ', or quote the value'}`);
  const QUOTED = 'dod_command is one quoted string, and the loop runs it with its quotes; write it unquoted';

  test('the GIT-DEADLINE dod_command blocks cut and quoted, and passes with [char]35, as does the template form (issue 1450) [R1] [R3] [R4] [R5] [R6]', () => {
    const r = dod(CUT);
    assert.ok(!('error' in r));
    assert.equal(r.card.dod_command, `${SEL}'Start-Sleep -Seconds 180`, 'the reader keeps the text before the comment');
    assert.deepEqual(found(r), [['[CARD-FM-COMMENT-CUT]', 'block', opened('dod_command', CUT, r.card.dod_command)]]);
    assert.deepEqual(found(dod(CUT, { status: 'merged' })).map((f) => f[1]), ['warn'], 'merged');
    for (const [key, r] of [['dod_command', dod(`npm test ${H}12`)], ...[`'dod_command'`, '"dod_command"'].map((k) => [k, dod('npm test', {}, `${k}: npm test ${H}12`)] as const)] as const) assert.deepEqual(found(r), [['[CARD-FM-COMMENT-CUT]', 'block', message(key, `npm test ${H}12`, 'npm test').replace(', or quote the value', '')]], `no quote advice for ${key}`);
    assert.deepEqual(found(dod('"npm test"', { status: `todo' ${H} note` })), [['[CARD-FM-COMMENT-CUT]', 'block', opened('status', `todo' ${H} note`, "todo'")], ['[CARD-DOD-QUOTED]', 'block', QUOTED]], 'a schema failure keeps both findings');
    const quoted = `'${CUT.replace(/'/g, "''")}'`;
    assert.deepEqual(found(dod(quoted)), [['[CARD-DOD-QUOTED]', 'block', QUOTED]]);
    assert.deepEqual(found(dod('"node -e \\"process.exit(1)\\""')), [['[CARD-DOD-QUOTED]', 'block', QUOTED]], 'an escaped double quote inside');
    for (const r of [dod('"npm test"', { status: 'merged' }), dod('"npm test"', {}, 'superseded_by: T1-BAR')]) assert.deepEqual(found(r), [['[CARD-DOD-QUOTED]', 'warn', QUOTED]], 'merged or superseded');
    const template = `uv run python -m pytest <tests> -q   ${H} the card's own tests and fast static checks; the full suite runs in CI; only tools CI already has, or that the card installs`;
    for (const [value, ok] of [`${SEL}('Start-Sleep -Seconds 180   ' + [char]35 + ' outlasts the 90 s shared deadline')))${TAIL}`, template].map((v) => [v, dod(v)] as const)) assert.deepEqual(['error' in ok ? undefined : ok.card.dod_command, ok.findings.filter((f) => f.severity === 'block')], [value.split(`   ${H}`)[0], []], value);
    for (const value of ['"C:/Program Files/nodejs/node.exe" --test x', `'a' && 'b'`, 'node -e "process.exit(0)"']) assert.deepEqual(found(dod(value)), [], value);
  });

  test('an annotation that leaves a quote, an apostrophe or a backtick open is reported; a mark inside another kind of span is text (issue 1450) [R1] [R2] [R3] [R7]', () => {
    for (const item of [`2. the line "x ${H} y" stays. [dod arm 1]`, `2. the line 'x ${H} y' stays. [dod arm 1]`, `2. the line \`x ${H} y\` stays. [dod arm 1]`, `2. the "a\\"b" case. [dod arm 1]   ${H} no escape is read`]) {
      assert.deepEqual(found(withItem(item)), [['[CARD-FM-COMMENT-CUT]', 'block', opened('acceptance item 2', item, item.slice(0, item.indexOf(` ${H}`)).trimEnd())]], item);
    }
    for (const item of [`2. the "it's" case. [dod arm 1]   ${H} a note`, `2. the \`"\` and \`'\` marks. [dod arm 1]   ${H} a note`, `2. the 'a "b' case. [dod arm 1]   ${H} a note`]) assert.deepEqual(found(withItem(item)), [], item);
    const ref = `2. see "issue ${H}45" here. [dod arm 1]`;
    assert.deepEqual(found(withItem(ref)), [['[CARD-FM-COMMENT-CUT]', 'block', message('acceptance item 2', ref, '2. see "issue')]]);
    const flow = `[a"b]${H} note`;
    assert.deepEqual(found(parseCardText(templateCard({ title: flow }), 'D:/x/specs/tasks/T1-FOO.md')), [['[CARD-FM-COMMENT-CUT]', 'block', opened('title', flow, '[a"b]')]], 'a comment right after a flow list');
  });

  test('this repository loads with no blocking comment cut, and T0-PASS-REASONS-WORDING keeps its issue number [R3]', () => {
    const root = path.resolve(import.meta.dirname, '..', '..');
    const registry = loadCardRegistry(path.join(root, 'specs', 'tasks'));
    const blocking = registry.cards.flatMap((c) => c.findings.filter((f) => f.sentinel === '[CARD-FM-COMMENT-CUT]' && f.severity === 'block').map((f) => `${c.card.id} ${f.message}`));
    assert.deepEqual(blocking, []);
    const wording = registry.cards.find((c) => c.card.id === 'T0-PASS-REASONS-WORDING')!;
    assert.ok(wording.card.title.endsWith('(issue 91)'), wording.card.title);
  });

  test('the CHANGELOG Unreleased section states the comment rule and the report [R4]', () => {
    const root = path.resolve(import.meta.dirname, '..', '..');
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    const unreleased = changelogSince010(changelog);
    const entry = '- Card front matter comments, card T0-FM-COMMENT-CUT-2 (issue 97): the card readers and `aidlc cards validate` read comments, flow-list items and block-scalar bodies with the yaml package\'s lexer, so a hash inside a quoted value, a quoted flow-list item or a block scalar is kept and an inline list splits only at its top-level commas; `aidlc cards validate` reports as `[CARD-FM-COMMENT-CUT]` every comment at a hash directly followed by text (an issue or a PR number) that cuts a key or list-item value, with the raw and the kept text, blocking on a card that is neither merged nor superseded; T1-PARSE-GUARD acceptance 7 and T1-STORE-CAS-2 acceptance 14 and 15 had reached R2 and R3 cut this way.';
    assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
  });
});

describe('[CARD-SIZE] (T0-CARD-SIZE)', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const sized = (r: ReturnType<typeof parseCardText>) => ('error' in r ? r.findings : r.findings).filter((f) => f.sentinel === '[CARD-SIZE]');
  const card = (budget: string | undefined, overrides: Partial<Record<string, string>> = {}, extra = '') =>
    parseCardText(templateCard({ allow_paths: '\n  - src/foo.ts\n  - tests/foo.test.ts', ...overrides }, [budget === undefined ? '' : `budget: ${budget}`, extra].filter(Boolean).join('\n')), 'T1-FOO.md');

  test('a todo card that changes src/ with budget 151 gets one blocking finding naming the budget, the limit and the remedy; 150, no budget and a card without src/ get none [R1] [R2]', () => {
    const over = card('151');
    assert.ok(!('error' in over));
    assert.equal(sized(over).length, 1);
    const [finding] = sized(over);
    assert.equal(finding!.severity, 'block');
    for (const part of ['151', '150', 'split', 'size_exception']) assert.ok(finding!.message.includes(part), `message names ${part}: ${finding!.message}`);
    assert.deepEqual(sized(card('150')), [], 'budget 150');
    assert.deepEqual(sized(card(undefined)), [], 'no budget');
    assert.deepEqual(sized(card('900', { allow_paths: '\n  - docs/foo.md\n  - tests/foo.test.ts' })), [], 'no src/ path');
    const rendered = parseCardText(renderCard({ id: 'T1-FOO', title: 'foo', allowPaths: ['src/foo.ts'], dodCommand: 'node --test tests/foo.test.ts', acceptance: ['1. foo holds. [dod arm 1]'], worktreeRoot: 'C:\\wt', deliverable: 'foo' }), 'T1-FOO.md');
    assert.ok(!('error' in rendered));
    assert.equal(rendered.card.budget, MAX_CODE_CARD_BUDGET, 'renderCard defaults the budget to the limit');
    assert.deepEqual(sized(rendered), [], 'a rendered src/ card with the default budget');
  });

  test('merged, superseded or a non-blank size_exception makes it a warning; a blank size_exception keeps the block; src\\ and ./src/ paths count [R1] [R2] [R3]', () => {
    const severities = (r: ReturnType<typeof parseCardText>) => sized(r).map((f) => f.severity);
    assert.deepEqual(severities(card('151', { status: 'merged' })), ['warn'], 'merged');
    assert.deepEqual(severities(card('151', {}, 'superseded_by: T1-BAR')), ['warn'], 'superseded');
    const excepted = card('151', {}, 'size_exception: "approved"');
    assert.ok(!('error' in excepted));
    assert.equal(excepted.card.size_exception, 'approved');
    assert.deepEqual(severities(excepted), ['warn'], 'size_exception');
    assert.deepEqual(severities(card('151', {}, 'size_exception: ""')), ['block'], 'empty size_exception');
    assert.deepEqual(severities(card('151', {}, 'size_exception: "   "')), ['block'], 'blank size_exception');
    // R3 decision 1, F1 (blank-size-exception-bypass): the YAML value decides, not the raw line text.
    assert.deepEqual(severities(card('151', {}, 'size_exception: # approval pending')), ['block'], 'a comment only');
    assert.deepEqual(severities(card('151', {}, 'size_exception: |')), ['block'], 'an empty literal block scalar');
    assert.deepEqual(severities(card('151', {}, 'size_exception: "\\t"')), ['block'], 'an escaped tab');
    assert.deepEqual(severities(card('151', {}, 'size_exception: 42')), ['block'], 'a number is not a reason');
    // R3 decision 2, F2 (size-exception-conversion-throws): a node that is not a scalar is none, and reading it never throws.
    assert.deepEqual(severities(card('151', {}, 'size_exception: *approval')), ['block'], 'an alias');
    assert.deepEqual(severities(card('151', {}, 'size_exception: [*approval]')), ['block'], 'a flow sequence holding an alias');
    assert.deepEqual(severities(card('151', {}, 'size_exception: {a: b}')), ['block'], 'a flow mapping');
    assert.deepEqual(severities(card('151', { allow_paths: '\n  - src\\foo.ts' })), ['block'], 'src\\foo.ts');
    assert.deepEqual(severities(card('151', { allow_paths: '\n  - ./src/foo.ts' })), ['block'], './src/foo.ts');
  });

  test('this repository loads with no blocking [CARD-SIZE], and the two dropped cards are superseded [R4]', () => {
    const registry = loadCardRegistry(path.join(root, 'specs', 'tasks'));
    const blocking = registry.cards.flatMap((c) => c.findings.filter((f) => f.sentinel === '[CARD-SIZE]' && f.severity === 'block').map((f) => `${c.card.id} ${f.message}`));
    assert.deepEqual(blocking, []);
    const supersededBy = (id: string) => registry.cards.find((c) => c.card.id === id)?.card.superseded_by;
    assert.equal(supersededBy('T1-BOUND-TELEMETRY-6'), 'T1-BOUND-STATS');
    assert.equal(supersededBy('T1-RUN-DRIVER-3'), 'T1-BOARD-WATCH');
  });

  test('T0-CARD-SIZE-PATHS: codePaths names the prefixes the rule reads, and the message names the prefix that matched [R2] [R4]', () => {
    const at = (entry: string, codePaths?: string[]) => sized(parseCardText(templateCard({ allow_paths: `\n  - ${entry}\n  - tests/foo.test.ts` }, 'budget: 151'), 'T1-FOO.md', codePaths ? { codePaths } : {}));
    const android = at('android/app/src/main/Foo.kt', ['android/']);
    assert.deepEqual(android.map((f) => f.severity), ['block']);
    assert.ok(android[0]!.message.includes('a card that changes android/:'), android[0]!.message);
    assert.ok(at('src/foo.ts')[0]!.message.includes('a card that changes src/:'), 'the default message');
    assert.deepEqual(at('src/foo.ts', ['android/']), [], 'src/ is not a code path unless listed');
    assert.deepEqual(at('android/app/Foo.kt'), [], 'the default lists src/ alone');
    const names = (entry: string, codePaths: string[]) => at(entry, codePaths).map((f) => `${f.severity} ${/changes (.*?): split/.exec(f.message)?.[1]}`);
    assert.deepEqual(names('.\\lib\\foo.ts', ['android/', '.\\lib\\']), ['block lib/'], 'a second prefix; backslashes and a leading ./ on both sides');
    assert.deepEqual(names('lib/foo.ts', ['.\\lib\\']), ['block lib/'], 'the prefix alone is written with backslashes and ./');
    assert.deepEqual(names('.\\lib\\foo.ts', ['lib/']), ['block lib/'], 'the entry alone is written with backslashes and ./');
    assert.deepEqual(names('library/foo.ts', ['lib/']), [], 'a prefix is compared as text, up to its last character');
    assert.deepEqual(names('library/foo.ts', ['lib']), ['block lib'], 'no slash is added to a prefix');
    assert.deepEqual(at('tools/android/Foo.kt', ['android/']), [], 'a prefix matches at the start of an entry only');
    assert.deepEqual(at('src/foo.ts', []), [], 'an empty list checks no card');
  });

  test('docs/OPERATIONS.md, the CHANGELOG Unreleased section and both card templates carry the rule [R5]', () => {
    const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
    const paragraph = 'Card size (card T0-CARD-SIZE). `aidlc cards validate` reports `[CARD-SIZE]` for a card whose `allow_paths` holds an entry that starts with a `codePaths` entry of `aidlc.config.json` (a list of non-blank strings, by default `src/` alone; an empty list checks no card; an entry is compared as text, so `lib/` reads `lib/foo.ts` and not `library/foo.ts`; backslashes read as slashes and a leading `./` removed on both sides) and whose `budget` is above 150 (`MAX_CODE_CARD_BUDGET` in `src/artifacts/card.ts`, card T0-CARD-SIZE-150): blocking on a card that is neither `merged` nor superseded and has no non-blank `size_exception`, a warning otherwise. `size_exception` is a front-matter line that records who approved the larger card and why, read from its own line as a YAML scalar (quote it): a value that does not parse alone or is not a non-blank string, such as a bare comment, an empty block scalar or a number, is no exception. Split the card instead where you can; the draft cards that `aidlc cards project` renders get `budget: 150` when none is given. A card with no entry under a `codePaths` prefix or no `budget` is not checked, and the ship paths read `budget` as before.';
    assert.ok(read('docs/OPERATIONS.md').split('\n').includes(paragraph), `docs/OPERATIONS.md holds: ${paragraph}`);
    assert.ok(read('docs/archive/operations-setup-history.md').includes('The limit was 250 until card T0-CARD-SIZE-150. On the records of 2026-11-28, code cards with a budget of 150 or less passed their first R3 decision in 51 of 73 runs, those with 151 to 250 in 50 of 108 and those above 250 in 62 of 178.'), 'docs/archive/operations-setup-history.md holds the card-size history');
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    const entry = '- T0-CARD-SIZE: `aidlc cards validate` reports `[CARD-SIZE]` for a card that changes a `src/` path with a `budget` above 250, blocking unless the card is merged, superseded or carries a non-blank `size_exception`, where it is a warning; on the records of 2026-11-10, code cards above that budget stopped on R3 review in 44 to 60 percent of runs against 10 to 15 percent at or below it. T1-BOUND-TELEMETRY-6 and T1-RUN-DRIVER-3 are marked superseded by T1-BOUND-STATS and T1-BOARD-WATCH, and T1-BOARD-WATCH, T0-CARD-TERMINAL-GOAL-2 and T0-CARD-LEASE-HEARTBEAT carry a `size_exception`.';
    assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
    const line = '# size_exception: "<who approved, why>"   # [CARD-SIZE] blocks a card that changes a code path (codePaths of aidlc.config.json, default src/) with a budget over 150 unless this records the approval; split the card instead where you can';
    for (const rel of ['specs/tasks/_TEMPLATE.md', 'templates/cards/_TEMPLATE.md']) {
      const lines = read(rel).split('\n');
      const at = lines.findIndex((l) => l.startsWith('# budget: '));
      assert.equal(lines[at + 1], line, `${rel}: the size_exception line follows the budget line`);
    }
  });
});

test('R3 decision 3: a card is archived by the directory it was read from, never by a path prefix, so a duplicate id blocks in every directory layout', () => {
  const root = tmpDir('aidlc-cards-');
  const card = (dir: string, extra: Record<string, string> = {}) => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'T1-B.md'), templateCard({ id: 'T1-B', branch: 'T1-B', worktree: 'C:\\wt\\T1-B', allow_paths: '\n  - src/b/', ...extra }), 'utf8');
  };
  const duplicates = (tasks: string, archive: string) => (validateRegistry(loadCardRegistry(tasks, archive)).get('T1-B') ?? []).filter((f) => f.sentinel === '[CARD-ID-DUPLICATE]' && f.severity === 'block');
  const dangling = (tasks: string, archive: string) => (validateRegistry(loadCardRegistry(tasks, archive)).get('T1-B') ?? []).filter((f) => f.sentinel === '[CARD-REF-DANGLING]');
  // The active directory is a sibling of the archive whose name starts with the archive's name.
  const sibling = { tasks: path.join(root, 'a', 'archive', 'tasks-active'), archive: path.join(root, 'a', 'archive', 'tasks') };
  // The active directory lies inside the archive directory.
  const nested = { tasks: path.join(root, 'b', 'archive', 'active'), archive: path.join(root, 'b', 'archive') };
  // The archive directory lies inside the active directory.
  const inner = { tasks: path.join(root, 'c', 'tasks'), archive: path.join(root, 'c', 'tasks', 'archive') };
  for (const layout of [sibling, nested, inner]) {
    card(layout.tasks, { depends_on: '\n  - T1-MISSING' });
    card(layout.archive, { status: 'merged' });
    assert.equal(duplicates(layout.tasks, layout.archive).length, 1, layout.tasks);
    assert.equal(dangling(layout.tasks, layout.archive).length, 1, 'the active card keeps its own checks: ' + layout.tasks);
  }
  // One directory named as both holds each card once: reading it twice is no second file.
  const same = path.join(root, 'd', 'tasks');
  card(same);
  assert.equal(duplicates(same, same).length, 0);
});

test('T0-AUDIT-FIXES: a registry without the archive record reads a card as archived only when its file lies inside the archive directory', () => {
  const root = tmpDir('aidlc-cards-');
  const tasks = path.join(root, 'specs', 'tasks-active');
  const archive = path.join(root, 'specs', 'tasks');
  for (const [dir, extra] of [[tasks, { depends_on: '\n  - T1-MISSING' }], [archive, { status: 'merged' }]] as Array<[string, Record<string, string>]>) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'T1-B.md'), templateCard({ id: 'T1-B', branch: 'T1-B', worktree: 'C:\\wt\\T1-B', allow_paths: '\n  - src/b/', ...extra }), 'utf8');
  }
  // A registry built by hand carries no record of where each card was read.
  const registry = loadCardRegistry(tasks, archive);
  for (const parsed of registry.cards) delete parsed.archived;
  const found = validateRegistry(registry).get('T1-B') ?? [];
  assert.equal(found.filter((f) => f.sentinel === '[CARD-ID-DUPLICATE]' && f.severity === 'block').length, 1, JSON.stringify(found));
  assert.equal(found.filter((f) => f.sentinel === '[CARD-REF-DANGLING]').length, 1, 'the card beside the archive keeps its own checks');
  assert.ok(found.find((f) => f.sentinel === '[CARD-ID-DUPLICATE]')!.message.includes(path.join(archive, 'T1-B.md')));
});

test('T0-CARD-WORD-REPORT acceptance 1: with report, the parse counts the raw requirements and acceptance blocks, the rest and the whole file [R1] [R2] [R5]', () => {
  const card = (fm: string) => `---\nid: T0-W\nstatus: todo\nallow_paths:\n  - src/w.ts\ndod_command: node --test w.test.ts\n${fm}# a comment\n---\nFour words of body.\n`;
  const words = (fm: string) => (parseCardText(card(fm), undefined, { report: true }) as { words?: unknown }).words;
  assert.deepEqual(words('requirements:\n  - R1. The w shall count.\n    a continuation line\nacceptance: [1. one fact, 2. two]\n'), { requirementsAcceptance: 16, other: 18, total: 36 });
  assert.deepEqual(words('acceptance: []\nrequirements:\n'), { requirementsAcceptance: 3, other: 18, total: 23 });
  assert.deepEqual(words('acceptance: []\n  # note\n'), { requirementsAcceptance: 2, other: 20, total: 24 });
  assert.deepEqual(words(''), { requirementsAcceptance: 0, other: 18, total: 20 });
  assert.deepEqual(words('title: "acceptance: none"\n'), { requirementsAcceptance: 0, other: 21, total: 23 }, 'a key inside a value starts no block');
  assert.deepEqual(words('requirements:\u00a0[R1. a]\n  # x\nacceptance:\u00a0[one]\n  # note\n'), { requirementsAcceptance: 5, other: 22, total: 29 }, 'any white space before an inline list');
  const plain = parseCardText(card(''));
  assert.ok('card' in plain && !('words' in plain), 'a parse without the option sets no words');
});

test('T0-CARD-ITEM-SENTENCE-REPORT acceptance 1: with report, the parse counts the numbered card-file items and the body sentences over 25 words [R1] [R2] [R3] [R4]', () => {
  const w = (n: number) => Array(n).fill('w').join(' ');
  const measures = (fm: string, body: string) => (parseCardText(`---\nid: T0-S\nstatus: todo\nallow_paths:\n  - src/s.ts\ndod_command: node --test s.test.ts\n${fm}---\n${body}`, undefined, { report: true }) as { measures?: unknown }).measures;
  const fence = `\`\`\`\n${w(30)}.\n\`\`\`\n`;
  const body = `${w(25)}. ${w(12)} v1.2 ${w(13)}; ${w(2)}!\n  - 4. ${w(2)}\n- ${w(3)}\n* ${w(25)}\n1. ${w(25)}\n\n\`a. b c\` ${w(24)}?\n${w(12)} https://example.com/a.b?c=d;e; ${w(13)}\n${fence}`;
  assert.deepEqual(measures('requirements:\n  - R1. a\n  - R2. b\n  - R3 c\n    - R4. d\nacceptance:\n  - 1. x\n  - 2. y\n  - 3. z\n  - 4) q\n', body), { requirementItems: 2, acceptanceItems: 4, items: 6, sentences: 7, sentencesOver25: 2, shareOver25: 2 / 7 });
  const none = { requirementItems: 0, acceptanceItems: 0, items: 0, sentences: 0, sentencesOver25: 0, shareOver25: null };
  assert.deepEqual(measures('acceptance: [1. one, 2. two]\n', `${fence}Two words.\n`), none);
  assert.deepEqual(measures('', ''), none);
  const sentences = (b: string) => (measures('', b) as { sentences: number }).sentences;
  assert.deepEqual(['One two three. \n- Four five', 'Use `one\ntwo`.', 'Use ``a ` b``.', 'One two\n+\nthree four', 'a b `c\n\nd` e f', 'a b `c\n- d` e f', 'x ``a b`', 'x ``a b c```', 'Use \\`one two\\`.', 'Use `one two`/`three four`.', 'One two `three.\n~~~\ncode\n~~~\nFour five six`.', 'See this \\``one. two three four` now.', 'a \\ b', 'Read [`a b`](https://example.org)', 'One two \\https://example.org; three four five.'].map(sentences), [1, 0, 0, 0, 2, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1], 'a marker after trailing space, a multi-line or double-backtick span, a bare marker, a span across a blank line or a marker, unequal runs, an escaped backtick, adjacent spans, a span across a fence, an escaped backtick before a span, a lone backslash, a link with a code label, a backslash before a URL');
});
