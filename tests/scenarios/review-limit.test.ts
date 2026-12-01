/**
 * Card T0-REVIEW-POOL-LIMIT (issue 603, alternative B): `aidlc review limit` sets how many requests a review pool admits at
 * once through `ReviewQueue.setPoolLimit`, which keeps the evidence, the actor and the time in the pool record, and
 * `aidlc review status` ends its first line with them.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { actorA, actorB, goalForCards, makeFixture, writeCard, T0, type Fixture } from './_harness.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { deadPid } from '../infra/dead-pid.ts';
import { ReviewQueue, type EnqueueInput } from '../../src/coordination/review-queue.ts';
import { CardRunner, ReviewPoolWaitError } from '../../src/loop/card-runner.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { hostName } from '../../src/state/paths.ts';
import type { ReviewPool, ReviewRequest } from '../../src/core/types.ts';

const POOL = 'default/codex';
const SESSION = 'win-limit';
const EVIDENCE = '8 codex exec sessions at once on 2026-12-01 all exited 0';
const FAR = '2126-01-01T00:00:00.000Z';
const at = (minutes: number): string => new Date(Date.parse(T0) + minutes * 60_000).toISOString();

const input = (digest: string, pool = POOL): EnqueueInput => ({ pool, repository: 'o/r', candidateDigest: digest, base: 'main', policyVersion: 'p', reviewer: 'r', requester: `g-limit:${digest}`, deadline: FAR, now: T0 });

const withFixture = async (body: (fx: Fixture) => Promise<void>): Promise<void> => {
  const fx = makeFixture();
  try {
    await body(fx);
  } finally {
    fx.cleanup();
  }
};

/** `aidlc <argv>` in this process, from the fixture's directory, with the fixture's state directory and session `SESSION`. */
const cli = (fx: Fixture, argv: string[]) => runCliInProcess(argv, { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: SESSION } });
const limit = (fx: Fixture, max: string, evidence?: string, pool = POOL, json = false) =>
  cli(fx, [json ? '--json' : '--no-json', 'review', 'limit', '--pool', pool, '--max', max, ...(evidence === undefined ? [] : ['--evidence', evidence])]);

/** Every file of the queue directory and its bytes, so a refusal that writes anything, a lock left behind included, shows. */
const queueFiles = (fx: Fixture): Record<string, string> => Object.fromEntries(readdirSync(fx.paths.reviewQueue).sort().map((name) => [name, readFileSync(path.join(fx.paths.reviewQueue, name)).toString('base64')]));

/** A request of `pool` admitted for `owner`, so it is running and holds a slot. */
function running(queue: ReviewQueue, digest: string, owner = actorA, pool = POOL): ReviewRequest {
  const enqueued = queue.enqueue(input(digest, pool)).request;
  const admitted = queue.admit(pool, owner, T0, enqueued.key);
  assert.equal(admitted.status, 'admitted');
  return queue.get(enqueued.key)!;
}

const isIso = (value: string | undefined): boolean => typeof value === 'string' && new Date(value).toISOString() === value;

test('acceptance 1: review limit --max 3 --evidence stores the limit, the evidence, the session and the time; three requests are admitted and a fourth is busy [R1] [R2]', async () => {
  await withFixture(async (fx) => {
    const human = await limit(fx, '3', EVIDENCE);
    assert.equal(human.stderr, '');
    assert.equal(human.status, 0);
    const stored = fx.queue.pool(POOL);
    assert.equal(stored.maxConcurrent, 3);
    assert.equal(stored.limit?.evidence, EVIDENCE);
    assert.equal(stored.limit?.by.session, SESSION);
    assert.ok(isIso(stored.limit?.at), `a time toISOString gives back: ${stored.limit?.at}`);
    assert.equal(human.stdout, `pool ${POOL} limit 3 (was 1)\n`);

    const json = await limit(fx, '3', EVIDENCE, POOL, true);
    assert.equal(json.status, 0, json.stderr);
    const printed = JSON.parse(json.stdout) as ReviewPool;
    assert.deepEqual(printed, fx.queue.pool(POOL), 'the JSON form is the stored record');
    assert.equal(printed.maxConcurrent, 3);

    for (const digest of ['a1', 'a2', 'a3', 'a4']) fx.queue.enqueue(input(digest));
    for (let i = 0; i < 3; i += 1) assert.equal(fx.queue.admit(POOL, actorA, at(1 + i)).status, 'admitted');
    assert.equal(fx.queue.admit(POOL, actorA, at(5)).status, 'busy');
  });
});

const POOL_RULE = 'the pool name must hold a character that is not white space';
const DIGITS_RULE = 'the limit must be decimal digits only';
const SAFE_RULE = 'the limit must be a safe integer of 1 or more';
const EMPTY_RULE = 'raising the pool limit above one requires provider/project evidence';
const CONTROL_RULE = 'the evidence must hold no control character';
const LONG_RULE = 'the evidence must be at most 500 characters';

test('acceptance 2: each refusal exits 1 with the option and its rule and leaves every file of the queue directory as it was; setPoolLimit throws the R3 cases [R3] [R4]', async () => {
  await withFixture(async (fx) => {
    fx.queue.enqueue(input('seed'));
    const rows: Array<{ max: string; evidence?: string; pool?: string; message: string }> = [
      ...['0', '-1', '1.5', '2x', '1e1', ' 2', ''].map((max) => ({ max, evidence: EVIDENCE, message: `review limit --max: ${max === '0' ? SAFE_RULE : DIGITS_RULE}` })),
      { max: '9007199254740993', evidence: EVIDENCE, message: `review limit --max: ${SAFE_RULE}` },
      { max: '2', message: `review limit --evidence: ${EMPTY_RULE}` },
      { max: '2', evidence: '  ', message: `review limit --evidence: ${EMPTY_RULE}` },
      { max: '2', evidence: 'two\nlines', message: `review limit --evidence: ${CONTROL_RULE}` },
      { max: '2', evidence: 'nul\u0000here', message: `review limit --evidence: ${CONTROL_RULE}` },
      { max: '2', evidence: 'x'.repeat(501), message: `review limit --evidence: ${LONG_RULE}` },
      { max: '2', evidence: EVIDENCE, pool: '', message: `review limit --pool: ${POOL_RULE}` },
      { max: '2', evidence: EVIDENCE, pool: '  ', message: `review limit --pool: ${POOL_RULE}` },
    ];
    for (const row of rows) {
      const before = queueFiles(fx);
      const r = await limit(fx, row.max, row.evidence, row.pool ?? POOL);
      assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr }, { status: 1, stdout: '', stderr: `aidlc: ${row.message}\n` }, JSON.stringify(row).slice(0, 120));
      assert.deepEqual(queueFiles(fx), before, `no write: ${JSON.stringify(row).slice(0, 120)}`);
    }

    const direct: Array<[string, number, string | undefined, string]> = [
      [POOL, 0, EVIDENCE, SAFE_RULE],
      [POOL, -1, EVIDENCE, SAFE_RULE],
      [POOL, 1.5, EVIDENCE, SAFE_RULE],
      [POOL, 9007199254740992, EVIDENCE, SAFE_RULE],
      [POOL, Number.NaN, EVIDENCE, SAFE_RULE],
      [POOL, 2, undefined, EMPTY_RULE],
      [POOL, 2, '  ', EMPTY_RULE],
      [POOL, 2, 'two\nlines', CONTROL_RULE],
      [POOL, 2, 'nul\u0000here', CONTROL_RULE],
      [POOL, 2, 'x'.repeat(501), LONG_RULE],
      ['', 2, EVIDENCE, POOL_RULE],
      ['  ', 2, EVIDENCE, POOL_RULE],
    ];
    for (const [pool, max, evidence, rule] of direct) {
      const before = queueFiles(fx);
      assert.throws(() => fx.queue.setPoolLimit(pool, max, evidence), (err: unknown) => err instanceof Error && err.message === rule, `${JSON.stringify(pool)} ${max} ${JSON.stringify(evidence)?.slice(0, 40)}`);
      assert.deepEqual(queueFiles(fx), before);
    }

    const long = 'y'.repeat(500);
    const stored = await limit(fx, '2', long);
    assert.equal(stored.status, 0, stored.stderr);
    assert.equal(fx.queue.pool(POOL).limit?.evidence, long);
    assert.equal(fx.queue.pool(POOL).maxConcurrent, 2);
  });
});

test('acceptance 3: --max 1 with no evidence on a pool at 3 with two running keeps both running and admits the next after both complete [R2] [R3]', async () => {
  await withFixture(async (fx) => {
    assert.equal((await limit(fx, '3', EVIDENCE)).status, 0);
    const one = running(fx.queue, 'r1');
    const two = running(fx.queue, 'r2');
    const next = fx.queue.enqueue(input('r3')).request;
    const lowered = await limit(fx, '1');
    assert.equal(lowered.status, 0, lowered.stderr);
    assert.equal(lowered.stdout, `pool ${POOL} limit 1 (was 3)\n`);
    const stored = fx.queue.pool(POOL);
    assert.equal(stored.maxConcurrent, 1);
    assert.ok(stored.limit, 'a limit member');
    assert.equal('evidence' in stored.limit, false, 'no evidence');
    assert.deepEqual([fx.queue.get(one.key)?.state, fx.queue.get(two.key)?.state], ['running', 'running']);
    assert.deepEqual(fx.queue.admit(POOL, actorB, at(1)), { status: 'busy', active: [one.key, two.key] });
    fx.queue.complete(one.key, 'v1', at(2));
    assert.deepEqual(fx.queue.admit(POOL, actorB, at(3)), { status: 'busy', active: [two.key] });
    fx.queue.complete(two.key, 'v2', at(4));
    const admitted = fx.queue.admit(POOL, actorB, at(5));
    assert.equal(admitted.status, 'admitted');
    if (admitted.status === 'admitted') assert.equal(admitted.request.key, next.key);
  });
});

test('R3 decision 1 F1: at limit 1 an omitted evidence leaves none, and an empty or white-space-only evidence is stored as given, through the command and setPoolLimit [R2] [R5]', async () => {
  await withFixture(async (fx) => {
    for (const [pool, evidence] of [['omitted', undefined], ['empty', ''], ['blank', '  '], ['text', 'one slot again']] as Array<[string, string | undefined]>) {
      const r = await limit(fx, '1', evidence, pool);
      assert.equal(r.status, 0, r.stderr);
      const stored = fx.queue.pool(pool).limit!;
      assert.deepEqual(Object.hasOwn(stored, 'evidence') ? stored.evidence : 'absent', evidence ?? 'absent', `${pool}: the command`);
      const status = await cli(fx, ['--no-json', 'review', 'status', '--pool', pool]);
      assert.equal(status.stdout.split('\n')[0], `pool ${pool}: active=0/1 resetAt=- limit set ${stored.at} by ${SESSION} (${evidence ?? '-'})`);
      const direct = fx.queue.setPoolLimit(`${pool}-direct`, 1, evidence).limit!;
      assert.deepEqual(Object.hasOwn(direct, 'evidence') ? direct.evidence : 'absent', evidence ?? 'absent', `${pool}: setPoolLimit`);
      assert.deepEqual(fx.queue.pool(`${pool}-direct`).limit, direct, `${pool}: setPoolLimit stores what it returns`);
    }
  });
});

test('acceptance 4: review status ends its first line with the limit, (-) without evidence, the line of main without a limit; every later write keeps the member [R2] [R5]', async () => {
  await withFixture(async (fx) => {
    const status = async (pool = POOL) => {
      const r = await cli(fx, ['--no-json', 'review', 'status', '--pool', pool]);
      assert.equal(r.status, 0, r.stderr);
      return r.stdout;
    };
    fx.queue.updatePool('other', (current) => ({ ...current, maxConcurrent: 2 }), T0);
    assert.equal(await status('other'), 'pool other: active=0/2 resetAt=-\n  (empty)\n', 'a record without limit: the line of main');

    assert.equal((await limit(fx, '3', EVIDENCE)).status, 0);
    const withEvidence = fx.queue.pool(POOL).limit!;
    assert.equal(await status(), `pool ${POOL}: active=0/3 resetAt=- limit set ${withEvidence.at} by ${SESSION} (${EVIDENCE})\n  (empty)\n`);

    assert.equal((await limit(fx, '1')).status, 0);
    const kept = fx.queue.pool(POOL).limit!;
    assert.equal(await status(), `pool ${POOL}: active=0/1 resetAt=- limit set ${kept.at} by ${SESSION} (-)\n  (empty)\n`);

    const keeps = (step: string) => assert.deepEqual(fx.queue.pool(POOL).limit, kept, `${step} keeps limit`);
    const done = fx.queue.enqueue(input('k1')).request;
    keeps('an enqueue');
    assert.equal(fx.queue.admit(POOL, actorA, at(1)).status, 'admitted');
    keeps('an admission');
    fx.queue.complete(done.key, 'v', at(2));
    keeps('a completion');
    const held = running(fx.queue, 'k2');
    fx.queue.hold(held.key, at(30), 'quota', at(3));
    keeps('a quota hold');
    fx.queue.updatePool(POOL, (current) => ({ ...current, resetAt: undefined }), at(4));
    const gone = running(fx.queue, 'k3', { session: 'gone', pid: deadPid(), processStart: T0, host: hostName() });
    fx.queue.release(gone.key, 'owner gone', { now: at(5) });
    keeps('a release');
  });
});

test('acceptance 5: in a pool at 2 a quota hold removes only its own slot, admits nothing before the reset and keeps the later reset [R1]', async () => {
  await withFixture(async (fx) => {
    assert.equal((await limit(fx, '2', EVIDENCE)).status, 0);
    const one = running(fx.queue, 'q1');
    const two = running(fx.queue, 'q2');
    fx.queue.enqueue(input('q3'));
    fx.queue.hold(one.key, at(60), 'quota', at(1));
    assert.deepEqual(fx.queue.pool(POOL).active, [two.key]);
    assert.equal(fx.queue.get(two.key)?.state, 'running');
    assert.deepEqual(fx.queue.admit(POOL, actorB, at(2)), { status: 'reset-pending', resetAt: at(60) });
    fx.queue.hold(two.key, at(30), 'quota again', at(3));
    assert.equal(fx.queue.pool(POOL).resetAt, at(60), 'the later reset stays');
    assert.deepEqual(fx.queue.admit(POOL, actorB, at(59)), { status: 'reset-pending', resetAt: at(60) });
  });
});

test('acceptance 5: in a pool at 2 review release of one running request whose owner is gone leaves the other in active [R1]', async () => {
  await withFixture(async (fx) => {
    assert.equal((await limit(fx, '2', EVIDENCE)).status, 0);
    const alive = running(fx.queue, 'l1', actorA);
    const gone = running(fx.queue, 'l2', { session: 'gone', pid: deadPid(), processStart: T0, host: hostName() });
    const released = await cli(fx, ['--no-json', 'review', 'release', gone.key, '--reason', 'owner gone']);
    assert.equal(released.status, 0, released.stderr);
    assert.deepEqual(fx.queue.pool(POOL).active, [alive.key]);
    assert.equal(fx.queue.get(alive.key)?.state, 'running');
  });
});

const Y = 'T1-LY';
const Z = 'T1-LZ';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';

test('acceptance 5: in a pool at 2 with the first card\'s formal request running, a second card is admitted and decided and the first card\'s candidate waits on status running [R1]', async () => {
  const fx = makeFixture({ config: { gateRequired: true, formalReview: { command: ['fake-p', '--schema', '{schema}', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false } } });
  try {
    const spawned = { r3: 0 };
    const exec = scriptedRunner({
      'git diff --numstat': { stdout: '0\t0\tsrc/t1-lyz.ts\n' },
      'git diff --name-only': { stdout: 'src/t1-lyz.ts\u0000' },
      'git diff': { stdout: 'diff --git a/src/t1-lyz.ts b/src/t1-lyz.ts\n+export const lyz = 1;\n' },
      'fake-p': () => {
        spawned.r3 += 1;
        return { stdout: PASS };
      },
    });
    for (const id of [Y, Z]) writeCard(fx, { id, title: `review limit ${id}`, allowPaths: ['src/t1-lyz.ts'] });
    const goalId = goalForCards(fx, [Y, Z]).id;
    const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner: exec });
    for (const id of [Y, Z]) {
      let r = runner.next(fx.goal(goalId), fx.card(id), fx.controller.ensureCardRun(fx.goal(goalId), id));
      assert.equal(r.directive.kind, 'prepare', r.directive.narration);
      r = runner.next(fx.goal(goalId), fx.card(id), r.run);
      assert.equal(r.directive.kind, 'build', r.directive.narration);
      runner.recordAttempt(fx.goal(goalId), fx.card(id), r.run, { outcome: 'success', dodReceipt: `dod:${id}`, redReceipt: `red:${id}`, candidateSha: `sha-${id.toLowerCase()}` });
      assert.equal(runner.next(fx.goal(goalId), fx.card(id), fx.store.getCardRun(goalId, id)!).directive.kind, 'review');
    }
    const pool = fx.config.reviewPool;
    assert.equal((await limit(fx, '2', EVIDENCE, pool)).status, 0);
    const review = (id: string) => runner.formalReview(fx.goal(goalId), fx.card(id), fx.store.getCardRun(goalId, id)!);

    // Both slots taken by other requests: Y's request is queued, and its key comes back on the wait.
    const others = [running(fx.queue, 'o1', actorB, pool), running(fx.queue, 'o2', actorB, pool)];
    let yKey = '';
    await assert.rejects(review(Y), (err: unknown) => {
      assert.ok(err instanceof ReviewPoolWaitError);
      assert.equal(err.status, 'busy');
      yKey = err.key;
      return true;
    });
    for (const other of others) fx.queue.complete(other.key, 'v', fx.now());
    // Another process admits Y's request: it runs, and holds one of the two slots.
    assert.equal(fx.queue.admit(pool, actorB, fx.now(), yKey).status, 'admitted');
    assert.equal(fx.queue.get(yKey)?.state, 'running');

    const decided = await review(Z);
    assert.equal(decided.classified.outcome, 'pass');
    assert.equal(spawned.r3, 1);
    await assert.rejects(review(Y), (err: unknown) => {
      assert.ok(err instanceof ReviewPoolWaitError);
      assert.equal(err.status, 'running');
      assert.equal(err.key, yKey);
      return true;
    });
    assert.equal(spawned.r3, 1);
  } finally {
    fx.cleanup();
  }
});
