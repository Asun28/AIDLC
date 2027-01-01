// Card T0-AUDIT-BINDING: `aidlc audit verify` reports the two binding warnings without exit 1, and `aidlc audit seal`
// requires a final digest and refuses unbound evidence inside its lock section.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actor, cleanup } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { EvidenceStore } from '../../src/audit/manifest.ts';
import { setLockObserverForTests } from '../../src/state/store.ts';
import { makeFixture, writeCard, goalForCards, T0, type Fixture } from './_harness.ts';

/** The CLI from the sources for the preload case, never a compiled build that may be stale. */
const MAIN = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url));
/** The installed entry of the one child-process case kept for each command (card T0-SEAL-BINDING-INPROC, R2). */
const BIN = fileURLToPath(new URL('../../bin/aidlc.js', import.meta.url));
const PRELOAD = new URL('./seal-binding.preload.ts', import.meta.url).href;
const ACTOR = actor('seal-binding');
const BLANK = 'aidlc: --final-digest is blank; name the final candidate digest';
const unboundText = (goalId: string, ids: string) => `aidlc: manifest of ${goalId} holds evidence of a candidate-bound kind with no candidate digest: ${ids}; `;
const RETAIN_AGAIN = 'retain each again with --candidate <digest>, then seal';
const SEALED_ALREADY = 'this sealed manifest cannot accept replacement evidence; its audit level remains at most traceable';
const staleText = (goalId: string, ids: string) => `aidlc: manifest of ${goalId} holds evidence whose candidate digest is not exactly one that its card merged, or --final-digest when the journal holds no succeeded merge of its card: ${ids}; `;
const REPLACE = 'retain each again with the matching --candidate <digest> and the exact --card <id>, or with --kind earlier-candidate, then seal';

/** The environment of a CLI run, child or in-process: no git or Node variable of the caller, git confined to the fixture, its own state directory. */
function childEnv(fx: Fixture, extra: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [name, value] of Object.entries(process.env)) {
    const upper = name.toUpperCase();
    if (!upper.startsWith('GIT_') && upper !== 'NODE_OPTIONS') env[name] = value;
  }
  env['GIT_CEILING_DIRECTORIES'] = [path.dirname(fx.tmp), path.dirname(realpathSync.native(fx.tmp))].join(path.delimiter);
  env['HOME'] = env['XDG_CONFIG_HOME'] = path.join(fx.tmp, 'no-git-settings'); // absent: git reads no settings of the user
  env['AIDLC_STATE_DIR'] = fx.paths.root;
  env['AIDLC_SESSION'] = 'seal-binding';
  return { ...env, ...extra };
}

function bytes(file: string): string | undefined {
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
}

/** Every file of a directory with its bytes, so a refusal is checked by content. */
function files(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).sort().map((name) => `${name}=${bytes(path.join(dir, name)) ?? ''}`) : [];
}

/** A goal of one card in a fresh fixture, removed after the test, with its evidence store and its CLI. */
function goal(t: TestContext) {
  const fx = makeFixture();
  t.after(() => cleanup(fx.tmp));
  writeCard(fx, { id: 'T0-A', title: 'binds its evidence' });
  const goalId = goalForCards(fx, ['T0-A']).id;
  const ev = new EvidenceStore(fx.paths.evidence, goalId);
  const run = async (args: string[], options: { extra?: Record<string, string>; preload?: boolean; goal?: string; child?: boolean } = {}) => {
    const argv = [...args, '--goal', options.goal ?? goalId];
    const env = childEnv(fx, options.extra ?? {});
    // Child process: R3, the preload of --import on the source entry; R2, the bin/aidlc.js case of its command. Else in-process (R1).
    if (options.preload || options.child) return spawnSync(process.execPath, [...(options.preload ? ['--import', PRELOAD, MAIN] : [BIN]), ...argv], { cwd: fx.tmp, env, encoding: 'utf8', timeout: 60_000, windowsHide: true });
    return runCliInProcess(argv, { cwd: fx.tmp, env });
  };
  const state = () => ({ manifest: bytes(ev.manifestFile()), journal: bytes(fx.journal(goalId).file), evidence: files(ev.dir) });
  return {
    fx,
    goalId,
    ev,
    seal: (...digest: string[]) => run(['audit', 'seal', ...(digest.length ? ['--final-digest', digest[0]!] : [])]),
    run,
    state,
    sealed: () => fx.events(goalId).filter((e) => e.type === 'MANIFEST_SEALED'),
    retain: (id: string, kind: string, candidateDigest?: string, cardId?: string) => ev.retain(ev.load(goalId, 0, 0, T0), { id, kind, content: id, candidateDigest, cardId }),
    /** Journals events of the merge of `digest` by `cardId`; the digest is also the operation id. */
    merge: (digest: string, cardId: string, ...types: Array<'OPERATION_INTENT' | 'OPERATION_RESULT' | 'OPERATION_RECONCILED'>) => types.map((type) => fx.journal(goalId).append({ type, goalId, cardId, data: { operationId: digest, ...(type === 'OPERATION_INTENT' ? { kind: 'merge', candidateDigest: digest } : { status: 'succeeded' }) }, actor: ACTOR, ts: T0 })),
    librarySeal: (finalCandidateDigest?: string) => {
      const head = fx.journal(goalId).head();
      return ev.seal(ev.load(goalId, 0, 0, T0), { journalHead: head.hash, journalEvents: head.seq + 1, finalCandidateDigest, now: T0 });
    },
  };
}

/** A seal refused with `text`: the manifest and the evidence files stay, and the journal gains only `late`. */
async function refuse(g: ReturnType<typeof goal>, digest: string, text: string, late = () => ''): Promise<void> {
  const before = g.state();
  const r = await g.seal(digest);
  assert.ok(r.status === 1 && r.stderr.includes(text), `exit ${r.status}: ${r.stderr}`);
  assert.deepEqual(g.state(), { ...before, journal: before.journal + late() });
}

type Report = { level: string; findings: Array<{ severity: string; code: string; detail: string }> };
const report = (stdout: string): Report => (JSON.parse(stdout) as Report[])[0]!;

test('T0-AUDIT-BINDING: aidlc audit verify exits 0 with the two warnings and 1 with a stale entry of an unsealed manifest', async (t) => {
  const unbound = goal(t);
  unbound.retain('dod', 'dod-receipt');
  unbound.librarySeal();
  // Child process (R2): the bin/aidlc.js case of audit verify.
  const warned = await unbound.run(['audit', 'verify'], { child: true });
  assert.equal(warned.status, 0, warned.stderr);
  const warnings = report(warned.stdout);
  assert.equal(warnings.level, 'traceable', JSON.stringify(warnings.findings));
  for (const code of ['MANIFEST_UNBOUND', 'EVIDENCE_UNBOUND']) assert.equal(warnings.findings.find((f) => f.code === code)?.severity, 'warn', code);

  const merged = goal(t);
  merged.fx.journal(merged.goalId).append({ type: 'OPERATION_INTENT', goalId: merged.goalId, cardId: 'T0-A', data: { operationId: 'op1', kind: 'merge', candidateDigest: 'dA' }, actor: ACTOR, ts: T0 });
  merged.fx.journal(merged.goalId).append({ type: 'OPERATION_RESULT', goalId: merged.goalId, cardId: 'T0-A', data: { operationId: 'op1', status: 'succeeded' }, actor: ACTOR, ts: T0 });
  merged.retain('dod-T0-A', 'dod-receipt', 'dX', 'T0-A');
  const blocked = await merged.run(['audit', 'verify']);
  assert.equal(blocked.status, 1, blocked.stderr);
  assert.equal(report(blocked.stdout).findings.find((f) => f.code === 'EVIDENCE_STALE_CANDIDATE')?.severity, 'block');
});

test('T0-AUDIT-BINDING: aidlc audit seal requires a final digest that is not blank, refused before anything else is read', async (t) => {
  const g = goal(t);
  g.retain('a', 'dod-receipt', 'cand-1');
  const before = g.state();
  const missing = await g.seal();
  assert.equal(missing.status, 1, missing.stderr);
  assert.ok(missing.stderr.includes("error: required option '--final-digest <digest>' not specified"), missing.stderr);
  assert.deepEqual(g.state(), before);
  for (const blank of ['', '   ', '\t', ' ', '　', '﻿']) {
    const r = await g.seal(blank);
    assert.equal(r.status, 1, JSON.stringify(blank));
    assert.ok(r.stderr.includes(BLANK), `${JSON.stringify(blank)}: ${r.stderr}`);
    assert.deepEqual(g.state(), before, JSON.stringify(blank));
  }
  assert.deepEqual(g.sealed(), []);

  const unreadable = goal(t);
  mkdirSync(unreadable.ev.dir, { recursive: true });
  writeFileSync(unreadable.ev.manifestFile(), '{', 'utf8');
  const lookup = goal(t);
  const config = goal(t);
  writeFileSync(path.join(config.fx.tmp, 'aidlc.config.json'), '{', 'utf8');
  for (const [name, row, goalId] of [['a manifest that does not parse', unreadable, undefined], ['a goal that does not exist', lookup, 'g-missing'], ['a configuration that does not parse', config, undefined]] as const) {
    const held = row.state();
    const r = await row.run(['audit', 'seal', '--final-digest', ''], { goal: goalId });
    assert.equal(r.status, 1, name);
    assert.ok(r.stderr.includes(BLANK), `${name}: ${r.stderr}`);
    assert.deepEqual(row.state(), held, name);
    assert.deepEqual(row.sealed(), [], name);
  }

  const spaced = goal(t);
  spaced.retain('a', 'dod-receipt', ' cand-1 ');
  // Child process (R2): the bin/aidlc.js case of audit seal; the spaces of the digest pass through a real command line.
  const r = await spaced.run(['audit', 'seal', '--final-digest', ' cand-1 '], { child: true });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(spaced.sealed().at(-1)?.data['finalCandidateDigest'], ' cand-1 ');
  assert.equal(spaced.ev.load(spaced.goalId, 0, 0, T0).finalCandidateDigest, ' cand-1 ');
});

test('T0-AUDIT-BINDING: aidlc audit seal refuses unbound evidence, naming the ids, before anything is written or journaled', async (t) => {
  const g = goal(t);
  const retain = async (id: string, kind: string, ...candidate: string[]) => {
    // Child process (R2) for id a: the bin/aidlc.js case of evidence retain.
    const r = await g.run(['evidence', 'retain', '--id', id, '--kind', kind, '--content', id, ...(candidate.length ? ['--candidate', candidate[0]!] : [])], { child: id === 'a' });
    assert.equal(r.status, 0, r.stderr);
  };
  await retain('a', 'dod-receipt', 'cand-1');
  await retain('b', 'review-verdict');
  await retain('c', 'artifact');
  await retain('d', 'ci-run', '');
  await retain('e', 'health');
  const before = g.state();
  const refused = await g.seal('cand-1');
  assert.equal(refused.status, 1, refused.stderr);
  assert.ok(refused.stderr.includes(unboundText(g.goalId, 'b, d, e') + RETAIN_AGAIN), refused.stderr);
  assert.deepEqual(g.state(), before);
  assert.deepEqual(g.sealed(), []);

  for (const kind of ['dod-receipt', 'test-output', 'health']) {
    const one = goal(t);
    one.retain('u', kind);
    const held = one.state();
    const r = await one.seal('cand-1');
    assert.equal(r.status, 1, kind);
    assert.ok(r.stderr.includes(unboundText(one.goalId, 'u') + RETAIN_AGAIN), `${kind}: ${r.stderr}`);
    assert.deepEqual(one.state(), held, kind);
  }

  const space = goal(t);
  space.retain('x', 'review-verdict', ' ');
  await refuse(space, 'cand-1', unboundText(space.goalId, 'x') + RETAIN_AGAIN);

  for (const [id, kind] of [['b', 'review-verdict'], ['d', 'ci-run'], ['e', 'health']]) await retain(id!, kind!, 'cand-1');
  const accepted = await g.seal('cand-1');
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.equal(g.sealed().at(-1)?.data['finalCandidateDigest'], 'cand-1');
  const verified = await g.run(['audit', 'verify']);
  assert.equal(verified.status, 0, verified.stderr);
  assert.equal(report(verified.stdout).level, 'independently-verified', verified.stdout);

  const sealed = goal(t);
  sealed.retain('u', 'dod-receipt');
  sealed.librarySeal();
  const held = sealed.state();
  const again = await sealed.seal('cand-1');
  assert.equal(again.status, 1, again.stderr);
  assert.ok(again.stderr.includes(unboundText(sealed.goalId, 'u') + SEALED_ALREADY), again.stderr);
  assert.deepEqual(sealed.state(), held);

  const reseal = goal(t);
  reseal.retain('a', 'dod-receipt', 'cand-1');
  reseal.librarySeal();
  const resealed = await reseal.seal('cand-1');
  assert.equal(resealed.status, 0, resealed.stderr);
  assert.equal(reseal.ev.load(reseal.goalId, 0, 0, T0).finalCandidateDigest, 'cand-1');

  const rows: Array<[string, Array<[string, string, string?]>]> = [
    ['artifact and other with no digest', [['x', 'artifact'], ['y', 'other']]],
    ['review and Review-Verdict with no digest', [['x', 'review'], ['y', 'Review-Verdict']]],
    ['no manifest file', []],
  ];
  for (const [name, entries] of rows) {
    const row = goal(t);
    for (const [id, kind, digest] of entries) row.retain(id, kind, digest);
    const r = await row.seal('cand-1');
    assert.equal(r.status, 0, `${name}: ${r.stderr}`);
  }
});

test('T0-AUDIT-BINDING: the seal checks the manifest of its lock section', async (t) => {
  const g = goal(t);
  g.retain('a', 'dod-receipt', 'cand-1');
  const journal = g.state().journal;
  // Child process (R3): the preload wraps the EvidenceStore of src/, so this call runs src/cli/main.ts with --import.
  const r = await g.run(['audit', 'seal', '--final-digest', 'cand-1'], { extra: { AIDLC_TEST_RETAIN_BEFORE_SEAL: 'late' }, preload: true });
  assert.equal(r.status, 1, r.stderr);
  assert.ok(r.stderr.includes(unboundText(g.goalId, 'late') + RETAIN_AGAIN), r.stderr);
  const stored = g.ev.load(g.goalId, 0, 0, T0);
  assert.equal(stored.seal, undefined);
  assert.deepEqual(stored.entries.map((e) => e.id), ['a', 'late']);
  assert.equal(g.state().journal, journal);

  const locked = goal(t);
  locked.retain('u', 'dod-receipt');
  const before = locked.state();
  const lock = `${locked.ev.manifestFile()}.lock`;
  writeFileSync(lock, `pid=${process.pid} at=${T0} nonce=0badc0de`, 'utf8');
  t.after(() => {
    if (existsSync(lock)) unlinkSync(lock);
  });
  // In-process (R5): the lock names this process, which is running, as the child's parent was on main.
  const refused = await locked.seal('cand-1');
  unlinkSync(lock);
  assert.equal(refused.status, 1, refused.stderr);
  assert.match(refused.stderr, /LOCKED/);
  assert.equal(refused.stderr.includes('holds evidence of a candidate-bound kind'), false, refused.stderr);
  assert.deepEqual(locked.state(), before);
});

test('T0-AUDIT-SEAL-CANDIDATE: a known card mismatch cannot use the final fallback', async (t) => {
  // T0-A merged dA and dB. The merge of dC by T0-B has an intent and no success. The final digest is dF.
  const fit: Array<[string, string, string?]> = [['first', 'dA', 'T0-A'], ['reconciled', 'dB', 'T0-A'], ['not-merged', 'dF', 'T0-B'], ['no-card', 'dF'], ['blank-card', 'dF', ' ']];
  const stale: typeof fit = [['final', 'dF', 'T0-A'], ['intent', 'dC', 'T0-B'], ['no-card-merged', 'dA']];
  const [fitting, mixed] = [fit, [...fit, ...stale]].map((entries) => {
    const g = goal(t);
    g.merge('dA', 'T0-A', 'OPERATION_INTENT', 'OPERATION_RESULT');
    g.merge('dB', 'T0-A', 'OPERATION_INTENT', 'OPERATION_RECONCILED');
    g.merge('dC', 'T0-B', 'OPERATION_INTENT');
    for (const [id, digest, card] of entries) g.retain(id, 'dod-receipt', digest, card);
    return g;
  }) as [ReturnType<typeof goal>, ReturnType<typeof goal>];
  const ids = stale.map(([id]) => id);
  await refuse(mixed, 'dF', staleText(mixed.goalId, ids.join(', ')) + REPLACE);
  // Sealed by an older version: the seal stays, and the audit blocks the same entries.
  mixed.librarySeal('dF');
  await refuse(mixed, 'dF', staleText(mixed.goalId, ids.join(', ')) + 'this sealed manifest cannot accept replacement evidence, and its seal stays as it is');
  const { findings } = report((await mixed.run(['audit', 'verify'])).stdout);
  assert.deepEqual(findings.filter((f) => f.code === 'EVIDENCE_STALE_CANDIDATE').map((f) => f.detail.split(' ')[0]), ids);
  const sealed = await fitting.run(['audit', 'seal', '--final-digest', 'dF', '--final-sha', 'sF']);
  assert.equal(sealed.status, 0, sealed.stderr);
  assert.deepEqual(fitting.sealed().map((e) => [e.generation, e.data]), [[0, { entries: 5, finalSha: 'sF', finalCandidateDigest: 'dF' }]]);
});

test('T0-AUDIT-SEAL-CANDIDATE: spaces are significant and stale evidence is replaceable', async (t) => {
  const g = goal(t);
  g.merge(' dA ', 'T0-A', 'OPERATION_INTENT', 'OPERATION_RESULT');
  g.retain('earlier', 'earlier-candidate', 'dOld', 'T0-A');
  // The id both and the last three name T0-A in another form, for which the audit finds no merge.
  for (const [id, digest, card] of [['blank', ' \t'], ['both', ' ', 't0-a'], ['final', 'dF'], ['card', 'dA', 'T0-A'], ['case', ' dF ', 't0-a'], ['spaced', ' dF ', ' T0-A '], ['merged', ' dA ', 't0-a ']] as Array<[string, string, string?]>) g.retain(id, 'health', digest, card);
  const replace = async (id: string, digest: string, ...card: string[]) => assert.equal((await g.run(['evidence', 'retain', '--id', id, '--kind', 'health', '--content', id, '--candidate', digest, ...card])).status, 0, id);
  await refuse(g, ' dF ', `${unboundText(g.goalId, 'blank, both')}${RETAIN_AGAIN} | ${staleText(g.goalId, 'both, final, card, case, spaced, merged').slice('aidlc: '.length)}${REPLACE}`);
  for (const id of ['blank', 'both']) await replace(id, ' dF ');
  await refuse(g, ' dF ', staleText(g.goalId, 'final, card, case, spaced, merged') + REPLACE);
  await replace('final', ' dF ');
  for (const id of ['card', 'case', 'spaced', 'merged']) await replace(id, ' dA ', '--card', 'T0-A');
  for (const seals of [1, 2]) {
    const r = await g.seal(' dF ');
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual([g.sealed().length, g.ev.read()?.journalHead], [seals, g.sealed().at(-1)?.hash]);
  }
  assert.deepEqual(g.ev.read()?.entries.map((e) => [e.id, e.candidateDigest]), [['earlier', 'dOld'], ['blank', ' dF '], ['both', ' dF '], ['final', ' dF '], ['card', ' dA '], ['case', ' dA '], ['spaced', ' dA '], ['merged', ' dA ']]);
  assert.equal(report((await g.run(['audit', 'verify'])).stdout).level, 'independently-verified');
});

test('T0-AUDIT-SEAL-CANDIDATE: a late successful merge invalidates the pending seal', async (t) => {
  const g = goal(t);
  g.merge('dB', 'T0-A', 'OPERATION_INTENT');
  g.retain('dod', 'dod-receipt', 'dA', 'T0-A');
  let late: unknown;
  t.after(() => setLockObserverForTests(undefined));
  // The merge of dB succeeds once, directly before the seal takes the journal lock.
  setLockObserverForTests((lock) => {
    if (lock.rank !== 'journal') return;
    setLockObserverForTests(undefined);
    [late] = g.merge('dB', 'T0-A', 'OPERATION_RESULT');
  });
  await refuse(g, 'dA', staleText(g.goalId, 'dod') + REPLACE, () => `${JSON.stringify(late)}\n`);
  const broken = goal(t);
  const { file } = broken.fx.journal(broken.goalId);
  writeFileSync(file, readFileSync(file, 'utf8').replace(/"ts":"[^"]+"/, '"ts":"2001-01-01T00:00:00.000Z"'), 'utf8');
  await refuse(broken, 'dA', 'event hash mismatch (altered content)');
});
