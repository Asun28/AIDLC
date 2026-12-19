// Card T0-INIT-CI-DEPENDENCY: the two Node workflows are written only into a package that lists aidlc and holds an npm lockfile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { initProject, type InitOptions } from '../../src/scaffold/init.ts';
import { loadEvals, runSuite } from '../../src/evals/runner.ts';
import { MockProvider } from '../../src/providers/mock.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { tmpDir } from '../infra/helpers.ts';

const CI = '.github/workflows/aidlc-ci.yml';
const EVALS = '.github/workflows/agent-evals.yml';
const SCANNERS = '.github/workflows/security-scanners.yml';
const R1 = 'aidlc is not a dependency in package.json: run npm i -D github:Asun28/AIDLC, commit package.json and package-lock.json, then run aidlc init again';
const R2 = 'no package-lock.json: run npm install, commit package-lock.json, then run aidlc init again';
const OPTIONS: Array<{ name: string; options: Partial<InitOptions> }> = [
  { name: 'no option', options: {} },
  { name: 'force', options: { force: true } },
  { name: 'dryRun', options: { dryRun: true } },
  { name: 'force and dryRun', options: { force: true, dryRun: true } },
];

/** A target holding `files`, each name mapped to its text. */
function target(files: Record<string, string>): string {
  const dir = tmpDir('aidlc-ci-dep-');
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), text);
  }
  return dir;
}

function assertSkipped(dir: string, report: { created: string[]; skipped: string[] }, reason: string, label: string): void {
  for (const rel of [CI, EVALS]) {
    assert.equal(existsSync(path.join(dir, rel)), false, `${label}: ${rel}`);
    assert.ok(report.skipped.includes(`${rel} (${reason})`), `${label}: ${rel} (${reason})`);
    assert.ok(!report.created.includes(rel), `${label}: ${rel} reported created`);
  }
}

test('acceptance 1: a package that does not list aidlc gets neither Node workflow, with each option [R1] [R3]', () => {
  for (const pkg of ['{"name":"app"}', '{"name":"app","devDependencies":"aidlc"}']) {
    for (const { name, options } of OPTIONS) {
      const dir = target({ 'package.json': pkg, 'package-lock.json': '{}' });
      const report = initProject({ target: dir, ...options });
      assertSkipped(dir, report, R1, `${pkg} ${name}`);
      assert.ok(report.created.includes(SCANNERS), `${pkg} ${name}: ${SCANNERS}`);
    }
  }
});

test('acceptance 2: a package that lists aidlc and holds an npm lockfile gets both Node workflows [R1] [R2]', () => {
  const cases: Array<Record<string, string>> = [
    { 'package.json': '{"devDependencies":{"aidlc":"github:Asun28/AIDLC"}}', 'package-lock.json': '{}' },
    { 'package.json': '{"dependencies":{"aidlc":"^0.1.0"}}', 'package-lock.json': '{}' },
    { 'package.json': '{"devDependencies":{"aidlc":"*"}}', 'npm-shrinkwrap.json': '{}' },
    { 'package.json': '{"name":"aidlc"}', 'package-lock.json': '{}' },
  ];
  for (const files of cases) {
    const dir = target(files);
    const report = initProject({ target: dir });
    for (const rel of [CI, EVALS]) {
      assert.ok(existsSync(path.join(dir, rel)), `${JSON.stringify(files)}: ${rel} not written`);
      assert.ok(report.created.includes(rel), `${JSON.stringify(files)}: ${rel} not reported`);
      assert.ok(!report.skipped.some((line) => line.startsWith(rel)), `${JSON.stringify(files)}: ${rel} skipped`);
    }
  }
});

test('acceptance 3: a package with only yarn.lock gets neither Node workflow [R2] [R3]', () => {
  for (const { name, options } of OPTIONS.slice(0, 3)) {
    const dir = target({ 'package.json': '{"devDependencies":{"aidlc":"*"}}', 'yarn.lock': '' });
    assertSkipped(dir, initProject({ target: dir, ...options }), R2, name);
  }
});

test('acceptance 4: an existing Node workflow stays as it is, reported in its one skip line [R3]', () => {
  for (const force of [false, true]) {
    const dir = target({ 'package.json': '{"name":"app"}', 'package-lock.json': '{}', [CI]: 'held\n', [EVALS]: 'held\n' });
    const report = initProject({ target: dir, force });
    for (const rel of [CI, EVALS]) {
      assert.equal(readFileSync(path.join(dir, rel), 'utf8'), 'held\n', `force ${force}: ${rel}`);
      assert.ok(report.skipped.includes(`${rel} (${R1})`), `force ${force}: ${rel} (${R1})`);
      assert.ok(!report.skipped.includes(rel), `force ${force}: bare ${rel}`);
    }
  }
});

// Card T0-INIT-PRESERVE-EVAL-SUITE: init adds no sample case to a target whose evals/ holds a top-level .json case file.
const SAMPLE = 'evals/example-regression.json';
const SUITE_SKIP = `${SAMPLE} (an eval suite exists)`;
const contains = (id: string, text: string) => JSON.stringify({ id, prompt: 'Check green.', checks: [{ type: 'contains', file: 'package.json', text }] });

/** What `aidlc evals run --skip-model --threshold 0.9` decides on `dir`, with `npm test` exiting `npmExit`. */
async function verdict(dir: string, npmExit: number) {
  const suite = await runSuite(loadEvals(path.join(dir, 'evals'), { protectedDirs: [] }), new MockProvider(), { cwd: dir, threshold: 0.9, skipModel: true, runner: scriptedRunner({ 'npm test': { exitCode: npmExit } }) });
  return { ids: suite.results.map((r) => r.id), failed: suite.results.filter((r) => !r.passed).map((r) => r.id), gate: suite.gate };
}

test('T0-INIT-PRESERVE-EVAL-SUITE 1: init keeps the case ids, failed ids and gate of a suite and reports the skipped sample, with each option', async () => {
  // c1 fails, c2-c9 pass: 8/9 fails the gate, and a passing sample would pass 9/10. With no test script a failing sample would fail 1/2.
  const nine = Object.fromEntries(['absent-marker', ...Array<string>(8).fill('myapp')].map((text, i) => [`evals/c${i + 1}.json`, contains(`c${i + 1}`, text)]));
  for (const [files, npmExit] of [[{ 'package.json': '{"name":"myapp","scripts":{"test":"node -e 0"}}', ...nine }, 0], [{ 'package.json': '{"name":"myapp"}', 'evals/custom.json': contains('custom', 'myapp') }, 1]] as const) {
    for (const { name, options } of OPTIONS) {
      const dir = target(files);
      const before = await verdict(dir, npmExit);
      const report = initProject({ target: dir, ...options });
      assert.deepEqual(await verdict(dir, npmExit), before, `${name}: verdict`);
      assert.ok(report.skipped.includes(SUITE_SKIP) && !report.created.includes(SAMPLE) && report.created.includes('evals/README.md'), `${name}: report`);
    }
  }
});

test('T0-INIT-PRESERVE-EVAL-SUITE 2: a customized sample stays, with force too; with no top-level .json in evals/ init writes the sample; an evals/ linked to itself stops init before its first write', () => {
  for (const force of [false, true]) {
    const dir = target({ [SAMPLE]: 'held\n' });
    assert.ok(initProject({ target: dir, force }).skipped.includes(SUITE_SKIP), `force ${force}`);
    assert.equal(readFileSync(path.join(dir, SAMPLE), 'utf8'), 'held\n', `force ${force}`);
  }
  for (const dir of [target({}), target({ 'evals/README.md': 'notes\n', 'evals/review/a.json': '{}' })]) assert.ok(initProject({ target: dir }).created.includes(SAMPLE) && existsSync(path.join(dir, SAMPLE)), dir);
  assert.ok(initProject({ target: target({ evals: 'a file\n' }), dryRun: true }).created.includes(SAMPLE), 'an evals file, dry run');
  const loop = target({});
  symlinkSync(path.join(loop, 'evals'), path.join(loop, 'evals'), 'junction');
  assert.throws(() => initProject({ target: loop }), { code: 'ELOOP' });
  assert.deepEqual(readdirSync(loop), ['evals'], 'a write before the stat');
});
