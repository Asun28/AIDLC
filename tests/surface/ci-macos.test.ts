// Card T1-CI-MACOS: the check-macos job of the ci workflow, which runs on pushes only and is not a required check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n').replace(/@[0-9a-f]{40} # (v\d+)\S*/g, '@$1');

type Step = { uses?: string; run?: string; with?: Record<string, unknown> };
type Job = { 'runs-on'?: string; strategy?: { matrix?: Record<string, unknown> }; steps?: Step[]; [key: string]: unknown };
const jobs = (): Record<string, Job> => (YAML.parse(read('.github/workflows/ci.yml')) as { jobs: Record<string, Job> }).jobs;
const REQUIRED = ['check (ubuntu-latest, 22)', 'check (windows-latest, 22)', 'build-test', 'Gitleaks (committed history)'];

test('T1-CI-MACOS acceptance 1: ci.yml has a check-macos job on macos-latest that runs npm ci, the typecheck and the suite in that order, continues on error, runs on push only and has no permissions key', () => {
  const job = jobs()['check-macos'];
  assert.ok(job, 'ci.yml has a check-macos job');
  assert.equal(job['runs-on'], 'macos-latest');
  assert.equal(job['continue-on-error'], true);
  assert.equal(job['if'], "github.event_name == 'push'");
  assert.ok(!('strategy' in job), 'no strategy on check-macos');
  assert.ok(!('permissions' in job), 'no permissions on check-macos');
  const steps = job.steps ?? [];
  assert.deepEqual(steps.filter((s) => s.run !== undefined).map((s) => s.run), ['npm ci', 'npm run typecheck', 'npm test']);
  assert.deepEqual(steps, [
    { uses: 'actions/checkout@v7' },
    { uses: 'actions/setup-node@v7', with: { 'node-version': 22, cache: 'npm' } },
    { run: 'npm ci' },
    { run: 'npm run typecheck' },
    { run: 'npm test' },
  ]);
});

test('T1-CI-MACOS acceptance 2: no required check names macOS, the check job still runs on ubuntu-latest only and the Windows suite in check-windows-shard', () => {
  const config = JSON.parse(read('aidlc.config.json')) as { github: { requiredChecks: string[] } };
  assert.deepEqual(config.github.requiredChecks, REQUIRED);
  assert.deepEqual(config.github.requiredChecks.filter((name) => /macos/i.test(name)), []);
  const all = jobs();
  assert.deepEqual(all['check']?.strategy?.matrix?.['os'], ['ubuntu-latest']);
  assert.equal(all['check-windows-shard']?.['runs-on'], 'windows-latest');
});
