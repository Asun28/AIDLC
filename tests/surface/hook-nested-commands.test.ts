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
const paths = (command: string, tool?: string, classic?: boolean) => /"permissionDecision":"(\w+)"/.exec(runHook('protect-paths', shell(command, tool), { cwd, env, config, classic }).stdout ?? '')?.[1];
const D = 'deploy production';
const blanks = ' '.repeat(300);
const long = 'x'.repeat(300);

const REFUSED: Array<[string, string?]> = [
  [`echo "$(make ${D})"`], [`echo \`make ${D}\``], [`cat <(make ${D})`], [`cat notes > >(make ${D})`],
  // the second nested command, one inside another, one with no name of its own, a path, and a git change
  [`echo $(git status) $(make ${D})`], [`echo $(grep x $(make ${D}))`], [`echo $($(cat tool) ${D})`], [`echo $(/usr/bin/grep ${D}.log)`], ['echo $(git remote add production-deploy url)'], [`echo $(git worktree list) ${D}`],
  // the end of a nested command is not read, so the text after one that is not read-only counts; a closing backtick starts one too
  [`echo "$(date) ${D}"`], [`echo "\`git status\` ${D}"`],
  // a nested command reads only as written: a quote, a prefix, another case or a longer word is another spelling, at any length
  ...['git "status"', 'git "" status', '"" git status', '"git" status', 'env A=1 git status', 'GIT status', 'git status-x', 'cat"x"', 'gh "pr" view', 'sudo gh pr view', `env A=${long} git log -1`].map((c): [string] => [`echo $(${c}) ${D}`]),
  // `^` and `$` also match at each place and each closing bracket, at any length
  ['echo $( make x)', '^make x$'], [`echo $(date) "$(${blanks}make x )"`, '^make x$'], ['echo $(date) `make x `', '^make x$'], [`echo $(date) $(make $(cat v) ${long} production) x`, '^make[^\\n]*production$'], [`echo $(date) $(make ${long} production)`, '^make.*production'], ['cat <(date) <(make x)', '^make'], ['echo $(date) >(make x)', '^make x$'], ['echo $(date) $(make $(cat v) x)', '^make.*x$'], ['echo $(MAKE x)', 'make'], ['echo $(make (x) y)', 'make \\(x\\) y'],
];
for (const [command, pattern] of REFUSED) {
  test(`T0-HOOK-NESTED-COMMANDS acceptance 1: production-gate refuses ${command}${pattern ? ` under ${pattern}` : ''} [R1] [R2]`, () => {
    const patterns = pattern ? [pattern] : config.productionPatterns;
    assert.equal(gate(command, 'Bash', false, patterns), 2);
    assert.equal(gate(command, 'Bash', true, patterns), 0, 'the first pass decides as before');
    assert.equal(dispatchHook(shell(command), { cwd, env, loadConfig: () => ({ ...config, productionPatterns: patterns }) }).exitCode, 2);
  });
}

test('T0-HOOK-NESTED-COMMANDS acceptance 2: a nested command that only reads passes, and a PowerShell backtick starts none [R1] [R2]', () => {
  for (const command of [`echo "$(git status)" ${D}`, `echo $(git status)x ${D}`, `cat <(git log ${D})`, `echo $(gh  pr  view) ${D}`, 'echo $(make build)', `echo \${x:-$(pwd)} '$(git status)' ${D}`, `echo $(${blanks}git${blanks}status) ${D}`, `echo $(cat ${long}) ${D}`,
    // the text before the nested command is not tested
    'echo deploy $(make production)']) assert.equal(gate(command), 0, command);
  for (const command of ['echo `pwd`', 'echo $(pwd']) assert.equal(gate(command, 'Bash', false, ['pwd']), 0, command);
  assert.equal(gate(`Write-Output "a \`"${D}\`""`, 'PowerShell'), 0);
  assert.equal(gate('Write-Output `"make x', 'PowerShell', false, ['^make']), 0);
  assert.equal(gate(`Write-Output $(make $(cat v) ${D})`, 'PowerShell', false, [`^make.*${D}`]), 2);
});

test('T0-HOOK-NESTED-COMMANDS acceptance 2: a command that a guard stops alone is stopped in each place [R1] [R2] [R3]', () => {
  for (const c of [`make ${D}`, `sudo make ${D}`, `env A='' make ${D}`, `"make" ${D}`, `"" make ${D}`, 'git worktree add contracts/wt', "env A='' /usr/bin/git.exe  WORKTREE prune contracts/wt"]) {
    for (const p of [config.productionPatterns, ['^make'], ['^sudo'], ['^"'], ['production$'], ['^git worktree']]) {
      for (const [tool, nested] of [['Bash', `echo $(${c})`], ['Bash', `echo $(date) "$( ${c} )" x`], ['Bash', `echo \`${c}\``], ['Bash', `cat <(${c})`], ['Bash', `echo x > >(${c})`],
        ['PowerShell', `Write-Output "$(${c})"`], ['PowerShell', `Write-Output x >(${c})`], ['PowerShell', `Write-Output x <(${c})`]] as const) {
        if (gate(c, tool, false, p) === 2) assert.equal(gate(nested, tool, false, p), 2, `${nested} ${p}`);
        if (paths(c, tool) === 'deny') assert.equal(paths(nested, tool), 'deny', nested);
      }
    }
  }
});

test('T0-HOOK-NESTED-COMMANDS acceptance 3: protect-paths reads a nested git worktree change as a write [R3]', () => {
  for (const sub of ['add', 'remove', 'move', 'prune']) assert.deepEqual([false, true].map((classic) => paths(`echo $(git worktree ${sub} contracts/wt)`, 'Bash', classic)), ['deny', 'defer'], sub);
  for (const c of [`echo $(${blanks}git${blanks}worktree${blanks}add contracts/wt)`, `echo $(env A=${long} 'git' worktree add contracts/wt)`, 'cat contracts/a $(git status) `git worktree prune`', 'echo $("" "git" worktree add contracts/wt)']) assert.equal(paths(c), 'deny', c);
  for (const c of ['echo $(git worktree list contracts/wt)', 'echo $(git worktree address contracts/wt)', 'echo git worktree add contracts/wt $(date)', 'cat contracts/a $(git status)', `echo $(cat contracts/${long})`]) assert.equal(paths(c), 'defer', c);
  // PowerShell: a backtick starts no command, and it joins a line for a nested command only
  for (const c of ['Write-Output `git worktree add contracts/wt', "Write-Output 'git `\ncheckout contracts/wt'", 'git worktree `\nadd contracts/wt']) assert.equal(paths(c, 'PowerShell'), 'defer', c);
  for (const eol of ['\n', '\r\n', '\r']) assert.equal(paths(`echo $(git worktree\`${eol}add contracts/wt)`, 'PowerShell'), 'deny', JSON.stringify(eol));
});

test('T0-HOOK-NESTED-COMMANDS acceptance 4: two lines, each about 100 KB, with thousands of nested commands are decided in under 5 s [R4]', () => {
  const started = performance.now();
  for (const text of ['`word` and some '.repeat(6_600), '$(date) '.repeat(12_500)]) assert.equal(gate(`echo ${text}`), 0);
  assert.ok(performance.now() - started < 5_000);
});

test('T0-PROD-GATE-PS-READINGS acceptance 1: PowerShell text that matches in one of the three readings is refused, alone and nested [R1] [R2]', () => {
  const [verb, target] = D.split(' ') as [string, string];
  const refused = [
    ...[...'0abefnrtv'].map((letter) => `make ${verb} V=(Get-Version) "a\`${letter}${target}"`), ...['\n', '\r\n', '\r'].map((eol) => `make ${verb} V=(Get-Version) \`${eol}  --to ${target}`),
    `make ${verb} V=(Get-Version) --to ${target}\` a`, `make ${verb} V=(Get-Version) '${target}\`x'`, `make ${verb[0]}\`${verb.slice(1)} V=(Get-Version) ${target}`,
    `make ${verb.slice(0, 3)}\`${verb.slice(3)} V=(Get-Version) "a\`t${target}"`,
  ];
  for (const c of refused) for (const command of [c, `Write-Output $(${c})`, `Write-Output "$(${c})"`, `$v = $(${c})`]) assert.equal(gate(command, 'PowerShell'), 2, JSON.stringify(command));
  // each reading also splits at parentheses
  for (const c of [`Get-Content (make ${verb} "a\`t${target}")`, `Get-Content (make ${verb[0]}\`${verb.slice(1)} ${target})`, `Write-Output "$(git status) \`t${D}"`]) assert.equal(gate(c, 'PowerShell'), 2, c);
  for (const place of ['<(', '>(']) assert.equal(gate(`Write-Output x ${place}make $(cat v) ${D})`, 'PowerShell', false, [`^make.*${D}`]), 2, place);
});

test('T0-PROD-GATE-PS-READINGS acceptance 2: a PowerShell command that matches in no reading or only reads passes, and Bash and the first pass decide as before [R3]', () => {
  const [verb, target] = D.split(' ') as [string, string];
  for (const c of [`Write-Output "a \`${D}\`"`, `Get-Content x \`\n  | Select-String "${D}"`, `gh pr view 1 --json "a\`t${D}"`, `Write-Output "$( git status \`t${D})"`, `make ${verb} V=(Get-Version) "a\`T${target}"`]) assert.equal(gate(c, 'PowerShell'), 0, JSON.stringify(c));
  assert.equal(gate(`make ${verb} V=(x) \`\n ${target}`, 'PowerShell', true), 0);
  assert.equal(gate(`make ${verb} V=x \\\n ${target}`), 0);
});
