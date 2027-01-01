/**
 * Ship path adapters (plan v5 R20-R21, LC3).
 *
 * Exactly one existing ship command per project, with preserved base and mode across retries.
 * The scaffold adapter drives `scripts/task.ps1` from the MAIN checkout and classifies its
 * sentinel output; the outcome feeds the card machine rather than replacing its judgement.
 * Authentication failure never silently becomes local mode.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { runSync, type ExecReceipt, type SyncRunner } from '../probes/exec.ts';
import { encodeUntrusted } from '../core/ci-policy.ts';
import type { CiObservation } from '../core/ci-policy.ts';
import { normaliseCause } from '../core/effort.ts';
import { parseVerdictDocument } from '../core/review-policy.ts';
import type { ShipMode, Verdict } from '../core/types.ts';
import { cardWorktreePath } from './worktree.ts';

export type ShipOutcomeClass =
  | 'merged'
  | 'dod-failed'
  | 'verify-failed'
  | 'scope-blocked'
  | 'budget-over'
  | 'license-blocked'
  | 'secrets-blocked'
  | 'review-blocked'
  | 'review-no-verdict'
  | 'ci-red'
  | 'ci-timeout'
  | 'push-failed'
  | 'pr-failed'
  | 'merge-failed'
  | 'auth-failed'
  | 'no-reviewer'
  | 'red-missing'
  | 'merge-unconfirmed'
  | 'merge-queued'
  | 'effect-unknown'
  | 'unclassified';

export interface ShipResult {
  outcome: ShipOutcomeClass;
  receipt: ExecReceipt;
  sentinels: string[];
  resumeCommand?: string;
  prNumber?: number;
  detail: string;
  /**
   * The line of the receipt the outcome's sentinel rule matched, as a stop quotes it: printed text, controls as spaces, cut
   * to 500 code points and encoded (card T0-SHIP-FAILURE-TEXT). Set only for an outcome a sentinel rule decided.
   */
  failureText?: string;
  /** The CI lines of a GitHub `[CI-GATE-RED]` or `[CI-GATE-TIMEOUT]` end: the gate, failed-job and step lines, no other (card T0-SHIP-CI-NARRATIVE). */
  ciEvidence?: string;
  /** The same CI end as typed records read from GitHub (card T0-CI-OBSERVATION-CONTRACT); only `GitHubShipPath` sets it. */
  ciObservation?: CiObservation;
}

export interface ShipRequest {
  cardId: string;
  base: string;
  mode: ShipMode;
  skipRed?: boolean;
  noAutoMerge?: boolean;
  timeoutMs?: number;
  /**
   * The candidate to ship. The GitHub path refuses a given value, an empty one included, that is not exactly HEAD; absent or
   * `undefined` sets no condition. `ship` checks it after its local `git add -A` and commit and after the verdict checks, before
   * any pull request read, base sync, push or merge. The refusal is `review-no-verdict`, as for a stale verdict. On a quota
   * hold the card runner waits. Otherwise it allows one more ship only when its review decision is `retry-review`, and stops with
   * reason `review` on every other decision. With `github.requireVerdict` off, a pass that matches the requested SHA but not
   * HEAD can stop the run at once while the retry is unused.
   */
  candidateSha?: string;
  /** An ISO time from which the GitHub ship path starts no `gh pr merge`; a value `Date.parse` cannot read counts as reached (card T0-SHIP-CI-MERGE-BY). */
  mergeBy?: string;
  /** A resume of a PR in GitHub's merge queue: observe the queue, never merge (card T0-SHIP-MERGE-QUEUE). */
  queued?: boolean;
  /** An attempt's PR summary and the commit it belongs to; the GitHub path uses it only when that commit is HEAD. */
  prSummary?: { text: string; sha: string };
  /** The candidate's pass is a ruling that lifted a review block. The GitHub path states it in the pull request text; no gate reads it. */
  blockLifted?: boolean;
}

/** What `publish` did (card T1-SHIP-PUBLISH): `scan` is the receipt of the clean secret scan, on every result after it. */
export interface PublishResult {
  ok: boolean;
  prNumber?: number;
  detail: string;
  scan?: { base: string; head: string };
}

export interface ShipPath {
  readonly name: string;
  ship(req: ShipRequest): ShipResult;
  /** Push the committed candidate after a clean secret scan and open a draft pull request, or reuse the open one; never throws (card T1-SHIP-PUBLISH); only `GitHubShipPath` has it. */
  publish?(req: ShipRequest): PublishResult;
  /** Wait again for the checks of the retained PR `prNumber` and merge it, with no commit, push or PR text (card T0-SHIP-CI-RESUME); only `GitHubShipPath` has it. */
  resumeCi?(req: ShipRequest, prNumber: number): ShipResult;
  /** Read the review verdict file the path produces for a branch, if any. */
  readVerdict(cardId: string): { verdict?: Verdict; raw?: string; file?: string; rounds?: number };
  /** Read the merge token / receipt that proves the merge happened. */
  readMergeToken(cardId: string): { tip?: string; mergedPr?: number; merged?: string; utc?: string } | undefined;
}

/** The failed account lookup of the github ship, read as `pr-failed` before every other rule (card T0-SHIP-AUTH-EXIT-CODE). */
const GH_UNAVAILABLE = /\[SHIP-GH-UNAVAILABLE\]/;

const SENTINEL_MAP: Array<[RegExp, ShipOutcomeClass]> = [
  [/\[SHIP-MERGE-QUEUED\]/, 'merge-queued'],
  [/\[SHIP-MERGE-FAIL\]/, 'merge-failed'],
  // The base sync before any remote effect (github-ship.ts): a conflict carries git's own diagnostic lines, which the
  // card runner turns into BUILD naming merge-conflicts; a fetch or merge-tree failure carries none and stops as tool. A
  // CHANGELOG merge the path committed itself carries the same lines: it is a new candidate, built and reviewed like one.
  [/\[SHIP-BASE-SYNC-CONFLICT\]/, 'merge-failed'],
  [/\[SHIP-BASE-SYNC-MERGED\]/, 'merge-failed'],
  // A CHANGELOG merge committed but whose commit could not be read back (card T0-BASE-SYNC-CHANGELOG-EDGES): the same repair,
  // with its own detail, since it names no commit.
  [/\[SHIP-BASE-SYNC-COMMITTED\]/, 'merge-failed'],
  [/\[SHIP-BASE-SYNC-FAIL\]/, 'merge-failed'],
  [/\[CI-GATE-TIMEOUT\]/, 'ci-timeout'],
  [/\[CI-GATE-RED\]|\[CI-GATE-JOBS-DRIFT\]|\[CI-GATE-WF-MISSING\]|\[CI-GATE-NOHEAD\]|\[CI-GATE-HEAD-MOVED\]/, 'ci-red'],
  [/\[R3-SPEC-BLOCK\]|\[R3-ROUND-CAP\]|\[SHIP-REVIEW-BLOCK\]/, 'review-blocked'],
  [/\[R3-REVIEWER-TIMEOUT\]|\[R3-NO-OUTPUT\]|\[R3-BAD-VERDICT-JSON\]|\[R3-NO-VERDICT-JSON\]|\[R3-STALE-VERDICT-SHA\]|\[R3-OUTPUT-UNREADABLE\]|\[R3-VERDICT-WRITE-FAILED\]|\[R3-NONZERO-EXIT-PASS\]/, 'review-no-verdict'],
  [/\[SHIP-NO-REVIEWER\]/, 'no-reviewer'],
  [/\[SHIP-PR-NUMBER-FAIL\]|\[SHIP-PR-BASE-UNKNOWN\]|\[SHIP-PR-RETARGET\]|\[SHIP-RESUME-REFUSED\]/, 'pr-failed'],
  [/\[SHIP-PUSH-FAIL\]/, 'push-failed'],
  [/\[CARD-BUDGET-OVER\]|\[CARD-BUDGET-UNDECIDABLE\]|\[R3-DIFF-TOO-LARGE\]/, 'budget-over'],
  [/\[SHIP-SCOPE-BLOCK\]|\[SHIP-SCOPE-ALLOW-EMPTY\]|\[SHIP-SCOPE-CARD-ABSENT\]|\[SHIP-SCOPE-BASEREF-UNREADABLE\]/, 'scope-blocked'],
  [/\[SHIP-AUTH\]|gh auth login|无法确认 GitHub 账号|非个人账号|GitHub 当前账号/, 'auth-failed'],
  [/\[SHIP-COMMIT-FAIL\]|\[SHIP-LOCAL-MERGE-FAIL\]/, 'merge-failed'],
  [/缺少 RED 证据|RED 证据无效|\[TD85-RESUME\]/, 'red-missing'],
  [/检出疑似机密|check-secrets/, 'secrets-blocked'],
  [/依赖许可不合规|LICENSE-POLICY/, 'license-blocked'],
  [/verify\.ps1 未过|verify: FAIL/, 'verify-failed'],
  [/DoD 未通过|RED 检查失败/, 'dod-failed'],
];

/**
 * The text of a thrown value, always a primitive string: nothing that catches a value may throw in its turn, and `instanceof`,
 * a `message` getter and `String` can each throw (card T0-SHIP-THROW-SLOT-2).
 */
export function thrownText(thrown: unknown): string {
  try {
    return thrown instanceof Error ? String(thrown.message) : String(thrown);
  } catch {
    return 'a value with no text';
  }
}

/**
 * The encoder of untrusted ship output lives beside the gate reader (card T0-GATE-LINE-CORE).
 * `classifyCiFailure` in core/ci-policy decodes the check names when it reads the gate lines.
 */
export { encodeUntrusted };

/**
 * The ship failures that count on the effort ladder, and where the failing line their detail names is read (card
 * T0-SHIP-FAILING-LINE-2): a failing test or compile line of the DoD or verify output, or the gate line itself.
 */
const FAILING_LINE_AT: Partial<Record<ShipOutcomeClass, 'test' | 'gate'>> = { 'dod-failed': 'test', 'verify-failed': 'test', 'scope-blocked': 'gate', 'budget-over': 'gate' };

/** A TAP test line, `ok <n>` or `not ok <n>`: judged by the TAP rule alone, whatever other shape it carries. */
const TAP_TEST_LINE = /^(?:not )?ok \d+\b/;

/**
 * The failing lines other than TAP's: a node:test spec failure other than the `✖ failing tests:` heading, a TypeScript
 * diagnostic at the start of the line (bare, or after a location without spaces), a Go failure, and a jest, vitest or
 * pytest failure.
 */
const FAILING_SHAPE: RegExp[] = [/^✖ (?!failing tests:?$)/, /^(?:\S+(?:\(\d+,\d+\): |:\d+:\d+ - ))?error TS\d+: /, /^--- FAIL: \S/, /^FAIL(?:ED)?\s+\S/];

/** A failing test or compile line: a TAP `not ok <n>` without a TODO or SKIP directive, or one of the other shapes. */
function isFailingLine(line: string): boolean {
  if (TAP_TEST_LINE.test(line)) return line.startsWith('not ') && !/(?<!\\)#\s*(?:todo|skip)\b/i.test(line);
  return FAILING_SHAPE.some((shape) => shape.test(line));
}

/**
 * The text a terminal prints from `text`, read as the DEC and ECMA-48 parser (vt100.net) reads it, so every control
 * sequence is consumed whole and the controls met inside one are handled as that parser handles them:
 * - a C0 control is executed in any state, so it stays in the text (a line feed keeps its line); DEL is ignored inside a
 *   sequence;
 * - ESC starts a sequence; CAN and SUB cancel one and are executed; a C1 control ends one: the ST (0x9C) silently, the
 *   CSI, DCS, SOS, OSC, PM and APC introducers by starting their own, any other by being executed;
 * - after ESC, `[` starts a CSI, `]`, `P`, `X`, `^` and `_` a control string, 0x20-0x2F an nF escape up to its
 *   final byte, and any other byte from 0x30 to 0x7E is the final byte of a two-character escape;
 * - a CSI runs through its parameter and intermediate bytes (0x20-0x3F in any order, colon-separated colours included)
 *   to its final byte (0x40-0x7E); a control string holds its payload, lines included, until BEL, an ST (`ESC \` or
 *   0x9C), a CAN or SUB, the next ESC, or the end of the text;
 * - any other character inside a sequence ends it and is printed.
 */
function printedText(text: string): string {
  let out = '';
  let state: 'ground' | 'escape' | 'nf' | 'csi' | 'string' = 'ground';
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (c === 0x1b) {
      state = 'escape';
    } else if (c === 0x18 || c === 0x1a) {
      state = 'ground';
      out += ch;
    } else if (c >= 0x80 && c <= 0x9f) {
      state = c === 0x9b ? 'csi' : c === 0x90 || c === 0x98 || c >= 0x9d ? 'string' : 'ground';
      if (state === 'ground' && c !== 0x9c) out += ch;
    } else if (state === 'string') {
      if (c === 0x07) state = 'ground';
    } else if (c < 0x20 || c === 0x7f) {
      if (c < 0x20 || state === 'ground') out += ch;
    } else if (state === 'ground' || c > 0x7f) {
      state = 'ground';
      out += ch;
    } else if (state === 'escape') {
      state = c === 0x5b ? 'csi' : ']PX^_'.includes(ch) ? 'string' : c < 0x30 ? 'nf' : 'ground';
    } else if (state === 'nf') {
      if (c >= 0x30) state = 'ground';
    } else if (c >= 0x40) {
      state = 'ground';
    }
  }
  return out;
}

const FAILING_LINE_WIDTH = 160;

/** The first `width` code points of a text, so a cut never splits a surrogate pair. */
function firstCodePoints(text: string, width: number): string {
  let end = 0;
  let count = 0;
  for (const ch of text) {
    if (count === width) break;
    end += ch.length;
    count += 1;
  }
  return text.slice(0, end);
}

/** The lines of a receipt text as a terminal prints them (printedText), control characters as spaces, trimmed. */
function printedLines(text: string): string[] {
  return printedText(text)
    .split(/\r?\n/)
    .map((l) => l.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').trim());
}
/**
 * The failing line of a ship failure as a cause string only, or undefined when the outcome counts no attempt or no line
 * qualifies: the text a terminal prints (printedText), then per line control characters as spaces,
 * normalised as effort causes are, cut to 160 code points and encoded, so the line only tells two failures apart and can
 * never form a sentinel.
 */
function failingLine(text: string, outcome: ShipOutcomeClass, sentinel: RegExp): string | undefined {
  const at = FAILING_LINE_AT[outcome];
  if (!at) return undefined;
  const line = printedLines(text).find((l) => (at === 'gate' ? sentinel.test(l) : isFailingLine(l)));
  return line === undefined ? undefined : encodeUntrusted(firstCodePoints(normaliseCause(line), FAILING_LINE_WIDTH));
}

const FAILURE_TEXT_WIDTH = 500;

/**
 * The line a sentinel rule matched, for a stop to quote (card T0-SHIP-FAILURE-TEXT): read as `failingLine` reads a line,
 * never normalised, decoded for each escape `encodeUntrusted` writes in one pass, cut to 500 code points and encoded again, so text
 * the ship path already encoded is unchanged and no bracket remains.
 */
function failureText(text: string, sentinel: RegExp): string | undefined {
  const line = printedLines(text).find((l) => sentinel.test(l));
  if (line === undefined) return undefined;
  // Decoded before the cut, so an escape at the 500th code point is never split into a stray `%` (R3 decision 1 F1).
  const decoded = line.replace(/%(25|5B|5D)/g, (_, code: string) => (code === '25' ? '%' : code === '5B' ? '[' : ']'));
  return encodeUntrusted(firstCodePoints(decoded, FAILURE_TEXT_WIDTH));
}

/** The leg names of the scaffold's saga (`$sagaLegs` of task.ps1), matched exactly. */
const SAGA_LEGS: readonly string[] = ['card-check', 'DoD', 'verify', 'commit', 'scope-gate', 'budget-gate', 'license-gate', 'leak-gate', 'push+PR', 'R3-review', 'CI-gate', 'merge', 'local-merge'];

/** The legs whose class is read from throw text, and that class (card T0-SHIP-SAGA-LEG R2). */
const LEG_CLASS: Record<string, ShipOutcomeClass> = { DoD: 'dod-failed', verify: 'verify-failed', 'license-gate': 'license-blocked', 'leak-gate': 'secrets-blocked' };
const LEG_BOUND = new Set<ShipOutcomeClass>(Object.values(LEG_CLASS));

/**
 * The scaffold's saga report, read from the last line holding `[SAGA-FAIL]` once trimmed: the leg it names when it reads
 * `[SAGA-FAIL] <leg>` or `[SAGA-FAIL] <leg> (= first pending leg)`, `other` for a between-legs failure
 * `[SAGA-FAIL] <operation>; first pending leg after it = <leg>`, and undefined for any other line or none (card T0-SHIP-SAGA-LEG R1).
 */
function sagaReport(text: string): string | undefined {
  const last = text
    .split(/\r?\n/)
    .filter((l) => l.includes('[SAGA-FAIL]'))
    .at(-1)
    ?.trim();
  if (last === undefined) return undefined;
  const leg = /^\[SAGA-FAIL\] (\S+)(?: \(= first pending leg\))?$/.exec(last)?.[1];
  if (leg !== undefined && SAGA_LEGS.includes(leg)) return leg;
  const after = /^\[SAGA-FAIL\] .+; first pending leg after it = (\S+)$/.exec(last)?.[1];
  return after !== undefined && SAGA_LEGS.includes(after) ? 'other' : undefined;
}

export function classifyShipOutput(receipt: ExecReceipt): ShipResult {
  const text = `${receipt.stdout}\n${receipt.stderr}`;
  const sentinels = [...new Set([...text.matchAll(/\[[A-Z0-9-]+\]/g)].map((m) => m[0]))];
  const resume = text.match(/\[SAGA-RESUME\]\s*(.+)/)?.[1]?.trim();
  const pr = text.match(/(?:PR|pull request)\s*#(\d+)/i)?.[1];
  // A failed account lookup of the github ship (card T0-SHIP-AUTH-EXIT-CODE) decides before every other rule, whatever the
  // exit code, a timeout, gh's own words (`gh auth login` included) or another sentinel beside it. The path prints it before
  // any other step, so no other sentinel or effect can be beside it there.
  if (GH_UNAVAILABLE.test(text)) {
    const quoted = failureText(text, GH_UNAVAILABLE);
    return { outcome: 'pr-failed', receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: `sentinel ${GH_UNAVAILABLE.source}`, ...(quoted !== undefined ? { failureText: quoted } : {}) };
  }
  // A push, PR create or merge that timed out or ended without an exit code may have taken effect (card T0-SHIP-TIMEOUT): that
  // line decides before every other rule but the account-lookup rule above, whatever the exit code, a whole-receipt timeout or
  // another sentinel beside it.
  const unknown = text.split(/\r?\n/).find((l) => l.includes('[SHIP-EFFECT-UNKNOWN]'));
  if (unknown !== undefined) return { outcome: 'effect-unknown', receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: unknown };
  // The merge contract is the adapter's [SAGA-DONE] sentinel beside no failure marker, never a word of the output (card
  // T0-EXIT-ZERO-NOT-MERGED). Every other exit 0 that was read as merged before it ([SAGA-DONE] or a merge word, no sentinel,
  // or no [SAGA-FAIL]) is merge-unconfirmed and verified: a failure class would send a PR that did merge back into repair
  // (R3 decision 1 F2, T0-EXIT-ZERO-NOT-MERGED-3). The words only route a receipt to verification; a receipt read as a failure keeps its class.
  if (receipt.exitCode === 0 && !receipt.timedOut) {
    const failed = sentinels.includes('[SAGA-FAIL]') || sentinels.some((s) => SENTINEL_MAP.some(([re]) => re.test(s)));
    if (sentinels.includes('[SAGA-DONE]') && !failed) return { outcome: 'merged', receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: 'ship exited 0 with [SAGA-DONE], the merge contract' };
    if (/\[SAGA-DONE\]|merged_pr=|MERGED|合并/.test(text) || sentinels.length === 0 || !/\[SAGA-FAIL\]/.test(text)) {
      return { outcome: 'merge-unconfirmed', receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: sentinels.includes('[SAGA-DONE]') ? 'exit 0 with [SAGA-DONE] beside a failure marker; the card machine reconciles the merge' : "exit 0 without the adapter's merge contract ([SAGA-DONE]); the card machine reconciles the merge" };
    }
  }
  if (receipt.timedOut) return { outcome: 'unclassified', receipt, sentinels, resumeCommand: resume, detail: 'ship timed out; reconcile before retry' };
  // The scaffold's saga report names the leg that failed (card T0-SHIP-SAGA-LEG): a leg-bound leg decides its class, and any
  // other leg or a between-legs failure keeps the four leg-bound text rules from deciding.
  const report = sagaReport(text);
  if (report !== undefined && Object.hasOwn(LEG_CLASS, report)) {
    const cls = LEG_CLASS[report]!;
    const rule = SENTINEL_MAP.find(([re, c]) => c === cls && re.test(text));
    if (rule === undefined) return { outcome: cls, receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: `saga leg ${report}` };
    const detail = `sentinel ${rule[0].source.split('|')[0]}`;
    const line = failingLine(text, cls, rule[0]);
    const quoted = failureText(text, rule[0]);
    return { outcome: cls, receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: line === undefined ? detail : `${detail}; failing line: ${line}`, ...(quoted !== undefined ? { failureText: quoted } : {}) };
  }
  for (const [re, cls] of SENTINEL_MAP) {
    if (report !== undefined && LEG_BOUND.has(cls)) continue;
    if (!re.test(text)) continue;
    const detail = `sentinel ${re.source.split('|')[0]}`;
    const line = failingLine(text, cls, re);
    const quoted = failureText(text, re);
    return { outcome: cls, receipt, sentinels, resumeCommand: resume, prNumber: pr ? Number(pr) : undefined, detail: line === undefined ? detail : `${detail}; failing line: ${line}`, ...(quoted !== undefined ? { failureText: quoted } : {}) };
  }
  return { outcome: 'unclassified', receipt, sentinels, resumeCommand: resume, detail: `exit ${receipt.exitCode} with no known sentinel; STOP/tool with diagnostics` };
}

/** The pwsh argv that runs one phase of `task.ps1`; the order is a contract with the script. */
export function taskPs1Args(script: string, cardId: string, phase: 'start' | 'red' | 'ship' | 'cleanup', extra: string[] = []): string[] {
  return ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-TaskId', cardId, '-Phase', phase, ...extra];
}

export interface ScaffoldShipOptions {
  mainRoot: string;
  worktreeRoot: string;
  runner?: SyncRunner;
  pwsh?: string;
}

/** The merge token file of a card, under the git common dir of the main checkout; both ship paths write and read it here. */
export function mergeTokenPath(mainRoot: string, cardId: string): string {
  return path.join(mainRoot, '.git', 'scaffold-merged', cardId);
}

/** The merge token text: the merged head, the pull request number or the merge commit, and the time, with no final line feed. */
export function formatMergeToken(token: { tip: string; utc: string } & ({ mergedPr: number } | { merged: string })): string {
  return `tip=${token.tip}\n${'mergedPr' in token ? `merged_pr=#${token.mergedPr}` : `merged=${token.merged}`}\nutc=${token.utc}`;
}

/** The fields of a card's merge token file, or undefined when the file is absent; a read error is thrown. */
export function readMergeTokenFile(mainRoot: string, cardId: string): { tip?: string; mergedPr?: number; merged?: string; utc?: string } | undefined {
  const file = mergeTokenPath(mainRoot, cardId);
  if (!existsSync(file)) return undefined;
  const out: { tip?: string; mergedPr?: number; merged?: string; utc?: string } = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const [k, v] = line.split('=', 2);
    if (!k || v === undefined) continue;
    if (k === 'tip') out.tip = v.trim();
    else if (k === 'merged_pr') out.mergedPr = Number(v.replace('#', '').trim());
    else if (k === 'merged') out.merged = v.trim();
    else if (k === 'utc') out.utc = v.trim();
  }
  return out;
}

/** Reads `<worktree>/.review/<card id, each / and \ as ->.json`: the file, and its text and parsed verdict when it exists; a text that is not JSON has no verdict. */
export function readVerdictFile(worktree: string, cardId: string): { verdict?: Verdict; raw?: string; file: string } {
  const file = path.join(worktree, '.review', `${cardId.replace(/[\\/]/g, '-')}.json`);
  if (!existsSync(file)) return { file };
  const raw = readFileSync(file, 'utf8');
  try {
    return { verdict: parseVerdictDocument(JSON.parse(raw)), raw, file };
  } catch {
    return { raw, file };
  }
}

/** Drives the claude-devops-scaffold `scripts/task.ps1` contract from the main checkout. */
export class ScaffoldShipPath implements ShipPath {
  readonly name = 'scaffold:task.ps1';
  private readonly opts: ScaffoldShipOptions;
  private readonly runner: SyncRunner;

  constructor(opts: ScaffoldShipOptions) {
    this.opts = opts;
    this.runner = opts.runner ?? runSync;
  }

  private script(): string {
    return path.join(this.opts.mainRoot, 'scripts', 'task.ps1');
  }

  phase(cardId: string, phase: 'start' | 'red' | 'ship' | 'cleanup', extra: string[] = [], timeoutMs = 60 * 60 * 1000): ExecReceipt {
    return this.runner(this.opts.pwsh ?? 'pwsh', taskPs1Args(this.script(), cardId, phase, extra), { cwd: this.opts.mainRoot, timeoutMs, killTree: true });
  }

  ship(req: ShipRequest): ShipResult {
    const extra: string[] = [];
    if (req.base) extra.push('-Base', req.base);
    if (req.mode === 'local') extra.push('-Local');
    if (req.skipRed && this.acceptsSkipRed()) extra.push('-SkipRed');
    if (req.noAutoMerge) extra.push('-NoAutoMerge');
    const receipt = this.phase(req.cardId, 'ship', extra, req.timeoutMs);
    return classifyShipOutput(receipt);
  }

  /** True when `task.ps1` cannot be read, as before card T0-SHIP-SKIPRED-DECLARED; else whether its parameter block declares `$SkipRed`. */
  private acceptsSkipRed(): boolean {
    let text: string;
    try {
      text = readFileSync(this.script(), 'utf8');
    } catch {
      return true;
    }
    // Each line is cut at its first `#`. The block runs from the first `param(` line to the first line of only `)`, or to the end.
    // `\s` matches a byte order mark (U+FEFF), so a BOM before `param(` changes nothing.
    const lines = text.split(/\r?\n/).map((line) => line.split('#')[0]!);
    const open = lines.findIndex((line) => /^\s*param\(/i.test(line));
    if (open < 0) return false;
    const close = /\)\s*$/.test(lines[open]!) ? open : lines.findIndex((line, i) => i > open && /^\s*\)\s*$/.test(line));
    return lines.slice(open, close < 0 ? undefined : close + 1).some((line) => /\$SkipRed(?![A-Za-z0-9_])/i.test(line));
  }

  worktreePath(cardId: string): string {
    return cardWorktreePath(this.opts.worktreeRoot, cardId);
  }

  readVerdict(cardId: string): { verdict?: Verdict; raw?: string; file?: string; rounds?: number } {
    const roundsFile = path.join(this.worktreePath(cardId), '.review', `${cardId.replace(/[\\/]/g, '-')}.rounds`);
    let rounds: number | undefined;
    if (existsSync(roundsFile)) {
      const n = Number(readFileSync(roundsFile, 'utf8').trim());
      if (Number.isFinite(n)) rounds = n;
    }
    return { ...readVerdictFile(this.worktreePath(cardId), cardId), rounds };
  }

  readRedReceipt(cardId: string): { taskId: string; sha: string; dodExit: number; phase: string } | undefined {
    const file = path.join(this.worktreePath(cardId), '.review', `${cardId}.red`);
    if (!existsSync(file)) return undefined;
    try {
      return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      return undefined;
    }
  }

  readMergeToken(cardId: string): { tip?: string; mergedPr?: number; merged?: string; utc?: string } | undefined {
    return readMergeTokenFile(this.opts.mainRoot, cardId);
  }
}

/** A dry-run path for qualification fixtures: records requests and returns scripted outcomes. */
export class DryRunShipPath implements ShipPath {
  readonly name = 'dry-run';
  readonly requests: ShipRequest[] = [];
  private readonly outcomes: ShipOutcomeClass[];
  private verdict: Verdict | undefined;

  constructor(outcomes: ShipOutcomeClass[] = ['merged'], verdict?: Verdict) {
    this.outcomes = outcomes;
    this.verdict = verdict;
  }

  ship(req: ShipRequest): ShipResult {
    this.requests.push(req);
    const outcome = this.outcomes[Math.min(this.requests.length - 1, this.outcomes.length - 1)] ?? 'merged';
    const now = new Date().toISOString();
    // A merged dry-run prints the merge contract, so its receipt classifies as merged again; merge-unconfirmed exits 0 without it.
    const receipt: ExecReceipt = { command: 'dry-run', args: [req.cardId], cwd: '', exitCode: outcome === 'merged' || outcome === 'merge-unconfirmed' ? 0 : 1, signal: null, timedOut: false, stdout: outcome === 'merged' ? '[SAGA-DONE] merged' : outcome, stderr: '', startedAt: now, finishedAt: now, durationMs: 0, outputSha256: '' };
    return { outcome, receipt, sentinels: [], detail: `dry-run outcome ${outcome}` };
  }

  /** Fixture semantics: the scripted reviewer reviewed exactly the candidate that was shipped last. */
  readVerdict(): { verdict?: Verdict } {
    if (!this.verdict) return {};
    const last = this.requests[this.requests.length - 1];
    return { verdict: last?.candidateSha ? { ...this.verdict, sha: last.candidateSha } : this.verdict };
  }

  readMergeToken(): undefined {
    return undefined;
  }
}
