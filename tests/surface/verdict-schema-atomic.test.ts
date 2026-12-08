import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs, { existsSync, mkdirSync, readdirSync, readFileSync, truncateSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { materialiseVerdictSchema, VERDICT_ORDERS, VERDICT_SCHEMA, type VerdictOrder } from '../../src/review/pre-review.ts';
import { setRenameRetryForTests } from '../../src/state/store.ts';
import { tmpDir } from '../infra/helpers.ts';

/** The file name and the bytes main writes for each order. */
const NAME: Record<VerdictOrder, string> = { 'verdict-first': 'verdict.schema.json', 'analysis-first': 'verdict.schema.analysis-first.json' };
const { verdict, reasons, axes } = VERDICT_SCHEMA.properties;
const TEXT: Record<VerdictOrder, string> = {
  'verdict-first': JSON.stringify(VERDICT_SCHEMA, null, 2) + '\n',
  'analysis-first': JSON.stringify({ ...VERDICT_SCHEMA, properties: { reasons, axes, verdict }, required: ['reasons', 'axes', 'verdict'] }, null, 2) + '\n',
};

type Call = { op: 'open' | 'write' | 'rename'; file: string; from?: string; fromText?: string; before?: string };

/** Records each write-flag `openSync`, each `writeFileSync` and each `renameSync` of the fs module object under `dir`. */
function record(dir: string, run: () => void): Call[] {
  const calls: Call[] = [];
  const { openSync, writeFileSync: write, renameSync } = fs;
  const under = (p: unknown) => typeof p === 'string' && path.dirname(path.resolve(p)) === dir;
  const read = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8') : undefined);
  fs.openSync = ((p: string, flags: string, ...rest: []) => {
    if (under(p) && /[wa+]/.test(String(flags ?? 'r'))) calls.push({ op: 'open', file: path.resolve(p) });
    return openSync.call(fs, p, flags, ...rest);
  }) as typeof fs.openSync;
  fs.writeFileSync = ((p: string, ...rest: [string]) => {
    if (under(p)) calls.push({ op: 'write', file: path.resolve(p) });
    return write.call(fs, p, ...rest);
  }) as typeof fs.writeFileSync;
  fs.renameSync = ((from: string, to: string) => {
    if (under(to)) calls.push({ op: 'rename', file: path.resolve(to), from: path.resolve(from), fromText: read(from), before: read(to) });
    return renameSync.call(fs, from, to);
  }) as typeof fs.renameSync;
  syncBuiltinESMExports();
  try {
    run();
  } finally {
    Object.assign(fs, { openSync, writeFileSync: write, renameSync });
    syncBuiltinESMExports();
  }
  return calls;
}

test('T0-VERDICT-SCHEMA-ATOMIC acceptance 1: a missing or partial schema file is replaced by a rename of a complete sibling, and a complete one is left alone [R1] [R2] [R3] [R4]', () => {
  const dir = tmpDir('aidlc-schema-');
  for (const order of VERDICT_ORDERS) {
    const file = path.join(dir, NAME[order]);
    const calls: Call[][] = [];
    calls.push(record(dir, () => assert.equal(materialiseVerdictSchema(dir, order), file)));
    truncateSync(file, 40);
    const cut = TEXT[order].slice(0, 40);
    calls.push(record(dir, () => assert.equal(materialiseVerdictSchema(dir, order), file)));
    calls.push(record(dir, () => assert.equal(materialiseVerdictSchema(dir, order), file)));
    for (const call of calls.flat()) assert.ok(call.op === 'rename' || call.file !== file, `${order}: ${call.op} of the schema name`);
    for (const [i, before] of [[0, undefined], [1, cut]] as const) {
      const renames = calls[i]!.filter((c) => c.op === 'rename');
      assert.equal(renames.length, 1, `${order} call ${i + 1}: one rename`);
      assert.equal(renames[0]!.file, file);
      assert.equal(path.dirname(renames[0]!.from!), dir, 'the temporary file is a sibling');
      assert.notEqual(renames[0]!.from, file);
      assert.equal(renames[0]!.fromText, TEXT[order], 'the sibling holds the whole text');
      assert.equal(renames[0]!.before, before);
    }
    assert.deepEqual(calls[2], [], `${order}: a complete file is left alone`);
    assert.equal(readFileSync(file, 'utf8'), TEXT[order]);
  }
  assert.deepEqual(readdirSync(dir).sort(), Object.values(NAME).sort());
});

/** Reads both files whole, writes `ready `, then reads them again until the stop file exists; a partial read exits 2. */
const READER = `
const fs = require('node:fs');
const [dir, stop, ...pairs] = process.argv.slice(1);
const check = () => {
  for (let i = 0; i < pairs.length; i += 2) {
    const got = fs.readFileSync(require('node:path').join(dir, pairs[i]), 'utf8');
    if (got !== pairs[i + 1]) { process.stdout.write('partial ' + pairs[i] + ' ' + got.length); process.exit(2); }
  }
};
check();
process.stdout.write('ready ');
while (!fs.existsSync(stop)) check();
`;

test('T0-VERDICT-SCHEMA-ATOMIC acceptance 2: a reader in another process reads the whole text while the schema is materialised again and again [R1] [R2]', async (t) => {
  const dir = tmpDir('aidlc-schema-');
  const stop = path.join(tmpDir('aidlc-schema-stop-'), 'stop');
  for (const order of VERDICT_ORDERS) materialiseVerdictSchema(dir, order);
  const args = VERDICT_ORDERS.flatMap((o) => [NAME[o], TEXT[o]]);
  const reader = spawn(process.execPath, ['-e', READER, dir, stop, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  let err = '';
  reader.stderr.on('data', (d: Buffer) => (err += String(d)));
  const closed = new Promise<number | null>((resolve) => reader.on('close', (code) => resolve(code)));
  t.after(async () => {
    if (reader.exitCode === null && reader.signalCode === null) reader.kill();
    await closed;
  });
  const ready = await new Promise<boolean>((resolve) => {
    reader.stdout.on('data', (d: Buffer) => {
      out += String(d);
      if (out.startsWith('ready ')) resolve(true);
    });
    void closed.then(() => resolve(false));
  });
  assert.ok(ready, `the reader ended before ready: ${out} ${err}`);
  for (const order of VERDICT_ORDERS) for (let i = 0; i < 100; i++) materialiseVerdictSchema(dir, order);
  writeFileSync(stop, '');
  assert.equal(await closed, 0, `the reader saw a partial file: ${out} ${err}`);
});

test('T0-VERDICT-SCHEMA-ATOMIC acceptance 3: a failed write throws the error of the rename onto the schema path and leaves no temporary file [R5]', () => {
  const dir = tmpDir('aidlc-schema-');
  const schema = path.join(dir, 'verdict.schema.json');
  mkdirSync(schema);
  let clock = 0;
  setRenameRetryForTests({ now: () => clock, wait: (ms) => (clock += ms) });
  try {
    assert.throws(() => materialiseVerdictSchema(dir), (err: NodeJS.ErrnoException & { dest?: string }) => err.dest === schema);
  } finally {
    setRenameRetryForTests(undefined);
  }
  assert.deepEqual(readdirSync(dir), ['verdict.schema.json']);
});
