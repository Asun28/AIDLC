/**
 * Git evidence probes (plan v5 §5 probe table).
 *
 * - Worktree/owner: `git worktree list --porcelain`; a directory name alone never establishes
 *   ownership.
 * - Candidate: HEAD + `git status --porcelain=v1 --untracked-files=all`; dirty/untracked inputs
 *   require more than a commit SHA.
 * - Base: explicit refresh and `git rev-list --left-right --count <base>...HEAD`.
 */
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { nulList, nulRecords } from '../core/parse-guard.ts';
import { ok, runSync, type ExecReceipt, type SyncRunner } from './exec.ts';

export interface WorktreeEntry {
  path: string;
  head?: string;
  branch?: string;
  bare?: boolean;
  detached?: boolean;
  locked?: boolean;
  prunable?: boolean;
}

/** One line of process output, for a message. */
export const oneLine = (text: string) => text.trim().replace(/\s+/g, ' ');

/**
 * The doctor value for the first line of `git --version` (card T1-GIT-MIN-VERSION): the line as given for 2.45 or newer, the
 * line marked UNSUPPORTED for an older version, UNREADABLE for a line that names none, MISSING for no line. Nothing decides from it.
 */
export function gitVersionLine(firstLine: string | undefined): string {
  if (firstLine === undefined) return 'MISSING';
  const version = /^git version (\d+)\.(\d+)/.exec(firstLine);
  if (!version) return `UNREADABLE: ${JSON.stringify(firstLine)} names no git version; aidlc needs git 2.45 or newer`;
  const [major, minor] = [Number(version[1]), Number(version[2])];
  return major > 2 || (major === 2 && minor >= 45) ? firstLine : `${firstLine} (UNSUPPORTED: aidlc needs git 2.45 or newer)`;
}

/**
 * The `-c` options that turn every hook off for one command and change no config file. `core.hooksPath` covers a hooks
 * directory; a hook defined by `hook.<name>.event` (git 2.54 and later) still runs under it, so each one is disabled by name.
 * A timed-out read throws, whatever its exit code (card T0-TIMEOUT-PROBES-GIT). The read runs with `LC_ALL=C`, so `.*` matches
 * any byte. A name with U+FFFD throws: no argument can carry a byte that is not UTF-8 (card T0-CLEANUP-LEFTOVER-BYTES).
 */
export function noHookOptions(root: string, git: SyncRunner): string[] {
  const named = git('git', ['config', '--null', '--name-only', '--get-regexp', '^hook\\..*\\.event$'], { cwd: root, env: { ...process.env, LC_ALL: 'C' } });
  if (named.timedOut || (named.exitCode !== 0 && named.exitCode !== 1)) throw new Error(`git config failed${named.timedOut ? ' (timed out)' : ''}: ${oneLine(named.stderr)}`);
  const keys = nulList(named.stdout);
  const unnamed = keys.find((key) => key.includes('='));
  if (unnamed !== undefined) throw new Error(`git -c reads the first = as the end of the key, so it cannot disable the hook of ${unnamed}`);
  const lossy = keys.find((key) => key.includes('\uFFFD'));
  if (lossy !== undefined) throw new Error(`no argument holds a byte that is not UTF-8, so git -c cannot disable the hook of ${lossy}`);
  return ['-c', 'core.hooksPath=/dev/null', ...keys.flatMap((key) => ['-c', `${key.slice(0, -'.event'.length)}.enabled=false`])];
}

/** Paths compared as the OS compares them: resolved, and without letter case on Windows. */
export const samePath = (a: string, b: string): boolean => {
  const norm = (p: string) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
  return norm(a) === norm(b);
};

/** `git worktree add --detach <checkout> <ref>` through the caller's step, which decides where git runs; its result or throw reaches the caller. */
export function addTemporaryCheckout<R>(step: (args: string[]) => R, checkout: string, ref: string): R {
  return step(['worktree', 'add', '--detach', checkout, ref]);
}

/**
 * Remove `<holder>/checkout`: `worktree remove --force`, `deleteDir(holder)`, `worktree prune` when the remove did not exit 0,
 * then `worktree list --porcelain`. A step or `deleteDir` that throws counts as failed and the rest still run. True only when
 * the holder is gone, the remove or the prune exited 0, and the listing exited 0 without naming the checkout.
 */
export async function removeTemporaryCheckout(step: (args: string[]) => ExecReceipt | undefined, holder: string, deleteDir: (dir: string) => void | Promise<void>): Promise<boolean> {
  const checkout = path.join(holder, 'checkout');
  const attempt = (args: string[]): ExecReceipt | undefined => { try { return step(args); } catch { return undefined; } };
  const removed = attempt(['worktree', 'remove', '--force', checkout]);
  // The async wrapper calls deleteDir at once and turns its throw into a rejection; the holder check below reports either.
  await (async () => deleteDir(holder))().catch(() => undefined);
  const pruned = removed?.exitCode === 0 || attempt(['worktree', 'prune'])?.exitCode === 0;
  const listed = attempt(['worktree', 'list', '--porcelain']);
  const named = !listed || listed.exitCode !== 0 || listed.stdout.split(/\r?\n/).some((l) => l.startsWith('worktree ') && samePath(l.slice('worktree '.length), checkout));
  return !existsSync(holder) && pruned && !named;
}

/** The ref that keeps a commit R3 decided on, whatever happens to its branch. */
export const candidatePinRef = (sha: string): string => `refs/aidlc/candidates/${sha}`;

/** Paths `commitFiles` leaves out: what a card records about itself, which nearly every card changes. */
const NO_CODE_PATH = /^(CHANGELOG\.md$|docs\/|specs\/|plans\/|intent\/|evals\/)/;

/** Git for Windows reads and deletes a path past 260 characters only with this key (issue 1044); other builds ignore it. */
const LONG_PATHS = ['-c', 'core.longpaths=true'];

/** The ignored directories a leftover may hold and lose (card T0-CLEANUP-LEFTOVER-FINDINGS), matched on the whole last segment. */
const LEFTOVER_OUTPUT = new Set(['build', '.gradle', '.kotlin', '.review']);

/**
 * The rules of the `.gitignore` committed in directory `base` of a tree, rewritten for one exclude file read at the top (card
 * T0-CLEANUP-LEFTOVER-FINDINGS). A pattern with a slash before its end is anchored at `base`; any other matches at any depth
 * below `base`. As in git, a leading UTF-8 BOM, a CR before each line feed and at the end of the file, each line from its first
 * NUL and the trailing spaces no backslash escapes are dropped first. The rules of the root file (`base` `.`), comments and blank
 * lines stay as written apart from that. An empty negation is dropped. A rule that ends in a CR gets a second one, as git drops
 * one when it reads the exclude file. No rule holds a line feed, so `?` stands for each line feed of `base`: the caller limits the listing.
 * `base` and `text` hold one character per byte, as git compares bytes (card T0-CLEANUP-LEFTOVER-BYTES).
 */
function rootedRules(base: string, text: string): string[] {
  const at = base.replace(/[*?[\\]/g, '\\$&').replace(/\n/g, '?');
  return text.replace(/^\xEF\xBB\xBF/, '').split(/\r?\n|\r$/).map((raw) => {
    const line = raw.replace(/\0[\s\S]*/, '').replace(/^((?:[^\\]|\\[\s\S])*?) +$/, '$1');
    if (base === '.' || !line || line.startsWith('#')) return line;
    const bang = line.startsWith('!') ? '!' : '';
    const pattern = line.slice(bang.length);
    if (!pattern) return '';
    const anchored = pattern.replace(/\/$/, '').includes('/');
    return `${bang}/${at}/${anchored ? pattern.replace(/^\//, '') : `**/${pattern}`}`;
  }).map((rule) => rule.replace(/\r$/, '\r\r'));
}

export class GitProbe {
  readonly runner: SyncRunner;

  constructor(runner: SyncRunner = runSync) {
    this.runner = runner;
  }

  /**
   * GIT_OPTIONAL_LOCKS=0: a read such as `git status` does not write refreshed stat data back to the index, so it takes no
   * `index.lock` that a `git add` beside it would be refused on (issue 616). A lock a command needs is taken as before.
   */
  private git(cwd: string, args: string[]): ExecReceipt {
    return this.runner('git', args, { cwd, timeoutMs: 60_000, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
  }

  private must(cwd: string, args: string[]): string {
    const r = this.git(cwd, args);
    if (r.exitCode !== 0 || r.timedOut) throw new GitProbeError(args, r);
    return r.stdout.trim();
  }

  /** Keep `sha` with a ref named by the commit, every hook off; a second pin of the same commit changes nothing. Throws on a failure. */
  pinCandidate(cwd: string, sha: string): void {
    const git: SyncRunner = (command, args, options) => this.runner(command, args, { timeoutMs: 60_000, ...options });
    this.must(cwd, [...noHookOptions(cwd, git), 'update-ref', '--no-deref', candidatePinRef(sha), sha]);
  }

  worktrees(cwd: string): WorktreeEntry[] {
    const out = this.must(cwd, ['worktree', 'list', '--porcelain']);
    const entries: WorktreeEntry[] = [];
    let current: WorktreeEntry | undefined;
    for (const line of out.split(/\r?\n/)) {
      if (line.startsWith('worktree ')) {
        current = { path: path.resolve(line.slice(9).trim()) };
        entries.push(current);
      } else if (!current) continue;
      else if (line.startsWith('HEAD ')) current.head = line.slice(5).trim();
      else if (line.startsWith('branch ')) current.branch = line.slice(7).trim().replace(/^refs\/heads\//, '');
      else if (line === 'bare') current.bare = true;
      else if (line === 'detached') current.detached = true;
      else if (line.startsWith('locked')) current.locked = true;
      else if (line.startsWith('prunable')) current.prunable = true;
    }
    return entries;
  }

  /** Remove a linked worktree, node_modules included, so it gets longer than a probe. Git refuses one with modified or untracked files; the branch stays. */
  removeWorktree(mainRoot: string, worktree: string): void {
    const args = ['worktree', 'remove', worktree];
    const r = this.runner('git', [...LONG_PATHS, ...args], { cwd: mainRoot, timeoutMs: 300_000 });
    if (r.exitCode !== 0) throw new GitProbeError(args, r);
  }

  /**
   * Why `dir`, which git no longer lists as a worktree, is no copy of the tip of `branch` (card T0-CLEANUP-LEFTOVER-FINDINGS).
   * One finding when no ref under `refs/remotes/origin/` contains the tip; else `S <path>` for each gitlink path in `dir`,
   * `M <path>` for each changed tracked file, `?? <path>` for each untracked one, and `!! <path>` for each ignored path other
   * than a whole `LEFTOVER_OUTPUT` directory. A tracked file missing from `dir` is marked skip-worktree and is no finding.
   * Only the `.gitignore` files of the tip count: `info/exclude`, `core.excludesFile` and the files in `dir` do not. It writes
   * only `index` and `<index>.exclude`, with hooks, filter commands, a split index and lazy fetches off. Throws the `GitProbeError` of a failed git call.
   * Card T0-CLEANUP-LEFTOVER-PATHS: a relative `mainRoot`, `dir` or `index` is resolved from the process folder before any call.
   * Card T0-CLEANUP-LEFTOVER-BYTES: git output keeps its bytes through parsing, the exclude file and the update-index input, so the
   * runner must pass `encoding` on; each finding is then decoded as UTF-8. A filter driver name with U+FFFD throws, as `noHookOptions` does for a hook.
   */
  leftoverFindings(mainRoot: string, dir: string, branch: string, index: string): string[] {
    [mainRoot, dir, index] = [path.resolve(mainRoot), path.resolve(dir), path.resolve(index)];
    const env = { ...process.env, GIT_INDEX_FILE: index, GIT_NO_LAZY_FETCH: '1', LEFTOVER_NO_FILTER: '' };
    const read: SyncRunner = (command, args, options) => { const r = this.runner(command, args, { timeoutMs: 60_000, ...options }); if (r.timedOut || (r.exitCode !== 0 && r.exitCode !== 1)) throw new GitProbeError(args, r); return r; };
    const noHooks = noHookOptions(mainRoot, read);
    // Each configured filter command set empty, so none runs; git still applies its own end-of-line and encoding rules. `--config-env` reads the last = as the end of the key.
    const drivers = new Set(nulList(read('git', ['config', '-z', '--name-only', '--get-regexp', '^filter\\..*\\.(clean|smudge|process)$'], { cwd: mainRoot, env: { ...process.env, LC_ALL: 'C' } }).stdout).map((key) => key.slice('filter.'.length, key.lastIndexOf('.'))));
    const lossy = [...drivers].find((name) => name.includes('\uFFFD'));
    if (lossy !== undefined) throw new Error(`no argument holds a byte that is not UTF-8, so --config-env cannot disable the filter driver ${lossy}`);
    const noFilters = [...drivers].flatMap((name) => ['clean', 'smudge', 'process', 'required'].map((key) => `--config-env=filter.${name}.${key}=LEFTOVER_NO_FILTER`));
    const step = (args: string[], input?: string): string => {
      const r = this.runner('git', [...LONG_PATHS, ...noHooks, ...noFilters, '-c', 'core.splitIndex=false', '-c', 'core.fsmonitor=false', `--work-tree=${dir}`, ...args], { cwd: mainRoot, timeoutMs: 300_000, env, input, encoding: 'latin1' });
      if (!ok(r)) throw new GitProbeError(args, r);
      return r.stdout;
    };
    const tip = step(['rev-parse', '--verify', `refs/heads/${branch}^{commit}`]).trim();
    if (!step(['for-each-ref', '--count=1', '--contains', tip, 'refs/remotes/origin/']).trim()) {
      return [`no ref under refs/remotes/origin/ contains ${tip}, the tip of ${branch}`];
    }
    step(['read-tree', tip]);
    const missing = step(['ls-files', '-z', '--deleted']);
    if (missing) step(['update-index', '-z', '--skip-worktree', '--stdin'], missing);
    // Each entry is `<mode> <object> <stage>\t<path>`.
    const staged = nulList(step(['ls-files', '-z', '--stage'])).map((entry) => {
      const [mode = '', object = ''] = entry.slice(0, entry.indexOf('\t')).split(' ');
      return { mode, object, file: entry.slice(entry.indexOf('\t') + 1) };
    });
    // Regular files only, as git reads no linked `.gitignore`. Root first, deeper files later: the last matching rule wins, as in git.
    const ignoreFiles = staged.filter((e) => /^100/.test(e.mode) && path.posix.basename(e.file) === '.gitignore').sort((a, b) => a.file.split('/').length - b.file.split('/').length);
    const texts = ignoreFiles.map((e) => ({ base: path.posix.dirname(e.file), text: step(['cat-file', 'blob', e.object]) }));
    // Each directory with a line feed in its path gets its own listing, limited to it by `owner`. It reads the rules of
    // the directories without one and of itself and its parents, so a `?` for a line feed matches only it. The file starts with a blank line, so git drops no BOM of the first rule.
    const within = (p: string, scope: string) => scope === '.' || p === scope || p.startsWith(`${scope}/`);
    const scopes = ['.', ...new Set(texts.map((t) => t.base).filter((base) => base.includes('\n')))];
    const owner = (p: string) => scopes.filter((scope) => within(p, scope)).sort((a, b) => b.length - a.length)[0];
    const listings = scopes.map((scope) => {
      writeFileSync(`${index}.exclude`, `\n${texts.filter((t) => !t.base.includes('\n') || within(scope, t.base)).flatMap((t) => rootedRules(t.base, t.text)).join('\n')}\n`, 'latin1');
      const others = (more: string[]) => nulList(step(['ls-files', '-z', '--others', ...more, `--exclude-from=${index}.exclude`])).filter((p) => owner(p) === scope);
      return { untracked: others([]), ignored: others(['--ignored', '--directory']) };
    });
    // A gitlink that `--deleted` does not list exists in `dir`: git looks it up by its bytes, from the work tree.
    const gone = new Set(nulList(missing));
    const gitlinks = staged.filter((e) => e.mode === '160000' && !gone.has(e.file)).map((e) => `S ${e.file}`);
    const changed = nulList(step(['ls-files', '-z', '--modified'])).map((p) => `M ${p}`);
    const untracked = listings.flatMap((l) => l.untracked).map((p) => `?? ${p}`);
    const ignored = listings.flatMap((l) => l.ignored).filter((p) => !(p.endsWith('/') && LEFTOVER_OUTPUT.has(path.posix.basename(p))));
    return [...gitlinks, ...changed, ...untracked, ...ignored.map((p) => `!! ${p}`)].map((finding) => Buffer.from(finding, 'latin1').toString('utf8'));
  }

  /** Exact branch-ref and canonical path match; common dir must match the main checkout. */
  findWorktree(mainRoot: string, branch: string, expectedPath?: string): { entry?: WorktreeEntry; mismatch?: string } {
    const entries = this.worktrees(mainRoot);
    const byBranch = entries.filter((e) => e.branch === branch);
    if (byBranch.length === 0) return {};
    if (byBranch.length > 1) return { mismatch: `branch ${branch} is checked out in ${byBranch.length} worktrees` };
    const entry = byBranch[0]!;
    if (expectedPath && path.resolve(expectedPath).toLowerCase() !== entry.path.toLowerCase()) {
      return { entry, mismatch: `worktree for ${branch} is at ${entry.path}, expected ${path.resolve(expectedPath)}` };
    }
    return { entry };
  }

  head(cwd: string): string {
    return this.must(cwd, ['rev-parse', '--verify', 'HEAD']);
  }

  /** The git identity of the repository (card T0-APPROVER-IDENTITY): `user.email`, else `user.name`; a failed or blank read is unset; a timed-out read is unset and ends the lookup. */
  userIdentity(cwd: string): string | undefined {
    for (const key of ['user.email', 'user.name']) {
      const r = this.git(cwd, ['config', key]);
      if (r.timedOut) return undefined;
      const value = r.exitCode === 0 ? r.stdout.trim() : '';
      if (value) return value;
    }
    return undefined;
  }

  /** The ignored paths of the checkout, a directory as one entry with its slash: `status` leaves them out and `worktree remove` deletes them. */
  ignored(cwd: string): string[] {
    // `--untracked-files` is explicit because `status.showUntrackedFiles=no` also hides the ignored paths.
    const out = this.must(cwd, ['status', '--porcelain=v1', '--ignored', '--untracked-files=normal']);
    return out.split(/\r?\n/).filter((l) => l.startsWith('!! ')).map((l) => l.slice(3));
  }

  status(cwd: string): { dirty: boolean; entries: string[]; untracked: string[] } {
    const out = this.must(cwd, ['status', '--porcelain=v1', '--untracked-files=all']);
    const entries = out.split(/\r?\n/).filter((l) => l.length > 0);
    const untracked = entries.filter((l) => l.startsWith('??')).map((l) => l.slice(3));
    return { dirty: entries.length > 0, entries, untracked };
  }

  /**
   * Candidate digest binds HEAD to the working-tree status and any relevant input manifest. `entries` are the status entries
   * hashed into it, as `status` returns them (the first without the blank `must` trims), so a caller names the entries of
   * the same `git status` call that decided it.
   */
  candidate(cwd: string, inputManifest: string[] = []): { sha: string; dirty: boolean; untracked: string[]; entries: string[]; digest: string } {
    const sha = this.head(cwd);
    const st = this.status(cwd);
    const h = createHash('sha256').update(sha);
    for (const e of st.entries) h.update('\n' + e);
    for (const m of inputManifest) h.update('\nin:' + m);
    return { sha, dirty: st.dirty, untracked: st.untracked, entries: st.entries, digest: h.digest('hex') };
  }

  /** Resolve a fully-qualified base ref (remote first, then local), verified as a commit. */
  resolveBase(cwd: string, baseName: string, preferLocal = false): { ref: string; oid: string } | undefined {
    const name = baseName.replace(/^origin\//, '');
    const candidates = baseName.startsWith('origin/')
      ? [`refs/remotes/origin/${name}`]
      : preferLocal
        ? [`refs/heads/${name}`, `refs/remotes/origin/${name}`]
        : [`refs/remotes/origin/${name}`, `refs/heads/${name}`];
    for (const ref of candidates) {
      const r = this.git(cwd, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
      if (r.exitCode === 0 && r.stdout.trim()) return { ref, oid: r.stdout.trim() };
    }
    return undefined;
  }

  fetchBase(cwd: string, baseName: string): ExecReceipt {
    const name = baseName.replace(/^origin\//, '');
    return this.git(cwd, ['fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/${name}:refs/remotes/origin/${name}`]);
  }

  /** The commit a fully-qualified ref names: its oid, undefined when the ref is absent (exit 1), a GitProbeError for any other answer. */
  commitOf(cwd: string, ref: string): string | undefined {
    const args = ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`];
    const r = this.git(cwd, args);
    if (r.timedOut) throw new GitProbeError(args, r);
    if (r.exitCode === 0) return r.stdout.trim();
    if (r.exitCode === 1) return undefined;
    throw new GitProbeError(args, r);
  }

  /** `git rev-list --left-right --count <base>...<head>` -> [behind, ahead]; head defaults to HEAD. Output other than two counts is a GitProbeError, never zero. */
  divergence(cwd: string, baseRef: string, head = 'HEAD'): { behind: number; ahead: number } {
    const args = ['rev-list', '--left-right', '--count', `${baseRef}...${head}`];
    const r = this.git(cwd, args);
    const counts = ok(r) ? /^(\d+)\s+(\d+)$/.exec(r.stdout.trim()) : null;
    if (!counts) throw new GitProbeError(args, r);
    return { behind: Number(counts[1]), ahead: Number(counts[2]) };
  }

  /** Whether `base` contains `sha` (merge verification on the intended base); undefined when git cannot answer (a timed-out read, or an exit other than 0 or 1). */
  contains(cwd: string, baseRef: string, sha: string): boolean | undefined {
    const r = this.git(cwd, ['merge-base', '--is-ancestor', sha, baseRef]);
    return r.timedOut ? undefined : r.exitCode === 0 ? true : r.exitCode === 1 ? false : undefined;
  }

  /** `git cat-file -t <oid>`: the object type, or undefined when git cannot read the object (card T1-AUDIT-FACTS). */
  objectType(cwd: string, oid: string): string | undefined {
    return this.answer(cwd, ['cat-file', '-t', oid]);
  }

  /** `git rev-parse <oid>^{tree}`: the tree of a commit, or undefined when git cannot resolve it (card T1-AUDIT-FACTS). */
  treeOf(cwd: string, oid: string): string | undefined {
    return this.answer(cwd, ['rev-parse', `${oid}^{tree}`]);
  }

  /** The newest commit reachable from `tip` that changes `file`, read with literal pathspecs; undefined when git prints no id or fails. */
  lastCommitOf(cwd: string, tip: string, file: string): string | undefined {
    return this.answer(cwd, ['--literal-pathspecs', 'log', '-1', '--format=%H', tip, '--', file]) || undefined;
  }

  /** The names among `files` that differ between two commits (literal pathspecs; `-z`, `--no-renames` as `changedPaths`); undefined when git fails. */
  changedBetween(cwd: string, from: string, to: string, files: readonly string[]): string[] | undefined {
    if (files.length === 0) return [];
    const r = this.git(cwd, ['--literal-pathspecs', 'diff', '--name-only', '-z', '--no-renames', from, to, '--', ...files]);
    return ok(r) ? nulList(r.stdout) : undefined;
  }

  /**
   * The second parent of `sha` when `first` is its first parent and its tree is the one `git merge-tree --write-tree` builds for the
   * two with no conflict, so the merge holds no change of its own (card T0-BASE-SYNC-CLEAN-MERGE); else, or when git fails, undefined.
   * Its reads take no lazy fetch and no transport (R3 decision 1): a blob a partial clone lacks fails the merge, never a remote read.
   */
  cleanMergeParent(cwd: string, sha: string, first: string): string | undefined {
    const offline = new GitProbe((cmd, args, opts) => this.runner(cmd, args, { ...opts, env: { ...opts?.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } }));
    const [, one, two] = offline.answer(cwd, ['rev-list', '--parents', '-n', '1', sha])?.split(/\s+/) ?? [];
    if (one !== first || !two) return undefined;
    const merged = offline.answer(cwd, ['merge-tree', '--write-tree', one, two])?.split(/\r?\n/)[0];
    return merged && merged === offline.treeOf(cwd, sha) ? two : undefined;
  }

  /**
   * The oldest commit on the first-parent chain from `sha` that `first` does not reach, when each later commit of the chain changes
   * no name but `file` against its first parent (card T0-BASE-SYNC-CLEAN-MERGE-2); `sha` when the chain holds it alone. Else, or when
   * git fails, undefined. Its reads take no lazy fetch and no transport, as those of `cleanMergeParent`.
   */
  firstAfter(cwd: string, first: string, sha: string, file: string): string | undefined {
    const offline = new GitProbe((cmd, args, opts) => this.runner(cmd, args, { ...opts, env: { ...opts?.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } }));
    const oldest = offline.answer(cwd, ['rev-list', '--first-parent', `${first}..${sha}`])?.split(/\s+/).at(-1);
    if (!oldest) return undefined;
    const r = offline.git(cwd, ['log', '--first-parent', '--diff-merges=first-parent', '--no-renames', '--format=', '--name-only', '-z', `${oldest}..${sha}`]);
    return ok(r) && nulList(r.stdout).every((name) => name === file) ? oldest : undefined;
  }

  /** `git cat-file blob <ref>:<file>`: every byte git prints, or undefined when git fails or the commit holds no such file (card T0-CLOSE-RUN-RECORDS); no lazy fetch and no transport (R3 decision 1). */
  fileAt(cwd: string, ref: string, file: string): string | undefined {
    const r = this.runner('git', ['cat-file', 'blob', `${ref}:${file}`], { cwd, timeoutMs: 60_000, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } });
    return ok(r) ? r.stdout : undefined;
  }

  /** The text of `file` at the root of `git merge-base <base> <head>` (card T1-REVIEW-POLICY-PIN); undefined when that commit holds no blob there, a GitProbeError when git fails; no lazy fetch and no transport. */
  fileAtMergeBase(cwd: string, base: string, head: string, file: string): string | undefined {
    const read = (args: string[]): string => {
      const r = this.runner('git', args, { cwd, timeoutMs: 60_000, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } });
      if (!ok(r)) throw new GitProbeError(args, r);
      return r.stdout;
    };
    const [, type, oid] = /^\d+ (\S+) (\S+)\t/.exec(read(['ls-tree', '--full-tree', read(['merge-base', base, head]).trim(), '--', file])) ?? [];
    return type === 'blob' ? read(['cat-file', 'blob', oid!]) : undefined;
  }

  private answer(cwd: string, args: string[]): string | undefined {
    const r = this.git(cwd, args);
    return ok(r) ? r.stdout.trim() : undefined;
  }

  commonDir(cwd: string): string {
    return path.resolve(cwd, this.must(cwd, ['rev-parse', '--git-common-dir']));
  }

  /**
   * The paths HEAD changes against the base. `-z`: git never quotes or escapes a name; `--no-renames`: a renamed file is
   * listed by its source and its destination. The output is split on NUL and never trimmed, since a name may start with a space.
   */
  changedPaths(cwd: string, baseOid: string): string[] {
    const args = ['diff', '--name-only', '-z', `${baseOid}...HEAD`, '--no-renames'];
    const r = this.git(cwd, args);
    if (!ok(r)) throw new GitProbeError(args, r);
    return nulList(r.stdout);
  }

  /**
   * The files that the branch changed against `base` up to its commit `from`, where `to` holds them otherwise: the added and
   * removed lines since `from` as `--numstat` prints them (`-` for a binary file), and `gone` for one that `to` lacks, a
   * renamed one too. Undefined when `from` is no commit that `to` contains, or git fails: the result is evidence, never a fact to stop on.
   */
  changedSince(cwd: string, base: string, from: string, to: string): Array<{ path: string; added: string; removed: string; gone: boolean }> | undefined {
    const list = (...args: string[]): string[] | undefined => {
      const r = this.git(cwd, ['diff', '-z', '--no-renames', ...args, '--']);
      return ok(r) ? nulList(r.stdout) : undefined;
    };
    if (!ok(this.git(cwd, ['merge-base', '--is-ancestor', from, to]))) return undefined;
    const [own, gone, stat] = [list('--name-only', `${base}...${from}`), list('--name-only', '--diff-filter=D', from, to), list('--numstat', from, to)];
    if (!own || !gone || !stat) return undefined;
    return stat.map((line) => /^(\S+)\t(\S+)\t([^]+)$/.exec(line)!).filter(([, , , file]) => own.includes(file!)).map(([, added, removed, file]) => ({ path: file!, added: added!, removed: removed!, gone: gone.includes(file!) }));
  }

  /**
   * The subject and changed files of each first-parent commit reachable from `ref`, newest first, leaving out the paths
   * that hold no code. The list only helps to choose review rules, so a failed call returns no commits and stops no review.
   */
  commitFiles(cwd: string, ref: string): { subject: string; files: string[] }[] {
    try {
      // -z: git never quotes or escapes a name. %x00 frames each commit with a double NUL (nulRecords); S keeps an empty
      // subject a field. The first name of a commit follows one newline.
      const r = this.git(cwd, ['log', '-z', '--first-parent', '--no-renames', '--format=%x00S%s', '--name-only', ref, '--']);
      if (!ok(r)) return [];
      return nulRecords(r.stdout).map(([head = 'S', first, ...rest]) => {
        const names = first === undefined ? [] : [first.startsWith('\n') ? first.slice(1) : first, ...rest];
        return { subject: head.slice(1), files: names.filter((name) => !NO_CODE_PATH.test(name)) };
      });
    } catch {
      return [];
    }
  }

  numstat(cwd: string, baseOid: string): { added: number; deleted: number; files: number } {
    const out = this.must(cwd, ['diff', '--numstat', `${baseOid}...HEAD`]);
    let added = 0;
    let deleted = 0;
    let files = 0;
    for (const line of out.split(/\r?\n/)) {
      const m = line.match(/^(\d+|-)\s+(\d+|-)\s+/);
      if (!m) continue;
      files += 1;
      if (m[1] !== '-') added += Number(m[1]);
      if (m[2] !== '-') deleted += Number(m[2]);
    }
    return { added, deleted, files };
  }
}

export class GitProbeError extends Error {
  readonly receipt: ExecReceipt;
  constructor(args: string[], receipt: ExecReceipt) {
    super(`git ${args.join(' ')} failed (${receipt.timedOut ? 'timed out' : `exit ${receipt.exitCode}`}): ${receipt.stderr.trim() || receipt.stdout.trim()}`);
    this.receipt = receipt;
  }
}
