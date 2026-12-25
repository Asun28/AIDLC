/**
 * The reviewer bench (card T1-REVIEW-BENCH): `aidlc review bench run` scores a stage's configured primary reviewer on the
 * cases under `evals/review/`. Each distinct candidate is reviewed once, in a detached temporary checkout that is always
 * removed, the way the card runner reviews a first R2 round or a first R3 decision: the prompt and the run come from
 * `buildReviewPrompt` and `runReviewPanel`, and this module adds no prompt text of its own. A bug case is a hit when a
 * cited block reason lands inside an expected window; a clean case is a false block when the review blocks.
 *
 * The bench stays outside the loop: it reads no goal, card run, journal or review queue, writes nothing under the state
 * directory, and nothing in the loop or in CI reads its scores.
 *
 * `aidlc review bench export` (card T1-REVIEW-BENCH-EXPORT) drafts unconfirmed cases from card runs that `src/cli/main.ts`
 * reads and hands to `exportBenchCases`, and pins each candidate under `refs/aidlc/bench/`. Its git calls are `cat-file`,
 * `merge-base`, `rev-parse`, the read forms of `symbolic-ref` and `config`, and `update-ref` on those refs alone, none of
 * which fetches an object.
 */
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { parseCardText } from '../artifacts/card.ts';
import { lessonsPath, matchedLessons, reviewLessons, type ReviewLessons } from '../artifacts/lessons.ts';
import { loadProjectConfig, type ProjectConfig } from '../config.ts';
import { selectReviewEffortFromDiff } from '../core/review-effort.ts';
import { FINDING_CLASS_TAG, bindVerdict, findingCitation, findingIdentity, findingSeverity, staleVerdict } from '../core/review-policy.ts';
import { TrialSummary, compareTrials, trialRange, type TrialVerdict } from '../core/trial-compare.ts';
import { FindingSeverity, MAX_SUBSTANTIVE_REVIEW_DECISIONS, ReviewBenchCase, ReviewEffortPolicy, RunStatus, type CardRun, type ReviewEffortLevel, type ReviewFinding } from '../core/types.ts';
import { run, runSync, type Runner, type SyncRunner } from '../probes/exec.ts';
import { GitProbe, addTemporaryCheckout, noHookOptions, oneLine, removeTemporaryCheckout } from '../probes/git.ts';
import { COVERAGE_ANGLE, VERDICT_ORDERS, buildReviewPrompt, changedLineRanges, citedReasonsOf, collectCandidateDiff, materialiseVerdictSchema, policyHash, runReviewPanel, type PanelResult, type VerdictOrder } from './pre-review.ts';

const BenchOutcome = z.enum(['hit', 'miss', 'pass', 'false-block', 'no-verdict', 'error']);
export type BenchOutcome = z.infer<typeof BenchOutcome>;

export interface BenchCaseResult {
  id: string;
  kind: 'bug' | 'clean';
  confirmed: boolean;
  outcome: BenchOutcome;
  runStatus?: RunStatus;
  /** The cited reasons of a block (`citedReasonsOf` over the candidate's changed paths); empty otherwise. */
  cited: string[];
  /** For a hit: the cited reason, the expected site (file and line) it landed on, and the reason's `findingSeverity` (always set on a hit the bench scores; absent in a report saved before card T1-REVIEW-SEVERITY). */
  matched?: { reason: string; file: string; line: number; severity?: FindingSeverity };
  detail?: string;
  verdictRef?: string;
  logRef?: string;
  /** The wall time of the review, summed over its rounds. */
  durationMs: number;
  /** With `--rounds` above 1 (card T1-BENCH-ROUNDS): per round run, the score on rounds 1 to r, that round's wall time and its count of cited reasons. */
  rounds?: Array<{ outcome: BenchOutcome; durationMs: number; cited: number }>;
}

export interface BenchTotals {
  bugCases: number;
  hits: number;
  misses: number;
  /** hits / (hits + misses); null when both are 0. */
  recall: number | null;
  cleanCases: number;
  cleanPasses: number;
  falseBlocks: number;
  /** false blocks / (clean passes + false blocks); null when both are 0. */
  falseBlockRate: number | null;
  noVerdict: number;
  errors: number;
  skippedUnconfirmed: number;
}

export type BenchRules = 'newest' | 'matched';

/** What one dispatched review received (card T0-BENCH-INPUTS): hashes identify equal text without keeping it. */
export interface BenchReviewInputs {
  /** From 1. */
  trial: number;
  /** The ids of the group's cases the bench can score. */
  cases: string[];
  /** The stage command as configured for the run, before any placeholder is replaced. */
  command: string[];
  /** Only at the formal stage, when the command holds `{effort}`. */
  effort?: ReviewEffortLevel;
  /** Over the lines of the lesson selection the prompts carry, joined by line feeds. */
  lessonsSha256: string;
  /** Per prompt rendered, by round and inside a round in the order of the configured perspectives. */
  promptsSha256: string[];
}

export interface BenchInputs {
  /** The commit of the checkout at `root`; null when git does not tell it. */
  checkoutCommit: string | null;
  /** Whether `git status --porcelain` printed nothing; null when git does not tell it. */
  checkoutClean: boolean | null;
  /** Every selected case with the hash of its file's bytes as loaded. */
  cases: Array<{ id: string; sha256: string }>;
  /** Every dispatched review, in dispatch order. */
  reviews: BenchReviewInputs[];
}

export interface ReviewBenchReport {
  stage: 'pre' | 'formal';
  reviewer: string;
  /** How the learned rules were chosen. */
  rules: BenchRules;
  /** The options the run used (cards T1-BENCH-ROUNDS and T1-BENCH-ORDER-PRE): `preCommand` is the `--pre-command` file's `command`, else null; `formalCommand` (card T1-BENCH-FORMAL-COMMAND), present only with `--formal-command`, is the file path as given and the sha256 of its bytes. */
  options: { rounds: number; order: VerdictOrder; preCommand: string[] | null; formalCommand?: { path: string; sha256: string } };
  policyHash: string;
  inputs: BenchInputs;
  /** Temporary checkouts the bench could not remove; the command exits 1 when any is listed. */
  leftCheckouts: string[];
  /** Present only when the run selected no case, so an empty report never reads as a scored run. */
  note?: string;
  /** The cases and totals of the first trial. */
  cases: BenchCaseResult[];
  totals: BenchTotals;
  /** The cases and totals of every trial, the first included. */
  trialResults: Array<{ cases: BenchCaseResult[]; totals: BenchTotals }>;
  summary: TrialSummary;
  /** With `--rounds` above 1: the first trial's totals after rounds 1 to r, for r from 1 to the rounds asked; a case with fewer rounds keeps its last score. */
  roundTotals?: BenchTotals[];
}

export interface ReviewBenchOptions {
  /** The root of the checkout the command runs in: REVIEW.md, aidlc.config.json and docs/LESSONS.md are read here. */
  root: string;
  stage: 'pre' | 'formal';
  /** The case directory, resolved against `root`; default `evals/review`. */
  dir?: string;
  caseId?: string;
  includeUnconfirmed?: boolean;
  /** How the learned rules are chosen; default `newest`. */
  rules?: BenchRules;
  /** How many times each selected case is reviewed, 1 to 20; default 1. */
  trials?: number;
  /** How many rounds one formal decision may take, 1 to 3; default 1. Round r+1 runs while round r blocks with a new P0 or P1 cited reason. */
  rounds?: number;
  /** Where the verdict stands in the schema and the contract line; default `verdict-first`. */
  order?: VerdictOrder;
  /** `--stage pre` only: a JSON file, resolved against `root`, whose `command`, `reviewer` and optional `answerMarker`, `timeoutMs` and `maxDiffBytes` replace those of `preReview` for this run. */
  preCommand?: string;
  /** `--stage formal` only: a JSON file, resolved against `root`, whose `command`, `reviewer` and optional `timeoutMs`, `maxDiffBytes` and `effort` replace those of `formalReview` for this run, with no fallback or base-sync reviewer. */
  formalCommand?: string;
  /** The reviewer runner; default `run`. */
  runner?: Runner;
  /** The git runner; default `runSync`. */
  git?: SyncRunner;
  /** Where the temporary checkouts go; default the OS temp directory. */
  tmpRoot?: string;
}

/** The `*.json` files directly inside `dir`, in file-name order, each a `ReviewBenchCase` whose `id` is its file name. */
export function loadBenchCases(dir: string): ReviewBenchCase[] {
  return loadCaseFiles(dir).map((f) => f.case);
}

/** The cases of `loadBenchCases`, each with the SHA-256 of the bytes it was parsed from. */
function loadCaseFiles(dir: string): Array<{ case: ReviewBenchCase; sha256: string }> {
  const names = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => e.name)
    .sort();
  return names.map((name) => {
    const file = path.join(dir, name);
    let raw: unknown;
    let sha256: string;
    try {
      const bytes = readFileSync(file);
      sha256 = sha256Of(bytes);
      raw = JSON.parse(bytes.toString('utf8'));
    } catch (err) {
      throw new Error(`${file}: not JSON (${(err as Error).message})`);
    }
    const parsed = ReviewBenchCase.safeParse(raw);
    if (!parsed.success) throw new Error(`${file}: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'case'}: ${i.message}`).join('; ')}`);
    if (`${parsed.data.id}.json` !== name) throw new Error(`${file}: id ${parsed.data.id} differs from the file name`);
    return { case: parsed.data, sha256 };
  });
}

const sha256Of = (data: string | Buffer): string => createHash('sha256').update(data).digest('hex');

/** What every review of one bench run shares. */
interface BenchContext {
  root: string;
  stage: 'pre' | 'formal';
  config: ProjectConfig;
  reviewPolicy: string;
  hash: string;
  lessons: ReviewLessons;
  rules: BenchRules;
  rounds: number;
  order: VerdictOrder;
  runner: Runner;
  git: SyncRunner;
  tmpRoot: string;
  reviewDir: string;
  leftCheckouts: string[];
  /** One entry per dispatched review, in dispatch order. */
  reviews: BenchReviewInputs[];
  /** Set when a review ended on a quota hold: no later review runs. */
  held: boolean;
}

/** Score the stage's primary reviewer on the selected cases; throws, before any review, on a refusal. */
export async function runReviewBench(o: ReviewBenchOptions): Promise<ReviewBenchReport> {
  const trials = o.trials ?? 1;
  if (!Number.isInteger(trials) || trials < 1 || trials > 20) throw new Error(`--trials must be an integer from 1 to 20, not ${trials}`);
  const rounds = o.rounds ?? 1;
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 3) throw new Error(`--rounds must be an integer from 1 to 3, not ${rounds}`);
  if (rounds > 1 && o.stage === 'pre') throw new Error('--rounds above 1 needs --stage formal, not --stage pre');
  const policyFile = path.join(o.root, 'REVIEW.md');
  if (!existsSync(policyFile)) throw new Error(`no REVIEW.md in ${o.root}: the reviewer bench reviews with this checkout's policy`);
  const order = o.order ?? 'verdict-first';
  if (!VERDICT_ORDERS.includes(order)) throw new Error(`--order must be verdict-first or analysis-first, not ${order}`);
  if (o.preCommand !== undefined && o.stage !== 'pre') throw new Error('--pre-command needs --stage pre, not --stage formal');
  if (o.formalCommand !== undefined && o.stage !== 'formal') throw new Error('--formal-command needs --stage formal, not --stage pre');
  const preCommand = o.preCommand === undefined ? undefined : readPreCommand(path.resolve(o.root, o.preCommand));
  const formalCommand = o.formalCommand === undefined ? undefined : readFormalCommand(path.resolve(o.root, o.formalCommand));
  const loaded = loadProjectConfig(o.root).config;
  // The file's keys replace preReview's or formalReview's for this run alone; nothing is written back. Under
  // --formal-command no other reviewer may review a case, so the fallback and the base-sync reviewer are dropped.
  const withPre = preCommand ? { ...loaded, preReview: { ...loaded.preReview, ...preCommand } } : loaded;
  const config = formalCommand ? { ...withPre, formalReview: { ...withPre.formalReview, ...formalCommand.settings, fallback: undefined, baseSync: undefined } } : withPre;
  const reviewer = o.stage === 'pre' ? config.preReview : config.formalReview;
  if (!reviewer.command.length) throw new Error(`${o.stage === 'pre' ? 'preReview' : 'formalReview'}.command is not configured (aidlc.config.json): there is no reviewer to score`);
  const dir = path.resolve(o.root, o.dir ?? path.join('evals', 'review'));
  if (!existsSync(dir)) throw new Error(`no case directory ${dir}`);
  const files = loadCaseFiles(dir);
  const all = files.map((f) => f.case);
  if (o.caseId !== undefined && !all.some((c) => c.id === o.caseId)) throw new Error(`no case ${o.caseId} in ${dir}`);
  const pool = o.caseId !== undefined ? all.filter((c) => c.id === o.caseId) : all;
  // A case named on purpose never scores nothing in silence: an unconfirmed one needs the flag that admits it.
  if (o.caseId !== undefined && !o.includeUnconfirmed && !pool[0]!.confirmed) throw new Error(`case ${o.caseId} is not confirmed: confirm it (evals/review/README.md) or pass --include-unconfirmed`);
  const selected = pool.filter((c) => o.includeUnconfirmed || c.confirmed);
  const reviewPolicy = readFileSync(policyFile, 'utf8');
  const ctx: BenchContext = { root: o.root, stage: o.stage, config, reviewPolicy, hash: policyHash(reviewPolicy), lessons: reviewLessons(lessonsPath(o.root)), rules: o.rules ?? 'newest', rounds, order, runner: o.runner ?? run, git: o.git ?? runSync, tmpRoot: o.tmpRoot ?? tmpdir(), reviewDir: path.join(o.root, '.review', 'bench'), leftCheckouts: [], reviews: [], held: false };
  const inputs: BenchInputs = { ...checkoutState(ctx), cases: files.filter((f) => selected.includes(f.case)).map((f) => ({ id: f.case.id, sha256: f.sha256 })), reviews: ctx.reviews };
  // One review per distinct candidate, base and card path and trial, one after another, scoring every case of it.
  const groups = new Map<string, ReviewBenchCase[]>();
  for (const c of selected) {
    const key = `${c.candidate} ${c.base} ${c.card.path}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  const results = Array.from({ length: trials }, () => new Map<string, BenchCaseResult>());
  let n = 0;
  for (const cases of groups.values()) {
    for (const [i, trial] of results.entries()) {
      n += 1;
      const stopped = (c: ReviewBenchCase): BenchCaseResult => ({ id: c.id, kind: c.kind, confirmed: c.confirmed, outcome: 'no-verdict', cited: [], detail: 'not reviewed: a quota hold stopped the run', durationMs: 0 });
      // With rounds, a case no round reviewed (a checkout or card error, a quota stop) carries an empty list.
      for (const r of ctx.held ? cases.map(stopped) : await reviewGroup(ctx, cases, n, i + 1)) trial.set(r.id, rounds > 1 && !r.rounds ? { ...r, rounds: [] } : r);
    }
  }
  const skipped = pool.length - selected.length;
  const trialResults = results.map((trial) => {
    const ordered = selected.map((c) => trial.get(c.id)!);
    return { cases: ordered, totals: totalsOf(ordered, skipped) };
  });
  const summary = summaryOf(trialResults.map((t) => t.totals));
  // A case with fewer rounds keeps its last score; a case with none keeps its own outcome.
  const after = (r: number) => trialResults[0]!.cases.map((c) => (c.rounds?.length ? { ...c, outcome: c.rounds[Math.min(r, c.rounds.length) - 1]!.outcome } : c));
  const roundTotals = rounds > 1 ? Array.from({ length: rounds }, (_, i) => totalsOf(after(i + 1), skipped)) : undefined;
  const note = selected.length ? undefined : `no case selected: the case directory holds no ${o.includeUnconfirmed ? '' : 'confirmed '}case${skipped ? ` (${skipped} unconfirmed left out; --include-unconfirmed scores them)` : ''}; nothing was scored`;
  return { stage: o.stage, reviewer: reviewer.reviewer, rules: ctx.rules, options: { rounds, order, preCommand: preCommand?.command ?? null, ...(formalCommand ? { formalCommand: { path: o.formalCommand!, sha256: formalCommand.sha256 } } : {}) }, policyHash: ctx.hash, inputs, leftCheckouts: ctx.leftCheckouts, ...(note ? { note } : {}), ...trialResults[0]!, trialResults, summary, ...(roundTotals ? { roundTotals } : {}) };
}

/** The `--pre-command` file (card T1-BENCH-ORDER-PRE): an unknown key is refused, so a key meant for `preReview` never goes unused in silence. */
const PreCommandFile = z
  .object({
    command: z.array(z.string().regex(/\S/, 'must not be blank')).min(1),
    reviewer: z.string().regex(/\S/, 'must not be blank'),
    answerMarker: z.string().regex(/^$|\S/, 'must be empty or not blank').optional(),
    timeoutMs: z.number().int().positive().optional(),
    maxDiffBytes: z.number().int().positive().optional(),
  })
  .strict();

function readPreCommand(file: string): z.infer<typeof PreCommandFile> {
  if (!existsSync(file)) throw new Error(`--pre-command ${file}: no such file`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`--pre-command ${file}: not JSON (${(err as Error).message})`);
  }
  const parsed = PreCommandFile.safeParse(raw);
  if (!parsed.success) throw new Error(`--pre-command ${file}: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'file'}: ${i.message}`).join('; ')}`);
  return parsed.data;
}

/**
 * The keys `ReviewEffortPolicy` knows, at every level, with each object strict: that schema strips an unknown key, so a
 * misspelt `default` or rule field would select another level in silence. The values are checked by `ReviewEffortPolicy`.
 */
const EffortRuleKeys = z.object({ minChangedLines: z.unknown(), paths: z.unknown().optional() }).strict();
const StrictEffortPolicy = z.object({ default: z.unknown().optional(), high: EffortRuleKeys.optional(), xhigh: EffortRuleKeys.optional() }).strict().pipe(ReviewEffortPolicy);

/** The `--formal-command` file (card T1-BENCH-FORMAL-COMMAND): the `formalReview` keys a reviewer needs; an unknown key at any level, `fallback` and `baseSync` included, is refused. */
const FormalCommandFile = z
  .object({
    command: z.array(z.string().regex(/\S/, 'must not be blank')).min(1),
    reviewer: z.string().regex(/\S/, 'must not be blank'),
    timeoutMs: z.number().int().positive().optional(),
    maxDiffBytes: z.number().int().positive().optional(),
    effort: StrictEffortPolicy.optional(),
  })
  .strict();

function readFormalCommand(file: string): { settings: z.infer<typeof FormalCommandFile>; sha256: string } {
  if (!existsSync(file)) throw new Error(`--formal-command ${file}: no such file`);
  const bytes = readFileSync(file);
  let raw: unknown;
  try {
    raw = JSON.parse(bytes.toString('utf8'));
  } catch (err) {
    throw new Error(`--formal-command ${file}: not JSON (${(err as Error).message})`);
  }
  const parsed = FormalCommandFile.safeParse(raw);
  if (!parsed.success) throw new Error(`--formal-command ${file}: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'file'}: ${i.message}`).join('; ')}`);
  return { settings: parsed.data, sha256: sha256Of(bytes) };
}

/** The summary over the totals of every trial; `aidlc review bench compare` checks a saved report against it. */
function summaryOf(totals: Array<Pick<BenchTotals, 'recall' | 'falseBlockRate' | 'noVerdict' | 'errors'>>): TrialSummary {
  const sum = (k: 'noVerdict' | 'errors') => totals.reduce((a, t) => a + t[k], 0);
  return { trials: totals.length, recall: trialRange(totals.map((t) => t.recall)), falseBlockRate: trialRange(totals.map((t) => t.falseBlockRate)), noVerdict: sum('noVerdict'), errors: sum('errors') };
}

const errorOf = (c: ReviewBenchCase, detail: string): BenchCaseResult => ({ id: c.id, kind: c.kind, confirmed: c.confirmed, outcome: 'error', cited: [], detail, durationMs: 0 });

/** Review one candidate in a detached temporary checkout, removed whatever the review did. */
async function reviewGroup(ctx: BenchContext, cases: ReviewBenchCase[], n: number, trial: number): Promise<BenchCaseResult[]> {
  const { candidate } = cases[0]!;
  let holder: string | undefined;
  try {
    holder = mkdtempSync(path.join(ctx.tmpRoot, 'aidlc-review-bench-'));
    // The long, canonical form, so the path git records compares equal to the one the cleanup looks for.
    holder = realpathSync.native(holder);
    const checkout = path.join(holder, 'checkout');
    // A runner that throws reaches the catch below.
    const add = addTemporaryCheckout((args) => ctx.git('git', args, { cwd: ctx.root }), checkout, candidate);
    if (add.exitCode !== 0) return cases.map((c) => errorOf(c, `no checkout of ${candidate}: ${add.stderr.trim() || `git worktree add exit ${add.exitCode}`}`));
    return await reviewIn(ctx, cases, checkout, n, trial);
  } catch (err) {
    return cases.map((c) => errorOf(c, (err as Error).message));
  } finally {
    if (holder) await removeCheckout(ctx, holder);
  }
}

/** Whether `target`, links followed, is `dir` or lies under it; both exist. */
function resolvesInside(dir: string, target: string): boolean {
  const inside = path.relative(realpathSync.native(dir), realpathSync.native(target));
  return !(inside === '..' || inside.startsWith(`..${path.sep}`) || path.isAbsolute(inside));
}

/** One git step whose failure the caller handles; a runner that throws counts as a step that failed, so the steps after it still run. */
function gitStep(ctx: Pick<BenchContext, 'git' | 'root'>, args: string[]): ReturnType<SyncRunner> | undefined {
  try {
    return ctx.git('git', args, { cwd: ctx.root });
  } catch {
    return undefined;
  }
}

/** The commit and state of the checkout at the root (card T0-BENCH-INPUTS); null for what git does not tell. */
function checkoutState(ctx: Pick<BenchContext, 'git' | 'root'>): Pick<BenchInputs, 'checkoutCommit' | 'checkoutClean'> {
  const head = gitStep(ctx, ['rev-parse', 'HEAD']);
  const status = gitStep(ctx, ['status', '--porcelain']);
  const name = head?.exitCode === 0 ? head.stdout.trim() : '';
  return { checkoutCommit: /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(name) ? name : null, checkoutClean: status?.exitCode === 0 ? status.stdout === '' : null };
}

/**
 * `git worktree remove --force`, else delete the directory and `git worktree prune`. The checkout is reported in
 * `leftCheckouts` unless every step is confirmed: the directory is gone, a prune the failed remove needed exited 0, and
 * `git worktree list --porcelain` exited 0 without naming it.
 */
async function removeCheckout(ctx: BenchContext, holder: string): Promise<void> {
  if (!(await removeTemporaryCheckout((args) => gitStep(ctx, args), holder, (dir) => rmSync(dir, { recursive: true, force: true })))) ctx.leftCheckouts.push(path.join(holder, 'checkout'));
}

async function reviewIn(ctx: BenchContext, cases: ReviewBenchCase[], checkout: string, n: number, trial: number): Promise<BenchCaseResult[]> {
  const { candidate, base, card: ref } = cases[0]!;
  const cardFile = path.join(checkout, ...ref.path.split('/'));
  if (!existsSync(cardFile)) return cases.map((c) => errorOf(c, `card file ${ref.path} is absent at ${candidate}`));
  // The candidate decides what this path is, so a link out of the checkout is refused before the read.
  if (!resolvesInside(checkout, cardFile)) return cases.map((c) => errorOf(c, `card file ${ref.path} resolves outside the checkout`));
  const parsed = parseCardText(readFileSync(cardFile, 'utf8'), cardFile);
  if ('error' in parsed) return cases.map((c) => errorOf(c, `card file ${ref.path} does not parse: ${parsed.error}`));
  const card = parsed.card;
  const pre = ctx.stage === 'pre';
  const cfg = pre ? ctx.config.preReview : ctx.config.formalReview;
  const { changedPaths, diff } = collectCandidateDiff(ctx.git, checkout, base, cfg.maxDiffBytes, candidate, pre ? 'preReview.maxDiffBytes' : 'formalReview.maxDiffBytes');
  if (!diff.trim()) return cases.map((c) => errorOf(c, `no committed diff ${base}...${candidate}`));
  const unscorable = (c: ReviewBenchCase): string | undefined => {
    if (c.card.id !== card.id) return `card file ${ref.path} names ${card.id}, not ${c.card.id}`;
    const missing = c.kind === 'bug' ? c.expected.find((e) => !changedPaths.includes(e.file)) : undefined;
    return missing ? `expected file ${missing.file} is not changed by ${base}...${candidate}` : undefined;
  };
  if (cases.every((c) => unscorable(c) !== undefined)) return cases.map((c) => errorOf(c, unscorable(c)!));
  const lessons = ctx.rules === 'matched' ? matchedLessons(lessonsPath(ctx.root), { changedPaths, diff, history: new GitProbe(ctx.git).commitFiles(checkout, base) }) : ctx.lessons;
  const effort = !pre && cfg.command.some((a) => a.includes('{effort}')) ? selectReviewEffortFromDiff(ctx.config.formalReview.effort, diff, changedPaths) : undefined;
  const entry: BenchReviewInputs = { trial, cases: cases.filter((c) => unscorable(c) === undefined).map((c) => c.id), command: [...cfg.command], ...(effort ? { effort } : {}), lessonsSha256: sha256Of(lessons.lines.join('\n')), promptsSha256: [] };
  const render = (input: Parameters<typeof buildReviewPrompt>[0]): string => {
    const prompt = buildReviewPrompt(input);
    entry.promptsSha256.push(sha256Of(prompt));
    return prompt;
  };
  // The entry is recorded as the reviewer is called, so a review that fails after that keeps it and one never sent has none.
  const runner: Runner = (...args) => {
    if (!ctx.reviews.includes(entry)) ctx.reviews.push(entry);
    return ctx.runner(...args);
  };
  const common = { reviewPolicy: ctx.reviewPolicy, lessons, card, base, head: candidate, changedPaths, diff, priorFindings: [], round: 1 };
  const fileStem = `${card.id}.bench-${ctx.stage}.${n}.${candidate.slice(0, 12)}`;
  const retention = { runner, command: cfg.command, cwd: checkout, timeoutMs: cfg.timeoutMs, shell: cfg.shell, reviewDir: ctx.reviewDir, fileStem, head: candidate, reviewer: cfg.reviewer, changedPaths, changedLines: changedLineRanges(diff, changedPaths), policyHash: ctx.hash };
  const vars = { cwd: checkout, base, head: candidate, card: card.id };
  const review = async (round: number, found: string[]): Promise<PanelResult> => {
    if (pre) {
      const r2 = ctx.config.preReview;
      const coverage = r2.coverage === 'shadow' && r2.perspectives.includes(COVERAGE_ANGLE);
      const promptFor = (perspective: string | undefined, includeDiff: boolean) => render({ ...common, includeDiff, stage: 'pre', perspective, coverage, order: ctx.order, maxRounds: Math.max(r2.rounds, 1) });
      const schema = cfg.command.some((a) => a.includes('{schema}')) ? materialiseVerdictSchema(ctx.reviewDir, ctx.order) : undefined;
      return runReviewPanel({ ...retention, perspectives: r2.perspectives, promptFor, vars: schema ? { ...vars, schema } : vars, coverage: coverage ? { expected: card.acceptance.length } : undefined, answerMarker: r2.answerMarker });
    }
    const schema = materialiseVerdictSchema(ctx.reviewDir, ctx.order);
    const promptFor = (_perspective: string | undefined, includeDiff: boolean) => render({ ...common, includeDiff, stage: 'formal', order: ctx.order, advisoryNotes: [], maxRounds: Math.max(MAX_SUBSTANTIVE_REVIEW_DECISIONS, 1), foundInDecision: found });
    return runReviewPanel({ ...retention, fileStem: round > 1 ? `${fileStem}.round-${round}` : fileStem, perspectives: [], promptFor, vars: { ...vars, schema, ...(effort ? { effort } : {}) } });
  };
  // Rounds inside one decision (card T1-BENCH-ROUNDS): round r+1 runs while round r blocks with a new P0 or P1 cited reason.
  const panels: PanelResult[] = [];
  const found: Array<{ text: string; identity?: string }> = [];
  const readLines = checkoutLines(checkout);
  for (let round = 1; round <= ctx.rounds; round += 1) {
    const panel = await review(round, found.map((f) => f.text));
    if (panel.outcome === 'quota-hold') ctx.held = true;
    const bound = ctx.stage === 'formal' ? bindToCandidate(panel, candidate, card.id) : panel;
    panels.push(bound);
    const cited = citedOf(bound, changedPaths).map((text) => ({ text, identity: findingIdentity(text, readLines) }));
    const fresh = cited.filter((r) => !found.some((f) => sameFinding(r, f)));
    found.push(...cited);
    if (!fresh.some((r) => ['P0', 'P1'].includes(findingSeverity(r.text)))) break;
  }
  return cases.map((c) => {
    const reason = unscorable(c);
    if (ctx.rounds === 1) return reason ? errorOf(c, reason) : score(c, panels, changedPaths);
    // A case the bench cannot score in a reviewed group gets an error entry for each round run.
    const steps = panels.map((_, r) => (reason ? errorOf(c, reason) : score(c, panels.slice(0, r + 1), changedPaths)));
    return { ...steps.at(-1)!, rounds: steps.map((step, r) => ({ outcome: step.outcome, durationMs: panels[r]!.durationMs, cited: citedOf(panels[r]!, changedPaths).length })) };
  });
}

/** The cited reasons of a block (`citedReasonsOf` over the changed paths); none for any other outcome. */
const citedOf = (panel: PanelResult, changedPaths: string[]): string[] => (panel.outcome === 'block' && panel.verdict ? citedReasonsOf(panel.verdict, changedPaths) : []);

/** Two cited reasons name one finding: the same `findingIdentity` when both have one, else the same trimmed text. */
const sameFinding = (a: { text: string; identity?: string }, b: { text: string; identity?: string }): boolean => (a.identity && b.identity ? a.identity === b.identity : a.text.trim() === b.text.trim());

/**
 * The cited-line reader of the new-reason test (card T1-BENCH-ROUNDS): the lines of `file` in the checkout's working tree,
 * each file read once. A path the OS refuses (a NUL byte), one that resolves, links followed, outside the checkout, a
 * directory, a missing file or any read that fails gives no lines and no error.
 */
export function checkoutLines(checkout: string): (file: string, from: number, to: number) => string[] | undefined {
  const files = new Map<string, string[] | undefined>();
  const load = (file: string): string[] | undefined => {
    try {
      const real = realpathSync.native(path.resolve(checkout, file));
      return resolvesInside(checkout, real) && statSync(real).isFile() ? readFileSync(real, 'utf8').split('\n') : undefined;
    } catch {
      return undefined;
    }
  };
  return (file, from, to) => {
    if (!files.has(file)) files.set(file, load(file));
    return files.get(file)?.slice(from - 1, to);
  };
}

/** The file and line range a cited reason names: the `:n` or `:n-m` that ends its `FINDING_LOCATION` match. */
export function citedSite(reason: string): { file: string; from: number; to: number } | undefined {
  const c = findingCitation(reason), file = c?.file;
  if (!file || c?.from === undefined) return undefined;
  const a = Number(c.from), b = Number(c.to ?? c.from);
  return { file, from: Math.min(a, b), to: Math.max(a, b) };
}

/**
 * The review result with the binding rule of the loop's R3 classification (`classifyFormal` in src/loop/card-formal-review.ts,
 * mirrored because the bench imports nothing from src/loop/): an absent or empty sha and an absent branch bind to this candidate and card,
 * and `staleVerdict` makes a verdict bound to another sha, else one bound to another branch, a no-verdict.
 * The formal stage alone applies it: the loop records an R2 round's outcome without reading its binding, and so does the bench.
 */
function bindToCandidate(panel: PanelResult, candidate: string, cardId: string): PanelResult {
  if ((panel.outcome !== 'pass' && panel.outcome !== 'block') || !panel.verdict) return panel;
  const verdict = bindVerdict(panel.verdict, candidate, cardId, panel.runStatus);
  const stale = staleVerdict(verdict, candidate, cardId);
  if (stale) return { ...panel, outcome: 'no-verdict', runStatus: stale.runStatus ?? 'malformed', reasons: stale.reasons, verdict: undefined };
  return panel;
}

/** The score on the rounds given: the cited reasons of every round in order, a block in any round, and the last round with a verdict. */
function score(c: ReviewBenchCase, panels: PanelResult[], changedPaths: string[]): BenchCaseResult {
  const scored = panels.filter((p) => p.outcome === 'pass' || p.outcome === 'block');
  const panel = scored.at(-1) ?? panels[0]!;
  const cited = [...new Set(scored.flatMap((p) => citedOf(p, changedPaths)))];
  const common = { id: c.id, kind: c.kind, confirmed: c.confirmed, runStatus: panel.runStatus, cited, verdictRef: panel.verdictRef, logRef: panel.logRef, durationMs: panels.reduce((sum, p) => sum + p.durationMs, 0) };
  if (!scored.length) return { ...common, outcome: 'no-verdict', detail: panel.reasons.join('; ') || panel.runStatus };
  if (c.kind === 'clean') return { ...common, outcome: scored.some((p) => p.outcome === 'block') ? 'false-block' : 'pass' };
  for (const reason of cited) {
    const at = citedSite(reason);
    const site = at && c.expected.find((e) => e.file === at.file && at.from <= e.line + e.window && at.to >= e.line - e.window);
    if (site) return { ...common, outcome: 'hit', matched: { reason, file: site.file, line: site.line, severity: findingSeverity(reason) } };
  }
  return { ...common, outcome: 'miss' };
}

function totalsOf(cases: BenchCaseResult[], skippedUnconfirmed: number): BenchTotals {
  const count = (outcome: BenchOutcome) => cases.filter((c) => c.outcome === outcome).length;
  const [hits, misses, cleanPasses, falseBlocks] = [count('hit'), count('miss'), count('pass'), count('false-block')];
  return {
    bugCases: cases.filter((c) => c.kind === 'bug').length,
    hits,
    misses,
    recall: hits + misses ? hits / (hits + misses) : null,
    cleanCases: cases.filter((c) => c.kind === 'clean').length,
    cleanPasses,
    falseBlocks,
    falseBlockRate: cleanPasses + falseBlocks ? falseBlocks / (cleanPasses + falseBlocks) : null,
    noVerdict: count('no-verdict'),
    errors: count('error'),
    skippedUnconfirmed,
  };
}

export interface BenchExportOptions {
  /** The root of the checkout the command runs in: the case directory and `aidlc.config.json` are read here. */
  root: string;
  /** The card runs `src/cli/main.ts` read for the selected goals. */
  runs: CardRun[];
  /** Create a file exclusively, false when it exists: `createExclusive`, which `src/cli/main.ts` passes in, since this module imports nothing from `src/state/`. */
  create: (file: string, text: string) => boolean;
  /** Keep this card's runs alone; required for bug drafts, so a person exports one card's findings at a time. */
  cardId?: string;
  /** Draft clean cases and no bug case. */
  clean?: boolean;
  /** The case directory, resolved against `root`; default `evals/review`. */
  dir?: string;
  /** The state directory: a case directory that resolves to it or under it is refused, since the export writes nothing there. */
  stateDir?: string;
  /** The git runner; default `runSync`. */
  git?: SyncRunner;
}

export interface BenchExportWritten {
  id: string;
  file: string;
  kind: 'bug' | 'clean';
  candidate: string;
  base: string;
  ref: string;
}

export interface BenchExportReport {
  written: BenchExportWritten[];
  /** Ids whose case file already existed: its bytes are kept and it gets no ref. */
  existing: string[];
  /** Findings and runs that give no reviewable case; `source` is the finding id or `clean`. */
  skipped: Array<{ card: string; goal: string; source: string; detail: string }>;
  /** Cases left unwritten: a ref naming another commit, or a ref step that failed. The command exits 1 when any is listed. */
  pinConflicts: Array<{ id: string; ref: string; candidate: string; detail: string }>;
}

/** What every draft of one export shares. */
interface ExportContext {
  root: string;
  dir: string;
  config: ProjectConfig;
  git: SyncRunner;
  create: BenchExportOptions['create'];
  /** The `-c` options that turn every hook off for an `update-ref`. */
  noHooks: string[];
  report: BenchExportReport;
}

/** One draft before its commits are checked: what the kind adds to the shared fields. */
interface DraftInput {
  source: string;
  candidate: string | undefined;
  origin: string;
  note: string;
  expected?: unknown[];
  /** Why this source can give no case whatever the commits are. */
  unusable?: string;
}

/** The old value that makes `git update-ref` create a ref and refuse one that exists. */
const NO_REF = '0'.repeat(40);
const SITE_WINDOW = 5;
const MAX_SITE_WINDOW = 50;


/** The class of a draft, from the reason text alone: its `(class: <slug>)` tag, else its REVIEW.md dimension, else `unclassified`. */
function draftClass(reason: string): string {
  const tag = FINDING_CLASS_TAG.exec(reason)?.[1]?.toLowerCase();
  if (tag !== undefined && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(tag)) return tag;
  const dimension = /\[(?:spec|standards)\]\s*(\d+)\b/i.exec(reason)?.[1];
  return dimension === undefined ? 'unclassified' : `dim-${dimension}`;
}

/** The checks of R5 and the parse of the case; a string is the cause of a skip. */
function buildDraft(ctx: ExportContext, run: CardRun, id: string, d: DraftInput): ReviewBenchCase | string {
  if (d.unusable) return d.unusable;
  const candidate = d.candidate;
  if (!candidate) return 'no candidateSha recorded';
  const git = (args: string[]) => ctx.git('git', args, { cwd: ctx.root });
  if (git(['cat-file', '-e', `${candidate}^{commit}`]).exitCode !== 0) return `candidate ${candidate} is not in the object store`;
  const from = run.base?.oid || run.base?.ref || ctx.config.base;
  const merged = git(['merge-base', from, candidate]);
  if (merged.exitCode !== 0) return `git merge-base ${from} ${candidate} failed: ${oneLine(merged.stderr)}`;
  const base = merged.stdout.trim();
  if (base === candidate) return `candidate ${candidate} is an ancestor of ${from}, so it has no diff`;
  const cardPath = path.posix.join(ctx.config.cardsDir, `${run.cardId}.md`);
  if (git(['cat-file', '-e', `${candidate}:${cardPath}`]).exitCode !== 0) return `no card file ${cardPath} in candidate ${candidate}`;
  const shared = { id, candidate, base, card: { id: run.cardId, path: cardPath }, confirmed: false, origin: d.origin, note: d.note };
  const parsed = ReviewBenchCase.safeParse(d.expected ? { kind: 'bug', ...shared, expected: d.expected } : { kind: 'clean', ...shared });
  return parsed.success ? parsed.data : parsed.error.issues.map((i) => `${i.path.join('.') || 'case'}: ${i.message}`).join('; ');
}

/**
 * Create a case file exclusively; false when it exists. The path is checked first, since a link swapped in during the
 * export would carry the write elsewhere. The file is created empty and the text written in a second step, since `create`
 * removes nothing when its own write fails and a later export would report a partial file as an existing case. A failure
 * of the second step removes the file this call created; a failure of `create` removes nothing.
 */
function createCase(ctx: ExportContext, file: string, text: string): boolean {
  if (realpathSync.native(ctx.dir) !== ctx.dir) throw new Error(`case directory ${ctx.dir} no longer resolves to itself`);
  if (!ctx.create(file, '')) return false;
  try {
    writeFileSync(file, text);
  } catch (err) {
    rmSync(file, { force: true });
    throw err;
  }
  return true;
}

/** Write one draft unless its file exists, it gives no reviewable case, or its ref is symbolic or names another commit (R5 to R7). */
function writeDraft(ctx: ExportContext, run: CardRun, d: DraftInput): void {
  const { report } = ctx;
  const id = `${run.cardId}.${run.goalId}.${d.source}`;
  const file = path.join(ctx.dir, `${id}.json`);
  if (existsSync(file)) {
    report.existing.push(id);
    return;
  }
  const draft = buildDraft(ctx, run, id, d);
  if (typeof draft === 'string') {
    report.skipped.push({ card: run.cardId, goal: run.goalId, source: d.source, detail: draft });
    return;
  }
  const { candidate, base } = draft;
  const ref = `refs/aidlc/bench/${id}`;
  const conflict = (detail: string) => void report.pinConflicts.push({ id, ref, candidate, detail });
  const symbolic = ctx.git('git', ['symbolic-ref', '-q', ref], { cwd: ctx.root });
  if (symbolic.exitCode === 0) return conflict(`${ref} is a symbolic ref to ${symbolic.stdout.trim()}`);
  if (symbolic.exitCode !== 1) return conflict(`git symbolic-ref failed: ${oneLine(symbolic.stderr)}`);
  const pin = ctx.git('git', ['rev-parse', '--verify', '--quiet', ref], { cwd: ctx.root });
  if (pin.exitCode !== 0 && pin.exitCode !== 1) return conflict(`git rev-parse failed: ${oneLine(pin.stderr)}`);
  const pinned = pin.exitCode === 0 ? pin.stdout.trim() : undefined;
  if (pinned !== undefined && pinned !== candidate) return conflict(`${ref} names ${pinned}`);
  if (!createCase(ctx, file, JSON.stringify(draft, null, 2) + '\n')) {
    report.existing.push(id);
    return;
  }
  if (pinned === undefined) {
    const created = gitStep(ctx, [...ctx.noHooks, 'update-ref', '--no-deref', ref, candidate, NO_REF]);
    if (created?.exitCode !== 0) {
      // A later export gives an existing file no ref, so a case kept here would stay unpinned for good.
      let detail = `git update-ref failed: ${created ? oneLine(created.stderr) : 'git did not run'}`;
      try {
        rmSync(file);
      } catch (err) {
        detail += `; ${file} stays unpinned: ${(err as Error).message}`;
      }
      return conflict(detail);
    }
  }
  report.written.push({ id, file, kind: draft.kind, candidate, base, ref });
}

/** The draft of a formal finding: its site comes from the reason, the way a cited reason's site does in a run. */
function bugDraft(run: CardRun, f: ReviewFinding): DraftInput {
  const site = citedSite(f.reason);
  return {
    source: f.id,
    candidate: f.candidateSha,
    origin: `${run.cardId} ${f.id} (goal ${run.goalId})`,
    note: `R3 decision ${f.round}, ${f.disposition}${f.resolvedAt ? ', resolved' : ''}: ${f.reason}`,
    ...(site ? { expected: [{ file: site.file, line: site.from, window: Math.min(MAX_SITE_WINDOW, Math.max(SITE_WINDOW, site.to - site.from)), class: draftClass(f.reason) }] } : { unusable: 'the reason cites no :n line' }),
  };
}

/** The draft of a run whose first decided R3 invocation passed; undefined for any other run. */
function cleanDraft(run: CardRun): DraftInput | undefined {
  const first = run.review.invocations.find((i) => i.outcome === 'pass' || i.outcome === 'block');
  if (first?.outcome !== 'pass') return undefined;
  return { source: 'clean', candidate: first.candidateSha, origin: `${run.cardId} clean (goal ${run.goalId})`, note: `R3 decision 1 passed (${first.reviewer})` };
}

/** The export writes only case files and refs, so neither may land under the state directory. */
function refuseStateOverlap(root: string, dir: string, stateDir: string, git: SyncRunner): void {
  if (resolvesInside(stateDir, dir)) throw new Error(`case directory ${dir} is under the state directory ${stateDir}`);
  const common = git('git', ['rev-parse', '--git-common-dir'], { cwd: root });
  if (common.exitCode !== 0) throw new Error(`git rev-parse --git-common-dir failed: ${oneLine(common.stderr)}`);
  const refs = path.resolve(root, common.stdout.trim(), 'refs');
  if (resolvesInside(stateDir, refs) || resolvesInside(refs, stateDir)) throw new Error(`the refs directory ${refs} and the state directory ${stateDir} overlap`);
}

/** Draft cases from the card runs; throws, before any draft, on a refusal. Changes only new case files and refs under `refs/aidlc/bench/`. */
export function exportBenchCases(o: BenchExportOptions): BenchExportReport {
  if (o.cardId === undefined && !o.clean) throw new Error('--card is required without --clean');
  const named = path.resolve(o.root, o.dir ?? path.join('evals', 'review'));
  if (!statSync(named, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`no case directory ${named}`);
  // Everything below uses the resolved path, so a link retargeted during the export changes nothing.
  const dir = realpathSync.native(named);
  const runner = o.git ?? runSync;
  // A git that ignores the first variable still tries a lazy fetch. An empty list makes it fail on every transport;
  // a value such as `none` would allow a protocol of that name, which a remote helper can have.
  // Both are set over the caller's `env`, else `process.env`, so the `LC_ALL=C` of `noHookOptions` stays (card T0-BENCH-EXPORT-ENV).
  const git: SyncRunner = (command, args, options) => runner(command, args, { ...options, env: { ...(options?.env ?? process.env), GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } });
  if (o.stateDir !== undefined && existsSync(o.stateDir)) refuseStateOverlap(o.root, dir, o.stateDir, git);
  const ctx: ExportContext = { root: o.root, dir, config: loadProjectConfig(o.root).config, git, create: o.create, noHooks: noHookOptions(o.root, git), report: { written: [], existing: [], skipped: [], pinConflicts: [] } };
  const runs = o.runs.filter((r) => o.cardId === undefined || r.cardId === o.cardId).sort((a, b) => a.goalId.localeCompare(b.goalId) || a.cardId.localeCompare(b.cardId));
  for (const run of runs) {
    const drafts = o.clean ? [cleanDraft(run)].filter((d) => d !== undefined) : run.findings.filter((f) => f.stage === 'formal').map((f) => bugDraft(run, f));
    for (const d of drafts) writeDraft(ctx, run, d);
  }
  return ctx.report;
}

/** The line form of an export: one line per entry. */
export function formatBenchExport(r: BenchExportReport): string {
  const lines = [
    ...r.written.map((w) => `written ${w.id} ${w.kind} ${w.candidate} ${w.file}`),
    ...r.existing.map((id) => `existing ${id}`),
    ...r.skipped.map((s) => `skipped ${s.card} ${s.goal} ${s.source}: ${s.detail}`),
    ...r.pinConflicts.map((c) => `pin conflict ${c.id}: ${c.detail}`),
  ];
  return lines.length ? lines.join('\n') : 'nothing to export';
}

/** The line form: one line per case and a totals line, for each trial, and a summary line when there are several trials. */
export function formatBenchReport(r: ReviewBenchReport): string {
  const rate = (x: number | null) => (x === null ? '-' : x.toFixed(2));
  const lines = r.note ? [r.note] : [];
  const several = r.trialResults.length > 1;
  r.trialResults.forEach(({ cases, totals: t }, i) => {
    const at = several ? `trial ${i + 1} ` : '';
    lines.push(...cases.map((c) => `${at}${c.id} ${c.kind} ${c.outcome}${c.runStatus ? ` (${c.runStatus})` : ''}${c.matched ? ` at ${c.matched.file}:${c.matched.line}` : ''}${c.detail ? `: ${c.detail}` : ''}`));
    lines.push(`${at}${r.stage} ${r.reviewer}${r.rules === 'matched' ? ' (matched rules)' : ''}: recall ${rate(t.recall)} (${t.hits}/${t.hits + t.misses}), false-block rate ${rate(t.falseBlockRate)} (${t.falseBlocks}/${t.cleanPasses + t.falseBlocks}), no verdict ${t.noVerdict}, errors ${t.errors}, unconfirmed skipped ${t.skippedUnconfirmed}`);
  });
  const s = r.summary;
  const range = (x: TrialSummary['recall']) => (x ? `median ${rate(x.median)} (${rate(x.min)} to ${rate(x.max)})` : '-');
  if (several) lines.push(`${s.trials} trials: recall ${range(s.recall)}, false-block rate ${range(s.falseBlockRate)}, no verdict ${s.noVerdict}, errors ${s.errors}`);
  if (r.leftCheckouts.length) lines.push(`checkouts left behind: ${r.leftCheckouts.join(', ')}`);
  return lines.join('\n');
}

const Rate = z.number().min(0).max(1).nullable();
const Count = z.number().int().min(0);
const SavedTotals = z.object({ bugCases: Count, hits: Count, misses: Count, recall: Rate, cleanCases: Count, cleanPasses: Count, falseBlocks: Count, falseBlockRate: Rate, noVerdict: Count, errors: Count, skippedUnconfirmed: Count });
const SavedCases = z.array(
  z.object({ id: z.string(), kind: z.enum(['bug', 'clean']), confirmed: z.boolean(), outcome: BenchOutcome, runStatus: RunStatus.optional(), cited: z.array(z.string()), matched: z.object({ reason: z.string(), file: z.string(), line: z.number(), severity: FindingSeverity.optional() }).optional(), detail: z.string().optional(), verdictRef: z.string().optional(), logRef: z.string().optional(), durationMs: z.number().min(0) }),
);
/** The outcomes a case of each kind can have. */
const KIND_OUTCOMES = { bug: ['hit', 'miss', 'no-verdict', 'error'], clean: ['pass', 'false-block', 'no-verdict', 'error'] };

/**
 * The rule of R6 (c) to (f) a saved case breaks, as `rule (x): ...`; undefined when it keeps them all. Every case the bench
 * writes keeps them: `score`, `errorOf`, the quota stop, and the `success` status `runReviewPanel` gives a pass or a block.
 */
function brokenRule(c: BenchCaseResult): string | undefined {
  const q = JSON.stringify(c.id);
  if (!KIND_OUTCOMES[c.kind].includes(c.outcome)) return `rule (c): ${c.kind} case ${q} has outcome ${c.outcome}`;
  if (['hit', 'miss', 'pass', 'false-block'].includes(c.outcome) && c.runStatus !== 'success') return `rule (d): case ${q} has outcome ${c.outcome} with runStatus ${c.runStatus ?? 'none'}: a scored outcome needs runStatus success`;
  if (['pass', 'no-verdict', 'error'].includes(c.outcome) && c.cited.length) return `rule (e): case ${q}: outcome ${c.outcome} cites no reason`;
  if ((c.outcome === 'hit') !== (c.matched !== undefined) || (c.matched && !c.cited.includes(c.matched.reason))) return `rule (f): case ${q}: only a hit has matched, and its matched reason is one of its cited`;
  const cites = c.matched && citedSite(c.matched.reason)?.file;
  if (c.matched && cites !== c.matched.file) return `rule (f): case ${q}: its matched reason cites ${cites ?? 'no file and line'}, not its matched file ${c.matched.file}`;
  return undefined;
}
/** The fields of a saved `ReviewBenchReport` that `bench compare` checks. */
const SavedReport = z.object({ stage: z.enum(['pre', 'formal']), reviewer: z.string(), rules: z.enum(['newest', 'matched']), policyHash: z.string(), leftCheckouts: z.array(z.string()), cases: SavedCases, totals: SavedTotals, trialResults: z.array(z.object({ cases: SavedCases, totals: SavedTotals })).min(1).max(20), summary: TrialSummary });

/**
 * A saved report's summary and case ids. Throws naming the file and the rule when the file is missing or not JSON, or when
 * the report breaks a rule (a) to (j) of R6 (docs/OPERATIONS.md, Reviewer bench). The rules show that a report is complete
 * and consistent with its own cases; they do not authenticate it.
 */
function savedReport(file: string): { summary: TrialSummary; caseIds: string[]; kinds: Map<string, string>; hashes?: Map<string, string> } {
  if (!existsSync(file)) throw new Error(`${file}: no such file`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`${file}: not JSON (${(err as Error).message})`);
  }
  const refuse = (rule: string): never => {
    throw new Error(`${file}: ${rule}`);
  };
  const parsed = SavedReport.safeParse(raw);
  if (!parsed.success) refuse(`rule (a): not a bench report (aidlc review bench run --json): ${parsed.error.issues.map((i) => `${i.path.join('.') || 'report'}: ${i.message}`).join('; ')}`);
  const r = parsed.data!;
  for (const [where, cases] of [['cases', r.cases], ...r.trialResults.map((t, i) => [`trial ${i + 1}`, t.cases] as const)] as const) {
    const twice = cases.find((c, i) => cases.findIndex((d) => d.id === c.id) !== i);
    if (twice) refuse(`rule (b): case ${JSON.stringify(twice.id)} appears twice in ${where}`);
    const broken = cases.map(brokenRule).find((rule) => rule !== undefined);
    if (broken) refuse(broken);
  }
  // Case order is no rule: lists are compared by id, and rule (b) has ruled out a duplicate id.
  const ids = r.cases.map((c) => c.id);
  const byId = new Map(r.cases.map((c) => [c.id, c]));
  r.trialResults.forEach((t, i) => {
    if (t.cases.length !== ids.length || t.cases.some((c) => !byId.has(c.id))) refuse(`rule (g): trial ${i + 1} case ids differ from the report's cases`);
    const other = t.cases.find((c) => c.kind !== byId.get(c.id)!.kind || c.confirmed !== byId.get(c.id)!.confirmed);
    if (other) refuse(`rule (g): trial ${i + 1} gives case ${JSON.stringify(other.id)} another kind or confirmed than cases`);
    if (!isDeepStrictEqual(t.totals, totalsOf(t.cases, t.totals.skippedUnconfirmed))) refuse(`rule (h): trial ${i + 1} totals differ from its cases`);
  });
  const first = r.trialResults[0]!;
  if (!isDeepStrictEqual(r.totals, first.totals) || first.cases.some((c) => !isDeepStrictEqual(c, byId.get(c.id)))) refuse('rule (i): the cases and totals differ from trial 1');
  if (!isDeepStrictEqual(r.summary, summaryOf(r.trialResults.map((t) => t.totals)))) refuse('rule (j): the summary differs from the one its trialResults give');
  // `inputs.cases` is no rule: entries that are not an id and a lower-case SHA-256, or an id listed twice, give no hashes.
  const inputs = z.object({ inputs: z.object({ cases: z.array(z.object({ id: z.string(), sha256: z.string().regex(/^[0-9a-f]{64}$/) })) }) }).safeParse(raw);
  const hashes = inputs.success ? new Map(inputs.data.inputs.cases.map((c) => [c.id, c.sha256])) : undefined;
  return { summary: r.summary, caseIds: ids, kinds: new Map(r.cases.map((c) => [c.id, c.kind])), ...(hashes?.size === inputs.data?.inputs.cases.length ? { hashes } : {}) };
}

/**
 * The verdict of `aidlc review bench compare` on two saved reports (`compareTrials`); a report that selected no case makes
 * it `inconclusive`. Case ids whose file hashes differ are appended to the reason without changing the verdict, since an
 * edit of the text or of `confirmed` also changes the hash.
 * A case id that both reports score with another kind makes the verdict `inconclusive` too.
 */
export function compareBenchReports(beforeFile: string, afterFile: string): { verdict: TrialVerdict; reason: string } {
  const [before, after] = [savedReport(beforeFile), savedReport(afterFile)];
  const empty = ([['before', before], ['after', after]] as const).filter(([, r]) => !r.caseIds.length).map(([name]) => `${name} selected no case`);
  if (empty.length) return { verdict: 'inconclusive', reason: empty.join('; ') };
  const result = compareTrials(before, after);
  const counted = (ids: string[]) => `${ids.length} case${ids.length > 1 ? 's' : ''}: ${ids.slice(0, 3).map((id) => JSON.stringify(id)).join(', ')}${ids.length > 3 ? ` and ${ids.length - 3} more` : ''}`;
  const kinds = before.caseIds.filter((id) => after.kinds.has(id) && after.kinds.get(id) !== before.kinds.get(id)).sort();
  const scored = kinds.length ? { verdict: 'inconclusive' as const, reason: [...(result.verdict === 'inconclusive' ? [result.reason] : []), `the case kinds differ for ${counted(kinds)}`].join('; ') } : result;
  const changed = [...(before.hashes ?? [])].filter(([id, sha]) => after.hashes?.has(id) && after.hashes.get(id) !== sha).map(([id]) => id).sort();
  if (!changed.length) return scored;
  return { ...scored, reason: `${scored.reason}; the case file hashes differ for ${counted(changed)}` };
}
