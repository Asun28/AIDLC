/**
 * `aidlc init`: lay the AI-native SDLC over a repository (playbook file layout + scaffold-
 * compatible card registry). Existing files are never overwritten unless `--force`; the
 * CLAUDE.md section, .gitignore entries and the hooks of .claude/settings.json or .claude/settings.local.json are merged.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { isUtf8 } from 'node:buffer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG_FILE, DEFAULT_CARDS_DIR, parseProjectConfig } from '../config.ts';
import { quotedText } from '../core/quoted-text.ts';

export interface InitOptions {
  target: string;
  force?: boolean;
  cardsDir?: string;
  shipPath?: 'scaffold' | 'github' | 'dry-run';
  dryRun?: boolean;
  /** Absolute path of the running CLI's `bin/aidlc-hook.js`; a target with no Node package gets a hook command that names it, in `.claude/settings.local.json`. */
  hookEntry?: string;
  /** `false` (`--no-hooks`): merge no hook entry into either settings file, leave the hooks already there unchanged and read no `.claude/settings.local.json`. */
  hooks?: boolean;
  /** `--profile <name>` (card T1-INIT-PROFILE): `templates/profiles/<name>.json`, laid over the template configuration. */
  profile?: string;
  /** `--reviewer-model <id>`: the model that replaces each `<reviewer-model>` string of the profile; needed with a profile, refused without one. */
  reviewerModel?: string;
}

export interface InitReport {
  created: string[];
  skipped: string[];
  merged: string[];
  templatesDir: string;
}

export function templatesDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [path.join(here, '..', '..', 'templates'), path.join(here, '..', 'templates'), path.join(process.cwd(), 'templates')];
  const hit = candidates.find((c) => existsSync(path.join(c, 'claude', 'settings.json')));
  if (!hit) throw new Error(`templates directory not found (looked in ${candidates.join(', ')})`);
  return hit;
}

const MARKER = '## AI-native SDLC (aidlc)';
/** Workflows that run `npm ci`, so they fail on every push of a repository with no `package.json`. */
const NODE_WORKFLOWS = new Set(['.github/workflows/aidlc-ci.yml', '.github/workflows/agent-evals.yml']);
/** Each workflow whose branch lists init extends with another base, and the branches those lists hold (cards T0-INIT-SCANNER-BASE, T0-INIT-AIDLC-CI-BASE). */
const BASE_WORKFLOWS = new Map([['.github/workflows/security-scanners.yml', ['main']], ['.github/workflows/aidlc-ci.yml', ['main', 'master']]]);
/** The files besides the `CLAUDE.md` section whose `specs/tasks/` names the card registry (card T0-INIT-CARDS-DIR-INSTRUCTIONS). */
const REGISTRY_FILES = new Set(['.claude/agents/implementer.md', '.claude/agents/planner.md', '.claude/agents/reviewer.md', 'plans/README.md', 'specs/README.md']);

/** Whether the target holds an entry other than `.git`. A target that does not exist yet holds none; any other listing failure stops init. */
function holdsContent(target: string): boolean {
  try {
    return readdirSync(target).some((name) => name !== '.git');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw err;
  }
}

/** A file of the target with one terminal line ending removed, so a second one stays and fails the checks; nothing when it cannot be read. */
function readOneLine(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8').replace(/\r?\n$/, '');
  } catch {
    return undefined;
  }
}

/**
 * A directory named by a `.git` or `commondir` file, resolved against `base`; empty for no value, for a second line, or
 * for a value starting with two separators, which on Windows can name a file on another host.
 */
function namedDir(base: string, value: string): string {
  return !value || /[\r\n]/.test(value) || /^[\\/]{2}/.test(value) ? '' : path.resolve(base, value);
}

/** The git directory of the target: `.git`, or the directory a `.git` file names on its `gitdir:` line. Empty when that line is unusable. */
function gitDirOf(target: string): string {
  const dotGit = path.join(target, '.git');
  const pointer = readOneLine(dotGit);
  if (pointer === undefined) return dotGit;
  return pointer.startsWith('gitdir: ') ? namedDir(target, pointer.slice('gitdir: '.length)) : '';
}

/** The common directory: `gitDir` itself, or the directory its `commondir` file names. Empty when that file is unusable. */
function commonDirOf(gitDir: string): string {
  const pointer = readOneLine(path.join(gitDir, 'commondir'));
  return pointer === undefined ? gitDir : namedDir(gitDir, pointer);
}

/** Whether a name read from a ref file can go into the config: `base` later reaches git arguments, so it cannot read as an option, and every part is one git accepts. */
function isBranchName(name: string): boolean {
  return /^[A-Za-z0-9._/-]+$/.test(name) && !name.startsWith('-') && !name.includes('..') && name.split('/').every((part) => part !== '' && !part.startsWith('.'));
}

/** The branch on the one line `ref: <prefix><name>` of a ref file; empty for any other content, or when it cannot be read. */
function branchIn(file: string, prefix: string): string {
  const line = readOneLine(file);
  if (!line?.startsWith(`ref: ${prefix}`)) return '';
  const name = line.slice('ref: '.length + prefix.length);
  return isBranchName(name) ? name : '';
}

/**
 * The remote default branch, else the current branch; empty when neither file gives a name. Reads ref files and starts no
 * process, since a `git` start can resolve to a program in the target and obeys `GIT_DIR` over its `-C` argument.
 */
function defaultBranch(target: string): string {
  const gitDir = gitDirOf(target);
  if (!gitDir) return '';
  const commonDir = commonDirOf(gitDir);
  const remote = commonDir ? branchIn(path.join(commonDir, 'refs', 'remotes', 'origin', 'HEAD'), 'refs/remotes/origin/') : '';
  return remote || branchIn(path.join(gitDir, 'HEAD'), 'refs/heads/');
}

/** The schema `base` of the config init keeps without `--force`, less one `origin/` (card T0-INIT-RETAINED-CONFIG-BASE): empty for no branch name; nothing for an unreadable or invalid file. */
function retainedBase(target: string): string | undefined {
  const parsed = parseProjectConfig(readOneLine(path.join(target, CONFIG_FILE)) ?? '');
  const name = parsed.ok ? parsed.config.base.replace(/^origin\//, '') : undefined;
  return name === undefined || isBranchName(name) ? name : '';
}

/** Where init writes the GitHub pull request template (card T0-PR-TEMPLATE). */
const PR_TEMPLATE_GITHUB = '.github/pull_request_template.md';

/**
 * Whether `target` holds a pull request template GitHub reads: an entry, file or directory, in the root, `docs/` or `.github/`
 * whose lower-case name is `pull_request_template` or starts with `pull_request_template.`.
 */
function holdsPullRequestTemplate(target: string): boolean {
  return ['', 'docs', '.github'].some((dir) => {
    const abs = path.join(target, dir);
    return existsSync(abs) && statSync(abs).isDirectory() && readdirSync(abs).some((name) => /^pull_request_template(\.|$)/.test(name.toLowerCase()));
  });
}

/** The profile with each `<reviewer-model>` string replaced, at any depth. */
function withModel(value: unknown, model: string): unknown {
  if (value === '<reviewer-model>') return model;
  if (Array.isArray(value)) return value.map((v) => withModel(v, model));
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withModel(v, model)]));
  return value;
}
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** `base` with `over` laid over it: two objects merge key by key; any other value of `over` replaces. */
function overlay(base: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = isObject(out[k]) && isObject(v) ? overlay(out[k], v) : v;
  return out;
}

/** `text` without the CR and LF characters that close it. The scan starts at the end and stops at the first other character. */
function withoutClosingLineEnds(text: string): string {
  let end = text.length;
  while (end > 0 && '\r\n'.includes(text.charAt(end - 1))) end--;
  return text.slice(0, end);
}

/** The profile of `options` with its model in place, or undefined; throws, before any write, for an unknown name or a missing or malformed model. */
function readProfile(tpl: string, options: InitOptions): Record<string, unknown> | undefined {
  const { profile, reviewerModel } = options;
  if (profile === undefined && reviewerModel !== undefined) throw new Error('--reviewer-model needs --profile');
  if (profile === undefined) return undefined;
  const dir = path.join(tpl, 'profiles');
  // The name reaches a path only after it passed the pattern, so it cannot name a file outside `dir`.
  const file = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(profile) ? path.join(dir, `${profile}.json`) : '';
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    const names = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -'.json'.length)).sort() : [];
    throw new Error(`unknown profile ${JSON.stringify(profile)}; profiles: ${names.join(', ')}`);
  }
  if (reviewerModel === undefined) throw new Error(`--profile ${profile} needs --reviewer-model <id>: the profile names no reviewer model`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@/-]*$/.test(reviewerModel)) throw new Error(`--reviewer-model <id> must start with a letter or digit and hold only letters, digits and the characters . _ : @ / - (got ${JSON.stringify(reviewerModel)})`);
  return withModel(JSON.parse(readFileSync(file, 'utf8')), reviewerModel) as Record<string, unknown>;
}

export function initProject(options: InitOptions): InitReport {
  const tpl = templatesDir();
  const profile = readProfile(tpl, options);
  const report: InitReport = { created: [], skipped: [], merged: [], templatesDir: tpl };
  const target = path.resolve(options.target);
  const cardsDir = options.cardsDir ?? DEFAULT_CARDS_DIR;
  // Each `specs/tasks/` of an instruction file names `cardsDir` with one trailing slash; a function, since a string would expand `$&`.
  const registry = (text: string) => text.replaceAll('specs/tasks/', () => `${cardsDir.replace(/[\\/]+$/, '')}/`);
  // Read once: the config names this base, and the workflows of `BASE_WORKFLOWS` cover it.
  const base = (options.force ? undefined : retainedBase(target)) ?? defaultBranch(target);
  // Read before the first write, since init itself creates entries.
  const nodeSkip = !holdsContent(target) ? undefined : existsSync(path.join(target, 'package.json')) ? nodeWorkflowGap(target) : 'no package.json';
  // `loadEvals` reads each top-level `.json` of `evals/` as a case, so a sample case can change the verdict of a suite there.
  const evalsDir = path.join(target, 'evals');
  const evalSuite = statSync(evalsDir, { throwIfNoEntry: false })?.isDirectory() === true && readdirSync(evalsDir).some((name) => name.endsWith('.json'));
  checkMergeInputs(target, options.hooks !== false);
  const write = (rel: string, content: string | Buffer, mode: 'create' | 'force' = 'create') => {
    const dest = path.join(target, rel);
    if (existsSync(dest) && !(options.force || mode === 'force')) {
      report.skipped.push(rel);
      return;
    }
    if (!options.dryRun) {
      mkdirSync(path.dirname(dest), { recursive: true });
      writeFileSync(dest, REGISTRY_FILES.has(rel) ? registry(content.toString()) : content);
    }
    report.created.push(rel);
  };
  const copyTree = (fromRel: string, toRel: string) => {
    const from = path.join(tpl, fromRel);
    if (!existsSync(from)) return;
    for (const name of readdirSync(from)) {
      const src = path.join(from, name);
      const rel = path.join(toRel, name).replace(/\\/g, '/');
      const listed = BASE_WORKFLOWS.get(rel);
      if (statSync(src).isDirectory()) copyTree(path.join(fromRel, name), path.join(toRel, name));
      else if (nodeSkip && NODE_WORKFLOWS.has(rel)) report.skipped.push(`${rel} (${nodeSkip})`);
      else if (listed && base && !listed.includes(base)) write(rel, readFileSync(src, 'utf8').replaceAll(`branches: [${listed.join(', ')}]`, `branches: [${[...listed, JSON.stringify(base)].join(', ')}]`));
      else if (evalSuite && rel === 'evals/example-regression.json') report.skipped.push(`${rel} (an eval suite exists)`);
      else if (rel !== '.claude/settings.json') write(rel, readFileSync(src));
    }
  };

  copyTree('claude/skills', '.claude/skills');
  copyTree('claude/agents', '.claude/agents');
  let ignored = false;
  const ignore = (localWired: boolean) => {
    ignored = true;
    const gi = path.join(target, '.gitignore');
    // Paths the loop writes into a checkout: state, the board mirror, and the R2/R3 verdicts and logs under the review checkout;
    // and the local settings file when it carries this machine's dispatcher command (card T1-INIT-HOOK-LOCAL).
    const need = ['.aidlc/', '_local/', '.review/', ...(localWired ? [LOCAL_SETTINGS] : [])];
    const current = existsSync(gi) ? readFileSync(gi, 'utf8') : '';
    const missing = need.filter((n) => !current.split(/\r?\n/).some((l) => l.trim() === n || l.trim() === n.replace(/\/$/, '')));
    if (missing.length) {
      if (!options.dryRun) writeFileSync(gi, (current ? withoutClosingLineEnds(current) + '\n' : '') + '# aidlc runtime state (never committed)\n' + missing.join('\n') + '\n');
      report.merged.push('.gitignore');
    }
  };
  // The ignore entry of the local file is written before the local file (R10), so a failed or stopped write leaves it ignored.
  mergeSettings(target, path.join(tpl, 'claude', 'settings.json'), report, options, () => ignore(true));
  write('REVIEW.md', readFileSync(path.join(tpl, 'REVIEW.md')));
  write('PR-TEMPLATE.md', readFileSync(path.join(tpl, 'PR-TEMPLATE.md')));
  write('bands.yaml', readFileSync(path.join(tpl, 'bands.yaml')));
  copyTree('intent', 'intent');
  for (const name of ['README.md', '_TEMPLATE.md']) {
    const src = path.join(tpl, 'specs', name);
    if (existsSync(src)) write(name === 'README.md' ? 'specs/README.md' : 'specs/_SPEC-TEMPLATE.md', readFileSync(src));
  }
  copyTree('plans', 'plans');
  write(`${cardsDir}/_TEMPLATE.md`, readFileSync(path.join(tpl, 'cards', '_TEMPLATE.md')));
  copyTree('evals', 'evals');
  copyTree('github/workflows', '.github/workflows');
  // With or without --force, a pull request template GitHub already reads stays the only one (card T0-PR-TEMPLATE).
  if (holdsPullRequestTemplate(target)) report.skipped.push(`${PR_TEMPLATE_GITHUB} (a pull request template exists)`);
  else write(PR_TEMPLATE_GITHUB, readFileSync(path.join(tpl, 'github', 'pull_request_template.md')));
  copyTree('docs', 'docs');
  // config
  const cfgSrc = path.join(tpl, 'aidlc.config.json');
  if (existsSync(cfgSrc)) {
    const parsed = JSON.parse(readFileSync(cfgSrc, 'utf8')) as Record<string, unknown>;
    const cfg = profile ? overlay(parsed, profile) : parsed;
    cfg['cardsDir'] = cardsDir;
    if (base) cfg['base'] = base;
    if (options.shipPath) cfg['shipPath'] = options.shipPath;
    write('aidlc.config.json', JSON.stringify(cfg, null, 2) + '\n');
  }
  write('aidlc.ops.example.json', readFileSync(path.join(tpl, 'aidlc.ops.example.json')));
  // CLAUDE.md section
  const section = registry(readFileSync(path.join(tpl, 'CLAUDE.aidlc.md'), 'utf8'));
  const claudeMd = path.join(target, 'CLAUDE.md');
  if (existsSync(claudeMd)) {
    const current = readFileSync(claudeMd, 'utf8');
    if (current.includes(MARKER)) report.skipped.push('CLAUDE.md (section present)');
    else {
      if (!options.dryRun) writeFileSync(claudeMd, withoutClosingLineEnds(current) + '\n\n' + section.trim() + '\n');
      report.merged.push('CLAUDE.md');
    }
  } else {
    write('CLAUDE.md', `# ${path.basename(target)}\n\n${section.trim()}\n`);
  }
  // .gitignore, when the settings merge did not write it
  if (!ignored) ignore(false);
  return report;
}

type HookEntry = { matcher?: string; hooks: Array<{ type: string; command: string; onFailure?: string }> };
type Settings = { permissions?: { deny?: string[]; allow?: string[] }; hooks?: Record<string, HookEntry[]> };

/** The template's portable dispatcher command; `init` swaps in a direct `node` entry when it can see one. */
const TEMPLATE_HOOK_COMMAND = 'npx --no-install aidlc hook auto';
/** Per-guard wiring from 0.1.0: three `npx` starts per tool call. Replaced by the one-process dispatcher. */
const LEGACY_HOOK_COMMAND = /\baidlc hook (production-gate|protect-paths|protect-tests|secrets-guard|verify-before-done|route-new-work)$/;
/** The `PreToolUse` matcher before PowerShell joined it. */
const OLD_PRE_TOOL_MATCHER = 'Bash|Edit|Write|MultiEdit';
/** The entry a local install starts, and the entry inside the aidlc repository, each relative to the project root. */
const LOCAL_HOOK_ENTRY = 'node_modules/aidlc/bin/aidlc-hook.js';
const OWN_HOOK_ENTRY = 'bin/aidlc-hook.js';
/**
 * The start of `entry` from the project root (card T0-HOOK-COMMAND-ROOT). Claude Code starts a hook in the session's current
 * directory and sets `CLAUDE_PROJECT_DIR`; the double quotes keep a root that holds a space in one argument.
 */
const rootedHookCommand = (entry: string): string => 'node "${CLAUDE_PROJECT_DIR}/' + entry + '"';
/** Every spelling of the dispatcher `resolveHookCommand` can write, and the two relative ones it wrote before it wrote the rooted ones. */
const DISPATCHER_COMMANDS = new Set([TEMPLATE_HOOK_COMMAND, `node ${LOCAL_HOOK_ENTRY}`, `node ${OWN_HOOK_ENTRY}`, rootedHookCommand(LOCAL_HOOK_ENTRY), rootedHookCommand(OWN_HOOK_ENTRY)]);
/**
 * The absolute spelling. An absolute path cannot be read as a Node option. The path holds no shell expansion or separator
 * character and no NUL, which no process argument can carry; `(` and `)` stay, for `C:/Program Files (x86)`. It does not
 * start `//` and holds no backslash, because on Windows either can name a file on another host, which even the file check of doctor would reach.
 */
const ABSOLUTE_DISPATCHER = /^node "(?=\/(?!\/)|[A-Za-z]:\/)[^"$`%&|<>^\\\0\r\n]*\/bin\/aidlc-hook\.js"$/;

/** Whether a settings value is the aidlc dispatcher in any spelling; only such a command is replaced, or read by doctor. The value comes from a parsed file, so it may not be a string. */
export function isDispatcherCommand(command: unknown): command is string {
  return typeof command === 'string' && (DISPATCHER_COMMANDS.has(command) || ABSOLUTE_DISPATCHER.test(command));
}

/**
 * Fastest hook command available in the target: a direct `node` start of the hook entry from the project root (no npx
 * resolution, no CLI module graph) when the package is installed locally or the target is aidlc itself;
 * a direct start of `hookEntry` when the target has no aidlc package at all, because the `npx` form exits 1 there
 * and a hook that exits 1 stops nothing; otherwise the portable `npx --no-install` form.
 */
export function resolveHookCommand(target: string, hookEntry?: string): string {
  if (existsSync(path.join(target, LOCAL_HOOK_ENTRY))) return rootedHookCommand(LOCAL_HOOK_ENTRY);
  const pkg = readPackage(target);
  if (pkg.name === 'aidlc') return existsSync(path.join(target, OWN_HOOK_ENTRY)) ? rootedHookCommand(OWN_HOOK_ENTRY) : TEMPLATE_HOOK_COMMAND;
  if (hookEntry && !holdsAidlc(pkg.dependencies) && !holdsAidlc(pkg.devDependencies)) {
    const direct = `node "${hookEntry.replace(/\\/g, '/')}"`;
    if (isDispatcherCommand(direct)) return direct;
  }
  return TEMPLATE_HOOK_COMMAND;
}

/** The value of `name` in `env`; on Windows, where variable names have no case, the first key equal to it without case. */
function envValue(env: Record<string, string | undefined>, name: string, platform: NodeJS.Platform): string | undefined {
  if (platform !== 'win32') return env[name];
  const key = Object.getOwnPropertyNames(env).find((k) => k.toUpperCase() === name);
  return key === undefined ? undefined : env[key];
}

/** Whether `p` names a regular file; a path that names nothing, or cannot be read, does not. */
function isRegularFile(p: string): boolean {
  try {
    return statSync(p, { throwIfNoEntry: false })?.isFile() ?? false;
  } catch {
    return false;
  }
}

/**
 * Whether a shell would find `aidlc` through PATH (card T0-INIT-CLI-PATH): a file `aidlc` in a listed directory, on Windows
 * `aidlc` with a PATHEXT extension. Empty entries are skipped, so the current directory is never searched by accident.
 */
export function aidlcOnPath(env: Record<string, string | undefined> = process.env, platform: NodeJS.Platform = process.platform, isFile: (p: string) => boolean = isRegularFile): boolean {
  const win = platform === 'win32';
  const dirs = (envValue(env, 'PATH', platform) ?? '').split(win ? ';' : ':').map((d) => (win ? d.replace(/^"(.*)"$/, '$1') : d)).filter((d) => d !== '');
  const names = win ? (envValue(env, 'PATHEXT', platform) || '.COM;.EXE;.BAT;.CMD').split(';').filter((e) => e !== '').map((e) => `aidlc${e.toLowerCase()}`) : ['aidlc'];
  const join = win ? path.win32.join : path.posix.join;
  return dirs.some((d) => names.some((n) => isFile(join(d, n))));
}

/** Characters a shell can expand inside double quotes, or that end the quote or a code span: the four the owner ruled on, a subset of those `ABSOLUTE_DISPATCHER` refuses. */
const SHELL_SPECIAL = /[$`%"]/;

/** What `init` prints about running the CLI; `command` is absent when no command can be printed safely. */
export type InitCli = { onPath: boolean; command?: string; note?: string };

/**
 * The command `init` names for running the CLI: `aidlc` when it is on PATH, else a direct `node` start of `entry` and a note
 * that says so. A path holding a character of `SHELL_SPECIAL` gets a plain-text note and no command, since a shell would
 * expand it or end the quote at it.
 */
export function initCli(entry: string, onPath: boolean): InitCli {
  if (onPath) return { onPath: true, command: 'aidlc' };
  const file = entry.replace(/\\/g, '/');
  const checkout = path.posix.dirname(path.posix.dirname(file));
  if (SHELL_SPECIAL.test(file)) return { onPath: false, note: `aidlc is not on PATH, and the path of this CLI holds $, a backtick, % or a double quote, which a shell can expand or end a quote at, so no command is printed: run node with bin/aidlc.js under the aidlc checkout at ${checkout}, quoted for your shell, or run npm link in that checkout to put aidlc on PATH` };
  return { onPath: false, command: `node "${file}"`, note: `aidlc is not on PATH: run each aidlc command as node "${file}" <command>, or run npm link in "${checkout}" to put aidlc on PATH` };
}

/** The last line of the text output of `init`: the doctor command in a code span, or a plain line when `cli` has no command. */
export function initNextLine(cli: InitCli): string {
  return cli.command === undefined ? 'next: review aidlc.config.json, then run doctor through node as the line above says' : `next: review aidlc.config.json, then \`${cli.command} doctor\``;
}

/** The target's `package.json`; a file that is absent or does not parse lists nothing. */
function readPackage(target: string): { name?: string; dependencies?: unknown; devDependencies?: unknown } {
  try {
    return JSON.parse(readFileSync(path.join(target, 'package.json'), 'utf8')) ?? {};
  } catch {
    return {};
  }
}

/** Why CI cannot run the Node workflows in a target with a `package.json`, or undefined when it can (card T0-INIT-CI-DEPENDENCY): both run `npm ci` and `npx --no-install aidlc`. */
function nodeWorkflowGap(target: string): string | undefined {
  const pkg = readPackage(target);
  if (pkg.name !== 'aidlc' && !holdsAidlc(pkg.dependencies) && !holdsAidlc(pkg.devDependencies)) return 'aidlc is not a dependency in package.json: run npm i -D github:Asun28/AIDLC, commit package.json and package-lock.json, then run aidlc init again';
  if (!['package-lock.json', 'npm-shrinkwrap.json'].some((name) => existsSync(path.join(target, name)))) return 'no package-lock.json: run npm install, commit package-lock.json, then run aidlc init again';
  return undefined;
}

/** Whether a dependency map holds the key `aidlc`, whatever its version; a value that is not an object lists nothing. */
function holdsAidlc(map: unknown): boolean {
  return typeof map === 'object' && map !== null && Object.hasOwn(map, 'aidlc');
}

/** Drop 0.1.0 per-guard hooks (superseded by the dispatcher) and any entry left empty by that. */
export function stripLegacyHooks(hooks: Record<string, HookEntry[]>): void {
  for (const [event, entries] of Object.entries(hooks)) {
    for (const entry of entries) entry.hooks = entry.hooks.filter((h) => !LEGACY_HOOK_COMMAND.test(h.command));
    hooks[event] = entries.filter((e) => e.hooks.length > 0);
  }
}

/** Take the dispatcher off an old-matcher entry, where it would run beside the new entry, and drop an entry left empty; a foreign hook stays. */
function moveOffOldMatcher(hooks: Record<string, HookEntry[]>): void {
  const entries = hooks['PreToolUse'];
  if (!entries) return;
  for (const entry of entries) if (entry.matcher === OLD_PRE_TOOL_MATCHER) entry.hooks = entry.hooks.filter((h) => !isDispatcherCommand(h.command));
  hooks['PreToolUse'] = entries.filter((e) => e.matcher !== OLD_PRE_TOOL_MATCHER || e.hooks.length > 0);
}

/**
 * The hooks of one event with `entry`'s dispatcher exactly once, in an entry of its matcher, where it already stands if it
 * does. Every other spelling and repeat comes off every entry of the event, and an entry left empty is dropped. The new
 * matcher covers every tool a guard reads, so no guard is lost. A foreign hook stays in its place. A kept dispatcher takes
 * the keys of the template handler, so a `PreToolUse` one gains `onFailure: block` (card T0-HOOK-START-BLOCK).
 */
function settleDispatcher(list: HookEntry[], entry: HookEntry): HookEntry[] {
  const isHome = (e: HookEntry) => (e.matcher ?? '') === (entry.matcher ?? '');
  for (const h of entry.hooks) {
    let held = false;
    for (const e of list) {
      e.hooks = e.hooks.filter((x) => {
        if (!isDispatcherCommand(x.command)) return true;
        const keep = !held && isHome(e) && x.command === h.command;
        held ||= keep;
        if (keep) Object.assign(x, h);
        return keep;
      });
    }
    if (held) continue;
    const home = list.find(isHome);
    if (home) home.hooks.push(h);
    else list.push({ ...entry, hooks: [h] });
  }
  return list.filter((e) => e.hooks.length > 0);
}

/** Whether any hook of any event is a dispatcher. */
function holdsDispatcher(hooks: Record<string, HookEntry[]>): boolean {
  return Object.values(hooks).some((entries) => entries.some((e) => e.hooks.some((h) => isDispatcherCommand(h.command))));
}

/** Remove every dispatcher from every entry, then drop each entry left with no hook and each event left with no entry; a foreign hook keeps its place. */
function removeDispatchers(hooks: Record<string, HookEntry[]>): void {
  for (const [event, entries] of Object.entries(hooks)) {
    for (const entry of entries) entry.hooks = entry.hooks.filter((h) => !isDispatcherCommand(h.command));
    const kept = entries.filter((e) => e.hooks.length > 0);
    if (kept.length > 0) hooks[event] = kept;
    else delete hooks[event];
  }
}

/** Settle the dispatcher of each `incoming` entry into `hooks`, one event at a time. */
function settleAll(hooks: Record<string, HookEntry[]>, incoming: Record<string, HookEntry[]>): void {
  for (const [event, entries] of Object.entries(incoming)) {
    let list = hooks[event] ?? [];
    for (const entry of entries) list = settleDispatcher(list, entry);
    hooks[event] = list;
  }
}

const LOCAL_SETTINGS = '.claude/settings.local.json';

/** A settings file parsed as an object; `undefined` when the file is absent. */
function readSettingsObject(file: string, rel: string): (Settings & Record<string, unknown>) | undefined {
  if (!existsSync(file)) return undefined;
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error(`${rel} is not a JSON object`);
  return parsed as Settings & Record<string, unknown>;
}

/** Checks each file init merges into, before the first write. */
function checkMergeInputs(target: string, hooks: boolean): void {
  const refuse = (rel: string, reason: string, step = 'correct it', Kind: ErrorConstructor = TypeError): never => {
    throw new Kind(`${rel} ${reason}. init wrote nothing: ${step}, then run aidlc init again`);
  };
  const text = (rel: string): string | undefined => {
    const file = path.join(target, rel);
    // Not the target of a link: a link to a missing file fails in the read.
    if (!lstatSync(file, { throwIfNoEntry: false })) return undefined;
    const bytes = readFileSync(file);
    const decoded = bytes.toString('utf8');
    // Written back, bytes that are not UTF-8 become U+FFFD. UTF-16 without a byte order mark can be valid UTF-8. A CLAUDE.md that holds the section is not written.
    const reason = bytes.includes(0) ? 'holds a NUL byte, as UTF-16 text does' : isUtf8(bytes) ? undefined : 'is not UTF-8 text';
    if (reason && !(rel === 'CLAUDE.md' && decoded.includes(MARKER))) refuse(rel, reason, 'save it as UTF-8 text with no NUL byte', Error);
    return decoded;
  };
  const settings = (rel: string): void => {
    const json = text(rel);
    if (json === undefined) return;
    let parsed: unknown;
    // Only the position: the message of Node can quote the file, which can hold a secret.
    try { parsed = JSON.parse(json); } catch (err) { refuse(rel, `is not JSON${/ at position \d+ \(line \d+ column \d+\)$/.exec((err as Error).message)?.[0] ?? ''}`, 'save it as JSON with no comment and no byte order mark', SyntaxError); }
    if (!isObject(parsed)) return refuse(rel, 'is not a JSON object');
    // What the merge reads: the deny list of the shared file and, unless --no-hooks is given, each hook of each event.
    const permissions = rel === LOCAL_SETTINGS ? {} : (parsed['permissions'] ?? {});
    if (!isObject(permissions)) return refuse(rel, 'has a permissions value that is not an object');
    if (!Array.isArray(permissions['deny'] ?? [])) refuse(rel, 'has a permissions.deny that is not a list');
    const events = hooks ? (parsed['hooks'] ?? {}) : {};
    if (!isObject(events)) return refuse(rel, 'has a hooks value that is not an object');
    const isEntry = (e: unknown) => isObject(e) && Array.isArray(e['hooks']) && e['hooks'].every((h) => isObject(h) && ['string', 'undefined'].includes(typeof h['command']));
    for (const [event, list] of Object.entries(events)) if (!Array.isArray(list) || !list.every(isEntry)) refuse(rel, `needs at hooks[${quotedText(event)}] a list of entries, each with a hooks list of objects whose command is text`);
  };
  for (const rel of ['CLAUDE.md', '.gitignore']) text(rel);
  settings('.claude/settings.json');
  if (hooks) settings(LOCAL_SETTINGS);
  // Two names of one file: a merge would break the form of the other or lose what it added. With --no-hooks the local file is compared and not read.
  const names = new Map<string, string>();
  for (const rel of ['CLAUDE.md', '.gitignore', '.claude/settings.json', LOCAL_SETTINGS]) {
    const file = path.join(target, rel);
    if (!existsSync(file)) continue;
    const { dev, ino } = statSync(file, { bigint: true });
    const other = names.get(`${dev}:${ino}`);
    // An `ino` of 0 proves nothing.
    if (other && ino !== 0n) refuse(rel, `is one file with ${other} through a link`, 'give each its own file');
    names.set(`${dev}:${ino}`, rel);
  }
}

/**
 * Merge the template's permissions and hooks into `.claude/settings.json`. An absolute dispatcher command names a path on
 * this machine only (card T1-INIT-HOOK-LOCAL), so its hook entries go to `.claude/settings.local.json` and the shared file
 * keeps no dispatcher. Any other command goes to the shared file as before, and a dispatcher left in the local file is
 * removed. Both files are read and parsed before either is written. `beforeLocal` runs just before the local file is written with the
 * dispatcher, after the shared file.
 */
function mergeSettings(target: string, src: string, report: InitReport, options: InitOptions, beforeLocal: () => void): void {
  const dest = path.join(target, '.claude', 'settings.json');
  const localDest = path.join(target, LOCAL_SETTINGS);
  const incoming = JSON.parse(readFileSync(src, 'utf8')) as Settings;
  if (options.hooks === false) delete incoming.hooks;
  const hookCommand = resolveHookCommand(target, options.hookEntry);
  for (const entries of Object.values(incoming.hooks ?? {})) for (const entry of entries) for (const h of entry.hooks) if (h.command === TEMPLATE_HOOK_COMMAND) h.command = hookCommand;
  const local = options.hooks !== false && ABSOLUTE_DISPATCHER.test(hookCommand);
  const localHooks = local ? incoming.hooks : undefined;
  if (local) delete incoming.hooks;
  const existing = existsSync(dest) ? (JSON.parse(readFileSync(dest, 'utf8')) as Settings & Record<string, unknown>) : undefined;
  const localExisting = options.hooks === false ? undefined : readSettingsObject(localDest, LOCAL_SETTINGS);
  // Each settings file is written in place with one write of its whole text, as main writes `.claude/settings.json` (R11).
  const writeJson = (file: string, rel: string, value: unknown, list: string[]) => {
    if (!options.dryRun) {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
    }
    list.push(rel);
  };

  if (existing === undefined) writeJson(dest, '.claude/settings.json', incoming, report.created);
  else {
    const deny = new Set([...(existing.permissions?.deny ?? []), ...(incoming.permissions?.deny ?? [])]);
    existing.permissions = { ...(existing.permissions ?? {}), deny: [...deny] };
    if (options.hooks !== false && (!local || Object.hasOwn(existing, 'hooks'))) {
      existing.hooks = existing.hooks ?? {};
      stripLegacyHooks(existing.hooks);
      moveOffOldMatcher(existing.hooks);
      if (local) removeDispatchers(existing.hooks);
      else settleAll(existing.hooks, incoming.hooks ?? {});
    }
    writeJson(dest, '.claude/settings.json', existing, report.merged);
  }

  if (local) {
    const settings = localExisting ?? {};
    settings.hooks = settings.hooks ?? {};
    settleAll(settings.hooks, localHooks ?? {});
    beforeLocal();
    writeJson(localDest, LOCAL_SETTINGS, settings, localExisting ? report.merged : report.created);
  } else if (localExisting?.hooks && holdsDispatcher(localExisting.hooks)) {
    removeDispatchers(localExisting.hooks);
    writeJson(localDest, LOCAL_SETTINGS, localExisting, report.merged);
  }
}
