/**
 * Card T1-SHIP-PUBLISH-WIRE: `CardRunner.formalReview` calls the ship path's `publish` once per candidate, after its
 * refusals and before the pool request, and stores the result as `CardRun.publish` with the reservation write.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actorB, goalForCards, makeFixture, writeCard } from './_harness.ts';
import { DryRunShipPath, type PublishResult, type ShipRequest } from '../../src/delivery/ship.ts';
import { CardRunner, ReviewPoolWaitError } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { CardRun } from '../../src/core/types.ts';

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
  private readonly answer: () => PublishResult;
  private readonly seen: () => { queued: number; reviewed: number };
  constructor(answer: () => PublishResult, seen: () => { queued: number; reviewed: number }) {
    super(['merged']);
    [this.answer, this.seen] = [answer, seen];
  }
  publish(req: ShipRequest): PublishResult {
    this.calls.push({ req, ...this.seen() });
    return this.answer();
  }
}

/** Acceptance detail 1: one card at the R3 step, `card next` giving `review`. */
function atReview(opts: { answer?: () => PublishResult; plain?: boolean; allowShip?: boolean; changed?: string; verdicts?: string[] } = {}) {
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-p', '--schema', '{schema}', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false } } });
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
  const ship = opts.plain ? new DryRunShipPath(['merged']) : new Publishing(opts.answer ?? (() => OPENED), () => ({ queued: fx.queue.list().length, reviewed: reviewed.n }));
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

test('T1-SHIP-PUBLISH-WIRE acceptance 1 - review r3 publishes the candidate once, after the scope gate and before the pool request and the reviewer, and stores the pull request number and the scan receipt', async () => {
  const s = atReview();
  try {
    const f = await s.review();
    assert.equal(f.classified.outcome, 'pass');
    assert.deepEqual(s.calls.map((c) => c.req), [{ cardId: ID, base: 'main', mode: 'remote', candidateSha: SHA }]);
    assert.equal(s.calls[0]!.queued, 0, 'the review queue held no request when publish was called');
    assert.equal(s.calls[0]!.reviewed, 0, 'the reviewer had not run when publish was called');
    assert.deepEqual(s.stored().publish, { at: s.fx.now(), head: SHA, prNumber: 42, scan: { base: BASE, head: SHA } });
    assert.deepEqual(s.stored().review.invocations.map((i) => i.outcome), ['pass']);
  } finally {
    s.fx.cleanup();
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 2 - a publish that is refused, fails or throws is stored with its text and the review runs as without it', async () => {
  const base = atReview();
  let expected: unknown[];
  try {
    await base.review();
    expected = projection(base.stored());
  } finally {
    base.fx.cleanup();
  }
  const refusal = 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass';
  const rows: [() => PublishResult, Record<string, unknown>][] = [
    [() => ({ ok: false, detail: refusal }), { error: refusal }],
    [() => ({ ok: false, detail: 'git push exit 1', scan: { base: BASE, head: SHA } }), { error: 'git push exit 1', scan: { base: BASE, head: SHA } }],
    [() => ({ ok: true, detail: 'no number' }), { error: 'no number' }],
    [() => { throw new Error('boom'); }, { error: 'boom' }],
  ];
  for (const [answer, want] of rows) {
    const s = atReview({ answer });
    try {
      await s.review();
      assert.deepEqual(s.stored().publish, { at: s.fx.now(), head: SHA, ...want }, JSON.stringify(want));
      assert.equal(s.reviewed.n, 1, `the reviewer ran once: ${JSON.stringify(want)}`);
      assert.deepEqual(projection(s.stored()), expected, `the review is as without the publish: ${JSON.stringify(want)}`);
    } finally {
      s.fx.cleanup();
    }
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 3 - nothing is published for a candidate the review refuses first', async () => {
  const rows: [string, (s: ReturnType<typeof atReview>) => void, RegExp, string?][] = [
    ['out of scope', () => {}, /out of scope/, 'src/other.ts'],
    ['dirty candidate', (s) => s.patch((run) => ({ ...run, candidate: { ...run.candidate!, dirty: true } })), /uncommitted or untracked inputs/],
    ['withdrawn candidate', (s) => s.patch((run) => ({ ...run, pendingRepair: { kind: 'withdrawn', detail: 'withdrawn by test', at: s.fx.now() } })), /was withdrawn/],
  ];
  for (const [name, arrange, refusal, changed] of rows) {
    const s = atReview(changed ? { changed } : {});
    try {
      arrange(s);
      await assert.rejects(s.review(), refusal, name);
      assert.deepEqual(s.calls, [], `publish was not called: ${name}`);
    } finally {
      s.fx.cleanup();
    }
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 4 - no publish without the method, under the driver boundary, in local mode, or twice for one candidate', async () => {
  const plain = atReview({ plain: true });
  try {
    assert.equal((await plain.review()).classified.outcome, 'pass');
    assert.equal('publish' in plain.stored(), false, '(a) the dry-run path stores no publish');
  } finally {
    plain.fx.cleanup();
  }
  for (const [name, s, arrange] of [['(b) allowShip false', atReview({ allowShip: false }), () => {}], ['(c) local mode', atReview(), (x: ReturnType<typeof atReview>) => x.patch((run) => ({ ...run, mode: 'local' }))]] as const) {
    try {
      arrange(s);
      assert.equal((await s.review()).classified.outcome, 'pass', name);
      assert.deepEqual(s.calls, [], `${name}: publish was not called`);
      assert.equal('publish' in s.stored(), false, `${name}: no publish stored`);
    } finally {
      s.fx.cleanup();
    }
  }
  const s = atReview({ verdicts: ['nonsense\n', BLOCK, PASS] });
  try {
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
  } finally {
    s.fx.cleanup();
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 5 - a pool wait after the publish stores nothing, and the next call publishes again', async () => {
  const s = atReview();
  try {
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
  } finally {
    s.fx.cleanup();
  }
});

test('T1-SHIP-PUBLISH-WIRE acceptance 6 - a run stored without publish parses, and one with it round-trips', () => {
  const s = atReview();
  try {
    const run = CardRun.parse(s.stored());
    assert.equal('publish' in run, false);
    const at = s.fx.now();
    for (const publish of [{ at, head: SHA, prNumber: 42 }, { at, head: SHA, prNumber: 42, scan: { base: BASE, head: SHA } }, { at, head: SHA, error: 'boom' }, { at, head: SHA, error: 'boom', scan: { base: BASE, head: SHA } }]) {
      assert.deepEqual(CardRun.parse({ ...run, publish }).publish, publish);
    }
    for (const publish of [{ at, head: SHA, prNumber: 0 }, { at, prNumber: 42 }, { at, head: SHA, error: 'boom', scan: { head: SHA } }]) {
      assert.equal(CardRun.safeParse({ ...run, publish }).success, false, JSON.stringify(publish));
    }
  } finally {
    s.fx.cleanup();
  }
});
