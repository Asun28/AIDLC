// Card T1-INIT-BASE-CI: the base of a created config, the workflows that need a package.json, and the npx form of every workflow.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { initProject, type InitOptions } from '../../src/scaffold/init.ts';
import { tmpDir } from '../infra/helpers.ts';
import { changelogSince010 } from '../infra/changelog.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CI = '.github/workflows/aidlc-ci.yml';
const EVALS = '.github/workflows/agent-evals.yml';
const SCANNERS = '.github/workflows/security-scanners.yml';
const SKIP_CI = `${CI} (no package.json)`;
const SKIP_EVALS = `${EVALS} (no package.json)`;

/** Git reads its repository from `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` and others; a fixture drops every `GIT_` variable, so a caller's cannot reach it. */
const FIXTURE_ENV = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_')));

const dirs: string[] = [];
/** The repository on master that the clones of master are made from; set in `before` and only read (cloned) by the cases. */
let masterSource: string | undefined;
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

function tempDir(): string {
  const dir = tmpDir('aidlc-base-ci-');
  dirs.push(dir);
  return dir;
}

function git(cwd: string, ...args: string[]): void {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, env: FIXTURE_ENV, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr);
}

/** A repository on `branch` with one commit; on master, the shared source once `before` has made it. */
function repository(branch: string): string {
  if (branch === 'master' && masterSource) return masterSource;
  const dir = tempDir();
  git(dir, 'init', '-q', '-b', branch);
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'first');
  return dir;
}

/** A clone of a repository on `branch`, standing on that branch. */
function cloneOnDefault(branch: string): string {
  const clone = path.join(tempDir(), 'clone');
  git(path.dirname(clone), 'clone', '-q', repository(branch), clone);
  return clone;
}

/** A clone moved to a branch `work`, so only the remote read can name `branch`. */
function cloneOf(branch: string): string {
  const clone = cloneOnDefault(branch);
  git(clone, 'switch', '-q', '-c', 'work');
  return clone;
}

/** A linked worktree of `main`, on a new branch `wt`. */
function linkedTo(main: string): string {
  const linked = path.join(tempDir(), 'linked');
  git(main, 'worktree', 'add', '-q', '-b', 'wt', linked);
  return linked;
}

function put(file: string, text: string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function baseAfterInit(target: string): unknown {
  initProject({ target });
  return (JSON.parse(readFileSync(path.join(target, 'aidlc.config.json'), 'utf8')) as { base: unknown }).base;
}

function holdingOneFile(): string {
  const target = tempDir();
  writeFileSync(path.join(target, 'build.gradle'), '');
  return target;
}

describe('T1-INIT-BASE-CI: the base of a created config', () => {
  before(() => {
    masterSource = repository('master');
  });
  after(() => {
    masterSource = undefined;
  });

  test('acceptance 1: a clone whose remote default branch is master gets master, whatever branch it is on [R1]', () => {
    assert.equal(baseAfterInit(cloneOf('master')), 'master');
  });

  test('acceptance 1: a clone standing on its remote default branch gets that branch [R1]', () => {
    assert.equal(baseAfterInit(cloneOnDefault('master')), 'master');
  });

  test('acceptance 1: a remote default with a slash in its name loses only the leading origin/ [R1]', () => {
    assert.equal(baseAfterInit(cloneOf('feature/x')), 'feature/x');
  });

  test('acceptance 1: a repository with no remote on branch develop gets develop [R1]', () => {
    assert.equal(baseAfterInit(repository('develop')), 'develop');
  });

  test('acceptance 1: a repository with no remote and no commit gets its current branch [R1]', () => {
    const target = tempDir();
    git(target, 'init', '-q', '-b', 'develop');
    assert.equal(baseAfterInit(target), 'develop');
  });

  test('acceptance 1: a tag named like the branch still gives the branch name [R1]', () => {
    const target = repository('develop');
    git(target, 'tag', 'develop');
    assert.equal(baseAfterInit(target), 'develop');
  });

  test('acceptance 1: a local branch origin/master beside the remote default still gives master [R1]', () => {
    const target = cloneOf('master');
    git(target, 'branch', 'origin/master');
    assert.equal(baseAfterInit(target), 'master');
  });

  test('acceptance 1: an origin/HEAD that points outside origin falls to the current branch [R1]', () => {
    const target = cloneOf('master');
    git(target, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/upstream/main');
    assert.equal(baseAfterInit(target), 'work');
  });

  test('acceptance 1: a detached HEAD with no remote gets the template value [R1]', () => {
    const target = repository('develop');
    git(target, 'checkout', '-q', '--detach');
    assert.equal(baseAfterInit(target), 'main');
  });

  test('acceptance 1: a directory that is no repository gets the template value [R1]', () => {
    assert.equal(baseAfterInit(tempDir()), 'main');
  });

  test('acceptance 1: a linked worktree gives the remote default, or its own branch with no remote [R1]', () => {
    assert.equal(baseAfterInit(linkedTo(cloneOf('master'))), 'master');
    assert.equal(baseAfterInit(linkedTo(repository('develop'))), 'wt');
  });

  test('acceptance 1: with GIT_DIR naming another repository the result is that of the target [R1]', () => {
    const target = repository('develop');
    process.env['GIT_DIR'] = path.join(repository('other'), '.git');
    try {
      assert.equal(baseAfterInit(target), 'develop');
    } finally {
      delete process.env['GIT_DIR'];
    }
  });

  test('acceptance 1: HEAD naming --upload-pack=x counts as no result [R1]', () => {
    const target = repository('develop');
    put(path.join(target, '.git', 'HEAD'), 'ref: refs/heads/--upload-pack=x\n');
    assert.equal(baseAfterInit(target), 'main');
  });

  test('acceptance 1: a directory in place of HEAD counts as no result [R1]', () => {
    const target = repository('develop');
    rmSync(path.join(target, '.git', 'HEAD'));
    mkdirSync(path.join(target, '.git', 'HEAD'));
    assert.equal(baseAfterInit(target), 'main');
  });

  for (const text of ['ref: refs/heads/trunk\n', 'ref: refs/heads/trunk\r\n', 'ref: refs/heads/trunk']) {
    test(`acceptance 1: HEAD holding ${JSON.stringify(text)} names trunk [R1]`, () => {
      const target = repository('develop');
      put(path.join(target, '.git', 'HEAD'), text);
      assert.equal(baseAfterInit(target), 'trunk');
    });
  }

  test('acceptance 1: a ref file with a second line ending counts as no result [R1]', () => {
    for (const text of ['ref: refs/heads/trunk\n\n', 'ref: refs/heads/trunk\r\n\r\n']) {
      const target = repository('develop');
      put(path.join(target, '.git', 'HEAD'), text);
      assert.equal(baseAfterInit(target), 'main', JSON.stringify(text));
    }
    const clone = cloneOf('master');
    put(path.join(clone, '.git', 'refs', 'remotes', 'origin', 'HEAD'), 'ref: refs/remotes/origin/trunk\n\n');
    assert.equal(baseAfterInit(clone), 'work');
  });

  // `..`, a part starting with `.` and an empty part are no ref name git accepts; `.invalid` is what HEAD holds in a reftable repository.
  for (const name of ['', 'a..b', '../x', 'a/../b', '.invalid', 'a/.b', 'a//b', 'a/', '/a', '-a', 'a b', 'a$(x)', 'a;b', 'caf\u00e9', 'trunk\nextra']) {
    test(`acceptance 1: the name ${JSON.stringify(name)} counts as no result in HEAD and in origin/HEAD [R1]`, () => {
      const target = cloneOf('master');
      put(path.join(target, '.git', 'refs', 'remotes', 'origin', 'HEAD'), `ref: refs/remotes/origin/${name}\n`);
      assert.equal(baseAfterInit(target), 'work');
      rmSync(path.join(target, 'aidlc.config.json'));
      put(path.join(target, '.git', 'HEAD'), `ref: refs/heads/${name}\n`);
      assert.equal(baseAfterInit(target), 'main');
    });
  }

  test('acceptance 1: a ref line with another prefix, or a commit id, counts as no result [R1]', () => {
    for (const text of ['ref: refs/tags/trunk\n', 'ref: refs/remotes/origin/trunk\n', 'refs/heads/trunk\n', '0123456789abcdef0123456789abcdef01234567\n', '']) {
      const target = repository('develop');
      put(path.join(target, '.git', 'HEAD'), text);
      assert.equal(baseAfterInit(target), 'main', text);
    }
  });

  test('acceptance 1: a .git file names the git directory relative to the target [R1]', () => {
    const parent = tempDir();
    const target = path.join(parent, 'target');
    put(path.join(parent, 'store', 'HEAD'), 'ref: refs/heads/trunk\n');
    put(path.join(target, '.git'), 'gitdir: ../store\r\n');
    assert.equal(baseAfterInit(target), 'trunk');
  });

  test('acceptance 1: a .git file with no usable gitdir line counts as no result [R1]', () => {
    for (const text of ['gitdir: missing\n', 'gitdir: store\nextra\n', 'gitdir: store\n\n', 'gitdir: \n', 'store\n']) {
      const target = tempDir();
      put(path.join(target, 'store', 'HEAD'), 'ref: refs/heads/trunk\n');
      put(path.join(target, '.git'), text);
      assert.equal(baseAfterInit(target), 'main', text);
    }
  });

  test('acceptance 1: a commondir file is resolved against the git directory [R1]', () => {
    const target = repository('develop');
    put(path.join(target, '.git', 'commondir'), '../common\r\n');
    put(path.join(target, 'common', 'refs', 'remotes', 'origin', 'HEAD'), 'ref: refs/remotes/origin/trunk\n');
    assert.equal(baseAfterInit(target), 'trunk');
  });

  test('acceptance 1: a commondir that cannot be used leaves the current branch [R1]', () => {
    for (const text of ['../missing\n', '../common\nextra\n', '../common\n\n', '']) {
      const target = repository('develop');
      put(path.join(target, '.git', 'commondir'), text);
      put(path.join(target, 'common', 'refs', 'remotes', 'origin', 'HEAD'), 'ref: refs/remotes/origin/trunk\n');
      assert.equal(baseAfterInit(target), 'develop', text);
    }
  });

  test('acceptance 1: a gitdir or commondir starting with two separators counts as no result, since on Windows it can name another host [R1]', () => {
    const store = tempDir();
    put(path.join(store, 'HEAD'), 'ref: refs/heads/leaked\n');
    put(path.join(store, 'refs', 'remotes', 'origin', 'HEAD'), 'ref: refs/remotes/origin/leaked\n');
    const slashes = store.replace(/\\/g, '/');
    const device = process.platform === 'win32' ? `//?/${slashes}` : `/${slashes}`;
    for (const value of [device, device.replace(/\//g, '\\')]) {
      const pointed = tempDir();
      put(path.join(pointed, '.git'), `gitdir: ${value}\n`);
      assert.equal(baseAfterInit(pointed), 'main', value);
      const common = repository('develop');
      put(path.join(common, '.git', 'commondir'), `${value}\n`);
      assert.equal(baseAfterInit(common), 'develop', value);
    }
  });

  test('acceptance 1: src/scaffold/init.ts imports no node:child_process [R1]', () => {
    assert.doesNotMatch(readFileSync(path.join(root, 'src', 'scaffold', 'init.ts'), 'utf8'), /child_process/);
  });

  test('acceptance 1: an existing aidlc.config.json keeps its bytes [R1]', () => {
    const target = repository('develop');
    const held = '{ "base":  "trunk" }\r\n';
    writeFileSync(path.join(target, 'aidlc.config.json'), held);
    initProject({ target });
    assert.equal(readFileSync(path.join(target, 'aidlc.config.json'), 'utf8'), held);
  });

  test('acceptance 1: with force an existing aidlc.config.json is written anew with the base read here [R1]', () => {
    const target = repository('develop');
    writeFileSync(path.join(target, 'aidlc.config.json'), '{ "base": "trunk" }\n');
    initProject({ target, force: true });
    assert.equal((JSON.parse(readFileSync(path.join(target, 'aidlc.config.json'), 'utf8')) as { base: unknown }).base, 'develop');
  });
});

describe('T1-INIT-BASE-CI: a target with no package.json', () => {
  const OPTIONS: Array<{ name: string; options: Partial<InitOptions> }> = [
    { name: 'no option', options: {} },
    { name: 'force', options: { force: true } },
    { name: 'dryRun', options: { dryRun: true } },
    { name: 'force and dryRun', options: { force: true, dryRun: true } },
  ];

  for (const { name, options } of OPTIONS) {
    test(`acceptance 2: with ${name} neither workflow is written and the report carries both reasons [R2]`, () => {
      const target = holdingOneFile();
      const report = initProject({ target, ...options });
      assert.equal(existsSync(path.join(target, CI)), false);
      assert.equal(existsSync(path.join(target, EVALS)), false);
      assert.ok(report.skipped.includes(SKIP_CI), SKIP_CI);
      assert.ok(report.skipped.includes(SKIP_EVALS), SKIP_EVALS);
      assert.ok(!report.created.includes(CI) && !report.created.includes(EVALS), 'neither is reported as created');
      assert.ok(report.created.includes(SCANNERS), SCANNERS);
      assert.equal(existsSync(path.join(target, SCANNERS)), !options.dryRun);
    });
  }

  test('acceptance 2: dryRun writes nothing [R2]', () => {
    const target = holdingOneFile();
    initProject({ target, dryRun: true });
    assert.deepEqual(readdirSync(target), ['build.gradle']);
  });

  test('acceptance 2: force leaves an existing copy of a skipped workflow as it stands [R2]', () => {
    const target = holdingOneFile();
    mkdirSync(path.join(target, '.github', 'workflows'), { recursive: true });
    writeFileSync(path.join(target, CI), 'held\n');
    const report = initProject({ target, force: true });
    assert.equal(readFileSync(path.join(target, CI), 'utf8'), 'held\n');
    assert.ok(report.skipped.includes(SKIP_CI), SKIP_CI);
    assert.ok(!report.skipped.includes(CI), 'one line per workflow');
  });

  // Kept child process: the case checks what bin/aidlc.js prints, and it is the file's only `init` call (R2).
  test('acceptance 2: the CLI prints each skip on its own line, and writes nothing on --dry-run [R2]', () => {
    const target = holdingOneFile();
    const r = spawnSync(process.execPath, [path.join(root, 'bin', 'aidlc.js'), 'init', target, '--dry-run'], { env: FIXTURE_ENV, encoding: 'utf8', timeout: 60_000, windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.split(/\r?\n/);
    assert.ok(lines.includes(`  = ${SKIP_CI}`), r.stdout);
    assert.ok(lines.includes(`  = ${SKIP_EVALS}`), r.stdout);
    assert.deepEqual(readdirSync(target), ['build.gradle']);
  });
});

describe('T1-INIT-BASE-CI: a target that keeps both workflows', () => {
  function assertBothWritten(target: string, reportOf: () => { created: string[]; skipped: string[] } = () => initProject({ target })): void {
    const report = reportOf();
    for (const rel of [CI, EVALS]) {
      assert.ok(existsSync(path.join(target, rel)), `${rel} not written`);
      assert.ok(report.created.includes(rel), `${rel} not reported`);
    }
    assert.ok(!report.skipped.includes(SKIP_CI) && !report.skipped.includes(SKIP_EVALS), 'no skip');
  }

  test('acceptance 3: an empty directory gets both workflows [R2]', () => {
    assertBothWritten(tempDir());
  });

  test('acceptance 3: a target that does not exist yet counts as empty [R2]', () => {
    assertBothWritten(path.join(tempDir(), 'new'));
  });

  test('acceptance 3: a directory holding a package.json gets both workflows [R2]', () => {
    const target = holdingOneFile();
    writeFileSync(path.join(target, 'package.json'), '{"devDependencies":{"aidlc":"*"}}');
    writeFileSync(path.join(target, 'package-lock.json'), '{}');
    assertBothWritten(target);
  });

  test('acceptance 3: a package.json that is a directory lists no aidlc, so aidlc-ci.yml is skipped for that reason (card T0-INIT-CI-DEPENDENCY) [R2]', () => {
    const target = holdingOneFile();
    mkdirSync(path.join(target, 'package.json'));
    const report = initProject({ target });
    assert.equal(existsSync(path.join(target, CI)), false);
    assert.ok(report.skipped.some((l) => l.startsWith(`${CI} (aidlc is not a dependency in package.json:`)) && !report.skipped.includes(SKIP_CI), report.skipped.join('\n'));
  });

  test('acceptance 3: .git alone counts as empty [R2]', () => {
    const target = tempDir();
    git(target, 'init', '-q', '-b', 'develop');
    assert.deepEqual(readdirSync(target), ['.git']);
    assertBothWritten(target);
  });

  test('acceptance 3: a target that is a file throws ENOTDIR and writes nothing [R2]', () => {
    for (const dryRun of [false, true]) {
      const dir = tempDir();
      const target = path.join(dir, 'a-file');
      writeFileSync(target, 'held');
      assert.throws(() => initProject({ target, dryRun }), { code: 'ENOTDIR' });
      assert.equal(readFileSync(target, 'utf8'), 'held');
      assert.deepEqual(readdirSync(dir), ['a-file']);
    }
  });

  test('acceptance 3: dryRun over an empty directory reports both as created [R2]', () => {
    const target = tempDir();
    const report = initProject({ target, dryRun: true });
    assert.ok(report.created.includes(CI) && report.created.includes(EVALS), 'both are reported');
    assert.deepEqual(readdirSync(target), []);
  });
});

test('T1-INIT-BASE-CI acceptance 4: every workflow calls npx --no-install aidlc, and none holds the bare form [R3]', () => {
  const calls: Record<string, number> = {
    '.github/workflows/agent-evals.yml': 1,
    '.github/workflows/aidlc-ci.yml': 2,
    '.github/workflows/docs-check.yml': 1,
    'templates/github/workflows/agent-evals.yml': 1,
    'templates/github/workflows/aidlc-ci.yml': 2,
  };
  for (const [rel, count] of Object.entries(calls)) {
    assert.equal(readFileSync(path.join(root, rel), 'utf8').split('npx --no-install aidlc').length - 1, count, rel);
  }
  for (const dir of ['.github/workflows', 'templates/github/workflows']) {
    for (const file of readdirSync(path.join(root, dir))) {
      assert.ok(!readFileSync(path.join(root, dir, file), 'utf8').includes('npx aidlc'), `${dir}/${file} holds the bare form`);
    }
  }
});

test('T1-INIT-BASE-CI acceptance 6: OPERATIONS and the CHANGELOG hold the exact texts [R5] [R6]', () => {
  const paragraph = "A config that `aidlc init` creates names the target's default branch (card T1-INIT-BASE-CI): the remote default, else the current branch, else `main`. On a repository with no `package.json`, `init` writes no `aidlc-ci.yml` and no `agent-evals.yml`, since both need one, and reports each as skipped. Every workflow calls `npx --no-install aidlc`, because a bare `npx aidlc` with no local package fetches the unrelated npm package of that name.";
  const lines = readFileSync(path.join(root, 'docs', 'OPERATIONS.md'), 'utf8').split(/\r?\n/);
  const agents = lines.findIndex((l) => l.startsWith('Agent files name a model and an effort'));
  assert.ok(agents >= 0 && lines.indexOf(paragraph) === agents + 2, `docs/OPERATIONS.md states, after the Agent files paragraph: ${paragraph}`);

  const entry = "- T1-INIT-BASE-CI (bugfix): a config that `aidlc init` creates names the target's default branch, and a repository with no `package.json` gets no `aidlc-ci.yml` and no `agent-evals.yml`, each reported as skipped. Every workflow calls `npx --no-install aidlc`, so a repository with no local package cannot fetch the unrelated npm package of that name.";
  const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  const unreleased = changelogSince010(changelog);
  assert.ok(unreleased.split(/\r?\n/).includes(entry), `CHANGELOG Unreleased states: ${entry}`);
});

// Card T0-INIT-SCANNER-BASE: the scanner workflow init writes runs on pull requests to, and pushes of, the base its config names.
describe('T0-INIT-SCANNER-BASE: the scanner workflow covers the configured base', () => {
  const template = readFileSync(path.join(root, 'templates', 'github', 'workflows', 'security-scanners.yml'), 'utf8');
  const scanner = (target: string): string => readFileSync(path.join(target, SCANNERS), 'utf8');

  test('acceptance 1: on another base each branch list holds main and the configured base, and nothing else changes [R1]', () => {
    // 1.10 reads as a number unless quoted; the clone stands on work, so release/2.0 comes from the remote default.
    const numeric = tempDir();
    put(path.join(numeric, '.git', 'HEAD'), 'ref: refs/heads/1.10\n');
    const cases: Array<[string, string]> = [[repository('master'), 'master'], [repository('develop'), 'develop'], [cloneOf('release/2.0'), 'release/2.0'], [numeric, '1.10']];
    for (const [target, base] of cases) {
      writeFileSync(path.join(target, 'build.gradle'), '');
      const report = initProject({ target, profile: 'claude-github', reviewerModel: 'fixture' });
      assert.deepEqual(report.created.filter((rel) => rel.startsWith('.github/workflows/')), [SCANNERS], base);
      assert.equal((JSON.parse(readFileSync(path.join(target, 'aidlc.config.json'), 'utf8')) as { base: unknown }).base, base);
      const expected = YAML.parse(template) as { on: Record<string, { branches: string[] }> };
      expected.on['pull_request']!.branches = expected.on['push']!.branches = ['main', base];
      assert.deepEqual(YAML.parse(scanner(target)), expected, base);
    }
  });

  test('acceptance 2: on main, and where no base is read, the workflow keeps the template bytes [R2]', () => {
    for (const target of [repository('main'), tempDir()]) {
      initProject({ target });
      assert.equal(scanner(target), template);
    }
  });

  test('acceptance 3: without force an existing workflow keeps its bytes, and a dry run writes none [R3] [R4]', () => {
    const target = repository('master');
    put(path.join(target, SCANNERS), 'held\n');
    assert.ok(initProject({ target }).skipped.includes(SCANNERS));
    assert.equal(scanner(target), 'held\n');
    const dry = repository('develop');
    assert.ok(initProject({ target: dry, dryRun: true }).created.includes(SCANNERS));
    assert.equal(existsSync(path.join(dry, SCANNERS)), false);
  });
});

// Card T0-INIT-AIDLC-CI-BASE: the aidlc CI workflow init writes runs on pushes of the base its config names.
describe('T0-INIT-AIDLC-CI-BASE: the aidlc CI push list covers the configured base', () => {
  const template = readFileSync(path.join(root, 'templates', 'github', 'workflows', 'aidlc-ci.yml'), 'utf8');
  const ci = (target: string): string => readFileSync(path.join(target, CI), 'utf8');

  test('acceptance 1: on another base the push list holds main, master and the configured base, and nothing else changes [R1]', () => {
    // 1.10 reads as a number unless quoted; the clone stands on work, so release/2.0 comes from the remote default.
    const numeric = tempDir();
    put(path.join(numeric, '.git', 'HEAD'), 'ref: refs/heads/1.10\n');
    for (const [target, base] of [[repository('develop'), 'develop'], [cloneOf('release/2.0'), 'release/2.0'], [numeric, '1.10']] as const) {
      assert.ok(initProject({ target }).created.includes(CI), base);
      const expected = YAML.parse(template) as { on: Record<string, { branches: string[] }> };
      expected.on['push']!.branches = ['main', 'master', base];
      assert.deepEqual(YAML.parse(ci(target)), expected, base);
    }
  });

  test('acceptance 2: on main, on master, and where no base is read, the workflow keeps the template bytes [R2]', () => {
    for (const target of [repository('main'), repository('master'), tempDir()]) {
      initProject({ target });
      assert.equal(ci(target), template);
    }
  });

  test('acceptance 3: on another base a held workflow keeps its bytes, and a dry run writes none [R4] [R5]', () => {
    const held = repository('develop');
    writeFileSync(path.join(held, 'package.json'), '{"devDependencies":{"aidlc":"*"}}');
    writeFileSync(path.join(held, 'package-lock.json'), '{}');
    put(path.join(held, CI), 'held\n');
    assert.ok(initProject({ target: held }).skipped.includes(CI));
    assert.equal(ci(held), 'held\n');
    const dry = repository('develop');
    assert.ok(initProject({ target: dry, dryRun: true }).created.includes(CI));
    assert.equal(existsSync(path.join(dry, CI)), false);
  });
});

// Card T0-INIT-RETAINED-CONFIG-BASE: without force, both workflows cover the base of the valid config init keeps.
describe('T0-INIT-RETAINED-CONFIG-BASE: the workflows cover the base of a retained config', () => {
  const lists = (target: string): unknown[] => [[SCANNERS, 'pull_request'], [SCANNERS, 'push'], [CI, 'push']].map(([rel, on]) => (YAML.parse(readFileSync(path.join(target, rel!), 'utf8')) as { on: Record<string, { branches: unknown }> }).on[on!]!.branches);
  const expected = (base: string): unknown[] => [['main', base], ['main', base], ['main', 'master', base]].map((l) => l.filter(Boolean));
  function holding(branch: string, config: string): string {
    const target = repository(branch);
    for (const [name, text] of [['aidlc.config.json', config], ['package.json', '{"devDependencies":{"aidlc":"*"}}'], ['package-lock.json', '{}']] as const) writeFileSync(path.join(target, name), text);
    return target;
  }
  // [checkout, retained config, the base both workflows add ('' for none)]; the last two configs fail the schema or JSON.
  for (const [branch, config, base] of [
    ['main', '{"base":"develop","shipPath":"github"}', 'develop'],
    ['main', '{"base":"origin/develop"}', 'develop'],
    ['main', '{"base":"origin/origin/x"}', 'origin/x'],
    ['main', '{"base":"team/origin/x"}', 'team/origin/x'],
    ['develop', '{"shipPath":"github"}', ''],
    ['develop', '{"base":"a b"}', ''],
    ['trunk', '{"base":"develop","maxWorkers":3}', 'trunk'],
    ['trunk', '{"base":', 'trunk'],
  ] as const) {
    test(`acceptance 1: on ${branch} with ${config} retained, the workflows add ${JSON.stringify(base)} and the config keeps its bytes [R1] [R2] [R3]`, () => {
      const target = holding(branch, config);
      initProject({ target });
      assert.equal(readFileSync(path.join(target, 'aidlc.config.json'), 'utf8'), config);
      assert.deepEqual(lists(target), expected(base));
    });
  }

  test('acceptance 2: on trunk with a directory at aidlc.config.json, the workflows add "trunk" and the directory stays [R3]', () => {
    const target = holding('trunk', '{}');
    rmSync(path.join(target, 'aidlc.config.json'));
    mkdirSync(path.join(target, 'aidlc.config.json'));
    initProject({ target });
    assert.deepEqual([readdirSync(path.join(target, 'aidlc.config.json')), lists(target)], [[], expected('trunk')]);
  });

  test('acceptance 3: with force over a retained develop on main, the workflows keep the template lists [R4]', () => {
    const target = holding('main', '{"base":"develop"}');
    initProject({ target, force: true });
    assert.deepEqual(lists(target), expected(''));
  });
});
