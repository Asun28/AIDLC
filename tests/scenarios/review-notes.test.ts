import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { readFileSync } from 'node:fs';
import { actorA, goalForCards, makeFixture, writeCard, T0, type Fixture } from './_harness.ts';
import { Journal } from '../../src/state/journal.ts';
import { hostName } from '../../src/state/paths.ts';
import type { Goal, JournalEvent, ReviewRequest } from '../../src/core/types.ts';
import { deadPid } from '../infra/dead-pid.ts';
const CARD = 'T1-HELLO';
const REASON = 'looked up';
const VERDICT = { ref: 'v.json', sha256: 'b'.repeat(64) };
const setup = (t: TestContext) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  writeCard(fx, { id: CARD, title: 'notes' });
  return { fx, goal: goalForCards(fx, [CARD]), goals: { goal: (id: string) => fx.store.getGoal(id), journal: (id: string) => Journal.forGoal(fx.paths.journal, id) } };
};
const events = (fx: Fixture, goal: Goal): JournalEvent[] => Journal.forGoal(fx.paths.journal, goal.id).readAll();
const admitted = (fx: Fixture, requesters: string[], digest: string, owner = actorA): ReviewRequest => {
  const key = requesters.map((requester) => fx.queue.enqueue({ pool: 'default', repository: 'o/r', candidateDigest: digest, base: 'main', policyVersion: 'p', reviewer: 'r', requester, deadline: '2126-01-01T00:00:00.000Z' }))[0]!.request.key;
  assert.equal(fx.queue.admit('default', owner, fx.now(), key).status, 'admitted');
  return fx.queue.get(key)!;
};
const lost = (fx: Fixture, goal: Goal, digest: string): ReviewRequest => fx.queue.markLost(admitted(fx, [`${goal.id}:${CARD}`], digest).key, 'lost');
const resolvedNote = (r: ReviewRequest, outcome: string, sha?: string): string => `{"kind":"review-lost-resolved","key":${JSON.stringify(r.key)},"pool":"default","seq":${r.seq},"attempts":${r.attempts},"outcome":"${outcome}","reason":"${REASON}"${sha ? `,"verdictSha256":"${sha}"` : ''}}`;
test('T0-CLI-PROTOCOLS-REVIEW acceptance 1: releaseNoted cancels the request and journals one NOTE to each existing requester goal [R1] [R3]', (t) => {
  const { fx, goal, goals } = setup(t);
  const r = admitted(fx, [`${goal.id}:${CARD}`, `g-absent:${CARD}`], 'held', { session: 'gone', pid: deadPid(), processStart: T0, host: hostName() });
  const before = events(fx, goal).length;
  assert.equal(fx.queue.releaseNoted(r.key, REASON, goals, T0).state, 'cancelled');
  assert.deepEqual(events(fx, goal).slice(before).map((e) => [e.type, e.cardId, e.generation, JSON.stringify(e.data)]), [['NOTE', CARD, 0, `{"kind":"review-slot-released","key":${JSON.stringify(r.key)},"pool":"default","seq":${r.seq},"reason":"${REASON}"}`]]);
});

test('T0-CLI-PROTOCOLS-REVIEW acceptance 2: resolveLostNoted settles as resolveLost and journals one NOTE, with verdictSha256 only for a verdict [R2] [R3]', (t) => {
  const { fx, goal, goals } = setup(t);
  for (const [verdict, state, outcome] of [[VERDICT, 'completed', 'found'], [undefined, 'queued', 'not-found']] as const) {
    const r = lost(fx, goal, outcome);
    const before = events(fx, goal).length;
    assert.equal(fx.queue.resolveLostNoted(r.key, verdict, REASON, goals, T0).state, state);
    assert.deepEqual(events(fx, goal).slice(before).map((e) => [e.type, e.cardId, e.generation, JSON.stringify(e.data)]), [['NOTE', CARD, 0, resolvedNote(r, outcome, verdict?.sha256)]]);
  }
});

test('T0-CLI-PROTOCOLS-REVIEW acceptance 3: an equal NOTE already journaled is not appended again; one differing only in attempts is [R4]', (t) => {
  const { fx, goal, goals } = setup(t);
  for (const [attemptsDelta, count] of [[0, 0], [1, 1]] as const) {
    const r = lost(fx, goal, `digest-${attemptsDelta}`);
    Journal.forGoal(fx.paths.journal, goal.id).append({ type: 'NOTE', goalId: goal.id, cardId: CARD, data: JSON.parse(resolvedNote({ ...r, attempts: r.attempts + attemptsDelta }, 'found', VERDICT.sha256)) });
    const before = events(fx, goal).length;
    fx.queue.resolveLostNoted(r.key, VERDICT, REASON, goals, T0);
    assert.equal(events(fx, goal).length - before, count);
  }
});

test('T0-CLI-PROTOCOLS-REVIEW acceptance 4: the note kinds occur only in the queue module [R6]', () => {
  const count = (file: string, text: string): number => readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8').split(text).length - 1;
  assert.deepEqual([count('cli/main.ts', 'review-slot-released'), count('cli/main.ts', 'review-lost-resolved'), count('coordination/review-queue.ts', 'review-slot-released'), count('coordination/review-queue.ts', 'review-lost-resolved')], [0, 0, 1, 1]);
});
