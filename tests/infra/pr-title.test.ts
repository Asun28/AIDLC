// Card T0-SHIP-PR-TITLE (issue 1054): a pull request the GitHub ship path creates is titled `feat: [<id>] <card title>`, and the merge leaves the title to GitHub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { scriptedRunner, type SyncRunner } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const HEAD = 'a'.repeat(40);
const FIXED = 'feat: [T1-A]';
const MERGED = { number: 42, state: 'MERGED', headRefOid: HEAD, baseRefName: 'main', mergedAt: '2026-09-11T00:00:00.000Z', mergeCommit: { oid: 'b'.repeat(40) } };
const card = (titleLine: string): string => `---\nid: T1-A\n${titleLine}\nstatus: todo\n---\n\n# T1-A\n`;

/** One ship (or publish) of T1-A with `cardText` as its card file (none when undefined): the result and the argv of every call. */
function run(cardText: string | undefined, opts: { listing?: unknown[]; publish?: boolean } = {}) {
  const root = tmpDir('aidlc-prtitle-');
  const wt = path.join(root, 'wt', 'T1-A');
  [path.join(wt, '.review'), path.join(wt, 'specs', 'tasks'), path.join(root, '.git')].forEach((d) => mkdirSync(d, { recursive: true }));
  writeFileSync(path.join(wt, '.review', 'T1-A.json'), JSON.stringify({ verdict: 'pass', reasons: [], sha: HEAD }));
  if (cardText !== undefined) writeFileSync(path.join(wt, 'specs', 'tasks', 'T1-A.md'), cardText);
  const calls: string[][] = [];
  const inner = scriptedRunner({
    'gh api user -q .login': { stdout: 'alice\n' }, 'git add -A': {}, 'git diff --cached --quiet': {}, 'git rev-parse --verify HEAD': { stdout: HEAD + '\n' },
    'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main': {}, 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: 'd'.repeat(40) + '\n' },
    'git merge-tree --write-tree HEAD': { stdout: 'e'.repeat(40) + '\n' }, scan: {}, 'git push': {}, 'gh pr list': { stdout: JSON.stringify(opts.listing ?? []) },
    'gh pr create': { stdout: 'https://github.com/o/r/pull/42\n' }, 'gh api repos/o/r/commits': { stdout: JSON.stringify({ check_runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }] }) },
    'gh pr merge': {}, 'gh pr view': { stdout: JSON.stringify(MERGED) },
  });
  const runner: SyncRunner = (command, args, o) => (calls.push([command, ...args]), inner(command, args, o));
  const ship = new GitHubShipPath({ mainRoot: root, worktreeRoot: path.join(root, 'wt'), repository: 'o/r', runner, sleep: () => {}, secretScan: { command: ['scan'], timeoutMs: 1000, findingExitCode: 2 } });
  const r = opts.publish ? ship.publish!({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: HEAD }) : ship.ship({ cardId: 'T1-A', base: 'main', mode: 'remote' });
  const creates = calls.filter((c) => c[0] === 'gh' && c[1] === 'pr' && c[2] === 'create');
  return { r, calls, creates, title: creates[0]?.[creates[0].indexOf('--title') + 1] };
}
const merges = (calls: string[][]): string[][] => calls.filter((c) => c[1] === 'pr' && c[2] === 'merge');
const outcome = (r: unknown): string | undefined => (r as { outcome?: string }).outcome;

test('T0-SHIP-PR-TITLE acceptance 1 - one ship call opens the pull request titled with the card title and squash-merges it with no subject of its own', () => {
  const s = run(card('title: "The ship titles the pull request from the card (issue 1054)"'));
  assert.equal(outcome(s.r), 'merged');
  assert.equal(s.creates.length, 1, s.calls.join('\n'));
  assert.equal(s.title, 'feat: [T1-A] The ship titles the pull request from the card (issue 1054)');
  assert.deepEqual(merges(s.calls), [['gh', 'pr', 'merge', '42', '--repo', 'o/r', '--squash', '--match-head-commit', HEAD]]);
});

test('T0-SHIP-PR-TITLE acceptance 2 - publish opens the draft pull request with the same title', () => {
  const p = run(card('title: "The ship titles the pull request from the card"'), { publish: true });
  assert.equal((p.r as { ok?: boolean }).ok, true, JSON.stringify(p.r));
  assert.deepEqual(p.creates.map((c) => c.slice(0, 4)), [['gh', 'pr', 'create', '--draft']]);
  assert.equal(p.title, 'feat: [T1-A] The ship titles the pull request from the card');
});

test('T0-SHIP-PR-TITLE acceptance 3 - an open pull request the ship uses again keeps its title: no call sets a title or a subject', () => {
  const s = run(card('title: "Another title"'), { listing: [{ number: 42, state: 'OPEN', headRefOid: HEAD, baseRefName: 'main', mergedAt: null, url: 'u42' }] });
  assert.equal(outcome(s.r), 'merged');
  assert.deepEqual(s.creates, []);
  assert.ok(!s.calls.some((c) => c.includes('--title') || c.includes('--subject') || c.includes('-t')), s.calls.join('\n'));
  assert.deepEqual(merges(s.calls), [['gh', 'pr', 'merge', '42', '--repo', 'o/r', '--squash', '--match-head-commit', HEAD]]);
});

test('T0-SHIP-PR-TITLE acceptance 4 - the title line read, its quotes, white space and control characters, the fallbacks and the 256-unit cut', () => {
  const long = (n: number, tail = '') => `title: "${'x'.repeat(n)}${tail}"`;
  const rows: Array<[string, string | undefined, string]> = [
    ['double quotes', card('title: "Double quoted"'), 'feat: [T1-A] Double quoted'],
    ['single quotes', card("title: 'Single quoted'"), 'feat: [T1-A] Single quoted'],
    ['quotes that end a plain value', card('title: Say "hi"'), 'feat: [T1-A] Say "hi"'],
    ['quotes that start a plain value', card('title: "Hi" said Bo'), 'feat: [T1-A] "Hi" said Bo'],
    ['two kinds of outer quote', card('title: "Hi" and \'Bo\''), 'feat: [T1-A] "Hi" and \'Bo\''],
    ['a plain value that strict YAML refuses', card('title: `aidlc card close` removes it'), 'feat: [T1-A] `aidlc card close` removes it'],
    ['a comment after a plain value', card('title: Plain value # note'), 'feat: [T1-A] Plain value'],
    ['CRLF line ends', card('title: "Windows card"').replace(/\n/g, '\r\n'), 'feat: [T1-A] Windows card'],
    ['white space and control characters', card('title: " a\t\u0000b\u00a0\u0085  c "'), 'feat: [T1-A] a b c'],
    ['no card file', undefined, FIXED],
    ['no front matter', '# T1-A\n\ntitle: "Body text"\n', FIXED],
    ['no title line', card('kind: x'), FIXED],
    ['an empty value', card('title:'), FIXED],
    ['empty quotes', card('title: ""'), FIXED],
    ['only white space', card('title: " \t "'), FIXED],
    ['an @', card('title: "Asks @someone"'), FIXED],
    ['256 units', card(long(243)), `feat: [T1-A] ${'x'.repeat(243)}`],
    ['257 units', card(long(244)), `feat: [T1-A] ${'x'.repeat(242)}\u2026`],
    ['a surrogate pair at the cut', card(long(241, '\u{1F600}yyyyyyyyyy')), `feat: [T1-A] ${'x'.repeat(241)}\u2026`],
    ['a surrogate pair before the cut', card(`title: "\u{1F600}${'x'.repeat(242)}"`), `feat: [T1-A] \u{1F600}${'x'.repeat(240)}\u2026`],
    ['a surrogate pair that ends at the cut', card(long(240, '\u{1F600}yy')), `feat: [T1-A] ${'x'.repeat(240)}\u{1F600}\u2026`],
  ];
  for (const [name, text, title] of rows) {
    const s = run(text);
    assert.equal(outcome(s.r), 'merged', name);
    assert.equal(s.title, title, name);
    assert.ok(s.title!.length <= 256, name);
  }
});
