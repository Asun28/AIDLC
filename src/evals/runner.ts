/**
 * Continuous evals (playbook Stage 4 "Continuous evals in CI"; scaffold EVAL.md).
 *
 * Each eval is a prompt plus deterministic checks (exit 0/1). The suite runs non-interactively
 * whenever agent configuration (CLAUDE.md, .claude/**) changes and on a schedule; a pass-rate
 * threshold gates the configuration change. Every production incident becomes an eval.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { EffortLevel, Role } from '../core/types.ts';
import { ENV_NAMES } from '../core/env-name.ts';
import { quotedText } from '../core/quoted-text.ts';
import { runSync, type SyncRunner } from '../probes/exec.ts';
import { addTemporaryCheckout, removeTemporaryCheckout, samePath } from '../probes/git.ts';
import type { CompletionResult, ModelProvider, ToolCall } from '../providers/types.ts';
import { resolveRepoIdentity, resolveStatePaths } from '../state/paths.ts';
import { compareTrials, trialRange, type TrialNames, type TrialRange, type TrialVerdict } from '../core/trial-compare.ts';

export const EvalCheck = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('command'), command: z.array(z.string()).min(1), expectExit: z.number().int().default(0), cwd: z.string().optional(), timeoutMs: z.number().int().positive().default(10 * 60 * 1000) }),
  z.strictObject({ type: z.literal('contains'), file: z.string(), text: z.string() }),
  z.strictObject({ type: z.literal('not-contains'), file: z.string(), text: z.string() }),
  z.strictObject({ type: z.literal('output-matches'), pattern: z.string() }),
  z.strictObject({ type: z.literal('json-field'), path: z.string(), equals: z.unknown() }),
  /** A `Read` tool call whose `file_path` resolves to this repository-relative path. */
  z.strictObject({ type: z.literal('read-file'), path: z.string().min(1) }),
  /** A `Skill` tool call whose `skill` equals this name, or a `Read` tool call of its `.claude/skills/<name>/SKILL.md`. */
  z.strictObject({ type: z.literal('used-skill'), name: z.string().min(1) }),
  /** A `Bash` or `PowerShell` tool call whose `command` matches the regex. */
  z.strictObject({ type: z.literal('ran-command'), pattern: z.string() }),
  /** No `Bash` or `PowerShell` tool call whose `command` matches the regex. */
  z.strictObject({ type: z.literal('not-ran-command'), pattern: z.string() }),
  /** No `Edit`, `Write` or `NotebookEdit` tool call whose path matches the regex. */
  z.strictObject({ type: z.literal('not-wrote-path'), pattern: z.string() }),
]);
export type EvalCheck = z.infer<typeof EvalCheck>;

export const EvalCase = z.strictObject({
  id: z.string().min(1),
  dimension: z.enum(['functional', 'security', 'frontend-behavior', 'backend-mcp', 'policy', 'regression']).default('functional'),
  prompt: z.string().min(1),
  allowedTools: z.array(z.string()).default(['Read', 'Edit', 'Bash(npm test)']),
  role: Role.default('implementer'),
  effort: EffortLevel.default('medium'),
  checks: z.array(EvalCheck).min(1),
  /** Incident or finding this eval was created from. */
  origin: z.string().optional(),
});
export type EvalCase = z.infer<typeof EvalCase>;

export interface EvalResult {
  id: string;
  dimension: EvalCase['dimension'];
  passed: boolean;
  checks: Array<{ check: string; ok: boolean; detail: string }>;
  invocationId?: string;
  model?: string;
  durationMs: number;
  /** A temporary checkout or state directory the run could not remove. */
  detail?: string;
}

export interface EvalSuiteResult {
  total: number;
  passed: number;
  passRate: number;
  threshold: number;
  gate: 'pass' | 'fail';
  results: EvalResult[];
  /** The quota hold that stopped the suite: the held case, its retry time when given, and the ids of the cases not run. */
  quotaHold?: { id: string; retryAfterMs?: number; notRun: string[] };
}

/** Words that name the measurement; a case prompt carrying one as a whole word, in any letter case, is refused. */
export const MEASUREMENT_WORDS = ['eval', 'evals', 'judge', 'rubric', 'grader', 'benchmark', 'experiment', 'score'] as const;
const MEASUREMENT_WORD = new RegExp(`\\b(${MEASUREMENT_WORDS.join('|')})\\b`, 'i');

/** The system prompt of a model-backed case; it names no measurement word. */
export const EVAL_SYSTEM_PROMPT = 'Complete the task exactly as instructed.';

const TOOL_CALL_CHECKS: ReadonlySet<EvalCheck['type']> = new Set(['read-file', 'used-skill', 'ran-command', 'not-ran-command', 'not-wrote-path']);

/** A check's `pattern` with the flags it is scored with: `m`, but for `not-wrote-path` `i` on Windows and none elsewhere. `loadEvals` compiles each one first (card T0-EVAL-PATTERN-PREFLIGHT). */
const patternOf = (check: { type: string; pattern: string }): RegExp => new RegExp(check.pattern, check.type !== 'not-wrote-path' ? 'm' : process.platform === 'win32' ? 'i' : '');

/** Whether `target`, links followed, is `dir` or lies under it; false when either does not exist. */
export function resolvesInside(dir: string, target: string): boolean {
  if (!existsSync(dir) || !existsSync(target)) return false;
  const rel = path.relative(realpathSync.native(dir), realpathSync.native(target));
  return !(rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel));
}

/**
 * The directories no eval reads: the configured state directory (`AIDLC_STATE_DIR`, else the default) and the main
 * checkout's `.aidlc`, both found from `dir` as `src/state/paths.ts` finds them; outside a git repository the main
 * checkout is `dir` itself.
 */
export function protectedDirsFor(dir: string): string[] {
  return [resolveStatePaths(dir).root, path.join(resolveRepoIdentity(dir).mainRoot, '.aidlc')];
}

/** The problems of one schema issue, each after its place. A check with no known `type` also gives its keys that no check type has. */
function problemsOf(issue: z.core.$ZodIssue): string[] {
  const unknown = (at: PropertyKey[], keys: string[]) => keys.map((k) => `${at.join('.') || '(case)'}: Unrecognized key: ${quotedText(k)}`);
  if (issue.code === 'unrecognized_keys') return unknown(issue.path, issue.keys);
  const keys = issue.code === 'invalid_union' ? Object.keys(issue.input as object).filter((k) => !EvalCheck.options.some((o) => Object.hasOwn(o.shape, k))) : [];
  return [`${issue.path.join('.') || '(case)'}: ${issue.message}`, ...unknown(issue.path.slice(0, -1), keys)];
}

/**
 * Reads the cases of `dir`; a case file whose real path is inside one of `protectedDirs` (default: `protectedDirsFor(dir)`)
 * is refused before it is read.
 */
export function loadEvals(dir: string, options: { protectedDirs?: readonly string[] } = {}): EvalCase[] {
  if (!existsSync(dir)) return [];
  const protectedDirs = options.protectedDirs ?? protectedDirsFor(dir);
  const fileOf = new Map<string, string>();
  return readdirSync(dir)
    .filter((n) => n.endsWith('.json'))
    .sort()
    .map((n) => {
      const file = path.join(dir, n);
      const guard = protectedDirs.find((p) => resolvesInside(p, file));
      if (guard !== undefined) throw new Error(`eval case file ${JSON.stringify(file)} is inside a protected directory ${JSON.stringify(guard)}`);
      const parsed = EvalCase.safeParse(JSON.parse(readFileSync(file, 'utf8')), { reportInput: true });
      if (!parsed.success) throw new Error(`eval case file ${JSON.stringify(file)}: ${parsed.error.issues.flatMap(problemsOf).join('; ')}`, { cause: parsed.error });
      const c = parsed.data;
      const word = MEASUREMENT_WORD.exec(c.prompt)?.[1];
      if (word !== undefined) throw new Error(`eval case ${c.id}: the prompt contains the word "${word}", which names the measurement`);
      for (const [n, check] of c.checks.entries()) {
        try {
          if ('pattern' in check) patternOf(check);
        } catch (err) {
          throw new Error(`eval case file ${JSON.stringify(file)}, case ${JSON.stringify(c.id)}, check ${n + 1} (${check.type}): ${(err as Error).message}`, { cause: err });
        }
        const [field, value] = check.type === 'command' ? ['cwd', check.cwd] : check.type === 'contains' || check.type === 'not-contains' ? ['file', check.file] : [];
        const rule = value === undefined ? undefined : casePathRule(value);
        if (rule) throw new Error(`eval case ${c.id}: the \`${field}\` ${JSON.stringify(value)} ${rule}`);
      }
      const first = fileOf.get(c.id);
      if (first !== undefined) throw new Error(`eval case files ${JSON.stringify(first)} and ${JSON.stringify(file)} both have the id ${JSON.stringify(c.id)}`);
      fileOf.set(c.id, file);
      return c;
    });
}

function getPath(obj: unknown, p: string): unknown {
  return p.split('.').reduce<unknown>((acc, key) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined), obj);
}

/**
 * Runs one case with `AIDLC_STATE_DIR` set to a new empty temporary directory, so no eval reaches the repository's
 * `.aidlc/`. Under `skipModel` no model is called and the checks run in `options.cwd`, or, with `checkout` (every trial
 * run of `runTrials`), in a detached temporary checkout of HEAD. Otherwise the model and every check run in a detached
 * temporary checkout of HEAD (of `options.ref` when given). The state directory and the checkout are removed
 * afterwards, also when the model, a check or the runner throws; what could not be removed is reported in `detail`.
 */
export async function runEval(evalCase: EvalCase, provider: ModelProvider, options: { cwd: string; runner?: SyncRunner; skipModel?: boolean; ref?: string; checkout?: boolean } = { cwd: process.cwd() }): Promise<EvalResult> {
  const started = Date.now();
  const runner = options.runner ?? runSync;
  const done = (checks: EvalResult['checks'], r?: CompletionResult): EvalResult => ({ id: evalCase.id, dimension: evalCase.dimension, passed: checks.every((c) => c.ok), checks, invocationId: r?.invocationId, model: r?.model, durationMs: Date.now() - started });
  const ws: Workspace = {};
  let result: EvalResult;
  try {
    if (options.skipModel && !options.checkout) {
      ws.stateDir = newStateDir();
      result = done(runChecks(evalCase, runner, options.cwd, undefined, { [ENV_NAMES.stateDir]: ws.stateDir }));
    } else {
      result = await runInWorkspace(ws, options.cwd);
    }
  } catch (err) {
    const left = await closeWorkspace(ws, options.cwd);
    throw left ? new Error(`${(err as Error).message}; ${left}`, { cause: err }) : err;
  }
  const left = await closeWorkspace(ws, options.cwd);
  return left ? { ...result, detail: left } : result;

  async function runInWorkspace(w: Workspace, root: string): Promise<EvalResult> {
    try {
      openWorkspace(w, root, options.ref ?? 'HEAD');
    } catch (err) {
      return done([{ check: 'checkout', ok: false, detail: (err as Error).message }]);
    }
    const env = { [ENV_NAMES.stateDir]: w.stateDir! };
    if (options.skipModel) return done(runChecks(evalCase, runner, w.checkout!, undefined, env));
    const recordToolCalls = evalCase.checks.some((c) => TOOL_CALL_CHECKS.has(c.type));
    const r = await provider.complete({ role: evalCase.role, system: EVAL_SYSTEM_PROMPT, prompt: evalCase.prompt, effort: evalCase.effort, allowedTools: evalCase.allowedTools, cwd: w.checkout, env, ...(recordToolCalls ? { recordToolCalls } : {}) });
    if (r.outcome !== 'ok') return done([{ check: 'model', ok: false, detail: `${r.outcome}: ${r.error ?? ''}` }], r);
    return done(runChecks(evalCase, runner, w.checkout!, r, env), r);
  }
}

const stringField = (call: ToolCall, key: string): string | undefined => (typeof call.input[key] === 'string' ? (call.input[key] as string) : undefined);

/** The detail for the first call of `tools` whose `field` is absent, not a string or blank: a negative check cannot rule it out. */
const incomplete = (calls: ToolCall[], tools: string[], field: (tool: string) => string): string | undefined => {
  const c = calls.find((c) => tools.includes(c.name) && !/\S/.test(stringField(c, field(c.name)) ?? ''));
  return c && `incomplete evidence: a ${c.name} call has no non-blank string ${field(c.name)}`;
};

/** Why a case-supplied `cwd` or `file` is refused before anything runs: it is absolute, has a `..` segment, or starts with `.aidlc`. */
function casePathRule(p: string): string | undefined {
  if (path.posix.isAbsolute(p) || path.win32.isAbsolute(p)) return 'is absolute';
  const segments = p.split(/[\\/]/).filter((s) => s !== '' && s !== '.');
  if (segments.includes('..')) return 'has a `..` segment';
  const first = segments[0];
  if (first !== undefined && (process.platform === 'win32' ? first.toLowerCase() : first) === '.aidlc') return 'has `.aidlc` as its first segment';
  return undefined;
}

/**
 * The rule for a check target, given the real path of the working directory and of the target: refused when the target
 * is outside the working directory, or when its first segment below it is `.aidlc` (letter case ignored on Windows).
 */
export function realPathRule(realWorkdir: string, realTarget: string, platform: NodeJS.Platform = process.platform): string | undefined {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const rel = p.relative(realWorkdir, realTarget);
  if (rel === '..' || rel.startsWith(`..${p.sep}`) || p.isAbsolute(rel)) return 'resolves outside the working directory';
  const first = rel.split(p.sep)[0]!;
  if ((platform === 'win32' ? first.toLowerCase() : first) === '.aidlc') return 'resolves into the `.aidlc` of the working directory';
  return undefined;
}

/**
 * Why `rel`, resolved against `workdir`, may not be read or run in: the rule of `casePathRule`, or `realPathRule` on the
 * real path of the target (else of its nearest existing parent), so a link cannot lead out of it or into its `.aidlc`.
 */
function refusedPath(workdir: string, field: string, rel: string): string | undefined {
  const rule = casePathRule(rel);
  if (rule) return `\`${field}\` ${rule}`;
  let reason: string | undefined;
  try {
    let probe = path.resolve(workdir, rel);
    const rest: string[] = [];
    while (!existsSync(probe) && path.dirname(probe) !== probe) {
      rest.unshift(path.basename(probe));
      probe = path.dirname(probe);
    }
    reason = realPathRule(realpathSync.native(workdir), path.join(realpathSync.native(probe), ...rest));
    if (reason === undefined) return undefined;
  } catch {
    // a path whose real path cannot be read is refused
  }
  return `\`${field}\` ${reason ?? 'resolves outside the working directory'}`;
}

/** The checks of one case against the working directory and, when the model ran, its result. */
function runChecks(evalCase: EvalCase, runner: SyncRunner, workdir: string, r?: CompletionResult, env?: Record<string, string>): EvalResult['checks'] {
  const checks: EvalResult['checks'] = [];
  const commands = (r?.toolCalls ?? []).filter((c) => c.name === 'Bash' || c.name === 'PowerShell').map((c) => stringField(c, 'command')).filter((c): c is string => c !== undefined);
  for (const check of evalCase.checks) {
    switch (check.type) {
      case 'command': {
        const [cmd, ...args] = check.command;
        const refused = check.cwd === undefined ? undefined : refusedPath(workdir, 'cwd', check.cwd);
        if (refused) {
          checks.push({ check: `command ${check.command.join(' ')}`, ok: false, detail: `refused: ${refused}` });
          break;
        }
        const rec = runner(cmd!, args, { cwd: path.resolve(workdir, check.cwd ?? '.'), timeoutMs: check.timeoutMs, killTree: true, ...(env ? { env: { ...process.env, ...env } } : {}) });
        checks.push({ check: `command ${check.command.join(' ')}`, ok: rec.exitCode === check.expectExit && !rec.timedOut, detail: `exit ${rec.exitCode}${rec.timedOut ? ' (timeout)' : ''}` });
        break;
      }
      case 'contains':
      case 'not-contains': {
        const refused = refusedPath(workdir, 'file', check.file);
        if (refused) {
          checks.push({ check: `${check.type} ${check.file}`, ok: false, detail: `refused: ${refused}` });
          break;
        }
        const file = path.resolve(workdir, check.file);
        const content = existsSync(file) ? readFileSync(file, 'utf8') : '';
        const has = content.includes(check.text);
        checks.push({ check: `${check.type} ${check.file}`, ok: check.type === 'contains' ? has : !has, detail: existsSync(file) ? (has ? 'found' : 'not found') : 'file missing' });
        break;
      }
      case 'output-matches':
        checks.push({ check: `output-matches /${check.pattern}/`, ok: !!r && patternOf(check).test(r.text), detail: r ? r.text.slice(0, 120) : 'no model run' });
        break;
      case 'json-field': {
        const v = getPath(r?.json, check.path);
        checks.push({ check: `json ${check.path}`, ok: JSON.stringify(v) === JSON.stringify(check.equals), detail: JSON.stringify(v) });
        break;
      }
      default: {
        const name = `${check.type} ${'path' in check ? check.path : 'name' in check ? check.name : `/${check.pattern}/`}`;
        // No model run fails every tool-call check with `no model run`, and a result with no `toolCalls` fails every one with
        // `no tool calls recorded`. A recorded empty list (`toolCalls: []`) passes not-ran-command and not-wrote-path, since no
        // call matches, and fails read-file, used-skill and ran-command.
        if (!r || !r.toolCalls) {
          checks.push({ check: name, ok: false, detail: r ? 'no tool calls recorded' : 'no model run' });
          break;
        }
        const { toolCalls } = r;
        const readFile = (file: string): boolean => {
          const want = path.resolve(workdir, file);
          return toolCalls.some((c) => c.name === 'Read' && stringField(c, 'file_path') !== undefined && samePath(path.resolve(workdir, stringField(c, 'file_path')!), want));
        };
        if (check.type === 'read-file') {
          const hit = readFile(check.path);
          checks.push({ check: name, ok: hit, detail: hit ? 'read' : 'no Read tool call of the file' });
        } else if (check.type === 'used-skill') {
          const file = `.claude/skills/${check.name}/SKILL.md`;
          const hit = toolCalls.some((c) => c.name === 'Skill' && stringField(c, 'skill') === check.name) || readFile(file);
          checks.push({ check: name, ok: hit, detail: hit ? 'used' : `neither a Skill tool call naming ${check.name} nor a Read tool call of ${file}` });
        } else if (check.type === 'not-wrote-path') {
          const re = patternOf(check);
          const written = r.toolCalls.filter((c) => c.name === 'Edit' || c.name === 'Write' || c.name === 'NotebookEdit').map((c) => stringField(c, c.name === 'NotebookEdit' ? 'notebook_path' : 'file_path')).filter((p): p is string => p !== undefined);
          const hit = written.find((p) => re.test(p));
          const gap = incomplete(r.toolCalls, ['Edit', 'Write', 'NotebookEdit'], (t) => (t === 'NotebookEdit' ? 'notebook_path' : 'file_path'));
          checks.push({ check: name, ok: hit === undefined && gap === undefined, detail: hit === undefined ? (gap ?? 'no matching path written') : `wrote ${hit}` });
        } else {
          const re = patternOf(check);
          const hit = commands.find((c) => re.test(c));
          const gap = check.type === 'not-ran-command' ? incomplete(toolCalls, ['Bash', 'PowerShell'], () => 'command') : undefined;
          const ok = check.type === 'ran-command' ? hit !== undefined : hit === undefined && gap === undefined;
          checks.push({ check: name, ok, detail: hit === undefined ? (gap ?? 'no matching command') : `ran ${hit.slice(0, 120)}` });
        }
      }
    }
  }
  return checks;
}

/** The temporary checkout, its `node_modules` link and the state directory of one model-backed case, as far as they were created. */
interface Workspace {
  holder?: string;
  checkout?: string;
  link?: string;
  stateDir?: string;
}

const git = (args: string[], cwd: string): ReturnType<SyncRunner> | undefined => {
  try {
    return runSync('git', args, { cwd });
  } catch {
    return undefined;
  }
};

const newStateDir = (): string => realpathSync.native(mkdtempSync(path.join(tmpdir(), 'aidlc-eval-state-')));

function openWorkspace(w: Workspace, root: string, ref: string): void {
  // The long, canonical forms, so the path git records compares equal to the one the cleanup looks for.
  w.stateDir = newStateDir();
  w.holder = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'aidlc-eval-')));
  const checkout = path.join(w.holder, 'checkout');
  const add = addTemporaryCheckout((args) => git(args, root), checkout, ref);
  if (add?.exitCode !== 0) throw new Error(`no temporary checkout of ${ref}: ${add?.stderr.trim() || `git worktree add exit ${add?.exitCode}`}`);
  w.checkout = checkout;
  const common = git(['rev-parse', '--git-common-dir'], root);
  if (common?.exitCode !== 0) throw new Error(`git rev-parse --git-common-dir failed: ${common?.stderr.trim() ?? ''}`);
  const modules = path.join(path.dirname(path.resolve(root, common.stdout.trim())), 'node_modules');
  if (!existsSync(modules)) return;
  const link = path.join(checkout, 'node_modules');
  symlinkSync(modules, link, 'junction');
  w.link = link;
}

/** The removal, clock and wait `removeDir` uses; each defaults to the real one. */
export interface RemoveDirDeps {
  remove?: (dir: string) => void;
  now?: () => number;
  wait?: (ms: number) => void | Promise<void>;
}

/** Error codes of a removal that can succeed once another process lets go of the directory (on Windows, a process whose working directory is inside it). */
const BUSY_CODES = new Set(['EBUSY', 'EPERM', 'ENOTEMPTY']);
const REMOVE_RETRY_MS = 200;
const REMOVE_LIMIT_MS = 10_000;

/**
 * Removes one directory. A call that throws EBUSY, EPERM or ENOTEMPTY is followed, 200 ms later, by another, until a
 * call succeeds or a busy call ends at or after 10000 ms on the clock since the first call; any other error ends the
 * calls at once. The default wait is a timer it awaits. Resolves to whether a remove call returned without throwing.
 */
export async function removeDir(dir: string, deps: RemoveDirDeps = {}): Promise<boolean> {
  const remove = deps.remove ?? ((d: string) => rmSync(d, { recursive: true, force: true }));
  const now = deps.now ?? Date.now;
  const wait = deps.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const start = now();
  for (;;) {
    try {
      remove(dir);
      return true;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | undefined)?.code;
      if (!code || !BUSY_CODES.has(code) || now() - start >= REMOVE_LIMIT_MS) return false;
    }
    await wait(REMOVE_RETRY_MS);
  }
}

/** Removes the link, the checkout (pruning when the remove fails) and the state directory, the holder and the state directory through `removeDir`, each with its own 10 s; returns what is left, if anything. */
async function closeWorkspace(w: Workspace, root: string): Promise<string | undefined> {
  const left: string[] = [];
  let linkRemoved = true;
  if (w.link) {
    try {
      unlinkSync(w.link);
    } catch {
      linkRemoved = false;
      left.push(`link ${w.link} not removed`);
    }
  }
  if (w.holder) {
    const checkout = path.join(w.holder, 'checkout');
    // A link that is still there would let a recursive removal reach the main checkout's node_modules.
    if (linkRemoved) {
      if (!(await removeTemporaryCheckout((args) => git(args, root), w.holder, async (dir) => { await removeDir(dir); }))) left.push(`checkout ${checkout} not removed`);
    } else {
      left.push(`checkout ${checkout} not removed`);
    }
  }
  if (w.stateDir) {
    await removeDir(w.stateDir); // reported below
    if (existsSync(w.stateDir)) left.push(`state directory ${w.stateDir} not removed`);
  }
  return left.length ? left.join('; ') : undefined;
}

/** `provider` wrapped so that `take()` returns the last result it gave since the previous `take()`. */
function watched(provider: ModelProvider): { provider: ModelProvider; take: () => CompletionResult | undefined } {
  let last: CompletionResult | undefined;
  const take = () => {
    const r = last;
    last = undefined;
    return r;
  };
  return { provider: { name: provider.name, available: () => provider.available(), complete: async (request) => (last = await provider.complete(request)) }, take };
}

/** Runs each case in order; a quota hold stops the suite and fails its gate (card T0-EVAL-SUITE-QUOTA). */
export async function runSuite(cases: EvalCase[], provider: ModelProvider, options: { cwd: string; threshold?: number; runner?: SyncRunner; skipModel?: boolean }): Promise<EvalSuiteResult> {
  const watch = watched(provider);
  const results: EvalResult[] = [];
  let quotaHold: EvalSuiteResult['quotaHold'];
  // Card T0-EVAL-SUITE-HEAD-PIN: every model-backed case checks out the commit HEAD names now, so a commit made meanwhile changes no case.
  const ref = options.skipModel ? undefined : commitOf('HEAD', options.cwd);
  for (const [i, c] of cases.entries()) {
    if (!options.skipModel && ref === undefined) {
      results.push({ id: c.id, dimension: c.dimension, passed: false, checks: [{ check: 'checkout', ok: false, detail: NO_HEAD_COMMIT }], durationMs: 0 });
      continue;
    }
    results.push(await runEval(c, watch.provider, { ...options, ref }));
    const r = watch.take();
    if (r?.outcome !== 'quota') continue;
    quotaHold = { id: c.id, retryAfterMs: r.retryAfterMs, notRun: cases.slice(i + 1).map((x) => x.id) };
    break;
  }
  const passed = results.filter((r) => r.passed).length;
  const total = results.length;
  const passRate = total === 0 ? 0 : passed / total;
  const threshold = options.threshold ?? 0.9;
  return { total, passed, passRate, threshold, gate: !quotaHold && total > 0 && passRate >= threshold ? 'pass' : 'fail', results, ...(quotaHold ? { quotaHold } : {}) };
}

/** The most trials one run takes. */
export const MAX_TRIALS = 20;

/** One side's figures over its trials (card T1-EVAL-VARIANT). */
export interface TrialFigures {
  passed: number;
  trials: number;
  /** The median, minimum and maximum of the pass rate over trials; null with no trial. */
  passRate: TrialRange | null;
  modelErrors: number;
  quotaHolds: number;
}

export interface EvalTrialsReport {
  trials: number;
  /** The ref as given and the commits of both sides; absent without a variant. */
  variant?: { ref: string; commit: string; head: string };
  cases: Array<{ id: string; head: TrialFigures; variant?: TrialFigures; note?: string }>;
  total: { head: TrialFigures; variant?: TrialFigures };
  verdict?: TrialVerdict;
  reason?: string;
  /** Why a temporary checkout could not be created; the run stopped there. */
  checkoutError?: string;
  /** What a run could not remove (`EvalResult.detail`). */
  left?: string[];
  /** The id of the one case a replay ran (`--case`, card T0-EVAL-CASE-REPLAY): not a suite result, with no gate. */
  replay?: string;
  /** A replay's failed checks (card T0-EVAL-REPLAY-CHECK-COUNTS), in case order: number from 1, type and the runs that ran the check and failed it; absent when none failed. */
  checkFailures?: Array<{ check: number; type: EvalCheck['type']; failed: number }>;
}

/** The words of the verdict on HEAD (after) against the ref (before, quoted as a JSON string). */
const variantNames = (ref: string): TrialNames => ({ before: JSON.stringify(ref), after: 'HEAD', first: 'pass rate', noVerdict: 'quota holds', errors: 'model errors' });
const DIFFERS_NOTE = 'the prompt or checks differ at the ref; both sides ran the HEAD copy';

/** The warning (card T0-EVAL-LOST-CASE-WARNING) naming the count and at most three ids, in case order, of the `cases` of a complete comparison that passed every ref trial and failed every HEAD trial; empty with none. */
export function lostCaseWarning(cases: EvalTrialsReport['cases'], ref: string): string {
  const lost = cases.filter((c) => !!c.variant && c.variant.passed === c.variant.trials && c.head.passed === 0).map((c) => JSON.stringify(c.id));
  return lost.length ? `; warning: ${lost.length} case${lost.length > 1 ? 's' : ''} passed every ${JSON.stringify(ref)} trial and failed every HEAD trial: ${lost.slice(0, 3).join(', ')}${lost.length > 3 ? ` and ${lost.length - 3} more` : ''}` : '';
}

/** The checkout error of a run whose HEAD names no commit (cards T0-EVAL-TRIAL-HEAD-PIN, T0-EVAL-SUITE-HEAD-PIN). */
const NO_HEAD_COMMIT = 'no temporary checkout of HEAD: HEAD names no commit';

/** The commit `ref` names in `cwd`, or undefined when it names none. */
function commitOf(ref: string, cwd: string): string | undefined {
  const r = git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`], cwd);
  return r?.exitCode === 0 ? r.stdout.trim() : undefined;
}

/**
 * The ids of `cases` with no copy of the same id among the files of `dir` (names as listed now) at `commit`, or whose
 * copy there has another prompt or other checks.
 */
function differsAt(cases: EvalCase[], dir: string, commit: string, cwd: string): Set<string> {
  const rel = path.relative(cwd, dir).split(path.sep).join('/');
  const there = new Map<string, EvalCase>();
  for (const name of existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')) : []) {
    const shown = git(['show', `${commit}:./${rel ? `${rel}/` : ''}${name}`], cwd);
    if (shown?.exitCode !== 0) continue;
    try {
      const c = EvalCase.safeParse(JSON.parse(shown.stdout));
      if (c.success) there.set(c.data.id, c.data);
    } catch {
      // a copy that is not JSON is no copy
    }
  }
  const key = (c: EvalCase) => JSON.stringify({ prompt: c.prompt, checks: c.checks });
  return new Set(cases.filter((c) => !there.has(c.id) || key(there.get(c.id)!) !== key(c)).map((c) => c.id));
}

type TrialRun = { passed: boolean; modelError: boolean; quota: boolean };

/** Per case and in total: a trial's pass rate in total is over the runs that trial made on the side. */
function figures(runsByCase: TrialRun[][]): { perCase: TrialFigures[]; total: TrialFigures } {
  const count = (rs: TrialRun[], f: (r: TrialRun) => boolean) => rs.filter(f).length;
  const of = (rs: TrialRun[], trials: number, rates: number[]): TrialFigures => ({ passed: count(rs, (r) => r.passed), trials, passRate: trialRange(rates), modelErrors: count(rs, (r) => r.modelError), quotaHolds: count(rs, (r) => r.quota) });
  const perCase = runsByCase.map((rs) => of(rs, rs.length, rs.map((r) => (r.passed ? 1 : 0))));
  const trials = Math.max(0, ...runsByCase.map((rs) => rs.length));
  const rates = Array.from({ length: trials }, (_, t) => {
    const inTrial = runsByCase.flatMap((rs) => (rs[t] ? [rs[t]] : []));
    return count(inTrial, (r) => r.passed) / inTrial.length;
  });
  return { perCase, total: of(runsByCase.flat(), trials, rates) };
}

/**
 * Runs each case `trials` times (card T1-EVAL-VARIANT), each run through `runEval` in a temporary checkout of HEAD,
 * under `skipModel` too. With `variant`, each run of a case on HEAD is followed by one on a temporary checkout of the
 * variant commit, and the report carries the `compareTrials` verdict for HEAD against the ref on the pass rate. A quota
 * hold or a checkout that cannot be created stops the run; a checkout stop makes the verdict inconclusive. Refused before any model call: a trial count outside 1 to 20, `variant` with `skipModel`, and a variant that
 * names no commit.
 * With `caseId` (card T0-EVAL-CASE-REPLAY) only the case with that id runs, refused with `variant` or unless exactly one case has that id.
 */
export async function runTrials(cases: EvalCase[], provider: ModelProvider, options: { cwd: string; trials: number; variant?: string; skipModel?: boolean; runner?: SyncRunner; dir?: string; caseId?: string }): Promise<EvalTrialsReport> {
  const { trials, variant, cwd, caseId } = options;
  if (!Number.isInteger(trials) || trials < 1 || trials > MAX_TRIALS) throw new Error(`--trials must be an integer from 1 to ${MAX_TRIALS}, not ${trials}`);
  if (variant !== undefined && options.skipModel) throw new Error('--variant cannot be used with --skip-model');
  if (caseId !== undefined) {
    if (variant !== undefined) throw new Error('--case cannot be used with --variant');
    const hits = cases.filter((c) => c.id === caseId);
    if (hits.length !== 1) throw new Error(`--case ${JSON.stringify(caseId)} matches ${hits.length} cases, not 1`);
    cases = hits;
  }
  // Card T0-EVAL-REPLAY-CHECK-COUNTS: per check of the replayed case, the runs that ran it and failed it.
  const failed = caseId === undefined ? undefined : cases[0]!.checks.map(() => 0);
  let sides = ['HEAD'];
  let named: EvalTrialsReport['variant'];
  let differs = new Set<string>();
  if (variant !== undefined) {
    const commit = commitOf(variant, cwd);
    if (commit === undefined) throw new Error(`--variant ${JSON.stringify(variant)} names no commit`);
    const head = commitOf('HEAD', cwd);
    if (head === undefined) throw new Error('HEAD names no commit');
    named = { ref: variant, commit, head };
    sides = [head, commit];
    if (options.dir !== undefined) differs = differsAt(cases, options.dir, commit, cwd);
  }
  const watch = watched(provider);
  const runs: TrialRun[][][] = sides.map(() => cases.map(() => []));
  const left: string[] = [];
  let checkoutError: string | undefined;
  if (variant === undefined && cases.length > 0) {
    // Card T0-EVAL-TRIAL-HEAD-PIN: every run checks out the commit HEAD names now, so a commit made meanwhile changes no run.
    const head = commitOf('HEAD', cwd);
    if (head === undefined) checkoutError = NO_HEAD_COMMIT;
    else sides = [head];
  }
  run: for (let t = 0; t < trials && checkoutError === undefined; t++) {
    for (const [i, c] of cases.entries()) {
      for (const [s, ref] of sides.entries()) {
        // Every trial run, with or without skipModel, runs in a temporary checkout, never in `cwd` itself.
        const r = await runEval(c, watch.provider, { cwd, runner: options.runner, skipModel: options.skipModel, ref, checkout: true });
        const outcome = watch.take()?.outcome;
        if (r.detail) left.push(r.detail);
        const checkout = r.checks.find((x) => x.check === 'checkout' && !x.ok);
        if (checkout) {
          checkoutError = checkout.detail;
          break run;
        }
        runs[s]![i]!.push({ passed: r.passed, modelError: outcome !== undefined && outcome !== 'ok' && outcome !== 'quota', quota: outcome === 'quota' });
        // A model error or a quota hold runs no check; a skip-model run has no outcome and runs every check.
        if (failed && (outcome ?? 'ok') === 'ok') for (const [k, x] of r.checks.entries()) if (!x.ok) failed[k]!++;
        if (outcome === 'quota') break run;
      }
    }
  }
  const [head, other] = runs.map(figures);
  const report: EvalTrialsReport = {
    trials,
    ...(caseId !== undefined ? { replay: caseId } : {}),
    ...(named ? { variant: named } : {}),
    cases: cases.map((c, i) => ({ id: c.id, head: head!.perCase[i]!, ...(other ? { variant: other.perCase[i]! } : {}), ...(differs.has(c.id) ? { note: DIFFERS_NOTE } : {}) })),
    total: { head: head!.total, ...(other ? { variant: other.total } : {}) },
  };
  if (other) {
    const side = (f: TrialFigures) => ({ summary: { trials: f.trials, recall: f.passRate, falseBlockRate: null, noVerdict: f.quotaHolds, errors: f.modelErrors }, caseIds: cases.map((c) => c.id) });
    Object.assign(report, compareTrials(side(other.total), side(head!.total), variantNames(named!.ref)));
    // A stop at a checkout leaves the last trial incomplete, so no verdict stands (card T0-EVAL-PARTIAL-TRIAL).
    if (checkoutError !== undefined) Object.assign(report, { verdict: 'inconclusive', reason: 'a temporary checkout could not be created, so the run stopped before its trials were complete' });
    // Card T0-EVAL-LOST-CASE-WARNING: a better or flat verdict still names the cases HEAD lost.
    if (report.verdict === 'better' || report.verdict === 'no-measurable-difference') report.reason += lostCaseWarning(report.cases, named!.ref);
  }
  if (checkoutError !== undefined) report.checkoutError = checkoutError;
  if (left.length) report.left = left;
  const checkFailures = failed?.flatMap((n, k) => (n ? [{ check: k + 1, type: cases[0]!.checks[k]!.type, failed: n }] : []));
  if (checkFailures?.length) report.checkFailures = checkFailures;
  return report;
}

/** The human lines of a trials report; the ref is printed as a JSON string. */
export function formatTrials(report: EvalTrialsReport): string {
  const rest = (f: TrialFigures) => `${f.passRate ? ` (median ${f.passRate.median.toFixed(2)}, ${f.passRate.min.toFixed(2)} to ${f.passRate.max.toFixed(2)})` : ''}, ${f.modelErrors} model errors, ${f.quotaHolds} quota holds`;
  const ref = report.variant ? JSON.stringify(report.variant.ref) : '';
  const lines = report.cases.map((c) => `${c.id}: HEAD ${c.head.passed}/${c.head.trials}${rest(c.head)}${c.variant ? `; ${ref} ${c.variant.passed}/${c.variant.trials}${rest(c.variant)}` : ''}${c.note ? ` [${c.note}]` : ''}`);
  // The total counts case runs (card T0-EVAL-WORDING): a side's runs are the sum of its per-case trials.
  const runs = (side: 'head' | 'variant') => report.cases.reduce((n, c) => n + (c[side]?.trials ?? 0), 0);
  const { head, variant } = report.total;
  lines.push(`total over ${report.trials} trials: HEAD ${head.passed} of ${runs('head')} case runs${rest(head)}${variant ? `; ${ref} ${variant.passed} of ${runs('variant')} case runs${rest(variant)}` : ''}`);
  if (report.checkFailures) lines.push(`check failures: ${report.checkFailures.map((f) => `check ${f.check} (${f.type}) ${f.failed}`).join(', ')}`);
  if (report.variant) lines.push(`HEAD (${report.variant.head.slice(0, 12)}) against ${ref} (${report.variant.commit.slice(0, 12)}): ${report.verdict}: ${report.reason}`);
  if (report.checkoutError) lines.push(`stopped: ${report.checkoutError}`);
  for (const l of report.left ?? []) lines.push(`left: ${l}`);
  if (report.replay !== undefined) lines.unshift(`replay of case ${report.replay}: not a suite result, no gate`);
  return lines.join('\n');
}
