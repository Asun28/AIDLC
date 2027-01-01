/**
 * GitHub CLI probes (plan v5 §5 probe table).
 *
 * PR identity is retained exactly; ambiguous / retargeted / closed-unmerged is never a new
 * start. Result pages are paginated. CI reruns inspect the actual attempt before repeating a
 * lost-response rerun.
 */
import { z } from 'zod';
import { detectQuotaHold } from '../core/parse-guard.ts';
import { runSync, type ExecReceipt, type SyncRunner } from './exec.ts';
import type { PrInfo } from '../core/types.ts';

export interface PrListEntry {
  number: number;
  state: 'OPEN' | 'MERGED' | 'CLOSED';
  headRefOid: string;
  baseRefName: string;
  mergedAt?: string | null;
  url?: string;
  isDraft?: boolean;
  isCrossRepository?: boolean;
}

export interface RunView {
  databaseId: number;
  attempt: number;
  status: string;
  conclusion: string | null;
  headSha: string;
  url?: string;
  jobs: Array<{ name: string; status: string; conclusion: string | null }>;
}

export interface CheckRun {
  name: string;
  status: string;
  conclusion: string | null;
  /** For a GitHub Actions job: the job id. */
  id?: number;
  /** For a GitHub Actions job: `github-actions`. */
  app?: { slug?: string } | null;
  /** For a GitHub Actions job: `https://github.com/<repository>/actions/runs/<run>/job/<job>`. */
  details_url?: string | null;
}
/** A check-run row of the shape `CheckRun` declares (card T0-CHECK-RUN-LIST-COMPLETE); other keys are allowed and kept. */
const CheckRunSchema = z.object({ name: z.string(), status: z.string(), conclusion: z.string().nullable(), id: z.number().optional(), app: z.object({ slug: z.string().optional() }).nullable().optional(), details_url: z.string().nullable().optional() });

/** One step of a GitHub Actions job record. */
export interface JobStep {
  number: number;
  name?: string;
  conclusion: string | null;
  started_at?: string | null;
  completed_at?: string | null;
}

function isJobStep(value: unknown): value is JobStep {
  if (value === null || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  // A time is present as a string or null (T0-CI-RED-LOGS-BOUNDS: an absent key is a malformed step).
  const time = (t: unknown) => t === null || typeof t === 'string';
  return typeof s['number'] === 'number' && Number.isFinite(s['number']) && (s['conclusion'] === null || typeof s['conclusion'] === 'string') && time(s['started_at']) && time(s['completed_at']) && (s['name'] === undefined || typeof s['name'] === 'string');
}

/** The values GitHub defines for a PR's `mergeable` and `mergeStateStatus` (T0-SHIP-MERGE-REFUSED). */
export const MERGEABLE = ['MERGEABLE', 'CONFLICTING', 'UNKNOWN'] as const;
export type Mergeable = (typeof MERGEABLE)[number];
export const MERGE_STATE_STATUS = ['BEHIND', 'BLOCKED', 'CLEAN', 'DIRTY', 'DRAFT', 'HAS_HOOKS', 'UNKNOWN', 'UNSTABLE'] as const;
export type MergeStateStatus = (typeof MERGE_STATE_STATUS)[number];

/** One page of `GET /repos/<repo>/issues` (card T1-REVIEW-FOLLOWUP-CORE): a pull request carries `pull_request`; an issue without a body has null. */
const IssuePageSchema = z.array(z.object({ number: z.number().positive().refine(Number.isSafeInteger, 'not a safe integer'), body: z.string().nullable(), pull_request: z.unknown().optional() }));
const ISSUES_PER_PAGE = 100;
/** The pages `issuesWithLabel` reads before it throws rather than return a partial list. */
const ISSUE_PAGES_MAX = 1000;
export interface IssueEntry {
  number: number;
  body: string;
}

/** The fields of a `PrListEntry` that both listing calls ask for. */
const PR_LIST_FIELDS = 'number,state,headRefOid,baseRefName,mergedAt,url,isDraft,isCrossRepository';

const isHttpDate = (v: string): boolean => / \d{4} /.test(v) && new Date(v).toUTCString() === v;
const isCount = (v: string): boolean => /^\d{1,15}$/.test(v);
/** The response headers `account` may return, by lower-case name, each with the check of its value. */
const ACCOUNT_HEADERS = new Map([['date', isHttpDate], ['retry-after', (v: string) => isCount(v) || isHttpDate(v)], ['x-ratelimit-remaining', isCount], ['x-ratelimit-reset', isCount]]);
/** `headers` holds each value as GitHub sent it, by lower-case name; equal values that gh joined with `, ` stand once, and an absent header has no key. */
type AccountHttp = { status: number; headers: Record<string, string> };
/**
 * Reads the output of `gh api user -q .login -i`, in which gh ends the status line with LF and each header with CRLF. The first
 * line of the body is the login only when gh exited 0 (`answered`). Undefined for a second response (status line,
 * zero or more headers, empty line: the form of the first) anywhere in the body, a malformed or contradicting limit header, any other form, and an answered call without a login.
 */
function readAccountResponse(stdout: string, answered: boolean): { login?: string; http: AccountHttp } | undefined {
  const [, status, block = '', body = ''] = /^HTTP\/\d\.\d ([2-5]\d\d)(?: [^\r\n]*)?\r?\n((?:[^\r\n]+\r?\n)*)\r?\n([^]*)$/.exec(stdout) ?? [];
  if (status === undefined || /HTTP\/\d(?:\.\d)? [1-5]\d\d(?: [^\r\n]*)?\r?\n(?:[\w!#$%&'*+.^`|~-]+:[^\r\n]*\r?\n)*\r?\n/.test(body)) return undefined;
  const headers: Record<string, string> = {};
  for (const line of block.split(/\r?\n/).slice(0, -1)) {
    const [, name = '', value = ''] = /^([\w!#$%&'*+.^`|~-]+):[ \t]*([^\r\n]*?)(?:, \2)*[ \t]*$/.exec(line) ?? [];
    const key = name.toLowerCase();
    const valid = ACCOUNT_HEADERS.get(key);
    if (!key || (valid && (!valid(value) || (headers[key] ?? value) !== value))) return undefined;
    if (valid) headers[key] = value;
  }
  const login = answered ? /^([\w-]+)(?:\r?\n|$)/.exec(body)?.[1] : undefined;
  return answered && login === undefined ? undefined : { login, http: { status: Number(status), headers } };
}

/** The request limit that stopped the lookup; `unspecified` when GitHub does not say which. */
type AccountLimit = 'primary' | 'secondary' | 'unspecified';
/**
 * The request limit behind a lookup that ended with exit 1, or undefined when no listed form names one. It reads the status and two headers of `http`, and of `stderr` only
 * the first line that starts with `gh: `, in the three forms below. Any other message is a refusal, whatever the headers hold; only a 429 is a limit by its status.
 */
function accountLimit(http: AccountHttp | undefined, stderr: string): AccountLimit | undefined {
  const byStatus = http !== undefined && http.status < 500 && detectQuotaHold(undefined, http.status).hold; // 429: src/core/parse-guard.ts owns the quota statuses
  if (http === undefined || (http.status !== 403 && !byStatus)) return undefined;
  const line = stderr.split(/\r?\n/).find((l) => l.startsWith('gh: ')) ?? '';
  const says = (words: string): boolean => line.startsWith(`gh: ${words}`) && line.endsWith(` (HTTP ${http.status})`);
  if (says('API rate limit exceeded')) return 'primary';
  if (says('You have exceeded a secondary rate limit')) return 'secondary';
  const { 'x-ratelimit-remaining': remaining = '1', 'retry-after': retry = '0' } = line === `gh: HTTP ${http.status}` ? http.headers : {}; // gh found no message in the response
  return Number(remaining) === 0 ? 'primary' : byStatus || Number(retry) !== 0 ? 'unspecified' : undefined;
}

export class GhProbe {
  readonly runner: SyncRunner;

  constructor(runner: SyncRunner = runSync) {
    this.runner = runner;
  }

  private gh(args: string[], cwd?: string): ExecReceipt {
    return this.runner('gh', args, { cwd, timeoutMs: 120_000 });
  }

  private json<T>(args: string[], cwd?: string): T {
    const r = this.gh(args, cwd);
    // A call that timed out throws, whatever its exit code (card T0-TIMEOUT-PROBES-GH).
    if (r.exitCode !== 0 || r.timedOut) throw new GhProbeError(args, r);
    try {
      return JSON.parse(r.stdout) as T;
    } catch (err) {
      throw new GhProbeError(args, r, `malformed JSON: ${(err as Error).message}`);
    }
  }

  /** All PRs for head/base whose branch is in `repo` itself, paginated (limit 100; the full-page check counts what `gh` returned). */
  prsForBranch(repo: string, head: string, base: string, cwd?: string): PrListEntry[] {
    const limit = 100;
    const list = this.json<PrListEntry[]>(['pr', 'list', '--repo', repo, '--state', 'all', '--head', head, '--base', base, '--json', PR_LIST_FIELDS, '--limit', String(limit)], cwd);
    if (list.length >= limit) {
      // Full page: use a search-based query to make sure nothing was cut off.
      const more = this.json<PrListEntry[]>(['pr', 'list', '--repo', repo, '--state', 'all', '--search', `head:${head} base:${base}`, '--json', PR_LIST_FIELDS, '--limit', '500'], cwd);
      const seen = new Set(list.map((p) => p.number));
      for (const p of more) if (!seen.has(p.number)) list.push(p);
    }
    return list.filter((p) => p.isCrossRepository !== true);
  }

  /** Resolve the retained PR identity or report why a new start is not allowed. */
  resolvePr(repo: string, head: string, base: string, retainedNumber?: number, cwd?: string): { pr?: PrInfo; problem?: string; draft?: true } {
    const prs = this.prsForBranch(repo, head, base, cwd);
    if (retainedNumber !== undefined) {
      const view = this.prView(repo, retainedNumber, cwd);
      if (view.baseRefName && view.baseRefName !== base) return { pr: view, problem: `retained PR #${retainedNumber} retargeted to ${view.baseRefName}` };
      return { pr: view };
    }
    if (prs.length === 0) return {};
    const open = prs.filter((p) => p.state === 'OPEN');
    const merged = prs.filter((p) => p.state === 'MERGED');
    if (open.length > 1) return { problem: `multiple open PRs for ${head}: ${open.map((p) => p.number).join(',')}` };
    // `draft` marks the one open PR when it is a draft (card T1-SHIP-DRAFT-READY); no other result carries the key.
    if (open.length === 1) return open[0]!.isDraft === true ? { pr: toPrInfo(open[0]!), draft: true } : { pr: toPrInfo(open[0]!) };
    if (merged.length === 1) return { pr: toPrInfo(merged[0]!) };
    if (merged.length > 1) return { problem: `multiple merged PRs for ${head}` };
    return { pr: toPrInfo(prs[0]!), problem: `PR #${prs[0]!.number} for ${head} is closed without merge; not a new start` };
  }

  prView(repo: string, number: number, cwd?: string): PrInfo {
    return this.prViewDraft(repo, number, cwd).pr;
  }

  /** The one `prView` call, with `draft: true` only when the view reads `isDraft` exactly true (card T1-SHIP-RESUME-DRAFT-READY). */
  prViewDraft(repo: string, number: number, cwd?: string): { pr: PrInfo; draft?: true } {
    const v = this.json<{ number: number; state: 'OPEN' | 'MERGED' | 'CLOSED'; mergedAt?: string | null; headRefOid?: string; baseRefName?: string; mergeCommit?: { oid: string } | null; url?: string; isDraft?: unknown }>(
      ['pr', 'view', String(number), '--repo', repo, '--json', 'number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft'],
      cwd,
    );
    const pr: PrInfo = { number: v.number, url: v.url, state: v.state, headRefOid: v.headRefOid, baseRefName: v.baseRefName, mergedAt: v.mergedAt ?? undefined, mergeCommit: v.mergeCommit?.oid };
    return v.isDraft === true ? { pr, draft: true } : { pr };
  }

  /**
   * `gh pr view <pr> --json number,state,mergeCommit,headRefOid` as GitHub printed it, no field checked, so an absent field stays
   * apart from an explicit null (card T1-AUDIT-FACTS-2). Throws when gh fails or the JSON is malformed.
   */
  prFacts(repo: string, number: number, cwd?: string): Record<string, unknown> | null {
    return this.json<Record<string, unknown> | null>(['pr', 'view', String(number), '--repo', repo, '--json', 'number,state,mergeCommit,headRefOid'], cwd);
  }

  /**
   * The merge state GitHub reports for a PR (T0-SHIP-MERGE-REFUSED): `mergeable` and `mergeStateStatus` from the JSON
   * only, each kept only when it is a value GitHub defines, else undefined. Throws when gh fails or the JSON is malformed.
   */
  prMergeState(repo: string, number: number, cwd?: string): { mergeable?: Mergeable; mergeStateStatus?: MergeStateStatus } {
    const v = this.json<{ mergeable?: unknown; mergeStateStatus?: unknown } | null>(['pr', 'view', String(number), '--repo', repo, '--json', 'mergeable,mergeStateStatus'], cwd);
    const pick = <T extends string>(allowed: readonly T[], x: unknown): T | undefined => (typeof x === 'string' && (allowed as readonly string[]).includes(x) ? (x as T) : undefined);
    return { mergeable: pick(MERGEABLE, v?.mergeable), mergeStateStatus: pick(MERGE_STATE_STATUS, v?.mergeStateStatus) };
  }

  /** Whether GitHub's GraphQL `isInMergeQueue` of PR `number` is exactly true (card T0-SHIP-MERGE-QUEUE). Throws when gh fails or the JSON is malformed. */
  prInMergeQueue(repo: string, number: number, cwd?: string): boolean {
    const [owner = '', name = ''] = repo.split('/');
    const query = 'query($owner:String!,$name:String!,$number:Int!){repository(owner:$owner,name:$name){pullRequest(number:$number){isInMergeQueue}}}';
    return this.json<{ data?: { repository?: { pullRequest?: { isInMergeQueue?: unknown } } } } | null>(['api', 'graphql', '-f', `owner=${owner}`, '-f', `name=${name}`, '-F', `number=${number}`, '-f', `query=${query}`], cwd)?.data?.repository?.pullRequest?.isInMergeQueue === true;
  }

  runView(repo: string, runId: string, cwd?: string): RunView {
    return this.json<RunView>(['run', 'view', runId, '--repo', repo, '--json', 'databaseId,attempt,status,conclusion,headSha,jobs,url'], cwd);
  }

  /** Check runs for a commit (paginated, up to 50 pages like the scaffold's CI gate); a page with no `check_runs` array (card T0-CHECK-PAGE-COMPLETE), a row that is not a `CheckRun` and 50 full pages throw (card T0-CHECK-RUN-LIST-COMPLETE). */
  checkRuns(repo: string, sha: string, cwd?: string): CheckRun[] {
    const out: CheckRun[] = [];
    for (let page = 1; ; page += 1) {
      const url = `repos/${repo}/commits/${sha}/check-runs?per_page=100&page=${page}`;
      const runs: unknown = this.json<{ check_runs?: unknown } | null>(['api', url], cwd)?.check_runs;
      if (!Array.isArray(runs)) throw new Error(`gh api ${url}: no check_runs array`);
      const bad = runs.findIndex((r) => !CheckRunSchema.safeParse(r).success);
      if (bad >= 0) throw new Error(`gh api ${url}: check_runs index ${bad} is not a check-run object`);
      out.push(...runs);
      if (runs.length < 100) return out;
      if (page === 50) throw new Error(`gh api ${url}: 50 pages in a row hold 100 check runs, so the list may be partial`);
    }
  }

  /**
   * The steps of one GitHub Actions job (numbers, conclusions, times truncated to the second), or undefined when the record
   * cannot be read: the command fails, the output is not JSON, or a step is not an object with a numeric number, a string
   * or null conclusion, string or null times and a string name when it has one.
   */
  jobRecord(repo: string, jobId: string, cwd?: string): { steps: JobStep[] } | undefined {
    const r = this.gh(['api', `repos/${repo}/actions/jobs/${jobId}`], cwd);
    if (r.exitCode !== 0 || r.timedOut) return undefined;
    try {
      const steps = (JSON.parse(r.stdout) as { steps?: unknown }).steps;
      if (steps === undefined) return { steps: [] };
      return Array.isArray(steps) && steps.every(isJobStep) ? { steps } : undefined;
    } catch {
      return undefined;
    }
  }

  /** The raw log of one GitHub Actions job, or undefined when it cannot be read (expired, missing, unfinished, no access). */
  jobLog(repo: string, jobId: string, cwd?: string): string | undefined {
    const r = this.gh(['api', `repos/${repo}/actions/jobs/${jobId}/logs`], cwd);
    return r.exitCode === 0 && !r.timedOut ? r.stdout : undefined;
  }

  /**
   * Every issue that carries `label`, open or closed, in the order read; pull requests are left out. Read through the REST
   * list page by page until a page with fewer than 100 entries, because `gh issue list --label` is a search query of GitHub.
   * Throws on a failed call, on output that does not parse and after 1,000 full pages; it never returns a partial list.
   */
  issuesWithLabel(repo: string, label: string, cwd?: string): IssueEntry[] {
    const out: IssueEntry[] = [];
    for (let page = 1; page <= ISSUE_PAGES_MAX; page += 1) {
      const args = ['api', `repos/${repo}/issues?labels=${encodeURIComponent(label)}&state=all&per_page=${ISSUES_PER_PAGE}&page=${page}`];
      const r = this.gh(args, cwd);
      if (r.exitCode !== 0 || r.timedOut) throw new GhProbeError(args, r);
      let raw: unknown;
      try {
        raw = JSON.parse(r.stdout);
      } catch (err) {
        throw new GhProbeError(args, r, `malformed JSON: ${(err as Error).message}`);
      }
      const parsed = IssuePageSchema.safeParse(raw);
      if (!parsed.success) throw new GhProbeError(args, r, `unexpected issue list: ${parsed.error.message}`);
      for (const i of parsed.data) if (i.pull_request === undefined) out.push({ number: i.number, body: i.body ?? '' });
      if (parsed.data.length < ISSUES_PER_PAGE) return out;
    }
    throw new Error(`issues of ${repo} with the label ${label}: ${ISSUE_PAGES_MAX} pages in a row hold ${ISSUES_PER_PAGE} entries, so the list may be partial`);
  }

  /** Creates (or updates) `label` and makes no other call; throws, naming the call, when it fails. */
  ensureLabel(repo: string, label: string, cwd?: string): void {
    const labelArgs = ['label', 'create', label, '--repo', repo, '--force', '--description', 'aidlc review follow-ups'];
    const l = this.gh(labelArgs, cwd);
    if (l.exitCode !== 0 || l.timedOut) throw new GhProbeError(labelArgs, l);
  }

  /**
   * Creates an issue with `label` and `body` on stdin and makes no other call; returns the issue number from the URL gh
   * prints last. Throws, naming the call, on a failed call or stdout whose last line is not an issue URL of `repo`.
   */
  submitIssue(repo: string, title: string, body: string, label: string, cwd?: string): number {
    const issueArgs = ['issue', 'create', '--repo', repo, '--title', title, '--label', label, '--body-file', '-'];
    const r = this.runner('gh', issueArgs, { cwd, timeoutMs: 120_000, input: body });
    if (r.exitCode !== 0 || r.timedOut) throw new GhProbeError(issueArgs, r);
    const last = r.stdout.trimEnd().split('\n').pop()?.trim() ?? '';
    const m = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)$/.exec(last);
    if (!m || m[1]!.toLowerCase() !== repo.toLowerCase()) throw new GhProbeError(issueArgs, r, `no issue URL of ${repo} on the last line of stdout`);
    return Number(m[2]);
  }

  login(cwd?: string): string | undefined {
    return this.account(cwd).login;
  }

  /**
   * One `gh api user -q .login` call: `login` as `GhProbe.login` returns it, and `unavailable`, the reason, for a call
   * that gave no login and is neither of the two answers below. Exit code 4, the code gh gives a command that requires
   * authentication, sets neither field, timed out or not (card T0-SHIP-AUTH-EXIT-CODE). So does exit 1, not timed out,
   * with a stderr line (one CR before its LF removed) that matches `^gh: .* \(HTTP 401\)$`, the answer to a token GitHub
   * rejects (card T0-SHIP-AUTH-HTTP-401). The rule reads the HTTP status, not gh's words. A call that timed out gives no
   * login, whatever its exit code (card T0-TIMEOUT-SHIP-READS).
   * `withHeaders` adds `-i` to this call: `http` holds the status and limit headers, also of a failed response. It is absent when the
   * call timed out or its output is refused. `unavailable` then leaves out stderr, which can hold response text. `limit` stands
   * beside `unavailable` when `accountLimit` finds a request limit, and a status 401 is a rejected token too.
   */
  account(cwd?: string, withHeaders = false): { login?: string; unavailable?: string; http?: AccountHttp; limit?: AccountLimit } {
    const r = this.runner('gh', ['api', 'user', '-q', '.login', ...(withHeaders ? ['-i'] : [])], { cwd, timeoutMs: 60_000, env: { ...process.env, GH_TOKEN: '', GITHUB_TOKEN: '' } });
    const response = withHeaders && !r.timedOut ? readAccountResponse(r.stdout, r.exitCode === 0) : undefined;
    const login = withHeaders ? response?.login : r.exitCode === 0 && !r.timedOut ? r.stdout.trim() : undefined;
    const http = response && { http: response.http };
    const limit = r.exitCode === 1 ? accountLimit(http?.http, r.stderr) : undefined; // before `rejected`: a later line for HTTP 401 hides no limit
    const rejected = r.exitCode === 1 && !r.timedOut && !limit && (http?.http.status === 401 || r.stderr.split(/\r?\n/).some((line) => /^gh: .* \(HTTP 401\)$/.test(line)));
    if (login || r.exitCode === 4 || rejected) return { login, ...http };
    const unavailable = r.timedOut ? 'timed out after 60000 ms' : r.exitCode === null ? 'ended without an exit code' : r.exitCode === 0 ? 'exit 0 with no login' : `exit ${r.exitCode}${withHeaders ? '' : `: ${r.stderr}`}`;
    return { login, unavailable: `gh api user ${unavailable}`, ...http, ...(limit && { limit }) };
  }
}

function toPrInfo(p: PrListEntry): PrInfo {
  return { number: p.number, url: p.url, state: p.state, headRefOid: p.headRefOid, baseRefName: p.baseRefName, mergedAt: p.mergedAt ?? undefined };
}

export class GhProbeError extends Error {
  readonly receipt: ExecReceipt;
  constructor(args: string[], receipt: ExecReceipt, extra?: string) {
    super(`gh ${args.join(' ')} failed (exit ${receipt.exitCode}): ${extra ?? receipt.stderr.trim() ?? receipt.stdout.trim()}`);
    this.receipt = receipt;
  }
}
