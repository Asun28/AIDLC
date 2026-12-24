// Card T0-HOOK-NESTED-COMMANDS (issue 135): production-gate and protect-paths read the commands nested in a segment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DEFAULT_HOOK_CONFIG, runHook, type HookEvent } from '../../src/hooks/index.ts';
import { dispatchHook } from '../../src/hooks/entry.ts';
import { tmpDir } from '../infra/helpers.ts';

const cwd = tmpDir('aidlc-hook-nested-');
const env = { AIDLC_STATE_DIR: path.join(cwd, 'state') };
const config = { ...DEFAULT_HOOK_CONFIG, frozenPaths: ['contracts/'] };
const shell = (command: string, tool_name = 'Bash'): HookEvent => ({ hook_event_name: 'PreToolUse', tool_name, tool_input: { command } });
const gate = (command: string, tool?: string, classic?: boolean) => runHook('production-gate', shell(command, tool), { cwd, env, config, classic }).exitCode;
const D = 'deploy production';

const REFUSED = [
  `echo "$(make ${D})"`, `echo \`make ${D}\``, `cat <(make ${D})`, `cat notes > >(make ${D})`,
  ...['-exec', '-execdir', '-ok', '-okdir', '"-exec"', "'-exec'", '-exec""'].map((o) => `find . ${o} make ${D} {} +`),
  `sudo FIND . -exec make ${D} {} +`, `awk 'BEGIN { system ("make ${D}") }'`, `AWK 'BEGIN { system("make ${D}") }'`,
  // awk joins strings and variables, so only one whole string names its command
  ...['"" git status "', 'git status "', '"git status" x "', '"cat " x "', '"cat \\") " x "', '"\'\' git status '].map((s) => `awk 'BEGIN { system(${s} ${D}") }'`),
  // the second nested command, one inside another, one with no name of its own, a path, and a git change
  `echo $(git status) $(make ${D})`, `echo $(grep x $(make ${D}))`, `echo $($(cat tool) ${D})`, `echo $(/usr/bin/grep ${D}.log)`, 'echo $(git remote add production-deploy url)',
  // the end of a nested command is not read, so the text after one that is not read-only counts; a closing backtick starts one too; a quoted word is on no list; a word that goes on after character 200, or that nine closing marks follow, is dropped
  `echo "$(date) ${D}"`, `echo "\`git status\` ${D}"`, `echo $(git "status") ${D}`, `echo $(${' '.repeat(197)}cats ${D})`, `echo $(git status)x ${D}`, `echo $(${' '.repeat(190)}git status)x ${D}`, `echo $(${' '.repeat(190)}git status)}"'}"'}) ${D}`,
  // an empty quoted word stays a word, a quote inside a word stays, and a gh read is one only without a prefix
  `echo $(git "" status) ${D}`, `echo $("" git status) ${D}`, `echo $("" sudo git status) ${D}`, `echo $(env "" git status) ${D}`, `find . -exec '' git status ${D}`, `echo $(git stat"us") ${D}`, `echo $(sudo gh pr view) ${D}`,
];
const PASSED = [
  `echo "$(git status)" ${D}`, `echo $("git" status) ${D}`, `cat <(git log ${D})`, `echo $(gh pr view) ${D}`, `find . -exec grep ${D} {} +`,
  `echo -exec make ${D}`, `grep "system(make" ${D}.log`, 'echo $(make build)', `echo $('git' status) ${D}`, `echo $(env A=1 "git" status) ${D}`, `echo $(env A='' git status) ${D}`, `find . '-exec' git status ${D}`, `find . "-exec" git status ${D}`, `awk 'BEGIN { system( "git status" ) }' ${D}`, `awk 'BEGIN { system(" git status") }' ${D}`, `echo \${x:-$(git status)} '$(git status)' ${D}`,
  // the text before the nested command is not tested, and a longer word is not a place, `find` or `awk`
  'echo deploy $(make production)', `find x-exec make ${D}`, `find . -executable ${D}`, `echo findings -exec make ${D}`, `awk '{ subsystem("make ${D}") }'`, `echo hawk 'system("make ${D}")'`,
  // the second word ends at character 200, before a space, a bracket, a bracket and a quote, or eight closing marks
  `echo $(${' '.repeat(190)}git status ${D})`, `echo $(${' '.repeat(190)}git status) ${D}`, `echo "$(${' '.repeat(190)}git status)" ${D}`, `echo $(${' '.repeat(190)}git status)}"'}"'} ${D}`,
];

for (const command of REFUSED) {
  test(`T0-HOOK-NESTED-COMMANDS acceptance 1: production-gate refuses ${command} [R1] [R2]`, () => {
    assert.equal(gate(command), 2);
    assert.equal(gate(command, 'Bash', true), 0, 'the first pass decides as before');
    assert.equal(dispatchHook(shell(command), { cwd, env, loadConfig: () => config }).exitCode, 2);
  });
}

test('T0-HOOK-NESTED-COMMANDS acceptance 2: a nested command that only reads passes, and a PowerShell backtick starts none [R1] [R2]', () => {
  for (const command of PASSED) assert.equal(gate(command), 0, command);
  assert.equal(gate(`Write-Output "a \`"${D}\`""`, 'PowerShell'), 0);
  assert.equal(gate(`find . -exec make ${D} {} +`, 'PowerShell'), 2);
  // a line continuation is joined for a nested command only, and only a segment that reads has one
  for (const command of ['make deploy `\n (production)', 'sh find -exec make (production)']) assert.equal(runHook('production-gate', shell(command, 'PowerShell'), { cwd, env, config: { ...config, productionPatterns: ['^make .*[(]production[)]'] } }).exitCode, 0, command);
  for (const eol of ['\n', '\r\n', '\r']) assert.equal(gate(`find . -exec make deploy \`${eol}production {} +`, 'PowerShell'), 2, JSON.stringify(eol));
});

for (const command of ['echo $( make x)', 'echo $("make" x)', "echo $('make' x)", 'find . -exec make x', `awk 'BEGIN { system("make x") }'`]) {
  test(`T0-HOOK-NESTED-COMMANDS acceptance 1: the tested text of ${command} starts at the name of the nested command, so an anchored pattern matches [R2]`, () => {
    const anchored = { ...config, productionPatterns: ['^make'] };
    assert.deepEqual([false, true].map((classic) => runHook('production-gate', shell(command), { cwd, env, config: anchored, classic }).exitCode), [2, 0]);
  });
}

test('T0-HOOK-NESTED-COMMANDS acceptance 3: protect-paths reads a nested git worktree change as a write [R3]', () => {
  const paths = (command: string, tool?: string, classic?: boolean) => /"permissionDecision":"(\w+)"/.exec(runHook('protect-paths', shell(command, tool), { cwd, env, config, classic }).stdout ?? '')?.[1];
  for (const sub of ['add', 'remove', 'move', 'prune']) assert.deepEqual([false, true].map((classic) => paths(`echo $(git worktree ${sub} contracts/wt)`, 'Bash', classic)), ['deny', 'defer'], sub);
  // the third word ends at character 200, or at the end of the command; several nested commands, two places side by side, and a quoted name after a prefix
  for (const c of [`echo $(${' '.repeat(184)}git worktree add contracts/wt)`, `echo $(${' '.repeat(182)}git worktree prune) contracts/wt`, 'cat contracts/a $(git worktree prune)', 'echo `git worktree prune` contracts/wt', `echo \`${' '.repeat(182)}git worktree prune\` contracts/wt`, 'echo $(git status) $(git worktree add contracts/wt) $(git status)', 'find . -name -exec -exec git worktree add contracts/wt {} +', 'echo $(env "git" worktree add contracts/wt)', `echo $(sudo 'git' worktree add contracts/wt)`, 'echo $("env" "git" worktree add contracts/wt)', `echo $('env' 'git' worktree add contracts/wt)`, `echo $(env A='' git worktree add contracts/wt)`, 'find . "-exec" git worktree add contracts/wt', `awk 'BEGIN { system(" git worktree add contracts/wt") }'`]) assert.equal(paths(c), 'deny', c);
  assert.equal(paths('echo $(git worktree list contracts/wt)'), 'defer');
  assert.equal(paths('Write-Output `git worktree add contracts/wt', 'PowerShell'), 'defer');
  for (const c of ["Write-Output 'git `\ncheckout contracts/wt'", 'git worktree `\nadd contracts/wt']) assert.equal(paths(c, 'PowerShell'), 'defer', c);
  for (const eol of ['\n', '\r\n', '\r']) assert.equal(paths(`echo $(git worktree \`${eol}add contracts/wt)`, 'PowerShell'), 'deny', JSON.stringify(eol));
});

test('T0-HOOK-NESTED-COMMANDS acceptance 4: two lines, each about 100 KB, with thousands of nested commands are decided in under 5 s [R4]', () => {
  const started = performance.now();
  for (const text of ['`word` and some '.repeat(6_600), '$(date) '.repeat(12_500)]) assert.equal(gate(`echo ${text}`), 0);
  assert.ok(performance.now() - started < 5_000);
});
