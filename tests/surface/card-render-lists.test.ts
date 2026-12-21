import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCardText, renderCard, type NewCardInput } from '../../src/artifacts/card.ts';
import { pathAllowed } from '../../src/core/path-match.ts';

const base: NewCardInput = { id: 'T1-A', title: 'a card', allowPaths: ['src/a.ts'], dodCommand: 'node --test tests/a.test.ts', acceptance: ['1. It holds. [dod arm 1]'], deliverable: 'It holds.' };
const read = (input: NewCardInput) => {
  const r = parseCardText(renderCard(input), 'D:/x/T1-A.md');
  assert.ok(!('error' in r), JSON.stringify(r));
  return r.card;
};
const frontMatter = (input: NewCardInput) => renderCard(input).split('\n---\n')[0]!.split('\n');
const LISTS = [['allowPaths', 'allow_paths'], ['acceptance', 'acceptance'], ['requirements', 'requirements'], ['dependsOn', 'depends_on'], ['nonGoals', 'non_goals'], ['resources', 'resources']] as const;

test('acceptance 1: list items YAML would quote read back as they were given', () => {
  const card = read({ ...base, allowPaths: ['*.ts', 'src/**/*.ts', '[abc].ts'], acceptance: ['1. a: b. [dod arm 1]', '2. {x} & !y | > z % @ ` holds'], nonGoals: ["it's: left out", '- a dash first'], resources: ['db:main', '*'] });
  assert.deepEqual(card.allow_paths, ['*.ts', 'src/**/*.ts', '[abc].ts']);
  assert.deepEqual(card.acceptance, ['1. a: b. [dod arm 1]', '2. {x} & !y | > z % @ ` holds']);
  assert.deepEqual(card.non_goals, ["it's: left out", '- a dash first']);
  assert.deepEqual(card.resources, ['db:main', '*']);
  assert.equal(pathAllowed('a.ts', card.allow_paths), true);
});

test('acceptance 2: an item a card line cannot hold unchanged is refused by name of its field', () => {
  for (const [field, key] of LISTS) {
    for (const item of ['a\nb', 'a\rb', 'see #12 there', ' a', 'a ']) {
      // The refused item follows a plain one, so the whole list is compared, not only its first item.
      assert.throws(() => renderCard({ ...base, [field]: field === 'dependsOn' ? ['T1-B', item] : ['a', item] }), new RegExp(`^Error: renderCard: an item of ${key} cannot be written`), `${field} ${JSON.stringify(item)}`);
    }
  }
});

test('acceptance 3: every generated list is refused or reads back equal, in every list field', () => {
  let seed = 20261210;
  const rnd = (n: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor((seed / 4294967296) * n); };
  const chars = ['a', 'b', '1', '.', '/', ' ', '*', '?', ':', '#', '[', ']', '{', '}', '"', "'", '-', '&', '!', '|', '>', '%', '@', '`', ',', '\\', '\n', '\t'];
  let written = 0;
  let refused = 0;
  for (let i = 0; i < 6000; i += 1) {
    const [field, key] = LISTS[i % LISTS.length]!;
    // A dependency is a card id; every other list item is any text over the 28 characters.
    const items = Array.from({ length: 1 + rnd(3) }, () => (field === 'dependsOn' ? `T${rnd(3)}-${'ABC'[rnd(3)]}${rnd(10)}` : Array.from({ length: 1 + rnd(8) }, () => chars[rnd(chars.length)]!).join('')));
    let text: string;
    try {
      text = renderCard({ ...base, [field]: items });
    } catch (err) {
      assert.match((err as Error).message, new RegExp(`^renderCard: an item of ${key} cannot be written`), JSON.stringify(items));
      refused += 1;
      continue;
    }
    written += 1;
    const r = parseCardText(text, 'D:/x/T1-A.md');
    // No case is skipped: a written card parses, holds the field and holds it unchanged.
    assert.ok(!('error' in r), `${field} ${JSON.stringify(items)}: ${JSON.stringify(r)}`);
    assert.deepEqual((r.card as unknown as Record<string, unknown>)[key], items, `${field} ${JSON.stringify(items)}`);
  }
  assert.ok(written > 1000 && refused > 1000, `${written} written, ${refused} refused`);
});

test('acceptance 4: a card with plain values in every field renders the front matter main renders', () => {
  const full: NewCardInput = { ...base, worktreeRoot: 'D:\\wt', reviewGate: 'codex {verdict:pass}', requirements: ['R1. The system shall hold.'], dependsOn: ['T1-B'], planRef: 'plans/a.md#a', budget: 120, nonGoals: ['no UI'], diagnosis: { root_cause: 'the cause', same_class: 'none' }, dodAssert: 'it holds', tdd: false, freeze: true, migrationPhase: 'expand', resources: ['port:8080'] };
  assert.deepEqual(frontMatter(full), ['---', 'id: T1-A', 'title: a card', 'status: todo', 'branch: T1-A', 'worktree: D:\\wt\\T1-A', 'allow_paths:', '  - src/a.ts', 'dod_command: node --test tests/a.test.ts', 'dod_exit: 0', 'review_gate: codex {verdict:pass}', 'acceptance:', '  - 1. It holds. [dod arm 1]', 'requirements:', '  - R1. The system shall hold.', 'depends_on:', '  - T1-B', 'plan_ref: plans/a.md#a', 'budget: 120', 'non_goals:', '  - no UI', 'diagnosis:', '  root_cause: the cause', '  same_class: none', 'dod_assert: it holds', 'tdd: false', 'freeze: true', 'migration_phase: expand', 'resources:', '  - port:8080']);
  // Empty lists and scalars YAML quotes are written as main writes them; dod_command is written as given (T0-CARD-DOD-ROUNDTRIP).
  const empty = frontMatter({ ...base, title: 'a: card #1', dodCommand: 'x: y', allowPaths: [], acceptance: [], requirements: [], dependsOn: [], nonGoals: [], resources: [] });
  assert.deepEqual(empty, ['---', 'id: T1-A', 'title: "a: card #1"', 'status: todo', 'branch: T1-A', 'worktree: C:\\wt\\T1-A', 'allow_paths: []', 'dod_command: x: y', 'dod_exit: 0', 'acceptance: []', 'budget: 150']);
  // A scalar that ends in line feeds keeps its whole YAML block, blank lines included (R3 decision 1).
  const kept = frontMatter({ ...base, title: 'a\n\n', acceptance: ['1. It holds.'], dodAssert: 'it holds\n\n\n', resources: ['port:8080'] });
  assert.deepEqual(kept, ['---', 'id: T1-A', 'title: |+', '  a', '', 'status: todo', 'branch: T1-A', 'worktree: C:\\wt\\T1-A', 'allow_paths:', '  - src/a.ts', 'dod_command: node --test tests/a.test.ts', 'dod_exit: 0', 'acceptance:', '  - 1. It holds.', 'budget: 150', 'dod_assert: |+', '  it holds', '', '', 'resources:', '  - port:8080']);
});

test('T0-CARD-DOD-ROUNDTRIP acceptance 1: a one-line dod_command the reader can hold is written and read back byte for byte', () => {
  for (const cmd of ['node --test --test-name-pattern="A: B" tests/x.test.ts', 'node --test tests/a.test.ts', 'x: y', "'npm test'", '"C:/Program Files/nodejs/node.exe" --test a#b.ts']) {
    assert.equal(read({ ...base, dodCommand: cmd }).dod_command, cmd);
    assert.ok(frontMatter({ ...base, dodCommand: cmd }).includes(`dod_command: ${cmd}`), cmd);
  }
});

test('T0-CARD-DOD-ROUNDTRIP acceptance 2: a dod_command the reader would return changed is refused, and the error holds none of it', () => {
  for (const cmd of ['node --test a.ts # note', ' node --test a.ts', 'node --test a.ts ', 'node\n--test a.ts', 'node\r--test a.ts', 'node --test a.ts\n']) {
    assert.throws(() => renderCard({ ...base, dodCommand: cmd }), (err: Error) => err.message === 'renderCard: dod_command cannot be written to a card unchanged', JSON.stringify(cmd));
  }
});

test('T0-CARD-DOD-ROUNDTRIP non-goal: an empty dod_command is written empty, and the card reader rejects the card at its dod_command (R3 decision 2)', () => {
  assert.ok(frontMatter({ ...base, dodCommand: '' }).includes('dod_command: '));
  const r = parseCardText(renderCard({ ...base, dodCommand: '' }), 'D:/x/T1-A.md');
  assert.ok('error' in r && r.findings.some((f) => f.sentinel === '[CARD-SCHEMA]' && f.message.startsWith('dod_command:')), JSON.stringify(r));
});
