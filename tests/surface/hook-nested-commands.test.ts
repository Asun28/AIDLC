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
const gate = (command: string, tool?: string, classic?: boolean, productionPatterns = config.productionPatterns) => runHook('production-gate', shell(command, tool), { cwd, env, config: { ...config, productionPatterns }, classic }).exitCode;
const D = 'deploy production';
const blanks = ' '.repeat(300);
const x = (n: number) => 'x'.repeat(n);

const REFUSED = [
  `echo "$(make ${D})"`, `echo \`make ${D}\``, `cat <(make ${D})`, `cat notes > >(make ${D})`,
  // the second nested command, one inside another, one with no name of its own, a path, and a git change
  `echo $(git status) $(make ${D})`, `echo $(grep x $(make ${D}))`, `echo $($(cat tool) ${D})`, `echo $(/usr/bin/grep ${D}.log)`, 'echo $(git remote add production-deploy url)',
  // the end of a nested command is not read, so the text after one that is not read-only counts; a closing backtick starts one too
  `echo "$(date) ${D}"`, `echo "\`git status\` ${D}"`, `echo $(git status)x ${D}`,
  // a quoted word is on no list, a word of quotes alone stays a word, a quote inside a word stays, and a gh read is one only without a prefix
  `echo $(git "status") ${D}`, `echo $(git "" status) ${D}`, `echo $("" git status) ${D}`, `echo $("" sudo git status) ${D}`, `echo $(env "" git status) ${D}`, `echo $(git stat"us") ${D}`, `echo $(sudo gh pr view) ${D}`,
  // blanks count as one, and a git command whose three words do not fit in 200 characters is not read-only
  `echo $(${blanks}git${blanks}remote${blanks}add production-deploy url)`, `echo $(env A=${x(181)} git remote add production-deploy url)`, `echo $(env A=${x(182)} git remote add production-deploy url)`, `echo $(env A=${x(184)} git log -1 x) ${D}`,
];
const PASSED = [
  `echo "$(git status)" ${D}`, `cat <(git log ${D})`, `echo $(gh pr view) ${D}`, 'echo $(make build)', `echo \${x:-$(git status)} '$(git status)' ${D}`,
  `echo $("git" status) ${D}`, `echo $('git' status) ${D}`, `echo $(env A=1 "git" status) ${D}`, `echo $(env A='' git status) ${D}`,
  // the text before the nested command is not tested
  'echo deploy $(make production)', `echo${blanks}deploy $(make production)`,
  // blanks count as one, the name alone decides for a command other than git, and a word cut at character 200 is not tested
  `echo $(${blanks}git${blanks}status) ${D}`, `echo $(env A=${x(183)} git log -1 x) ${D}`, `echo $(cat ${x(300)}) ${D}`, `echo $(date) $(make deploy ${x(177)} productions)`,
];
// every nested command that is not read-only is tested from its name on
const ANCHORED = ['echo $( make x)', 'echo $("make" x)', "echo $('make' x)", 'echo $(date) $(make x)', 'echo $(date) $(date) "$( "make" x)"', `echo $(date) $(${blanks}make x)`, 'kubectl get $(make x)', 'echo $(date) $(env A=1 make x)', 'echo $(sudo make x)', 'echo $("time" "make" x)'];

for (const [command, patterns] of [...REFUSED.map((c): [string, string[]?] => [c]), ...ANCHORED.map((c): [string, string[]?] => [c, ['^make']]), ...[`$( "make" ${x(300)} production)`, `$(date) $(make ${x(184)} production next)`, `$(date) $(make ${x(184)} production)`].map((c): [string, string[]] => [`echo ${c}`, ['^make.*production']]), ['echo $(sudo make x)', ['^sudo']] as [string, string[]]]) {
  test(`T0-HOOK-NESTED-COMMANDS acceptance 1: production-gate refuses ${command}${patterns ? ' under a pattern that starts with ^' : ''} [R1] [R2]`, () => {
    assert.equal(gate(command, 'Bash', false, patterns), 2);
    assert.equal(gate(command, 'Bash', true, patterns), 0, 'the first pass decides as before');
    assert.equal(dispatchHook(shell(command), { cwd, env, loadConfig: () => ({ ...config, ...(patterns && { productionPatterns: patterns }) }) }).exitCode, 2);
  });
}

test('T0-HOOK-NESTED-COMMANDS acceptance 2: a nested command that only reads passes, and a PowerShell backtick starts none [R1] [R2]', () => {
  for (const command of PASSED) assert.equal(gate(command), 0, command);
  for (const [command, pattern] of [['echo $("" make x)', '^make'], ['echo $(date) $("" make x)', '^make'], ['echo $(make env x)', '^make x'], [`echo $(date) $(make ${x(184)} production)`, '^make.*production[)]']] as const) assert.equal(gate(command, 'Bash', false, [pattern]), 0, command);
  assert.equal(gate(`Write-Output "a \`"${D}\`""`, 'PowerShell'), 0);
  assert.equal(gate('Write-Output `"make x', 'PowerShell', false, ['^make']), 0);
  assert.equal(gate('Write-Output $("make" x)', 'PowerShell', false, ['^make']), 2);
});

test('T0-HOOK-NESTED-COMMANDS acceptance 3: protect-paths reads a nested git worktree change as a write [R3]', () => {
  const paths = (command: string, tool?: string, classic?: boolean) => /"permissionDecision":"(\w+)"/.exec(runHook('protect-paths', shell(command, tool), { cwd, env, config, classic }).stdout ?? '')?.[1];
  for (const sub of ['add', 'remove', 'move', 'prune']) assert.deepEqual([false, true].map((classic) => paths(`echo $(git worktree ${sub} contracts/wt)`, 'Bash', classic)), ['deny', 'defer'], sub);
  // blanks count as one, and a git command whose three words do not fit in 200 characters counts as a write
  for (const c of [`echo $(${blanks}git worktree${blanks}add contracts/wt)`, `echo $(env A=${x(181)} git worktree add contracts/wt)`, `echo $(env A=${x(300)} git worktree add contracts/wt)`, `cat contracts/a $(env A=${x(176)} git worktree list)x y`,
    'cat contracts/a $(git worktree prune)', 'echo `git worktree prune` contracts/wt', 'echo $(git status) $(git worktree add contracts/wt) $(git status)',
    'echo $(env "git" worktree add contracts/wt)', `echo $(sudo 'git' worktree add contracts/wt)`, 'echo $("env" "git" worktree add contracts/wt)', `echo $('env' 'git' worktree add contracts/wt)`, `echo $(env A='' git worktree add contracts/wt)`]) assert.equal(paths(c), 'deny', c);
  // an empty command name is not git
  for (const c of ['echo $(git worktree list contracts/wt)', 'echo $("" git worktree add contracts/wt)', 'cat contracts/a $(git status)', `cat contracts/a $(env A=${x(175)} git worktree list)`, `cat contracts/a $(env A=${x(176)} git worktree list) y`, `cat contracts/a $(env A=${x(183)} git status)`, `echo $(cat contracts/${x(300)})`]) assert.equal(paths(c), 'defer', c);
  // PowerShell: a backtick starts no command, and it joins a line for a nested command only
  for (const c of ['Write-Output `git worktree add contracts/wt', "Write-Output 'git `\ncheckout contracts/wt'", 'git worktree `\nadd contracts/wt']) assert.equal(paths(c, 'PowerShell'), 'defer', c);
  for (const eol of ['\n', '\r\n', '\r']) assert.equal(paths(`echo $(git worktree \`${eol}add contracts/wt)`, 'PowerShell'), 'deny', JSON.stringify(eol));
});

test('T0-HOOK-NESTED-COMMANDS acceptance 4: two lines, each about 100 KB, with thousands of nested commands are decided in under 5 s [R4]', () => {
  const started = performance.now();
  for (const text of ['`word` and some '.repeat(6_600), '$(date) '.repeat(12_500)]) assert.equal(gate(`echo ${text}`), 0);
  assert.ok(performance.now() - started < 5_000);
});
