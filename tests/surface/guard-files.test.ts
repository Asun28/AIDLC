// Card T0-HOOK-GUARD-FILES (issue 1551): protect-paths refuses an edit of the files that wire or hold the guards in the main checkout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
