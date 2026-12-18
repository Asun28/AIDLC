// Card T0-INIT-CI-DEPENDENCY: the two Node workflows are written only into a package that lists aidlc and holds an npm lockfile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { initProject, type InitOptions } from '../../src/scaffold/init.ts';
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
