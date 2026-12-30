// Card T0-RELEASE-WEEKLY: the release workflow gives a write token to two steps alone and puts no expression into a script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

type Step = { name?: string; run?: string; env?: Record<string, string>; with?: Record<string, unknown> };
type Job = { if: string; concurrency: string; permissions: Record<string, string>; steps: Step[] };
const text = readFileSync(path.join(import.meta.dirname, '..', '..', '.github', 'workflows', 'release.yml'), 'utf8');
const flow = YAML.parse(text) as { on: Record<string, unknown>; defaults: unknown; jobs: Record<string, Job> };

test('T0-RELEASE-WEEKLY acceptance 1: it starts each Monday in New Zealand, by hand as a dry run, and on a push that changes the version', () => {
  assert.deepEqual(flow.on['schedule'], [{ cron: '17 6 * * 1', timezone: 'Pacific/Auckland' }]);
  assert.equal((flow.on['workflow_dispatch'] as { inputs: { dry_run: { default: boolean } } }).inputs.dry_run.default, true);
  assert.deepEqual(flow.on['push'], { branches: ['main'], paths: ['package.json'] });
});

test('T0-RELEASE-WEEKLY acceptance 2: each job has the permissions of the card, and only its last step gets the token', () => {
  assert.deepEqual(Object.entries(flow.jobs).map(([id, job]) => [id, job.permissions, job.concurrency]), [
    ['prepare', { contents: 'write', 'pull-requests': 'write' }, 'release-prepare'],
    ['publish', { contents: 'write', checks: 'read' }, 'release-publish'],
  ]);
  for (const [id, { steps }] of Object.entries(flow.jobs)) {
    assert.deepEqual(steps.flatMap((s, i) => (s.env?.['GH_TOKEN'] ? [i] : [])), [steps.length - 1], id);
    assert.equal(steps[0]?.with?.['persist-credentials'], false, id);
    for (const s of steps) assert.ok(!s.run?.includes('${{'), `${id}: ${s.name}`);
  }
  assert.ok(!text.includes('secrets.'), 'no secret');
});

test('T0-RELEASE-WEEKLY acceptance 3: a failed read of the checks ends the publish step before it creates a release', () => {
  assert.deepEqual(flow.defaults, { run: { shell: 'bash' } });
  const run = flow.jobs['publish']!.steps.at(-1)!.run!;
  assert.ok(run.indexOf('requiredChecks') > 0 && run.indexOf('requiredChecks') < run.indexOf('gh release create'));
});
