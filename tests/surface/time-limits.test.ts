// Card T0-COMMAND-TIME-LIMITS (issue 1547): a command whose caller names no limit, each blocking start in src/ and scripts/, and each CI job have a time limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import YAML from 'yaml';
import { createRun, type ExecOptions } from '../../src/probes/exec.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');

test('T0-COMMAND-TIME-LIMITS acceptance 1: the async runner ends a command with no timeoutMs at 60 minutes, and sets no limit for timeoutMs 0', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let killed = 0;
  const start = (script: string, options?: ExecOptions) => createRun((pid) => { killed += 1; process.kill(pid, 'SIGKILL'); })(process.execPath, ['-e', script], options);
  const slow = start('setTimeout(() => {}, 5000)');
  t.mock.timers.tick(3_600_000 - 1);
  assert.equal(killed, 0, 'one millisecond before the limit');
  t.mock.timers.tick(1);
  assert.deepEqual([killed, (await slow).timedOut], [1, true]);
  const unlimited = start('', { timeoutMs: 0 });
  t.mock.timers.tick(3_600_000);
  assert.deepEqual([(await unlimited).timedOut, killed], [false, 1]);
});

test('T0-COMMAND-TIME-LIMITS acceptance 2: each direct blocking start in src/ and scripts/ names a limit, except the pwsh call of the scaffold phases', () => {
  const without: string[] = [];
  for (const dir of ['src', 'scripts']) for (const entry of readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' })) {
    if (!entry.endsWith('.ts')) continue;
    const file = `${dir}/${entry.replaceAll('\\', '/')}`, source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
    const nodes: ts.Node[] = [source]; // a work list: a long expression would overflow the stack of a recursive walk
    for (const n of nodes) {
      const limited = (a: ts.Expression): boolean => ts.isObjectLiteralExpression(a) && a.properties.some((p) => p.name?.getText() === 'timeout');
      if (ts.isCallExpression(n) && /(?:^|\.)(?:spawnSync|execFileSync|execSync)$/.test(n.expression.getText()) && !n.arguments.some(limited)) without.push(`${file} ${n.arguments[0]?.getText()}`);
      ts.forEachChild(n, (child) => { nodes.push(child); });
    }
  }
  assert.deepEqual(without, ["src/cli/main.ts 'pwsh'"]);
});

test('T0-COMMAND-TIME-LIMITS acceptance 3: each workflow job has a limit, and a ci.yml job that runs the suite has at least 60 minutes', () => {
  const problems: string[] = [];
  for (const dir of ['.github/workflows', 'templates/github/workflows']) for (const name of readdirSync(path.join(root, dir))) {
    const { jobs } = YAML.parse(read(`${dir}/${name}`)) as { jobs: Record<string, { 'timeout-minutes'?: number; steps: { run?: string }[] }> };
    for (const [id, job] of Object.entries(jobs)) {
      const least = name === 'ci.yml' && job.steps.some((s) => /npm test|node --test/.test(s.run ?? '')) ? 60 : 1, minutes = job['timeout-minutes'];
      if (!Number.isInteger(minutes) || minutes! < least) problems.push(`${dir}/${name} ${id}: ${minutes}`);
    }
  }
  assert.deepEqual(problems, []);
});
