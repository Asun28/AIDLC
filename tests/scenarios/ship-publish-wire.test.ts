/**
 * Card T1-SHIP-PUBLISH-WIRE: `CardRunner.formalReview` calls the ship path's `publish` once per candidate, after its
 * refusals and before the pool request, and stores the result as `CardRun.publish` with the reservation write.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { actorB, goalForCards, makeFixture, writeCard } from './_harness.ts';
import { DryRunShipPath, type PublishResult, type ShipRequest } from '../../src/delivery/ship.ts';
import { CardRunner, ReviewPoolWaitError } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { CardRun } from '../../src/core/types.ts';
import { ProjectConfig } from '../../src/config.ts';

const ID = 'T1-PW';
const SHA = 'c'.repeat(40);
const SHA2 = 'e'.repeat(40);
const BASE = 'd'.repeat(40);
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const BLOCK = '{"verdict":"block","reasons":["[spec] 6 tests @ src/t1-pw.ts:1: no RED -> add a failing test"],"axes":{"spec":{"verdict":"block","reasons":["tests"]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const OPENED: PublishResult = { ok: true, prNumber: 42, detail: 'opened', scan: { base: BASE, head: SHA } };

/** The dry-run path with a `publish` that records each request with the queue size and the reviewer runs at that moment. */
class Publishing extends DryRunShipPath {
  readonly calls: { req: ShipRequest; queued: number; reviewed: number }[] = [];
  answer: () => PublishResult = () => OPENED;
  seen: () => { queued: number; reviewed: number } = () => ({ queued: -1, reviewed: -1 });
  publish(req: ShipRequest): PublishResult {
    this.calls.push({ req, ...this.seen() });
    return this.answer();
  }
}

/** Acceptance detail 1: one card at the R3 step, `card next` giving `review`; the fixture is removed after the test. */
function atReview(t: TestContext, opts: { publishAtReview?: boolean; answer?: () => PublishResult; plain?: boolean; allowShip?: boolean; changed?: string; verdicts?: string[] } = {}) {
  const fx = makeFixture({ config: { ...(opts.publishAtReview === undefined ? {} : { github: ProjectConfig.parse({ github: { publishAtReview: opts.publishAtReview, secretScan: { command: ['scan'] } } }).github }), gateRequired: true, formalReview: { command: ['fake-p', '--schema', '{schema}', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false } } });
  t.after(() => fx.cleanup());
  const changed = opts.changed ?? 'src/t1-pw.ts';
  const reviewed = { n: 0 };
  const exec = scriptedRunner({
    'git diff --numstat': { stdout: `0\t0\t${changed}\n` },
    'git diff --name-only': { stdout: `${changed}\u0000` },
    'git diff': { stdout: `diff --git a/${changed} b/${changed}\n+export const pw = 1;\n` },
    'fake-p': () => {
      reviewed.n += 1;
      return { stdout: opts.verdicts?.shift() ?? PASS };
    },
  });
  writeCard(fx, { id: ID, title: 'publish wire', allowPaths: ['src/t1-pw.ts'] });
  const goalId = goalForCards(fx, [ID]).id;
  const ship = opts.plain ? new DryRunShipPath(['merged']) : new Publishing(['merged']);
  if (ship instanceof Publishing) [ship.answer, ship.seen] = [opts.answer ?? ship.answer, () => ({ queued: fx.queue.list().length, reviewed: reviewed.n })];
  const runner = new CardRunner({ ...fx.deps, shipPath: ship, runner: exec, ...(opts.allowShip === false ? { allowShip: false } : {}) });
  const next = () => runner.next(fx.goal(goalId), fx.card(ID), fx.store.getCardRun(goalId, ID) ?? fx.controller.ensureCardRun(fx.goal(goalId), ID));
  assert.equal(next().directive.kind, 'prepare');
  assert.equal(next().directive.kind, 'build');
  const stored = () => fx.store.getCardRun(goalId, ID)!;
  const attempt = (candidateSha: string) => runner.recordAttempt(fx.goal(goalId), fx.card(ID), stored(), { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha });
  attempt(SHA);
  assert.equal(next().directive.kind, 'review');
  const patch = (change: (run: CardRun) => CardRun) => fx.store.updateCardRun(goalId, ID, (run) => change(run!));
  const review = () => runner.formalReview(fx.goal(goalId), fx.card(ID), stored());
  const calls = ship instanceof Publishing ? ship.calls : [];
  return { fx, goalId, reviewed, stored, review, patch, next, attempt, calls };
}

const projection = (run: CardRun) => [run.state, run.review.substantiveDecisions, run.review.invocations.map((i) => [i.outcome, i.decision]), run.dodReceipt, run.candidate];

test('T1-SHIP-PUBLISH-WIRE acceptance 1 - review r3 publishes the candidate once, after the scope gate and before the pool request and the reviewer, and stores the pull request number and the scan receipt', async (t) => {
  const s = atReview(t);
  const f = await s.review();
  assert.equal(f.classified.outcome, 'pass');
  assert.deepEqual(s.calls.map((c) => c.req), [{ cardId: ID, base: 'main', mode: 'remote', candidateSha: SHA }]);
  assert.equal(s.calls[0]!.queued, 0, 'the review queue held no request when publish was called');
  assert.equal(s.calls[0]!.reviewed, 0, 'the reviewer had not run when publish was called');
  assert.deepEqual(s.stored().publish, { at: s.fx.now(), head: SHA, prNumber: 42, scan: { base: BASE, head: SHA } });
  assert.deepEqual(s.stored().review.invocations.map((i) => i.outcome), ['pass']);
});

test('T1-SHIP-PUBLISH-WIRE acceptance 2 - a publish that is refused, fails or throws is stored with its text and the review runs as without it', async (t) => {
  const base = atReview(t);
  await base.review();
  const expected = projection(base.stored());
  const refusal = 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass';
  const rows: [() => PublishResult, Record<string, unknown>][] = [
    [() => ({ ok: false, detail: refusal }), { error: refusal }],
    [() => ({ ok: false, detail: 'git push exit 1', scan: { base: BASE, head: SHA } }), { error: 'git push exit 1', scan: { base: BASE, head: SHA } }],
    [() => ({ ok: true, detail: 'no number' }), { error: 'no number' }],
    [() => { throw new Error('boom'); }, { error: 'boom' }],
    // Guard sweep rows: a failed result that names a pull request, and a thrown value that is not an Error.
    [() => ({ ok: false, prNumber: 7, detail: 'gh pr ready exit 1' }), { error: 'gh pr ready exit 1' }],
    [() => { throw 'bare text'; }, { error: 'bare text' }],
    [() => { throw Object.create(null); }, { error: 'a value with no text' }],
  ];
  for (const [answer, want] of rows) {
    const s = atReview(t, { answer });
    await s.review();
    assert.deepEqual(s.stored().publish, { at: s.fx.now(), head: SHA, ...want }, JSON.stringify(want));
    assert.equal(s.reviewed.n, 1, `the reviewer ran once: ${JSON.stringify(want)}`);
    assert.deepEqual(projection(s.stored()), expected, `the review is as without the publish: ${JSON.stringify(want)}`);
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 3 - nothing is published for a candidate the review refuses first', async (t) => {
  const rows: [string, (s: ReturnType<typeof atReview>) => void, RegExp, string?][] = [
    ['out of scope', () => {}, /out of scope/, 'src/other.ts'],
    ['dirty candidate', (s) => s.patch((run) => ({ ...run, candidate: { ...run.candidate!, dirty: true } })), /uncommitted or untracked inputs/],
    ['withdrawn candidate', (s) => s.patch((run) => ({ ...run, pendingRepair: { kind: 'withdrawn', detail: 'withdrawn by test', at: s.fx.now() } })), /was withdrawn/],
  ];
  for (const [name, arrange, refusal, changed] of rows) {
    const s = atReview(t, changed ? { changed } : {});
    arrange(s);
    await assert.rejects(s.review(), refusal, name);
    assert.deepEqual(s.calls, [], `publish was not called: ${name}`);
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 4 - no publish without the method, under the driver boundary, in local mode, or twice for one candidate', async (t) => {
  const plain = atReview(t, { plain: true });
  assert.equal((await plain.review()).classified.outcome, 'pass');
  assert.equal('publish' in plain.stored(), false, '(a) the dry-run path stores no publish');
  const local = atReview(t);
  local.patch((run) => ({ ...run, mode: 'local' }));
  for (const [name, s] of [['(b) allowShip false', atReview(t, { allowShip: false })], ['(c) local mode', local]] as const) {
    assert.equal((await s.review()).classified.outcome, 'pass', name);
    assert.deepEqual(s.calls, [], `${name}: publish was not called`);
    assert.equal('publish' in s.stored(), false, `${name}: no publish stored`);
  }
  const s = atReview(t, { verdicts: ['nonsense\n', BLOCK, PASS] });
  assert.equal((await s.review()).classified.outcome, 'no-verdict');
  const first = s.stored().publish;
  assert.deepEqual(first, { at: s.fx.now(), head: SHA, prNumber: 42, scan: { base: BASE, head: SHA } });
  s.fx.advance(60_000);
  assert.equal((await s.review()).classified.outcome, 'block-defect');
  assert.equal(s.calls.length, 1, '(d) one publish for one candidate');
  assert.deepEqual(s.stored().publish, first, '(d) the stored publish is that of the first call');
  assert.equal(s.next().directive.kind, 'build');
  s.attempt(SHA2);
  assert.equal(s.next().directive.kind, 'review');
  assert.equal((await s.review()).classified.outcome, 'pass');
  assert.deepEqual(s.calls.map((c) => c.req.candidateSha), [SHA, SHA2], '(e) the repaired candidate is published');
  assert.equal(s.stored().publish?.head, SHA2, '(e) the stored head is the new sha');
});

test('T1-SHIP-PUBLISH-WIRE acceptance 5 - a pool wait after the publish stores nothing, and the next call publishes again', async (t) => {
  const s = atReview(t);
  const foreign = s.fx.queue.enqueue({ pool: 'default', repository: s.fx.goal(s.goalId).repository, candidateDigest: 'digest-x', base: 'main', policyVersion: s.fx.config.reviewPolicyVersion, reviewer: 'primary', requester: 'g-20260911000000-000000:T1-X', deadline: s.stored().deadline, now: s.fx.now() }).request;
  assert.equal(s.fx.queue.admit('default', actorB, s.fx.now()).status, 'admitted');
  const runBefore = s.stored();
  await assert.rejects(s.review(), ReviewPoolWaitError);
  assert.equal(s.calls.length, 1, 'publish was called once');
  assert.deepEqual(s.stored(), runBefore, 'the stored run is unchanged');
  s.fx.queue.complete(foreign.key, 'verdict:x', s.fx.now());
  assert.equal((await s.review()).classified.outcome, 'pass');
  assert.equal(s.calls.length, 2, 'the next call publishes again');
  assert.deepEqual(s.stored().publish, { at: s.fx.now(), head: SHA, prNumber: 42, scan: { base: BASE, head: SHA } });
});

test('T1-SHIP-PUBLISH-WIRE acceptance 6 - a run stored without publish parses, and one with it round-trips', (t) => {
  const s = atReview(t);
  const run = CardRun.parse(s.stored());
  assert.equal('publish' in run, false);
  const at = s.fx.now();
  for (const publish of [{ at, head: SHA, prNumber: 42 }, { at, head: SHA, prNumber: 42, scan: { base: BASE, head: SHA } }, { at, head: SHA, error: 'boom' }, { at, head: SHA, error: 'boom', scan: { base: BASE, head: SHA } }]) {
    assert.deepEqual(CardRun.parse({ ...run, publish }).publish, publish);
  }
  for (const publish of [{ at, head: SHA, prNumber: 0 }, { at, prNumber: 42 }, { at, head: SHA, error: 'boom', scan: { head: SHA } }]) {
    assert.equal(CardRun.safeParse({ ...run, publish }).success, false, JSON.stringify(publish));
  }
});

test('T0-SHIP-GITLEAKS acceptance 2 - with github.publishAtReview false an R3 request publishes nothing and the review runs, and this repository sets it [R2] [R3] [R4]', async (t) => {
  for (const publishAtReview of [false, true]) {
    const s = atReview(t, { publishAtReview });
    await s.review();
    assert.deepEqual([s.calls.length, s.reviewed.n, s.stored().publish?.prNumber], publishAtReview ? [1, 1, 42] : [0, 1, undefined], String(publishAtReview));
  }
  assert.equal(ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'aidlc.config.json'), 'utf8'))).github.publishAtReview, false);
});

test('T0-R3-PASS-REPLAY acceptance 1 - replay refuses before an enabled publisher [R1]', async (t) => {
  const s = atReview(t);
  await s.review();
  s.patch((run) => ({ ...run, publish: undefined }));
  const effects = () => [s.calls.length, s.fx.queue.list(), s.stored(), s.reviewed.n, s.fx.events(s.goalId)];
  const before = effects();
  await assert.rejects(s.review(), /already holds its R3 pass .*no second pass is due.*aidlc card next T1-PW/);
  assert.deepEqual(effects(), before, 'no publication, queue entry, reservation, reviewer call or event');
});
