// Cards T0-CI-NODE-24 and T0-CI-NODE-24-WINDOWS: the check-node24 and check-windows-node24-shard jobs of the ci workflow run
// the suite on Node 24 on pushes only and are not required checks; every other job stays on Node 22.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n').replace(/@[0-9a-f]{40} # (v\d+)\S*/g, '@$1');

type Step = { uses?: string; run?: string; with?: Record<string, unknown> };
type Job = { strategy?: { matrix?: Record<string, unknown> }; steps?: Step[]; [key: string]: unknown };
const workflowJobs = (file: string): Record<string, Job> =>
  (YAML.parse(read(path.join('.github', 'workflows', file))) as { jobs?: Record<string, Job> }).jobs ?? {};
const REQUIRED = ['check (ubuntu-latest, 22)', 'check (windows-latest, 22)', 'build-test', 'Gitleaks (committed history)'];

const NODE24_JOB = {
  name: 'check (ubuntu-latest, 24)',
  if: "github.event_name == 'push'",
  'runs-on': 'ubuntu-latest',
  'timeout-minutes': 60,
  'continue-on-error': true,
  steps: [
    { uses: 'actions/checkout@v7' },
    { uses: 'actions/setup-node@v7', with: { 'node-version': 24, cache: 'npm' } },
    { run: 'npm ci' },
    { run: 'npm run typecheck' },
    { run: 'npm test' },
    { run: 'npm run build' },
  ],
};

const WINDOWS_NODE24_JOB = {
  if: "github.event_name == 'push' && github.ref == 'refs/heads/main'",
  'runs-on': 'windows-latest',
  'timeout-minutes': 60,
  'continue-on-error': true,
  strategy: { 'fail-fast': false, matrix: { shard: [1, 2, 3, 4] } },
  steps: [
    { uses: 'actions/checkout@v7' },
    { uses: 'actions/setup-node@v7', with: { 'node-version': 24, cache: 'npm' } },
    { run: 'npm ci' },
    { if: 'matrix.shard == 1', run: 'npm run typecheck' },
    { run: 'node --test --test-reporter=spec --test-shard=${{ matrix.shard }}/4 "tests/**/*.test.ts"' },
    { run: 'npm run build' },
  ],
};

/** The Node versions a job sets: each `node-version` of a setup-node step, a `${{ matrix.<key> }}` value read from the matrix. */
function nodeVersions(job: Job): string[] {
  const out: string[] = [];
  for (const step of job.steps ?? []) {
    const value = step.with?.['node-version'];
    if (value === undefined) continue;
    const ref = /^\$\{\{\s*matrix\.(\w+)\s*\}\}$/.exec(String(value));
    if (ref) {
      const list = job.strategy?.matrix?.[ref[1]!];
      assert.ok(Array.isArray(list), `matrix.${ref[1]} is a list`);
      out.push(...list.map(String));
    } else out.push(String(value));
  }
  return out;
}

test('T0-CI-NODE-24 acceptance 1: ci.yml has the check-node24 job of the card, and it is the last job', () => {
  const jobs = workflowJobs('ci.yml');
  assert.deepEqual(jobs['check-node24'], NODE24_JOB);
  assert.equal(Object.keys(jobs).at(-1), 'check-node24');
});

test('T0-CI-NODE-24 acceptance 2: the required checks, engines.node and the Node 22 of every other job stay as on main', () => {
  const config = JSON.parse(read('aidlc.config.json')) as { github: { requiredChecks: string[] } };
  assert.deepEqual(config.github.requiredChecks, REQUIRED);
  const pkg = JSON.parse(read('package.json')) as { engines: { node: string } };
  assert.equal(pkg.engines.node, '>=22.18.0');
  const files = readdirSync(path.join(root, '.github', 'workflows')).filter((f) => /\.ya?ml$/.test(f));
  const seen: string[] = [];
  for (const file of files) {
    for (const [id, job] of Object.entries(workflowJobs(file))) {
      if (file === 'ci.yml' && ['check-node24', 'check-windows-node24-shard'].includes(id)) continue;
      for (const version of nodeVersions(job)) {
        seen.push(`${file}:${id}`);
        assert.equal(version, '22', `${file} job ${id} sets Node ${version}`);
      }
    }
  }
  assert.ok(seen.includes('ci.yml:check'), 'the check job sets a Node version through its matrix');
});

test('T0-CI-NODE-24-WINDOWS acceptance 1: ci.yml has the check-windows-node24-shard job of the card [R1]', () => {
  assert.deepEqual(workflowJobs('ci.yml')['check-windows-node24-shard'], WINDOWS_NODE24_JOB);
});
