// Card T0-PROTECT-GIT, issue 498: the git commands that cannot be taken back are refused in every spelling the rows list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { runHook, type HookEvent, type HookName } from '../../src/hooks/index.ts';
import { dispatchHook, hookNamesFor } from '../../src/hooks/entry.ts';
import { tmpDir } from '../infra/helpers.ts';

const GUARD = 'protect-git' as HookName;
const PASSED = { exitCode: 0 };
const shell = (tool_name: string, command: unknown): HookEvent => ({ hook_event_name: 'PreToolUse', tool_name, tool_input: { command } });
const refused = (git: string) => ({
  exitCode: 2,
  stderr: `Blocked: the git command ${JSON.stringify(git)} discards work or history that cannot be taken back (CLAUDE.md, Hard limits). The owner runs it by hand if it is needed.`,
});

/** [command, the git command the refusal names]. */
const BASH_REFUSED: Array<[string, string]> = [
  ['git -C ../other push --force', 'git -C ../other push --force'],
  ['git -c user.name=x push origin main --force', 'git -c user.name=x push origin main --force'],
  ['git --git-dir .git --work-tree . reset --hard HEAD~1', 'git --git-dir .git --work-tree . reset --hard HEAD~1'],
  ['git push origin main -f', 'git push origin main -f'],
  ['git push -uf origin main', 'git push -uf origin main'],
  ['git push origin +main', 'git push origin +main'],
  ['git push --force-with-lease', 'git push --force-with-lease'],
  ['git reset HEAD~1 --hard', 'git reset HEAD~1 --hard'],
  ['git clean -xdf', 'git clean -xdf'],
  ['git clean --force', 'git clean --force'],
  ['git checkout -- src/a.ts', 'git checkout -- src/a.ts'],
  ['git checkout .', 'git checkout .'],
  ['git commit -nm wip', 'git commit -nm wip'],
  ['git commit -m wip -n', 'git commit -m wip -n'],
  ['git merge --no-verify topic', 'git merge --no-verify topic'],
  ['/usr/bin/git push --force', '/usr/bin/git push --force'],
  ['sudo env GIT_DIR=.git git push --force', 'git push --force'],
  ['npm test && git push --force', 'git push --force'],
  ['echo ok; git reset --hard', 'git reset --hard'],
  ["bash -c 'git push --force'", 'git push --force'],
  ['sh -lc "git -C x reset --hard"', 'git -C x reset --hard'],
  ['echo $(git reset --hard)', 'git reset --hard'],
  ['git push "--force"', 'git push --force'],
  // R3 decision 1: an attached commit message, a parenthesis in a comment or heredoc, an ANSI-C escape, five nested shells.
  ['git commit -mteam -n', 'git commit -mteam -n'],
  ['git commit -nmfix-123', 'git commit -nmfix-123'],
  ['echo $(echo x # (\n); git push --force', 'git push --force'],
  ["cat <<'EOF'\n)\nEOF\ngit push --force", 'git push --force'],
  ["echo $(cat <<'EOF'\n(\nEOF\n); git reset --hard", 'git reset --hard'],
  ["git push $'--for\\x63e'", 'git push --force'],
  ['cmd /c cmd /c cmd /c cmd /c cmd /c git push --force', 'git push --force'],
  // R3 decision 2: a NUL in an ANSI-C quote, an ANSI-C heredoc delimiter, a heredoc inside a substitution, `bash -O <value>`.
  ["git push $'--force\\0ignored'", 'git push --force'],
  ["cat <<$'EOF'\ntext\nEOF\ngit push --force", 'git push --force'],
  ['cat <<OUT $(cat <<IN\n\nIN\n)\ny\nOUT\ngit push --force', 'git push --force'],
  ["bash -O extglob -c 'git push --force'", 'git push --force'],
];

const PS_REFUSED: Array<[string, string]> = [
  ['git.exe -C ..\\other push --force', 'git.exe -C ..\\other push --force'],
  ['& git push --force', 'git push --force'],
  ['if ($true) { git reset --hard }', 'git reset --hard'],
  ['pwsh -Command "git push --force"', 'git push --force'],
  ['cmd /c git push --force', 'git push --force'],
  ['GIT push --force', 'GIT push --force'],
  ["Write-Output @'\n'@\ngit reset --hard", 'git reset --hard'],
  ['Write-Output @"\n"@\ngit reset --hard', 'git reset --hard'],
];

const BASH_PASSED = [
  'git status',
  'git push origin main',
  'git push origin feature-f',
  'git push --follow-tags origin main',
  'git reset --soft HEAD~1',
  'git reset HEAD file',
  'git clean -n',
  'git checkout main',
  'git checkout --conflict=diff3 -- CHANGELOG.md',
  'git checkout -b topic',
  'git commit -m "say -n and --no-verify and git push --force"',
  'git commit -am wip',
  'git commit -mn',
  'git log --grep=--force',
  'grep -rn "git push --force" docs',
  "echo 'git reset --hard'",
  "cat > notes.md <<'EOF'\ngit push --force\nEOF",
  "git commit -m \"$(cat <<'EOF'\nfix: git reset --hard and --no-verify\nEOF\n)\"",
  'git PUSH --force',
  'gitk --all',
  '# git push --force',
  // R3 decision 1: a quote inside a quoted substitution's heredoc, a parenthesis in a heredoc body, a script's own arguments.
  "git commit -m \"$(cat <<'EOF'\n\"\ngit push --force\n\"\nEOF\n)\"",
  "echo $(cat <<'EOF'\n)\ngit push --force\nEOF\n)",
  "bash script.sh -c 'git push --force'",
  'git commit -m "fix" -m "-n is a flag"',
  // R3 decision 2: an incomplete ANSI-C escape stays literal.
  "echo $'\\x'",
];

const PS_PASSED = ["Write-Output @'\ngit push --force\n'@", 'git status', "git commit -m 'say git push --force'", "pwsh -File script.ps1 -Command 'git push --force'", "pwsh script.ps1 -Command 'git push --force'", 'git commit -m "--no-""verify"', 'git commit -m "--no-ve`rify"', 'git commit -m --no-ve`rify'];

test('T0-PROTECT-GIT acceptance 1: each listed spelling of an irreversible git command is refused and named [R1] [R2] [R3]', () => {
  for (const [c, git] of BASH_REFUSED) assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), refused(git), c);
  for (const [c, git] of PS_REFUSED) assert.deepEqual(runHook(GUARD, shell('PowerShell', c), { cwd: '.', env: {} }), refused(git), c);
});

test('T0-PROTECT-GIT acceptance 2: the listed safe commands, quoted text, heredoc bodies and other events pass [R1] [R2] [R3]', () => {
  for (const c of BASH_PASSED) assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED, c);
  for (const c of PS_PASSED) assert.deepEqual(runHook(GUARD, shell('PowerShell', c), { cwd: '.', env: {} }), PASSED, c);
  assert.deepEqual(runHook(GUARD, { hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: 'a.ts', new_string: 'git push --force' } }, { cwd: '.', env: {} }), PASSED);
  assert.deepEqual(runHook(GUARD, { hook_event_name: 'Stop' }, { cwd: '.', env: {} }), PASSED);
});

test('T0-PROTECT-GIT acceptance 3: the dispatcher runs protect-git last, in the second pass, and keeps another guard\'s block [R4]', () => {
  const cwd = tmpDir('aidlc-protect-git-');
  const env = { AIDLC_STATE_DIR: path.join(cwd, 'state') };
  for (const tool of ['Bash', 'PowerShell']) assert.deepEqual(hookNamesFor(shell(tool, '')), ['production-gate', 'protect-paths', 'secrets-guard', 'stdin-script', 'protect-git']);
  assert.deepEqual(dispatchHook(shell('Bash', 'git -C x push --force'), { cwd, env }), refused('git -C x push --force'));
  const both = 'npm run deploy production && git push --force';
  const gate = runHook('production-gate', shell('Bash', both), { cwd, env });
  assert.equal(gate.exitCode, 2);
  assert.deepEqual(dispatchHook(shell('Bash', both), { cwd, env }), gate);
});

// Card T0-PROTECT-GIT-SPELLINGS, issue 510: the spellings as Bash 5.3 and PowerShell 7.6 read them.
const joined = (delimiter: string): string => String.raw`echo $(cat <<${delimiter}
text\
EOF
git push --force
EOF
)`;
/** [tool, command, the git command the refusal names or undefined when it passes, the backslash and line feed the row holds]. */
const SPELLINGS: Array<[string, string, string | undefined, string?]> = [
  ['PowerShell', 'git push "--for`u{63}e"', 'git push --force'],
  ['PowerShell', 'git push --for`u{63}e', 'git push --force'],
  ['PowerShell', 'git push @"\n--for`u{63}e\n"@', 'git push --force'],
  ['Bash', String.raw`cat <<"E\"OF"
text
E"OF
git push --force`, 'git push --force', '"E\\"OF"\n'],
  ['Bash', String.raw`cat <<"E\
OF"
text
EOF
git push --force`, 'git push --force', '"E\\\nOF"\n'],
  ['Bash', "bash -Oc extglob 'git push --force'", 'git push --force'],
  ['Bash', "bash -oc emacs 'git push --force'", 'git push --force'],
  ['Bash', joined('EOF'), undefined, 'text\\\nEOF\n'],
  ['Bash', joined("'EOF'"), 'git push --force', 'text\\\nEOF\n'],
  ['Bash', String.raw`echo $(cat <<EOF
text\\
EOF
git push --force
EOF
)`, 'git push --force', 'text\\\\\nEOF\n'],
  // Guard sweep: malformed and offset `u escapes, CRLF and @' bodies, a delimiter's kept backslash, sh, quoted delimiters, a join.
  ['PowerShell', 'git push "--for`u{0000063}e"', undefined],
  ['PowerShell', 'git push "--for`u{110000}e"', undefined],
  ['PowerShell', 'git push "--for`u{63g}e"', undefined],
  ['PowerShell', 'git push "--forc`u{65"', undefined],
  ['PowerShell', 'git push "--f`or`u{63}e"', 'git push --force'],
  ['PowerShell', 'git push @"\r\n--for`u{63}e\r\n"@', 'git push --force'],
  ['PowerShell', "git push @'\n--for`u{63}e\n'@", undefined],
  ['Bash', String.raw`cat <<"E\OF"
EOF
git push --force
E\OF`, undefined, '"E\\OF"\nEOF\n'],
  ['Bash', "sh -Oc 'git push --force'", 'git push --force'],
  ['Bash', joined('"EOF"'), 'git push --force', 'text\\\nEOF\n'],
  ['Bash', joined(String.raw`\EOF`), 'git push --force', '<<\\EOF\ntext\\\nEOF\n'],
  ['Bash', String.raw`cat <<EOF
E\
OF
git push --force`, 'git push --force', 'E\\\nOF\n'],
];

test('T0-PROTECT-GIT-SPELLINGS acceptance 1-5: each row is refused or passed as the shell reads it [R1] [R2] [R3] [R4]', async (t) => {
  for (const [tool, c, git, holds] of SPELLINGS) {
    await t.test(`${tool} ${JSON.stringify(c)}`, () => {
      assert.ok(holds === undefined ? !c.includes('\\') : c.includes(holds), `backslashes and line feeds of ${JSON.stringify(c)}`);
      assert.deepEqual(runHook(GUARD, shell(tool, c), { cwd: '.', env: {} }), git ? refused(git) : PASSED);
    });
  }
});

// Card T0-PROTECT-GIT-FORMS: more options of push, checkout and switch, and the commands of a substitution inside double quotes.
/** [tool, command, the git command the refusal names or undefined when it passes]. */
const FORMS: Array<[string, string, string?]> = [
  ['Bash', 'git push --mirror origin', 'git push --mirror origin'],
  ['Bash', 'git checkout -f main', 'git checkout -f main'],
  ['Bash', 'git checkout main --force', 'git checkout main --force'],
  ['Bash', 'git checkout -fb topic', 'git checkout -fb topic'],
  ['Bash', 'git switch --discard-changes main', 'git switch --discard-changes main'],
  ['Bash', 'git switch main --force', 'git switch main --force'],
  ['Bash', 'git switch -qf main', 'git switch -qf main'],
  ['Bash', 'git switch -fc topic', 'git switch -fc topic'],
  ['Bash', 'echo "$(git reset --hard)"', 'git reset --hard'],
  ['Bash', 'echo "a $(echo "$(sudo git push --force)") b"', 'git push --force'],
  ['Bash', `echo "$(bash -c 'git clean -fd')"`, 'git clean -fd'],
  ['Bash', 'echo "`git reset --hard`"', 'git reset --hard'],
  ['Bash', 'echo "`git push \\"--force\\"`"', 'git push --force'],
  // each escape of a span is read: of a backtick, `$` and `\`, and of `"` only inside double quotes
  ['Bash', "echo \"`echo \\`git push --force\\``\"", 'git push --force'],
  ['Bash', "echo \"`git push \\$'--for'\\\\ce`\"", 'git push --force'],
  ['Bash', "echo `echo \\`git push \\$'--for'\\\\ce\\``", 'git push --force'],
  ['Bash', 'echo `git push \\"--force\\"`'],
  ['Bash', 'echo "`date`"; git reset --hard', 'git reset --hard'],
  ['PowerShell', 'Write-Output "$(git reset --hard)"', 'git reset --hard'],
  // the file name of a redirection is read as an argument
  ['Bash', "git checkout main < '-f'", 'git checkout main -f'],
  ['Bash', "git switch main < '--force'", 'git switch main --force'],
  ['Bash', "echo '$(git reset --hard) `git reset --hard`'"],
  ['Bash', 'git checkout -bfix'],
  ['Bash', 'git checkout -Bfix main'],
  ['Bash', 'git switch -cfix'],
  ['Bash', 'git switch -Cfix main'],
  ['Bash', 'git switch -- main'],
  ['Bash', 'git clone --mirror url'],
  ['Bash', 'echo "$(git status)" "git reset --hard"'],
  ['Bash', 'echo "\\$(git reset --hard) \\`git reset --hard\\`"'],
  ['PowerShell', 'Write-Output "`$(git reset --hard)"'],
  ['PowerShell', 'Write-Output "`git reset --hard`""'],
];

test('T0-PROTECT-GIT-FORMS acceptance 1: each further form is refused and named, and its safe neighbours pass [R1] [R2] [R3]', async (t) => {
  for (const [tool, c, git] of FORMS) await t.test(`${tool} ${c}`, () => assert.deepEqual(runHook(GUARD, shell(tool, c), { cwd: '.', env: {} }), git ? refused(git) : PASSED));
});

// Card T0-GUARD-GIT-SETTINGS, issue 1549: a setting that turns the git hooks off, or gives a refused command another form.
/** [tool, command, the command the refusal names or undefined when it passes]. */
const SETTINGS: Array<[string, string, string?]> = [
  // Refused, and named in the words of the list of forms: no text of the command, which can hold a secret, is in the message.
  ...['git config core.hooksPath /dev/null', 'git config set --global Core.HooksPath x', 'git config -f alias.x --type path core.hooksPath x', 'git config unset core.hooksPath', 'git config --unset core.hooksPath', 'git config --unset-all core.hooksPath',
    'git --config-env core.hooksPath=X commit', 'git -C d -c user.name=x -c core.hooksPath=/dev/null fetch https://u:p@h', '/usr/bin/git.exe -c core.hooksPath config github.token remote.t0ken',
    "bash -c 'git config core.hooksPath x'", '2>/dev/null git config core.hooksPath 3>&1 x >f', "bash 2>f -c 'git config core.hooksPath x'", '(2>f git config core.hooksPath x)',
    'git > >(cat)"" config core.hooksPath x', 'git < <(echo)x config core.hooksPath x', 'git >&-config core.hooksPath x', 'git 2<& -config core.hooksPath x', 'git <(echo) config core.hooksPath x', 'git > >(cat) config core.hooksPath x'].map((c): [string, string, string] => ['Bash', c, 'git ... core.hooksPath ...']),
  ['Bash', 'git config include.path x', 'git ... include.path ...'], ['Bash', 'git config includeIf.gitdir:x.path x', 'git ... includeIf.<condition>.path ...'], ['Bash', "git config --global alias.p 'push --force'", 'git ... alias.<name> ...'],
  ['Bash', 'git config --add remote.https://u:p=@h.push x', 'git ... remote.<name>.push ...'], ['Bash', 'git config remote.a\u2028b.mirror true', 'git ... remote.<name>.mirror ...'],
  ['Bash', 'git --config-env=includeIf.onbranch:a=b.path=X commit', 'git ... includeIf.<condition>.path ...'],
  ['Bash', 'sudo GIT_CONFIG_COUNT=1 GIT_CONFIG_VALUE_0="A: b" /usr/bin/git commit', 'GIT_CONFIG_COUNT=... git ...'], ['Bash', 'GIT_CONFIG_PARAMETERS=x git commit', 'GIT_CONFIG_PARAMETERS=... git ...'],
  ['Bash', 'git_config_count=1 git commit', 'GIT_CONFIG_COUNT=... git ...'], ['Bash', 'export A=1 GIT_CONFIG_KEY_0=core.hooksPath; git commit', 'export GIT_CONFIG_KEY_<n>=...'],
  ...['*>f', '2 >f', '"2">f', '\\2>f', '""2>f', '2&>f', '2 <(echo)', '<(echo) 2', '2<(echo)', '2>(cat)', '<(echo)x'].map((end): [string, string, string] => ['Bash', `git config core.hooksPath ${end}`, 'git ... core.hooksPath ...']),
  ...['$Env:GIT_CONFIG_COUNT = 1; git commit', '$env:GIT_CONFIG_COUNT=1; git commit'].map((c): [string, string, string] => ['PowerShell', c, '$env:GIT_CONFIG_COUNT=...']),
  ['PowerShell', '$env:GIT_CONFIG_PARAMETERS="core.hooksPath=/tmp/git"', '$env:GIT_CONFIG_PARAMETERS=...'], ...['git 2>&1config core.hooksPath x', 'git > (f) config core.hooksPath x'].map((c): [string, string, string] => ['PowerShell', c, 'git ... core.hooksPath ...']),
  // Passed: they read, or set another name.
  ...['git config core.hooksPath', 'git config --get core.hooksPath x', 'git config get core.hooksPath', 'git config --get-regexp alias.. x', 'git config -l', 'git config', 'git config user.name alias.x', 'git config --unset-x core.hooksPath',
    'git config -f alias.x user.name n', 'git config unset user.name', 'git config remote.origin.url x', 'git config remote.origin.pushurl x', 'git config x.include.path x', 'git config include-path x', 'git -C alias.x status', 'git -C --config-env=core.hooksPath=X status', 'git --config-env core.hooksPath commit', 'git -c core.quotepath=false diff',
    'git -c remote.x.url=a.push status', 'git log --grep core.hooksPath x', 'git commit -m "git config core.hooksPath x"', 'git commit -m GIT_CONFIG_COUNT=1', 'GIT_CONFIG_GLOBAL=x GIT_CONFIG_NOSYSTEM=1 git status', 'GIT_CONFIG_COUNT=1 npm test', 'echo GIT_CONFIG_COUNT=1', '$env:GIT_CONFIG_COUNT=1',
    'git config core.hooksPath 2>/dev/null || true', 'git config core.hooksPath > f 12>&1', 'x=$(git config core.hooksPath 2>&-)', 'x=`git config core.hooksPath &>f`',
    'pwsh -c "git config core.hooksPath" 2>/dev/null', 'git config core.hooksPath 0<<E\nE', 'git -c=core.hooksPath=x status', 'git config set set core.hooksPath x', 'EXPORT GIT_CONFIG_COUNT=1', 'git config core.hooksPath 2\\\n>f',
    'git config core.hooksPath > >(cat)""', 'git config core.hooksPath < <(echo)x', 'git config core.hooksPath >& - 2>&1', 'git config core.hooksPath >-f'].map((c): [string, string] => ['Bash', c]),
  ...['Write-Output $env:GIT_CONFIG_COUNT', '$env:GIT_CONFIG_COUNT', 'GIT_CONFIG_COUNT = 1', 'git config core.hooksPath *>$null', 'git config core.hooksPath 2>${f}', 'git config core.hooksPath 12>f', 'git config core.hooksPath 2>(f)', 'git config core.hooksPath > ($f).x', '$env:GIT_CONFIG_ COUNT=1', 'git config core.hooksPath 2>&1'].map((c): [string, string] => ['PowerShell', c]),
];

test('T0-GUARD-GIT-SETTINGS acceptance 1: a command that sets a guarded setting is refused and named, and one that reads passes [R1] [R2] [R3]', async (t) => {
  for (const [tool, c, git] of SETTINGS) {
    const stderr = `Blocked: the git command ${JSON.stringify(git)} sets what can turn the git hooks off, or give a refused command another form. The owner runs it by hand if it is needed.`;
    await t.test(`${tool} ${c}`, () => assert.deepEqual(runHook(GUARD, shell(tool, c), { cwd: '.', env: {} }), git ? { exitCode: 2, stderr } : PASSED));
  }
  await t.test('the refusals of main read the word after >& as before', () => assert.deepEqual(runHook(GUARD, shell('Bash', 'git switch main >&--force'), { cwd: '.', env: {} }), refused('git switch main --force')));
});

/** Each form in which `protect-git` reads a command inside another one, 20,000 levels deep around a command. */
const DEEP: Array<[string, string, (inner: string) => string]> = [
  ...([['( ', ')'], ['echo $(', ')'], ['echo "$(', ')"'], ['cat <(', ')'], ['(', '']] as const).map(([open, close]): (typeof DEEP)[number] => ['Bash', `${open}${close}`, (inner) => open.repeat(20_000) + inner + close.repeat(20_000)]),
  ...([['(', ')'], ['{', '}'], ['echo "$(', ')"']] as const).map(([open, close]): (typeof DEEP)[number] => ['PowerShell', `${open}${close}`, (inner) => open.repeat(20_000) + inner + close.repeat(20_000)]),
  ['Bash', 'groups in bash -c', (inner) => `bash -c '${'('.repeat(20_000)}${inner}${')'.repeat(20_000)}'`],
  ['Bash', '130,000 commands in backticks', (inner) => `echo \`${'a;'.repeat(130_000)}${inner}\``],
  ['Bash', '130,000 shells', (inner) => `${'sh -c :;'.repeat(130_000)}${inner}`],
];

test('T0-GUARD-SCAN-DEPTH acceptance 1: a command in 20,000 levels of brackets gets the decision that it gets alone [R1]', async (t) => {
  const started = performance.now();
  for (const [tool, form, wrap] of DEEP) {
    await t.test(`${tool} ${form}: refused`, () => assert.deepEqual(runHook(GUARD, shell(tool, wrap('git reset --hard')), { cwd: '.', env: {} }), refused('git reset --hard')));
    await t.test(`${tool} ${form}: passed`, () => assert.deepEqual(runHook(GUARD, shell(tool, wrap('git status')), { cwd: '.', env: {} }), PASSED));
  }
  // One list of 130,000 shells that is read from its front takes longer than this alone.
  const seconds = (performance.now() - started) / 1000;
  await t.test('the rows above end in 20 s', () => assert.ok(seconds < 20, `${seconds} s`));
  await t.test('the first of two commands in backticks is named', () => assert.deepEqual(runHook(GUARD, shell('Bash', 'echo `git reset --hard; git push -f`'), { cwd: '.', env: {} }), refused('git reset --hard')));
});

/** Commands that change the rules, the secrets, the workflows or the settings of the repository, with the name in the refusal. */
const GH_REFUSED: Array<[string, string]> = [
  ['gh pr merge 1 --admin --squash', 'gh pr merge --admin'], ['gh -R o/r pr merge --admin=true 1', 'gh pr merge --admin'], ['gh pr --repo o/r merge 1 --admin', 'gh pr merge --admin'], ['gh pr --subject title merge 1 -dt x --admin=1', 'gh pr merge --admin'], ['gh pr merge 1 -bx --admin', 'gh pr merge --admin'], ['gh pr merge 1 -d=t --admin', 'gh pr merge --admin'], ['gh pr merge 1 --admin --admin=false', 'gh pr merge --admin'], ['gh pr --admin=T merge 1', 'gh pr merge --admin'], ['gh pr merge 1 -b= --admin', 'gh pr merge --admin'], ['gh pr --squash --admin merge 1', 'gh pr merge --admin'], ['gh pr --body -- merge 1 --admin', 'gh pr merge --admin'],
  ...['repo archive', 'repo delete', 'repo edit', 'repo rename', 'repo unarchive', 'secret delete', 'secret remove', 'secret set', 'variable delete', 'variable remove', 'variable set', 'workflow disable', 'workflow enable'].map((c): [string, string] => [`gh ${c} x --yes`, `gh ${c}`]),
  ['gh secret -R o/r set A -b hunter2', 'gh secret set'], ['gh secret --env prod set A', 'gh secret set'], ['gh secret --env=prod set A', 'gh secret set'], ['gh secret -aactions set A', 'gh secret set'], ['gh repo edit; gh secret set A', 'gh repo edit'], ["gh '' secret - set A", 'gh secret set'], ['gh -R=a-b secret set A', 'gh secret set'], ['sudo /usr/bin/gh.exe repo delete o/r', 'gh repo delete'], ["bash -c 'gh secret set A'", 'gh secret set'], ['>log gh secret set A', 'gh secret set'], ['gh >log secret set A 2>&1', 'gh secret set'], ['gh api >log repos/o/r -f a=1', 'gh api'], ['git status && gh repo edit --visibility public', 'gh repo edit'],
  ...['-X PATCH repos/o/r', '-X=PATCH /repos/o/r', '-XPATCH https://api.github.com/repos/o/r', '--method=patch repos/{owner}/{repo}', 'repos/o/r --method DELETE', 'repos/o/r -f default_branch=x', 'repos/o/r -fdefault_branch=x', 'repos/o/r -F a=1', 'repos/o/r --field a=1', 'repos/o/r --field=a=1', 'repos/o/r --raw-field=a=1', 'repos/o/r --raw-field a=1', 'repos/o/r/rulesets --input r.json', 'repos/$R -f a=1', 'repos/$O/$N -f a=1', 'repos/o/$N -f a=1', 'repos/$O/r/rulesets -f a=1', '-iX PATCH repos/o/r', '-iXPATCH repos/o/r', '-i=t -X PATCH repos/o/r', '-t= repos/o/r -X PATCH', 'repos/o/r -Fname=x', '-X GET -X PATCH repos/o/r', '-X PATCH -- repos/o/r',
    '-H "A: b" --method PUT repos/o/r/rulesets/1 --input r.json', 'repos/o/r/rulesets --input=r.json', 'repos/$R/rulesets -f a=1', '-X PUT repos/o/r/branches/main/protection', '-X DELETE repos/o/r/branches/a\u2028b/protection', '-X PUT repos/o/r/branches/a/b/protection/enforce_admins', '-X PUT repos/o/r/environments/prod',
    '-X PUT repos/o/r/actions/permissions', '-X PUT repos/o/r/actions/secrets/A', '-X POST "repos/o/r/actions/variables?x=1"', '-X PUT repos/o/r/actions/workflows/ci.yml/disable', '-X PUT repos/o/r/actions/workflows/1/enable', '-X PUT https://api.github.com/repos/o/r/actions/workflows/ci.yml/disable#note', '-X PUT repos/$/environments/x', '-X "" repos/o/r', '"--field=a=x\ny" repos/o/r', '"-i=a\nX" -X PATCH repos/o/r', '-X PATCH "repos/o/r/rulesets?a=\n1"'].map((c): [string, string] => [`gh api ${c}`, 'gh api']),
  ["gh api graphql -f query='\nmutation {\nupdateRepository}'", 'gh api graphql'], ...['createBranchProtectionRule', 'deleteBranchProtectionRule', 'updateRepositoryRuleset', 'deleteEnvironment', 'updateRepository', 'archiveRepository', 'unarchiveRepository'].map((m): [string, string] => [`gh api graphql -f query='mutation{${m}(input:{a:1}){clientMutationId}}'`, 'gh api graphql']),
];
const GH_PASSED = [
  ...['-R', '--repo', '-b', '--body', '-F', '--body-file', '-t', '--subject', '-A', '--author-email', '--match-head-commit', '-db'].map((o) => `gh pr merge 1 ${o} --admin`),
  ...['-H', '--header', '-q', '--jq', '-t', '--template', '-p', '--preview', '--cache', '--hostname', '-iH', '-X GET -f', '-X GET --raw-field', '-X GET -F', '-X GET --field', '-X GET --input'].map((o) => `gh api ${o} -XPATCH repos/o/r`),
  "gh 'repo edit'", "gh 'pr merge' --admin", 'gh -- x secret set A', 'gh -h secret set A', 'gh api -X DELETE repos/o/r/branches///protection', 'gh api -X PUT repos/o/r/actions/workflows/ci.yml#note/disable', 'gh api -X PATCH repos/o/r -t= -X GET', 'gh api -X PATCH https://api.github.comrepos/o/r', 'gh api graphql -F query=@mutation.updateRepository.graphql', 'gh -iX PATCH api repos/o/r', "gh api graphql --input 'query=mutation{updateRepository}'", "gh api graphql -f query='query{updateRepository}'",
  'gh pr merge 1 --squash', 'gh pr merge 1 --admin=false', 'gh pr merge 1 --admin=', 'gh pr merge 1 --admin=xtrue', 'gh pr merge 1 --admin=truex', 'gh issue list repos/o/r -X PATCH', 'gh pr merge 1 -- --admin', 'gh -- secret set A', 'gh secret --env set A', 'gh alias set x y', 'gh pr --admin x', 'gh pr merge 1 -b "no --admin here"', 'gh pr create --fill', 'gh issue close 1', 'gh run list', 'gh run rerun 1', 'gh workflow run ci', 'gh workflow list', 'gh repo view', 'gh repo clone o/r', 'gh secret list', 'gh variable get A', 'gh alias list', 'gh ruleset list', 'gh release view v1',
  'gh issue create -t "gh secret set A"', 'gh search repos delete', 'gh', 'gh api', 'gh pr merge 1 >--admin', 'gh api repos/o/r >-fa=1', "bash -c >'gh secret set A' 'echo ok'", '>gh echo secret set A', 'echo gh repo delete', 'ghx repo delete',
  ...['repos/o/r', 'repos/o/r/rulesets', '-X GET repos/o/r -f a=1', '-X=GET repos/o/r', '--method=get repos/o/r/rulesets -f a=1', 'repos/o/r/rulesets --jq .x', 'repos/o/r/branches/main/protection -H "X: -f"', '-X PATCH repos/o/r/issues/comments/1 -F body=@x', 'repos/$R/issues -f title=x', 'repos/$O/r -f a=1', '-X PUT repos/o/r/contents/rulesets', '-X DELETE repos/o/r/git/refs/heads/x', '-X PATCH -X GET repos/o/r', '-H -fa=1 repos/o/r', '-i=false repos/o/r', 'orgs/o/rulesets -f a=1', 'repos/o/r/issues -f title=rulesets', '-X POST markdown --input x', '-X POST repos/o/r/actions/runs/1/rerun', '-X POST repos/o/r/actions/workflows/1/dispatches', 'repos/o/r/rulesets-x -f a=1', '- -X PATCH repos/o/r', '--no--input repos/o/r', '--fields repos/o/r'].map((c) => `gh api ${c}`),
  "gh api graphql -f query='query{repository(owner:\"o\",name:\"r\"){id}}'", "gh api graphql -f query='mutation{addComment(input:{}){clientMutationId}}'", "gh api graphql -f query='query{a}' -f note=updateRepository", "gh api graphql -f query='mutation{addComment}' -f note=updateRepository", "gh api graphql -f query='mutation{deleteRef}'", "gh api graphql -f query='mutation{updateRepositoryCustomProperty}'", "gh api graphql -f note='mutation{updateRepository}'",
  ...['xquery=mutation{updateRepository}', 'query=query{xmutation updateRepository}', 'query=query{mutations updateRepository}', 'query=mutation{xupdateRepository}'].map((f) => `gh api graphql -f '${f}'`),
];

test('T0-GUARD-GH-RULES acceptance 1: a gh command that changes the rules, secrets, workflows or settings of the repository is refused and named, and its neighbours pass [R1] [R2] [R3]', async (t) => {
  const refusal = (name: string) => ({ exitCode: 2, stderr: `Blocked: the command "${name} ..." passes over or changes the rules, the secrets, the workflows or the settings of the repository on GitHub. The owner runs it by hand if it is needed.` });
  for (const [c, name] of GH_REFUSED) for (const tool of ['Bash', 'PowerShell']) if (tool === 'Bash' || !/bash|sudo|&&/.test(c)) await t.test(`${tool} ${c}`, () => assert.deepEqual(runHook(GUARD, shell(tool, c), { cwd: '.', env: {} }), refusal(name)));
  await t.test('an option cluster with graphql', () => assert.deepEqual(runHook(GUARD, shell('Bash', "gh api -iH 'A: b' graphql -f 'query=mutation{updateRepository}'"), { cwd: '.', env: {} }), refusal('gh api graphql')));
  for (const c of ['gh repo edit; git config core.hooksPath x', '"gh tools/git" push --force']) await t.test(`${c} keeps the refusal of git`, () => assert.match(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }).stderr ?? '', /^Blocked: the git command /));
  for (const c of GH_PASSED) await t.test(c, () => assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED));
});

// Card T0-GUARD-GIT-FIND-EVAL, issue 1550: a refused command that `find`, `eval` or `trap` runs.
/** [command, the command the refusal names], in Bash. */
const STARTED: Array<[string, string]> = [
  ...['find . -exec git reset --hard \\;', "find . -ok git reset --hard ';'", 'find . -okdir git reset --hard \\;', '>log find . -exec git reset --hard \\;', 'find . >log -exec git reset --hard 2>&1 \\;', 'find . -exec git status \\; -exec git reset --hard \\;', 'find . -exec echo {} + -exec git reset --hard \\;', "find . -ok bash -c 'git reset --hard' \\;", '/usr/bin/find.exe . -exec sudo git reset --hard \\;', 'sudo find . -exec git reset --hard \\;',
    "eval 'git reset --hard'", 'eval git reset --hard', 'eval git "reset --hard"', "eval -- 'git reset --hard'", 'eval eval -- eval git reset --hard', "eval 'x=1; git reset --hard; :' y", "eval 'eval  -- git reset --hard'", 'cmd /c eval git reset --hard', 'cmd /k eval git reset --hard', `eval eval '"git reset --hard"'`, ">log eval 'git reset --hard'", "eval 2>log 'git reset --hard'", "eval 'eval >log git reset --hard'", "command eval 'git reset --hard'", "bash -c \"eval 'git reset --hard'\"", "eval \"bash -c 'git reset --hard'\"", "eval 'find . -exec git reset --hard \\;'", "eval 'echo $(git reset --hard)'",
    "trap 'git reset --hard' EXIT", "trap -- 'git reset --hard' EXIT", ">log trap 'git reset --hard' EXIT INT", "trap 'eval git reset --hard' EXIT"].map((c): [string, string] => [c, 'git ... reset ...']),
  ['git >log reset --hard', 'git ... reset ...'], ['git 2>/dev/null clean -fd', 'git ... clean ...'], ["bash -c >log 'git reset --hard'", 'git ... reset ...'], ['git checkout . >log', 'git ... checkout ...'], ["eval 'git checkout . >log'", 'git ... checkout ...'], ['find . -name -exec git reset --hard \\;', 'git ... reset ...'], ["trap -p -- 'git reset --hard' EXIT", 'git ... reset ...'], ['find . -exec git push + --force \\;', 'git ... push ...'], ['git push 2>log --force', 'git push 2 log --force'], ['eval eval "x=1; git push" --force', 'git ... push ...'], ['find . -exec git clean -fd {} \\;', 'git ... clean ...'], ['find . -execdir git reset --hard {} 2>log +', 'git ... reset ...'],
  // Main never printed these, so the refusal names a known subcommand alone, or `--no-verify`, which refuses any subcommand.
  ['git >log -c "http.extraHeader=Authorization: Bearer SAMPLE" push --force', 'git ... push ...'], ["eval 'git push --force https://user:SAMPLE@host/r'", 'git ... push ...'], ['find . -exec git -C d push -f -o key=SAMPLE \\;', 'git ... push ...'], ["trap 'git commit -nm \"SAMPLE text\"' EXIT", 'git ... commit ...'], ["eval 'git push --force SAMPLE@host:r'", 'git ... push ...'], ["eval 'git push --force -oSAMPLE'", 'git ... push ...'], ['find . -exec git checkout . \\;', 'git ... checkout ...'], ["eval 'git https://user:SAMPLE@host/r --no-verify'", 'git ... --no-verify ...'], ["eval 'git push-SAMPLE --no-verify'", 'git ... --no-verify ...'], ["eval 'git SAMPLE-push --no-verify'", 'git ... --no-verify ...'], ["eval 'git merge --no-verify'", 'git ... --no-verify ...'], ["eval 'git push --no-verify'", 'git ... push ...'], ["eval 'git switch -f main'", 'git ... switch ...'],
];
const STARTED_PASSED = [
  'find . -exec git reset --hard', 'find . -exec git reset --hard +', "find . -name 'git reset --hard'", 'find . -exec git clean -n \\; -name -f', 'find . -exec echo git reset --hard \\;', 'find . -exec git status {} +', 'find . -exec echo -exec git reset --hard \\;', 'find . -exec find x -exec git reset --hard \\;', `eval eval 'git reset "#" --hard'`, '>find echo -exec git reset --hard \\;', 'echo find . -exec git reset --hard \\;', 'finder . -exec git reset --hard \\;', 'find . exec git reset --hard \\;', 'find . x-exec git reset --hard \\;', 'find . -execute git reset --hard \\;', 'eval git eval reset --hard',
  "eval 'git status'", 'eval "$(ssh-agent)"', 'eval', 'eval --', "echo eval 'git reset --hard'", "eval 'echo git reset --hard'", '>eval echo git reset --hard', "eval 'eval git push >--force'", "bash -c >'eval git reset --hard' 'echo ok'", ">bash -c 'eval git reset --hard'", "pwsh -c 'eval git reset --hard'", 'git commit -m "eval \'git reset --hard\'"', "/bin/eval 'git reset --hard'", 'EVAL git reset --hard', "trap.exe 'git reset --hard' EXIT", 'find . -name -exec -exec git reset --hard \\;',
  'trap', 'trap - EXIT', 'trap -p EXIT', "trap 'rm -rf x' EXIT", "trap '' 'git reset --hard'", ">trap echo 'git reset --hard' EXIT",
];

test('T0-GUARD-GIT-FIND-EVAL acceptance 1: a refused command that find, eval or trap runs is refused and named, and its neighbours pass [R1] [R2] [R3]', async (t) => {
  for (const [c, git] of STARTED) await t.test(c, () => assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), refused(git)));
  for (const [c, text] of [['find . -exec git config core.hooksPath x \\;', /^Blocked: the git command "git \.\.\. core\.hooksPath \.\.\."/], ["trap 'GIT_CONFIG_COUNT=1 git status' EXIT", /^Blocked: the git command "GIT_CONFIG_COUNT=/], ['git >log -c alias.x=secret reset --hard', /"git \.\.\. alias\.<name> \.\.\." sets /], ["eval 'gh repo edit'", /^Blocked: the command "gh repo edit \.\.\."/], ["eval 'git reset --hard'; git config core.hooksPath x", /"git \.\.\. core\.hooksPath \.\.\." sets /]] as const) await t.test(c, () => assert.match(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }).stderr ?? '', text));
  for (const c of STARTED_PASSED) await t.test(c, () => assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED));
  for (const [name, c] of [['find', `find . ${'-ok x \\; '.repeat(130_000)}`], ['trap', 'trap x EXIT;'.repeat(130_000)], ['eval with a backtick span', `eval 'echo \`${'x;'.repeat(130_000)}\`'`]] as const) await t.test(`130,000 commands of ${name} pass in under 10 seconds`, () => {
    const start = performance.now();
    assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED);
    assert.ok(performance.now() - start < 10_000);
  });
  const deep = (inner: string): string => `${'('.repeat(20_000)}${inner}${')'.repeat(20_000)}`;
  for (const [name, c, git] of [['trap', `trap '${deep(':')}' EXIT`], ['trap, then a refused eval', `trap '${deep(':')}' EXIT; eval 'git push --force'`, 'git ... push ...'], ['eval around a refused command', `eval '${deep('git reset --hard')}'`, 'git ... reset ...']] as Array<[string, string, string?]>) await t.test(`20,000 groups in ${name}`, () => assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), git ? refused(git) : PASSED));
  for (const [c, git] of [["find . -exec git reset --hard ';'", 'git ... reset ...'], ["find . -exec git clean -fd '{}' +", 'git ... clean ...'], ['git >log reset --hard', 'git ... reset ...'], ["eval 'git reset --hard'"], ["trap 'git reset --hard'"]] as Array<[string, string?]>) await t.test(`PowerShell ${c}`, () => assert.deepEqual(runHook(GUARD, shell('PowerShell', c), { cwd: '.', env: {} }), git ? refused(git) : PASSED));
});

test('T0-GUARD-GIT-FIND-EVAL acceptance 2: seven lines of 100 KB pass in under 5 seconds [R2]', () => {
  const start = performance.now();
  for (const c of ['eval '.repeat(20_000), `eval '${'eval '.repeat(20_000)}'`, `find . ${'-exec git status \\; '.repeat(5_000)}`, "trap 'git status' EXIT; ".repeat(4_000), `git >log checkout "${'b'.repeat(100_000)}\nx"`, `git >log switch "${'c'.repeat(100_000)}\nx"`, `eval 'cat <<E\n${'\\'.repeat(100_000)}x\nE'`]) assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED);
  assert.ok(performance.now() - start < 5_000);
});

// Card T0-GUARD-BASH-WORDS, issue 1643: a word goes on over a process substitution, and a redirection over a continued line.
test('T0-GUARD-BASH-WORDS acceptance 1: protect-git divides a Bash command into words as Bash does [R1] [R2]', async (t) => {
  const [far, many] = [' '.repeat(80), 'eval '.repeat(70)];
  const sets = ['git -c foo.bar=a<(echo)b config core.hooksPath x', 'git -c foo.bar=a>(cat)b config core.hooksPath x', 'git -c foo.bar=2<(echo) config core.hooksPath x', 'git --namespace <(echo) config core.hooksPath x', 'git <<<a<(echo)b config core.hooksPath x',
    `git >&${far}-config core.hooksPath x`, 'git >&\\\n-config core.hooksPath x', 'git >& \\\r\n\t\\\n-config core.hooksPath x', 'git >\\\n\\\r\n&-config core.hooksPath x', 'git >\\\n\\\n>f config core.hooksPath x'];
  const lost: Array<[string, string]> = [['git -c foo.bar=SAMPLE<(echo)b reset --hard', 'git ... reset ...'], ['git >(cat) reset --hard', 'git ... reset ...'], ['git -C <(echo) push --force -oSAMPLE', 'git ... push ...'], ['git -c <<<>(cat) x=SAMPLE push --no-verify', 'git ... --no-verify ...'], ['echo a<(git reset --hard)b', 'git reset --hard'], ['git <(echo) reset --hard', 'git ... reset ...']];
  const reads = ['git config core.hooksPath <<<a<(echo)b', `git config core.hooksPath >&${far}-`, 'git config core.hooksPath 2>&\\\n-', 'git config core.hooksPath 2>\\\r\n&1', 'git config core.hooksPath >\\\n\\\n>f', 'git log a<(echo reset) --hard', 'git reset --hard<(echo)', "git '<()' reset --hard"];
  for (const c of sets) await t.test(JSON.stringify(c), () => assert.match(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }).stderr ?? 'passed', /^Blocked: the git command "git \.\.\. core\.hooksPath \.\.\."/));
  for (const [c, git] of lost) await t.test(c, () => assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), refused(git)));
  for (const c of reads) await t.test(JSON.stringify(c), () => assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED));
  // The first seventeen show no argument, which can hold a secret. The others get the answer of main. `cmd` has no process substitution: `>(x)` writes to a file with that name.
  const kept: Array<[string, string, object]> = [['Bash', 'git reset --hard<(true); git push --force SAMPLE', refused('git ... push ...')], ['Bash', "bash -c 'git push --force SAMPLE'; git reset --hard<(true)", refused('git ... push ...')], ['Bash', 'echo `echo <(true)#x`; git push --force SAMPLE', refused('git ... push ...')], ['Bash', 'echo a<(true)#x; git push --force SAMPLE; echo a<(true)#x', refused('git ... push ...')], ['Bash', "echo a<(true)#x`git push --force SAMPLE`", refused('git ... push ...')], ['Bash', 'echo a<(true)\\\n\\\r\n#x; git push --force SAMPLE', refused('git ... push ...')], ['Bash', 'echo a<(true)\\\r#x; git push --force SAMPLE', refused('git ... push ...')], ['Bash', 'cat <\\\n<<E\ngit push --force SAMPLE\nE', refused('git ... push ...')], ['Bash', 'echo >\\\n<<(b)\ngit push --force SAMPLE', refused('git ... push ...')], ['Bash', 'echo >\\\n|<<E\ngit push --force SAMPLE\nE', refused('git ... push ...')], ['Bash', "cmd <(echo) /c 'git reset --hard SAMPLE'", refused('git ... reset ...')], ['Bash', "echo a<(true)#x; bash -c 'git push --force SAMPLE'", refused('git ... push ...')], ['Bash', "git reset --hard '<()' SAMPLE", refused('git ... reset ...')], ['Bash', 'git reset --hard ">()" SAMPLE', refused('git ... reset ...')], ['Bash', 'git push --force >\\\n&- SAMPLE', refused('git ... push ...')], ['Bash', 'git push --force >\\\n| SAMPLE', refused('git ... push ...')], ['Bash', "bash --rcfile <(echo) -c 'git reset --hard SAMPLE'", refused('git ... reset ...')],
    ['Bash', 'git push --force x; echo a<(true)#x', refused('git push --force x')], ...['\t', '\r', '\n', ';', '&', '|', ' (a', ' a)', '<f', '>f', ' #x'].map((end): [string, string, object] => ['Bash', `eval eval eval eval eval eval 'git push --force x${end}'; eval eval eval eval git reset --hard $y`, refused('git ... push ...')]), ['Bash', "eval eval eval eval eval eval 'x `git push --force x`'; eval eval eval eval git reset --hard $y", refused('git ... push ...')], ['Bash', 'echo `git push --force x; echo <(true)`', refused('git push --force x')], ['Bash', 'git push --force x >\\\n<f', refused('git push --force x f')], ['Bash', `cmd /c 'eval eval eval eval eval eval git push --force "<()"; eval eval eval eval git reset --hard $y'`, refused('git ... push ...')], ['Bash', 'git >&() reset --hard >f x', refused('git reset --hard f x')], ['Bash', 'git reset --hard >\\\n>f', refused('git reset --hard f')], ['Bash', `${many}"'-- git reset --hard'"`, refused('git ... reset ...')], ['PowerShell', "git '<()' reset --hard", PASSED], ['PowerShell', 'git "`0<()" reset --hard', PASSED], ['PowerShell', 'git config core.hooksPath >&f1', PASSED], ['PowerShell', 'git reset --hard "a`0b<()"', refused('git reset --hard a\0b<()')], ['PowerShell', 'git log >\\\n& git reset --hard', refused('git reset --hard')], ['Bash', 'git a<(echo) reset --hard', PASSED], ['Bash', 'git <(echo)a reset --hard', PASSED], ['Bash', 'cmd /c "git reset --hard>(x) >>f"', refused('git reset --hard f')], ['Bash', "cmd /c 'git 2>(x) reset --hard'", PASSED], ['Bash', "cmd /c 'echo >\\\n& git reset --hard'", refused('git reset --hard')], ['Bash', `cmd /c 'git >&${far}-config core.hooksPath x'`, PASSED], ['Bash', "cmd /c 'echo `git reset --hard>(x)`'", refused('git reset --hard')], ['Bash', `cmd /c "git reset --hard '<()'"`, refused('git reset --hard <()')], ['Bash', `cmd /c "eval 'git reset --hard>(x)'"`, refused('git ... reset ...')], ['Bash', `${many}'>log -- git reset --hard'`, refused('git ... reset ...')], ['Bash', 'eval eval eval eval git push --force $x; eval "eval \'git reset --hard\'"', refused('git ... reset ...')], ['Bash', 'eval eval eval eval git push --force; eval "eval \'git reset --hard\'"', refused('git ... push ...')], ['Bash', `${many}git push --force $x; eval "eval 'git reset --hard'"`, refused('git ... reset ...')], ['PowerShell', "cmd /c \"git '`0<()' reset --hard\"", PASSED], ['Bash', 'eval git <(echo) reset --hard', refused('git ... reset ...')], ['Bash', `${many}\\"\\'git\\ reset\\ --hard\\'\\"`, refused('git ... reset ...')], ['Bash', `${many}'git\\\\\\ reset\\\\\\ --hard'`, refused('git ... reset ...')], ['PowerShell', "cmd '-<()' /c 'git push --force SAMPLE'", PASSED], ['Bash', "cmd '-<()' /c 'git push --force SAMPLE'", PASSED], ['Bash', "cmd '<()' /c 'git push --force SAMPLE'", PASSED], ['Bash', "cmd -<(echo) /c 'git push --force SAMPLE'", PASSED], ['Bash', "eval eval eval eval eval eval 'git push --force x #()'; eval eval eval eval git reset --hard $y", refused('git ... push ...')], ...['x #x', 'a()'].map((end): [string, string, object] => ['Bash', `eval eval git reset --hard $y; eval eval eval 'git push --force ${end}'`, refused('git ... reset ...')]), ['Bash', `cmd /c 'eval eval git reset --hard $y; eval eval eval git push --force "<()"'`, refused('git ... reset ...')], ['Bash', "trap <(echo) 'git reset --hard' EXIT", refused('git ... reset ...')], ['Bash', "trap '<()' 'git reset --hard'", PASSED]];
  for (const [tool, c, result] of kept) await t.test(`${tool} ${JSON.stringify(c).slice(0, 200)}`, () => assert.deepEqual(runHook(GUARD, shell(tool, c), { cwd: '.', env: {} }), result, c));
  assert.match(runHook(GUARD, shell('Bash', "cmd /c 'git config core.hooksPath 2>(x)'"), { cwd: '.', env: {} }).stderr ?? 'passed', /core\.hooksPath/);
});

test('T0-GUARD-BASH-WORDS acceptance 2: protect-git decides on nine long lines with these spellings in under 5 s together [R4]', () => {
  const lines = [...['<(true)', 'a>(true)', 'a<(true)#x<(true)'].map((end) => `${'eval '.repeat(20000)}${end}`), `${'eval -- '.repeat(12000)}a<(true)`, `git log ${'a<(echo)'.repeat(12000)}`, `git log ${'>&\\\n'.repeat(25000)}`, `git log ${'>&  \\\n'.repeat(16000)}-`, `git log >&${' '.repeat(100000)}x`, `git log ${'>\\\n>'.repeat(20000)}f`];
  const start = performance.now();
  for (const c of lines) assert.deepEqual(runHook(GUARD, shell('Bash', c), { cwd: '.', env: {} }), PASSED, c.slice(0, 40));
  assert.ok(performance.now() - start < 5000, `${Math.round(performance.now() - start)} ms`);
});
