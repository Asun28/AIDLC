// Card T0-CI-FACTS-TEST: the workflows produce the required checks of aidlc.config.json, the three push path lists agree
// and the test files the docs workflow runs exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { ProjectConfig } from '../../src/config.ts';
import { tmpDir } from '../infra/helpers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

type Job = { name?: string; strategy?: { matrix?: Record<string, unknown[]> }; steps?: Array<{ run?: string }> };
type Workflow = { on?: { push?: { paths?: string[]; 'paths-ignore'?: string[] } }; jobs?: Record<string, Job> };

const workflow = (dir: string, file: string): Workflow => YAML.parse(readFileSync(path.join(dir, '.github', 'workflows', file), 'utf8')) as Workflow;
const sorted = (list: string[] | undefined): string => JSON.stringify([...(list ?? [])].sort());

/** The check names a job produces: its `name`, else its id, followed by each matrix combination in parentheses. */
function checkNames(id: string, job: Job): string[] {
  let combos: string[][] = [[]];
  for (const values of Object.values(job.strategy?.matrix ?? {})) combos = combos.flatMap((c) => values.map((v) => [...c, String(v)]));
  return combos.map((c) => (c.length === 0 ? (job.name ?? id) : `${job.name ?? id} (${c.join(', ')})`));
}

/** The test files the docs workflow runs: the words of its steps that end in `.test.ts`. */
function docsTests(dir: string): string[] {
  const runs = Object.values(workflow(dir, 'docs-check.yml').jobs ?? {}).flatMap((job) => (job.steps ?? []).map((s) => s.run ?? ''));
  return runs.flatMap((r) => r.split(/\s+/).filter((w) => w.endsWith('.test.ts')));
}

/** Each disagreement between aidlc.config.json, the workflows under `<dir>/.github/workflows` and the files under `<dir>`. */
function ciFactProblems(dir: string): string[] {
  const problems: string[] = [];
  const files = readdirSync(path.join(dir, '.github', 'workflows')).filter((f) => /\.ya?ml$/.test(f));
  const produced = new Set(files.flatMap((f) => Object.entries(workflow(dir, f).jobs ?? {}).flatMap(([id, job]) => checkNames(id, job))));
  const config = ProjectConfig.parse(JSON.parse(readFileSync(path.join(dir, 'aidlc.config.json'), 'utf8')));
  for (const name of config.github.requiredChecks) if (!produced.has(name)) problems.push(`required check "${name}" is produced by no job`);
  const ignored = sorted(workflow(dir, 'ci.yml').on?.push?.['paths-ignore']);
  for (const [file, key] of [['aidlc-ci.yml', 'paths-ignore'], ['docs-check.yml', 'paths']] as const) {
    if (sorted(workflow(dir, file).on?.push?.[key]) !== ignored) problems.push(`${file} on.push.${key} differs from ci.yml on.push.paths-ignore`);
  }
  const named = docsTests(dir);
  if (named.length === 0) problems.push('docs-check.yml runs no test file');
  for (const rel of named) if (!existsSync(path.join(dir, rel))) problems.push(`docs-check.yml runs ${rel}, which does not exist`);
  return problems;
}

/** A copy of the workflows, aidlc.config.json and the docs test files, `from` replaced by `to` in `file`. */
function mutated(file: string, from: string | RegExp, to: string): string {
  const dir = tmpDir('aidlc-ci-facts-');
  for (const rel of ['.github/workflows', 'aidlc.config.json', ...docsTests(root)]) cpSync(path.join(root, rel), path.join(dir, rel), { recursive: true });
  const target = path.join(dir, '.github', 'workflows', file);
  const text = readFileSync(target, 'utf8');
  assert.notEqual(text.replace(from, to), text, `${file} holds ${String(from)}`);
  writeFileSync(target, text.replace(from, to));
  return dir;
}

test('T0-CI-FACTS-TEST acceptance 1 - the workflows produce each required check, the three push path lists agree and the docs test files exist [R1] [R2] [R3]', () => {
  assert.deepEqual(ciFactProblems(root), []);
});

test('T0-CI-FACTS-TEST acceptance 2 - each fixture copy with one fact broken gives exactly that problem [R4]', () => {
  const missing = 'tests/scenarios/t1-plan-missing.test.ts';
  const rows: Array<[string, string | RegExp, string, string]> = [
    ['aidlc-ci.yml', '  build-test:', '  build:', 'required check "build-test" is produced by no job'],
    ['ci.yml', 'node: [22]', 'node: [24]', 'required check "check (ubuntu-latest, 22)" is produced by no job'],
    ['aidlc-ci.yml', '      - specs/**\n', '', 'aidlc-ci.yml on.push.paths-ignore differs from ci.yml on.push.paths-ignore'],
    ['docs-check.yml', '      - specs/**\n', '', 'docs-check.yml on.push.paths differs from ci.yml on.push.paths-ignore'],
    ['docs-check.yml', 'tests/scenarios/t1-plan.test.ts', missing, `docs-check.yml runs ${missing}, which does not exist`],
    ['docs-check.yml', / tests\/\S+/g, '', 'docs-check.yml runs no test file'],
  ];
  for (const [file, from, to, problem] of rows) assert.deepEqual(ciFactProblems(mutated(file, from, to)), [problem], `${file}: ${String(from)}`);
});

test('T0-CI-FACTS-TEST acceptance 3 - a job produces one check for each combination of its matrix values, in key order [R1]', () => {
  assert.deepEqual(checkNames('j', { strategy: { matrix: { os: ['a', 'b'], node: [1, 2] } } }), ['j (a, 1)', 'j (a, 2)', 'j (b, 1)', 'j (b, 2)']);
});
