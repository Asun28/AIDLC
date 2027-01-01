import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GitProbe, GitProbeError, noHookOptions } from '../../src/probes/git.ts';
import { runSync, scriptedRunner, type ExecReceipt } from '../../src/probes/exec.ts';
import { collectCandidateDiff } from '../../src/review/pre-review.ts';
import { git, tmpDir } from './helpers.ts';

// Drive-neutral fixture paths: Windows keeps a drive letter, POSIX runners use an absolute root.
const D = process.platform === 'win32' ? 'C:' : '';

const PORCELAIN = [
  `worktree ${D}/repo`,
  'HEAD 1111111111111111111111111111111111111111',
  'branch refs/heads/main',
  '',
  `worktree ${D}/wt/T1-FOO`,
  'HEAD 2222222222222222222222222222222222222222',
  'branch refs/heads/T1-FOO',
  'locked',
  '',
  `worktree ${D}/wt/scratch`,
  'HEAD 3333333333333333333333333333333333333333',
  'detached',
  'prunable gitdir file points to non-existent location',
  '',
].join('\n');

describe('probes/git (evidence probes with a scripted runner)', () => {
  it('parses worktree porcelain including branch, detached, locked and prunable', () => {
    const probe = new GitProbe(scriptedRunner({ 'git worktree list --porcelain': { stdout: PORCELAIN } }));
    const entries = probe.worktrees(`${D}/repo`);
    assert.equal(entries.length, 3);
    assert.equal(entries[0]!.path, path.resolve(`${D}/repo`));
    assert.equal(entries[0]!.branch, 'main');
    assert.equal(entries[0]!.head, '1111111111111111111111111111111111111111');
    assert.equal(entries[1]!.branch, 'T1-FOO');
    assert.equal(entries[1]!.locked, true);
    assert.equal(entries[2]!.detached, true);
    assert.equal(entries[2]!.prunable, true);
    assert.equal(entries[2]!.branch, undefined);
  });

  it('findWorktree matches exact branch and canonical path; a path mismatch is reported, not adopted', () => {
    const probe = new GitProbe(scriptedRunner({ 'git worktree list --porcelain': { stdout: PORCELAIN } }));
    const hit = probe.findWorktree(`${D}/repo`, 'T1-FOO', path.join(`${D}/wt`, 'T1-FOO'));
    assert.equal(hit.mismatch, undefined);
    assert.equal(hit.entry?.branch, 'T1-FOO');
    const mismatch = probe.findWorktree(`${D}/repo`, 'T1-FOO', `${D}/elsewhere/T1-FOO`);
    assert.ok(mismatch.entry);
    assert.match(mismatch.mismatch ?? '', /expected .*elsewhere/);
    assert.deepEqual(probe.findWorktree(`${D}/repo`, 'T9-NONE'), {});
    // the same branch in two worktrees is ambiguous
    const dup = new GitProbe(scriptedRunner({ 'git worktree list --porcelain': { stdout: PORCELAIN + `worktree ${D}/wt/dup\nbranch refs/heads/T1-FOO\n` } }));
    assert.match(dup.findWorktree(`${D}/repo`, 'T1-FOO').mismatch ?? '', /checked out in 2 worktrees/);
  });

  it('a failing git command throws GitProbeError with the receipt (errors are not empty results)', () => {
    const probe = new GitProbe(scriptedRunner({ 'git rev-parse --verify HEAD': { exitCode: 128, stderr: 'fatal: not a git repository' } }));
    assert.throws(() => probe.head(`${D}/nowhere`), (e: unknown) => e instanceof GitProbeError && /not a git repository/.test(e.message) && e.receipt.exitCode === 128);
  });

  it('userIdentity reads user.email, else user.name, trimmed; a failed or blank read is unset and never throws (T0-APPROVER-IDENTITY acceptance 1)', () => {
    const identity = (email: Partial<ExecReceipt>, name: Partial<ExecReceipt>) =>
      new GitProbe(scriptedRunner({ 'git config user.email': email, 'git config user.name': name })).userIdentity(`${D}/repo`);
    assert.equal(identity({ stdout: ' approver@example.com\n' }, { stdout: 'Approver Name\n' }), 'approver@example.com', 'the email wins over the name');
    assert.equal(identity({ exitCode: 1 }, { stdout: 'Approver Name\n' }), 'Approver Name', 'an unset email falls back to the name');
    assert.equal(identity({ stdout: ' \n' }, { stdout: 'Approver Name\n' }), 'Approver Name', 'a blank email falls back to the name');
    assert.equal(identity({ exitCode: 1 }, { exitCode: 1 }), undefined, 'neither set');
    assert.equal(identity({ stdout: '\n' }, { stdout: '\t\n' }), undefined, 'both blank');
    assert.equal(identity({ exitCode: 128, stdout: 'approver@example.com\n' }, { exitCode: 128, stderr: 'fatal: not a git repository' }), undefined, 'a failed read is unset even with output');
  });

  it('candidate digest binds HEAD to the working-tree status and input manifest', () => {
    let status = '';
    const probe = new GitProbe(
      scriptedRunner({
        'git rev-parse --verify HEAD': { stdout: 'abcdef\n' },
        'git status --porcelain=v1 --untracked-files=all': () => ({ stdout: status }),
      }),
    );
    const clean = probe.candidate(`${D}/wt`);
    assert.equal(clean.sha, 'abcdef');
    assert.equal(clean.dirty, false);
    assert.deepEqual(clean.untracked, []);
    // T0-DIRTY-SUCCESS R6: the entries hashed into the digest are returned; the digests stay those of main at 92796d4f.
    assert.deepEqual(clean.entries, []);
    assert.equal(clean.digest, 'bef57ec7f53a6d40beb640a780a639c83bc29ac8a9816f1fc6c5c6dcd93c4721', 'sha256 of the HEAD sha alone');
    status = ' M src/a.ts\n?? tests/new.test.ts\n';
    const dirty = probe.candidate(`${D}/wt`);
    assert.equal(dirty.dirty, true);
    assert.deepEqual(dirty.untracked, ['tests/new.test.ts']);
    assert.deepEqual(dirty.entries, ['M src/a.ts', '?? tests/new.test.ts'], 'the first entry without the blank the trim of the output removes');
    assert.equal(dirty.digest, 'c62e86903469b45d4a7b990307055c966c5d90ca8efc0c4bcf4136e9f8faeedf', 'sha256 of "abcdef\\nM src/a.ts\\n?? tests/new.test.ts"');
    assert.notEqual(dirty.digest, clean.digest);
    status = '';
    assert.equal(probe.candidate(`${D}/wt`).digest, clean.digest);
    assert.notEqual(probe.candidate(`${D}/wt`, ['fixtures/golden.json@1']).digest, clean.digest);
  });

  it('resolveBase prefers the remote ref, then local, fully qualified and verified as a commit', () => {
    const both = new GitProbe(
      scriptedRunner({
        'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { stdout: 'remote-oid\n' },
        'git rev-parse --verify --quiet refs/heads/main^{commit}': { stdout: 'local-oid\n' },
      }),
    );
    assert.deepEqual(both.resolveBase(`${D}/repo`, 'main'), { ref: 'refs/remotes/origin/main', oid: 'remote-oid' });
    assert.deepEqual(both.resolveBase(`${D}/repo`, 'origin/main'), { ref: 'refs/remotes/origin/main', oid: 'remote-oid' });
    assert.deepEqual(both.resolveBase(`${D}/repo`, 'main', true), { ref: 'refs/heads/main', oid: 'local-oid' });
    const localOnly = new GitProbe(
      scriptedRunner({
        'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}': { exitCode: 1 },
        'git rev-parse --verify --quiet refs/heads/main^{commit}': { stdout: 'local-oid\n' },
      }),
    );
    assert.deepEqual(localOnly.resolveBase(`${D}/repo`, 'main'), { ref: 'refs/heads/main', oid: 'local-oid' });
    assert.equal(localOnly.resolveBase(`${D}/repo`, 'origin/main'), undefined);
    const none = new GitProbe(scriptedRunner({}));
    assert.equal(none.resolveBase(`${D}/repo`, 'main'), undefined);
  });

  it('divergence parses left-right counts; contains/numstat/changedPaths read their commands', () => {
    const probe = new GitProbe(
      scriptedRunner({
        'git rev-list --left-right --count refs/remotes/origin/main...HEAD': { stdout: '2\t3\n' },
        'git merge-base --is-ancestor deadbeef refs/remotes/origin/main': { exitCode: 0 },
        'git merge-base --is-ancestor cafebabe refs/remotes/origin/main': { exitCode: 1 },
        'git diff --name-only -z base...HEAD --no-renames': { stdout: 'src/a.ts\u0000docs/b.md\u0000' },
        'git diff --numstat base...HEAD': { stdout: '10\t2\tsrc/a.ts\n-\t-\tbin/blob\n3\t0\tdocs/b.md\n' },
        'git rev-parse --git-common-dir': { stdout: `${D}/repo/.git\n` },
        'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main': { exitCode: 0 },
      }),
    );
    assert.deepEqual(probe.divergence(`${D}/wt`, 'refs/remotes/origin/main'), { behind: 2, ahead: 3 });
    assert.equal(probe.contains(`${D}/wt`, 'refs/remotes/origin/main', 'deadbeef'), true);
    assert.equal(probe.contains(`${D}/wt`, 'refs/remotes/origin/main', 'cafebabe'), false);
    assert.deepEqual(probe.changedPaths(`${D}/wt`, 'base'), ['src/a.ts', 'docs/b.md']);
    assert.deepEqual(probe.numstat(`${D}/wt`, 'base'), { added: 13, deleted: 2, files: 3 });
    assert.equal(probe.commonDir(`${D}/wt`), path.resolve(`${D}/repo/.git`));
    assert.equal(probe.fetchBase(`${D}/wt`, 'origin/main').exitCode, 0);
  });

  it('changedPaths splits on NUL only, so a name with a newline stays whole, and a failing listing throws (T1-RENAME-PATHS acceptance 1) [R3]', () => {
    const listed = new GitProbe(scriptedRunner({ 'git diff --name-only -z base...HEAD --no-renames': { stdout: 'docs/line\nbreak.md\u0000src/a.ts\u0000' } }));
    assert.deepEqual(listed.changedPaths(`${D}/wt`, 'base'), ['docs/line\nbreak.md', 'src/a.ts']);
    const failing = new GitProbe(scriptedRunner({ 'git diff --name-only -z base...HEAD --no-renames': { exitCode: 128, stderr: 'fatal: bad revision' } }));
    assert.throws(() => failing.changedPaths(`${D}/wt`, 'base'), (e: unknown) => e instanceof GitProbeError && /bad revision/.test(e.message) && e.receipt.exitCode === 128);
  });

  it('lists a renamed file by its source and its destination, unquoted, in GitProbe and in the review listing (T1-RENAME-PATHS acceptance 1) [R3]', () => {
    const repo = tmpDir('aidlc-rename-');
    const git = (args: string[]) => {
      const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8', windowsHide: true });
      assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
      return r.stdout;
    };
    try {
      git(['init', '-q', '-b', 'main']);
      // git's defaults, set in the repository so no user configuration changes them: quoted non-ASCII names, rename detection.
      git(['config', 'core.quotepath', 'true']);
      git(['config', 'diff.renames', 'true']);
      mkdirSync(path.join(repo, 'src', 'core'), { recursive: true });
      mkdirSync(path.join(repo, 'src', 'loop'));
      writeFileSync(path.join(repo, 'src', 'core', 'é.ts'), 'export const e = 1;\n', 'utf8');
      git(['add', '-A']);
      git(['commit', '-q', '-m', 'base']);
      git(['checkout', '-q', '-b', 'feature']);
      renameSync(path.join(repo, 'src', 'core', 'é.ts'), path.join(repo, 'src', 'loop', 'é.ts'));
      // A name that starts with a space: the listing is split on NUL and never trimmed.
      writeFileSync(path.join(repo, ' lead.md'), 'lead\n', 'utf8');
      git(['add', '-A']);
      git(['commit', '-q', '-m', 'rename']);
      // With rename detection git names the rename by its destination only, C-quoted with octal escapes.
      assert.equal(git(['diff', '--name-only', 'main...HEAD']), ' lead.md\n"src/loop/\\303\\251.ts"\n');
      const expected = [' lead.md', 'src/core/é.ts', 'src/loop/é.ts'];
      assert.deepEqual(new GitProbe().changedPaths(repo, 'main'), expected);
      assert.deepEqual(collectCandidateDiff(runSync, repo, 'main', 1_000_000).changedPaths, expected);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('firstAfter finds the merge under commits that change only the card file (T0-BASE-SYNC-CLEAN-MERGE-2 acceptance 3)', (t) => {
    const repo = tmpDir('aidlc-first-after-'), probe = new GitProbe();
    t.after(() => rmSync(repo, { recursive: true, force: true }));
    const g = (...args: string[]) => git(repo, args);
    const commit = (file: string, text: string) => (mkdirSync(path.dirname(path.join(repo, file)), { recursive: true }), writeFileSync(path.join(repo, file), text, 'utf8'), g('add', '-A'), g('commit', '-q', '-m', file), g('rev-parse', 'HEAD'));
    g('init', '-q', '-b', 'main');
    commit('a.txt', '1\n');
    const card = (g('checkout', '-q', '-b', 'card'), commit('card.md', 'card\n'));
    g('checkout', '-q', 'main');
    commit('b.txt', 'base\n');
    const merge = (g('checkout', '-q', 'card'), g('merge', '-q', '--no-edit', 'main'), g('rev-parse', 'HEAD'));
    const evidence = (commit('card.md', 'card\nevidence\n'), commit('card.md', 'card\nevidence 2\n'));
    const code = commit('a.txt', 'code\n');
    const moved = (g('reset', '-q', '--hard', evidence), g('rm', '-q', 'card.md'), commit('card.md/code.ts', 'code\n'), g('rm', '-q', '-r', 'card.md'), commit('card.md', 'card\n'));
    const again = (g('reset', '-q', '--hard', evidence), g('checkout', '-q', 'main'), commit('c.txt', 'base 2\n'), g('checkout', '-q', 'card'), g('merge', '-q', '--no-edit', 'main'), g('rev-parse', 'HEAD'));
    const renamed = (g('reset', '-q', '--hard', evidence), g('rm', '-q', 'card.md'), g('commit', '-q', '-m', 'rm'), g('mv', 'a.txt', 'card.md'), g('commit', '-q', '-m', 'mv'), g('rev-parse', 'HEAD'));
    // T0-BASE-SYNC-CLEAN-MERGE-3: a later merge whose first-parent diff names card.md only. Its branch changes a.txt and back, which that diff does not list.
    const merged = (g('reset', '-q', '--hard', evidence), g('checkout', '-q', '-b', 'side'), commit('a.txt', 'side\n'), commit('a.txt', '1\n'), commit('card.md', 'card\nside\n'), g('checkout', '-q', 'card'), g('merge', '-q', '--no-ff', '--no-edit', 'side'), g('rev-parse', 'HEAD'));
    const found = [probe.firstAfter(repo, card, evidence, 'card.md'), probe.firstAfter(repo, card, merge, 'card.md'), probe.firstAfter(repo, card, merged, 'card.md'), probe.firstAfter(repo, card, evidence, 'a.txt'), probe.firstAfter(repo, card, code, 'card.md'), probe.firstAfter(repo, card, moved, 'card.md'), probe.firstAfter(repo, card, again, 'card.md'), probe.firstAfter(repo, card, renamed, 'card.md'), probe.firstAfter(repo, merge, merge, 'card.md'), probe.firstAfter(repo, card, 'f'.repeat(40), 'card.md')];
    assert.deepEqual(found, [merge, merge, merge, undefined, undefined, undefined, undefined, undefined, undefined, undefined], 'two card-file commits on the merge; the merge alone; a later merge that changes card.md only; another file named; a code commit after; card.md made a folder with code, then a file again; a second merge after; a.txt renamed to card.md; an empty chain; no such commit');
  });
  it('firstAfter fetches no tree that a partial clone lacks (T0-BASE-SYNC-CLEAN-MERGE-2 R3)', (t) => {
    const src = tmpDir('aidlc-first-after-partial-'), clone = `${src}-clone`, probe = new GitProbe();
    t.after(() => [src, clone].forEach((dir) => rmSync(dir, { recursive: true, force: true })));
    const commit = (file: string, text: string) => (writeFileSync(path.join(src, file), text, 'utf8'), git(src, ['add', file]), git(src, ['commit', '-qm', file]), git(src, ['rev-parse', 'HEAD']));
    for (const args of [['init', '-q', '-b', 'main'], ['config', 'uploadpack.allowFilter', 'true']]) git(src, args);
    const card = (commit('a.txt', '1\n'), git(src, ['checkout', '-qb', 'card']), commit('card.md', 'card\n'));
    for (const args of [['checkout', '-q', 'main'], ['commit', '-q', '--allow-empty', '-m', 'base'], ['checkout', '-q', 'card'], ['merge', '-q', '--no-edit', 'main']]) git(src, args);
    const evidence = commit('card.md', 'card\nevidence\n');
    git(path.dirname(src), ['clone', '-q', '--no-local', '--filter=tree:0', '--no-checkout', src, clone]);
    const missing = () => spawnSync('git', ['cat-file', '-e', `${evidence}^{tree}`], { cwd: clone, windowsHide: true, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).status !== 0;
    assert.deepEqual([missing(), probe.firstAfter(clone, card, evidence, 'card.md'), missing()], [true, undefined, true], 'the tree of the card-file commit is missing, gives no merge, and stays missing');
  });
  it('cleanMergeParent names the second parent of a clean merge only (T0-BASE-SYNC-CLEAN-MERGE acceptance 3)', (t) => {
    const repo = tmpDir('aidlc-clean-merge-'), probe = new GitProbe();
    t.after(() => rmSync(repo, { recursive: true, force: true }));
    const g = (...args: string[]) => git(repo, args);
    const commit = (file: string, text: string, ...flags: string[]) => (writeFileSync(path.join(repo, file), text, 'utf8'), g('add', '-A'), g('commit', '-q', '-m', file, ...flags), g('rev-parse', 'HEAD'));
    g('init', '-q', '-b', 'main');
    const base0 = commit('a.txt', '1\n');
    const card = (g('checkout', '-q', '-b', 'card'), commit('card.txt', 'card\n'));
    const tip = (g('checkout', '-q', 'main'), commit('b.txt', 'base\n'));
    const clean = (g('checkout', '-q', 'card'), g('merge', '-q', '--no-edit', 'main'), g('rev-parse', 'HEAD'));
    const after = [probe.cleanMergeParent(repo, clean, card), probe.cleanMergeParent(repo, clean, tip), probe.cleanMergeParent(repo, card, base0), probe.cleanMergeParent(repo, 'f'.repeat(40), card), probe.cleanMergeParent(repo, commit('card.txt', 'evidence\n'), card)];
    assert.deepEqual(after, [tip, undefined, undefined, undefined, undefined], 'a clean merge into the card; another first parent; one parent; no such commit; a commit after the merge');
    g('reset', '-q', '--hard', clean);
    assert.equal(probe.cleanMergeParent(repo, commit('extra.txt', 'x\n', '--amend'), card), undefined, 'a merge commit with a change of its own');
    g('reset', '-q', '--hard', card);
    const side = commit('b.txt', 'card side\n');
    assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'merge', '-q', '--no-edit', 'main'], { cwd: repo, windowsHide: true }).status, 1, 'the merge conflicts');
    assert.equal(probe.cleanMergeParent(repo, commit('b.txt', 'resolved\n'), side), undefined, 'a merge that resolved a conflict');
  });
  it('cleanMergeParent fetches no blob that a partial clone lacks (T0-BASE-SYNC-CLEAN-MERGE R3 decision 3)', (t) => {
    const src = tmpDir('aidlc-partial-'), clone = `${src}-clone`, probe = new GitProbe();
    t.after(() => [src, clone].forEach((dir) => rmSync(dir, { recursive: true, force: true })));
    // The fetch below reads the process environment: no GIT_ name and no user config of the machine reaches it.
    const held = Object.entries(process.env).filter(([name]) => /^(GIT_.*|HOME|XDG_CONFIG_HOME)$/i.test(name));
    t.after(() => { delete process.env['HOME']; delete process.env['XDG_CONFIG_HOME']; Object.assign(process.env, Object.fromEntries(held)); });
    for (const [name] of held) delete process.env[name];
    Object.assign(process.env, { HOME: src, XDG_CONFIG_HOME: src });
    const commit = (text: string) => (writeFileSync(path.join(src, 'a.txt'), text, 'utf8'), git(src, ['commit', '-qam', text]), git(src, ['rev-parse', 'HEAD']));
    writeFileSync(path.join(src, 'a.txt'), '1\n2\n3\n', 'utf8');
    for (const args of [['init', '-q', '--object-format=sha1', '-b', 'main'], ['config', 'uploadpack.allowFilter', 'true'], ['add', 'a.txt'], ['commit', '-qm', 'base'], ['checkout', '-qb', 'card']]) git(src, args);
    const card = commit('card\n2\n3\n'), tip = (git(src, ['checkout', '-q', 'main']), commit('1\n2\nbase\n'));
    const merge = (git(src, ['checkout', '-q', 'card']), git(src, ['merge', '-q', '--no-edit', 'main']), git(src, ['rev-parse', 'HEAD']));
    git(path.dirname(src), ['clone', '-q', '-o', 'origin', '--no-local', '--filter=blob:none', '--no-checkout', src, clone]);
    const missing = () => spawnSync('git', ['cat-file', '-e', `${tip}:a.txt`], { cwd: clone, windowsHide: true, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).status !== 0;
    assert.deepEqual([missing(), probe.cleanMergeParent(clone, merge, card), missing()], [true, undefined, true], 'the base blob is missing, gives no parent, and stays missing');
    // T0-GIT-OFFLINE-DEFAULT acceptance 2 [R2]: two reads that had no wrapper; the explicit sync still reaches the remote.
    assert.throws(() => probe.numstat(clone, card), GitProbeError);
    assert.deepEqual([probe.changedSince(clone, `${card}^`, card, merge), missing(), probe.fetchBase(clone, 'main').exitCode], [undefined, true, 0]);
  });
});

describe('T0-TIMEOUT-SHIP-READS acceptance 4: a GitProbe call through must that timed out with exit 0 throws, whatever it printed [R3] [R4]', () => {
  const late = (stdout: string): Partial<ExecReceipt> => ({ exitCode: 0, timedOut: true, stdout, stderr: 'killed' });
  const rows: Array<[string, string, string, (p: GitProbe) => unknown]> = [
    ['worktrees', 'git worktree list --porcelain', PORCELAIN, (p) => p.worktrees(`${D}/repo`)],
    ['head', 'git rev-parse --verify HEAD', `${'1'.repeat(40)}\n`, (p) => p.head(`${D}/repo`)],
    ['ignored', 'git status --porcelain=v1 --ignored', '!! node_modules/\n', (p) => p.ignored(`${D}/repo`)],
    ['status', 'git status --porcelain=v1 --untracked-files=all', ' M a.ts\n', (p) => p.status(`${D}/repo`)],
    ['commonDir', 'git rev-parse --git-common-dir', '.git\n', (p) => p.commonDir(`${D}/repo`)],
    ['numstat', 'git diff --numstat', '1\t2\ta.ts\n', (p) => p.numstat(`${D}/repo`, 'main')],
    ['pinCandidate', 'git -c core.hooksPath=/dev/null update-ref', '', (p) => p.pinCandidate(`${D}/repo`, '1'.repeat(40))],
  ];
  for (const [method, key, stdout, call] of rows) {
    it(`${method} throws GitProbeError with the receipt of its timed-out call and failed (timed out)`, () => {
      const scripted = scriptedRunner({ 'git config --null --name-only': { exitCode: 1 }, [key]: late(stdout) });
      let last: ExecReceipt | undefined;
      const probe = new GitProbe((cmd, args, o) => (last = scripted(cmd, args, o)));
      assert.throws(() => call(probe), (e: unknown) => {
        assert.ok(e instanceof GitProbeError, String(e));
        assert.deepEqual([e.receipt === last, ['git', ...e.receipt.args].join(' ').startsWith(key), e.message.endsWith(' failed (timed out): killed')], [true, true, true], e.message);
        return true;
      });
    });
  }
});

describe('T0-TIMEOUT-PROBES-GIT: a timed-out read fails as a failed read of its method, whatever its exit code [R1] [R2] [R3] [R4] [R5]', () => {
  const OID = '1'.repeat(40);
  const late = (exitCode: number, stdout = ''): Partial<ExecReceipt> => ({ exitCode, timedOut: true, stdout, stderr: 'killed' });
  const recorded = (script: Record<string, Partial<ExecReceipt>>) => {
    const calls: ExecReceipt[] = [];
    const scripted = scriptedRunner(script);
    return { calls, probe: new GitProbe((cmd, args, o) => { const r = scripted(cmd, args, o); calls.push(r); return r; }) };
  };
  const throwing: Array<[string, string, Partial<ExecReceipt>, (p: GitProbe) => unknown]> = [
    ['commitOf with exit 0 and an oid', 'git rev-parse --verify --quiet', late(0, `${OID}\n`), (p) => p.commitOf(`${D}/repo`, 'refs/heads/main')],
    ['commitOf with exit 1', 'git rev-parse --verify --quiet', late(1), (p) => p.commitOf(`${D}/repo`, 'refs/heads/main')],
    ['divergence with exit 0 and 2\t3', 'git rev-list --left-right --count', late(0, '2\t3\n'), (p) => p.divergence(`${D}/repo`, 'refs/remotes/origin/main')],
    ['changedPaths with exit 0 and a.ts', 'git diff --name-only -z', late(0, 'a.ts\u0000'), (p) => p.changedPaths(`${D}/repo`, 'base')],
  ];
  for (const [name, key, receipt, call] of throwing) {
    it(`${name}: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]`, () => {
      const { calls, probe } = recorded({ [key]: receipt });
      assert.throws(() => call(probe), (e: unknown) => {
        assert.ok(e instanceof GitProbeError, String(e));
        assert.deepEqual([e.receipt === calls[0], calls.length, e.message.endsWith(' failed (timed out): killed')], [true, 1, true], e.message);
        return true;
      });
    });
  }
  for (const [name, receipt] of [['exit 1', late(1)], ['exit 0 and hook.x.event', late(0, 'hook.x.event\u0000')]] as const) {
    it(`noHookOptions with a git config read timed out with ${name}: throws git config failed (timed out) (acceptance 2) [R1]`, () => {
      assert.throws(() => noHookOptions(`${D}/repo`, scriptedRunner({ 'git config --null --name-only': receipt })), /^Error: git config failed \(timed out\)/);
    });
  }
  const unanswered: Array<[string, string, Partial<ExecReceipt>, (p: GitProbe) => unknown, unknown]> = [
    ['contains with exit 0', 'git merge-base --is-ancestor', late(0), (p) => p.contains(`${D}/repo`, 'refs/remotes/origin/main', OID), undefined],
    ['contains with exit 1', 'git merge-base --is-ancestor', late(1), (p) => p.contains(`${D}/repo`, 'refs/remotes/origin/main', OID), undefined],
    ['objectType with commit', 'git cat-file -t', late(0, 'commit\n'), (p) => p.objectType(`${D}/repo`, OID), undefined],
    ['treeOf with an oid', 'git rev-parse', late(0, `${OID}\n`), (p) => p.treeOf(`${D}/repo`, OID), undefined],
    ['lastCommitOf with an oid', 'git --literal-pathspecs log', late(0, `${OID}\n`), (p) => p.lastCommitOf(`${D}/repo`, 'HEAD', 'a.ts'), undefined],
    ['changedBetween with a.ts', 'git --literal-pathspecs diff', late(0, 'a.ts\u0000'), (p) => p.changedBetween(`${D}/repo`, 'base', 'HEAD', ['a.ts']), undefined],
    ['commitFiles with one commit record', 'git log -z', late(0, '\u0000Sfeat: x\u0000\nsrc/a.ts\u0000'), (p) => p.commitFiles(`${D}/repo`, 'HEAD'), []],
  ];
  for (const [name, key, receipt, call, expected] of unanswered) {
    it(`${name}: a timed-out read is no answer (acceptance 3) [R3] [R4]`, () => assert.deepEqual(call(recorded({ [key]: receipt }).probe), expected));
  }
  for (const [name, email] of [['exit 0 and an address', late(0, 'approver@example.com\n')], ['exit 1', late(1)]] as const) {
    it(`userIdentity with user.email timed out with ${name}: undefined after one git call (acceptance 4) [R5]`, () => {
      const { calls, probe } = recorded({ 'git config user.email': email, 'git config user.name': { stdout: 'Approver Name\n' } });
      assert.deepEqual([probe.userIdentity(`${D}/repo`), calls.length], [undefined, 1]);
    });
  }
});

describe('GitProbe.fileAt (card T0-CLOSE-RUN-RECORDS)', () => {
  it('returns every byte git cat-file blob prints for <ref>:<file>, and undefined when git fails (acceptance 9) [R6]', () => {
    const offline: unknown[] = [];
    const script = scriptedRunner({ 'git cat-file blob HEAD:specs/tasks/a.md': { stdout: '  ---\r\nstatus: todo\n\n' } });
    const printed = new GitProbe((c, a, o) => (offline.push(o?.env?.['GIT_NO_LAZY_FETCH'], o?.env?.['GIT_ALLOW_PROTOCOL']), script(c, a, o)));
    assert.deepEqual([printed.fileAt(`${D}/repo`, 'HEAD', 'specs/tasks/a.md'), offline], ['  ---\r\nstatus: todo\n\n', ['1', '']]);
    const failing = new GitProbe(scriptedRunner({ 'git cat-file blob HEAD:specs/tasks/a.md': { exitCode: 128, stdout: 'partial', stderr: 'fatal: path not in HEAD' } }));
    assert.equal(failing.fileAt(`${D}/repo`, 'HEAD', 'specs/tasks/a.md'), undefined);
  });
  it('fetches no blob that a partial clone lacks (R3 decision 1) [R6]', (t) => {
    const src = tmpDir('aidlc-partial-'), clone = `${src}-clone`;
    t.after(() => [src, clone].forEach((dir) => rmSync(dir, { recursive: true, force: true })));
    writeFileSync(path.join(src, 'a.txt'), 'card\n', 'utf8');
    for (const args of [['init', '-q', '-b', 'main'], ['config', 'uploadpack.allowFilter', 'true'], ['add', 'a.txt'], ['commit', '-qm', 'base']]) git(src, args);
    git(path.dirname(src), ['clone', '-q', '--no-local', '--filter=blob:none', '--no-checkout', src, clone]);
    const missing = () => spawnSync('git', ['cat-file', '-e', 'HEAD:a.txt'], { cwd: clone, windowsHide: true, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).status !== 0;
    assert.deepEqual([missing(), new GitProbe().fileAt(clone, 'HEAD', 'a.txt'), missing()], [true, undefined, true], 'the blob is missing, gives no text, and stays missing');
  });
});

describe('GitProbe.fileAtMergeBase (card T1-REVIEW-POLICY-PIN)', () => {
  it('T1-REVIEW-POLICY-PIN acceptance 1: fileAtMergeBase returns the file of the merge base, which a base sync moves [R1] [R2]', (t) => {
    const repo = tmpDir('aidlc-policy-pin-');
    t.after(() => rmSync(repo, { recursive: true, force: true }));
    const commit = (text: string) => {
      writeFileSync(path.join(repo, 'REVIEW.md'), text, 'utf8');
      git(repo, ['add', '-A']);
      git(repo, ['commit', '-qm', text.trim()]);
    };
    git(repo, ['init', '-q', '-b', 'main']);
    mkdirSync(path.join(repo, 'REVIEW.dir'));
    writeFileSync(path.join(repo, 'REVIEW.dir', 'x'), 'x\n', 'utf8');
    commit('base\n');
    git(repo, ['checkout', '-q', '-b', 'card']);
    commit('candidate\n');
    git(repo, ['checkout', '-q', 'main']);
    commit('later\n');
    // The base sync keeps the card's own REVIEW.md; the working tree holds an uncommitted one.
    git(repo, ['checkout', '-q', '-b', 'synced', 'card']);
    git(repo, ['merge', '-q', '--no-edit', '-X', 'ours', 'main']);
    writeFileSync(path.join(repo, 'REVIEW.md'), 'uncommitted\n', 'utf8');
    const probe = new GitProbe();
    assert.deepEqual([probe.fileAtMergeBase(repo, 'main', 'card', 'REVIEW.md'), probe.fileAtMergeBase(repo, 'main', 'synced', 'REVIEW.md'), probe.fileAtMergeBase(repo, 'main', 'card', 'MISSING.md'), probe.fileAtMergeBase(repo, 'main', 'card', 'REVIEW.dir')], ['base\n', 'later\n', undefined, undefined]);
    assert.throws(() => probe.fileAtMergeBase(repo, 'main', 'no-such-ref', 'REVIEW.md'), GitProbeError);
    const offline: unknown[] = [];
    const recording = new GitProbe((c, a, o) => (offline.push([o?.env?.['GIT_NO_LAZY_FETCH'], o?.env?.['GIT_ALLOW_PROTOCOL']]), runSync(c, a, o)));
    assert.deepEqual([recording.fileAtMergeBase(repo, 'main', 'card', 'REVIEW.md'), offline], ['base\n', [['1', ''], ['1', ''], ['1', '']]], 'each read takes no lazy fetch and no transport');
  });
});

describe('T0-TEST-GIT-ENV-ISOLATION: the shared git helper works in the repository of its cwd, whatever GIT_ name the parent holds (issue 1227)', () => {
  const index = (repo: string) => path.join(repo, '.git', 'index');
  const rows: Array<[string, (outer: string) => Record<string, string>]> = [
    ['(a) GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE and GIT_AUTHOR_NAME', (outer) => ({ GIT_DIR: path.join(outer, '.git'), GIT_WORK_TREE: outer, GIT_INDEX_FILE: index(outer), GIT_AUTHOR_NAME: 'hook' })],
    ['(b) GIT_INDEX_FILE alone', (outer) => ({ GIT_INDEX_FILE: index(outer) })],
    ['(c) git_dir and Git_Index_File (git for Windows reads them)', (outer) => ({ git_dir: path.join(outer, '.git'), Git_Index_File: index(outer) })],
  ];
  for (const [label, names] of rows) {
    it(`acceptance 2 to 4, row ${label}: git stages and commits as t in the repository of its cwd; process.env and the outer index stay unchanged [R1] [R2]`, (t) => {
      const dir = tmpDir('aidlc-git-env-'), outer = path.join(dir, 'outer'), inner = path.join(dir, 'inner');
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      for (const repo of [outer, inner]) {
        git(dir, ['init', '-q', repo]);
        writeFileSync(path.join(repo, 'fixture.txt'), repo);
      }
      writeFileSync(path.join(outer, 'outer.txt'), 'outer');
      git(outer, ['add', 'outer.txt']);
      const staged = git(outer, ['ls-files', '--stage']), set = names(outer);
      const saved = Object.keys(set).map((name) => [name, process.env[name]] as const);
      try {
        Object.assign(process.env, set);
        git(inner, ['add', 'fixture.txt']);
        assert.deepEqual([path.resolve(git(inner, ['rev-parse', '--show-toplevel'])), git(inner, ['ls-files'])], [inner, 'fixture.txt']);
        git(inner, ['commit', '-qm', 'inner']);
        assert.equal(git(inner, ['log', '-1', '--format=%an']), 't', 'the commit has the fixed author');
        assert.deepEqual(Object.keys(set).map((name) => process.env[name]), Object.values(set), 'process.env still holds each name');
      } finally {
        for (const [name, value] of saved) if (value === undefined) delete process.env[name]; else process.env[name] = value;
      }
      assert.equal(git(outer, ['ls-files', '--stage']), staged, 'the outer index is unchanged');
    });
  }
});
