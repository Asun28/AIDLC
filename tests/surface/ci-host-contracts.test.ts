// Card T0-CI-HOST-CONTRACT-EVIDENCE (issue 1110): the required Ubuntu check job runs each host contract; elsewhere it skips with its platform.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { REQUIRE_HOST_CONTRACTS, skipHostContract } from '../infra/helpers.ts';

test('T0-CI-HOST-CONTRACT-EVIDENCE acceptance 1: a host-contract skip names the platform and the reason, and fails where the variable is 1', () => {
  const skips: string[] = [];
  const t = { skip: (message: string) => void skips.push(message) };
  skipHostContract(t, 'no listing', {});
  skipHostContract(t, 'no listing', { [REQUIRE_HOST_CONTRACTS]: '0' });
  assert.throws(() => skipHostContract(t, 'no listing', { [REQUIRE_HOST_CONTRACTS]: '1' }), { message: `${REQUIRE_HOST_CONTRACTS}=1: this host contract must run, not skip (${process.platform}: no listing)` });
  assert.deepEqual(skips, [`${process.platform}: no listing`, `${process.platform}: no listing`]);
});

/** `<path>=<value>` of each key under `node` that is the variable; the parser resolves aliases, so a reused mapping counts twice. */
function setters(node: unknown, at: string): string[] {
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([key, value]) => (key === REQUIRE_HOST_CONTRACTS ? [`${at}=${String(value)}`] : setters(value, `${at}/${key}`)));
}

test('T0-CI-HOST-CONTRACT-EVIDENCE acceptance 2: of all workflows only the env of the npm test step of the ci.yml check job sets the variable, to 1, and names it', () => {
  const dir = path.join(import.meta.dirname, '..', '..', '.github', 'workflows');
  const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).map((f) => [f, readFileSync(path.join(dir, f), 'utf8')] as const);
  assert.deepEqual(files.flatMap(([f, text]) => setters(YAML.parse(text), f)), ['ci.yml/jobs/check/steps/5/env=1']);
  assert.deepEqual((YAML.parse(files.find(([f]) => f === 'ci.yml')![1]) as { jobs: { check: { steps: unknown[] } } }).jobs.check.steps[5], { run: 'npm test', env: { [REQUIRE_HOST_CONTRACTS]: '1' } });
  assert.deepEqual(files.flatMap(([f, text]) => text.split(REQUIRE_HOST_CONTRACTS).slice(1).map(() => f)), ['ci.yml'], 'a $GITHUB_ENV write or an expression names it too');
});
