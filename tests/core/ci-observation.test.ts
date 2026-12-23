// Issue 1116: a typed CI observation gets the class and evidence of the lines the GitHub ship path prints for the same records.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyCiFailure, classifyCiObservation, gateChecksPayload, gateStepPayload, type CiObservation } from '../../src/core/ci-policy.ts';
import { redChecks } from '../../src/core/ci-red-checks.ts';

type Options = Parameters<typeof classifyCiFailure>[2];
/** The `ciEvidence` lines `GitHubShipPath` prints for `o`, with a step line for each job as for a record it read (src/delivery/github-ship.ts), classified as the card runner reads them. */
function printed(o: CiObservation, options: Options = {}): ReturnType<typeof classifyCiFailure> {
  const gate = `${o.gate === 'red' ? '[CI-GATE-RED]' : `[CI-GATE-TIMEOUT] ${o.checks.length} pending checks:`} ${gateChecksPayload(o.checks)}`;
  const lines = [gate, ...o.jobs.flatMap((j) => [`[CI-GATE-LOG] actions/runs/${j.run}/job/${j.job}${j.excerpt ? '' : ' log unavailable'}`, ...(j.excerpt ?? [])]), ...o.jobs.map((j) => `[CI-GATE-STEP] ${gateStepPayload(j.check, j.job, j.step)}`)];
  return classifyCiFailure([{ name: 'ship-ci-gate', aggregate: true, conclusion: o.gate === 'red' ? 'failure' : 'timed_out', logExcerpt: lines.join('\n') }], undefined, options);
}
const red = (name: string, conclusion = 'failure') => ({ name, status: 'completed', conclusion });
const job = (check: string, step: string | null, excerpt?: string[]) => ({ check, run: '123', job: '456', step: step === null ? null : { number: 2, name: step, conclusion: 'failure' }, ...(excerpt ? { excerpt } : {}) });
/** Case `label` of `card`: the observation and its printed lines both get class `cls` and the same evidence, and its `failedJobs` are `failed`. */
const parity = (card: string, [label, obs, cls, failed, options, printedCls = cls]: Case) => test(`${card} acceptance 1: ${label} is ${cls}; its printed lines are ${printedCls}`, () => {
  const [got, text] = [classifyCiObservation(obs, options), printed(obs, options)];
  assert.deepEqual([got.class, text.class, got.evidence, got.failedJobs], [cls, printedCls, text.evidence, failed]);
});
type Case = [string, CiObservation, string, string[], Options?, string?];
const CASES: Case[] = [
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
const POLICY: Case[] = [
  ['a red check whose job failed at Set up job', { gate: 'red', checks: [red('build')], jobs: [job('build', 'Set up job')] }, 'transient', ['build']],
  ['a startup_failure with no job record', { gate: 'red', checks: [red('build', 'startup_failure')], jobs: [] }, 'transient', ['build']],
  ['guard sweep: a STARTUP_FAILURE in capitals', { gate: 'red', checks: [red('build', 'STARTUP_FAILURE')], jobs: [] }, 'transient', ['build']],
  ['a failed step listed in transientSteps', { gate: 'red', checks: [red('build')], jobs: [job('build', 'Run npm ci')] }, 'transient', ['build'], { transientSteps: ['Run npm ci'] }],
  ['a startup_failure beside a pending check at the timeout', { gate: 'timeout', checks: [red('build', 'startup_failure'), { name: 'e2e', status: 'in_progress', conclusion: null }], jobs: [] }, 'transient', ['build']],
  ['a project step beside a network error', { gate: 'red', checks: [red('build')], jobs: [job('build', 'Run npm test', ['socket hang up'])] }, 'unknown', ['build']],
  ['a job whose listed step succeeded', { gate: 'red', checks: [red('build')], jobs: [{ ...job('build', null), step: { number: 1, name: 'Set up job', conclusion: 'success' } }] }, 'unknown', ['build']],
  ['a second red check with no evidence', { gate: 'red', checks: [red('build'), red('lint')], jobs: [job('build', 'Set up job')] }, 'unknown', ['build', 'lint']],
  ['a required skipped check beside a startup_failure', { gate: 'red', checks: [red('required', 'skipped'), red('build', 'startup_failure')], jobs: [] }, 'unknown', ['required', 'build']],
  ['two red checks of one name and one job at Set up job', { gate: 'red', checks: [red('build'), red('build')], jobs: [job('build', 'Set up job')] }, 'unknown', ['build', 'build']],
  ['a blank name with startup_failure', { gate: 'red', checks: [red(' ', 'startup_failure')], jobs: [] }, 'unknown', [' ']],
  ['a completed red check with no conclusion, its job at Set up job', { gate: 'red', checks: [{ name: 'build', status: 'completed', conclusion: null }], jobs: [job('build', 'Set up job')] }, 'unknown', ['build']],
  ['one red check with two job records, one at Set up job', { gate: 'red', checks: [red('build')], jobs: [job('build', 'Set up job'), { ...job('build', 'Run tests'), job: '789' }] }, 'unknown', ['build'], undefined, 'transient'],
];
POLICY.forEach((c) => parity('T0-CI-OBSERVATION-POLICY', c));
const [SCAN, INSTALL] = ['Gitleaks (committed history)', 'Install gitleaks (pinned version, checksum verified)'];
const scanAt = (step: string, excerpt = ['curl: (22) The requested URL returned error: 504']) => job(SCAN, step, excerpt);
const SCANS: Case[] = [
  ['a scan check red at its install step', { gate: 'red', checks: [red(SCAN)], jobs: [scanAt(INSTALL)] }, 'unknown', [SCAN]],
  ['a scan check red at its install step with no setup step listed', { gate: 'red', checks: [red(SCAN)], jobs: [scanAt(INSTALL)] }, 'security', [SCAN], { scanSetupSteps: [] }],
  ['a scan check red at its install step beside scanner output', { gate: 'red', checks: [red(SCAN)], jobs: [scanAt(INSTALL, ['WRN leaks found: 2'])] }, 'security', [SCAN]],
  ['a scan check red at its scan step', { gate: 'red', checks: [red(SCAN)], jobs: [scanAt('Scan committed history')] }, 'security', [SCAN]],
  ['two red scan checks of one name at the install step', { gate: 'red', checks: [red(SCAN), red(SCAN)], jobs: [scanAt(INSTALL)] }, 'security', [SCAN, SCAN]],
  ['a failed scan check at its install step in a timeout', { gate: 'timeout', checks: [red(SCAN)], jobs: [scanAt(INSTALL)] }, 'security', [SCAN]],
  ['a scan check at its install step beside a blank check', { gate: 'red', checks: [red(SCAN), red(' ')], jobs: [scanAt(INSTALL)] }, 'security', [SCAN, ' ']],
  ['a scan check at its install step numbered 0', { gate: 'red', checks: [red(SCAN)], jobs: [{ ...scanAt(INSTALL), step: { number: 0, name: INSTALL, conclusion: 'failure' } }] }, 'security', [SCAN]],
  ['a scan check at its install step, job id 0456', { gate: 'red', checks: [red(SCAN)], jobs: [{ ...scanAt(INSTALL), job: '0456' }] }, 'security', [SCAN]],
  ['a scan check at its install step beside a step with a blank name', { gate: 'red', checks: [red(SCAN), red('build')], jobs: [scanAt(INSTALL), { ...job('build', null), step: { number: 2, name: ' ', conclusion: 'failure' } }] }, 'security', [SCAN, 'build']],
  ['a scan check at its install step beside a step that succeeded', { gate: 'red', checks: [red(SCAN), red('build')], jobs: [scanAt(INSTALL), { ...job('build', null), step: { number: 1, name: 'Set up job', conclusion: 'success' } }] }, 'security', [SCAN, 'build']],
  ['a scan check at its install step beside a job of a blank check', { gate: 'red', checks: [red(SCAN)], jobs: [scanAt(INSTALL), job(' ', 'Run x')] }, 'security', [SCAN]],
  ['a scan check at its install step beside a red check in progress', { gate: 'red', checks: [red(SCAN), { name: 'build', status: 'in_progress', conclusion: 'failure' }], jobs: [scanAt(INSTALL)] }, 'security', [SCAN, 'build']],
  ['a scan check at its install step beside a check that passed', { gate: 'red', checks: [red(SCAN), red('docs', 'success')], jobs: [scanAt(INSTALL)] }, 'security', [SCAN, 'docs']],
  ['guard sweep: a scan check at its install step, job id 456x', { gate: 'red', checks: [red(SCAN)], jobs: [{ ...scanAt(INSTALL), job: '456x' }] }, 'security', [SCAN]],
  ['guard sweep: a scan check at its install step numbered 1.5', { gate: 'red', checks: [red(SCAN)], jobs: [{ ...scanAt(INSTALL), step: { number: 1.5, name: INSTALL, conclusion: 'failure' } }] }, 'security', [SCAN]],
  ['guard sweep: a scan check at its install step beside a check that passed in capitals', { gate: 'red', checks: [red(SCAN), red('docs', 'SUCCESS')], jobs: [scanAt(INSTALL)] }, 'security', [SCAN, 'docs']],
];
SCANS.forEach((c) => parity('T0-CI-OBSERVATION-SCAN', c));
const UNREAD: CiObservation = { gate: 'red', checks: [red(SCAN), red('build')], jobs: [scanAt(INSTALL), { ...job('build', null), job: '0789' }] };
const unreadLines = [`[CI-GATE-RED] ${gateChecksPayload(UNREAD.checks)}`, '[CI-GATE-LOG] actions/runs/123/job/456', ...UNREAD.jobs[0]!.excerpt!, '[CI-GATE-LOG] actions/runs/123/job/0789 log unavailable', `[CI-GATE-STEP] ${gateStepPayload(SCAN, '456', UNREAD.jobs[0]!.step)}`];
test('T0-CI-OBSERVATION-SCAN acceptance 2: beside job 0789, whose record was not read, a scan check at its install step is security; the lines printed for it, with no step line for that job, are unknown', () => {
  const text = classifyCiFailure([{ name: 'ship-ci-gate', aggregate: true, conclusion: 'failure', logExcerpt: unreadLines.join('\n') }]);
  assert.deepEqual([classifyCiObservation(UNREAD), text].map((r) => [r.class, r.evidence]), [['security', [`security: ${SCAN}`]], ['unknown', [`scan-setup: ${JSON.stringify(SCAN)} failed at ${JSON.stringify(INSTALL)} before its scan`]]]);
});
/** 80 characters, the last one a surrogate pair. */
const LONG = `${'x'.repeat(79)}\u{1f600}`;
const RED_ROWS: Array<[string, CiObservation, string[]]> = [
  ['one check with its failed step', { gate: 'red', checks: [red('bench')], jobs: [job('bench', 'Run bench')] }, ['"bench" at step "Run bench" (actions/runs/123/job/456)']],
  ['a job record with no failed step', { gate: 'red', checks: [red('bench')], jobs: [job('bench', null)] }, ['"bench" at an unknown step (actions/runs/123/job/456)']],
  ['a job record with a blank step name', { gate: 'red', checks: [red('bench')], jobs: [job('bench', ' ')] }, ['"bench" at an unknown step (actions/runs/123/job/456)']],
  ['five checks, one with a job record', { gate: 'red', checks: ['a', 'b', 'c', 'd', 'bench'].map((n) => red(n)), jobs: [job('bench', 'Run bench')] }, ['"a"', '"b"', '"c"', '"d"', '"bench" at step "Run bench" (actions/runs/123/job/456)']],
  ['two checks of one name and one job record', { gate: 'red', checks: [red('bench'), red('bench')], jobs: [job('bench', 'Run bench')] }, ['"bench"', '"bench"']],
  ['one check and two job records of its name', { gate: 'red', checks: [red('bench')], jobs: [job('bench', 'Run bench'), { ...job('bench', 'Run lint'), job: '789' }] }, ['"bench"']],
  ['seven checks', { gate: 'red', checks: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => red(n)), jobs: [] }, ['"a"', '"b"', '"c"', '"d"', '"e"', '2 more']],
  ['a check name of 81 characters and a step name of 80', { gate: 'red', checks: [red(LONG + 'y')], jobs: [job(LONG + 'y', LONG)] }, [`"${LONG}"... at step "${LONG}" (actions/runs/123/job/456)`]],
  ['names with a quote, a line end, control and format characters and both separators', { gate: 'red', checks: [red('a"\n\x7f\x9b')], jobs: [job('a"\n\x7f\x9b', '\u202eb\u2028\u2029\u{e0001}')] }, ['"a\\"\\n\\u007f\\u009b" at step "\\u202eb\\u2028\\u2029\\udb40\\udc01" (actions/runs/123/job/456)']],
  ['a red check at the CI timeout', { gate: 'timeout', checks: [red('bench')], jobs: [job('bench', 'Run bench')] }, []],
];
for (const [label, obs, want] of RED_ROWS) test(`T0-CI-STOP-RED-CHECKS acceptance 1: redChecks of ${label} [R2] [R3] [R4] [R5]`, () => assert.deepEqual(redChecks(obs), want));
