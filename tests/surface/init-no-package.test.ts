import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_HOOK_CONFIG } from '../../src/hooks/index.ts';
import * as init from '../../src/scaffold/init.ts';
import { hookWiringReport } from '../../src/probes/hook-wiring.ts';
import { tmpDir } from '../infra/helpers.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOOK_ENTRY = path.join(root, 'bin', 'aidlc-hook.js');
const ABSOLUTE = `node "${HOOK_ENTRY.replace(/\\/g, '/')}"`;
const NPX = 'npx --no-install aidlc hook auto';
const LOCAL = 'node node_modules/aidlc/bin/aidlc-hook.js';
const OTHER_PATH = 'node "C:/elsewhere/aidlc/bin/aidlc-hook.js"';
const NEW_MATCHER = 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit';
const OLD_MATCHER = 'Bash|Edit|Write|MultiEdit';
const FOREIGN_A = { type: 'command', command: 'gate-a' };
const FOREIGN_B = { type: 'command', command: 'gate-b' };
const LOCAL_FILE = 'settings.local.json';

type Hook = { type: string; command: string };
type Entry = { matcher?: string; hooks: Hook[] };

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

function tempDir(): string {
  const dir = tmpDir('aidlc-no-package-');
  dirs.push(dir);
  return dir;
}

function settingsFile(target: string, name = 'settings.json'): string {
  return path.join(target, '.claude', name);
}

/** The text of `file`; a file init did not write fails an assertion, not a read. */
function readText(file: string): string {
  assert.ok(existsSync(file), `${path.basename(file)} exists`);
  return readFileSync(file, 'utf8');
}

function hooksOf(target: string, name?: string): Record<string, Entry[]> {
  return (JSON.parse(readText(settingsFile(target, name))) as { hooks: Record<string, Entry[]> }).hooks;
}

/** The commands of every hook entry; the three events are asserted so an empty list cannot pass. */
function commands(target: string, name?: string): string[] {
  const hooks = hooksOf(target, name);
  assert.deepEqual(Object.keys(hooks), ['PreToolUse', 'Stop', 'UserPromptSubmit']);
  return Object.values(hooks).flat().flatMap((e) => e.hooks.map((h) => h.command));
}

function targetWithSettings(settings: unknown, target = tempDir(), name?: string): string {
  mkdirSync(path.join(target, '.claude'), { recursive: true });
  writeFileSync(settingsFile(target, name), typeof settings === 'string' ? settings : JSON.stringify(settings));
  return target;
}

/** The text of both settings files and of .gitignore, which a second init must leave byte for byte. */
function bytes(target: string): string[] {
  return [settingsFile(target), settingsFile(target, LOCAL_FILE), path.join(target, '.gitignore')].map(readText);
}

/** The template's three hook entries, each carrying `command`. */
function wiredHooks(command: string): Record<string, Entry[]> {
  const hook = { type: 'command', command }, pre = { ...hook, onFailure: 'block' };
  return { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [pre] }], Stop: [{ hooks: [hook] }], UserPromptSubmit: [{ hooks: [hook] }] };
}

function targetWithPackage(pkg: string): string {
  const target = tempDir();
  writeFileSync(path.join(target, 'package.json'), pkg);
  return target;
}

describe('T1-INIT-HOOK-PATH: the command init writes', () => {
  test('acceptance 1: with no package.json every hook entry gets the absolute node form, with forward slashes [R1]', () => {
    const target = tempDir();
    init.initProject({ target, hookEntry: HOOK_ENTRY });
    assert.deepEqual(commands(target, LOCAL_FILE), [ABSOLUTE, ABSOLUTE, ABSOLUTE]);
    assert.equal(hooksOf(target), undefined, 'settings.json has no hooks key');
    assert.ok(!ABSOLUTE.includes('\\'), ABSOLUTE);
  });

  test('acceptance 1: a package.json that lists nothing or does not parse counts as no package [R1]', () => {
    for (const pkg of ['{ not json', 'null', '{"name":"other","dependencies":{"left-pad":"1"}}', '{"dependencies":"aidlc"}', '{"dependencies":["aidlc"],"devDependencies":5}', '{"devDependencies":null}']) {
      const target = targetWithPackage(pkg);
      init.initProject({ target, hookEntry: HOOK_ENTRY });
      assert.deepEqual(commands(target, LOCAL_FILE), [ABSOLUTE, ABSOLUTE, ABSOLUTE], pkg);
      assert.equal(hooksOf(target), undefined, `settings.json has no hooks key: ${pkg}`);
    }
  });

  test('acceptance 1: a package.json holding the key aidlc keeps the npx form, whatever its version [R1]', () => {
    for (const field of ['dependencies', 'devDependencies']) {
      for (const version of ['*', '']) {
        const target = targetWithPackage(JSON.stringify({ name: 'app', [field]: { aidlc: version } }));
        init.initProject({ target, hookEntry: HOOK_ENTRY });
        assert.deepEqual(commands(target), [NPX, NPX, NPX], `${field} ${JSON.stringify(version)}`);
      }
    }
  });

  test('acceptance 1: a local install keeps the direct node form, and the aidlc package its own [R1]', () => {
    const installed = tempDir();
    mkdirSync(path.join(installed, 'node_modules', 'aidlc', 'bin'), { recursive: true });
    writeFileSync(path.join(installed, 'node_modules', 'aidlc', 'bin', 'aidlc-hook.js'), '');
    init.initProject({ target: installed, hookEntry: HOOK_ENTRY });
    assert.deepEqual(commands(installed), Array(3).fill('node "${CLAUDE_PROJECT_DIR}/node_modules/aidlc/bin/aidlc-hook.js"'));

    const own = targetWithPackage('{"name":"aidlc"}');
    mkdirSync(path.join(own, 'bin'));
    writeFileSync(path.join(own, 'bin', 'aidlc-hook.js'), '');
    init.initProject({ target: own, hookEntry: HOOK_ENTRY });
    assert.deepEqual(commands(own), Array(3).fill('node "${CLAUDE_PROJECT_DIR}/bin/aidlc-hook.js"'));
  });

  test('acceptance 3: with no hookEntry init writes the npx form [R2]', () => {
    const target = tempDir();
    init.initProject({ target });
    assert.deepEqual(commands(target), [NPX, NPX, NPX]);
  });
});

describe('T1-INIT-HOOK-PATH: a real hook process', () => {
  /** A target laid by the real CLI, so the path of the running CLI reaches the settings file. */
  async function initialisedByCli(): Promise<string> {
    const target = tempDir();
    // In this process: src/cli/main.ts names the same bin/aidlc-hook.js from its own location as the child does.
    const r = await runCliInProcess(['init', target, '--json'], { cwd: root });
    assert.equal(r.status, 0, r.stderr);
    return target;
  }

  function runWritten(target: string, command: string): { status: number | null; stderr: string } {
    const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: path.join(target, 'state') };
    delete env['RELEASE_APPROVAL'];
    delete env['AIDLC_RELEASE_APPROVAL'];
    const written = commands(target, LOCAL_FILE)[0]!;
    assert.equal(written, ABSOLUTE);
    const input = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: target });
    return spawnSync(written, { shell: true, input, cwd: target, env, encoding: 'utf8', timeout: 60_000, windowsHide: true });
  }

  test('acceptance 2: the written command exits 2 on a production command with no approval [R1] [R2]', async () => {
    const command = ['kubectl', 'apply', '-f', ['pr', 'od/'].join('')].join(' ');
    assert.ok(DEFAULT_HOOK_CONFIG.productionPatterns.some((p) => new RegExp(p, 'i').test(command)), 'the command matches a default pattern');
    const r = runWritten(await initialisedByCli(), command);
    assert.equal(r.status, 2, r.stderr);
  });

  test('acceptance 2: the written command exits 0 on echo hello [R1] [R2]', async () => {
    const r = runWritten(await initialisedByCli(), 'echo hello');
    assert.equal(r.status, 0, r.stderr);
  });
});

describe('T1-INIT-HOOK-PATH: one dispatcher per matcher entry', () => {
  const CASES: Array<{ event: string; matcher?: string }> = [{ event: 'PreToolUse', matcher: NEW_MATCHER }, { event: 'Stop' }, { event: 'UserPromptSubmit' }];
  for (const { event, matcher } of CASES) {
    for (const spelling of [NPX, OTHER_PATH]) {
      test(`acceptance 4: ${event} entry holding ${spelling} and foreign hooks ends with the absolute dispatcher once, and a second init changes no byte [R3] [R4]`, () => {
        const scope = matcher ? { matcher } : {};
        const target = targetWithSettings({ hooks: { [event]: [{ ...scope, hooks: [FOREIGN_A, { type: 'command', command: spelling }, FOREIGN_B] }] } });
        init.initProject({ target, hookEntry: HOOK_ENTRY });
        assert.deepEqual(hooksOf(target)[event], [{ ...scope, hooks: [FOREIGN_A, FOREIGN_B] }]);
        assert.deepEqual(hooksOf(target, LOCAL_FILE)[event], [{ ...scope, hooks: [{ type: 'command', command: ABSOLUTE, ...(event === 'PreToolUse' ? { onFailure: 'block' } : {}) }] }]);
        const first = bytes(target);
        init.initProject({ target, hookEntry: HOOK_ENTRY });
        assert.deepEqual(bytes(target), first);
      });
    }
  }

  const HELD = { type: 'command', command: ABSOLUTE };
  const NPX_HOOK = { type: 'command', command: NPX };
  const OTHER_HOOK = { type: 'command', command: OTHER_PATH };
  const AT_NEW = (...hooks: Hook[]): Entry => ({ matcher: NEW_MATCHER, hooks });
  const REPEATS: Array<{ name: string; before: Entry[]; after: Entry[] | undefined }> = [
    { name: 'twice and another spelling once', before: [AT_NEW(HELD, FOREIGN_A, NPX_HOOK, HELD, FOREIGN_B)], after: [AT_NEW(FOREIGN_A, FOREIGN_B)] },
    { name: 'three times with no foreign hook', before: [AT_NEW(HELD, HELD, HELD)], after: undefined },
    { name: 'in two entries of one matcher', before: [AT_NEW(NPX_HOOK, FOREIGN_A), AT_NEW(HELD, OTHER_HOOK)], after: [AT_NEW(FOREIGN_A)] },
    { name: 'only as an old spelling in a second entry of one matcher', before: [AT_NEW(FOREIGN_A), AT_NEW(OTHER_HOOK)], after: [AT_NEW(FOREIGN_A)] },
    { name: 'under another matcher', before: [{ matcher: 'Bash', hooks: [NPX_HOOK, FOREIGN_A] }, AT_NEW(OTHER_HOOK)], after: [{ matcher: 'Bash', hooks: [FOREIGN_A] }] },
    { name: 'under another matcher, with no new-matcher entry', before: [{ matcher: 'Bash', hooks: [HELD] }], after: undefined },
  ];
  for (const { name, before, after: expected } of REPEATS) {
    test(`acceptance 4: a dispatcher ${name} ends once on the event, foreign order kept, and a second init changes no byte [R3]`, () => {
      const target = targetWithSettings({ hooks: { PreToolUse: before } });
      init.initProject({ target, hookEntry: HOOK_ENTRY });
      assert.deepEqual(hooksOf(target)['PreToolUse'], expected);
      assert.deepEqual(hooksOf(target, LOCAL_FILE)['PreToolUse'], [{ matcher: NEW_MATCHER, hooks: [{ ...HELD, onFailure: 'block' }] }]);
      const first = bytes(target);
      init.initProject({ target, hookEntry: HOOK_ENTRY });
      assert.deepEqual(bytes(target), first);
    });
  }

  test('acceptance 4: an absolute dispatcher comes off an old-matcher entry and a foreign hook stays [R4]', () => {
    const target = targetWithSettings({ hooks: { PreToolUse: [{ matcher: OLD_MATCHER, hooks: [{ type: 'command', command: OTHER_PATH }, FOREIGN_A] }] } });
    init.initProject({ target, hookEntry: HOOK_ENTRY });
    assert.deepEqual(hooksOf(target)['PreToolUse'], [{ matcher: OLD_MATCHER, hooks: [FOREIGN_A] }]);
    assert.deepEqual(hooksOf(target, LOCAL_FILE)['PreToolUse'], [{ matcher: NEW_MATCHER, hooks: [{ type: 'command', command: ABSOLUTE, onFailure: 'block' }] }]);
  });
});

describe('T1-INIT-HOOK-LOCAL: the absolute dispatcher lives in settings.local.json', () => {
  const HELD = { type: 'command', command: ABSOLUTE };
  const ENTRY_LINE = '.claude/settings.local.json';
  /** Each file directly in `.claude` is one the run named in `created` or `merged` (R11). */
  const onlyNamed = (target: string, report: init.InitReport) => {
    const named = new Set([...report.created, ...report.merged]);
    const files = readdirSync(path.join(target, '.claude'), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => `.claude/${e.name}`);
    assert.deepEqual(files.filter((file) => !named.has(file)), [], 'no other file beside the settings files');
  };

  test('T1-INIT-HOOK-LOCAL acceptance 1: with no package the dispatcher is written to settings.local.json for the three events, settings.json holds what --no-hooks writes, and the file is ignored [R1] [R2] [R4]', () => {
    const target = tempDir();
    const report = init.initProject({ target, hookEntry: HOOK_ENTRY });
    assert.deepEqual(JSON.parse(readText(settingsFile(target, LOCAL_FILE))), { hooks: wiredHooks(ABSOLUTE) });
    const other = tempDir();
    init.initProject({ target: other, hooks: false });
    assert.equal(readText(settingsFile(target)), readText(settingsFile(other)));
    assert.equal(readText(path.join(target, '.gitignore')), `# aidlc runtime state (never committed)\n.aidlc/\n_local/\n.review/\n${ENTRY_LINE}\n`);
    assert.deepEqual(report.created.filter((f) => f.startsWith('.claude/settings')), ['.claude/settings.json', '.claude/settings.local.json']);
    assert.equal(hookWiringReport(target), `ok: ${ABSOLUTE}`);
    onlyNamed(target, report);
  });

  test('T1-INIT-HOOK-LOCAL acceptance 2: an existing settings.local.json keeps its other keys and foreign hooks and gains the dispatcher once per event, and a second init changes no byte [R1] [R8]', () => {
    const kept = { permissions: { allow: ['Bash(git *)'] }, custom: 1 };
    const target = targetWithSettings({ ...kept, hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [FOREIGN_A, { type: 'command', command: OTHER_PATH }] }] } }, tempDir(), LOCAL_FILE);
    const report = init.initProject({ target, hookEntry: HOOK_ENTRY });
    assert.ok(report.merged.includes('.claude/settings.local.json'));
    onlyNamed(target, report);
    assert.deepEqual(JSON.parse(readText(settingsFile(target, LOCAL_FILE))), { ...kept, hooks: { ...wiredHooks(ABSOLUTE), PreToolUse: [{ matcher: NEW_MATCHER, hooks: [FOREIGN_A, { ...HELD, onFailure: 'block' }] }] } });
    const first = bytes(target);
    onlyNamed(target, init.initProject({ target, hookEntry: HOOK_ENTRY }));
    assert.deepEqual(bytes(target), first);
  });

  test('T1-INIT-HOOK-LOCAL acceptance 12: the ignore entry is written before the local file, and no other file is left beside the settings files [R10] [R11]', () => {
    const target = targetWithSettings({ hooks: { Stop: [{ hooks: [FOREIGN_A] }] } }, tempDir(), LOCAL_FILE);
    const local = settingsFile(target, LOCAL_FILE);
    chmodSync(local, 0o444);
    try {
      assert.throws(() => init.initProject({ target, hookEntry: HOOK_ENTRY }));
      assert.ok(readText(path.join(target, '.gitignore')).split(/\r?\n/).includes(ENTRY_LINE), '.gitignore holds the entry before the local write');
      const files = readdirSync(path.join(target, '.claude'), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
      assert.deepEqual(files.sort(), ['settings.json', 'settings.local.json'], 'the failed write left no other file');
    } finally {
      chmodSync(local, 0o644);
    }
  });

  const MODES: Array<{ name: string; existing?: number; umask: number; mode: number }> = [
    { name: 'an existing 0600 file keeps 0600 under umask 022', existing: 0o600, umask: 0o022, mode: 0o600 },
    { name: 'a new file gets 0644 under umask 022', umask: 0o022, mode: 0o644 },
    { name: 'a new file gets 0600 under umask 077', umask: 0o077, mode: 0o600 },
  ];
  for (const { name, existing, umask, mode } of MODES) {
    test(`T1-INIT-HOOK-LOCAL acceptance 2: ${name}, both settings files [R1]`, (t) => {
      if (process.platform === 'win32') return t.skip('Windows keeps no POSIX mode bits');
      const target = existing === undefined ? tempDir() : targetWithSettings({ custom: 1 }, targetWithSettings({ custom: 2 }), LOCAL_FILE);
      if (existing !== undefined) for (const file of [undefined, LOCAL_FILE]) chmodSync(settingsFile(target, file), existing);
      const before = process.umask(umask);
      try {
        init.initProject({ target, hookEntry: HOOK_ENTRY });
      } finally {
        process.umask(before);
      }
      for (const file of [undefined, LOCAL_FILE]) assert.equal(statSync(settingsFile(target, file)).mode & 0o777, mode, file ?? 'settings.json');
    });
  }

  test('T1-INIT-HOOK-LOCAL acceptance 2: a settings.local.json that is a link stays a link, and the file it names gains the dispatcher [R1]', (t) => {
    const target = tempDir();
    const real = path.join(tempDir(), 'real.json');
    writeFileSync(real, '{"custom":1}');
    mkdirSync(path.join(target, '.claude'));
    try {
      symlinkSync(real, settingsFile(target, LOCAL_FILE), 'file');
    } catch (err) {
      return t.skip(`this host cannot create a file link: ${(err as NodeJS.ErrnoException).code}`);
    }
    init.initProject({ target, hookEntry: HOOK_ENTRY });
    assert.ok(lstatSync(settingsFile(target, LOCAL_FILE)).isSymbolicLink());
    assert.deepEqual(JSON.parse(readText(real)), { custom: 1, hooks: wiredHooks(ABSOLUTE) });
  });

  test('T1-INIT-HOOK-LOCAL acceptance 3: a settings.json written by an earlier init with the absolute command loses it, and the local file gains it [R1] [R2]', () => {
    const template = readText(path.join(root, 'templates', 'claude', 'settings.json'));
    const target = targetWithSettings(template.replaceAll(JSON.stringify(NPX), JSON.stringify(OTHER_PATH)));
    assert.deepEqual(commands(target), [OTHER_PATH, OTHER_PATH, OTHER_PATH], 'the fixture is what an earlier init wrote');
    init.initProject({ target, hookEntry: HOOK_ENTRY });
    assert.deepEqual(hooksOf(target), {});
    assert.deepEqual(hooksOf(target, LOCAL_FILE), wiredHooks(ABSOLUTE));
    const noHooks = targetWithSettings({ permissions: { deny: [] } });
    init.initProject({ target: noHooks, hookEntry: HOOK_ENTRY });
    assert.equal(hooksOf(noHooks), undefined, 'a file with no hooks key gets none');
    const nullHooks = targetWithSettings({ hooks: null });
    init.initProject({ target: nullHooks, hookEntry: HOOK_ENTRY });
    assert.deepEqual(hooksOf(nullHooks), {}, 'a hooks key holding null is merged as on main');
  });

  const ROOTED_LOCAL = 'node "${CLAUDE_PROJECT_DIR}/node_modules/aidlc/bin/aidlc-hook.js"';
  const installed = (): string => {
    const target = tempDir();
    mkdirSync(path.join(target, 'node_modules', 'aidlc', 'bin'), { recursive: true });
    writeFileSync(path.join(target, 'node_modules', 'aidlc', 'bin', 'aidlc-hook.js'), '');
    return target;
  };
  const NOT_ABSOLUTE: Array<{ name: string; target: () => string; hookEntry?: string; command: string }> = [
    { name: 'a local install', target: installed, hookEntry: HOOK_ENTRY, command: ROOTED_LOCAL },
    { name: 'a package.json holding the key aidlc', target: () => targetWithPackage('{"name":"app","dependencies":{"aidlc":"*"}}'), hookEntry: HOOK_ENTRY, command: NPX },
    { name: 'no hookEntry', target: tempDir, command: NPX },
  ];

  test('T1-INIT-HOOK-LOCAL acceptance 4: with a command that is not absolute the shared file is written as before and a local dispatcher is removed [R3]', () => {
    const allow = { allow: ['Bash(git *)'] };
    for (const row of NOT_ABSOLUTE) {
      const target = targetWithSettings({ permissions: allow, hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [FOREIGN_A, HELD] }] } }, row.target(), LOCAL_FILE);
      const report = init.initProject({ target, hookEntry: row.hookEntry });
      assert.deepEqual(commands(target), [row.command, row.command, row.command], row.name);
      assert.deepEqual(JSON.parse(readText(settingsFile(target, LOCAL_FILE))), { permissions: allow, hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [FOREIGN_A] }] } }, row.name);
      assert.ok(report.merged.includes('.claude/settings.local.json'), row.name);
    }
    const foreign = '{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"gate-a"}]}]},"custom":1}';
    const untouched = targetWithSettings(foreign, tempDir(), LOCAL_FILE);
    const report = init.initProject({ target: untouched });
    assert.equal(readText(settingsFile(untouched, LOCAL_FILE)), foreign);
    assert.ok(![...report.merged, ...report.created].includes('.claude/settings.local.json'));
    const absent = tempDir();
    assert.ok(!init.initProject({ target: absent }).created.includes('.claude/settings.local.json'));
    assert.equal(existsSync(settingsFile(absent, LOCAL_FILE)), false);
  });

  test('T1-INIT-HOOK-LOCAL acceptance 5: --no-hooks and --dry-run [R5] [R7]', () => {
    const empty = tempDir();
    init.initProject({ target: empty, hookEntry: HOOK_ENTRY, hooks: false });
    assert.equal(existsSync(settingsFile(empty, LOCAL_FILE)), false);
    assert.ok(!readText(path.join(empty, '.gitignore')).includes(ENTRY_LINE));
    const both = { hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [HELD] }] } };
    const wired = targetWithSettings(both, targetWithSettings(both), LOCAL_FILE);
    const local = readText(settingsFile(wired, LOCAL_FILE));
    init.initProject({ target: wired, hookEntry: HOOK_ENTRY, hooks: false });
    assert.deepEqual(hooksOf(wired), both.hooks);
    assert.equal(readText(settingsFile(wired, LOCAL_FILE)), local);
    const unread = targetWithSettings('[]', tempDir(), LOCAL_FILE);
    init.initProject({ target: unread, hookEntry: HOOK_ENTRY, hooks: false });
    assert.equal(readText(settingsFile(unread, LOCAL_FILE)), '[]', 'the local file is not read');

    const dry = tempDir();
    const report = init.initProject({ target: dry, hookEntry: HOOK_ENTRY, dryRun: true });
    assert.deepEqual(readdirSync(dry), []);
    assert.deepEqual(report.created.filter((f) => f.startsWith('.claude/settings')), ['.claude/settings.json', '.claude/settings.local.json']);
    assert.deepEqual(report.merged.filter((f) => f === '.gitignore'), ['.gitignore'], 'the report names .gitignore once');
  });

  test('T1-INIT-HOOK-LOCAL acceptance 6: a settings.local.json that is not a JSON object stops init before either settings file is written [R6]', () => {
    for (const text of ['{ not json', '[]', 'null', '5', '"x"']) {
      const target = targetWithSettings(text, targetWithSettings({ hooks: { Stop: [{ hooks: [FOREIGN_A] }] } }), LOCAL_FILE);
      const shared = readText(settingsFile(target));
      const expected = text === '{ not json' ? SyntaxError : { name: 'TypeError', message: '.claude/settings.local.json is not a JSON object. init wrote nothing: correct it, then run aidlc init again' };
      assert.throws(() => init.initProject({ target, hookEntry: HOOK_ENTRY }), expected, text);
      assert.equal(readText(settingsFile(target)), shared, text);
      assert.equal(readText(settingsFile(target, LOCAL_FILE)), text, text);
    }
    // A shared file that parses to null, false, 0 or "" stops init as on main, with or without hooks, and keeps its bytes.
    for (const text of ['null', 'false', '0', '""']) {
      for (const hooks of [undefined, false]) {
        const target = targetWithSettings(text);
        assert.throws(() => init.initProject({ target, hookEntry: HOOK_ENTRY, hooks }), TypeError, `${text} hooks=${hooks}`);
        assert.equal(readText(settingsFile(target)), text, text);
      }
    }
  });

  test('T1-INIT-HOOK-LOCAL acceptance 7: the ignore entry is appended once and only when the local file is wired [R4]', () => {
    const ROWS: Array<{ before: string; hookEntry?: string; count: number }> = [
      { before: `${ENTRY_LINE}\n`, hookEntry: HOOK_ENTRY, count: 1 },
      { before: `  ${ENTRY_LINE}  \n`, hookEntry: HOOK_ENTRY, count: 1 },
      { before: `node_modules\r\n${ENTRY_LINE}\r\n`, hookEntry: HOOK_ENTRY, count: 1 },
      { before: '.claude/\n', hookEntry: HOOK_ENTRY, count: 1 },
      { before: '.claude/\n', count: 0 },
    ];
    for (const { before, hookEntry, count } of ROWS) {
      const target = tempDir();
      writeFileSync(path.join(target, '.gitignore'), before);
      init.initProject({ target, hookEntry });
      const lines = readText(path.join(target, '.gitignore')).split(/\r?\n/);
      assert.equal(lines.filter((l) => l.trim() === ENTRY_LINE).length, count, JSON.stringify({ before, hookEntry }));
    }
  });
});

describe('T1-INIT-HOOK-PATH: isDispatcherCommand', () => {
  test('acceptance 5: the three spellings and the absolute form are dispatchers [R4]', () => {
    for (const command of [NPX, LOCAL, 'node bin/aidlc-hook.js', OTHER_PATH, 'node "/home/a b/aidlc/bin/aidlc-hook.js"', 'node "C:/Program Files (x86)/aidlc/bin/aidlc-hook.js"', 'node "/bin/aidlc-hook.js"', 'node "C:/bin/aidlc-hook.js"']) {
      assert.equal(init.isDispatcherCommand(command), true, command);
    }
  });

  test('acceptance 5: any other command is refused, a chained or expanding one included [R4]', () => {
    for (const command of [
      'node "x.js"',
      'node "a/bin/aidlc-hook.js" ; rm -rf x',
      '',
      'rm -rf x ; node "a/bin/aidlc-hook.js"',
      'node "/$(rm -rf x)/bin/aidlc-hook.js"',
      'node "/`rm -rf x`/bin/aidlc-hook.js"',
      'node "/%COMSPEC%/bin/aidlc-hook.js"',
      'node "/a/bin/aidlc-hook.js"\nrm -rf x',
      'node "a/bin/aidlc-hook.js"',
      'node "./a/bin/aidlc-hook.js"',
      'node "C:a/bin/aidlc-hook.js"',
      'node "--eval=console.log(1)//bin/aidlc-hook.js"',
      'node "//host/share/bin/aidlc-hook.js"',
      'node "/\\host\\share/bin/aidlc-hook.js"',
      'node "C:/a\\b/bin/aidlc-hook.js"',
      'node "-e/bin/aidlc-hook.js"',
      ...['&', '|', '<', '>', '^', '\0'].map((c) => `node "C:/a${c}b/bin/aidlc-hook.js"`),
    ]) {
      assert.equal(init.isDispatcherCommand(command), false, command);
    }
  });

  test('acceptance 5: a hookEntry holding & makes resolveHookCommand return the npx form [R4]', () => {
    assert.equal(init.resolveHookCommand(tempDir(), 'C:/a&b/bin/aidlc-hook.js'), NPX);
    assert.equal(init.resolveHookCommand(tempDir(), 'a/bin/aidlc-hook.js'), NPX, 'a relative hookEntry');
  });
});

describe('T1-INIT-HOOK-PATH: aidlc doctor hookCommand', () => {
  /** The hookCommand line of `aidlc doctor --json` run in `cwd`: in this process, or through bin/aidlc.js with `child`. */
  async function doctorLine(cwd: string, child = false): Promise<string> {
    const env = { ...process.env, AIDLC_STATE_DIR: path.join(cwd, 'state') };
    const r = child
      ? spawnSync(process.execPath, [path.join(root, 'bin', 'aidlc.js'), 'doctor', '--json'], { cwd, env, encoding: 'utf8', timeout: 120_000, windowsHide: true })
      : await runCliInProcess(['doctor', '--json'], { cwd, env });
    assert.equal(r.status, 0, r.stderr);
    return (JSON.parse(r.stdout) as { hookCommand: string }).hookCommand;
  }

  function wired(command: string, target = tempDir()): string {
    return targetWithSettings({ hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [{ type: 'command', command }] }] } }, target);
  }

  /** A target with `rel` present as a script that leaves a marker directory when it runs. */
  function withPlantedFile(rel: string): string {
    const target = tempDir();
    mkdirSync(path.dirname(path.join(target, rel)), { recursive: true });
    writeFileSync(path.join(target, rel), `require('fs').mkdirSync(${JSON.stringify(path.join(target, 'ran.marker'))});`);
    return target;
  }

  const ABSOLUTE_FILE = 'with space/bin/aidlc-hook.js';
  const CHECKED: Array<{ name: string; file: string; command: (target: string) => string }> = [
    { name: 'the absolute spelling', file: ABSOLUTE_FILE, command: (target) => `node "${target.replace(/\\/g, '/')}/${ABSOLUTE_FILE}"` },
    { name: 'node bin/aidlc-hook.js', file: 'bin/aidlc-hook.js', command: () => 'node bin/aidlc-hook.js' },
    { name: LOCAL, file: 'node_modules/aidlc/bin/aidlc-hook.js', command: () => LOCAL },
    { name: 'the npx text', file: 'node_modules/aidlc/bin/aidlc-hook.js', command: () => NPX },
  ];

  for (const { name, file, command } of CHECKED) {
    test(`acceptance 6: ${name} with its file present reports ok and the file does not run [R5]`, async () => {
      const target = withPlantedFile(file);
      wired(command(target), target);
      assert.equal(await doctorLine(target), `ok: ${command(target)}`);
      assert.equal(existsSync(path.join(target, 'ran.marker')), false);
    });

    test(`acceptance 6: ${name} with its file missing, or a directory in its place, reports the FAILED text [R5]`, async () => {
      const missing = tempDir();
      wired(command(missing), missing);
      assert.equal(await doctorLine(missing), `FAILED: every guard is off until this command runs: ${command(missing)}`);
      const directory = tempDir();
      mkdirSync(path.join(directory, file), { recursive: true });
      wired(command(directory), directory);
      assert.equal(await doctorLine(directory), `FAILED: every guard is off until this command runs: ${command(directory)}`);
    });
  }

  test('acceptance 6: a working dispatcher reports ok [R5]', async () => {
    assert.equal(await doctorLine(wired(ABSOLUTE)), `ok: ${ABSOLUTE}`);
  });

  test('acceptance 6: in a linked worktree a relative dispatcher file present only in the main checkout reports FAILED [R5]', async () => {
    const main = wired('node bin/aidlc-hook.js');
    const git = (...args: string[]): void => {
      const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: main, encoding: 'utf8', windowsHide: true });
      assert.equal(r.status, 0, r.stderr);
    };
    git('init', '-q');
    git('add', '.claude');
    git('commit', '-qm', 'settings');
    mkdirSync(path.join(main, 'bin'));
    writeFileSync(path.join(main, 'bin', 'aidlc-hook.js'), '');
    const linked = path.join(tempDir(), 'linked');
    git('worktree', 'add', '-q', linked);
    assert.equal(await doctorLine(main), 'ok: node bin/aidlc-hook.js');
    assert.equal(await doctorLine(linked), 'FAILED: every guard is off until this command runs: node bin/aidlc-hook.js');
  });

  test('acceptance 6: no settings file, or one that does not parse, reports not wired [R5]', async () => {
    assert.equal(await doctorLine(tempDir()), 'not wired');
    assert.equal(await doctorLine(targetWithSettings('{ not json')), 'not wired');
  });

  test('acceptance 6: a hook command that is not a string reports not wired and doctor keeps exit 0 [R5]', async () => {
    for (const command of [['node "/a/bin/aidlc-hook.js"'], 5, null]) {
      assert.equal(await doctorLine(targetWithSettings({ hooks: { PreToolUse: [{ hooks: [{ type: 'command', command }] }] } })), 'not wired', JSON.stringify(command));
    }
  });

  test('acceptance 6: a foreign hook, or an absolute dispatcher with & in its path, reports not wired and runs nothing [R5]', async () => {
    const ampersand = `node "${tempDir().replace(/\\/g, '/')}/x&mkdir ran.marker&/bin/aidlc-hook.js"`;
    for (const command of ['mkdir ran.marker', ampersand]) {
      const target = wired(command);
      // child (R1, the output bin/aidlc.js prints): this case checks the hookCommand line printed through bin/aidlc.js.
      const line = await doctorLine(target, true);
      assert.equal(existsSync(path.join(target, 'ran.marker')), false, `ran: ${command}`);
      assert.equal(line, 'not wired', command);
    }
  });

  test('acceptance 6: src/probes/hook-wiring.ts imports no node:child_process [R5]', () => {
    assert.doesNotMatch(readFileSync(path.join(root, 'src', 'probes', 'hook-wiring.ts'), 'utf8'), /child_process/);
  });
});

test('T1-INIT-HOOK-PATH acceptance 7: OPERATIONS and the CHANGELOG hold the exact texts [R6] [R7]', () => {
  const paragraph = 'On a repository with no aidlc package, neither installed under `node_modules/aidlc` nor named in `package.json` (cards T1-INIT-HOOK-PATH and T1-INIT-HOOK-LOCAL), `aidlc init` without `--no-hooks` writes the hook command as `node "<path>/bin/aidlc-hook.js"`, the absolute path of the CLI that ran it, when that CLI holds `bin/aidlc-hook.js` and its path holds no character the command cannot carry, because `npx --no-install aidlc hook auto` exits 1 there and a hook that exits 1 does not stop a tool call. The path holds on one machine only, so init writes these hook entries to `.claude/settings.local.json`, adds that file to the target\'s `.gitignore` when no line names it, and removes every aidlc dispatcher entry from `.claude/settings.json`, an absolute one written by an earlier init included; Claude Code reads the hook entries of both files. Each person who works in the repository runs `aidlc init` once: until then no dispatcher is wired on that machine and `aidlc doctor` prints `not wired` on the `hookCommand` line, and after the CLI\'s checkout moves it prints `FAILED` until `aidlc init` runs again. When init writes any other hook command, it removes an aidlc dispatcher entry left in `.claude/settings.local.json`.';
  const lines = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').split(/\r?\n/);
  const powerShell = lines.findIndex((l) => l.startsWith('A PowerShell tool call is under the same rule'));
  assert.ok(lines.indexOf(paragraph) > powerShell && powerShell >= 0, `docs/OPERATIONS.md states, after the PowerShell paragraph: ${paragraph}`);

  const entry = '- T1-INIT-HOOK-PATH (bugfix): `aidlc init` on a repository with no Node package writes the hook command as `node "<path>/bin/aidlc-hook.js"` with the absolute path of the running CLI, because `npx --no-install aidlc hook auto` exits 1 there and leaves every guard off. A matcher entry holds the dispatcher once, and `aidlc doctor` gains a `hookCommand` line that checks the file of the wired dispatcher, starts no process, and reports `ok`, `FAILED` or `not wired`.';
  const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  const unreleased = changelogSince010(changelog);
  assert.ok(unreleased.includes(entry), `CHANGELOG Unreleased states: ${entry}`);
});

test('T0-HOOK-START-BLOCK acceptance 2: a kept PreToolUse dispatcher gains onFailure block in the shared and the local file, and a second init changes no byte [R3] [R4] [R5]', () => {
  const NPX_TIMED = { type: 'command', command: NPX, timeout: 30 };
  const STOP = [{ hooks: [{ type: 'command', command: NPX }] }];
  const shared = targetWithSettings({ hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [FOREIGN_A, NPX_TIMED] }], Stop: STOP } });
  const local = targetWithSettings({ hooks: { PreToolUse: [{ matcher: NEW_MATCHER, hooks: [{ type: 'command', command: ABSOLUTE }] }] } }, tempDir(), LOCAL_FILE);
  const ROWS = [
    { name: 'shared', target: shared, hookEntry: undefined, file: undefined, expected: [{ matcher: NEW_MATCHER, hooks: [FOREIGN_A, { ...NPX_TIMED, onFailure: 'block' }] }] },
    { name: 'local', target: local, hookEntry: HOOK_ENTRY, file: LOCAL_FILE, expected: [{ matcher: NEW_MATCHER, hooks: [{ type: 'command', command: ABSOLUTE, onFailure: 'block' }] }] },
  ];
  for (const row of ROWS) {
    init.initProject({ target: row.target, hookEntry: row.hookEntry });
    assert.deepEqual(hooksOf(row.target, row.file)['PreToolUse'], row.expected, row.name);
    if (row.file === undefined) assert.deepEqual(hooksOf(row.target)['Stop'], STOP, row.name);
    const files = [settingsFile(row.target), settingsFile(row.target, LOCAL_FILE)].filter((f) => existsSync(f));
    const first = files.map(readText);
    init.initProject({ target: row.target, hookEntry: row.hookEntry });
    assert.deepEqual(files.map(readText), first, row.name);
  }
});
