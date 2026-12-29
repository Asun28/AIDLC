/**
 * Project configuration (`aidlc.config.json`), kept deliberately small: paths, base/mode,
 * the single ship path (with its GitHub gate options), review pool, worker cap, model family and hook settings.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { IsoTimestamp, ReviewEffortPolicy, ShipMode } from './core/types.ts';
import { DEFAULT_SCAN_SETUP_STEPS, DEFAULT_TRANSIENT_STEPS } from './core/ci-policy.ts';
import { envValue } from './core/env-name.ts';

const nonBlank = z.string().regex(/\S/, 'must not be blank');
const pattern = nonBlank.refine((p) => {
  try {
    return !new RegExp(p).test('');
  } catch {
    return false;
  }
}, 'must be a regular expression that does not match an empty line');

/** The card registry directory when the configuration names none: the schema, `aidlc init` and the GitHub ship read it. */
export const DEFAULT_CARDS_DIR = 'specs/tasks';
/** The hook lists when the configuration names none (`DEFAULT_HOOK_CONFIG`); `templates/aidlc.config.json` lists the same. */
export const DEFAULT_TEST_PATH_PATTERNS: readonly string[] = ['(^|/)tests?/', '\\.test\\.[cm]?[jt]sx?$', '\\.spec\\.[cm]?[jt]sx?$', '_test\\.(py|go|kt)$', '(^|/)src/test/'];
export const DEFAULT_PRODUCTION_PATTERNS: readonly string[] = ['\\b(deploy|release|rollout|promote|apply)\\b(?:[^\\n](?!\\b(deploy|release|rollout|promote|apply)\\b))*?\\b(?=(prod|production|live)\\b)(?<!(?<![\\w-])T\\d+-(?:[A-Z0-9]+-){0,125})', '\\b(?=(prod|production)\\b)(?<!(?<![\\w-])T\\d+-(?:[A-Z0-9]+-){0,125})(?:[^\\n](?!\\b(?=(prod|production)\\b)(?<!(?<![\\w-])T\\d+-(?:[A-Z0-9]+-){0,125})))*?\\b(deploy|release|rollout|promote|apply)\\b'];
/** The CI wait of the GitHub ship when `github.ciTimeoutMs` or `github.ciPollMs` is unset: 30 minutes, polled every 20 seconds. */
export const DEFAULT_CI_TIMEOUT_MS = 1_800_000;
export const DEFAULT_CI_POLL_MS = 20_000;

/**
 * The reviewer R2 dispatches while the primary holds an unexpired quota or billing hold (card T0-R2-FALLBACK), and the one an
 * angle of a primary round reruns on, once and alone, when its run ended malformed, empty, with a tool error or on a timeout
 * and no angle held (card T1-EFF-R2-ANGLE-FALLBACK); it shares the primary's rounds, angles, coverage and no-verdict retry. No
 * argument may be empty: a reviewer runs through a shell on Windows, which drops an empty argument (write `--flag=`).
 */
export const PreReviewFallback = z.object({
  command: z.array(z.string()).min(1).refine((argv) => argv.every((a) => /\S/.test(a)), 'preReview.fallback.command must not carry an empty or blank argument: the Windows shell drops it (write --flag= instead)'),
  reviewer: z.string().refine((name) => name.trim().length > 0, 'preReview.fallback.reviewer must name the reviewer'),
  timeoutMs: z.number().int().positive().default(10 * 60 * 1000),
  shell: z.boolean().optional(),
  maxDiffBytes: z.number().int().positive().default(300_000),
  answerMarker: z.string().regex(/^$|\S/, 'must be empty or not blank').default(''),
  /** How `{effort}` in the command is chosen per candidate (src/core/review-effort.ts); absent = `medium`. */
  effort: ReviewEffortPolicy.optional(),
});

/** Pre-review (R2): a second-model review before the ship. An empty command disables the stage. */
export const PreReviewConfig = z.object({
  /** argv of the reviewer; the prompt arrives on stdin and the verdict JSON must be the last stdout line. {schema} receives the path of the verdict schema. */
  command: z.array(nonBlank).default([]),
  reviewer: nonBlank.default('deepseek-v4-pro'),
  /** Concurrent angles per round (bugs, security, compliance); empty = one full pass. */
  perspectives: z.array(nonBlank).default([]),
  /** Blocks allowed per R3 cycle before onExhausted applies. */
  rounds: z.number().int().min(1).max(3).default(2),
  /** Acceptance coverage from the `ac-coverage` angle: `off` asks for nothing; `shadow` asks for one entry per acceptance item and records the join without changing any outcome. */
  coverage: z.enum(['off', 'shadow']).default('off'),
  timeoutMs: z.number().int().positive().default(10 * 60 * 1000),
  onExhausted: z.enum(['stop', 'ship']).default('stop'),
  /** Run through a shell (script wrappers on Windows); default: win32 only. */
  shell: z.boolean().optional(),
  maxDiffBytes: z.number().int().positive().default(300_000),
  /** The stdout line after which a reviewer's answer starts (its reasoning comes before it); empty reads the whole stdout. */
  answerMarker: z.string().regex(/^$|\S/, 'must be empty or not blank').default(''),
  fallback: PreReviewFallback.optional(),
});
export type PreReviewConfig = z.infer<typeof PreReviewConfig>;
/** One pre-reviewer's dispatch settings: the primary `preReview`, or the settings `preReviewFallbackSettings` builds. */
export type PreReviewer = Omit<PreReviewConfig, 'fallback'> & { effort?: ReviewEffortPolicy };

/**
 * The fallback's dispatch settings (card T0-R2-FALLBACK-2): every field of the fallback schema comes from the fallback alone,
 * its schema default when the fallback omits it, never the primary's value; the parse applies those defaults again, so an
 * object built without it gets them too. Only the fields the fallback schema has none of, the primary's `rounds`,
 * `perspectives`, `coverage` and `onExhausted`, are shared.
 */
export function preReviewFallbackSettings(preReview: PreReviewConfig): PreReviewer | undefined {
  if (!preReview.fallback) return undefined;
  const own = PreReviewFallback.parse(preReview.fallback);
  return { ...own, rounds: preReview.rounds, perspectives: preReview.perspectives, coverage: preReview.coverage, onExhausted: preReview.onExhausted };
}

/**
 * Formal review (R3) as a command before the ship. Placeholders in argv: {instructions} {base} {head}
 * {card} {schema} {cwd} {effort}; without {instructions} the prompt goes to stdin. {effort} expands to the level `effort`
 * selects for the candidate (src/core/review-effort.ts). Empty command = the R3
 * verdict comes from the ship path (scaffold ReviewGate) or nowhere.
 */
const FormalReviewerConfig = z.object({
  command: z.array(nonBlank).default([]),
  reviewer: nonBlank.default('codex'),
  timeoutMs: z.number().int().positive().default(20 * 60 * 1000),
  shell: z.boolean().optional(),
  maxDiffBytes: z.number().int().positive().default(300_000),
  /** How `{effort}` in the command is chosen per candidate; absent = `medium`. */
  effort: ReviewEffortPolicy.optional(),
});
/**
 * The reviewer R3 dispatches while the primary holds an unexpired quota hold; it shares the primary's allowance. No
 * argument may be empty: a reviewer runs through a shell on Windows, which drops an empty argument (write `--flag=`).
 */
export const FormalReviewFallback = FormalReviewerConfig.extend({
  command: z.array(z.string()).min(1).refine((argv) => argv.every((a) => /\S/.test(a)), 'formalReview.fallback.command must not carry an empty or blank argument: the Windows shell drops it (write --flag= instead)'),
  reviewer: z.string().refine((name) => name.trim().length > 0, 'formalReview.fallback.reviewer must name the reviewer'),
});
/**
 * The reviewer of a base-sync decision (card T0-BASE-SYNC-REVIEW): the one more R3 decision a clean base merge or a candidate made by resolving a
 * base-sync conflict gets once both decisions are used. Its effort policy defaults to `medium`; no argument may be empty.
 */
export const FormalReviewBaseSync = FormalReviewerConfig.extend({
  command: z.array(z.string()).min(1).refine((argv) => argv.every((a) => /\S/.test(a)), 'formalReview.baseSync.command must not carry an empty or blank argument: the Windows shell drops it (write --flag= instead)'),
  reviewer: z.string().refine((name) => name.trim().length > 0, 'formalReview.baseSync.reviewer must name the reviewer'),
  effort: ReviewEffortPolicy.default({ default: 'medium' }),
});
export const FormalReviewConfig = FormalReviewerConfig.extend({
  fallback: FormalReviewFallback.optional(),
  baseSync: FormalReviewBaseSync.optional(),
  /** One more R3 with matched rules after the first pass of a card run (card T1-R3-SECOND-PASS); absent = off. */
  secondPass: z.boolean().optional(),
});
export type FormalReviewConfig = z.infer<typeof FormalReviewConfig>;

/** GitHub ship path: required check-run names, the verdict rule and the CI polling limits. */
export const GitHubShipConfig = z.object({
  /** Check-run names that must be present and conclude success before the merge; an absent name is pending, never satisfied, and skipped or neutral never satisfies a required name. Every other check that reports on the head must succeed as well. */
  requiredChecks: z.array(nonBlank).default([]),
  /** A fresh candidate-bound R3 verdict is required before any remote effect. False (only without gateRequired) tolerates a missing or stale verdict; a block verdict for the head always fails the ship. */
  requireVerdict: z.boolean().default(true),
  /** Defaults in the ship path: 30 minutes, polled every 20 seconds. */
  ciTimeoutMs: z.number().int().positive().optional(),
  ciPollMs: z.number().int().positive().optional(),
  /** The local secret scan of a remote-mode ship (card T1-SHIP-SCAN): an argv with `{base}` and `{head}`, its bound, the exit code of a finding, and a pattern for a line that a failed scan prints although it exits 0; absent or an empty command = no scan. */
  secretScan: z.object({ command: z.array(nonBlank).default([]), timeoutMs: z.number().int().min(1).max(2147483647).default(120000), findingExitCode: z.number().int().min(1).max(255).default(1), failurePattern: pattern.optional() }).optional(),
  /** False: `aidlc review r3` pushes nothing and opens no draft pull request, also with a `secretScan`. */
  publishAtReview: z.boolean().optional(),
});
export type GitHubShipConfig = z.infer<typeof GitHubShipConfig>;
export const ProjectConfig = z.object({
  schemaVersion: z.literal(1).default(1),
  cardsDir: nonBlank.default(DEFAULT_CARDS_DIR),
  archiveDir: nonBlank.default('specs/archive/tasks'),
  intentDir: nonBlank.default('intent'),
  specsDir: nonBlank.default('specs'),
  plansDir: nonBlank.default('plans'),
  evalsDir: nonBlank.default('evals'),
  worktreeRoot: z.string().regex(/^$|\S/, 'must be empty or not blank').default(''),
  base: nonBlank.default('main'),
  mode: ShipMode.default('remote'),
  shipPath: z.enum(['scaffold', 'github', 'dry-run']).default('dry-run'),
  reviewPool: nonBlank.default('default'),
  reviewPolicyVersion: nonBlank.default('review-v1'),
  reviewer: nonBlank.default('codex-review'),
  gateRequired: z.boolean().default(false),
  maxWorkers: z.number().int().min(1).max(2).default(2),
  family: z.enum(['claude', 'gpt']).default('claude'),
  provider: z.enum(['claude-api', 'claude-code', 'mock']).default('claude-api'),
  repository: nonBlank.optional(),
  userLimitMs: z.number().int().positive().optional(),
  /** The bound of the loop-run DoD of `card attempt --outcome success` (card T0-LOOP-DOD-TIMEOUT-KEY); absent = `LOOP_DOD_TIMEOUT_MS`. */
  loopDod: z.object({ timeoutMs: z.number().int().min(1).max(2147483647).optional() }).optional(),
  hooks: z
    .object({
      frozenPaths: z.array(nonBlank).default([]),
      testPathPatterns: z.array(nonBlank).optional(),
      productionPatterns: z.array(nonBlank).optional(),
    })
    .default({ frozenPaths: [] }),
  tierPaths: z.object({ tierS: z.array(nonBlank).default([]), tier0: z.array(nonBlank).default([]), frozen: z.array(nonBlank).default([]) }).default({ tierS: [], tier0: [], frozen: [] }),
  /** The path prefixes of this repository's code (card T0-CARD-SIZE-PATHS): `[CARD-SIZE]` reads a card with an `allow_paths` entry under one of them. */
  codePaths: z.array(nonBlank).default(['src/']),
  preReview: PreReviewConfig.prefault({}),
  formalReview: FormalReviewConfig.prefault({}),
  github: GitHubShipConfig.prefault({}),
  claudeCode: z.object({ forwardEffort: z.boolean().default(false) }).prefault({}),
  /**
   * CI failure classes: the job steps whose failure is infrastructure, the structured evidence for the one rerun (card
   * T0-CI-RERUN-STRUCTURED), and the steps of a scan job that install its scanner, a failure there being no security finding
   * (card T0-SCAN-SETUP-STEP).
   */
  ci: z.object({ transientSteps: z.array(nonBlank).default([...DEFAULT_TRANSIENT_STEPS]), scanSetupSteps: z.array(nonBlank).default([...DEFAULT_SCAN_SETUP_STEPS]) }).prefault({}),
  /** `aidlc orch` (plans/orchestrator.md, card T1-ORCH-LANES): the lane bounds `laneTarget` keeps, the claim TTL and the AGREE command. */
  orch: z
    .object({
      minLanes: z.number().int().min(1).default(3),
      maxLanes: z.number().int().max(16).default(5),
      claimTtlMs: z.number().int().positive().default(1_800_000),
      agree: z.object({ command: z.array(nonBlank).default([]), timeoutMs: z.number().int().positive().default(600_000) }).prefault({}),
    })
    .superRefine((orch, ctx) => {
      if (orch.minLanes > orch.maxLanes) ctx.addIssue({ code: 'custom', path: ['minLanes'], message: 'orch.minLanes must not be above orch.maxLanes' });
    })
    .prefault({}),
  /** The window of the ambition experiment (plans/ambition-step.md, section 6): a goal created at or after `from` and before `until` is enrolled; absent = none. */
  ambitionExperiment: z
    .object({ from: IsoTimestamp, until: IsoTimestamp })
    .refine((w) => Date.parse(w.from) < Date.parse(w.until), 'ambitionExperiment.from must be earlier than ambitionExperiment.until')
    .optional(),
})
  .superRefine((config, ctx) => {
    // A required review cannot be waived at the ship: the two settings would let a blocked candidate merge.
    if (config.gateRequired && config.github.requireVerdict === false) {
      ctx.addIssue({ code: 'custom', path: ['github', 'requireVerdict'], message: 'github.requireVerdict false conflicts with gateRequired true: a required review is never waived at the ship' });
    }
    // The coverage request lives in the prompt contract only: a reviewer whose output is pinned to VERDICT_SCHEMA (the
    // `{schema}` placeholder) rejects the extra field, so the two settings would ask for a document the reviewer cannot emit.
    if (config.preReview.coverage === 'shadow' && config.preReview.command.some((a) => a.includes('{schema}'))) {
      ctx.addIssue({ code: 'custom', path: ['preReview', 'coverage'], message: 'preReview.coverage shadow conflicts with a {schema} pre-review command: the frozen verdict schema forbids the coverage field' });
    }
    // Invocations are told apart by reviewer name, and request keys and pool files fold case and surrounding blanks: a
    // fallback under the primary's name in any such spelling would share its request and pool and never be dispatched.
    const fold = (name: string) => name.trim().toLowerCase();
    if (config.formalReview.fallback && fold(config.formalReview.fallback.reviewer) === fold(config.formalReview.reviewer)) {
      ctx.addIssue({ code: 'custom', path: ['formalReview', 'fallback', 'reviewer'], message: 'formalReview.fallback.reviewer must differ from formalReview.reviewer: the ledger tells the two reviewers apart by name' });
    }
    // R2 rounds are told apart by reviewer name too: a fallback under the primary's name would read the primary's hold as its own.
    if (config.preReview.fallback && fold(config.preReview.fallback.reviewer) === fold(config.preReview.reviewer)) {
      ctx.addIssue({ code: 'custom', path: ['preReview', 'fallback', 'reviewer'], message: 'preReview.fallback.reviewer must differ from preReview.reviewer: the rounds tell the two reviewers apart by name' });
    }
    const baseSync = config.formalReview.baseSync;
    const others = [config.formalReview.reviewer, ...(config.formalReview.fallback ? [config.formalReview.fallback.reviewer] : [])];
    if (baseSync && others.some((name) => fold(name) === fold(baseSync.reviewer))) {
      ctx.addIssue({ code: 'custom', path: ['formalReview', 'baseSync', 'reviewer'], message: 'formalReview.baseSync.reviewer must differ from formalReview.reviewer and formalReview.fallback.reviewer: the ledger tells the reviewers apart by name' });
    }
  });
export type ProjectConfig = z.infer<typeof ProjectConfig>;

/** Whether a goal created at `createdAt` is in the ambition experiment: `from <= createdAt < until`, compared as times; false without the key. */
export function ambitionEnrolled(config: ProjectConfig, createdAt: string): boolean {
  const window = config.ambitionExperiment;
  const at = Date.parse(createdAt);
  return window !== undefined && Date.parse(window.from) <= at && at < Date.parse(window.until);
}

export const CONFIG_FILE = 'aidlc.config.json';

/** An `aidlc.config.json` that is not JSON or fails the schema; a file that cannot be read throws Node's own error, with `file` too. */
export class ConfigError extends Error {
  readonly file: string;
  constructor(file: string, message: string, options?: ErrorOptions) {
    super(`${CONFIG_FILE}: ${message}`, options);
    this.name = 'ConfigError';
    this.file = file;
  }
}

export function loadProjectConfig(root: string): { config: ProjectConfig; file: string; found: boolean } {
  const file = path.join(root, CONFIG_FILE);
  if (!existsSync(file)) return { config: ProjectConfig.parse({}), file, found: false };
  let text: string;
  try { text = readFileSync(file, 'utf8'); } catch (err) { throw Object.assign(err as Error, { file }); }
  const parsed = parseProjectConfig(text);
  if (parsed.ok) return { config: parsed.config, file, found: true };
  if ('jsonError' in parsed) throw new ConfigError(file, parsed.jsonError.message, { cause: parsed.jsonError });
  throw new ConfigError(file, parsed.issues);
}

/**
 * The text of an `aidlc.config.json`, read with `ProjectConfig`: its config, the error `JSON.parse` threw, or each schema
 * issue as `<path joined with .>: <message>`, joined with `; `. Each caller turns a failure into its own error.
 */
export function parseProjectConfig(text: string): { ok: true; config: ProjectConfig } | { ok: false; jsonError: Error } | { ok: false; issues: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return { ok: false, jsonError: err as Error };
  }
  const parsed = ProjectConfig.safeParse(raw);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  return { ok: true, config: parsed.data };
}

/**
 * The directory card worktrees are created under, joined with the card id by every caller.
 * An explicit `worktreeRoot` wins; an empty one resolves to the platform root scoped to this
 * repository, `%SystemDrive%\wt\<name>` on Windows and `$HOME/.wt/<name>` elsewhere, where
 * `<name>` is the base name of the main checkout, so two repositories with a card of the same
 * id never share one directory. A repository whose worktrees already sit under the unscoped root
 * sets `worktreeRoot` to that root; the loop does not look there (docs/OPERATIONS.md). The
 * platform's own path rules apply whatever host runs this, so the result is testable anywhere.
 * A checkout at a filesystem root has no name to scope by and is refused rather than resolved
 * to the unscoped root; an empty `SystemDrive` or `HOME` counts as missing, since `path.join`
 * would otherwise turn it into a relative root.
 */
export function resolveWorktreeRoot(config: ProjectConfig, mainRoot: string, env: NodeJS.ProcessEnv = process.env, platform: NodeJS.Platform = process.platform): string {
  if (config.worktreeRoot) return config.worktreeRoot;
  const p = platform === 'win32' ? path.win32 : path.posix;
  const name = p.basename(mainRoot);
  if (!name) throw new Error(`the main checkout '${mainRoot}' has no directory name to scope the worktree root by; set worktreeRoot in ${CONFIG_FILE}`);
  if (platform === 'win32') return p.join(envValue(env, 'SystemDrive', platform) || 'C:', 'wt', name);
  return p.join(env['HOME'] || '/tmp', '.wt', name);
}
