// Card T1-SHIP-PUBLISH: GitHubShipPath.publish scans, pushes the scanned commit and opens a draft pull request; ship marks a draft ready after the CI gate.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath, type GitHubShipOptions } from '../../src/delivery/github-ship.ts';
import type { PublishResult, ShipRequest } from '../../src/delivery/ship.ts';
import { scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { GhProbe } from '../../src/probes/gh.ts';
import { tmpDir } from './helpers.ts';

const [HEAD, BASE_OID] = ['a'.repeat(40), 'd'.repeat(40)];
const RANGE = `${BASE_OID}..${HEAD}`;
const RESOLVE_REMOTE = 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}';
const SCAN = { command: ['scan', '--range={base}..{head}'], timeoutMs: 1000, findingExitCode: 2 };
const NO_SCAN = 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass';
const REQ: ShipRequest = { cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD };
type Script = Record<string, Partial<ExecReceipt>>;
const dirs: string[] = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const entry = (number: number, state: string, isDraft?: boolean) => ({ number, state, headRefOid: HEAD, baseRefName: 'main', ...(isDraft === undefined ? {} : { isDraft }) });
const listing = (...entries: unknown[]): Script => ({ 'gh pr list': { stdout: JSON.stringify(entries) } });

/** The entries of `runnerWith` (tests/infra/github-ship.test.ts:43-67) this file needs; each call is recorded as one string. */
function recording(overrides: Script = {}, throwOn?: string) {
  const calls: Array<{ line: string; args: string[] }> = [];
  const inner = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' }, 'git add -A': {}, 'git diff --cached --quiet': { exitCode: 1 }, 'git commit': {}, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main': {}, [RESOLVE_REMOTE]: { stdout: BASE_OID + '\n' }, 'git merge-tree --write-tree HEAD': { stdout: 'e'.repeat(40) + '\n' },
    'git diff --name-only --diff-filter=U -z': { stdout: '' }, scan: {}, 'git push': {}, 'gh pr list': { stdout: '[]' }, 'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' }, 'gh pr ready': {}, 'gh pr merge': {},
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr view': { stdout: JSON.stringify({ number: 7, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) }, ...overrides,
  });
  const runner: SyncRunner = (command, args, options) => {
    const line = [command, ...args].join(' ');
    calls.push({ line, args });
    return throwOn !== undefined && line.startsWith(throwOn) ? assert.fail(new Error('boom')) : inner(command, args, options);
  };
  return { runner, calls, lines: () => calls.map((c) => c.line) };
}

/** The fixture of tests/infra/github-ship.test.ts:33-41 (worktree T1-A) with a path built on `runner`. */
function pathWith(runner: SyncRunner, secretScan?: GitHubShipOptions['secretScan'], verdict?: object) {
  const root = tmpDir('aidlc-ghpub-');
  const wt = path.join(root, 'wt', 'T1-A');
  dirs.push(root);
  [path.join(wt, '.review'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  if (verdict) writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify(verdict));
  return { wt, path: new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', sleep: () => {}, runner, ...(secretScan ? { secretScan } : {}) }) };
}

test('T1-SHIP-PUBLISH acceptance 1 - publish scans the candidate, pushes that commit and opens a draft pull request with the title and body of ship, and runs nothing else', () => {
  const rec = recording();
  const { wt, path: ship } = pathWith(rec.runner, SCAN);
  const r = ship.publish!(REQ);
  assert.equal(r.ok, true, r.detail);
  assert.equal(r.prNumber, 42);
  assert.deepEqual(r.scan, { base: BASE_OID, head: HEAD });
  const lines = rec.lines();
  assert.equal(lines.length, 7, lines.join('\n'));
  assert.deepEqual(lines.slice(0, 2), ['gh api user -q .login', 'git rev-parse --verify HEAD']);
  const list = rec.calls[2]!.args;
  assert.deepEqual(list.slice(0, 10), ['pr', 'list', '--repo', 'o/r', '--state', 'all', '--head', 'T1-A', '--base', 'main']);
  assert.ok(list[10] === '--json' && list[11]!.split(',').includes('isDraft'), list.join(' '));
  assert.deepEqual(lines.slice(3, 6), [RESOLVE_REMOTE, `scan --range=${RANGE}`, `git push origin ${HEAD}:refs/heads/T1-A`]);
  const body = 'Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.';
  assert.deepEqual(rec.calls[6]!.args, ['pr', 'create', '--draft', '--repo', 'o/r', '--base', 'main', '--head', 'T1-A', '--title', 'feat: [T1-A]', '--body', body]);
  assert.deepEqual(readdirSync(path.join(wt, '.review')), []);
  assert.equal(ship.readMergeToken('T1-A'), undefined);
});

test('T1-SHIP-PUBLISH acceptance 2 - an open pull request is reused, draft or not, and none is created', () => {
  for (const isDraft of [true, false]) {
    const rec = recording(listing(entry(7, 'OPEN', isDraft)));
    const r = pathWith(rec.runner, SCAN).path.publish!(REQ);
    assert.deepEqual([r.ok, r.prNumber], [true, 7], r.detail);
    assert.ok(rec.lines().at(-1)!.startsWith('git push'), rec.lines().join('\n'));
    assert.ok(!rec.lines().some((l) => l.startsWith('gh pr create')), rec.lines().join('\n'));
  }
});

test('T1-SHIP-PUBLISH acceptance 3 - each refusal before the push returns ok false, pushes nothing and does not throw', () => {
  const rows: Array<[string, Script, { req?: Partial<ShipRequest>; scan?: GitHubShipOptions['secretScan'] | null; detail?: string; none?: true }]> = [
    ['local mode', {}, { req: { mode: 'local' }, none: true }],
    ['absent worktree', {}, { req: { cardId: 'T1-B' }, none: true }],
    ['no secretScan', {}, { scan: null, detail: NO_SCAN, none: true }],
    ['empty command', {}, { scan: { ...SCAN, command: [] }, detail: NO_SCAN, none: true }],
    ['no login', { 'gh api user -q .login': { exitCode: 4, stdout: '' } }, {}],
    ['no candidateSha', {}, { req: { candidateSha: undefined } }],
    ['HEAD not candidate', { 'git rev-parse --verify HEAD': { stdout: 'b'.repeat(40) + '\n' } }, {}],
    ['listing exit 1', { 'gh pr list': { exitCode: 1, stderr: 'HTTP 502' } }, {}],
    ['listing not JSON', { 'gh pr list': { stdout: 'not json' } }, {}],
    ['two open', listing(entry(7, 'OPEN'), entry(8, 'OPEN')), {}],
    ['merged', listing(entry(7, 'MERGED')), {}],
    ['closed', listing(entry(7, 'CLOSED')), {}],
    ['scan finding', { scan: { exitCode: 2 } }, { detail: `secret scan exit 2, the finding exit code, on ${RANGE}; nothing pushed` }],
    ['scan timeout', { scan: { timedOut: true } }, { detail: `secret scan unavailable: timed out after 1000 ms on ${RANGE}; nothing pushed` }],
  ];
  for (const [name, script, o] of rows) {
    const rec = recording(script);
    let r: PublishResult | undefined;
    assert.doesNotThrow(() => (r = pathWith(rec.runner, o.scan === null ? undefined : (o.scan ?? SCAN)).path.publish!({ ...REQ, ...o.req })), name);
    assert.equal(r!.ok, false, name);
    assert.ok(r!.detail.length > 0, name);
    if (o.detail !== undefined) assert.equal(r!.detail, o.detail, name);
    assert.ok(!('scan' in r!), name);
    assert.ok(!rec.lines().some((l) => l.startsWith('git push') || l.startsWith('gh pr create')), `${name}: ${rec.lines().join('\n')}`);
    if (o.none) assert.deepEqual(rec.lines(), [], name);
  }
});

test('T1-SHIP-PUBLISH acceptance 4 - a failed, timed-out or thrown push or create returns ok false, runs nothing after it and does not throw', () => {
  const rows: Array<[string, Script, string, string?]> = [
    ['push exit 1', { 'git push': { exitCode: 1, stderr: 'rejected' } }, 'git push'],
    ['push timedOut', { 'git push': { timedOut: true } }, 'git push'],
    ['push exitCode null', { 'git push': { exitCode: null } }, 'git push'],
    ['push throws', {}, 'git push', 'git push'],
    ['create exit 1', { 'gh pr create': { exitCode: 1, stderr: 'denied' } }, 'gh pr create'],
    ['create timedOut', { 'gh pr create': { timedOut: true } }, 'gh pr create'],
    ['create without number', { 'gh pr create': { stdout: 'created\n' } }, 'gh pr create'],
  ];
  for (const [name, script, call, throwOn] of rows) {
    const rec = recording(script, throwOn);
    let r: PublishResult | undefined;
    assert.doesNotThrow(() => (r = pathWith(rec.runner, SCAN).path.publish!(REQ)), name);
    assert.equal(r!.ok, false, name);
    assert.ok(r!.detail.includes(call), `${name}: ${r!.detail}`);
    assert.deepEqual(r!.scan, { base: BASE_OID, head: HEAD }, name);
    assert.ok(rec.lines().at(-1)!.startsWith(call), `${name}: ${rec.lines().join('\n')}`);
  }
});

test('T1-SHIP-PUBLISH acceptance 5 - resolvePr reports an open draft, and both listing calls ask for isDraft', () => {
  const resolve = (script: Script) => new GhProbe(recording(script).runner).resolvePr('o/r', 'T1-A', 'main');
  assert.equal(resolve(listing(entry(7, 'OPEN', true))).draft, true);
  for (const s of [listing(entry(7, 'OPEN', false)), listing(entry(7, 'OPEN')), listing(entry(7, 'MERGED', true))]) assert.ok(!('draft' in resolve(s)), JSON.stringify(s));
  const rec = recording(listing(...Array.from({ length: 100 }, (_, i) => entry(i + 1, 'CLOSED'))));
  new GhProbe(rec.runner).resolvePr('o/r', 'T1-A', 'main');
  const lists = rec.calls.filter((c) => c.line.startsWith('gh pr list')).map((c) => c.args);
  assert.equal(lists.length, 2);
  for (const args of lists) assert.ok(args[args.indexOf('--json') + 1]!.split(',').includes('isDraft'), args.join(' '));
});

/** A ship of detail 2: no scan, a pass verdict for HEAD, green check runs. */
const shipWith = (script: Script) => {
  const rec = recording(script);
  const { path: ship } = pathWith(rec.runner, undefined, { verdict: 'pass', reasons: [], sha: HEAD });
  return { r: ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' }), lines: rec.lines(), ship };
};

test('T1-SHIP-PUBLISH acceptance 6 - ship marks a draft pull request ready after the CI gate and before the merge, and only a draft', () => {
  const { r, lines } = shipWith(listing(entry(7, 'OPEN', true)));
  assert.equal(r.outcome, 'merged', r.receipt.stdout);
  const ready = lines.indexOf('gh pr ready 7 --repo o/r');
  const lastCheck = lines.findLastIndex((l) => l.startsWith('gh api repos/o/r/commits/'));
  assert.ok(lastCheck >= 0 && ready > lastCheck, lines.join('\n'));
  assert.ok(ready < lines.findIndex((l) => l.startsWith('gh pr merge 7')), lines.join('\n'));
  for (const s of [listing(entry(7, 'OPEN', false)), listing(entry(7, 'OPEN')), listing()]) assert.ok(!shipWith(s).lines.some((l) => l.startsWith('gh pr ready')), JSON.stringify(s));
});

test('T1-SHIP-PUBLISH acceptance 7 - a gh pr ready that fails or times out ends the ship before the merge', () => {
  for (const ready of [{ exitCode: 1, stderr: 'not allowed' }, { timedOut: true }, { exitCode: null }]) {
    const { r, lines, ship } = shipWith({ ...listing(entry(7, 'OPEN', true)), 'gh pr ready': ready });
    const name = JSON.stringify(ready);
    assert.equal(r.outcome, 'merge-failed', name);
    assert.ok(r.sentinels.includes('[SHIP-MERGE-FAIL]'), name);
    assert.equal(r.prNumber, 7, name);
    assert.ok(r.failureText!.includes('gh pr ready'), `${name}: ${r.failureText}`);
    if (ready.stderr) assert.ok(r.failureText!.includes('not allowed'), `${name}: ${r.failureText}`);
    assert.ok(!lines.some((l) => l.startsWith('gh pr merge')), name);
    assert.equal(ship.readMergeToken('T1-A'), undefined, name);
    assert.ok(!r.receipt.stdout.includes('[SHIP-EFFECT-UNKNOWN]'), name);
  }
});
