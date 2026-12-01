/**
 * Card T0-FIND-CARD-SCAN (issue 601): `findRegistryCard` gives what `loadCardRegistry(...).cards.find` gives for one id, the
 * loader's read failures included, and parses only the files whose first front-matter `id` is that id.
 */
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import fs, { mkdirSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { findRegistryCard, loadCardRegistry } from '../../src/artifacts/card.ts';
import { Card } from '../../src/core/types.ts';
import { tmpDir } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

const card = (id: string, extra = '', body = '') => `---\nid: ${id}\ntitle: card ${id}\nstatus: todo\nallow_paths:\n  - src/x.ts\ndod_command: node --test\n${extra}---\n${body}`;
type Files = Record<string, string | null>;

/** A card directory and an archive directory, each entry written as given; `null` makes a directory of that name. */
function registry(active: Files, archived: Files = {}): { root: string; dir: string; archive: string } {
  const root = tmpDir('aidlc-card-find-');
  const dirs = { root, dir: path.join(root, 'specs', 'tasks'), archive: path.join(root, 'specs', 'archive', 'tasks') };
  for (const [d, files] of [[dirs.dir, active], [dirs.archive, archived]] as const) {
    mkdirSync(d, { recursive: true });
    for (const [name, text] of Object.entries(files)) text === null ? mkdirSync(path.join(d, name)) : writeFileSync(path.join(d, name), text);
  }
  return dirs;
}

/** Runs `fn` with `Card.safeParse` counted; the result or the thrown code and message. */
function counted<T>(fn: () => T): { out: { value: T } | { threw: unknown }; parses: number } {
  void Card.safeParse; // zod defines the method on its first read; `mock.method` needs it there
  const spy = mock.method(Card, 'safeParse');
  try {
    return { out: { value: fn() }, parses: spy.mock.callCount() };
  } catch (err) {
    return { out: { threw: { code: (err as NodeJS.ErrnoException).code, message: (err as Error).message } }, parses: spy.mock.callCount() };
  } finally {
    spy.mock.restore();
  }
}

/** The scan's result equals the loader's, and the scan made `parses` parses. */
function same(r: { dir: string; archive: string }, id: string, parses: number) {
  const loader = counted(() => loadCardRegistry(r.dir, r.archive).cards.find((p) => p.card.id === id));
  const scan = counted(() => findRegistryCard(r.dir, r.archive, id));
  assert.deepEqual(scan.out, loader.out);
  assert.equal(scan.parses, parses);
  return scan.out;
}

const CASES: Array<[string, Files, Files, string, number, (out: unknown) => void]> = [
  ['the canonical file after a card naming the id in a second front-matter id line and its body', { 'T0-A.md': card('T0-A', 'id: T0-B\n', 'id: T0-B\n'), 'T0-B.md': card('T0-B'), 'T0-C.md': card('T0-C') }, {}, 'T0-B', 1, (o) => assert.match(String((o as { value: { file: string } }).value.file), /T0-B\.md$/)],
  ['an earlier file with the same id', { 'T0-A-OLD.md': card('T0-A', 'budget: 10\n'), 'T0-A.md': card('T0-A') }, {}, 'T0-A', 1, (o) => assert.match(String((o as { value: { file: string } }).value.file), /T0-A-OLD\.md$/)],
  ['a file whose name differs from its id', { 'T0-OTHER.md': card('T0-Q'), 'T0-R.md': card('T0-R') }, {}, 'T0-Q', 1, (o) => assert.ok((o as { value: unknown }).value)],
  ['a file that fails to parse before the match', { 'T0-A-BAD.md': card('T0-A').replace('status: todo', 'status: nonsense'), 'T0-A.md': card('T0-A'), 'T0-B.md': 'no front matter\n', 'T0-C.md': card('T0-C') }, {}, 'T0-A', 2, (o) => assert.match(String((o as { value: { file: string } }).value.file), /T0-A\.md$/)],
  ['an unreadable later file', { 'T0-A.md': card('T0-A'), 'T0-B.md': card('T0-B'), 'T0-Z.md': null }, {}, 'T0-A', 1, (o) => assert.equal((o as { threw: { code: string } }).threw.code, 'EISDIR')],
  ['an archived card', { 'T0-B.md': card('T0-B') }, { 'T0-A.md': card('T0-A', 'branch: other\n') }, 'T0-A', 1, (o) => assert.deepEqual([(o as { value: { archived: boolean } }).value.archived, (o as { value: { findings: unknown[] } }).value.findings], [true, []])],
  ['an unknown id', { 'T0-A.md': card('T0-A'), 'T0-B.md': card('T0-B') }, {}, 'T0-NONE', 0, (o) => assert.deepEqual(o, { value: undefined })],
  ['an archive read failure after an active match', { 'T0-A.md': card('T0-A'), 'T0-B.md': card('T0-B') }, { 'T0-Q.md': null }, 'T0-A', 1, (o) => assert.equal((o as { threw: { code: string } }).threw.code, 'EISDIR')],
];

for (const [name, active, archived, id, parses, check] of CASES) {
  test(`findRegistryCard equals the loader's find: ${name} [R1] [R2]`, () => check(same(registry(active, archived), id, parses)));
}

/** The files `fn` reads under `root`, in order, with every directory listing handed back in reverse sorted order. */
function reads(root: string, fn: () => unknown): string[] {
  const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const [list, read] = [mod['readdirSync']!, mod['readFileSync']!];
  const seen: string[] = [];
  mod['readdirSync'] = (...a: unknown[]) => (list(...a) as string[]).slice().sort().reverse();
  mod['readFileSync'] = (...a: unknown[]) => (String(a[0]).startsWith(root) && seen.push(path.relative(root, String(a[0])).replace(/\\/g, '/')), read(...a));
  syncBuiltinESMExports();
  try {
    fn();
  } finally {
    [mod['readdirSync'], mod['readFileSync']] = [list, read];
    syncBuiltinESMExports();
  }
  return seen;
}

test('findRegistryCard reads what the loader reads, in its order, files after the match included [R1]', () => {
  const r = registry({ 'T0-C.md': card('T0-C'), 'T0-A.md': card('T0-A'), 'T0-B.md': card('T0-B'), '_TEMPLATE.md': card('T0-T'), 'notes.txt': 'x' }, { 'T0-E.md': card('T0-E'), 'T0-D.md': card('T0-D') });
  const loader = reads(r.root, () => loadCardRegistry(r.dir, r.archive));
  assert.deepEqual(loader, ['tasks/T0-A', 'tasks/T0-B', 'tasks/T0-C', 'archive/tasks/T0-D', 'archive/tasks/T0-E'].map((f) => `specs/${f}.md`));
  assert.deepEqual(reads(r.root, () => findRegistryCard(r.dir, r.archive, 'T0-A')), loader);
});

test('card commands find their card through the scan: one parse for a three-card registry [R3]', async () => {
  const r = registry({ 'T0-A.md': card('T0-A'), 'T0-B.md': card('T0-B'), 'T0-C.md': card('T0-C') });
  for (const d of ['objects', 'refs']) mkdirSync(path.join(r.root, '.git', d), { recursive: true });
  writeFileSync(path.join(r.root, '.git', 'HEAD'), 'ref: refs/heads/main\n');
  const env = { ...process.env, AIDLC_STATE_DIR: tmpDir('aidlc-card-find-state-'), AIDLC_SESSION: 'card-find' };
  for (const [id, parses, stderr] of [['T0-B', 1, 'aidlc: card T0-B has no run\n'], ['T0-NONE', 0, 'aidlc: card T0-NONE not found in specs/tasks\n']] as const) {
    let res: { status: number; stderr: string } | undefined;
    void Card.safeParse;
    const spy = mock.method(Card, 'safeParse');
    try {
      res = await runCliInProcess(['card', 'mutants', id], { cwd: r.root, env });
    } finally {
      spy.mock.restore();
    }
    assert.deepEqual({ status: res.status, stderr: res.stderr, parses: spy.mock.callCount() }, { status: 1, stderr, parses });
  }
});
