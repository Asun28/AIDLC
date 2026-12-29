// Card T1-SHIP-PUBLISH: GitHubShipPath.publish scans, pushes the scanned commit and opens a draft pull request, or reuses the open one.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath, type GitHubShipOptions } from '../../src/delivery/github-ship.ts';
import type { PublishResult, ShipRequest } from '../../src/delivery/ship.ts';
import { scriptedRunner, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const [HEAD, BASE_OID] = ['a'.repeat(40), 'd'.repeat(40)];
const RANGE = `${BASE_OID}..${HEAD}`;
const RESOLVE_REMOTE = 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}';
const SCAN = { command: ['scan', '--range={base}..{head}'], timeoutMs: 1000, findingExitCode: 2 };
const NO_SCAN = 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass';
const REQ: ShipRequest = { cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD };
type Script = Record<string, Partial<ExecReceipt>>;
const dirs: string[] = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const entry = (number: number, state: string) => ({ number, state, headRefOid: HEAD, baseRefName: 'main' });
const listing = (...entries: unknown[]): Script => ({ 'gh pr list': { stdout: JSON.stringify(entries) } });

/** A scripted runner with only the entries `publish` calls; each call is recorded as one string. */
function recording(overrides: Script = {}, throwOn?: string) {
  const calls: Array<{ line: string; args: string[]; cwd?: string }> = [];
  const inner = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' }, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' }, 'gh pr list': { stdout: '[]' }, [RESOLVE_REMOTE]: { stdout: BASE_OID + '\n' },
    scan: {}, 'git push': {}, 'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' }, ...overrides,
  });
  const runner: SyncRunner = (command, args, options) => {
    const line = [command, ...args].join(' ');
    calls.push({ line, args, cwd: options?.cwd });
    return throwOn !== undefined && line.startsWith(throwOn) ? assert.fail(new Error('boom')) : inner(command, args, options);
  };
  return { runner, calls, lines: () => calls.map((c) => c.line) };
}

/** The fixture of tests/infra/github-ship.test.ts:36-44 (worktree T1-A) with a path built on `runner`. */
function pathWith(runner: SyncRunner, secretScan?: GitHubShipOptions['secretScan']) {
  const root = tmpDir('aidlc-ghpub-');
  const wt = path.join(root, 'wt', 'T1-A');
  dirs.push(root);
  [path.join(wt, '.review'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  return { wt, path: new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', sleep: () => {}, runner, ...(secretScan ? { secretScan } : {}) }) };
}

test('T1-SHIP-PUBLISH acceptance 1 - publish scans the candidate, pushes that commit and opens a draft pull request with the title and body of ship, and runs nothing else', () => {
  const rec = recording();
  const { wt, path: ship } = pathWith(rec.runner, SCAN);
  const r = ship.publish!(REQ);
  assert.equal(r.ok, true, r.detail);
  assert.equal(r.prNumber, 42);
  assert.deepEqual(r.scan, { base: BASE_OID, head: HEAD });
  const lines = rec.lines();
  assert.equal(lines.length, 7, lines.join('\n'));
  assert.deepEqual(lines.slice(0, 2), ['gh api user -q .login', 'git rev-parse --verify HEAD']);
  const list = rec.calls[2]!.args;
  assert.deepEqual(list.slice(0, 10), ['pr', 'list', '--repo', 'o/r', '--state', 'all', '--head', 'T1-A', '--base', 'main']);
  assert.equal(list[10], '--json', list.join(' '));
  assert.deepEqual(lines.slice(3, 6), [RESOLVE_REMOTE, `scan --range=${RANGE}`, `git push origin ${HEAD}^{commit}:refs/heads/T1-A`]);
  const body = 'Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.';
  assert.deepEqual(rec.calls[6]!.args, ['pr', 'create', '--draft', '--repo', 'o/r', '--base', 'main', '--head', 'T1-A', '--title', 'feat: [T1-A]', '--body', body]);
  for (const c of rec.calls.filter((c) => c.line.startsWith('git '))) assert.equal(c.cwd, wt, `${c.line} runs in the card worktree`);
  assert.deepEqual(readdirSync(path.join(wt, '.review')), []);
  assert.equal(ship.readMergeToken('T1-A'), undefined);
});

test('T1-SHIP-PUBLISH acceptance 2 - an open pull request is reused and none is created', () => {
  const rec = recording(listing(entry(7, 'OPEN')));
  const r = pathWith(rec.runner, SCAN).path.publish!(REQ);
  assert.deepEqual([r.ok, r.prNumber], [true, 7], r.detail);
  assert.ok(rec.lines().at(-1)!.startsWith('git push'), rec.lines().join('\n'));
  assert.ok(!rec.lines().some((l) => l.startsWith('gh pr create')), rec.lines().join('\n'));
});

test('T1-SHIP-PUBLISH acceptance 3 - each refusal before the push returns ok false, pushes nothing and does not throw', () => {
  const rows: Array<[string, Script, { req?: Partial<ShipRequest>; scan?: GitHubShipOptions['secretScan'] | null; detail?: string; none?: true }]> = [
    ['local mode', {}, { req: { mode: 'local' }, none: true }],
    ['absent worktree', {}, { req: { cardId: 'T1-B' }, none: true }],
    ['no secretScan', {}, { scan: null, detail: NO_SCAN, none: true }],
    ['empty command', {}, { scan: { ...SCAN, command: [] }, detail: NO_SCAN, none: true }],
    ['no login', { 'gh api user -q .login': { exitCode: 4, stdout: '' } }, {}],
    ['no candidateSha', {}, { req: { candidateSha: undefined } }],
    ['HEAD not candidate', { 'git rev-parse --verify HEAD': { stdout: 'b'.repeat(40) + '\n' } }, {}],
    ['listing exit 1', { 'gh pr list': { exitCode: 1, stderr: 'HTTP 502' } }, {}],
    ['listing not JSON', { 'gh pr list': { stdout: 'not json' } }, {}],
    ['two open', listing(entry(7, 'OPEN'), entry(8, 'OPEN')), {}],
    ['merged', listing(entry(7, 'MERGED')), {}],
    ['closed', listing(entry(7, 'CLOSED')), {}],
    ['open entry without a number', listing({ state: 'OPEN', headRefOid: HEAD, baseRefName: 'main' }), {}],
    ['scan finding', { scan: { exitCode: 2 } }, { detail: `secret scan exit 2, the finding exit code, on ${RANGE}; nothing pushed` }],
    ['scan failure line', { scan: { stderr: 'ok\nERR git\n' } }, { scan: { ...SCAN, failurePattern: '^ERR ' }, detail: `secret scan unavailable: exit 0 on ${RANGE}, but a line of its output matches github.secretScan.failurePattern; nothing pushed` }],
    ['scan timeout', { scan: { timedOut: true } }, { detail: `secret scan unavailable: timed out after 1000 ms on ${RANGE}; nothing pushed` }],
  ];
  for (const [name, script, o] of rows) {
    const rec = recording(script);
    let r: PublishResult | undefined;
    assert.doesNotThrow(() => (r = pathWith(rec.runner, o.scan === null ? undefined : (o.scan ?? SCAN)).path.publish!({ ...REQ, ...o.req })), name);
    assert.equal(r!.ok, false, name);
    assert.ok(r!.detail.length > 0, name);
    if (o.detail !== undefined) assert.equal(r!.detail, o.detail, name);
    assert.ok(!('scan' in r!), name);
    assert.ok(!rec.lines().some((l) => l.startsWith('git push') || l.startsWith('gh pr create')), `${name}: ${rec.lines().join('\n')}`);
    if (o.none) assert.deepEqual(rec.lines(), [], name);
  }
});

test('T1-SHIP-PUBLISH acceptance 4 - a failed, timed-out or thrown push or create returns ok false, runs nothing after it and does not throw', () => {
  const rows: Array<[string, Script, string, string, string?]> = [
    ['push exit 1', { 'git push': { exitCode: 1, stderr: 'rejected' } }, 'git push', 'exit 1: rejected'],
    ['push timedOut', { 'git push': { timedOut: true } }, 'git push', 'timed out after 300000 ms'],
    ['push exitCode null', { 'git push': { exitCode: null } }, 'git push', 'ended without an exit code'],
    ['push throws', {}, 'git push', 'boom', 'git push'],
    ['create exit 1', { 'gh pr create': { exitCode: 1, stderr: 'denied' } }, 'gh pr create', 'exit 1: denied'],
    ['create timedOut', { 'gh pr create': { timedOut: true } }, 'gh pr create', 'timed out after 120000 ms'],
    ['create without number', { 'gh pr create': { stdout: 'created\n' } }, 'gh pr create', 'no pull request number: created'],
  ];
  for (const [name, script, call, gave, throwOn] of rows) {
    const rec = recording(script, throwOn);
    let r: PublishResult | undefined;
    assert.doesNotThrow(() => (r = pathWith(rec.runner, SCAN).path.publish!(REQ)), name);
    assert.equal(r!.ok, false, name);
    assert.ok(r!.detail.includes(call), `${name}: ${r!.detail}`);
    assert.ok(r!.detail.includes(gave), `${name}: ${r!.detail}`);
    assert.deepEqual(r!.scan, { base: BASE_OID, head: HEAD }, name);
    assert.ok(rec.lines().at(-1)!.startsWith(call), `${name}: ${rec.lines().join('\n')}`);
  }
});

test('T0-SHIP-PR-SUMMARY-FILE acceptance 2 - publish gives the draft the bytes of its final file only for a summary of HEAD; another head or none keeps the text of the card and writes no file', () => {
  const text = `${['What', 'Why / Intent', 'How / Behaviour', 'System impact', 'Security', 'Tests and review', 'Risk', 'Ownership', 'Docs'].map((h) => `### ${h}\nRésumé ✓ ${h}.`).join('\n')}\n`;
  for (const prSummary of [{ text, sha: HEAD }, { text, sha: 'b'.repeat(40) }, undefined]) {
    const rec = recording(), { wt, path: ship } = pathWith(rec.runner, SCAN), own = prSummary?.sha === HEAD, review = path.join(wt, '.review');
    if (own) rmSync(review, { recursive: true }); // the path makes the directory of its file
    assert.equal(ship.publish!({ ...REQ, ...(prSummary ? { prSummary } : {}) }).ok, true);
    const body = Buffer.from(own ? `${text}\n\n---\nCard: specs/tasks/T1-A.md. Formal review: no pass recorded for this commit.` : 'Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.', 'utf8');
    assert.deepEqual([Buffer.from(rec.calls[6]!.args.at(-1)!, 'utf8'), (existsSync(review) ? readdirSync(review) : []).map((f) => [f, readFileSync(path.join(review, f))])], [body, own ? [[`pr-body-draft-${HEAD}.md`, body]] : []]);
  }
  // A link at `.review` ends the publish before the pull request, and a link at the file is replaced: neither target changes.
  for (const link of ['directory', 'file']) {
    const rec = recording(), { wt, path: ship } = pathWith(rec.runner, SCAN), review = path.join(wt, '.review'), outside = path.join(wt, 'outside'), kept = path.join(outside, 'kept.md');
    mkdirSync(outside);
    writeFileSync(kept, 'kept');
    if (link === 'file') linkSync(kept, path.join(review, `pr-body-draft-${HEAD}.md`));
    else (rmSync(review, { recursive: true }), symlinkSync(outside, review, 'junction'));
    const r = ship.publish!({ ...REQ, prSummary: { text, sha: HEAD } });
    assert.deepEqual([r.ok, rec.lines().some((l) => l.startsWith('gh pr create')), readdirSync(outside), readFileSync(kept, 'utf8')], [link === 'file', link === 'file', ['kept.md'], 'kept'], r.detail);
  }
});
