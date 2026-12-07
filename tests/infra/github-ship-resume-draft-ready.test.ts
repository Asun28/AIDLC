// Card T1-SHIP-RESUME-DRAFT-READY: the retained pull request view asks for isDraft, and resumeCi marks a draft ready before the merge.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { mergeTokenPath } from '../../src/delivery/ship.ts';
import { GhProbe } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const [HEAD, READY, T0] = ['a'.repeat(40), 'gh pr ready 42 --repo o/r', Date.parse('2026-12-06T00:00:00.000Z')];
const VIEW = 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft';
const view = (extra: Record<string, unknown>): Partial<ExecReceipt> => ({ stdout: JSON.stringify({ number: 42, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main', ...extra }) });
/** The resume of Acceptance detail 1: `first` is the first view, `ready` the answer of gh pr ready; each call is recorded. */
function resumeOn(first: Record<string, unknown>, ready: Partial<ExecReceipt> = {}, mergeBy?: string, onCall: (line: string) => void = () => {}) {
  const root = tmpDir('aidlc-ghresume-'), wt = path.join(root, 'wt', 'T1-A');
  [path.join(wt, '.review'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  const scripted = scriptedRunner({ 'gh api user -q .login': { stdout: 'alice\n' }, 'git add -A': {}, 'git diff --cached --quiet': {}, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) }, 'gh pr view 42': {}, 'gh pr ready': ready, 'gh pr merge': {} });
  const [queue, calls] = [[view(first), view({ state: 'MERGED' })], [] as string[]];
  const runner: SyncRunner = (command, args, options) => {
    onCall(calls[calls.push([command, ...args].join(' ')) - 1]!);
    return { ...scripted(command, args, options), ...(calls.at(-1)!.startsWith('gh pr view 42 --repo o/r --json number') ? (queue.length > 1 ? queue.shift() : queue[0]) : {}) };
  };
  const r = new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', sleep: () => {}, runner }).resumeCi({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD, ...(mergeBy ? { mergeBy } : {}) }, 42);
  const at = (p: (c: string) => boolean) => calls.flatMap((c, i) => (p(c) ? [i] : []));
  const marks = { reads: at((c) => c.startsWith('gh api repos/o/r/commits/')), views: at((c) => c === VIEW), readies: at((c) => c === READY), anyReady: at((c) => c.startsWith('gh pr ready')), merges: at((c) => c.startsWith('gh pr merge')) };
  return { r, all: calls.join('\n'), ...marks, lines: r.receipt.stdout.split('\n'), token: existsSync(mergeTokenPath(root, 'T1-A')) };
}

test('T1-SHIP-RESUME-DRAFT-READY acceptance 1 - the retained pull request view asks for isDraft, and a resume marks a draft ready after the CI gate and before the merge, and only a draft', () => {
  const probe = (isDraft: unknown) => new GhProbe(scriptedRunner({ [VIEW]: view({ isDraft }) }));
  const pr = probe(true).prView('o/r', 42);
  assert.equal('draft' in pr || 'isDraft' in pr, false, JSON.stringify(pr));
  assert.deepEqual(probe(true).prViewDraft('o/r', 42), { pr, draft: true });
  for (const isDraft of [false, 'true']) assert.deepEqual(probe(isDraft).prViewDraft('o/r', 42), { pr }, String(isDraft));
  const s = resumeOn({ isDraft: true });
  assert.equal(s.r.outcome, 'merged', s.r.receipt.stdout);
  assert.ok(s.views.length === 2 && s.views[0]! < s.reads[0]! && s.merges[0]! < s.views[1]!, s.all);
  assert.equal(s.readies.length, 1, s.all);
  assert.ok(s.reads.at(-1)! < s.readies[0]! && s.readies[0]! < s.merges[0]!, s.all);
  const others = [resumeOn({ isDraft: false }), resumeOn({}), resumeOn({ state: 'MERGED', isDraft: true })];
  assert.deepEqual(others.map((o) => [o.r.outcome, o.anyReady, o.reads.length > 0]), [['merged', [], true], ['merged', [], true], ['merged', [], false]], others.map((o) => o.all).join('\n--\n'));
});

test('T1-SHIP-RESUME-DRAFT-READY acceptance 2 - a gh pr ready of a resume that fails or times out ends the resume before the merge', () => {
  for (const ready of [{ exitCode: 1, stderr: 'not allowed' }, { timedOut: true }, { exitCode: null }]) {
    const s = resumeOn({ isDraft: true }, ready);
    const label = `${JSON.stringify(ready)}\n${s.r.receipt.stdout}`;
    assert.deepEqual([s.r.outcome, s.r.sentinels.includes('[SHIP-MERGE-FAIL]'), s.r.prNumber, s.merges, s.token, s.r.receipt.stdout.includes('[SHIP-EFFECT-UNKNOWN]')], ['merge-failed', true, 42, [], false, false], label);
    assert.match(s.r.failureText ?? '', /gh pr ready/, label);
    if (ready.stderr) assert.match(s.r.failureText ?? '', /not allowed/, label);
  }
});

test('T1-SHIP-RESUME-DRAFT-READY acceptance 3 - a resume checks mergeBy again after gh pr ready and before the merge', (t: TestContext) => {
  t.mock.timers.enable({ apis: ['Date'], now: T0 });
  const run = (mergeBy: string) => (t.mock.timers.setTime(T0), resumeOn({ isDraft: true }, {}, mergeBy, (line) => line.startsWith('gh pr ready') && t.mock.timers.tick(90_000)));
  const a = run('2026-12-06T00:01:00.000Z');
  assert.deepEqual([a.r.outcome, a.lines[a.lines.indexOf('[SAGA-FAIL]') - 1], a.r.prNumber, a.readies.length, a.merges, a.token], ['ci-timeout', '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42; gh pr ready exited 0', 42, 1, [], false], a.all);
  const b = run('2026-12-06T00:00:00.000Z');
  assert.deepEqual([b.lines.includes('[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:00.000Z reached before gh pr merge 42'), b.anyReady], [true, []], b.r.receipt.stdout);
  const c = run('2999-01-01T00:00:00.000Z');
  assert.deepEqual([c.r.outcome, c.readies.length === 1 && c.readies[0]! < c.merges[0]!], ['merged', true], c.all);
});
