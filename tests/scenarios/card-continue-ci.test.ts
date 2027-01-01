// Card T1-CONTINUE-CI: `aidlc card continue` returns a run stopped for ci to BUILD with the diagnosed failure a counted attempt.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import fs, { readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture as fixture, writeCard, goalForCards, InjectedShipPath, T0 } from './_harness.ts';
import { hostName } from '../../src/state/paths.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

for (const name of Object.keys(process.env).filter((n) => /^GIT_/i.test(n))) delete process.env[name]; // such a name can set an option or move git off the fixture
process.env['HOME'] = process.env['XDG_CONFIG_HOME'] = path.join(import.meta.dirname, 'no-git-settings'); // absent: git reads no settings of the user
type Stored = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));
const CARD = 'T1-CC';
const FILE = 'src/t1-cc.ts';
const BY = 'the owner';
const REASON = 'diagnosed: a fixture leak';
const CAUSE = `continuation by ${BY}: ${REASON}`;
const SESSION = 'card-continue-ci';
const PASS = '{"verdict":"pass","reasons":[],"axes":{"spec":{"verdict":"pass","reasons":[]},"standards":{"verdict":"pass","reasons":[]}}}\n';
/** The verdicts of the next R3 runs; a pass when it is empty. */
const verdicts: string[] = [];
const TRANSIENT = '[CI-GATE-LOG] actions/runs/12345/job/456\nError: read ECONNRESET while fetching artifact\n[CI-GATE-RED] [{"name":"build","conclusion":"failure"}]\n[CI-GATE-STEP] {"check":"build","job":"456","step":{"number":1,"name":"Set up job","conclusion":"failure"}}';
const UNCLASSIFIED = '[CI-GATE-RED] job failed: https://github.com/o/r/actions/runs/555 ... the runner lost contact';
const CONFIG = { gateRequired: true, formalReview: { command: ['fake-r3', '{instructions}'], reviewer: 'fake-r3', timeoutMs: 1000, shell: false, secondPass: false } };

/** The faults of tests/scenarios/fault-points.test.ts: a throw from fs.renameSync onto the card-run record, and from fs.appendFileSync onto the goal journal (`promoted`: onto a promoted ATTEMPT_STARTED line only). */
const fault = { record: false, append: false, promoted: false };
const real = { appendFileSync: fs.appendFileSync, renameSync: fs.renameSync };
const eio = () => Object.assign(new Error('EIO: injected'), { code: 'EIO' });
before(() => {
  Object.assign(fs, {
    appendFileSync: (...a: Parameters<typeof fs.appendFileSync>) => { if (String(a[0]).endsWith('.jsonl') && (fault.append || (fault.promoted && String(a[1]).includes('"promoted":true')))) throw eio(); return real.appendFileSync(...a); },
    renameSync: (from: fs.PathLike, to: fs.PathLike) => { if (fault.record && String(to).endsWith(`${CARD}.json`)) throw eio(); return real.renameSync(from, to); },
  });
  syncBuiltinESMExports();
});
after(() => { Object.assign(fs, real); syncBuiltinESMExports(); });

/** `body` on a one-card goal whose ship used its CI rerun and then failed CI unclassified: the run is in STOP for ci and so is the goal. */
async function scenario(body: (s: Awaited<ReturnType<typeof setup>>) => Promise<void> | void) {
  const fx = fixture({ config: CONFIG, actor: { session: SESSION, pid: 1, processStart: T0, host: hostName() } });
  try {
    await body(await setup(fx));
  } finally {
    Object.assign(fault, { record: false, append: false, promoted: false });
    fx.cleanup();
  }
}
async function setup(fx: ReturnType<typeof fixture>) {
  const ship = new InjectedShipPath(['ci-red', 'ci-red', 'ci-red'], TRANSIENT);
  const script = scriptedRunner({ 'git diff --name-only': { stdout: `${FILE}\u0000` }, 'git diff': { stdout: `diff --git a/${FILE} b/${FILE}\n+export const x = 1;\n` }, 'fake-r3': () => ({ stdout: verdicts.shift() ?? PASS }) });
  const runner = new CardRunner({ ...fx.deps, shipPath: ship, runner: script });
  writeCard(fx, { id: CARD, title: 'card continue ci', allowPaths: [FILE] });
  const goal = goalForCards(fx, [CARD]);
  writeFileSync(path.join(fx.tmp, 'aidlc.config.json'), JSON.stringify({ cardsDir: 'specs/tasks', shipPath: 'dry-run', worktreeRoot: path.join(fx.tmp, 'wt'), ...CONFIG }));
  const card = fx.card(CARD);
  const g = () => fx.goal(goal.id);
  const persisted = () => fx.store.getCardRun(goal.id, CARD)!;
  const next = () => runner.next(g(), card, persisted()).directive as Stored;
  const runFile = fx.store.cardFile(goal.id, CARD);
  const journalFile = path.join(fx.paths.journal, `${goal.id}.jsonl`);
  const events = (type?: string): Stored[] => readFileSync(journalFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((e) => !type || e['type'] === type);
  const attempt = (sha: string) => runner.recordAttempt(g(), card, persisted(), { outcome: 'success', dodReceipt: `dod:${sha}`, redReceipt: 'red:1', candidateSha: sha });
  /** The R3 pass and the ship: returns the directive after the ship. */
  const reviewed = async () => { await runner.formalReview(g(), card, persisted()); return next(); };
  runner.next(g(), card, fx.controller.ensureCardRun(g(), CARD));
  attempt('sha-1');
  assert.equal(next()['kind'], 'review');
  assert.equal((await reviewed())['kind'], 'ship', 'the transient failure takes the rerun');
  runner.ciReconcile(g(), card, persisted(), '12345', () => ({ status: 'completed', conclusion: 'success', attempt: 2 }));
  Object.assign(ship, { stdoutText: UNCLASSIFIED });
  assert.deepEqual([next()['kind'], persisted().stop?.reason, persisted().ci.reruns.length], ['stop', 'ci', 1]);
  assert.deepEqual([(fx.controller.next(goal.id) as Stored)['stop']?.reason, g().state], ['ci', 'STOP']);
  // The CLI reads the real clock, so the deadline is far ahead of it.
  fx.store.updateCardRun(goal.id, CARD, (r) => ({ ...r!, deadline: '2099-01-01T00:00:00.000Z' }));
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: SESSION };
  const cli = (...args: string[]) => spawnSync(process.execPath, [MAIN, ...args, '--goal', goal.id], { cwd: fx.tmp, env, encoding: 'utf8', timeout: 60_000, windowsHide: true });
  const stored = (): Stored => JSON.parse(readFileSync(runFile, 'utf8'));
  /** `aidlc audit verify` on the goal: a clean exit, the goal's report with a verified, non-empty journal chain and no WORK_AFTER_TERMINAL. */
  const audited = () => {
    const r = cli('audit', 'verify', '--json');
    assert.deepEqual([r.status, r.signal, r.error], [0, null, undefined], `${r.stdout}${r.stderr}`);
    const reports = JSON.parse(r.stdout) as Stored[];
    assert.deepEqual(reports.map((x) => [x['goalId'], x['journal'].ok, x['journal'].events > 0, x['findings'].filter((f: Stored) => f['code'] === 'WORK_AFTER_TERMINAL')]), [[goal.id, true, true, []]]);
  };
  return {
    goal, g, persisted, next, attempt, reviewed, events, cli, stored, audited,
    continueCli: (...extra: string[]) => cli(...extra, 'card', 'continue', CARD, '--by', BY, '--reason', REASON),
    go: () => runner.continueStop(g(), card, { by: BY, reason: REASON }),
    seed: (change: (run: Stored) => void) => { const run = stored(); change(run); writeFileSync(runFile, JSON.stringify(run, null, 2), 'utf8'); },
    /** `patch` on `formalReview`, for the runner of the test and in the file the CLI reads. */
    configure: (patch: Stored, gateRequired = true) => { const file = path.join(fx.tmp, 'aidlc.config.json'); const config = JSON.parse(readFileSync(file, 'utf8')); for (const c of [config, fx.config]) Object.assign(c, { gateRequired, formalReview: { ...c.formalReview, ...patch } }); writeFileSync(file, JSON.stringify(config)); },
    bytes: () => [fx.store.goalFile(goal.id), journalFile, runFile].map((f) => readFileSync(f, 'utf8')),
  };
}
const R2 = ['ci', 'review', 'findings', 'candidate', 'redReceipt', 'deadline'];
const pick = (run: Stored) => R2.map((k) => run[k]);
const strip = (e: Stored) => { const { eventKey: _key, ...data } = e['data']; return data; };
/** The run's effort attempts rebuilt from its first one, one per [outcome, cause, progress]; the episode is open unless the last is a success. */
const reshape = (run: Stored, ...rows: Array<[string, string?, boolean?]>) => { const a = run['effort'].attempts[0]; run['effort'].attempts = rows.map(([outcome, cause, progress], i) => ({ ...a, n: i + 1, outcome, cause, progress: !!progress, ...(outcome === 'running' ? { finishedAt: undefined } : {}) })); if (rows.at(-1)![0] !== 'success') delete run['effort'].terminal; };

test('acceptance 1, 2, 3 and 5: card continue on a ci stop counts the bound success as a failed attempt with the act as its cause, keeps every R2 field, re-admits the goal; card next builds attempt 2, the repair is reviewed, and a second unclassified failure stops for ci with the rerun ledger kept [R1] [R2] [R4]', () => scenario(async (s) => {
  const was = s.stored();
  const r = s.continueCli();
  assert.equal(r.status, 0, r.stderr);
  const now = s.stored();
  assert.deepEqual([now['state'], 'stop' in now, 'blocker' in now, 'dodReceipt' in now, 'blockedReceipt' in now, now['continuations'].length, now['continuations'][0].stop.reason], ['BUILD', false, false, false, false, 1, 'ci']);
  assert.deepEqual(now['effort'].attempts.map((a: Stored) => [a.n, a.outcome, a.cause]), [[1, 'fail', CAUSE]]);
  assert.deepEqual(pick(now), pick(was));
  assert.equal(s.g().state, 'CARDS');
  assert.deepEqual(s.events('GOAL_STATE').filter((e) => e['data'].continuation).map((e) => e['data'].continuation), [{ cardId: CARD, by: BY }]);
  assert.deepEqual(s.events('CARD_STATE').filter((e) => e['data'].continuation).map(strip), [{ from: 'STOP', to: 'readmitted', continuation: { by: BY, reason: REASON, stop: 'ci' } }]);
  assert.deepEqual(s.events('ATTEMPT_FINISHED').filter((e) => e['data'].refutedBy === 'continuation').map(strip), [{ n: 1, outcome: 'fail', cause: CAUSE, refutedBy: 'continuation' }]);
  const build = JSON.parse(s.cli('card', 'next', CARD).stdout)['directive'];
  assert.deepEqual([build.kind, build.attempt], ['build', 2]);
  s.attempt('sha-2');
  assert.equal(JSON.parse(s.cli('card', 'next', CARD).stdout)['directive'].kind, 'review');
  assert.equal((await s.reviewed())['kind'], 'stop');
  assert.deepEqual([s.persisted().stop?.reason, s.persisted().ci.reruns.slice(0, 1)], ['ci', was['ci'].reruns]);
  s.audited();
}));

test('acceptance 4: a ladder that admits no attempt, --decisions 1 and a run with no effort episode are each refused with their cause, the goal file, the card-run file and the journal byte-identical [R3]', async () => {
  const rows: Array<[string, (run: Stored) => void, string[], RegExp]> = [
    ['ladder', (run) => reshape(run, ['fail', CAUSE], ['success']), [], /the effort ladder admits no repair attempt: same-cause-stop/],
    ['escalation past the deadline', (run) => { reshape(run, ['fail', 'a'], ['fail', 'b'], ['success', undefined, true]); run['deadline'] = '2020-01-01T00:00:00.000Z'; }, [], /the effort ladder admits no repair attempt: exhausted: escalation requires/],
    ['decisions', () => {}, ['--decisions', '1'], /decisions 1 is given/],
    ['no effort episode', (run) => { delete run['effort']; }, [], /no effort episode/],
  ];
  for (const [name, change, extra, cause] of rows) {
    await scenario((s) => {
      s.seed(change);
      const held = s.bytes();
      const r = s.cli('card', 'continue', CARD, '--by', BY, '--reason', REASON, ...extra);
      assert.deepEqual([r.status, cause.test(r.stderr)], [1, true], `${name}: ${r.stderr}`);
      assert.deepEqual(s.bytes(), held, name);
    });
  }
});

test('acceptance 5, fault rows: a failed card-run write changes no byte; a failed journal append keeps the continuation and the next card next appends each owed event once [R4]', () => scenario((s) => {
  const held = s.bytes();
  fault.record = true; assert.throws(() => s.go(), /EIO: injected/); fault.record = false;
  assert.deepEqual(s.bytes().slice(1), held.slice(1));
  fault.append = true; assert.throws(() => s.go(), /EIO: injected/); fault.append = false;
  assert.deepEqual([s.persisted().continuations.length, s.events('CARD_STATE').filter((e) => e['data'].continuation).length], [1, 0]);
  s.next();
  assert.deepEqual([s.events('CARD_STATE').filter((e) => e['data'].continuation).length, s.events('ATTEMPT_FINISHED').filter((e) => e['data'].refutedBy === 'continuation').length], [1, 1]);
}));

test('guard rows: inside the deadline the ladder escalates the repair, and a run whose last settled attempt failed owes no ATTEMPT_FINISHED [R1] [R4]', async () => {
  const rows: Array<[Array<[string, string?, boolean?]>, string, number]> = [[[['fail', 'a'], ['fail', 'b'], ['success', undefined, true]], 'high', 1], [[['fail', 'a']], 'medium', 0]];
  for (const [shape, effort, refuted] of rows) {
    await scenario((s) => {
      s.seed((run) => reshape(run, ...shape));
      s.go();
      assert.deepEqual([s.next()['effort'], s.events('ATTEMPT_FINISHED').filter((e) => e['data'].refutedBy === 'continuation').length], [effort, refuted]);
    });
  }
});

test('R3 decision 1, F1 and F2: a running repair the ladder promotes is owed its ATTEMPT_STARTED by the act and appended once by the next card next, after the GOAL_STATE re-admission, also when that append failed once; the audit is clean [R4]', async () => {
  for (const failFirst of [false, true]) {
    await scenario((s) => {
      // No public path builds a run stopped for ci with a running repair: the record is seeded through the store.
      s.seed((run) => reshape(run, ['fail', 'a'], ['fail', 'b'], ['success', undefined, true], ['running']));
      assert.equal(s.continueCli().status, 0);
      const promoted = (e: Stored) => e['type'] === 'ATTEMPT_STARTED' && e['data'].promoted === true;
      const data = { n: 4, effort: 'high', escalated: true, promoted: true, from: 'medium', reason: 'ship-failure' };
      const now = s.stored();
      assert.deepEqual([now['effort'].attempts.map((a: Stored) => [a.n, a.outcome, a.cause, a.effort]), now['effort'].escalationUsed, now['effort'].terminal], [[[1, 'fail', 'a', 'medium'], [2, 'fail', 'b', 'medium'], [3, 'fail', CAUSE, 'medium'], [4, 'running', undefined, 'high']], true, undefined]);
      assert.deepEqual(now['journalOwed'].filter(promoted).map(strip), [data]);
      assert.equal(s.events().filter(promoted).length, 0, 'the act leaves the promotion owed');
      if (failFirst) { fault.promoted = true; assert.throws(() => s.next(), /EIO: injected/); fault.promoted = false; assert.equal(s.events().filter(promoted).length, 0); }
      assert.equal(s.cli('card', 'next', CARD).status, 0);
      assert.deepEqual(s.events().filter(promoted).map(strip), [{ ...data, completed: true }]);
      const ours = s.events().filter((e) => e['data'].continuation || e['data'].refutedBy === 'continuation' || promoted(e)).map((e) => e['type']);
      assert.deepEqual(ours, ['CARD_STATE', 'ATTEMPT_FINISHED', 'GOAL_STATE', 'ATTEMPT_STARTED']);
      s.audited();
    });
  }
});

test('acceptance 8: the JSON output and the human line hold the state, the continuation with no decisions or admits, continued, readmitted and the next command; --help names review and ci [R6]', async () => {
  for (const human of [false, true]) {
    await scenario((s) => {
      const r = s.continueCli(...(human ? ['--no-json'] : []));
      assert.equal(r.status, 0, r.stderr);
      const c = s.persisted().continuations[0]!;
      for (const word of ['decisions', 'admits', 'undefined']) assert.ok(!r.stdout.includes(word), `${word} in ${r.stdout}`);
      if (!human) {
        const report = JSON.parse(r.stdout);
        assert.deepEqual([report.state, report.continuation, report.continued, report.readmitted], ['BUILD', { at: c.at, by: BY, reason: REASON, stop: c.stop }, true, true]);
        return assert.match(report.next, new RegExp(`aidlc card next ${CARD}`));
      }
      for (const part of ['state=BUILD', 'continued=true', 'readmitted=true', `continuation at ${c.at} by ${BY}: ${REASON}`, `lifted stop ci at ${c.stop.at}: ${c.stop.detail}`, `aidlc card next ${CARD}`]) assert.ok(r.stdout.includes(part), `${part} in ${r.stdout}`);
    });
  }
  const help = spawnSync(process.execPath, [MAIN, 'card', 'continue', '--help'], { encoding: 'utf8', windowsHide: true }).stdout;
  assert.match(help, /\breview\b.*\bci\b/s);
});

test('T0-SMALL-ISSUES-410-411-465 acceptance 3: card continue --decisions 1 after a ci continuation whose re-admission failed is refused with the runner\'s message and no byte changed; without --decisions the call completes the re-admission [R3]', () => scenario((s) => {
  // The act lifts the card's stop and leaves the goal in STOP for ci, as a failed re-admission does.
  s.go();
  assert.deepEqual([s.persisted().state, s.g().state, s.g().stop?.reason], ['BUILD', 'STOP', 'ci']);
  const held = s.bytes();
  const refused = s.cli('card', 'continue', CARD, '--by', BY, '--reason', REASON, '--decisions', '1');
  assert.equal(refused.status, 1, refused.stdout);
  assert.match(refused.stderr, /decisions 1 is given: a continuation of a ci stop admits a repair attempt, not R3 decisions/);
  assert.deepEqual(s.bytes(), held);
  const done = s.continueCli();
  assert.equal(done.status, 0, done.stderr);
  const report = JSON.parse(done.stdout);
  assert.deepEqual([report.continued, report.readmitted, s.g().state, s.persisted().continuations.length], [false, true, 'CARDS', 1]);
}));

const notice = (used: number, unless = '') => `; no R3 decision is left for a new candidate (${used} used): the run stops for review on it${unless}, and a second \`aidlc card continue ${CARD} --by <who> --reason <text> --decisions <n>\` must then admit its review`;
/** Later than the clock of the fixture and earlier than the real one, which the CLI reads. */
const PAST = '2026-12-01T00:00:00.000Z';
/** The review ledger with one invocation per word, the last on the current candidate and the others on an earlier one; `old` is a block recorded before `mergeBlocking`, and `ruled` a pass by ruling. `admits` is the count of an earlier continuation of a review stop. */
const ledger = (used: number, words: string, admits?: number) => (run: Stored) => {
  const invocations = words.split(' ').map((w, n, all) => ({ ...run['review'].invocations[0], invocationId: `seed-${n}`, ...(n < all.length - 1 ? { candidateDigest: 'sha-0', candidateSha: 'sha-0' } : {}), outcome: ['advisory', 'old'].includes(w) ? 'block' : w === 'ruled' ? 'pass' : w, ruled: w === 'ruled' || undefined, mergeBlocking: w === 'old' ? undefined : w === 'block' }));
  Object.assign(run['review'], { substantiveDecisions: used, invocations, lastVerdict: { ...run['review'].lastVerdict, verdict: 'block' } });
  if (admits) run['continuations'] = [{ at: T0, by: BY, reason: REASON, stop: { reason: 'review', detail: 'x', at: T0 }, decisions: 1, admits }];
};

test('T0-CONTINUE-CI-NOTICE acceptance 1: after pass, block, pass and a CI stop the JSON output and the text name the second continuation; the act writes the run, the goal and the events as it did with no notice, and the review of the repaired candidate is refused until that continuation [R1] [R3]', async () => {
  for (const mode of [[], ['--no-json']]) {
    await scenario(async (s) => {
      assert.equal(JSON.parse(s.continueCli().stdout).next, `\`aidlc card next ${CARD}\`; goal ${s.goal.id} is re-admitted (CARDS)`, 'one decision used');
      verdicts.push('{"verdict":"block","reasons":["[spec] 6 tests @ src/t1-cc.ts:1: no row -> add one"]}\n');
      s.attempt('sha-2');
      assert.equal((await s.reviewed())['kind'], 'build');
      s.attempt('sha-3');
      assert.equal((await s.reviewed())['stop']?.reason, 'ci');
      const [was, goal, events] = [s.stored(), s.g(), s.events().length];
      const r = s.cli(...mode, 'card', 'continue', CARD, '--by', BY, '--reason', 'diagnosed: two comments');
      assert.deepEqual([r.status, mode.length ? r.stdout.trimEnd().split('; next: ')[1] : JSON.parse(r.stdout).next], [0, `\`aidlc card next ${CARD}\`${notice(3)}`], r.stderr);
      const now = s.stored();
      const changed = Object.keys({ ...was, ...now }).filter((k) => JSON.stringify(was[k]) !== JSON.stringify(now[k])).sort();
      assert.deepEqual([changed, now['revision'] - was['revision'], Object.keys(now['continuations'].at(-1)), s.g()], [['continuations', 'dodReceipt', 'effort', 'journalOwed', 'revision', 'state', 'stop', 'updatedAt'], 1, ['at', 'by', 'reason', 'stop'], goal]);
      const act = { by: BY, reason: 'diagnosed: two comments' };
      assert.deepEqual(s.events().slice(events).map((e) => [e['type'], strip(e)]), [['CARD_STATE', { from: 'STOP', to: 'readmitted', continuation: { ...act, stop: 'ci' } }], ['ATTEMPT_FINISHED', { n: 3, outcome: 'fail', cause: `continuation by ${BY}: ${act.reason}`, refutedBy: 'continuation' }]]);
      s.attempt('sha-4');
      await assert.rejects(s.reviewed(), /the two-decision review allowance is used \(3 decided\)/);
      assert.equal(s.next()['stop']?.reason, 'review');
      assert.equal(s.cli('card', 'continue', CARD, '--by', BY, '--reason', REASON, '--decisions', '1').status, 0);
      assert.equal(s.next()['kind'], 'review');
    });
  }
});

test('T0-CONTINUE-CI-NOTICE acceptance 2: the notice is given exactly when the loop stops the new candidate for review, and with a base-sync reviewer it excepts the base-sync decision, which the loop then gives [R1] [R2] [R5]', async () => {
  const rows: Array<[name: string, then: string, text: string, prepare: (s: Awaited<ReturnType<typeof setup>>) => void]> = [
    ['a second pass is due on the current candidate only', 'stop review', notice(2), (s) => { s.configure({ secondPass: true }); s.seed(ledger(2, 'pass pass')); }],
    ['an advisory block is last, and the command only completes the re-admission', 'stop review', notice(2), (s) => { s.seed(ledger(2, 'pass advisory')); s.go(); }],
    ['a block recorded before mergeBlocking is last', 'stop review', notice(2), (s) => s.seed(ledger(2, 'pass old'))],
    ['the last pass is on a candidate named new, and a second pass is due on it', 'stop review', notice(2), (s) => { s.configure({ secondPass: true }); s.seed((run) => { ledger(2, 'pass pass')(run); run['review'].invocations[1].candidateDigest = 'new'; }); }],
    ['a block recorded before mergeBlocking is last, and its verdict names the commit new', 'stop review', notice(2), (s) => s.seed((run) => { ledger(2, 'pass old')(run); run['review'].lastVerdict.sha = 'new'; })],
    ['a block is decision 4', 'stop review', notice(4), (s) => s.seed(ledger(4, 'block block block block'))],
    ['a ruled pass follows a block as decision 2, and the deadline is past', 'stop review', notice(2), (s) => s.seed((run) => { ledger(2, 'block block ruled')(run); run['deadline'] = PAST; })],
    ['the admitted count is used', 'stop review', notice(2), (s) => s.seed(ledger(2, 'pass block', 2))],
    ['a base-sync reviewer is configured', 'stop review', notice(2, ', unless it gets the base-sync decision'), (s) => { s.configure({ baseSync: { command: ['x'], reviewer: 'x', timeoutMs: 1000 } }); s.seed(ledger(2, 'pass pass')); }],
    ['the new candidate gets the base-sync decision', 'review', notice(2, ', unless it gets the base-sync decision'), (s) => { s.configure({ baseSync: { command: ['x'], reviewer: 'x', timeoutMs: 1000 } }); s.seed((run) => { ledger(2, 'pass pass')(run); Object.assign(run['candidate'], { digest: 'amended', baseSync: true }); }); }],
    ['a merge-blocking block is the last decision', 'review', '', (s) => s.seed(ledger(2, 'pass block no-verdict'))],
    ['one decision is used and one is in flight', 'review', '', (s) => s.seed(ledger(1, 'pass pending'))],
    ['the admitted count leaves one', 'review', '', (s) => s.seed(ledger(2, 'pass pass', 3))],
    ['an auth stop, whose candidate ships', 'stop ci', '', (s) => s.seed((run) => { ledger(3, 'pass block pass')(run); run['stop'].reason = 'auth'; })],
    ['the reviewer runs inside the ship script', 'stop ci', '', (s) => { s.configure({ command: [] }, false); s.seed(ledger(2, 'pass pass')); }],
  ];
  for (const [name, then, text, prepare] of rows) {
    await scenario((s) => {
      prepare(s);
      const r = s.continueCli();
      const { continuation, readmitted, next } = JSON.parse(r.stdout || '{}');
      const late = s.stored()['deadline'] === PAST ? `the card deadline ${PAST} has passed, so run \`aidlc goal extend ${s.goal.id} --until <iso> --by <who> --reason <text>\` and then ` : '';
      assert.deepEqual([r.status, next], [0, `${late}\`aidlc card next ${CARD}\`${readmitted ? `; goal ${s.goal.id} is re-admitted (CARDS)` : ''}${text}`], `${name}: ${r.stderr}`);
      if (continuation.stop.reason === 'ci') s.attempt('sha-2');
      const d = s.next();
      assert.equal([d['kind'], d['stop']?.reason].join(' ').trim(), then, `${name}: ${d['narration']}`);
    });
  }
});
