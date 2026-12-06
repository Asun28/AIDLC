// Card T0-WIN-SYSTEM-DIR-ONE: one exported function holds the Windows system directory rule of src/probes/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as exec from '../../src/probes/exec.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

test('acceptance 1', () => {
  const rows: [NodeJS.ProcessEnv, string][] = [
    [{ SystemRoot: String.raw`D:\Win\\` }, String.raw`D:\Win\System32`],
    [{ SYSTEMROOT: 'D:\\Windows/' }, String.raw`D:\Windows\System32`],
    [{ windir: String.raw`E:\W` }, String.raw`E:\W\System32`],
    [{ SystemRoot: String.raw`D:\A`, windir: String.raw`E:\B` }, String.raw`D:\A\System32`],
    [{ SystemRoot: '', windir: '' }, String.raw`C:\Windows\System32`],
    [{}, String.raw`C:\Windows\System32`],
  ];
  assert.equal(rows[0]![0].SystemRoot, 'D:\\Win\\\\');
  assert.deepEqual(rows.map(([env]) => exec.windowsSystemDirectory(env, 'win32')), rows.map(([, want]) => want));
});

test('acceptance 2', () => {
  const probes = path.join(root, 'src', 'probes');
  const holders = readdirSync(probes, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.ts') && readFileSync(path.join(probes, e.name), 'utf8').includes('System32'))
    .map((e) => `src/probes/${e.name}`);
  assert.deepEqual(holders, ['src/probes/exec.ts']);
});
