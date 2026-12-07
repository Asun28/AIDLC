// Card T1-SHIP-RESUME-DRAFT-READY: the retained pull request view asks for isDraft, and resumeCi marks a draft ready before the merge.
import { test, after, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { mergeTokenPath } from '../../src/delivery/ship.ts';
import { GhProbe } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const HEAD = 'a'.repeat(40);
const VIEW = 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft';
const READY = 'gh pr ready 42 --repo o/r';
const T0 = Date.parse('2026-12-06T00:00:00.000Z');
const view = (extra: Record<string, unknown>): Partial<ExecReceipt> => ({ stdout: JSON.stringify({ number: 42, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main', ...extra }) });
const roots: string[] = [];
after(() => roots.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** The resume of Acceptance detail 1: `first` is the first view, `ready` the answer of gh pr ready; each call is recorded. */
function resumeOn(first: Record<string, unknown>, ready: Partial<ExecReceipt> = {}, mergeBy?: string, onCall: (line: string) => void = () => {}) {
  const root = tmpDir('aidlc-ghresume-');
  roots.push(root);
  const wt = path.join(root, 'wt', 'T1-A');
  [path.join(wt, '.review'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  const scripted = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' }, 'git add -A': {}, 'git diff --cached --quiet': {}, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr view 42': {}, 'gh pr ready': ready, 'gh pr merge': {},
  });
  const queue = [view(first), view({ state: 'MERGED' })];
  const calls: string[] = [];
  const runner: SyncRunner = (command, args, options) => {
    calls.push([command, ...args].join(' '));
    onCall(calls.at(-1)!);
    const q = calls.at(-1)!.startsWith('gh pr view 42 --repo o/r --json number') ? (queue.length > 1 ? queue.shift() : queue[0]) : undefined;
    return { ...scripted(command, args, options), ...q };
  };
  const p = new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', sleep: () => {}, runner });
  const r = p.resumeCi({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD, ...(mergeBy ? { mergeBy } : {}) }, 42);
  return { r, calls, lines: r.receipt.stdout.split('\n'), token: existsSync(mergeTokenPath(root, 'T1-A')) };
}

test('T1-SHIP-RESUME-DRAFT-READY acceptance 1 - the retained pull request view asks for isDraft, and a resume marks a draft ready after the CI gate and before the merge, and only a draft', () => {
  const probe = (isDraft: boolean) => new GhProbe(scriptedRunner({ [VIEW]: view({ isDraft }) }));
  const pr = probe(true).prView('o/r', 42);
  assert.equal('draft' in pr || 'isDraft' in pr, false, JSON.stringify(pr));
  assert.deepEqual(probe(true).prViewDraft('o/r', 42), { pr, draft: true });
  assert.deepEqual(probe(false).prViewDraft('o/r', 42), { pr: probe(false).prView('o/r', 42) });
  assert.equal('draft' in probe(false).prViewDraft('o/r', 42), false);
  const { r, calls } = resumeOn({ isDraft: true });
  assert.equal(r.outcome, 'merged', r.receipt.stdout);
  const reads = [calls.findIndex((c) => c.startsWith('gh api repos/o/r/commits/')), calls.findLastIndex((c) => c.startsWith('gh api repos/o/r/commits/'))];
  const merge = calls.findIndex((c) => c.startsWith('gh pr merge 42'));
  const views = calls.flatMap((c, i) => (c === VIEW ? [i] : []));
  assert.ok(views.length === 2 && views[0]! < reads[0]! && views[1]! > merge && merge >= 0, calls.join('\n'));
  assert.equal(calls.filter((c) => c === READY).length, 1, calls.join('\n'));
  assert.ok(reads[1]! < calls.indexOf(READY) && calls.indexOf(READY) < merge, calls.join('\n'));
  for (const first of [{ isDraft: false }, {}]) {
    const other = resumeOn(first);
    assert.equal(other.r.outcome, 'merged', other.r.receipt.stdout);
    assert.equal(other.calls.some((c) => c.startsWith('gh pr ready')), false, other.calls.join('\n'));
  }
  const merged = resumeOn({ state: 'MERGED', isDraft: true });
  assert.equal(merged.r.outcome, 'merged', merged.r.receipt.stdout);
  assert.equal(merged.calls.some((c) => c.startsWith('gh api repos/o/r/commits') || c.startsWith('gh pr ready')), false, merged.calls.join('\n'));
});

test('T1-SHIP-RESUME-DRAFT-READY acceptance 2 - a gh pr ready of a resume that fails or times out ends the resume before the merge', () => {
  for (const ready of [{ exitCode: 1, stderr: 'not allowed' }, { timedOut: true }, { exitCode: null }]) {
    const { r, calls, token } = resumeOn({ isDraft: true }, ready);
    const label = `${JSON.stringify(ready)}\n${r.receipt.stdout}`;
    assert.equal(r.outcome, 'merge-failed', label);
    assert.ok(r.sentinels.includes('[SHIP-MERGE-FAIL]'), label);
    assert.equal(r.prNumber, 42, label);
    assert.match(r.failureText ?? '', /gh pr ready/, label);
    if (ready.stderr) assert.match(r.failureText ?? '', /not allowed/, label);
    assert.equal(calls.some((c) => c.startsWith('gh pr merge')), false, label);
    assert.equal(token, false, label);
    assert.equal(r.receipt.stdout.includes('[SHIP-EFFECT-UNKNOWN]'), false, label);
  }
});

test('T1-SHIP-RESUME-DRAFT-READY acceptance 3 - a resume checks mergeBy again after gh pr ready and before the merge', (t: TestContext) => {
  t.mock.timers.enable({ apis: ['Date'], now: T0 });
  const run = (mergeBy: string) => resumeOn({ isDraft: true }, {}, mergeBy, (line) => line.startsWith('gh pr ready') && t.mock.timers.tick(90_000));
  const a = run('2026-12-06T00:01:00.000Z');
  assert.equal(a.r.outcome, 'ci-timeout', a.r.receipt.stdout);
  assert.equal(a.lines[a.lines.indexOf('[SAGA-FAIL]') - 1], '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42; gh pr ready exited 0', a.r.receipt.stdout);
  assert.equal(a.r.prNumber, 42);
  assert.equal(a.calls.filter((c) => c === READY).length, 1, a.calls.join('\n'));
  assert.equal(a.calls.some((c) => c.startsWith('gh pr merge')), false, a.calls.join('\n'));
  assert.equal(a.token, false);
  t.mock.timers.setTime(T0);
  const b = run('2026-12-06T00:00:00.000Z');
  assert.ok(b.lines.includes('[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:00.000Z reached before gh pr merge 42'), b.r.receipt.stdout);
  assert.equal(b.calls.some((c) => c.startsWith('gh pr ready')), false, b.calls.join('\n'));
  t.mock.timers.setTime(T0);
  const c = run('2999-01-01T00:00:00.000Z');
  assert.equal(c.r.outcome, 'merged', c.r.receipt.stdout);
  assert.ok(c.calls.indexOf(READY) >= 0 && c.calls.indexOf(READY) < c.calls.findIndex((l) => l.startsWith('gh pr merge 42')), c.calls.join('\n'));
});
