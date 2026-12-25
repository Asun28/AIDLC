// Card T1-WEB-VERSION: selectVersion checks the latest dist-tag at most once in 60 minutes (R1 R2 R3), pins it per session (R4)
// and falls back once to the newest complete install (R7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { scriptedRunner, type ExecReceipt, type Runner } from '../../src/probes/exec.ts';
import { completeInstalls, selectVersion, WebError, type WebDeps, type WebPackage, type WebSelection } from '../../src/delivery/web.ts';
import { shortKey } from '../../src/state/paths.ts';
import { tmpDir } from './helpers.ts';

const PKG: WebPackage = 'modern-web-guidance';
const OTHER: WebPackage = 'chrome-devtools-mcp';
const NPMJS = 'registry.npmjs.org';
const NPMJS_URL = `https://${NPMJS}/`;
/** The registry a repository's `.npmrc` would set; npm prints it in any directory but the cache root. */
const PROJECT_REGISTRY = 'https://project-registry.example.test/';
/** A made-up credential: no error detail, record or path may hold it. */
const CANARY = 'canary-5d1e7';
const T0 = Date.parse('2026-11-29T10:00:00.000Z');
const T0_ISO = '2026-11-29T10:00:00.000Z';
const MIN = 60_000;
/** More clock reads than any run of these tests needs: a missing bound fails at once and never hangs. */
const MAX_READS = 500;

interface Call { command: string; args: string[]; cwd: string | undefined; env: NodeJS.ProcessEnv | undefined; timeoutMs: number | undefined }
interface Setup {
  /** The receipt of `npm view`; default the value 1.2.3 and a line feed. */
  view?: Partial<ExecReceipt>;
  /** The receipt of `npm config get registry`; its stdout defaults by working directory. */
  config?: Partial<ExecReceipt>;
  /** The registry npm prints at the cache root. */
  registry?: string;
  reject?: NodeJS.ErrnoException;
  /** Milliseconds the clock moves at each read. */
  tick?: number;
  /** Pids the probe reports alive, with their start times; this process is always alive, started at T0. */
  alive?: Record<number, number>;
}

function fixture(setup: Setup = {}) {
  const root = tmpDir('aidlc-web-version-');
  const cacheRoot = path.join(root, 'cache');
  const stateRoot = path.join(root, 'state');
  const calls: Call[] = [];
  /** Runs while the check runs, as another writer would. */
  const hooks: { onView?: () => void; onConfig?: () => void; view?: (pkg: string) => Promise<Partial<ExecReceipt>> } = {};
  const scripted = scriptedRunner({ 'npm config get registry': setup.config ?? {}, 'npm view': setup.view ?? { stdout: '1.2.3\n' } });
  const runner: Runner = async (command, args, options = {}) => {
    calls.push({ command, args, cwd: options.cwd, env: options.env, timeoutMs: options.timeoutMs });
    if (setup.reject) throw setup.reject;
    if (args[0] === 'view') hooks.onView?.();
    if (args[0] === 'config') hooks.onConfig?.();
    const receipt = scripted(command, args, options);
    if (args[0] === 'view' && hooks.view) Object.assign(receipt, await hooks.view(args[1]!));
    if (args[0] === 'config' && setup.config?.stdout === undefined) receipt.stdout = `${options.cwd === cacheRoot ? (setup.registry ?? NPMJS_URL) : PROJECT_REGISTRY}\n`;
    return receipt;
  };
  let clock = T0;
  let reads = 0;
  /** Every probe call, with the deps instance that made it: a lock waiter is seen by its probes, never by timing. */
  const probes: Array<{ id: number; pid: number }> = [];
  let instances = 0;
  const deps = (session: string | null = 's1'): WebDeps => {
    const id = ++instances;
    return {
    runner,
    now: () => {
      if (++reads > MAX_READS) throw new Error(`the clock was read more than ${MAX_READS} times`);
      clock += setup.tick ?? 0;
      return clock;
    },
    probe: async (pid) => {
      probes.push({ id, pid });
      const alive: Record<number, number> = { [process.pid]: T0, ...setup.alive };
      return pid in alive ? { alive: true, startMs: alive[pid] } : { alive: false };
    },
    cacheRoot,
    stateRoot,
    env: session === null ? { PATH: 'x' } : { PATH: 'x', AIDLC_SESSION: session },
    limits: { lockPollMs: 1, recordWaitMs: 5000, selectWaitMs: 5000 },
    releases: new Proxy({} as never, { get: () => new Proxy({}, { get: () => '', getOwnPropertyDescriptor: () => ({ configurable: true, value: '' }) }) }), // holds every release
    };
  };
  /**
   * The callers seen waiting on a selection lock held by this process: `recordLock` probes this process once for its own
   * start time, and once more for each look at a holder record that names this process.
   */
  const waiters = (): number => new Set(probes.filter((p) => p.pid === process.pid).map((p) => p.id).filter((id, _i, all) => all.filter((x) => x === id).length >= 2)).size;
  const probed = (pid: number): number => probes.filter((p) => p.pid === pid).length;
  const set = (ms: number) => void (clock = ms);
  const advance = (ms: number) => void (clock += ms);
  const time = () => clock;
  const views = () => calls.filter((c) => c.args[0] === 'view');
  const freshnessFile = path.join(stateRoot, 'web', 'freshness.json');
  const pinFile = (session = 's1') => path.join(stateRoot, 'web', 'pins', `${shortKey(session)}.json`);
  return { root, cacheRoot, stateRoot, calls, views, deps, set, advance, time, freshnessFile, pinFile, hooks, waiters, probed, reads: () => reads, lockFile: (pkg: WebPackage = PKG) => path.join(stateRoot, 'web-locks', `${pkg}.json`) };
}

/** A complete install as T1-WEB-CACHE publishes it. */
function seedComplete(cacheRoot: string, version: string, host = NPMJS, pkg: WebPackage = PKG, recorded: { integrity?: string } = { integrity: '' }): void {
  const dir = path.join(cacheRoot, host, pkg, version);
  mkdirSync(path.join(dir, 'node_modules', pkg, 'bin'), { recursive: true });
  writeFileSync(path.join(dir, 'node_modules', pkg, 'package.json'), JSON.stringify({ name: pkg, version, bin: {} }));
  writeFileSync(path.join(dir, 'node_modules', '.package-lock.json'), JSON.stringify({ packages: { [`node_modules/${pkg}`]: recorded } }));
  writeFileSync(path.join(dir, 'aidlc-complete.json'), '{}');
}

function writeRecord(file: string, value: unknown): string {
  mkdirSync(path.dirname(file), { recursive: true });
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  writeFileSync(file, text);
  return text;
}

const read = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));

async function failure(promise: Promise<unknown>): Promise<WebError> {
  try {
    await promise;
  } catch (err) {
    assert.ok(err instanceof WebError, `not a WebError: ${String(err)}`);
    return err;
  }
  assert.fail('expected a WebError');
}

/** Every name and file text under `dir`. */
function tree(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [e.name, ...tree(path.join(dir, e.name))] : [e.name, readFileSync(path.join(dir, e.name), 'utf8')]));
}

type FsCall = (...args: unknown[]) => unknown;

/** Runs `body` with `fs.openSync` and `fs.renameSync` seen by `watch`, which calls the real function itself; both are restored after. */
async function watchFs<T>(watch: { open?: (args: unknown[], real: () => unknown) => unknown; rename?: (args: unknown[], real: () => unknown) => unknown }, body: () => Promise<T>): Promise<T> {
  const mod = fs as unknown as Record<string, FsCall>;
  const [open, rename] = [mod.openSync!, mod.renameSync!];
  if (watch.open) mod.openSync = (...args: unknown[]) => watch.open!(args, () => open(...args));
  if (watch.rename) mod.renameSync = (...args: unknown[]) => watch.rename!(args, () => rename(...args));
  syncBuiltinESMExports();
  try {
    return await body();
  } finally {
    mod.openSync = open;
    mod.renameSync = rename;
    syncBuiltinESMExports();
  }
}

/** Waits real time in steps of 1 ms until `done`, at most `steps` steps, and says whether it held; it never throws or hangs. */
async function waitFor(done: () => boolean, steps = 300): Promise<boolean> {
  for (let i = 0; i < steps && !done(); i++) await delay(1);
  return done();
}

const sel = (version: string, selectedAs: WebSelection['selectedAs'], checkedAt: string | null, pkg: WebPackage = PKG): WebSelection => ({ package: pkg, version, selectedAs, checkedAt });

// --- R1: the check ---

test('acceptance 1: the first call of a session runs npm view <package> dist-tags.latest --prefer-online once and writes the freshness record and the pin [R1]', async () => {
  const f = fixture();
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.2.3', 'fresh', T0_ISO));
  assert.deepEqual(f.views().map((c) => [c.command, ...c.args]), [['npm', 'view', PKG, 'dist-tags.latest', '--prefer-online']]);
  assert.deepEqual([read(f.freshnessFile), read(f.pinFile())], [{ [PKG]: { version: '1.2.3', checkedAt: T0_ISO } }, { session: 's1', pins: { [PKG]: { version: '1.2.3', selectedAs: 'fresh', at: T0_ISO } } }]);
});

test('acceptance 13: the check runs at the cache root with npm_config_registry in its own environment, and a project registry reaches no argv, environment, path, record or error [R1]', async () => {
  const f = fixture();
  const deps = f.deps();
  const before = JSON.stringify(deps.env);
  const processBefore = JSON.stringify(process.env);
  await selectVersion(deps, PKG);
  const view = f.views()[0]!;
  assert.deepEqual([view.cwd, view.env?.npm_config_registry, JSON.stringify(deps.env), JSON.stringify(process.env)], [f.cacheRoot, NPMJS_URL, before, processBefore]);
  assert.equal([JSON.stringify(f.calls), ...tree(f.root)].some((s) => s.includes('project-registry')), false);
});

test('acceptance 13: the registry is read at the cache root, so a project registry decides nothing even when the check fails [R1]', async () => {
  const f = fixture({ view: { exitCode: 1, stderr: 'npm ERR! fetch failed' } });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.equal(f.calls[0]!.cwd, f.cacheRoot);
  assert.equal([err.message, JSON.stringify(f.calls), ...tree(f.root)].some((s) => s.includes('project-registry')), false);
});

test('acceptance 13: the check of a registry of another host gets that registry in its environment [R1]', async () => {
  const f = fixture({ registry: 'https://npm.example.test/' });
  await selectVersion(f.deps(), PKG);
  assert.equal(f.views()[0]!.env?.npm_config_registry, 'https://npm.example.test/');
});

test('acceptance 13: another spelling of npm_config_registry in the deps environment is not passed to the check [R1]', async () => {
  const f = fixture();
  const deps = f.deps();
  deps.env = { ...deps.env, NPM_CONFIG_REGISTRY: PROJECT_REGISTRY };
  await selectVersion(deps, PKG);
  const env = f.views()[0]!.env!;
  assert.deepEqual(Object.entries(env).filter(([k]) => k.toLowerCase() === 'npm_config_registry'), [['npm_config_registry', NPMJS_URL]]);
});

test('R1: a package outside the bin table is refused before any npm call or record', async () => {
  const f = fixture();
  assert.equal((await failure(selectVersion(f.deps(), 'left-pad' as WebPackage))).failureClass, 'refused');
  assert.deepEqual([f.calls.length, existsSync(f.stateRoot)], [0, false]);
});

// --- R1: the value npm prints is untrusted ---

const ACCEPTED: Record<string, [string, string]> = {
  'without a line end': ['1.2.3', '1.2.3'],
  'with a line feed': ['1.2.3\n', '1.2.3'],
  'with a carriage return and line feed': ['1.2.3\r\n', '1.2.3'],
  'of zeros': ['0.0.0', '0.0.0'],
  'with nine digits in a group': ['1.2.123456789', '1.2.123456789'],
  'with ten digits in a group (F2)': ['1.2.2026113010\n', '1.2.2026113010'],
  'with twenty digits in a group': ['1.2.12345678901234567890\n', '1.2.12345678901234567890'],
  'with a leading zero (F9)': ['01.2.3\n', '01.2.3'],
  'with a leading zero in the last group (F9)': ['1.2.03\n', '1.2.03'],
};

// F2 F6: no length cap; the values are long, so the test names give their length.
for (const length of [255, 256, 2000, 200_000]) {
  test(`R1 value: a dist-tag of ${length} characters of the form digits.digits.digits is selected, recorded and pinned (F2 F6)`, async () => {
    const version = `1.2.${'3'.repeat(length - 4)}`;
    const f = fixture({ view: { stdout: `${version}\n` } });
    const selected = await selectVersion(f.deps(), PKG);
    // Observed: the length the code received and the length it selected.
    assert.deepEqual([version.length, selected.version.length], [length, length]);
    assert.deepEqual(selected, sel(version, 'fresh', T0_ISO));
    assert.deepEqual([read(f.freshnessFile), read(f.pinFile())], [{ [PKG]: { version, checkedAt: T0_ISO } }, { session: 's1', pins: { [PKG]: { version, selectedAs: 'fresh', at: T0_ISO } } }]);
  });
}
for (const [form, [stdout, version]] of Object.entries(ACCEPTED)) {
  test(`R1 value: a dist-tag ${form} is accepted as ${version}`, async () => {
    const f = fixture({ view: { stdout } });
    assert.equal((await selectVersion(f.deps(), PKG)).version, version);
  });
}

const REFUSED: Record<string, string> = {
  'acceptance 6: 1.2': '1.2\n',
  'acceptance 7: v1.2.3': 'v1.2.3\n',
  'a prerelease 1.2.3-rc.1': '1.2.3-rc.1\n',
  'a build suffix 1.2.3+x': '1.2.3+x\n',
  'white space inside': '1. 2.3\n',
  'a leading space': ' 1.2.3\n',
  'a trailing space': '1.2.3 \n',
  'two lines': '1.2.3\n1.2.4\n',
  'two line ends': '1.2.3\n\n',
  'an empty output': '',
  'a line end alone': '\n',
  'digits that are not ASCII': '١.٢.٣\n',
  'full-width digits': '１.２.３\n',
  'four groups': '1.2.3.4\n',
  'an empty group': '1..3\n',
  'a letter after the digits': '1.2.3a\n',
  'a carriage return alone at the end': '1.2.3\r',
  'a line feed before the value': '\n1.2.3',
  'output of 200000 characters with a letter at its end': `1.2.${'3'.repeat(199_995)}x\n`,
};
for (const [form, stdout] of Object.entries(REFUSED)) {
  test(`R1 value: a dist-tag value with ${form}, with a complete install in the cache, ends with refused, takes no fallback and writes no record [R1]`, async () => {
    const f = fixture({ view: { stdout } });
    seedComplete(f.cacheRoot, '1.0.2');
    const err = await failure(selectVersion(f.deps(), PKG));
    assert.deepEqual([err.failureClass, existsSync(path.join(f.stateRoot, 'web'))], ['refused', false]);
  });
}

test('R1 value: a refused value is not quoted in the detail', async () => {
  const f = fixture({ view: { stdout: `1.2.3-${CANARY}\n` } });
  assert.equal((await failure(selectVersion(f.deps(), PKG))).message.includes(CANARY), false);
});

test('R1 value: a refused value leaves a stale freshness record unchanged and is refused again on the next call', async () => {
  const f = fixture({ view: { stdout: 'v9.9.9\n' } });
  const text = writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
  f.set(T0 + 61 * MIN);
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'refused');
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'refused');
  assert.deepEqual([readFileSync(f.freshnessFile, 'utf8'), f.views().length, existsSync(f.pinFile())], [text, 2, false]);
});

// --- R2: the 60 minutes ---

test('acceptance 2: a second session inside 60 minutes of the check starts no registry check and gets the recorded version [R2]', async () => {
  const f = fixture();
  await selectVersion(f.deps('s1'), PKG);
  f.set(T0 + 30 * MIN);
  assert.deepEqual(await selectVersion(f.deps('s2'), PKG), sel('1.2.3', 'fresh', T0_ISO));
  assert.equal(f.calls.length, 2);
  assert.deepEqual(read(f.pinFile('s2')), { session: 's2', pins: { [PKG]: { version: '1.2.3', selectedAs: 'fresh', at: T0_ISO } } });
});

test('acceptance 3: a session without a pin 61 minutes after the check starts one check [R2]', async () => {
  const f = fixture();
  await selectVersion(f.deps('s1'), PKG);
  f.set(T0 + 61 * MIN);
  await selectVersion(f.deps('s2'), PKG);
  assert.equal(f.views().length, 2);
});

const BOUNDS: Array<[string, number, number]> = [
  ['59 min 59.999 s is fresh and starts no check', 60 * MIN - 1, 0],
  ['exactly 60 min is not fresh and starts one check', 60 * MIN, 1],
  ['60 min 1 ms is not fresh and starts one check', 60 * MIN + 1, 1],
];
for (const [form, age, checks] of BOUNDS) {
  test(`R2 bound: a freshness record ${form}`, async () => {
    const f = fixture();
    writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
    f.set(T0 + age);
    await selectVersion(f.deps(), PKG);
    assert.equal(f.views().length, checks);
  });
}

// R2: a record whose checkedAt is later than the clock is younger than 60 minutes, so it answers until the clock passes
// checkedAt plus 60 minutes, like every other record.
for (const [form, ahead, iso] of [['30 minutes', 30 * MIN, '2026-11-29T10:30:00.000Z'], ['one day', 24 * 60 * MIN, '2026-11-30T10:00:00.000Z']] as const) {
  test(`R2 bound: a check time ${form} ahead of the clock is fresh: its version is selected and pinned with no npm call`, async () => {
    const f = fixture();
    writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: iso } });
    assert.equal(Date.parse(iso) - T0, ahead);
    assert.deepEqual([await selectVersion(f.deps(), PKG), f.calls.length], [sel('1.0.0', 'fresh', iso), 0]);
    assert.deepEqual(read(f.pinFile()), { session: 's1', pins: { [PKG]: { version: '1.0.0', selectedAs: 'fresh', at: iso } } });
  });
}

test('R2 bound: a check time one day ahead of the clock stops being fresh once the clock is 60 minutes past it, and one check starts', async () => {
  const f = fixture();
  writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: '2026-11-30T10:00:00.000Z' } });
  f.set(Date.parse('2026-11-30T11:00:00.000Z'));
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.2.3');
  assert.equal(f.views().length, 1);
});

test('R2: a fresh record of one package does not answer for the other', async () => {
  const f = fixture();
  writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
  assert.deepEqual(await selectVersion(f.deps(), OTHER), sel('1.2.3', 'fresh', T0_ISO, OTHER));
  assert.deepEqual(read(f.freshnessFile), { [PKG]: { version: '1.0.0', checkedAt: T0_ISO }, [OTHER]: { version: '1.2.3', checkedAt: T0_ISO } });
});

// --- R3: a failed check leaves the record ---

test('acceptance 5: a check that fails with npm exit 1 leaves the bytes of freshness.json unchanged [R3]', async () => {
  const f = fixture({ view: { exitCode: 1, stderr: 'npm ERR! network' } });
  const text = writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
  f.set(T0 + 61 * MIN);
  await failure(selectVersion(f.deps(), PKG));
  assert.equal(readFileSync(f.freshnessFile, 'utf8'), text);
});

test('acceptance 14: a failed check whose stderr and stdout hold a made-up credential ends with a detail and records that do not hold it [R3]', async () => {
  const f = fixture({ view: { exitCode: 1, stdout: CANARY, stderr: `npm ERR! 401 https://user:${CANARY}@registry.example.test/` } });
  seedComplete(f.cacheRoot, '1.0.2');
  const err = await failure(selectVersion(f.deps(), OTHER));
  assert.equal([err.message, String(err), ...tree(f.stateRoot)].some((s) => s.includes(CANARY)), false);
});

test('acceptance 14: a fallback after a failed check whose stderr holds a made-up credential writes no record that holds it [R3]', async () => {
  const f = fixture({ view: { exitCode: 1, stderr: `user:${CANARY}` } });
  seedComplete(f.cacheRoot, '1.0.2');
  await selectVersion(f.deps(), PKG);
  assert.equal(tree(f.stateRoot).some((s) => s.includes(CANARY)), false);
});

// --- R4: the pin ---

test('acceptance 4: a session with a pin gets its pinned version after the freshness record moved to a newer version, with no check [R4]', async () => {
  const f = fixture();
  await selectVersion(f.deps('s1'), PKG);
  writeRecord(f.freshnessFile, { [PKG]: { version: '2.0.0', checkedAt: '2026-11-29T10:30:00.000Z' } });
  f.set(T0 + 31 * MIN);
  const before = f.calls.length;
  assert.deepEqual(await selectVersion(f.deps('s1'), PKG), sel('1.2.3', 'fresh', T0_ISO));
  assert.equal(f.calls.length, before);
});

test('R4: a pin holds for the session past 60 minutes with no check', async () => {
  const f = fixture();
  await selectVersion(f.deps('s1'), PKG);
  f.set(T0 + 600 * MIN);
  await selectVersion(f.deps('s1'), PKG);
  assert.equal(f.calls.length, 2);
});

test('R4: a pin whose version has no complete install is still the pin, with no npm call', async () => {
  const f = fixture();
  writeRecord(f.pinFile(), { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: T0_ISO } } });
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.2', 'fresh', T0_ISO));
  assert.equal(f.calls.length, 0);
});

test('R4: a pin for one package does not answer for the other', async () => {
  const f = fixture();
  writeRecord(f.pinFile(), { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: T0_ISO } } });
  assert.deepEqual(await selectVersion(f.deps(), OTHER), sel('1.2.3', 'fresh', T0_ISO, OTHER));
  assert.deepEqual(read(f.pinFile()), { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: T0_ISO }, [OTHER]: { version: '1.2.3', selectedAs: 'fresh', at: T0_ISO } } });
});

test('R4: two session ids that differ only in characters unsafe in a file name get two pin files and each keeps its own version', async () => {
  const f = fixture();
  writeRecord(f.pinFile('a:b'), { session: 'a:b', pins: { [PKG]: { version: '1.0.1', selectedAs: 'fresh', at: T0_ISO } } });
  writeRecord(f.pinFile('a?b'), { session: 'a?b', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: T0_ISO } } });
  assert.deepEqual([(await selectVersion(f.deps('a:b'), PKG)).version, (await selectVersion(f.deps('a?b'), PKG)).version], ['1.0.1', '1.0.2']);
});

test('R4: a session id with a path separator names a pin file inside the pins directory', async () => {
  const f = fixture();
  await selectVersion(f.deps('../../x'), PKG);
  assert.deepEqual(readdirSync(path.join(f.stateRoot, 'web', 'pins')), [`${shortKey('../../x')}.json`]);
});

test('R4: a corrupt pin file of another session is never read or changed', async () => {
  const f = fixture();
  const text = writeRecord(f.pinFile('s2'), '{not json');
  assert.equal((await selectVersion(f.deps('s1'), PKG)).version, '1.2.3');
  assert.equal(readFileSync(f.pinFile('s2'), 'utf8'), text);
});

test('R4: a pin file at the key of this session that holds another session ends with internal and is not changed', async () => {
  const f = fixture();
  // shortKey folds letter case, so session S1 has the file of session s1.
  const text = writeRecord(f.pinFile('s1'), { session: 's1', pins: {} });
  const err = await failure(selectVersion(f.deps('S1'), PKG));
  assert.deepEqual([err.failureClass, readFileSync(f.pinFile('s1'), 'utf8')], ['internal', text]);
});

test('R4: a pin of another session for the package at the key of this session is not used: internal, unchanged and no npm call', async () => {
  const f = fixture();
  const text = writeRecord(f.pinFile('s1'), { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: T0_ISO } } });
  const err = await failure(selectVersion(f.deps('S1'), PKG));
  assert.deepEqual([err.failureClass, readFileSync(f.pinFile('s1'), 'utf8'), f.calls.length], ['internal', text, 0]);
});

test('R4: a pin file of another session written at the key of this session during the check ends with internal and is not changed', async () => {
  const f = fixture();
  let text = '';
  f.hooks.onView = () => void (text = writeRecord(f.pinFile('s1'), { session: 's1', pins: {} }));
  const err = await failure(selectVersion(f.deps('S1'), PKG));
  // Observed: the other session's file was written inside the check (the hook ran), before the pin write.
  assert.notEqual(text, '');
  assert.deepEqual([err.failureClass, readFileSync(f.pinFile('s1'), 'utf8'), f.views().length], ['internal', text, 1]);
});

test('R4: a pin this session wrote for the package during the check stands, and the call returns it', async () => {
  const f = fixture();
  let wrote = false;
  f.hooks.onView = () => {
    writeRecord(f.pinFile(), { session: 's1', pins: { [PKG]: { version: '1.0.9', selectedAs: 'fresh', at: T0_ISO } } });
    wrote = true;
  };
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.9', 'fresh', T0_ISO));
  // Observed: the pin was written inside the check, and the check ran once.
  assert.deepEqual([wrote, f.views().length], [true, 1]);
  assert.equal((read(f.pinFile()) as { pins: Record<string, { version: string }> }).pins[PKG]!.version, '1.0.9');
});

const BAD_PINS: Record<string, unknown> = {
  'a fresh pin with no check time': { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: null } } },
  'a key outside its schema': { session: 's1', pins: {}, extra: 1 },
};
for (const [form, record] of Object.entries(BAD_PINS)) {
  test(`R4: a pin file with ${form} ends with internal and is not overwritten`, async () => {
    const f = fixture();
    const text = writeRecord(f.pinFile(), record);
    assert.deepEqual([(await failure(selectVersion(f.deps(), PKG))).failureClass, readFileSync(f.pinFile(), 'utf8')], ['internal', text]);
  });
}

test('R4: with no session variable the default session of the state directory holds the pin across calls', async () => {
  const f = fixture();
  await selectVersion(f.deps(null), PKG);
  f.set(T0 + 61 * MIN);
  await selectVersion(f.deps(null), PKG);
  assert.equal(f.views().length, 1);
});

test('R4: CLAUDE_CODE_SESSION_ID names the session when AIDLC_SESSION is not set', async () => {
  const f = fixture();
  const deps = f.deps(null);
  deps.env = { ...deps.env, CLAUDE_CODE_SESSION_ID: 'claude-1' };
  await selectVersion(deps, PKG);
  assert.equal(existsSync(f.pinFile('claude-1')), true);
});

// --- R7: the fallback ---

test('acceptance 8: with the registry unreachable and one complete install, the selection is that version, cached, with no freshness record and a cached pin [R7]', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.0.2');
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.2', 'cached', null));
  assert.deepEqual([existsSync(f.freshnessFile), read(f.pinFile())], [false, { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'cached', at: null } } }]);
});

test('R7: a later call of the same session keeps its cached pin, says cached and starts no npm call', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.0.2');
  await selectVersion(f.deps(), PKG);
  const before = f.calls.length;
  f.set(T0 + 120 * MIN);
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.2', 'cached', null));
  assert.equal(f.calls.length, before);
});

test('R7: a fallback reports the time of the last successful check from a stale freshness record and leaves its bytes', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  const text = writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
  seedComplete(f.cacheRoot, '1.0.2');
  f.set(T0 + 61 * MIN);
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.2', 'cached', T0_ISO));
  assert.equal(readFileSync(f.freshnessFile, 'utf8'), text);
});

test('acceptance 9: with the registry unreachable and an empty cache the call ends with registry-unreachable [R7]', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, existsSync(path.join(f.stateRoot, 'web'))], ['registry-unreachable', false]);
});

test('acceptance 10: with npm not startable (a spawn-failure receipt) and an empty cache the call ends with npm-missing [R7]', async () => {
  const f = fixture({ view: { exitCode: null, stderr: '\n[spawn error] spawn npm ENOENT' }, config: { exitCode: null, stderr: '\n[spawn error] spawn npm ENOENT' } });
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'npm-missing');
});

test('acceptance 10: with npm resolving the registry but not startable for the dist-tag call (a spawn-failure receipt) and an empty cache the call ends with npm-missing [R7]', async () => {
  const f = fixture({ view: { exitCode: null, stderr: '\n[spawn error] spawn npm ENOENT' } });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.views().length, existsSync(path.join(f.stateRoot, 'web'))], ['npm-missing', 1, false]);
});

test('R7: a runner rejection with ENOENT ends with npm-missing', async () => {
  const f = fixture({ reject: Object.assign(new Error('spawn npm ENOENT'), { code: 'ENOENT' }) });
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'npm-missing');
});

test('R7: a check that could not be started, with a complete install, falls back to it as cached', async () => {
  const f = fixture({ view: { exitCode: null, stderr: '[spawn error] spawn npm ENOENT' } });
  seedComplete(f.cacheRoot, '1.0.2');
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.2', 'cached', null));
});

test('R7: a check past its bound with an empty cache ends with timeout', async () => {
  const f = fixture({ view: { exitCode: null, timedOut: true } });
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'timeout');
});

test('R7: a check past its bound with a complete install falls back to it as cached, and the check had the bound of 30000 ms', async () => {
  const f = fixture({ view: { exitCode: null, timedOut: true } });
  seedComplete(f.cacheRoot, '1.0.2');
  assert.deepEqual([(await selectVersion(f.deps(), PKG)).selectedAs, f.views()[0]!.timeoutMs], ['cached', 30_000]);
});

test('acceptance 11: with the registry unreachable and complete installs of 1.9.0 and 1.10.0 the fallback selects 1.10.0 [R7]', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.9.0');
  seedComplete(f.cacheRoot, '1.10.0');
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.10.0');
});

test('R7: the fallback compares each of the three numbers: 2.0.0 over 1.99.99 and 1.2.10 over 1.2.9', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  for (const v of ['1.99.99', '2.0.0', '1.2.9', '1.2.10']) seedComplete(f.cacheRoot, v);
  assert.equal((await selectVersion(f.deps(), PKG)).version, '2.0.0');
});

test('R7: the fallback compares the third number: 1.2.10 over 1.2.9', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.2.9');
  seedComplete(f.cacheRoot, '1.2.10');
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.2.10');
});

test('R7: the fallback skips a complete install named with four groups, though its numbers are higher', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  for (const v of ['1.0.2', '2.0.0.1']) seedComplete(f.cacheRoot, v);
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.0.2');
});

test('R7 F9: the fallback takes a complete install with a leading zero by the value of its numbers', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  for (const v of ['1.0.2', '02.0.0', '1.9.9']) seedComplete(f.cacheRoot, v);
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('02.0.0', 'cached', null));
  assert.deepEqual(read(f.pinFile()), { session: 's1', pins: { [PKG]: { version: '02.0.0', selectedAs: 'cached', at: null } } });
});

test('R7 F9: the fallback drops leading zeros before it compares: 10.0.0 over 009.0.0', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  for (const v of ['009.0.0', '10.0.0']) seedComplete(f.cacheRoot, v);
  assert.equal((await selectVersion(f.deps(), PKG)).version, '10.0.0');
});

test('R7: a cache whose only complete install is not of the form digits.digits.digits gives no fallback', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, 'latest');
  assert.deepEqual([(await failure(selectVersion(f.deps(), PKG))).failureClass, existsSync(path.join(f.stateRoot, 'web'))], ['registry-unreachable', false]);
});

test('F9 F11: completeInstalls gives the same order whatever order the file system lists the names in', () => {
  const f = fixture();
  for (const v of ['1.2.3', '01.2.3', '1.02.3', 'latest', '1.10.0']) seedComplete(f.cacheRoot, v);
  const dir = path.join(f.cacheRoot, NPMJS, PKG);
  const mod = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const real = mod.readdirSync!;
  mod.readdirSync = (...args: unknown[]) => {
    const names = real(...args);
    return args[0] === dir && Array.isArray(names) ? [...names].reverse() : names;
  };
  syncBuiltinESMExports();
  let listed: string[];
  try {
    listed = completeInstalls(f.deps(), NPMJS_URL, PKG);
  } finally {
    mod.readdirSync = real;
    syncBuiltinESMExports();
  }
  assert.deepEqual(listed, ['1.10.0', '01.2.3', '1.02.3', '1.2.3', 'latest']);
});

test('R7 F9: two complete installs of equal value (01.2.3 and 1.2.3) are ordered by the plain string order of the whole version, so the fallback takes 01.2.3', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  for (const v of ['1.2.3', '01.2.3', '1.02.3']) seedComplete(f.cacheRoot, v);
  assert.deepEqual([completeInstalls(f.deps(), NPMJS_URL, PKG), (await selectVersion(f.deps(), PKG)).version], [['01.2.3', '1.02.3', '1.2.3'], '01.2.3']);
});

test('R7: the fallback skips an install directory not of the form of three numbers', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.0.2');
  seedComplete(f.cacheRoot, 'latest');
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.0.2');
});

test('R7: the fallback takes only installs of its own package', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.0.2', NPMJS, OTHER);
  assert.deepEqual([(await failure(selectVersion(f.deps(), PKG))).failureClass, existsSync(path.join(f.stateRoot, 'web'))], ['registry-unreachable', false]);
});

test('R7: the fallback takes only installs from the registry npm names at the cache root', async () => {
  const f = fixture({ view: { exitCode: 1 }, registry: 'https://npm.example.test/' });
  seedComplete(f.cacheRoot, '1.0.2');
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'registry-unreachable');
});

// --- the registry resolution ---

test('registry: npm config get registry exiting 1 ends with registry-unreachable and takes no fallback, also with a complete install', async () => {
  const f = fixture({ config: { exitCode: 1, stdout: NPMJS_URL } });
  seedComplete(f.cacheRoot, '1.0.2');
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.views().length, existsSync(path.join(f.stateRoot, 'web'))], ['registry-unreachable', 0, false]);
});

test('registry: a registry value with a user name and password ends with refused, takes no fallback and is not quoted', async () => {
  const f = fixture({ registry: `https://user:${CANARY}@${NPMJS}/` });
  seedComplete(f.cacheRoot, '1.0.2');
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.views().length, [err.message, ...tree(f.stateRoot)].some((s) => s.includes(CANARY))], ['refused', 0, false]);
});

test('registry: a registry value that is not a URL ends with refused and takes no fallback', async () => {
  const f = fixture({ registry: 'undefined' });
  seedComplete(f.cacheRoot, '1.0.2');
  assert.deepEqual([(await failure(selectVersion(f.deps(), PKG))).failureClass, f.views().length, existsSync(path.join(f.stateRoot, 'web'))], ['refused', 0, false]);
});

// --- records: parse, read and write failures ---

test('acceptance 12: a pin file that does not parse ends with internal and is not overwritten [R4]', async () => {
  const f = fixture();
  const text = writeRecord(f.pinFile(), '{not json');
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, readFileSync(f.pinFile(), 'utf8'), f.calls.length], ['internal', text, 0]);
});

test('acceptance 12: a pin file that is JSON outside its schema ends with internal and is not overwritten [R4]', async () => {
  const f = fixture();
  const text = writeRecord(f.pinFile(), { session: 's1', pins: { [PKG]: { version: 'latest', selectedAs: 'fresh', at: T0_ISO } } });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, readFileSync(f.pinFile(), 'utf8'), f.calls.length], ['internal', text, 0]);
});

test('records: a malformed record is not quoted in the detail', async () => {
  const f = fixture();
  writeRecord(f.pinFile(), `{"${CANARY}`);
  assert.equal((await failure(selectVersion(f.deps(), PKG))).message.includes(CANARY), false);
});

test('records: a freshness record that does not parse ends with internal, is not overwritten and starts no check', async () => {
  const f = fixture();
  const text = writeRecord(f.freshnessFile, '[1,');
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, readFileSync(f.freshnessFile, 'utf8'), f.calls.length], ['internal', text, 0]);
});

const BAD_TIMES: Record<string, string> = {
  'not a time': 'yesterday',
  'a month 13': '2026-13-29T10:00:00.000Z',
  'a time with no milliseconds': '2026-11-29T10:00:00Z',
  'a 30 February (a day the calendar moves on)': '2026-02-30T10:00:00.000Z',
  'the hour 24': '2026-11-29T24:00:00.000Z',
  'a six-digit year': '+010000-01-01T00:00:00.000Z',
};
for (const [form, checkedAt] of Object.entries(BAD_TIMES)) {
  test(`records: a freshness record whose checkedAt is ${form} is corrupt: internal and not overwritten`, async () => {
    const f = fixture();
    const text = writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt } });
    assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'internal');
    assert.deepEqual([readFileSync(f.freshnessFile, 'utf8'), f.calls.length, existsSync(f.pinFile())], [text, 0, false]);
  });
}

test('records: a freshness record whose version is not of the form digits.digits.digits is corrupt: internal, not overwritten and no check', async () => {
  const f = fixture();
  const text = writeRecord(f.freshnessFile, { [PKG]: { version: 'v1.2.3', checkedAt: T0_ISO } });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, readFileSync(f.freshnessFile, 'utf8'), f.views().length], ['internal', text, 0]);
});

test('records: a freshness record that cannot be read (a directory) ends with internal', async () => {
  const f = fixture();
  mkdirSync(f.freshnessFile, { recursive: true });
  assert.equal((await failure(selectVersion(f.deps(), PKG))).failureClass, 'internal');
});

// A file where a record directory is expected, or a directory where a record file is expected, ends the call as `internal`
// before any npm call and before any record is written, on every platform: no assertion depends on the error code.

test('records: a pins path that is a file ends with internal before any npm call, and no record is written', async () => {
  const f = fixture();
  const pins = path.join(f.stateRoot, 'web', 'pins');
  writeRecord(pins, 'x');
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.calls.length, existsSync(f.freshnessFile), readFileSync(pins, 'utf8')], ['internal', 0, false, 'x']);
});

test('records: a web path that is a file (the parent of the freshness record and of the pins) ends with internal before any npm call, and nothing is written', async () => {
  const f = fixture();
  const web = path.join(f.stateRoot, 'web');
  writeRecord(web, 'x');
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.calls.length, readFileSync(web, 'utf8')], ['internal', 0, 'x']);
});

test('records: a pin path that is a directory ends with internal before any npm call, and nothing is written', async () => {
  const f = fixture();
  mkdirSync(f.pinFile(), { recursive: true });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.calls.length, existsSync(f.freshnessFile), readdirSync(f.pinFile())], ['internal', 0, false, []]);
});

test('records: a freshness path that is a directory ends with internal before any npm call, and nothing is written', async () => {
  const f = fixture();
  mkdirSync(f.freshnessFile, { recursive: true });
  const err = await failure(selectVersion(f.deps(), PKG));
  assert.deepEqual([err.failureClass, f.calls.length, existsSync(f.pinFile()), readdirSync(f.freshnessFile)], ['internal', 0, false, []]);
});

test('records: a clock that is not a time ends with internal and writes no record', async () => {
  const f = fixture();
  const deps = f.deps();
  deps.now = () => Number.NaN;
  assert.equal((await failure(selectVersion(deps, PKG))).failureClass, 'internal');
  assert.deepEqual([existsSync(f.freshnessFile), existsSync(f.pinFile()), f.calls.length], [false, false, 0]);
});

for (const [form, value] of Object.entries({ 'not a number': Number.NaN, 'a fraction of a millisecond': T0 + 0.5 })) {
  test(`records: a clock reading that is ${form} ends with internal before any npm call`, async () => {
    const f = fixture();
    const deps = f.deps();
    deps.now = () => value;
    assert.deepEqual([(await failure(selectVersion(deps, PKG))).failureClass, f.calls.length], ['internal', 0]);
  });
}

test('records: a record that does not parse is not marked as a file-system failure, a record that cannot be read is', async () => {
  const f = fixture();
  writeRecord(f.pinFile(), '{not json');
  const g = fixture();
  mkdirSync(g.freshnessFile, { recursive: true });
  assert.deepEqual([(await failure(selectVersion(f.deps(), PKG))).fileSystem, (await failure(selectVersion(g.deps(), PKG))).fileSystem], [false, true]);
});

// --- concurrency ---

test('concurrency: two sessions that select at the same time each keep their own pin and leave a freshness record that parses', async () => {
  const f = fixture();
  let overlapped = false;
  // The answer waits until the other session is seen waiting on the selection lock, so the two calls overlap.
  f.hooks.view = async () => {
    overlapped = await waitFor(() => f.waiters() >= 1);
    return { stdout: '1.2.3\n' };
  };
  const [a, b] = await Promise.all([selectVersion(f.deps('s1'), PKG), selectVersion(f.deps('s2'), PKG)]);
  assert.deepEqual([a.version, b.version, (read(f.pinFile('s1')) as { session: string }).session, (read(f.pinFile('s2')) as { session: string }).session], ['1.2.3', '1.2.3', 's1', 's2']);
  assert.deepEqual(read(f.freshnessFile), { [PKG]: { version: '1.2.3', checkedAt: T0_ISO } });
  assert.deepEqual([overlapped, f.views().length], [true, 1]);
});

/** What `contended` saw: refused acquisitions of the store lock, the records at the last refusal, and the clock at each event. */
interface Contention { refusals: number; atLastRefusal: [boolean, boolean]; firstRefusalAt: number; writtenAt: number }

/**
 * Holds the store lock of `file` as another writer would. A refusal is an exclusive create of the lock path while the lock
 * exists; once `release` refusals were seen, the other writer removes its lock, right after that refused create. The clock at
 * the first refusal and at the rename that writes `file` is kept. No count of clock reads is assumed.
 */
async function contended(f: ReturnType<typeof fixture>, file: string, release: number, run: (deps: WebDeps) => Promise<unknown>): Promise<Contention> {
  const lock = `${file}.lock`;
  writeRecord(lock, 'pid=424261 at=2026-11-29T00:00:00.000Z nonce=writer');
  const seen: Contention = { refusals: 0, atLastRefusal: [false, false], firstRefusalAt: Number.NaN, writtenAt: Number.NaN };
  const deps = f.deps();
  await watchFs(
    {
      open: (args, real) => {
        if (args[0] !== lock || args[1] !== 'wx' || !existsSync(lock)) return real();
        seen.refusals += 1;
        if (seen.refusals === 1) seen.firstRefusalAt = f.time();
        seen.atLastRefusal = [existsSync(f.freshnessFile), existsSync(f.pinFile())];
        try {
          return real();
        } finally {
          if (seen.refusals >= release) unlinkSync(lock);
        }
      },
      rename: (args, real) => {
        if (args[1] === file) seen.writtenAt = f.time();
        return real();
      },
    },
    () => run(deps),
  );
  return seen;
}

test('concurrency: a record-update lock held by another writer for the whole wait ends with timeout at the injected bound, not a registry failure', async () => {
  const f = fixture({ tick: 1000 });
  let err: WebError | undefined;
  const seen = await contended(f, f.freshnessFile, Number.POSITIVE_INFINITY, async (deps) => void (err = await failure(selectVersion(deps, PKG))));
  assert.ok(seen.refusals >= 2, `${seen.refusals} refused acquisitions`);
  assert.ok(f.time() - seen.firstRefusalAt >= 4000, `the clock moved ${f.time() - seen.firstRefusalAt} ms after the first refusal`);
  assert.deepEqual([err?.failureClass, existsSync(f.freshnessFile), existsSync(f.pinFile())], ['timeout', false, false]);
});

test('F12: a store lock on the freshness record freed after two refused acquisitions, inside recordWaitMs, lets the selection write both records', async () => {
  const f = fixture({ tick: 1000 });
  let version = '';
  const seen = await contended(f, f.freshnessFile, 2, async (deps) => void (version = (await selectVersion(deps, PKG)).version));
  assert.ok(seen.refusals >= 2, `${seen.refusals} refused acquisitions`);
  assert.deepEqual(seen.atLastRefusal, [false, false], 'neither record existed at the last refusal');
  assert.deepEqual([version, existsSync(f.freshnessFile), existsSync(f.pinFile())], ['1.2.3', true, true]);
  assert.ok(seen.writtenAt - seen.firstRefusalAt < 5000, `written ${seen.writtenAt - seen.firstRefusalAt} ms after the first refusal`);
});

test('F12: a store lock on the pin record freed after two refused acquisitions, inside recordWaitMs, lets the selection write the pin', async () => {
  const f = fixture({ tick: 1000 });
  let version = '';
  const seen = await contended(f, f.pinFile(), 2, async (deps) => void (version = (await selectVersion(deps, PKG)).version));
  assert.ok(seen.refusals >= 2, `${seen.refusals} refused acquisitions`);
  // The freshness record is written before the pin, so only the pin is missing while its lock is held.
  assert.deepEqual(seen.atLastRefusal, [true, false], 'the pin did not exist at the last refusal');
  assert.deepEqual([version, existsSync(f.freshnessFile), existsSync(f.pinFile())], ['1.2.3', true, true]);
  assert.ok(seen.writtenAt - seen.firstRefusalAt < 5000, `written ${seen.writtenAt - seen.firstRefusalAt} ms after the first refusal`);
});

// Repair of the R3 block, decision 1 (findings F1 to F8).

test('F1 F5: two sessions started together, the first answer delayed and the answers different, run exactly one npm view and both get the recorded version [R1] [R2]', async () => {
  const f = fixture();
  let n = 0;
  let overlapped = false;
  // The first answer is held until the other session is seen waiting on the selection lock: the calls overlap by observation.
  f.hooks.view = async () => {
    const mine = ++n;
    if (mine === 1) overlapped = await waitFor(() => f.waiters() >= 1);
    return { stdout: mine === 1 ? '1.2.3\n' : '1.2.4\n' };
  };
  const [a, b] = await Promise.all([selectVersion(f.deps('s1'), PKG), selectVersion(f.deps('s2'), PKG)]);
  assert.equal(overlapped, true, 'the second session waited on the lock while the first answer was pending');
  assert.deepEqual([f.views().length, a.version, b.version, read(f.freshnessFile)], [1, '1.2.3', '1.2.3', { [PKG]: { version: '1.2.3', checkedAt: T0_ISO } }]);
});

test('F1 F5: three sessions started together run exactly one npm view and all get its version [R1] [R2]', async () => {
  const f = fixture();
  let n = 0;
  let overlapped = false;
  f.hooks.view = async () => {
    const mine = ++n;
    if (mine === 1) overlapped = await waitFor(() => f.waiters() >= 2);
    return { stdout: `1.2.${2 + mine}\n` };
  };
  const all = await Promise.all(['s1', 's2', 's3'].map((s) => selectVersion(f.deps(s), PKG)));
  assert.equal(overlapped, true, 'the two other sessions waited on the lock while the first answer was pending');
  assert.deepEqual([f.views().length, ...all.map((s) => s.version)], [1, '1.2.3', '1.2.3', '1.2.3']);
});

test('F1 F5: two calls of one session started together, whose check fails, run exactly one npm view and both get the cached pin [R4] [R7]', async () => {
  const f = fixture();
  seedComplete(f.cacheRoot, '1.0.2');
  let overlapped = false;
  f.hooks.view = async () => {
    overlapped = await waitFor(() => f.waiters() >= 1);
    return { exitCode: 1 };
  };
  const [a, b] = await Promise.all([selectVersion(f.deps('s1'), PKG), selectVersion(f.deps('s1'), PKG)]);
  assert.equal(overlapped, true, 'the second call waited on the lock while the failing check was pending');
  assert.deepEqual([f.views().length, a, b], [1, sel('1.0.2', 'cached', null), sel('1.0.2', 'cached', null)]);
});

test('F1 F5: a selection of the other package is not blocked by the lock of a selection in progress (one lock per package)', async () => {
  const f = fixture();
  let open = (): void => undefined;
  const held = new Promise<void>((resolve) => (open = resolve));
  f.hooks.view = async (pkg) => {
    if (pkg === PKG) await held;
    return { stdout: '1.2.3\n' };
  };
  let firstSettled = false;
  const first = selectVersion(f.deps('s1'), PKG).finally(() => void (firstSettled = true));
  assert.equal(await waitFor(() => f.views().length === 1), true, 'the first selection is inside its check');
  const other = await selectVersion(f.deps('s2'), OTHER);
  // Observed: the other package was selected while the first selection still held its lock with its answer pending.
  assert.deepEqual([firstSettled, f.views().map((c) => c.args[1])], [false, [PKG, OTHER]]);
  open();
  assert.deepEqual([other.version, (await first).version], ['1.2.3', '1.2.3']);
});

test('F1 F5: a selection lock held by a live process for the whole wait ends with timeout at the injected bound, with no npm view and no record', async () => {
  const f = fixture({ tick: 1000, alive: { 424300: T0 } });
  const text = writeRecord(f.lockFile(), { pid: 424300, pidStart: T0, nonce: 'held' });
  const err = await failure(selectVersion(f.deps(), PKG));
  // Observed: the holder was probed and found alive, and the injected clock passed the bound of 5000 ms.
  assert.ok(f.probed(424300) >= 1 && f.time() - T0 >= 5000, `${f.probed(424300)} probes, ${f.time() - T0} ms`);
  assert.deepEqual([err.failureClass, f.calls.length, existsSync(f.freshnessFile), existsSync(f.pinFile()), readFileSync(f.lockFile(), 'utf8')], ['timeout', 0, false, false, text]);
});

test('F1 F5: a selection lock whose holder process has ended is replaced, one check runs and the lock is released', async () => {
  const f = fixture();
  writeRecord(f.lockFile(), { pid: 424301, pidStart: T0, nonce: 'ended' });
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.2.3');
  // Observed: the holder was probed (and reported ended) before the check ran.
  assert.deepEqual([f.probed(424301), f.views().length, existsSync(f.lockFile())], [1, 1, false]);
});

test('F1 F5: a clock reading that is not a number while a live process holds the selection lock ends with internal at once, not a wait', async () => {
  const f = fixture({ alive: { 424304: T0 } });
  const text = writeRecord(f.lockFile(), { pid: 424304, pidStart: T0, nonce: 'held' });
  const deps = f.deps();
  let reads = 0;
  deps.now = () => {
    if (++reads > 200) throw new Error('the clock was read more than 200 times');
    return Number.NaN;
  };
  const err = await failure(selectVersion(deps, PKG));
  // Observed: one clock read and no look at the holder, so no wait began.
  assert.deepEqual([err.failureClass, err.message, f.calls.length, reads, f.probed(424304), readFileSync(f.lockFile(), 'utf8')], ['internal', 'the clock gave no time', 0, 1, 0, text]);
});

test('F1 F5: a session with a pin takes no selection lock: it is answered while a live process holds the lock', async () => {
  const f = fixture({ alive: { 424303: T0 } });
  const text = writeRecord(f.lockFile(), { pid: 424303, pidStart: T0, nonce: 'held' });
  writeRecord(f.pinFile(), { session: 's1', pins: { [PKG]: { version: '1.0.2', selectedAs: 'fresh', at: T0_ISO } } });
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.0.2');
  // Observed: the live holder's lock stood the whole call, and the call never looked at it or read the clock.
  assert.deepEqual([readFileSync(f.lockFile(), 'utf8'), f.probed(424303), f.reads(), f.calls.length], [text, 0, 0, 0]);
});

/** What `overshoot` saw: refused acquisitions, and the clock at the first refusal, at the test before the sleep and after it. */
interface Overshoot { refusals: number; refusedAt: number; testedAt: number; afterSleep: number }

/**
 * Holds the store lock of `file` as another writer would, and releases it during the wait that follows the first refused
 * acquisition: the clock read right after that refusal (the test before the sleep) is still inside the bound, and the sleep
 * then crosses it. The refusal is seen as an exclusive create of the lock path while the lock exists, so no count of clock
 * reads is assumed.
 */
async function overshoot(f: ReturnType<typeof fixture>, file: string, run: (deps: WebDeps) => Promise<unknown>): Promise<Overshoot> {
  const lock = `${file}.lock`;
  writeRecord(lock, 'pid=424302 at=2026-11-29T00:00:00.000Z nonce=writer');
  const seen: Overshoot = { refusals: 0, refusedAt: Number.NaN, testedAt: Number.NaN, afterSleep: Number.NaN };
  const deps = f.deps();
  const now = deps.now;
  deps.now = () => {
    const t = now();
    // Once only: after the release the lock path may hold the selection's own lock, which is never touched.
    if (seen.refusals === 0 || !Number.isNaN(seen.testedAt)) return t;
    f.advance(6000);
    unlinkSync(lock);
    [seen.testedAt, seen.afterSleep] = [t + 4999, f.time()];
    return t + 4999;
  };
  await watchFs(
    {
      open: (args, real) => {
        if (args[0] === lock && args[1] === 'wx' && existsSync(lock) && ++seen.refusals === 1) seen.refusedAt = f.time();
        return real();
      },
    },
    () => run(deps),
  );
  return seen;
}

test('F3 F7: a store lock on the freshness record released after a sleep that crosses recordWaitMs ends with timeout and leaves the bytes of both records', async () => {
  const f = fixture();
  const fresh = writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
  const pin = writeRecord(f.pinFile(), { session: 's1', pins: { [OTHER]: { version: '1.0.0', selectedAs: 'fresh', at: T0_ISO } } });
  f.set(T0 + 61 * MIN);
  let err: WebError | undefined;
  const seen = await overshoot(f, f.freshnessFile, async (deps) => void (err = await failure(selectVersion(deps, PKG))));
  // Observed: one refused acquisition; the test before the sleep was 4999 ms after it (inside), the sleep ended 6000 ms after it.
  assert.deepEqual([seen.refusals, seen.testedAt - seen.refusedAt, seen.afterSleep - seen.refusedAt], [1, 4999, 6000]);
  assert.deepEqual([err?.failureClass, readFileSync(f.freshnessFile, 'utf8'), readFileSync(f.pinFile(), 'utf8')], ['timeout', fresh, pin]);
});

test('F3 F7: a store lock on the pin record released after a sleep that crosses recordWaitMs ends with timeout and leaves the bytes of the pin record', async () => {
  const f = fixture();
  const pin = writeRecord(f.pinFile(), { session: 's1', pins: { [OTHER]: { version: '1.0.0', selectedAs: 'fresh', at: T0_ISO } } });
  let err: WebError | undefined;
  const seen = await overshoot(f, f.pinFile(), async (deps) => void (err = await failure(selectVersion(deps, PKG))));
  assert.deepEqual([seen.refusals, seen.testedAt - seen.refusedAt, seen.afterSleep - seen.refusedAt], [1, 4999, 6000]);
  assert.deepEqual([err?.failureClass, readFileSync(f.pinFile(), 'utf8')], ['timeout', pin]);
});

test('F2 F6: the fallback among complete installs with ten-digit and twenty-digit groups selects the numerically newest [R7]', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  for (const v of ['1.2.9999999999', '1.2.10000000000000000001', '1.2.10000000000000000000', '1.2.2026113010']) seedComplete(f.cacheRoot, v);
  assert.equal((await selectVersion(f.deps(), PKG)).version, '1.2.10000000000000000001');
});

test('F2 F6: completeInstalls orders twenty-digit groups that one Number cannot tell apart', () => {
  const f = fixture();
  for (const v of ['1.2.10000000000000000000', '1.2.10000000000000000001', '1.2.3']) seedComplete(f.cacheRoot, v);
  assert.deepEqual(completeInstalls(f.deps(), NPMJS_URL, PKG), ['1.2.10000000000000000001', '1.2.10000000000000000000', '1.2.3']);
});

/** The longest version name of the form 1.2.<digits> this file system holds as a directory, from 300 characters down. */
function longestName(root: string): string {
  for (let length = 300; length > 8; length--) {
    const name = `1.2.${'7'.repeat(length - 4)}`;
    try {
      mkdirSync(path.join(root, name));
      return name;
    } catch {
      /* too long here; try one shorter */
    }
  }
  assert.fail('no long name fits');
}

test('F11: completeInstalls lists every complete install origin/main lists (leading zeros, long groups, names that are not versions), newest value first and the names that are not versions last', () => {
  const f = fixture();
  const long = longestName(tmpDir('aidlc-web-version-name-'));
  const names = ['1.0.0', '01.2.3', '1.02.3', '1.2.12345678901234567890', long, 'latest', '1.2.3.4', 'v1.2.3'];
  for (const v of names) seedComplete(f.cacheRoot, v);
  seedComplete(f.cacheRoot, '9.9.9');
  writeFileSync(path.join(f.cacheRoot, NPMJS, PKG, '9.9.9', 'node_modules', PKG, 'package.json'), JSON.stringify({ name: PKG, version: '9.9.8' }));
  assert.deepEqual(completeInstalls(f.deps(), NPMJS_URL, PKG), [long, '1.2.12345678901234567890', '01.2.3', '1.02.3', '1.0.0', '1.2.3.4', 'latest', 'v1.2.3']);
});

test('F2 F6: a freshness record of a ten-digit version is fresh and selected with no check', async () => {
  const f = fixture();
  writeRecord(f.freshnessFile, { [PKG]: { version: '1.2.2026113010', checkedAt: T0_ISO } });
  assert.deepEqual([(await selectVersion(f.deps(), PKG)).version, f.calls.length], ['1.2.2026113010', 0]);
});

// Repair of the R3 block, decision 2 (finding F10): the check time is the time of the validated answer.

/**
 * The clock moves 15 s during the registry call and 25 s during the check, so the answer arrives 40 s after the call began.
 * Returns the moves seen: each entry is the call and the clock before and after its move, so a test can show the clock moved.
 */
function slowNpm(f: ReturnType<typeof fixture>): Array<[string, number, number]> {
  const moves: Array<[string, number, number]> = [];
  const move = (call: string, ms: number) => () => {
    const before = f.time();
    f.advance(ms);
    moves.push([call, before, f.time()]);
  };
  f.hooks.onConfig = move('config', 15_000);
  f.hooks.onView = move('view', 25_000);
  return moves;
}
const ANSWERED = T0 + 40_000;
const ANSWERED_ISO = '2026-11-29T10:00:40.000Z';
const SLOW_MOVES = [['config', T0, T0 + 15_000], ['view', T0 + 15_000, ANSWERED]];

test('F10: with the clock moving during both npm calls, the freshness record and the pin hold the time of the validated answer', async () => {
  const f = fixture();
  const moves = slowNpm(f);
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.2.3', 'fresh', ANSWERED_ISO));
  assert.deepEqual(moves, SLOW_MOVES, 'the clock moved inside each npm call');
  assert.deepEqual([read(f.freshnessFile), read(f.pinFile())], [{ [PKG]: { version: '1.2.3', checkedAt: ANSWERED_ISO } }, { session: 's1', pins: { [PKG]: { version: '1.2.3', selectedAs: 'fresh', at: ANSWERED_ISO } } }]);
});

test('F10: a session 59 min 59 s after the validated answer makes no check', async () => {
  const f = fixture();
  const moves = slowNpm(f);
  await selectVersion(f.deps('s1'), PKG);
  f.set(ANSWERED + 60 * MIN - 1000);
  await selectVersion(f.deps('s2'), PKG);
  assert.deepEqual([moves, f.calls.length], [SLOW_MOVES, 2]);
});

test('F10: a session 60 min after the validated answer makes one check', async () => {
  const f = fixture();
  const moves = slowNpm(f);
  await selectVersion(f.deps('s1'), PKG);
  assert.deepEqual(moves, SLOW_MOVES, 'the clock moved inside each npm call of the first session');
  f.set(ANSWERED + 60 * MIN);
  await selectVersion(f.deps('s2'), PKG);
  assert.equal(f.views().length, 2);
});

test('F10: a fallback after a slow failed check pins cached with the time of the last successful check, not the time of the failure', async () => {
  const f = fixture({ view: { exitCode: 1 } });
  writeRecord(f.freshnessFile, { [PKG]: { version: '1.0.0', checkedAt: T0_ISO } });
  seedComplete(f.cacheRoot, '1.0.2');
  f.set(T0 + 61 * MIN);
  const moves = slowNpm(f);
  assert.deepEqual(await selectVersion(f.deps(), PKG), sel('1.0.2', 'cached', T0_ISO));
  assert.deepEqual(moves.map(([call, before, after]) => [call, after - before]), [['config', 15_000], ['view', 25_000]], 'the clock moved inside each npm call');
});

const only = (deps: WebDeps, ...versions: string[]): WebDeps => ({ ...deps, releases: { [PKG]: Object.fromEntries(versions.map((v) => [v, ''])), [OTHER]: {} } });

test('T0-WEB-LISTED-RELEASES acceptance 1: a listed latest release is selected, and for another one the newest listed release is, recorded and pinned [R1]', async () => {
  for (const [latest, version] of [['1.9.0', '1.9.0'], ['1.10.0', '1.10.0'], ['1.11.0', '1.10.0'], ['0.0.1', '1.10.0']] as const) for (const list of [['1.9.0', '1.10.0'], ['1.10.0', '1.9.0']]) {
    const f = fixture({ view: { stdout: `${latest}\n` } });
    for (const session of ['s1', 's1', 's2']) assert.deepEqual(await selectVersion(only(f.deps(session), ...list), PKG), { package: PKG, version, selectedAs: 'fresh', checkedAt: T0_ISO }, latest);
    assert.equal(f.views().length, 1);
  }
  for (const [pkg, version] of [[PKG, '1.0.5'], [OTHER, '1.17.0']] as const) assert.equal((await selectVersion({ ...fixture({ view: { stdout: '999.0.0\n' } }).deps(), releases: undefined }, pkg)).version, version, 'the built-in list');
});

test('T0-WEB-LISTED-RELEASES acceptance 2: a pin, a freshness record and a cached install of a release outside the list, and a cached install from another tarball, are not selected [R2]', async () => {
  for (const session of ['s1', 's2']) { // s1 holds the pin; s2 finds only the freshness record
    const f = fixture({ view: { stdout: '1.11.0\n' } });
    await selectVersion(only(f.deps(), '1.11.0'), PKG);
    for (let call = 0; call < 2; call++) assert.deepEqual([(await selectVersion(only(f.deps(session), '1.9.0'), PKG)).version, f.views().length], ['1.9.0', 2], session);
  }
  const f = fixture({ view: { exitCode: 1 } });
  seedComplete(f.cacheRoot, '1.11.0', NPMJS, PKG, {});
  seedComplete(f.cacheRoot, '1.10.0', NPMJS, PKG, { integrity: 'sha512-other' });
  await assert.rejects(selectVersion(only(f.deps(), '1.10.0', '1.9.0'), PKG), (e: unknown) => e instanceof WebError && e.failureClass === 'registry-unreachable');
  seedComplete(f.cacheRoot, '1.9.0');
  assert.deepEqual(await selectVersion(only(f.deps(), '1.10.0', '1.9.0'), PKG), { package: PKG, version: '1.9.0', selectedAs: 'cached', checkedAt: null });
});
