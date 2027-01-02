/**
 * aidlc CLI. Every command that reads or writes goal state prints ONE JSON document with
 * `--json` (default when stdout is not a TTY) so an agent can consume it as the only next move.
 */
import { Command, CommanderError } from 'commander';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ConfigError, DEFAULT_CARDS_DIR, loadProjectConfig, resolveWorktreeRoot, ProjectConfig } from '../config.ts';
import { canonical, fixTaskMarkerPath, resolveRepoIdentity, resolveStatePaths, type RepoIdentity, type StatePaths } from '../state/paths.ts';
import { GoalStore } from '../state/goal-store.ts';
import { workingTreeReport } from '../state/claims.ts';
import { PLAIN_ID, readWatch, renderWatch, watchRegistry, type WatchReads } from '../state/board.ts';
import { statusRows } from '../state/status.ts';
import { GitProbe, oneLine } from '../probes/git.ts';
import { sweepWorktrees } from '../loop/worktree-reclaim.ts';
import { baseSyncReport } from '../probes/base-sync.ts';
import { hookActivityReport, hookWiringReport, type HookMarker } from '../probes/hook-wiring.ts';
import { strayProcessesReport } from '../probes/processes.ts';
import { toolchainReport } from '../probes/toolchain.ts';
import { GhProbe } from '../probes/gh.ts';
import { run, runSync, type Runner } from '../probes/exec.ts';
import { ENV_NAMES, envValue, implementerEnv, withoutSecrets } from '../core/env-name.ts';
import { Journal, currentActor, resolveSessionId } from '../state/journal.ts';
import { StoreError, createExclusive, interruptedWritesReport, readErrorCode } from '../state/store.ts';
import { GoalController } from '../loop/controller.ts';
import { runGoal } from '../loop/run-driver.ts';
import { CardRunner, ReviewPoolWaitError } from '../loop/card-runner.ts';
import { ReleaseRunner } from '../loop/release-runner.ts';
import { ReportInput } from '../loop/directive.ts';
import { MAX_CODE_CARD_BUDGET, findRegistryCard, loadCardRegistry, validateRegistry, renderCard, type ParsedCard } from '../artifacts/card.ts';
import { MAX_NAMED_TESTS, cardDrift, cardImpact, countWide } from '../artifacts/card-impact.ts';
import { parseIntent, renderIntent, slugify } from '../artifacts/intent.ts';
import { parseSpec } from '../artifacts/spec.ts';
import { lessonsPath, retireLesson, retirementsReport } from '../artifacts/lessons.ts';
import { evaluatePlanReadiness, parsePlanCards } from '../artifacts/plan.ts';
import { formatRouting } from '../core/router.ts';
import { formatStop } from '../core/stop.ts';
import { doneGoalTakeover, resolveCardGoal, terminalGoalRefusal } from '../core/card-goal.ts';
import { classifyCiFailure } from '../core/ci-policy.ts';
import { detectDataImpact, buildMigrationPlan, checkMigrationOrdering, assessRecovery } from '../core/migrate.ts';
import { ReviewQueue, poolLimitRefusal } from '../coordination/review-queue.ts';
import { OperationLedger } from '../coordination/reconcile.ts';
import { LeaseStore, resourceKeys } from '../coordination/lease.ts';
import { loadDeliveryOps, lookupOperation, resolveRoles } from '../delivery/ops.ts';
import { taskPs1Args } from '../delivery/ship.ts';
import { summarizeReviews, formatReviewStats } from '../review/stats.ts';
import { BoundsReadError, asciiJson, formatBounds, readBoundRecords, summarizeBounds } from '../state/bounds.ts';
import { compareBenchReports, exportBenchCases, formatBenchExport, formatBenchReport, runReviewBench } from '../review/bench.ts';
import { runRepro } from '../review/repro.ts';
import { MUTANT_MAX_DEFAULT, MUTANT_TIMEOUT_DEFAULT_MS, mutantSummaryText, restoreMutants, runMutants } from '../review/mutants.ts';
import { formatTrials, loadEvals, MAX_TRIALS, resolvesInside, runSuite, runTrials, type EvalTrialsReport } from '../evals/runner.ts';
import { MockProvider } from '../providers/mock.ts';
import { ClaudeApiProvider } from '../providers/claude-api.ts';
import { ClaudeCodeProvider } from '../providers/claude-code.ts';
import type { ModelProvider } from '../providers/types.ts';
import type { OrchInput } from '../core/orch.ts';
import type { LedgerResult } from '../state/orch-ledger.ts';
import { CANDIDATE_BOUND_KINDS, EvidenceStore } from '../audit/manifest.ts';
import { mergeDigests, staleCandidateRefusal, verifyAudit } from '../audit/verifier.ts';
import { evaluateBands, parseBandsYaml } from '../maintain/bands.ts';
import { IncidentLedger, intentFromBreach, writeIncidentIntent } from '../maintain/incident.ts';
import { HEARTBEAT_WINDOW_MS, heartbeatMarkerPath, readStdinJson, renewSessionCardLeases, runHook, type HookEvent, type HookName } from '../hooks/index.ts';
import { dispatchHook, readStdin } from '../hooks/entry.ts';
import { aidlcOnPath, initCli, initNextLine, initProject } from '../scaffold/init.ts';
import { resolveRoleProfile } from '../core/roles.ts';
import { z } from 'zod';
import { CARD_ID_REGEX, Goal, OperationKind, OrchDirective, OrchVerdict, goalEnded, nowIso, sameLeaseOwner, type CardRun, type OrchLedger, type DeliveryTarget, type DisputeKind, type EffortLevel, type RequestSize, type RoundCoverage } from '../core/types.ts';
import { areaReport, disputeKindOf, parseDisputeKind, parseRuling, parseVerdictDocument, UNCLASSIFIED_AREA } from '../core/review-policy.ts';

interface Ctx {
  root: string;
  repo: RepoIdentity;
  config: ProjectConfig;
  configFound: boolean;
  paths: StatePaths;
  store: GoalStore;
  controller: GoalController;
  json: boolean;
}

function ctx(opts: { json?: boolean; cwd?: string }): Ctx {
  const cwd = opts.cwd ?? process.cwd();
  const repo = resolveRepoIdentity(cwd);
  const { config, found } = loadProjectConfig(repo.mainRoot);
  // State directories are created lazily by the first write; read-only commands leave the repo untouched.
  const paths = resolveStatePaths(cwd);
  const store = new GoalStore(paths);
  const json = opts.json ?? !process.stdout.isTTY;
  let controller: GoalController | undefined; // built on first use, so `board --watch` never constructs it (card T1-BOARD-WATCH)
  return { root: repo.mainRoot, repo, config, configFound: found, paths, store, json, get controller() { return (controller ??= new GoalController({ paths, repo, config, store, boardMirror: path.join(repo.mainRoot, '_local', 'aidlc-board.md') })); } };
}

type OrchModules = typeof import('../core/orch.ts') & typeof import('../state/orch-ledger.ts');
/** The input of `selectOrch` and `admitClaim` for `ledger` now: the registry, the open goals, the live claims and the status of each bound goal; no read takes a lock (spec R21). */
function orchInput(c: Ctx, liveClaims: OrchModules['liveClaims'], ledger: OrchLedger, target: number): OrchInput {
  const cards = loadCardRegistry(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir)).cards.map((p) => p.card);
  const status = Object.fromEntries(ledger.claims.flatMap((claim) => Object.values(claim.goals)).map((id) => ((goal) => [id, goal === undefined ? 'missing' : goalEnded(goal) ? 'terminal' : 'open'] as const)(c.store.getGoal(id))));
  const goals = c.store.listGoals().filter((goal) => !goalEnded(goal)).map((goal) => ({ id: goal.id, cards: goal.cards }));
  const implementer = resolveRoleProfile({ role: 'implementer', family: c.config.family });
  const claims = liveClaims(ledger, nowIso(), c.config.orch.claimTtlMs, status);
  const merged = cards.filter((card) => card.status === 'merged').map((card) => card.id);
  return { cards, merged, goals, claims, status, holds: ledger.holds, target, smallBugBudget: MAX_CODE_CARD_BUDGET, model: implementer.model, ladder: implementer.supportedEfforts };
}

/** The record accessors of `board --watch` and `status` for one goal: reads only, no controller, session, journal or board file. */
function recordReads(c: Ctx, id: string): Omit<WatchReads, 'registry'> {
  const leases = new LeaseStore(c.paths.leases);
  return {
    goal: () => c.store.getGoal(id),
    run: (cardId) => c.store.getCardRun(id, cardId),
    lease: (label) => leases.read(label === 'goal' ? resourceKeys.goal(c.repo.key, id) : resourceKeys.card(c.repo.key, label)),
  };
}

/** A line for the operator, written synchronously: a stderr that cannot take it fails here and reaches no caller. */
function note(line: string): void {
  try {
    writeSync(2, `${line}\n`);
  } catch {
    /* nowhere left to say it */
  }
}

/** The sweep after `card close` and `goal cancel`: nothing it does reaches their stdout, their error or their exit code. */
function sweepAfter(c: Ctx): void {
  try {
    for (const r of sweepWorktrees({ paths: c.paths, repo: c.repo, config: c.config, store: c.store })) {
      if (r.action !== 'skipped') note(`worktree ${r.action}: ${r.cardId}: ${r.reason}`);
    }
  } catch (err) {
    note(`worktree sweep did not finish: ${oneLine((err as Error).message)}`);
  }
}

/** The `card status` line of the DoD the loop ran on the last attempt that carries one (card T1-DOD-RECORD R7), else `loopDod=-`. */
function loopDodLine(run: CardRun): string {
  const attempt = run.effort?.attempts.findLast((a) => a.loopDod);
  const d = attempt?.loopDod;
  if (!attempt || !d) return 'loopDod=-';
  if (!d.ran) return `loopDod=attempt ${attempt.n} not run: ${d.reason}`;
  const verdict = !d.timedOut && d.exitCode === d.expectedExit ? 'matches' : 'DIFFERS';
  return `loopDod=attempt ${attempt.n} exit=${d.exitCode ?? 'none'} dod_exit=${d.expectedExit} ${verdict} timedOut=${d.timedOut} commit=${d.commit ?? '-'} clean=${d.clean ?? '-'} durationMs=${d.durationMs} sha256=${d.outputSha256}`;
}

function out(c: { json: boolean }, data: unknown, human?: () => string): void {
  if (c.json || !human) process.stdout.write(JSON.stringify(data, null, 2) + '\n');
  else process.stdout.write(human() + '\n');
}

/** Whether the running command was given `--json`. `mainProgram` sets it: Commander reads the program's options before it refuses another. */
let jsonAsked = (): boolean => false;

/** The text of an error without its line end: JSON for a caller that passed `--json` (docs/OPERATIONS.md, Errors of the CLI). The `path` of a failed start is a program and not a file. */
function errorText({ code, message, syscall, path, file = /^spawn/.test(String(syscall)) ? undefined : path }: { code?: unknown; message: string; file?: unknown; path?: unknown; syscall?: unknown }, prefix = 'aidlc'): string {
  return jsonAsked() ? JSON.stringify({ error: { code: typeof code === 'string' ? code : 'ERROR', message, file } }) : `${prefix}: ${message}`;
}

function fail(error: string | Error, code = 1): never {
  process.stderr.write(`${errorText(typeof error === 'string' ? { code: 'REFUSED', message: error } : error)}\n`);
  process.exit(code);
}

/**
 * A path value the CLI opens, classified by its leading characters (card T0-CLI-CWD-FILE-ARGS-2 R3): resolved against `base`,
 * used as given when fully qualified, or refused with a message that names `option`. `isAbsolute` alone would accept
 * `\x` and `\\x` under win32; the first means the root of the base's drive, the second is refused.
 */
export function resolvePathArg(value: string, option: string, base: string, flavour: path.PlatformPath = path): { ok: true; path: string } | { ok: false; message: string } {
  const refuse = (why: string) => ({ ok: false as const, message: `${option} ${JSON.stringify(value)}: ${why}` });
  if (/^\s*$/.test(value)) return refuse('the value is empty; pass a path relative to the -C directory or a fully qualified path');
  if (flavour === path.win32) {
    if (/^[A-Za-z]:(?![\\/])/.test(value)) return refuse(`a drive letter without a separator names the current directory of that drive; pass ${value.slice(0, 2)}\\ and the full path, or a path relative to the -C directory`);
    // A device path (`\\?\C:\x`, `\\.\C:\x`) has the same shape as a complete UNC path: two separators, a name, a separator, a name.
    if (/^[\\/]{2}/.test(value) && !/^[\\/]{2}[^\\/]+[\\/]+[^\\/]/.test(value)) return refuse('a network path needs a server and a share; pass \\\\server\\share\\path, or a path relative to the -C directory');
  }
  // A fully qualified value is returned normalized without reading `base`; `\x` takes the root of the base's drive.
  return { ok: true, path: flavour.resolve(base, value) };
}

/** What `card adopt-merge` prints for an adopted run (card T0-ADOPT-EXTERNAL-MERGE-3 R1): the same facts and next step in both modes. */
export function adoptMergeReport(cardId: string, goalId: string, run: CardRun): { json: { state: CardRun['state']; mergeVerified: boolean; pr: CardRun['pr']; next: string }; text: string } {
  const next = `aidlc card next ${cardId} --goal ${goalId}`;
  return {
    json: { state: run.state, mergeVerified: run.mergeVerified, pr: run.pr, next },
    text: `adopted PR #${run.pr?.number} (merge commit ${run.pr?.mergeCommit}); state=${run.state} mergeVerified=${run.mergeVerified}; next: ${next}`,
  };
}

/**
 * `board --watch`: a screen now and one per interval (a terminal cleared first) until `stop` aborts (SIGINT) or `out` fails.
 * Resolves an output failure's errno code, or `undefined` for a stop or a reader that closed the pipe (EPIPE).
 */
export function watchLoop(screen: () => string, out: NodeJS.WritableStream & { isTTY?: boolean }, ms: number, stop: AbortSignal): Promise<string | undefined> {
  return new Promise((resolve) => {
    const end = (error?: string) => (clearInterval(timer), resolve(error));
    out.on('error', (err: NodeJS.ErrnoException) => end(err.code === 'EPIPE' ? undefined : (err.code ?? 'UNKNOWN')));
    stop.addEventListener('abort', () => end(), { once: true });
    const tick = () => out.write(`${out.isTTY ? '\x1b[2J\x1b[H' : ''}${screen()}\n\n`);
    const timer = setInterval(tick, ms);
    tick();
  });
}

/** Doctor's `hookActivity` (card T0-DOCTOR-HOOK-ACTIVITY): the heartbeat marker of the session `AIDLC_SESSION` names, else `CLAUDE_CODE_SESSION_ID`, read and never written. */
function doctorHookActivity(paths: StatePaths): string {
  const session = process.env[ENV_NAMES.session] || process.env[ENV_NAMES.claudeSession] || undefined;
  let marker: HookMarker = null;
  let hasLeases = false;
  try {
    hasLeases = statSync(paths.leases).isDirectory();
  } catch {
    /* no leases directory */
  }
  if (session && hasLeases) {
    try {
      marker = { text: readFileSync(heartbeatMarkerPath(paths.root, session), 'utf8') };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') marker = { code: code ?? String(err) };
    }
  }
  return hookActivityReport({ session, hasLeases, marker, now: nowIso(), windowMs: HEARTBEAT_WINDOW_MS });
}

/** Doctor's `workingTree` (card T0-PLANNING-CLAIMS): `workingTreeReport` over the main checkout's git status, goals, plans and goal leases. */
function doctorWorkingTree(c: Ctx): ReturnType<typeof workingTreeReport> {
  const leases = new LeaseStore(c.paths.leases);
  return workingTreeReport({
    isGit: c.repo.isGit,
    status: () => new GitProbe().status(c.repo.mainRoot),
    dirs: c.config,
    goals: () => c.store.listGoals(),
    readPlan: (ref) => {
      const file = path.join(c.root, ref);
      return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
    },
    leaseOf: (goalId) => leases.read(resourceKeys.goal(c.repo.key, goalId)),
    now: nowIso(),
  });
}

/** The data file of `aidlc monitor check`. A value of another form can reach a band or miss it by coercion, so it is refused before the evaluation. */
const MonitorData = z.object({
  baseline: z.array(z.number()),
  recent: z.array(z.object({ at: z.union([z.iso.date(), z.iso.datetime({ offset: true, local: true }), z.iso.datetime({ offset: true, precision: -1 })], { error: 'expected an ISO 8601 date, or date and time, such as 2026-09-11 or 2026-09-11T12:00Z' }), value: z.number() })),
});

function latestActiveGoalId(c: Ctx, explicit?: string): string {
  if (explicit) return explicit;
  const goals = c.store.listGoals();
  const active = goals.find((g) => !goalEnded(g)) ?? goals[0];
  if (!active) fail('no goals; create one with `aidlc goal new "<request>"`');
  return active.id;
}

/** The goal a command that names a card acts on: the goal that projects the card, never the newest one (card T0-CARD-GOAL-RESOLVE). */
function cardGoalId(c: Ctx, cardId: string, explicit?: string): string {
  const r = resolveCardGoal(c.store.listGoals(), cardId, { explicit, holdsRun: (goalId) => c.store.getCardRun(goalId, cardId) !== undefined });
  if (!r.ok) fail(r.error);
  return r.goalId;
}

/** The approver of an approval recorded without --by (card T0-APPROVER-IDENTITY): the git identity of the main checkout, else `user`. */
function defaultApprover(c: Ctx): string {
  return new GitProbe().userIdentity(c.root) ?? 'user';
}

/** The card ids of a `--cards` value, separated by commas or white space: PowerShell makes `A,B` a list, which npm's aidlc.ps1 passes on as `A B`. */
const cardIds = (list: string): string[] => list.trim().split(/\s*,\s*|\s+/);

/**
 * The map of the `--replace` values, each `<old id>=<new id>` or a JSON map. A nonempty map that arrives without double quotes is
 * refused: what a shell leaves of `{"A":"B,C:D"}` would read as two pairs. So is an old id given twice, of which `JSON.parse` keeps the last.
 */
function replacements(values: string[] | undefined): Record<string, string> | undefined {
  const refuse = (): never => fail(`--replace takes <old id>=<new id>, once for each old id, or a JSON map: ${values!.join(' ')}`);
  const pairs = values?.flatMap((value) => {
    const pair = value.split('=');
    if (pair.length === 2 && pair.every((id) => CARD_ID_REGEX.test(id))) return [pair];
    try {
      const map = Object.entries(JSON.parse(value) as Record<string, string>);
      // A map of strings holds two JSON strings for each pair; more of them are a key given twice.
      return value.trim().startsWith('{') && map.every(([, id]) => typeof id === 'string') && (value.match(/"(?:[^"\\]|\\.)*"/g) ?? []).length === 2 * map.length ? map : refuse();
    } catch {
      return refuse();
    }
  });
  if (new Set(pairs?.map(([old]) => old)).size !== (pairs?.length ?? 0)) refuse();
  return pairs && (Object.fromEntries(pairs) as Record<string, string>);
}

function parseData(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch (err) {
    return fail(`--data must be JSON: ${(err as Error).message}`);
  }
}

/** The card from the registry, or nothing: a lookup that never exits, for a caller that holds a lock. */
function findCard(c: Ctx, cardId: string): ParsedCard | undefined {
  return findRegistryCard(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir), cardId);
}

const cardMissing = (c: Ctx, cardId: string): string => `card ${cardId} not found in ${c.config.cardsDir}`;

function cardOf(c: Ctx, cardId: string): ParsedCard {
  const hit = findCard(c, cardId);
  if (!hit) fail(cardMissing(c, cardId));
  return hit;
}

export function providerFor(name: string | undefined, config: ProjectConfig, runner?: Runner): ModelProvider {
  const p = name ?? config.provider;
  if (p === 'mock') return new MockProvider();
  if (p === 'claude-code') return new ClaudeCodeProvider({ forwardEffort: config.claudeCode.forwardEffort, ...(runner ? { runner } : {}) });
  return new ClaudeApiProvider();
}

/** Bind the worker to the resolved state root, disable native shipping commands and start it without a login for GitHub. */
export function runProviderFor(stateRoot: string, runner: Runner = run, forwardEffort = false): ClaudeCodeProvider {
  const session = currentActor().session;
  return new ClaudeCodeProvider({ forwardEffort, runner: (command, args, options) => runner(command, args, { ...options, env: { ...implementerEnv(path.join(path.resolve(stateRoot), 'no-gh-login'), { ...process.env, ...options?.env }), [ENV_NAMES.stateDir]: path.resolve(stateRoot), [ENV_NAMES.runNoShip]: '1', [ENV_NAMES.session]: session } }) });
}

/** The acceptance coverage line of a pre-review round: what the angles accounted for, and the items left over. Absent when the round asked for no coverage. */
function coverageLine(coverage: RoundCoverage | undefined): string {
  if (!coverage) return '';
  const items = (label: string, list: number[]) => (list.length ? `; ${label} ${list.join(', ')}` : '');
  return `\n  coverage: ${coverage.accounted}/${coverage.expected} accounted${items('unaccounted', coverage.unaccounted)}${items('conflicted', coverage.conflicted)}${items('inconsistent', coverage.inconsistent)}`;
}

/** The text summary of a pre-review round (`aidlc review pre`): the verdict line, the acceptance coverage, the block reasons, the advisory notes and the next command. */
export function preReviewSummaryText(summary: { reviewer: string; round: number; maxRounds: number; cycle: number; outcome: string; runStatus?: string; durationMs: number; perspectives: string[]; reasons: string[]; advisory: string[]; coverage?: RoundCoverage; state: string }, cardId: string): string {
  return `pre-review ${summary.reviewer} round ${summary.round}/${summary.maxRounds} (cycle ${summary.cycle}): ${summary.outcome} (${summary.runStatus}, ${summary.durationMs} ms) [${summary.perspectives.join(' ')}]${coverageLine(summary.coverage)}\n${summary.reasons.map((x) => `  - ${x}`).join('\n') || '  no findings'}${summary.advisory.length ? `\n  advisory: ${summary.advisory.join(' | ')}` : ''}\nstate=${summary.state}; next: \`aidlc card next ${cardId}\``;
}

/** The text of one finding (`aidlc review findings`): its line, with the ruling of a ruled finding (card T1-REVIEW-RULE-GOAL-2), then its reason. */
export function findingLine(f: { id: string; stage: string; round: number; perspective?: string; disposition: string; advisory?: boolean; outsideDelta?: boolean; disputes: Array<{ note: string; kind?: DisputeKind }>; reraised: Array<{ round: number; stage: string; answeredDispute?: number }>; resolvedAt?: string; ruling?: { decision: string; by: string; reason: string; issue?: number }; reason: string }): string {
  return `${f.id.padEnd(4)} ${f.resolvedAt ? 'resolved' : f.disposition}${f.advisory ? ' (advisory)' : ''}${f.outsideDelta ? ' (first-round miss)' : ''} ${f.stage === 'pre' ? `R2 round ${f.round}${f.perspective ? ` (${f.perspective})` : ''}` : `R3 decision ${f.round}`}${f.reraised.length ? `; re-raised ${f.reraised.map((r) => `${r.stage === 'pre' ? 'R2' : 'R3'} ${r.round}${r.answeredDispute !== undefined ? ` answering dispute ${r.answeredDispute + 1}` : ''}`).join(', ')}` : ''}${f.disputes.length ? `; disputed ${f.disputes.length}x, last note (${disputeKindOf(f.disputes.at(-1))}): ${f.disputes.at(-1)?.note}` : ''}${f.ruling ? `; ruled ${f.ruling.decision}${f.ruling.issue ? ` (issue ${f.ruling.issue})` : ''} by ${f.ruling.by}: ${f.ruling.reason}` : ''}\n     ${f.reason}`;
}

/** A refusal of the caller's input to a `web` command found before its action runs: printed as class `refused`. */
class WebInputRefusal extends Error {}

/** Whether `args` (argv after the script) invokes the `web` group: its first operand past the global options and the `-C` value. */
function invokesWeb(args: string[]): boolean {
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === '-C' || a === '--cwd') i++;
    else if (!a.startsWith('-')) return a === 'web';
  }
  return false;
}

/** Spec R9 for a failure of a `web` invocation outside its action: one `web:` line through `failureLine`, exit code 1. */
async function webFailure(err: Error): Promise<void> {
  let line = 'web: internal: the web adapter cannot be loaded';
  try {
    const web = await import('../delivery/web.ts');
    line = web.failureLine(err instanceof CommanderError || err instanceof WebInputRefusal ? new web.WebError('refused', err instanceof CommanderError && err.code === 'commander.help' ? 'a subcommand is missing; see aidlc web --help' : err.message.replace(/^error: /, '')) : err);
  } catch {
    /* the fixed line above */
  }
  process.stderr.write(`${line}\n`);
  process.exitCode = 1;
}

/** The options of the program without a value; Commander reads them at any place in argv. */
const PROGRAM_FLAGS = new Set(['--json', '--no-json', '-V', '--version', '-h', '--help']);

/**
 * For `web devtools run <session> <tool> ...`: argv up to the tool, which Commander parses, and every token after the tool, which
 * no parser reads and `run` hands to the tool unchanged. Before the tool, an option of the program (`PROGRAM_FLAGS`, `-C` or
 * `--cwd` with its value, `--cwd=<dir>`, `-C<dir>`) may stand at any place; any other dash-led token there, `--` included,
 * is a refusal, since Commander would then read the tail as its own. Undefined for every other command.
 */
function splitToolArgs(args: string[]): { head: string[]; tail: string[] } | { refusal: string } | undefined {
  const operands: string[] = [];
  let unknown: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === '-C' || a === '--cwd') i++;
    else if (PROGRAM_FLAGS.has(a) || a.startsWith('--cwd=') || (a.startsWith('-C') && a.length > 2)) continue;
    else if (a.startsWith('-')) unknown ??= a;
    else {
      operands.push(a);
      if (operands.length <= 3 && a !== ['web', 'devtools', 'run'][operands.length - 1]) return undefined;
      if (operands.length === 5) return unknown === undefined ? { head: args.slice(0, i + 1), tail: args.slice(i + 1) } : { refusal: `${unknown} before the tool name of web devtools run is not an option of aidlc` };
    }
  }
  return undefined;
}

export async function main(argv: string[] = process.argv): Promise<void> {
  const web = invokesWeb(argv.slice(2));
  const split = web ? splitToolArgs(argv.slice(2)) : undefined;
  try {
    if (split && 'refusal' in split) throw new WebInputRefusal(split.refusal);
    await mainProgram(split ? [...argv.slice(0, 2), ...split.head] : argv, web, split?.tail);
  } catch (err) {
    // Any other command keeps what it printed; a value that is not an Error (the exit of a test harness) passes on.
    if (!(err instanceof Error) || !(web || jsonAsked())) throw err;
    if (!web) fail(err);
    await webFailure(err);
  }
}

async function mainProgram(argv: string[], webInvoked: boolean, toolArgs?: string[]): Promise<void> {
  const program = new Command();
  jsonAsked = () => program.opts<{ json?: boolean }>().json === true;
  program.configureOutput({ outputError: (text, write) => write(jsonAsked() ? `${errorText({ code: 'USAGE', message: text.trim().replace(/^error: /, '') })}\n` : text) });
  if (webInvoked) {
    // Inherited by every command created below. A parse error, and the help a group prints for a missing subcommand, go to
    // writeErr and are thrown to main's catch, which prints the web line; `--help` goes to writeOut and exits 0 as before.
    program.configureOutput({ writeErr: () => {} });
    program.exitOverride((err) => {
      if (err.code !== 'commander.helpDisplayed' && err.code !== 'commander.version') throw err;
    });
  }
  program.name('aidlc').description('AI-native SDLC orchestrator: intent -> spec -> plan -> cards -> verified delivery').version('0.2.0');
  program.option('--json', 'print JSON (default when stdout is not a TTY)');
  program.option('--no-json', 'print the human line even when stdout is not a TTY');
  program.option('-C, --cwd <dir>', 'run as if started in <dir>');
  /**
   * The directory an explicit -C names, as R3 resolves it (lexical) and checked (card T0-CLI-CWD-FILE-ARGS-2 R1): every reader of the
   * working directory below takes it. -C changes neither the process directory nor the environment.
   */
  let workDir: string | undefined;
  // The -C text as typed is read only by the check below, to resolve it and to print it.
  const g = () => ({ ...program.opts<{ json?: boolean }>(), cwd: workDir });
  // An explicit -C is checked before any action reads or writes (R1, R2).
  program.hook('preAction', (_program, action) => {
    const given = program.opts<{ cwd?: string }>().cwd;
    if (given === undefined) return;
    const code = action.name() === 'hook' ? 2 : 1; // a hook process that exits 1 lets the tool call through
    let refusal: string | undefined;
    let base: string | undefined;
    // The process directory is read first, before any check of the value, and a failed read is refused as such (card
    // T0-CWD-REFUSAL-TEXT R1, R2): ENOENT on Linux when the directory was removed before node started.
    try {
      base = process.cwd();
    } catch (err) {
      refusal = `--cwd ${JSON.stringify(given)}: the process working directory could not be read (${(err as NodeJS.ErrnoException).code ?? 'unreadable'}); start aidlc in an existing directory`;
    }
    let at = given;
    if (base !== undefined) try {
      const r = resolvePathArg(given, '--cwd', base);
      if (!r.ok) refusal = r.message;
      else {
        at = r.path;
        if (!statSync(at).isDirectory()) refusal = `--cwd ${JSON.stringify(given)}: no directory at ${at} (a file); pass an existing directory`;
        else workDir = at;
      }
    } catch (err) {
      // Nothing there, a regular file on the way (ENOTDIR on POSIX) or a parent that cannot be read (EACCES): the same refusal, never a throw.
      refusal = `--cwd ${JSON.stringify(given)}: no directory at ${at} (${(err as NodeJS.ErrnoException).code ?? 'unreadable'}); pass an existing directory`;
    }
    if (refusal !== undefined) {
      if (webInvoked) throw new WebInputRefusal(refusal);
      fail(refusal, code);
    }
  });
  /**
   * A path value the command opens, or the CLI's refusal (R3). With -C it is resolved against the -C directory; without -C it is
   * handed on as given, so the file system reads it against the process directory exactly as on main (R9).
   */
  const fileArg = (value: string, option: string): string => {
    const r = resolvePathArg(value, option, workDir ?? process.cwd());
    if (!r.ok) return fail(r.message);
    return workDir === undefined ? value : r.path;
  };
  const cli: Cli = { program, g, fileArg };
  setupCommands(cli);
  goalCommands(cli);
  cardCommands(cli);
  artifactCommands(cli);
  reviewCommands(cli);
  releaseCommands(cli);
  migrateCommands(cli);
  evidenceCommands(cli);
  const webGroup = webCommands(cli);
  devtoolsCommands(cli, webGroup, toolArgs);
  hookCommands(cli);
  await program.parseAsync(argv);
}

/** What each group of commands takes from `mainProgram`: the program, its global options and the check of a path value. */
interface Cli {
  program: Command;
  g: () => Parameters<typeof ctx>[0];
  fileArg: (value: string, option: string) => string;
}

function setupCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ init / doctor
  program
    .command('init [dir]')
    .description('lay the AI-native SDLC files over a repository (never overwrites without --force)')
    .option('--force', 'overwrite existing files')
    .option('--cards-dir <dir>', 'card registry directory', DEFAULT_CARDS_DIR)
    .option('--ship-path <name>', 'scaffold | github | dry-run')
    .option('--profile <name>', 'lay templates/profiles/<name>.json over the configuration (claude-github); needs --reviewer-model')
    .option('--reviewer-model <id>', 'the model id the formal reviewer of the profile runs; aidlc names none')
    .option('--dry-run', 'print what would be written')
    .option('--no-hooks', 'write the same permissions.deny list, merge no hook entry into .claude/settings.json and write no .claude/settings.local.json')
    .action((dir: string | undefined, o: { force?: boolean; cardsDir: string; shipPath?: string; dryRun?: boolean; hooks: boolean; profile?: string; reviewerModel?: string }) => {
      // Card T0-INIT-SHIP-PATH-VALIDATION: a given ship path is checked before anything is written, since the config refuses any other.
      const shipPath = o.shipPath === undefined ? undefined : (ProjectConfig.shape.shipPath.unwrap().options.find((p) => p === o.shipPath) ?? fail(`init: --ship-path must be scaffold, github or dry-run, not ${JSON.stringify(o.shipPath)}`));
      // Card T0-INIT-CARDS-DIR-VALIDATION: the card registry is checked by the config schema before anything is written; an accepted value is passed on as given.
      const cardsDir = ProjectConfig.shape.cardsDir.safeParse(o.cardsDir);
      if (!cardsDir.success) fail(`init: --cards-dir ${cardsDir.error.issues.map((i) => i.message).join('; ')}, not ${JSON.stringify(o.cardsDir)}`);
      // The same relative path holds from src/cli/main.ts and dist/cli/main.js.
      const target = dir === undefined ? (g().cwd ?? process.cwd()) : fileArg(dir, '[dir]');
      const hookEntry = fileURLToPath(new URL('../../bin/aidlc-hook.js', import.meta.url));
      const report = initProject({ target, force: o.force, cardsDir: o.cardsDir, shipPath, dryRun: o.dryRun, hooks: o.hooks, profile: o.profile, reviewerModel: o.reviewerModel, hookEntry: existsSync(hookEntry) ? hookEntry : undefined });
      // The command a session types next: `aidlc` only when PATH holds it (card T0-INIT-CLI-PATH).
      const cli = initCli(fileURLToPath(new URL('../../bin/aidlc.js', import.meta.url)), aidlcOnPath());
      out({ json: Boolean(g().json) }, { ...report, cli }, () => [`created: ${report.created.length}`, ...report.created.map((f) => `  + ${f}`), `merged: ${report.merged.join(', ') || '-'}`, `skipped (exists): ${report.skipped.length}`, ...report.skipped.map((f) => `  = ${f}`), ...(cli.note === undefined ? [] : [cli.note]), initNextLine(cli)].join('\n'));
    });

  program
    .command('doctor')
    .description('check toolchain, configuration, state directory and providers')
    .action(async () => {
      let c: Ctx;
      // Only a configuration that does not parse is a config error; any other failure ends doctor as it ends every command.
      try { c = ctx(g()); } catch (err) { if (err instanceof ConfigError) return fail(`config: ERROR ${err.message}`); throw err; }
      const registry = loadCardRegistry(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir), { codePaths: c.config.codePaths });
      const validation = validateRegistry(registry, c.config.tierPaths, { root: c.root, plansDir: c.config.plansDir });
      const blocking = [...validation.values()].flat().filter((f) => f.severity === 'block').length;
      const ops = loadDeliveryOps(c.root);
      const provider = providerFor(undefined, c.config);
      // Toolchain probes run concurrently, each ended at its bound: doctor is the entry check of every route and wakeup.
      const [toolchain, avail, strayProcesses] = await Promise.all([toolchainReport(), provider.available(), strayProcessesReport({ isGit: c.repo.isGit, mainRoot: c.repo.mainRoot, config: c.config, runner: run, now: nowIso() })]);
      // The session line names the source token (env, claude, default) and what it means; default is a warning.
      const describeSessionSource = (source: 'env' | 'claude' | 'default'): string =>
        source === 'env' ? 'env: AIDLC_SESSION' : source === 'claude' ? 'claude: the Claude Code session, CLAUDE_CODE_SESSION_ID' : 'default: DEFAULT: every window shares this identity; run under Claude Code, which exports CLAUDE_CODE_SESSION_ID, or set AIDLC_SESSION per window for multi-session coordination';
      const retirements = retirementsReport(lessonsPath(c.repo.mainRoot));
      const checks = {
        node: process.version,
        git: toolchain.git,
        gh: toolchain.gh,
        pwsh: toolchain.pwsh,
        repository: c.repo.isGit ? c.repo.mainRoot : `${c.root} (not a git repository)`,
        config: c.configFound ? 'aidlc.config.json' : 'defaults (run aidlc init)',
        shipPath: c.config.shipPath,
        stateDir: c.paths.root,
        interruptedWrites: interruptedWritesReport(c.paths),
        strayProcesses,
        cards: `${registry.cards.length} cards, ${registry.errors.length} unparseable, ${blocking} blocking findings`,
        deliveryOps: ops.status === 'configured' ? `configured (${ops.config.operations.length} operations)` : ops.status === 'unreadable' ? `UNREADABLE: ${ops.error}` : 'NOT CONFIGURED (development-only is fine)',
        provider: `${provider.name}: ${avail.ok ? 'ok' : avail.detail}`,
        session: existsSync(c.paths.root) || process.env[ENV_NAMES.session] || process.env[ENV_NAMES.claudeSession]
          ? `${currentActor().session} (${describeSessionSource(resolveSessionId().source)})`
          : '(no state dir yet; created on first goal; run under Claude Code, which exports CLAUDE_CODE_SESSION_ID, or set AIDLC_SESSION per window for multi-session coordination)',
        workingTree: doctorWorkingTree(c),
        baseSync: baseSyncReport({ isGit: c.repo.isGit, cwd: c.repo.mainRoot, base: c.config.base }),
        hookCommand: hookWiringReport(c.repo.worktreeRoot),
        hookActivity: doctorHookActivity(c.paths),
        lessonRetirements: { entries: retirements.entries, problems: retirements.problems },
      };
      const shown = { ...checks, lessonRetirements: !retirements.present ? 'none' : retirements.problems.length === 0 ? `ok (${retirements.entries} entries)` : `PROBLEMS: ${retirements.problems.map((p) => `entry ${p.line}: ${p.check}`).join('; ')}` };
      out(c, checks, () => Object.entries(shown).map(([k, v]) => `${k.padEnd(12)} ${Array.isArray(v) ? v.join('\n' + ' '.repeat(13)) : v}`).join('\n'));
    });
}

function goalCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ goals
  const goal = program.command('goal').description('goal intake and lifecycle');
  goal
    .command('new <text...>')
    .description('create a goal from a request (natural language, card id, issue ref, bug evidence)')
    .option('--size <size>', 'explicit request size T0-bugfix|T0|T1|T2')
    .option('--target <target>', 'development|package|staging|production|migration|operations')
    .option('--card <id>', 'existing card id to execute or amend')
    .option('--issue <n>', 'issue number (repository must be resolved)')
    .option('--bug-evidence', 'a stack trace / failing test accompanies the request')
    .option('--limit-hours <h>', 'tighter admission limit in hours')
    .option('--surface <paths>', 'comma-separated affected surfaces')
    .option('--intent <file>', 'intent file (relative to the main checkout) whose open questions PLAN lists for T1/T2')
    .action((text: string[], o: { size?: RequestSize; target?: DeliveryTarget; card?: string; issue?: string; bugEvidence?: boolean; limitHours?: string; surface?: string; intent?: string }) => {
      // Card T0-CLI-LIMIT-HOURS-VALIDATION: a given limit is checked before anything is written; intake ignores NaN and 0.
      const limitMs = Number(o.limitHours) * 3600 * 1000;
      if (o.limitHours !== undefined && !(limitMs >= 1 && limitMs < Infinity)) fail(`goal new: --limit-hours must be a positive number of hours, at least 1 ms, not ${JSON.stringify(o.limitHours)}`);
      const c = ctx(g());
      const request = { text: text.join(' '), source: o.bugEvidence ? ('bug-evidence' as const) : o.card ? ('card' as const) : o.issue ? ('issue' as const) : ('natural-language' as const), ref: o.card ?? (o.issue ? `#${o.issue}` : undefined), explicitSize: o.size, explicitTarget: o.target, affectedSurfaces: o.surface ? o.surface.split(',').map((s) => s.trim()) : [] };
      const created = c.controller.createGoal(request, { hasBugEvidence: o.bugEvidence, userLimitMs: o.limitHours !== undefined ? limitMs : undefined, cards: o.card ? [o.card] : undefined, knownIssueNumbers: o.issue ? [Number(o.issue)] : undefined, intentRef: o.intent });
      const directive = c.controller.next(created.id);
      out(c, { goal: created.id, routing: created.routing, deadline: created.deadlines.goalDeadline, directive }, () => `${formatRouting(created.routing)}\ngoal ${created.id} deadline ${created.deadlines.goalDeadline}\nnext: ${directive.kind} — ${directive.narration}`);
    });
  goal
    .command('status [id]')
    .description('show a goal record')
    .action((id: string | undefined) => {
      const c = ctx(g());
      const goalRec = c.controller.mustGoal(latestActiveGoalId(c, id));
      out(c, goalRec, () => `${goalRec.id} state=${goalRec.state} gen=${goalRec.generation} rev=${goalRec.revision} target=${goalRec.target} cards=${goalRec.cards.join(',') || '-'}${goalRec.stop ? `\n${formatStop(goalRec.stop)}` : ''}`);
    });
  goal
    .command('list')
    .description('list goals')
    .action(() => {
      const c = ctx(g());
      const goals = c.store.listGoals();
      out(c, goals.map((x) => ({ id: x.id, state: x.state, target: x.target, size: x.routing.size, cards: x.cards, terminal: x.terminal, createdAt: x.createdAt })), () => goals.map((x) => `${x.id}  ${x.state.padEnd(10)} ${x.routing.size.padEnd(9)} ${x.target.padEnd(11)} ${x.cards.join(',')}`).join('\n') || '(none)');
    });
  goal
    .command('extend <id>')
    .requiredOption('--until <iso>', 'new deadline (ISO)')
    .requiredOption('--by <who>', 'who granted the extension')
    .requiredOption('--reason <text>', 'recorded reason')
    .action((id: string, o: { until: string; by: string; reason: string }) => {
      const c = ctx(g());
      const updated = c.controller.extendDeadline(id, o.by, o.until, o.reason);
      out(c, { goal: updated.id, deadlines: updated.deadlines }, () => `extended ${updated.id} to ${o.until}`);
    });
  goal
    .command('cancel <id>')
    .option('--detail <text>')
    .action((id: string, o: { detail?: string }) => {
      const c = ctx(g());
      const r = c.controller.report({ goalId: id, generation: c.controller.mustGoal(id).generation, result: 'cancel', data: { detail: o.detail ?? 'cancelled by user' } });
      out(c, r.directive, () => formatStop(r.goal.stop!));
      sweepAfter(c);
    });
  goal
    .command('resume <id>')
    .description('fresh user-authorised continuation of a terminal goal (links the old generation, keeps exhausted limits); with --text, --cards or --replace the revision is applied before the projection')
    .option('--reason <text>')
    .option('--text <text>', 'revised request text (a revision inside the resume)')
    .option('--cards <ids>', 'comma-separated card ids for the revised projection')
    .option('--replace <old=new>', 'replacement card id, once for each pair (or one JSON map)', (value: string, given: string[] = []) => [...given, value])
    .action((id: string, o: { reason?: string; text?: string; cards?: string; replace?: string[] }) => {
      const c = ctx(g());
      const r = c.controller.report({ goalId: id, generation: c.controller.mustGoal(id).generation, result: 'resume', data: { reason: o.reason, text: o.text, cards: o.cards === undefined ? undefined : cardIds(o.cards), replacements: replacements(o.replace) } });
      out(c, r.directive, () => `${r.goal.id} generation ${r.goal.generation}: ${r.directive.kind} — ${r.directive.narration}`);
    });
  goal
    .command('amend <id>')
    .description('record a requirement revision (versions the same goal)')
    .requiredOption('--text <text>', 'amended request text')
    .option('--cards <ids>', 'comma-separated card ids for the revised projection')
    .option('--replace <old=new>', 'replacement card id, once for each pair (or one JSON map)', (value: string, given: string[] = []) => [...given, value])
    .option('--reason <text>')
    .action((id: string, o: { text: string; cards?: string; replace?: string[]; reason?: string }) => {
      const c = ctx(g());
      const r = c.controller.report({ goalId: id, generation: c.controller.mustGoal(id).generation, result: 'revision', data: { text: o.text, cards: o.cards === undefined ? undefined : cardIds(o.cards), replacements: replacements(o.replace) ?? {}, reason: o.reason } });
      out(c, r.directive, () => `${r.goal.id} revision ${r.goal.revision}: ${r.directive.kind} — ${r.directive.narration}`);
    });
  goal
    .command('repair <id>')
    .description('report a failed integrated acceptance with coherent repair cards (one bounded cycle)')
    .requiredOption('--cards <ids>', 'comma-separated repair card ids')
    .option('--detail <text>')
    .action((id: string, o: { cards: string; detail?: string }) => {
      const c = ctx(g());
      const r = c.controller.report({ goalId: id, generation: c.controller.mustGoal(id).generation, result: 'arc-failed', data: { repairCards: cardIds(o.cards), detail: o.detail } });
      out(c, r.directive, () => `${r.directive.kind} — ${r.directive.narration}`);
    });
  goal
    .command('reconcile <id>')
    .description("list the goal's unresolved operations and, where a provider status lookup is bound, reconcile them")
    .action((id: string) => {
      const c = ctx(g());
      const ledger = new OperationLedger(c.paths.operations);
      const load = loadDeliveryOps(c.root);
      const results = ledger.unresolved(id).map((op) => {
        const role = op.kind === 'deploy' ? 'deploy' : op.kind === 'rollback' ? 'recover' : op.kind === 'migrate' ? 'migration-apply' : undefined;
        const binding = load.status === 'configured' && role ? load.config.operations.find((b) => b.role === role) : undefined;
        if (binding && op.providerOperationId) {
          const looked = lookupOperation(binding, op.providerOperationId, c.repo.mainRoot);
          const rec = ledger.reconcile(op.id, () => (looked.status === 'UNKNOWN' ? { status: 'UNKNOWN', detail: looked.detail } : { status: looked.status, providerOperationId: op.providerOperationId }));
          Journal.forGoal(c.paths.journal, id).append({ type: 'OPERATION_RECONCILED', goalId: id, cardId: op.cardId, data: { operationId: op.id, status: rec.status } });
          return { id: op.id, kind: op.kind, status: rec.status, via: 'provider lookup' };
        }
        return { id: op.id, kind: op.kind, status: op.status, via: 'manual: aidlc ops reconcile <id> --status <s>' };
      });
      out(c, results, () => (results.length ? results.map((r) => `${r.id} ${r.kind} ${r.status} (${r.via})`).join('\n') : 'no unresolved operations'));
    });
  goal
    .command('takeover <id>')
    .description('take over an expired goal lease after reconciling the previous owner\'s operations')
    .action((id: string) => {
      const c = ctx(g());
      const r = c.controller.takeoverGoal(id);
      if ('done' in r) {
        const { state, detail } = r.done;
        return out(c, { goalId: id, state, takenOver: false, detail }, () => detail);
      }
      out(c, r, () => `took over ${id} at lease generation ${r.lease.generation}`);
    });

  program
    .command('next [goalId]')
    .description('derive the single next directive for a goal (writes only derived transitions and the board view)')
    .option('--goal <id>', 'goal id (alternative to the positional argument)')
    .action((goalId: string | undefined, o: { goal?: string }) => {
      const c = ctx(g());
      const d = c.controller.next(latestActiveGoalId(c, goalId ?? o.goal));
      out(c, d, () => `[${d.kind}] goal=${d.goalId} gen=${d.generation} state=${d.goalState} deadline=${d.deadline}\n${d.narration}`);
    });

  program
    .command('run')
    .description('drive one goal through existing commands until a directive needs attention')
    .requiredOption('--goal <id>', 'goal id')
    .option('--max-steps <n>', 'maximum dispatch and poll steps', '40')
    .action(async (o: { goal: string; maxSteps: string }) => {
      const maxSteps = Number(o.maxSteps);
      if (!Number.isSafeInteger(maxSteps) || maxSteps < 1) fail('--max-steps must be a positive integer');
      const c = ctx(g());
      if (c.config.provider !== 'claude-code') fail(`aidlc run needs a command-capable provider (claude-code); configured ${c.config.provider}`);
      const directive = await runGoal(o.goal, maxSteps, { controller: c.controller, store: c.store, queue: new ReviewQueue(c.paths.reviewQueue), provider: runProviderFor(c.paths.root, run, c.config.claudeCode.forwardEffort), cwd: c.root, onFailure: (reason) => { process.stderr.write(`${errorText({ message: reason }, 'aidlc run')}\n`); process.exitCode = 1; } });
      out(c, directive, () => `[${directive.kind}] goal=${directive.goalId} gen=${directive.generation} state=${directive.goalState} deadline=${directive.deadline}\n${directive.narration}`);
    });

  program
    .command('report [goalId]')
    .description('commit an externally observed result, then print the next directive')
    .requiredOption('--result <r>', ReportInput.shape.result.options.join('|'))
    .option('--goal <id>', 'goal id (alternative to the positional argument)')
    .option('--card <id>')
    .option('--attempt <id>')
    .option('--data <json>', 'result payload')
    .option('--plan-ref <path>', 'shortcut for plan-produced')
    .option('--cards <ids>', 'shortcut for cards-projected / repair cards')
    .option('--evidence <text>', 'shortcut for arc-verified: the check results')
    .option('--kind <kind>', 'authorization kind for approved')
    .option('--by <who>')
    .option('--env <environment>')
    .option('--candidate <digest>')
    .option('--ops <list>', 'comma-separated operations for a production authorization')
    .option('--detail <text>')
    .option('--assessment <file>', 'ambition assessment JSON for plan-produced and cards-projected (docs/OPERATIONS.md, Ambition assessment)')
    .action((goalId: string | undefined, o: { result: string; goal?: string; card?: string; attempt?: string; data?: string; planRef?: string; cards?: string; evidence?: string; kind?: string; by?: string; env?: string; candidate?: string; ops?: string; detail?: string; assessment?: string }) => {
      const c = ctx(g());
      const id = latestActiveGoalId(c, goalId ?? o.goal);
      const data = parseData(o.data);
      // The file is read against the invocation directory (the -C directory when given); one that cannot be read or parsed exits 1 and names it.
      if (o.assessment !== undefined) try { data['assessment'] = JSON.parse(readFileSync(fileArg(o.assessment, '--assessment'), 'utf8')) as unknown; } catch (err) { fail(`--assessment ${o.assessment} must be a readable JSON file: ${(err as Error).message}`); }
      if (o.planRef) data['planRef'] = o.planRef;
      if (o.cards) data[o.result === 'arc-failed' ? 'repairCards' : 'cards'] = cardIds(o.cards);
      if (o.evidence !== undefined) data['evidence'] = o.evidence;
      if (o.kind) data['kind'] = o.kind;
      if (o.by !== undefined) data['by'] = o.by;
      else if (o.result === 'approved' && !('by' in data)) data['by'] = defaultApprover(c);
      if (o.env) data['environment'] = o.env;
      if (o.candidate) data['candidateDigest'] = o.candidate;
      if (o.ops) data['operations'] = o.ops.split(',').map((s) => s.trim());
      if (o.detail) data['detail'] = o.detail;
      const input = ReportInput.parse({ goalId: id, generation: c.controller.mustGoal(id).generation, result: o.result, cardId: o.card, attemptId: o.attempt, data });
      const r = c.controller.report(input);
      out(c, r.directive, () => `[${r.directive.kind}] ${r.directive.narration}`);
    });

  program
    .command('authorize <kind>')
    .description('record an authorization (development|plan-checkpoint|staging|production|recovery) bound to candidate/environment/operations')
    .option('--goal <id>')
    .option('--by <who>', 'who granted it (default: git user.email, else user.name, else user)')
    .option('--ref <ref>', 'host/project permission record reference')
    .option('--env <environment>')
    .option('--candidate <digest>')
    .option('--sha <sourceSha>')
    .option('--config-digest <digest>')
    .option('--ops <list>')
    .option('--migrations <list>')
    .option('--recovery <json>', 'recovery specifics: eligibleBaseline, healthTrigger, procedure, migrationCompatibility, windowMs, owner')
    .action((kind: string, o: { goal?: string; by?: string; ref?: string; env?: string; candidate?: string; sha?: string; configDigest?: string; ops?: string; migrations?: string; recovery?: string }) => {
      const c = ctx(g());
      const id = latestActiveGoalId(c, o.goal);
      const data: Record<string, unknown> = { kind, by: o.by ?? defaultApprover(c), ref: o.ref, environment: o.env, candidateDigest: o.candidate, sourceSha: o.sha, configDigest: o.configDigest, operations: o.ops?.split(',').map((s) => s.trim()) ?? [], migrations: o.migrations?.split(',').map((s) => s.trim()) ?? [], recovery: o.recovery ? JSON.parse(o.recovery) : undefined };
      const r = c.controller.report({ goalId: id, generation: c.controller.mustGoal(id).generation, result: 'approved', data });
      out(c, { authorizations: r.goal.authorizations, directive: r.directive }, () => `recorded ${kind} authorization; next: ${r.directive.kind} — ${r.directive.narration}`);
    });

  program
    .command('board [goalId]')
    .description('regenerate and print the board view; with --watch, re-render a read-only screen of the goal until Ctrl+C')
    .option('--goal <id>', 'goal id (alternative to the positional argument)')
    .option('--watch', 'goal state, card states and live leases every interval, writing nothing')
    .option('--interval <seconds>', 'seconds between --watch screens, 1 to 3600 (default 5)')
    .action(async (goalId: string | undefined, o: { goal?: string; watch?: boolean; interval?: string }) => {
      if (o.interval !== undefined && !(/^\d{1,4}$/.test(o.interval) && Number(o.interval) >= 1 && Number(o.interval) <= 3600)) fail('--interval must be a whole number of seconds from 1 to 3600');
      if (o.interval !== undefined && !o.watch) fail('--interval needs --watch');
      const c = ctx(g());
      if (o.watch) {
        let id = goalId ?? o.goal; // a supplied id, even an empty one, is checked as given; only an absent one selects the default goal
        try { id ??= latestActiveGoalId(c); } catch (err) { fail(`board --watch: ${readErrorCode(err)}`); }
        if (!PLAIN_ID.test(id)) fail('board --watch: INVALID_GOAL_ID');
        if (!existsSync(c.store.goalFile(id))) fail(`unknown goal ${id}`);
        // Read-only accessors only (R2): no controller, no session, no journal, no board file.
        const reads: WatchReads = { ...recordReads(c, id), registry: () => watchRegistry(loadCardRegistry(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir)).cards) };
        const stop = new AbortController();
        process.once('SIGINT', () => stop.abort());
        const error = await watchLoop(() => renderWatch(readWatch(id, reads), nowIso()), process.stdout, Number(o.interval ?? 5) * 1000, stop.signal);
        if (error) fail(`board --watch: ${error}`);
        process.exit(0);
      }
      const goalRec = c.controller.mustGoal(latestActiveGoalId(c, goalId ?? o.goal));
      // One render from one registry load: the text the board file gets is the text the command prints.
      const text = c.controller.writeBoard(goalRec);
      process.stdout.write(text + '\n');
    });

  program
    .command('status')
    .description('one row per card of every open goal from the stored records (view only; no next step is computed)')
    .action(() => {
      const c = ctx(g());
      let goals: Goal[];
      try { goals = c.store.listGoals().filter((x) => !goalEnded(x)); } catch (err) { fail(`status: ${readErrorCode(err)}`); }
      const at = nowIso();
      // Card T0-STATUS-CMD: the accessors of `board --watch`; statusRows reads no registry, so none is loaded.
      const rows = goals.flatMap((x) => statusRows(readWatch(x.id, { ...recordReads(c, x.id), registry: () => new Set<string>() }), at)).map((r) => ({
        ...r,
        command: !PLAIN_ID.test(r.goal) || (r.card !== null && !PLAIN_ID.test(r.card)) ? null : r.card === null ? `aidlc goal status ${r.goal}` : `aidlc card status ${r.card} --goal ${r.goal}`,
      }));
      const shown = (id: string): string => (PLAIN_ID.test(id) ? id : asciiJson(id));
      const line = (r: (typeof rows)[number]): string => [
        shown(r.goal), r.card === null ? '-' : shown(r.card), r.error ? `unreadable:${r.error}` : (r.recordedState ?? '-'), `stop=${r.stop ?? '-'}`, `lease=${r.leaseStatus}`,
        ...(r.holder !== null ? [`holder=${shown(r.holder)}`, `until=${r.expiresAt}`] : []), `actor=${r.nextActor}`, `age=${r.ageSeconds === null ? '-' : `${r.ageSeconds}s`}`, ':', r.command ?? '-',
      ].join(' ');
      out(c, { at, rows }, () => [`aidlc status at ${at}: stored records of ${goals.length} open goals (view only; no next step is computed)`, ...(rows.length ? rows.map(line) : ['(none)'])].join('\n'));
    });

  program
    .command('bounds')
    .description('how often each loop bound fired and the current outcome of its goal, read only from the goal and card-run records')
    .option('--goal <id>', 'one goal (default: every goal)')
    .action((o: { goal?: string }) => {
      // The value is echoed only when it is a plain identifier.
      if (o.goal !== undefined && !/^[A-Za-z0-9._:-]+$/.test(o.goal)) fail('--goal is not a goal id');
      const c = ctx(g());
      let records: ReturnType<typeof readBoundRecords>;
      try {
        records = readBoundRecords(c.store, o.goal);
      } catch (err) {
        return fail(err instanceof BoundsReadError ? err.message : 'cannot read the state directory');
      }
      if (!records) return fail(`unknown goal ${o.goal}`);
      const stats = summarizeBounds(records.goals, records.runs);
      process.stdout.write(`${c.json ? asciiJson(stats, 2) : formatBounds(stats)}\n`);
    });
}

/** What the commands on one card share: the runner, the goal of the card, and its run. */
function cardTools() {
  const runnerFor = (c: Ctx) => new CardRunner({ paths: c.paths, repo: c.repo, config: c.config, store: c.store, allowShip: process.env[ENV_NAMES.runNoShip] !== '1', dodTimeoutMs: c.config.loopDod?.timeoutMs });
  /**
   * The card's goal from one read of the goal records (cards T0-CARD-TERMINAL-GOAL, T0-CARD-TERMINAL-GOAL-2): resolved as
   * `cardGoalId` does and, with `guard`, refused when it is stopped or done; a named terminal goal is refused before
   * `holdsRun` reads a run. The command then uses this record, never a reload, up to its first card-run access.
   */
  const checkedGoal = (c: Ctx, cardId: string, explicit: string | undefined, guard: boolean | 'rule' | 'continue' | 'adopt' = true): Goal => {
    const goals = c.store.listGoals();
    const refuse = (goalRec: Goal | undefined) => {
      const refusal = guard && goalRec ? terminalGoalRefusal(goalRec, guard === 'adopt' ? { adopt: cardId } : guard === 'continue' ? guard : guard === 'rule') : undefined;
      if (refusal) fail(refusal);
    };
    if (explicit !== undefined) refuse(goals.find((x) => x.id === explicit));
    const r = resolveCardGoal(goals, cardId, { explicit, holdsRun: (goalId) => c.store.getCardRun(goalId, cardId) !== undefined });
    if (!r.ok) fail(r.error);
    const goalRec = goals.find((x) => x.id === r.goalId)!;
    refuse(goalRec);
    return goalRec;
  };
  const runCtx = (c: Ctx, goalRec: Goal, cardId: string) => ({ goalRec, parsed: cardOf(c, cardId), run: c.controller.ensureCardRun(goalRec, cardId) });
  // `guard: false` is `card ci-reconcile`: it records an observed CI rerun, so it runs on a stopped goal too.
  const cardCtx = (c: Ctx, cardId: string, goalId?: string, guard = true) => runCtx(c, checkedGoal(c, cardId, goalId, guard), cardId);
  /**
   * `review pre` and `review r3` (card T0-REVIEW-NO-RUN-2, issue 328): after the goal checks, the existing run of the goal,
   * read and never created, refused when there is none or none of its attempts succeeded, so no reviewer runs on a
   * checkout no attempt bound and nothing is written. A withdrawn candidate keeps the runner's own refusal.
   */
  const reviewCtx = (c: Ctx, cardId: string, goalId?: string) => {
    const goalRec = checkedGoal(c, cardId, goalId);
    const parsed = cardOf(c, cardId);
    const run = c.store.getCardRun(goalRec.id, cardId);
    if (!run) fail(`${cardId} has no card run in goal ${goalRec.id}; run \`aidlc card next ${cardId} --goal ${goalRec.id}\` first`);
    if (!run.effort?.attempts.some((a) => a.outcome === 'success') && run.pendingRepair?.kind !== 'withdrawn') fail(`${cardId} has no successful attempt in goal ${goalRec.id}; record one first with \`aidlc card attempt ${cardId} --outcome success --dod-receipt "<command: exit code and counts>"\``);
    return { goalRec, parsed, run };
  };
  return { runnerFor, checkedGoal, runCtx, cardCtx, reviewCtx };
}

function cardCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ cards
  const { runnerFor, checkedGoal, runCtx, cardCtx } = cardTools();
  const card = program.command('card').description('single-card execution');
  card
    .command('next <cardId>')
    .description('gather evidence, select the card state and perform its bounded action')
    .option('--goal <id>')
    .option('--effort <level>')
    .action((cardId: string, o: { goal?: string; effort?: EffortLevel }) => {
      const c = ctx(g());
      const { goalRec, parsed, run } = cardCtx(c, cardId, o.goal);
      const r = runnerFor(c).next(goalRec, parsed.card, run, { effort: o.effort });
      c.controller.writeBoard(goalRec);
      out(c, { run: { state: r.run.state, worktree: r.run.worktree, deadline: r.run.deadline, review: r.run.review, ci: r.run.ci, attempts: r.run.effort?.attempts.length ?? 0 }, directive: r.directive }, () => `[${r.directive.kind}] ${cardId} state=${r.run.state}\n${r.directive.narration}`);
    });
  card
    .command('attempt <cardId>')
    .description('record the outcome of the running implementation attempt')
    .option('--goal <id>')
    .requiredOption('--outcome <o>', 'success|fail|not-counted')
    .option('--cause <text>', 'normalised failure cause (required on fail)')
    .option('--not-counted <reason>', 'expected-red|quota|admission-hold|tool-outage|env-setup')
    .option('--progress', 'verified progress since the previous attempt')
    .option('--evidence <text>')
    .option('--dod-receipt <text>', 'the DoD command, its exit code and counts (required on success)')
    .option('--red-receipt <text>')
    .option('--candidate-sha <sha>')
    .option('--pr-summary <text>', 'the nine ### sections of the PR summary, on a success whose probe reads a clean commit')
    .action((cardId: string, o: { goal?: string; outcome: 'success' | 'fail' | 'not-counted'; cause?: string; notCounted?: 'expected-red' | 'quota' | 'admission-hold' | 'tool-outage' | 'env-setup'; progress?: boolean; evidence?: string; dodReceipt?: string; redReceipt?: string; candidateSha?: string; prSummary?: string }) => {
      const c = ctx(g());
      const { goalRec, parsed, run } = cardCtx(c, cardId, o.goal);
      const updated = runnerFor(c).recordAttempt(goalRec, parsed.card, run, { outcome: o.outcome, cause: o.cause, notCountedReason: o.notCounted, progress: o.progress, evidence: o.evidence, dodReceipt: o.dodReceipt, redReceipt: o.redReceipt, candidateSha: o.candidateSha, prSummary: o.prSummary });
      // A success the loop-run DoD refuted is stored as a failed attempt (card T1-DOD-GATE R6).
      const last = updated.effort?.attempts.at(-1);
      const refuted = o.outcome === 'success' && last?.outcome === 'fail' ? `fail: the loop-run DoD refuted the success (${last.cause})` : undefined;
      out(c, { effort: updated.effort, dodReceipt: updated.dodReceipt, candidate: updated.candidate }, () => `recorded ${refuted ?? o.outcome}; attempts=${updated.effort?.attempts.length} terminal=${updated.effort?.terminal ?? '-'}; run \`aidlc card next ${cardId}\``);
    });
  card
    .command('withdraw <cardId>')
    .description('withdraw the bound candidate before R3 has decided it, or after an advisory (non-merge-blocking) R3 block: its success becomes a counted failure with this cause and the repair is the next attempt')
    .option('--goal <id>')
    .requiredOption('--cause <text>', 'the finding that refutes the candidate')
    .action((cardId: string, o: { goal?: string; cause: string }) => {
      const c = ctx(g());
      const goalRec = c.controller.mustGoal(cardGoalId(c, cardId, o.goal));
      // The existing run only: `ensureCardRun` would start the card's deadline for a command that then refuses.
      const run = c.store.getCardRun(goalRec.id, cardId);
      if (!run) fail(`no run record for ${cardId} in ${goalRec.id}; nothing to withdraw`);
      const updated = runnerFor(c).withdrawCandidate(goalRec, cardOf(c, cardId).card, run, o.cause);
      c.controller.writeBoard(goalRec);
      out(c, { effort: updated.effort, candidate: updated.candidate, pendingRepair: updated.pendingRepair }, () => `withdrew candidate ${updated.candidate?.sha.slice(0, 12)}; the attempt that bound it counts as failed; run \`aidlc card next ${cardId}\``);
    });
  card
    .command('adopt-merge <cardId>')
    .description('record a merge made outside a ship operation once gh and git verify it: the run gets mergeVerified and moves to CLOSE (card T0-ADOPT-EXTERNAL-MERGE-3)')
    .option('--goal <id>')
    .requiredOption('--pr <n>', 'the merged PR of the card branch into the base')
    .action((cardId: string, o: { goal?: string; pr: string }) => {
      if (!/^[1-9]\d*$/.test(o.pr)) fail(`--pr must be a positive integer, got ${JSON.stringify(o.pr)}`);
      const c = ctx(g());
      // A goal in STOP whose stop names the card admits the adoption, which re-admits it (card T0-ADOPT-MERGE-STOPPED-GOAL).
      const goalRec = checkedGoal(c, cardId, o.goal, 'adopt');
      // The controller reads the existing run and the card file after its goal checks, a goal that owes a journal event included (R3).
      const { run: updated, goal: goalNow } = c.controller.adoptMerge(runnerFor(c), goalRec.id, { id: cardId, read: () => cardOf(c, cardId).card }, undefined, Number(o.pr));
      c.controller.writeBoard(goalNow);
      const report = adoptMergeReport(cardId, goalRec.id, updated);
      out(c, report.json, () => report.text);
    });
  card
    .command('continue <cardId>')
    .description("record the owner's continuation of a run stopped for review, ci or auth: a review stop is lifted with further R3 decisions, a ci stop returns the run to BUILD with the failure counted as a failed attempt, an auth stop (after gh auth login) is lifted with every receipt and the candidate kept, and a goal stopped for that stop is re-admitted (cards T1-CONTINUE-COMMAND, T1-CONTINUE-CI, T0-CONTINUE-AUTH-STOP)")
    .requiredOption('--by <who>', 'who continues the run, as recorded')
    .requiredOption('--reason <text>', 'why the run goes on')
    .option('--decisions <n>', 'the further R3 decisions admitted, 1 to 4 (default 1); a review stop only')
    .option('--goal <id>')
    .action((cardId: string, o: { by: string; reason: string; decisions?: string; goal?: string }) => {
      const c = ctx(g());
      // The existing run only, never created; the command runs on a goal stopped for review, ci or auth too. Every write is the controller's.
      const goalRec = checkedGoal(c, cardId, o.goal, 'continue');
      const act = { by: o.by, reason: o.reason, ...(o.decisions === undefined ? {} : { decisions: Number(o.decisions) }) };
      const [runner, continuedCard] = [runnerFor(c), cardOf(c, cardId).card];
      const { run, goal: goalNow, continued, readmitted } = c.controller.continueCard(runner, goalRec.id, continuedCard, act);
      const continuation = run.continuations.at(-1)!;
      // The repair of a ci stop makes a new candidate; the second act its review needs is named before that work starts.
      const notice = continuation.stop.reason === 'ci' && runner.stopsNewCandidate(run, continuedCard) ? `; no R3 decision is left for a new candidate (${run.review.substantiveDecisions} used): the run stops for review on it${c.config.formalReview.baseSync ? ', unless it gets the base-sync decision' : ''}, and a second \`aidlc card continue ${cardId} --by <who> --reason <text> --decisions <n>\` must then admit its review` : '';
      // No deadline moves: the deadline is read on the real clock.
      const late = Date.parse(run.deadline) <= Date.parse(nowIso());
      const next = `${late ? `the card deadline ${run.deadline} has passed, so run \`aidlc goal extend ${goalRec.id} --until <iso> --by <who> --reason <text>\` and then ` : ''}\`aidlc card next ${cardId}\`${readmitted ? `; goal ${goalNow.id} is re-admitted (${goalNow.state})` : ''}${notice}`;
      out(c, { cardId, state: run.state, continuation, continued, readmitted, next }, () => `${cardId} state=${run.state} continued=${continued} readmitted=${readmitted}; continuation at ${continuation.at} by ${continuation.by}: ${continuation.reason}; lifted stop ${continuation.stop.reason} at ${continuation.stop.at}: ${continuation.stop.detail}${continuation.decisions === undefined ? '' : `; decisions=${continuation.decisions} admits=${continuation.admits}`}; next: ${next}`);
    });
  card
    .command('amend <cardId>')
    .description("record the owner's amendment of a started card: the contract fields changed in the card file of the main checkout since the run's contract, and the evidence they invalidate (card T1-AMEND-COMMAND); starts no run and lifts no stop")
    .requiredOption('--by <who>', 'who amends the card, as recorded')
    .requiredOption('--reason <text>', 'why the card changed')
    .option('--goal <id>')
    .action((cardId: string, o: { by: string; reason: string; goal?: string }) => {
      const c = ctx(g());
      // The existing run only, never created, on a goal in any state; every write and every refusal of the act are the runner's.
      const goalRec = checkedGoal(c, cardId, o.goal, false);
      const run = runnerFor(c).amendCard(goalRec, cardOf(c, cardId).card, { by: o.by, reason: o.reason });
      const amendment = run.amendments.at(-1)!;
      const next = run.stop ? `the run stays in STOP for ${run.stop.reason}; on the owner's instruction run \`aidlc card continue ${cardId} --by <who> --reason <text>\`` : `\`aidlc card next ${cardId}\``;
      out(c, { cardId, state: run.state, amendment, next }, () => `${cardId} state=${run.state}; amendment revision ${amendment.revision} at ${amendment.at} by ${amendment.by}: ${amendment.reason}; changed=${amendment.changed.join(',')} invalidated=${amendment.invalidated.join(',') || 'none'}; next: ${next}`);
    });
  card
    .command('close <cardId>')
    .description('do the cleanup and metadata steps and record the closure predicates')
    .option('--goal <id>')
    .option('--metadata', 'write status: merged in the card file of the main checkout; the session commits it')
    .option('--doc-sync')
    .option('--findings')
    .option('--evidence', 'check that the goal manifest holds an intact file retained with evidence retain --card')
    .option('--cleanup', 'copy .review/ into the evidence tree and remove the worktree')
    .option('--followups', 'record the GitHub issue of the advisory and deferred findings: the one found by its marker, else one submitted; or why there is none')
    .option('--skip-followups <why>', 'record the follow-up step with no issue and no gh call; not with --followups or --all')
    .option('--all', 'the five mechanical steps, --followups and the lesson step, recorded with no lesson unless --lesson or --skip-lesson is given')
    .option('--lesson <text>', 'record the lesson step with this lesson, only for a reusable rule: "<NEVER|ALWAYS|NOTE> <rule> (source: <ref>)"')
    .option('--skip-lesson <why>', 'record the lesson step with an explicit skip reason (commander reserves the --no- prefix, so not --no-lesson)')
    .action((cardId: string, o: { goal?: string; metadata?: boolean; docSync?: boolean; findings?: boolean; evidence?: boolean; cleanup?: boolean; followups?: boolean; skipFollowups?: string; all?: boolean; lesson?: string; skipLesson?: string }) => {
      // Before anything is read or written: a value that is itself an option is a missing reason.
      if (o.skipFollowups !== undefined && (!o.skipFollowups.trim() || o.skipFollowups.startsWith('--'))) fail('--skip-followups needs a reason: --skip-followups "<why>"');
      if (o.skipFollowups !== undefined && (o.followups || o.all)) fail('--skip-followups is not combined with --followups or --all');
      const c = ctx(g());
      // The goal is resolved and checked before the sweep is registered, so a refusal of a stopped goal runs no sweep.
      const checked = checkedGoal(c, cardId, o.goal);
      // On exit, not in a `finally`: `fail` exits from inside the load of the card, and the sweep concerns the other cards.
      if (o.all || o.cleanup) process.once('exit', () => sweepAfter(c));
      const { goalRec, parsed, run } = runCtx(c, checked, cardId);
      const lessons = o.all || o.lesson !== undefined || o.skipLesson !== undefined ? true : undefined;
      const flags = o.all ? { metadata: true, docSync: true, findings: true, evidence: true, cleanup: true, followups: true, lessons } : { metadata: o.metadata, docSync: o.docSync, findings: o.findings, evidence: o.evidence, cleanup: o.cleanup, followups: o.followups, lessons };
      const defined = Object.fromEntries(Object.entries(flags).filter(([, v]) => v !== undefined)) as Partial<typeof run.closure>;
      const updated = runnerFor(c).markClosure(goalRec, parsed.card, run, defined, { lessonText: o.lesson, skipped: o.skipLesson, skipFollowups: o.skipFollowups });
      out(c, updated.closure, () => Object.entries(updated.closure).map(([k, v]) => `${k}=${v}`).join(' '));
    });
  card
    .command('ci-reconcile <cardId>')
    .requiredOption('--run <runId>')
    .option('--goal <id>')
    .action((cardId: string, o: { run: string; goal?: string }) => {
      const c = ctx(g());
      const { goalRec, parsed, run } = cardCtx(c, cardId, o.goal, false);
      const updated = runnerFor(c).ciReconcile(goalRec, parsed.card, run, o.run);
      out(c, updated.ci, () => `reconciled; state=${updated.state}`);
    });
  card
    .command('report <cardId>')
    .description('merge a raw card-run patch (advanced)')
    .option('--goal <id>')
    .requiredOption('--data <json>')
    .action((cardId: string, o: { goal?: string; data: string }) => {
      const c = ctx(g());
      const goalRec = checkedGoal(c, cardId, o.goal);
      c.controller.ensureCardRun(goalRec, cardId);
      const r = c.controller.report({ goalId: goalRec.id, generation: goalRec.generation, result: 'card-result', cardId, data: parseData(o.data) });
      out(c, r.directive, () => `[${r.directive.kind}] ${r.directive.narration}`);
    });
  card
    .command('status <cardId>')
    .option('--goal <id>')
    .action((cardId: string, o: { goal?: string }) => {
      const c = ctx(g());
      const id = cardGoalId(c, cardId, o.goal);
      const run = c.store.getCardRun(id, cardId);
      if (!run) fail(`no run record for ${cardId} in ${id}`);
      // The card lease next to the run: the stop of a dispatch under another session's live lease names the holder and
      // is not saved, and the owner session is the AIDLC_SESSION value that continues the card (docs/OPERATIONS.md,
      // Sessions). An unreadable record is named by its store error code only, never by its contents.
      const me = currentActor();
      let lease: { owner: { session: string; host: string; pid: number }; generation: number; expiresAt: string; released: boolean; ownedByThisSession: boolean } | { unreadable: string } | null = null;
      let leaseLine = '-';
      try {
        const record = new LeaseStore(c.paths.leases).read(resourceKeys.card(c.repo.key, cardId));
        if (record) {
          lease = { owner: record.owner, generation: record.generation, expiresAt: record.expiresAt, released: record.released, ownedByThisSession: !record.released && sameLeaseOwner(record.owner, me) };
          leaseLine = `${record.owner.session}@${record.owner.host} gen=${record.generation} expires=${record.expiresAt} released=${record.released} this-session=${lease.ownedByThisSession}`;
        }
      } catch (err) {
        const code = err instanceof StoreError ? err.code : 'UNREADABLE';
        lease = { unreadable: code };
        leaseLine = `unreadable (${code})`;
      }
      out(c, { ...run, lease }, () => `${cardId} state=${run.state} worktree=${run.worktree ?? '-'} pr=${run.pr?.number ?? '-'} merge=${run.mergeVerified} deadline=${run.deadline} ownerGeneration=${run.ownerGeneration ?? '-'}\nlease=${leaseLine}\n${loopDodLine(run)}${run.stop ? `\n${formatStop(run.stop)}` : ''}`);
    });
  card
    .command('takeover <cardId>')
    .description("take over the expired card lease of another session once its operations are reconciled; the goal lease is `aidlc goal takeover`'s")
    .option('--goal <id>')
    .action((cardId: string, o: { goal?: string }) => {
      const c = ctx(g());
      // A card of a DONE goal has nothing to take over (cards T0-TAKEOVER-DONE-GOAL, -2): no lease, no event, exit 0, decided on
      // one read of the goal records that the command then uses; a named DONE goal is reported before `holdsRun` reads a card
      // run, the resolved one before the stored run is read. A DONE saved by another session after this read is caught by the
      // re-read inside the goal lease section below (card T0-TAKEOVER-DONE-RACE, issue 387).
      const goals = c.store.listGoals();
      const doneReport = (goalRec: Goal | undefined): boolean => {
        const done = goalRec ? doneGoalTakeover(goalRec) : undefined;
        if (done) out(c, { cardId, goalId: goalRec!.id, state: goalRec!.state, takenOver: false, detail: done }, () => `${cardId}: ${done}`);
        return done !== undefined;
      };
      if (o.goal !== undefined && doneReport(goals.find((x) => x.id === o.goal))) return;
      const resolved = resolveCardGoal(goals, cardId, { explicit: o.goal, holdsRun: (goalId) => c.store.getCardRun(goalId, cardId) !== undefined });
      if (!resolved.ok) fail(resolved.error);
      const id = resolved.goalId;
      const goalRec = goals.find((x) => x.id === id)!;
      if (doneReport(goalRec)) return;
      // The stored run only: a takeover owns an existing run, it never creates one.
      const run = c.store.getCardRun(id, cardId);
      if (!run) fail(`no run record for ${cardId} in ${id}; nothing to take over`);
      // The card takeover runs inside the goal lease section, where goal close saves DONE, and re-reads the goal there first:
      // a goal saved DONE after the read above writes no card lease, run or event. The goal lease lock is taken before the
      // card-run and card lease locks; the section returns the goal lease record as it is, so the file is not written. Nothing
      // in it exits the process (an exit would skip the lock release): a missing card is reported once the section has ended.
      let taken: ReturnType<CardRunner['takeover']> | undefined;
      let doneNow = false;
      let missing = false;
      new LeaseStore(c.paths.leases).update(resourceKeys.goal(c.repo.key, id), (existing) => {
        doneNow = doneReport(c.store.getGoal(id));
        if (doneNow) return existing;
        const hit = findCard(c, cardId);
        if (!hit) missing = true;
        else taken = runnerFor(c).takeover(goalRec, hit.card, run);
        return existing;
      });
      if (missing) fail(cardMissing(c, cardId));
      if (doneNow || !taken) return;
      const r = taken;
      c.controller.writeBoard(goalRec);
      // A completed takeover finished the run update of one this session had already taken (the lease was already its own).
      const from = r.previousOwner && r.previousGeneration !== undefined ? { session: r.previousOwner.session, host: r.previousOwner.host, generation: r.previousGeneration } : undefined;
      // The headline follows `completed`; the previous owner, when the handoff intent names one, is provenance, never an advance.
      const headline = r.completed
        ? `completed the takeover of ${cardId}: the lease was already this session's at generation ${r.lease.generation}${from ? ` (taken from session ${from.session}@${from.host}, generation ${from.generation}, as the handoff intent records)` : ''}, the run now carries it`
        : `took over ${cardId} from session ${from?.session}@${from?.host} (generation ${from?.generation} -> ${r.lease.generation})`;
      out(c, { cardId, goalId: id, completed: r.completed, lease: { generation: r.lease.generation, owner: r.lease.owner, expiresAt: r.lease.expiresAt }, previousOwner: from, run: { state: r.run.state, ownerGeneration: r.run.ownerGeneration, stop: r.run.stop } }, () => `${headline}; state=${r.run.state}${r.run.stop ? `\n${formatStop(r.run.stop)}` : ''}\nnext: aidlc card next ${cardId} --goal ${id}`);
    });
  card
    .command('mutants <cardId>')
    .description("run the mutants of the card's committed candidate one at a time under its DoD, restore every file and write the advisory report; no gate reads it")
    .option('--goal <id>')
    .option('--max <n>', 'most mutants to run', String(MUTANT_MAX_DEFAULT))
    .option('--timeout-ms <n>', 'timeout of each DoD run', String(MUTANT_TIMEOUT_DEFAULT_MS))
    .option('--restore', 'run no mutant: write back the file an interrupted run left mutated and delete its marker')
    .action(async (cardId: string, o: { goal?: string; max: string; timeoutMs: string; restore?: boolean }) => {
      const c = ctx(g());
      const parsed = cardOf(c, cardId);
      // Read only: an existing run is read, none is created and no deadline starts.
      const cardRun = runnerFor(c).findRun(cardId, o.goal);
      if (!cardRun) fail(`card ${cardId} has no run${o.goal ? ` in goal ${o.goal}` : ''}`);
      const worktree = cardRun.worktree;
      if (!worktree || !existsSync(worktree)) fail(`card ${cardId} records no worktree that exists (${worktree ?? 'none'})`);
      if (o.restore) {
        const restored = restoreMutants(worktree, cardId);
        out(c, restored, () => restored.message);
        return;
      }
      const base = cardRun.base?.oid ?? c.config.base;
      const { report, path: reportPath } = await runMutants({ card: parsed.card, worktree, base, max: Number(o.max), timeoutMs: Number(o.timeoutMs), shipPath: c.config.shipPath }, { git: runSync, dod: run, now: nowIso, progress: (line) => process.stderr.write(`${line}\n`) });
      out(c, { ...report, path: reportPath }, () => mutantSummaryText(report, reportPath));
    });
  card
    .command('fix-task [cardId]')
    .description('set (or clear with --clear) the fix-task marker that locks test files')
    .option('--clear')
    .action((cardId: string | undefined, o: { clear?: boolean }) => {
      const c = ctx(g());
      const file = fixTaskMarkerPath(c.paths.root);
      // A marker file that exists is active, empty or not (fixTaskMarker), so a clear deletes it.
      if (o.clear) rmSync(file, { force: true });
      else {
        mkdirSync(c.paths.root, { recursive: true });
        writeFileSync(file, cardId ?? 'fix-task', 'utf8');
      }
      out(c, { marker: o.clear ? null : cardId ?? 'fix-task' }, () => (o.clear ? 'fix-task marker cleared' : `fix-task marker set: ${cardId ?? 'fix-task'} (test files are locked for the agent)`));
    });
  for (const phase of ['start', 'red', 'ship', 'cleanup'] as const) {
    card
      .command(`${phase} <cardId>`)
      .description(`run the scaffold task.ps1 -Phase ${phase} from the main checkout (scaffold ship path only)`)
      .option('--base <ref>')
      .option('--local')
      .action((cardId: string, o: { base?: string; local?: boolean }) => {
        const c = ctx(g());
        if (phase === 'ship' && process.env[ENV_NAMES.runNoShip] === '1') fail('shipping requires a separate operator invocation outside aidlc run');
        if (c.config.shipPath !== 'scaffold') fail(`ship path is ${c.config.shipPath}; task.ps1 phases apply to the scaffold path only`);
        const args = taskPs1Args(path.join(c.root, 'scripts', 'task.ps1'), cardId, phase);
        if (o.base ?? c.config.base) args.push('-Base', o.base ?? c.config.base);
        if (o.local || c.config.mode === 'local') args.push('-Local');
        // Not the ship path adapter: the operator sees the output of task.ps1 as it is printed (stdio inherit).
        const r = spawnSync('pwsh', args, { cwd: c.root, stdio: 'inherit', windowsHide: true });
        process.exit(r.status ?? 1);
      });
  }

  const cards = program.command('cards').description('card registry');
  cards
    .command('validate')
    .option('--card <id>')
    .option('--worktree', 'read the cards of the checkout the command runs in; the configuration stays the main checkout\'s')
    .option('--report', 'add the word counts of each selected card that is not archived, merged or superseded')
    .action((o: { card?: string; worktree?: boolean; report?: boolean }) => {
      const c = ctx(g());
      // Card T0-CARDS-VALIDATE-WORKTREE: the card files of this checkout, named in the output; without the option, main's.
      const root = o.worktree ? c.repo.worktreeRoot : c.root;
      const registry = loadCardRegistry(path.join(root, c.config.cardsDir), path.join(root, c.config.archiveDir), { codePaths: c.config.codePaths, report: o.report });
      const validation = validateRegistry(registry, c.config.tierPaths, { root, plansDir: c.config.plansDir });
      const entries = [...validation.entries()].filter(([id]) => o.card === undefined || id === o.card);
      // An id no card has (an empty one too) is a refusal of its own, not an empty PASS (card T0-VALIDATE-ONE-CARD).
      const notFound = o.card !== undefined && !validation.has(o.card);
      const missing = notFound ? [`BLOCK ${o.card} [CARD-NOT-FOUND] no card has this id`] : [];
      const blocking = [...(notFound ? [`${o.card}: [CARD-NOT-FOUND] no card has this id`] : []), ...entries.flatMap(([id, fs]) => fs.filter((f) => f.severity === 'block').map((f) => `${id}: ${f.sentinel} ${f.message}`))];
      const errors = registry.errors.map((e) => `${path.basename(e.file)}: ${e.error} ${e.findings.map((f) => f.sentinel).join(' ')}`);
      const ok = blocking.length === 0 && errors.length === 0;
      const report = registry.cards.flatMap((p) => (p.words && !p.archived && p.card.status !== 'merged' && !p.card.superseded_by && (o.card === undefined || p.card.id === o.card) ? [{ id: p.card.id, ...p.words, ...p.measures, advisory: p.advisory }] : []));
      out(c, { ok, cards: entries.length, blocking, errors, findings: Object.fromEntries(entries), ...(o.worktree ? { checkout: root } : {}), ...(o.report ? { report } : {}) }, () => [...(o.worktree ? [`checkout: ${root}`] : []), ...missing, ...entries.flatMap(([id, fs]) => fs.map((f) => `${f.severity === 'block' ? 'BLOCK' : 'warn '} ${id} ${f.sentinel} ${f.message}`)), ...errors.map((e) => `ERROR ${e}`), ...report.flatMap((r) => [`words ${r.id} requirements+acceptance ${r.requirementsAcceptance} other ${r.other} total ${r.total} items ${r.requirementItems}+${r.acceptanceItems}=${r.items} sentences-over-25 ${r.sentencesOver25}/${r.sentences}`, ...(r.advisory ? [`advisory ${r.id} ${r.advisory.join('; ')}`] : [])]), ok ? `check-cards: PASS (${entries.length} cards)` : 'check-cards: FAIL'].join('\n'));
      if (!ok) process.exitCode = 1;
    });
  cards
    .command('impact <id>')
    .description('test files and open cards that touch the files a card may change: candidates read from text, never a complete list')
    .option('--worktree', 'read the cards and the tests of the checkout the command runs in')
    .option('--all', `name every test file, also of a path that more than ${MAX_NAMED_TESTS} test files name`)
    .option('--max-changed-lines <n>', 'also count the committed text lines from the base to HEAD of the checkout read; exit 1 above <n>')
    .action((id: string, o: { worktree?: boolean; all?: boolean; maxChangedLines?: string }) => {
      const limit = o.maxChangedLines !== undefined && /^\d+$/.test(o.maxChangedLines) ? Number(o.maxChangedLines) : undefined;
      if (o.maxChangedLines !== undefined && !Number.isSafeInteger(limit)) fail(`--max-changed-lines ${JSON.stringify(o.maxChangedLines)}: pass a whole number of lines from 0 to ${Number.MAX_SAFE_INTEGER}`);
      const c = ctx(g());
      // Card T0-CARDS-IMPACT-CLI: the registry and the tests of one checkout, main's unless --worktree.
      const root = o.worktree ? c.repo.worktreeRoot : c.root;
      const all = loadCardRegistry(path.join(root, c.config.cardsDir), path.join(root, c.config.archiveDir)).cards.map((p) => p.card);
      const card = all.find((x) => x.id === id);
      if (!card) fail(cardMissing(c, id));
      // Every file below tests/, `/` separators; a directory link is neither a directory nor a file here, so it is not followed.
      const walk = (dir: string): string[] => readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : d.isFile() ? [`${dir}/${d.name}`] : []));
      // A read that fails (a `tests` entry that is a file) throws before any output: the catch of main prints it and exits 1.
      // A `tests` entry that is itself a link is not followed either (R3 decision 1, F1): lstat does not resolve it.
      const top = lstatSync(path.join(root, 'tests'), { throwIfNoEntry: false });
      const files = !top || top.isSymbolicLink() ? [] : walk('tests');
      const named = cardImpact(card, all, {
        testFiles: () => files,
        text: (f) => readFileSync(path.join(root, f), 'utf8'),
        kind: (p) => {
          const s = statSync(path.join(root, p), { throwIfNoEntry: false });
          return !s ? 'missing' : s.isDirectory() ? 'directory' : 'file';
        },
      });
      const entries = o.all ? named : countWide(named);
      const testFiles = files.filter((f) => f.endsWith('.ts')).length;
      // Card T0-CARD-DRIFT-REPORT: the base of R3 from the local refs (no fetch), every git read in `root`.
      const git = new GitProbe();
      const base = git.resolveBase(root, c.config.base, c.config.mode === 'local')?.oid;
      const drift = cardDrift(`${c.config.cardsDir}/${id}.md`, card.allow_paths, base, { lastCommitOf: (tip, f) => git.lastCommitOf(root, tip, f), changedBetween: (from, to, fs) => git.changedBetween(root, from, to, fs) });
      // Only on request: a git error (no merge base, a missing object) throws before any output.
      const n = limit === undefined ? undefined : base === undefined ? fail(`--max-changed-lines: no ref gives a commit for the base ${c.config.base} in ${root}`) : git.numstat(root, base);
      const changedLines = n && limit !== undefined ? { additions: n.added, deletions: n.deleted, total: n.added + n.deleted, limit } : undefined;
      out(c, { card: id, checkout: root, complete: false, testFiles, entries, drift, ...(changedLines && { changedLines }) }, () => [
        `impact ${id} in ${root}: candidates read from the text of ${testFiles} test files, not a complete list`,
        ...entries.flatMap((e) => [`${e.path} [${e.kind}]`, ...(e.omitted ? [`  test files ${e.omitted}: more than ${MAX_NAMED_TESTS}, so not named; --all names them`] : []), ...(['references', 'mentions', 'cards'] as const).filter((k) => e[k].length > 0).map((k) => `  ${k} ${e[k].length}: ${e[k].join(', ')}`)]),
        ...(changedLines ? [`committed text lines: ${changedLines.additions} added, ${changedLines.deletions} deleted, ${changedLines.total} total, limit ${changedLines.limit} (${changedLines.total > changedLines.limit ? 'over' : 'within'} the limit)`] : []),
      ].join('\n'));
      if (changedLines && changedLines.total > changedLines.limit) process.exitCode = 1;
    });
  cards
    .command('project')
    .description('render draft cards from a plan\'s task-split table (prints unless --write; human sign-off owns the registry)')
    .requiredOption('--plan <file>')
    .option('--write', 'write missing card files into the registry')
    .option('--dod <command>', 'default dod_command for drafted cards', 'npm test')
    .action((o: { plan: string; write?: boolean; dod: string }) => {
      const planFile = fileArg(o.plan, '--plan');
      const c = ctx(g());
      const rows = parsePlanCards(readFileSync(planFile, 'utf8'));
      // R7: without -C main's expression on the value as typed; with -C the plan and the directory both canonical.
      const planRef = g().cwd === undefined ? path.relative(c.root, o.plan) : path.relative(canonical(c.root), canonical(planFile));
      const dir = path.join(c.root, c.config.cardsDir);
      const drafted: string[] = [];
      for (const row of rows) {
        const text = renderCard({ id: row.id, title: row.output || row.id, allowPaths: ['path/to/change'], dodCommand: o.dod, acceptance: [`1. ${row.output || 'the requested behaviour holds'}. [dod arm 1]`], dependsOn: row.dependsOn, planRef: `${planRef.replace(/\\/g, '/')}#7-task-split-dependencies-and-parallel-windows`, worktreeRoot: resolveWorktreeRoot(c.config, c.root), deliverable: row.output, freeze: row.freezePoint });
        const file = path.join(dir, `${row.id}.md`);
        if (o.write && !existsSync(file)) {
          mkdirSync(dir, { recursive: true });
          writeFileSync(file, text, 'utf8');
          drafted.push(file);
        } else if (!o.write) process.stdout.write(`\n<!-- ${row.id} -->\n${text}`);
      }
      if (o.write) out(c, { drafted, rows: rows.length }, () => `drafted ${drafted.length} card(s); replace path/to placeholders and acceptance before validate`);
    });
}

function artifactCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ artifacts
  const intent = program.command('intent').description('stage 1 artifact');
  intent
    .command('new')
    .requiredOption('--title <t>')
    // The default is read in the action: a default computed here would resolve the session, and so write the default
    // session token under the state directory, for every command the CLI runs (R9 of T1-REVIEW-BENCH).
    .option('--author <a>', 'author (default: this session)')
    .option('--problem <p>', 'problem statement', '')
    .option('--outcome <o>', 'proposed outcome', '')
    .option('--affected <a>', 'affected users and systems', '')
    .option('--constraints <c>', 'constraints', '')
    .option('--question <q...>', 'open questions')
    .action((o: { title: string; author?: string; problem: string; outcome: string; affected: string; constraints: string; question?: string[] }) => {
      const c = ctx(g());
      const slug = slugify(o.title);
      const text = renderIntent({ slug, title: o.title, author: o.author ?? currentActor().session, status: 'draft', createdAt: new Date().toISOString(), problem: o.problem, proposedOutcome: o.outcome, affected: o.affected, constraints: o.constraints, openQuestions: o.question ?? [] });
      const file = path.join(c.root, c.config.intentDir, `${slug}.md`);
      mkdirSync(path.dirname(file), { recursive: true });
      if (existsSync(file)) fail(`${file} exists`);
      writeFileSync(file, text, 'utf8');
      out(c, { file }, () => `wrote ${file}`);
    });
  intent
    .command('validate <file>')
    .action((file: string) => {
      file = fileArg(file, '<file>');
      const c = ctx(g());
      const v = parseIntent(readFileSync(file, 'utf8'));
      out(c, v, () => (v.ok ? `intent: PASS` : `intent: FAIL\n${v.problems.map((p) => `  - ${p}`).join('\n')}`));
      if (!v.ok) process.exitCode = 1;
    });
  program
    .command('spec')
    .description('stage 2 artifact')
    .command('validate <file>')
    .action((file: string) => {
      file = fileArg(file, '<file>');
      const c = ctx(g());
      const v = parseSpec(readFileSync(file, 'utf8'));
      out(c, v, () => (v.ok ? `spec: PASS (${v.requirements.length} EARS requirements)` : `spec: FAIL\n${v.problems.map((p) => `  - ${p}`).join('\n')}`));
      if (!v.ok) process.exitCode = 1;
    });
  const plan = program.command('plan').description('stage 3 artifact');
  plan
    .command('check <file>')
    .description('definition-of-ready gates for a plan')
    .option('--light', 'T0 plan (no task split required)')
    .action((file: string, o: { light?: boolean }) => {
      file = fileArg(file, '<file>');
      const c = ctx(g());
      const r = evaluatePlanReadiness(readFileSync(file, 'utf8'), { light: o.light, fileExists: (p) => existsSync(path.resolve(c.root, p)) });
      out(c, r, () => [`plan: ${r.overall}`, ...r.gates.map((gt) => `  ${gt.verdict.padEnd(4)} ${gt.severity === 'block' ? 'B' : 'w'} #${gt.gateId} ${gt.name}${gt.finding ? ` — ${gt.finding}` : ''}`), ...r.questions.map((q) => `  ? ${q}`)].join('\n'));
      if (r.overall !== 'admit') process.exitCode = 1;
    });
  plan
    .command('approve <goalId>')
    .description('record the T2 plan+projection checkpoint approval')
    .option('--by <who>', 'approver (default: git user.email, else user.name, else user)')
    .action((goalId: string, o: { by?: string }) => {
      const c = ctx(g());
      const r = c.controller.report({ goalId, generation: c.controller.mustGoal(goalId).generation, result: 'approved', data: { kind: 'plan-checkpoint', by: o.by ?? defaultApprover(c) } });
      out(c, r.directive, () => `[${r.directive.kind}] ${r.directive.narration}`);
    });
  program
    .command('lessons')
    .description('docs/LESSONS.md of the checkout the command runs in')
    .command('retire')
    .description('append one validated entry to docs/LESSONS-RETIRED.md: lesson line <n> retired by lesson line <m>')
    .requiredOption('--line <n>', 'the lesson line to retire (1-based line number of docs/LESSONS.md)')
    .requiredOption('--by <m>', 'the lesson line that replaces it')
    .requiredOption('--reason <text>', 'why, on one line')
    .action((o: { line: string; by: string; reason: string }) => {
      const c = ctx(g());
      const r = retireLesson(lessonsPath(c.repo.worktreeRoot), { line: Number(o.line), by: Number(o.by), reason: o.reason, date: nowIso().slice(0, 10) });
      if (!r.ok) return fail(`lessons retire: ${r.check}`);
      out(c, { entry: r.entry, file: r.file }, () => `${r.entry}\n${r.file}`);
    });
}

function reviewCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ review / ci / ops
  const { runnerFor, checkedGoal, cardCtx, reviewCtx } = cardTools();
  const review = program.command('review').description('shared review admission queue, the R2 and R3 review commands, and the findings of a card run');
  review
    .command('status')
    .option('--pool <name>')
    .action((o: { pool?: string }) => {
      const c = ctx(g());
      const q = new ReviewQueue(c.paths.reviewQueue);
      const pool = o.pool ?? c.config.reviewPool;
      const record = q.pool(pool);
      const limit = record.limit ? ` limit set ${record.limit.at} by ${record.limit.by.session} (${record.limit.evidence ?? '-'})` : '';
      out(c, { pool: record, requests: q.list(pool) }, () => `pool ${pool}: active=${record.active.length}/${record.maxConcurrent} resetAt=${record.resetAt ?? '-'}${limit}\n${q.list(pool).map((r) => `  ${r.seq} ${r.state.padEnd(11)} ${r.candidateDigest.slice(0, 12)} ${r.requesters.join('+')}`).join('\n') || '  (empty)'}`);
    });
  review
    .command('limit')
    .description('set how many requests a review pool admits at once; above 1 only on the owner\'s instruction, with the evidence for it')
    .requiredOption('--pool <name>', 'the review pool, as `aidlc review status` names it')
    .requiredOption('--max <n>', 'the limit: decimal digits, 1 or more')
    .option('--evidence <text>', 'why the pool can take this many at once; required above 1, one line of at most 500 characters')
    .action((o: { pool: string; max: string; evidence?: string }) => {
      const refusal = /\S/.test(o.pool) && !/^[0-9]+$/.test(o.max) ? { option: 'max', rule: 'the limit must be decimal digits only' } : poolLimitRefusal(o.pool, Number(o.max), o.evidence);
      if (refusal) return fail(`review limit --${refusal.option}: ${refusal.rule}`);
      const c = ctx(g());
      let was = 1;
      const record = new ReviewQueue(c.paths.reviewQueue).setPoolLimit(o.pool, Number(o.max), o.evidence, { before: (current) => (was = current.maxConcurrent) });
      out(c, record, () => `pool ${o.pool} limit ${record.maxConcurrent} (was ${was})`);
    });
  review
    .command('release <key>')
    .description('free the pool slot of a running review request whose owner process is gone from this host; refuses while it is alive')
    .requiredOption('--reason <text>', 'why the slot is released, kept on the request and in the journal')
    .action((key: string, o: { reason: string }) => {
      const c = ctx(g());
      const released = new ReviewQueue(c.paths.reviewQueue).releaseNoted(key, o.reason, { goal: (id) => c.store.getGoal(id), journal: (id) => Journal.forGoal(c.paths.journal, id) });
      out(c, released, () => `released ${key}`);
    });
  review
    .command('resolve <key>')
    .description('settle a lost review request with the outcome of its lookup and free its pool slot: --verdict <file> completes it, --no-result requeues it')
    .option('--verdict <file>', 'the verdict document the lookup found')
    .option('--no-result', 'the lookup found no result')
    .requiredOption('--reason <text>', 'why, kept in the journal of each requester goal')
    .action((key: string, o: { verdict?: string; result: boolean; reason: string }) => {
      if (o.verdict !== undefined && o.result === false) return fail('review resolve: --verdict and --no-result exclude each other; give one');
      if (o.verdict === undefined && o.result !== false) return fail("review resolve: give --verdict <file> (the lookup found the review's result) or --no-result (it found none)");
      if (/^\s*$/.test(o.reason)) return fail('review resolve: --reason must not be blank');
      let verdict: { ref: string; sha256: string } | undefined;
      if (o.verdict !== undefined) {
        const file = fileArg(o.verdict, '--verdict');
        let bytes: Buffer;
        try {
          bytes = readFileSync(file);
        } catch (err) {
          return fail(`review resolve: --verdict ${JSON.stringify(file)}: cannot read the file (${(err as NodeJS.ErrnoException | undefined)?.code ?? 'UNREADABLE'})`);
        }
        let document: unknown;
        try {
          document = JSON.parse(bytes.toString('utf8'));
        } catch {
          return fail(`review resolve: --verdict ${JSON.stringify(file)} is not JSON`);
        }
        let accepted = false;
        try {
          accepted = parseVerdictDocument(document) !== undefined;
        } catch {
          accepted = false;
        }
        if (!accepted) return fail(`review resolve: --verdict ${JSON.stringify(file)} is not a review verdict that the verdict-file parser accepts`);
        // The path read: with -C the resolved path; without it the value as the file system read it, made absolute without collapsing `..`.
        const ref = g().cwd !== undefined ? file : process.platform === 'win32' ? path.resolve(file) : file.startsWith('/') ? file : `${process.cwd()}/${file}`;
        verdict = { ref, sha256: createHash('sha256').update(bytes).digest('hex') };
      }
      const c = ctx(g());
      const resolved = new ReviewQueue(c.paths.reviewQueue).resolveLostNoted(key, verdict, o.reason, { goal: (id) => c.store.getGoal(id), journal: (id) => Journal.forGoal(c.paths.journal, id) }, nowIso());
      out(c, resolved, () => `resolved ${resolved.key}: ${resolved.state}`);
    });
  review
    .command('pre <cardId>')
    .description('run the configured pre-reviewer (R2) on the committed candidate: pass opens the ship, block returns the card to BUILD')
    .option('--goal <id>')
    .action(async (cardId: string, o: { goal?: string }) => {
      const c = ctx(g());
      const { goalRec, parsed, run } = reviewCtx(c, cardId, o.goal);
      const r = await runnerFor(c).preReview(goalRec, parsed.card, run);
      c.controller.writeBoard(goalRec);
      const summary = { outcome: r.result.outcome, runStatus: r.result.runStatus, cycle: r.round.cycle, round: r.round.round, maxRounds: c.config.preReview.rounds, reviewer: r.round.reviewer, candidateSha: r.round.candidateSha, durationMs: r.result.durationMs, perspectives: (r.round.perspectives ?? []).map((p) => `${p.name}:${p.outcome}:${p.durationMs}ms`), reasons: r.result.reasons, advisory: r.result.advisory ?? [], coverage: r.round.coverage, policyHash: r.round.policyHash, verdictRef: r.result.verdictRef, logRef: r.result.logRef, state: r.run.state };
      out(c, summary, () => preReviewSummaryText(summary, cardId));
    });
  review
    .command('r3 <cardId>')
    .description('run the configured formal reviewer (R3) on the committed candidate: pass opens the ship, a merge-blocking block returns the card to REVIEW_FIX')
    .option('--goal <id>')
    .action(async (cardId: string, o: { goal?: string }) => {
      const c = ctx(g());
      const { goalRec, parsed, run } = reviewCtx(c, cardId, o.goal);
      let r: Awaited<ReturnType<CardRunner['formalReview']>>;
      try {
        r = await runnerFor(c).formalReview(goalRec, parsed.card, run);
      } catch (err) {
        if (!(err instanceof ReviewPoolWaitError)) throw err;
        // An expected wait, not a failure (card T0-R3-POOL-WAIT): the directive `card next` gives for the same state, exit 75.
        out(c, err.waitDirective());
        process.exitCode = 75;
        return;
      }
      c.controller.writeBoard(goalRec);
      // A decided review groups its reasons by review area (card T0-REVIEW-R3-AREAS), from the dimension each reason names; a reason the advisory list holds is in no area.
      const decided = r.classified.outcome === 'pass' || r.classified.outcome === 'block-defect' || r.classified.outcome === 'block-advisory';
      const areas = decided ? areaReport(r.classified.reasons.filter((x) => !r.advisory.includes(x))) : undefined;
      const summary = { outcome: r.classified.outcome, mergeBlocking: r.classified.mergeBlocking, runStatus: r.classified.runStatus, decisions: r.run.review.substantiveDecisions, blocks: r.run.review.substantiveBlocks, reviewer: r.reviewer, durationMs: r.durationMs, reasons: r.classified.reasons, advisory: r.advisory, ...(areas ? { areas: areas.map((a) => ({ area: a.area, findings: a.reasons.length })) } : {}), verdictRef: r.verdictRef, logRef: r.logRef, state: r.run.state };
      const findingLines = areas
        ? areas.filter((a) => a.area !== UNCLASSIFIED_AREA || a.reasons.length).map((a) => `  ${a.area}: ${a.reasons.length ? [a.reasons.length, ...a.reasons.map((x) => `    - ${x}`)].join('\n') : 'No findings reported'}`).join('\n')
        : summary.reasons.map((x) => `  - ${x}`).join('\n') || '  no findings';
      out(c, summary, () => `formal review ${summary.reviewer}: ${summary.outcome} (${summary.runStatus}, ${summary.durationMs} ms); decisions ${summary.decisions}, blocks ${summary.blocks}\n${findingLines}${summary.advisory.length ? `\n  advisory: ${summary.advisory.join(' | ')}` : ''}\nstate=${summary.state}; next: \`aidlc card next ${cardId}\``);
    });
  review
    .command('findings <cardId>')
    .description('list the findings of the card run with their dispositions, disputes, re-raises and resolution')
    .option('--goal <id>')
    .action((cardId: string, o: { goal?: string }) => {
      const c = ctx(g());
      // Read only: an existing run is listed, none is created and no deadline starts.
      const run = runnerFor(c).findRun(cardId, o.goal);
      if (!run) {
        out(c, { cardId, findings: [] }, () => `${cardId}: no card run${o.goal ? ` in goal ${o.goal}` : ''}`);
        return;
      }
      const findings = runnerFor(c).listFindings(run);
      out(c, { cardId, goalId: run.goalId, state: run.state, findings }, () => (findings.length ? findings.map(findingLine).join('\n') : `${cardId}: no findings recorded`));
    });
  review
    .command('dispute <cardId> <findingId>')
    .description('dispute an open finding with a note; the next round or decision receives the note, and a candidate blocked only by disputed findings is re-reviewed unchanged')
    .option('--goal <id>')
    .requiredOption('--note <text>', 'why the finding does not hold (evidence, file:line, the acceptance item)')
    .option('--kind <kind>', 'the response: wrong (default), intentional or not-worth-fixing')
    .action((cardId: string, findingId: string, o: { goal?: string; note: string; kind?: string }) => {
      // Refused before the card run is read or created, so an unknown kind writes nothing.
      const kind = parseDisputeKind(o.kind);
      const c = ctx(g());
      const { goalRec, parsed, run } = cardCtx(c, cardId, o.goal);
      const next = runnerFor(c).disputeFinding(goalRec, parsed.card, run, findingId, o.note, kind);
      c.controller.writeBoard(goalRec);
      const f = next.findings.find((x) => x.id === findingId.toUpperCase())!;
      const shipPathNote = f.stage === 'formal' && !c.config.formalReview.command.length ? '\nnote: the ship-path reviewer re-reads a verdict file and receives no notes; the dispute is recorded for the human adjudicator, and the candidate ships again only once it changes' : '';
      out(c, { cardId, finding: f }, () => `${findingLine(f)}${shipPathNote}\nnext: dispute or repair the other open findings, then \`aidlc card next ${cardId}\``);
    });
  review
    .command('rule <cardId> <findingId>')
    .description("record the owner's ruling on a merge-blocking finding of the R3 decision that stopped the card; the ruling that settles the last one lifts the stop")
    .option('--reject', 'the finding does not hold')
    .option('--defer', 'the finding holds and is left to follow-up work')
    .requiredOption('--by <who>', 'who rules, as recorded')
    .requiredOption('--reason <text>', 'why')
    .option('--issue <n>', 'the follow-up issue number, only with --defer')
    .option('--goal <id>')
    .action((cardId: string, findingId: string, o: { reject?: boolean; defer?: boolean; by: string; reason: string; issue?: string; goal?: string }) => {
      // Refused before any record is read. The run is read under its lock and never created. The command runs on a goal stopped for
      // review too, and the ruling that lifts the card's stop re-admits that goal (card T1-REVIEW-RULE-GOAL-2).
      const ruling = parseRuling(o);
      const c = ctx(g());
      const goalRec = checkedGoal(c, cardId, o.goal, 'rule');
      const { run: next, goal: goalNow, ruled, readmitted } = c.controller.ruleFinding(runnerFor(c), goalRec.id, cardOf(c, cardId).card, findingId, ruling);
      const f = next.findings.find((x) => x.id === findingId.toUpperCase())!;
      // The lift (card T1-REVIEW-RULE-SHIP): the run left STOP in the ruling's own update. The deadline is read on the real clock and never moved.
      const lifted = next.state !== 'STOP';
      const late = lifted && Date.parse(next.deadline) <= Date.parse(nowIso());
      const then = !lifted
        ? 'the card run stays stopped: another merge-blocking finding of the stopping decision is unruled'
        : `the stop is lifted and candidate ${next.candidate?.sha ?? next.candidate?.digest ?? 'unknown'} passes by ruling; next: ${late ? `the card deadline ${next.deadline} has passed, so run \`aidlc goal extend ${goalRec.id} --until <iso> --by <who> --reason <text>\` and then ` : ''}\`aidlc card next ${cardId}\``;
      const goalNote = readmitted ? `; goal ${goalNow.id} is re-admitted (${goalNow.state})` : '';
      out(c, { cardId, finding: f, lifted, ruled, readmitted, next: `${then}${goalNote}` }, () => `${f.id} ${ruled ? 'ruled' : 'was already ruled'} ${f.ruling?.decision}${f.ruling?.issue ? ` (issue ${f.ruling.issue})` : ''}; ${then}${goalNote}`);
    });
  review
    .command('repro <cardId> <findingId>')
    .description("run the author's repro of a finding at its reviewed candidate (with --files taken from the current candidate) and at the current candidate, each in a temporary checkout, and record both exits on the finding; evidence only, no gate reads it")
    .requiredOption('--argv <json>', 'the command as a JSON array of strings, run without a shell')
    .option('--files <paths>', 'comma-separated repository-relative paths taken from the current candidate into the reviewed checkout')
    .option('--goal <id>')
    .action(async (cardId: string, findingId: string, o: { argv: string; files?: string; goal?: string }) => {
      const c = ctx(g());
      let r: Awaited<ReturnType<typeof runRepro>>;
      try {
        r = await runRepro({ root: c.root, store: c.store, cardId, findingId, goalId: o.goal, argv: o.argv, files: o.files });
      } catch (err) {
        if (err instanceof StoreError && (err.code === 'LOCKED' || readErrorCode(err) === err.code)) throw err; // a locked or damaged record: its class and file go into the error line
        return fail(oneLine((err as Error).message));
      }
      const exit = (x: { exitCode: number | null; timedOut: boolean }) => (x.timedOut ? 'timed out' : x.exitCode === null ? 'no exit code' : `exit ${x.exitCode}`);
      out(c, r, () => `${r.findingId} repro ${JSON.stringify(JSON.stringify(r.repro.argv))}: ${exit(r.repro.reviewed)} at the reviewed candidate, ${exit(r.repro.current)} at the current candidate; ${r.repro.reproduced ? 'reproduced' : 'not reproduced'}`);
      if (r.leftOver.length) {
        note(errorText({ message: `the repro was recorded, but the cleanup left ${r.leftOver.map((x) => JSON.stringify(x)).join(', ')}` }));
        process.exitCode = 1;
      }
    });
  review
    .command('accept <cardId> <findingId>')
    .description('withdraw a dispute: the finding is open again and the next round verifies it')
    .option('--goal <id>')
    .action((cardId: string, findingId: string, o: { goal?: string }) => {
      const c = ctx(g());
      const { goalRec, parsed, run } = cardCtx(c, cardId, o.goal);
      const next = runnerFor(c).acceptFinding(goalRec, parsed.card, run, findingId);
      c.controller.writeBoard(goalRec);
      const f = next.findings.find((x) => x.id === findingId.toUpperCase())!;
      out(c, { cardId, finding: f }, () => `${findingLine(f)}\nnext: repair it, record the attempt with the new candidate sha, then \`aidlc card next ${cardId}\``);
    });
  review
    .command('stats')
    .description('review statistics per card and across a superseded card family: rounds, decisions, blocks, durations, findings by disposition, re-raises and first-round misses')
    .option('--goal <id>', 'one goal (default: every goal)')
    .option('--card <id>', 'one card, with the family it supersedes; a card without a run reports zeros')
    .action((o: { goal?: string; card?: string }) => {
      const c = ctx(g());
      // Read only: the two review ledgers of each card run and the registry's `superseded_by` chain.
      const registry = loadCardRegistry(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir));
      // Every goal is read whatever the filter: a predecessor of the family may have run under another goal.
      const goals = [...new Set([...(o.goal ? [o.goal] : []), ...c.store.listGoals().map((x) => x.id)])];
      const runs = goals.flatMap((id) => c.store.listCardRuns(id));
      const summaries = summarizeReviews(runs, registry.cards.map((p) => p.card), { ...(o.goal ? { goals: [o.goal] } : {}), ...(o.card ? { include: [o.card] } : {}) });
      const cards = o.card ? summaries.filter((s) => s.cardId === o.card) : summaries;
      out(c, { goalId: o.goal, cards }, () => formatReviewStats(cards));
    });
  const bench = review.command('bench').description('the reviewer bench: score a stage reviewer on the cases under evals/review (never a gate)');
  bench
    .command('run')
    .description('review each confirmed case candidate once in a detached temporary checkout and report recall and the false-block rate')
    .requiredOption('--stage <stage>', 'pre (R2) or formal (R3)')
    .option('--dir <path>', 'case directory, resolved against the checkout root (default evals/review)')
    .option('--case <id>', 'score this case alone')
    .option('--include-unconfirmed', 'score the unconfirmed cases too')
    .option('--rules <rules>', 'how the learned rules are chosen: newest or matched', 'newest')
    .option('--trials <n>', 'review every selected case n times (1 to 20) and report the median and range', '1')
    .option('--rounds <n>', 'formal stage: review a blocked candidate again inside one decision while a round adds a new P0 or P1 reason (1 to 3)', '1')
    .option('--order <order>', 'where the verdict stands in the schema and the contract line: verdict-first or analysis-first (reasons and axes before the verdict)', 'verdict-first')
    .option('--pre-command <file>', 'pre stage: a JSON file whose command, reviewer and optional answerMarker, timeoutMs and maxDiffBytes replace those of preReview for this run (no configuration is written)')
    .option('--formal-command <file>', 'formal stage: a JSON file whose command, reviewer and optional timeoutMs, maxDiffBytes and effort replace those of formalReview for this run, with no fallback or base-sync reviewer (no configuration is written)')
    .action(async (o: { stage: string; dir?: string; case?: string; includeUnconfirmed?: boolean; rules: string; trials: string; rounds: string; order: string; preCommand?: string; formalCommand?: string }) => {
      if (o.stage !== 'pre' && o.stage !== 'formal') fail(`--stage must be pre or formal, not ${o.stage}`);
      if (o.order !== 'verdict-first' && o.order !== 'analysis-first') fail(`--order must be verdict-first or analysis-first, not ${o.order}`);
      if (o.rules !== 'newest' && o.rules !== 'matched') fail(`--rules must be newest or matched, not ${o.rules}`);
      if (!/^[0-9]+$/.test(o.trials)) fail(`--trials must be an integer from 1 to 20, not ${JSON.stringify(o.trials)}`);
      if (!/^[0-9]+$/.test(o.rounds)) fail(`--rounds must be an integer from 1 to 3, not ${JSON.stringify(o.rounds)}`);
      // The checkout this command runs in, not the main one: a card worktree scores its own policy, prompts and config.
      // No ctx(): the bench reads no goal state and writes nothing under the state directory.
      const root = resolveRepoIdentity(g().cwd ?? process.cwd()).worktreeRoot;
      const report = await runReviewBench({ root, stage: o.stage, dir: o.dir, caseId: o.case, includeUnconfirmed: o.includeUnconfirmed, rules: o.rules, trials: Number(o.trials), rounds: Number(o.rounds), order: o.order, preCommand: o.preCommand, formalCommand: o.formalCommand });
      out({ json: g().json ?? !process.stdout.isTTY }, report, () => formatBenchReport(report));
      if (report.leftCheckouts.length) process.exitCode = 1;
    });
  bench
    .command('compare <before.json> <after.json>')
    .description('the verdict on two saved bench reports: better, worse, no-measurable-difference or inconclusive (never a gate)')
    .action((before: string, after: string) => {
      let result: ReturnType<typeof compareBenchReports>;
      before = fileArg(before, '<before.json>');
      after = fileArg(after, '<after.json>');
      try {
        result = compareBenchReports(before, after);
      } catch (err) {
        return fail((err as Error).message);
      }
      out({ json: g().json ?? !process.stdout.isTTY }, result, () => `${result.verdict}: ${result.reason}`);
    });
  bench
    .command('export')
    .description('draft unconfirmed cases from the review ledgers and pin each candidate under refs/aidlc/bench/ (never overwrites a case, writes no state)')
    .option('--card <id>', 'draft one bug case per formal finding of this card; with --clean, only this card')
    .option('--goal <id>', 'one goal (default: every goal)')
    .option('--clean', 'draft one clean case per card run whose first R3 decision passed, and no bug case')
    .option('--dir <path>', 'case directory, resolved against the checkout root (default evals/review)')
    .action((o: { card?: string; goal?: string; clean?: boolean; dir?: string }) => {
      // Nothing is written under the state directory: ctx() creates nothing and these store calls only read.
      const c = ctx(g());
      if (o.goal && !c.store.getGoal(o.goal)) fail(`no goal ${o.goal}`);
      const goals = o.goal ? [o.goal] : c.store.listGoals().map((x) => x.id);
      const runs = goals.flatMap((id) => (o.card ? (c.store.getCardRun(id, o.card) ?? []) : c.store.listCardRuns(id)));
      if (o.card && !runs.length) fail(`no run of ${o.card} in ${o.goal ?? 'any goal'}`);
      const report = exportBenchCases({ root: c.repo.worktreeRoot, runs, create: createExclusive, cardId: o.card, clean: o.clean, dir: o.dir, stateDir: c.paths.root });
      out(c, report, () => formatBenchExport(report));
      if (report.pinConflicts.length) process.exitCode = 1;
    });
  program
    .command('ci')
    .description('CI failure diagnosis')
    .command('classify')
    .requiredOption('--log <file>')
    .action((o: { log: string }) => {
      const log = fileArg(o.log, '--log');
      const c = ctx(g());
      const r = classifyCiFailure([{ name: 'log', aggregate: true, conclusion: 'failure', logExcerpt: readFileSync(log, 'utf8') }], undefined, { transientSteps: c.config.ci.transientSteps, scanSetupSteps: c.config.ci.scanSetupSteps });
      const note = 'a log alone cannot be transient: a rerun needs structured step evidence (ci.transientSteps)';
      out(c, { ...r, note }, () => `${r.class}: ${r.evidence.slice(0, 5).join('; ')}\n${note}`);
    });
  const orch = program
    .command('orch')
    .description('one JSON directive of the orchestrator: the CPU sample, the lanes, the items to start and the holds; writes no file')
    .option('--brief', 'print holdCount and unattendedCount in place of the holds and the unattended goals')
    .option('--lane-cap <n>', 'lower the lane target of this call to n, an integer from 1 to 16; never raises it')
    .action(async (o: { brief?: true; laneCap?: string }) => {
      if (o.laneCap !== undefined && !/^([1-9]|1[0-6])$/.test(o.laneCap)) fail(`--lane-cap must be an integer from 1 to 16, not ${JSON.stringify(o.laneCap)}`);
      const c = ctx(g());
      // Loaded here, not at start: cli.start has one module of headroom (card T1-ORCH-CLI).
      const [{ laneTarget, liveClaims, selectOrch, unattendedGoal }, { sampleCpuBusy }, { orchLedgerFile, readOrchLedger }] = await Promise.all([import('../core/orch.ts'), import('../probes/cpu.ts'), import('../state/orch-ledger.ts')]);
      const cpuBusy = await sampleCpuBusy();
      const ledger = readOrchLedger(orchLedgerFile(c.paths.root));
      const target = Math.min(laneTarget(cpuBusy, c.config.orch.minLanes, c.config.orch.maxLanes), Number(o.laneCap ?? Infinity)); // a cap lowers the target, never raises it (issue 1141)
      const input = orchInput(c, liveClaims, ledger, target);
      const { lanes, items, reasons } = selectOrch(input);
      const unattended = input.goals.flatMap((x) => unattendedGoal(readWatch(x.id, { ...recordReads(c, x.id), registry: () => new Set<string>() }), input.claims, nowIso()) ?? []);
      const kind = lanes.free === 0 ? 'wait' : items.length === 0 ? 'idle' : 'dispatch';
      const d = OrchDirective.parse({ kind, cpuBusy, lanes, items, holds: ledger.holds, reasons, unattended });
      out({ json: true }, o.brief ? (({ holds, unattended: listed = [], ...rest }) => ({ ...rest, holdCount: holds.length, unattendedCount: listed.length }))(d) : d);
    });
  // `by.held` is the session to compare with, '' when none exists: it holds no claim. `by.session` is the session to record. Reading it makes the default session when none exists, so a record reads it in a getter, which only an admitted change reaches.
  /** One ledger section of `change` by the session of the -C directory, its check given the input of the ledger it reads; prints the value, or the failed name after the section (spec R17, R21). */
  const orchLane = async (change: (m: OrchModules, file: string, input: (ledger: OrchLedger) => OrchInput, by: { held: string; readonly session: string }, c: Ctx) => LedgerResult<unknown>) => {
    const c = ctx(g());
    const m: OrchModules = Object.assign({}, ...(await Promise.all([import('../core/orch.ts'), import('../state/orch-ledger.ts')])));
    const held = resolveSessionId(undefined, g().cwd, false).session;
    const r = change(m, m.orchLedgerFile(c.paths.root), (ledger) => orchInput(c, m.liveClaims, ledger, 0), { held, get session() { return held || resolveSessionId(undefined, g().cwd).session; } }, c);
    out({ json: true }, r.ok ? r.value : fail(r.failed));
  };
  const live = (input: OrchInput, item: string, generation: number) => (input.claims.some((x) => x.item === item && x.generation === generation) ? undefined : 'live');
  orch.command('claim <item>').description('record a claim of a ready item disjoint from the running lanes; prints the claim')
    .action((item: string) => orchLane((m, file, input, by) => m.recordClaim(file, { item, cards: m.itemCards(item), get session() { return by.session; }, at: nowIso() }, (ledger) => ((r) => (r.ok ? undefined : `${r.failed}: ${r.detail}`))(m.admitClaim(item, input(ledger))))));
  orch.command('bind <item>').description('record the goal of a member card in the live claim of an item held by this session; prints the claim')
    .requiredOption('--card <id>').requiredOption('--goal <id>').requiredOption('--generation <n>')
    .action((item: string, o: { card: string; goal: string; generation: string }) => orchLane((m, file, input, by, c) => m.bindClaim(file, { item, card: o.card, goal: o.goal, generation: Number(o.generation), session: by.held }, (ledger) =>
      ((goal) => (goal === undefined ? 'goal' : goalEnded(goal) ? 'terminal' : !goal.cards.includes(o.card) ? 'lists' : live(input(ledger), item, Number(o.generation))))(c.store.getGoal(o.goal)))));
  orch.command('release <item>').description('end the live claim of an item held by this session, or by any session with --force and --reason; prints the claim')
    .requiredOption('--generation <n>').option('--force', 'end a claim another session holds').option('--reason <text>', 'why, required with --force')
    .action((item: string, o: { generation: string; force?: true; reason?: string }) => orchLane((m, file, input, by) => m.releaseClaim(file, { item, generation: Number(o.generation), get session() { return o.force ? by.session : by.held; }, at: nowIso(), ...(o.force ? { force: o.reason ?? fail('reason') } : {}) }, (ledger) => live(input(ledger), item, Number(o.generation)))));
  orch.command('hold <item>').description('hold the member cards of an item and end its live claim; prints the holds')
    .requiredOption('--reason <text>', 'why the cards are held')
    .action((item: string, o: { reason: string }) => orchLane((m, file, _input, by, c) => ((cards, known) => {
      const failed = !/\S/.test(o.reason) ? 'reason' : m.itemId(cards) !== item ? 'item' : cards.some((id) => !known.has(id)) ? 'card' : undefined;
      return failed ? { ok: false, failed } : m.holdItem(file, { item, cards, reason: o.reason, get session() { return by.session; }, at: nowIso() }, (ledger) => (ledger.holds.some((h) => cards.includes(h.card)) ? 'held' : undefined));
    })(m.itemCards(item), new Set(loadCardRegistry(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir)).cards.map((p) => p.card.id)))));
  orch.command('unhold <card>').description('remove the hold of a card and record the reason; prints the unhold')
    .requiredOption('--reason <text>', 'why the hold ends')
    .action((card: string, o: { reason: string }) => orchLane((m, file, _input, by) => (/\S/.test(o.reason) ? m.unholdCard(file, { card, reason: o.reason, get session() { return by.session; }, at: nowIso() }, () => undefined) : { ok: false, failed: 'reason' })));
  orch.command('agree <item>').description('run orch.agree.command on the prompt of an item this session claims, or take --verdict when it is empty, and record the verdict; a stored verdict replays; exits 0 for agree, 2 for disagree')
    .option('--verdict <v>', 'agree|disagree, when orch.agree.command is empty').option('--reason <text>', 'why, with --verdict')
    .option('--metrics', 'before orch.agree.command runs, write otherLanes, memberCards and promptBytes as one JSON line to stderr')
    .action(async (item: string, o: { verdict?: string; reason?: string; metrics?: true }) => {
      const c = ctx(g());
      const [command, ...args] = c.config.orch.agree.command;
      if (command !== undefined && o.verdict !== undefined) fail('orch.agree.command is set and --verdict is given');
      if (command === undefined && o.verdict === undefined) fail('orch.agree.command is empty and --verdict is missing');
      if (command === undefined && !/\S/.test(o.reason ?? '')) fail('orch.agree.command is empty and --reason has no text');
      const m: OrchModules = Object.assign({}, ...(await Promise.all([import('../core/orch.ts'), import('../state/orch-ledger.ts')])));
      const stored = m.latestVerdict(m.readOrchLedger(m.orchLedgerFile(c.paths.root)), item); // before the claim check, with no lock (spec R35, R37)
      if (stored) return void ((process.exitCode = stored.verdict === 'disagree' ? 2 : 0), out({ json: true }, stored));
      // resolveSessionId writes a default session when none exists; a session not yet made holds no claim, so the refusal writes nothing (R7).
      const named = [ENV_NAMES.session, ENV_NAMES.claudeSession].some((k) => envValue({ ...process.env }, k, process.platform)) || ((f) => existsSync(f) && /\S/.test(readFileSync(f, 'utf8')))(path.join(c.paths.root, 'session-default'));
      const [file, session] = [m.orchLedgerFile(c.paths.root), named ? resolveSessionId(undefined, g().cwd).session : fail('claim')];
      const input = orchInput(c, m.liveClaims, m.readOrchLedger(file), 0); // read with no lock (spec R37)
      const claim = input.claims.find((x) => x.item === item && x.session === session) ?? fail('claim');
      const registry = loadCardRegistry(path.join(c.root, c.config.cardsDir), path.join(c.root, c.config.archiveDir)).cards;
      const [files, cards] = [new Map(registry.map((p) => [p.card.id, p.file])), new Map(registry.map((p) => [p.card.id, p.card]))];
      const bound = new Set(input.claims.flatMap((x) => Object.values(x.goals)));
      // No member is a running card, and an open goal with only members is the lane of this item, as after a re-admission.
      const other = (id: string) => !claim.cards.includes(id);
      const unbound = input.goals.filter((x) => !bound.has(x.id) && (x.cards.length === 0 || x.cards.some(other)));
      const others = input.claims.filter((x) => x.item !== item);
      const running = [...others.flatMap((x) => m.runningMembers(x, input.status)), ...unbound.flatMap((x) => x.cards)].filter(other);
      const otherLanes = others.length + unbound.length; // as selectOrch counts them, without the lanes of this item
      // An unbound open goal that lists no card is a running lane of unknown scope (issue 1139).
      const empty = unbound.filter((x) => x.cards.length === 0).flatMap((x) => [`== running goal ${x.id} ==`, `Goal ${x.id} lists no card, so its scope is unknown.`]);
      // A running card with no card file is named with an unknown scope (issue 1013).
      const texts = (kind: string, ids: string[]) => ids.flatMap((id) => ((f) => (f !== undefined ? [`== ${kind} ${id} ==`, readFileSync(f, 'utf8')] : kind === 'running' ? [`== running ${id} ==`, `${id} has no card file in the card registry, so its scope is unknown.`] : []))(files.get(id)));
      const deps = claim.cards.flatMap((id) => (cards.get(id)?.depends_on ?? []).map((dep) => `${id} depends_on ${dep}: ${cards.get(dep)?.status ?? 'not in the card registry'}`)); // readiness was checked at claim admission (readyItems)
      const readiness = deps.length === 0 ? [] : ['Claim admission checked dependency readiness, so readiness is not part of this question; each depends_on card of a member follows with its current card registry status.', ...deps];
      const prompt = ['Can this work item start now beside the running lanes without a conflict of intent or design? Reply on the last line only.', ...readiness, ...texts('member', claim.cards), ...(otherLanes === 0 ? ['No other lane is running, so no running card follows.'] : [...texts('running', running), ...empty]), '{"verdict":"agree"|"disagree","reason":TEXT}'];
      const text = prompt.join('\n');
      // Counts only (issue 1145): the other lanes, the members and the UTF-8 bytes of the text the runner gets.
      if (o.metrics && command !== undefined) process.stderr.write(`${JSON.stringify({ otherLanes, memberCards: claim.cards.length, promptBytes: Buffer.byteLength(text) })}\n`);
      const r = command === undefined ? undefined : await run(command, args, { cwd: c.root, env: withoutSecrets(), input: text, timeoutMs: c.config.orch.agree.timeoutMs }); // outside every ledger section
      if (r?.timedOut) fail('agreement timed out'); // spec R34
      if (r && r.exitCode !== 0) fail(`agreement command exited ${r.exitCode}`);
      const reply = ((line) => { try { return OrchVerdict.pick({ verdict: true, reason: true }).safeParse(JSON.parse(line ?? '')); } catch { return undefined; } })(r ? r.stdout.split('\n').findLast((l) => /\S/.test(l)) : JSON.stringify({ verdict: o.verdict, reason: o.reason }));
      if (reply === undefined) fail('no verdict line');
      if (!reply.success) fail('malformed verdict');
      const v = m.recordVerdict(file, { item, generation: claim.generation, ...reply.data, session, at: nowIso() }, (ledger) => live(orchInput(c, m.liveClaims, ledger, 0), item, claim.generation));
      out({ json: true }, v.ok ? v.value : fail(v.failed));
      if (v.ok) process.exitCode = v.value.verdict === 'disagree' ? 2 : 0; // spec R31, R32, R35
    });
  orch.command('holds').description('print the holds of the orch ledger in ledger order; writes no file')
    .action(async () => ((c, m) => out({ json: true }, { holds: m.readOrchLedger(m.orchLedgerFile(c.paths.root)).holds }))(ctx(g()), await import('../state/orch-ledger.ts')));
  const ops = program.command('ops').alias('op').description('external operation ledger');
  ops
    .command('list')
    .option('--goal <id>')
    .action((o: { goal?: string }) => {
      const c = ctx(g());
      const ledger = new OperationLedger(c.paths.operations);
      const list = ledger.list(o.goal ? { goalId: o.goal } : {});
      out(c, list, () => list.map((x) => `${x.id} ${x.kind.padEnd(9)} ${x.status.padEnd(9)} ${x.target} ${x.candidateDigest?.slice(0, 12) ?? ''}`).join('\n') || '(none)');
    });
  ops
    .command('reconcile <opId>')
    .description('record the looked-up outcome of an operation with unknown result')
    .requiredOption('--status <s>', 'succeeded|failed|running|cancelled|UNKNOWN')
    .option('--detail <text>')
    .option('--provider-id <id>')
    .action((opId: string, o: { status: 'succeeded' | 'failed' | 'running' | 'cancelled' | 'UNKNOWN'; detail?: string; providerId?: string }) => {
      const c = ctx(g());
      const ledger = new OperationLedger(c.paths.operations);
      const rec = ledger.reconcile(opId, () => (o.status === 'UNKNOWN' ? { status: 'UNKNOWN', detail: o.detail ?? 'provider could not resolve' } : { status: o.status, providerOperationId: o.providerId, error: o.detail }));
      Journal.forGoal(c.paths.journal, rec.goalId).append({ type: 'OPERATION_RECONCILED', goalId: rec.goalId, cardId: rec.cardId, data: { operationId: rec.id, status: rec.status } });
      out(c, rec, () => `${rec.id} -> ${rec.status}`);
    });
  ops
    .command('intent')
    .description('record an operation intent before an external mutation')
    .requiredOption('--goal <id>')
    .requiredOption('--kind <k>')
    .requiredOption('--target <t>')
    .option('--candidate <digest>')
    .option('--timeout-ms <n>', 'timeout', '1800000')
    .action((o: { goal: string; kind: string; target: string; candidate?: string; timeoutMs: string }) => {
      const kind = OperationKind.safeParse(o.kind);
      if (!kind.success) throw new Error(`unsupported --kind ${JSON.stringify(o.kind)}: expected one of ${OperationKind.options.join(', ')}`);
      const timeoutMs = Number(o.timeoutMs);
      if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new Error(`--timeout-ms must be a positive integer, got ${JSON.stringify(o.timeoutMs)}`);
      const c = ctx(g());
      const ledger = new OperationLedger(c.paths.operations);
      const goalRec = c.controller.mustGoal(o.goal);
      const rec = ledger.recordIntent({ kind: kind.data, goalId: goalRec.id, target: o.target, candidateDigest: o.candidate, ownerGeneration: goalRec.generation, timeoutMs });
      Journal.forGoal(c.paths.journal, rec.goalId).append({ type: 'OPERATION_INTENT', goalId: rec.goalId, data: { operationId: rec.id, kind: rec.kind, target: rec.target } });
      out(c, rec, () => `intent ${rec.id} recorded`);
    });
}

function releaseCommands({ program, g }: Cli): void {
  // ------------------------------------------------------------------ release
  const release = program.command('release').description('opt-in delivery targets (package / staging / production)');
  const releaseCtx = (c: Ctx, attemptId: string, goalId?: string) => {
    const attempt = c.store.getRelease(attemptId);
    if (!attempt) fail(`unknown release attempt ${attemptId}`);
    // The attempt names its goal: another goal's authorizations and journal are never applied to it.
    if (goalId !== undefined && goalId !== attempt.goalId) fail(`release attempt ${attemptId} belongs to goal ${attempt.goalId}, not ${goalId}`);
    const goalRec = c.controller.mustGoal(attempt.goalId);
    return { attempt, goalRec, runner: new ReleaseRunner({ paths: c.paths, repo: c.repo, store: c.store }) };
  };
  release
    .command('start')
    .description('create a release attempt for a goal in DELIVER (or a standalone release goal)')
    .option('--goal <id>')
    .action((o: { goal?: string }) => {
      const c = ctx(g());
      const d = c.controller.next(latestActiveGoalId(c, o.goal));
      out(c, d, () => `[${d.kind}] ${d.narration}`);
    });
  release
    .command('next <attemptId>')
    .option('--goal <id>')
    .action((attemptId: string, o: { goal?: string }) => {
      const c = ctx(g());
      const { attempt, goalRec, runner } = releaseCtx(c, attemptId, o.goal);
      const r = runner.next(goalRec, attempt);
      // A terminal goal refuses every report; the run still applies the lease cleanup of `next` (the retry it names).
      if ((r.attempt.state === 'STOP' || r.attempt.state === 'DONE') && !goalRec.terminal) {
        c.controller.report({ goalId: goalRec.id, generation: goalRec.generation, result: 'release-result', attemptId, data: {} });
      }
      out(c, { attempt: { id: r.attempt.id, state: r.attempt.state, disposition: r.attempt.disposition, environment: r.attempt.environment, health: r.attempt.healthResult }, directive: r.directive }, () => `[${r.directive.kind}] ${attemptId} state=${r.attempt.state}\n${r.directive.narration}`);
    });
  release
    .command('report <attemptId>')
    .description('record the manual release step the attempt asks for: package-run-proof (PREPARE of a package attempt), stage-verify (STAGE), recover-verify (RECOVER)')
    .option('--goal <id>')
    .requiredOption('--step <name>')
    .requiredOption('--status <s>', 'succeeded|failed|UNKNOWN')
    .option('--evidence <text>')
    .action((attemptId: string, o: { goal?: string; step: string; status: 'succeeded' | 'failed' | 'UNKNOWN'; evidence?: string }) => {
      const c = ctx(g());
      const { attempt, goalRec, runner } = releaseCtx(c, attemptId, o.goal);
      const updated = runner.reportStep(goalRec, attempt, o.step, o.status, o.evidence);
      out(c, { steps: updated.steps, state: updated.state }, () => `${o.step}=${o.status}; state=${updated.state}`);
    });
  release
    .command('candidate <attemptId>')
    .requiredOption('--digest <d>')
    .requiredOption('--sha <s>')
    .option('--goal <id>')
    .option('--env <environment>')
    .option('--config-digest <d>')
    .option('--database <db>')
    .action((attemptId: string, o: { digest: string; sha: string; goal?: string; env?: string; configDigest?: string; database?: string }) => {
      const c = ctx(g());
      const { attempt, goalRec, runner } = releaseCtx(c, attemptId, o.goal);
      const updated = runner.setCandidate(goalRec, attempt, { candidateDigest: o.digest, sourceSha: o.sha, configDigest: o.configDigest, environment: o.env, database: o.database });
      out(c, { candidateDigest: updated.candidateDigest, sourceSha: updated.sourceSha, environment: updated.environment }, () => `candidate bound to ${attemptId}`);
    });
  release
    .command('packet <attemptId>')
    .description('print the approval packet for the production checkpoint')
    .action((attemptId: string) => {
      const c = ctx(g());
      const { attempt, goalRec, runner } = releaseCtx(c, attemptId);
      // Read only: printing the packet never advances the attempt, so it never issues a deployment.
      const directive = runner.checkpointPacket(goalRec, attempt);
      if (!directive) fail(`release attempt ${attemptId} is at ${attempt.state}: the approval packet exists at CHECKPOINT only; \`aidlc release next ${attemptId}\` advances the attempt`);
      out(c, directive, () => JSON.stringify(directive, null, 2));
    });
  release
    .command('ops')
    .description('show bound provider operations for a target')
    .option('--target <t>', 'package|staging|production|migration', 'staging')
    .action((o: { target: 'package' | 'staging' | 'production' | 'migration' }) => {
      const c = ctx(g());
      const load = loadDeliveryOps(c.root);
      const roles = resolveRoles(load, o.target);
      out(c, { status: load.status, roles: roles.roles.map((r) => ({ role: r.role, status: r.status })), ok: roles.ok, problem: roles.problem }, () => [`ops: ${load.status}`, ...roles.roles.map((r) => `  ${r.role.padEnd(17)} ${r.status}`)].join('\n'));
    });
}

function migrateCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ migrate
  const migrate = program.command('migrate').description('data impact and migration planning');
  migrate
    .command('assess')
    .requiredOption('--paths <list>', 'comma-separated changed paths')
    .option('--diff <file>', 'diff text to scan for ORM/SQL/backfill signals')
    .action((o: { paths: string; diff?: string }) => {
      const diff = o.diff === undefined ? undefined : fileArg(o.diff, '--diff');
      const c = ctx(g());
      const content = diff ? readFileSync(diff, 'utf8') : undefined;
      const r = detectDataImpact(o.paths.split(',').map((p) => ({ path: p.trim(), content })));
      out(c, r, () => `${r.impacted ? (r.strong ? 'DATA IMPACT (strong)' : 'data impact (hint only)') : 'no data impact'}\n${r.signals.map((s) => `  ${s.strength.padEnd(6)} ${s.kind.padEnd(16)} ${s.path ?? ''} ${s.detail}`).join('\n')}`);
    });
  migrate
    .command('plan')
    .requiredOption('--db <name>')
    .option('--expand <list>')
    .option('--deploy <desc>')
    .option('--backfill <list>')
    .option('--verify <list>')
    .option('--contract <list>')
    .option('--irreversible <list>')
    .option('--order <list>', 'proposed execution order to validate')
    .action((o: { db: string; expand?: string; deploy?: string; backfill?: string; verify?: string; contract?: string; irreversible?: string; order?: string }) => {
      const c = ctx(g());
      const split = (s?: string) => s?.split(';').map((x) => x.trim()).filter(Boolean);
      const steps = buildMigrationPlan({ database: o.db, expand: split(o.expand), compatibleDeploy: o.deploy, backfill: split(o.backfill), verify: split(o.verify), contract: split(o.contract), irreversible: split(o.irreversible) });
      const ordering = o.order ? checkMigrationOrdering(steps, o.order.split(',').map((s) => s.trim())) : undefined;
      const recovery = steps.map((s) => ({ id: s.id, ...assessRecovery(s, {}) }));
      out(c, { steps, ordering, recovery }, () => [...steps.map((s) => `${s.id.padEnd(12)} ${s.phase.padEnd(9)} ${s.reversible ? 'reversible  ' : 'IRREVERSIBLE'} deps=${s.dependsOn.join(',') || '-'} ${s.description}`), ordering ? `ordering: ${ordering.ok ? 'ok' : ordering.problems.join('; ')}` : ''].join('\n'));
    });
}

function evidenceCommands({ program, g, fileArg }: Cli): void {
  // ------------------------------------------------------------------ evals / audit / monitor / evidence
  program
    .command('evals')
    .description('continuous evals')
    .command('run')
    .option('--dir <dir>', 'case directory, resolved against the worktree root (default evals; the agent cases are in evals/agent)')
    .option('--threshold <n>', 'pass-rate gate', '0.9')
    .option('--provider <name>', 'mock|claude-code|claude-api')
    .option('--skip-model', 'run only the deterministic checks')
    .option('--variant <ref>', 'run each case on temporary checkouts of HEAD and of this ref, alternating, and give the verdict for HEAD against the ref on the pass rate (no threshold gate)')
    .option('--trials <n>', `run each case n times (1 to ${MAX_TRIALS}, default 1) and report the pass counts and the pass-rate median and range`)
    .option('--case <id>', 'with --trials, replay only the case with this id: not a suite result, no gate (not with --variant)')
    .action(async (o: { dir?: string; threshold: string; provider?: string; skipModel?: boolean; variant?: string; trials?: string; case?: string }) => {
      // Card T1-EVAL-VARIANT: the option checks come before any case is read or run.
      const trials = Number(o.trials ?? '1');
      if (o.trials !== undefined && (!/^[0-9]+$/.test(o.trials) || trials < 1 || trials > MAX_TRIALS)) fail(`evals run: --trials must be an integer from 1 to ${MAX_TRIALS}, not ${JSON.stringify(o.trials)}`);
      if (o.variant !== undefined && o.skipModel) fail('evals run: --variant cannot be used with --skip-model');
      if (o.case !== undefined && o.trials === undefined) fail('evals run: --case needs --trials: a replay of one case is not a suite run');
      // Card T0-EVAL-THRESHOLD-VALIDATION: a gated run takes a threshold from 0 to 1; Number('') is 0, which would pass any suite.
      const threshold = Number(o.threshold);
      if (o.variant === undefined && o.trials === undefined && (!/\S/.test(o.threshold) || !(threshold >= 0 && threshold <= 1))) fail(`evals run: --threshold must be a number from 0 to 1, not ${JSON.stringify(o.threshold)}`);
      const c = ctx(g());
      // The invoking worktree is evaluated: its cases, its working tree under --skip-model and its HEAD for a model run.
      const worktree = c.repo.worktreeRoot;
      const dir = path.resolve(worktree, o.dir ?? c.config.evalsDir);
      // No eval reads the loop state: a case directory or case file inside the configured state directory or the main
      // checkout's .aidlc (the default state directory, src/state/paths.ts) is refused before it is read.
      const stateDirs: Array<[string, string]> = [[c.paths.root, 'the state directory'], [path.join(c.root, '.aidlc'), "the repository's .aidlc"]];
      for (const [p, name] of stateDirs) if (resolvesInside(p, dir)) fail(`evals run: --dir ${JSON.stringify(dir)} is inside ${name} ${JSON.stringify(p)}`);
      const cases = loadEvals(dir, { protectedDirs: stateDirs.map(([p]) => p) });
      // Card T0-EVALS-EXIT: after the report, stdout and stderr are flushed and the process ends with the exit code, so a
      // timer a provider left running (the SDK wait between two claude-api attempts) does not hold it; a failed flush exits 1.
      const end = async (code: number): Promise<never> => {
        const flushed = (s: NodeJS.WriteStream) => new Promise<boolean>((resolve) => s.write('', (err) => resolve(!err)));
        const ok = (await Promise.all([flushed(process.stdout), flushed(process.stderr)])).every(Boolean);
        process.exit(ok ? code : 1);
      };
      if (o.variant !== undefined || o.trials !== undefined) {
        // No threshold gate: exit 0 for any verdict, 1 when a temporary checkout could not be created.
        let report: EvalTrialsReport;
        try {
          report = await runTrials(cases, providerFor(o.provider, c.config), { cwd: worktree, trials, variant: o.variant, skipModel: o.skipModel, dir, caseId: o.case });
        } catch (err) {
          return fail(`evals run: ${(err as Error).message}`);
        }
        out(c, report, () => formatTrials(report));
        return end(report.checkoutError !== undefined ? 1 : 0);
      }
      const suite = await runSuite(cases, providerFor(o.provider, c.config), { cwd: worktree, threshold, skipModel: o.skipModel });
      out(c, suite, () => [...suite.results.map((r) => `${r.passed ? 'PASS' : 'FAIL'} ${r.id} (${r.dimension}) ${r.checks.filter((x) => !x.ok).map((x) => `${x.check}: ${x.detail}`).join('; ')}${r.detail ? ` [${r.detail}]` : ''}`), `evals: ${suite.gate.toUpperCase()} ${suite.passed}/${suite.total} (threshold ${suite.threshold})`].join('\n'));
      return end(suite.gate === 'fail' ? 1 : 0);
    });
  const audit = program.command('audit').description('evidence manifest and independent verification');
  audit
    .command('verify')
    .option('--goal <id>')
    .option('--all')
    .option('--claim-full', 'evaluate the "fully audited" claim (requires a host capture boundary)')
    .option('--capture-boundary', 'assert that the host captured model/tool events for the declared inventory')
    .action(async (o: { goal?: string; all?: boolean; claimFull?: boolean; captureBoundary?: boolean }) => {
      const c = ctx(g());
      const ids = o.all ? c.store.listGoals().map((x) => x.id) : [latestActiveGoalId(c, o.goal)];
      // The merge facts are re-derived by real git and gh (card T1-AUDIT-FACTS) against origin/<base>, else the local branch.
      const git = new GitProbe();
      const probes = { git, gh: new GhProbe(), cwd: c.root, repository: c.config.repository, base: git.resolveBase(c.root, c.config.base)?.ref ?? c.config.base };
      const auditGoal = async (id: string, seen = '', held = false): Promise<ReturnType<typeof verifyAudit>> => {
        const ev = new EvidenceStore(c.paths.evidence, id);
        const mf = ev.read();
        const report = verifyAudit({ goalId: id, journal: Journal.forGoal(c.paths.journal, id), operations: new OperationLedger(c.paths.operations), evidence: ev, manifest: mf, hostCaptureBoundary: o.claimFull ? { present: Boolean(o.captureBoundary), detail: o.captureBoundary ? 'asserted by operator' : 'no host capture boundary asserted' } : undefined, finalCandidateDigest: mf?.finalCandidateDigest, probes, now: new Date().toISOString() });
        if (!report.journal.events) report.findings.push({ severity: 'block', code: 'JOURNAL_MISSING', detail: existsSync(c.store.goalFile(id)) ? `the journal of goal ${id} is missing or empty` : `no goal has the id ${id}` });
        // 'goal new' and 'audit seal' write a file and its event in one lock section, so a loss counts when two audits in a row report it, and no lock is held now or one was held for 2 s between them.
        const lost = report.findings.filter((f) => f.code === 'JOURNAL_MISSING' || f.code === 'MANIFEST_MISSING').map((f) => f.detail).join();
        const locked = () => [c.store.goalFile(id), ev.manifestFile()].some((f) => existsSync(`${f}.lock`));
        if (!lost || (lost === seen && (held || !locked()))) return report;
        const end = Date.now() + 2_000;
        while ((held = locked()) && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 10));
        return auditGoal(id, lost, held);
      };
      // One goal after another: no other audit runs during a wait, and a goal that cannot be read ends the command at its turn.
      const reports: Array<ReturnType<typeof verifyAudit>> = [];
      for (const id of ids) reports.push(await auditGoal(id));
      out(c, reports, () => reports.map((r) => [`${r.goalId}: level=${r.level} journal=${r.journal.events} events chain=${r.journal.ok ? 'ok' : 'BROKEN'}${r.manifest ? ` manifest=${r.manifest.sealed ? (r.manifest.sealOk ? 'sealed' : 'SEAL BROKEN') : 'unsealed'}` : ''} fully-audited=${r.fullyAuditedStatus}${r.prerequisite ? ` (${r.prerequisite})` : ''}`, ...r.findings.map((f) => `  ${f.severity === 'block' ? 'BLOCK' : 'warn '} ${f.code} ${f.detail}`)].join('\n')).join('\n'));
      if (reports.some((r) => r.findings.some((f) => f.severity === 'block'))) process.exitCode = 1;
      else if (o.claimFull && (reports.length === 0 || reports.some((r) => r.fullyAuditedStatus !== 'verified'))) process.exitCode = 2;
    });
  audit
    .command('seal')
    .option('--goal <id>')
    .option('--final-sha <sha>')
    .requiredOption('--final-digest <digest>')
    .action((o: { goal?: string; finalSha?: string; finalDigest: string }) => {
      if (o.finalDigest.trim() === '') throw new Error('--final-digest is blank; name the final candidate digest');
      const c = ctx(g());
      const id = latestActiveGoalId(c, o.goal);
      const goalRec = c.controller.mustGoal(id);
      const ev = new EvidenceStore(c.paths.evidence, id);
      const now = new Date().toISOString();
      const mf = ev.load(id, goalRec.generation, goalRec.revision, now);
      // The seal event is journaled inside the seal's lock section, counting the manifest it seals, and the seal binds to that event.
      const sealed = ev.seal({ ...mf, models: goalRec.roleProfiles.map((p) => ({ role: p.role, provider: p.provider, model: p.model })) }, (sealing) => {
        const bound = sealing.entries.filter((e) => CANDIDATE_BOUND_KINDS.includes(e.kind));
        const unbound = bound.filter((e) => !e.candidateDigest?.trim()).map((e) => e.id);
        const noDigest = unbound.length ? [`manifest of ${id} holds evidence of a candidate-bound kind with no candidate digest: ${unbound.join(', ')}; ${sealing.seal ? 'this sealed manifest cannot accept replacement evidence; its audit level remains at most traceable' : 'retain each again with --candidate <digest>, then seal'}`] : [];
        // The comparison of `verifyAudit`, on the verified events that the seal event follows; it takes no lock.
        const event = Journal.forGoal(c.paths.journal, id).seal(id, { goalId: id, generation: goalRec.generation, data: { entries: sealing.entries.length, finalSha: o.finalSha, finalCandidateDigest: o.finalDigest } }, (events) => {
          const stale = bound.filter((e) => {
            // An id that names a merged card in another letter case or with outer spaces is refused: the audit finds no merge for it.
            const card = (e.cardId ?? '').trim().toUpperCase();
            const merged = mergeDigests(events, card);
            return (merged.length > 0 && card !== e.cardId) || (!!e.candidateDigest?.trim() && !(merged.length ? merged : [o.finalDigest]).includes(e.candidateDigest));
          }).map((e) => e.id);
          const mismatch = stale.length ? [`manifest of ${id} holds evidence whose candidate digest is not exactly one that its card merged, or --final-digest when the journal holds no succeeded merge of its card: ${stale.join(', ')}; ${sealing.seal ? 'this sealed manifest cannot accept replacement evidence, and its seal stays as it is' : 'retain each again with the matching --candidate <digest> and the exact --card <id>, or with --kind earlier-candidate, then seal'}`] : [];
          if (noDigest.length || mismatch.length) throw new Error([...noDigest, ...mismatch].join('\n'));
          return true;
        });
        return { journalHead: event.hash, journalEvents: event.seq + 1, finalSha: o.finalSha, finalCandidateDigest: o.finalDigest, now, host: { node: process.version, platform: process.platform, aidlc: '0.2.0' } };
      });
      out(c, { seal: sealed.seal, entries: sealed.entries.length, journalHead: sealed.journalHead }, () => `sealed manifest for ${id} (${sealed.entries.length} entries)`);
    });
  program
    .command('evidence')
    .description('retain an artifact in the goal evidence tree')
    .command('retain')
    .option('--goal <id>')
    .requiredOption('--id <id>')
    .requiredOption('--kind <kind>')
    .option('--file <path>')
    .option('--content <text>')
    .option('--candidate <digest>')
    .option('--env <environment>')
    .option('--invocation <id>')
    .option('--note <text>')
    .option('--card <id>', 'the card this file is retained for; card close --evidence looks for it; without --goal it also names the goal')
    .action((o: { goal?: string; id: string; kind: string; file?: string; content?: string; candidate?: string; env?: string; invocation?: string; note?: string; card?: string }) => {
      // A blank --file goes on to fileArg, which refuses it by name.
      if (o.file?.trim() !== '' && (o.file === undefined) === (o.content === undefined)) fail(`evidence retain needs exactly one of --file <path> and --content <text>, and got ${o.file === undefined ? 'neither' : 'both'}; nothing was retained`);
      const sourcePath = o.file === undefined ? undefined : fileArg(o.file, '--file');
      const c = ctx(g());
      const id = o.card && !o.goal ? cardGoalId(c, o.card) : latestActiveGoalId(c, o.goal);
      const goalRec = c.controller.mustGoal(id);
      const ev = new EvidenceStore(c.paths.evidence, id);
      const journal = Journal.forGoal(c.paths.journal, id);
      // Refused before any write: the entry the audit reports as stale. A journal whose chain does not verify, or that cannot be read, gives no event (card T0-RETAIN-STALE-CANDIDATE).
      const verified = () => { try { return journal.verify().ok ? journal.readAll() : []; } catch { return []; } };
      const stale = staleCandidateRefusal({ id: o.id, kind: o.kind, candidateDigest: o.candidate, cardId: o.card }, verified);
      if (stale) throw new Error(stale);
      const mf = ev.retain(ev.load(id, goalRec.generation, goalRec.revision, new Date().toISOString()), { id: o.id, kind: o.kind, sourcePath, content: o.content, candidateDigest: o.candidate, environment: o.env, invocationId: o.invocation, note: o.note, cardId: o.card });
      journal.append({ type: 'EVIDENCE_RETAINED', goalId: id, generation: goalRec.generation, data: { id: o.id, kind: o.kind, candidateDigest: o.candidate, cardId: o.card } });
      out(c, { entries: mf.entries.length }, () => `retained ${o.id} (${mf.entries.length} entries)`);
    });
  program
    .command('worktree')
    .description('card worktrees')
    .command('reclaim')
    .description('remove the clean worktrees of merged, superseded and cancelled cards; every branch stays')
    .option('--dry-run', 'report the rows and copy and remove nothing')
    .action((o: { dryRun?: boolean }) => {
      const c = ctx(g());
      const rows = sweepWorktrees({ paths: c.paths, repo: c.repo, config: c.config, store: c.store }, { dryRun: o.dryRun });
      out(c, rows, () => rows.map((r) => `${r.action}: ${r.cardId}: ${r.reason}`).join('\n'));
      if (rows.some((r) => r.action === 'failed')) process.exitCode = 1;
    });
  program
    .command('monitor')
    .description('control-band monitoring (stage 6)')
    .command('check')
    .requiredOption('--bands <file>', 'bands.yaml')
    .requiredOption('--data <file>', 'JSON {baseline:number[], recent:[{at,value}]}')
    .option('--file-intent', 'write an incident intent when a breach reaches the diagnose/propose tier')
    .action((o: { bands: string; data: string; fileIntent?: boolean }) => {
      const bands = fileArg(o.bands, '--bands');
      const dataFile = fileArg(o.data, '--data');
      const c = ctx(g());
      const cfg = parseBandsYaml(readFileSync(bands, 'utf8'));
      const parsed = MonitorData.safeParse(JSON.parse(readFileSync(dataFile, 'utf8')));
      if (!parsed.success) return fail(`${o.data} is not in the form {"baseline":[<number>,...],"recent":[{"at":"<ISO 8601>","value":<number>},...]}: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.') || 'the file'}: ${i.message}`).join('; ')}`);
      const { baseline, recent } = parsed.data;
      const breaches = evaluateBands(cfg, baseline, recent);
      // The two cases in which evaluateBands applies no rule.
      const notEvaluated = baseline.length < cfg.min_samples ? `baseline holds ${baseline.length} of the ${cfg.min_samples} samples of min_samples` : recent.length === 0 ? 'recent holds no sample' : undefined;
      const filed: string[] = [];
      let refused: Error | undefined;
      if (o.fileIntent) {
        const ledger = new IncidentLedger(c.paths.incidents);
        // The ledger is read once, before any breach is filed, so one that does not parse stops the command whatever the breaches (card T0-INCIDENT-INTENT-LEDGER).
        try {
          ledger.read();
        } catch (err) {
          refused = err as Error;
        }
        for (const b of refused === undefined ? breaches : []) {
          if (b.action === 'log') continue;
          const now = new Date().toISOString();
          const decision = ledger.shouldFile(b, cfg.dedupe_window_ms, now);
          if (!decision.file) continue;
          const file = writeIncidentIntent(path.join(c.root, c.config.intentDir), intentFromBreach(b, { summary: `Deterministic band breach on ${b.metric}`, affected: 'see metric owner', proposedOutcome: 'restore the metric to baseline; add a regression eval when fixed', openQuestions: ['Is this a real regression or a data problem?'], evidence: [b.detail] }, now));
          ledger.attachIntent(decision.record.identity, file, now);
          Journal.host(c.paths.journal).append({ type: 'INTENT_FILED', data: { file, breach: b.rule, metric: b.metric } });
          filed.push(file);
        }
      }
      out(c, { breaches, filed, notEvaluated }, () => (notEvaluated !== undefined ? `not evaluated: ${notEvaluated}` : breaches.length ? breaches.map((b) => `${b.tier} ${b.rule} ${b.side} -> ${b.action}: ${b.detail}`).join('\n') + (filed.length ? `\nfiled: ${filed.join(', ')}` : '') : 'no breach'));
      if (refused !== undefined) {
        process.stderr.write(`${errorText(refused)}\n`);
        process.exitCode = 1;
      }
    });
  program
    .command('security')
    .description('security scan binding')
    .command('check')
    .action(() => {
      const c = ctx(g());
      out(c, { status: 'NOT CONFIGURED', detail: "aidlc binds no security scanner; run the project's own scanner or a CI security job; a missing scanner is never a pass" }, () => "security: NOT CONFIGURED (aidlc binds no scanner; run the project's own or a CI security job; never a pass)");
      process.exitCode = 2;
    });
}

function webCommands({ program, g }: Cli): Command {
  // ------------------------------------------------------------------ web (card T1-WEB-GUIDANCE-CMD)
  // The adapter is imported only when a web command runs, so no other command loads it; every failure is one `web:` line.
  const webGroup = program.command('web').description('the web platform tools: modern-web-guidance and chrome-devtools-mcp');
  const guidanceGroup = webGroup.command('guidance').description('search and retrieve modern web guidance');
  for (const [command, arg] of [['search', '<query>'], ['retrieve', '<ids>']] as const) {
    guidanceGroup
      .command(`${command} ${arg}`)
      .description(command === 'search' ? 'search the guides: a query of letters, digits, spaces and . , : _ + ( ) / -' : 'print guides by id: ids of a-z, 0-9 and - separated by commas')
      .option('--card <id>', 'skip the lookup when the forbid list of this card names the network')
      .action(async (value: string, o: { card?: string }) => {
        let web: typeof import('../delivery/web.ts');
        try {
          web = await import('../delivery/web.ts');
        } catch {
          process.stderr.write('web: internal: the web adapter cannot be loaded\n');
          process.exitCode = 1;
          return;
        }
        // Order of events (R11; R13 as amended on 2026-11-30): (1) `guidance` checks the value against its closed form, and a
        // refusal starts nothing; (2) for --card the CLI's repository lookup runs (`ctx`, one `git rev-parse`); (3) the card is
        // read from the registry every command reads (`findCard`); (4) a card that forbids the network gives the skip line
        // before `webDeps` is built or anything of the adapter runs; (5) an id no card has is `refused`.
        let c: Ctx | undefined;
        const context = () => (c ??= ctx(g()));
        const card = (id: string) => findCard(context(), id)?.card;
        const call = { command, value, ...(o.card === undefined ? {} : { card: o.card }), get cwd() { return context().repo.worktreeRoot; } };
        await web.webAction(() => web.guidance(call, { deps: () => web.webDeps(context().paths.root), card }));
      });
  }
  return webGroup;
}

function devtoolsCommands({ g }: Cli, webGroup: Command, toolArgs: string[] | undefined): void {
  // ------------------------------------------------------------------ web devtools (card T1-WEB-DEVTOOLS-CLI)
  // `main` takes every token after the tool name of `run` out of argv (`splitToolArgs`), so no option of any command reads it.
  const devtoolsGroup = webGroup.command('devtools').description('run Chrome DevTools sessions of chrome-devtools-mcp');
  const runDevtools = async (call: import('../delivery/web-devtools.ts').DevtoolsCall): Promise<void> => {
    let web: typeof import('../delivery/web.ts');
    let dt: typeof import('../delivery/web-devtools.ts');
    try {
      [web, dt] = await Promise.all([import('../delivery/web.ts'), import('../delivery/web-devtools.ts')]);
    } catch {
      process.stderr.write('web: internal: the web adapter cannot be loaded\n');
      process.exitCode = 1;
      return;
    }
    let c: Ctx | undefined;
    const context = () => (c ??= ctx(g()));
    await dt.devtoolsAction(() => dt.devtools(call, { deps: () => web.webDeps(context().paths.root), workspace: () => context().repo.worktreeRoot }));
  };
  devtoolsGroup
    .command('start')
    .description('start a session in the worktree root; the browser may open localhost, 127.0.0.1 and each --allow-url pattern')
    .option('--allow-url <pattern>', 'one more allowed URL pattern <scheme>://<host>[:<port>]/<path> (repeatable)', (v: string, all: string[]) => [...all, v], [] as string[])
    .action((o: { allowUrl: string[] }) => runDevtools({ command: 'start', allowUrl: o.allowUrl }));
  devtoolsGroup
    .command('run <session> <tool> [args...]')
    .description('run one tool of a session; every argument after the tool name reaches the tool as given')
    .action((session: string, tool: string, args: string[]) => runDevtools({ command: 'run', session, tool, args: toolArgs ?? args }));
  devtoolsGroup
    .command('status')
    .description('list every session record with the live state of its daemon pid')
    .action(() => runDevtools({ command: 'status' }));
  devtoolsGroup
    .command('stop <session>')
    .description('stop a session and remove its record once nothing of it is left')
    .action((session: string) => runDevtools({ command: 'stop', session }));
}

function hookCommands({ program, g }: Cli): void {
  // ------------------------------------------------------------------ hooks
  program
    .command('hook <name>')
    .description('Claude Code hook entry (reads the event JSON from stdin); `auto` runs every guard for the event in this one process')
    .action(async (name: string) => {
      let event: HookEvent | undefined;
      let cwd: string;
      try {
        event = readStdinJson(await readStdin());
        cwd = g().cwd ?? event.cwd ?? process.cwd();
      } catch (err) {
        // process.cwd() throws when the process directory is gone (card T0-HOOK-CWD-FAIL-CLOSED). On PreToolUse the call is
        // blocked with exit 2, since exit 1 lets the tool call run; every other event keeps the `aidlc: <message>` exit 1 of bin/aidlc.js.
        // With no event, readStdinJson threw: the text may stand for a tool call, so it is blocked too.
        if (event && event.hook_event_name !== 'PreToolUse') throw err;
        const message = (err instanceof Error ? err.message : String(err)).split(/\r\n|\r|\n/).join(' | ');
        process.stderr.write(`[aidlc hook] the hook could not decide; the tool call is blocked: ${message}\n`);
        process.exit(2);
      }
      // A per-guard entry renews the session's card leases as the dispatcher does (card T0-CARD-LEASE-HEARTBEAT-2); `auto` renews inside dispatchHook.
      if (name !== 'auto' && (event.hook_event_name === 'PreToolUse' || event.hook_event_name === 'UserPromptSubmit')) renewSessionCardLeases(event, cwd, process.env);
      const result = name === 'auto' ? dispatchHook(event, { cwd }) : runHook(name as HookName, event, { cwd });
      if (result.stdout) process.stdout.write(result.stdout + '\n');
      if (result.stderr) process.stderr.write(result.stderr + '\n');
      process.exit(result.exitCode);
    });
}

// Direct execution (`node src/cli/main.ts`) — bin/aidlc.js imports `main` instead.
const invokedDirectly = process.argv[1] && /[\\/]cli[\\/]main\.(ts|js)$/.test(process.argv[1]);
if (invokedDirectly) {
  main().catch((err: unknown) => {
    process.stderr.write(`aidlc: ${(err as Error).message}\n`);
    process.exit(1);
  });
}

export { Goal };
