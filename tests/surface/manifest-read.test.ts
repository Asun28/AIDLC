// Card T0-MANIFEST-READ: `EvidenceStore.read` returns the stored manifest or undefined and creates nothing, `load` gives
// its default object only when `read` finds no file, and `aidlc audit verify` reads the manifest through `read`.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { cleanup, failingFs, fsError, tmpDir } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { goalForCards, makeFixture, writeCard } from '../scenarios/_harness.ts';

const T = '2026-09-11T10:00:00.000Z';
const STORED = { schemaVersion: 1, goalId: 'g1', generation: 4, revision: 7, createdAt: T };

/** A store whose evidence root does not exist yet, and the empty directory above it. */
function store(): { root: string; ev: EvidenceStore } {
  const root = tmpDir('aidlc-manifest-read-');
  return { root, ev: new EvidenceStore(path.join(root, 'evidence'), 'g1') };
}

function write(ev: EvidenceStore, text: string): void {
  mkdirSync(ev.dir, { recursive: true });
  writeFileSync(ev.manifestFile(), text, 'utf8');
}

test('read of an absent manifest is undefined and creates no file or directory; load gives its default object [R1] [R2]', () => {
  const { root, ev } = store();
  assert.equal(ev.read(), undefined);
  assert.deepEqual(readdirSync(root), []);
  assert.deepEqual(ev.load('g1', 2, 3, T), { schemaVersion: 1, goalId: 'g1', generation: 2, revision: 3, createdAt: T, entries: [], models: [] });
  assert.deepEqual(readdirSync(root), []);
});

test('read and load of a stored manifest give it parsed, with the schema defaults, whatever load is passed [R1] [R2]', () => {
  const { ev } = store();
  write(ev, JSON.stringify(STORED));
  const parsed = { ...STORED, entries: [], models: [] };
  assert.deepEqual(ev.read(), parsed);
  assert.deepEqual(ev.load('other', 0, 0, '2026-01-01T00:00:00.000Z'), parsed);
});

test('a malformed or schema-invalid manifest throws from read and load, and the file stays as written [R1] [R2]', () => {
  const { ev } = store();
  for (const [text, error] of [['{', SyntaxError], [JSON.stringify({ ...STORED, schemaVersion: 2 }), z.ZodError]] as const) {
    write(ev, text);
    assert.throws(() => ev.read(), error, text);
    assert.throws(() => ev.load('g1', 0, 0, T), error, text);
    assert.equal(readFileSync(ev.manifestFile(), 'utf8'), text);
  }
});

test('a read failure after the existence test propagates unchanged from read and load [R1] [R2]', () => {
  const { ev } = store();
  write(ev, JSON.stringify(STORED));
  const denied = fsError('EACCES', 'EACCES: permission denied');
  assert.throws(() => failingFs('readFileSync', ev.manifestFile(), denied, () => ev.read()), (e) => e === denied);
  assert.throws(() => failingFs('readFileSync', ev.manifestFile(), denied, () => ev.load('g1', 0, 0, T)), (e) => e === denied);
});

test('aidlc audit verify: an absent manifest reports no manifest and creates no directory; a malformed one fails the command [R3]', async (t: TestContext) => {
  const fx = makeFixture();
  t.after(() => cleanup(fx.tmp));
  writeCard(fx, { id: 'T0-A', title: 'reads its manifest' });
  const goalId = goalForCards(fx, ['T0-A']).id;
  const ev = new EvidenceStore(fx.paths.evidence, goalId);
  const env = { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: 'manifest-read', GIT_CEILING_DIRECTORIES: path.dirname(realpathSync.native(fx.tmp)) };
  const verify = () => runCliInProcess(['audit', 'verify', '--goal', goalId], { cwd: fx.tmp, env });

  const absent = await verify();
  assert.equal(absent.status, 0, absent.stderr);
  const [report] = JSON.parse(absent.stdout) as Array<Record<string, unknown>>;
  assert.equal(report!['goalId'], goalId);
  assert.equal('manifest' in report!, false);
  assert.equal(existsSync(ev.dir), false);

  write(ev, '{');
  const malformed = await verify();
  let message = '';
  try {
    JSON.parse('{');
  } catch (e) {
    message = (e as Error).message;
  }
  assert.deepEqual(malformed, { status: 1, stdout: '', stderr: `aidlc: ${message}\n` });
});

test('T0-AUDIT-DAMAGED-RECORDS acceptance 1: a manifest whose folder cannot be opened is an error for read, load and aidlc audit verify, not an absent manifest [R1]', async (t: TestContext) => {
  const fx = makeFixture();
  t.after(() => cleanup(fx.tmp));
  writeCard(fx, { id: 'T0-A', title: 'its evidence folder is a loop' });
  const goalId = goalForCards(fx, ['T0-A']).id, ev = new EvidenceStore(fx.paths.evidence, goalId);
  mkdirSync(path.dirname(ev.dir), { recursive: true });
  symlinkSync(ev.dir, ev.dir, 'junction'); // a link to itself: no platform opens it, and existsSync gives false
  assert.throws(() => ev.read(), { code: 'ELOOP' });
  assert.throws(() => ev.load(goalId, 0, 0, T), { code: 'ELOOP' });
  const r = await runCliInProcess(['audit', 'verify', '--goal', goalId], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: 'manifest-read', GIT_CEILING_DIRECTORIES: path.dirname(realpathSync.native(fx.tmp)) } });
  assert.deepEqual([r.status, r.stdout], [1, '']);
  assert.match(r.stderr, /^aidlc: ELOOP: /);
});
