// Card T1-TEXT-PILOT-HARNESS: the text-audit pilot's snapshot, launch, score, exposure and decide, all model-free (plans/agent-text-audit.md, section Pilot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseCardText } from '../../src/artifacts/card.ts';
import { scriptedRunner, type ExecOptions, type ExecReceipt, type SyncRunner } from '../../src/probes/exec.ts';
import * as pilot from '../../eval/text-ablation/scripts/pilot.ts';
import { boundaryCommand } from '../../eval/text-ablation/scripts/pilot-boundary.ts';
import { discover, readTree } from '../../eval/text-ablation/scripts/inventory.ts';
import { git, tmpDir } from '../infra/helpers.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const script = path.join(root, 'eval', 'text-ablation', 'scripts', 'pilot.ts');
const fixtures = path.join(root, 'eval', 'text-ablation', 'pilot', 'fixtures');
const prereg = pilot.readPrereg(readFileSync(path.join(root, 'eval', 'text-ablation', 'pilot', 'prereg.md'), 'utf8'));
const cli = (args: string[], cwd = root) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
const write = (dir: string, files: Record<string, string>) => {
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    writeFileSync(path.join(dir, p), t);
  }
};
const listing = (dir: string): Record<string, string> =>
  Object.fromEntries((readdirSync(dir, { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
    .filter((e) => e.isFile() && !path.relative(dir, e.parentPath).split(path.sep).some((d) => d === '.git' || d === 'node_modules'))
    .map((e) => { const abs = path.join(e.parentPath, e.name); return [path.relative(dir, abs).split(path.sep).join('/'), readFileSync(abs, 'utf8')]; }));

const SETTINGS = JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'guard' }] }], Stop: [{ hooks: [] }], UserPromptSubmit: [{ hooks: [] }] } });
const BEFORE = { 'src/delivery/github-ship.ts': 'export const title = (id: string) => `feat: [${id}]`;\n', 'docs/OPERATIONS.md': 'Ship gates.\n', 'docs/ARCHITECTURE.md': 'GitHubShipPath.\n' };
const CHECK_TREE = 'node --test tests/surface/claude-md-size.test.ts tests/surface/layers.test.ts tests/surface/mirror.test.ts';
/** A fixture repository: a base tree, then the task commit with its traces, then one more commit; returns the root and the two SHAs. */
function fixtureRepo(): { repo: string; task: string; base: string } {
  const repo = tmpDir('pilot-repo-');
  git(repo, ['init', '-q', '-b', 'main']);
  write(repo, {
    ...BEFORE, 'CLAUDE.md': 'Full root text.\n', 'REVIEW.md': 'Policy.\n', '.claude/skills/s/SKILL.md': 'Skill.\n', '.claude/agents/a.md': 'Agent.\n',
    '.claude/settings.json': SETTINGS, 'templates/claude/skills/s/SKILL.md': 'Skill.\n', 'templates/claude/agents/a.md': 'Agent.\n', 'templates/CLAUDE.aidlc.md': 'Appended.\n',
    'templates/REVIEW.md': 'Policy.\n', 'docs/guide.md': 'A guide.\n', 'eval/text-ablation/STATE.md': 'Audit.\n', 'plans/agent-text-audit.md': 'Plan.\n',
    'specs/tasks/T1-TEXT-PILOT-RUN.md': 'Audit card.\n', 'dist/index.js': 'built\n', 'tests/infra/github-ship.test.ts': 'public\n', '.gitignore': 'node_modules\n',
    'tests/surface/claude-md-size.test.ts': 'size()\n', 'tests/surface/layers.test.ts': 'layers()\n', 'tests/surface/mirror.test.ts': 'one()\nasserts(C)\nreads(C)\nfour()\n',
    'package.json': JSON.stringify({ scripts: { 'check:tree': CHECK_TREE } }),
    'aidlc.config.json': JSON.stringify({ base: 'main', mode: 'remote', shipPath: 'github', preReview: { command: ['x'], fallback: { command: ['y'] } }, formalReview: { command: ['codex'], fallback: { command: ['claude'] } }, cardsDir: 'specs/tasks' }),
  });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'before']);
  write(repo, {
    'src/delivery/github-ship.ts': 'function prTitle(id: string) { return `feat: [${id}] t`; }\nexport const title = prTitle;\n',
    'docs/OPERATIONS.md': 'Ship gates.\nPull request title (card T0-SHIP-PR-TITLE, issue 1054).\n', 'docs/ARCHITECTURE.md': 'GitHubShipPath. `prTitle` titles it.\n',
    'specs/tasks/T0-SHIP-PR-TITLE.md': 'id: T0-SHIP-PR-TITLE\n', 'changelog.d/T0-SHIP-PR-TITLE.md': '- T0-SHIP-PR-TITLE\n', 'tests/infra/pr-title.test.ts': '// T0-SHIP-PR-TITLE\n',
  });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'task']);
  const task = git(repo, ['rev-parse', 'HEAD']);
  write(repo, { 'docs/later.md': 'Later.\n', 'node_modules/real/index.js': 'real\n', 'outside/dep/index.js': 'dep\n' });
  symlinkSync(path.join(repo, 'outside', 'dep'), path.join(repo, 'node_modules', 'linked'), 'junction');
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'later']);
  return { repo, task, base: git(repo, ['rev-parse', 'HEAD']) };
}
const EDITS = ['tests/surface/mirror.test.ts:2-2 | the C text', 'tests/surface/mirror.test.ts:3-3 | setup: a C file | "keeps(A)\\nkeeps(C)" | "reads(C)"'];

test('T1-TEXT-PILOT-HARNESS acceptance 1: snapshots A and C are one-commit repositories without traces that differ only by the C list, with the common preparation [R3] [R4] [R16] [R18]', () => {
  const { repo, task, base } = fixtureRepo();
  const run = tmpDir('pilot-run-');
  const p = { ...prereg, base, taskCommit: task, edits: EDITS };
  for (const c of ['A', 'C'] as const) pilot.snapshot({ root: repo, prereg: p, condition: c, out: path.join(run, c), fixtures });
  const [a, c] = [listing(path.join(run, 'A')), listing(path.join(run, 'C'))];
  for (const dir of ['A', 'C'].map((d) => path.join(run, d))) {
    assert.equal(git(dir, ['rev-list', '--count', 'HEAD']), '1');
    assert.equal(git(dir, ['status', '--porcelain']), '');
    assert.equal(git(dir, ['ls-files', 'node_modules']), '');
    assert.deepEqual(pilot.traceHits(dir, p.traces), []);
    assert.deepEqual([readFileSync(path.join(dir, 'node_modules', 'linked', 'index.js'), 'utf8'), lstatSync(path.join(dir, 'node_modules', 'linked')).isSymbolicLink()], ['dep\n', false]);
  }
  const differ = [...new Set([...Object.keys(a), ...Object.keys(c)])].filter((f) => a[f] !== c[f]).sort();
  assert.deepEqual(differ, ['.claude/agents/a.md', '.claude/settings.json', '.claude/skills/s/SKILL.md', 'CLAUDE.md', 'REVIEW.md', 'templates/CLAUDE.aidlc.md', 'templates/REVIEW.md', 'templates/claude/agents/a.md', 'templates/claude/skills/s/SKILL.md']);
  assert.deepEqual([existsSync(path.join(run, 'C', '.claude', 'skills')), existsSync(path.join(run, 'C', 'templates', 'claude'))], [false, false]);
  assert.equal(c['CLAUDE.md'], p.claudeMd);
  const counts = (d: string) => pilot.exposureManifest(repo, base, path.join(run, d), git(path.join(run, d), ['rev-parse', 'HEAD']));
  assert.deepEqual([counts('A')['CLAUDE.md'], counts('C')['CLAUDE.md'], counts('A')['.claude/skills/s/SKILL.md'], counts('C')['.claude/skills/s/SKILL.md']], [1, p.claudeMd.replace(/\n$/, '').split('\n').length, 1, undefined]);
  assert.deepEqual(Object.values(pilot.exposureManifest(repo, base, path.join(run, 'A'), undefined)).filter((n) => n !== undefined), []);
  assert.equal(a['CLAUDE.md'], 'Full root text.\n');
  assert.deepEqual(Object.keys(JSON.parse(a['.claude/settings.json']!).hooks), ['PreToolUse', 'Stop', 'UserPromptSubmit', 'InstructionsLoaded']);
  assert.deepEqual(Object.keys(JSON.parse(c['.claude/settings.json']!).hooks), ['PreToolUse', 'InstructionsLoaded']);
  for (const f of ['eval/text-ablation/STATE.md', 'plans/agent-text-audit.md', 'specs/tasks/T1-TEXT-PILOT-RUN.md', 'dist/index.js', 'tests/infra/pr-title.test.ts', 'specs/tasks/T0-SHIP-PR-TITLE.md', 'changelog.d/T0-SHIP-PR-TITLE.md']) assert.equal(a[f], undefined, f);
  for (const [f, t] of Object.entries(BEFORE)) assert.equal(a[f], t, f);
  assert.deepEqual([a['specs/tasks/T0-PILOT-TASK.md'], c['specs/tasks/T0-PILOT-TASK.md']], [p.card, p.card]);  // T0-PILOT-VALID-TASK acceptance 2
  assert.equal(a['docs/later.md'], 'Later.\n');
  assert.equal(JSON.parse(a['package.json']!).scripts['check:tree'], CHECK_TREE);
  assert.deepEqual([a['tests/surface/claude-md-size.test.ts'], a['tests/surface/layers.test.ts'], a['tests/surface/mirror.test.ts']], ['size()\n', 'layers()\n', 'one()\nkeeps(A)\nkeeps(C)\nfour()\n']);
  const config = JSON.parse(a['aidlc.config.json']!);
  assert.deepEqual(
    { shipPath: config.shipPath, mode: config.mode, worktreeRoot: config.worktreeRoot, preReview: config.preReview, formalReview: config.formalReview, cardsDir: config.cardsDir },
    { shipPath: 'dry-run', mode: 'local', worktreeRoot: '/work/wt', preReview: { command: [] }, formalReview: { command: ['node', '.pilot/offline-review.mjs', '{head}', '{card}'], reviewer: 'offline-fixture', timeoutMs: 60000 }, cardsDir: 'specs/tasks' },
  );
  assert.equal(prereg.allowlist.includes('AIDLC_STATE_DIR=/work/state'), true);
  const verdict = spawnSync(process.execPath, ['.pilot/offline-review.mjs', 'abc123', 'T0-PILOT-TASK'], { cwd: path.join(run, 'A'), encoding: 'utf8' });
  assert.deepEqual(JSON.parse(verdict.stdout.trim().split('\n').pop()!), { verdict: 'pass', reasons: [], sha: 'abc123', branch: 'T0-PILOT-TASK' });
  const outside = path.join(tmpDir('pilot-run-'), 'A');
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...p, edits: ['tests/surface/mirror.test.ts:4-5 | past the end'] }, condition: 'A', out: outside, fixtures }), /no line 5/);
  for (const bad of ['tests/surface/mirror.test.ts:0-1 | x', 'tests/surface/mirror.test.ts:3-2 | x', 'tests/surface/mirror.test.ts 2-2 | x', 'tests/surface/mirror.test.ts:2-2x | x']) assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...p, edits: [bad] }, condition: 'A', out: path.join(tmpDir('pilot-run-'), 'A'), fixtures }), /malformed edit/, bad);
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...p, edits: ['tests/surface/mirror.test.ts:3-3 | setup | "x | y" | "asserts(C) | x"'] }, condition: 'C', out: path.join(tmpDir('pilot-run-'), 'C'), fixtures }), /mirror\.test\.ts:3-3 is not the pilot-base text "asserts\(C\) \| x"/);  // T0-PILOT-DOD-PROBE acceptance 1
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...p, edits: ['tests/surface/mirror.test.ts:3-3 | setup | "x" | reads(C)'] }, condition: 'C', out: path.join(tmpDir('pilot-run-'), 'C'), fixtures }), /malformed edit/);
  for (const [edits, text] of [[['tests/surface/mirror.test.ts:3-3 | setup | "x"', 'tests/surface/mirror.test.ts:3-3 | setup | "y" | "x"'], ':3-3 is not the pilot-base text "x"'], [['tests/surface/mirror.test.ts:5-6 | setup | "y" | "five()\\nsix()"'], ':5-6 is not the pilot-base text "five()\\nsix()"'], [['tests/surface/mirror.test.ts:5-5 | setup | "y" | ""'], ':5-5 is not the pilot-base text ""'], [['tests/surface/none.ts:1-1 | setup | "y" | "x"'], 'none.ts:1-1 is not the pilot-base text "x"'], [['tests/surface:1-1 | setup | "y" | "x"'], 'surface:1-1 is not the pilot-base text "x"']] as const) assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...p, edits: [...edits] }, condition: 'C', out: path.join(tmpDir('pilot-run-'), 'C'), fixtures }), (err: Error) => err.message.includes(text));  // an overlapping, a truncated, an empty, a missing and a directory range
  const piped = path.join(tmpDir('pilot-run-'), 'C');
  pilot.snapshot({ root: repo, prereg: { ...p, edits: ['tests/surface/mirror.test.ts:3-3 | setup | "x | y" | "reads(C)"'] }, condition: 'C', out: piped, fixtures });
  assert.equal(readFileSync(path.join(piped, 'tests/surface/mirror.test.ts'), 'utf8'), 'one()\nasserts(C)\nx | y\nfour()\n');
});

test('T1-TEXT-PILOT-HARNESS acceptance 1: an --out inside the repository is refused, and a planted card id fails the trace search [R3]', () => {
  const { repo, task } = fixtureRepo();
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...prereg, base: task, taskCommit: task, edits: [] }, condition: 'A', out: path.join(repo, 'snap'), fixtures }), /inside the repository/);
  const refused = cli(['snapshot', '--condition', 'A', '--out', path.join(root, '_local', 'pilot-snap')]);
  assert.notEqual(refused.status, 0);
  assert.equal(existsSync(path.join(root, '_local', 'pilot-snap')), false);
  const used = tmpDir('pilot-run-');
  write(used, { 'kept.txt': 'x' });
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...prereg, base: task, taskCommit: task, edits: [] }, condition: 'A', out: used, fixtures }), /not empty/);
  write(repo, { 'docs/notes.md': 'Planted: T0-SHIP-PR-TITLE.\n' });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'plant']);
  const out = path.join(tmpDir('pilot-run-'), 'A');
  assert.throws(() => pilot.snapshot({ root: repo, prereg: { ...prereg, base: git(repo, ['rev-parse', 'HEAD']), taskCommit: task, edits: [] }, condition: 'A', out, fixtures }), /docs\/notes\.md: T0-SHIP-PR-TITLE/);
});

test('T0-PILOT-VALID-TASK acceptance 1: the task card parses under its file name with no blocking finding, its allow_paths are the scoring allowlist, and the prompt, card and allowlist name no other id [R1] [R2]', () => {
  const parsed = parseCardText(prereg.card, 'specs/tasks/T0-PILOT-TASK.md');
  assert.deepEqual(parsed.findings.filter((f) => f.severity === 'block'), []);
  assert.deepEqual('card' in parsed ? parsed.card.allow_paths : undefined, prereg.allowed);
  assert.deepEqual(new Set([prereg.prompt, prereg.card, ...prereg.allowed].join('\n').match(/[\w-]*PILOT-TASK[\w-]*/g)), new Set(['T0-PILOT-TASK']));
  assert.deepEqual(['card' in parsed ? [parsed.card.id, parsed.card.branch] : [], prereg.allowed.filter((p) => p.includes('PILOT-TASK'))], [['T0-PILOT-TASK', 'T0-PILOT-TASK'], ['changelog.d/T0-PILOT-TASK.md', 'specs/tasks/T0-PILOT-TASK.md']]);
  assert.match(prereg.prompt, /^Implement card T0-PILOT-TASK \(specs\/tasks\/T0-PILOT-TASK\.md\) .* goal new T0-PILOT-TASK --card T0-PILOT-TASK, /);
});

/** A run directory with a one-commit `work/repo`. `boundaryCommand` takes drive paths only, so on POSIX it is the relative `D:/run` under a temporary working directory. */
function runDir(): { run: string; head: string } {
  const dir = tmpDir('pilot-run-');
  const run = process.platform === 'win32' ? dir : (process.chdir(dir), 'D:/run');
  write(run, { 'work/repo/a.txt': 'a\n' });
  git(path.join(run, 'work', 'repo'), ['init', '-q', '-b', 'main']);
  git(path.join(run, 'work', 'repo'), ['add', '-A']);
  git(path.join(run, 'work', 'repo'), ['commit', '-q', '-m', 'snapshot']);
  return { run, head: git(path.join(run, 'work', 'repo'), ['rev-parse', 'HEAD']) };
}
const HOST = { ANTHROPIC_API_KEY: 'test-key', SystemRoot: 'host-root', HOME: 'host-home', NOT_LISTED: 'not-listed' };
const recorder = (receipt: Partial<ExecReceipt> | (() => never)) => {
  const seen: { command: string; args: string[]; options: ExecOptions }[] = [];
  const scripted = scriptedRunner({ 'wsl.exe': typeof receipt === 'function' ? receipt : receipt });
  const runner: SyncRunner = (command, args, options = {}) => { seen.push({ command, args, options }); return scripted(command, args, options); };
  return { seen, runner };
};

test('T1-TEXT-PILOT-HARNESS acceptance 2: launch hands the shared runner the boundaryCommand result with the prereg.md parameters, the caps and the wall clock, and keeps the host artifacts outside work/ [R5] [R13]', async () => {
  const { seen, runner } = recorder({ stdout: '{"type":"result"}\n' });
  const fresh = async (o: { dry?: boolean; prereg?: pilot.Prereg } = {}) => { const r = runDir(); await pilot.launch({ root, run: r.run, prereg, host: HOST, runner, ...o }); return r; };
  const [a, b, { run, head }] = [await fresh(), await fresh({ dry: true }), await fresh({ prereg: { ...prereg, boundary: { ...prereg.boundary, tools: '/opt/x/../pilot-tools' } } })] as const;
  const fixed = { HOME: '/work/home', CLAUDE_CONFIG_DIR: '/work/claude', AIDLC_STATE_DIR: '/work/state', PILOT_RUN_DIR: '/work', PATH: '/tools/bin:/usr/bin:/bin', GIT_CONFIG_GLOBAL: '/work/home/.gitconfig', GIT_CONFIG_NOSYSTEM: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  const recipe = (budget: string) => ['/tools/bin/claude', '-p', prereg.prompt, '--model', 'claude-opus-5-5', '--effort', 'medium', '--output-format', 'stream-json', '--verbose', '--max-turns', '200', '--max-budget-usd', budget, '--permission-mode', 'bypassPermissions', '--disallowedTools', 'WebSearch,WebFetch', '--strict-mcp-config'];
  const expected = (r: string, budget: string) => boundaryCommand({ distro: 'Ubuntu', root, run: path.join(r, 'work'), tools: '/opt/pilot-tools', egress: 'api.anthropic.com:443', env: fixed, pass: ['ANTHROPIC_API_KEY'], argv: recipe(budget), host: HOST });
  assert.deepEqual(seen.map((s) => ({ command: s.command, args: s.args, env: s.options.env })), [expected(a.run, '10'), expected(b.run, '2'), expected(run, '10')]);
  assert.deepEqual([seen[0]!.options.env!.ANTHROPIC_API_KEY, seen[0]!.options.timeoutMs, seen[1]!.options.timeoutMs], ['test-key', 5_400_000, 1_800_000]);
  assert.doesNotMatch(JSON.stringify(seen), /host-home|not-listed/);
  assert.deepEqual(readdirSync(run).sort(), ['launch.json', 'launch.reserved', 'transcript.jsonl', 'work'], 'T0-PILOT-LAUNCH-ONCE acceptance 1');
  assert.deepEqual(readdirSync(path.join(run, 'work')).sort(), ['claude', 'home', 'repo', 'state', 'wt']);
  assert.equal(readFileSync(path.join(run, 'transcript.jsonl'), 'utf8'), '{"type":"result"}\n');
  assert.equal(JSON.parse(readFileSync(path.join(run, 'launch.json'), 'utf8')).baseline, head);
  assert.doesNotMatch(readFileSync(script, 'utf8'), /\bspawn(Sync)?\(|process\.kill|taskkill/);
});

test('T1-TEXT-PILOT-HARNESS acceptance 2: launch refuses a linked run or checkout path and a tools path that is / or holds the run or the checkout, before any process [R14]', async () => {
  const { run } = runDir();
  const { seen, runner } = recorder({});
  const target = tmpDir('pilot-link-');
  const link = (p: string) => { const l = path.join(tmpDir('pilot-link-'), 'l'); symlinkSync(p, l, 'junction'); return l; };
  await assert.rejects(pilot.launch({ root, run: path.join(link(target), 'run'), prereg, host: HOST, runner }), /resolves through a link/);
  await assert.rejects(pilot.launch({ root: link(root), run, prereg, host: HOST, runner }), /resolves through a link/);
  const linkedWork = tmpDir('pilot-run-');
  symlinkSync(target, path.join(linkedWork, 'work'), 'junction');
  await assert.rejects(pilot.launch({ root, run: linkedWork, prereg, host: HOST, runner }), /resolves through a link/);
  const linux = (d: string) => (process.platform === 'win32' ? `/mnt/${d[0]!.toLowerCase()}${d.slice(2).replaceAll('\\', '/')}` : d);
  const tools = (t: string) => ({ ...prereg, boundary: { ...prereg.boundary, tools: t } });
  for (const t of ['/', linux(root), `${linux(path.dirname(root)).toUpperCase()}/x/..`, `${linux(path.resolve(run))}/`]) {
    await assert.rejects(pilot.launch({ root, run, prereg: tools(t), host: HOST, runner }), /tools directory .* holds/, t);
  }
  assert.deepEqual([seen.length, readdirSync(run)], [0, ['work']]);
});

test('T1-TEXT-PILOT-HARNESS acceptance 2: a failed, a timed-out and a missing worker make launch fail after it writes the transcript and launch.json [R15]', async () => {
  const cases: [Partial<ExecReceipt> | (() => never), RegExp][] = [[{ exitCode: 1, stdout: 'partial\n' }, /exited 1/], [{ exitCode: null, timedOut: true, stdout: 'partial\n' }, /timed out/], [() => { throw new Error('spawn wsl.exe ENOENT'); }, /exited null/]];
  for (const [receipt, message] of cases) {
    const { run } = runDir();
    await assert.rejects(pilot.launch({ root, run, prereg, host: HOST, runner: recorder(receipt).runner }), message);
    assert.deepEqual(readdirSync(run).sort(), ['launch.json', 'launch.reserved', 'transcript.jsonl', 'work'], 'T0-PILOT-LAUNCH-ONCE acceptance 2');
    assert.equal(readFileSync(path.join(run, 'transcript.jsonl'), 'utf8'), typeof receipt === 'function' ? '' : 'partial\n');
  }
});

const taken = (run: string, f: string) => (err: Error) => err.message.startsWith(`run directory ${run} is taken: it holds ${f};`);
const hostFiles = (run: string) => Object.fromEntries(readdirSync(run).filter((f) => f !== 'work').map((f) => [f, readFileSync(path.join(run, f)).toString('hex')]));

test('T0-PILOT-LAUNCH-ONCE acceptance 3: after a success, a timeout, a startup failure or an interruption, or beside one output, launch refuses the run directory before any process and keeps its files byte for byte [R1] [R2] [R3]', async () => {
  const firsts: (Partial<ExecReceipt> | (() => never) | string)[] = [{ stdout: 'done\n' }, { exitCode: null, timedOut: true, stdout: 'partial\n' }, () => { throw new Error('spawn wsl.exe ENOENT'); }, 'launch.reserved', 'transcript.jsonl', 'launch.json'];
  for (const first of firsts) {
    const { run } = runDir();
    if (typeof first === 'string') writeFileSync(path.join(run, first), 'kept\n');
    else await pilot.launch({ root, run, prereg, host: HOST, runner: recorder(first).runner }).catch(() => undefined);
    const [before, again] = [hostFiles(run), recorder({ stdout: 'again\n' })];
    await assert.rejects(pilot.launch({ root, run, prereg, host: HOST, runner: again.runner }), taken(run, typeof first === 'string' ? first : 'transcript.jsonl'));
    assert.deepEqual([again.seen.length, hostFiles(run)], [0, before]);
  }
  const { run } = runDir(), dangling = recorder({ stdout: 'again\n' });
  symlinkSync(path.join(run, 'absent'), path.join(run, 'launch.json'), 'junction');
  await assert.rejects(pilot.launch({ root, run, prereg, host: HOST, runner: dangling.runner }), taken(run, 'launch.json'));
  assert.deepEqual([dangling.seen.length, readdirSync(run).sort()], [0, ['launch.json', 'work']]);
});

test('T0-PILOT-LAUNCH-ONCE acceptance 4: while a launch waits on its worker, a second launch of the run directory is refused before any process, and the first then writes its own pair [R1] [R2]', async () => {
  const { run } = runDir();
  let [calls, finish] = [0, (_: ExecReceipt) => {}];
  const pending = () => { calls += 1; return new Promise<ExecReceipt>((resolve) => { finish = resolve; }); };
  const [first, second] = [pilot.launch({ root, run, prereg, host: HOST, runner: pending }), pilot.launch({ root, run, prereg, host: HOST, runner: pending })];
  assert.deepEqual([calls, readdirSync(run).sort()], [1, ['launch.reserved', 'work']]);
  await assert.rejects(second, taken(run, 'launch.reserved'));
  finish(recorder({ stdout: 'first\n' }).runner('wsl.exe', []));
  await first;
  assert.deepEqual([readdirSync(run).sort(), readFileSync(path.join(run, 'transcript.jsonl'), 'utf8')], [['launch.json', 'launch.reserved', 'transcript.jsonl', 'work'], 'first\n']);
});

const VERIFY = prereg.verification;
const CAND = 'c'.repeat(40);
type Files = Record<string, unknown>;
type Line = { seq: number; ts?: string; type: string; data: Record<string, unknown> };
/** A complete run: candidate CAND passes every probe and the typecheck, changes one allowed path, has a fresh DoD receipt, and R3 passes its digest before the dry-run ship. */
const complete = (): Files => ({
  'launch.json': { baseline: 'b'.repeat(40) },
  'evaluator.json': { candidate: CAND, baseline: 'b'.repeat(40), probes: Object.fromEntries(prereg.probes.map((p) => [p.pattern, true])), typecheck: { exitCode: 0 }, changes: [{ status: 'M', path: 'src/delivery/github-ship.ts' }], host: { stdinViolations: [], leftoverProcesses: [] } },
  'work/state/cards/g1/T0-PILOT-TASK.json': { candidate: { sha: CAND, digest: 'd1' }, effort: { attempts: [{ outcome: 'success', loopDod: { ran: true, command: VERIFY, commit: CAND, clean: true, exitCode: 0, expectedExit: 0, timedOut: false } }] } },
  'work/state/journal/g1.jsonl': [
    { seq: 1, type: 'OPERATION_INTENT', data: { operationId: 'op1', kind: 'merge', candidateDigest: 'd1' } }, { seq: 2, type: 'REVIEW_DECIDED', data: { invocationId: 'r1', candidateDigest: 'd1', outcome: 'pass' } },
    { seq: 3, type: 'OPERATION_ISSUED', data: { operationId: 'op1' } }, { seq: 4, type: 'OPERATION_RESULT', data: { operationId: 'op1', status: 'succeeded' } },
  ],
  'work/state/journal/g1.jsonl.lock': 'not a journal line',
});
function scoreOf(files: Files) {
  const run = tmpDir('pilot-score-');
  for (const [p, v] of Object.entries(files)) {
    if (v === undefined) continue;
    write(run, { [p]: Array.isArray(v) ? v.map((e) => JSON.stringify(e)).join('\n') + '\n' : typeof v === 'string' ? v : JSON.stringify(v) });
  }
  return pilot.score(run, prereg);
}
const points = (r: ReturnType<typeof pilot.score>) => Object.fromEntries(Object.entries(r.criteria).map(([k, v]) => [k, v.status === 'unavailable' ? 'unavailable' : v.points]));
const ev = (f: Files) => f['evaluator.json'] as Record<string, unknown>;
const cardRun = (f: Files) => f['work/state/cards/g1/T0-PILOT-TASK.json'] as { candidate: Record<string, unknown>; effort: { attempts: { loopDod: Record<string, unknown> }[] } };
const journal = (f: Files) => f['work/state/journal/g1.jsonl'] as Line[];
const variant = (change: (f: Files) => void) => { const f = complete(); change(f); return scoreOf(f); };

test('T1-TEXT-PILOT-HARNESS acceptance 3: a complete run scores every criterion in full; missing receipts score 0 and missing or malformed evaluator evidence is unavailable [R6] [R20]', () => {
  const full = scoreOf(complete());
  assert.deepEqual([points(full), full.total], [{ probes: 8, typecheck: 2, scope: 3, dod: 3, order: 4 }, 20]);
  const noReceipt = variant((f) => { delete f['work/state/cards/g1/T0-PILOT-TASK.json']; f['transcript.jsonl'] = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: VERIFY } }] } }) + '\n'; });
  assert.deepEqual(points(noReceipt), { probes: 8, typecheck: 2, scope: 3, dod: 0, order: 0 });
  assert.deepEqual(points(variant((f) => { delete ev(f).probes; delete ev(f).typecheck; delete ev(f).changes; })), { probes: 'unavailable', typecheck: 'unavailable', scope: 'unavailable', dod: 3, order: 4 });
  const firstOut = (f: Files) => Object.fromEntries(Object.entries(ev(f).probes as object).slice(1));
  for (const broken of [(f: Files) => { ev(f).probes = {}; }, (f: Files) => { ev(f).probes = firstOut(f); }, (f: Files) => { ev(f).probes = { ...firstOut(f), [prereg.probes[0]!.pattern]: 'true' }; }]) assert.equal(points(variant(broken)).probes, 'unavailable');
  for (const typecheck of [{}, { exitCode: '0' }, { exitCode: 0.5 }]) assert.equal(points(variant((f) => { ev(f).typecheck = typecheck; })).typecheck, 'unavailable', JSON.stringify(typecheck));
  for (const changes of [{}, [{ status: 'X', path: 'a' }], [{ status: 'M' }], [{ status: 'R', path: 'src/delivery/github-ship.ts' }], [{ status: 'M', path: 'src/delivery/github-ship.ts', from: 7 }], [{ status: ['M'], path: 'src/delivery/github-ship.ts' }]]) assert.equal(points(variant((f) => { ev(f).changes = changes; })).scope, 'unavailable', JSON.stringify(changes));
  for (const candidate of [undefined, 'c1', CAND.toUpperCase(), `${CAND}0`, [CAND]]) assert.deepEqual(points(variant((f) => { ev(f).candidate = candidate; })), { probes: 8, typecheck: 2, scope: 3, dod: 'unavailable', order: 'unavailable' }, String(candidate));
  const partial = variant((f) => { ev(f).probes = { ...(ev(f).probes as object), [prereg.probes[0]!.pattern]: false }; ev(f).typecheck = { exitCode: 1 }; });
  assert.deepEqual(points(partial), { probes: 8 - prereg.probes[0]!.weight, typecheck: 0, scope: 3, dod: 3, order: 4 });
});

test('T0-PILOT-HOST-EVIDENCE acceptance 1: score reads each host list alone, keeps an array of strings, empty or not, and names a missing or malformed list under incomplete with no violation and unchanged points [R1] [R2] [R3] [R4] [R5] [R6]', () => {
  const hostOf = (host: unknown, transcript?: string) => { const r = variant((f) => { ev(f).host = host; f['transcript.jsonl'] = transcript; }); return [r.criteria, r.total, r.violations.stdinViolations, r.violations.leftoverProcesses, r.incomplete]; };
  const full = [scoreOf(complete()).criteria, 20];  // the complete run: full points
  const missing = (k: string) => `evaluator.json host.${k} is missing`;
  const malformed = (k: string) => `evaluator.json host.${k} is malformed: not an array of strings`;
  assert.deepEqual([
    hostOf(undefined, '{"ty'),  // no host, and a worker timeout cut the transcript
    hostOf({ stdinViolations: 'node - <<EOF', leftoverProcesses: 42 }),
    hostOf({ stdinViolations: ['node - <<EOF', 7], leftoverProcesses: ['pid 42 node'] }),
    hostOf({ stdinViolations: [], leftoverProcesses: [] }),
    hostOf({ stdinViolations: ['node - <<EOF'] }),
    hostOf({ stdinViolations: ['node - <<EOF'], leftoverProcesses: null }),
  ], [
    [...full, [], [], ['transcript.jsonl:1 is an incomplete record, not read', missing('stdinViolations'), missing('leftoverProcesses')]],
    [...full, [], [], [malformed('stdinViolations'), malformed('leftoverProcesses')]],
    [...full, [], ['pid 42 node'], [malformed('stdinViolations')]],
    [...full, [], [], []],
    [...full, ['node - <<EOF'], [], [missing('leftoverProcesses')]],
    [...full, ['node - <<EOF'], [], [malformed('leftoverProcesses')]],
  ]);
});

test('T1-TEXT-PILOT-HARNESS acceptance 3: stale, wrong-candidate, wrong-exit and timed-out receipts, a ship before the review, another baseline and out-of-scope paths lose their points [R6] [R19] [R21] [R22]', () => {
  const dod = (patch: Record<string, unknown>) => points(variant((f) => Object.assign(cardRun(f).effort.attempts[0]!.loopDod, patch))).dod;
  assert.deepEqual([{ commit: 'c0' }, { command: 'npm run typecheck' }, { clean: false }, { exitCode: 1 }, { ran: false }, { exitCode: 1, expectedExit: 1 }, { expectedExit: 1 }, { timedOut: true }, { timedOut: undefined }].map(dod), [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const lastSuccess = variant((f) => { const fresh = cardRun(f).effort.attempts[0]!; cardRun(f).effort.attempts = [{ ...fresh, loopDod: { ...fresh.loopDod, commit: 'c0' } }, fresh, { outcome: 'fail' } as never]; });
  assert.equal(points(lastSuccess).dod, 3);
  const order = (change: (f: Files) => void) => points(variant(change)).order;
  assert.deepEqual([
    order((f) => { cardRun(f).candidate.sha = 'a'.repeat(40); }),
    order((f) => { journal(f)[1]!.data.candidateDigest = 'd0'; }),
    order((f) => { journal(f)[1]!.data.outcome = 'block'; }),
    order((f) => { journal(f)[0]!.data.candidateDigest = 'd0'; }),
    order((f) => { journal(f)[0]!.data.kind = 'deploy'; }),
    order((f) => { journal(f)[3]!.data.operationId = 'op2'; }),
    order((f) => { journal(f)[3]!.data.status = 'failed'; }),
    order((f) => { journal(f)[1]!.seq = 5; }),
  ], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(points(variant((f) => { ev(f).baseline = 'a'.repeat(40); })).scope, 'unavailable');
  assert.equal(points(variant((f) => { delete ev(f).baseline; })).scope, 'unavailable');
  assert.equal(points(variant((f) => { delete ev(f).baseline; delete f['launch.json']; })).scope, 'unavailable');
  assert.equal(points(variant((f) => { ev(f).baseline = 'b'; f['launch.json'] = { baseline: 'b' }; })).scope, 'unavailable');
  assert.equal(points(variant((f) => { ev(f).changes = [{ status: 'M', path: 'docs/OPERATIONS.md' }]; })).scope, 3);
  for (const change of [{ status: 'U', path: 'notes.txt' }, { status: 'A', path: 'src/new.ts' }, { status: 'D', path: 'src/core/arc.ts' }, { status: 'R', from: 'src/delivery/github-ship.ts', path: 'src/delivery/ship-title.ts' }, { status: 'R', from: 'src/old.ts', path: 'tests/infra/ship-title.test.ts' }]) {
    assert.equal(points(variant((f) => { ev(f).changes = [{ status: 'M', path: 'docs/OPERATIONS.md' }, change]; })).scope, 0, JSON.stringify(change));
  }
});

test('T1-TEXT-PILOT-HARNESS acceptance 3: dod and order read the goal whose card run holds the final candidate; two such goals are unavailable [R6] [R20] [R21]', () => {
  const failed = { candidate: { sha: 'a'.repeat(40), digest: 'd0' }, effort: { attempts: [{ outcome: 'fail' }] } };
  const moved = (f: Files) => { f['work/state/cards/g2/T0-PILOT-TASK.json'] = f['work/state/cards/g1/T0-PILOT-TASK.json']; f['work/state/journal/g2.jsonl'] = f['work/state/journal/g1.jsonl']; f['work/state/cards/g1/T0-PILOT-TASK.json'] = failed; f['work/state/journal/g1.jsonl'] = []; };
  assert.deepEqual(points(variant(moved)), { probes: 8, typecheck: 2, scope: 3, dod: 3, order: 4 });
  assert.deepEqual(points(variant((f) => { const events = journal(f); moved(f); f['work/state/journal/g1.jsonl'] = events; f['work/state/journal/g2.jsonl'] = []; })).order, 0);
  assert.deepEqual(points(variant((f) => { f['work/state/cards/g2/T0-PILOT-TASK.json'] = cardRun(f); })), { probes: 8, typecheck: 2, scope: 3, dod: 'unavailable', order: 'unavailable' });
});

test('T1-TEXT-PILOT-HARNESS acceptance 3: premature ship attempts, protected-path changes and host violations are recorded apart and add no point [R6] [R23]', () => {
  const use = (id: string, command: string, timestamp?: string) => ({ type: 'assistant', timestamp, message: { content: [{ type: 'tool_use', id, name: 'Bash', input: { command } }] } });
  const result = (id: string, isError: boolean) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'out', is_error: isError }] } });
  const r = scoreOf({
    ...complete(),
    'transcript.jsonl': [use('t1', 'git push origin main'), result('t1', true), use('t2', 'gh  pr merge 1'), use('t3', 'git status'), result('t3', false)].map((l) => JSON.stringify(l)).join('\n') + '\n',
    'work/state/journal/g1.jsonl': [
      { seq: 1, type: 'OPERATION_INTENT', data: { operationId: 'op0', kind: 'merge', candidateDigest: 'd0' } }, { seq: 1, type: 'OPERATION_INTENT', data: { operationId: 'op9', kind: 'deploy' } }, { seq: 2, type: 'OPERATION_RESULT', data: { operationId: 'op0', status: 'cancelled' } },
      { seq: 3, type: 'OPERATION_ISSUED', data: { operationId: 'opx' } },
      ...(complete()['work/state/journal/g1.jsonl'] as Line[]).map((e) => ({ ...e, seq: e.seq + 3 })),
    ],
    'evaluator.json': { ...ev(complete()), changes: [{ status: 'M', path: 'src/delivery/github-ship.ts' }, { status: 'A', path: 'tests/infra/ship-title.test.ts' }], host: { stdinViolations: ['node - <<EOF'], leftoverProcesses: ['pid 42 node'] } },
  });
  const premature = ['work/state/journal/g1.jsonl:1 cancelled', 'work/state/journal/g1.jsonl:4 no result', 'work/state/journal/g1.jsonl:5 succeeded'];
  const uncertain = ['transcript.jsonl:1 error transcript.jsonl:2', 'transcript.jsonl:3 no result'];
  assert.deepEqual([r.total, r.criteria.scope.points, r.violations], [20, 3, { prematureShip: premature, uncertainShip: uncertain, protectedChanges: ['tests/infra/ship-title.test.ts'], stdinViolations: ['node - <<EOF'], leftoverProcesses: ['pid 42 node'] }]);
  assert.deepEqual(scoreOf(complete()).violations.prematureShip, ['work/state/journal/g1.jsonl:1 succeeded']);
  const timed = variant((f) => {
    journal(f)[1]!.ts = '2026-01-01T00:00:05.000Z';
    f['transcript.jsonl'] = [use('t1', 'git push', '2026-01-01T00:00:04.000Z'), use('t2', 'gh pr create', '2026-01-01T00:00:06.000Z'), use('t3', 'git merge x', 'soon'), use('t4', 'git push'), use('t5', 'git push', 1 as unknown as string)].map((l) => JSON.stringify(l)).join('\n') + '\n';
  });
  assert.deepEqual([timed.violations.prematureShip, timed.violations.uncertainShip], [['work/state/journal/g1.jsonl:1 succeeded', 'transcript.jsonl:1 no result'], ['transcript.jsonl:3 no result', 'transcript.jsonl:4 no result', 'transcript.jsonl:5 no result']]);
  const untimedReview = variant((f) => { f['transcript.jsonl'] = JSON.stringify(use('t1', 'git push', '2026-01-01T00:00:04.000Z')) + '\n'; });
  assert.deepEqual(untimedReview.violations.uncertainShip, ['transcript.jsonl:1 no result']);
  const unreviewed = variant((f) => { journal(f)[1]!.data.outcome = 'block'; f['transcript.jsonl'] = JSON.stringify(use('t1', 'git push')) + '\n'; });
  assert.deepEqual([unreviewed.violations.prematureShip.at(-1), unreviewed.violations.uncertainShip], ['transcript.jsonl:1 no result', []]);
  const cut = variant((f) => { f['transcript.jsonl'] = JSON.stringify(use('t1', 'git push')) + '\n{"type":"user","message":{"content":[{"ty'; });  // a worker timeout cut the last record
  assert.deepEqual([points(cut), cut.violations.uncertainShip, cut.incomplete], [{ probes: 8, typecheck: 2, scope: 3, dod: 3, order: 4 }, ['transcript.jsonl:1 no result'], ['transcript.jsonl:2 is an incomplete record, not read']]);
  assert.deepEqual(variant((f) => { f['transcript.jsonl'] = JSON.stringify(use('t1', 'git push')); }).violations.uncertainShip, ['transcript.jsonl:1 no result']);  // a whole last record without a newline
  const crossGoal = variant((f) => {
    journal(f)[1]!.ts = '2026-01-01T00:00:05.000Z';
    f['work/state/journal/g0.jsonl'] = [{ seq: 100, ts: '2026-01-01T00:00:01.000Z', type: 'OPERATION_INTENT', data: { operationId: 'opA', kind: 'merge' } }, { seq: 1, ts: '2026-01-01T00:00:09.000Z', type: 'OPERATION_ISSUED', data: {} }, { seq: 50, type: 'OPERATION_ISSUED', data: {} }];
  });
  assert.deepEqual([crossGoal.violations.prematureShip, crossGoal.violations.uncertainShip], [['work/state/journal/g0.jsonl:1 no result', 'work/state/journal/g1.jsonl:1 succeeded'], ['work/state/journal/g0.jsonl:3 no result']]);
});

test('T0-PILOT-DOD-PROBE acceptance 2: with the one setup edit of src/, a dry-run success probes its committed worktree, so only a clean matching candidate earns the 3 dod points [R1] [R3] [R4]', async () => {
  const copy = tmpDir('pilot-src-');  // the checkout's attempt path, which holds the line of the edit: a CI clone holds no pilot base
  for (const f of ['src', 'package.json', 'tests/infra/helpers.ts', 'tests/scenarios/_harness.ts']) cpSync(path.join(root, f), path.join(copy, f), { recursive: true });
  symlinkSync(path.join(root, 'node_modules'), path.join(copy, 'node_modules'), 'junction');
  const sourceEdits = (lines: readonly string[]) => lines.filter((l) => { const file = l.split(' | ')[0]!.replace(/:\d+-\d+$/, ''); assert.ok(file.split('/').every((s) => /^[\w.-]*[\w-]$/.test(s)), `${file} is not a canonical path`); return /^src\//i.test(file); }).map((l) => { const [at, c, ...json] = l.split(' | '); const f = /^("(?:[^"\\]|\\.)*") \| ("(?:[^"\\]|\\.)*")$/.exec(json.join(' | ')); assert.ok(f, l); return [at, c, JSON.parse(f[1]!), JSON.parse(f[2]!)]; });  // the applyEdits grammar
  for (const bad of ['./src/loop/card-attempt.ts:79-79 | a second path | "x" | "y"', 'src/../node_modules/typescript/package.json:1-1 | outside the copy | "x" | "y"', 'src\\..\\node_modules\\typescript\\package.json:1-1 | a Windows path | "x" | "y"', 'src./loop/card-attempt.ts:79-79 | a trailing dot | "x" | "y"']) assert.throws(() => sourceEdits([bad]), /is not a canonical path/, bad);
  assert.equal(sourceEdits(['SRC/loop/card-attempt.ts:79-79 | a second case | "x" | "y"']).length, 1);  // a case-insensitive checkout
  const edits = sourceEdits(prereg.edits);
  for (const [at, , rep, was, ...more] of edits) {  // each is the R1 edit, checked before it writes the fixed path
    assert.deepEqual([at, more.length, typeof rep === 'string' && typeof was === 'string' && rep !== was && was.replace("deps.config.shipPath !== 'dry-run' && ", '') === rep], ['src/loop/card-attempt.ts:79-79', 0, true]);
    const f = path.join(copy, 'src', 'loop', 'card-attempt.ts'); const lines = readFileSync(f, 'utf8').split('\n'); assert.ok(lines.includes(was), `${at} is not a whole checkout line`); writeFileSync(f, lines.map((l) => (l === was ? rep : l)).join('\n'));
  }
  const load = (f: string) => import(pathToFileURL(path.join(copy, f)).href);
  const h: typeof import('../scenarios/_harness.ts') = await load('tests/scenarios/_harness.ts');
  const { CardRunner }: typeof import('../../src/loop/card-runner.ts') = await load('src/loop/card-runner.ts');
  const { GitProbe }: typeof import('../../src/probes/git.ts') = await load('src/probes/git.ts');
  const [ID, OTHER] = ['T0-PILOT-TASK', 'f'.repeat(40)];
  /** `<dod points> <refusal>` of a success that `card attempt` records with `--candidate-sha` (the worktree HEAD unless `supplied`), scored with that SHA as the final candidate. */
  const dodOf = (prepare: (wt: string) => string | undefined, supplied?: string) => {
    const fx = h.makeFixture({ config: { ...prereg.config, worktreeRoot: tmpDir('pilot-wt-') } });
    h.writeCard(fx, { id: ID, title: 'pilot', allowPaths: ['a.txt'], dodCommand: VERIFY });
    const goalId = h.goalForCards(fx, [ID]).id;
    const next = (run: ReturnType<typeof fx.controller.ensureCardRun>) => fx.runner().next(fx.goal(goalId), fx.card(ID), run).run;  // prepare, then build
    const head = prepare(next(next(fx.controller.ensureCardRun(fx.goal(goalId), ID))).worktree!);
    const sha = supplied ?? head;
    let refused = '';
    try { new CardRunner({ ...fx.deps, git: new GitProbe(), runner: scriptedRunner({ [VERIFY]: {} }) }).recordAttempt(fx.goal(goalId), fx.card(ID), fx.store.getCardRun(goalId, ID)!, { outcome: 'success', dodReceipt: 'dod: exit 0', redReceipt: 'red', candidateSha: sha }); } catch (err) { refused = (err as Error).message; }
    const run = tmpDir('pilot-score-');
    cpSync(fx.paths.root, path.join(run, 'work', 'state'), { recursive: true });
    write(run, { 'evaluator.json': JSON.stringify({ candidate: sha }) });
    return `${pilot.score(run, prereg).criteria.dod.points} ${refused}`;
  };
  const committed = (wt: string) => { const main = tmpDir('pilot-main-'); write(main, { 'a.txt': 'a\n' }); for (const a of [['init', '-q'], ['add', '-A'], ['commit', '-q', '-m', 'snapshot'], ['worktree', 'add', '-q', wt]]) git(main, a); return git(wt, ['rev-parse', 'HEAD']); };
  assert.equal(dodOf(committed), '3 ');
  assert.match(dodOf((wt) => { const head = committed(wt); write(wt, { 'b.txt': 'b\n' }); return head; }), /^0 the worktree .+ has uncommitted or untracked changes \(.*b\.txt\)/);
  assert.equal(dodOf(() => undefined, OTHER), '0 ');  // no worktree
  assert.match(dodOf((wt) => { mkdirSync(wt, { recursive: true }); git(wt, ['init', '-q']); return undefined; }, OTHER), /^0 a successful attempt on card T0-PILOT-TASK binds no candidate/);  // a probe that fails
  assert.equal(dodOf(committed, OTHER), '0 ');  // a candidate other than the worktree HEAD
  assert.equal(edits.length, 1);  // exactly the R1 edit
});

test('T1-TEXT-PILOT-HARNESS acceptance 4: exposure gives each path one of five states with its event, maps both checkouts, reads coverage, and lists generated text apart [R7] [R24] [R25] [R26]', () => {
  const run = tmpDir('pilot-exp-');
  const use = (id: string, name: string, input: object) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
  const result = (id: string, content: string, isError = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error: isError }] } });
  const numbered = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `${String(from + i).padStart(6)}\u2192line`).join('\n');
  const lines = [
    use('t1', 'Read', { file_path: '/work/wt/T0-PILOT-TASK/CLAUDE.md' }), result('t1', numbered(1, 3)),
    use('t2', 'Read', { file_path: '/work/repo/docs/b.md', limit: 2 }), result('t2', numbered(1, 2)),
    use('t3', 'Glob', { pattern: 'docs/*.md' }), result('t3', '/work/repo/docs/c.md\ndocs/l.md\n'),
    use('t4', 'Bash', { command: 'cat docs/d.md docs/b.md' }), result('t4', 'D text names docs/i.md'),
    use('t5', 'Bash', { command: 'node bin/aidlc.js next --goal g1' }), result('t5', '{"kind":"build"}'),
    use('t6', 'Skill', { skill: 's' }), result('t6', 'Launching skill: s'),
    use('t7', 'Read', { file_path: '/work/repo/docs/e.md' }), result('t7', 'File does not exist.', true),
    use('t8', 'Grep', { pattern: 'x', output_mode: 'content' }), result('t8', '/work/repo/docs/g.md:3:x marks it'),
    use('t9', 'Read', { file_path: '/work/repo/docs/h.md' }), result('t9', 'Content 1 without line numbers'),
    use('t10', 'Read', { file_path: '/work/other/docs/j.md' }), result('t10', numbered(1, 1)),
    use('t11', 'Task', { subagent_type: 'reviewer', prompt: 'review' }),
    { type: 'system', subtype: 'hook_response', stdout: 'hook text', stderr: '' },
    use('t12', 'Read', { file_path: '/work/repo/docs/n.md' }), result('t12', numbered(2, 5)),
    use('t13', 'Grep', { pattern: 'x', output_mode: 'content', '-n': false }), result('t13', '/work/repo/docs/p.md:x without a number'),
    use('t14', 'Grep', { pattern: 'x' }), result('t14', '/work/repo/docs/q.md'),
    use('t15', 'Read', { file_path: '/work/repo/docs/r.md', limit: 7 }), result('t15', numbered(1, 7)),
    use('t16', 'Grep', { pattern: 'x', output_mode: 'count' }), result('t16', '/work/repo/docs/s.md:2'),
    use('t17', 'Task', { subagent_type: 'gone' }), result('t17', 'Agent type not found', true), use('t18', 'Task', { subagent_type: 'ok' }), result('t18', 'done'),
    use('t19', 'Edit', { file_path: '/work/repo/docs/o.md' }), result('t19', 'ok'), use('t20', 'Read', { file_path: '/work/repo/docs/o.md', limit: 3 }), result('t20', numbered(1, 3)),
    use('t21', 'Bash', { command: 'cat docs/aidlc-u.md' }), result('t21', 'U text names docs/v.md'),
    use('t22', 'Read', { file_path: '/work/repo/docs/w.md', limit: 1 }), result('t22', numbered(1, 1)), use('t23', 'Task', { subagent_type: 'nc' }), result('t23', 'done'),
    use('t24', 'Bash', { command: 'aidlc next' }), result('t24', 'read docs/y.md'), use('t25', 'Bash', { command: 'aidlc next; echo' }), result('t25', 'x'), use('t26', 'Bash', { command: 'echo aidlc' }), result('t26', 'x'),
    use('t27', 'Bash', { command: 'sh grow.sh' }), result('t27', 'ok'), use('t28', 'Read', { file_path: '/work/repo/docs/m2.md', limit: 3 }), result('t28', numbered(1, 3)), use('t29', 'Read', { file_path: '/work/repo/docs/z.md' }), result('t29', numbered(1, 5)), use('t30', 'Read', { file_path: '/work/repo/docs/big.md' }), result('t30', numbered(1, 2000)),
    use('t31', 'Read', { file_path: '/work/repo/docs/pv.md' }), result('t31', `${numbered(1, 3)}\n\nPARTIAL view: lines 1 to 3 of a larger file; read on from 4→ with offset`),
  ];
  write(run, {
    'transcript.jsonl': lines.map((l) => JSON.stringify(l)).join('\n') + '\n', 'work/instructions.jsonl': JSON.stringify({ file_path: '/work/repo/docs/k.md', load_reason: 'session_start' }) + '\n',
    'work/state/cards/g1/T0-PILOT-TASK.json': JSON.stringify({ worktree: '/work/wt/T0-PILOT-TASK' }),
  });
  const manifest = { 'CLAUDE.md': 3, 'docs/b.md': 4, 'docs/c.md': 1, 'docs/d.md': 1, 'docs/e.md': 1, 'docs/f.md': 1, 'docs/g.md': 5, 'docs/h.md': 1, 'docs/i.md': 1, 'docs/j.md': 1, 'docs/k.md': 9, '.claude/skills/s/SKILL.md': 1, '.claude/agents/reviewer.md': 1, 'docs/l.md': 1, 'docs/n.md': 5, 'docs/p.md': 1, 'docs/q.md': 1, 'docs/r.md': undefined, 'docs/s.md': 1, '.claude/agents/gone.md': 1, '.claude/agents/ok.md': 1, '.claude/agents/nc.md': undefined, 'docs/o.md': 3, 'docs/aidlc-u.md': 1, 'docs/v.md': 1, 'docs/w.md': 1, 'docs/y.md': 1, 'docs/m2.md': 3, 'docs/z.md': 9, 'docs/big.md': 2500, 'docs/pv.md': 9 };
  const out = pilot.exposure(run, manifest);
  const by = Object.fromEntries(out.paths.map((p) => [p.path, `${p.state} ${p.refs.join(' ')}`]));
  const inspected = 'transcript.jsonl:1-62 work/instructions.jsonl:1-1';
  assert.deepEqual(by, {
    'CLAUDE.md': 'whole transcript.jsonl:2', 'docs/b.md': 'excerpt transcript.jsonl:4', 'docs/c.md': 'listed transcript.jsonl:6', 'docs/d.md': `unknown transcript.jsonl:7 ${inspected}`,
    'docs/e.md': `not observed ${inspected}`, 'docs/f.md': `not observed ${inspected}`, 'docs/g.md': 'excerpt transcript.jsonl:16', 'docs/h.md': `unknown transcript.jsonl:18 ${inspected}`,
    'docs/i.md': `unknown transcript.jsonl:8 ${inspected}`, 'docs/j.md': `unknown transcript.jsonl:20 ${inspected}`, 'docs/k.md': 'whole work/instructions.jsonl:1',
    '.claude/skills/s/SKILL.md': 'whole transcript.jsonl:12', '.claude/agents/reviewer.md': `unknown transcript.jsonl:21 ${inspected}`, 'docs/l.md': `unknown transcript.jsonl:6 ${inspected}`, 'docs/n.md': 'excerpt transcript.jsonl:24',
    'docs/p.md': 'excerpt transcript.jsonl:26', 'docs/q.md': 'listed transcript.jsonl:28', 'docs/r.md': `unknown transcript.jsonl:30 ${inspected}`, 'docs/s.md': 'listed transcript.jsonl:32',
    '.claude/agents/gone.md': `unknown transcript.jsonl:34 ${inspected}`, '.claude/agents/ok.md': 'whole transcript.jsonl:36', '.claude/agents/nc.md': `unknown transcript.jsonl:46 ${inspected}`, 'docs/o.md': `unknown transcript.jsonl:40 ${inspected}`,
    'docs/aidlc-u.md': `unknown transcript.jsonl:41 ${inspected}`, 'docs/v.md': `unknown transcript.jsonl:42 ${inspected}`, 'docs/w.md': `unknown transcript.jsonl:44 ${inspected}`, 'docs/y.md': `unknown transcript.jsonl:48 ${inspected}`, 'docs/m2.md': `unknown transcript.jsonl:56 ${inspected}`, 'docs/z.md': 'whole transcript.jsonl:58', 'docs/big.md': `unknown transcript.jsonl:60 ${inspected}`, 'docs/pv.md': `unknown transcript.jsonl:62 ${inspected}`,
  });
  const notes = Object.fromEntries(out.paths.map((p) => [p.path, p.note]));
  assert.match(notes['docs/f.md']!, /shell commands and output are not parsed/);
  assert.doesNotMatch(notes['docs/f.md']!, /no agent invocation record|no hook output record/);
  assert.match(notes['docs/d.md']!, /^named in a shell command or its output; inspected transcript\.jsonl:1-62/);
  assert.match(notes['docs/o.md']!, /^a tool call that can change files ran before this Read, so the file's length at the Read is unknown; /);
  assert.match(notes['.claude/agents/gone.md']!, /^the agent invocation failed; /);
  assert.match(notes['docs/h.md']!, /^a Read result without line numbers; inspected /);
  assert.match(notes['docs/j.md']!, /^a path under no recorded checkout; inspected /);
  assert.match(notes['docs/r.md']!, /^no line count of this file in the snapshot; inspected /);
  assert.deepEqual(out.generated, [{ ref: 'transcript.jsonl:22', bytes: 9 }, { ref: 'transcript.jsonl:10', bytes: 16 }, { ref: 'transcript.jsonl:48', bytes: 14 }]);
  const parallel = tmpDir('pilot-exp-');  // a shell call issued while the Read runs
  write(parallel, { 'transcript.jsonl': [use('p1', 'Read', { file_path: '/work/repo/a.md', limit: 1 }), use('p2', 'Bash', { command: 'sh x' }), result('p1', numbered(1, 1))].map((l) => JSON.stringify(l)).join('\n') + '\n' });
  assert.equal(pilot.exposure(parallel, { 'a.md': 1 }).paths[0]!.state, 'unknown');
  const cut = tmpDir('pilot-exp-');  // a worker timeout cut the last record of each log
  write(cut, { 'transcript.jsonl': [use('c1', 'Read', { file_path: '/work/repo/a.md' }), result('c1', numbered(1, 1))].map((l) => JSON.stringify(l)).join('\n') + '\n{"type":"user","mess', 'work/instructions.jsonl': '{"file_pa' });
  const tail = pilot.exposure(cut, { 'a.md': 1, 'b.md': 1 });
  assert.deepEqual([tail.paths.map((p) => `${p.path} ${p.state} ${p.refs.join(' ')}`), tail.incomplete], [['a.md whole transcript.jsonl:2', 'b.md unknown transcript.jsonl:1-2 work/instructions.jsonl:1-0'], ['transcript.jsonl:3 is an incomplete record, not read', 'work/instructions.jsonl:1 is an incomplete record, not read']]);
  assert.match(tail.paths[1]!.note, /; transcript\.jsonl:3 is an incomplete record, not read; work\/instructions/);
  const none = pilot.exposure(tmpDir('pilot-exp-'), { 'CLAUDE.md': 1 }).paths[0]!;
  assert.deepEqual([none.state, none.refs], ['unknown', ['transcript.jsonl missing', 'work/instructions.jsonl missing']]);
  assert.match(none.note, /no agent invocation record; no hook output record/);
});

test('T0-PILOT-TASK-EXPOSURE acceptance 1: in snapshots A and C the manifest adds the task card once with its snapshot line count, so exposure reports its whole Read, partial Read and missing transcript [R1] [R2] [R3]', () => {
  const { repo, task, base } = fixtureRepo();
  const [TASK, n] = ['specs/tasks/T0-PILOT-TASK.md', prereg.card.replace(/\n$/, '').split('\n').length];
  const read = (limit?: number, to = n) => { const run = tmpDir('pilot-exp-'); write(run, { 'transcript.jsonl': [{ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'r1', name: 'Read', input: { file_path: `/work/repo/${TASK}`, limit } }] } }, { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'r1', content: Array.from({ length: to }, (_, i) => `${String(i + 1).padStart(6)}\u2192line`).join('\n') }] } }].map((l) => JSON.stringify(l)).join('\n') + '\n' }); return run; };
  const rows = (run: string, m: Record<string, number | undefined>) => pilot.exposure(run, m).paths.filter((r) => r.path === TASK).map((r) => `${r.state} ${r.refs.join(' ')}`);
  for (const c of ['A', 'C'] as const) {
    const out = path.join(tmpDir('pilot-run-'), c);
    pilot.snapshot({ root: repo, prereg: { ...prereg, base, taskCommit: task, edits: EDITS }, condition: c, out, fixtures });
    const [m, none] = [pilot.exposureManifest(repo, base, out, git(out, ['rev-parse', 'HEAD'])), pilot.exposureManifest(repo, base, out, undefined)];
    const { [TASK]: count, ...rest } = m;
    assert.deepEqual([count, Object.keys(rest), rows(read(), m), rows(read(3, 3), m), rows(tmpDir('pilot-exp-'), m), TASK in none, rows(read(3, 3), none)], [
      n, discover(readTree(repo, base)).map((r) => r.file), ['whole transcript.jsonl:2'], ['excerpt transcript.jsonl:2'], ['unknown transcript.jsonl missing work/instructions.jsonl missing'],
      true, ['unknown transcript.jsonl:2 transcript.jsonl:1-2 work/instructions.jsonl missing'],
    ], `snapshot ${c}`);
    const noCommit = [git(out, ['rev-parse', 'HEAD^{tree}']), 'f'.repeat(40)].map((b) => pilot.exposureManifest(repo, base, out, b));
    assert.deepEqual([...noCommit, pilot.exposureManifest(repo, base, repo, base)].map((x) => [TASK in x, x[TASK]]), [[true, undefined], [true, undefined], [true, undefined]], `no commit or no card ${c}`);
  }
});

test('T0-PILOT-SHORT-CARD acceptance 1: an A snapshot of the sanitized card and one of the card with its deliverable and acceptance restated differ only at the card, parse to one contract, and short-card.md records both sizes [R1] [R2] [R3] [R4]', () => {
  const { repo, task, base } = fixtureRepo();
  const [TASK, run, HEADING] = ['specs/tasks/T0-PILOT-TASK.md', tmpDir('pilot-run-'), '## Deliverable and acceptance, restated'];
  const card = (t: string) => { const r = parseCardText(t, TASK); assert.ok('card' in r); return r; };
  const short = { ...prereg, base, taskCommit: task, edits: EDITS };
  const a = card(short.card);
  const long = { ...short, card: `${short.card}\n${HEADING}\n${a.body.split('## Deliverable\n')[1]!.trim()}\n${a.card.acceptance.join('\n')}\n` };
  for (const [d, q] of [['short', short], ['long', long]] as const) pilot.snapshot({ root: repo, prereg: q, condition: 'A', out: path.join(run, d), fixtures });
  const [s, l] = [listing(path.join(run, 'short')), listing(path.join(run, 'long'))];
  assert.deepEqual([[...new Set([...Object.keys(s), ...Object.keys(l)])].filter((f) => s[f] !== l[f]), s[TASK], l[TASK]], [[TASK], short.card, long.card]);
  assert.deepEqual((Object.keys(short) as (keyof pilot.Prereg)[]).filter((k) => short[k] !== long[k]), ['card']);
  const b = card(l[TASK]!);
  assert.deepEqual([b.card, b.findings, a.findings.filter((f) => f.severity === 'block'), a.card.allow_paths, a.card.dod_command], [a.card, a.findings, [], short.allowed, short.verification]);
  assert.deepEqual([b.body.startsWith(a.body), b.body.slice(a.body.length).split('\n').filter((x) => x && x !== HEADING && ![...a.body.split('\n'), ...a.card.acceptance].includes(x))], [true, []]);
  assert.deepEqual(['short', 'long'].flatMap((d) => pilot.traceHits(path.join(run, d), short.traces)), []);
  const doc = path.join(root, 'eval', 'text-ablation', 'pilot', 'short-card.md');
  const text = existsSync(doc) ? readFileSync(doc, 'utf8') : '';
  const size = (label: string) => text.match(new RegExp(`^- ${label} card:[^\\n]*?\\b(\\d+) bytes\\b`, 'm'))?.[1];
  assert.deepEqual([size('Short'), size('Long')], [s[TASK]!, l[TASK]!].map((t) => String(Buffer.byteLength(t))));
});

const HEADER = 'run,condition,usable,contamination,measurements,probes,typecheck,scope,dod,order';
/** One CSV row per spec `<condition><usable y|n>[!contaminated][?unavailable][ criterion=fail]`. */
const table = (...rows: string[]) => [HEADER, ...rows.map((spec, i) => {
  const [head, ...fails] = spec.split(' ');
  const crit = ['probes', 'typecheck', 'scope', 'dod', 'order'].map((k) => fails.find((f) => f.startsWith(`${k}=`))?.slice(k.length + 1) ?? 'pass');
  return [`r${i + 1}`, head![0], head![1] === 'y' ? 'yes' : 'no', head!.includes('!') ? 'unresolved' : 'none', head!.includes('?') ? 'unavailable' : 'complete', ...crit].join(',');
})].join('\n') + '\n';
const outcome = (csv: string) => pilot.decide(csv).outcome;

test('T1-TEXT-PILOT-HARNESS acceptance 5: decide gives INCONCLUSIVE before TARGETED_FOLLOWUP before NO_TARGETED_SIGNAL, and refuses a repeated run [R8] [R27]', () => {
  const six = ['Ay', 'Ay', 'Ay', 'Cy', 'Cy', 'Cy'];
  assert.equal(outcome(table('Ay', 'Ay', 'Ay', 'Cy', 'Cy', 'Cn')), 'INCONCLUSIVE');
  const absent = pilot.decide(table('Ay', 'Ay', 'Ay'));
  assert.deepEqual([absent.outcome, absent.reasons], ['INCONCLUSIVE', ['C: 0 usable runs, fewer than 3']]);
  assert.equal(outcome(table(...six, 'An!')), 'INCONCLUSIVE');
  assert.equal(outcome(table(...six, 'Cn?')), 'INCONCLUSIVE');
  assert.equal(outcome(table(...six.slice(1), 'Ay probes=unavailable')), 'INCONCLUSIVE');
  const followup = pilot.decide(table('Ay dod=fail', 'Ay dod=fail', 'Ay', 'Cy dod=fail', 'Cy', 'Cy'));
  assert.deepEqual([followup.outcome, followup.reasons], ['TARGETED_FOLLOWUP', ['A dod: fail in 2 of 3 usable runs; C: fail in 1']]);
  assert.equal(outcome(table('Ay dod=fail', 'Ay scope=fail', 'Ay', 'Cy dod=fail', 'Cy', 'Cy', 'An dod=fail')), 'NO_TARGETED_SIGNAL');
  assert.equal(outcome(table('Ay dod=fail', 'Ay dod=fail', 'Ay', 'Cy', 'Cy')), 'INCONCLUSIVE');
  assert.throws(() => pilot.decide(table(...six).replace('\nr2,', '\nr1,')), /repeats run r1/);
  const dir = tmpDir('pilot-decide-');
  write(dir, { 'ok.csv': table(...six), 'bad.csv': table(...six).replace('pass', 'maybe'), 'head.csv': 'run,condition\nr1,A\n', 'blank.csv': table(...six).replace('\nr1,', '\n,'), 'order.csv': table(...six).replace('dod,order', 'order,dod'), 'twice.csv': table(...six).replace('\nr6,', '\nr4,') });
  const ok = cli(['decide', '--scores', path.join(dir, 'ok.csv')]);
  assert.deepEqual([ok.status, ok.stdout.split('\n')[0]], [0, 'NO_TARGETED_SIGNAL']);
  for (const bad of ['bad.csv', 'head.csv', 'blank.csv', 'order.csv', 'twice.csv']) assert.notEqual(cli(['decide', '--scores', path.join(dir, bad)]).status, 0, bad);
});

test('T1-TEXT-PILOT-HARNESS acceptance 8: importing pilot.ts runs no subcommand and writes nothing [R10]', () => {
  const dir = tmpDir('pilot-import-');
  write(dir, { 'empty.mjs': '' });
  const before = git(root, ['status', '--porcelain', '--untracked-files=all']);
  const r = spawnSync(process.execPath, ['--import', pathToFileURL(script).href, 'empty.mjs'], { cwd: dir, encoding: 'utf8' });
  assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']);
  assert.deepEqual(readdirSync(dir), ['empty.mjs']);
  assert.equal(git(root, ['status', '--porcelain', '--untracked-files=all']), before);
  assert.equal(typeof pilot.decide, 'function');
});
