import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH_OPTIONS, parseStatus, refuseToolArgs, verifyLaunch, type DaemonStatus, type LaunchSettings } from '../../src/delivery/web-devtools-checks.ts';
import { WebError } from '../../src/delivery/web.ts';

/** The launch option names of 1.14.0 as the card's Design lists them, with `idleTimeout` of 1.15.0, read independently of the module. */
const CARD_OPTIONS = `idleTimeout categoryInput categoryNavigation categoryEmulation categoryPerformance categoryNetwork categoryNetworkMocks categoryDebugging categoryExtensions categoryExperimentalThirdParty categoryMemory categoryExperimentalWebmcp categoryPwa categoryWebauthn autoConnect browserUrl wsEndpoint wsHeaders headless executablePath isolated userDataDir channel proxyServer chromeArg ignoreDefaultChromeArg acceptInsecureCerts blockedUrlPattern allowedUrlPattern screenshotFormat screenshotQuality screenshotMaxWidth screenshotMaxHeight logFile pageIdRouting devtoolsComments experimentalDevtools experimentalVision memoryDebugging experimentalMemory experimentalStructuredContent experimentalToonFormat experimentalDataFormat experimentalIncludeAllPages experimentalInteropTools experimentalScreencast experimentalFfmpegPath screencastFps experimentalScreencastFps performanceCrux usageStatistics javascriptEvaluation fileNavigations backgroundNewPages sourceMaps maxNavigationSaved clearcutEndpoint clearcutForceFlushIntervalMs clearcutIncludePidHeader slim viaCli redactNetworkHeaders allowUnrestrictedPaths filesystemRoot workspace config watchConfig sessionId`.split(' ');

/** Asserts a refusal of class `refused` whose detail holds `name` and none of `hidden`. */
function refused(tool: string, args: string[], name: string, hidden: string[] = []): void {
  assert.throws(() => refuseToolArgs(tool, args), (err: unknown) => {
    assert.ok(err instanceof WebError, 'a WebError');
    assert.equal(err.failureClass, 'refused');
    assert.ok(err.message.includes(name), `the detail names ${name}: ${err.message}`);
    for (const h of hidden) assert.ok(!err.message.includes(h), `the detail holds no value text: ${err.message}`);
    return true;
  });
}
const passes = (tool: string, args: string[]) => assert.doesNotThrow(() => refuseToolArgs(tool, args));

// Acceptance 1: the lifecycle tool names.
for (const tool of ['start', 'stop', 'status']) test(`acceptance 1: the lifecycle tool ${tool} is refused [R16]`, () => refused(tool, [], tool));
for (const [form, tool] of [['upper case', 'START'], ['mixed case', 'Status'], ['spaces around it', ' stop '], ['a tab before it', '\tstart']] as const) {
  test(`a lifecycle tool name written with ${form} is refused [R16]`, () => refused(tool, [], 'tool'));
}
for (const [form, tool] of [['empty', ''], ['a slash', 'x/start'], ['a backslash', 'x\\take_screenshot'], ['a leading dash', '--headless']] as const) {
  test(`a tool name that is ${form} is refused and its text is not quoted [R16]`, () => refused(tool, [], 'tool', tool === '' ? [] : [tool]));
}
test('a tool name that begins with a lifecycle name passes: status_report', () => passes('status_report', []));
test('a tool name with upper case that is not a lifecycle name passes: List_Pages', () => passes('List_Pages', []));

// Acceptance 2: every launch option name of the card.
for (const name of CARD_OPTIONS) test(`acceptance 2: --${name} is refused [R16]`, () => refused('click', [`--${name}`], name));
test('the exported option list holds every name of the card and nothing else', () => assert.deepEqual([...LAUNCH_OPTIONS].sort(), [...CARD_OPTIONS].sort()));

// Acceptance 3 and the other written forms of one option.
for (const [form, name] of [
  ['--workspace=/', 'workspace'], ['--no-headless', 'headless'], ['--filesystem-root=/', 'filesystemRoot'], ['--allowed-url-pattern=*', 'allowedUrlPattern'],
] as const) test(`acceptance 3: the written form ${form} is refused [R16]`, () => refused('navigate_page', [form], name));
for (const form of [
  '-headless', '--HEADLESS', '-HEADLESS', '--noHeadless', '--NO-HEADLESS', '--headless=false', '--Head-Less', '---headless', ' --headless', '\t-headless', '--headless ', '--headless.x=1',
  '--sessionid=abc', '--session-id', '--allowedUrlPattern=*', '--FILESYSTEM-ROOT=/', '--no-filesystem-root', '--Config=x.json', '-config',
]) test(`the written form ${JSON.stringify(form)} of a launch option is refused [R16]`, () => refused('click', ['--uid', '1', form], 'option'));
// T0-WEB-DEVTOOLS-IDLE-TIMEOUT: the launch option idleTimeout of 1.15.0 in five written forms, and a longer name that passes.
for (const form of ['--idle-timeout', '--idleTimeout=2s', '--idle-timeout=90s', '--no-idle-timeout', '--IDLETIMEOUT']) {
  test(`the written form ${form} of idleTimeout is refused and its detail holds no value [R1]`, () => refused('click', [form], 'idleTimeout', ['2s', '90s']));
}
test('--idleTimeoutMs, a name that only starts with idleTimeout, passes [R1]', () => passes('click', ['--idleTimeoutMs']));
test('a refusal of a written form with a value never quotes the value', () => refused('click', ['--allowed-url-pattern=*://secret-host.example:*/*'], 'allowedUrlPattern', ['secret-host']));

// Acceptance 4: the short aliases in four forms each.
for (const alias of ['u', 'w', 'e']) {
  for (const form of [`-${alias}`, `--${alias}`, `-${alias}=http://x`, `--${alias}=http://x`]) {
    test(`acceptance 4: the short alias form ${form} is refused [R16]`, () => refused('click', [form], alias, ['http://x']));
  }
}
for (const form of ['-U', '--W=http://x', '-xu=http://x', '-hu', '-e5', '-pageId']) test(`the short alias inside ${form} is refused [R16]`, () => refused('click', [form], 'option', ['http://x']));

// Acceptance 5 and 6: what passes.
// A one-dash argument that is not a negative number of yargs-parser (`/^-([0-9]+(\.[0-9]+)?|\.[0-9]+)$/`) is a short group.
for (const [form, alias] of [
  ['-1u=http://x', 'u'], ['-_w=/tmp', 'w'], ['-?e=/tmp/chrome', 'e'], ['-5u', 'u'], ['-u5', 'u'], ['-1e5', 'e'], ['-1e=x', 'e'], ['-0x1e', 'e'],
  ['-=u', 'u'], ['-u.x=1', 'u'], ['-x.u', 'u'], ['-5.u', 'u'], ['-1.5e', 'e'], ['-/w', 'w'], ['-x/u', 'u'], ['-W', 'w'], ['-.e', 'e'], ['-xU', 'u'], ['-1W=x', 'w'],
] as const) test(`the short group ${form} is refused for its alias ${alias} [R16]`, () => refused('click', [form], ` ${alias}`, ['http://x', '/tmp']));
for (const [form, name] of [['--u.x=1', 'u'], ['--u=', 'u'], ['--no-u', 'u'], ['--U', 'u'], ['-headless=', 'headless']] as const) {
  test(`the written form ${form} is refused for ${name} [R16]`, () => refused('click', [form], ` ${name}`));
}
for (const [form, value] of [
  ['a unicode minus before u', '−u'], ['an en dash before w', '–w=x'], ['a value after a real option that holds u', 'http://x/?u=1'],
  ['the value -.5', '-.5'],
] as const) test(`${form} passes: the parser reads no launch alias in it [R16]`, () => passes('fill', ['--value', value]));
// Attempt 4 changed these two from a pass to `refused`: a one-dash argument other than `-` or a number is refused by shape.
for (const [form, value] of [['a full-width u after a dash', '-ｕ'], ['a value after an equals sign that holds u', '-a=u']] as const) {
  test(`${form} is refused: a one-dash group is not one of the three accepted shapes [R16]`, () => refused('fill', ['--value', value], 'option'));
}

// Attempt 4, F2: the accepted shapes of a dash-led argument are `-`, a negative number of yargs-parser and `--<name>[=<value>]`.
const SEPARATORS = [['LF', '\n'], ['CR', '\r'], ['CRLF', '\r\n'], ['U+2028', ' '], ['U+2029', ' '], ['a vertical tab', '\v'], ['a form feed', '\f'], ['NUL', '\0'], ['a tab', '\t']] as const;
const OTHER_UUID = '9a1c0f3e-0b2d-4c5e-8f70-112233445566';
for (const [sep, ch] of SEPARATORS.filter(([s]) => ['LF', 'CR', 'U+2028', 'U+2029'].includes(s))) {
  for (const [what, form, name] of [
    ['a session override', `--sessionId${ch}ignored`, 'sessionId'], ['a launch option', `--headless${ch}ignored`, 'headless'],
    ['a configuration file', `--config${ch}ignored`, 'config'], ['a negation', `--no-headless${ch}ignored`, 'headless'],
  ] as const) test(`F2: ${what} with ${sep} inside the option name is refused [R16]`, () => refused('click', [form, OTHER_UUID], name, [OTHER_UUID]));
}
for (const [sep, ch] of SEPARATORS) {
  for (const [position, form] of [['before', `--${ch}headless`], ['inside', `--hea${ch}dless`], ['after', `--headless${ch}x`]] as const) {
    test(`F2: ${sep} ${position} the option name is refused [R16]`, () => refused('click', [form], 'option'));
    test(`F2: ${sep} ${position} the option name, with =value, is refused [R16]`, () => refused('click', [`${form}=v`], 'option'));
  }
}
for (const form of ['--1a', '--a--b', '--a-', '--a_b', '--a.b', '--é', '--a b', '--=x', '---', '---headless', '-a', '-xy=1', '-5.', '-1e5', '-5\n', '-0x10', '--5', '-\n5', '-u-5', '-u--a', '--a\nx', '--a x', '--a\r\nx=v']) {
  test(`the dash-led argument ${JSON.stringify(form)} is outside the accepted shapes and refused [R16]`, () => refused('fill', [form], 'option'));
}
for (const form of ['--a', '--a1-b2', '--a=', '--a=x\ny', '--a=--headless', '--a==', '--Z9= ']) {
  test(`the dash-led argument ${JSON.stringify(form)} has the shape --<name>[=<value>] and passes [R16]`, () => passes('fill', [form]));
}
for (const [what, value] of [['a line break then --headless', 'x\n--headless'], ['a unicode dash then headless', '‐headless'], ['a line break only', '\n'], ['text then a space and --sessionId', 'a --sessionId x']] as const) {
  test(`a value that does not start with a dash passes whatever it holds: ${what} [R16]`, () => passes('fill', ['--value', value]));
}
for (const [what, value] of [['a space then --headless', ' --headless'], ['a line break then --headless', '\n--headless'], ['U+2028 then -u', ' -u']] as const) {
  test(`a value with leading white space before a dash is refused as before: ${what} [R16]`, () => refused('fill', ['--value', value], 'option'));
}
test('a tool name with a line break after a lifecycle name is refused [R16]', () => refused('start\n', [], 'tool'));
for (const value of ['-5', '-0.5', '-', '']) test(`acceptance 5: the value ${JSON.stringify(value)} passes [R16]`, () => passes('fill', ['--value', value]));
for (const [tool, args] of [
  ['select_page', ['--pageId', '1']], ['navigate_page', ['--url', 'http://localhost:3000/']], ['take_screenshot', ['--filePath', 'shot.png']], ['list_console_messages', ['--types', 'error']], ['emulate', ['--viewport', '390x844x3']],
  ['navigate_page', ['--url', 'http://x/?headless=1']], ['take_screenshot', ['--filePath', './workspace/shot.png']], ['take_screenshot', ['--filePath=./config.png']], ['fill', ['--value', '-5']], ['fill', ['--value', 'headless']], ['fill', ['--value', 'config']],
] as const) test(`acceptance 6: ${tool} ${args.join(' ')} passes [R16]`, () => passes(tool, [...args]));
test('-- is refused: the tool would read what follows it as values the check cannot place [R16]', () => refused('fill', ['--value', 'x', '--', 'y'], '--'));
test('an argument of 200000 characters is checked and ends', () => {
  passes('fill', ['--value', 'a'.repeat(200_000)]);
  refused('fill', [`--${'a'.repeat(200_000)}`, '--headless'], 'headless');
  refused('fill', [`-${'u'.repeat(200_000)}`], 'u');
});

// parseStatus and verifyLaunch.
const SESSION = '376b9e26-5724-4e1e-89c2-9b4a52b11e61';
const RUNNING = 'chrome-devtools-mcp daemon is running.';
const NOT_RUNNING = 'chrome-devtools-mcp daemon is not running.';
const SOCKET = String.raw`\\.\pipe\chrome-devtools-mcp-376b9e26-5724-4e1e-89c2-9b4a52b11e61-Admin\server.sock`;
const PID_LINE = String.raw`pid=2564 socket=\\.\pipe\chrome-devtools-mcp-376b9e26-5724-4e1e-89c2-9b4a52b11e61-Admin\server.sock start-date=2026-11-29T19:17:55.741Z version=1.14.0`;
const ARGS_LINE = String.raw`args=["--viaCli","--headless","--isolated","--allowed-url-pattern=*://localhost:*/*","--allowed-url-pattern=*://127.0.0.1:*/*","--no-performance-crux","--no-usage-statistics","--filesystem-root=D:\\wt\\demo","--filesystem-root=D:\\wt\\demo\\captures"]`;
const GENUINE = `${RUNNING}\n${PID_LINE}\n${ARGS_LINE}\n`;
const WS = String.raw`D:\wt\demo`;
const CAP = String.raw`D:\wt\demo\captures`;
const EXPECTED: LaunchSettings = { sessionId: SESSION, workspaces: [WS, CAP], allowedUrlPatterns: ['*://localhost:*/*', '*://127.0.0.1:*/*'], userName: 'Admin', uid: 1000 };
const ARGS = ['--viaCli', '--headless', '--isolated', '--allowed-url-pattern=*://localhost:*/*', '--allowed-url-pattern=*://127.0.0.1:*/*', '--no-performance-crux', '--no-usage-statistics', `--filesystem-root=${WS}`, `--filesystem-root=${CAP}`];
const withArgs = (args: unknown) => `${RUNNING}\n${PID_LINE}\nargs=${JSON.stringify(args)}\n`;
const withSocket = (socket: string) => `${RUNNING}\npid=2564 socket=${socket} start-date=2026-11-29T19:17:55.741Z version=1.14.0\n${ARGS_LINE}\n`;
const check = (text: string, expected = EXPECTED) => verifyLaunch(parseStatus(text), expected);
const mismatch = (text: string, word: string, expected = EXPECTED) => {
  const r = check(text, expected);
  assert.equal(r.match, false);
  assert.ok(!r.match && r.reason.includes(word), `the reason names ${word}: ${JSON.stringify(r)}`);
  return r;
};

test('acceptance 7: parseStatus of the genuine 1.14.0 output gives its fields [R18]', () => {
  assert.deepEqual(parseStatus(GENUINE), { running: true, pid: 2564, socket: SOCKET, startDate: '2026-11-29T19:17:55.741Z', version: '1.14.0', args: ARGS });
});
test('acceptance 7: parseStatus of the not-running line gives a not-running result [R18]', () => assert.deepEqual(parseStatus(`${NOT_RUNNING}\n`), { running: false }));
for (const [form, text] of [
  ['CRLF line ends', GENUINE.replace(/\n/g, '\r\n')], ['blank lines around it', `\n\n${GENUINE}\n\n`], ['a notice line before it', `notice: x\n${GENUINE}`],
  ['a warning line between the lines', `${RUNNING}\nwarning: x\n${PID_LINE}\nwarning: y\n${ARGS_LINE}`], ['no final line end', GENUINE.trimEnd()], ['CR line ends', GENUINE.replace(/\n/g, '\r')], ['spaces around each line', GENUINE.replace(/\n/g, '  \n  ')],
] as const) test(`parseStatus reads the genuine output with ${form} [R18]`, () => assert.equal(parseStatus(text).running, true));
test('parseStatus keeps a socket path with spaces', () => {
  const s = parseStatus(withSocket(`/tmp/my dir/chrome-devtools-mcp-${SESSION}-1000/server.sock`));
  assert.ok(s.running === true && s.socket === `/tmp/my dir/chrome-devtools-mcp-${SESSION}-1000/server.sock`);
});
for (const [form, text] of [
  ['an empty text', ''], ['only blank lines', '\r\n\n'], ['no args= line', `${RUNNING}\n${PID_LINE}\n`], ['an args= line that is not JSON', `${RUNNING}\n${PID_LINE}\nargs=[--viaCli, --headless]`],
  ['JSON that is not an array', `${RUNNING}\n${PID_LINE}\nargs={"a":1}`], ['an array with a number', withArgs(['--viaCli', 1])], ['a pid of zero', GENUINE.replace('pid=2564', 'pid=0')],
  ['a negative pid', GENUINE.replace('pid=2564', 'pid=-1')], ['a pid that is not a number', GENUINE.replace('pid=2564', 'pid=x')], ['a pid beyond a safe integer', GENUINE.replace('pid=2564', 'pid=99999999999999999999')],
  ['no socket=', GENUINE.replace(/ socket=\S+/, '')], ['no start-date=', GENUINE.replace(/ start-date=\S+/, '')], ['no version=', GENUINE.replace(/ version=\S+/, '')],
  ['no pid= line', `${RUNNING}\n${ARGS_LINE}\n`], ['two args= lines', `${GENUINE}${ARGS_LINE}\n`], ['both the running and the not-running line', `${GENUINE}${NOT_RUNNING}\n`],
  ['an empty socket=', GENUINE.replace(/socket=\S+/, 'socket=')], ['a start-date= with a space', GENUINE.replace('start-date=2026', 'start-date=a 2026')], ['an empty version=', GENUINE.replace('version=1.14.0', 'version=')],
  ['neither line', `${PID_LINE}\n${ARGS_LINE}\n`], ['a pid line of 200000 characters', `${RUNNING}\npid=1 socket=${' start-date='.repeat(20_000)}\n${ARGS_LINE}`],
] as const) {
  test(`parseStatus of output with ${form} is an unparsed result that verifyLaunch reports as a mismatch [R18]`, () => {
    const s = parseStatus(text);
    assert.equal(s.running, 'unknown');
    mismatch(text, 'status output');
  });
}

test('acceptance 8: verifyLaunch accepts the genuine output for its session and settings [R18]', () => assert.deepEqual(check(GENUINE), { match: true }));
test('acceptance 8: verifyLaunch accepts the arguments in any order [R18]', () => assert.deepEqual(check(withArgs([...ARGS].reverse())), { match: true }));
for (const socket of [`/run/user/1000/chrome-devtools-mcp-${SESSION}/server.sock`, `/tmp/chrome-devtools-mcp-${SESSION}-1000/server.sock`]) {
  test(`verifyLaunch accepts the POSIX socket ${socket} [R18]`, () => assert.deepEqual(check(withSocket(socket)), { match: true }));
}

const without = (entry: string) => ARGS.filter((a) => a !== entry);
for (const [what, text, word] of [
  ['a socket= value without the session id', withSocket(SOCKET.replace(SESSION, '00000000-5724-4e1e-89c2-9b4a52b11e61')), 'session'],
  ['the one-entry array --viaCli', withArgs(['--viaCli']), '--headless'],
  ['no --headless', withArgs(without('--headless')), '--headless'],
  ['no --isolated', withArgs(without('--isolated')), '--isolated'],
  ['no --no-performance-crux', withArgs(without('--no-performance-crux')), '--no-performance-crux'],
  ['no --no-usage-statistics', withArgs(without('--no-usage-statistics')), '--no-usage-statistics'],
  ['one --filesystem-root= entry missing', withArgs(without(`--filesystem-root=${CAP}`)), 'workspace'],
  ['a third --filesystem-root= entry', withArgs([...ARGS, '--filesystem-root=D:\\other']), 'workspace'],
  ['one --allowed-url-pattern= entry missing', withArgs(without('--allowed-url-pattern=*://127.0.0.1:*/*')), 'pattern'],
  ['an extra --allowed-url-pattern= entry', withArgs([...ARGS, '--allowed-url-pattern=*://*/*']), 'pattern'],
  ['an args= line that is not a JSON array of strings', withArgs([...ARGS, null]), 'status output'],
  ['a not-running result', `${NOT_RUNNING}\n`, 'not running'],
] as const) test(`acceptance 9: ${what} is a mismatch that names it [R18]`, () => void mismatch(text, word));

for (const [what, text, word] of [
  ['no --viaCli', withArgs(without('--viaCli')), '--viaCli'],
  ['a duplicate --headless', withArgs([...ARGS, '--headless']), '--headless'],
  ['--headless=true', withArgs([...without('--headless'), '--headless=true']), 'headless'],
  ['--headless=false', withArgs([...without('--headless'), '--headless=false']), 'headless'],
  ['--no-headless beside --headless', withArgs([...ARGS, '--no-headless']), 'headless'],
  ['--no-isolated beside --isolated', withArgs([...ARGS, '--no-isolated']), 'isolated'],
  ['--performance-crux beside --no-performance-crux', withArgs([...ARGS, '--performance-crux']), 'performanceCrux'],
  ['--usage-statistics beside --no-usage-statistics', withArgs([...ARGS, '--usage-statistics']), 'usageStatistics'],
  ['an entry that names no launch option', withArgs([...ARGS, 'extra-entry']), 'outside'],
  ['a workspace that differs only in letter case', withArgs([...without(`--filesystem-root=${WS}`), '--filesystem-root=d:\\WT\\demo']), 'workspace'],
  ['a workspace that differs only in slash direction', withArgs([...without(`--filesystem-root=${WS}`), '--filesystem-root=D:/wt/demo']), 'workspace'],
  ['a socket that holds a longer id starting with the session id', withSocket(SOCKET.replace(SESSION, `${SESSION}0`)), 'session'],
  ['a socket that holds a dash-continued id starting with the session id', withSocket(SOCKET.replace(SESSION, `${SESSION}-7`)), 'session'],
  ['a socket that holds the id only in a parent directory', withSocket(`/tmp/chrome-devtools-mcp-${SESSION}/other/server.sock`), 'session'],
  ['a socket whose file is not server.sock', withSocket(SOCKET.replace('server.sock', 'other.sock')), 'session'],
] as const) test(`verifyLaunch reports ${what} as a mismatch [R18]`, () => void mismatch(text, word));
test('a mismatch reason quotes no text of the status output', () => {
  const r = mismatch(withArgs([...ARGS, '--filesystem-root=D:\\hidden-dir', '--hidden-flag']), 'workspace');
  assert.ok(!r.match && !r.reason.includes('hidden'));
});
for (const [what, expected] of [
  ['an empty session id', { ...EXPECTED, sessionId: '' }], ['an empty workspace list', { ...EXPECTED, workspaces: [] }], ['an empty pattern list', { ...EXPECTED, allowedUrlPatterns: [] }],
  ['an empty workspace', { ...EXPECTED, workspaces: [WS, ''] }], ['an empty pattern', { ...EXPECTED, allowedUrlPatterns: [''] }],
  ['a session id that is a prefix of the reported one', { ...EXPECTED, sessionId: SESSION.slice(0, -1) }], ['a session id one dash group short of the reported one', { ...EXPECTED, sessionId: SESSION.slice(0, 23) }],
  ['a session id with a suffix after the UUID', { ...EXPECTED, sessionId: `${SESSION}-7` }], ['a session id in upper case', { ...EXPECTED, sessionId: SESSION.toUpperCase() }],
  ['a session id with a non-hex letter', { ...EXPECTED, sessionId: SESSION.replace('3', 'g') }], ['a session id with a leading space', { ...EXPECTED, sessionId: ` ${SESSION.slice(1)}` }],
  ['a session id with a prefix before the UUID', { ...EXPECTED, sessionId: `7-${SESSION}` }],
  ['an empty user name', { ...EXPECTED, userName: '' }], ['a user name with a slash', { ...EXPECTED, userName: 'a/b' }], ['a user name with a backslash', { ...EXPECTED, userName: 'a\\b' }],
  ['a uid that is not an integer', { ...EXPECTED, uid: 1.5 }], ['a uid below -1', { ...EXPECTED, uid: -2 }],
] as const) {
  test(`verifyLaunch refuses ${what} in the expected settings, never a match [R18]`, () => {
    assert.throws(() => verifyLaunch(parseStatus(GENUINE), expected), (err: unknown) => err instanceof WebError && err.failureClass === 'refused');
  });
}
test('verifyLaunch reports an unparsed status as a mismatch', () => {
  const s: DaemonStatus = { running: 'unknown', problem: 'x' };
  assert.equal(verifyLaunch(s, EXPECTED).match, false);
});

// The socket name the tool builds (1.14.0 `daemon/utils.js`), from the session id and the caller's user name and uid.
const OTHER = '9a1c0f3e-0b2d-4c5e-8f70-112233445566';
const pipe = (dir: string) => String.raw`\\.\pipe\chrome-devtools-mcp-` + `${dir}\\server.sock`;
const forUser = (userName: string, uid?: number) => ({ ...EXPECTED, userName, uid });
for (const [what, socket, expected] of [
  ['a user name with one dash, mary-ann', pipe(`${SESSION}-mary-ann`), forUser('mary-ann')],
  ['a user name with several dashes, a-b-c', pipe(`${SESSION}-a-b-c`), forUser('a-b-c')],
  ['a user name that looks like an id suffix, 7', pipe(`${SESSION}-7`), forUser('7')],
  ['a user name that looks like an id suffix, abc-def', pipe(`${SESSION}-abc-def`), forUser('abc-def')],
  ['the genuine Windows socket for user Admin with no uid (-1)', SOCKET, forUser('Admin', -1)],
  ['the POSIX runtime-directory form', `/run/user/1000/chrome-devtools-mcp-${SESSION}/server.sock`, forUser('alice', 1000)],
  ['the POSIX /tmp form with the uid', `/tmp/chrome-devtools-mcp-${SESSION}-1000/server.sock`, forUser('alice', 1000)],
  ['the POSIX os tmpdir form', `/var/folders/xy/T/chrome-devtools-mcp-${SESSION}/server.sock`, forUser('alice', 501)],
] as const) test(`verifyLaunch matches the socket of ${what} [R18]`, () => assert.deepEqual(check(withSocket(socket), expected), { match: true }));
for (const [what, socket, expected] of [
  ['user 7 checked as user alice', pipe(`${SESSION}-7`), forUser('alice')],
  ['user abc-def checked as user abc', pipe(`${SESSION}-abc-def`), forUser('abc')],
  ['user abc-def checked as user def', pipe(`${SESSION}-abc-def`), forUser('def')],
  ['another user, bob, checked as alice', pipe(`${SESSION}-bob`), forUser('alice')],
  ['session <id>-7 of user alice checked as session <id> of user alice', pipe(`${SESSION}-7-alice`), forUser('alice')],
  ['user Admin checked as admin (letter case is compared as given)', SOCKET, forUser('admin')],
  ['the /tmp uid form with no uid (-1)', `/tmp/chrome-devtools-mcp-${SESSION}-1000/server.sock`, forUser('alice', -1)],
  ['the /tmp uid form with no uid given', `/tmp/chrome-devtools-mcp-${SESSION}-1000/server.sock`, forUser('alice')],
  ['the /tmp form with another uid', `/tmp/chrome-devtools-mcp-${SESSION}-1001/server.sock`, forUser('alice', 1000)],
  ['a uid of -1 written into the name', `/tmp/chrome-devtools-mcp-${SESSION}--1/server.sock`, forUser('alice', -1)],
  ['the POSIX runtime-directory form with a wrong id', `/run/user/1000/chrome-devtools-mcp-${OTHER}/server.sock`, forUser('alice', 1000)],
  ['the POSIX /tmp form with a wrong id', `/tmp/chrome-devtools-mcp-${OTHER}-1000/server.sock`, forUser('alice', 1000)],
  ['the POSIX os tmpdir form with a wrong id', `/var/folders/xy/T/chrome-devtools-mcp-${OTHER}/server.sock`, forUser('alice', 501)],
] as const) test(`verifyLaunch reports the socket of ${what} as a mismatch [R18]`, () => void mismatch(withSocket(socket), 'session', expected));

// Attempt 4: every value from the status output is compared whole, so no entry is read in two ways.
for (const [what, entry] of [['a line break', '--headless\n'], ['a trailing space', '--headless '], ['another letter case', '--Headless'], ['U+2028', '--headless ']] as const) {
  test(`an args= entry --headless with ${what} is not --headless: a mismatch [R18]`, () => void mismatch(withArgs([...without('--headless'), entry]), '--headless'));
}
test('a --filesystem-root= entry with a line break after the workspace is a mismatch [R18]', () => void mismatch(withArgs([...without(`--filesystem-root=${WS}`), `--filesystem-root=${WS}\n`]), 'workspace'));
test('a socket= value with U+2028 inside the session directory is a mismatch [R18]', () => void mismatch(withSocket(SOCKET.replace('-Admin', ' -Admin')), 'session'));
test('a socket= value broken by a line feed leaves the pid= line without its fields: unparsed [R18]', () => void mismatch(withSocket(SOCKET.replace('-Admin', '\n-Admin')), 'status output'));
test('a notice line that holds pid= after other text is not a pid= line [R18]', () => assert.equal(parseStatus(`notice: pid=1 socket=/x/server.sock start-date=a version=b\n${GENUINE}`).running, true));
test('a second pid= line makes the output unparsed [R18]', () => void mismatch(`${GENUINE}pid=1 socket=/x/server.sock start-date=a version=b\n`, 'status output'));
test('the running line joined to the pid= line by U+2028 is unparsed [R18]', () => void mismatch(GENUINE.replace('running.\n', 'running. '), 'status output'));
