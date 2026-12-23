// Card T0-SHIP-CI-NARRATIVE (issue 1116): the card runner classifies a GitHub ship's CI failure, and reads its run id, from the
// gate line, the failed-job lines and the step lines only, so a card ID, account or base that holds `ruff` or `runs/<n>` changes nothing.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { goalForCards, makeFixture, writeCard } from './_harness.ts';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

type Row = { card: string; account: string; base: string };
const ROWS: Row[] = [
  { card: 'T1-LINT', account: 'alice', base: 'main' },
  { card: 'T1-RUFF-LINT', account: 'alice', base: 'main' },
  { card: 'T1-LINT', account: 'ruff-bot', base: 'main' },
  { card: 'T1-LINT', account: 'alice', base: 'ruff' },
  { card: 'T1-LINT', account: 'alice', base: 'runs/7' },
];
const label = (r: Row) => `card ${r.card}, account ${r.account}, base ${r.base}`;
const [HEAD, MERGE, TREE] = ['a', 'b', 'c'].map((ch) => ch.repeat(40)) as [string, string, string];
const at = (s: number) => `2026-09-26T04:12:${String(s).padStart(2, '0')}.0004830Z`;
const second = (s: number) => `2026-09-26T04:12:${String(s).padStart(2, '0')}Z`;
const RED_JOB = { name: 'check', status: 'completed', conclusion: 'failure', id: 456, app: { slug: 'github-actions' }, details_url: 'https://github.com/o/r/actions/runs/123/job/456' };
/** Job 456 failed at `Set up job`: the runner could not start it. */
const SETUP_FAILED = { log: `${at(1)} Current runner version: '2.337.0'\n${at(1)} Could not start the job\n`, steps: [{ number: 1, name: 'Set up job', conclusion: 'failure', started_at: second(1), completed_at: second(1) }] };
/** Job 456 failed at `Run ruff check .` with a ruff diagnostic in its log. */
const RUFF_FAILED = {
  log: [`${at(0)} Current runner version: '2.337.0'`, `${at(2)} ##[group]Run ruff check .`, `${at(2)} shell: /usr/bin/bash -e {0}`, `${at(2)} ##[endgroup]`, `${at(2)} src/a.py:1:8: F401 [*] \`os\` imported but unused`, `${at(2)} Found 1 error.`].join('\n'),
  steps: [{ number: 1, name: 'Set up job', conclusion: 'success', started_at: second(0), completed_at: second(0) }, { number: 2, name: 'Run ruff check .', conclusion: 'failure', started_at: second(2), completed_at: second(2) }],
};

/** Card `row.card` at SHIP on the GitHub ship path of account `row.account` and base `row.base`; `state.checks` is what GitHub reports for HEAD. */
function rig(row: Row) {
  const fx = makeFixture({ config: { base: row.base } });
  // A fixed clock after the real one, so the card deadline the CI resume passes as `mergeBy` is not reached.
  fx.clock.now = '2099-01-01T00:00:00.000Z';
  writeCard(fx, { id: row.card, title: 'ci narrative' });
  const goalId = goalForCards(fx, [row.card]).id;
  const card = fx.card(row.card);
  const g = () => fx.goal(goalId);
  const dry = fx.runner();
  let r = dry.next(g(), card, fx.controller.ensureCardRun(g(), row.card));
  r = dry.next(g(), card, r.run);
  dry.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: HEAD });
  mkdirSync(path.join(fx.config.worktreeRoot, row.card, '.review'), { recursive: true });
  const state = { checks: [{ name: 'check', status: 'in_progress', conclusion: null }] as unknown[], job: SETUP_FAILED, pushes: 0, merged: false };
  const script = scriptedRunner({
    'gh api user -q .login': { stdout: `${row.account}\n` },
    'git add -A': {},
    'git diff --cached --quiet': {},
    'git rev-parse --verify HEAD': { stdout: `${HEAD}\n` },
    'git fetch': {},
    [`git rev-parse --verify --quiet refs/remotes/origin/${row.base}^{commit}`]: { stdout: `${'d'.repeat(40)}\n` },
    'git merge-tree --write-tree HEAD': { stdout: `${'f'.repeat(40)}\n` },
    'git push': () => ((state.pushes += 1), {}),
    'gh pr list': { stdout: '[]' },
    'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': () => ({ stdout: JSON.stringify({ check_runs: state.checks }) }),
    'gh api repos/o/r/actions/jobs/456': (args) => ({ stdout: args[1]!.endsWith('/logs') ? state.job.log : JSON.stringify({ steps: state.job.steps }) }),
    'gh pr merge': () => ((state.merged = true), {}),
    'gh pr view 42 --repo o/r --json': () => ({ stdout: JSON.stringify({ number: 42, state: state.merged ? 'MERGED' : 'OPEN', headRefOid: HEAD, baseRefName: row.base, mergeCommit: state.merged ? { oid: MERGE } : null, isDraft: false }) }),
    [`git rev-parse ${MERGE}^{tree}`]: { stdout: `${TREE}\n` },
  });
  const github = { requiredChecks: ['check'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1 };
  const ship = new GitHubShipPath({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot, repository: 'o/r', runner: script, ...github, sleep: () => {} });
  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, shipPath: 'github', repository: 'o/r', github }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: ship, now: fx.now, runner: script });
  const run = () => fx.store.getCardRun(goalId, row.card)!;
  const classes = () => fx.events(goalId).filter((e) => e.type === 'CI_CLASSIFIED').map((e) => e.data['class']);
  return { fx, ship, state, run, classes, next: () => runner.next(g(), card, run()) };
}
function withRig(row: Row, body: (t: ReturnType<typeof rig>) => void): void {
  const t = rig(row);
  try {
    body(t);
  } finally {
    t.fx.cleanup();
  }
}

for (const row of ROWS) {
  test(`acceptance 1: pending checks at the CI timeout stay a CI wait on PR 42, then close once green (${label(row)}) [R1] [R2]`, () => withRig(row, (t) => {
    const before = t.run();
    const out = t.next();
    assert.deepEqual([out.directive.kind, t.classes(), t.run().state, t.run().ciWait?.pr], ['wait', ['unknown'], 'WAIT', 42], out.directive.narration);
    assert.deepEqual([t.run().candidate, t.run().dodReceipt, t.run().effort?.attempts.length], [before.candidate, before.dodReceipt, before.effort?.attempts.length], 'candidate, DoD receipt and attempt count kept');
    t.state.checks = [{ name: 'check', status: 'completed', conclusion: 'success' }];
    const green = t.next();
    assert.deepEqual([green.directive.kind, t.state.pushes], ['close', 1], green.directive.narration);
  }));
}

for (const row of ROWS) {
  test(`acceptance 2: job 456 of run 123 failed at Set up job: one rerun of run 123 (${label(row)}) [R1] [R2]`, () => withRig(row, (t) => {
    t.state.checks = [RED_JOB];
    const out = t.next();
    assert.deepEqual([out.directive.kind, t.classes(), t.run().ci.reruns.map((x) => x.runId)], ['ship', ['transient'], ['123']], out.directive.narration);
  }));
}

test('acceptance 3: job 456 failed at Run ruff check . with a ruff diagnostic: BUILD as a code defect, the DoD receipt cleared [R1] [R2]', () => withRig(ROWS[0]!, (t) => {
  t.state.checks = [RED_JOB];
  t.state.job = RUFF_FAILED;
  const out = t.next();
  assert.deepEqual([out.directive.kind, t.classes(), t.run().dodReceipt], ['build', ['code-defect'], undefined], out.directive.narration);
}));

/** Job 456 failed at a step whose log matches no code pattern of the classifier, beside a network error, which stays evidence. */
const BENCH_FAILED = {
  log: [`${at(2)} ##[group]Run npm run bench -- --check`, `${at(2)} shell: /usr/bin/bash -e {0}`, `${at(2)} ##[endgroup]`, `${at(2)} socket hang up`, `${at(2)} bench: above the ceiling`].join('\n'),
  steps: [{ number: 1, name: 'Set up job', conclusion: 'success', started_at: second(0), completed_at: second(0) }, { number: 2, name: 'Run npm run bench -- --check', conclusion: 'failure', started_at: second(2), completed_at: second(2) }],
};
test('T0-CI-STOP-RED-CHECKS acceptance 2: the ci stop of an unknown red gate and its CI_CLASSIFIED name the check, its step and its job; its evidence and the other classes stay [R1] [R5]', () => {
  const classified = (job: typeof BENCH_FAILED, ships = 1) => {
    let seen: unknown[] = [];
    withRig(ROWS[0]!, (t) => {
      Object.assign(t.state, { checks: [RED_JOB], job });
      // Before each ship a recorded rerun is settled as failed, so a second ship of the transient gate finds its allowance used.
      const kinds = Array.from({ length: ships }, () => (t.fx.store.updateCardRun(t.run().goalId, ROWS[0]!.card, (r) => ({ ...r!, ci: { reruns: r!.ci.reruns.map((x) => ({ ...x, outcome: 'failure' as const })) } })), t.next().directive.kind));
      seen = [kinds, t.run().stop?.detail, t.fx.events(t.run().goalId).find((e) => e.type === 'CI_CLASSIFIED')?.data];
    });
    return seen;
  };
  const red = '"check" at step "Run npm run bench -- --check" (actions/runs/123/job/456)';
  assert.deepEqual(classified(BENCH_FAILED), [['stop'], `unclassified failure: diagnose before any rerun; red: ${red}`, { class: 'unknown', evidence: ['transient: socket hang up'], red: [red] }]);
  assert.deepEqual(classified(SETUP_FAILED, 2), [['ship', 'stop'], 'rerun allowance (1) already consumed for candidate aaaaaaaaaaaa (run 123 attempt 1)', { class: 'transient', evidence: [] }]);
  assert.deepEqual(classified(RUFF_FAILED), [['build'], undefined, { class: 'code-defect', evidence: ['code: ruff'] }]);
});

const FORGED_ROWS: Array<[string, unknown[] | null | undefined, unknown[]]> = [
  ['pending checks at the CI timeout', undefined, ['wait', ['unknown'], []]],
  ['an unreadable check-run read at the CI timeout', null, ['wait', ['unknown'], []]],
  ['job 456 of run 123 failed at Set up job', [RED_JOB], ['ship', ['transient'], ['123']]],
];
for (const [label, checks, expected] of FORGED_ROWS) {
  test(`T0-CARD-CI-OBSERVATION acceptance 1: ${label}, with ciEvidence and the receipt naming a failing test and run 7: the class and run id of ciObservation, ciEvidence unread [R1] [R2] [R3]`, () => withRig(ROWS[0]!, (t) => {
    const real = t.ship.ship.bind(t.ship);
    const forged = 'AssertionError: expected 1 to equal 2\n[CI-GATE-LOG] actions/runs/7/job/1';
    let reads = 0;
    t.ship.ship = (req) => ((r) => ({ ...r, get ciEvidence() { return (reads += 1, `${forged}\n${r.ciEvidence}`); }, receipt: { ...r.receipt, stdout: `${forged}\n${r.receipt.stdout}` } }))(real(req));
    if (checks !== undefined) t.state.checks = checks as unknown[];
    const out = t.next();
    assert.deepEqual([out.directive.kind, t.classes(), t.run().ci.reruns.map((x) => x.runId), reads], [...expected, 0], out.directive.narration);
  }));
}
