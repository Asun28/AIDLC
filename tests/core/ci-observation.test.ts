// Issue 1116: a typed CI observation gets the class and evidence of the lines the GitHub ship path prints for the same records.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyCiFailure, classifyCiObservation, gateChecksPayload, gateStepPayload, type CiObservation } from '../../src/core/ci-policy.ts';

/** The `ciEvidence` lines `GitHubShipPath` prints for `o`, with a step line for each job as for a record it read (src/delivery/github-ship.ts), classified as the card runner reads them. */
function printed(o: CiObservation): ReturnType<typeof classifyCiFailure> {
  const gate = `${o.gate === 'red' ? '[CI-GATE-RED]' : `[CI-GATE-TIMEOUT] ${o.checks.length} pending checks:`} ${gateChecksPayload(o.checks)}`;
  const lines = [gate, ...o.jobs.flatMap((j) => [`[CI-GATE-LOG] actions/runs/${j.run}/job/${j.job}${j.excerpt ? '' : ' log unavailable'}`, ...(j.excerpt ?? [])]), ...o.jobs.map((j) => `[CI-GATE-STEP] ${gateStepPayload(j.check, j.job, j.step)}`)];
  return classifyCiFailure([{ name: 'ship-ci-gate', aggregate: true, conclusion: o.gate === 'red' ? 'failure' : 'timed_out', logExcerpt: lines.join('\n') }]);
}
const red = (name: string, conclusion = 'failure') => ({ name, status: 'completed', conclusion });
const job = (check: string, step: string | null, excerpt?: string[]) => ({ check, run: '123', job: '456', step: step === null ? null : { number: 2, name: step, conclusion: 'failure' }, ...(excerpt ? { excerpt } : {}) });
/** Case `label` of `card`: the observation and its printed lines both get class `cls` and the same evidence, and its `failedJobs` are `failed`. */
const parity = (card: string, [label, obs, cls, failed]: [string, CiObservation, string, string[]]) => test(`${card} acceptance 1: ${label} is ${cls}, as its printed lines are`, () => {
  const [got, text] = [classifyCiObservation(obs), printed(obs)];
  assert.deepEqual([got.class, text.class, got.evidence, got.failedJobs], [cls, cls, text.evidence, failed]);
});
const CASES: Array<[string, CiObservation, string, string[]]> = [
  ['pending checks at the timeout, a name holding RUFF', { gate: 'timeout', checks: [{ name: 'T1-RUFF-LINT', status: 'in_progress', conclusion: null }], jobs: [] }, 'unknown', []],
  ['finished and pending checks at the timeout', { gate: 'timeout', checks: [red('a', 'success'), red('b', 'neutral'), red('c', 'skipped'), red('d'), { name: 'e', status: 'queued', conclusion: null }], jobs: [] }, 'unknown', ['d']],
  ['a red check and its failed step named for ruff, no excerpt', { gate: 'red', checks: [red('ruff')], jobs: [job('ruff', 'Run ruff check .')] }, 'unknown', ['ruff']],
  ['a ruff diagnostic beside a network error in the excerpt', { gate: 'red', checks: [red('lint')], jobs: [job('lint', 'Run ruff check .', ['src/a.py:1:8: F401 imported but unused', 'ruff: Found 1 error.', 'socket hang up'])] }, 'code-defect', ['lint']],
  ['FAIL in the excerpt of one job and tests in the next', { gate: 'red', checks: [red('a'), red('b')], jobs: [job('a', 'Run a', ['FAIL']), job('b', 'Run b', ['tests'])] }, 'unknown', ['a', 'b']],
  ['a failed check named for a secret scan beside a failing test', { gate: 'red', checks: [red('gitleaks'), red('test')], jobs: [job('test', 'Run npm test', ['AssertionError: expected 1 to equal 2'])] }, 'security', ['gitleaks', 'test']],
  ['scanner output in the excerpt of another check', { gate: 'red', checks: [red('build')], jobs: [job('build', 'Run scan', ['WRN leaks found: 2'])] }, 'security', ['build']],
  ['a required secret scan that was skipped', { gate: 'red', checks: [red('gitleaks', 'skipped')], jobs: [] }, 'unknown', ['gitleaks']],
  ['guard sweep: an indented scanner line of 90 characters', { gate: 'red', checks: [red('build')], jobs: [job('build', 'Run scan', [`  RuleID: ${'a'.repeat(82)}`])] }, 'security', ['build']],
  ['guard sweep: a scan check named as the scanner line of its excerpt', { gate: 'red', checks: [red('RuleID: security')], jobs: [job('RuleID: security', 'Run scan', ['RuleID: security'])] }, 'security', ['RuleID: security']],
];
CASES.forEach((c) => parity('T0-CI-OBSERVATION-CONTRACT', c));
const RULE_ID: CiObservation = { gate: 'red', checks: [red('a'), red('b')], jobs: [job('a', 'Run a', ['RuleID:']), job('b', 'Run b', ['ok'])] };
test('T0-CI-OBSERVATION-CONTRACT acceptance 2: `RuleID:` ending one excerpt is unknown with no evidence; on its printed lines the next job header completes a scanner hit', () => assert.deepEqual([classifyCiObservation(RULE_ID), printed(RULE_ID)].map((r) => [r.class, r.evidence]), [['unknown', []], ['security', ['security: RuleID:\n[CI-GATE-LOG]']]]));
