import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs, { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import childProcess from 'node:child_process';
import path from 'node:path';
import { makeFixture, writeCard } from './_harness.ts';
import { loadContextPack } from '../../src/loop/context-pack.ts';
import { tmpDir } from '../infra/helpers.ts';

const sha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
const A = '- 2026-01-01 T0-A: ALWAYS keep `src/loop/x.ts` é 日本語 (source: PR 1)';
const N = '- 2026-01-05 T0-N: NOTE `src/loop/x.ts` replaces T0-A (source: PR 5)';
const PLAN = 'plan é 日本語 😀\r\nsecond line\r\n';
const LESSONS = `# Lessons\r\n${A}\r\n${N}\r\n`;
const RETIRED = `- 2026-01-06 RETIRE 2026-01-01 T0-A ${sha(A)} BY 2026-01-05 T0-N ${sha(N)}: src/loop/x.ts\n`;

/** A fixture with the three sources and a card whose plan_ref names the whole plan. */
function threeSources() {
  const fx = makeFixture();
  const root = fs.realpathSync.native(fx.tmp);
  mkdirSync(path.join(root, 'plans'));
  mkdirSync(path.join(root, 'docs'));
  const files = ['plans/plan.md', 'docs/LESSONS.md', 'docs/LESSONS-RETIRED.md'].map((ref) => path.join(root, ref));
  [PLAN, LESSONS, RETIRED].forEach((text, i) => writeFileSync(files[i]!, text));
  writeCard(fx, { id: 'T1-PACK', title: 'one process', planRef: 'plans/plan.md', allowPaths: ['src/loop/x.ts'] });
  return { fx, files, card: fx.card('T1-PACK') };
}

/** Records every execFileSync call (input and options), answering with `reply`, else calling the real one. */
function recordHelper(reply?: (paths: string[]) => string) {
  const real = childProcess.execFileSync;
  const calls: Array<{ file: string; args: string[]; paths: string[]; options: Record<string, unknown> }> = [];
  const spy = mock.method(childProcess, 'execFileSync', (file: string, args: string[], options: Record<string, unknown>) => {
    calls.push({ file, args, paths: [JSON.parse(String(options['input']))].flat(), options });
    return reply ? reply(calls.at(-1)!.paths) : real(file, args, options as childProcess.ExecFileSyncOptions);
  });
  syncBuiltinESMExports();
  return { calls, restore: () => { spy.mock.restore(); syncBuiltinESMExports(); } };
}

test('T0-CONTEXT-PACK-ONE-PROCESS acceptance 1: one helper process reads every present source and each keeps its own text [R1] [R2]', () => {
  const { fx, files, card } = threeSources();
  const helper = recordHelper();
  try {
    const pack = () => { const p = JSON.parse(loadContextPack(card, fx.tmp, [])); return [p.planSection, p.lessons, p.missingSources]; };
    assert.deepEqual(pack(), [PLAN, [N], []]);
    writeFileSync(files[0]!, '');
    assert.deepEqual(pack(), ['', [N], []]);
    rmSync(files[1]!);
    assert.deepEqual(pack(), ['', [], ['docs/LESSONS.md']]);
    rmSync(files[0]!); rmSync(files[2]!);
    assert.deepEqual(pack(), ['', [], ['plans/plan.md', 'docs/LESSONS.md']]);
    assert.deepEqual(helper.calls.map((c) => c.paths), process.platform === 'win32' ? [files, files, [files[0], files[2]]] : []);
  } finally { helper.restore(); fx.cleanup(); }
});

test('T0-CONTEXT-PACK-ONE-PROCESS acceptance 2: on win32 the one call names the present sources in order with the bounds of main, and a reply without one line per source is refused [R1] [R3]', () => {
  const { fx, files, card } = threeSources();
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
  const texts = new Map(files.map((file, i) => [file, [PLAN, LESSONS, RETIRED][i]!]));
  let lines = (paths: string[]) => paths;
  let extra = '';
  const helper = recordHelper((paths) => lines(paths).map((p) => `${Buffer.from(texts.get(p)!).toString('base64')}\r\n`).join('') + extra);
  Object.defineProperty(process, 'platform', { ...platform, value: 'win32' });
  try {
    assert.deepEqual(JSON.parse(loadContextPack(card, fx.tmp, [])).lessons, [N]);
    rmSync(files[1]!);
    assert.deepEqual(JSON.parse(loadContextPack(card, fx.tmp, [])).lessons, []);
    assert.deepEqual(helper.calls.map((c) => c.paths), [files, [files[0], files[2]]]);
    const { args, options } = helper.calls[0]!;
    assert.deepEqual([args.slice(0, 3), options['timeout'], options['maxBuffer'], options['windowsHide']], [['-NoProfile', '-NonInteractive', '-Command'], 60000, 16 * 1024 * 1024, true]);
    for (const wrong of [(paths: string[]) => paths.slice(1), (paths: string[]) => [...paths, paths[0]!]]) {
      lines = wrong;
      assert.throws(() => loadContextPack(card, fx.tmp, []), /^Error: Opened context source helper failed \(unavailable\)$/);
    }
    lines = (paths) => paths;
    extra = Buffer.from(PLAN).toString('base64');
    assert.throws(() => loadContextPack(card, fx.tmp, []), /^Error: Opened context source helper failed \(unavailable\)$/, 'an unterminated extra line');
  } finally { Object.defineProperty(process, 'platform', platform); helper.restore(); fx.cleanup(); }
});

test('T0-CONTEXT-PACK-ONE-PROCESS acceptance 3: a later source refused at its path check stops the load before any source is read [R1] [R2]', () => {
  const { fx, files, card } = threeSources();
  const helper = recordHelper();
  const { openSync } = fs;
  let opened = 0;
  const spy = mock.method(fs, 'openSync', (...args: Parameters<typeof openSync>) => { if (files.includes(String(args[0]))) opened++; return openSync(...args); });
  syncBuiltinESMExports();
  try {
    rmSync(files[2]!);
    mkdirSync(path.join(fx.tmp, 'private'));
    symlinkSync(path.join(fx.tmp, 'private'), files[2]!, process.platform === 'win32' ? 'junction' : 'dir');
    assert.throws(() => loadContextPack(card, fx.tmp, []), /^Error: Context lesson source resolves outside its allowed location$/);
    assert.deepEqual([helper.calls.length, opened], [0, 0]);
  } finally { spy.mock.restore(); helper.restore(); fx.cleanup(); }
});

test('T0-CONTEXT-PACK-ONE-PROCESS acceptance 4: a parent swap of the later sources while the plan is intact refuses the whole read [R2]', () => {
  const { fx, files, card } = threeSources();
  const outside = tmpDir('aidlc-pack-one-swap-');
  const docs = path.dirname(files[1]!);
  for (const name of ['LESSONS.md', 'LESSONS-RETIRED.md']) writeFileSync(path.join(outside, name), '- src/loop/x.ts: outside secret');
  const resolve = fs.realpathSync.native;
  let swapped = false;
  const spy = mock.method(fs.realpathSync, 'native', (file: fs.PathLike) => {
    const resolved = resolve(file);
    if (!swapped && String(file) === files[2]) { swapped = true; fs.renameSync(docs, `${docs}-saved`); symlinkSync(outside, docs, process.platform === 'win32' ? 'junction' : 'dir'); }
    return resolved;
  });
  syncBuiltinESMExports();
  try {
    assert.throws(() => loadContextPack(card, fx.tmp, []), /^Error: Opened context source path changed$/);
    assert.equal(swapped, true);
  } finally { spy.mock.restore(); syncBuiltinESMExports(); fx.cleanup(); rmSync(outside, { recursive: true, force: true }); }
});
