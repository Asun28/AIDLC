// Card T0-HOOK-COMMAND-ROOT: the wired hook command names its entry from the project root, so the guards run in a subdirectory.
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { initProject, isDispatcherCommand } from '../../src/scaffold/init.ts';
import { hookWiringReport } from '../../src/probes/hook-wiring.ts';
import { tmpDir } from '../infra/helpers.ts';

const ROOTED_OWN = 'node "${CLAUDE_PROJECT_DIR}/bin/aidlc-hook.js"';
const ROOTED_LOCAL = 'node "${CLAUDE_PROJECT_DIR}/node_modules/aidlc/bin/aidlc-hook.js"';
const RELATIVE_OWN = 'node bin/aidlc-hook.js';
const RELATIVE_LOCAL = 'node node_modules/aidlc/bin/aidlc-hook.js';
const NPX = 'npx --no-install aidlc hook auto';
const ABSOLUTE = 'node "C:/elsewhere/aidlc/bin/aidlc-hook.js"';
const FOREIGN = { type: 'command', command: 'gate-a' };
const failed = (command: string): string => `FAILED: every guard is off until this command runs: ${command}`;

type Hook = { type: string; command: string };
type Entry = { matcher?: string; hooks: Hook[] };

const dirs: string[] = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

function tempDir(prefix = 'aidlc-hook-root-'): string {
  const dir = tmpDir(prefix);
  dirs.push(dir);
  return dir;
}

function writeFileIn(target: string, rel: string, text = ''): void {
  mkdirSync(path.dirname(path.join(target, rel)), { recursive: true });
  writeFileSync(path.join(target, rel), text);
}

const settingsPath = (target: string): string => path.join(target, '.claude', 'settings.json');
const wiring = (command: string): string => JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ type: 'command', command }] }] } });

describe('T0-HOOK-COMMAND-ROOT', () => {
  test('acceptance 2: isDispatcherCommand accepts the rooted, relative, npx and absolute spellings and no other rooted command [R2]', () => {
    for (const command of [ROOTED_OWN, ROOTED_LOCAL, RELATIVE_OWN, RELATIVE_LOCAL, NPX, ABSOLUTE]) assert.equal(isDispatcherCommand(command), true, command);
    for (const command of ['node "${CLAUDE_PROJECT_DIR}/other.js"', 'node "${HOME}/bin/aidlc-hook.js"']) assert.equal(isDispatcherCommand(command), false, command);
  });

  test('acceptance 2: init replaces the relative spelling with the rooted one once for each event, keeps foreign handlers, and a second run changes nothing [R2]', () => {
    const target = tempDir();
    writeFileSync(path.join(target, 'package.json'), '{"name":"aidlc"}');
    writeFileIn(target, 'bin/aidlc-hook.js');
    const relative = { type: 'command', command: RELATIVE_OWN };
    const before = { hooks: {
      PreToolUse: [{ matcher: 'Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit', hooks: [relative, FOREIGN] }],
      Stop: [{ hooks: [relative] }],
      UserPromptSubmit: [{ hooks: [FOREIGN, relative] }],
    } };
    writeFileIn(target, '.claude/settings.json', JSON.stringify(before));
    initProject({ target });
    const hooks = (JSON.parse(readFileSync(settingsPath(target), 'utf8')) as { hooks: Record<string, Entry[]> }).hooks;
    const byEvent = Object.fromEntries(['PreToolUse', 'Stop', 'UserPromptSubmit'].map((e) => [e, (hooks[e] ?? []).flatMap((x) => x.hooks.map((h) => h.command))]));
    assert.deepEqual(byEvent, { PreToolUse: ['gate-a', ROOTED_OWN], Stop: [ROOTED_OWN], UserPromptSubmit: ['gate-a', ROOTED_OWN] });
    const bytes = readFileSync(settingsPath(target));
    initProject({ target });
    assert.ok(readFileSync(settingsPath(target)).equals(bytes), 'a second init run changed .claude/settings.json');
  });

  test('acceptance 3: doctor reads a rooted spelling against the root it inspects [R3]', () => {
    for (const [command, file] of [[ROOTED_OWN, 'bin/aidlc-hook.js'], [ROOTED_LOCAL, 'node_modules/aidlc/bin/aidlc-hook.js']] as const) {
      const present = tempDir();
      writeFileIn(present, file);
      writeFileIn(present, '.claude/settings.json', wiring(command));
      assert.equal(hookWiringReport(present), `ok: ${command}`);
      const missing = tempDir();
      writeFileIn(missing, '.claude/settings.json', wiring(command));
      assert.equal(hookWiringReport(missing), failed(command));
    }
  });

  // Claude Code on Windows starts hook commands under Git Bash, so on win32 use the bin/bash.exe of the Git install, not the first bash on PATH (it can be the WSL launcher).
  const bashExe = (): { exe: string } | { missing: string } => {
    if (process.platform !== 'win32') return { exe: 'bash' };
    const git = spawnSync('git', ['--exec-path'], { encoding: 'utf8' });
    if (git.error !== undefined || git.status !== 0) return { missing: 'git is not on PATH' };
    const exe = path.resolve(git.stdout.trim(), '..', '..', '..', 'bin', 'bash.exe');
    return existsSync(exe) ? { exe } : { missing: `Git Bash is missing at ${exe}` };
  };
  test('acceptance 4: under bash the rooted command starts the entry from a subdirectory, and the relative one does not [R1]', (t) => {
    const bash = bashExe();
    if ('missing' in bash) return t.skip(bash.missing);
    const project = tempDir('aidlc hook root ');
    writeFileIn(project, 'bin/aidlc-hook.js', "require('node:fs').writeFileSync(require('node:path').join(__dirname, '..', 'marker'), 'ran');\n");
    const sub = path.join(project, 'src', 'deep');
    mkdirSync(sub, { recursive: true });
    const env = { ...process.env, CLAUDE_PROJECT_DIR: project };
    const probe = spawnSync(bash.exe, ['-c', "node -e 'process.stdout.write(String(process.env.CLAUDE_PROJECT_DIR))'"], { cwd: sub, env, encoding: 'utf8' });
    if (probe.error !== undefined || probe.status !== 0 || probe.stdout !== project) return t.skip(`node under ${bash.exe} does not print CLAUDE_PROJECT_DIR`);
    const rooted = spawnSync(bash.exe, ['-c', ROOTED_OWN], { cwd: sub, env, encoding: 'utf8' });
    assert.equal(rooted.status, 0, rooted.stderr);
    assert.ok(existsSync(path.join(project, 'marker')), 'the rooted command did not start the entry');
    const relative = spawnSync(bash.exe, ['-c', RELATIVE_OWN], { cwd: sub, env, encoding: 'utf8' });
    assert.notEqual(relative.status, 0, relative.stderr);
  });
});
