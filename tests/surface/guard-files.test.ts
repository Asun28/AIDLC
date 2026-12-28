// Card T0-HOOK-GUARD-FILES (issue 1551): protect-paths refuses an edit of the files that wire or hold the guards in the main checkout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, linkSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { dispatchHook } from '../../src/hooks/entry.ts';
import { git, tmpDir } from '../infra/helpers.ts';

const PASS = { exitCode: 0 };
const WIRING = ['aidlc.config.json', '.claude/settings.json', '.claude/settings.local.json', 'node_modules/aidlc/dist/config.js', '.git/hooks/commit-msg', '.git/config', '.aidlc/fix-task',
  '.git/hooks/A_MSG', '.git/worktrees/wt/hooks/A_MSG', '.git/a-MSG', '.git/MSGS', '.git/..config'];
const SOURCES = ['bin/aidlc-hook.js', 'bin/resolve-entry.js', 'bin/hook-load-failure.js', 'src/hooks/index.ts', 'dist/hooks/entry.js'];

/** A repository that tracks `files`, with a linked worktree beside it. */
function checkout(...files: string[]): { root: string; worktree: string } {
  const root = path.join(tmpDir('aidlc-guard-files-'), 'repo');
  const worktree = path.join(root, '..', 'wt');
  for (const file of ['src/app.ts', ...files]) {
    mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
    writeFileSync(path.join(root, file), '{}\n');
  }
  for (const args of [['init', '-q'], ['add', '-A'], ['commit', '-q', '-m', 'first'], ['worktree', 'add', '-q', worktree]]) git(root, args);
  return { root, worktree };
}

const edit = (cwd: string, file: string, env: NodeJS.ProcessEnv = {}, key = 'file_path') =>
  dispatchHook({ hook_event_name: 'PreToolUse', tool_name: key === 'file_path' ? 'Edit' : 'NotebookEdit', tool_input: { [key]: file } }, { cwd, env: { PATH: process.env['PATH'], ...env } });

/** The refusal of the file with the real path `file`. */
const refused = (file: string) => {
  const reason = `GUARD: ${JSON.stringify(file)} wires or holds the hook guards of the main checkout, or is git data or loop state there, so a session does not edit it. Change it on a card branch in its worktree, or ask the owner to make the edit. Loop state changes through \`aidlc\` commands.`;
  return { exitCode: 0, stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }) };
};

test('T0-HOOK-GUARD-FILES acceptance 1: an edit of a guard file of the main checkout is refused from every cwd, and the same file of a linked worktree passes', () => {
  const { root, worktree } = checkout('aidlc.config.json', ...SOURCES);
  for (const file of [...WIRING, ...SOURCES]) {
    for (const cwd of [root, path.join(root, 'src'), worktree]) assert.deepEqual(edit(cwd, path.join(root, file)), refused(path.join(root, file)), `${file} from ${cwd}`);
    if (!/^\.(git|aidlc)\//.test(file)) for (const cwd of [root, worktree]) assert.deepEqual(edit(cwd, path.join(worktree, file)), PASS, `${file} of the worktree from ${cwd}`);
  }
  assert.deepEqual(edit(root, 'src/../aidlc.config.json', {}, 'notebook_path'), refused(path.join(root, 'aidlc.config.json')));
  assert.match(edit(root, 'src/hooks/a.test.ts', { AIDLC_FIX_TASK: 'T0-A' }).stdout ?? '', /A fix task is active/, 'the block of another guard stays');
  const state = path.join(worktree, '..', 'state');
  assert.deepEqual(edit(root, path.join(state, 'fix-task'), { AIDLC_STATE_DIR: state }), refused(path.join(state, 'fix-task')));
});

test('T0-HOOK-GUARD-FILES acceptance 2: every other file of the main checkout passes, git message files and an application\'s own src/hooks included', () => {
  const { root } = checkout('aidlc.config.json');
  for (const file of [
    ...SOURCES, '.git/COMMIT_EDITMSG', '.git/MERGE_MSG', '.git/worktrees/wt/COMMIT_EDITMSG', '.gitignore', '.github/workflows/ci.yml', '.claude/skills/x/SKILL.md', '.claude/worktrees/x/aidlc.config.json',
    '.claude/worktrees/x/.claude/settings.json', 'aidlc.ops.json', 'CLAUDE.md', 'task_plan.md', '_local/a.md', '.review/r3.json', 'intent/a.md', 'specs/tasks/T0-A.md', 'plans/a.md', 'docs/OPERATIONS.md', 'node_modules/other/a.js', '.', 'Q:/no-such-drive/a.md',
  ]) assert.deepEqual(edit(root, file), PASS, file);
});

test('T0-HOOK-GUARD-FILES acceptance 3: the config passes until git tracks it, and while it cannot be used', () => {
  const { root } = checkout();
  const config = path.join(root, 'aidlc.config.json');
  assert.deepEqual(edit(root, config), PASS, 'no config yet');
  writeFileSync(config, '{}\n');
  assert.deepEqual(edit(root, config), PASS, 'as aidlc init leaves it');
  git(root, ['add', '-A']);
  assert.deepEqual(edit(root, config), refused(config), 'tracked');
  rmSync(config);
  assert.deepEqual(edit(root, config), refused(config), 'tracked, not in the working tree');
  writeFileSync(path.join(root, '.git/index'), 'x');
  assert.deepEqual(edit(root, config), refused(config), 'git names the main checkout and gives no answer about the file');
  writeFileSync(config, '{');
  assert.deepEqual(edit(root, config), PASS, 'the repair');
  const outside = tmpDir('aidlc-guard-files-');
  assert.deepEqual(edit(outside, 'aidlc.config.json'), refused(path.join(outside, 'aidlc.config.json')), 'no answer of git');
});

test('T0-HOOK-GUARD-FILES acceptance 4: a guard file behind a link is refused under both names', () => {
  const { root } = checkout('bin/aidlc-hook.js', 'shared/settings.json');
  for (const link of ['.claude', 'src/hooks']) symlinkSync(path.join(root, 'shared'), path.join(root, link), 'junction');
  for (const file of ['.claude/settings.json', 'shared/settings.json', '.claude/settings.local.json', 'src/hooks/index.ts', 'shared/index.ts']) assert.deepEqual(edit(root, file), refused(path.join(root, 'shared', path.basename(file))), file);
});

/** `edit(cwd, file)` while the directory `mount`, which does not exist, holds the files of `target`, as a mount or a network drive does; `stat` changes what the disk says about them. */
function mounted(mount: string, target: string, cwd: string, file: string, stat = {}, env = {}): ReturnType<typeof edit> {
  const [mod, real] = [fs as { statSync: unknown }, fs.statSync];
  mod.statSync = (name: string, ...rest: []) => (name.startsWith(mount) ? Object.assign(real(target + name.slice(mount.length), ...rest), stat) : real(name, ...rest));
  syncBuiltinESMExports();
  try { return edit(cwd, file, env); } finally { mod.statSync = real; syncBuiltinESMExports(); }
}

test('T0-GUARD-FILE-FORMS acceptance 1: a hard link to a guard file is refused under the name of that file, and one to another file passes [R1] [R2]', () => {
  const guards = ['aidlc.config.json', '.claude/settings.json', '.claude/settings.local.json', ...SOURCES.slice(0, 3)];
  const { root, worktree } = checkout(...guards);
  const mount = path.join(root, '..', 'mount');
  assert.deepEqual(mounted(mount, root, root, path.join(mount, 'aidlc.config.json')), PASS, 'a mounted file with one link');
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
  Object.defineProperty(process, 'platform', { ...platform, value: 'linux' });
  try { assert.deepEqual(edit(root, 'aidlc.config.json:a'), PASS, 'another file where a name may hold a colon'); } finally { Object.defineProperty(process, 'platform', platform); }
  linkSync(path.join(root, 'src/app.ts'), path.join(root, 'src/hooks'));
  for (const file of [...guards, 'src/app.ts']) {
    const link = path.join(root, '..', path.basename(file) + '.md');
    linkSync(path.join(root, file), link);
    for (const cwd of [root, worktree]) assert.deepEqual(edit(cwd, link), file === 'src/app.ts' ? PASS : refused(path.join(root, file)), file);
  }
  assert.deepEqual(mounted(mount, root, root, path.join(mount, 'aidlc.config.json'), { dev: 0n }), PASS, 'the number of a guard file on another disk');
  linkSync(path.join(root, 'src/app.ts'), path.join(root, '.git/info/app.ts'));
  assert.deepEqual(edit(root, '.git/info/app.ts'), refused(path.join(root, '.git/info/app.ts')), 'a place of the list stays refused');
  const { root: fresh } = checkout('bin/aidlc-hook.js', '.claude/a.md'), source = path.join(fresh, 'bin/aidlc-hook.js');
  for (const file of ['aidlc.config.json', '.git/MERGE_MSG']) { linkSync(source, path.join(fresh, file)); assert.deepEqual(edit(fresh, file), refused(source), file); }
  for (const name of ['.claude/settings.json', '.claude/settings.local.json']) linkSync(source, path.join(fresh, name));
  for (const file of ['bin/aidlc-hook.js', '.claude/settings.json', '.claude/settings.local.json']) assert.deepEqual(edit(fresh, file), refused(path.join(fresh, file)), file + ' keeps its own name');
  for (const file of ['aidlc.config.json', '.git/MERGE_MSG']) assert.deepEqual(edit(fresh, file), refused(path.join(fresh, '.claude/settings.json')), file + ' may be edited, the file that it is linked to may not');
  assert.deepEqual(edit(fresh, 'a\0b'), PASS, 'a name that no file can have');
});

test('T0-GUARD-FILE-FORMS acceptance 2: on Windows a guard file is refused through a share of its disk and by the name of a stream [R1] [R2]', (t) => {
  const { root, worktree } = checkout('aidlc.config.json');
  if (process.platform !== 'win32') return t.skip('Windows alone has these names');
  const share = (file: string, host = '\\\\localhost\\') => host + file.replace(':', '$');
  const [outside, config, local, state, disk, second] = [path.join(root, '..', 'modules'), path.join(root, 'aidlc.config.json'), path.join(root, '.claude', 'settings.local.json'), path.join(root, '.aidlc'), path.parse(root).root, '\\\\localhost\\second$\\'];
  for (const name of ['aidlc.config.json::$DATA', 'aidlc.config.json:a', 'aidlc.config.json:a:$DATA', 'aidlc.config.json:$DATA', 'aidlc.config.json:a:$data']) assert.deepEqual(edit(root, name), refused(config), name);
  assert.deepEqual(edit(root, '\\\\.\\' + config + ' ', { AIDLC_STATE_DIR: root }), refused(config), 'the text of main for a blank at the end');
  for (const [file, tail] of [[local, '::$DATA'], [path.join(root, '.git/config'), ':a']] as const) assert.deepEqual(edit(root, file + tail), refused(file), 'a file that does not exist yet, and git data');
  for (const file of ['.git/hooks:a', '.git/COMMIT_EDITMSG:a', '.git/config:a:m', '.git/config:a/b', '.git/config/:a', '.git/config/::a']) assert.deepEqual(edit(root, file), refused(path.join(root, file)), file + ' is git data, as before');
  for (const file of ['src/app.ts:a', '.git:a', '.git:a/config', '\\\\.\\' + config + '.:a', ...[':', ':a:', '::$FOO', ':a\0b'].map((tail) => config + tail), share(config).replace('$', 'x$')]) assert.deepEqual(edit(root, file), PASS, file);
  assert.deepEqual(mounted('Q:\\', disk, root, config.replace(/^.:/, 'Q:')), PASS, 'a network drive is no name of the card');
  const start = process.cwd(); process.chdir(root); try { for (const name of ['aidlc.config.json', '.git\\config:a']) assert.deepEqual(edit(root, '\\\\.\\' + name), PASS, 'a device name, no file of the checkout'); } finally { process.chdir(start); }
  if (!existsSync(share(root))) return t.skip('this computer does not share its disk');
  for (const file of ['aidlc.config.json', '.claude/settings.local.json', '.git/config', '.git/new/file', '.git/COMMIT_EDITMSG:a', '.aidlc/fix-task']) for (const cwd of [root, worktree]) assert.deepEqual(edit(cwd, share(path.join(root, file))), refused(path.join(root, file)), file);
  for (const [dir, edited] of [[state.replace(disk, second), share(state)], [share(state), state], [state, share(state)]] as const) assert.deepEqual(mounted(second, disk, root, path.join(edited, 'fix-task'), {}, { AIDLC_STATE_DIR: dir }), refused(path.join(state, 'fix-task')), `${edited} with the state directory ${dir}`);
  mkdirSync(path.join(outside, 'aidlc'), { recursive: true });
  symlinkSync(outside, path.join(root, 'node_modules'), 'junction');
  for (const file of [path.join(root, 'node_modules/aidlc/a.js'), path.join(outside, 'aidlc/a.js')]) for (const env of [{}, { AIDLC_STATE_DIR: outside }]) assert.deepEqual(edit(root, share(file), env), refused(path.join(outside, 'aidlc/a.js')), file);
  symlinkSync(outside, state, 'junction');
  for (const host of ['\\\\?\\UNC\\localhost\\', '\\\\.\\unc\\localhost\\']) assert.deepEqual(edit(root, share(local, host), { AIDLC_STATE_DIR: outside }), refused(local), host);
  for (const [cwd, file, env] of [[root, share(outside), {}], [root, share(outside), { AIDLC_STATE_DIR: outside }], [share(root), outside, { AIDLC_STATE_DIR: outside }]] as const) assert.deepEqual(edit(cwd, path.join(file, 'fix-task'), env), refused(path.join(outside, 'fix-task')), 'loop state outside the checkout: through a share, R2 admits this answer and that of main');
  for (const [file, name] of [[path.join(outside, 'fix-task'), path.join(outside, 'fix-task:a')], [path.join(root, '.git/a.md'), share(path.join(root, '.git/a.md'))]] as const) { linkSync(config, file); assert.deepEqual(edit(root, name, { AIDLC_STATE_DIR: outside }), refused(file), name); }
  for (const file of ['aidlc.config.json', local, share(config, '\\\\.\\UNC\\localhost\\') + '.']) assert.match(edit(share(root), file).stdout ?? '', /GUARD: /, file + ' from a session that works in the share');
  for (const file of [path.join(root, 'src/app.ts'), path.join(root, 'new/a.md'), path.join(root, '.git/COMMIT_EDITMSG'), path.join(worktree, 'aidlc.config.json')]) assert.deepEqual(edit(root, share(file)), PASS, file);
});
