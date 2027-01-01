import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { makeFixture, writeCard, goalForCards, driveCardToDone, candidateShaFor } from './_harness.ts';
import { HOUR_MS, MINUTE_MS, addMs } from '../../src/core/types.ts';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { verifyAudit } from '../../src/audit/verifier.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { CardRunner } from '../../src/loop/card-runner.ts';
import { DryRunShipPath, type ShipRequest, type ShipResult } from '../../src/delivery/ship.ts';
import { scriptedRunner } from '../../src/probes/exec.ts';

/** The CLI from the sources, never a compiled build that may be stale. */
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));

/** The GitHub ship path as the card runner sees it: the card merged as PR #42. */
class MergedPr42 extends DryRunShipPath {
  override ship(req: ShipRequest): ShipResult {
    return { ...super.ship(req), prNumber: 42 };
  }
}

function finishedGoal(fx: ReturnType<typeof makeFixture>) {
  writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
  const goal = goalForCards(fx, ['T1-HELLO']);
  driveCardToDone(fx, goal.id, 'T1-HELLO');
  fx.controller.next(goal.id);
  fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
  assert.equal(fx.goal(goal.id).state, 'DONE');
  return goal.id;
}

function sealed(fx: ReturnType<typeof makeFixture>, goalId: string) {
  const ev = new EvidenceStore(fx.paths.evidence, goalId);
  const digest = candidateShaFor('T1-HELLO');
  let manifest = ev.load(goalId, 0, 0, fx.now());
  manifest = ev.retain(manifest, { id: 'dod-receipt', kind: 'dod-receipt', content: 'node --test: 3 pass', candidateDigest: digest });
  fx.journal(goalId).append({ type: 'MANIFEST_SEALED', goalId, generation: 0, data: { entries: manifest.entries.length } });
  const head = fx.journal(goalId).head();
  manifest = ev.seal(manifest, { journalHead: head.hash, journalEvents: head.seq + 1, finalSha: digest, finalCandidateDigest: digest, now: fx.now() });
  return { ev, manifest, digest };
}

test('Q12: a completed goal with sealed evidence verifies as independently-verified', () => {
  const fx = makeFixture();
  try {
    const goalId = finishedGoal(fx);
    const { ev, manifest, digest } = sealed(fx, goalId);
    const report = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence: ev, manifest, finalCandidateDigest: digest, now: fx.now() });
    assert.equal(report.level, 'independently-verified', JSON.stringify(report.findings));
    assert.equal(report.journal.ok, true);
    assert.equal(report.manifest?.sealOk, true);
    assert.equal(report.fullyAuditedStatus, 'not-claimed');
    assert.deepEqual(report.findings.filter((f) => f.severity === 'block'), []);
  } finally {
    fx.cleanup();
  }
});

test('Q12: a mutation after the seal makes the manifest stale', () => {
  const fx = makeFixture();
  try {
    const goalId = finishedGoal(fx);
    const { ev, manifest, digest } = sealed(fx, goalId);
    fx.journal(goalId).append({ type: 'CARD_DISPATCHED', goalId, generation: 0, cardId: 'T1-HELLO', data: { childRef: 'card:T1-HELLO' } });
    const report = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence: ev, manifest, finalCandidateDigest: digest, now: fx.now() });
    assert.ok(report.findings.some((f) => f.code === 'MANIFEST_STALE' && f.severity === 'block'), JSON.stringify(report.findings));
    assert.ok(report.findings.some((f) => f.code === 'WORK_AFTER_TERMINAL'));
    assert.notEqual(report.level, 'independently-verified');
  } finally {
    fx.cleanup();
  }
});

test('Q12: a tampered journal line breaks the chain and drops the level to recorded', () => {
  const fx = makeFixture();
  try {
    const goalId = finishedGoal(fx);
    const { ev, manifest, digest } = sealed(fx, goalId);
    const file = fx.journal(goalId).file;
    const lines = readFileSync(file, 'utf8').trim().split('\n');
    const idx = 3;
    const obj = JSON.parse(lines[idx]!) as { data: Record<string, unknown> };
    obj.data['tampered'] = true;
    lines[idx] = JSON.stringify(obj);
    writeFileSync(file, lines.join('\n') + '\n', 'utf8');
    const report = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence: ev, manifest, finalCandidateDigest: digest, now: fx.now() });
    assert.equal(report.journal.ok, false);
    assert.ok(report.findings.some((f) => f.code === 'JOURNAL_CHAIN'));
    assert.equal(report.level, 'recorded');
  } finally {
    fx.cleanup();
  }
});

test('Q12/LC12: a "fully audited" claim without a host capture boundary is BLOCKED/capability with the prerequisite named', () => {
  const fx = makeFixture();
  try {
    const goalId = finishedGoal(fx);
    const { ev, manifest, digest } = sealed(fx, goalId);
    const blocked = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence: ev, manifest, finalCandidateDigest: digest, hostCaptureBoundary: { present: false, detail: 'no host capture boundary asserted' }, now: fx.now() });
    assert.equal(blocked.level, 'independently-verified');
    assert.equal(blocked.fullyAuditedStatus, 'BLOCKED/capability');
    assert.ok(/capture boundary/.test(blocked.prerequisite ?? ''));
    // T1-AUDIT-FACTS: the dry-run merge of T1-HELLO journals no facts, as every merge before that card, so the boundary
    // alone no longer verifies the claim; the verified claim with facts is its acceptance 4 below.
    const boundaryOnly = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence: ev, manifest, finalCandidateDigest: digest, hostCaptureBoundary: { present: true, detail: 'asserted' }, now: fx.now() });
    assert.equal(boundaryOnly.fullyAuditedStatus, 'BLOCKED/capability');
    assert.equal(boundaryOnly.prerequisite, 'no re-derived fact for shipped card(s): T1-HELLO');
  } finally {
    fx.cleanup();
  }
});

test('T0-AUDIT-READMIT acceptance 4: a goal stopped, resumed with a replacement card and driven to DONE verifies at traceable with no WORK_AFTER_TERMINAL', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
    writeCard(fx, { id: 'T1-HELLO-2', title: 'print hello, replacement' });
    const goal = goalForCards(fx, ['T1-HELLO']);
    fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-HELLO');
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'cancel', data: { detail: 'the card spent its review allowance on provider timeouts' } });
    assert.equal(fx.goal(goal.id).terminal, true);
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'resume', data: { reason: 'user approved a replacement card', replacements: { 'T1-HELLO': 'T1-HELLO-2' } } });
    assert.equal(fx.goal(goal.id).generation, 1);
    driveCardToDone(fx, goal.id, 'T1-HELLO-2');
    fx.controller.next(goal.id);
    fx.controller.report({ goalId: goal.id, generation: 1, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
    assert.equal(fx.goal(goal.id).state, 'DONE');
    const takeover = fx.events(goal.id).find((e) => e.type === 'GOAL_TAKEOVER');
    assert.equal(takeover?.generation, 1, 'the resume journals its takeover in the new generation');
    assert.equal(takeover?.data['linkedFrom'], `${goal.id}@0`, 'the resume names the generation it links from');
    const types = fx.events(goal.id).map((e) => e.type);
    assert.ok(types.indexOf('GOAL_STOPPED') < types.indexOf('GOAL_TAKEOVER') && types.lastIndexOf('CARD_DISPATCHED') > types.indexOf('GOAL_TAKEOVER'), `the journal carries a stop, a resume and work after it: ${types.join(', ')}`);
    const report = verifyAudit({ goalId: goal.id, journal: fx.journal(goal.id), operations: fx.ops, now: fx.now() });
    assert.equal(report.findings.find((f) => f.code === 'WORK_AFTER_TERMINAL'), undefined, JSON.stringify(report.findings));
    assert.equal(report.level, 'traceable', JSON.stringify(report.findings));
  } finally {
    fx.cleanup();
  }
});

test('T0-AUDIT-READMIT acceptance 2 end to end: a goal stopped for time, re-admitted by a deadline extension and driven to DONE verifies at traceable with no WORK_AFTER_TERMINAL', () => {
  const fx = makeFixture();
  try {
    writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
    const goal = goalForCards(fx, ['T1-HELLO']);
    const runner = fx.runner();
    let r = runner.next(fx.goal(goal.id), fx.card('T1-HELLO'), fx.controller.ensureCardRun(fx.goal(goal.id), 'T1-HELLO'));
    r = runner.next(fx.goal(goal.id), fx.card('T1-HELLO'), r.run);
    fx.advance(3 * HOUR_MS + MINUTE_MS);
    runner.next(fx.goal(goal.id), fx.card('T1-HELLO'), r.run);
    assert.equal(fx.controller.next(goal.id).kind, 'stop');
    fx.controller.extendDeadline(goal.id, 'lead', addMs(fx.now(), 6 * HOUR_MS), 'the reviews and the ship remain');
    // The re-admitted card continues from BUILD: the attempt, the ship, the closure.
    const card = fx.card('T1-HELLO');
    r = runner.next(fx.goal(goal.id), card, fx.store.getCardRun(goal.id, 'T1-HELLO')!);
    assert.equal(r.directive.kind, 'build', r.directive.narration);
    const run1 = runner.recordAttempt(fx.goal(goal.id), card, r.run, { outcome: 'success', dodReceipt: 'dod:T1-HELLO', redReceipt: 'red:T1-HELLO', candidateSha: candidateShaFor('T1-HELLO') });
    r = runner.next(fx.goal(goal.id), card, run1);
    assert.equal(r.directive.kind, 'close', r.directive.narration);
    const run2 = runner.markClosure(fx.goal(goal.id), card, r.run, { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, lessons: true, followups: true }, { skipped: 'fixture: no rule learned' });
    assert.equal(runner.next(fx.goal(goal.id), card, run2).directive.kind, 'done');
    fx.controller.next(goal.id);
    fx.controller.report({ goalId: goal.id, generation: 0, result: 'arc-verified', data: { evidence: ['dod:ok'] } });
    assert.equal(fx.goal(goal.id).state, 'DONE');
    const events = fx.events(goal.id);
    const stop = events.findIndex((e) => e.type === 'GOAL_STOPPED');
    assert.equal(events[stop]?.data['reason'], 'time', 'the controller journals the time stop with its reason');
    const readmit = events.findIndex((e) => e.type === 'GOAL_STATE' && e.data['from'] === 'STOP');
    assert.equal(events[readmit]?.data['to'], 'CARDS', 'the extension journals STOP to CARDS');
    assert.ok(stop < readmit && events.slice(readmit).some((e) => ['CARD_DISPATCHED', 'OPERATION_ISSUED', 'ATTEMPT_STARTED'].includes(e.type)), `work follows the re-admission: ${events.map((e) => e.type).join(', ')}`);
    const report = verifyAudit({ goalId: goal.id, journal: fx.journal(goal.id), operations: fx.ops, now: fx.now() });
    assert.equal(report.findings.find((f) => f.code === 'WORK_AFTER_TERMINAL'), undefined, JSON.stringify(report.findings));
    assert.equal(report.level, 'traceable', JSON.stringify(report.findings));
  } finally {
    fx.cleanup();
  }
});

test('T1-AUDIT-FACTS acceptance 4: aidlc audit verify --claim-full is BLOCKED naming each shipped card with no re-derived fact, every card of a journal written before the facts included, and verified once every shipped card has one [R4]', () => {
  const fx = makeFixture();
  try {
    // A checkout that fetched the merge commit into origin/main but never pulled it into main: the CLI runs git for real
    // against origin/main, and never gh (no repository is configured).
    const git = (...args: string[]) => {
      const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: fx.tmp, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout.trim();
    };
    git('init', '-q', '-b', 'main');
    git('commit', '-q', '--allow-empty', '-m', 'base');
    const base = git('rev-parse', 'HEAD');
    writeFileSync(path.join(fx.tmp, 'hello.txt'), 'hello\n');
    git('add', 'hello.txt');
    git('commit', '-q', '-m', 'merge');
    const merge = git('rev-parse', 'HEAD');
    const tree = git('rev-parse', 'HEAD^{tree}');
    git('update-ref', 'refs/remotes/origin/main', merge);
    git('update-ref', 'refs/heads/main', base);
    // Two cards shipped on a path that journals no facts, as every merge journaled before this card.
    writeCard(fx, { id: 'T1-HELLO', title: 'print hello' });
    writeCard(fx, { id: 'T1-WORLD', title: 'print world' });
    const before = goalForCards(fx, ['T1-HELLO', 'T1-WORLD']);
    driveCardToDone(fx, before.id, 'T1-HELLO');
    driveCardToDone(fx, before.id, 'T1-WORLD');
    sealed(fx, before.id);
    // One card merged as PR #42 on the GitHub path: the runner reads its facts from the scripted gh and git.
    writeCard(fx, { id: 'T1-FACTS', title: 'facts of a merge' });
    const after = goalForCards(fx, ['T1-FACTS']);
    const head = 'a'.repeat(40);
    const script = scriptedRunner({ 'gh pr view 42 --repo o/r --json': { stdout: JSON.stringify({ number: 42, state: 'MERGED', headRefOid: head, mergeCommit: { oid: merge } }) }, 'git fetch': {}, [`git rev-parse ${merge}^{tree}`]: { stdout: `${tree}\n` } });
    const github = new CardRunner({ paths: fx.paths, repo: fx.repo, config: { ...fx.config, shipPath: 'github', repository: 'o/r' }, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new MergedPr42(), now: fx.now, runner: script });
    const shipWithFacts = (goalId: string, cardId: string) => {
      const card = fx.card(cardId);
      const dry = fx.runner();
      let r = dry.next(fx.goal(goalId), card, fx.controller.ensureCardRun(fx.goal(goalId), cardId));
      r = dry.next(fx.goal(goalId), card, r.run);
      const built = dry.recordAttempt(fx.goal(goalId), card, r.run, { outcome: 'success', dodReceipt: 'dod:1', redReceipt: 'red:1', candidateSha: head });
      // A prepared run on the github ship path has its worktree (card T0-PREPARE-WORKTREE R5); the dry-run path made none.
      mkdirSync(built.worktree!, { recursive: true });
      r = github.next(fx.goal(goalId), card, built);
      assert.equal(r.directive.kind, 'close', r.directive.narration);
    };
    shipWithFacts(after.id, 'T1-FACTS');
    sealed(fx, after.id);
    const verify = (exit: number, goalId: string, ...flags: string[]) => {
      const out = spawnSync(process.execPath, [MAIN, 'audit', 'verify', '--goal', goalId, ...flags, '--json'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: 'win-A' }, encoding: 'utf8', timeout: 60_000 });
      assert.equal(out.status, exit, out.stderr);
      return (JSON.parse(out.stdout) as Array<{ level: string; fullyAuditedStatus: string; prerequisite?: string; findings: unknown[] }>)[0]!;
    };
    const claim = ['--claim-full', '--capture-boundary'];
    const old = verify(2, before.id, ...claim);
    assert.equal(old.level, 'independently-verified', JSON.stringify(old.findings));
    assert.equal(old.fullyAuditedStatus, 'BLOCKED/capability');
    assert.equal(old.prerequisite, 'no re-derived fact for shipped card(s): T1-HELLO, T1-WORLD');
    const withFacts = verify(0, after.id, ...claim);
    const gh = (card: string, fact: string, value: string) => ({ severity: 'warn', code: 'FACT_UNVERIFIED', detail: `${card} ${fact}: recorded ${value}, not re-derived (gh)` });
    const ghFacts = (card: string) => [gh(card, 'pr 42 state', 'MERGED'), gh(card, 'mergeSha', merge), gh(card, 'headSha', head), gh(card, 'pr', '42')];
    assert.deepEqual(withFacts.findings, ghFacts('T1-FACTS'), 'git re-derived the commit, its tree and its place on main; no FACT_MISSING');
    assert.equal(withFacts.level, 'independently-verified');
    assert.equal(withFacts.fullyAuditedStatus, 'verified');
    assert.equal(withFacts.prerequisite, undefined);
    // T1-AUDIT-FACTS-2 acceptance 10 [R6]: plain verify names every shipped card without facts, and only those, in a mixed goal too.
    const missing = (card: string) => ({ severity: 'warn', code: 'FACT_MISSING', detail: `${card}: its merge result carries no facts` });
    assert.deepEqual(verify(0, before.id).findings, [missing('T1-HELLO'), missing('T1-WORLD')]);
    writeCard(fx, { id: 'T1-MIXED', title: 'a merge with facts' });
    writeCard(fx, { id: 'T1-PLAIN', title: 'a merge without facts' });
    const mixed = goalForCards(fx, ['T1-MIXED', 'T1-PLAIN']);
    shipWithFacts(mixed.id, 'T1-MIXED');
    driveCardToDone(fx, mixed.id, 'T1-PLAIN');
    assert.deepEqual(verify(0, mixed.id).findings, [...ghFacts('T1-MIXED'), missing('T1-PLAIN')]);
    const mixedClaim = verify(2, mixed.id, ...claim);
    assert.deepEqual([mixedClaim.fullyAuditedStatus, mixedClaim.prerequisite], ['BLOCKED/capability', 'audit level is traceable; resolve blocking findings; no re-derived fact for shipped card(s): T1-PLAIN']);
  } finally {
    fx.cleanup();
  }
});

const lostManifest = (what: string) => `MANIFEST_MISSING the journal records ${what}, and the goal has no manifest.json`;
test('T0-AUDIT-LOST-RECORDS acceptance 1: a retained entry or a seal that the journal records and the stored manifest lost blocks, whatever copy of the manifest the caller gives', (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  const goalId = finishedGoal(fx), ev = new EvidenceStore(fx.paths.evidence, goalId);
  const audit = (id: string, manifest?: ReturnType<EvidenceStore['read']>) => {
    const r = verifyAudit({ goalId: id, journal: fx.journal(id), operations: fx.ops, evidence: new EvidenceStore(fx.paths.evidence, id), manifest, now: fx.now() });
    return [r.level, ...r.findings.filter((f) => f.severity === 'block').map((f) => `${f.code} ${f.detail}`)];
  };
  const journaled = (...data: Array<Record<string, unknown>>) => data.forEach((d) => fx.journal(goalId).append({ type: 'EVIDENCE_RETAINED', goalId, data: d }));
  journaled({ files: ['no id'] }, { id: 7 });
  mkdirSync(ev.dir, { recursive: true });
  writeFileSync(ev.manifestFile(), '{');
  assert.deepEqual(audit(goalId), ['traceable'], 'no event requires a manifest, so none is read');
  rmSync(ev.manifestFile());
  journaled({ id: 'log' }, { id: 'dod-receipt' }, { id: 'log' });
  assert.deepEqual(verifyAudit({ goalId, journal: fx.journal(goalId), now: fx.now() }).findings.filter((f) => f.severity === 'block'), [], 'a call without a store');
  assert.deepEqual(audit(goalId), ['traceable', lostManifest('the retained evidence log, dod-receipt')]);
  assert.deepEqual(audit(goalId, sealed(fx, goalId).manifest), ['traceable', 'MANIFEST_ENTRY_MISSING the journal records retained evidence that the manifest does not list: log']);
  rmSync(ev.manifestFile());
  const [older, complete] = ['log', 'dod-receipt'].map((id) => ev.retain(ev.load(goalId, 0, 0, fx.now()), { id, kind: 'log', content: 'x' }));
  assert.deepEqual([audit(goalId, older), audit(goalId)], [['traceable'], ['traceable']], 'the stored manifest decides');
  rmSync(ev.manifestFile());
  assert.deepEqual(audit(goalId, complete), ['traceable', lostManifest('the retained evidence log, dod-receipt')]);
  fx.journal('g-sealed').append({ type: 'MANIFEST_SEALED', goalId: 'g-sealed', data: { entries: 0 } });
  assert.deepEqual(audit('g-sealed', { ...older!, entries: [] }), ['traceable', lostManifest('a seal')]);
  writeFileSync(fx.journal('g-sealed').file, '{', { flag: 'a' });
  assert.deepEqual(audit('g-sealed'), ['recorded', 'JOURNAL_CHAIN line 2: malformed JSON']);
});

test('T0-AUDIT-LOST-RECORDS acceptance 2: aidlc audit verify exits 1 for a goal without a journal event and for an unknown id, and waits for a goal creation and a seal that are under way', async (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  const [a, b] = ['T0-A', 'T0-B'].map((id) => (writeCard(fx, { id, title: id }), fx.advance(60_000), goalForCards(fx, [id]).id)) as [string, string];
  const verify = (...args: string[]) => runCliInProcess(['audit', 'verify', ...args, '--json'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, GIT_CEILING_DIRECTORIES: path.dirname(fx.tmp) } })
    .then((r) => [r.status, ...(JSON.parse(r.stdout) as Array<{ goalId: string; level: string; findings: Array<{ code: string; detail: string }> }>).map((x) => [x.goalId, x.level, ...x.findings.map((f) => `${f.code} ${f.detail}`)])]);
  const ev = new EvidenceStore(fx.paths.evidence, a), record = fx.store.goalFile(a), file = fx.journal(a).file;
  mkdirSync(ev.dir, { recursive: true });
  // The steps of other processes, in the order in which the code writes: a creation takes its lock, writes the record, then its events, and releases the lock (GoalController.createGoal);
  // a seal takes its lock, appends its event, then writes the manifest (aidlc audit seal). `audits` runs before the journal read of each audit, and what a step returns runs after that read; `waits` runs in each wait.
  const audits: Array<() => unknown> = [], waits: Array<() => unknown> = [];
  const hide = () => [record, file].forEach((f) => renameSync(f, `${f}.kept`)), create = () => [record, file].forEach((f) => renameSync(`${f}.kept`, f));
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(fx.now()) });
  const journal = Object.getPrototypeOf(fx.journal(a)), { verify: check } = journal;
  const read = t.mock.method(journal, 'verify', function (this: unknown) {
    if (read.mock.callCount() > 99) throw new Error('endless');
    const after = audits.shift()?.(), result = check.call(this);
    if (typeof after === 'function') after();
    return result;
  });
  // A timer of 10 ms takes 25 ms of the mocked clock.
  const wait = t.mock.method(globalThis, 'setTimeout', ((done: () => void, ms: number) => { t.mock.timers.tick(ms + 15); queueMicrotask(() => { waits.shift()?.(); done(); }); }) as typeof setTimeout);
  const run = async (...args: string[]) => { read.mock.resetCalls(); wait.mock.resetCalls(); return [await verify(...args), read.mock.callCount(), wait.mock.callCount()]; };

  hide();
  audits.push(() => undefined, () => create);
  assert.deepEqual(await run('--goal', a), [[0, [a, 'traceable']], 3, 0], 'a creation that runs whole inside the second audit, after its read of the journal');
  hide();
  let head: ReturnType<ReturnType<typeof fx.journal>['append']>;
  audits.push(() => undefined, () => writeFileSync(`${record}.lock`, ''), () => { writeFileSync(`${ev.manifestFile()}.lock`, ''); head = fx.journal(a).append({ type: 'MANIFEST_SEALED', goalId: a, data: { entries: 0 } }); });
  // Together the two locks stay for more than 2 s, and neither does alone.
  waits.push(() => { t.mock.timers.tick(1_500); create(); rmSync(`${record}.lock`); }, () => t.mock.timers.tick(1_000), () => { rmSync(`${ev.manifestFile()}.lock`); ev.seal(ev.load(a, 0, 0, fx.now()), { journalHead: head.hash, journalEvents: head.seq + 1, finalCandidateDigest: 'd', now: fx.now() }); });
  assert.deepEqual(await run('--goal', a), [[0, [a, 'independently-verified']], 4, 3], 'a creation that takes its lock after the first audit, and a seal after it');
  renameSync(ev.manifestFile(), `${ev.manifestFile()}.lock`);
  assert.deepEqual(await run('--goal', a), [[1, [a, 'traceable', lostManifest('a seal')]], 2, 80], 'a lost manifest whose lock stays');
  for (const lose of [rmSync, (f: string) => writeFileSync(f, '')]) assert.deepEqual([lose(file), await verify('--all')], [undefined, [1, [b, 'traceable'], [a, 'none', `JOURNAL_MISSING the journal of goal ${a} is missing or empty`]]]);
  assert.deepEqual(await verify('--goal', 'g-none'), [1, ['g-none', 'none', 'JOURNAL_MISSING no goal has the id g-none']]);
});

test('T0-AUDIT-LOST-OPERATIONS acceptance 1: a journaled intent with neither a record of its goal and id nor a final last status blocks, and a last status UNKNOWN warns', (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  const own = fx.ops.markResult(fx.ops.recordIntent({ kind: 'merge', goalId: 'own', target: 'x', ownerGeneration: 0, timeoutMs: 1 }, fx.now()).id, 'cancelled', {}, fx.now()).id;
  copyFileSync(path.join(fx.paths.operations, `${own}.json`), path.join(fx.paths.operations, 'op-1.json'));
  const lost = (id: string, status = 'absent') => `block OP_RECORD_MISSING operation ${id} has no record, and its last status in the journal is ${status}`;
  for (const [goalId, operationId, statuses, expected] of [
    ['own', own, [], ['traceable']],
    ['own', 'op-1', [], ['recorded', lost('op-1')]],
    ['own', 'op-2', [], ['recorded', lost('op-1'), lost('op-2')]],
    ['other', own, [], ['recorded', lost(own)]],
    ['running', 'op-1', ['succeeded', 'running'], ['recorded', lost('op-1', 'running')]],
    ['running', 'op-2', ['running', 'UNKNOWN', 'succeeded'], ['recorded', lost('op-1', 'running')]],
    ...['succeeded', 'failed', 'cancelled'].map((status) => [status, 'op-1', ['UNKNOWN', status], ['traceable']] as const),
    ['unknown', 'op-1', ['UNKNOWN'], ['traceable', 'warn OP_UNKNOWN operation op-1 outcome remains UNKNOWN (explicit), and its record is missing']],
  ] as const) {
    fx.journal(goalId).append({ type: 'OPERATION_INTENT', goalId, data: { operationId, kind: 'deploy' } });
    fx.journal(goalId).append({ type: 'OPERATION_ISSUED', goalId, data: { operationId, status: 'succeeded' } });
    statuses.forEach((status, i) => fx.journal(goalId).append({ type: i % 2 ? 'OPERATION_RECONCILED' : 'OPERATION_RESULT', goalId, data: { operationId, status } }));
    const r = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, now: fx.now() });
    assert.deepEqual([r.level, ...r.findings.map((f) => `${f.severity} ${f.code} ${f.detail}`)], expected, goalId);
  }
  for (const data of [{ operationId: own }, {}, { operationId: 1 }]) fx.journal('other').append({ type: 'OPERATION_INTENT', goalId: 'other', data });
  assert.deepEqual(verifyAudit({ goalId: 'other', journal: fx.journal('other'), operations: fx.ops, now: fx.now() }).findings.map((f) => f.detail), [lost(own).slice('block OP_RECORD_MISSING '.length)], 'a second intent of one operation, and intents without a text id');
  assert.equal(verifyAudit({ goalId: 'running', journal: fx.journal('running'), now: fx.now() }).level, 'traceable', 'a call without a ledger');
  const { file } = fx.journal('running');
  writeFileSync(file, readFileSync(file, 'utf8').replace('"deploy"', '"merge"'));
  assert.deepEqual(verifyAudit({ goalId: 'running', journal: fx.journal('running'), operations: fx.ops, now: fx.now() }).findings.map((f) => f.code), ['JOURNAL_CHAIN']);
});

test('T0-AUDIT-DAMAGED-RECORDS acceptance 2: a last status that is no text, and a retained id without a character, are named in the finding [R2] [R3]', (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  const audit = (goalId: string) => {
    const evidence = new EvidenceStore(fx.paths.evidence, goalId);
    return verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence, now: fx.now() }).findings.map((f) => `${f.code} ${f.detail}`);
  };
  fx.journal('g').append({ type: 'OPERATION_INTENT', goalId: 'g', data: { operationId: 'op-1', kind: 'deploy' } });
  for (const [status, text] of [[7, 'no text'], [{ a: 1 }, 'no text'], [{ toString: null }, 'no text'], ['', 'no text'], [null, 'absent'], ['running', 'running']] as const) {
    fx.journal('g').append({ type: 'OPERATION_RESULT', goalId: 'g', data: { operationId: 'op-1', status } });
    assert.deepEqual(audit('g'), [`OP_RECORD_MISSING operation op-1 has no record, and its last status in the journal is ${text}`]);
  }
  for (const id of ['', 'log']) fx.journal('e').append({ type: 'EVIDENCE_RETAINED', goalId: 'e', data: { id } });
  assert.deepEqual(audit('e'), [lostManifest('the retained evidence "", log')]);
  const ev = new EvidenceStore(fx.paths.evidence, 'e');
  ev.retain(ev.load('e', 0, 0, fx.now()), { id: 'log', kind: 'log', content: 'x' });
  assert.deepEqual(audit('e'), ['MANIFEST_ENTRY_MISSING the journal records retained evidence that the manifest does not list: ""']);
  // A sealed manifest that lists the retained id, and one that lacks only the empty id.
  for (const [goalId, id, level, details] of [['s1', 'dod-receipt', 'independently-verified', []], ['s2', '', 'traceable', ['the journal records retained evidence that the manifest does not list: ""']]] as const) {
    fx.journal(goalId).append({ type: 'EVIDENCE_RETAINED', goalId, data: { id } });
    const { ev: evidence, manifest, digest } = sealed(fx, goalId);
    const report = verifyAudit({ goalId, journal: fx.journal(goalId), operations: fx.ops, evidence, manifest, finalCandidateDigest: digest, now: fx.now() });
    assert.deepEqual([report.level, report.findings], [level, details.map((detail) => ({ severity: 'block', code: 'MANIFEST_ENTRY_MISSING', detail }))]);
  }
});

/** Event data whose assessment is bound to goal g, generation `g` and revision `r`, with one target per [id, disposition] pair. */
const assessed = (g: number, r: number, ...targets: string[][]) => ({ assessment: { binding: { goalId: 'g', generation: g, revision: r, requestHash: 'h' }, targets: targets.map(([id, disposition]) => ({ id, disposition })) } });
/** The AMBITION_TARGET_DROPPED details of a journal of `events`, in order; `tamper` edits the first line after the writes. */
function droppedDetails(events: Array<[string, Record<string, unknown>]>, tamper = false): string[] {
  const fx = makeFixture();
  try {
    const journal = fx.journal('g');
    for (const [type, data] of events) journal.append({ type: type as 'NOTE', goalId: 'g', generation: 0, data });
    if (tamper) {
      const lines = readFileSync(journal.file, 'utf8').split('\n');
      lines[0] = lines[0]!.replace('"b"', '"c"');
      writeFileSync(journal.file, lines.join('\n'), 'utf8');
    }
    const report = verifyAudit({ goalId: 'g', journal, now: fx.now() });
    assert.deepEqual(report.findings.filter((f) => f.severity === 'block').map((f) => f.code), tamper ? ['JOURNAL_CHAIN'] : []);
    return report.findings.filter((f) => f.code === 'AMBITION_TARGET_DROPPED').map((f) => f.detail);
  } finally {
    fx.cleanup();
  }
}

test('T0-AMBITION-TARGET-DROPPED acceptance 2: only a projection that drops or defers a within-scope target of its latest plan of the same binding warns, and only on a verified chain', () => {
  const a = ['a', 'within-scope'], b = ['b', 'within-scope'];
  const plan = (data: Record<string, unknown>): [string, Record<string, unknown>] => ['PLAN_INVOKED', data];
  const cards = (data: Record<string, unknown>): [string, Record<string, unknown>] => ['CARDS_PROJECTED', data];
  const silent: Array<Array<[string, Record<string, unknown>]>> = [
    [plan(assessed(0, 0, a, b)), cards(assessed(0, 0, b, a))],
    [plan(assessed(0, 0, a)), cards(assessed(0, 0, a, b))],
    [cards(assessed(0, 0))],
    [plan(assessed(0, 0, a)), cards(assessed(0, 1)), cards(assessed(1, 0))],
    [plan(assessed(0, 0, a)), plan(assessed(0, 0, b)), cards(assessed(0, 0, b))],
    [plan({ planRef: 'p' }), cards(assessed(0, 0))],
    [plan({ failed: true, ...assessed(0, 0, a) }), cards(assessed(0, 0))],
    [plan(assessed(0, 0, a)), cards({ cards: ['T1-A'] })],
    [plan({ assessment: 'x' }), cards(assessed(0, 0))],
    [plan({ assessment: { binding: null, targets: [] } }), cards(assessed(0, 0))],
    [plan({ assessment: { ...assessed(0, 0).assessment, targets: [{ id: 7, disposition: 'within-scope' }] } }), cards(assessed(0, 0))],
    [plan({ assessment: { ...assessed(0, 0).assessment, targets: [null] } }), cards(assessed(0, 0))],
    [plan(assessed(0, 0, a)), cards({ assessment: { ...assessed(0, 0).assessment, targets: 'x' } })],
  ];
  for (const events of silent) assert.deepEqual(droppedDetails(events), [], JSON.stringify(events));
  const pair = [plan(assessed(0, 0, a, b)), cards(assessed(0, 0, a, ['b', 'deferred']))];
  assert.deepEqual(droppedDetails(pair), ['CARDS_PROJECTED #1 drops or defers 1 within-scope target(s) of PLAN_INVOKED #0']);
  assert.deepEqual(droppedDetails(pair, true), []);
  assert.deepEqual(droppedDetails([plan(assessed(0, 0, a, a)), cards(assessed(0, 0))]), ['CARDS_PROJECTED #1 drops or defers 1 within-scope target(s) of PLAN_INVOKED #0']);
});

test('T0-AUDIT-ALL-IN-SEQUENCE acceptance 1: aidlc audit verify --all audits a goal to its end before the next one, waits again for a new lock, and ends at a goal that it cannot read', async (t) => {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  // `--all` takes the newest goal first.
  const [second, first] = ['T0-A', 'T0-B'].map((id) => (writeCard(fx, { id, title: id }), fx.advance(60_000), goalForCards(fx, [id]).id)) as [string, string];
  const { file } = fx.journal(first), lock = `${fx.store.goalFile(first)}.lock`, ev = new EvidenceStore(fx.paths.evidence, first);
  let audits: string[] = [];
  const waits: Array<() => void> = [];
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(fx.now()) });
  const journal = Object.getPrototypeOf(fx.journal(first)), { verify } = journal;
  t.mock.method(journal, 'verify', function (this: { file: string }) {
    audits.push(this.file === file ? 'first' : 'second');
    // Another process takes the lock again before the second audit of the first goal.
    if (audits.filter((x) => x === 'first').length === 2) writeFileSync(lock, '');
    return verify.call(this);
  });
  t.mock.method(globalThis, 'setTimeout', ((done: () => void, ms: number) => { t.mock.timers.tick(ms); queueMicrotask(() => { waits.shift()?.(); done(); }); }) as typeof setTimeout);
  const run = async () => {
    audits = [];
    const r = await runCliInProcess(['audit', 'verify', '--all'], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, GIT_CEILING_DIRECTORIES: path.dirname(fx.tmp) } });
    const reports = JSON.parse(r.stdout || '[]') as Array<{ goalId: string; level: string; findings: unknown[] }>;
    return [r.status, reports.map((x) => [x.goalId, x.level, x.findings.length]), audits, r.stderr];
  };
  const refusal = (read: () => unknown) => { try { return read(); } catch (err) { return `aidlc: ${(err as Error).message}\n`; } };

  renameSync(file, `${file}.kept`);
  writeFileSync(lock, '');
  // The first timer ends 2.5 s late, and the lock was released before that. The holder of the second lock writes the journal before it releases it.
  waits.push(() => { t.mock.timers.tick(2_500); rmSync(lock); }, () => { renameSync(`${file}.kept`, file); rmSync(lock); });
  assert.deepEqual(await run(), [0, [[first, 'traceable', 0], [second, 'traceable', 0]], ['first', 'first', 'first', 'second'], '']);
  mkdirSync(ev.dir, { recursive: true });
  writeFileSync(ev.manifestFile(), '{');
  assert.deepEqual(await run(), [1, [], [], refusal(() => ev.read())]);
  rmSync(ev.manifestFile());
  rmSync(file);
  mkdirSync(file);
  assert.deepEqual(await run(), [1, [], ['first'], refusal(() => fx.journal(first).readAll())]);
});

const CLAIM = ['--claim-full', '--capture-boundary'];
/** Distinct sealed goals of one state folder, each newer than the last, and `aidlc audit verify` on them. `unshipped` ships no card, so its claim needs no fact of a merge; the one card of `shipped` merged without facts. */
function claimGoals(t: TestContext) {
  const fx = makeFixture();
  t.after(() => fx.cleanup());
  const seal = (goalId: string) => (sealed(fx, goalId), fx.advance(MINUTE_MS), goalId);
  const unshipped = (id: string) => (writeCard(fx, { id, title: id }), seal(goalForCards(fx, [id]).id));
  const shipped = () => seal(finishedGoal(fx));
  const run = (...args: string[]) => runCliInProcess(['audit', 'verify', ...args], { cwd: fx.tmp, env: { ...process.env, AIDLC_STATE_DIR: fx.paths.root, GIT_CEILING_DIRECTORIES: path.dirname(fx.tmp) } });
  return { fx, unshipped, shipped, run, status: async (...args: string[]) => (await run(...args)).status };
}

test('T0-AUDIT-FULL-EXIT acceptance 1: verified and inconclusive claims have different status [R1]', async (t) => {
  const { unshipped, shipped, status } = claimGoals(t);
  assert.equal(await status('--all', ...CLAIM), 2, 'no goal');
  const verified = unshipped('T0-A');
  unshipped('T0-B');
  assert.equal(await status('--goal', verified, ...CLAIM), 0, 'one verified claim');
  assert.equal(await status('--all', ...CLAIM), 0, 'two verified claims');
  assert.equal(await status('--goal', verified, '--claim-full'), 2, 'no capture boundary');
  assert.equal(await status('--goal', shipped(), ...CLAIM), 2, 'a shipped card without facts');
});

test('T0-AUDIT-FULL-EXIT acceptance 2: a blocking finding wins across goals [R2]', async (t) => {
  const { fx, unshipped, shipped, status } = claimGoals(t);
  unshipped('T0-A');
  const middle = shipped();
  unshipped('T0-B');
  assert.equal(await status('--all', ...CLAIM), 2, 'an inconclusive claim between two verified ones');
  rmSync(fx.journal(middle).file);
  assert.equal(await status('--all', ...CLAIM), 1, 'a block between two verified claims');
  assert.equal(await status('--all', '--claim-full'), 1, 'a block between two inconclusive claims');
});

test('T0-AUDIT-FULL-EXIT acceptance 3: both output modes preserve the claim evidence [R3]', async (t) => {
  const { fx, unshipped, shipped, run } = claimGoals(t);
  for (const [exit, ...flags] of [[2, ...CLAIM], [0]] as Array<[number, ...string[]]>) for (const [mode, text] of [['--json', '[]\n'], ['--no-json', '\n']] as const) assert.deepEqual(await run('--all', ...flags, mode), { status: exit, stdout: text, stderr: '' });
  const a = unshipped('T0-A'), b = shipped(), prerequisite = 'no re-derived fact for shipped card(s): T1-HELLO', detail = 'T1-HELLO: its merge result carries no facts';
  const check = async (exit: number, flags: string[], claims: string[], human: string[]) => {
    const json = await run('--all', ...flags, '--json'), level = 'independently-verified';
    assert.deepEqual([json.status, (JSON.parse(json.stdout) as Array<ReturnType<typeof verifyAudit>>).map((r) => [r.goalId, r.level, r.fullyAuditedStatus, r.prerequisite, r.findings])], [exit, [[b, level, claims[0], flags.length ? prerequisite : undefined, [{ severity: 'warn', code: 'FACT_MISSING', detail }]], [a, level, claims[1], undefined, []]]]);
    const line = (id: string, i: number) => `${id}: level=${level} journal=${fx.events(id).length} events chain=ok manifest=sealed fully-audited=${human[i]}\n`;
    assert.deepEqual(await run('--all', ...flags, '--no-json'), { status: exit, stdout: `${line(b, 0)}  warn  FACT_MISSING ${detail}\n${line(a, 1)}`, stderr: '' });
  };
  await check(2, CLAIM, ['BLOCKED/capability', 'verified'], [`BLOCKED/capability (${prerequisite})`, 'verified']);
  await check(0, [], ['not-claimed', 'not-claimed'], ['not-claimed', 'not-claimed']);
  rmSync(fx.journal(b).file);
  assert.equal((await run('--all')).status, 1, 'plain verify with a block');
});
