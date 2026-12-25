import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { recordLock, type WebDeps } from '../../src/delivery/web.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { statePathsFromRoot } from '../../src/state/paths.ts';
import { canonicalJson, readJson, updateJson } from '../../src/state/store.ts';
import { ensureStatePaths, makeCardRun, makeGoal, tmpDir } from './helpers.ts';

const AT = '2026-12-24T00:00:00.000Z';
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
/** The record as a later version of aidlc leaves it: with two more top-level fields. */
const LATER = { added: { by: ['a later version'] }, flag: null };
const later = (file: string, record: object = read(file)) => writeFileSync(file, JSON.stringify({ ...record, ...LATER }));

test('T0-KEEP-UNKNOWN-FIELDS acceptance 1: a rewrite keeps the top-level fields that a later version added, and a field that the change removes stays removed', () => {
  const dir = tmpDir('aidlc-unknown-');
  const file = path.join(dir, 'r.json');
  later(file, { id: 'a', count: 1, note: 'n' });
  const Rec = z.object({ id: z.string(), count: z.number(), note: z.string().optional() });
  const known = { id: 'a', count: 1, note: 'n' };
  assert.deepEqual(readJson(file, Rec), known);
  let seen: unknown;
  const next = updateJson(file, Rec, (r) => (seen = r, { id: r!.id, count: 2 }));
  assert.deepEqual([seen, next, read(file)], [known, { id: 'a', count: 2 }, { id: 'a', count: 2, ...LATER }]);
  const Obj = z.object({ id: z.string() });
  const rows: Array<[stored: unknown, schema: z.ZodType, value: unknown]> = [
    ['ab ', z.string().trim(), 'cd'],
    [[1, 2], z.array(z.number()).transform((l) => l.slice(1)), [3]],
    ['ab', z.string().transform((id) => ({ id })), { id: 'c' }],
    [{ id: 'a', ...LATER }, z.union([Obj, z.array(z.number())]), [2]],
    [{ id: 'a', ...LATER }, Obj.nullable(), null],
    [{ id: 'a' }, Obj.transform((r) => r.id), { count: 1 }],
    [{ id: 'a', ...LATER }, Obj, { id: 'b', added: 1, flag: 2 }],
  ];
  for (const [stored, schema, value] of rows) {
    writeFileSync(file, JSON.stringify(stored));
    updateJson(file, schema, () => value);
    assert.deepEqual(read(file), value, 'only an object has fields to keep, and a field of the change wins');
  }
  const store = new GoalStore(ensureStatePaths(statePathsFromRoot(dir)));
  store.saveGoal(makeGoal('g'));
  store.saveCardRun(makeCardRun('g', 'T1-A'));
  later(store.goalFile('g'));
  later(store.cardFile('g', 'T1-A'));
  store.saveGoal({ ...store.getGoal('g')!, terminal: true });
  store.saveCardRun({ ...store.getCardRun('g', 'T1-A')!, state: 'STOP' });
  const [goal, run] = [read(store.goalFile('g')), read(store.cardFile('g', 'T1-A'))];
  assert.deepEqual([goal['terminal'], goal['added'], goal['flag'], run['state'], run['added'], run['flag']], [true, LATER.added, null, 'STOP', LATER.added, null]);
});

test('T0-KEEP-UNKNOWN-FIELDS acceptance 2: a retain keeps such a field of the manifest, and a seal writes only the fields that its digest covers', () => {
  const ev = new EvidenceStore(tmpDir('aidlc-unknown-'), 'g');
  const retain = (id: string) => ev.retain(ev.load('g', 0, 0, AT), { id, kind: 'log', content: id });
  retain('a');
  later(ev.manifestFile());
  assert.deepEqual([retain('b').entries.length, read(ev.manifestFile())['added']], [2, LATER.added]);
  ev.seal(ev.read()!, { journalHead: 'h', journalEvents: 1, now: AT });
  const { seal, ...rest } = read(ev.manifestFile());
  assert.equal(createHash('sha256').update(canonicalJson(rest)).digest('hex'), seal, 'a version that knows the field finds the same digest');
});

test('T0-KEEP-UNKNOWN-FIELDS acceptance 3: a new holder of a web record lock takes no field of the holder it replaces', async () => {
  const file = path.join(tmpDir('aidlc-unknown-'), 'lock.json');
  later(file, { pid: 999999999, pidStart: null, nonce: 'ended' });
  const deps = { now: () => 0, probe: async (pid: number) => ({ alive: pid === process.pid }) } as unknown as WebDeps;
  assert.deepEqual(await recordLock(deps, file, 1000, async () => Object.keys(read(file))), ['nonce', 'pid', 'pidStart']);
});
