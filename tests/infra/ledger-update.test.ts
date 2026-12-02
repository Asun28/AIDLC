// Card T0-LEDGER-UPDATE-LOCK (issue 537): each update of an operation record is one `updateJson` section of the record.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { OperationLedger, type OperationIntent } from '../../src/coordination/reconcile.ts';
import { StoreError } from '../../src/state/store.ts';
import { cleanup, iso, tmpDir } from './helpers.ts';

const dir = tmpDir('aidlc-ledger-update-');
after(() => cleanup(dir));
const intent: OperationIntent = { kind: 'deploy', goalId: 'g-1', target: 'staging', ownerGeneration: 0, timeoutMs: 60_000 };

test('acceptance 1-2: a held or abandoned record lock refuses each update with LOCKED and writes nothing; a settled reconcile still returns [R2] [R3] [R4]', () => {
  const ledger = new OperationLedger(path.join(dir, 'held'), { lockTimeoutMs: 50 });
  for (const owner of [`pid=${process.pid} at=${new Date().toISOString()} nonce=0`, 'pid=999999 at=2026-01-01T00:00:00.000Z nonce=0']) {
    const id = ledger.recordIntent(intent, iso(0)).id;
    const file = path.join(ledger.dir, `${id}.json`);
    writeFileSync(`${file}.lock`, owner);
    const was = readFileSync(file, 'utf8');
    for (const run of [() => ledger.markIssued(id, 'p-1', iso(1)), () => ledger.markRunning(id, iso(1)), () => ledger.markResult(id, 'failed', {}, iso(1)), () => ledger.reconcile(id, () => ({ status: 'failed' }), iso(1))]) {
      const started = Date.now();
      assert.throws(run, (err) => err instanceof StoreError && err.code === 'LOCKED', owner);
      assert.deepEqual([readFileSync(file, 'utf8'), readFileSync(`${file}.lock`, 'utf8'), Date.now() - started < 1_000], [was, owner, true]);
    }
  }
  const settled = ledger.markResult(ledger.recordIntent(intent, iso(0)).id, 'succeeded', { evidenceRef: 'e-1' }, iso(1));
  writeFileSync(path.join(ledger.dir, `${settled.id}.json.lock`), `pid=${process.pid} at=${new Date().toISOString()} nonce=0`);
  assert.deepEqual(ledger.reconcile(settled.id, () => assert.fail('the lookup of a settled record ran'), iso(2)), JSON.parse(JSON.stringify(settled)));
});

// The child replaces fs.readFileSync and fs.openSync before it imports reconcile.ts, so store.ts reads through the barriers.
const writer = `import fs from 'node:fs';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';
const [ops, id, me, sig] = process.argv.slice(2);
const file = path.join(ops, id + '.json');
const mark = (name) => fs.writeFileSync(path.join(sig, name), '');
const { readFileSync, openSync } = fs;
let metLock = false, paused = false;
fs.readFileSync = function (p, ...rest) {
  const text = readFileSync.call(this, p, ...rest);
  if (p === file && me === 'b') mark('b-reached');
  if (p === file && me === 'a' && !paused) {
    paused = true;
    mark('a-read');
    for (const end = Date.now() + 10_000; !fs.existsSync(path.join(sig, 'b-reached')); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10)) {
      if (Date.now() > end) throw new Error('a: b reached neither the record nor its lock in 10 s');
    }
  }
  return text;
};
fs.openSync = function (p, ...rest) {
  try { return openSync.call(this, p, ...rest); } catch (err) {
    if (me === 'b' && p === file + '.lock' && err.code === 'EEXIST') { metLock = true; mark('b-reached'); }
    throw err;
  }
};
syncBuiltinESMExports();
const { OperationLedger } = await import(${JSON.stringify(pathToFileURL(path.join(import.meta.dirname, '../../src/coordination/reconcile.ts')).href)});
const ledger = new OperationLedger(ops, { lockTimeoutMs: 10_000 });
if (me === 'a') ledger.markResult(id, 'failed', { evidenceRef: 'a' }, '2026-09-11T10:00:01.000Z');
else ledger.markIssued(id, 'b', '2026-09-11T10:00:02.000Z');
process.stdout.write(JSON.stringify({ metLock }));
`;

test('acceptance 3-4: a writer that meets the held record lock waits, so two processes keep both updates and leave no lock [R1]', async () => {
  const [ops, sig, script] = [path.join(dir, 'ops'), path.join(dir, 'sig'), path.join(dir, 'writer.mjs')];
  mkdirSync(sig, { recursive: true });
  writeFileSync(script, writer);
  const id = new OperationLedger(ops).recordIntent(intent, iso(0)).id;
  const ends: Promise<unknown>[] = [];
  const stops: (() => void)[] = [];
  const bounded = <T>(what: string, work: Promise<T>): Promise<T> => {
    let timer: NodeJS.Timeout | undefined;
    return Promise.race([work, new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error(`${what}: no end in 10 s`)), 10_000)))]).finally(() => clearTimeout(timer));
  };
  const start = (me: string): Promise<string> => {
    const child = spawn(process.execPath, [script, ops, id, me, sig], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let [out, err] = ['', ''];
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    const done = new Promise<string>((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`writer ${me} exited ${code}: ${err}`))));
    });
    done.catch(() => {});
    ends.push(done.catch(() => {}));
    stops.push(() => void (child.exitCode === null && child.signalCode === null && child.kill()));
    return done;
  };
  const seen = async (name: string): Promise<void> => {
    for (const end = Date.now() + 10_000; !existsSync(path.join(sig, name)); await delay(10)) if (Date.now() > end) throw new Error(`no ${name} in 10 s`);
  };
  try {
    const a = start('a');
    await Promise.race([a, seen('a-read')]);
    const [, outB] = await bounded('the writers', Promise.all([a, start('b')]));
    const stored = new OperationLedger(ops).get(id)!;
    assert.deepEqual([JSON.parse(outB).metLock, stored.evidenceRef, stored.providerOperationId, readdirSync(ops)], [true, 'a', 'b', [`${id}.json`]]);
  } finally {
    for (const stop of stops) stop();
    await bounded('the writer exits after stop', Promise.all(ends));
  }
});
