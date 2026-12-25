// Card T1-WEB-GUIDANCE-CMD: `aidlc web guidance search|retrieve` refuses a value outside its closed form before any process
// (R11), prints a saved retrieval's path on a line of its own (R12) and skips the lookup for a card that forbids the network (R13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import childProcess, { spawnSync } from 'node:child_process';
import fs, { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { scriptedRunner, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { guidance, recordLock, webAction, webCacheRoot, webDeps, WebError, type GuidanceCall, type GuidanceEnv, type WebDeps } from '../../src/delivery/web.ts';
import { renderCard } from '../../src/artifacts/card.ts';
import { ProjectConfig } from '../../src/config.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';
import { tmpDir } from '../infra/helpers.ts';

const PKG = 'modern-web-guidance';
const NPMJS_URL = 'https://registry.npmjs.org/';
const T0 = Date.parse('2026-11-29T10:00:00.000Z');
const FRESH_LINE = '[web] modern-web-guidance 1.0.2 fresh; last registry check 2026-11-29T10:00:00.000Z';
const CACHED_LINE = '[web] modern-web-guidance 1.0.2 cached (freshness unverified); last registry check none';
/** A made-up marker: no `web:` line may hold the tool's own output. */
const TOOL_MARK = 'tool-text-4b7e';
/** An absolute path on every platform's path module. */
const SAVED_PATH = '/var/tmp/mwg-out/guides.md';
const SKIP_CARD = 'T1-WEB-SKIPME';
const OPEN_CARD = 'T1-WEB-OPEN';

interface Setup {
  tool?: Partial<ExecReceipt>;
  view?: Partial<ExecReceipt>;
  /** Seed one complete install of 1.0.2; default true. */
  seed?: boolean;
  cards?: Record<string, { forbid?: unknown }>;
  card?: GuidanceEnv['card'];
}

/** A complete install of 1.0.2 with its bin file, as T1-WEB-CACHE publishes it. */
function seedInstall(cacheRoot: string): string {
  const pkgDir = path.join(cacheRoot, 'registry.npmjs.org', PKG, '1.0.2', 'node_modules', PKG);
  mkdirSync(path.join(pkgDir, 'bin'), { recursive: true });
  writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify({ name: PKG, version: '1.0.2', bin: { [PKG]: 'bin/mwg.js' } }));
  writeFileSync(path.join(pkgDir, 'bin', 'mwg.js'), '');
  writeFileSync(path.join(cacheRoot, 'registry.npmjs.org', PKG, '1.0.2', 'aidlc-complete.json'), '{}');
  writeFileSync(path.join(cacheRoot, 'registry.npmjs.org', PKG, '1.0.2', 'node_modules', '.package-lock.json'), JSON.stringify({ packages: { [`node_modules/${PKG}`]: { integrity: 'sha512-x' } } }));
  return realpathSync(path.join(pkgDir, 'bin', 'mwg.js'));
}

function fixture(setup: Setup = {}) {
  const root = tmpDir('aidlc-web-guidance-');
  const cacheRoot = path.join(root, 'cache');
  const stateRoot = path.join(root, 'state');
  const bin = setup.seed === false ? undefined : seedInstall(cacheRoot);
  const calls: Array<{ command: string; args: string[]; cwd: string | undefined; timeoutMs: number | undefined }> = [];
  const scripted = scriptedRunner({ 'npm config get registry': { stdout: `${NPMJS_URL}\n` }, 'npm view': setup.view ?? { stdout: '1.0.2\n' }, [process.execPath]: setup.tool ?? {} });
  const runner: Runner = async (command, args, options = {}) => {
    calls.push({ command, args, cwd: options.cwd, timeoutMs: options.timeoutMs });
    return scripted(command, args, options);
  };
  const deps = (): WebDeps => ({
    runner,
    now: () => T0,
    probe: async (pid) => (pid === process.pid ? { alive: true, startMs: T0 } : { alive: false }),
    cacheRoot,
    stateRoot,
    env: { PATH: 'x', AIDLC_SESSION: 's1' },
    limits: { lockPollMs: 1, guidanceMs: 4321 },
    releases: { [PKG]: { '1.0.2': 'sha512-x' }, 'chrome-devtools-mcp': {} },
  });
  const cards = setup.cards ?? { [SKIP_CARD]: { forbid: ['Network access'] }, [OPEN_CARD]: { forbid: ['a new package dependency'] } };
  const env: GuidanceEnv = { deps, card: setup.card ?? ((id) => cards[id]) };
  const toolCalls = () => calls.filter((c) => c.command === process.execPath);
  return { root, cacheRoot, stateRoot, bin, calls, toolCalls, env };
}

/** Runs one guidance call inside `webAction` and collects what it prints and the exit code it sets (none is 0). */
async function go(call: Omit<GuidanceCall, 'cwd'> & { cwd?: string }, f: ReturnType<typeof fixture>): Promise<{ stdout: string; stderr: string; code: number }> {
  const out: string[] = [];
  const err: string[] = [];
  let code = 0;
  await webAction(() => guidance({ cwd: f.root, ...call }, f.env), { stdout: (t) => void out.push(t), stderr: (t) => void err.push(t), exitCode: (c) => void (code = c) });
  return { stdout: out.join(''), stderr: err.join(''), code };
}

/** The class of a one-line failure, after checking it is one `web:` line with exit code 1 and nothing on stdout. */
function failed(r: { stdout: string; stderr: string; code: number }): string {
  assert.equal(r.code, 1);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /^web: [a-z-]+: [^\n]*\n$/);
  return /^web: ([a-z-]+):/.exec(r.stderr)![1]!;
}

async function refusedWithNothing(call: Omit<GuidanceCall, 'cwd'>): Promise<void> {
  const f = fixture({ seed: false });
  const r = await go(call, f);
  assert.deepEqual({ cls: failed(r), runnerCalls: f.calls.length, state: existsSync(f.stateRoot), cache: existsSync(f.cacheRoot) }, { cls: 'refused', runnerCalls: 0, state: false, cache: false });
}

// --- R11: the closed forms ---

const FORMS: Array<[string, string, string]> = [
  ['a percent sign', 'grid%20layout', 'css-grid%20'],
  ['an ampersand', 'grid&layout', 'css-grid&view'],
  ['a double quote', 'grid "layout"', 'css-grid"'],
  ['a line feed', 'grid\nlayout', 'css-grid\nview'],
  ['a leading dash', '-grid', '-css-grid'],
];
for (const [form, query, ids] of FORMS) {
  test(`acceptance 1: search refuses a query with ${form} before any process or record [R11]`, () => refusedWithNothing({ command: 'search', value: query }));
  test(`acceptance 1: retrieve refuses an id list with ${form} before any process or record [R11]`, () => refusedWithNothing({ command: 'retrieve', value: ids }));
}

const TERMINATORS: Array<[string, string]> = [['CR', '\r'], ['CRLF', '\r\n'], ['U+2028', '\u2028'], ['U+2029', '\u2029'], ['a vertical tab', '\v'], ['a form feed', '\f'], ['NUL', '\0'], ['a tab', '\t']];
for (const [name, t] of TERMINATORS) {
  for (const at of ['inside', 'at the end'] as const) {
    const [q, i] = at === 'inside' ? [`grid${t}layout`, `css-grid${t},view`] : [`grid layout${t}`, `css-grid${t}`];
    test(`closed form: search refuses ${name} ${at} of the query [R11]`, () => refusedWithNothing({ command: 'search', value: q }));
    test(`closed form: retrieve refuses ${name} ${at} of the id list [R11]`, () => refusedWithNothing({ command: 'retrieve', value: i }));
  }
}

for (const query of ['', ' grid', '.grid', '(grid)', 'grid!', 'grid*', "grid's", 'grid;ls', 'grid\\layout', 'grid=1', 'grid\u00a0layout']) {
  test(`closed form: search refuses the query ${JSON.stringify(query)} [R11]`, () => refusedWithNothing({ command: 'search', value: query }));
}
for (const ids of ['', 'CSS-grid', 'css_grid', 'css-grid,', ',css-grid', 'css-grid,,view', 'css-grid, view', 'css grid', 'css-grid,vi.ew', 'caf\u00e9']) {
  test(`closed form: retrieve refuses the id list ${JSON.stringify(ids)} [R11]`, () => refusedWithNothing({ command: 'retrieve', value: ids }));
}

test('acceptance 2: a query of 201 characters is refused before any process or record [R11]', () => refusedWithNothing({ command: 'search', value: `g${'x'.repeat(200)}` }));
test('acceptance 2: an id list of 501 characters is refused before any process or record [R11]', () => refusedWithNothing({ command: 'retrieve', value: `${'a'.repeat(250)},${'b'.repeat(250)}` }));

/** The argv the tool received for an accepted value: the bin file, the command, and the value as one entry. */
async function accepted(command: 'search' | 'retrieve', value: string): Promise<string[]> {
  const f = fixture();
  const r = await go({ command, value }, f);
  assert.equal(r.code, 0, r.stderr);
  return f.toolCalls()[0]!.args;
}

test('closed form: a query of 200 characters runs the tool with that query [R11]', async () => {
  const query = `g${'x'.repeat(199)}`;
  assert.deepEqual((await accepted('search', query)).slice(1), ['search', query]);
});

test('closed form: an id list of 500 characters runs the tool with that list [R11]', async () => {
  const ids = `${'a'.repeat(249)},${'b'.repeat(250)}`;
  assert.deepEqual((await accepted('retrieve', ids)).slice(1), ['retrieve', ids]);
});

test('closed form: the length of a query counts characters, so 200 letters outside the BMP run [R11]', async () => {
  const query = '\u{1D400}'.repeat(200);
  assert.deepEqual((await accepted('search', query)).slice(1), ['search', query]);
});

test('closed form: every character of the query set, letters of any script and digits run unchanged [R11]', async () => {
  const query = '9 Az.,:_+()/-caf\u00e9 \u0436 \u0663';
  assert.deepEqual((await accepted('search', query)).slice(1), ['search', query]);
});

test('closed form: ids of lower-case letters, digits and dashes separated by commas run unchanged [R11]', async () => {
  assert.deepEqual((await accepted('retrieve', 'css-grid,view-transitions-2,a--')).slice(1), ['retrieve', 'css-grid,view-transitions-2,a--']);
});

test('closed form: a query holding " --help" after a space reaches the tool as one argv entry [R11]', async () => {
  const f = fixture();
  await go({ command: 'search', value: 'grid --help' }, f);
  assert.deepEqual(f.toolCalls()[0]!.args, [f.bin, 'search', 'grid --help']);
});

test('closed form: only a leading dash of the id list is refused; an id after a comma may start with a dash [R11]', async () => {
  assert.deepEqual((await accepted('retrieve', 'css-grid,-view')).slice(1), ['retrieve', 'css-grid,-view']);
});

// --- R10 R11: a valid call ---

test('acceptance 3: a valid search prints the version line first and then the tool output byte for byte [R11]', async () => {
  const stdout = `css-grid  CSS grid layout\r\n  view-transitions \u00e9 ${TOOL_MARK}\n\n  trailing  `;
  const r = await go({ command: 'search', value: 'grid layout' }, fixture({ tool: { stdout } }));
  assert.deepEqual(r, { stdout: `${FRESH_LINE}\n${stdout}`, stderr: '', code: 0 });
});

test('success: the standard error of a tool that exited 0 is not printed', async () => {
  const r = await go({ command: 'search', value: 'grid' }, fixture({ tool: { stdout: 'css-grid\n', stderr: `warning ${TOOL_MARK}\n` } }));
  assert.deepEqual(r, { stdout: `${FRESH_LINE}\ncss-grid\n`, stderr: '', code: 0 });
});

test('success: the tool runs with the worktree root as cwd, the injected guidance bound and the bin of the selected install', async () => {
  const f = fixture();
  await go({ command: 'search', value: 'grid', cwd: path.join(f.root, 'worktree') }, f);
  const c = f.toolCalls()[0]!;
  assert.deepEqual({ cwd: c.cwd, timeoutMs: c.timeoutMs, bin: c.args[0] }, { cwd: path.join(f.root, 'worktree'), timeoutMs: 4321, bin: f.bin });
});

// --- R12: the saved retrieval ---

const savedLine = (p: string) => `Output (12.3 KB, 240 lines) saved to ${p} to prevent CLI stdout truncation.`;

test('acceptance 4: a retrieval the tool saved to a file prints [web] saved retrieval: <path> on a line of its own [R12]', async () => {
  const stdout = `${savedLine(SAVED_PATH)}\nRead ${SAVED_PATH} in full before you answer.\n`;
  const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool: { stdout } }));
  assert.deepEqual(r, { stdout: `${FRESH_LINE}\n${stdout}[web] saved retrieval: ${SAVED_PATH}\n`, stderr: '', code: 0 });
});

test('saved retrieval: a tool output with no final line feed gets one before the path line, and CRLF lines are read [R12]', async () => {
  const stdout = `${savedLine(SAVED_PATH)}\r\nRead ${SAVED_PATH} in full`;
  const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool: { stdout } }));
  assert.equal(r.stdout, `${FRESH_LINE}\n${stdout}\n[web] saved retrieval: ${SAVED_PATH}\n`);
});

test('saved retrieval: a retrieval with no saved-file line prints no path line [R12]', async () => {
  const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool: { stdout: `# CSS grid\nsaved to ${SAVED_PATH}\n` } }));
  assert.equal(r.stdout, `${FRESH_LINE}\n# CSS grid\nsaved to ${SAVED_PATH}\n`);
});

test('saved retrieval: a search output that holds the saved-file line prints no path line [R12]', async () => {
  const r = await go({ command: 'search', value: 'grid' }, fixture({ tool: { stdout: `${savedLine(SAVED_PATH)}\n` } }));
  assert.equal(r.stdout, `${FRESH_LINE}\n${savedLine(SAVED_PATH)}\n`);
});

test('saved retrieval: the saved-file line inside a longer line is not a report [R12]', async () => {
  const stdout = `> ${savedLine(SAVED_PATH)}\n${savedLine(SAVED_PATH)} more\n`;
  const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool: { stdout } }));
  assert.equal(r.stdout, `${FRESH_LINE}\n${stdout}`);
});

for (const [name, stdout] of [
  ['a relative path', `${savedLine('mwg-out/guides.md')}\n`],
  ['a carriage return inside the path', `${savedLine('/var/tmp/a\rb.md')}\n`],
  ['a U+2028 inside the path', `${savedLine('/var/tmp/a\u2028b.md')}\n`],
  ['two saved-file lines', `${savedLine(SAVED_PATH)}\n${savedLine('/var/tmp/other.md')}\n`],
] as const) {
  test(`saved retrieval: ${name} is tool-failed with nothing on stdout and no tool text [R12]`, async () => {
    const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool: { stdout } }));
    assert.deepEqual({ cls: failed(r), quoted: r.stderr.includes('/var/tmp') || r.stderr.includes('mwg-out') }, { cls: 'tool-failed', quoted: false });
  });
}

// --- R13: --card ---

for (const command of ['search', 'retrieve'] as const) {
  test(`acceptance 5: ${command} --card on a card whose forbid holds network starts no process, prints the skip line, exits 0 [R13]`, async () => {
    const f = fixture({ seed: false });
    const r = await go({ command, value: 'css-grid', card: SKIP_CARD }, f);
    assert.deepEqual({ ...r, runnerCalls: f.calls.length, state: existsSync(f.stateRoot), cache: existsSync(f.cacheRoot) }, { stdout: `[web] skipped guidance ${command} for card ${SKIP_CARD}: its forbid names the network\n`, stderr: '', code: 0, runnerCalls: 0, state: false, cache: false });
  });
}

test('--card: a forbid entry that holds network in another case, among others, skips [R13]', async () => {
  const f = fixture({ cards: { [SKIP_CARD]: { forbid: ['a new package dependency', 'NETWORK'] } } });
  const r = await go({ command: 'search', value: 'grid', card: SKIP_CARD }, f);
  assert.deepEqual({ code: r.code, runnerCalls: f.calls.length }, { code: 0, runnerCalls: 0 });
});

for (const [name, forbid] of [['names no network', ['a new package dependency']], ['holds networking, not the word network', ['networking']], ['is absent', undefined]] as const) {
  test(`--card: a card whose forbid ${name} runs the lookup [R13]`, async () => {
    const f = fixture({ cards: { [OPEN_CARD]: forbid === undefined ? {} : { forbid } } });
    const r = await go({ command: 'search', value: 'grid', card: OPEN_CARD }, f);
    assert.deepEqual({ stdout: r.stdout.split('\n')[0], tool: f.toolCalls().length }, { stdout: FRESH_LINE, tool: 1 });
  });
}

test('acceptance 6: --card with an id no card has is refused before any process or record [R13]', async () => {
  const f = fixture({ seed: false });
  const r = await go({ command: 'search', value: 'grid', card: 'T1-WEB-NO-SUCH' }, f);
  assert.deepEqual({ cls: failed(r), runnerCalls: f.calls.length, state: existsSync(f.stateRoot), cache: existsSync(f.cacheRoot) }, { cls: 'refused', runnerCalls: 0, state: false, cache: false });
});

for (const id of ['', 't1-web-open', 'T1-WEB-OPEN\n', ' T1-WEB-OPEN', '../T1-WEB-OPEN']) {
  test(`--card: the id ${JSON.stringify(id)} is not of the card id form and is refused without a registry lookup [R13]`, async () => {
    let lookups = 0;
    const f = fixture({ seed: false, card: () => { lookups++; return { forbid: [] }; } });
    const r = await go({ command: 'search', value: 'grid', card: id }, f);
    assert.deepEqual({ cls: failed(r), lookups, runnerCalls: f.calls.length }, { cls: 'refused', lookups: 0, runnerCalls: 0 });
  });
}

for (const [name, forbid] of [['a string', 'network'], ['a list with a number', ['network', 3]]] as const) {
  test(`--card: a forbid that is ${name} is refused before any process [R13]`, async () => {
    const f = fixture({ seed: false, cards: { [OPEN_CARD]: { forbid } } });
    const r = await go({ command: 'search', value: 'grid', card: OPEN_CARD }, f);
    assert.deepEqual({ cls: failed(r), runnerCalls: f.calls.length }, { cls: 'refused', runnerCalls: 0 });
  });
}

test('--card: the value is checked before the card, so a refused query on a skipping card is refused [R11]', async () => {
  const f = fixture({ seed: false });
  assert.equal(failed(await go({ command: 'search', value: 'a&b', card: SKIP_CARD }, f)), 'refused');
});

// --- R9: the class of a tool failure ---

const toolFailure = async (tool: Partial<ExecReceipt>) => {
  const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool }));
  assert.equal(r.stderr.includes(TOOL_MARK), false, 'the web line quotes the tool output');
  return failed(r);
};

test('acceptance 7: a tool exit other than 0 whose output holds No guide found for use case is guide-not-found [R11]', async () => {
  assert.equal(await toolFailure({ exitCode: 1, stderr: `Error: No guide found for use case: css-grid ${TOOL_MARK}\n` }), 'guide-not-found');
});

test('acceptance 7: a tool exit other than 0 whose output holds [!CAUTION] is feature-gate [R11]', async () => {
  assert.equal(await toolFailure({ exitCode: 1, stdout: `> [!CAUTION]\n> ${TOOL_MARK} needs an opt-in\n` }), 'feature-gate');
});

test('acceptance 7: any other tool exit other than 0 is tool-failed [R11]', async () => {
  assert.equal(await toolFailure({ exitCode: 2, stderr: `${TOOL_MARK}\n` }), 'tool-failed');
});

test('tool failure: a tool ended by a signal is tool-failed whatever its output holds [R11]', async () => {
  assert.equal(await toolFailure({ exitCode: null, signal: 'SIGKILL', stderr: `No guide found for use case: x ${TOOL_MARK}` }), 'tool-failed');
});

for (const [name, tool, line] of [
  ['an exit code', { exitCode: 2, stderr: TOOL_MARK }, 'web: tool-failed: modern-web-guidance retrieve exited 2\n'],
  ['no exit code and no signal', { exitCode: null, stderr: TOOL_MARK }, 'web: tool-failed: modern-web-guidance retrieve exited with no exit code\n'],
  ['a signal', { exitCode: null, signal: 'SIGKILL' }, 'web: tool-failed: modern-web-guidance retrieve ended on signal SIGKILL\n'],
  ['a signal with an exit code of 0', { exitCode: 0, signal: 'SIGTERM', stdout: TOOL_MARK }, 'web: tool-failed: modern-web-guidance retrieve ended on signal SIGTERM\n'],
  ['a signal outside the signal name form', { exitCode: null, signal: `SIG ${TOOL_MARK}` }, 'web: tool-failed: modern-web-guidance retrieve ended on signal unknown\n'],
] as const) {
  test(`tool failure: the web line of ${name} names it and nothing of the tool [R9]`, async () => {
    const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool }));
    assert.deepEqual(r, { stdout: '', stderr: line, code: 1 });
  });
}

test('tool failure: an exit of 0 whose output holds No guide found is a success printed unchanged [R11]', async () => {
  const r = await go({ command: 'retrieve', value: 'css-grid' }, fixture({ tool: { stdout: 'No guide found for use case: x\n' } }));
  assert.deepEqual(r, { stdout: `${FRESH_LINE}\nNo guide found for use case: x\n`, stderr: '', code: 0 });
});

test('tool failure: a tool past its injected bound is timeout with no version line [R9]', async () => {
  assert.equal(await toolFailure({ exitCode: null, timedOut: true, stdout: TOOL_MARK }), 'timeout');
});

// --- R9: any error ---

test('acceptance 8: an error that is not a WebError thrown inside the action prints web: internal with exit code 1 and no aidlc line [R11]', async () => {
  const out: string[] = [];
  const err: string[] = [];
  let code = 0;
  await webAction(async () => {
    throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' });
  }, { stdout: (t) => void out.push(t), stderr: (t) => void err.push(t), exitCode: (c) => void (code = c) });
  assert.deepEqual({ out, err, code }, { out: [], err: ['web: internal: EIO: i/o error, read\n'], code: 1 });
});

test('rule: a non-WebError of the card lookup leaves guidance as a WebError of class internal', async () => {
  const f = fixture({ seed: false, card: () => { throw new Error('EACCES: permission denied, scandir'); } });
  await assert.rejects(guidance({ command: 'search', value: 'grid', card: OPEN_CARD, cwd: f.root }, f.env), (e) => e instanceof WebError && e.failureClass === 'internal');
});

// --- R7 R9: the registry unreachable ---

test('acceptance 10: with the registry unreachable and an empty cache the call exits 1 with registry-unreachable [R11]', async () => {
  const f = fixture({ seed: false, view: { exitCode: 1, stderr: 'ENOTFOUND' } });
  const r = await go({ command: 'search', value: 'grid' }, f);
  assert.deepEqual({ cls: failed(r), tool: f.toolCalls().length }, { cls: 'registry-unreachable', tool: 0 });
});

test('acceptance 10: with the registry unreachable and one complete install the first line is the cached version line [R11]', async () => {
  const r = await go({ command: 'search', value: 'grid' }, fixture({ view: { exitCode: 1, stderr: 'ENOTFOUND' }, tool: { stdout: 'css-grid\n' } }));
  assert.deepEqual({ first: r.stdout.split('\n')[0], code: r.code }, { first: CACHED_LINE, code: 0 });
});

// --- the production deps ---

test('cache root: win32 is LOCALAPPDATA\\aidlc\\web, in any letter case of the name', () => {
  const home = 'C:\\Users\\u';
  assert.deepEqual(
    [webCacheRoot('win32', { LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local' }, home), webCacheRoot('win32', { LocalAppData: 'D:\\Local' }, home)],
    [path.win32.join('C:\\Users\\u\\AppData\\Local', 'aidlc', 'web'), path.win32.join('D:\\Local', 'aidlc', 'web')],
  );
});

for (const [name, env] of [['missing', {}], ['empty', { LOCALAPPDATA: '' }], ['relative', { LOCALAPPDATA: 'AppData\\Local' }]] as const) {
  test(`cache root: win32 with LOCALAPPDATA ${name} is internal, with no fallback to the home directory`, () => {
    assert.throws(() => webCacheRoot('win32', env, 'C:\\Users\\u'), (e) => e instanceof WebError && e.failureClass === 'internal');
  });
}

test('cache root: darwin is ~/Library/Caches/aidlc/web and ignores XDG_CACHE_HOME', () => {
  assert.equal(webCacheRoot('darwin', { XDG_CACHE_HOME: '/x/cache' }, '/Users/u'), path.posix.join('/Users/u', 'Library', 'Caches', 'aidlc', 'web'));
});

test('cache root: elsewhere an absolute XDG_CACHE_HOME gives $XDG_CACHE_HOME/aidlc/web', () => {
  assert.equal(webCacheRoot('linux', { XDG_CACHE_HOME: '/x/cache' }, '/home/u'), path.posix.join('/x/cache', 'aidlc', 'web'));
});

for (const [name, env] of [['unset', {}], ['empty', { XDG_CACHE_HOME: '' }], ['relative', { XDG_CACHE_HOME: 'x/cache' }]] as const) {
  test(`cache root: elsewhere an XDG_CACHE_HOME that is ${name} gives ~/.cache/aidlc/web`, () => {
    assert.equal(webCacheRoot('linux', env, '/home/u'), path.posix.join('/home/u', '.cache', 'aidlc', 'web'));
  });
}

test('cache root: a home directory that is not absolute is internal on darwin and elsewhere', () => {
  for (const platform of ['darwin', 'linux'] as const) assert.throws(() => webCacheRoot(platform, {}, ''), (e) => e instanceof WebError && e.failureClass === 'internal');
});

test('webDeps: the state root is the one given, the cache root follows the platform rule and the runner is the one given', () => {
  const runner: Runner = async () => assert.fail('not called');
  const d = webDeps('/s/state', { platform: 'linux', env: { XDG_CACHE_HOME: '/x/cache' }, home: '/home/u', runner });
  assert.deepEqual({ state: d.stateRoot, cache: d.cacheRoot, runner: d.runner === runner }, { state: '/s/state', cache: path.posix.join('/x/cache', 'aidlc', 'web'), runner: true });
});

const CIM = JSON.stringify([{ pid: 4242, ppid: 1, start: T0 - 60_000, cpu: 0, cmd: 'node mwg.js' }]);
for (const [name, receipt, pid, alive] of [
  ['a pid the listing holds is alive', { stdout: CIM }, 4242, true],
  ['a pid the listing lacks has ended', { stdout: CIM }, 5152, false],
  ['a listing that fails leaves the pid alive', { exitCode: 1 }, 5152, true],
] as const) {
  test(`webDeps probe (changed by F2 round 2: the listing is read on win32 only): ${name}`, async () => {
    const d = webDeps('C:\\s', { platform: 'win32', env: { LOCALAPPDATA: 'C:\\L' }, home: 'C:\\u', runner: async (command, args, options) => scriptedRunner({ [command]: receipt })(command, args, options) });
    assert.equal((await d.probe(pid)).alive, alive);
  });
}

// --- the CLI ---

function repository(): { repo: string; env: NodeJS.ProcessEnv; stateDir: string } {
  const repo = realpathSync(tmpDir('aidlc-web-guidance-repo-'));
  const init = spawnSync('git', ['init', '-q'], { cwd: repo, encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  const config = ProjectConfig.parse({});
  mkdirSync(path.join(repo, config.cardsDir), { recursive: true });
  const text = renderCard({ id: SKIP_CARD, title: `card ${SKIP_CARD}`, allowPaths: ['src/x.ts'], dodCommand: 'node --test', acceptance: ['1. it holds. [dod arm 1]'], deliverable: 'x' });
  writeFileSync(path.join(repo, config.cardsDir, `${SKIP_CARD}.md`), text.replace('dod_exit: 0\n', 'dod_exit: 0\nforbid:\n  - "Network access"\n'));
  const stateDir = tmpDir('aidlc-web-guidance-state-');
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: stateDir, AIDLC_SESSION: 'web-guidance-session' };
  delete env['AIDLC_ENTRY_DEBUG'];
  return { repo, env, stateDir };
}

test('acceptance 9: aidlc web guidance search a&b exits 1 with web: refused on standard error [R11]', async () => {
  const { repo, env, stateDir } = repository();
  const r = await runCliInProcess(['web', 'guidance', 'search', 'a&b'], { cwd: repo, env });
  assert.deepEqual({ status: r.status, stdout: r.stdout, refused: /^web: refused: [^\n]*\n$/.test(r.stderr), state: readdirSync(stateDir) }, { status: 1, stdout: '', refused: true, state: [] });
});

for (const [name, argv] of [['a leading-dash query', ['search', '-grid']], ['a leading-dash query with a line feed', ['search', '-grid\nlayout']],['a missing id list', ['retrieve']], ['a second value', ['search', 'a', 'b']]] as const) {
  test(`cli: ${name} is one web: refused line with exit 1 and no aidlc line [R11]`, async () => {
    const { repo, env, stateDir } = repository();
    const r = await runCliInProcess(['web', 'guidance', ...argv], { cwd: repo, env });
    assert.deepEqual({ status: r.status, stdout: r.stdout, refused: /^web: refused: [^\n]*\n$/.test(r.stderr), state: readdirSync(stateDir) }, { status: 1, stdout: '', refused: true, state: [] });
  });
}

test('acceptance 9: aidlc web guidance retrieve --card on a card whose forbid names the network prints the skip line [R13]', async () => {
  const { repo, env, stateDir } = repository();
  const r = await runCliInProcess(['web', 'guidance', 'retrieve', 'css-grid', '--card', SKIP_CARD], { cwd: repo, env });
  assert.deepEqual({ ...r, state: readdirSync(stateDir) }, { status: 0, stdout: `[web] skipped guidance retrieve for card ${SKIP_CARD}: its forbid names the network\n`, stderr: '', state: [] });
});

test('acceptance 8: a file-system failure of the card registry inside the CLI action prints web: internal and no aidlc line [R11]', async () => {
  const { repo, env } = repository();
  const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = mod['readdirSync']!;
  const cards = `${path.basename(repo)}/specs/tasks`;
  mod['readdirSync'] = (...args: unknown[]) => {
    if (String(args[0]).replace(/\\/g, '/').endsWith(cards)) throw Object.assign(new Error('EACCES: permission denied, scandir'), { code: 'EACCES' });
    return real(...args);
  };
  syncBuiltinESMExports();
  let r: { status: number; stdout: string; stderr: string };
  try {
    r = await runCliInProcess(['web', 'guidance', 'search', 'grid', '--card', SKIP_CARD], { cwd: repo, env });
  } finally {
    mod['readdirSync'] = real;
    syncBuiltinESMExports();
  }
  assert.deepEqual({ status: r.status, stdout: r.stdout, internal: /^web: internal: [^\n]*\n$/.test(r.stderr), aidlc: r.stderr.includes('aidlc:') }, { status: 1, stdout: '', internal: true, aidlc: false });
});

// --- R11 R13 at the CLI: no process of any kind (R3 finding 1) ---

const STARTERS = ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork'] as const;

/**
 * Runs `body` with every export of node:child_process that starts a process replaced by one that records the call and throws,
 * so no process ever starts in these tests and every attempt is counted, whatever module made it.
 */
async function withStartsRecorded<T>(body: () => Promise<T>, allow: (command: string) => boolean = () => false): Promise<{ result: T; starts: string[] }> {
  const mod = childProcess as unknown as Record<string, unknown>;
  const real = STARTERS.map((n) => mod[n]);
  const starts: string[] = [];
  for (const n of STARTERS) {
    mod[n] = (...args: unknown[]) => {
      const argv = Array.isArray(args[1]) ? (args[1] as unknown[]).map(String) : [];
      starts.push([n, String(args[0]), ...argv].join(' '));
      if (allow(String(args[0]))) return (real[STARTERS.indexOf(n)] as (...a: unknown[]) => unknown)(...args);
      throw new Error('a process start was blocked by the test');
    };
  }
  syncBuiltinESMExports();
  try {
    return { result: await body(), starts };
  } finally {
    STARTERS.forEach((n, i) => (mod[n] = real[i]));
    syncBuiltinESMExports();
  }
}

/** A repository made with the file system only: a `.git` directory, the default card directory with two cards, and no git call. */
function plainRepository(): { repo: string; env: NodeJS.ProcessEnv; stateDir: string; cacheBase: string } {
  const repo = realpathSync(tmpDir('aidlc-web-guidance-plain-'));
  for (const d of ['objects', 'refs']) mkdirSync(path.join(repo, '.git', d), { recursive: true });
  writeFileSync(path.join(repo, '.git', 'HEAD'), 'ref: refs/heads/main\n');
  const config = ProjectConfig.parse({});
  mkdirSync(path.join(repo, config.cardsDir), { recursive: true });
  for (const [id, forbid] of [[SKIP_CARD, 'Network access'], [OPEN_CARD, 'a new package dependency']] as const) {
    const text = renderCard({ id, title: `card ${id}`, allowPaths: ['src/x.ts'], dodCommand: 'node --test', acceptance: ['1. it holds. [dod arm 1]'], deliverable: 'x' });
    writeFileSync(path.join(repo, config.cardsDir, `${id}.md`), text.replace('dod_exit: 0\n', `dod_exit: 0\nforbid:\n  - "${forbid}"\n`));
  }
  mkdirSync(path.join(repo, 'sub', 'dir'), { recursive: true });
  writeFileSync(path.join(repo, 'package.json'), '{}');
  const stateDir = tmpDir('aidlc-web-guidance-plain-state-');
  const cacheBase = tmpDir('aidlc-web-guidance-plain-cache-');
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: stateDir, AIDLC_SESSION: 'web-guidance-plain', LOCALAPPDATA: cacheBase, XDG_CACHE_HOME: cacheBase };
  delete env['AIDLC_ENTRY_DEBUG'];
  return { repo, env, stateDir, cacheBase };
}

/** One CLI call with every process start recorded, and what it left under the state directory and the cache base. */
async function cliNoProcess(argv: string[], cwd?: (repo: string) => string) {
  const r = plainRepository();
  const { result, starts } = await withStartsRecorded(() => runCliInProcess(argv, { cwd: cwd ? cwd(r.repo) : r.repo, env: r.env }));
  return { ...result, starts, state: readdirSync(r.stateDir), cache: readdirSync(r.cacheBase) };
}

const NOTHING = { starts: [], state: [], cache: [] };

for (const [form, query, ids] of FORMS) {
  for (const [command, value] of [['search', query], ['retrieve', ids]] as const) {
    test(`finding 1: the CLI ${command} with ${form} starts no process of any kind and writes nothing [R11]`, async () => {
      const r = await cliNoProcess(['web', 'guidance', command, '--', value]);
      assert.deepEqual({ status: r.status, refused: /^web: refused: [^\n]*\n$/.test(r.stderr), starts: r.starts, state: r.state, cache: r.cache }, { status: 1, refused: true, ...NOTHING });
    });
  }
}

for (const [name, argv] of [['a query of 201 characters', ['search', `g${'x'.repeat(200)}`]], ['an id list of 501 characters', ['retrieve', `${'a'.repeat(250)},${'b'.repeat(250)}`]], ['a bare leading-dash query', ['search', '-grid']]] as const) {
  test(`finding 1: the CLI with ${name} starts no process of any kind and writes nothing [R11]`, async () => {
    const r = await cliNoProcess(['web', 'guidance', ...argv]);
    assert.deepEqual({ status: r.status, refused: /^web: refused: [^\n]*\n$/.test(r.stderr), starts: r.starts, state: r.state, cache: r.cache }, { status: 1, refused: true, ...NOTHING });
  });
}

for (const [name, id] of [['a value that is not a card id', 'not-a-card']] as const) {
  test(`finding 1: --card with ${name} is refused with no process of any kind and nothing written [R13]`, async () => {
    const r = await cliNoProcess(['web', 'guidance', 'retrieve', 'css-grid', '--card', id]);
    assert.deepEqual({ status: r.status, refused: /^web: refused: [^\n]*\n$/.test(r.stderr), starts: r.starts, state: r.state, cache: r.cache }, { status: 1, refused: true, ...NOTHING });
  });
}

test('finding 1: positive control: a valid call attempts a process start, so the recorder counts', async () => {
  const r = await cliNoProcess(['web', 'guidance', 'search', 'grid', '--card', OPEN_CARD]);
  assert.ok(r.starts.length > 0, `no process start recorded: ${r.stderr}`);
});

// --- R9 at the CLI: every failure of a web guidance call is one web line (R3 finding 3) ---

for (const [name, argv] of [
  ['-C naming a file', ['-C', 'package.json', 'web', 'guidance', 'search', 'grid']],
  ['-C naming a directory that does not exist', ['-C', 'no-such-dir', 'web', 'guidance', 'search', 'grid']],
  ['an unknown global option before web', ['--no-such-option', 'web', 'guidance', 'search', 'grid']],
  ['a missing argument', ['web', 'guidance', 'search']],
  ['an unknown subcommand of web guidance', ['web', 'guidance', 'list', 'grid']],
  ['--card with no value', ['web', 'guidance', 'search', 'grid', '--card']],
] as const) {
  test(`finding 3: ${name} is one web: refused line with exit 1, no aidlc line and no process [R11]`, async () => {
    const r = await cliNoProcess([...argv]);
    assert.deepEqual({ status: r.status, stdout: r.stdout, refused: /^web: refused: [^\n]*\n$/.test(r.stderr), starts: r.starts }, { status: 1, stdout: '', refused: true, starts: [] }, r.stderr);
  });
}

test('finding 3: another command keeps its aidlc line for a bad -C', async () => {
  const r = await cliNoProcess(['-C', 'no-such-dir', 'doctor']);
  assert.deepEqual({ status: r.status, aidlc: r.stderr.startsWith('aidlc: --cwd ') }, { status: 1, aidlc: true });
});

for (const argv of [['web'], ['web', 'guidance']]) {
  test(`finding 3: ${argv.join(' ')} with no subcommand is one web: refused line with exit 1 and no help text [R11]`, async () => {
    const r = await cliNoProcess(argv);
    assert.deepEqual({ status: r.status, stdout: r.stdout, stderr: r.stderr, starts: r.starts }, { status: 1, stdout: '', stderr: 'web: refused: a subcommand is missing; see aidlc web --help\n', starts: [] });
  });
}

test('finding 3: web guidance search --help still prints the help on standard output with exit 0', async () => {
  const r = await cliNoProcess(['web', 'guidance', 'search', '--help']);
  assert.deepEqual({ status: r.status, usage: r.stdout.startsWith('Usage: aidlc web guidance search'), stderr: r.stderr }, { status: 0, usage: true, stderr: '' });
});

test('finding 3: an error of another command that escapes main keeps the aidlc line of bin/aidlc.js', async () => {
  const r = plainRepository();
  writeFileSync(path.join(r.repo, 'aidlc.config.json'), '{ not json');
  const out = await runCliInProcess(['board'], { cwd: r.repo, env: r.env });
  assert.deepEqual({ status: out.status, aidlc: out.stderr.startsWith('aidlc: '), web: out.stderr.includes('web:') }, { status: 1, aidlc: true, web: false }, out.stderr);
});

test('finding 3: a configuration that does not parse fails a valid web call as one web: internal line [R9]', async () => {
  const r = plainRepository();
  writeFileSync(path.join(r.repo, 'aidlc.config.json'), '{ not json');
  // A valid call builds the context, which may start git; the configuration error is what ends it, before any record or cache.
  const result = await runCliInProcess(['web', 'guidance', 'search', 'grid'], { cwd: r.repo, env: r.env });
  assert.deepEqual({ status: result.status, internal: /^web: internal: [^\n]*\n$/.test(result.stderr), state: readdirSync(r.stateDir), cache: readdirSync(r.cacheBase) }, { status: 1, internal: true, state: [], cache: [] }, result.stderr);
});

// --- the probe of the locks (R3 finding 2, round 2): on POSIX no listing and no start time ---

/** Not a multiple of 4, so no win32 pid, and above every POSIX pid_max: no process has it. */
const ENDED_PID = 2_147_483_646;

/** Deps whose runner answers any command with a listing that holds this process, counting runs and clock reads; each read moves the clock 10 ms. */
function countingDeps(platform: NodeJS.Platform) {
  let runs = 0;
  let reads = 0;
  let clock = T0;
  const listing = platform === 'win32' ? JSON.stringify([{ pid: process.pid, ppid: 1, start: T0 - 60_000, cpu: 0, cmd: 'node' }]) : `  ${process.pid}     1    01:00    00:00:01 node\n`;
  const runner: Runner = async (command, args, options) => {
    runs++;
    return scriptedRunner({ [command]: { stdout: listing } })(command, args, options);
  };
  const win = platform === 'win32';
  const deps = webDeps(win ? 'C:\\s' : '/s/state', { platform, env: win ? { LOCALAPPDATA: 'C:\\L' } : {}, home: win ? 'C:\\u' : '/home/u', runner, now: () => (reads++, (clock += 10)) } as Parameters<typeof webDeps>[1]);
  return { deps: { ...deps, limits: { lockPollMs: 1 } }, runs: () => runs, reads: () => reads, step: (ms: number) => void (clock += ms) };
}

for (const platform of ['linux', 'darwin'] as const) {
  test(`finding 2 round 2: on ${platform} the probe of a live pid is alive with no start time, starting no process and reading no clock`, async () => {
    const d = countingDeps(platform);
    assert.deepEqual({ seen: await d.deps.probe(process.pid), runs: d.runs(), reads: d.reads() }, { seen: { alive: true }, runs: 0, reads: 0 });
  });
  test(`finding 2 round 2: on ${platform} a pid no process has has ended`, async () => {
    const d = countingDeps(platform);
    assert.deepEqual({ seen: await d.deps.probe(ENDED_PID), runs: d.runs() }, { seen: { alive: false }, runs: 0 });
  });
}

for (const platform of ['linux', 'win32'] as const) {
  for (const [name, pid] of [['pid 0', 0], ['a negative pid', -1], ['a pid that is not an integer', 1.5], ['NaN', Number.NaN], ['a pid past the safe integers', 2 ** 53]] as const) {
    test(`finding 2 round 2: on ${platform} ${name} is no live process, with no process started`, async () => {
      const d = countingDeps(platform);
      assert.deepEqual({ seen: await d.deps.probe(pid), runs: d.runs() }, { seen: { alive: false }, runs: 0 });
    });
  }
}

test('finding 2 round 2: on win32 the creation date is the start time across a clock step of 4 s between two listings', async () => {
  const d = countingDeps('win32');
  const first = await d.deps.probe(process.pid);
  d.step(4000);
  assert.deepEqual([first, await d.deps.probe(process.pid)], [{ alive: true, startMs: T0 - 60_000 }, { alive: true, startMs: T0 - 60_000 }]);
});

function lockFile(): string {
  const file = path.join(tmpDir('aidlc-web-guidance-lock-'), 'web-locks', 'modern-web-guidance.json');
  mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

async function secondCaller(deps: WebDeps, file: string, waitMs: number): Promise<{ cls: string; ran: boolean }> {
  let ran = false;
  const err = await recordLock(deps, file, waitMs, async () => void (ran = true)).then(() => undefined, (e: unknown) => e);
  return { cls: err === undefined ? 'none' : err instanceof WebError ? err.failureClass : String(err), ran };
}

test('finding 2 round 2: on linux a clock step of 4 s between two callers does not replace the live holder: the second ends with timeout and writes nothing', async () => {
  const d = countingDeps('linux');
  const file = lockFile();
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  const first = recordLock(d.deps, file, 1000, () => held);
  for (let i = 0; i < 400 && !existsSync(file); i++) await delay(5);
  const before = readFileSync(file, 'utf8');
  d.step(4000);
  const second = await secondCaller(d.deps, file, 200);
  const after = existsSync(file) ? readFileSync(file, 'utf8') : 'removed';
  release();
  await first;
  assert.deepEqual({ ...second, unchanged: after === before }, { cls: 'timeout', ran: false, unchanged: true });
});

test('finding 2 round 2: on linux a live holder whose record holds a start time is not replaced by a probe that gives none', async () => {
  const file = lockFile();
  writeFileSync(file, JSON.stringify({ pid: process.pid, pidStart: T0 - 999_999, nonce: 'held' }));
  assert.deepEqual(await secondCaller(countingDeps('linux').deps, file, 200), { cls: 'timeout', ran: false });
});

for (const platform of ['linux', 'win32'] as const) {
  test(`finding 2 round 2: on ${platform} a holder whose pid no process has is replaced and the body runs`, async () => {
    const file = lockFile();
    writeFileSync(file, JSON.stringify({ pid: ENDED_PID, pidStart: T0 - 60_000, nonce: 'held' }));
    assert.deepEqual(await secondCaller(countingDeps(platform).deps, file, 10_000), { cls: 'none', ran: true });
  });
}

// --- R13 as amended (owner, 2026-11-30): the card of the registry the CLI selects, with its repository lookup permitted ---

/** The one process the CLI's repository lookup starts (`resolveRepoIdentity`, src/state/paths.ts), as the recorder writes it. */
const IDENTITY = 'spawnSync git rev-parse --git-common-dir --show-toplevel';
const AUTH_CARD = 'T1-WEB-AUTHONLY';
const LOCAL_CARD = 'T1-WEB-LOCALONLY';

/** Git settings for the setup commands only, so no configuration of the developer's changes them. */
const GIT_SETUP = ['-c', 'user.name=aidlc test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main'];

function git(cwd: string, ...args: string[]): void {
  const r = spawnSync('git', [...GIT_SETUP, ...args], { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
}

function writeCards(root: string, cards: Record<string, string | null>): void {
  const dir = path.join(root, ProjectConfig.parse({}).cardsDir);
  mkdirSync(dir, { recursive: true });
  for (const [id, forbid] of Object.entries(cards)) {
    const text = renderCard({ id, title: `card ${id}`, allowPaths: ['src/x.ts'], dodCommand: 'node --test', acceptance: ['1. it holds. [dod arm 1]'], deliverable: 'x' });
    writeFileSync(path.join(dir, `${id}.md`), forbid === null ? text : text.replace('dod_exit: 0\n', `dod_exit: 0\nforbid:\n  - ${forbid}\n`));
  }
}

/** The environment of a call: its own state directory and cache base, and no git variable of the developer's. */
function callEnv(extra: NodeJS.ProcessEnv = {}) {
  const stateDir = tmpDir('aidlc-web-guidance-git-state-');
  const cacheBase = tmpDir('aidlc-web-guidance-git-cache-');
  const env: NodeJS.ProcessEnv = { ...process.env, AIDLC_STATE_DIR: stateDir, AIDLC_SESSION: 'web-guidance-git', LOCALAPPDATA: cacheBase, XDG_CACHE_HOME: cacheBase };
  for (const k of Object.keys(env)) if (/^GIT_/i.test(k) || k === 'AIDLC_ENTRY_DEBUG') delete env[k];
  return { env: { ...env, ...extra }, stateDir, cacheBase };
}

/** A real repository made by git: `git init` and one commit of `cards`. */
function gitRepo(cards: Record<string, string | null>, dir = realpathSync(tmpDir('aidlc-web-guidance-git-'))): string {
  git(dir, 'init', '-q');
  writeCards(dir, cards);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'cards');
  return dir;
}

/** A main checkout and a linked worktree made by `git worktree add`; `worktree` overwrites or adds copies there, uncommitted. */
function gitWorktree(main: Record<string, string | null>, worktree: Record<string, string | null>, mainAfter: Record<string, string | null> = {}) {
  const root = gitRepo(main);
  const wt = path.join(realpathSync(tmpDir('aidlc-web-guidance-wtparent-')), 'wt');
  git(root, 'worktree', 'add', '-q', '-b', 'wt', wt);
  writeCards(wt, worktree);
  writeCards(root, mainAfter);
  mkdirSync(path.join(wt, 'sub'));
  return { main: root, wt };
}

async function gitCall(argv: string[], cwd: string, extra: NodeJS.ProcessEnv = {}) {
  const e = callEnv(extra);
  const { result, starts } = await withStartsRecorded(() => runCliInProcess(argv, { cwd, env: e.env }), (command) => command === 'git');
  return { ...result, starts, state: readdirSync(e.stateDir), cache: readdirSync(e.cacheBase) };
}

const skipLine = (id: string) => `[web] skipped guidance search for card ${id}: its forbid names the network\n`;
const SKIP_PATH = (id: string) => ({ status: 0, stdout: skipLine(id), stderr: '', starts: [IDENTITY], state: [], cache: [] });
const view = (r: Awaited<ReturnType<typeof gitCall>>) => ({ status: r.status, stdout: r.stdout, stderr: r.stderr, starts: r.starts, state: r.state, cache: r.cache });
const webCard = (id: string, cwd: string, extra?: NodeJS.ProcessEnv) => gitCall(['web', 'guidance', 'search', 'grid', '--card', id], cwd, extra);

test('amended R13: a skipped card runs the CLI repository lookup and nothing else: no adapter process, no lock, nothing under the state directory or the cache [R13]', async () => {
  const root = gitRepo({ [SKIP_CARD]: 'Network access' });
  assert.deepEqual(view(await webCard(SKIP_CARD, root)), SKIP_PATH(SKIP_CARD));
});

test('amended R13: an id no card has is refused after the repository lookup, with no adapter process [R13]', async () => {
  const root = gitRepo({ [SKIP_CARD]: 'Network access' });
  const r = await webCard('T1-WEB-NO-SUCH', root);
  assert.deepEqual({ status: r.status, refused: /^web: refused: no card has the id T1-WEB-NO-SUCH\n$/.test(r.stderr), starts: r.starts, state: r.state, cache: r.cache }, { status: 1, refused: true, starts: [IDENTITY], state: [], cache: [] });
});

test('amended R13: a value refused by R11 starts nothing, git included, even with --card [R11]', async () => {
  const root = gitRepo({ [SKIP_CARD]: 'Network access' });
  const r = await gitCall(['web', 'guidance', 'search', 'a&b', '--card', SKIP_CARD], root);
  assert.deepEqual({ status: r.status, starts: r.starts }, { status: 1, starts: [] });
});

test('decision 3, GIT_DIR: an environment-selected repository whose card forbids the network decides over the local copy [R13]', async () => {
  const other = gitRepo({ [SKIP_CARD]: 'Network access' });
  const local = gitRepo({ [SKIP_CARD]: null });
  assert.deepEqual(view(await webCard(SKIP_CARD, local, { GIT_DIR: path.join(other, '.git') })), SKIP_PATH(SKIP_CARD));
});

test('decision 3, GIT_COMMON_DIR: an environment-selected common directory whose repository forbids the network decides over the local copy [R13]', async () => {
  const other = gitRepo({ [SKIP_CARD]: 'Network access' });
  const local = gitRepo({ [SKIP_CARD]: null });
  assert.deepEqual(view(await webCard(SKIP_CARD, local, { GIT_COMMON_DIR: path.join(other, '.git') })), SKIP_PATH(SKIP_CARD));
});

/** A repository made with `git init --separate-git-dir`: the CLI's registry is the parent of that git directory. */
function separateGitDir() {
  const outer = realpathSync(tmpDir('aidlc-web-guidance-sep-'));
  const repo = realpathSync(tmpDir('aidlc-web-guidance-sepwork-'));
  git(repo, 'init', '-q', '--separate-git-dir', path.join(outer, 'sep.git'));
  return { outer, repo };
}

test('decision 3, separate git directory: a repository with no commondir skips on the card of the registry the CLI selects [R13]', async () => {
  const { outer, repo } = separateGitDir();
  writeCards(outer, { [SKIP_CARD]: 'Network access' });
  writeCards(repo, { [SKIP_CARD]: null });
  assert.deepEqual(view(await webCard(SKIP_CARD, repo)), SKIP_PATH(SKIP_CARD));
});

/** A repository whose `.git` is a directory link (a junction on win32, a symbolic link elsewhere) to the git directory of `real`. */
function linkedGitDir() {
  const real = realpathSync(tmpDir('aidlc-web-guidance-real-'));
  git(real, 'init', '-q');
  const repo = realpathSync(tmpDir('aidlc-web-guidance-link-'));
  fs.symlinkSync(path.join(real, '.git'), path.join(repo, '.git'), 'junction');
  return { real, repo };
}

test('decision 3, directory link: through a linked .git the card of the registry resolveRepoIdentity selects (the link target) decides [R13]', async () => {
  const { real, repo } = linkedGitDir();
  writeCards(real, { [SKIP_CARD]: 'Network access' });
  writeCards(repo, { [SKIP_CARD]: null });
  assert.deepEqual(view(await webCard(SKIP_CARD, repo)), SKIP_PATH(SKIP_CARD));
});

test('earlier rounds: a worktree whose copy lacks the prohibition while main has it skips [R13]', async () => {
  const l = gitWorktree({ [SKIP_CARD]: 'Network access' }, { [SKIP_CARD]: null });
  assert.deepEqual(view(await webCard(SKIP_CARD, l.wt)), SKIP_PATH(SKIP_CARD));
});

test('earlier rounds: a worktree whose copy forbids the network while main does not is no skip, and the first adapter call follows the lookup [R13]', async () => {
  const l = gitWorktree({ [SKIP_CARD]: null }, { [SKIP_CARD]: 'Network access' });
  const r = await webCard(SKIP_CARD, l.wt);
  assert.deepEqual({ skipped: r.stdout.includes('skipped'), first: r.starts[0], adapter: r.starts.length > 1 && !r.starts[1]!.includes(' git ') }, { skipped: false, first: IDENTITY, adapter: true }, r.starts.join(' | '));
});

test('earlier rounds: a card only in the worktree is unknown and refused [R13]', async () => {
  const l = gitWorktree({}, { [LOCAL_CARD]: 'Network access' });
  const r = await webCard(LOCAL_CARD, l.wt);
  assert.deepEqual({ status: r.status, refused: r.stderr.startsWith('web: refused: '), starts: r.starts }, { status: 1, refused: true, starts: [IDENTITY] });
});

for (const [name, at] of [['the main checkout itself', (l: { main: string; wt: string }) => l.main], ['a subdirectory of the worktree', (l: { main: string; wt: string }) => path.join(l.wt, 'sub')]] as const) {
  test(`earlier rounds: run from ${name}, the card of the main checkout skips [R13]`, async () => {
    const l = gitWorktree({ [SKIP_CARD]: 'Network access' }, { [SKIP_CARD]: null });
    assert.deepEqual(view(await webCard(SKIP_CARD, at(l))), SKIP_PATH(SKIP_CARD));
  });
}

test('earlier rounds: -C names the directory the lookup starts from, and AIDLC_STATE_DIR does not enter [R13]', async () => {
  const l = gitWorktree({ [SKIP_CARD]: 'Network access' }, { [SKIP_CARD]: null });
  const elsewhere = gitRepo({ [SKIP_CARD]: null });
  const r = await gitCall(['-C', path.join(l.wt, 'sub'), 'web', 'guidance', 'search', 'grid', '--card', SKIP_CARD], elsewhere);
  assert.deepEqual(view(r), SKIP_PATH(SKIP_CARD));
});

test('outside any repository: as ctx does, the card is read from the working directory after a git lookup that finds none [R13]', async () => {
  const dir = realpathSync(tmpDir('aidlc-web-guidance-norepo-'));
  writeCards(dir, { [SKIP_CARD]: 'Network access' });
  // The ceiling stops git at the parent, so no repository above the temporary directory is found.
  assert.deepEqual(view(await webCard(SKIP_CARD, dir, { GIT_CEILING_DIRECTORIES: path.dirname(dir) })), SKIP_PATH(SKIP_CARD));
});

/** Each layout with a card only in the registry the CLI selects (it forbids the network) and one only in the other place. */
const LAYOUTS: Array<[string, () => { cwd: string; extra?: NodeJS.ProcessEnv }]> = [
  ['a worktree', () => {
    const l = gitWorktree({}, { [LOCAL_CARD]: 'Network access' }, { [AUTH_CARD]: 'Network access' });
    return { cwd: l.wt };
  }],
  ['GIT_DIR', () => {
    const other = gitRepo({ [AUTH_CARD]: 'Network access' });
    const local = gitRepo({ [LOCAL_CARD]: 'Network access' });
    return { cwd: local, extra: { GIT_DIR: path.join(other, '.git') } };
  }],
  ['a separate git directory', () => {
    const { outer, repo } = separateGitDir();
    writeCards(outer, { [AUTH_CARD]: 'Network access' });
    writeCards(repo, { [LOCAL_CARD]: 'Network access' });
    return { cwd: repo };
  }],
  ['a linked .git directory', () => {
    const { real, repo } = linkedGitDir();
    writeCards(real, { [AUTH_CARD]: 'Network access' });
    writeCards(repo, { [LOCAL_CARD]: 'Network access' });
    return { cwd: repo };
  }],
];

for (const [name, make] of LAYOUTS) {
  test(`agreement, ${name}: cards validate --card and web guidance --card read the same registry [R13]`, async () => {
    const { cwd, extra } = make();
    const outcome = async (id: string) => {
      const v = await gitCall(['cards', 'validate', '--card', id], cwd, extra);
      const w = await webCard(id, cwd, extra);
      return { validate: v.status, web: w.status === 0 && w.stdout === skipLine(id) ? 'skip' : w.stderr.startsWith('web: refused: ') ? 'refused' : `other ${w.status} ${w.stderr}` };
    };
    assert.deepEqual({ auth: await outcome(AUTH_CARD), local: await outcome(LOCAL_CARD) }, { auth: { validate: 0, web: 'skip' }, local: { validate: 1, web: 'refused' } });
  });
}
