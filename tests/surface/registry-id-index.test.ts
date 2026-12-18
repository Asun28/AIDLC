// Card T0-REGISTRY-ID-INDEX: validateRegistry finds cards by id in one index per call, with the findings of the pairwise scan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadCardRegistry, parseCardText, validateRegistry, type CardRegistry, type ParsedCard } from '../../src/artifacts/card.ts';
import { tmpDir } from '../infra/helpers.ts';

type Spec = { id: string; title?: string; supersededBy?: string; parallel?: string[]; paths?: string[] };

/** A card file with the fields the reader requires and the given title, superseded_by, parallel cards and paths. */
function cardText(spec: Spec): string {
  return [
    '---', `id: ${spec.id}`, `title: "${spec.title ?? spec.id}"`, 'status: todo',
    ...(spec.supersededBy ? [`superseded_by: ${spec.supersededBy}`] : []),
    `branch: ${spec.id}`, `worktree: C:\\wt\\${spec.id}`, 'allow_paths:',
    ...(spec.paths ?? [`docs/${spec.id}.md`]).map((p) => `  - ${p}`),
    ...(spec.parallel ? [`parallelizable_with: [${spec.parallel.join(', ')}]`] : []),
    'dod_command: node --test tests/x.test.ts', 'dod_exit: 0', 'acceptance:', '  - 1. x holds. [dod arm 1]', '---', '', `# ${spec.id}`, '',
  ].join('\n');
}

/** The property reads validateRegistry makes on a registry of `n` cards, two (with `all`, all others) of which declare a third parallel; with `all` each also replaces the last. */
function reads(n: number, all = false): number {
  let count = 0;
  const counted = <T extends object>(target: T): T => new Proxy(target, { get: (t, key, receiver) => { count += 1; return Reflect.get(t, key, receiver); } });
  const cards: ParsedCard[] = [];
  for (let i = 0; i < n; i += 1) {
    const parsed = parseCardText(cardText({ id: `T0-N${i}`, ...((all ? i !== 2 : i < 2) ? { parallel: ['T0-N2'] } : {}), ...(all ? { title: `(replaces T0-N${n - 1}) n` } : {}) }), `C:\\cards\\T0-N${i}.md`);
    assert.ok(!('error' in parsed));
    cards.push(counted({ ...parsed, card: counted(parsed.card) }));
  }
  validateRegistry({ dir: 'C:\\cards', cards: counted(cards), errors: [] });
  return count;
}

test('T0-REGISTRY-ID-INDEX acceptance 1: the reads grow with the registry, not with its square', () => {
  const small = reads(100);
  const large = reads(200);
  assert.ok(large <= 2 * small, `200 cards: ${large} reads, more than twice the ${small} of 100 cards`);
  assert.ok(large < 200 * 199, `200 cards: ${large} reads, not fewer than ${200 * 199}`);
  // R2 for every card: a registry pass for each declaring or replacing card grows with the square when those cards grow.
  const [allSmall, allLarge] = [reads(100, true), reads(200, true)];
  assert.ok(allLarge <= 2 * allSmall, `200 cards, all declaring: ${allLarge} reads, more than twice the ${allSmall} of 100 cards`);
});

test('T0-REGISTRY-ID-INDEX acceptance 2: the findings and their order are those of the pairwise scan', () => {
  const dir = tmpDir('aidlc-id-index-');
  const [tasks, archive] = [path.join(dir, 'tasks'), path.join(dir, 'archive')];
  mkdirSync(tasks);
  mkdirSync(archive);
  const write = (d: string, name: string, spec: Spec) => writeFileSync(path.join(d, `${name}.md`), cardText(spec), 'utf8');
  const shared = ['src/shared.ts'];
  write(tasks, 'T0-A', { id: 'T0-A', parallel: ['T0-C', 'T0-B', 'T0-B', 'T0-MISSING', 'T0-A'], paths: shared });
  write(tasks, 'T0-B', { id: 'T0-B', paths: shared }); write(tasks, 'T0-C', { id: 'T0-C', paths: shared });
  for (const [name, id] of [['T0-D', 'T0-D'], ['T0-D-copy', 'T0-D'], ['T0-E', 'T0-E'], ['T0-OLD', 'T0-OLD'], ['T0-P', 'T0-P']] as const) write(tasks, name, { id });
  write(tasks, 'T0-R', { id: 'T0-R', title: '(replaces T0-OLD) r' }); write(tasks, 'T0-S', { id: 'T0-S', title: '(replaces T0-P) s' });
  write(archive, 'T0-B', { id: 'T0-B', paths: shared }); write(archive, 'T0-OLD', { id: 'T0-OLD', supersededBy: 'T0-R' });
  const loaded = loadCardRegistry(tasks, archive);
  assert.deepEqual(loaded.errors, []);
  const e = loaded.cards.find((c) => c.card.id === 'T0-E')!;
  const registry: CardRegistry = { ...loaded, cards: [...loaded.cards, { ...e, archived: true }] };
  const found: string[] = [];
  for (const [id, findings] of validateRegistry(registry)) {
    for (const f of findings) if (f.sentinel !== '[CARD-TIER]') found.push(`${id} ${f.severity} ${f.sentinel} ${f.message.split(dir).join('<dir>').replaceAll('\\', '/')}`);
  }
  const overlap = (id: string) => `T0-A block [CARD-PARALLEL-OVERLAP] parallelizable_with ${id} but allow_paths overlap: "src/shared.ts" and "src/shared.ts"`;
  // T0-A's declared cards in registry order, each once, itself left out; T0-E's same-file copy is no duplicate; T0-R reads the first T0-OLD.
  assert.deepEqual(found, [
    'T0-A block [CARD-REF-DANGLING] parallelizable_with T0-MISSING does not resolve',
    overlap('T0-B'), overlap('T0-C'), overlap('T0-B'),
    'T0-B block [CARD-ID-DUPLICATE] id T0-B is also the id of <dir>/archive/T0-B.md',
    'T0-D block [CARD-ID-FILENAME] id T0-D != file name T0-D-copy',
    'T0-D block [CARD-ID-DUPLICATE] id T0-D is also the id of <dir>/tasks/T0-D.md',
    'T0-D block [CARD-ID-DUPLICATE] id T0-D is also the id of <dir>/tasks/T0-D-copy.md',
    'T0-OLD block [CARD-ID-DUPLICATE] id T0-OLD is also the id of <dir>/archive/T0-OLD.md',
    'T0-R block [CARD-REPLACES-UNLINKED] the title of T0-R says it replaces T0-OLD, but T0-OLD has no superseded_by; add the line `superseded_by: T0-R` to T0-OLD',
    'T0-S block [CARD-REPLACES-UNLINKED] the title of T0-S says it replaces T0-P, but T0-P has no superseded_by; add the line `superseded_by: T0-S` to T0-P',
  ]);
});
