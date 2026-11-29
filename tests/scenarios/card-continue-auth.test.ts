// Card T0-CONTINUE-AUTH-STOP (issue 655): `aidlc card continue` lifts a run stopped for auth after the owner's `gh auth login`,
// re-admits the goal stopped for auth, and the reviewed candidate ships with its receipts kept.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import fs, { readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture as fixture, writeCard, goalForCards, T0, type CardSpec } from './_harness.ts';
import { hostName } from '../../src/state/paths.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';
import { DryRunShipPath } from '../../src/delivery/ship.ts';
import * as continuation from '../../src/core/continuation.ts';
import type { CardRun } from '../../src/core/types.ts';

type Stored = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));
const CARD = 'T1-CA';
const FILE = 'src/t1-ca.ts';
const BY = 'the owner';
const REASON = 'gh auth login done for the personal account';
const SESSION = 'card-continue-auth';
const FAR = '2099-01-01T00:00:00.000Z';
const SPEC: CardSpec = { id: CARD, title: 'card continue auth', allowPaths: [FILE], requirements: ['R1. The change shall hold.'], acceptance: ['1. change holds. [R1]'], budget: 80 };
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
const CONFIG = { gateRequired: true, formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false, secondPass: false } };

/** The goal-record fault of tests/scenarios/card-continue-goal.test.ts: a throw from fs.renameSync onto the file `record`. */
const fault: { record?: string } = {};
const real = { renameSync: fs.renameSync };
const eio = () => Object.assign(new Error('EIO: injected'), { code: 'EIO' });
before(() => {
  Object.assign(fs, { renameSync: (from: fs.PathLike, to: fs.PathLike) => { if (fault.record && path.resolve(String(to)) === path.resolve(fault.record)) throw eio(); return real.renameSync(from, to); } });
  syncBuiltinESMExports();
});
after(() => { Object.assign(fs, real); syncBuiltinESMExports(); });

/** `body` on a one-card goal; with `stopped` (the default) the reviewed candidate's ship failed the account check, so the run and the goal are in STOP for auth. */
async function scenario(body: (s: ReturnType<typeof setup>) => Promise<void> | void, stopped = true) {
  const fx = fixture({ config: CONFIG, actor: { session: SESSION, pid: 1, processStart: T0, host: hostName() } });
  try {
    const s = setup(fx);
    await s.built();
    if (stopped) await s.stoppedForAuth();
    await body(s);
  } finally {
    fault.record = undefined;
    fx.cleanup();
  }
}
function setup(fx: ReturnType<typeof fixture>) {
  const ship = new DryRunShipPath(['auth-failed', 'merged']);
  const script = scriptedRunner({ 'git diff --name-only': { stdout: `${FILE}\u0000` }, 'git diff': { stdout: `diff --git a/${FILE} b/${FILE}\n+export const x = 1;\n` }, 'fake-r3': { stdout: PASS } });
  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: ship, now: fx.now, runner: script });
  writeCard(fx, SPEC);
  const goal = goalForCards(fx, [CARD]);
  writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ cardsDir: 'specs/tasks', shipPath: 'dry-run', worktreeRoot: path.join(fx.tmp, 'wt'), ...CONFIG }));
  const card = () => fx.card(CARD);
  const g = () => fx.goal(goal.id);
  const persisted = () => fx.store.getCardRun(goal.id, CARD)!;
  const next = () => runner.next(g(), card(), persisted()).directive as Stored;
  const runFile = fx.store.cardFile(goal.id, CARD);
  const goalFile = fx.store.goalFile(goal.id);
  const journalFile = path.join(fx.paths.journal, `${goal.id}.jsonl`);
  const events = (type?: string): Stored[] => readFileSync(journalFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((e) => !type || e['type'] === type);
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: SESSION };
  const cli = (...args: string[]) => spawnSync(process.execPath, [MAIN, ...args, '--goal', goal.id], { cwd: fx.tmp, env, encoding: 'utf8', timeout: 120_000, windowsHide: true });
  const stored = (): Stored => JSON.parse(readFileSync(runFile, 'utf8'));
  return {
    goal, g, persisted, next, events, cli, stored, ship,
    /** A run with a bound success: the next `card next` selects the R3 review. The CLI reads the real clock, so the deadline is far ahead of it. */
    built: () => {
      runner.next(g(), card(), fx.controller.ensureCardRun(g(), CARD));
      runner.recordAttempt(g(), card(), persisted(), { outcome: 'success', dodReceipt: 'dod:sha-1', redReceipt: 'red:1', candidateSha: 'sha-1' });
      fx.store.updateCardRun(goal.id, CARD, (r) => ({ ...r!, deadline: FAR }));
    },
    /** The R3 pass, then the ship, whose account check fails: the run stops for auth, and `aidlc next` stops the goal for it. */
    stoppedForAuth: async () => {
      assert.equal(next()['kind'], 'review');
      await runner.formalReview(g(), card(), persisted());
      assert.deepEqual([next()['kind'], persisted().state, persisted().stop?.reason], ['stop', 'STOP', 'auth']);
      assert.deepEqual([(fx.controller.next(goal.id) as Stored)['stop']?.reason, g().state], ['auth', 'STOP']);
    },
    continueCli: (...extra: string[]) => cli('card', 'continue', CARD, '--by', BY, '--reason', REASON, ...extra),
    go: () => runner.continueStop(g(), card(), { by: BY, reason: REASON }),
    continueCard: () => fx.controller.continueCard(runner, goal.id, card(), { by: BY, reason: REASON }),
    seedRun: (change: (run: Stored) => void) => { const run = stored(); change(run); writeFileSync(runFile, JSON.stringify(run, null, 2), 'utf8'); },
    seedGoal: (change: (goal: Stored) => void) => { const rec = JSON.parse(readFileSync(goalFile, 'utf8')); change(rec); writeFileSync(goalFile, JSON.stringify(rec, null, 2), 'utf8'); },
    changeCard: (delta: Partial<CardSpec>) => writeCard(fx, { ...SPEC, ...delta }),
    goalFile,
    bytes: () => [goalFile, journalFile, runFile].map((f) => readFileSync(f, 'utf8')),
  };
}
/** The fields of R2 a continuation of an auth stop keeps. */
const KEPT = ['candidate', 'dodReceipt', 'redReceipt', 'review', 'findings', 'ci', 'effort', 'deadline'];
const pick = (run: Stored) => Object.fromEntries(KEPT.map((k) => [k, run[k]]));
const strip = (e: Stored) => { const { eventKey: _key, ...data } = e['data']; return data; };
const withContinuation = (events: Stored[]) => events.filter((e) => e['data'].continuation);
/** One refused CLI act: exit 1, `cause` on stderr, and the goal file, the journal and the card-run file byte-identical. */
const refused = (s: ReturnType<typeof setup>, cause: RegExp, run: () => ReturnType<typeof spawnSync>) => {
  const held = s.bytes();
  const r = run();
  assert.equal(r.status, 1, String(r.stdout));
  assert.match(String(r.stderr), cause);
  assert.deepEqual(s.bytes(), held);
};

/**
 * Continue through the CLI, then `aidlc card next`, which selects SHIP and ships; the CLI's dry-run ship path merges, so the
 * directive it returns is the close of the verified merge. Returns the run before the act, that directive, the merge intents
 * journaled by the card next (their candidate digests) and the ATTEMPT_STARTED count before the act.
 */
async function continuedAndShipped(s: ReturnType<typeof setup>) {
  const was = s.stored();
  const startedBefore = s.events('ATTEMPT_STARTED').length;
  const r = s.continueCli();
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.deepEqual([report.continued, report.readmitted], [true, true]);
  const intentsBefore = s.events('OPERATION_INTENT').length;
  const directive = JSON.parse(s.cli('card', 'next', CARD).stdout)['directive'];
  const shipped = s.events('OPERATION_INTENT').slice(intentsBefore).filter((e) => e['data'].kind === 'merge').map((e) => e['data'].candidateDigest);
  return { was, report, directive, shipped, startedBefore };
}

test('acceptance 1: card continue on an auth stop exits 0 with continued=true readmitted=true, lifts the stop with every receipt kept and re-admits the goal; one CARD_STATE and one GOAL_STATE carry the continuation [R2] [R3]', () => scenario((s) => {
  const was = s.stored();
  const r = s.continueCli('--no-json');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /continued=true readmitted=true/);
  const now = s.stored();
  assert.deepEqual([now['state'], 'stop' in now, 'blocker' in now, now['continuations'].length], ['BUILD', false, false, 1]);
  assert.deepEqual(now['continuations'][0], { at: now['continuations'][0].at, by: BY, reason: REASON, stop: { reason: 'auth', detail: was['stop'].detail, at: was['stop'].at } });
  assert.deepEqual(pick(now), pick(was));
  assert.deepEqual([s.g().state, s.g().stop, s.g().terminal], ['CARDS', undefined, false]);
  assert.deepEqual(withContinuation(s.events('CARD_STATE')).map(strip), [{ from: 'STOP', to: 'readmitted', continuation: { by: BY, reason: REASON, stop: 'auth' } }]);
  assert.deepEqual(withContinuation(s.events('GOAL_STATE')).map((e) => [e['data'].from, e['data'].to, e['data'].continuation]), [['STOP', 'CARDS', { cardId: CARD, by: BY }]]);
}));

test('acceptance 1: the card next after the continuation ships the same candidate with the DoD receipt, the R3 pass and the effort attempts of before the stop, and starts no attempt [R2]', () => scenario(async (s) => {
  const { was, directive, shipped, startedBefore } = await continuedAndShipped(s);
  assert.deepEqual([shipped, directive.kind], [[was['candidate'].digest], 'close'], JSON.stringify(directive));
  assert.ok(s.stored()['mergeVerified'], 'the merge is verified');
  const now = s.stored();
  assert.deepEqual([now['candidate'].digest, now['candidate'].sha, now['dodReceipt'], now['review'].invocations], [was['candidate'].digest, was['candidate'].sha, was['dodReceipt'], was['review'].invocations]);
  assert.deepEqual(now['effort'].attempts, was['effort'].attempts);
  assert.equal(s.events('ATTEMPT_STARTED').length, startedBefore);
}));

test('acceptance 1, the runner: continueStop on a run stopped for auth clears the stop and keeps every other field, owing one CARD_STATE with the continuation [R2]', () => scenario((s) => {
  const was = s.stored();
  const run = s.go();
  assert.deepEqual([run.state, run.stop, run.blocker, run.continuations.map((c) => c.stop.reason)], ['BUILD', undefined, undefined, ['auth']]);
  assert.deepEqual(pick(s.stored()), pick(was));
  assert.deepEqual(withContinuation(s.events('CARD_STATE')).map(strip), [{ from: 'STOP', to: 'readmitted', continuation: { by: BY, reason: REASON, stop: 'auth' } }]);
}));

test('acceptance 2: after the ship that follows the continuation, aidlc audit verify reports no WORK_AFTER_TERMINAL [R4]', () => scenario(async (s) => {
  const { was, directive, shipped } = await continuedAndShipped(s);
  assert.deepEqual([shipped, directive.kind], [[was['candidate'].digest], 'close'], JSON.stringify(directive));
  const r = s.cli('audit', 'verify', '--json');
  assert.deepEqual([r.status, r.signal, r.error], [0, null, undefined], `${r.stdout}${r.stderr}`);
  const reports = JSON.parse(r.stdout) as Stored[];
  assert.deepEqual(reports.map((x) => [x['goalId'], x['journal'].ok, x['findings'].filter((f: Stored) => f['code'] === 'WORK_AFTER_TERMINAL')]), [[s.goal.id, true, []]]);
}));

test('acceptance 3: --decisions 1 on an auth stop is refused with its cause and no byte changed [R1]', () => scenario((s) => {
  refused(s, /decisions 1 is given: a continuation of an auth stop lifts the stop, not R3 decisions/, () => s.continueCli('--decisions', '1'));
}));

test('acceptance 3: a blank --by on an auth stop is refused with its cause and no byte changed [R1]', () => scenario((s) => {
  refused(s, /by is blank/, () => s.cli('card', 'continue', CARD, '--by', ' ', '--reason', REASON));
}));

test('acceptance 3: a blank --reason on an auth stop is refused with its cause and no byte changed [R1]', () => scenario((s) => {
  refused(s, /reason is blank/, () => s.cli('card', 'continue', CARD, '--by', BY, '--reason', ' '));
}));

test('acceptance 3: a run in STOP for card on a goal stopped for auth is refused by the runner and no byte changed [R1]', () => scenario((s) => {
  s.seedRun((run) => { run['stop'].reason = 'card'; });
  refused(s, /the stop reason card is not review/, () => s.continueCli());
}));

test('acceptance 3: a run not in STOP on a goal stopped for auth is refused by the runner and no byte changed [R1]', () => scenario((s) => {
  s.seedRun((run) => { run['state'] = 'BUILD'; delete run['stop']; });
  refused(s, /the card run is in BUILD, not in STOP/, () => s.continueCli());
}));

test('acceptance 3: a goal in STOP for auth (a missing authority) whose card run is not stopped is refused by the runner and keeps its stop [R3]', () => scenario((s) => {
  // No card command makes a missing-authority stop (src/core/authorization.ts): the goal record is seeded through its file.
  s.seedGoal((goal) => Object.assign(goal, { state: 'STOP', terminal: true, stop: { reason: 'auth', detail: 'no merge authority recorded for these effects', nextAction: 'record the authority', global: true, at: T0, unresolvedOperations: [] } }));
  const state = s.stored()['state'];
  assert.notEqual(state, 'STOP');
  refused(s, new RegExp(`the card run is in ${state}, not in STOP`), () => s.continueCli());
  assert.deepEqual([s.g().state, s.g().stop?.reason], ['STOP', 'auth']);
}, false));

const AT = '2026-11-30T00:00:00.000Z';
const STOPPED = (reason: string) => ({ reason, detail: 'GitHub account/permission guard failed', nextAction: 'log in', global: true, at: T0, unresolvedOperations: [] }) as NonNullable<CardRun['stop']>;
/** continueAuthStop on `run` and `act`: asserts the throw names `cause` and that neither input changed. */
const throwsUnchanged = (run: Pick<CardRun, 'state' | 'stop'>, act: Parameters<typeof continuation.continueAuthStop>[1], cause: RegExp) => {
  const [r, a] = [structuredClone(run), structuredClone(act)];
  assert.throws(() => continuation.continueAuthStop(run, act), cause);
  assert.deepEqual([run, act], [r, a]);
};

test('continueAuthStop refusal 1: a run not in STOP is refused first, before the reason, decisions and blank checks [R1]', () => {
  throwsUnchanged({ state: 'BUILD', stop: STOPPED('card') }, { at: AT, by: ' ', reason: ' ', decisions: 1 }, /the card run is in BUILD, not in STOP/);
});

test('continueAuthStop refusal 2: a stop reason other than auth is refused after the state check, before decisions and blank checks [R1]', () => {
  throwsUnchanged({ state: 'STOP', stop: STOPPED('ci') }, { at: AT, by: ' ', reason: ' ', decisions: 1 }, /the stop reason ci is not auth/);
});

test('continueAuthStop refusal 3: decisions given is refused after the state and reason checks, before the blank checks [R1]', () => {
  throwsUnchanged({ state: 'STOP', stop: STOPPED('auth') }, { at: AT, by: ' ', reason: ' ', decisions: 1 }, /decisions 1 is given/);
});

test('continueAuthStop refusal 4: a blank by is refused after the state, reason and decisions checks, before the blank reason [R1]', () => {
  throwsUnchanged({ state: 'STOP', stop: STOPPED('auth') }, { at: AT, by: ' ', reason: ' ' }, /by is blank/);
});

test('continueAuthStop refusal 5: a blank reason is refused after every other check [R1]', () => {
  throwsUnchanged({ state: 'STOP', stop: STOPPED('auth') }, { at: AT, by: BY, reason: ' ' }, /reason is blank/);
});

test('continueAuthStop: the entry holds at, the trimmed by and reason and the lifted stop, and no decisions or admits [R1]', () => {
  const stop = STOPPED('auth');
  assert.deepEqual(continuation.continueAuthStop({ state: 'STOP', stop }, { at: AT, by: ` ${BY} `, reason: ` ${REASON} ` }), { at: AT, by: BY, reason: REASON, stop: { reason: 'auth', detail: stop.detail, at: stop.at } });
});

test('acceptance 4: with the goal write failing once after the runner\'s write, the card stop is lifted and the goal stays in STOP for auth; the rerun reports continued=false readmitted=true with one GOAL_STATE and no second continuation [R3]', () => scenario((s) => {
  fault.record = s.goalFile;
  try { assert.throws(() => s.continueCard(), /EIO: injected/); } finally { fault.record = undefined; }
  assert.deepEqual([s.persisted().state, s.persisted().stop, s.g().state, s.g().stop?.reason], ['BUILD', undefined, 'STOP', 'auth']);
  const r = s.continueCli();
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.deepEqual([report.continued, report.readmitted, s.g().state, s.persisted().continuations.length], [false, true, 'CARDS', 1]);
  assert.equal(withContinuation(s.events('GOAL_STATE')).length, 1);
  assert.equal(withContinuation(s.events('CARD_STATE')).length, 1);
}));

test('acceptance 4: card continue --decisions 1 on the rerun after an auth continuation whose re-admission failed is refused with a message that names auth, no GOAL_STATE appended and no byte changed [R1] [R3]', () => scenario((s) => {
  fault.record = s.goalFile;
  try { assert.throws(() => s.continueCard(), /EIO: injected/); } finally { fault.record = undefined; }
  assert.deepEqual([s.persisted().state, s.g().state, s.g().stop?.reason], ['BUILD', 'STOP', 'auth']);
  // The failed act appended its GOAL_STATE before the goal write threw: the refused rerun appends none.
  const readmissions = withContinuation(s.events('GOAL_STATE')).length;
  refused(s, /decisions 1 is given: a continuation of an auth stop lifts the stop, not R3 decisions/, () => s.continueCli('--decisions', '1'));
  assert.equal(withContinuation(s.events('GOAL_STATE')).length, readmissions);
}));

test('acceptance 5: the nextAction of the auth stop names gh auth login, aidlc card continue and never downgrade to local mode silently [R5]', () => scenario((s) => {
  const nextAction = s.persisted().stop!.nextAction;
  for (const part of ['gh auth login', `aidlc card continue ${CARD} --by <who> --reason <text>`, 'never downgrade to local mode silently']) assert.ok(nextAction.includes(part), `${part} in ${nextAction}`);
}));

test('acceptance 5: aidlc card amend on a run in STOP for auth prints a next that names aidlc card continue [R5]', () => scenario((s) => {
  s.changeCard({ requirements: ['R1. The change shall hold twice.'] });
  const r = s.cli('card', 'amend', CARD, '--by', BY, '--reason', 'requirement reworded');
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout) as Stored;
  assert.deepEqual([report['state'], s.persisted().stop?.reason], ['STOP', 'auth']);
  assert.ok(String(report['next']).includes(`aidlc card continue ${CARD}`), report['next']);
}));
