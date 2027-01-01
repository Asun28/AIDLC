/**
 * Native GitHub ship path for repositories without the PowerShell scaffold.
 *
 * Mirrors the scaffold chain: commit -> require a fresh candidate-bound verdict written by the reviewer role at
 * `<worktree>/.review/<branch>.json` -> read-only PR reconciliation (a merged PR for the branch ends the ship here,
 * retained identity is reused later) -> base sync (fetch the base and test the merge; a conflict is left in the
 * worktree for the merge-conflicts skill and fails the ship with git's own diagnostic, published only once
 * `MERGE_HEAD` proves the merge is in progress; local mode first checks that the main checkout has the base checked
 * out) -> push -> PR -> CI check runs green (required names present, every reported check green; the gate lines
 * carry the check runs as JSON with encoded names) -> squash merge matching the head commit -> merge token. Every
 * failing step prints a sentinel `classifyShipOutput` classifies, and every exit-0 path prints `[SAGA-DONE]`, the merge
 * contract (card T0-EXIT-ZERO-NOT-MERGED); a scaffold success prints no sentinel and is reconciled as `merge-unconfirmed`.
 * Authentication failure never silently becomes local mode. Every direct call has a timeout, and a push, PR create or merge
 * that timed out or ended without an exit code ends the ship with `[SHIP-EFFECT-UNKNOWN]` (card T0-SHIP-TIMEOUT).
 * With `github.secretScan` set, a remote-mode ship runs that scan on `<base>..<head>` after the base sync and before the push, and pushes only on exit 0 (card T1-SHIP-SCAN).
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { runSync, type ExecReceipt, type SyncRunner } from '../probes/exec.ts';
import { GitProbe } from '../probes/git.ts';
import { GhProbe, GhProbeError, type CheckRun, type JobStep } from '../probes/gh.ts';
import { nulList } from '../core/parse-guard.ts';
import { gateChecksPayload, gateStepPayload, type CiObservation } from '../core/ci-policy.ts';
import { classifyShipOutput, encodeUntrusted, formatMergeToken, mergeTokenPath, readMergeTokenFile, readVerdictFile, thrownText, type PublishResult, type ShipPath, type ShipRequest, type ShipResult } from './ship.ts';
import { PrInfo, type ShipMode, type Verdict } from '../core/types.ts';
import { cardWorktreePath } from './worktree.ts';
import { scalar, splitFrontMatter } from '../artifacts/frontmatter.ts';
import { lineKinds } from '../artifacts/run-records.ts';
import { DEFAULT_CARDS_DIR, DEFAULT_CI_POLL_MS, DEFAULT_CI_TIMEOUT_MS } from '../config.ts';

/**
 * The failure sentinels this path prints, each through `fail` (card T0-SHIP-SENTINEL-UNION): a name outside the list fails
 * the typecheck, and tests/infra/github-ship-sentinels.test.ts checks that `classifyShipOutput` classifies each one.
 */
export const GITHUB_SHIP_FAILURES = [
  '[SHIP-SCOPE-CARD-ABSENT]', '[SHIP-GH-UNAVAILABLE]', '[SHIP-AUTH]', '[SHIP-COMMIT-FAIL]', '[R3-NO-VERDICT-JSON]', '[R3-SPEC-BLOCK]',
  '[R3-STALE-VERDICT-SHA]', '[SHIP-PR-BASE-UNKNOWN]', '[SHIP-EFFECT-UNKNOWN]', '[SHIP-LOCAL-MERGE-FAIL]', '[SHIP-PUSH-FAIL]',
  '[SHIP-PR-NUMBER-FAIL]', '[CI-GATE-TIMEOUT]', '[CI-GATE-RED]', '[SHIP-MERGE-FAIL]', '[SHIP-BASE-SYNC-FAIL]',
  '[SHIP-BASE-SYNC-CONFLICT]', '[SHIP-BASE-SYNC-COMMITTED]', '[SHIP-BASE-SYNC-MERGED]', '[SHIP-RESUME-REFUSED]', 'check-secrets:', '[SHIP-MERGE-QUEUED]',
] as const;
export type GitHubShipFailure = (typeof GITHUB_SHIP_FAILURES)[number];
/** A failure of the base sync, for `fail`. */
type SyncFailure = { sentinel: GitHubShipFailure; detail: string };

export interface GitHubShipOptions {
  mainRoot: string;
  worktreeRoot: string;
  /** owner/repo */
  repository: string;
  runner?: SyncRunner;
  /** Check-run names that must be present and conclude success before the merge; an absent name is pending, never satisfied, and skipped or neutral never satisfies a required name. Every other check that reports on the head must succeed as well. */
  requiredChecks?: string[];
  ciTimeoutMs?: number;
  ciPollMs?: number;
  /** Sleep function for polling (injectable for tests). */
  sleep?: (ms: number) => void;
  /** Whether a verdict is required before merge (default true). False tolerates a missing or stale verdict only; a block verdict for the head always fails the ship. */
  requireVerdict?: boolean;
  /** The directory of the card files in the worktree, `specs/tasks` when undefined (card T0-PR-SUMMARY-CARDS-DIR). */
  cardsDir?: string;
  /** The writer of the base-sync CHANGELOG.md merge (card T0-BASE-SYNC-CHANGELOG-EDGES); injectable for tests. */
  writeFile?: (file: string, text: string) => void;
  /** The local secret scan before the push (card T1-SHIP-SCAN); absent or an empty command runs none. */
  secretScan?: { command: string[]; timeoutMs: number; findingExitCode: number; failurePattern?: string | undefined };
}

/** What `scanCandidate` found: no scan configured, a clean scan with its range, a finding, or no answer. */
export type ScanResult = { status: 'none' } | { status: 'clean'; receipt: { base: string; head: string } } | { status: 'finding' | 'unavailable'; detail: string };

/** Git's non-empty output lines, each encoded as untrusted text, so every message keeps its own line on the ship output and none can carry a marker. */
function lines(text: string): string[] {
  return text.split(/\r?\n/).filter((l) => l.trim() !== '').map(encodeUntrusted);
}

/** A check run as an observation records it (card T0-SHIP-CI-OBSERVATION): its name, status and conclusion. */
const checkOf = ({ name, status, conclusion }: { name: string; status: string; conclusion: string | null }) => ({ name, status, conclusion });
/** The repository, run and job a GitHub Actions check run's details URL names (T0-CI-RED-LOGS). */
const ACTIONS_JOB = /^https:\/\/github\.com\/([^/\s]+\/[^/\s?#]+)\/actions\/runs\/(\d+)\/job\/(\d+)(?:[?#]\S*)?$/;
const CI_LOG_JOBS = 3;
const CI_LOG_LINES = 60;
const CI_LOG_WIDTH = 240;
/** Reads of GitHub's merge state after a refused merge, and the fixed wait between them (T0-SHIP-MERGE-REFUSED). */
const MERGE_STATE_READS = 5;
const MERGE_STATE_WAIT_MS = 3000;
/** Waits for a merge state GitHub reports MERGEABLE with BLOCKED after a refused merge, and the wait before each further read (T0-SHIP-MERGE-BLOCKED-WAIT). */
const MERGE_BLOCKED_WAITS = 12;
const MERGE_BLOCKED_WAIT_MS = 15_000;
/** The bounds of the ship's direct calls (card T0-SHIP-TIMEOUT): a git call's of `GitProbe`, the push the longest git bound, a gh call's of `GhProbe`. */
const GIT_MS = 60_000;
const PUSH_MS = 300_000;
const GH_MS = 120_000;
/** The wait before a failed fetch, PR listing, push or view after the merge is made again (card T0-SHIP-CALL-RETRY). */
const CALL_RETRY_WAIT_MS = 5000;

/** The start of the second an ISO time falls in, in milliseconds; undefined when it is not a time. */
function secondOf(iso: string | null | undefined): number | undefined {
  const ms = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(ms) ? undefined : Math.floor(ms / 1000) * 1000;
}

/**
 * The failed step of an Actions job log as ship output lines (T0-CI-RED-LOGS-2), bounded by the job record and never by
 * a group title of the log: the first step whose conclusion is `failure` gives the window from the start of its
 * `started_at` second to the end of its `completed_at` second (a line without a timestamp takes the time of the line
 * before it); the step starts at its own header, a `run` step's `##[group]Run ` line whose group holds the runner's
 * `shell: ` line, the (k+1)-th such header in its first second when that second holds one per step after step 1 that
 * started in it (k counting the earlier ones; for a step with a name of its own, card T0-CI-STEP-NAMED, when that
 * second holds exactly k+1 run headers), or at the window start for step 1 (`Set up job`, which prints none); it ends
 * before the first `##[error]Process completed with exit code N.` line after its start, or, without one, at the window
 * end when the record has an end time and no later step started in that second; when a later step started in the end
 * second, the exit line must come before every `##[group]Run ` line of that second after the start. The lines lose the byte order mark, the timestamps and the colour codes, every other
 * control character (tab, C1 and the Unicode line and paragraph separators included) becomes a space, and the last 60
 * non-empty ones are capped at 240 characters and then encoded, so no log line can carry a sentinel. Undefined when the
 * record names no failed step with a start time, or when the start is not placed that way: a start that whole-second
 * record times and one header per step cannot place is never guessed (T0-CI-RED-LOGS-2 R1, the stated limit).
 */
export function failedStepLines(log: string, steps: JobStep[]): string[] | undefined {
  const failed = steps.find((s) => s.conclusion === 'failure' && secondOf(s.started_at) !== undefined);
  if (!failed) return undefined;
  const start = secondOf(failed.started_at)!;
  const end = secondOf(failed.completed_at);
  if (end === undefined) return undefined; // no end time: the end is not placed, with or without an exit line
  let time = Number.NEGATIVE_INFINITY;
  const window = log
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((raw) => {
      const stamp = raw.match(/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z) ?/);
      if (stamp) time = Date.parse(stamp[1]!);
      return { time, text: raw.slice(stamp?.[0].length ?? 0).replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ') };
    })
    .filter((l) => l.time >= start && l.time < end + 1000);
  // A `run` step's header: `##[group]Run ...` whose group holds the runner's `shell: ` line.
  const runHeader = (i: number): boolean => {
    if (!window[i]!.text.startsWith('##[group]Run ')) return false;
    for (let j = i + 1; j < window.length && !/^##\[(?:end)?group\]/.test(window[j]!.text); j += 1) if (window[j]!.text.startsWith('shell: ')) return true;
    return false;
  };
  // The failed step's own header (T0-CI-RED-LOGS-BOUNDS): the one run header of its first second that reads its name, with
  // exactly one run header before it per earlier step that started in that second (a step's header is its first line, so
  // a named group the step's own output prints comes after that header and has one too many before it). Later steps are
  // not counted: post steps and `Complete job` start in that second without a header.
  // Every line of that second reading the step's name counts, a group without a `shell: ` line included: a second one
  // leaves the start unplaced. Before it, every `##[group]Run ` line counts, a `uses:` step's header (no `shell: ` line)
  // included, since every earlier step of the second prints one; the window opens with that second.
  const own = window.flatMap((l, i) => (l.time < start + 1000 && l.text.trimEnd() === `##[group]${(failed.name ?? '').trimEnd()}` ? [i] : []));
  const before = own[0] === undefined ? -1 : window.slice(0, own[0]).filter((l) => l.text.startsWith('##[group]Run ')).length;
  const earlier = steps.filter((s) => s.number > 1 && s.number < failed.number && secondOf(s.started_at) === start).length;
  const named = own.length === 1 && runHeader(own[0]!) && before === earlier ? own[0] : undefined;
  // A step with a name of its own (T0-CI-STEP-NAMED) prints `##[group]Run <command>`: when the name rule does not place
  // it, the start is the (k+1)-th run header of its first second, k = `earlier`, only when that second holds exactly k+1
  // run headers (a `uses:` step's one counts) and that header's group holds the `shell: ` line.
  const heads = window.flatMap((l, i) => (l.time < start + 1000 && l.text.startsWith('##[group]Run ') ? [i] : []));
  const counted = heads.length === earlier + 1 && runHeader(heads[earlier]!) ? heads[earlier] : undefined;
  const from = failed.number === 1 ? 0 : (named ?? counted);
  if (from === undefined) return undefined;
  const exit = window.findIndex((l, i) => i > from && /^##\[error\]Process completed with exit code \d+\.?\s*$/.test(l.text));
  const laterInEnd = steps.some((s) => s.number > failed.number && secondOf(s.started_at) === end);
  if (exit < 0 && laterInEnd) return undefined;
  // With a later step started in the end second, an exit line after a later step's first line of that second (a `Run`
  // header, or the `Post job cleanup.` that opens a post step) may be the later step's.
  if (laterInEnd && window.some((l, i) => i > from && i < exit && l.time >= end && (l.text.startsWith('##[group]Run ') || l.text.startsWith('Post job cleanup.')))) return undefined;
  const lines = window
    .slice(from, exit < 0 ? window.length : exit)
    .map((l) => l.text)
    .filter((l) => l.trim() !== '')
    .slice(-CI_LOG_LINES)
    .map((l) => encodeUntrusted(l.slice(0, CI_LOG_WIDTH)));
  return lines.length ? lines : undefined;
}

/** Git's non-empty output lines trimmed and joined on one line, not encoded: `fail` encodes every detail exactly once. */
function flat(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '')
    .join(' | ');
}

/**
 * The conflicted paths from `git merge-tree --write-tree` output on a conflict: after the tree oid, one
 * `<mode> <object> <stage>\t<path>` line per stage up to the first blank line. Unique, in order.
 */
function conflictedPaths(stdout: string): string[] {
  const out: string[] = [];
  for (const line of stdout.split(/\r?\n/).slice(1)) {
    if (line.trim() === '') break;
    const m = line.match(/^\d{6} [0-9a-f]{40,64} [123]\t(.+)$/);
    if (m && m[1] && !out.includes(m[1])) out.push(m[1]);
  }
  return out;
}

/** A conflict marker line of `git checkout --conflict=diff3` output: the seven characters alone or before a space and a label. */
function isMarker(line: string, marker: '<<<<<<<' | '|||||||' | '=======' | '>>>>>>>'): boolean {
  const l = line.replace(/\r$/, '');
  return l === marker || l.startsWith(`${marker} `);
}

/**
 * The resolution of a CHANGELOG.md written by `git checkout --conflict=diff3` (card T0-BASE-SYNC-CHANGELOG), or undefined:
 * every hunk must sit in the `## Unreleased` section, have an empty base part (both sides only added lines there) and add
 * only entries (lines starting `- `), `### ` headings and blank lines (card T0-BASE-SYNC-CHANGELOG-EDGES); each hunk is
 * replaced by the card's lines, then the base's, both byte for byte. Any other shape, a
 * marker out of order or outside a hunk, or a file with no hunk, resolves nothing and stays with the merge-conflicts skill.
 */
export function unionUnreleasedInsertions(text: string): string | undefined {
  const lines = text.split('\n');
  const out: string[] = [];
  const markers = ['<<<<<<<', '|||||||', '=======', '>>>>>>>'] as const;
  const anyMarker = (line: string) => markers.some((m) => isMarker(line, m));
  const heading = (line: string) => /^## /.test(line);
  const addable = (line: string) => line.trim() === '' || /^- /.test(line) || /^### /.test(line);
  let section: string | undefined;
  let hunks = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (!isMarker(line, '<<<<<<<')) {
      if (anyMarker(line)) return undefined;
      if (heading(line)) section = line.trimEnd();
      out.push(line);
      continue;
    }
    if (section !== '## Unreleased') return undefined;
    // The card's side, up to the base part.
    const ours: string[] = [];
    let j = i + 1;
    for (; j < lines.length && !isMarker(lines[j]!, '|||||||'); j += 1) {
      if (anyMarker(lines[j]!)) return undefined;
      ours.push(lines[j]!);
    }
    // The base part must be empty: the separator follows its marker at once.
    if (j + 1 >= lines.length || !isMarker(lines[j + 1]!, '=======')) return undefined;
    const theirs: string[] = [];
    for (j += 2; j < lines.length && !isMarker(lines[j]!, '>>>>>>>'); j += 1) {
      if (anyMarker(lines[j]!)) return undefined;
      theirs.push(lines[j]!);
    }
    if (j >= lines.length) return undefined;
    if (![...ours, ...theirs].every(addable)) return undefined;
    out.push(...ours, ...theirs);
    hunks += 1;
    i = j;
  }
  return hunks > 0 ? out.join('\n') : undefined;
}

/**
 * The `[CI-GATE-STEP]` line of a red Actions job (card T0-CI-RERUN-STRUCTURED): its check, its job and the failed step of its
 * record, or null when the record places none; names encoded like the gate's check names, one line whatever they hold.
 */
function gateStepLine(check: string, job: string, steps: JobStep[]): string {
  return `[CI-GATE-STEP] ${gateStepPayload(check, job, steps.find((s) => s.conclusion === 'failure'))}`;
}

/** The headings of a card's `## PR summary`, in order, and the largest summary in characters (card T0-PR-SUMMARY). */
const PR_SUMMARY_HEADINGS = ['What', 'Why / Intent', 'How / Behaviour', 'System impact', 'Security', 'Tests and review', 'Risk', 'Ownership', 'Docs'].map((h) => `### ${h}`);
const PR_SUMMARY_MAX = 6000;

/**
 * The text of a new pull request (card T0-PR-SUMMARY): the `## PR summary` section of the card file, which the author
 * writes for a person, then a rule and one line that names the card and the formal review. The section runs from the
 * first line outside a fence that reads `## PR summary` (trailing white space ignored) to the next level 1 or 2 heading outside one.
 * Any other text gets the fixed line and the first reason that applies; with no `@` in the text GitHub notifies no account.
 * Both lines name `<cardsDir>/<cardId>.md`, `cardsDir` as given and `specs/tasks` when undefined (card T0-PR-SUMMARY-CARDS-DIR).
 */
export function prBody(cardText: string | undefined, cardId: string, reviewed: Reviewed, cardsDir?: string): { body: string; reason?: string } {
  const card = `${cardsDir ?? DEFAULT_CARDS_DIR}/${cardId}.md`;
  const fixed = (reason: string) => ({ body: `Closed loop: worktree + TDD + independent review. DoD in ${card}.`, reason });
  if (cardText === undefined) return fixed('no card file');
  const text = cardText.replace(/\r\n/g, '\n').split('\n');
  const kinds = text.map(lineKinds());
  const start = text.findIndex((l, i) => kinds[i] === 'heading' && l.trimEnd() === '## PR summary');
  if (start < 0) return fixed('no PR summary section');
  const after = text.slice(start + 1);
  const end = after.findIndex((_, i) => kinds[start + 1 + i] === 'heading');
  const summary = (end < 0 ? after : after.slice(0, end)).join('\n').trim();
  return prSummaryBody(summary, card, reviewed);
}

/** How the formal review of the head ended: a pass, a block that a ruling lifted (`lifted`), or no pass. */
type Reviewed = boolean | 'lifted';
/** The last line of a pull request text that holds a summary. */
const reviewLine = (card: string, reviewed: Reviewed): string => `Card: ${card}. Formal review: ${reviewed === 'lifted' ? "block, lifted by the owner's ruling" : reviewed ? 'pass' : 'no pass recorded for this commit'}.`;

/** The text and reason of `prBody` for a whole summary, checked as given: no extraction, line-end change or trimming. A `### ` line in a fenced code block is no heading (card T0-PR-SUMMARY-FENCES). */
export function prSummaryBody(summary: string, card: string, reviewed: Reviewed): { body: string; reason?: string } {
  const fixed = (reason: string) => ({ body: `Closed loop: worktree + TDD + independent review. DoD in ${card}.`, reason });
  const lines = summary.split(/\r?\n/);
  const inner = lines.map(lineKinds());
  const heads = lines.flatMap((l, i) => (inner[i] !== 'fence' && l.startsWith('### ') ? [i] : []));
  if (heads.length !== PR_SUMMARY_HEADINGS.length || heads.some((at, n) => lines[at]!.trimEnd() !== PR_SUMMARY_HEADINGS[n])) return fixed('the headings are not the nine in order');
  if (heads.some((at, n) => lines.slice(at + 1, heads[n + 1]).every((l) => l.trim() === ''))) return fixed('no text under a heading');
  if (summary.length > PR_SUMMARY_MAX) return fixed(`over ${PR_SUMMARY_MAX} characters`);
  if (summary.includes('@')) return fixed('the character @');
  // No process starts with an argument that holds U+0000, so such a summary cannot be the `--body` of `gh pr create`.
  if (summary.includes('\0')) return fixed('a NUL character');
  return { body: `${summary}\n\n---\n${reviewLine(card, reviewed)}` };
}

/** A pull request text with each CRLF made LF and trailing white space removed: the form two texts are compared in. */
const normalBody = (body: string): string => body.replace(/\r\n/g, '\n').trimEnd();

/**
 * Whether the ship wrote a pull request text (card T0-PR-SUMMARY-REUSED): after `normalBody`, the text is the fixed line
 * or its last line is one of the three `Card:` lines `prBody` writes, for the card path of `cardsDir` (`specs/tasks` when
 * undefined) or of `specs/tasks`, the path of every text written before card T0-PR-SUMMARY-CARDS-DIR. Any other text is
 * one a person wrote, and the ship keeps it.
 */
export function shipWroteBody(body: string, cardId: string, cardsDir?: string): boolean {
  const text = normalBody(body);
  const last = text.slice(text.lastIndexOf('\n') + 1);
  return [cardsDir ?? DEFAULT_CARDS_DIR, 'specs/tasks'].some((dir) => {
    const card = `${dir}/${cardId}.md`;
    return text === prBody(undefined, cardId, false, dir).body || [true, false, 'lifted' as const].some((r) => last === reviewLine(card, r));
  });
}

/** The longest pull request title GitHub takes; the title of `prTitle` counts UTF-16 code units, so it never holds more characters. */
const PR_TITLE_MAX = 256;

/**
 * The title of a new pull request, which GitHub makes the squash subject (card T0-SHIP-PR-TITLE, issue 1054): `feat: [<cardId>]`,
 * a space and the card's `title:` value as `scalar` reads it, one pair of outer quotes removed and each run of white space and
 * control characters made one space. No card file or title, an empty title or one that holds `@` gives `feat: [<cardId>]`. A
 * title over PR_TITLE_MAX keeps its first 255 code units, less a high surrogate left last, and ends with an ellipsis, U+2026.
 */
function prTitle(cardText: string | undefined, cardId: string): string {
  const fixed = `feat: [${cardId}]`;
  const front = cardText === undefined ? undefined : splitFrontMatter(cardText)?.frontMatter;
  const raw = front === undefined ? undefined : scalar(front, 'title');
  const title = (raw?.match(/^(["'])(.*)\1$/)?.[2] ?? raw)?.replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, ' ').trim();
  if (!title || title.includes('@')) return fixed;
  const full = `${fixed} ${title}`;
  return full.length <= PR_TITLE_MAX ? full : `${full.slice(0, PR_TITLE_MAX - 1).replace(/[\uD800-\uDBFF]$/, '')}\u2026`;
}

/** A runner that throws `GhProbeError` on a timed-out receipt, whatever its exit code (card T0-SHIP-READ-TIMEOUTS), for every `GhProbe` call of the ship path. */
const refuseTimedOut = (runner: SyncRunner): SyncRunner => (command, args, options) => {
  const r = runner(command, args, options);
  if (r.timedOut) throw new GhProbeError(args, r);
  return r;
};

export class GitHubShipPath implements ShipPath {
  readonly name = 'github';
  readonly options: GitHubShipOptions;
  private readonly runner: SyncRunner;
  private readonly git: GitProbe;
  private readonly gh: GhProbe;
  /** The check-run and merge-state reads: a read that timed out is a failed read (card T0-SHIP-READ-TIMEOUTS). */
  private readonly checked: GhProbe;

  constructor(opts: GitHubShipOptions) {
    this.options = opts;
    this.runner = opts.runner ?? runSync;
    this.git = new GitProbe(this.runner);
    this.gh = new GhProbe(this.runner);
    this.checked = new GhProbe(refuseTimedOut(this.runner));
  }

  worktreePath(cardId: string): string {
    return cardWorktreePath(this.options.worktreeRoot, cardId);
  }

  private receipt(lines: string[], exitCode: number, started: Date): ExecReceipt {
    const finished = new Date();
    return { command: 'github-ship', args: [], cwd: this.options.mainRoot, exitCode, signal: null, timedOut: false, stdout: lines.join('\n'), stderr: '', startedAt: started.toISOString(), finishedAt: finished.toISOString(), durationMs: finished.getTime() - started.getTime(), outputSha256: '' };
  }

  ship(req: ShipRequest): ShipResult {
    return this.run(req);
  }

  /** The secret scan of `origin/<base>..<head>` in the card worktree: exit 0, not timed out and with no line that `failurePattern` matches, is clean, the finding exit code a finding, every other end unavailable. No detail carries the scanner's output but the rest of a `[spawn error] ` line. */
  scanCandidate(cardId: string, base: string, head: string): ScanResult {
    const scan = this.options.secretScan;
    if (!scan || scan.command.length === 0) return { status: 'none' };
    const [wt, ref] = [this.worktreePath(cardId), `refs/remotes/origin/${base}`];
    const unavailable = (why: string): ScanResult => ({ status: 'unavailable', detail: `secret scan unavailable: ${why}` });
    try {
      const resolved = this.runner('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { cwd: wt, timeoutMs: GIT_MS, killTree: true });
      const from = resolved.stdout.trim();
      if (resolved.exitCode !== 0 || from === '') return unavailable(`${ref} does not resolve to a commit`);
      const [command, ...args] = scan.command.map((a) => a.replaceAll('{base}', from).replaceAll('{head}', head));
      const r = this.runner(command!, args, { cwd: wt, timeoutMs: scan.timeoutMs, killTree: true });
      const range = `${from}..${head}`;
      if (!r.timedOut && r.exitCode === 0) {
        const failed = scan.failurePattern === undefined ? undefined : new RegExp(scan.failurePattern);
        if (failed && [r.stdout, r.stderr].some((text) => text.split(/\r?\n/).some((l) => failed.test(stripVTControlCharacters(l))))) return unavailable(`exit 0 on ${range}, but a line of its output matches github.secretScan.failurePattern`);
        return { status: 'clean', receipt: { base: from, head } };
      }
      const spawn = r.stderr.split(/\r?\n/).find((l) => l.startsWith('[spawn error] '));
      const tail = spawn === undefined ? '' : `; ${spawn.slice('[spawn error] '.length)}`;
      if (r.timedOut) return unavailable(`timed out after ${scan.timeoutMs} ms on ${range}${tail}`);
      if (r.exitCode === null) return unavailable(`no exit code on ${range}${tail}`);
      if (r.exitCode === scan.findingExitCode) return { status: 'finding', detail: `secret scan exit ${r.exitCode}, the finding exit code, on ${range}${tail}` };
      return unavailable(`exit ${r.exitCode} on ${range}, neither 0 nor the finding exit code ${scan.findingExitCode}${tail}`);
    } catch (err) {
      return unavailable(thrownText(err));
    }
  }

  /**
   * Push the committed candidate and open a draft pull request, or reuse the open one (card T1-SHIP-PUBLISH): remote mode, the
   * worktree and a scan command first, then a login, HEAD at the candidate, a branch PR that is open or none, and a clean scan
   * of the candidate. It pushes the scanned commit by its sha; it commits, syncs, reads a verdict or merges nothing, and never throws.
   */
  publish(req: ShipRequest): PublishResult {
    const wt = this.worktreePath(req.cardId);
    if (req.mode !== 'remote') return { ok: false, detail: `mode ${req.mode}; publish needs mode remote` };
    if (!existsSync(wt)) return { ok: false, detail: `worktree ${wt} missing` };
    if (!this.options.secretScan || this.options.secretScan.command.length === 0) return { ok: false, detail: 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass' };
    let scan: { base: string; head: string } | undefined;
    let step = 'gh api user';
    const end = (ok: boolean, detail: string, prNumber?: number): PublishResult => ({ ok, ...(prNumber === undefined ? {} : { prNumber }), detail, ...(scan ? { scan } : {}) });
    const failed = (label: string, r: ExecReceipt, bound: number): string | undefined =>
      r.timedOut ? `${label} timed out after ${bound} ms` : r.exitCode === null ? `${label} ended without an exit code` : r.exitCode !== 0 ? `${label} exit ${r.exitCode}: ${r.stderr.trim()}` : undefined;
    try {
      if (!this.gh.login(wt)) return end(false, 'gh auth login required; nothing pushed');
      const sha = req.candidateSha;
      step = 'git rev-parse --verify HEAD';
      const head = this.git.head(wt);
      if (head !== sha) return end(false, `HEAD ${head} is not the candidate ${sha ?? '(no candidateSha)'}; nothing pushed`);
      const base = req.base.replace(/^origin\//, '');
      step = 'gh pr list';
      const resolved = this.gh.resolvePr(this.options.repository, req.cardId, base, undefined, wt);
      if (resolved.problem) return end(false, `${resolved.problem}; nothing pushed`);
      const pr = resolved.pr === undefined ? undefined : PrInfo.safeParse(resolved.pr);
      if (pr && (!pr.success || pr.data.state !== 'OPEN')) return end(false, `${pr.success ? `PR #${pr.data.number} is ${pr.data.state}` : 'a PR listing entry does not parse as a PR record'}; nothing pushed`);
      step = 'secret scan';
      const scanned = this.scanCandidate(req.cardId, base, sha);
      if (scanned.status !== 'clean') return end(false, `${scanned.status === 'none' ? 'no secret scan ran' : scanned.detail}; nothing pushed`);
      if (scanned.receipt.head !== sha) return end(false, `secret scan receipt names ${scanned.receipt.head}, not ${sha}; nothing pushed`);
      scan = scanned.receipt;
      step = 'git push';
      const refspec = `${sha}^{commit}:refs/heads/${req.cardId}`; // the form of the push of `ship`
      const push = this.runner('git', ['push', 'origin', refspec], { cwd: wt, timeoutMs: PUSH_MS, killTree: true });
      const pushFailed = failed(`git push origin ${refspec}`, push, PUSH_MS);
      if (pushFailed) return end(false, pushFailed);
      if (pr?.success) return end(true, `pushed ${sha}; PR #${pr.data.number} is open`, pr.data.number);
      let cardText: string | undefined;
      try {
        cardText = readFileSync(path.join(wt, this.options.cardsDir ?? DEFAULT_CARDS_DIR, `${req.cardId}.md`), 'utf8');
      } catch {
        cardText = undefined;
      }
      step = 'gh pr create';
      const args = ['pr', 'create', '--draft', '--repo', this.options.repository, '--base', base, '--head', req.cardId, '--title', prTitle(cardText, req.cardId), '--body', this.finalBody(req, wt, head, cardText, false, 'draft').body];
      const create = this.runner('gh', args, { cwd: wt, timeoutMs: GH_MS, killTree: true });
      const prNumber = Number(create.stdout.match(/\/pull\/(\d+)/)?.[1]);
      const createFailed = failed('gh pr create --draft', create, GH_MS) ?? (prNumber ? undefined : `gh pr create --draft printed no pull request number: ${create.stdout.trim()}`);
      if (createFailed) return end(false, createFailed);
      return end(true, `pushed ${sha}; draft PR #${prNumber} created`, prNumber);
    } catch (err) {
      return end(false, `${step} threw: ${thrownText(err)}`);
    }
  }

  /** The calls of `ship` on the retained PR `prNumber`, with no commit, base sync, push, PR listing, creation or text (card T0-SHIP-CI-RESUME). */
  resumeCi(req: ShipRequest, prNumber: number): ShipResult {
    return this.run(req, prNumber);
  }

  private run(req: ShipRequest, resumePr?: number): ShipResult {
    const started = new Date();
    const log: string[] = [];
    const wt = this.worktreePath(req.cardId);
    const resume = `aidlc card next ${req.cardId}`;
    // Every failure detail (verdict reasons, git and gh output, paths, the base name) is flattened to one line and
    // encoded exactly once here, so no detail can form a sentinel, a resume marker or a merge diagnostic; the CI gate
    // lines are the one verbatim detail (their JSON already carries encoded names and is decoded by the runner). The
    // resume command and the PR identity come from this path's own state, never from the output text.
    const fail = (sentinel: GitHubShipFailure, detail: string, prNumber?: number, opts: { verbatim?: boolean; lines?: string[]; after?: string[]; observation?: CiObservation } = {}): ShipResult => {
      const gate = [`${sentinel} ${opts.verbatim ? detail : encodeUntrusted(flat(detail))}`, ...(opts.lines ?? [])];
      log.push(...gate, '[SAGA-FAIL]', `[SAGA-RESUME] ${resume}`, ...(opts.after ?? []));
      const ci = sentinel === '[CI-GATE-RED]' || sentinel === '[CI-GATE-TIMEOUT]';
      return { ...classifyShipOutput(this.receipt(log, 1, started)), resumeCommand: resume, prNumber, ...(ci ? { ciEvidence: [...gate, ...(opts.after ?? [])].join('\n'), ciObservation: opts.observation ?? { gate: sentinel === '[CI-GATE-RED]' ? 'red' : 'timeout', checks: [], jobs: [] } } : {}) };
    };
    // Each direct call runs under its bound and a tree kill, capped by a request `timeoutMs` that is a whole number from 1 to
    // 2147483647; the request value is never a deadline of the whole ship, which would cut the CI wait (card T0-SHIP-TIMEOUT).
    const requested = req.timeoutMs;
    // Every bound is below 2147483647, so a larger request leaves the bound as the cap does.
    const limit = (bound: number): number => (requested !== undefined && Number.isSafeInteger(requested) && requested >= 1 ? Math.min(bound, requested) : bound);
    const unfinished = (label: string, r: ExecReceipt, bound: number): string | undefined => (r.timedOut ? `${label} timed out after ${limit(bound)} ms` : r.exitCode === null ? `${label} ended without an exit code` : undefined);
    // A push, PR create or merge that timed out or ended without an exit code may have taken effect: the ship ends there with
    // this detail. It writes nothing to the log; the caller's `fail` does.
    const effectUnknown = (label: string, r: ExecReceipt, bound: number, pr?: number): string | undefined => {
      const why = unfinished(label, r, bound);
      return why === undefined ? undefined : `${why}; it may have taken effect${pr ? ` (PR #${pr})` : ''}`;
    };
    const sleep = this.options.sleep ?? ((ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms));
    // A call through this runner that exits other than 0 and 127, not timed out, is made again with the same arguments after
    // the wait, up to `calls` calls in all; the last answer is returned (card T0-SHIP-CALL-RETRY).
    const retrying = (calls: number): SyncRunner => (command, args, options) => {
      for (let call = 1; ; call += 1) {
        const r = this.runner(command, args, options);
        if (call >= calls || r.timedOut || r.exitCode === null || r.exitCode === 0 || r.exitCode === 127) return r;
        sleep(CALL_RETRY_WAIT_MS);
      }
    };
    // The PR listing, the retained-PR view and the view after the merge: a read that timed out is refused before its JSON is read.
    const views = new GhProbe(refuseTimedOut(retrying(3)));
    // Whether GitHub's merge queue holds PR `n`; undefined when the read fails (card T0-SHIP-MERGE-QUEUE).
    const inQueue = (n: number): boolean | undefined => { try { return views.prInMergeQueue(this.options.repository, n, wt); } catch { return undefined; } };
    const commitFailure = (label: string, r: ExecReceipt): string => unfinished(label, r, GIT_MS) ?? `${label} exit ${r.exitCode}: ${r.stderr}`;
    if (!existsSync(wt)) return fail('[SHIP-SCOPE-CARD-ABSENT]', `worktree ${wt} missing`);
    // auth guard
    // Exit code 4 of the lookup, timed out or not, or exit 1, not timed out, with a `gh: ... (HTTP 401)` stderr line, is not
    // logged in; any other answer without a login is gh unavailable (cards T0-SHIP-AUTH-EXIT-CODE, T0-SHIP-AUTH-HTTP-401).
    const { login, unavailable } = this.gh.account(wt);
    if (unavailable !== undefined) return fail('[SHIP-GH-UNAVAILABLE]', unavailable);
    if (!login) return fail('[SHIP-AUTH]', 'gh auth login required (无法确认 GitHub 账号)');
    log.push(`账号校验通过：个人账号 ${login} ✓`);
    // commit: a staged-diff read that did not exit 0 or 1 is no answer, and nothing is committed on it
    const add = this.runner('git', ['add', '-A'], { cwd: wt, timeoutMs: limit(GIT_MS), killTree: true });
    if (add.exitCode !== 0 || add.timedOut) return fail('[SHIP-COMMIT-FAIL]', commitFailure('git add -A', add));
    const staged = this.runner('git', ['diff', '--cached', '--quiet'], { cwd: wt, timeoutMs: limit(GIT_MS), killTree: true });
    if (staged.timedOut || (staged.exitCode !== 0 && staged.exitCode !== 1)) return fail('[SHIP-COMMIT-FAIL]', commitFailure('git diff --cached --quiet', staged));
    if (staged.exitCode !== 0) {
      if (resumePr !== undefined) return fail('[SHIP-RESUME-REFUSED]', 'staged changes in the worktree; a CI resume commits nothing');
      const commit = this.runner('git', ['commit', '-m', `feat(${req.cardId}): implement to DoD green\n\nSee specs/tasks/${req.cardId}.md`], { cwd: wt, timeoutMs: limit(GIT_MS), killTree: true });
      if (commit.exitCode !== 0 || commit.timedOut) return fail('[SHIP-COMMIT-FAIL]', commitFailure('git commit', commit));
      log.push('[SHIP-TIME] commit');
    }
    const head = this.git.head(wt);
    const why = resumePr === undefined ? undefined : req.mode !== 'remote' ? `mode ${req.mode}; a CI resume needs mode remote` : !req.candidateSha ? `no candidate; HEAD is ${head}` : req.candidateSha !== head ? `candidate ${req.candidateSha} is not HEAD ${head}` : undefined;
    if (why) return fail('[SHIP-RESUME-REFUSED]', why);
    // verdict (fresh, candidate-bound) before any remote effect
    const v = this.readVerdict(req.cardId);
    if (this.options.requireVerdict !== false) {
      if (!v.verdict) return fail('[R3-NO-VERDICT-JSON]', `no verdict at ${v.file}`);
      // A review that timed out, printed nothing, printed a malformed document or failed in a tool decided nothing, whatever
      // its verdict and sha fields say, so its status is read first: a block or a stale sha of such a file is no verdict
      // either. `readVerdict` keeps a `run_status` member outside the five values as `malformed`, so a value this
      // gate does not know is not success.
      if (v.verdict.run_status && v.verdict.run_status !== 'success') return fail('[R3-NO-VERDICT-JSON]', `verdict at ${v.file} has run_status ${v.verdict.run_status}: the review did not complete`);
    }
    // A block verdict is never waived: requireVerdict false only tolerates a missing or stale verdict, not a blocking one.
    if (v.verdict?.verdict === 'block' && (!v.verdict.sha || v.verdict.sha === head)) return fail('[R3-SPEC-BLOCK]', v.verdict.reasons.join('; '));
    if (this.options.requireVerdict !== false && v.verdict?.sha !== head) return fail('[R3-STALE-VERDICT-SHA]', `verdict sha ${v.verdict?.sha || '(none)'} != HEAD ${head}`);
    // A candidate the request names is a condition of the ship, whatever the verdict rule; a CI resume has checked it above.
    if (req.candidateSha !== undefined && req.candidateSha !== head) return fail('[R3-STALE-VERDICT-SHA]', `requested candidate ${req.candidateSha || '(empty)'} != HEAD ${head}`);
    // The base name, normalised exactly once: the branch the PR targets and the ref the sync fetches and tests.
    const base = req.base.replace(/^origin\//, '');
    // GitHub can merge a PR between an OPEN view and a queue read that is not true, so that read gets one fresh view. It
    // counts only as PR n at the head; a failed one, not retried, counts as none (card T0-QUEUE-MERGE-RECHECK).
    const fresh = (n: number): PrInfo | undefined => { try { const v = this.checked.prView(this.options.repository, n, wt); return v.number === n && v.headRefOid === head ? v : undefined; } catch { return undefined; } };
    // Read-only PR reconciliation before the sync: a branch whose PR is already merged ends here (the runner verifies
    // the merge against the PR head), so a retried candidate never starts a merge against a base that moved since.
    let prNumber: number | undefined;
    // The reconciliation or the retained view found an open draft: it is marked ready after the CI gate (cards T1-SHIP-DRAFT-READY, T1-SHIP-RESUME-DRAFT-READY).
    let draft = false;
    if (resumePr !== undefined) {
      // The retained PR is read in place of the listing, with the repeats of the listing (card T0-SHIP-CI-RESUME).
      const refused = (why: string): ShipResult => fail('[SHIP-RESUME-REFUSED]', `PR #${resumePr} ${why}`, resumePr);
      let viewed: ReturnType<typeof PrInfo.safeParse>;
      try {
        const read = views.prViewDraft(this.options.repository, resumePr, wt);
        viewed = PrInfo.safeParse(read.pr);
        draft = read.draft === true;
      } catch (err) {
        return refused(`unreadable: ${thrownText(err)}`);
      }
      if (!viewed.success) return refused(`view does not parse: ${viewed.error.issues.map((i) => `${i.path.join('.') || 'view'} ${i.message}`).join('; ')}`);
      const pr = viewed.data;
      if (pr.number !== resumePr) return refused(`view names PR #${pr.number}`);
      // A MERGED view counts only into the normalised base; another base or none is refused below (card T0-RETAINED-PR-BASE).
      if (pr.state === 'MERGED' && pr.baseRefName === base) {
        log.push(`PR #${resumePr} already MERGED`, '[SAGA-DONE]');
        return { ...classifyShipOutput(this.receipt(log, 0, started)), resumeCommand: undefined, prNumber: resumePr };
      }
      if (pr.state !== 'OPEN' || pr.headRefOid !== head || pr.baseRefName !== base) return refused(`is ${pr.state} at ${pr.headRefOid ?? 'no head'} into ${pr.baseRefName ?? 'no base'}, not ${head} into ${base}`);
      // A queued PR is observed only; one that left the queue unmerged is not merged again (card T0-SHIP-MERGE-QUEUE).
      const queued = req.queued ? inQueue(resumePr) : false;
      if (queued !== false) return fail('[SHIP-MERGE-QUEUED]', `PR #${resumePr} ${queued ? 'is in' : 'may be in (unreadable)'} the merge queue of ${base}`, resumePr);
      const since = req.queued ? fresh(resumePr) : undefined;
      if (since?.state === 'MERGED' && since.baseRefName === base) {
        log.push(`PR #${resumePr} MERGED after the queue read`, '[SAGA-DONE]');
        return { ...classifyShipOutput(this.receipt(log, 0, started)), resumeCommand: undefined, prNumber: resumePr };
      }
      if (req.queued) return fail('[SHIP-MERGE-FAIL]', `PR #${resumePr} left the merge queue of ${base} without a merge`, resumePr);
      prNumber = resumePr;
    } else if (req.mode === 'remote') {
      let resolved: ReturnType<GhProbe['resolvePr']>;
      try {
        resolved = views.resolvePr(this.options.repository, req.cardId, base, undefined, wt);
      } catch (err) {
        // A transport failure or a malformed listing is a reconciliation problem the runner records like any other
        // ship failure; an exception here would skip the operation result and the review slot.
        return fail('[SHIP-PR-BASE-UNKNOWN]', (err as Error).message);
      }
      if (resolved.problem && !resolved.pr) return fail('[SHIP-PR-BASE-UNKNOWN]', resolved.problem);
      if (resolved.pr) {
        // A syntactically valid listing can still carry an entry without a number or a state: it is trusted only once
        // it parses as a PR record, otherwise nothing is reused, synced or pushed on its account.
        const parsed = PrInfo.safeParse(resolved.pr);
        if (!parsed.success) return fail('[SHIP-PR-BASE-UNKNOWN]', `malformed PR listing entry: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'entry'} ${i.message}`).join('; ')}`);
        // A problem that comes with a PR (one closed without a merge) stops here too, with its number: a sync, a push
        // and a CI wait on a PR that cannot merge would end in a CI or merge failure that names the wrong cause.
        if (resolved.problem) return fail('[SHIP-PR-BASE-UNKNOWN]', resolved.problem, parsed.data.number);
      }
      prNumber = resolved.pr?.number;
      draft = resolved.draft === true;
      if (prNumber && resolved.pr?.state === 'MERGED') {
        log.push(`PR #${prNumber} already MERGED`, '[SAGA-DONE]');
        return { ...classifyShipOutput(this.receipt(log, 0, started)), resumeCommand: undefined, prNumber };
      }
    }
    // Base sync before any remote effect or local merge: the reviewed head must merge cleanly into the base it targets.
    const sync = resumePr === undefined ? this.baseSync(req.mode, base, wt, head, log, retrying(3)) : undefined;
    if (sync) return fail(sync.sentinel, sync.detail, prNumber);
    if (req.mode === 'local') {
      const localMerge = ['merge', '--no-ff', '--no-edit', '-m', `Merge branch '${req.cardId}'`, head];
      const merge = this.runner('git', localMerge, { cwd: this.options.mainRoot, timeoutMs: limit(GIT_MS), killTree: true });
      const unknownMerge = effectUnknown(`git ${localMerge.join(' ')}`, merge, GIT_MS);
      if (unknownMerge) return fail('[SHIP-EFFECT-UNKNOWN]', unknownMerge);
      if (merge.exitCode !== 0) return fail('[SHIP-LOCAL-MERGE-FAIL]', merge.stderr);
      this.writeToken(req.cardId, formatMergeToken({ tip: head, merged: this.git.head(this.options.mainRoot), utc: new Date().toISOString() }));
      log.push('[SAGA-DONE] local merge');
      return { ...classifyShipOutput(this.receipt(log, 0, started)), resumeCommand: undefined, prNumber: undefined };
    }
    // push + PR
    if (resumePr === undefined) {
      // The secret scan after the base sync and before the push (card T1-SHIP-SCAN): only a clean scan or none lets it go on.
      const scan = this.scanCandidate(req.cardId, base, head);
      if (scan.status === 'finding' || scan.status === 'unavailable') return fail(scan.status === 'finding' ? 'check-secrets:' : '[SHIP-PUSH-FAIL]', `${scan.detail}; nothing pushed`, prNumber);
      if (scan.status === 'clean') log.push(encodeUntrusted(`secret scan clean: ${scan.receipt.base}..${scan.receipt.head}`));
      // A push source that is a plain sha names a tag of that name first; `^{commit}` names only the commit.
      const refspec = `${head}^{commit}:refs/heads/${req.cardId}`;
      const push = retrying(2)('git', ['push', 'origin', refspec], { cwd: wt, timeoutMs: limit(PUSH_MS), killTree: true });
      const unknownPush = effectUnknown(`git push origin ${refspec}`, push, PUSH_MS, prNumber);
      if (unknownPush) return fail('[SHIP-EFFECT-UNKNOWN]', unknownPush, prNumber);
      if (push.exitCode !== 0) return fail('[SHIP-PUSH-FAIL]', push.stderr, prNumber);
    }
    // The text of the pull request (card T0-PR-SUMMARY): a card file that cannot be read is no text, and the review counts
    // as passed only for a pass verdict whose `sha` is this head and whose review completed.
    let cardText: string | undefined;
    try {
      cardText = readFileSync(path.join(wt, this.options.cardsDir ?? DEFAULT_CARDS_DIR, `${req.cardId}.md`), 'utf8');
    } catch {
      cardText = undefined;
    }
    const passed = v.verdict?.verdict === 'pass' && v.verdict.sha === head && (v.verdict.run_status ?? 'success') === 'success';
    const reviewed = passed && req.blockLifted && req.candidateSha === head ? 'lifted' : passed;
    const text = resumePr === undefined ? this.finalBody(req, wt, head, cardText, reviewed, 'final') : { body: '', which: '' }; // a CI resume sends no text
    const which = text.which;
    if (!prNumber) {
      const create = this.runner('gh', ['pr', 'create', '--repo', this.options.repository, '--base', base, '--head', req.cardId, '--title', prTitle(cardText, req.cardId), '--body', text.body], { cwd: wt, timeoutMs: limit(GH_MS), killTree: true });
      const unknownCreate = effectUnknown(`gh pr create --base ${base} --head ${req.cardId}`, create, GH_MS);
      if (unknownCreate) return fail('[SHIP-EFFECT-UNKNOWN]', unknownCreate);
      if (create.exitCode !== 0) return fail('[SHIP-PR-NUMBER-FAIL]', create.stderr);
      prNumber = Number(create.stdout.match(/\/pull\/(\d+)/)?.[1]);
      if (!prNumber) return fail('[SHIP-PR-NUMBER-FAIL]', create.stdout);
      log.push(`PR body: ${which}`);
    } else if (resumePr === undefined) {
      log.push(this.rewriteBody(prNumber, text.body, which, req.cardId, wt, limit, unfinished));
    }
    log.push(`PR #${prNumber}`);
    // CI gate
    const timeout = this.options.ciTimeoutMs ?? DEFAULT_CI_TIMEOUT_MS;
    const poll = this.options.ciPollMs ?? DEFAULT_CI_POLL_MS;
    const deadline = Date.now() + timeout;
    // From `mergeBy` no `gh pr merge` starts, a retry included, and a value Date.parse cannot read is reached at once. A
    // pending or unreadable read that ends once it is reached ends the gate, when it comes before the deadline (card
    // T0-SHIP-CI-MERGE-BY); a red read is red first.
    const mergeByMs = req.mergeBy === undefined ? undefined : Date.parse(req.mergeBy);
    const reached = (): boolean => mergeByMs !== undefined && !(Date.now() < mergeByMs);
    const gateEnds = (): boolean => reached() && !(mergeByMs! >= deadline);
    for (;;) {
      let runs: ReturnType<GhProbe['checkRuns']>;
      try {
        runs = this.checked.checkRuns(this.options.repository, head, wt);
      } catch (err) {
        // An unreadable read says nothing about the checks: it is pending until the gate's deadline (card T0-SHIP-THROW-SLOT).
        const unreadable = `check runs unreadable: ${thrownText(err)}`;
        if (gateEnds()) return fail('[CI-GATE-TIMEOUT]', `mergeBy ${req.mergeBy} reached: ${unreadable}`, prNumber);
        if (Date.now() > deadline) return fail('[CI-GATE-TIMEOUT]', unreadable, prNumber);
        log.push(`[CI-GATE-WAIT] ${encodeUntrusted(flat(unreadable))}`);
        sleep(poll);
        continue;
      }
      // Required names must be present and green: an absent one is pending until the timeout. Every reported check must succeed.
      const required = this.options.requiredChecks ?? [];
      const absent = required.filter((name) => !runs.some((r) => r.name === name));
      const pending = [...runs.filter((r) => r.status !== 'completed'), ...absent.map((name) => ({ name, status: 'absent', conclusion: null }))];
      // A required name must conclude success: skipped or neutral never satisfies it. Any other reported check may be neutral or skipped.
      const green = (r: { name: string; conclusion: string | null }): boolean => {
        const c = (r.conclusion ?? '').toLowerCase();
        return required.includes(r.name) ? c === 'success' : ['success', 'neutral', 'skipped'].includes(c);
      };
      const failed = runs.filter((r) => r.status === 'completed' && !green(r));
      if (failed.length) {
        const ci = this.ciLogLines(failed, wt);
        return fail('[CI-GATE-RED]', gateChecksPayload(failed), prNumber, { verbatim: true, lines: ci.lines, after: ci.steps, observation: { gate: 'red', checks: failed.map(checkOf), jobs: ci.jobs } });
      }
      if (!pending.length && runs.length > 0) break;
      const waiting = { verbatim: true, observation: { gate: 'timeout' as const, checks: pending.map(checkOf), jobs: [] } };
      if (gateEnds()) return fail('[CI-GATE-TIMEOUT]', `mergeBy ${encodeUntrusted(flat(req.mergeBy!))} reached: ${pending.length} pending checks: ${gateChecksPayload(pending)}`, prNumber, waiting);
      if (Date.now() > deadline) return fail('[CI-GATE-TIMEOUT]', `${pending.length} pending checks: ${gateChecksPayload(pending)}`, prNumber, waiting);
      log.push(`[CI-GATE-WAIT] ${pending.length} pending: ${gateChecksPayload(pending)}`);
      sleep(poll);
    }
    log.push('[CI-GATE-PASS]');
    const mergeArgs = ['pr', 'merge', String(prNumber), '--repo', this.options.repository, '--squash', '--match-head-commit', head];
    const tryMerge = (): ExecReceipt => this.runner('gh', mergeArgs, { cwd: wt, timeoutMs: limit(GH_MS), killTree: true });
    const tooLate = (detail: string): ShipResult => fail('[CI-GATE-TIMEOUT]', `mergeBy ${req.mergeBy} reached before gh pr merge ${prNumber}${detail}`, prNumber);
    if (reached()) return tooLate('');
    // GitHub does not merge a draft: it is marked ready once, with no retry. A call that does not exit 0 ends the ship before
    // any merge call, and `mergeBy` is checked again after it (card T1-SHIP-DRAFT-READY).
    if (draft) {
      const label = `gh pr ready ${prNumber}`;
      const ready = this.runner('gh', ['pr', 'ready', String(prNumber), '--repo', this.options.repository], { cwd: wt, timeoutMs: limit(GH_MS), killTree: true });
      const why = unfinished(label, ready, GH_MS) ?? (ready.exitCode !== 0 ? `${label} exit ${ready.exitCode}: ${ready.stderr}` : undefined);
      if (why !== undefined) return fail('[SHIP-MERGE-FAIL]', `PR #${prNumber} not marked ready, no merge: ${why}`, prNumber);
      if (reached()) return tooLate('; gh pr ready exited 0');
    }
    let merge = tryMerge();
    let retried = false;
    for (;;) {
      const unknownMerge = effectUnknown(`gh pr merge ${prNumber} --squash`, merge, GH_MS, prNumber);
      if (unknownMerge) return fail('[SHIP-EFFECT-UNKNOWN]', unknownMerge, prNumber);
      if (merge.exitCode === 0) break;
      // A refusal after the checks (T0-SHIP-MERGE-REFUSED, issue #85): the base may have moved since the sync. GitHub's
      // merge state is read back; a conflict (CONFLICTING or DIRTY), or an UNKNOWN GitHub has not settled by the last read,
      // runs the same base sync on a fresh fetch, so the ship ends where a sync conflict ends (a CHANGELOG merge or the
      // merge-conflict repair, each a new candidate) and never pushes again here. GitHub can also report the PR as blocked
      // for some seconds after its last required check completes (T0-SHIP-MERGE-BLOCKED-WAIT, issue #651): a state that
      // reads MERGEABLE with CLEAN, at once or after the waits for BLOCKED, tries the merge once more, and a refusal of
      // that second merge is read back with no wait and no third merge. Any other state keeps the refusal, naming the state.
      const settled = this.mergeStateAfterRefusal(prNumber, wt, sleep, !retried);
      const named = `PR #${prNumber} ${settled.text}${retried ? ', merge retried once' : ''}`;
      if (settled.retry) {
        if (reached()) return tooLate(` is retried; ${named}: ${merge.stderr}`);
        log.push(encodeUntrusted(flat(`merge refused: ${named}; merge retried`)));
        merge = tryMerge();
        retried = true;
        continue;
      }
      if (settled.sync && resumePr === undefined) {
        log.push(encodeUntrusted(flat(`merge refused: ${named}; base sync again`)));
        const again = this.baseSync(req.mode, base, wt, head, log);
        if (again) return fail(again.sentinel, again.detail, prNumber);
        return fail('[SHIP-MERGE-FAIL]', `${named}; ${base} merges cleanly into HEAD ${head} after a fresh fetch: ${merge.stderr}`, prNumber);
      }
      return fail('[SHIP-MERGE-FAIL]', `${named}: ${merge.stderr}`, prNumber);
    }
    let view = views.prView(this.options.repository, prNumber, wt);
    const queued = view.state === 'MERGED' ? false : inQueue(prNumber);
    if (queued) return fail('[SHIP-MERGE-QUEUED]', `PR #${prNumber} is in the merge queue of ${base}`, prNumber);
    if (queued === false && view.state === 'OPEN') view = fresh(prNumber) ?? view;
    if (view.state !== 'MERGED') return fail('[SHIP-MERGE-FAIL]', `PR #${prNumber} state ${view.state} after merge`, prNumber);
    // A PR retargeted during the CI gate merges into another base, which closes nothing (card T0-QUEUE-MERGE-RECHECK).
    if (view.baseRefName !== base) return fail('[SHIP-MERGE-FAIL]', `PR #${prNumber} is MERGED at ${view.headRefOid ?? 'no head'} into ${view.baseRefName ?? 'no base'}, not ${head} into ${base}`, prNumber);
    this.writeToken(req.cardId, formatMergeToken({ tip: head, mergedPr: prNumber, utc: new Date().toISOString() }));
    log.push('[SAGA-DONE]');
    return { ...classifyShipOutput(this.receipt(log, 0, started)), prNumber };
  }

  /** The PR text and its source: an accepted request summary of `head`, as the bytes read back from its file in `.review/`, else `prBody` of the card. */
  private finalBody(req: ShipRequest, wt: string, head: string, cardText: string | undefined, reviewed: Reviewed, stage: 'draft' | 'final'): { body: string; which: string } {
    const own = req.prSummary?.sha === head ? prSummaryBody(req.prSummary.text, `${this.options.cardsDir ?? DEFAULT_CARDS_DIR}/${req.cardId}.md`, reviewed) : undefined;
    const card = prBody(cardText, req.cardId, reviewed, this.options.cardsDir);
    if (!own || own.reason !== undefined) return { body: card.body, which: card.reason === undefined ? 'the PR summary of the card' : `the fixed line (${card.reason})` };
    const dir = path.join(wt, '.review'), file = path.join(dir, `pr-body-${stage}-${head}.md`);
    // No link takes the write outside `.review/`: a linked directory is refused, and an entry at the file is removed, not followed.
    if (lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error(`${dir} is a link; the pull request text is not written`);
    mkdirSync(dir, { recursive: true });
    rmSync(file, { force: true });
    writeFileSync(file, own.body, 'utf8');
    return { body: readFileSync(file, 'utf8'), which: 'the PR summary of the attempt' };
  }

  /**
   * The text of an open pull request the ship uses again (card T0-PR-SUMMARY-REUSED): the current text is read, and the new
   * one is written only when it differs and the ship wrote the current one (`shipWroteBody`). Returns the one `PR body:` line
   * of the ship output. The text is no gate: a read or an edit that fails, times out or ends without an exit code is that
   * line, its detail flattened and encoded as every failure detail of the path, and the ship goes on.
   */
  private rewriteBody(
    prNumber: number,
    body: string,
    which: string,
    cardId: string,
    wt: string,
    limit: (bound: number) => number,
    unfinished: (label: string, r: ExecReceipt, bound: number) => string | undefined,
  ): string {
    const notUpdated = (detail: string): string => `PR body: not updated (${encodeUntrusted(flat(detail))})`;
    const view = this.runner('gh', ['pr', 'view', String(prNumber), '--repo', this.options.repository, '--json', 'body'], { cwd: wt, timeoutMs: limit(GH_MS), killTree: true });
    const unread = (why: string): string => notUpdated(`could not read the current text: ${why}`);
    const viewUnfinished = unfinished(`gh pr view ${prNumber}`, view, GH_MS);
    if (viewUnfinished) return unread(viewUnfinished);
    if (view.exitCode !== 0) return unread(`gh pr view ${prNumber} exit ${view.exitCode}: ${view.stderr}`);
    let current: unknown;
    try {
      current = (JSON.parse(view.stdout) as { body?: unknown } | null)?.body;
    } catch {
      return unread('the output is not JSON');
    }
    if (typeof current !== 'string') return unread('no string body in the output');
    if (normalBody(current) === normalBody(body)) return 'PR body: unchanged';
    if (!shipWroteBody(current, cardId, this.options.cardsDir)) return 'PR body: kept (the current text was not written by the ship)';
    const edit = this.runner('gh', ['pr', 'edit', String(prNumber), '--repo', this.options.repository, '--body', body], { cwd: wt, timeoutMs: limit(GH_MS), killTree: true });
    const editUnfinished = unfinished(`gh pr edit ${prNumber}`, edit, GH_MS);
    if (editUnfinished) return notUpdated(`${editUnfinished}; it may have taken effect`);
    if (edit.exitCode !== 0) return notUpdated(`gh pr edit ${prNumber} exit ${edit.exitCode}: ${edit.stderr}`);
    return `PR body: updated, ${which}`;
  }

  /**
   * GitHub's merge state after a refused merge (T0-SHIP-MERGE-REFUSED). GitHub computes `mergeable` lazily, so an UNKNOWN
   * is read again up to MERGE_STATE_READS times, MERGE_STATE_WAIT_MS apart through the injected sleep. `sync` is true for
   * a conflict (CONFLICTING, or DIRTY whatever `mergeable` says) and for an UNKNOWN still unsettled at the last read, where
   * the base sync is the local test of what GitHub has not decided; never for MERGEABLE (a required check, review or rule,
   * or BEHIND) or an unreadable state. `text` names the state for the ship output, with the number of reads when there
   * was more than one; `fail` encodes it once.
   *
   * After the first refusal of a ship (`first`, T0-SHIP-MERGE-BLOCKED-WAIT) MERGEABLE with BLOCKED is read again after
   * MERGE_BLOCKED_WAIT_MS, up to MERGE_BLOCKED_WAITS waits, and `retry` is true for MERGEABLE with CLEAN: the caller tries
   * the merge once more. After the refusal of that second merge neither applies. The two bounds count their own reads.
   */
  private mergeStateAfterRefusal(prNumber: number, wt: string, sleep: (ms: number) => void, first: boolean): { sync: boolean; retry: boolean; text: string } {
    let blockedWaits = 0;
    let unknownReads = 0;
    for (let read = 1; ; read += 1) {
      const counted = (text: string): string => (read > 1 ? `${text} after ${read} reads` : text);
      let state: ReturnType<GhProbe['prMergeState']>;
      try {
        state = this.checked.prMergeState(this.options.repository, prNumber, wt);
      } catch (err) {
        return { sync: false, retry: false, text: counted(`mergeable unreadable (${(err as Error).message})`) };
      }
      if (!state.mergeable) return { sync: false, retry: false, text: counted('mergeable unreadable (no value GitHub defines)') };
      const text = counted(`mergeable ${state.mergeable}${state.mergeStateStatus ? ` (mergeStateStatus ${state.mergeStateStatus})` : ''}`);
      if (state.mergeable === 'CONFLICTING' || state.mergeStateStatus === 'DIRTY') return { sync: true, retry: false, text };
      if (state.mergeable === 'MERGEABLE') {
        if (first && state.mergeStateStatus === 'BLOCKED' && blockedWaits < MERGE_BLOCKED_WAITS) {
          blockedWaits += 1;
          sleep(MERGE_BLOCKED_WAIT_MS);
          continue;
        }
        return { sync: false, retry: first && state.mergeStateStatus === 'CLEAN', text };
      }
      unknownReads += 1;
      if (unknownReads >= MERGE_STATE_READS) return { sync: true, retry: false, text };
      sleep(MERGE_STATE_WAIT_MS);
    }
  }

  /**
   * Base sync (T0-SHIP-BASE-SYNC). `base` is the branch name normalised once by the caller (the PR target). Remote
   * mode fetches it into `refs/remotes/origin/<base>`; local mode takes `refs/heads/<base>`, the branch the local
   * merge targets. `git merge-tree --write-tree HEAD <ref>` (git 2.38+) then tests the merge without touching a ref or
   * the worktree: exit 0 is clean and the head stays the reviewed candidate, exit 1 is a conflict, anything else a
   * failure. On a conflict the same merge is started in the worktree without a commit, so the markers are there for
   * the merge-conflicts skill and the branch head cannot move here, and every line git printed goes on the ship
   * output (encoded, see `encodeUntrusted`): the card runner matches git's own diagnostic (`CONFLICT (...)`) to
   * return the card to BUILD. Those lines are published only once `MERGE_HEAD` proves the merge is in progress: a
   * conflict is a state git left behind, never a line of text, so an operational failure that happens to name a
   * file such as `CONFLICT (content).txt` is flattened on the failure line instead. A merge that completes although
   * merge-tree reported a conflict is aborted, and the abort receipt decides what the failure line says: restored, or
   * still mid-merge. Local mode first checks that the main checkout has `<base>` checked out, since that checkout is
   * what the local merge targets. Every failed git receipt keeps its stderr on the failure line. Git runs with
   * `LC_ALL=C` so the diagnostic is the English line the runner matches. Returns the failure to report, or undefined
   * when the chain may continue.
   */
  private baseSync(mode: ShipMode, base: string, wt: string, head: string, log: string[], fetchRunner: SyncRunner = this.runner): SyncFailure | undefined {
    const env = { ...process.env, LC_ALL: 'C' };
    const git = (args: string[]): ExecReceipt => this.runner('git', args, { cwd: wt, env, timeoutMs: 60_000 });
    const failed = (detail: string): SyncFailure => ({ sentinel: '[SHIP-BASE-SYNC-FAIL]', detail });
    // A read that timed out is no answer, whatever its exit code and output: the sync ends there (card T0-TIMEOUT-BASE-SYNC).
    const late = (args: string[]): string => `git ${args.join(' ')} timed out after ${GIT_MS} ms`;
    const ref = mode === 'remote' ? `refs/remotes/origin/${base}` : `refs/heads/${base}`;
    // Every detail returned here is flattened by `flat` and encoded once by `fail`; a configured base name or a
    // worktree path never places git's diagnostic at the start of a line. The command arguments stay raw.
    if (mode === 'remote') {
      const fetchArgs = ['fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/${base}:${ref}`];
      const fetch = fetchRunner('git', fetchArgs, { cwd: wt, env, timeoutMs: 60_000 });
      if (fetch.timedOut) return failed(late(fetchArgs));
      if (fetch.exitCode !== 0) return failed(`fetch of origin/${base} failed: ${flat(fetch.stderr)}`);
    } else {
      // The full symbolic ref, never the short name: under a tag named like the branch the short form is ambiguous.
      const checkoutArgs = ['symbolic-ref', '--quiet', 'HEAD'];
      const checkout = this.runner('git', checkoutArgs, { cwd: this.options.mainRoot, env, timeoutMs: 60_000 });
      if (checkout.timedOut) return failed(late(checkoutArgs));
      const current = checkout.exitCode === 0 ? checkout.stdout.trim() : '';
      if (current !== ref) return failed(`main checkout has ${current || 'a detached HEAD'} checked out, not ${ref}${checkout.stderr.trim() ? `: ${flat(checkout.stderr)}` : ''}`);
    }
    const resolveArgs = ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`];
    const resolve = git(resolveArgs);
    if (resolve.timedOut) return failed(late(resolveArgs));
    const oid = resolve.stdout.trim();
    if (resolve.exitCode !== 0 || !oid) return failed(`base ${ref} does not resolve to a commit${resolve.stderr.trim() ? `: ${flat(resolve.stderr)}` : ''}`);
    const testArgs = ['merge-tree', '--write-tree', 'HEAD', ref];
    const test = git(testArgs);
    if (test.timedOut) return failed(late(testArgs));
    if (test.exitCode === 0) {
      log.push(encodeUntrusted(flat(`base sync: ${ref} (${oid}) merges cleanly into HEAD ${head}`)));
      return undefined;
    }
    if (test.exitCode !== 1) return failed(`merge-tree exit ${test.exitCode}: ${flat(test.stderr)}`);
    const paths = conflictedPaths(test.stdout).map(flat).join(', ') || 'unnamed paths';
    // An effect that timed out may have taken effect, whatever its exit code: the sync ends there and says so (card T0-TIMEOUT-BASE-SYNC-EFFECTS).
    const byHand = 'run git merge --abort by hand before the next ship when a merge is in progress';
    const mergeArgs = ['merge', '--no-ff', '--no-commit', ref];
    const merge = git(mergeArgs);
    if (merge.timedOut) return failed(`${late(mergeArgs)}; it may have taken effect: the index and worktree ${wt} may carry the merge, HEAD ${head} unchanged: ${byHand}`);
    if (merge.exitCode === 0) {
      const abortArgs = ['merge', '--abort'];
      const abort = git(abortArgs);
      if (abort.timedOut) return failed(`merge-tree reported a conflict in ${paths} but the merge completed, and ${late(abortArgs)}; it may have taken effect: the index and worktree ${wt} may still carry the merge, HEAD ${head} unchanged: ${byHand}`);
      if (abort.exitCode !== 0) return failed(`merge-tree reported a conflict in ${paths} but the merge completed and the abort failed (${flat(abort.stderr)}); the index and worktree ${wt} still carry the merge, HEAD ${head} unchanged: run git merge --abort by hand before the next ship`);
      return failed(`merge-tree reported a conflict in ${paths} but the merge completed; aborted, HEAD ${head} unchanged`);
    }
    const mergeHeadArgs = ['rev-parse', '--verify', '--quiet', 'MERGE_HEAD'];
    const mergeHead = git(mergeHeadArgs);
    if (mergeHead.timedOut) return failed(`${late(mergeHeadArgs)} after the conflict merge; the index and worktree ${wt} may still carry the merge, HEAD ${head} unchanged: run git merge --abort by hand before the next ship when a merge is in progress`);
    const inProgress = mergeHead.exitCode === 0;
    if (merge.exitCode !== 1 || !inProgress) {
      return failed(`merge exit ${merge.exitCode}: ${flat(`${merge.stdout}\n${merge.stderr}`)}${inProgress ? `; the index and worktree ${wt} still carry the merge, HEAD ${head} unchanged: run git merge --abort by hand before the next ship` : ''}`);
    }
    log.push(...lines(merge.stdout), ...lines(merge.stderr));
    const merged = this.mergeChangelog(git, wt, ref, head, log);
    if (merged) return merged;
    return { sentinel: '[SHIP-BASE-SYNC-CONFLICT]', detail: `${ref} conflicts with HEAD ${head} in ${paths}; the merge is left in ${wt} for the merge-conflicts skill` };
  }

  /**
   * A conflict whose only unmerged path is CHANGELOG.md and whose every hunk is lines both sides added to `## Unreleased`
   * (card T0-BASE-SYNC-CHANGELOG): the file is rewritten with the diff3 base part, resolved by keeping both sides, staged
   * and committed as the merge, and the ship ends there with `[SHIP-BASE-SYNC-MERGED]`: the merge is a new candidate that
   * the DoD, R2 and R3 judge anew, never shipped on the reviews of the head it replaces. Undefined leaves the merge, and
   * the file as git wrote it, to the merge-conflicts skill. A step that fails (the unmerged listing, a read, the diff3
   * checkout, a write) is `[SHIP-BASE-SYNC-FAIL]` naming it and its error, and a merge committed whose commit cannot be
   * read back is `[SHIP-BASE-SYNC-COMMITTED]` (card T0-BASE-SYNC-CHANGELOG-EDGES). A diff3 checkout, add or commit that
   * timed out is `[SHIP-BASE-SYNC-FAIL]` saying it may have taken effect, whatever its exit code (card T0-TIMEOUT-BASE-SYNC-EFFECTS).
   */
  private mergeChangelog(git: (args: string[]) => ExecReceipt, wt: string, ref: string, head: string, log: string[]): SyncFailure | undefined {
    // A failure of any step names the step and its error and leaves the merge for the skill, never posing as the conflict
    // the caller reports for a shape the resolver does not take (card T0-BASE-SYNC-CHANGELOG-EDGES).
    const failedStep = (what: string): SyncFailure => ({ sentinel: '[SHIP-BASE-SYNC-FAIL]', detail: `${what}; the merge is left in ${wt} for the merge-conflicts skill, HEAD ${head} unchanged` });
    const errorCode = (err: unknown): string => (err as NodeJS.ErrnoException).code ?? 'UNKNOWN';
    const unmerged = git(['diff', '--name-only', '--diff-filter=U', '-z']);
    if (unmerged.timedOut) return failedStep(`listing the unmerged paths timed out after ${GIT_MS} ms in ${wt}`);
    if (unmerged.exitCode !== 0) return failedStep(`listing the unmerged paths failed in ${wt} (exit ${unmerged.exitCode}): ${flat(unmerged.stderr) || 'no output'}`);
    const paths = nulList(unmerged.stdout);
    if (paths.length !== 1 || paths[0] !== 'CHANGELOG.md') return undefined;
    const file = path.join(wt, 'CHANGELOG.md');
    let before: string;
    try {
      before = readFileSync(file, 'utf8');
    } catch (err) {
      return failedStep(`reading CHANGELOG.md failed in ${wt} (${errorCode(err)})`);
    }
    const partly = 'the file may be partly written; git checkout --conflict=diff3 -- CHANGELOG.md writes the conflict markers again from the index';
    const diff3 = git(['checkout', '--conflict=diff3', '--', 'CHANGELOG.md']);
    if (diff3.timedOut) return failedStep(`git checkout --conflict=diff3 -- CHANGELOG.md timed out after ${GIT_MS} ms in ${wt}; it may have taken effect: ${partly}`);
    if (diff3.exitCode !== 0) return failedStep(`git checkout --conflict=diff3 -- CHANGELOG.md failed in ${wt} (exit ${diff3.exitCode}): ${flat(diff3.stderr) || 'no output'}`);
    // A write that throws (a locked file, EACCES, a full disk) must end as a failure the runner records: `ship` is called
    // without a catch, and an exception would leave the ship operation without a result. It may have written part of the
    // text first, so every failed write names how to write the conflict markers again from the index.
    const writeFile = this.options.writeFile ?? ((target: string, text: string) => writeFileSync(target, text, 'utf8'));
    const write = (text: string): string | undefined => {
      try {
        writeFile(file, text);
        return undefined;
      } catch (err) {
        return errorCode(err);
      }
    };
    let rewritten: string;
    try {
      rewritten = readFileSync(file, 'utf8');
    } catch (err) {
      const code = write(before);
      return failedStep(`reading the rewritten CHANGELOG.md failed in ${wt} (${errorCode(err)}); ${code ? `writing it back as the merge wrote it failed too (${code}): ${partly}` : 'written back as the merge wrote it'}`);
    }
    const resolved = unionUnreleasedInsertions(rewritten);
    if (resolved === undefined) {
      // Not this shape: the file goes back to the markers the merge wrote, for the skill.
      const code = write(before);
      if (code) return { sentinel: '[SHIP-BASE-SYNC-FAIL]', detail: `restoring CHANGELOG.md as the merge wrote it failed in ${wt} (${code}): ${partly}; the merge is still in progress, HEAD ${head} unchanged` };
      return undefined;
    }
    const code = write(resolved);
    if (code) return { sentinel: '[SHIP-BASE-SYNC-FAIL]', detail: `writing the CHANGELOG.md resolution failed in ${wt} (${code}): ${partly}; the merge is still in progress, HEAD ${head} unchanged` };
    const failed = (step: string, r: ExecReceipt): SyncFailure => ({ sentinel: '[SHIP-BASE-SYNC-FAIL]', detail: `${step} of the CHANGELOG.md merge failed in ${wt} (exit ${r.exitCode}): ${flat(r.stderr || r.stdout)}; the resolution is written and the merge is still in progress, HEAD ${head} unchanged` });
    const late = (step: string, state: string): SyncFailure => ({ sentinel: '[SHIP-BASE-SYNC-FAIL]', detail: `${step} of the CHANGELOG.md merge timed out after ${GIT_MS} ms in ${wt}; it may have taken effect: ${state}` });
    const add = git(['add', '--', 'CHANGELOG.md']);
    if (add.timedOut) return late('git add -- CHANGELOG.md', `the resolution is written and the merge is still in progress, HEAD ${head} unchanged`);
    if (add.exitCode !== 0) return failed('git add', add);
    const message = `Merge ${ref} into HEAD ${head}: CHANGELOG.md Unreleased keeps the entries both sides added, the card's first (base sync, card T0-BASE-SYNC-CHANGELOG)`;
    const commit = git(['commit', '-m', message]);
    if (commit.timedOut) return late('git commit', `the HEAD of that worktree is the merge, or HEAD ${head} with the merge still in progress`);
    if (commit.exitCode !== 0) return failed('git commit', commit);
    const sha = git(['rev-parse', '--verify', 'HEAD']);
    if (sha.timedOut) return { sentinel: '[SHIP-BASE-SYNC-COMMITTED]', detail: `the CHANGELOG.md merge is committed in ${wt} but its commit could not be read back (timed out after ${GIT_MS} ms); the merge is the HEAD of that worktree` };
    const mergeSha = sha.exitCode === 0 ? sha.stdout.trim() : '';
    // Committed, but no commit to name: its own sentinel, never a MERGED without its commit (T0-BASE-SYNC-CHANGELOG R3 decision 1).
    if (!mergeSha) return { sentinel: '[SHIP-BASE-SYNC-COMMITTED]', detail: `the CHANGELOG.md merge is committed in ${wt} but its commit could not be read back (exit ${sha.exitCode}): ${flat(sha.stderr) || 'no output'}; the merge is the HEAD of that worktree` };
    log.push(encodeUntrusted(flat(`base sync: CHANGELOG.md resolved by keeping the entries both sides added to Unreleased; merge ${mergeSha}`)));
    return { sentinel: '[SHIP-BASE-SYNC-MERGED]', detail: `${ref} conflicted with HEAD ${head} only in entries both sides added to the Unreleased section of CHANGELOG.md; merged by keeping both, the card's first, as ${mergeSha}: a new candidate, not shipped; run the DoD on it and record it as the next attempt` };
  }

  /**
   * The `[CI-GATE-LOG]` lines of a red gate (T0-CI-RED-LOGS-2): for each red check run that is an Actions job of the
   * configured repository (app `github-actions`, a details URL naming this repository's run and job, the job id being the
   * check run's own), at most three in gate order, a header built from the run and job ids alone (so the first
   * `runs/<id>` on the output is the job's run), then the failed step of its log as the job record bounds it; `log
   * unavailable` when the record or the log cannot be read, `step unknown` when the record places no failed step. Neither
   * note holds a word the CI classifier reads as evidence. Any other red check run gets no line and nothing read. `jobs` holds
   * each job read as a record of the gate's `ciObservation` (card T0-SHIP-CI-OBSERVATION).
   */
  private ciLogLines(failed: CheckRun[], wt: string): { lines: string[]; steps: string[]; jobs: CiObservation['jobs'] } {
    const repository = this.options.repository.toLowerCase();
    const jobs = failed.flatMap((r) => {
      const m = (r.details_url ?? '').match(ACTIONS_JOB);
      if (!m || r.app?.slug !== 'github-actions' || m[1]!.toLowerCase() !== repository || String(r.id) !== m[3]) return [];
      return [{ run: m[2]!, job: m[3]!, check: r.name }];
    });
    // The structured evidence of a transient failure (card T0-CI-RERUN-STRUCTURED) goes after the saga's resume line, so the
    // gate line, the job headers and their excerpts keep their layout.
    const steps: string[] = [];
    const observed: CiObservation['jobs'] = [];
    const lines = jobs.slice(0, CI_LOG_JOBS).flatMap(({ run, job, check }) => {
      const header = `[CI-GATE-LOG] actions/runs/${run}/job/${job}`;
      const record = this.gh.jobRecord(this.options.repository, job, wt);
      const text = this.gh.jobLog(this.options.repository, job, wt);
      const failedStep = record?.steps.find((s) => s.conclusion === 'failure');
      const step = record && text !== undefined ? failedStepLines(text, record.steps) : undefined;
      // The printed step is the first failed one with a start time: an excerpt only when that is the recorded step.
      const excerpt = secondOf(failedStep?.started_at) !== undefined ? step : undefined;
      observed.push({ check, run, job, step: failedStep ? { number: failedStep.number, name: failedStep.name ?? '', conclusion: 'failure' } : null, ...(excerpt ? { excerpt } : {}) });
      if (record) steps.push(gateStepLine(check, job, record.steps));
      if (!record || text === undefined) return [`${header} log unavailable`];
      return step ? [header, ...step] : [`${header} step unknown`];
    });
    return { lines, steps, jobs: observed };
  }

  private writeToken(cardId: string, content: string): void {
    const f = mergeTokenPath(this.options.mainRoot, cardId);
    mkdirSync(path.dirname(f), { recursive: true });
    writeFileSync(f, content, 'utf8');
  }

  readVerdict(cardId: string): { verdict?: Verdict; raw?: string; file?: string; rounds?: number } {
    return readVerdictFile(this.worktreePath(cardId), cardId);
  }

  readMergeToken(cardId: string): { tip?: string; mergedPr?: number; merged?: string; utc?: string } | undefined {
    return readMergeTokenFile(this.options.mainRoot, cardId);
  }
}
