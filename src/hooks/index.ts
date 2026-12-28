/**
 * Claude Code hooks (playbook "Hooks as build-time guardrails" and "Hooks as approval gates";
 * scaffold guard-frozen / route-new-work / card-budget-meter conventions).
 *
 * Protocol: read the event JSON from stdin, never crash the tool (exit 0 fail-open for
 * advisory hooks), and block with either `hookSpecificOutput.permissionDecision: "deny"` or
 * exit code 2 with the reason on stderr. Blocks explain themselves. An `aidlc.config.json` that cannot be used never
 * turns a guard off: the guards that read it deny what some valid config would deny and pass the repair (`loadHookConfig`).
 *
 * Hooks:
 *  - production-gate   (PreToolUse Bash|PowerShell): deploy+production needs a matching release authorization.
 *  - protect-paths     (PreToolUse Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell): frozen paths cannot be edited in place,
 *                      and an edit tool changes no guard file of the main checkout (`guardFiles`).
 *  - protect-tests     (PreToolUse Edit|Write|MultiEdit|NotebookEdit): test files are locked while a fix task is active.
 *  - secrets-guard     (PreToolUse Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell): credential-looking content never enters a diff.
 *  An edit names its path in `file_path`, or in `notebook_path` for a NotebookEdit (`editPaths`); a NotebookEdit's text is `new_source`.
 *  - stdin-script      (PreToolUse Bash|PowerShell): python, node and pwsh never read their program from standard input.
 *  - protect-git       (PreToolUse Bash|PowerShell): a git command that cannot be taken back (force push, reset --hard,
 *                      clean -f, checkout of paths, --no-verify) is refused in every spelling `./protect-git.ts` reads.
 *  - verify-before-done(Stop): an active card of this session without a fresh DoD receipt is not done (not said
 *                      while Claude Code reports running background work), and a goal whose lease this session
 *                      holds commits its planning artifacts first; nothing is said while Claude Code is already
 *                      continuing for a stop hook, so a turn end gives at most one reminder.
 *  - route-new-work    (UserPromptSubmit): print the routing result for a new request a person typed; task
 *                      notifications, cross-session messages, compaction summaries and skill bodies are not routed.
 *
 * Session: a hook process acts as the session of the event it handles. `hookSession` resolves it as
 * `AIDLC_SESSION` (the explicit per-window override), else the event's `session_id` (the Claude Code
 * session, the value the CLI reads from `CLAUDE_CODE_SESSION_ID`), else the process order of
 * `resolveSessionId`.
 *
 * `./entry.ts` runs every guard for an event in one process (`bin/aidlc-hook.js`, `aidlc hook auto`).
 */
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync, type BigIntStats } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { droppedCards } from '../core/amendments.ts';
import { requireAuthority } from '../core/authorization.ts';
import { AuthorizationRecord, DEFAULT_LEASE_TTL_MS, Goal, credentialKind, goalFinished, nowIso, sameLeaseOwner, type ActorIdentity, type CardRun, type Lease } from '../core/types.ts';
import { amendedDigest } from '../core/contract.ts';
import { ENV_NAMES } from '../core/env-name.ts';
import { canonical, fixTaskMarkerPath, gitOut, hostName, resolveRepoIdentity, resolveStatePaths } from '../state/paths.ts';
import { atomicWriteText, readErrorCode, readJson } from '../state/store.ts';
import type { LeaseStore } from '../coordination/lease.ts';
import { CONFIG_FILE, DEFAULT_PRODUCTION_PATTERNS, DEFAULT_TEST_PATH_PATTERNS, loadProjectConfig, parseProjectConfig } from '../config.ts';
import { GitProbe } from '../probes/git.ts';
import * as lazy from './lazy.ts';
import { stdinScript } from './stdin-script.ts';
import { protectGit } from './protect-git.ts';

export interface HookEvent {
  hook_event_name?: string;
  session_id?: string;
  cwd?: string;
  tool_name?: string;
  tool_input?: Record<string, unknown>;
  prompt?: string;
  /** Stop: true while Claude Code is already continuing the turn as a result of a stop hook. */
  stop_hook_active?: boolean;
  /** Stop: the background work Claude Code reports as still running; empty when there is none. */
  background_tasks?: unknown[];
  [key: string]: unknown;
}

export interface HookResult {
  exitCode: 0 | 2;
  stdout?: string;
  stderr?: string;
}

export function deny(event: string, reason: string): HookResult {
  return { exitCode: 0, stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: event, permissionDecision: 'deny', permissionDecisionReason: reason } }) };
}

export function defer(event: string, context: string): HookResult {
  return { exitCode: 0, stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: event, permissionDecision: 'defer', additionalContext: context } }) };
}

/** Whether a guard result stops the tool: exit code 2, or a `deny` decision. */
export function isBlock(r: HookResult): boolean {
  if (r.exitCode === 2) return true;
  if (!r.stdout) return false;
  try {
    return (JSON.parse(r.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision === 'deny';
  } catch {
    return false;
  }
}

export function stopContext(context: string): HookResult {
  return { exitCode: 0, stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: 'Stop', additionalContext: context } }) };
}

export interface HookConfig {
  frozenPaths?: string[];
  testPathPatterns?: string[];
  productionPatterns?: string[];
}

export const DEFAULT_HOOK_CONFIG: Required<HookConfig> = {
  frozenPaths: [],
  testPathPatterns: [...DEFAULT_TEST_PATH_PATTERNS],
  productionPatterns: [...DEFAULT_PRODUCTION_PATTERNS],
};

const WRITE_VERBS = /set-content|out-file|add-content|new-item|tee-object|\btee\b|\bcp\b|copy-item|\bmv\b|move-item|remove-item|\brm\b|\bdel\b|\bri\b|sed\s+-i|perl\s+-i|awk\s+-i|git\s+apply|git\s+checkout|git\s+restore|\bpatch\b|>>|>/i;

function normalise(p: string): string {
  return p.replace(/\\/g, '/').toLowerCase();
}

/**
 * An `aidlc.config.json` the guards cannot use (cards T0-HOOK-CONFIG-CLOSED to -3): the file that failed, a detail that
 * never quotes its text, and `legacy`, the reading the loader before these cards took from the same text
 * (`legacyHookConfig`). A class, so no `hooks` key a valid config may carry is ever read as an error.
 */
export class HookConfigError {
  readonly file: string;
  readonly detail: string;
  readonly legacy: Required<HookConfig>;
  constructor(file: string, detail: string, legacy: Required<HookConfig> = DEFAULT_HOOK_CONFIG) {
    this.file = file;
    this.detail = detail;
    this.legacy = legacy;
  }
}

export type LoadedHookConfig = Required<HookConfig> | HookConfigError;

export function isHookConfigError(config: LoadedHookConfig): config is HookConfigError {
  return config instanceof HookConfigError;
}

/** The lookups and the one read `loadHookConfig` makes; injectable, since no test can deny access on every platform. */
export interface ConfigProbe {
  stat(file: string): unknown;
  lstat(file: string): unknown;
  read(file: string): string;
}

const FS_PROBE: ConfigProbe = { stat: statSync, lstat: lstatSync, read: (file) => readFileSync(file, 'utf8') };

/**
 * Whether the config file is there, absent, or cannot be reached. `existsSync` answers false for a lookup that fails for
 * any reason (EACCES on a directory, a link to nothing), which would read as absent; here only a path that neither
 * resolves nor exists as a link is absent, and any other failure is named by its code.
 */
function configAccess(file: string, probe: ConfigProbe): 'present' | 'absent' | { code: string } {
  try {
    probe.stat(file);
    return 'present';
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? 'UNREADABLE';
    if (code !== 'ENOENT') return { code };
  }
  try {
    probe.lstat(file);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? 'UNREADABLE';
    return code === 'ENOENT' ? 'absent' : { code };
  }
  return { code: 'ENOENT' };
}

/**
 * The reading the hook loader took before card T0-HOOK-CONFIG-CLOSED, kept as the floor of every decision: the defaults
 * overlaid with the raw `hooks` value of the text, or the defaults when there is no text, it is not JSON or `hooks` cannot
 * be read from it. A valid config is exactly this reading; under a config error each guard decides on it first
 * (`unusableConfig`), so a broken config denies at least what it denied before.
 */
function legacyHookConfig(text: string | undefined): Required<HookConfig> {
  if (text === undefined) return DEFAULT_HOOK_CONFIG;
  try {
    const cfg = JSON.parse(text) as { hooks?: HookConfig };
    return { ...DEFAULT_HOOK_CONFIG, ...(cfg.hooks ?? {}) };
  } catch {
    return DEFAULT_HOOK_CONFIG;
  }
}

/** Whether two directories are one, compared as canonical paths (drive-letter case, short names and links resolved). */
function sameDir(a: string, b: string): boolean {
  return path.relative(canonical(path.resolve(a)), canonical(path.resolve(b))) === '';
}

/**
 * The directory whose `aidlc.config.json` the guards read (card T0-HOOK-CONFIG-DISCOVERY, issue 118): the main checkout root,
 * where the CLI reads it (`loadProjectConfig(repo.mainRoot)`), from every cwd inside a repository, a subdirectory and a
 * linked worktree included, so a card branch cannot change its own guards. At that root itself, outside a git checkout and
 * wherever git cannot answer (`resolveRepoIdentity` then gives cwd), it is cwd as given, so the file is named as before.
 */
function configDir(cwd: string): string {
  const repo = resolveRepoIdentity(cwd);
  return repo.isGit && !sameDir(repo.mainRoot, cwd) ? repo.mainRoot : cwd;
}

/** Whether `cwd` is the directory whose config the guards read, where a relative path names this checkout's CLI. */
function atConfigDir(cwd: string): boolean {
  return sameDir(configDir(cwd), cwd);
}

/**
 * The hook settings of the `aidlc.config.json` in the directory `configDir` gives for `cwd`. The file is looked up
 * (`configAccess`) and read once; its text is checked with the schema the CLI uses (`ProjectConfig`), so the hooks and the
 * CLI refuse the same file. A valid config is
 * the reading of `legacyHookConfig`, unknown `hooks` keys included. An absent file gives the defaults, as it does for the
 * CLI; a lookup that fails, a read that fails, and a file the lookup found that the read no longer finds are read failures.
 * A pattern of `productionPatterns` or `testPathPatterns` that does not compile is an error too: the guard would throw on
 * it and the hook entry exit 0. A `frozenPaths` entry that does not compile is matched as literal text (`protectPaths`),
 * so it is no error.
 */
export function loadHookConfig(cwd: string, probe: ConfigProbe = FS_PROBE): LoadedHookConfig {
  const file = path.join(configDir(cwd), CONFIG_FILE);
  const access = configAccess(file, probe);
  if (access === 'absent') return DEFAULT_HOOK_CONFIG;
  if (access !== 'present') return new HookConfigError(file, `cannot be read: ${access.code}`);
  let text: string;
  try {
    text = probe.read(file);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? 'UNREADABLE';
    return new HookConfigError(file, code === 'ENOENT' ? 'cannot be read (changed during the read)' : `cannot be read: ${code}`);
  }
  const legacy = legacyHookConfig(text);
  const parsed = parseProjectConfig(text);
  // The parser's message quotes the source, so the detail names the failure only.
  if (!parsed.ok) return new HookConfigError(file, 'jsonError' in parsed ? 'not valid JSON; `aidlc doctor` prints where' : parsed.issues, legacy);
  for (const key of ['productionPatterns', 'testPathPatterns'] as const) {
    const bad = legacy[key].findIndex((p) => {
      try {
        new RegExp(p, 'i');
        return false;
      } catch {
        return true;
      }
    });
    if (bad >= 0) return new HookConfigError(file, `hooks.${key}.${bad} is not a valid regular expression`, legacy);
  }
  return legacy;
}

/** The config key each guard that reads the config needs. */
const CONFIG_KEYS = { 'production-gate': 'productionPatterns', 'protect-paths': 'frozenPaths', 'protect-tests': 'testPathPatterns' } as const;
type ConfigGuard = keyof typeof CONFIG_KEYS;

function doctorSpellings(clis: string[]): Set<string> {
  return new Set(clis.flatMap((cli) => ['', ' --json', ' 2>&1', ' --json 2>&1'].map((tail) => `${cli} doctor${tail}`)));
}

/**
 * The Bash commands a config that cannot be used lets through from every cwd, compared as exact strings once trimmed (card
 * T0-HOOK-CONFIG-CLOSED-2): no shell reading decides them. `npx` without `--no-install` may download a registry package
 * and `npm run dev --` runs whatever the repository's dev script is, so neither is listed.
 */
const DOCTOR_COMMANDS = doctorSpellings(['aidlc', 'npx --no-install aidlc']);

/**
 * The relative `node` spellings: this checkout's CLI only when the Bash call runs in the directory that holds the config,
 * so they pass only there (card T0-HOOK-CONFIG-DISCOVERY); no absolute spelling is listed, since quoting a path is shell
 * grammar.
 */
const DOCTOR_AT_CONFIG = doctorSpellings(['node bin/aidlc.js', 'node node_modules/aidlc/bin/aidlc.js']);

function isDoctorCommand(cmd: string, cwd: string): boolean {
  const trimmed = cmd.trim();
  return DOCTOR_COMMANDS.has(trimmed) || (DOCTOR_AT_CONFIG.has(trimmed) && atConfigDir(cwd));
}

const CONFIG_REPAIR = 'Fix it with Edit or Write; read with Read, Grep or Glob; diagnose with one of `aidlc doctor`, `npx --no-install aidlc doctor`, `node bin/aidlc.js doctor` or `node node_modules/aidlc/bin/aidlc.js doctor`, each alone or followed by ` --json`, ` 2>&1` or ` --json 2>&1`.';

/** Whether a tool's target is the config file that failed, however its path is spelled. */
/**
 * The paths an edit event names: `file_path`, then `notebook_path` (a NotebookEdit, card T0-NOTEBOOK-EDIT-GUARDS), each
 * only when it is a string. Each guard decides on a path in either field as on a `file_path`.
 */
function editPaths(event: HookEvent): string[] {
  const paths: string[] = [];
  for (const k of ['file_path', 'notebook_path']) {
    const v = event.tool_input?.[k];
    if (typeof v === 'string') paths.push(v);
  }
  return paths;
}

function isConfigFile(target: string, cwd: string, error: HookConfigError): boolean {
  return path.relative(error.file, path.resolve(cwd, target)) === '';
}

/** What still passes in `cwd` while the config cannot be used: the relative `node` spellings only from the config's directory. */
function configRepair(cwd: string): string {
  if (atConfigDir(cwd)) return CONFIG_REPAIR;
  const dir = configDir(cwd);
  return `Fix it with Edit or Write; read with Read, Grep or Glob; diagnose with one of \`aidlc doctor\` or \`npx --no-install aidlc doctor\`, each alone or followed by \` --json\`, \` 2>&1\` or \` --json 2>&1\`; \`node bin/aidlc.js doctor\` and \`node node_modules/aidlc/bin/aidlc.js doctor\` pass only from ${lazy.claims().quotePath(dir)}.`;
}

/** A denial that names the file JSON-quoted, so a path holding a line break stays one value, and what still passes in `cwd`. */
function configDenial(guard: ConfigGuard, error: HookConfigError, shell: 'Bash' | 'PowerShell' | undefined, cwd: string): HookResult {
  const file = lazy.claims().quotePath(error.file);
  const opening = shell ? `${shell} is denied while ${file} cannot be used` : `Editing a file other than ${file} is denied while it cannot be used`;
  return deny('PreToolUse', `${opening} (${error.detail}), since the ${guard} guard cannot read hooks.${CONFIG_KEYS[guard]} from it. ${configRepair(cwd)}`);
}

/**
 * What a guard decided before card T0-HOOK-CONFIG-CLOSED on the same text: the unchanged guard on the legacy reading. The
 * hook entry turned a throw into a pass, so a throw is a pass here too.
 */
function legacyDecision(guard: ConfigGuard, event: HookEvent, cwd: string, env: NodeJS.ProcessEnv, legacy: Required<HookConfig>): HookResult {
  try {
    if (guard === 'production-gate') return productionGate(event, env, legacy, cwd, true);
    if (guard === 'protect-paths') return protectPaths(event, legacy, true);
    return protectTests(event, cwd, env, legacy);
  } catch (err) {
    lazy.rethrowLoadError(err);
    return { exitCode: 0 };
  }
}

/**
 * A guard that reads the config, while it cannot be used. It first decides as it did before on the `hooks` values the file
 * still yields (`legacyDecision`), and a block there is the answer, with its own text: a broken config denies at least
 * what it denied before, a frozen config file included. Beyond that, `production-gate` and `protect-paths` deny every Bash
 * or PowerShell command but the doctor commands, `protect-paths` denies every edit but the config file's own, and `protect-tests` does
 * the same while a fix task is active. Reads go through the Read, Grep and Glob tools, which no hook guards.
 */
function unusableConfig(guard: ConfigGuard, event: HookEvent, cwd: string, env: NodeJS.ProcessEnv, error: HookConfigError): HookResult {
  const before = legacyDecision(guard, event, cwd, env, error.legacy);
  if (isBlock(before)) return before;
  const files = editPaths(event);
  const cmd = event.tool_input?.['command'];
  // An edit passes only when every path it names is the config file.
  const onlyConfig = files.every((file) => isConfigFile(file, cwd, error));
  if (guard === 'protect-tests') {
    return !files.length || !fixTaskMarker(cwd, env) || onlyConfig ? { exitCode: 0 } : configDenial(guard, error, undefined, cwd);
  }
  // A command is compared with the doctor list whatever else the event carries, so a file path beside it (the config's
  // own included) never lets it through, and whatever its type: a present value that is not one of the doctor strings is
  // denied (card T0-HOOK-CONFIG-NONSTRING); only an absent command is left to the file rule.
  if (cmd !== undefined && !(typeof cmd === 'string' && isDoctorCommand(cmd, cwd))) return configDenial(guard, error, event.tool_name === 'PowerShell' ? 'PowerShell' : 'Bash', cwd);
  if (guard === 'protect-paths' && files.length) return onlyConfig ? { exitCode: 0 } : configDenial(guard, error, undefined, cwd);
  return { exitCode: 0 };
}

/** Commands that only read; a deploy word inside their arguments (grep for "production") is not a deploy. */
const READ_ONLY_TOOLS = new Set(['grep', 'rg', 'egrep', 'fgrep', 'findstr', 'cat', 'head', 'tail', 'less', 'more', 'sed', 'awk', 'wc', 'ls', 'dir', 'find', 'echo', 'printf', 'type', 'diff', 'sort', 'uniq', 'cut', 'tr', 'jq', 'yq', 'stat', 'file', 'which', 'where', 'pwd', 'tree', 'select-string', 'get-content', 'get-childitem', 'test-path', 'write-output', 'write-host']);
const READ_ONLY_GIT = new Set(['log', 'diff', 'show', 'status', 'blame', 'grep', 'ls-files', 'rev-parse', 'branch', 'remote', 'worktree']);

/**
 * The segments of a Bash command: split at `||`, `&&`, `;`, `|`, a lone `&` and a line break (card T0-HOOK-CLASSIFIER-3). A
 * lone `&` is neither preceded by `<`, `>`, `&` or `|` nor followed by `>` or `&`, so `2>&1`, `>&2`, `&>`, `&>>` and `&&`
 * split as before. Quotes are not read: a separator inside quotes splits too, which only adds segments.
 */
function commandSegments(cmd: string): string[] {
  return cmd
    .split(/\|\||&&|;|\||(?<![<>&|])&(?![>&])|\r\n|\n|\r/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** A segment's command: its first word after a `sudo`, `time` or `env` prefix, lower case, `.exe` dropped, and its arguments. */
function commandOf(segment: string): { name: string; qualified: boolean; args: string[] } {
  const tokens = segment.replace(/^\s*(?:sudo|time|env(?:\s+\w+=\S+)*)\s+/i, '').split(/\s+/);
  const first = tokens[0] ?? '';
  return { name: first.toLowerCase().replace(/^.*[\\/]/, '').replace(/\.exe$/, ''), qualified: /[\\/]/.test(first), args: tokens.slice(1) };
}

/** The git remote and worktree subcommands that change the repository, read as the third word only (no flag is read). */
const GIT_REMOTE_CHANGES = new Set(['add', 'remove', 'rm', 'rename', 'set-url', 'set-head', 'set-branches', 'prune', 'update']);
const GIT_WORKTREE_CHANGES = new Set(['add', 'remove', 'move', 'prune', 'lock', 'unlock', 'repair']);
/** The git worktree subcommands that also write files (protect-paths). */
const GIT_WORKTREE_WRITES = new Set(['add', 'remove', 'move', 'prune']);

/**
 * Whether a git segment only reads (`args` after `git`): a read-only subcommand, except `git remote <sub>` and
 * `git worktree <sub>` whose third word is a listed changing subcommand. No other word is read (issue 135 reads options).
 */
function gitReads(args: string[]): boolean {
  const sub = (args[0] ?? '').toLowerCase();
  if (!READ_ONLY_GIT.has(sub)) return false;
  if (sub === 'remote') return !GIT_REMOTE_CHANGES.has(args[1] ?? '');
  if (sub === 'worktree') return !GIT_WORKTREE_CHANGES.has(args[1] ?? '');
  return true;
}

/**
 * The gh subcommands that only read whatever their options, as the second and third words (card T0-HOOK-GH-READ, issue 981).
 * `gh api` is not one: a word the hook does not read (a quoted `-X`, an option cluster, an expansion) can make it send.
 */
const READ_ONLY_GH = new Set(['issue list', 'issue view', 'pr list', 'pr view', 'pr checks', 'pr diff', 'run list', 'run view']);

/**
 * Whether a segment is a gh read: its words as written, before `commandOf` drops a prefix, a path, `.exe` or the case, are
 * `gh` and a subcommand of `READ_ONLY_GH`. `GH`, `gh.exe`, `sudo gh` and `env A=1 gh` are not.
 */
function ghReads(segment: string): boolean {
  const [first, noun, verb] = segment.trim().split(/\s+/);
  return first === 'gh' && READ_ONLY_GH.has(`${noun} ${verb}`);
}

/**
 * Whether a segment writes files through a subcommand of its own command (protect-paths): `git worktree <sub>` with a listed
 * writing subcommand as the third word. No option of any command is read (issue 135).
 */
function writesFile(segment: string): boolean {
  const { name, args } = commandOf(segment);
  return name === 'git' && (args[0] ?? '').toLowerCase() === 'worktree' && GIT_WORKTREE_WRITES.has(args[1] ?? '');
}

/** Where a command starts inside a segment (issue 135): after a substitution opens. A closing backtick counts too. */
const NESTED = /(?:\$\(|[<>]\(|`)\s*/g;
/** The same in PowerShell, where a backtick starts no command. */
const PS_NESTED = /(?:\$\(|[<>]\()\s*/g;

/**
 * A nested command that only reads, as written: a listed name, or `git` or `gh` with a listed subcommand, up to a blank, a
 * `)`, a backtick or the end. `git remote` and `git worktree` are not in it. Any other spelling is not read-only, so a miss adds a refusal.
 */
const NESTED_READ = new RegExp(`(?:${[...READ_ONLY_TOOLS].join('|')}|git\\s+(?:${[...READ_ONLY_GIT].filter((sub) => sub !== 'remote' && sub !== 'worktree').join('|')})|gh\\s+(?:${[...READ_ONLY_GH].join('|').replaceAll(' ', '\\s+')}))(?=[\\s)\`]|$)`, 'y');

/**
 * What `production-gate` tests of the nested commands of a segment: the text from the first one that is not read-only to the
 * end, as written and with a line separator (which `[^\n]` matches) for each place and each `)`, so `^` and `$` also match there.
 */
function nestedTexts(segment: string, places: RegExp): string[] {
  for (const place of segment.matchAll(places)) {
    NESTED_READ.lastIndex = place.index + place[0].length;
    const text = segment.slice(NESTED_READ.lastIndex);
    if (!NESTED_READ.test(segment)) return [text, text.replace(/\s+/g, ' ').replace(/ ?(?:\$\(|[<>]\(|[`)]) ?/g, '\u2028')];
  }
  return [];
}

/** Whether the text after the first place in a segment names a `git worktree` change that writes files (protect-paths). */
function nestedWrites(segment: string): boolean {
  const place = segment.search(NESTED);
  return place >= 0 && /git(?:\.exe)?["']?\s+worktree\s+(?:add|remove|move|prune)\b/i.test(segment.slice(place));
}

/**
 * The readings of a command: as written, and for PowerShell two more, in which a backtick and the line break after it are one blank and no
 * backtick is left. In the first of these an escape of a control character, such as "`n", is a blank too; in the last its letter stays.
 */
function readings(cmd: string, tool: string | undefined): string[] {
  if (tool !== 'PowerShell') return [cmd];
  const joined = cmd.replace(/`(?:\r\n|\n|\r)/g, ' ');
  return [cmd, joined.replace(/`[0abefnrtv]/g, ' ').replaceAll('`', ''), joined.replaceAll('`', '')];
}

/** Whether a Bash command writes a file: a write verb (`WRITE_VERBS`) or a file-writing form of one of its segments. */
function writesFiles(cmd: string): boolean {
  return WRITE_VERBS.test(cmd) || commandSegments(cmd).some(writesFile);
}

/**
 * The segments of a command `production-gate` tests: all but the read-only ones. A segment is read-only only when its first
 * word is a bare name (no path) on the read-only lists and it carries no executing form of that command; git reads only
 * through `gitReads`. A file-writing form never makes a segment mutating here (card T0-HOOK-CLASSIFIER-3).
 */
export function mutatingSegments(cmd: string): string[] {
  return commandSegments(cmd).filter(isMutating);
}

function isMutating(segment: string): boolean {
  const { name, qualified, args } = commandOf(segment);
  if (qualified) return true;
  if (name === 'git') return !gitReads(args);
  if (ghReads(segment)) return false;
  return !READ_ONLY_TOOLS.has(name);
}

/** PowerShell's write commands and aliases that `WRITE_VERBS` does not name (card T1-PS-GUARD-READ), read as a segment's first word. */
const PS_WRITE_COMMANDS = new Set(['sc', 'ac', 'ni', 'cpi', 'mi', 'rni', 'ren', 'rd', 'rmdir', 'erase', 'clc', 'si', 'copy', 'move', 'epcsv', 'rename-item', 'clear-content', 'set-item', 'export-csv', 'export-clixml']);
/** PowerShell's file-writing forms that have no write command as a first word. */
const PS_WRITE_FORMS = /-outfile|\[io\.file\]::(?:write|append|delete|move|copy)/i;

/**
 * The segments of a PowerShell command (card T1-PS-GUARD-READ): each backtick before a line break is joined into a space, and
 * `{`, `}`, `(` and `)` split as `commandSegments` splits. Quotes are not read, as there. Only the second pass reads this.
 */
function powerShellSegments(cmd: string): string[] {
  return commandSegments(cmd.replace(/`(?:\r\n|\n|\r)/g, ' ').replace(/[{}()]/g, '\n'));
}

/** Whether a PowerShell command writes a file in a way `writesFiles`, which reads Bash, does not see. */
function powerShellWrites(cmd: string): boolean {
  return PS_WRITE_FORMS.test(cmd) || powerShellSegments(cmd).some((segment) => PS_WRITE_COMMANDS.has(commandOf(segment).name));
}

/**
 * The classification before card T0-HOOK-CLASSIFIER-3: a first word on the read-only lists, any path stripped, reads. A
 * segment of `ghReads` reads too (card T0-HOOK-GH-READ): the one exception to deciding as main did.
 */
function mainMutating(segment: string): boolean {
  const { name, args } = commandOf(segment);
  if (READ_ONLY_TOOLS.has(name)) return false;
  if (name === 'git' && READ_ONLY_GIT.has((args[0] ?? '').toLowerCase())) return false;
  if (ghReads(segment)) return false;
  return true;
}

/** The split before card T0-HOOK-CLASSIFIER-3, at `||`, `&&`, `;` and `|` only. */
function mainSegments(cmd: string): string[] {
  return cmd
    .split(/\|\||&&|;|\|/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function productionGate(event: HookEvent, env: NodeJS.ProcessEnv, config: Required<HookConfig>, cwd: string, classic = false): HookResult {
  const cmd = String(event.tool_input?.['command'] ?? '');
  if (!cmd) return { exitCode: 0 };
  // The segments main tested come first, in main's order and classified as main classified them, so every match and every
  // pattern error main reached is reached first and the gate decides as main did wherever main denied or threw, except for
  // a segment of a bare gh read (card T0-HOOK-GH-READ), the one exception, which neither list tests; then the segments of
  // the new split with the new classification. `classic`, the legacy decision of a config that cannot be used and the first
  // pass of `dispatchHook`, tests main's segments alone, classified as main classified them.
  const main = mainSegments(cmd).filter(mainMutating);
  const texts = classic ? [] : readings(cmd, event.tool_name);
  const segments = classic ? main : [...new Set([...main, ...texts.flatMap(mutatingSegments), ...(event.tool_name === 'PowerShell' ? texts.flatMap(powerShellSegments).filter(isMutating) : [])])];
  const nested = texts.flatMap(commandSegments).flatMap((segment) => nestedTexts(segment, event.tool_name === 'PowerShell' ? PS_NESTED : NESTED));
  const hit = segments.some((seg) => config.productionPatterns.some((p) => new RegExp(p, 'i').test(seg))) || nested.some((text) => config.productionPatterns.some((p) => new RegExp(p, 'ims').test(text)));
  if (!hit) return { exitCode: 0 };
  // 1. Explicit release approval reference in the environment (playbook RELEASE_APPROVAL).
  const approvalRef = env[ENV_NAMES.releaseApproval] ?? env[ENV_NAMES.releaseApprovalAlias];
  // 2. A matching production authorization record of the current generation on an active goal.
  let matched = false;
  if (approvalRef) {
    try {
      const paths = resolveStatePaths(cwd, env);
      const store = new (lazy.goalStore().GoalStore)(paths);
      for (const goal of store.listGoals()) {
        // A finished goal grants nothing (card T0-PROD-GATE-GENERATION); the same three conditions as `GoalController.next`.
        if (goalFinished(goal)) continue;
        const records = goal.authorizations.map((a) => AuthorizationRecord.parse(a));
        const hitRecord = records.find((r) => r.id === approvalRef || r.ref === approvalRef);
        // Main's first match counts only when it was granted in the goal's current generation, an absent `goalGeneration` as 0.
        if (hitRecord && (hitRecord.goalGeneration ?? 0) === goal.generation) {
          const decision = requireAuthority([hitRecord], 'production', { environment: hitRecord.environment, candidateDigest: hitRecord.candidateDigest, operations: hitRecord.operations }, new Date().toISOString());
          matched = decision.status === 'authorized';
          if (matched) break;
        }
      }
    } catch (err) {
      lazy.rethrowLoadError(err);
      matched = false;
    }
  }
  if (matched) return { exitCode: 0 };
  const reason = approvalRef
    ? `Production deploys need a release authorization that matches this candidate/environment; ${JSON.stringify(approvalRef)} does not match any recorded production authorization. Record it with \`aidlc authorize production ...\` first.`
    : 'Production deploys need a named release authorization (RELEASE_APPROVAL=<authorization id>, or AIDLC_RELEASE_APPROVAL=<authorization id>). The agent prepares the release; the release manager authorizes it.';
  return { exitCode: 2, stderr: reason };
}

export function protectPaths(event: HookEvent, config: Required<HookConfig>, classic = false): HookResult {
  if (!config.frozenPaths.length) return { exitCode: 0 };
  const cmd = event.tool_input?.['command'];
  const matches = (target: string) => config.frozenPaths.some((f) => {
    try {
      return new RegExp(f, 'i').test(normalise(target));
    } catch {
      return normalise(target).includes(normalise(f));
    }
  });
  const reason = 'FROZEN: this path is a frozen contract/schema (aidlc.config.json hooks.frozenPaths). Changes go through version review, not in-place edits. Stop and ask the user how to proceed.';
  if (editPaths(event).some(matches)) return deny('PreToolUse', reason);
  if (typeof cmd === 'string' && matches(cmd)) {
    if (classic ? WRITE_VERBS.test(cmd) : writesFiles(cmd) || commandSegments(readings(cmd, event.tool_name).at(-1)!).some(nestedWrites) || (event.tool_name === 'PowerShell' && powerShellWrites(cmd))) return deny('PreToolUse', reason);
    return defer('PreToolUse', 'Note: this command references a frozen path. Read-only use may continue; any write must go through version review.');
  }
  return { exitCode: 0 };
}

/** What wires or holds the guards of a main checkout, and git's own data: files and directories relative to its root. */
const GUARD_FILES = ['.claude/settings.json', '.claude/settings.local.json', CONFIG_FILE, 'node_modules/aidlc', '.git'];
/** The guards' own sources, guarded only where the first one exists: in any other repository `src/hooks` is application code. */
const GUARD_SOURCES = ['bin/aidlc-hook.js', 'bin/resolve-entry.js', 'bin/hook-load-failure.js', 'src/hooks', 'dist/hooks'];
/** A message file of git (`COMMIT_EDITMSG`, `MERGE_MSG`), relative to `.git`: of the main checkout or of a linked worktree. */
const GIT_MESSAGE = /^(?:worktrees[\\/][^\\/]+[\\/])?\w*MSG$/;

/** `file` with its links resolved, as far as the path exists. */
function realPath(file: string): string {
  try {
    return realpathSync.native(file);
  } catch {
    const dir = path.dirname(file);
    return dir === file ? file : path.join(realPath(dir), path.basename(file));
  }
}

/** What the disk holds at `file`, or nothing when it cannot be read. */
function statOf(file: string): BigIntStats | undefined {
  try { return statSync(file, { bigint: true }); } catch { return undefined; }
}

/** Whether two names reach one file or directory of the disk. */
function sameFile(a: string, b: string): boolean {
  const [one, other] = [statOf(a), statOf(b)];
  return one !== undefined && one.dev === other?.dev && one.ino === other.ino;
}

/** `file` without the name of a stream at its end, on the disk of `root` when one of the two names a share of that disk, and as it is. Windows alone has both. */
function localPath(file: string, root: string): string[] {
  if (process.platform !== 'win32') return [file];
  const named = file.replace(/^\\\\[?.]\\(?:(UNC\\)|(?=[a-z]:))/i, (_, unc) => (unc ? '\\\\' : ''));
  const [top, disk] = [path.parse(named).root, path.parse(root).root];
  const local = [top, disk].some((name) => name.startsWith('\\\\')) && sameFile(top, disk) ? path.join(disk, named.slice(top.length)) : named;
  const plain = local.replace(/(\\[^\\:]+)(?::[^\\:\0]+(?::\$DATA)?|::\$DATA)$/i, '$1');
  return [...new Set([statOf(plain)?.isDirectory() ? local : plain, local, file])];
}

/**
 * The refusal of an edit of a guard file, of git's own data or of the loop state in the main checkout (issue 1551).
 * The same file of a linked worktree is free, and so is the config until git tracks it: a first setup has no base to
 * branch from. Only the answer of git frees the config, never a git that fails.
 */
function guardFiles(event: HookEvent, cwd: string, env: NodeJS.ProcessEnv): HookResult | undefined {
  const root = resolveRepoIdentity(cwd).mainRoot;
  const at = (place: string) => realPath(path.resolve(root, place));
  const guards = [...GUARD_FILES, ...(existsSync(path.join(root, GUARD_SOURCES[0]!)) ? GUARD_SOURCES : [])];
  const places = [...guards, resolveStatePaths(cwd, env).root].map(at);
  const within = (dir: string, file: string) => { const rel = path.relative(dir, file); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
  // The file by its own name first, then by the name of each single guard file that is a hard link to it. Loop state outside the checkout is known on the edit's own volume alone.
  const names = (file: string) => [realPath(file), ...((statOf(file)?.nlink ?? 0n) > 1n ? guards.filter((guard) => guard.includes('.js')).map(at).filter((guard) => sameFile(guard, file)) : [])];
  const hit = editPaths(event).map((file) => path.resolve(cwd, file)).flatMap((file) => [...localPath(file, path.parse(file).root).map(realPath), ...localPath(file, root).flatMap(names).filter((name) => within(root, places.at(-1)!) || places.slice(0, -1).some((place) => within(place, name)))]).find((file) =>
    places.some((place) => within(place, file)) && !GIT_MESSAGE.test(path.relative(at('.git'), file)) && (file !== at(CONFIG_FILE) || gitOut(['ls-files', '--', CONFIG_FILE], root) !== ''));
  return hit === undefined ? undefined : deny('PreToolUse', `GUARD: ${JSON.stringify(hit)} wires or holds the hook guards of the main checkout, or is git data or loop state there, so a session does not edit it. Change it on a card branch in its worktree, or ask the owner to make the edit. Loop state changes through \`aidlc\` commands.`);
}

export function protectTests(event: HookEvent, cwd: string, env: NodeJS.ProcessEnv, config: Required<HookConfig>): HookResult {
  const files = editPaths(event);
  if (!files.length) return { exitCode: 0 };
  const marker = fixTaskMarker(cwd, env);
  if (!marker) return { exitCode: 0 };
  if (files.some((file) => config.testPathPatterns.some((p) => new RegExp(p, 'i').test(normalise(file))))) {
    return deny('PreToolUse', `A fix task is active (${JSON.stringify(marker)}); test files are locked. Fix the code, not the test. If the test itself is wrong, record the evidence and clear the fix-task marker explicitly.`);
  }
  return { exitCode: 0 };
}

export function fixTaskMarker(cwd: string, env: NodeJS.ProcessEnv): string | undefined {
  if (env[ENV_NAMES.fixTask]) return env[ENV_NAMES.fixTask];
  try {
    const paths = resolveStatePaths(cwd, env);
    const f = fixTaskMarkerPath(paths.root);
    if (existsSync(f)) return readFileSync(f, 'utf8').trim() || 'fix-task';
  } catch {
    /* no state */
  }
  return undefined;
}

export function secretsGuard(event: HookEvent): HookResult {
  const texts: string[] = [];
  // A NotebookEdit carries its text in `new_source`, read whatever `edit_mode` holds.
  for (const k of ['content', 'new_string', 'command', 'new_source']) {
    const v = event.tool_input?.[k];
    if (typeof v === 'string') texts.push(v);
  }
  // A MultiEdit carries its text in `edits`: each entry's `new_string` is what the edit writes.
  const edits = event.tool_input?.['edits'];
  if (Array.isArray(edits)) {
    for (const edit of edits as unknown[]) {
      const v = edit && typeof edit === 'object' ? (edit as Record<string, unknown>)['new_string'] : undefined;
      if (typeof v === 'string') texts.push(v);
    }
  }
  const file = editPaths(event).find((p) => /(^|\/)\.env(\.(?!example$|sample$|template$)|$)|\.pem$|\.key$|id_rsa|\.secrets\//i.test(normalise(p)));
  if (file !== undefined) {
    return deny('PreToolUse', `Writing to ${JSON.stringify(file)} is blocked: secret-bearing files are never edited by the agent. Use .env.example placeholders.`);
  }
  for (const t of texts) {
    const name = credentialKind(t);
    if (name !== undefined) return deny('PreToolUse', `Blocked: content looks like a ${name}. Credentials never enter a diff; use environment variables or a placeholder.`);
  }
  return { exitCode: 0 };
}

/**
 * The acting session of a hook process: `AIDLC_SESSION` (the explicit override), else the hook
 * event's `session_id`; undefined when the event carries none, so the guard falls back to the process
 * order of `resolveSessionId`.
 */
export function hookSession(event: HookEvent, env: NodeJS.ProcessEnv): string | undefined {
  if (env[ENV_NAMES.session]) return env[ENV_NAMES.session];
  return typeof event.session_id === 'string' && event.session_id ? event.session_id : undefined;
}

/** How long a heartbeat waits for a lease lock another process holds before it skips that lease. */
const HEARTBEAT_LOCK_MS = 50;
/** A session scans the lease files at most once per UTC window of this length: a scan of a few hundred files costs about as much as loading zod. */
export const HEARTBEAT_WINDOW_MS = 60 * 1000;

/** The heartbeat marker of `session` under the state root `root`: `<root>/heartbeat/<sha256(session) first 16 hex>` (doctor's `hookActivity` reads it, card T0-DOCTOR-HOOK-ACTIVITY). */
export function heartbeatMarkerPath(root: string, session: string): string {
  return path.join(root, 'heartbeat', createHash('sha256').update(session).digest('hex').slice(0, 16));
}

/**
 * The leases of `due` without those whose card has a run, with every goal that holds one terminal in DONE. Every goal counts,
 * since the runs of two goals can carry one lease. A goal record that cannot be read counts as open.
 */
function leasesInUse<L extends { resourceKey: string }>(due: L[], paths: { cards: string; goals: string }): L[] {
  const isOpen = (goalId: string): boolean => {
    try {
      const goal = readJson(path.join(paths.goals, `${goalId}.json`), Goal);
      return goal?.terminal !== true || goal.state !== 'DONE';
    } catch {
      return true;
    }
  };
  try {
    if (!statSync(paths.cards).isDirectory()) return due;
    const runs = readdirSync(paths.cards).flatMap((goalId) => readdirSync(path.join(paths.cards, goalId)).filter((name) => name.endsWith('.json')).map((name) => ({ goalId, name: name.toLowerCase() })));
    return due.filter(({ resourceKey }) => {
      const held = runs.filter(({ name }) => `${resourceKey}.json`.endsWith(`:${name}`));
      return !held.length || held.some(({ goalId }) => isOpen(goalId));
    });
  } catch {
    return due;
  }
}

/**
 * Card T0-CARD-LEASE-HEARTBEAT, R1 to R3: renew every card lease of the event's session on this host that is unreleased
 * and has less than half of its TTL left (expired included), through `LeaseStore.heartbeat` at the lease's own
 * generation, so a session that is making tool calls keeps its card lease live. The scan reads the lease files with
 * node:fs and JSON.parse; the lease store loads only when a lease qualifies. The scan runs once per UTC minute window
 * (floor(now / `HEARTBEAT_WINDOW_MS`)) per session: the marker `<state>/heartbeat/<sha256(session) first 16 hex>` holds
 * the window of the session's last scan, and an event in that window or an earlier one does nothing more. Two hooks
 * that read the marker before either writes it may both scan; that renews the same leases twice under the lease lock,
 * which costs time only. A state without a leases directory gets nothing created. The scan lists that directory and, when a
 * lease is due, the card runs: `leasesInUse` leaves out the leases of finished cards.
 * A lease that cannot be read, a released lease, a fenced heartbeat (another session took the lease over) or a lock
 * held elsewhere skips that lease. Nothing is printed,
 * returned or journaled, and no error leaves this function.
 */
export function renewSessionCardLeases(event: HookEvent, cwd: string, env: NodeJS.ProcessEnv, now: string = nowIso(), openLeases?: (dir: string) => LeaseStore): void {
  try {
    const session = hookSession(event, env) ?? env[ENV_NAMES.claudeSession];
    if (!session) return;
    const paths = resolveStatePaths(cwd, env);
    const dir = paths.leases;
    const nowMs = Date.parse(now);
    if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return;
    const marker = heartbeatMarkerPath(paths.root, session);
    const window = Math.floor(nowMs / HEARTBEAT_WINDOW_MS);
    let last = -Infinity;
    try {
      const text = readFileSync(marker, 'utf8');
      if (/^\d+$/.test(text)) last = Number(text);
    } catch {
      /* no marker */
    }
    // The current window or a later one (a delayed hook carrying an older time) is already scanned.
    if (last >= window) return;
    atomicWriteText(marker, String(window));
    const names = readdirSync(dir);
    const host = hostName();
    const due: { resourceKey: string; generation: number; owner: ActorIdentity }[] = [];
    for (const name of names) {
      if (!name.endsWith('.json')) continue;
      try {
        const raw = JSON.parse(readFileSync(path.join(dir, name), 'utf8')) as Partial<Lease> | null;
        if (!raw || typeof raw.resourceKey !== 'string' || !raw.resourceKey.startsWith('card:') || raw.released === true) continue;
        if (!raw.owner || !sameLeaseOwner(raw.owner, { session, host }) || !Number.isInteger(raw.generation)) continue;
        if (Date.parse(String(raw.expiresAt)) - nowMs < DEFAULT_LEASE_TTL_MS / 2) due.push({ resourceKey: raw.resourceKey, generation: raw.generation!, owner: raw.owner });
      } catch {
        /* unreadable: skipped */
      }
    }
    if (!due.length) return;
    const inUse = leasesInUse(due, paths);
    if (!inUse.length) return;
    const leases = openLeases ? openLeases(dir) : new (lazy.lease().LeaseStore)(dir, { timeoutMs: HEARTBEAT_LOCK_MS });
    for (const lease of inUse) {
      try {
        leases.heartbeat(lease.resourceKey, lease.generation, { actor: lease.owner, now, ttlMs: DEFAULT_LEASE_TTL_MS });
      } catch {
        /* malformed, released, fenced or locked: skipped */
      }
    }
  } catch {
    /* the renewal never changes the hook result */
  }
}

type ReceiptFreshness = 'none' | 'fresh' | 'stale' | 'unknown';

/**
 * Whether a run's DoD receipt still describes its worktree (card T0-STOP-JOURNAL): `fresh` when the candidate digest of the
 * worktree now, as the card runner computes it at a successful attempt (`GitProbe.candidate`, then `amendedDigest` once per
 * amendment that invalidated review), equals the run's candidate digest; `stale` when it differs; `unknown` when the run has
 * no candidate or worktree, the directory is gone, or git does not answer. An edit to a file already modified at the attempt
 * keeps the `git status` entries, and so the digest, as they were.
 */
function receiptFreshness(run: CardRun): ReceiptFreshness {
  if (!run.dodReceipt) return 'none';
  if (!run.candidate || !run.worktree || !existsSync(run.worktree)) return 'unknown';
  let digest: string;
  try {
    digest = new GitProbe().candidate(run.worktree).digest;
  } catch {
    return 'unknown';
  }
  const amended = run.amendments.filter((a) => a.invalidated.includes('review')).length;
  return digest === run.candidate.digest || amendedDigest(digest, amended) === run.candidate.digest ? 'fresh' : 'stale';
}

export function verifyBeforeDone(cwd: string, env: NodeJS.ProcessEnv, session?: string, event: HookEvent = {}): HookResult {
  // Claude Code is already continuing the turn for a stop hook: another reminder adds a model turn and no information,
  // so a turn end gives at most one (card T1-EFF-HOOK-QUIET-2). Nothing is kept between Stops.
  if (event.stop_hook_active === true) return { exitCode: 0 };
  // Running background work means the session is waiting, not reporting done: no DoD reminder.
  const waiting = Array.isArray(event.background_tasks) && event.background_tasks.length > 0;
  try {
    const paths = resolveStatePaths(cwd, env);
    const store = new (lazy.goalStore().GoalStore)(paths);
    const active = store.listGoals().filter((g) => !g.terminal);
    const leases = new (lazy.lease().LeaseStore)(paths.leases);
    const repoKey = resolveRepoIdentity(cwd).key;
    const host = hostName();
    let acting = session;
    const unreadable: string[] = [];
    // A run whose unreleased card lease names another session is that session's to verify. A run with no
    // lease record, or a released one, has no owner and is listed as before. Expiry is not consulted:
    // expiry alone never proves the owner stopped (LeaseStore). A lease record that cannot be read hides
    // nothing: that run is listed for every session and the context names it by card id and error code
    // only, since the error message quotes the file and file contents never enter a session's context.
    // The default token is resolved only when a lease has to be compared, so a Stop outside any aidlc
    // state creates nothing.
    const ownedHere = (cardId: string): boolean => {
      let lease: Lease | undefined;
      try {
        lease = leases.read(lazy.lease().resourceKeys.card(repoKey, cardId));
      } catch (err) {
        lazy.rethrowLoadError(err);
        unreadable.push(`${cardId}: ${readErrorCode(err)}`);
        return true;
      }
      if (!lease || lease.released) return true;
      if (acting === undefined) acting = lazy.journal().resolveSessionId(env, cwd).session;
      return sameLeaseOwner(lease.owner, { session: acting, host });
    };
    const contexts: string[] = [];
    // The two checks are independent: a card-run record that cannot be read (of any goal) ends the DoD
    // check alone, and a failure of the planning check ends that reminder alone; neither hides the other.
    try {
      const pending: string[] = [];
      const stops: Array<{ goalId: string; runs: Array<{ cardId: string; state: string; receipt: ReceiptFreshness }> }> = [];
      for (const goal of active) {
        // A card a revision removed or superseded keeps its run as evidence; it is no longer the goal's work to verify,
        // unless the projection lists it again. Its lease is not read.
        const dropped = droppedCards(goal);
        const runs: Array<{ cardId: string; state: string; receipt: ReceiptFreshness }> = [];
        for (const run of store.listCardRuns(goal.id)) {
          if (dropped.has(run.cardId)) continue;
          if (!['BUILD', 'SHIP', 'REVIEW_FIX'].includes(run.state) || !ownedHere(run.cardId)) continue;
          const receipt = receiptFreshness(run);
          runs.push({ cardId: run.cardId, state: run.state, receipt });
          if (receipt === 'none') pending.push(`${run.cardId} (${run.state})`);
          else if (receipt === 'stale') pending.push(`${run.cardId} (${run.state}, DoD receipt of an earlier candidate)`);
        }
        if (runs.length) stops.push({ goalId: goal.id, runs });
      }
      const reminded = pending.length > 0 && !waiting;
      if (reminded) {
        const note = unreadable.length ? ` Card lease records could not be read, so these runs are listed for every session: ${unreadable.join('; ')}.` : '';
        contexts.push(`[aidlc] Verification is part of done: ${pending.join(', ')} have no fresh DoD receipt. Run the card's dod_command and paste the output before reporting the task complete. If a test fails, fix the code, not the test.${note}`);
      }
      // How the session ended, per goal with listed runs (card T0-STOP-JOURNAL, issue 499): the measurement a blocking Stop
      // would rest on. A failed append is dropped; the guard's answer does not depend on it.
      for (const { goalId, runs } of stops) {
        try {
          if (acting === undefined) acting = lazy.journal().resolveSessionId(env, cwd).session;
          // The event is the acting session's, which the hook event names; the process default session may be another one.
          const actor = { ...lazy.journal().currentActor(env), session: acting };
          lazy.journal().Journal.forGoal(paths.journal, goalId).append({ type: 'SESSION_STOPPED', goalId, actor, data: { session: acting, waiting, reminded, runs } });
        } catch (err) {
          lazy.rethrowLoadError(err);
        }
      }
    } catch (err) {
      lazy.rethrowLoadError(err);
      /* the DoD check is advisory */
    }
    try {
      contexts.push(...planningArtifactsContexts(cwd, env, active, leases, repoKey, host, session));
    } catch (err) {
      lazy.rethrowLoadError(err);
      // The session is told the check did not run, by error code only (git, config or a store read).
      contexts.push(`[aidlc] The planning-artifacts check did not run (${readErrorCode(err)}); run \`aidlc doctor\` and commit your own goal's planning artifacts before the session ends.`);
    }
    if (!contexts.length) return { exitCode: 0 };
    return stopContext(contexts.join(' '));
  } catch (err) {
    lazy.rethrowLoadError(err);
    return { exitCode: 0 };
  }
}

/**
 * One context per non-terminal goal whose lease this session holds on this host and whose claimed
 * planning files (intent, spec, plan, cards; `state/claims.ts`) are uncommitted on the main checkout
 * (R3). A goal whose lease another session holds, a released lease, a goal without a lease and a
 * checkout that is not a git repository add nothing (R4); expiry is not consulted, as for the card
 * leases above. A lease record that cannot be read adds nothing for its goal; a plan that cannot be
 * read names no extra cards for its goal only (`planningClaims` never throws); a git or config failure
 * throws and the caller replaces this reminder with a note that the check did not run, keeping the
 * DoD context: the reminder is advisory. Each path in the context is JSON-quoted and a goal id that
 * is not a plain identifier is JSON-quoted too, so neither ever forms a second instruction.
 */
function planningArtifactsContexts(cwd: string, env: NodeJS.ProcessEnv, active: Goal[], leases: LeaseStore, repoKey: string, host: string, session?: string): string[] {
  const repo = resolveRepoIdentity(cwd);
  if (!repo.isGit || !active.length) return [];
  let acting = session;
  const owned = active.filter((goal) => {
    let lease: Lease | undefined;
    try {
      lease = leases.read(lazy.lease().resourceKeys.goal(repoKey, goal.id));
    } catch (err) {
      lazy.rethrowLoadError(err);
      return false;
    }
    if (!lease || lease.released) return false;
    if (acting === undefined) acting = lazy.journal().resolveSessionId(env, cwd).session;
    return sameLeaseOwner(lease.owner, { session: acting, host });
  });
  if (!owned.length) return [];
  const dirs = loadProjectConfig(repo.mainRoot).config;
  const claims = lazy.claims().planningClaims(active, dirs, (ref) => {
    const file = path.join(repo.mainRoot, ref);
    return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  });
  const uncommitted = lazy.claims().uncommittedPlanningFiles(new GitProbe().status(repo.mainRoot), dirs);
  const contexts: string[] = [];
  for (const goal of owned) {
    const files = uncommitted.filter((file) => claims.get(file) === goal.id);
    // Each path is JSON-quoted, and so is a goal id that is not a plain identifier: a name carrying a
    // newline or a `[aidlc]` stays data inside its quotes.
    if (files.length) contexts.push(`[aidlc] Planning artifacts of goal ${lazy.claims().quoteId(goal.id)} are uncommitted on main: ${files.map(lazy.claims().quotePath).join(', ')}. Commit them before the session ends; another session sees only files it does not own.`);
  }
  return contexts;
}

/**
 * The routing line for a new request, followed by the config error while the config cannot be used, with what still passes
 * in `cwd` (as in the config's directory when not given).
 */
export function routeNewWork(event: HookEvent, configError?: HookConfigError, cwd?: string): HookResult {
  const routed = routeLine(event);
  const note = configError && `[aidlc] ${lazy.claims().quotePath(configError.file)} cannot be used (${configError.detail}), so the hook guards that read it deny every Bash command and every edit of another file until it is fixed. ${cwd === undefined ? CONFIG_REPAIR : configRepair(cwd)}`;
  const text = [routed, note].filter(Boolean).join('\n');
  return text ? { exitCode: 0, stdout: text } : { exitCode: 0 };
}

/**
 * Prompts Claude Code submits on its own or for another session: a background task's notification, a cross-session
 * message, a compaction summary and a skill body (card T1-EFF-HOOK-QUIET-2). UserPromptSubmit carries no source
 * field, so the text is the only signal.
 */
function machinePrompt(prompt: string): boolean {
  const text = prompt.trimStart();
  return text.startsWith('<task-notification>') || text.startsWith('This session is being continued from a previous conversation') || text.startsWith('Base directory for this skill:') || prompt.includes('<cross-session-message');
}

function routeLine(event: HookEvent): string | undefined {
  const prompt = String(event.prompt ?? '');
  if (machinePrompt(prompt)) return undefined;
  if (!/\b(build|implement|fix|add|create|deploy|release|migrate|ship|refactor|investigate)\b/i.test(prompt) || prompt.length < 24) return undefined;
  const routing = lazy.router().classifyRequest({ text: prompt });
  const guidance = routing.size === 'T2'
    ? 'T2: brief -> plan -> plan-forge audit -> card projection; one product checkpoint approves plan + projection together before execution.'
    : routing.size === 'T1'
      ? 'T1: concise plan points -> valid cards -> arc; no full forge where routing policy permits.'
      : 'T0: one coherent card via card-loop; no planning funnel.';
  return `${lazy.router().formatRouting(routing)}\n[aidlc] ${guidance} Confirm the size only if this routing is materially wrong; otherwise proceed under it.`;
}

/**
 * The hook event in the text of stdin. Text that holds no JSON object may stand for a tool call, so this throws and the hook
 * entries block. Blank text, and such text whose first event name is `Stop` or `UserPromptSubmit`, give `{}`.
 */
export function readStdinJson(text: string): HookEvent {
  try {
    const event: unknown = JSON.parse(text);
    if (typeof event === 'object' && event !== null && !Array.isArray(event)) return event as HookEvent;
  } catch {
    /* decided below, as JSON that is no object */
  }
  const name = /"hook_event_name"\s*:\s*"([^"]*)"/.exec(text)?.[1];
  if (!text.trim() || name === 'Stop' || name === 'UserPromptSubmit') return {};
  throw new Error('the hook event is not a JSON object');
}

/** The guards `aidlc hook <name>` runs by name; `auto` is the CLI's own name for `dispatchHook`. */
export const HOOK_NAMES = ['production-gate', 'protect-paths', 'protect-tests', 'secrets-guard', 'stdin-script', 'protect-git', 'verify-before-done', 'route-new-work'] as const;
export type HookName = (typeof HOOK_NAMES)[number];

/**
 * A name no guard answers to fails closed (card T1-SWEEP-HOOK-NAME): exit 0 would let a mistyped hook command allow every
 * action. The name is repository text, so it is printed as a JSON string in which every UTF-16 unit outside printable
 * ASCII is a four-digit escape (never JSON's short forms such as \n), and only `"` and `\` keep their two-character escapes.
 */
function unknownHookName(name: string): HookResult {
  const quoted = `"${name.replace(/["\\]|[^\x20-\x7e]/g, (c) => (c === '"' || c === '\\' ? `\\${c}` : `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`))}"`;
  return { exitCode: 2, stderr: `aidlc hook: unknown hook name ${quoted}; known names: auto, ${HOOK_NAMES.join(', ')}` };
}

/** `classic` decides `production-gate` and `protect-paths` with the older Bash classification, and `protect-paths` without `guardFiles`: the first pass of `dispatchHook`. */
export function runHook(name: HookName, event: HookEvent, options: { cwd?: string; env?: NodeJS.ProcessEnv; config?: LoadedHookConfig; classic?: boolean } = {}): HookResult {
  if (!(HOOK_NAMES as readonly string[]).includes(name)) return unknownHookName(name);
  const cwd = options.cwd ?? event.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  try {
    // The load is inside the try, so a throw of it on PreToolUse blocks as a guard's throw does (card T0-HOOK-NAME-FAIL-CLOSED).
    const config = options.config ?? loadHookConfig(cwd);
    // A config that cannot be used is never replaced by the defaults; the Stop output does not name it, since Stop context
    // starts another model turn at every turn end, while a prompt names it once per user turn.
    const error = isHookConfigError(config) ? config : undefined;
    return decideGuard(name, event, cwd, env, config, error, options.classic);
  } catch (err) {
    // A guard or config load that throws on PreToolUse blocks the call (card T0-HOOK-FAIL-CLOSED): the hook entry would exit 0 and
    // `aidlc hook` 1, and Claude Code runs the tool on both. On any other event the throw reaches the entry as before.
    if (event.hook_event_name !== 'PreToolUse') throw err;
    const message = (err instanceof Error ? err.message : String(err)).split(/\r\n|\r|\n/).join(' | ');
    return { exitCode: 2, stderr: `[aidlc hook] ${name} could not decide; the tool call is blocked: ${message}` };
  }
}

function decideGuard(name: HookName, event: HookEvent, cwd: string, env: NodeJS.ProcessEnv, config: LoadedHookConfig, error: HookConfigError | undefined, classic?: boolean): HookResult {
  switch (name) {
    case 'production-gate':
      return isHookConfigError(config) ? unusableConfig(name, event, cwd, env, config) : productionGate(event, env, config, cwd, classic);
    case 'protect-paths': {
      if (isHookConfigError(config)) return unusableConfig(name, event, cwd, env, config);
      const frozen = protectPaths(event, config, classic);
      // In the second pass, so it never replaces the block of another guard.
      return classic || !editPaths(event).length ? frozen : (guardFiles(event, cwd, env) ?? frozen);
    }
    case 'protect-tests':
      return isHookConfigError(config) ? unusableConfig(name, event, cwd, env, config) : protectTests(event, cwd, env, config);
    case 'secrets-guard':
      return secretsGuard(event);
    case 'stdin-script':
      return stdinScript(event);
    case 'protect-git':
      return protectGit(event);
    case 'verify-before-done':
      return verifyBeforeDone(cwd, env, hookSession(event, env), event);
    case 'route-new-work':
      return routeNewWork(event, error, cwd);
  }
}
