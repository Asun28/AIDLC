import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, linkSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initProject } from '../../src/scaffold/init.ts';
import { loadProjectConfig } from '../../src/config.ts';
import { GitProbe } from '../../src/probes/git.ts';
import { hookWiringReport } from '../../src/probes/hook-wiring.ts';
import { tmpDir } from './helpers.ts';
import { changelogSince010 } from './changelog.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GIT_OK = spawnSync('git', ['--version'], { encoding: 'utf8', windowsHide: true }).status === 0;
/** The header init writes before the entries it appends. */
const HEADER = '# aidlc runtime state (never committed)';

describe('aidlc init (scaffold)', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });

  test('lays the playbook layout over an empty directory and is idempotent', () => {
    const target = tmpDir('aidlc-init-');
    dirs.push(target);
    const first = initProject({ target, shipPath: 'dry-run' });
    for (const rel of ['.claude/settings.json', '.claude/skills/aidlc-loop/SKILL.md', '.claude/skills/aidlc-loop/card-loop.md', '.claude/agents/verifier.md', '.claude/skills/tdd/SKILL.md', '.claude/skills/diagnose/SKILL.md', '.claude/skills/grilling/SKILL.md', '.claude/skills/merge-conflicts/SKILL.md', '.claude/skills/smallest-change/SKILL.md', '.claude/skills/ui-verify/SKILL.md', '.claude/skills/web-guidance/SKILL.md', '.claude/skills/web-devtools/SKILL.md', 'docs/LESSONS.md', 'docs/THIRD-PARTY-NOTICES.md', '.github/workflows/security-scanners.yml', 'REVIEW.md', 'bands.yaml', 'intent/_TEMPLATE.md', 'specs/README.md', 'plans/_TEMPLATE.md', 'specs/tasks/_TEMPLATE.md', 'evals/example-regression.json', '.github/workflows/agent-evals.yml', 'aidlc.config.json', 'aidlc.ops.example.json', 'docs/DELIVERY-OPS.md', 'CLAUDE.md', '.gitignore']) {
      assert.ok(existsSync(path.join(target, rel)), `${rel} not created`);
    }
    assert.ok(first.created.length >= 25);
    const cfg = loadProjectConfig(target);
    assert.equal(cfg.found, true);
    assert.equal(cfg.config.shipPath, 'dry-run');
    assert.equal(cfg.config.cardsDir, 'specs/tasks');
    assert.match(readFileSync(path.join(target, '.gitignore'), 'utf8'), /\.aidlc\//);
    assert.match(readFileSync(path.join(target, 'CLAUDE.md'), 'utf8'), /## AI-native SDLC \(aidlc\)/);
    const gitignore = readFileSync(path.join(target, '.gitignore'), 'utf8');
    assert.equal(gitignore, `${HEADER}
.aidlc/
_local/
.review/
`, 'T0-INIT-REVIEW-IGNORE acceptance 1: the three entries once each, in this order');
    const second = initProject({ target, shipPath: 'dry-run' });
    assert.equal(readFileSync(path.join(target, '.gitignore'), 'utf8'), gitignore, 'a second init leaves .gitignore byte-identical');
    assert.equal(second.created.length, 0, 'second init must not create files');
    assert.ok(second.skipped.length >= 25);
    assert.ok(!second.merged.includes('.gitignore'), '.gitignore entries are not duplicated');
    assert.ok(second.skipped.includes('CLAUDE.md (section present)'));
  });

  const SHARED = '.claude/settings.json';
  const LOCAL = '.claude/settings.local.json';
  /** A target that holds one file, and the names and bytes of everything in it. */
  const targetWith = (rel: string, content: string | Buffer) => {
    const target = tmpDir('aidlc-init-');
    dirs.push(target);
    mkdirSync(path.join(target, '.claude'));
    writeFileSync(path.join(target, rel), content);
    return { target, bytes: () => readFileSync(path.join(target, rel)), names: () => readdirSync(target, { recursive: true }).sort() };
  };
  const [JSON_STEP, NUL, ANSI, UTF8] = ['save it as JSON with no comment and no byte order mark', 'holds a NUL byte, as UTF-16 text does', 'is not UTF-8 text', 'save it as UTF-8 text with no NUL byte'];
  const HOOKS = (event: string) => `needs at hooks["${event}"] a list of entries, each with a hooks list of objects whose command is text`;
  for (const [name, rel, content, reason, step = 'correct it'] of [
    ['UTF-16 text', 'CLAUDE.md', Buffer.from('\uFEFF# Größe\n', 'utf16le'), NUL, UTF8],
    ['UTF-16 text that is valid UTF-8', 'CLAUDE.md', Buffer.from('# A\n', 'utf16le'), NUL, UTF8],
    ['Windows-1252 text', 'CLAUDE.md', Buffer.from('# Größe\n', 'latin1'), ANSI, UTF8],
    ['Windows-1252 text', '.gitignore', Buffer.from('größe/\n## AI-native SDLC (aidlc)\n', 'latin1'), ANSI, UTF8],
    ['Windows-1252 text', SHARED, Buffer.from('{"env":{"A":"ö"}}', 'latin1'), ANSI, UTF8],
    ['a comment', SHARED, '{\n  // team\n}\n', 'is not JSON at position 4 (line 2 column 3)', JSON_STEP],
    ['a byte order mark', LOCAL, '\uFEFF{"SECRET":1}', 'is not JSON', JSON_STEP],
    ['a list', SHARED, '[]', 'is not a JSON object'],
    ['a permissions list', SHARED, '{"permissions":[]}', 'has a permissions value that is not an object'],
    ['a deny text', SHARED, '{"permissions":{"deny":"Read(./x)"}}', 'has a permissions.deny that is not a list'],
    ['a hooks list', SHARED, '{"hooks":[]}', 'has a hooks value that is not an object'],
    ['an event that is no list', LOCAL, '{"hooks":{"\\u001b\\u009b2J":{}}}', HOOKS('\\u001b\\u009b2J')],
    ['a null entry', SHARED, '{"hooks":{"Stop":[null]}}', HOOKS('Stop')],
    ['an entry without hooks', SHARED, '{"hooks":{"PreToolUse":[{"matcher":"Bash"}]}}', HOOKS('PreToolUse')],
    ['a null hook', SHARED, '{"hooks":{"PreToolUse":[{"hooks":[null]}]}}', HOOKS('PreToolUse')],
    ['a command list', SHARED, '{"hooks":{"PreToolUse":[{"hooks":[{"command":["aidlc hook production-gate"]}]}]}}', HOOKS('PreToolUse')],
    ['a command object', SHARED, '{"hooks":{"Stop":[{"hooks":[{"command":{"toString":0}}]}]}}', HOOKS('Stop')],
  ] as Array<[string, string, string | Buffer, string, string?]>) {
    test(`T0-INIT-MERGE-INPUTS acceptance 1: init refuses ${rel} with ${name} and writes nothing`, () => {
      const { target, bytes, names } = targetWith(rel, content);
      const before = names();
      for (const options of [{}, { force: true }, { dryRun: true }]) {
        assert.throws(() => initProject({ target, ...options }), { message: `${rel} ${reason}. init wrote nothing: ${step}, then run aidlc init again` });
        assert.deepEqual([names(), bytes()], [before, Buffer.from(content)]);
      }
    });
  }

  test('T0-INIT-MERGE-INPUTS acceptance 1: init writes nothing when .gitignore is a link to itself or to a missing file', () => {
    for (const [to, code] of [['.gitignore', 'ELOOP'], ['missing/ignore', 'ENOENT']] as const) {
      const { target, names } = targetWith('keep.txt', '');
      symlinkSync(path.join(target, to), path.join(target, '.gitignore'), 'junction');
      assert.throws(() => initProject({ target }), { code });
      assert.deepEqual(names(), ['.claude', '.gitignore', 'keep.txt']);
    }
  });

  test('T0-INIT-MERGE-INPUTS acceptance 1: init refuses two of the four files that are one file and writes nothing', () => {
    const four = ['CLAUDE.md', '.gitignore', SHARED, LOCAL];
    for (const [i, rel] of four.entries()) for (const other of four.slice(0, i)) for (const options of [{}, { force: true }, { dryRun: true }, { hooks: false }]) {
      const { target, bytes, names } = targetWith(other, '{}');
      linkSync(path.join(target, other), path.join(target, rel));
      const before = names();
      assert.throws(() => initProject({ target, ...options }), { message: `${rel} is one file with ${other} through a link. init wrote nothing: give each its own file, then run aidlc init again` });
      assert.deepEqual([names(), bytes().toString()], [before, '{}']);
    }
  });

  test('T0-INIT-MERGE-INPUTS acceptance 2: init keeps the text it adds to, and reads no hook and no local file with --no-hooks', () => {
    const section = Buffer.from('# Größe\n## AI-native SDLC (aidlc)\n', 'latin1');
    for (const [rel, content, start] of [['CLAUDE.md', section, section], ['CLAUDE.md', '\uFEFF', '\uFEFF\n\n## AI'], ['CLAUDE.md', 'a \r\n\r\n', 'a \n\n## AI'], ['.gitignore', 'a\\ \r\n\n', 'a\\ \n# aidlc'], [SHARED, '{"permissions":{"deny":null},"hooks":null}', '{'], [LOCAL, '{"permissions":[],"hooks":{"Stop":[{"hooks":[{"type":"prompt"}]}]}}', '{']] as Array<[string, string | Buffer, string | Buffer]>) {
      const { target, bytes } = targetWith(rel, content);
      initProject({ target });
      assert.deepEqual(bytes().subarray(0, Buffer.byteLength(start)), Buffer.from(start));
    }
    const { target, bytes } = targetWith(SHARED, '{"permissions":null,"hooks":{"Stop":[{}]}}');
    writeFileSync(path.join(target, LOCAL), '{ not json');
    initProject({ target, hooks: false });
    assert.deepEqual(JSON.parse(bytes().toString()).hooks, { Stop: [{}] });
    rmSync(path.join(target, LOCAL));
    symlinkSync(path.join(target, LOCAL), path.join(target, LOCAL), 'junction');
    assert.doesNotThrow(() => initProject({ target, hooks: false }));
  });

  test('T0-INIT-LINE-END-SCAN acceptance 1: init drops the line ends that close a CLAUDE.md or a .gitignore, and reads each of them and one more character once', (t) => {
    const read = t.mock.method(String.prototype, 'charAt');
    const inner = `a${'\r\n'.repeat(50)}\n\r b`;
    for (const [rel, added] of [['CLAUDE.md', '\n\n## AI-native SDLC (aidlc)\n'], ['.gitignore', `\n${HEADER}\n`]] as const) {
      for (const [kept, closing] of [[inner, ''], [inner, '\n'], [inner, '\r\n\n\r'], [`${inner} \t`, '\r\n'], [`${inner}\u2028`, '\n'], ['', '\r\n\n']] as const) {
        const { target, bytes } = targetWith(rel, kept + closing);
        read.mock.resetCalls();
        initProject({ target });
        const steps = read.mock.calls.filter((call) => String(call.this) === kept + closing).length;
        assert.deepEqual([bytes().toString().slice(0, (kept + added).length), steps], [kept + added, closing.length + (kept ? 1 : 0)], `${rel} ${JSON.stringify(closing)}`);
      }
    }
  });

  test('merges an existing settings.json (hooks + deny) and appends to an existing CLAUDE.md', () => {
    const target = tmpDir('aidlc-init-');
    dirs.push(target);
    mkdirSync(path.join(target, '.claude'), { recursive: true });
    writeFileSync(path.join(target, '.claude', 'settings.json'), JSON.stringify({ permissions: { deny: ['Read(./secret.txt)'], allow: ['Bash(git *)'] }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'my-existing-gate' }, { type: 'command', command: 'npx --no-install aidlc hook production-gate' }] }] } }));
    writeFileSync(path.join(target, 'CLAUDE.md'), '# my project\n\n## Commands\n- make test\n');
    const report = initProject({ target, cardsDir: 'cards' });
    assert.ok(report.merged.includes('.claude/settings.json'));
    assert.ok(report.merged.includes('CLAUDE.md'));
    const settings = JSON.parse(readFileSync(path.join(target, '.claude', 'settings.json'), 'utf8')) as { permissions: { deny: string[]; allow: string[] }; hooks: Record<string, Array<{ matcher?: string; hooks: Array<{ command: string }> }>> };
    assert.ok(settings.permissions.deny.includes('Read(./secret.txt)'));
    assert.ok(settings.permissions.deny.some((d) => d.includes('.env')));
    assert.deepEqual(settings.permissions.allow, ['Bash(git *)']);
    const pre = settings.hooks['PreToolUse']!;
    const all = pre.flatMap((h) => h.hooks.map((x) => x.command));
    assert.ok(all.includes('my-existing-gate'), 'foreign hook must survive the merge');
    assert.equal(all.filter((c) => /aidlc hook auto$/.test(c)).length, 1, `dispatcher wired once: ${all.join(', ')}`);
    assert.ok(!all.some((c) => /aidlc hook production-gate$/.test(c)), 'legacy per-guard hook must be replaced by the dispatcher');
    const claude = readFileSync(path.join(target, 'CLAUDE.md'), 'utf8');
    assert.match(claude, /^# my project/);
    assert.match(claude, /## AI-native SDLC \(aidlc\)/);
    assert.ok(existsSync(path.join(target, 'cards', '_TEMPLATE.md')));
    assert.equal(loadProjectConfig(target).config.cardsDir, 'cards');
  });

  test('dry run reports without writing', () => {
    const target = tmpDir('aidlc-init-');
    dirs.push(target);
    const report = initProject({ target, dryRun: true });
    assert.ok(report.created.length > 0);
    assert.ok(!existsSync(path.join(target, 'REVIEW.md')));
  });
});

describe('T0-INIT-REVIEW-IGNORE: init ignores .review/', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });

  /** Writes `before` as the target's .gitignore, runs init twice, returns the file after each run and the merged lists. */
  function upgrade(before: string): { first: string; second: string; merged1: string[]; merged2: string[] } {
    const target = tmpDir('aidlc-init-gi-');
    dirs.push(target);
    const gi = path.join(target, '.gitignore');
    writeFileSync(gi, before);
    const r1 = initProject({ target, shipPath: 'dry-run' });
    const first = readFileSync(gi, 'utf8');
    const r2 = initProject({ target, shipPath: 'dry-run' });
    return { first, second: readFileSync(gi, 'utf8'), merged1: r1.merged, merged2: r2.merged };
  }

  test('acceptance 2: a .gitignore an earlier init wrote gains one .review/ line and keeps the rest; a further run leaves it byte-identical [R1]', () => {
    const cases: Array<[string, string, string]> = [
      ['trailing newline', `node_modules/\n${HEADER}\n.aidlc/\n_local/\n`, `node_modules/\n${HEADER}\n.aidlc/\n_local/\n${HEADER}\n.review/\n`],
      ['no trailing newline', `node_modules/\n${HEADER}\n.aidlc/\n_local/`, `node_modules/\n${HEADER}\n.aidlc/\n_local/\n${HEADER}\n.review/\n`],
      ['CRLF', `node_modules/\r\n${HEADER}\r\n.aidlc/\r\n_local/\r\n`, `node_modules/\r\n${HEADER}\r\n.aidlc/\r\n_local/\n${HEADER}\n.review/\n`],
    ];
    for (const [name, before, expected] of cases) {
      const r = upgrade(before);
      assert.equal(r.first, expected, `${name}: one .review/ line appended, user line, .aidlc/ and _local/ kept once`);
      assert.ok(r.merged1.includes('.gitignore'), `${name}: the upgrade reports .gitignore as merged`);
      assert.equal(r.second, expected, `${name}: a further run leaves .gitignore byte-identical`);
      assert.ok(!r.merged2.includes('.gitignore'), `${name}: a further run does not report .gitignore as merged`);
    }
  });

  test('acceptance 2: a .gitignore that lists every entry, .review without the slash, is left byte-identical and not merged [R1]', () => {
    for (const before of ['.aidlc/\n_local/\n.review\n', '.aidlc/\r\n_local/\r\n.review\r\n', '.aidlc\n_local\n.review']) {
      const r = upgrade(before);
      assert.equal(r.first, before, `${JSON.stringify(before)} unchanged`);
      assert.ok(!r.merged1.includes('.gitignore'), `${JSON.stringify(before)} not reported as merged`);
      assert.equal(r.second, before);
    }
  });

  test('acceptance 3: a linked worktree of a committed init repository stays clean with review files under .review/ [R2]', { skip: !GIT_OK && 'git is not available' }, () => {
    const base = tmpDir('aidlc-init-git-');
    dirs.push(base);
    // The test's own git configuration only: no global or system file of the developer is read.
    const emptyGlobal = path.join(base, 'empty.gitconfig');
    writeFileSync(emptyGlobal, '');
    const saved = { global: process.env['GIT_CONFIG_GLOBAL'], nosystem: process.env['GIT_CONFIG_NOSYSTEM'] };
    process.env['GIT_CONFIG_GLOBAL'] = emptyGlobal;
    process.env['GIT_CONFIG_NOSYSTEM'] = '1';
    try {
      const repo = path.join(base, 'repo');
      mkdirSync(repo);
      const git = (cwd: string, ...args: string[]) => {
        const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });
        assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
      };
      git(repo, 'init', '-q');
      git(repo, 'config', 'user.name', 'aidlc test');
      git(repo, 'config', 'user.email', 'aidlc-test@example.invalid');
      initProject({ target: repo, shipPath: 'dry-run' });
      git(repo, 'add', '-A');
      git(repo, 'commit', '-q', '-m', 'init');
      const worktree = path.join(base, 'wt');
      git(repo, 'worktree', 'add', '-q', '-b', 'T1-X', worktree);
      const files = ['T1-X.json', 'T1-X.pre.0.1.1.r1.json', 'T1-X.pre.0.1.1.r1.log', 'verdict.schema.json'];
      mkdirSync(path.join(worktree, '.review'));
      for (const f of files) writeFileSync(path.join(worktree, '.review', f), '{}\n');
      for (const f of files) assert.ok(existsSync(path.join(worktree, '.review', f)), `${f} exists`);
      assert.deepEqual(new GitProbe().status(worktree), { dirty: false, entries: [], untracked: [] });
    } finally {
      for (const [key, value] of [['GIT_CONFIG_GLOBAL', saved.global], ['GIT_CONFIG_NOSYSTEM', saved.nosystem]] as const) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  /** The Setup list sentence and its sentence on `.review/`, then the upgrade paragraph, one sentence each. */
  const SETUP = [
    '`init` copies `templates/` into the repository: `.claude/skills/aidlc-loop/*`, `.claude/skills/{secure-api-review,ui-verify}`, `.claude/skills/{tdd,diagnose,grilling,merge-conflicts,smallest-change}` (companion skills), `.claude/skills/{web-guidance,web-devtools}` (web platform tools), `.claude/skills/orch` (the orchestrator loop), `.claude/agents/*`, a merged `.claude/settings.json`, `REVIEW.md`, `PR-TEMPLATE.md`, `bands.yaml`, `intent/`, `specs/README.md` and `specs/_SPEC-TEMPLATE.md`, `plans/`, `<cardsDir>/_TEMPLATE.md`, `evals/`, `.github/workflows/agent-evals.yml`, `aidlc-ci.yml` and `security-scanners.yml`, `.github/pull_request_template.md` where the repository holds no pull request template, `docs/DELIVERY-OPS.md`, `docs/LESSONS.md`, `docs/TESTING-STRATEGY.md`, `docs/THIRD-PARTY-NOTICES.md`, `aidlc.config.json`, `aidlc.ops.example.json`, an appended `## AI-native SDLC (aidlc)` section in `CLAUDE.md`, and `.aidlc/`, `_local/` and `.review/` in `.gitignore`.',
    '`.review/` holds what R2 and R3 write into the review checkout (the card worktree, or the main checkout for a run without one): verdicts, logs, failure markers, reservations and the verdict schema, files that would otherwise stay untracked and make the next review refuse that checkout as dirty.',
  ];
  const UPGRADE = [
    'An existing repository takes the `.review/` entry (card T0-INIT-REVIEW-IGNORE) by running `aidlc init` again, which appends only the missing `.review/` entry to `.gitignore`, and then committing and pushing `.gitignore` on the base branch.',
    "A card worktree created before that commit keeps its old `.gitignore` until it merges the base; meanwhile a `.review/` line in the main checkout's `.git/info/exclude`, which every linked worktree reads, covers it.",
  ];
  /** Every pinned doc sentence `doc` lacks: the Setup sentences adjacent inside `## Setup`, the upgrade paragraph whole inside its section. */
  function missingDoc(doc: string): string[] {
    const setupStart = doc.indexOf('\n## Setup\n');
    const setup = setupStart < 0 ? '' : doc.slice(setupStart, doc.indexOf('\n## ', setupStart + 1));
    const upgradeStart = doc.indexOf('\n## Upgrading a downstream repository\n');
    const upgrade = upgradeStart < 0 ? '' : doc.slice(upgradeStart);
    const missing = [...SETUP.filter((s) => !setup.includes(s)), ...UPGRADE.filter((s) => !upgrade.includes(s))];
    if (!missing.length && !setup.includes(SETUP.join(' '))) missing.push('Setup sentences not adjacent');
    if (!missing.length && !upgrade.includes(`\n\n${UPGRADE.join(' ')}\n`)) missing.push('upgrade paragraph not whole');
    return missing;
  }

  test('acceptance 4: docs/OPERATIONS.md carries the Setup sentences and the upgrade paragraph, and fails with any one removed [R3]', () => {
    const doc = readFileSync(path.join(ROOT, 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    assert.deepEqual(missingDoc(doc), []);
    for (const s of [...SETUP, ...UPGRADE]) assert.notDeepEqual(missingDoc(doc.replace(s, '')), [], `removing "${s.slice(0, 60)}" is caught`);
  });

  const CHANGELOG_ENTRY =
    "- T0-INIT-REVIEW-IGNORE (bugfix): `aidlc init` adds `.review/` to the target's `.gitignore` beside `.aidlc/` and `_local/`, appending only the entries the file lacks (an entry with or without its trailing slash counts as present), so the verdicts and logs R2 and R3 write under `.review/` in a card worktree no longer stay untracked and make the next review refuse with `the review checkout ... has uncommitted or untracked changes (?? .review/...)`. An existing repository runs `aidlc init` again and commits and pushes `.gitignore` on the base branch; a card worktree created before that commit is covered meanwhile by a `.review/` line in the main checkout's `.git/info/exclude`.";

  /** Whether the Unreleased section of `changelog` carries the entry as one line. */
  function hasChangelogEntry(changelog: string): boolean {
    return changelogSince010(changelog).split('\n').includes(CHANGELOG_ENTRY);
  }

  test('acceptance 5: the CHANGELOG Unreleased section carries the T0-INIT-REVIEW-IGNORE entry, and fails with it removed [R4]', () => {
    const changelog = readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(hasChangelogEntry(changelog), true);
    assert.equal(hasChangelogEntry(changelog.replace(CHANGELOG_ENTRY, '')), false);
  });

  /** The CLI entry an adopter runs, on `args`; the report it prints. */
  function initCli(...args: string[]): { created: string[]; merged: string[]; skipped: string[] } {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'aidlc.js'), 'init', '--json', ...args], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout) as { created: string[]; merged: string[]; skipped: string[] };
  }

  function tempTarget(): string {
    const target = tmpDir('aidlc-init-');
    dirs.push(target);
    return target;
  }

  /** Every file under `dir`, relative and forward-slashed. */
  function filesUnder(dir: string): string[] {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).replace(/\\/g, '/'))
      .sort();
  }

  const settingsFile = (target: string) => path.join(target, '.claude', 'settings.json');
  const settingsOf = (target: string) => JSON.parse(readFileSync(settingsFile(target), 'utf8')) as Record<string, unknown> & { hooks?: unknown };
  const TEMPLATE_DENY = (JSON.parse(readFileSync(path.join(ROOT, 'templates', 'claude', 'settings.json'), 'utf8')) as { permissions: { deny: string[] } }).permissions.deny;

  function seedSettings(target: string, settings: unknown): string {
    mkdirSync(path.dirname(settingsFile(target)), { recursive: true });
    writeFileSync(settingsFile(target), JSON.stringify(settings));
    return target;
  }

  test('T1-INIT-SURFACE acceptance 1: --no-hooks writes the file set of init, the deny list and no hooks entry [R1]', () => {
    const standard = tempTarget();
    const target = tempTarget();
    const expected = initCli(standard);
    const report = initCli(target, '--no-hooks');
    assert.deepEqual([...report.created].sort(), expected.created.filter((f) => f !== '.claude/settings.local.json').sort());
    assert.ok(expected.created.includes('.claude/settings.local.json'), 'the plain init creates the local settings file');
    assert.deepEqual(report.merged, expected.merged);
    assert.deepEqual(filesUnder(target), filesUnder(standard).filter((f) => f !== '.claude/settings.local.json'));
    const plain = settingsOf(standard);
    assert.deepEqual(Object.keys((JSON.parse(readFileSync(path.join(standard, '.claude', 'settings.local.json'), 'utf8')) as { hooks: object }).hooks), ['PreToolUse', 'Stop', 'UserPromptSubmit'], 'init without the flag merges the hooks into the local file');
    assert.ok(!Object.hasOwn(plain, 'hooks'), 'the plain settings.json has no hooks key');
    delete plain.hooks;
    assert.deepEqual(settingsOf(target), settingsOf(standard), 'the file is the one of the plain init');
    assert.deepEqual((settingsOf(target).permissions as { deny: string[] }).deny, TEMPLATE_DENY);
    assert.equal(hookWiringReport(target), 'not wired', 'doctor names the opt-out, not a failure');
  });

  test('T1-INIT-SURFACE acceptance 1: --no-hooks leaves every hook already in the file unchanged and merges the deny list [R1]', () => {
    const entry = (matcher: string, ...commands: string[]) => ({ matcher, hooks: commands.map((command) => ({ type: 'command', command })) });
    const hooks = {
      PreToolUse: [entry('Bash', 'foreign-gate', 'npx --no-install aidlc hook production-gate'), entry('Bash|Edit|Write|MultiEdit', 'npx --no-install aidlc hook auto')],
      Stop: [entry('', 'foreign-stop')],
    };
    const existing = { hooks, permissions: { deny: ['Read(./private.txt)'], allow: ['Bash(git *)'] }, custom: true };
    const plain = seedSettings(tempTarget(), existing);
    initCli(plain);
    assert.notDeepEqual(settingsOf(plain).hooks, hooks, 'the fixture holds hooks a plain init rewrites');
    const target = seedSettings(tempTarget(), existing);
    assert.ok(initCli(target, '--no-hooks').merged.includes('.claude/settings.json'));
    assert.deepEqual(settingsOf(target), { ...existing, permissions: { deny: ['Read(./private.txt)', ...TEMPLATE_DENY], allow: ['Bash(git *)'] } });
  });

  test('T1-INIT-SURFACE acceptance 1: --no-hooks adds no hooks entry to a settings file that has none [R1]', () => {
    const target = seedSettings(tempTarget(), { permissions: { deny: [] } });
    initCli(target, '--no-hooks');
    assert.deepEqual(settingsOf(target), { permissions: { deny: TEMPLATE_DENY } });
  });
});

describe('T0-PR-TEMPLATE: init writes PR-TEMPLATE.md and a GitHub pull request template', () => {
  const dirs: string[] = [];
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });
  const target = () => {
    const dir = tmpDir('aidlc-init-pr-');
    dirs.push(dir);
    return dir;
  };
  const GH = '.github/pull_request_template.md';
  const EXISTS = `${GH} (a pull request template exists)`;
  const templateBytes = (rel: string) => readFileSync(path.join(ROOT, 'templates', rel));
  /** The entries of `dir` under `target` whose lower-case name is a pull request template name. */
  const templatesIn = (t: string, dir: string) => {
    const abs = path.join(t, dir);
    return existsSync(abs) ? readdirSync(abs).filter((n) => /^pull_request_template(\.|$)/.test(n.toLowerCase())) : [];
  };

  test('acceptance 2: init creates both files with the template bytes, a second run skips both [R4] [R5]', () => {
    const t = target();
    const first = initProject({ target: t, shipPath: 'dry-run' });
    for (const rel of ['PR-TEMPLATE.md', GH]) assert.ok(first.created.includes(rel), `${rel} created`);
    assert.ok(readFileSync(path.join(t, 'PR-TEMPLATE.md')).equals(templateBytes('PR-TEMPLATE.md')));
    assert.ok(readFileSync(path.join(t, GH)).equals(templateBytes('github/pull_request_template.md')));
    const second = initProject({ target: t, shipPath: 'dry-run' });
    assert.ok(second.skipped.includes('PR-TEMPLATE.md'), 'PR-TEMPLATE.md skipped');
    assert.ok(second.skipped.includes(EXISTS), 'the GitHub template skipped with the R5 text');
    assert.ok(!second.created.includes(GH));
  });

  test('acceptance 2: --dry-run reports both and writes neither [R4] [R5]', () => {
    const t = target();
    const report = initProject({ target: t, dryRun: true });
    for (const rel of ['PR-TEMPLATE.md', GH]) {
      assert.ok(report.created.includes(rel), `${rel} reported`);
      assert.ok(!existsSync(path.join(t, rel)), `${rel} not written`);
    }
  });

  test('acceptance 2: --cards-dir docs/cards writes both at the same two paths [R4] [R5]', () => {
    const t = target();
    const report = initProject({ target: t, cardsDir: 'docs/cards', shipPath: 'dry-run' });
    for (const rel of ['PR-TEMPLATE.md', GH]) {
      assert.ok(report.created.includes(rel), `${rel} created`);
      assert.ok(existsSync(path.join(t, rel)), `${rel} written`);
    }
  });

  test('acceptance 3: an existing pull request template in the root, docs/ or .github/ is kept and none is added, with and without --force [R5]', () => {
    for (const dir of ['', 'docs', '.github']) {
      for (const name of ['pull_request_template.md', 'PULL_REQUEST_TEMPLATE.MD', 'pull_request_template.txt', 'pull_request_template', 'PULL_REQUEST_TEMPLATE/']) {
        for (const force of [false, true]) {
          const row = `${dir || '.'}/${name} force=${force}`;
          const t = target();
          const isDir = name.endsWith('/');
          const entry = path.join(t, dir, name.replace(/\/$/, ''));
          const file = isDir ? path.join(entry, 'feature.md') : entry;
          mkdirSync(path.dirname(file), { recursive: true });
          writeFileSync(file, `existing ${row}\n`);
          const report = initProject({ target: t, shipPath: 'dry-run', force });
          assert.equal(readFileSync(file, 'utf8'), `existing ${row}\n`, `${row}: the existing template keeps its bytes`);
          assert.ok(!report.created.includes(GH), `${row}: no GitHub template created`);
          assert.deepEqual(templatesIn(t, '.github'), dir === '.github' ? [name.replace(/\/$/, '')] : [], `${row}: no template beside it in .github/`);
          assert.ok(report.skipped.includes(EXISTS), `${row}: skipped holds the R5 text`);
        }
      }
    }
  });

  test('acceptance 3: a file pull_request_template_notes.md, or a name that only ends with the template name, is no template, so the GitHub template is created [R5]', () => {
    for (const name of ['pull_request_template_notes.md', 'old_pull_request_template.md']) {
      for (const dir of ['', 'docs', '.github']) {
        const t = target();
        mkdirSync(path.join(t, dir), { recursive: true });
        writeFileSync(path.join(t, dir, name), 'notes\n');
        const report = initProject({ target: t, shipPath: 'dry-run' });
        assert.ok(report.created.includes(GH), `${dir || '.'}/${name}: GitHub template created`);
        assert.ok(readFileSync(path.join(t, GH)).equals(templateBytes('github/pull_request_template.md')));
        assert.ok(!report.skipped.includes(EXISTS));
      }
    }
  });

  test('acceptance 2: --dry-run over a target whose docs or .github is a file reports the GitHub template [R5]', () => {
    for (const dir of ['docs', '.github']) {
      const t = target();
      writeFileSync(path.join(t, dir), 'a file\n');
      const report = initProject({ target: t, dryRun: true });
      assert.ok(report.created.includes(GH), `${dir} as a file: GitHub template reported`);
    }
  });
});

describe('T0-INIT-CARDS-DIR-INSTRUCTIONS: the six instruction files name the --cards-dir registry', () => {
  /** Each file and its template; init writes `CLAUDE.md` as a heading and the trimmed section. */
  const SIX: Array<[rel: string, template: string]> = [['.claude/agents/planner.md', 'claude/agents/planner.md'], ['.claude/agents/implementer.md', 'claude/agents/implementer.md'], ['.claude/agents/reviewer.md', 'claude/agents/reviewer.md'], ['plans/README.md', 'plans/README.md'], ['specs/README.md', 'specs/README.md'], ['CLAUDE.md', 'CLAUDE.aidlc.md']];
  const tpl = (template: string) => readFileSync(path.join(ROOT, 'templates', template), 'utf8');
  const expected = (heading: string, rel: string, template: string, registry: string) => {
    const text = tpl(template).replaceAll('specs/tasks/', () => registry);
    return rel === 'CLAUDE.md' ? `${heading}\n\n${text.trim()}\n` : text;
  };
  const out = (target: string, rel: string) => readFileSync(path.join(target, rel), 'utf8');

  test('acceptance 1: each file is its template with every specs/tasks/ written as the --cards-dir and one slash, so the default keeps the template [R1] [R2]', () => {
    const rows = [['docs/cards', 'docs/cards/'], ['docs/cards//', 'docs/cards/'], ['docs\\cards\\', 'docs\\cards/'], ['x$&', 'x$&/'], [undefined, 'specs/tasks/'], ['specs/tasks', 'specs/tasks/'], ['specs/tasks/', 'specs/tasks/']] as const;
    for (const [cardsDir, registry] of rows) {
      const target = tmpDir('aidlc-init-cards-');
      initProject({ target, cardsDir });
      for (const [rel, template] of SIX) {
        assert.ok(tpl(template).includes('specs/tasks/'), template);
        assert.equal(out(target, rel), expected(`# ${path.basename(target)}`, rel, template, registry), `${cardsDir}: ${rel}`);
      }
    }
  });

  test('acceptance 2: a file that exists stays without --force, a CLAUDE.md section that exists stays with it, and a CLAUDE.md without one gets the section with the directory [R3]', () => {
    const target = tmpDir('aidlc-init-cards-');
    initProject({ target });
    writeFileSync(path.join(target, '.claude', 'agents', 'planner.md'), 'mine\n');
    const claude = out(target, 'CLAUDE.md');
    initProject({ target, cardsDir: 'docs/cards' });
    assert.deepEqual([out(target, '.claude/agents/planner.md'), out(target, 'specs/README.md'), out(target, 'CLAUDE.md')], ['mine\n', tpl('specs/README.md'), claude]);
    initProject({ target, cardsDir: 'docs/cards', force: true });
    assert.deepEqual([out(target, '.claude/agents/planner.md'), out(target, 'CLAUDE.md')], [expected('', '.claude/agents/planner.md', 'claude/agents/planner.md', 'docs/cards/'), claude]);
    const merged = tmpDir('aidlc-init-cards-');
    writeFileSync(path.join(merged, 'CLAUDE.md'), '# mine\n');
    initProject({ target: merged, cardsDir: 'docs/cards' });
    assert.equal(out(merged, 'CLAUDE.md'), expected('# mine', 'CLAUDE.md', 'CLAUDE.aidlc.md', 'docs/cards/'));
  });
});
