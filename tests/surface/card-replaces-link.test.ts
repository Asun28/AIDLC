// Card T0-REPLACES-LINK: a card whose title says `(replaces <id>` needs card <id> to name it in superseded_by.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCardRegistry, validateRegistry, type CardFinding } from '../../src/artifacts/card.ts';
import { tmpDir } from '../infra/helpers.ts';

const SENTINEL = '[CARD-REPLACES-UNLINKED]';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const B_TITLE = '(replaces T1-A and carries its candidate) x';

type Spec = { id: string; title?: string; status?: string; supersededBy?: string; archived?: boolean };

/** A card file with the fields the reader requires and the given title, status and superseded_by. */
function cardText(spec: Spec): string {
  return [
    '---',
    `id: ${spec.id}`,
    `title: "${spec.title ?? spec.id}"`,
    `status: ${spec.status ?? 'todo'}`,
    ...(spec.supersededBy ? [`superseded_by: ${spec.supersededBy}`] : []),
    `branch: ${spec.id}`,
    `worktree: C:\\wt\\${spec.id}`,
    'allow_paths:',
    `  - docs/${spec.id}.md`,
    'dod_command: node --test tests/x.test.ts',
    'dod_exit: 0',
    'acceptance:',
    '  - 1. x holds. [dod arm 1]',
    '---',
    '',
    `# ${spec.id}`,
    '',
  ].join('\n');
}

/** The `[CARD-REPLACES-UNLINKED]` findings of each card of a registry written from the specs, archived ones in the archive directory. */
function unlinked(specs: Spec[]): Map<string, CardFinding[]> {
  const dir = tmpDir('aidlc-replaces-');
  const tasks = path.join(dir, 'tasks');
  const archive = path.join(dir, 'archive');
  mkdirSync(tasks);
  mkdirSync(archive);
  for (const spec of specs) writeFileSync(path.join(spec.archived ? archive : tasks, `${spec.id}.md`), cardText(spec), 'utf8');
  const registry = loadCardRegistry(tasks, archive);
  assert.deepEqual(registry.errors, []);
  const out = new Map<string, CardFinding[]>();
  for (const [id, findings] of validateRegistry(registry)) out.set(id, findings.filter((f) => f.sentinel === SENTINEL));
  return out;
}

/** T1-B, which says it replaces T1-A, has exactly one blocking finding that names both cards and the line to add; T1-A has none. */
function assertOneOnReplacer(found: Map<string, CardFinding[]>, alsoNamed: string[] = []): void {
  const onB = found.get('T1-B') ?? [];
  assert.equal(onB.length, 1, `T1-B findings: ${JSON.stringify(onB)}`);
  assert.equal(onB[0]!.severity, 'block');
  for (const text of ['T1-A', 'T1-B', 'superseded_by: T1-B', ...alsoNamed]) assert.ok(onB[0]!.message.includes(text), `"${text}" in: ${onB[0]!.message}`);
  assert.deepEqual(found.get('T1-A') ?? [], []);
}

test('acceptance 1a: a card titled (replaces T1-A ...) blocks while T1-A has no superseded_by [R1]', () => {
  assertOneOnReplacer(unlinked([{ id: 'T1-A' }, { id: 'T1-B', title: B_TITLE }]));
});

test('acceptance 1b: a card titled (replaces T1-A ...) blocks while T1-A names another card in superseded_by [R1]', () => {
  assertOneOnReplacer(unlinked([{ id: 'T1-A', supersededBy: 'T1-Z' }, { id: 'T1-Z' }, { id: 'T1-B', title: B_TITLE }]), ['T1-Z']);
});

test('acceptance 1c: a card titled (replaces T1-A ...) blocks while the archived T1-A has no superseded_by [R1]', () => {
  assertOneOnReplacer(unlinked([{ id: 'T1-A', archived: true }, { id: 'T1-B', title: B_TITLE }]));
});

test('acceptance 1d: a merged card titled (replaces T1-A ...) blocks while T1-A has no superseded_by [R1]', () => {
  assertOneOnReplacer(unlinked([{ id: 'T1-A' }, { id: 'T1-B', title: B_TITLE, status: 'merged' }]));
});

test('acceptance 2: no finding for a linked card, a linked chain, an archived replacing card or a title that names no registered card after (replaces [R2]', () => {
  const cases: Array<[string, Spec[]]> = [
    ['T1-A linked to T1-B', [{ id: 'T1-A', supersededBy: 'T1-B' }, { id: 'T1-B', title: B_TITLE }]],
    ['the chain T1-A, T1-B, T1-C with both links', [{ id: 'T1-A', supersededBy: 'T1-B' }, { id: 'T1-B', title: B_TITLE, supersededBy: 'T1-C' }, { id: 'T1-C', title: '(replaces T1-B) x' }]],
    ['an archived T1-B beside an unlinked T1-A', [{ id: 'T1-A' }, { id: 'T1-B', title: B_TITLE, archived: true }]],
    // The longest id after `(replaces ` is the one checked: T1-A-2, linked to T1-B, not T1-A, linked to T1-A-2.
    ['the chain T1-A, T1-A-2, T1-B with both links', [{ id: 'T1-A', supersededBy: 'T1-A-2' }, { id: 'T1-A-2', title: '(replaces T1-A) x', supersededBy: 'T1-B' }, { id: 'T1-B', title: '(replaces T1-A-2) x' }]],
    ['titles that name no registered card after (replaces, beside an unlinked T1-A', [
      { id: 'T1-A' },
      { id: 'T1-B', title: 'the candidate it replaces' },
      { id: 'T1-C', title: '(replaces T1-MISSING) x' },
      { id: 'T1-D', title: '(replaces t1-a) x' },
      { id: 'T1-E', title: 'the card that replaces T1-A x' },
      { id: 'T1-F', title: '(Replaces T1-A) x' },
    ]],
  ];
  for (const [name, specs] of cases) {
    for (const [id, findings] of unlinked(specs)) assert.deepEqual(findings, [], `${name}: ${id}`);
  }
});

test('R3 decision 1 F1a: a second (replaces <id> in a title is not read [R1]', () => {
  const cases: Array<[string, Spec[]]> = [
    ['T1-A linked to T1-B, T1-C unlinked', [{ id: 'T1-A', supersededBy: 'T1-B' }, { id: 'T1-C' }, { id: 'T1-B', title: '(replaces T1-A) (replaces T1-C) x' }]],
    ['the first id not registered, T1-C unlinked', [{ id: 'T1-C' }, { id: 'T1-B', title: '(replaces T1-MISSING) (replaces T1-C) x' }]],
  ];
  for (const [name, specs] of cases) {
    for (const [id, findings] of unlinked(specs)) assert.deepEqual(findings, [], `${name}: ${id}`);
  }
});

test('R3 decision 1 F1b: a title that repeats (replaces T1-A) gives T1-B one finding [R1]', () => {
  assertOneOnReplacer(unlinked([{ id: 'T1-A' }, { id: 'T1-B', title: '(replaces T1-A) (replaces T1-A) x' }]));
});

test('R3 decision 1 F1c: a (replaces that no card id follows does not hide the (replaces T1-A) after it [R1]', () => {
  assertOneOnReplacer(unlinked([{ id: 'T1-A' }, { id: 'T1-B', title: '(replaces the old flow) (replaces T1-A) x' }]));
});

test('acceptance 3: the card registry of this checkout has no [CARD-REPLACES-UNLINKED] finding [R1] [R2]', () => {
  const registry = loadCardRegistry(path.join(ROOT, 'specs', 'tasks'), path.join(ROOT, 'specs', 'archive', 'tasks'));
  assert.deepEqual(registry.errors.map((e) => e.file), []);
  const found = [...validateRegistry(registry)].flatMap(([id, findings]) => findings.filter((f) => f.sentinel === SENTINEL).map((f) => `${id}: ${f.message}`));
  assert.deepEqual(found, []);
});
