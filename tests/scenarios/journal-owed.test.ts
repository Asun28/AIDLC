/**
 * Card T0-JOURNAL-FAULT-EVENTS: the attempt, R2, R3 and merge-result events of a card run are journaled only after the
 * record write that commits the decision, and once; that write records the event on the run as owed (`journalOwed`), and
 * the next `card next`, `card attempt`, `review pre` or `review r3` appends an owed event the journal does not hold.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import fs, { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { goalForCards, makeFixture, writeCard, type Fixture } from './_harness.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { verifyAudit } from '../../src/audit/verifier.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { CardRun, type Card, type Goal, type JournalEvent } from '../../src/core/types.ts';
import { type AttemptArtifactId, readAttemptArtifact } from '../../src/state/attempt-artifacts.ts';
import { changelogSince010 } from '../infra/changelog.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CARD = 'T1-JO';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const BLOCK = '{"verdict":"block","reasons":["[spec] 6 tests @ src/t1-jo.ts:1: no RED -> add a failing test"],"axes":{"spec":{"verdict":"block","reasons":["tests"]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const R1_TYPES = ['ATTEMPT_STARTED', 'ATTEMPT_FINISHED', 'PRE_REVIEW_DECIDED', 'REVIEW_DECIDED', 'OPERATION_RESULT'];

interface Owed {
  key: string;
  type: string;
  generation: number;
  data: Record<string, unknown>;
}

interface Ctx {
  fx: Fixture;
  runner: CardRunner;
  goalId: string;
  card: Card;
  g: () => Goal;
  run: () => CardRun;
  cardFile: string;
  /** Reviewer runs so far, counted at the scripted runner. */
  spawned: { r2: number; r3: number };
}

/** The fixture of tests/scenarios/fault-points.test.ts, left after PREPARE (the next `card next` opens attempt 1). */
function prepared(r3 = PASS): Ctx {
  const fx = makeFixture({
    config: {
      gateRequired: true,
      preReview: { command: ['fake-r2'], reviewer: 'fake-r2', rounds: 1, timeoutMs: 1000, onExhausted: 'stop', shell: false },
      formalReview: { command: ['fake-p', '--schema', '{schema}', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false },
    },
  });
  const spawned = { r2: 0, r3: 0 };
  const runner = scriptedRunner({
    'git diff --numstat': { stdout: '0\t0\tsrc/t1-jo.ts\n' },
    'git diff --name-only': { stdout: 'src/t1-jo.ts\u0000' },
    'git diff': { stdout: 'diff --git a/src/t1-jo.ts b/src/t1-jo.ts\n+export const jo = 1;\n' },
    'fake-r2': () => (spawned.r2++, { stdout: PASS }),
    'fake-p': () => (spawned.r3++, { stdout: r3 }),
  });
  writeCard(fx, { id: CARD, title: 'journal owed', allowPaths: ['src/t1-jo.ts'] });
  const goalId = goalForCards(fx, [CARD]).id;
  const card = fx.card(CARD);
  const cardRunner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner });
  const g = () => fx.goal(goalId);
  const r = cardRunner.next(g(), card, fx.controller.ensureCardRun(g(), CARD));
  assert.equal(r.directive.kind, 'prepare', r.directive.narration);
  return { fx, runner: cardRunner, goalId, card, g, run: () => fx.store.getCardRun(goalId, CARD)!, cardFile: path.resolve(fx.paths.cards, goalId, `${CARD}.json`), spawned };
}

const next = (c: Ctx) => c.runner.next(c.g(), c.card, c.run());
/** The finished attempt's event data as `card attempt` records it, every field set. */
const FINISHED = { outcome: 'success', cause: 'none left', progress: true, evidence: 'dod 21/21' } as const;
const attempt = (c: Ctx): CardRun => c.runner.recordAttempt(c.g(), c.card, c.run(), { ...FINISHED, dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-jo' });
const HEX64 = /^[0-9a-f]{64}$/;

/**
 * A card at SHIP whose next `card next` merges on the GitHub ship path and reads the merge's ShippedFacts from gh and git
 * (the setup of T1-AUDIT-FACTS-2 acceptance 1 in tests/scenarios/t0-flow.test.ts): PR 42, head a..a, merge b..b, tree c..c.
 */
function shipWithFacts(record = (dry: CardRunner, g: () => Goal, card: Card, run: CardRun, head: string): unknown => dry.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: head })): Ctx {
  const [HEAD, MERGE, TREE] = ['a', 'b', 'c'].map((ch) => ch.repeat(40)) as [string, string, string];
  const fx = makeFixture();
  writeCard(fx, { id: CARD, title: 'journal owed facts' });
  const goalId = goalForCards(fx, [CARD]).id;
  const card = fx.card(CARD);
  const g = () => fx.goal(goalId);
  const dry = fx.runner();
  let r = dry.next(g(), card, fx.controller.ensureCardRun(g(), CARD));
  r = dry.next(g(), card, r.run);
  record(dry, g, card, r.run, HEAD);
  mkdirSync(path.join(fx.config.worktreeRoot, CARD, '.review'), { recursive: true });
  let merged = false;
  const script = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' },
    'git add -A': {},
    'git diff --cached --quiet': {},
    'git rev-parse --verify HEAD': { stdout: `${HEAD}\n` },
    'git fetch': {},
    'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: `${'d'.repeat(40)}\n` },
    'git merge-tree --write-tree HEAD': { stdout: `${'f'.repeat(40)}\n` },
    'git push': {},
    'gh pr list': { stdout: '[]' },
    'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' },
    'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr merge': () => ((merged = true), {}),
    'gh pr view 42 --repo o/r --json': () => ({ stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergeCommit: merged ? { oid: MERGE } : null }) }),
    [`git rev-parse ${MERGE}^{tree}`]: { stdout: `${TREE}\n` },
  });
  const github = { requiredChecks: ['ci'], requireVerdict: false, ciTimeoutMs: 0, ciPollMs: 1 };
  const ship = new GitHubShipPath({ mainRoot: fx.tmp, worktreeRoot: fx.config.worktreeRoot, repository: 'o/r', runner: script, ...github, sleep: () => {} });
  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, shipPath: 'github', repository: 'o/r', github }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: ship, now: fx.now, runner: script });
  return { fx, runner, goalId, card, g, run: () => fx.store.getCardRun(goalId, CARD)!, cardFile: path.resolve(fx.paths.cards, goalId, `${CARD}.json`), spawned: { r2: 0, r3: 0 } };
}
const preReview = (c: Ctx) => c.runner.preReview(c.g(), c.card, c.run());
const formalReview = (c: Ctx) => c.runner.formalReview(c.g(), c.card, c.run());

/** Attempt 1 running, as `card next` leaves it at BUILD. */
function atBuild(r3 = PASS): Ctx {
  const c = prepared(r3);
  assert.equal(next(c).directive.kind, 'build');
  return c;
}

/** At SHIP with an R2 pass, before `review r3`. */
async function atReview(r3 = PASS): Promise<Ctx> {
  const c = atBuild(r3);
  attempt(c);
  assert.equal(next(c).directive.kind, 'pre-review');
  await preReview(c);
  assert.equal(next(c).directive.kind, 'review');
  return c;
}

const events = (c: Ctx): JournalEvent[] => c.fx.events(c.goalId);
const ofType = (c: Ctx, type: string): JournalEvent[] => events(c).filter((e) => e.type === type);
const owedOf = (run: CardRun | Record<string, unknown>): Owed[] => (run as { journalOwed?: Owed[] }).journalOwed ?? [];

type Fault = { call: 'appendFileSync'; event: string } | { call: 'renameSync' };

/**
 * Run `body` with the first `fs.appendFileSync` of a journal line of `event`, or the first `fs.renameSync` onto the card-run
 * record, throwing an injected error (patched on the `node:fs` export, that one call only, restored in a finally).
 */
async function faulted(c: Ctx, fault: Fault, body: () => unknown): Promise<{ error: unknown; injected: Error }> {
  const target = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = target[fault.call]!;
  const injected = Object.assign(new Error(`EIO: injected ${fault.call}`), { code: 'EIO' });
  let fired = false;
  target[fault.call] = (...args: unknown[]) => {
    const hit = fault.call === 'renameSync' ? path.resolve(String(args[1])) === c.cardFile : String(args[0]).endsWith('.jsonl') && String(args[1]).includes(`"type":"${fault.event}"`);
    if (hit && !fired) {
      fired = true;
      throw injected;
    }
    return real(...args);
  };
  syncBuiltinESMExports();
  try {
    await body();
    return { error: undefined, injected };
  } catch (error) {
    return { error, injected };
  } finally {
    target[fault.call] = real;
    syncBuiltinESMExports();
  }
}

describe('T0-JOURNAL-FAULT-EVENTS: covered decision events follow their record write and reach the journal once', () => {
  it('a lost ATTEMPT_FINISHED append leaves the finished attempt and the owed event; the next card next appends it once, completed [acceptance 1]', async () => {
    const c = atBuild();
    const { error, injected } = await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_FINISHED' }, () => attempt(c));
    assert.equal(error, injected);
    const run = c.run();
    assert.deepEqual(run.effort?.attempts.map((a) => [a.n, a.outcome]), [[1, 'success']]);
    const owed = owedOf(run);
    assert.deepEqual(owed.map((o) => o.type), ['ATTEMPT_FINISHED']);
    assert.equal(ofType(c, 'ATTEMPT_FINISHED').length, 0);
    assert.equal(next(c).directive.kind, 'pre-review');
    const finished = ofType(c, 'ATTEMPT_FINISHED');
    assert.equal(finished.length, 1);
    assert.deepEqual(finished[0]!.data, { outcome: 'success', cause: 'none left', progress: true, evidence: 'dod 21/21', eventKey: owed[0]!.key, completed: true });
    const count = events(c).length;
    assert.equal(next(c).directive.kind, 'pre-review');
    assert.equal(events(c).length, count);
  });

  it('a lost record write of card attempt journals no ATTEMPT_FINISHED; the retried attempt journals exactly one [acceptance 2]', async () => {
    const c = atBuild();
    const { error, injected } = await faulted(c, { call: 'renameSync' }, () => attempt(c));
    assert.equal(error, injected);
    assert.equal(ofType(c, 'ATTEMPT_FINISHED').length, 0);
    assert.equal(next(c).directive.kind, 'build');
    attempt(c);
    assert.deepEqual(ofType(c, 'ATTEMPT_FINISHED').map((e) => e.data['outcome']), ['success']);
  });

  it('a lost record write of the BUILD step journals no ATTEMPT_STARTED; the next card next journals exactly one [acceptance 2]', async () => {
    const c = prepared();
    const { error, injected } = await faulted(c, { call: 'renameSync' }, () => next(c));
    assert.equal(error, injected);
    assert.equal(ofType(c, 'ATTEMPT_STARTED').length, 0);
    assert.equal(next(c).directive.kind, 'build');
    assert.deepEqual(ofType(c, 'ATTEMPT_STARTED').map((e) => e.data['n']), [1]);
  });

  it('a lost record write of the REVIEW_FIX step after an R3 block journals exactly one ATTEMPT_STARTED for the repair [acceptance 2]', async () => {
    const c = await atReview(BLOCK);
    assert.equal((await formalReview(c)).classified.outcome, 'block-defect');
    assert.equal(c.run().state, 'REVIEW_FIX');
    const { error, injected } = await faulted(c, { call: 'renameSync' }, () => next(c));
    assert.equal(error, injected);
    assert.equal(ofType(c, 'ATTEMPT_STARTED').filter((e) => e.data['reason'] === 'review-fix').length, 0);
    assert.equal(next(c).directive.kind, 'build');
    assert.deepEqual(ofType(c, 'ATTEMPT_STARTED').filter((e) => e.data['reason'] === 'review-fix').map((e) => e.data['n']), [2]);
  });

  it('a lost PRE_REVIEW_DECIDED append is made once by the next card next, completed, with the lists of the commit [acceptance 3]', async () => {
    const c = atBuild();
    attempt(c);
    assert.equal(next(c).directive.kind, 'pre-review');
    const { error, injected } = await faulted(c, { call: 'appendFileSync', event: 'PRE_REVIEW_DECIDED' }, () => preReview(c));
    assert.equal(error, injected);
    assert.equal(ofType(c, 'PRE_REVIEW_DECIDED').length, 0);
    const owed = owedOf(c.run()).filter((o) => o.type === 'PRE_REVIEW_DECIDED');
    assert.equal(owed.length, 1);
    assert.equal(next(c).directive.kind, 'review');
    const decided = ofType(c, 'PRE_REVIEW_DECIDED');
    assert.equal(decided.length, 1);
    // Every field the commit wrote: literals, and the receipt fields from the round the ledger holds.
    const round = c.run().preReview.rounds.at(-1)!;
    assert.match(String(round.receiptSha256), HEX64);
    assert.deepEqual(decided[0]!.data, { cycle: 0, round: 1, reviewer: 'fake-r2', candidateDigest: 'sha-jo', outcome: 'pass', runStatus: 'success', reasons: [], advisory: [], findings: [], reraised: [], resolved: [], verdictRef: round.verdictRef, receiptSha256: round.receiptSha256, durationMs: 0, perspectives: ['review:pass'], policyHash: round.policyHash, eventKey: owed[0]!.key, completed: true });
  });

  it('a lost REVIEW_DECIDED append is made once by the next card next, completed, without publication fields [acceptance 3]', async () => {
    const c = await atReview();
    const { error, injected } = await faulted(c, { call: 'appendFileSync', event: 'REVIEW_DECIDED' }, () => formalReview(c));
    assert.equal(error, injected);
    assert.equal(ofType(c, 'REVIEW_DECIDED').length, 0);
    const owed = owedOf(c.run()).filter((o) => o.type === 'REVIEW_DECIDED');
    assert.equal(owed.length, 1);
    assert.equal(next(c).directive.kind, 'close');
    const decided = ofType(c, 'REVIEW_DECIDED');
    assert.equal(decided.length, 1);
    const { receiptSha256, ...d } = decided[0]!.data;
    const invocation = c.run().review.invocations.at(-1)!;
    assert.match(String(receiptSha256), HEX64);
    assert.match(invocation.invocationId, /^r3:T1-JO\.r3\.1\.[0-9a-f]{8}$/);
    // Every field the commit wrote: literals, the ids and refs from the invocation the ledger holds; no publication field.
    assert.deepEqual(d, { invocationId: invocation.invocationId, reviewer: 'primary', candidateDigest: 'sha-jo', outcome: 'pass', mergeBlocking: false, decision: 'proceed-merge', runStatus: 'success', reasons: [], advisory: [], findings: [], reraised: [], resolved: [], verdictRef: invocation.verdictRef, durationMs: 0, policyHash: invocation.policyHash, eventKey: owed[0]!.key, completed: true });
  });

  it('a lost merge OPERATION_RESULT append is made once by the next card next with the owed operation, status and facts, and completed [acceptance 4]', async () => {
    const c = shipWithFacts();
    const { error, injected } = await faulted(c, { call: 'appendFileSync', event: 'OPERATION_RESULT' }, () => next(c));
    assert.equal(error, injected);
    assert.equal(ofType(c, 'OPERATION_RESULT').length, 0);
    const op = c.fx.ops.list({ cardId: CARD })[0]!;
    assert.equal(op.status, 'succeeded');
    const facts = { headSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', mergeSha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', tree: 'cccccccccccccccccccccccccccccccccccccccc', pr: 42 };
    assert.deepEqual(owedOf(c.run()).filter((o) => o.type === 'OPERATION_RESULT').map((o) => o.data), [{ operationId: op.id, status: 'succeeded', ...facts }]);
    assert.equal(next(c).directive.kind, 'close');
    assert.deepEqual(ofType(c, 'OPERATION_RESULT').map((e) => e.data), [{ operationId: op.id, status: 'succeeded', headSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', mergeSha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', tree: 'cccccccccccccccccccccccccccccccccccccccc', pr: 42, completed: true }]);
    next(c);
    assert.equal(ofType(c, 'OPERATION_RESULT').length, 1);
  });

  it('an owed merge result is not appended while the operation stays issued, nor once OPERATION_RECONCILED names it [acceptance 4]', async () => {
    const c = await atReview();
    await formalReview(c);
    const realMark = c.fx.ops.markResult.bind(c.fx.ops);
    const injected = new Error('EIO: injected markResult');
    c.fx.ops.markResult = () => {
      c.fx.ops.markResult = realMark;
      throw injected;
    };
    assert.throws(() => next(c), (err) => err === injected);
    const op = c.fx.ops.list({ cardId: CARD })[0]!;
    assert.equal(c.fx.ops.get(op.id)?.status, 'issued');
    assert.deepEqual(owedOf(c.run()).filter((o) => o.type === 'OPERATION_RESULT').map((o) => o.data['status']), ['succeeded']);
    next(c);
    next(c);
    assert.equal(ofType(c, 'OPERATION_RESULT').length, 0);
    c.fx.ops.reconcile(op.id, () => ({ status: 'succeeded' }));
    c.fx.journal(c.goalId).append({ type: 'OPERATION_RECONCILED', goalId: c.goalId, cardId: CARD, data: { operationId: op.id, status: 'succeeded' } });
    next(c);
    next(c);
    assert.equal(ofType(c, 'OPERATION_RESULT').length, 0);
  });

  it('review pre appends an owed ATTEMPT_FINISHED before its round [acceptance 5]', async () => {
    const c = atBuild();
    await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_FINISHED' }, () => attempt(c));
    const key = owedOf(c.run())[0]!.key;
    const before = events(c).length;
    await preReview(c);
    const appended = events(c).slice(before);
    assert.deepEqual([appended[0]!.type, appended[0]!.data], ['ATTEMPT_FINISHED', { outcome: 'success', cause: 'none left', progress: true, evidence: 'dod 21/21', eventKey: key, completed: true }]);
    const decided = appended.find((e) => e.type === 'PRE_REVIEW_DECIDED');
    assert.ok(decided && decided.seq > appended[0]!.seq);
  });

  it('a commit keeps an owed entry the journal does not hold beside its own [acceptance 5]', () => {
    const c = atBuild();
    const foreign: Owed = { key: 'k-foreign', type: 'OPERATION_RESULT', generation: c.g().generation, data: { operationId: 'op-none', status: 'succeeded' } };
    c.fx.store.updateCardRun(c.goalId, CARD, (current) => ({ ...current!, journalOwed: [foreign] }) as CardRun);
    attempt(c);
    const owed = owedOf(c.run());
    assert.deepEqual(owed.map((o) => o.type), ['OPERATION_RESULT', 'ATTEMPT_FINISHED']);
    assert.deepEqual(owed[0], foreign);
    assert.equal(ofType(c, 'OPERATION_RESULT').length, 0);
  });

  /** Each of the four commands on a run holding an owed event the journal lacks, left by a lost append of `event`. */
  const owing: Array<{ command: string; event: string; setup: () => Promise<Ctx>; run: (c: Ctx) => unknown }> = [
    { command: 'card next', event: 'ATTEMPT_FINISHED', setup: async () => { const c = atBuild(); await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_FINISHED' }, () => attempt(c)); return c; }, run: next },
    { command: 'card attempt', event: 'ATTEMPT_STARTED', setup: async () => { const c = prepared(); await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_STARTED' }, () => next(c)); return c; }, run: attempt },
    { command: 'review pre', event: 'ATTEMPT_FINISHED', setup: async () => { const c = atBuild(); await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_FINISHED' }, () => attempt(c)); return c; }, run: preReview },
    { command: 'review r3', event: 'PRE_REVIEW_DECIDED', setup: async () => { const c = atBuild(); attempt(c); next(c); await faulted(c, { call: 'appendFileSync', event: 'PRE_REVIEW_DECIDED' }, () => preReview(c)); return c; }, run: formalReview },
  ];
  for (const o of owing) {
    it(`a ${o.command} whose owed ${o.event} append throws rejects with that error, runs no reviewer and leaves the card run and the journal unchanged [acceptance 5] [R4]`, async () => {
      const c = await o.setup();
      assert.equal(owedOf(c.run()).filter((e) => e.type === o.event).length, 1);
      const before = c.run();
      const count = events(c).length;
      const spawned = { ...c.spawned };
      const { error, injected } = await faulted(c, { call: 'appendFileSync', event: o.event }, () => o.run(c));
      assert.equal(error, injected);
      assert.deepEqual(c.run(), before);
      assert.equal(events(c).length, count);
      assert.deepEqual(c.spawned, spawned);
    });
  }

  /** A runner over the same state whose configuration `patch` changes. */
  const runnerWith = (c: Ctx, patch: (config: Fixture['config']) => Fixture['config']): CardRunner =>
    new CardRunner({ paths: c.fx.paths, repo: c.fx.repo, config: patch(c.fx.config), store: c.fx.store, leases: c.fx.leases, queue: c.fx.queue, ops: c.fx.ops, shipPath: new DryRunShipPath(['merged']), now: c.fx.now, runner: scriptedRunner({}) });
  /** Each guard a command checks after its R4 appends: the call is refused there, and the owed event is journaled first. */
  const refusals: Array<{ guard: string; refused: RegExp; call: (c: Ctx) => unknown }> = [
    { guard: 'card attempt: a success that reports lost checks', refused: /cannot report lost checks/, call: (c) => c.runner.recordAttempt(c.g(), c.card, c.run(), { outcome: 'success', checksLost: ['dod'], dodReceipt: 'dod:2', redReceipt: 'red:1', candidateSha: 'sha-jo' }) },
    { guard: 'review r3: no formalReview.command', refused: /formalReview\.command is not configured/, call: (c) => runnerWith(c, (config) => ({ ...config, formalReview: { ...config.formalReview, command: [] } })).formalReview(c.g(), c.card, c.run()) },
    { guard: 'review pre: no preReview.command', refused: /preReview\.command is not configured/, call: (c) => runnerWith(c, (config) => ({ ...config, preReview: { ...config.preReview, command: [] } })).preReview(c.g(), c.card, c.run()) },
  ];
  for (const r of refusals) {
    it(`${r.guard} is refused only after the owed ATTEMPT_FINISHED is journaled once, completed [acceptance 5] [R4]`, async () => {
      const c = atBuild();
      await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_FINISHED' }, () => attempt(c));
      const owed = owedOf(c.run());
      assert.deepEqual(owed.map((o) => o.type), ['ATTEMPT_FINISHED']);
      await assert.rejects(async () => r.call(c), r.refused);
      assert.deepEqual(ofType(c, 'ATTEMPT_FINISHED').map((e) => [e.data['eventKey'], e.data['completed']]), [[owed[0]!.key, true]]);
    });
  }

  it('a card run without journalOwed parses unchanged, and card next on it appends only the events of its step [acceptance 6]', () => {
    const c = prepared();
    // A legacy record: a run of this card's own saves now carries its dispatch as owed (card T0-SIDE-WRITE-FAULTS).
    const raw = JSON.parse(readFileSync(c.cardFile, 'utf8')) as Record<string, unknown>;
    delete raw['journalOwed'];
    writeFileSync(c.cardFile, JSON.stringify(raw));
    assert.equal('journalOwed' in raw, false);
    assert.deepEqual(CardRun.parse(raw), raw);
    const before = events(c).length;
    assert.equal(next(c).directive.kind, 'build');
    assert.deepEqual(events(c).slice(before).filter((e) => R1_TYPES.includes(e.type)).map((e) => [e.type, e.data['n']]), [['ATTEMPT_STARTED', 1]]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Terminal accounting (R11, R3 decision 3 F5): a recovered attempt counts at the write that committed it, not at its append.
// ---------------------------------------------------------------------------------------------------------------------

describe('acceptance 12: a recovered attempt counts at startedAt in the terminal accounting', () => {
  const BEFORE = '2026-09-11T01:00:00.000Z';
  const STOP = '2026-09-11T02:00:00.000Z';
  const AFTER = '2026-09-11T03:00:00.000Z';
  const LATER_STOP = '2026-09-11T04:00:00.000Z';
  type Row = [JournalEvent['type'], number, Record<string, unknown>, string];
  const stopped = (generation: number, ts: string): Row => ['GOAL_STOPPED', generation, { reason: 'tool' }, ts];
  const resumed = (generation: number, ts: string): Row => ['GOAL_TAKEOVER', generation, { linkedFrom: `g-recovered@${generation - 1}` }, ts];
  const recovered = (generation: number, startedAt: unknown, ts = AFTER): Row => ['ATTEMPT_STARTED', generation, { n: 1, completed: true, startedAt }, ts];
  const counted = (rows: Row[]): number => {
    const fx = makeFixture();
    try {
      const journal = fx.journal('g-recovered');
      for (const [type, generation, data, ts] of rows) journal.append({ type, goalId: 'g-recovered', generation, data, ts });
      const finding = verifyAudit({ goalId: 'g-recovered', journal, now: fx.now() }).findings.find((f) => f.code === 'WORK_AFTER_TERMINAL');
      return Number(finding?.detail.match(/^\d+/)?.[0] ?? 0);
    } finally {
      fx.cleanup();
    }
  };

  const noFinding = (c: Ctx): void => assert.equal(verifyAudit({ goalId: c.goalId, journal: c.fx.journal(c.goalId), now: c.fx.now() }).findings.find((f) => f.code === 'WORK_AFTER_TERMINAL'), undefined);

  /** The ATTEMPT_STARTED append of `lose` fails, the goal stops, and the next `card next` appends the one event, marked, after the stop. */
  const recoveredAfterStop = async (c: Ctx, lose: () => unknown): Promise<JournalEvent> => {
    const before = ofType(c, 'ATTEMPT_STARTED').length;
    await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_STARTED' }, lose);
    assert.equal(ofType(c, 'ATTEMPT_STARTED').length, before);
    c.fx.advance(60_000);
    c.fx.controller.report({ goalId: c.goalId, generation: 0, result: 'cancel', data: {} });
    next(c);
    const appended = ofType(c, 'ATTEMPT_STARTED').slice(before);
    assert.equal(appended.length, 1);
    const recovered = appended[0]!;
    assert.equal(recovered.data['completed'], true);
    assert.equal(recovered.data['startedAt'], c.run().effort?.attempts.find((a) => a.n === recovered.data['n'])?.startedAt);
    assert.ok(events(c).findIndex((e) => e.data['eventKey'] === recovered.data['eventKey']) > events(c).findIndex((e) => e.type === 'GOAL_STOPPED'));
    assert.ok(Date.parse(String(recovered.data['startedAt'])) < Date.parse(ofType(c, 'GOAL_STOPPED')[0]!.ts));
    noFinding(c);
    return recovered;
  };

  it('the attempt of the BUILD step, recovered after the stop, is no finding', async () => {
    const c = prepared();
    assert.equal((await recoveredAfterStop(c, () => next(c))).data['n'], 1);
  });

  it('the attempt of the REVIEW_FIX step, recovered after the stop, is no finding', async () => {
    const c = await atReview(BLOCK);
    assert.equal((await formalReview(c)).classified.outcome, 'block-defect');
    assert.equal((await recoveredAfterStop(c, () => next(c))).data['reason'], 'review-fix');
  });

  it('the implicit attempt of card attempt, recovered after the stop, is no finding', async () => {
    const c = prepared();
    assert.equal((await recoveredAfterStop(c, () => attempt(c))).data['implicit'], true);
  });

  it('a generation 0 attempt recovered after a stop and a resume keeps generation 0 and is no finding', async () => {
    const c = prepared();
    await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_STARTED' }, () => next(c));
    c.fx.advance(60_000);
    c.fx.controller.report({ goalId: c.goalId, generation: 0, result: 'cancel', data: {} });
    c.fx.advance(60_000);
    c.fx.controller.report({ goalId: c.goalId, generation: 0, result: 'resume', data: { reason: 'user resume' } });
    assert.equal(c.g().generation, 1);
    next(c);
    const appended = ofType(c, 'ATTEMPT_STARTED');
    assert.equal(appended.length, 1);
    assert.equal(appended[0]?.generation, 0);
    assert.equal(appended[0]?.data['completed'], true);
    noFinding(c);
  });

  const cases: Array<[string, Row[], number]> = [
    ['marked, started before the stop', [stopped(0, STOP), recovered(0, BEFORE)], 0],
    ['generation 0, started before its stop, appended after a resume to generation 1', [stopped(0, STOP), resumed(1, AFTER), recovered(0, BEFORE, LATER_STOP)], 0],
    ['started after a time stop was re-admitted and before the next stop of that generation', [stopped(0, STOP), ['GOAL_STATE', 0, { from: 'STOP', to: 'CARDS' }, STOP], ['GOAL_STOPPED', 0, { reason: 'time' }, LATER_STOP], recovered(0, AFTER, LATER_STOP)], 0],
    ['unmarked, with a startedAt before the stop', [stopped(0, STOP), ['ATTEMPT_STARTED', 0, { n: 1, startedAt: BEFORE }, AFTER]], 1],
    ['marked, no startedAt', [stopped(0, STOP), ['ATTEMPT_STARTED', 0, { n: 1, completed: true }, AFTER]], 1],
    ['marked, a startedAt that is not a date', [stopped(0, STOP), recovered(0, 'not a date')], 1],
    ['marked, a startedAt that is not a string', [stopped(0, STOP), recovered(0, 1)], 1],
    ['marked, started at the stop', [stopped(0, STOP), recovered(0, STOP)], 1],
    ['marked, started after the stop', [stopped(0, STOP), recovered(0, AFTER)], 1],
    ['generation 0, started after its stop and before the stop of generation 1', [stopped(0, STOP), resumed(1, AFTER), stopped(1, LATER_STOP), recovered(0, AFTER, LATER_STOP)], 1],
    ['a marked OPERATION_ISSUED is not a recovered event', [stopped(0, STOP), ['OPERATION_ISSUED', 0, { completed: true, startedAt: BEFORE }, AFTER]], 1],
  ];
  for (const [name, rows, expected] of cases) {
    it(`${name}: ${expected} counted`, () => assert.equal(counted(rows), expected));
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Doc text (acceptance 8): each sentence and the phrase in its place, and removing any one fails the check.
// ---------------------------------------------------------------------------------------------------------------------

const lf = (file: string): string => readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

const OPERATIONS_SENTENCES = [
  'The card runner journals `ATTEMPT_STARTED`, `ATTEMPT_FINISHED`, `PRE_REVIEW_DECIDED`, `REVIEW_DECIDED` and the merge `OPERATION_RESULT` only after the card-run write that commits the decision, and once (card T0-JOURNAL-FAULT-EVENTS): that write records the event on the run as owed, the command appends it after the write, and an append that did not land is made, marked `completed: true`, by the next `card next`, `card attempt`, `review pre` or `review r3` on the card.',
  'A merge result is appended only while the operation ledger shows that result, and never once `aidlc ops reconcile` has journaled `OPERATION_RECONCILED` for the operation.',
  'An owed `ATTEMPT_STARTED` carries `startedAt`, the start time its attempt record holds, and `WORK_AFTER_TERMINAL` does not count one marked `completed: true` whose `startedAt` precedes the last disposition of its generation, so an attempt committed before a goal stopped and journaled after it is no finding, and one committed after the stop still is.',
];
const ARCHITECTURE_SENTENCE = 'The card runner appends an attempt, R2, R3 or merge-result event only after the card-run write that commits its decision, which records the event as owed (`CardRun.journalOwed`); an append that did not land is made by the next card-run command on the card, so each such event reaches the journal once and never ahead of its record (card T0-JOURNAL-FAULT-EVENTS).';
const ARCHITECTURE_PHRASE = 'the decision events still owed to the journal (`journalOwed`)';
const CHANGELOG_SENTENCES = [
  '- T0-JOURNAL-FAULT-EVENTS (bugfix): the attempt, R2, R3 and merge-result events of a card run are journaled only after the record write that commits the decision, and once: the write records the event on the card run as owed (`CardRun.journalOwed`), and an append that did not land is made, marked `completed: true`, by the next `card next`, `card attempt`, `review pre` or `review r3` on the card.',
  'Before, a failed record write after `ATTEMPT_STARTED` or `ATTEMPT_FINISHED` journaled the attempt event twice, and a failed append after an R2, R3 or merge commit lost the event for good, which also hid a shipped card from `aidlc audit verify --claim-full`.',
  '`verifyAudit` does not count a recovered `ATTEMPT_STARTED` as `WORK_AFTER_TERMINAL` when its `startedAt` precedes the last disposition of its generation.',
];

const section = (doc: string, heading: string): string => {
  const start = doc.indexOf(`\n${heading}\n`);
  if (start < 0) return '';
  const end = doc.indexOf('\n## ', start + heading.length + 2);
  return doc.slice(start, end < 0 ? undefined : end);
};

interface DocPin {
  name: string;
  file: string;
  text: string;
  holds: (doc: string, text: string) => boolean;
}

/** OPERATIONS, Audit: after the paragraph that lists the `verify` findings. */
const inAudit = (doc: string, text: string): boolean => {
  const audit = section(doc, '## Audit');
  const findings = audit.indexOf('`verify` reports the level');
  return findings >= 0 && audit.indexOf(text) > audit.indexOf('\n\n', findings);
};
/** ARCHITECTURE, Evidence and audit chain: the end of item 1. */
const endOfItem1 = (doc: string, text: string): boolean => (section(doc, '## Evidence and audit chain').split('\n').find((l) => l.startsWith('1. ')) ?? '').endsWith(` ${text}`);
/** ARCHITECTURE, Persisted state: the card-run row, after the run revision. */
const inCardRow = (doc: string, text: string): boolean => {
  const row = doc.split('\n').find((l) => l.startsWith('| `cards/<goalId>/<cardId>.json` |')) ?? '';
  return row.includes(`the run revision (compare-and-set for snapshot writes), ${text}`);
};
const inUnreleased = (doc: string, text: string): boolean => changelogSince010(doc).includes(text);

const DOC_PINS: DocPin[] = [
  ...OPERATIONS_SENTENCES.map((text, n) => ({ name: `OPERATIONS sentence ${n + 1}`, file: 'docs/OPERATIONS.md', text, holds: inAudit })),
  { name: 'ARCHITECTURE sentence', file: 'docs/ARCHITECTURE.md', text: ARCHITECTURE_SENTENCE, holds: endOfItem1 },
  { name: 'ARCHITECTURE phrase', file: 'docs/ARCHITECTURE.md', text: ARCHITECTURE_PHRASE, holds: inCardRow },
  ...CHANGELOG_SENTENCES.map((text, n) => ({ name: `CHANGELOG sentence ${n + 1}`, file: 'CHANGELOG.md', text, holds: inUnreleased })),
];

describe('T0-JOURNAL-FAULT-EVENTS doc text [acceptance 8]', () => {
  for (const pin of DOC_PINS) {
    it(`${pin.file} carries the ${pin.name} in its place, and removing it fails the check`, () => {
      const doc = lf(pin.file);
      assert.ok(pin.holds(doc, pin.text), `${pin.file}: ${pin.text}`);
      assert.equal(pin.holds(doc.replace(pin.text, ''), pin.text), false);
    });
  }
});

// Card T0-SHIP-LOST-APPEND-FAILED (issue 821): a failed ship's OPERATION_RESULT is owed in its result write, and the ledger
// marks the operation `failed` after that write.
import { candidateShaFor } from './_harness.ts';
import { type ShipOutcomeClass, type ShipRequest, type ShipResult } from '../../src/delivery/ship.ts';
import { finishAttempt, startAttempt } from '../../src/core/effort.ts';
import { reopenEpisode } from '../../src/loop/card-runner.ts';
import type { EffortEpisode, StopRecord } from '../../src/core/types.ts';

/** A dry-run ship path that runs `during` at dispatch and `after` once the ship returns, with the stderr of each call. */
class HookedShipPath extends DryRunShipPath {
  during?: (req: ShipRequest) => void;
  after?: () => void;
  stderrs: string[] = [];
  override ship(req: ShipRequest): ShipResult {
    this.during?.(req);
    const r = super.ship(req);
    this.after?.();
    const stderr = this.stderrs[this.requests.length - 1];
    return stderr === undefined ? r : { ...r, receipt: { ...r.receipt, exitCode: 0, stderr } };
  }
}

/** The fixture of the card: PREPARE, BUILD, a success with DoD and RED receipts; the next `card next` ships. No reviewer. */
function shipFailing(outcomes: ShipOutcomeClass[], tierS = false): Ctx & { ship: HookedShipPath } {
  const fx = makeFixture();
  writeCard(fx, { id: CARD, title: 'journal owed failed ship', ...(tierS ? { tier: 'S' as const, reviewGate: 'codex {verdict:pass}' } : {}) });
  const goalId = goalForCards(fx, [CARD]).id;
  const card = fx.card(CARD);
  const g = () => fx.goal(goalId);
  const ship = new HookedShipPath(outcomes);
  const runner = fx.runner(ship);
  let r = runner.next(g(), card, fx.controller.ensureCardRun(g(), CARD));
  r = runner.next(g(), card, r.run);
  runner.recordAttempt(g(), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: candidateShaFor(CARD) });
  return { fx, runner, goalId, card, g, run: () => fx.store.getCardRun(goalId, CARD)!, cardFile: path.resolve(fx.paths.cards, goalId, `${CARD}.json`), spawned: { r2: 0, r3: 0 }, ship };
}
/** The one operation of the card; call it before a second ship, since the ledger lists operations in no fixed order. */
const firstOp = (c: Ctx) => {
  const ops = c.fx.ops.list({ cardId: CARD });
  assert.equal(ops.length, 1, 'one operation');
  return ops[0]!;
};
const resultsOf = (c: Ctx, operationId: string) => ofType(c, 'OPERATION_RESULT').filter((e) => e.data['operationId'] === operationId).map((e) => e.data);
const lostResult = (c: Ctx) => faulted(c, { call: 'appendFileSync', event: 'OPERATION_RESULT' }, () => next(c));

describe('T0-SHIP-LOST-APPEND-FAILED: a lost append or write of a failed ship adds no ship dispatch', () => {
  it('acceptance 1: a lost OPERATION_RESULT append of a dod-failed ship leaves BUILD, the operation failed, the result owed and the refutation journaled [R1] [R3]', async () => {
    const c = shipFailing(['dod-failed']);
    try {
      const { error, injected } = await lostResult(c);
      assert.equal(error, injected);
      const run = c.run();
      assert.deepEqual([run.state, run.dodReceipt], ['BUILD', undefined]);
      const op = firstOp(c);
      assert.equal(c.fx.ops.get(op.id)?.status, 'failed');
      assert.deepEqual(owedOf(run).filter((o) => o.type === 'OPERATION_RESULT').map((o) => o.data), [{ operationId: op.id, status: 'failed', outcome: 'dod-failed' }]);
      assert.deepEqual(ofType(c, 'OPERATION_RESULT'), [], 'not journaled');
      assert.deepEqual(ofType(c, 'ATTEMPT_FINISHED').filter((e) => e.data['refutedBy']).map((e) => e.data['refutedBy']), ['ship dod-failed']);
    } finally {
      c.fx.cleanup();
    }
  });

  it('acceptance 2 (a): dod-failed with its result append lost, then card next builds, appends the result once, completed, and ships nothing [R2]', async () => {
    const c = shipFailing(['dod-failed', 'merged']);
    try {
      await lostResult(c);
      const op = firstOp(c);
      assert.equal(next(c).directive.kind, 'build');
      assert.equal(c.ship.requests.length, 1);
      assert.deepEqual(resultsOf(c, op.id), [{ operationId: op.id, status: 'failed', outcome: 'dod-failed', completed: true }]);
    } finally {
      c.fx.cleanup();
    }
  });

  it('acceptance 2 (b): a tier-S review-no-verdict with its result append lost, then card next ships the retry and stops on review [R2]', async () => {
    const c = shipFailing(['review-no-verdict', 'review-no-verdict'], true);
    try {
      await lostResult(c);
      const op = firstOp(c);
      const r = next(c);
      assert.deepEqual(resultsOf(c, op.id), [{ operationId: op.id, status: 'failed', outcome: 'review-no-verdict', completed: true }]);
      assert.deepEqual([r.directive.kind, r.run.stop?.reason], ['stop', 'review'], r.directive.narration);
      assert.equal(c.ship.requests.length, 2);
    } finally {
      c.fx.cleanup();
    }
  });

  it('acceptance 2 (c): a quota hold with its result append lost waits until the hold passes, then ships once more [R2]', async () => {
    const c = shipFailing(['review-no-verdict', 'merged']);
    try {
      c.ship.stderrs = ['429 Too Many Requests\n'];
      await lostResult(c);
      const op = firstOp(c);
      c.fx.advance(14 * 60_000);
      const held = next(c);
      assert.deepEqual(resultsOf(c, op.id), [{ operationId: op.id, status: 'failed', outcome: 'review-no-verdict', completed: true }]);
      assert.equal(held.directive.kind, 'wait', held.directive.narration);
      assert.equal(c.ship.requests.length, 1, 'no ship while the hold stands');
      c.fx.advance(2 * 60_000);
      assert.equal(next(c).directive.kind, 'close');
      assert.equal(c.ship.requests.length, 2);
      assert.equal(resultsOf(c, op.id).length, 1, 'the first result once');
    } finally {
      c.fx.cleanup();
    }
  });

  it('acceptance 3: a running repair eligible for promotion journals ATTEMPT_FINISHED 3 and ATTEMPT_STARTED 5 when the result append is lost [R3]', async () => {
    const c = shipFailing(['dod-failed']);
    try {
      const T = c.fx.now();
      const fail = (ep: EffortEpisode, cause: string) => finishAttempt(startAttempt(ep, 'medium', T), { finishedAt: T, outcome: 'fail', cause, progress: true });
      let ep: EffortEpisode = fail(fail({ ...c.run().effort!, attempts: [], terminal: undefined, escalationUsed: false }, 'a'), 'b');
      ep = reopenEpisode(finishAttempt(startAttempt(ep, 'medium', T), { finishedAt: T, outcome: 'success', progress: true }))!;
      ep = startAttempt(finishAttempt(startAttempt(ep, 'medium', T), { finishedAt: T, outcome: 'not-counted', notCountedReason: 'quota' }), 'medium', T);
      c.fx.store.updateCardRun(c.goalId, CARD, (r) => ({ ...r!, effort: ep }));
      const before = events(c).length;
      const { error, injected } = await lostResult(c);
      assert.equal(error, injected);
      const appended = events(c).slice(before).filter((e) => e.type === 'ATTEMPT_FINISHED' || e.type === 'ATTEMPT_STARTED');
      assert.deepEqual(appended.map((e) => [e.type, e.data['n']]), [['ATTEMPT_FINISHED', 3], ['ATTEMPT_STARTED', 5]]);
      assert.equal(appended[1]!.data['promoted'], true);
      assert.deepEqual(owedOf(c.run()).filter((o) => o.type === 'OPERATION_RESULT').map((o) => o.data['status']), ['failed']);
    } finally {
      c.fx.cleanup();
    }
  });

  for (const [row, outcome, lose] of [
    ['(a) ci-red with the CI_CLASSIFIED append lost', 'ci-red', 'CI_CLASSIFIED'],
    ['(b) dod-failed with the first card-run rename after the ship path returns lost', 'dod-failed', 'rename'],
  ] as const) {
    it(`acceptance 4 ${row}: the operation stays issued and the next card next waits on it [R4]`, async () => {
      const c = shipFailing([outcome, 'merged']);
      try {
        const stored = readFileSync(c.cardFile, 'utf8');
        let armed = false;
        c.ship.after = () => (armed = true);
        const target = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
        const real = { rename: target['renameSync']!, append: target['appendFileSync']! };
        const injected = Object.assign(new Error('EIO: injected'), { code: 'EIO' });
        let fired = false;
        if (lose === 'rename') target['renameSync'] = (...args: unknown[]) => (armed && !fired && path.resolve(String(args[1])) === c.cardFile ? ((fired = true), (() => { throw injected; })()) : real.rename(...args));
        else target['appendFileSync'] = (...args: unknown[]) => (!fired && String(args[1]).includes(`"type":"${lose}"`) ? ((fired = true), (() => { throw injected; })()) : real.append(...args));
        syncBuiltinESMExports();
        try {
          assert.throws(() => next(c), (err) => err === injected);
        } finally {
          Object.assign(target, { renameSync: real.rename, appendFileSync: real.append });
          syncBuiltinESMExports();
        }
        const op = firstOp(c);
        assert.equal(c.fx.ops.get(op.id)?.status, 'issued');
        assert.deepEqual(ofType(c, 'OPERATION_RESULT'), []);
        assert.equal(readFileSync(c.cardFile, 'utf8'), stored, 'the stored run is unchanged by the command');
        const r = next(c);
        assert.equal(r.directive.kind, 'wait');
        assert.ok(JSON.stringify(r.directive).includes(`attached to running operation ${op.id}`), r.directive.narration);
        assert.equal(c.ship.requests.length, 1);
      } finally {
        c.fx.cleanup();
      }
    });
  }

  it('acceptance 5: a failed ship with no fault journals one OPERATION_RESULT with the exact data, owed in journalOwed [R5]', () => {
    const c = shipFailing(['dod-failed']);
    try {
      next(c);
      const op = firstOp(c);
      assert.deepEqual(ofType(c, 'OPERATION_RESULT').map((e) => e.data), [{ operationId: op.id, status: 'failed', outcome: 'dod-failed' }]);
      assert.deepEqual(owedOf(c.run()).filter((o) => o.type === 'OPERATION_RESULT').map((o) => o.data), [{ operationId: op.id, status: 'failed', outcome: 'dod-failed' }]);
    } finally {
      c.fx.cleanup();
    }
  });

  for (const [row, during, superseded] of [
    ['(a) a newer candidate recorded during the ship', (c: Ctx) => c.fx.store.saveCardRun(CardRun.parse({ ...c.run(), candidate: { sha: 'sha-newer', dirty: false, untracked: [], digest: 'sha-newer' }, dodReceipt: 'dod:newer', updatedAt: c.fx.now() })), true],
    ['(b) a stop saved during the ship', (c: Ctx) => c.fx.store.saveCardRun(CardRun.parse({ ...c.run(), state: 'STOP', stop: { reason: 'review', detail: 'stopped by the adjudicator', nextAction: 'human ruling', at: c.fx.now(), global: false, unresolvedOperations: [] } satisfies StopRecord, updatedAt: c.fx.now() })), false],
  ] as const) {
    it(`acceptance 6 ${row}: one OPERATION_RESULT, the history result [R6]`, () => {
      const c = shipFailing(['dod-failed']);
      try {
        c.ship.during = () => void during(c);
        const r = next(c);
        const op = firstOp(c);
        assert.deepEqual(ofType(c, 'OPERATION_RESULT').map((e) => e.data), [{ operationId: op.id, status: 'failed', outcome: 'dod-failed', superseded, stoppedMeanwhile: !superseded }]);
        assert.match(c.fx.ops.get(op.id)?.error ?? '', /while the ship was in flight$/);
        if (superseded) assert.deepEqual([r.directive.kind, r.directive.kind === 'wait' && r.directive.on], ['wait', 'candidate-changed']);
        else {
          assert.equal(r.directive.kind, 'stop');
          assert.equal(c.run().stop?.detail, 'stopped by the adjudicator', 'the saved stop is kept');
        }
      } finally {
        c.fx.cleanup();
      }
    });
  }
});

// Card T0-SHIP-APPENDS-OWED (issue 916): the history result of a ship superseded or stopped meanwhile is owed in its history write.
const newerCandidate = (c: Ctx) => c.fx.store.saveCardRun(CardRun.parse({ ...c.run(), candidate: { sha: 'sha-newer', dirty: false, untracked: [], digest: 'sha-newer' }, dodReceipt: 'dod:newer', updatedAt: c.fx.now() }));
const savedStop = (c: Ctx) => c.fx.store.saveCardRun(CardRun.parse({ ...c.run(), state: 'STOP', stop: { reason: 'review', detail: 'stopped by the adjudicator', nextAction: 'human ruling', at: c.fx.now(), global: false, unresolvedOperations: [] } satisfies StopRecord, updatedAt: c.fx.now() }));

describe('T0-SHIP-APPENDS-OWED: a lost history result append leaves the result owed; the next card next appends it once', () => {
  for (const [row, outcome, during, status] of [
    ['(a) dod-failed, a newer candidate saved during the ship', 'dod-failed', newerCandidate, 'failed'],
    ['(b) dod-failed, a stop saved during the ship', 'dod-failed', savedStop, 'failed'],
    ['(c) merged, a newer candidate saved during the ship', 'merged', newerCandidate, 'UNKNOWN'],
  ] as const) {
    it(`acceptance 1 ${row}: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]`, async () => {
      const c = shipFailing([outcome]);
      try {
        c.ship.during = () => void during(c);
        const { error, injected } = await lostResult(c);
        assert.equal(error, injected);
        const op = firstOp(c);
        assert.equal(c.fx.ops.get(op.id)?.status, status);
        const data = { operationId: op.id, status, outcome, superseded: during === newerCandidate, stoppedMeanwhile: during === savedStop };
        assert.deepEqual(owedOf(c.run()).filter((o) => o.type === 'OPERATION_RESULT').map((o) => o.data), [data]);
        assert.deepEqual(ofType(c, 'OPERATION_RESULT'), [], 'not journaled');
        next(c);
        assert.deepEqual(resultsOf(c, op.id), [{ ...data, completed: true }]);
      } finally {
        c.fx.cleanup();
      }
    });
  }
});

// Card T0-SHIP-REFUTE-OWED (issue 916): the promotion fixture of T0-SHIP-LOST-APPEND-FAILED acceptance 3, attempt 3 refuted, 5 promoted.
function promoting(): Ctx & { ship: HookedShipPath } {
  const c = shipFailing(['dod-failed', 'merged']);
  const [T, start] = [c.fx.now(), (ep: EffortEpisode) => startAttempt(ep, 'medium', c.fx.now())];
  const fail = (ep: EffortEpisode, cause: string) => finishAttempt(start(ep), { finishedAt: T, outcome: 'fail', cause, progress: true });
  const ep = reopenEpisode(finishAttempt(start(fail(fail({ ...c.run().effort!, attempts: [], terminal: undefined, escalationUsed: false }, 'a'), 'b')), { finishedAt: T, outcome: 'success', progress: true }))!;
  c.fx.store.updateCardRun(c.goalId, CARD, (r) => ({ ...r!, effort: start(finishAttempt(start(ep), { finishedAt: T, outcome: 'not-counted', notCountedReason: 'quota' })) }));
  return c;
}
const refuteEvents = (c: Ctx, from: number) => events(c).slice(from).filter((e) => ['ATTEMPT_FINISHED', 'ATTEMPT_STARTED', 'OPERATION_RESULT'].includes(e.type));
const owedKey = (c: Ctx, type: string) => owedOf(c.run()).find((o) => o.type === type && (o.data['refutedBy'] ?? o.data['promoted']) !== undefined)?.key;
describe('T0-SHIP-REFUTE-OWED: the refutation events of a failed ship are owed in its result write', () => {
  it('acceptance 2: a lost promoted ATTEMPT_STARTED leaves it and the result owed; the next card next appends each once, completed [R2] [R4]', async () => {
    const c = promoting();
    try {
      const at = c.fx.now();
      const { error, injected } = await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_STARTED' }, () => next(c));
      assert.equal(error, injected);
      assert.deepEqual(owedOf(c.run()).filter((o) => o.type === 'OPERATION_RESULT' || o.data['promoted']).map((o) => [o.type, o.data['n'] ?? o.data['status']]), [['ATTEMPT_STARTED', 5], ['OPERATION_RESULT', 'failed']]);
      assert.deepEqual(refuteEvents(c, 0).filter((e) => e.data['refutedBy'] || e.data['promoted'] || e.type === 'OPERATION_RESULT').map((e) => [e.type, e.data['n']]), [['ATTEMPT_FINISHED', 3]], 'the refutation journaled, the start and result not');
      const before = events(c).length;
      c.fx.advance(1000);
      next(c);
      assert.deepEqual(refuteEvents(c, before).map((e) => [e.type, e.data['completed'], e.data['startedAt']]), [['ATTEMPT_STARTED', true, at], ['OPERATION_RESULT', true, undefined]]);
    } finally {
      c.fx.cleanup();
    }
  });
  it('acceptance 3: with no fault the journal holds the refutation, the promoted start and the result, in order, with their keys [R2] [R3] [R5]', () => {
    const c = promoting();
    try {
      const [at, before] = [c.fx.now(), events(c).length];
      next(c);
      assert.deepEqual(refuteEvents(c, before).map((e) => e.type === 'OPERATION_RESULT' ? e.type : e.data), [
        { n: 3, outcome: 'fail', cause: 'ship dod-failed: dry-run outcome dod-failed', refutedBy: 'ship dod-failed', eventKey: owedKey(c, 'ATTEMPT_FINISHED') },
        { n: 5, effort: 'high', escalated: true, promoted: true, from: 'medium', reason: 'ship-failure', startedAt: at, eventKey: owedKey(c, 'ATTEMPT_STARTED') },
        'OPERATION_RESULT',
      ]);
    } finally {
      c.fx.cleanup();
    }
  });
});

describe('T0-ATTEMPT-ARTIFACT-JOURNAL: the files of a successful attempt are reachable from its ATTEMPT_FINISHED event', () => {
  const TEXTS = { 'review-proof': '| 1 | tests/a.test.ts | pass |\r\nnaïve 證據\r\n', 'pr-summary': '### What\nfix\n' };
  const fileBacked = (c: Ctx) => c.runner.recordAttempt(c.g(), c.card, c.run(), { ...FINISHED, dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'sha-jo', artifacts: TEXTS });
  const readBack = (c: Ctx, e: JournalEvent) => Object.fromEntries(Object.entries((e.data['artifacts'] ?? {}) as object).map(([role, ref]) => [role, readAttemptArtifact(c.fx.paths.evidence, { goalId: c.goalId, cardId: CARD, attempt: String(e.data['attempt']), role: role as AttemptArtifactId['role'] }, String(e.data['candidateDigest']), ref)]));
  it('T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 1: a failed save journals no reference, and a lost append is made once by card next with the references the save recorded [R2] [R3] [R4] [R5]', async () => {
    const c = atBuild(), DIGEST = '18e1f068d1803a54b3be7ed3e8d42f524e6f721d0bf680baa295f268cdb36204';
    c.fx.store.updateCardRun(c.goalId, CARD, (r) => ({ ...r!, amendments: [{ at: '2026-01-01T00:00:00.000Z', by: 'owner', reason: 'digest', revision: 1, changed: ['requirements'], invalidated: ['review'] }] }));
    const lost = await faulted(c, { call: 'renameSync' }, () => fileBacked(c));
    assert.deepEqual([lost.error, ofType(c, 'ATTEMPT_FINISHED'), c.run().evidence], [lost.injected, [], []]);
    const { error, injected } = await faulted(c, { call: 'appendFileSync', event: 'ATTEMPT_FINISHED' }, () => fileBacked(c));
    const key = owedOf(c.run())[0]!.key, refs = c.run().evidence;
    assert.deepEqual([error, next(c).directive.kind, next(c).directive.kind], [injected, 'pre-review', 'pre-review']);
    const finished = ofType(c, 'ATTEMPT_FINISHED');
    assert.deepEqual([finished.map((e) => e.data), readBack(c, finished[0]!)], [[{ ...FINISHED, attempt: key, n: 1, candidateSha: 'sha-jo', candidateDigest: DIGEST, artifacts: { 'review-proof': refs[0], 'pr-summary': refs[1] }, eventKey: key, completed: true }], TEXTS]);
  });
  it('T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 2: after PR 42 merges and its worktree is removed, its card and head lead to the event of the merged attempt, and the files of both attempts read back [R1] [R2] [R6]', () => {
    const c = shipWithFacts((dry, g, card, run, head) => {
      assert.throws(() => dry.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: 'dod:0', redReceipt: 'red:1', artifacts: TEXTS }), /refused/);
      dry.withdrawCandidate(g(), card, dry.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: 'e'.repeat(40), artifacts: { 'review-proof': 'first', 'pr-summary': undefined } }), 'repair');
      return dry.recordAttempt(g(), card, run, { outcome: 'success', dodReceipt: 'dod:2', redReceipt: 'red:1', candidateSha: head, artifacts: TEXTS });
    });
    assert.equal(next(c).directive.kind, 'close');
    fs.rmSync(path.join(c.fx.config.worktreeRoot, CARD), { recursive: true });
    const merge = ofType(c, 'OPERATION_RESULT').find((e) => e.data['pr'] === 42)!, attempts = ofType(c, 'ATTEMPT_FINISHED').filter((e) => e.cardId === merge.cardId && e.data['artifacts']);
    assert.deepEqual(attempts.map((e) => [e.data['n'], e.data['candidateSha'], readBack(c, e)]), [[1, 'e'.repeat(40), { 'review-proof': 'first' }], [2, merge.data['headSha'], TEXTS]]);
    assert.deepEqual(c.run().evidence.filter((r) => r.id.startsWith('attempt-')), attempts.flatMap((e) => Object.keys(TEXTS).flatMap((role) => (e.data['artifacts'] as Record<string, unknown>)[role] ?? [])));
  });
});
