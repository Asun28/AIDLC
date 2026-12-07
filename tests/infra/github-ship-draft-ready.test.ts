// Card T1-SHIP-DRAFT-READY: the listing asks for isDraft, and ship marks a draft pull request ready after the CI gate and before the merge.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { mergeTokenPath } from '../../src/delivery/ship.ts';
import { GhProbe } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const HEAD = 'a'.repeat(40);
const FIELDS = 'number,state,headRefOid,baseRefName,mergedAt,url,isDraft';
const READY = 'gh pr ready 7 --repo o/r';
const T0 = Date.parse('2026-12-06T00:00:00.000Z');
const entry = (extra: Record<string, unknown> = {}) => ({ number: 7, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main', mergedAt: null, url: 'u7', ...extra });

/** A runner answering from `script` that records each call as the command and its arguments joined by one space. */
function recording(script: Record<string, Partial<ExecReceipt>>, onCall: (line: string) => void = () => {}) {
  const calls: string[] = [];
  const inner = scriptedRunner(script);
  const runner: SyncRunner = (command, args, options) => {
    calls.push([command, ...args].join(' '));
    onCall(calls.at(-1)!);
    return inner(command, args, options);
  };
  return { runner, calls };
}

/** The ship of Acceptance detail 1 on `listing`, with `ready` as the answer of gh pr ready. */
function shipOn(listing: unknown[], ready: Partial<ExecReceipt> = {}, mergeBy?: string, onCall?: (line: string) => void) {
  const root = tmpDir('aidlc-ghdraft-');
  const wt = path.join(root, 'wt', 'T1-A');
  [path.join(wt, '.review'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  const rec = recording({
    'gh api user -q .login': { stdout: 'alice\n' }, 'git add -A': {}, 'git diff --cached --quiet': { exitCode: 1 }, 'git commit': {}, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main': {}, 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: 'd'.repeat(40) + '\n' },
    'git merge-tree --write-tree HEAD': { stdout: 'e'.repeat(40) + '\n' }, 'git diff --name-only --diff-filter=U -z': { stdout: '' },
    'gh pr list': { stdout: JSON.stringify(listing) }, 'git push': {}, 'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr ready': ready, 'gh pr merge': {},
    'gh pr view': { stdout: JSON.stringify({ number: 7, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } }) },
  }, onCall);
  const ship = new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', sleep: () => {}, runner: rec.runner });
  const r = ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote', ...(mergeBy ? { mergeBy } : {}) });
  return { r, calls: rec.calls, lines: r.receipt.stdout.split('\n'), token: existsSync(mergeTokenPath(root, 'T1-A')) };
}

test('T1-SHIP-DRAFT-READY acceptance 1 - resolvePr reports an open draft, and both listing calls ask for isDraft', () => {
  const resolve = (e: unknown[]) => new GhProbe(scriptedRunner({ 'gh pr list': { stdout: JSON.stringify(e) } })).resolvePr('o/r', 'T1-A', 'main');
  const pr = { number: 7, url: 'u7', state: 'OPEN', headRefOid: HEAD, baseRefName: 'main', mergedAt: undefined };
  assert.deepEqual(resolve([entry({ isDraft: true })]), { pr, draft: true });
  assert.deepEqual(resolve([entry({ isDraft: false })]), { pr });
  assert.deepEqual(resolve([entry()]), { pr });
  const merged = resolve([entry({ state: 'MERGED', mergedAt: '2026-09-11T00:00:00Z', isDraft: true })]);
  assert.equal('draft' in merged, false, JSON.stringify(merged));
  const page = Array.from({ length: 100 }, (_, i) => entry({ number: i + 1, state: 'CLOSED' }));
  const rec = recording({ 'gh pr list': { stdout: JSON.stringify(page) } });
  new GhProbe(rec.runner).resolvePr('o/r', 'T1-A', 'main');
  const lists = rec.calls.filter((c) => c.startsWith('gh pr list'));
  assert.equal(lists.length, 2, lists.join('\n'));
  for (const l of lists) assert.equal(l.split(' ')[l.split(' ').indexOf('--json') + 1], FIELDS, l);
});

test('T1-SHIP-DRAFT-READY acceptance 2 - ship marks a draft pull request ready after the CI gate and before the merge, and only a draft', () => {
  const { r, calls } = shipOn([entry({ isDraft: true })]);
  assert.equal(r.outcome, 'merged', r.receipt.stdout);
  assert.equal(calls.filter((c) => c === READY).length, 1, calls.join('\n'));
  const lastRead = calls.findLastIndex((c) => c.startsWith('gh api repos/o/r/commits/'));
  const merge = calls.findIndex((c) => c.startsWith('gh pr merge 7'));
  assert.ok(lastRead >= 0 && lastRead < calls.indexOf(READY), calls.join('\n'));
  assert.ok(calls.indexOf(READY) < merge, calls.join('\n'));
  for (const listing of [[entry({ isDraft: false })], [entry()], []]) {
    const other = shipOn(listing);
    assert.equal(other.r.outcome, 'merged', other.r.receipt.stdout);
    assert.equal(other.calls.some((c) => c.startsWith('gh pr ready')), false, other.calls.join('\n'));
  }
});

test('T1-SHIP-DRAFT-READY acceptance 3 - a gh pr ready that fails or times out ends the ship before the merge', () => {
  for (const ready of [{ exitCode: 1, stderr: 'not allowed' }, { timedOut: true }, { exitCode: null }]) {
    const { r, calls, token } = shipOn([entry({ isDraft: true })], ready);
    const label = `${JSON.stringify(ready)}\n${r.receipt.stdout}`;
    assert.equal(r.outcome, 'merge-failed', label);
    assert.ok(r.sentinels.includes('[SHIP-MERGE-FAIL]'), label);
    assert.equal(r.prNumber, 7, label);
    assert.match(r.failureText ?? '', /gh pr ready/, label);
    if (ready.stderr) assert.match(r.failureText ?? '', /not allowed/, label);
    assert.equal(calls.some((c) => c.startsWith('gh pr merge')), false, label);
    assert.equal(token, false, label);
    assert.equal(r.receipt.stdout.includes('[SHIP-EFFECT-UNKNOWN]'), false, label);
  }
});

test('T1-SHIP-DRAFT-READY acceptance 4 - mergeBy is checked again after gh pr ready and before the merge', (t: TestContext) => {
  t.mock.timers.enable({ apis: ['Date'], now: T0 });
  const run = (mergeBy: string) => shipOn([entry({ isDraft: true })], {}, mergeBy, (line) => line.startsWith('gh pr ready') && t.mock.timers.tick(90_000));
  const a = run('2026-12-06T00:01:00.000Z');
  assert.equal(a.r.outcome, 'ci-timeout', a.r.receipt.stdout);
  assert.equal(a.lines[a.lines.indexOf('[SAGA-FAIL]') - 1], '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 7; gh pr ready exited 0', a.r.receipt.stdout);
  assert.equal(a.r.prNumber, 7);
  assert.equal(a.calls.filter((c) => c === READY).length, 1, a.calls.join('\n'));
  assert.equal(a.calls.some((c) => c.startsWith('gh pr merge')), false, a.calls.join('\n'));
  assert.equal(a.token, false);
  t.mock.timers.setTime(T0);
  const b = run('2026-12-06T00:00:00.000Z');
  assert.ok(b.lines.includes('[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:00.000Z reached before gh pr merge 7'), b.r.receipt.stdout);
  assert.equal(b.calls.some((c) => c.startsWith('gh pr ready')), false, b.calls.join('\n'));
  t.mock.timers.setTime(T0);
  const c = run('2999-01-01T00:00:00.000Z');
  assert.equal(c.r.outcome, 'merged', c.r.receipt.stdout);
  assert.ok(c.calls.indexOf(READY) >= 0 && c.calls.indexOf(READY) < c.calls.findIndex((l) => l.startsWith('gh pr merge 7')), c.calls.join('\n'));
});
