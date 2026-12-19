// Card T0-SHIP-MERGE-QUEUE (issue 1118): a merge GitHub holds in its merge queue is a wait on PR 42 that card next observes.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { goalForCards, makeFixture, writeCard } from './_harness.ts';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

const [HEAD, MERGE, TREE] = ['a', 'b', 'c'].map((ch) => ch.repeat(40)) as [string, string, string];

/** Card T1-QUEUE at SHIP on the GitHub path, checks green; `gh pr merge` exits 0 and `state` is what GitHub then reports. */
function rig(t: TestContext) {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  fx.clock.now = '2099-01-01T00:00:00.000Z';
  writeCard(fx, { id: 'T1-QUEUE', title: 'merge queue' });
  const goalId = goalForCards(fx, ['T1-QUEUE']).id;
  const [card, g] = [fx.card('T1-QUEUE'), () => fx.goal(goalId)];
  const r = fx.runner().next(g(), card, fx.controller.ensureCardRun(g(), 'T1-QUEUE'));
  fx.runner().recordAttempt(g(), card, fx.runner().next(g(), card, r.run).run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: HEAD });
  mkdirSync(path.join(fx.config.worktreeRoot, 'T1-QUEUE', '.review'), { recursive: true });
  const state = { pr: 'OPEN', head: HEAD, base: 'main' as string | undefined, check: 'completed', queued: true as unknown, race: {}, views: 0, merges: 0, pushes: 0, checks: 0, asked: [] as string[][] };
  const script = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' },
    'git add -A': {}, 'git diff --cached --quiet': {}, 'git rev-parse --verify HEAD': { stdout: `${HEAD}\n` },
    'git fetch': {}, 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: `${'d'.repeat(40)}\n` },
    'git merge-tree --write-tree HEAD': { stdout: `${'f'.repeat(40)}\n` }, 'git push': () => ((state.pushes += 1), {}),
    'gh pr list': { stdout: '[]' }, 'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': () => ((state.checks += 1), { stdout: JSON.stringify({ check_runs: [{ name: 'check', status: state.check, conclusion: state.check === 'completed' ? 'success' : null }] }) }),
    'gh pr merge': () => ((state.merges += 1), {}), 'gh api graphql': (args) => (state.asked.push(args), Object.assign(state, state.race), state.queued === 'unreadable' ? { exitCode: 1 } : { stdout: JSON.stringify({ data: { repository: { pullRequest: { isInMergeQueue: state.queued } } } }) }),
    'gh pr view 42 --repo o/r --json': () => ((state.views += 1), { stdout: JSON.stringify({ number: 42, state: state.pr, headRefOid: state.head, baseRefName: state.base, mergeCommit: state.pr === 'MERGED' ? { oid: MERGE } : null, isDraft: false }) }),
    [`git rev-parse ${MERGE}^{tree}`]: { stdout: `${TREE}\n` },
  });
  const github = { requiredChecks: ['check'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1 };
  // A new runner and ship path for every call: each card next reads only the state directory (a restart).
  const runner = () => new CardRunner({ ...fx.deps, config: { ...fx.config, shipPath: 'github', repository: 'o/r', github }, shipPath: new GitHubShipPath({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot, repository: 'o/r', runner: script, ...github, sleep: () => {} }), runner: script });
  const run = () => fx.store.getCardRun(goalId, 'T1-QUEUE')!;
  const next = () => runner().next(g(), card, run());
  return { fx, state, run, next, counts: () => [state.merges, state.pushes, state.checks] };
}

test('acceptance 1: PR 42 in the merge queue after the merge: a wait, twice, then MERGED closes, with one push and one merge [R1] [R2] [R3]', (t) => {
  const r = rig(t);
  const queued = r.next();
  assert.deepEqual([queued.directive.kind, r.run().state, r.run().stop, r.run().ciWait?.queued], ['wait', 'WAIT', undefined, true], queued.directive.narration);
  assert.deepEqual(r.state.asked, [['api', 'graphql', '-f', 'owner=o', '-f', 'name=r', '-F', 'number=42', '-f', 'query=query($owner:String!,$name:String!,$number:Int!){repository(owner:$owner,name:$name){pullRequest(number:$number){isInMergeQueue}}}']]);
  const read = r.state.asked[0]!.join(' ');
  for (const queue of [true, 'unreadable']) {
    r.state.queued = queue;
    const before = r.state.asked.length;
    // Each resume reads the queue of PR 42 again (a failed read is retried); a wait kept without that read does not pass.
    assert.deepEqual([r.next().directive.kind, r.counts(), [...new Set(r.state.asked.slice(before).map((a) => a.join(' ')))]], ['wait', [1, 1, 1], [read]], `queue read ${String(queue)}`);
  }
  r.state.pr = 'MERGED';
  assert.deepEqual([r.next().directive.kind, r.run().mergeVerified, r.counts()], ['close', true, [1, 1, 1]]);
});

test('acceptance 2: MERGED at once closes; PR 42 open and not confirmed in the queue is STOP, never merged [R1] [R4]', (t) => {
  const merged = rig(t);
  merged.state.pr = 'MERGED';
  assert.equal(merged.next().directive.kind, 'close');
  for (const queued of [false, null, 'true', 'unreadable']) {
    const r = rig(t);
    r.state.queued = queued;
    const out = r.next();
    assert.deepEqual([out.directive.kind, r.run().mergeVerified, r.run().ciWait], ['stop', false, undefined], `isInMergeQueue ${String(queued)}: ${out.directive.narration}`);
  }
});

test('acceptance 3: PR 42 leaves the queue unmerged, moves to another head, or the card deadline passes: STOP naming it, with no second merge [R5]', (t) => {
  const changes: Array<[(r: ReturnType<typeof rig>) => unknown, RegExp]> = [
    [(r) => (r.state.queued = false), /left the merge queue of main without a merge/],
    [(r) => (r.state.head = 'e'.repeat(40)), /is OPEN at e{40} into main/],
    [(r) => (r.fx.clock.now = '2199-01-01T00:00:00.000Z'), /admission deadline/],
  ];
  for (const [change, why] of changes) {
    const r = rig(t);
    r.next();
    change(r);
    const out = r.next();
    assert.deepEqual([out.directive.kind, r.run().mergeVerified, r.counts()], ['stop', false, [1, 1, 1]], out.directive.narration);
    assert.match(out.directive.narration, why);
  }
});

test('T0-RETAINED-PR-BASE: PR 42 merged during a CI wait into another base or none stops, with no push, check read or merge; into main it closes', (t) => {
  for (const [base, head, kind] of [['release', HEAD, 'stop'], [undefined, HEAD, 'stop'], ['main', HEAD, 'close'], ['main', 'e'.repeat(40), 'wait']] as const) {
    const r = rig(t);
    r.state.check = 'in_progress';
    assert.deepEqual([r.next().directive.kind, r.run().ciWait?.pr], ['wait', 42]);
    const before = r.counts();
    Object.assign(r.state, { pr: 'MERGED', base, head });
    const out = r.next();
    const merged = r.fx.ops.list({ cardId: 'T1-QUEUE' }).filter((o) => o.status === 'succeeded').length;
    assert.deepEqual([out.directive.kind, r.run().mergeVerified ?? false, r.counts(), merged], [kind, kind === 'close', before, kind === 'close' ? 1 : 0], out.directive.narration);
    if (kind === 'stop') assert.match(out.directive.narration, new RegExp(`PR #42 is MERGED at a{40} into ${base ?? 'no base'}, not a{40} into main`));
  }
});

test('T0-QUEUE-MERGE-RECHECK: PR 42 MERGED at the candidate into main between the OPEN view and a negative queue read closes on one fresh view; OPEN or another merge stops', (t) => {
  for (const [race, kind, queued] of [[{ pr: 'MERGED' }, 'close', false], [{}, 'stop', false], [{ pr: 'MERGED', base: 'release' }, 'stop', false], [{ pr: 'MERGED', head: 'e'.repeat(40) }, 'stop', false], [{ pr: 'MERGED' }, 'stop', 'unreadable']] as const) {
    for (const resume of queued ? [false] : [false, true]) {
      const r = rig(t);
      if (resume) assert.deepEqual([r.next().directive.kind, r.next().directive.kind, r.state.views], ['wait', 'wait', 2], 'a positive queue read adds no view');
      const seen = r.state.views;
      Object.assign(r.state, { queued, race });
      const out = r.next();
      // Views: the one before the queue read, the fresh one after a negative read, and the runner's check of a merged result.
      assert.deepEqual([out.directive.kind, r.run().mergeVerified ?? false, r.counts(), r.state.views - seen], [kind, kind === 'close', [1, 1, 1], (kind === 'close' ? 3 : 2) - (queued ? 1 : 0)], `${JSON.stringify(race)} ${queued} resume ${resume}: ${out.directive.narration}`);
    }
  }
});
