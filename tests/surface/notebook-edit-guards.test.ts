import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_HOOK_CONFIG, protectPaths, protectTests, runHook, secretsGuard, type HookConfig, type HookEvent, type HookName, type HookResult } from '../../src/hooks/index.ts';
import { dispatchHook, hookNamesFor } from '../../src/hooks/entry.ts';
import { initProject } from '../../src/scaffold/init.ts';
import { tmpDir } from '../infra/helpers.ts';
import { fragmentEntry } from '../infra/changelog.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MATCHER = 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit';
const OLD_MATCHER = 'Bash|PowerShell|Edit|Write|MultiEdit';
const TEMPLATE_COMMAND = 'npx --no-install aidlc hook auto';
const FROZEN = 'notebooks/frozen\\.ipynb';
/** A private-key header, joined at run time so no file holds it as one literal. */
const KEY_HEADER = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
const CONFIG: Required<HookConfig> = { ...DEFAULT_HOOK_CONFIG, frozenPaths: [FROZEN] };

type Entry = { matcher?: string; hooks: Array<{ type: string; command: string }> };
type Case = { rel: string; source: string; fixTask?: boolean; editMode?: string | null };

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** A cwd whose `aidlc.config.json` freezes the notebook (or holds `config` as text), and an env built here. */
function workspace(config?: string, fixTask = false): { cwd: string; env: NodeJS.ProcessEnv } {
  const cwd = tmpDir('aidlc-notebook-');
  dirs.push(cwd);
  writeFileSync(path.join(cwd, 'aidlc.config.json'), config ?? JSON.stringify({ hooks: { frozenPaths: [FROZEN] } }));
  const env: NodeJS.ProcessEnv = { PATH: process.env['PATH'], AIDLC_STATE_DIR: path.join(cwd, 'state') };
  if (fixTask) env['AIDLC_FIX_TASK'] = 'T0-FIX';
  return { cwd, env };
}

function notebook(cwd: string, c: Case): HookEvent {
  const input: Record<string, unknown> = { notebook_path: path.join(cwd, c.rel), new_source: c.source, cell_id: 'cell-1', cell_type: 'code' };
  if (c.editMode !== null) input['edit_mode'] = c.editMode ?? 'replace';
  return { hook_event_name: 'PreToolUse', tool_name: 'NotebookEdit', tool_input: input };
}

function write(cwd: string, c: Case): HookEvent {
  return { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: path.join(cwd, c.rel), content: c.source } };
}

function reason(r: HookResult): string {
  const parsed = JSON.parse(r.stdout ?? '{}') as { hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string } };
  assert.equal(parsed.hookSpecificOutput?.permissionDecision, 'deny', JSON.stringify(r));
  return parsed.hookSpecificOutput?.permissionDecisionReason ?? '';
}

const KEY: Case = { rel: 'notes/a.ipynb', source: `x = """${KEY_HEADER}"""` };
const FROZEN_CASE: Case = { rel: 'notebooks/frozen.ipynb', source: 'print(1)' };
const TEST_CASE: Case = { rel: 'tests/nb.ipynb', source: 'print(1)', fixTask: true };
const SECRET_FILE: Case = { rel: '.secrets/nb.ipynb', source: 'print(1)' };

/** Case 3: N and W through `dispatchHook` give the same result. */
function dispatchBoth(c: Case): { n: HookResult; w: HookResult; cwd: string } {
  const { cwd, env } = workspace(undefined, c.fixTask);
  const n = dispatchHook(notebook(cwd, c), { cwd, env });
  const w = dispatchHook(write(cwd, c), { cwd, env });
  assert.deepEqual(n, w);
  return { n, w, cwd };
}

describe('T0-NOTEBOOK-EDIT-GUARDS: wiring', () => {
  test('acceptance 1: .claude/settings.json holds one PreToolUse entry whose matcher names NotebookEdit [R1]', () => {
    const entries = (JSON.parse(readFileSync(path.join(root, '.claude', 'settings.json'), 'utf8')) as { hooks: Record<string, Entry[]> }).hooks['PreToolUse']!;
    assert.deepEqual(entries.map((e) => e.matcher), [MATCHER]);
  });

  test('acceptance 1: templates/claude/settings.json holds one PreToolUse entry whose matcher names NotebookEdit [R1]', () => {
    const entries = (JSON.parse(readFileSync(path.join(root, 'templates', 'claude', 'settings.json'), 'utf8')) as { hooks: Record<string, Entry[]> }).hooks['PreToolUse']!;
    assert.deepEqual(entries.map((e) => e.matcher), [MATCHER]);
  });

  test('acceptance 2: a NotebookEdit event selects the guards of a Write [R2]', () => {
    assert.deepEqual(hookNamesFor({ hook_event_name: 'PreToolUse', tool_name: 'NotebookEdit' }), ['protect-paths', 'secrets-guard', 'protect-tests']);
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: dispatchHook decides a NotebookEdit as the same Write', () => {
  test('acceptance 3 (a): a private key in new_source is denied [R4] [R5]', () => {
    assert.ok(reason(dispatchBoth(KEY).n).startsWith('Blocked: content looks like a private key.'));
  });

  test('acceptance 3 (b): a frozen notebook_path is denied [R3] [R5]', () => {
    assert.ok(reason(dispatchBoth(FROZEN_CASE).n).startsWith('FROZEN: '));
  });

  test('acceptance 3 (c): a test notebook_path during a fix task is denied [R3] [R5]', () => {
    assert.ok(reason(dispatchBoth(TEST_CASE).n).startsWith('A fix task is active ("T0-FIX")'));
  });

  test('acceptance 3 (d): a .secrets/ notebook_path is denied with the quoted path [R3] [R5]', () => {
    const { n, cwd } = dispatchBoth(SECRET_FILE);
    assert.ok(reason(n).startsWith(`Writing to ${JSON.stringify(path.join(cwd, SECRET_FILE.rel))}`));
  });

  test('acceptance 3 (e): a plain notebook during a fix task passes [R5]', () => {
    assert.deepEqual(dispatchBoth({ rel: 'notes/a.ipynb', source: 'print(1)', fixTask: true }).n, { exitCode: 0 });
  });

  test('acceptance 3 (f): a private key in new_source with edit_mode insert is denied [R4]', () => {
    assert.ok(reason(dispatchBoth({ ...KEY, editMode: 'insert' }).n).startsWith('Blocked: content looks like a private key.'));
  });

  test('acceptance 3 (g): a private key in new_source with edit_mode delete is denied [R4]', () => {
    assert.ok(reason(dispatchBoth({ ...KEY, editMode: 'delete' }).n).startsWith('Blocked: content looks like a private key.'));
  });

  test('acceptance 3 (h): a private key in new_source with no edit_mode is denied [R4]', () => {
    assert.ok(reason(dispatchBoth({ ...KEY, editMode: null }).n).startsWith('Blocked: content looks like a private key.'));
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: runHook and the exported guards', () => {
  const viaRunHook = (name: HookName, c: Case): void => {
    const { cwd, env } = workspace(undefined, c.fixTask);
    const n = runHook(name, notebook(cwd, c), { cwd, env });
    assert.deepEqual(n, runHook(name, write(cwd, c), { cwd, env }));
    reason(n);
  };

  test('acceptance 4: runHook secrets-guard denies case 3 (a) as the Write [R4] [R5]', () => viaRunHook('secrets-guard', KEY));
  test('acceptance 4: runHook protect-paths denies case 3 (b) as the Write [R3] [R5]', () => viaRunHook('protect-paths', FROZEN_CASE));
  test('acceptance 4: runHook protect-tests denies case 3 (c) as the Write [R3] [R5]', () => viaRunHook('protect-tests', TEST_CASE));
  test('acceptance 4: runHook secrets-guard denies case 3 (d) as the Write [R3] [R5]', () => viaRunHook('secrets-guard', SECRET_FILE));

  test('acceptance 4: secretsGuard denies case 3 (a) as the Write [R4] [R5]', () => {
    const { cwd } = workspace();
    const n = secretsGuard(notebook(cwd, KEY));
    assert.deepEqual(n, secretsGuard(write(cwd, KEY)));
    reason(n);
  });

  test('acceptance 4: protectPaths denies case 3 (b) as the Write [R3] [R5]', () => {
    const { cwd } = workspace();
    const n = protectPaths(notebook(cwd, FROZEN_CASE), CONFIG);
    assert.deepEqual(n, protectPaths(write(cwd, FROZEN_CASE), CONFIG));
    reason(n);
  });

  test('acceptance 4: protectTests denies case 3 (c) as the Write [R3] [R5]', () => {
    const { cwd, env } = workspace(undefined, true);
    const n = protectTests(notebook(cwd, TEST_CASE), cwd, env, CONFIG);
    assert.deepEqual(n, protectTests(write(cwd, TEST_CASE), cwd, env, CONFIG));
    reason(n);
  });

  test('acceptance 4: secretsGuard denies case 3 (d) as the Write [R3] [R5]', () => {
    const { cwd } = workspace();
    const n = secretsGuard(notebook(cwd, SECRET_FILE));
    assert.deepEqual(n, secretsGuard(write(cwd, SECRET_FILE)));
    reason(n);
  });

  const arrayPath = (cwd: string, c: Case): HookEvent => {
    const n = notebook(cwd, c);
    return { ...n, tool_input: { ...n.tool_input, notebook_path: [path.join(cwd, c.rel)] } };
  };

  test('acceptance 4: protectPaths ignores a notebook_path that is an array [R3]', () => {
    const { cwd } = workspace(undefined, true);
    assert.deepEqual(protectPaths(arrayPath(cwd, FROZEN_CASE), CONFIG), { exitCode: 0 });
  });

  test('acceptance 4: protectTests ignores a notebook_path that is an array [R3]', () => {
    const { cwd, env } = workspace(undefined, true);
    assert.deepEqual(protectTests(arrayPath(cwd, TEST_CASE), cwd, env, CONFIG), { exitCode: 0 });
  });

  test('acceptance 4: secretsGuard ignores a notebook_path that is an array [R3]', () => {
    const { cwd } = workspace(undefined, true);
    assert.deepEqual(secretsGuard(arrayPath(cwd, SECRET_FILE)), { exitCode: 0 });
  });

  test('acceptance 4: secretsGuard ignores a new_source that is an array [R4]', () => {
    const { cwd } = workspace(undefined, true);
    const n = notebook(cwd, { rel: 'notes/a.ipynb', source: '' });
    assert.deepEqual(secretsGuard({ ...n, tool_input: { ...n.tool_input, new_source: [KEY_HEADER] } }), { exitCode: 0 });
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: each process entry', () => {
  /** One spawn: the env holds only PATH, SystemRoot and what the case sets. */
  const spawnEntry = (args: string[], cwd: string, env: NodeJS.ProcessEnv, event: HookEvent) => {
    const childEnv: NodeJS.ProcessEnv = { PATH: process.env['PATH'], SystemRoot: process.env['SystemRoot'], ...env };
    return spawnSync(process.execPath, args, { cwd, env: childEnv, input: JSON.stringify(event), encoding: 'utf8', windowsHide: true });
  };
  const expectSame = (args: string[], c: Case, inProcess: (w: HookEvent, cwd: string, env: NodeJS.ProcessEnv) => HookResult): void => {
    const { cwd, env } = workspace(undefined, c.fixTask);
    const expected = inProcess(write(cwd, c), cwd, env);
    reason(expected);
    const r = spawnEntry(args, cwd, env, notebook(cwd, c));
    assert.equal(r.stderr, '');
    assert.equal(r.status, 0);
    assert.equal(r.stdout, `${expected.stdout}\n`);
  };
  const hookBin = path.join(root, 'bin', 'aidlc-hook.js');
  const cliBin = path.join(root, 'bin', 'aidlc.js');

  test('acceptance 5 (a): node bin/aidlc-hook.js denies case 3 (a) as dispatchHook on the Write [R5]', () => {
    expectSame([hookBin], KEY, (w, cwd, env) => dispatchHook(w, { cwd, env }));
  });

  test('acceptance 5 (b): aidlc hook auto denies case 3 (c) as dispatchHook on the Write [R5]', () => {
    expectSame([cliBin, 'hook', 'auto'], TEST_CASE, (w, cwd, env) => dispatchHook(w, { cwd, env }));
  });

  test('acceptance 5 (c): aidlc hook protect-paths denies case 3 (b) as runHook on the Write [R5]', () => {
    expectSame([cliBin, 'hook', 'protect-paths'], FROZEN_CASE, (w, cwd, env) => runHook('protect-paths', w, { cwd, env }));
  });

  test('acceptance 5 (d): aidlc hook secrets-guard denies case 3 (d) as runHook on the Write [R5]', () => {
    expectSame([cliBin, 'hook', 'secrets-guard'], SECRET_FILE, (w, cwd, env) => runHook('secrets-guard', w, { cwd, env }));
  });

  test('acceptance 5 (e): aidlc hook protect-tests denies case 3 (c) as runHook on the Write [R5]', () => {
    expectSame([cliBin, 'hook', 'protect-tests'], TEST_CASE, (w, cwd, env) => runHook('protect-tests', w, { cwd, env }));
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: a config that cannot be used', () => {
  const PLAIN: Case = { rel: 'notes/a.ipynb', source: 'print(1)' };

  test('acceptance 6 (a): dispatchHook denies a notebook other than the config as the Write [R3] [R5]', () => {
    const { cwd, env } = workspace('{ not json');
    const n = dispatchHook(notebook(cwd, PLAIN), { cwd, env });
    assert.deepEqual(n, dispatchHook(write(cwd, PLAIN), { cwd, env }));
    const text = reason(n);
    assert.ok(text.startsWith('Editing a file other than '), text);
    assert.ok(text.includes('since the protect-paths guard cannot read hooks.frozenPaths'), text);
  });

  test('acceptance 6 (b): runHook protect-tests denies a notebook during a fix task as the Write [R3] [R5]', () => {
    const { cwd, env } = workspace('{ not json', true);
    const n = runHook('protect-tests', notebook(cwd, PLAIN), { cwd, env });
    assert.deepEqual(n, runHook('protect-tests', write(cwd, PLAIN), { cwd, env }));
    assert.ok(reason(n).includes('since the protect-tests guard cannot read hooks.testPathPatterns'), JSON.stringify(n));
  });

  test('acceptance 6 (c): a notebook_path that is the config file passes, as the Write does [R3] [R5]', () => {
    const { cwd, env } = workspace('{ not json');
    const c: Case = { rel: 'aidlc.config.json', source: '{}' };
    assert.deepEqual(dispatchHook(write(cwd, c), { cwd, env }), { exitCode: 0 });
    assert.deepEqual(dispatchHook(notebook(cwd, c), { cwd, env }), { exitCode: 0 });
  });

  test('acceptance 6 (d): a notebook_path and new_source that are no strings pass, as the Write does [R3] [R5]', () => {
    const { cwd, env } = workspace('{ not json');
    const w: HookEvent = { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: 42, content: ['x'] } };
    const n: HookEvent = { hook_event_name: 'PreToolUse', tool_name: 'NotebookEdit', tool_input: { notebook_path: 42, new_source: ['x'] } };
    assert.deepEqual(dispatchHook(w, { cwd, env }), { exitCode: 0 });
    assert.deepEqual(dispatchHook(n, { cwd, env }), { exitCode: 0 });
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: each process entry under a config that cannot be used', () => {
  const PLAIN: Case = { rel: 'notes/a.ipynb', source: 'print(1)' };
  const hookBin = path.join(root, 'bin', 'aidlc-hook.js');
  const cliBin = path.join(root, 'bin', 'aidlc.js');
  /** N and W spawned through one entry, each with an env built at the call; their exit code, stdout and stderr are equal, and the reason is returned. */
  const spawnBoth = (args: string[], c: Case): string => {
    const { cwd, env } = workspace('{ not json', c.fixTask);
    const run = (event: HookEvent) => {
      const childEnv: NodeJS.ProcessEnv = { PATH: process.env['PATH'], SystemRoot: process.env['SystemRoot'], ...env };
      const r = spawnSync(process.execPath, args, { cwd, env: childEnv, input: JSON.stringify(event), encoding: 'utf8', windowsHide: true });
      return { status: r.status, stdout: r.stdout, stderr: r.stderr };
    };
    const n = run(notebook(cwd, c));
    assert.deepEqual(n, run(write(cwd, c)));
    assert.equal(n.status, 0);
    assert.equal(n.stderr, '');
    return reason({ exitCode: 0, stdout: n.stdout.replace(/\n$/, '') });
  };

  test('acceptance 5/6: node bin/aidlc-hook.js denies a notebook other than the config as the Write [R5]', () => {
    const text = spawnBoth([hookBin], PLAIN);
    assert.ok(text.startsWith('Editing a file other than ') && text.includes('since the protect-paths guard cannot read hooks.frozenPaths'), text);
  });

  test('acceptance 5/6: aidlc hook auto denies a notebook other than the config as the Write [R5]', () => {
    const text = spawnBoth([cliBin, 'hook', 'auto'], PLAIN);
    assert.ok(text.startsWith('Editing a file other than ') && text.includes('since the protect-paths guard cannot read hooks.frozenPaths'), text);
  });

  test('acceptance 5/6: aidlc hook protect-paths denies a notebook other than the config as the Write [R5]', () => {
    const text = spawnBoth([cliBin, 'hook', 'protect-paths'], PLAIN);
    assert.ok(text.startsWith('Editing a file other than ') && text.includes('since the protect-paths guard cannot read hooks.frozenPaths'), text);
  });

  test('acceptance 5/6: aidlc hook secrets-guard denies a .secrets/ notebook_path as the Write [R5]', () => {
    const text = spawnBoth([cliBin, 'hook', 'secrets-guard'], SECRET_FILE);
    assert.ok(text.startsWith('Writing to ') && text.includes('.secrets'), text);
  });

  test('acceptance 5/6: aidlc hook protect-tests denies a notebook during a fix task as the Write [R5]', () => {
    const text = spawnBoth([cliBin, 'hook', 'protect-tests'], { ...PLAIN, fixTask: true });
    assert.ok(text.startsWith('Editing a file other than ') && text.includes('since the protect-tests guard cannot read hooks.testPathPatterns'), text);
  });

  test('acceptance 5/6: runHook protect-paths denies a notebook other than the config as the Write [R5]', () => {
    const { cwd, env } = workspace('{ not json');
    const n = runHook('protect-paths', notebook(cwd, PLAIN), { cwd, env });
    assert.deepEqual(n, runHook('protect-paths', write(cwd, PLAIN), { cwd, env }));
    assert.ok(reason(n).includes('since the protect-paths guard cannot read hooks.frozenPaths'), JSON.stringify(n));
  });

  test('acceptance 5/6: runHook secrets-guard denies a .secrets/ notebook_path as the Write [R5]', () => {
    const { cwd, env } = workspace('{ not json');
    const n = runHook('secrets-guard', notebook(cwd, SECRET_FILE), { cwd, env });
    assert.deepEqual(n, runHook('secrets-guard', write(cwd, SECRET_FILE), { cwd, env }));
    assert.ok(reason(n).startsWith(`Writing to ${JSON.stringify(path.join(cwd, SECRET_FILE.rel))}`), JSON.stringify(n));
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: an event with both path fields', () => {
  const both = (cwd: string, file: string, nb: string): HookEvent => ({
    hook_event_name: 'PreToolUse',
    tool_name: 'Write',
    tool_input: { file_path: path.join(cwd, file), notebook_path: path.join(cwd, nb), content: 'print(1)' },
  });

  test('acceptance 7 (a): protect-paths denies a frozen notebook_path beside a plain file_path [R3]', () => {
    const { cwd, env } = workspace();
    assert.ok(reason(runHook('protect-paths', both(cwd, 'notes/a.py', 'notebooks/frozen.ipynb'), { cwd, env })).startsWith('FROZEN: '));
  });

  test('acceptance 7 (b): protect-paths denies a frozen file_path beside a plain notebook_path [R3]', () => {
    const { cwd, env } = workspace();
    assert.ok(reason(runHook('protect-paths', both(cwd, 'notebooks/frozen.ipynb', 'notes/a.ipynb'), { cwd, env })).startsWith('FROZEN: '));
  });

  test('acceptance 7 (c): secrets-guard names a .secrets/ notebook_path beside a plain file_path [R3]', () => {
    const { cwd, env } = workspace();
    const text = reason(runHook('secrets-guard', both(cwd, 'notes/a.py', '.secrets/nb.ipynb'), { cwd, env }));
    assert.ok(text.startsWith(`Writing to ${JSON.stringify(path.join(cwd, '.secrets/nb.ipynb'))}`), text);
  });

  test('acceptance 7 (d): secrets-guard names the .env file_path first [R3]', () => {
    const { cwd, env } = workspace();
    const text = reason(runHook('secrets-guard', both(cwd, '.env', '.secrets/nb.ipynb'), { cwd, env }));
    assert.ok(text.startsWith(`Writing to ${JSON.stringify(path.join(cwd, '.env'))}`), text);
  });

  test('acceptance 7 (e): protect-tests denies a tests/ notebook_path beside a src/ file_path during a fix task [R3]', () => {
    const { cwd, env } = workspace(undefined, true);
    assert.ok(reason(runHook('protect-tests', both(cwd, 'src/a.ts', 'tests/nb.ipynb'), { cwd, env })).startsWith('A fix task is active ("T0-FIX")'));
  });

  test('acceptance 7 (f): under an unusable config protect-paths denies a notebook_path beside the config file_path [R3]', () => {
    const { cwd, env } = workspace('{ not json');
    assert.ok(reason(runHook('protect-paths', both(cwd, 'aidlc.config.json', 'notes/a.ipynb'), { cwd, env })).startsWith('Editing a file other than '));
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: aidlc init moves the dispatcher onto the new matcher', () => {
  const targetWith = (hooks: Entry['hooks']): string => {
    const target = tmpDir('aidlc-notebook-init-');
    dirs.push(target);
    mkdirSync(path.join(target, '.claude'));
    const settings = path.join(target, '.claude', 'settings.json');
    writeFileSync(settings, JSON.stringify({ hooks: { PreToolUse: [{ matcher: OLD_MATCHER, hooks }] } }));
    return settings;
  };
  const preToolUse = (settings: string): Entry[] => (JSON.parse(readFileSync(settings, 'utf8')) as { hooks: Record<string, Entry[]> }).hooks['PreToolUse']!;

  test('acceptance 8 (a): an old-matcher entry holding only the dispatcher becomes one new-matcher entry [R7]', () => {
    const settings = targetWith([{ type: 'command', command: TEMPLATE_COMMAND }]);
    initProject({ target: path.dirname(path.dirname(settings)) });
    assert.deepEqual(preToolUse(settings), [{ matcher: MATCHER, hooks: [{ type: 'command', command: TEMPLATE_COMMAND, onFailure: 'block' }] }]);
  });

  test('acceptance 8 (b): a foreign hook stays on the old matcher, the dispatcher moves, and a second init changes no byte [R7]', () => {
    const foreign = { type: 'command', command: 'my-existing-gate' };
    const settings = targetWith([{ type: 'command', command: TEMPLATE_COMMAND }, foreign]);
    const target = path.dirname(path.dirname(settings));
    initProject({ target });
    assert.deepEqual(preToolUse(settings), [
      { matcher: OLD_MATCHER, hooks: [foreign] },
      { matcher: MATCHER, hooks: [{ type: 'command', command: TEMPLATE_COMMAND, onFailure: 'block' }] },
    ]);
    const first = readFileSync(settings, 'utf8');
    initProject({ target });
    assert.equal(readFileSync(settings, 'utf8'), first);
  });
});

describe('T0-NOTEBOOK-EDIT-GUARDS: docs and changelog texts', () => {
  const operations = () => readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8');
  const readmeLines = () => readFileSync(path.join(root, 'README.md'), 'utf8').split(/\r?\n/);

  test('acceptance 9: OPERATIONS Hooks names the matcher with NotebookEdit [R8]', () => {
    assert.ok(operations().includes('(matcher `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit`)'));
  });

  test('acceptance 9: OPERATIONS protect-paths row names NotebookEdit [R8]', () => {
    assert.ok(operations().includes('| `protect-paths` | PreToolUse Edit, Write, MultiEdit, NotebookEdit, Bash, PowerShell | the file path or a write-verb command matches `hooks.frozenPaths`; a read-only command is deferred with a note |'));
  });

  test('acceptance 9: OPERATIONS secrets-guard row names NotebookEdit [R8]', () => {
    assert.ok(operations().includes('| `secrets-guard` | PreToolUse Edit, Write, MultiEdit, NotebookEdit, Bash, PowerShell | content looks like a credential (Anthropic, OpenAI, AWS, GitHub, Slack keys, private keys, inline password assignments) or the target is a secret file (`.env` except `.env.example`, `.pem`, `.key`, `id_rsa`, `.secrets/`) |'));
  });

  test('acceptance 9: OPERATIONS protect-tests row names NotebookEdit [R8]', () => {
    assert.ok(operations().includes('| `protect-tests` | PreToolUse Edit, Write, MultiEdit, NotebookEdit | a fix-task marker is active (`AIDLC_FIX_TASK` or `.aidlc/fix-task`) and the path matches `hooks.testPathPatterns` |'));
  });

  test('acceptance 9: OPERATIONS heartbeat paragraph names the matcher with NotebookEdit [R8]', () => {
    assert.ok(operations().includes('in this repository that is `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit`, so Read, Grep, Glob and MCP calls renew nothing.'));
  });

  test('acceptance 9: OPERATIONS has the NotebookEdit paragraph right after the T1-PS-GUARD-WIRE paragraph [R8]', () => {
    const paragraphs = operations().split(/\r?\n\r?\n/);
    const i = paragraphs.findIndex((p) => p.startsWith('A PowerShell tool call is under the same rule as a Bash call'));
    assert.ok(i >= 0);
    assert.equal(
      paragraphs[i + 1],
      'A NotebookEdit tool call (card T0-NOTEBOOK-EDIT-GUARDS, issue 625) runs `protect-paths`, `secrets-guard` and `protect-tests`, and each decides it as a Write of its `new_source` to its `notebook_path`, with the reason that Write gets; `new_source` is read whatever `edit_mode` holds. The three guards read both `file_path` and `notebook_path` of an event, each when it is a string, and decide on a path in either field as on a `file_path`; while the config cannot be used, `protect-paths`, and `protect-tests` while a fix task is active, let an edit through only when every path it names is the config file. `aidlc init` run again on a repository wired before this card moves the dispatcher onto the new matcher and leaves a foreign hook on the old one.',
    );
    assert.ok(readFileSync(path.join(root, 'docs', 'archive', 'operations-hook-history.md'), 'utf8').includes('Before this card the dispatcher selected no guard for a NotebookEdit, the matcher did not name it, and no guard read `notebook_path` or `new_source`.'), 'the hook history keeps the sentence');
  });

  test('acceptance 9: README protect-paths row names NotebookEdit [R9]', () => {
    assert.ok(readmeLines().includes('| `protect-paths` | `PreToolUse`: Bash, PowerShell, Edit, Write, MultiEdit, NotebookEdit | an edit of a frozen path (`hooks.frozenPaths`), or a command that writes one |'));
  });

  test('acceptance 9: README protect-tests row names NotebookEdit [R9]', () => {
    assert.ok(readmeLines().includes('| `protect-tests` | `PreToolUse`: Edit, Write, MultiEdit, NotebookEdit | an edit of a test file while a fix task is active |'));
  });

  test('acceptance 9: README secrets-guard row names NotebookEdit [R9]', () => {
    assert.ok(readmeLines().includes('| `secrets-guard` | `PreToolUse`: Bash, PowerShell, Edit, Write, MultiEdit, NotebookEdit | a write to a secret file such as `.env` or a `.pem` key, or text that holds a credential |'));
  });

  test('acceptance 9: the changelog fragment holds the entry [R10]', () => {
    assert.equal(
      fragmentEntry(root, 'T0-NOTEBOOK-EDIT-GUARDS'),
      '- T0-NOTEBOOK-EDIT-GUARDS (bugfix, issue 625): a NotebookEdit tool call now runs `protect-paths`, `secrets-guard` and `protect-tests` through the `PreToolUse` matcher `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit` of both settings files, and each decides it as a Write of its `new_source` to its `notebook_path`; before, no guard decided it. `aidlc init` moves the dispatcher of a repository wired before onto the new matcher.',
    );
  });
});
