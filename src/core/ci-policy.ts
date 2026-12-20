/**
 * CI policy (plan v5 R22-R24, Q7).
 *
 * Diagnose before rerunning: a red secret or security scan is STOP/risk and never reruns; a code
 * defect goes back to BUILD with a new candidate; only a
 * justified transient failure earns one same-origin rerun per run/attempt/candidate. The
 * rerun identity is persisted before the request, and a queued/running/completed rerun
 * consumes the allowance even when its request response was lost.
 */
import { MAX_CI_TRANSIENT_RERUNS, type CiFailureClass, type CiLedger } from './types.ts';

const TRANSIENT_PATTERNS: RegExp[] = [
  /ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENETUNREACH|socket hang up/i,
  /connection (?:reset|refused|timed out)/i,
  /rate limit|429 Too Many Requests|503 Service Unavailable|502 Bad Gateway/i,
  /The hosted runner .* lost communication|runner has received a shutdown signal|The operation was canceled/i,
  /No space left on device/i,
  /Unable to (?:download|resolve) (?:action|artifact)|Failed to (?:download|restore) cache/i,
  /npm ERR! (?:network|fetch failed)|ERR_PNPM_FETCH|ECONNABORTED/i,
  /Could not resolve host|Temporary failure in name resolution/i,
  /timed out waiting for|exceeded the maximum execution time/i,
  /flaky|retry(?:ing)? in \d+/i,
];

const CODE_DEFECT_PATTERNS: RegExp[] = [
  /AssertionError|assert(?:ion)? failed|expected .* (?:to|but) (?:be|equal|received)/i,
  /FAIL(?:ED)?\s+(?:tests?|suites?)|\d+ (?:failed|failing)/i,
  /error TS\d+|SyntaxError|ReferenceError|TypeError|NullPointerException|IndexError|KeyError/i,
  /compilation failed|cannot find (?:module|symbol|name)|undefined reference/i,
  /lint(?:ing)? (?:error|failed)|ruff|eslint .*error/i,
  /test(?:s)? (?:did not|didn't) pass|exit code 1/i,
  /Traceback \(most recent call last\)/,
];

export interface CiJob {
  name: string;
  conclusion?: string | null;
  status?: string | null;
  logExcerpt?: string;
  /** This record wraps a complete receipt rather than representing an independent job. */
  aggregate?: boolean;
}

/** Check-run names that are secret or security scans: a red one is `security`, never rerun, STOP/risk. */
export const SECURITY_CHECK_NAME = /gitleaks|secret[-_ ]?scan|security/i;

/** Raw scanner output (gitleaks) for `aidlc ci classify --log`. */
const SECURITY_PATTERNS: RegExp[] = [/leaks found: \d+/i, /^\s*RuleID:\s*\S+/m];

/** Decode a name the GitHub ship path encoded for its gate lines. */
function decodeCheckName(name: string): string {
  return name.replace(/%5B/gi, '[').replace(/%5D/gi, ']').replace(/%25/g, '%');
}

const isFailure = (conclusion: string | null | undefined): boolean => Boolean(conclusion) && !['success', 'neutral', 'skipped'].includes(String(conclusion).toLowerCase());

const CONCLUSION = 'success|failure|neutral|cancelled|skipped|timed_out|action_required|stale|startup_failure|pending|queued|in_progress|null';
/** The only legacy form parsed: plain name=conclusion pairs whose names carry neither commas nor equals signs. */
const LEGACY_LINE = new RegExp('^\\[CI-GATE-RED\\]\\s+([^,=]+=(?:' + CONCLUSION + ')(?:,[^,=]+=(?:' + CONCLUSION + '))*)\\s*$', 'i');
const RED_CONCLUSION = /=(?:failure|timed_out|cancelled|action_required|stale|startup_failure)(?:,|\s*$)/i;
const GATE_LINE = /^\[CI-GATE-(?:RED|TIMEOUT|WAIT|STEP)\]/;

/** The job steps GitHub runs itself: the default of `ci.transientSteps` (card T0-CI-RERUN-STRUCTURED). */
export const DEFAULT_TRANSIENT_STEPS: readonly string[] = ['Set up job', 'Complete job'];

/**
 * The steps of a secret or security scan job that install the scanner before its scan: the default of `ci.scanSetupSteps`, the
 * install step of the shipped `security-scanners.yml` (card T0-SCAN-SETUP-STEP). A scan check red at one of them did not scan.
 */
export const DEFAULT_SCAN_SETUP_STEPS: readonly string[] = ['Install gitleaks (pinned version, checksum verified)'];

/** The failed step a `[CI-GATE-STEP]` line names for a check, or null when the job record places none. */
interface GateStep {
  check: string;
  step: { name: string; conclusion: string } | null;
}
const JSON_PAYLOAD = /^\[CI-GATE-(?:RED|TIMEOUT)\][^\[]*(\[[\s\S]*\])\s*$/;

interface GateRead {
  /** Checks from every structured gate line (JSON, or plain legacy pairs), decoded. */
  checks: CiJob[];
  /** Every explicit red check, including required skipped/neutral checks, and failed timeout checks. */
  redChecks: CiJob[];
  structured: boolean;
  /** Red gate lines in a pair-like form that cannot be parsed safely: never a name, never a rerun. */
  ambiguousRed: string[];
  unresolvedRed: boolean;
  /** The text left for the log patterns: wait lines and gate payloads removed, scaffold text kept. */
  log: string;
  /** The `[CI-GATE-STEP]` lines, decoded: the structured evidence of a transient failure. */
  steps: GateStep[];
  /**
   * A `[CI-GATE-RED]` or `[CI-GATE-STEP]` line in another form than the GitHub ship path prints, or a `[CI-GATE-TIMEOUT]` line:
   * no scan setup exemption is read from such text, whatever check the line names (card T0-SCAN-SETUP-STEP-2).
   */
  foreignGate: boolean;
}

/**
 * Split the gate lines of a ship receipt from its log text. The GitHub ship path reports check runs as
 * `[CI-GATE-RED] [{name, conclusion}]` and `[CI-GATE-TIMEOUT] N pending checks: [...]`, names JSON-encoded with brackets
 * escaped, so a name with newlines, Unicode line separators, commas, conclusion words or sentinel-like text survives;
 * every such line counts. Plain `name=conclusion` pairs are read too; a red pair-like line that cannot be parsed is
 * kept aside to fail closed. Wait lines and structured payloads never reach the log patterns, so a check name is
 * never evidence of a transient or code failure; scaffold text after a sentinel keeps its log classification.
 */
function readGate(text: string): GateRead {
  const checks: CiJob[] = [];
  const redChecks: CiJob[] = [];
  const ambiguousRed: string[] = [];
  const log: string[] = [];
  const steps: GateStep[] = [];
  let foreignGate = false;
  let structured = false;
  let unresolvedRed = false;
  for (const line of text.split(/\r?\n/)) {
    const start = checks.length;
    if (!GATE_LINE.test(line)) {
      log.push(line);
      continue;
    }
    if (line.startsWith('[CI-GATE-WAIT]')) continue;
    if (line.startsWith('[CI-GATE-TIMEOUT]') || (line.startsWith('[CI-GATE-RED]') && !isPrintedRed(line.slice('[CI-GATE-RED]'.length)))) foreignGate = true;
    // A step line is structured evidence and never log text; one that does not parse is no transient evidence. A step line
    // in another form than the ship path prints denies every scan setup exemption (card T0-SCAN-SETUP-STEP-2).
    if (line.startsWith('[CI-GATE-STEP]')) {
      const payload = line.slice('[CI-GATE-STEP]'.length);
      const step = readStep(payload);
      if (step) steps.push(step);
      if (!isPrintedStep(payload)) foreignGate = true;
      continue;
    }
    const m = line.match(JSON_PAYLOAD);
    if (m) {
      try {
        const parsed: unknown = JSON.parse(m[1]!);
        if (Array.isArray(parsed)) {
          structured = true;
          const redLine = line.startsWith('[CI-GATE-RED]');
          if ((redLine && !parsed.length) || parsed.some((c) => typeof c !== 'object' || c === null || typeof c.name !== 'string' || !c.name.trim() || (typeof c.conclusion !== 'string' && (redLine || c.conclusion !== null)))) unresolvedRed = true;
          for (const c of parsed) if (typeof c === 'object' && c !== null && 'name' in c) checks.push({ name: decodeCheckName(String((c as { name: unknown }).name)), conclusion: (c as { conclusion?: unknown }).conclusion == null ? null : String((c as { conclusion?: unknown }).conclusion) });
          redChecks.push(...checks.slice(start).filter((c) => line.startsWith('[CI-GATE-RED]') || isFailure(c.conclusion)));
          continue;
        }
      } catch {
        /* not JSON */
      }
    }
    if (line.startsWith('[CI-GATE-RED]')) {
      const legacy = line.match(LEGACY_LINE);
      if (legacy) {
        for (const pair of legacy[1]!.split(',')) {
          const at = pair.lastIndexOf('=');
          checks.push({ name: pair.slice(0, at).trim(), conclusion: pair.slice(at + 1).trim().toLowerCase() });
        }
        if (checks.slice(start).some((c) => !c.name)) unresolvedRed = true;
        redChecks.push(...checks.slice(start));
        continue;
      }
      unresolvedRed = true;
      if (RED_CONCLUSION.test(line)) {
        ambiguousRed.push(line);
        continue;
      }
    }
    if (line.startsWith('[CI-GATE-TIMEOUT]')) unresolvedRed = true;
    log.push(line);
  }
  return { checks, redChecks, structured, ambiguousRed, unresolvedRed, log: log.join('\n'), steps, foreignGate };
}

/**
 * Untrusted text on the ship output (check names in the gate lines, git's lines and paths from the base sync, the failing
 * line of a ship failure) travels with brackets and percent signs encoded, so it can never form a sentinel or a
 * `[SAGA-RESUME]` marker; everything else stays verbatim. `decodeCheckName` reverses it when the gate lines are read.
 */
export function encodeUntrusted(text: string): string {
  return text.replace(/%/g, '%25').replace(/\[/g, '%5B').replace(/\]/g, '%5D');
}

/** JSON with U+2028, U+2029 and `/` escaped: a gate line stays one line for every consumer, and a name never forms `runs/<id>`. */
const gateJson = (value: unknown): string => JSON.stringify(value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/\//g, '\\/');

/** The payload of a `[CI-GATE-RED]` or `[CI-GATE-TIMEOUT]` line: each run's encoded name, its conclusion, and its status while not completed. */
export function gateChecksPayload(runs: Array<{ name: string; status?: string; conclusion: string | null }>): string {
  return gateJson(runs.map((r) => ({ name: encodeUntrusted(r.name), conclusion: r.conclusion ?? null, ...(r.status && r.status !== 'completed' ? { status: r.status } : {}) })));
}

/** The payload of a `[CI-GATE-STEP]` line: the encoded check, the job id and the failed step of the job record, or null. */
export function gateStepPayload(check: string, job: string, step: { number: number; name?: string; conclusion: string | null } | null | undefined): string {
  return gateJson({ check: encodeUntrusted(check), job, step: step ? { number: step.number, name: encodeUntrusted(step.name ?? ''), conclusion: step.conclusion } : null });
}

/** A non-blank name in the encoding the ship path prints: no `[` or `]`, and every `%` one of `%25`, `%5B` and `%5D`. */
const isPrintedName = (name: unknown): name is string => typeof name === 'string' && name.trim() !== '' && encodeUntrusted(decodeCheckName(name)) === name;

/** A plain JSON object, not an array. */
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Parse a gate line payload; undefined when it is not JSON. */
function parsePayload(payload: string): unknown {
  try {
    return JSON.parse(payload);
  } catch {
    return undefined;
  }
}

/**
 * Whether a `[CI-GATE-RED]` payload is exactly what the GitHub ship path prints (`checksJson` in src/delivery/github-ship.ts):
 * a non-empty JSON array of `name` and `conclusion` (null, or a string that is not `success` in any letter case), in that
 * order, with no other or repeated key, no other spacing, names in the printed encoding (card T0-SCAN-SETUP-STEP-2). The gate
 * prints a red line only for completed check runs that did not pass, whose status `checksJson` omits, so a printed red element
 * has no `status`, whatever its value.
 */
function isPrintedRed(payload: string): boolean {
  const v = parsePayload(payload);
  if (!Array.isArray(v) || v.length === 0) return false;
  const printed: Array<{ name: string; conclusion: string | null }> = [];
  for (const c of v) {
    if (!isRecord(c) || !isPrintedName(c.name) || (c.conclusion !== null && (typeof c.conclusion !== 'string' || c.conclusion.toLowerCase() === 'success'))) return false;
    printed.push({ name: decodeCheckName(c.name), conclusion: c.conclusion });
  }
  return payload === ` ${gateChecksPayload(printed)}`;
}

/**
 * Whether a `[CI-GATE-STEP]` payload is exactly what the GitHub ship path prints (`gateStepLine` in src/delivery/github-ship.ts):
 * the JSON of `check`, `job` (a job id of digits with no leading zero, as the check run id prints) and `step` (null, or a positive integer `number`, a `name` and the
 * conclusion `failure`, since it names the first step whose conclusion is `failure`), in that order, with no other or repeated
 * key, no other spacing, names in the printed encoding. Any other form
 * denies every scan setup exemption of the text (card T0-SCAN-SETUP-STEP-2); a change to the printed form makes every red
 * scan check `security` again until this follows it.
 */
function isPrintedStep(payload: string): boolean {
  const v = parsePayload(payload);
  if (!isRecord(v) || !isPrintedName(v.check) || typeof v.job !== 'string' || !/^[1-9]\d*$/.test(v.job)) return false;
  let step: { number: number; name: string; conclusion: string } | null = null;
  if (v.step !== null) {
    if (!isRecord(v.step)) return false;
    const { number, name, conclusion } = v.step;
    if (typeof number !== 'number' || !Number.isSafeInteger(number) || number < 1 || !isPrintedName(name) || conclusion !== 'failure') return false;
    step = { number, name: decodeCheckName(name), conclusion };
  }
  return payload === ` ${gateStepPayload(decodeCheckName(v.check), v.job, step)}`;
}

/**
 * A `[CI-GATE-STEP]` payload: `{check, job, step: {number, name, conclusion} | null}`, names decoded; undefined when malformed,
 * a blank check included, since it names no check (card T0-SCAN-SETUP-STEP).
 */
function readStep(payload: string): GateStep | undefined {
  try {
    const v: unknown = JSON.parse(payload.trim());
    if (typeof v !== 'object' || v === null || typeof (v as { check?: unknown }).check !== 'string' || !(v as { check: string }).check.trim()) return undefined;
    const s = (v as { step?: unknown }).step;
    if (s === null) return { check: decodeCheckName((v as { check: string }).check), step: null };
    if (typeof s !== 'object' || s === undefined || typeof (s as { name?: unknown }).name !== 'string' || typeof (s as { conclusion?: unknown }).conclusion !== 'string') return undefined;
    return { check: decodeCheckName((v as { check: string }).check), step: { name: decodeCheckName((s as { name: string }).name), conclusion: (s as { conclusion: string }).conclusion.toLowerCase() } };
  } catch {
    return undefined;
  }
}

export interface CiClassification {
  class: CiFailureClass;
  failedJobs: string[];
  evidence: string[];
}

/**
 * The class of a red CI failure. `transient`, the one same-origin rerun, needs structured evidence for every red check (card
 * T0-CI-RERUN-STRUCTURED): its conclusion is `startup_failure`, or a `[CI-GATE-STEP]` line of the check names a failed step
 * on `transientSteps`. Log text never grants a rerun: a text-only transient is `unknown` (no rerun, STOP/ci), its matches
 * kept as evidence. Red checks include independent jobs and gate checks; only explicitly marked aggregate wrappers are excluded.
 * Security and code-defect evidence keep their precedence. A red scan check is no security hit when it failed in a step on
 * `scanSetupSteps` before its scan, read only from gate lines in the form the ship path prints (cards T0-SCAN-SETUP-STEP
 * and -2): it is then classified as any other red check is.
 */
export function classifyCiFailure(jobs: CiJob[], extraLog?: string, options: { transientSteps?: readonly string[]; scanSetupSteps?: readonly string[] } = {}): CiClassification {
  const transientSteps = options.transientSteps ?? DEFAULT_TRANSIENT_STEPS;
  const scanSetupSteps = options.scanSetupSteps ?? DEFAULT_SCAN_SETUP_STEPS;
  const failed = jobs.filter((j) => j.conclusion && !['success', 'neutral', 'skipped'].includes(j.conclusion.toLowerCase()));
  const texts = [...jobs.map((j) => ({ raw: j.logExcerpt ?? '', inspectLog: failed.includes(j) })), { raw: extraLog ?? '', inspectLog: true }];
  const evidence: string[] = [];
  /** Each hit, with the red scan check it names when it comes from a check name alone. */
  const securityHits: Array<{ hit: string; check?: string }> = [];
  // A receipt wrapper is no check record, so a hit from its name is never exempt.
  for (const j of failed) if (SECURITY_CHECK_NAME.test(j.name)) securityHits.push({ hit: j.name, check: j.aggregate === true ? undefined : j.name });
  const logs: string[] = [];
  const gateChecked: CiJob[] = [];
  const gateRecords: CiJob[] = [];
  const steps: GateStep[] = [];
  let foreignGate = false;
  let gateStructured = false;
  let unresolvedRed = false;
  for (const { raw, inspectLog } of texts) {
    const gate = readGate(raw);
    gateChecked.push(...gate.redChecks);
    gateRecords.push(...gate.checks);
    steps.push(...gate.steps);
    foreignGate ||= gate.foreignGate;
    unresolvedRed ||= gate.unresolvedRed;
    gateStructured ||= gate.structured || gate.checks.length > 0;
    for (const c of gate.checks) if (isFailure(c.conclusion) && SECURITY_CHECK_NAME.test(c.name)) securityHits.push({ hit: c.name, check: c.name });
    for (const line of gate.ambiguousRed) if (SECURITY_CHECK_NAME.test(line)) securityHits.push({ hit: `unparsed red gate line naming a scan: ${line.slice(0, 80)}` });
    if (!inspectLog) continue;
    for (const p of SECURITY_PATTERNS) {
      const m = gate.log.match(p);
      if (m) securityHits.push({ hit: m[0].trim().slice(0, 80) });
    }
    logs.push(gate.log);
  }
  let codeHits = 0;
  for (const text of logs) {
    for (const p of CODE_DEFECT_PATTERNS) {
      const m = text.match(p);
      if (m) {
        codeHits += 1;
        evidence.push(`code: ${m[0].slice(0, 80)}`);
      }
    }
    // The transient log matches stay in the evidence and grant nothing.
    for (const p of TRANSIENT_PATTERNS) {
      const m = text.match(p);
      if (m) {
        evidence.push(`transient: ${m[0].slice(0, 80)}`);
      }
    }
  }
  const independent = jobs.filter((j) => j.aggregate !== true);
  const independentFailed = independent.filter((j) => isFailure(j.conclusion));
  const conclusions = new Map<string, string | undefined>();
  const identitiesAgree = [...independent, ...gateRecords].every((j) => {
    const conclusion = j.conclusion?.toLowerCase();
    if (conclusions.has(j.name) && conclusions.get(j.name) !== conclusion) return false;
    conclusions.set(j.name, conclusion);
    return true;
  });
  const red = gateStructured ? [...gateChecked, ...independentFailed.filter((j) => !gateChecked.some((c) => c.name === j.name && c.conclusion?.toLowerCase() === j.conclusion?.toLowerCase()))] : independentFailed;
  const evidenced = (c: CiJob) => c.name.trim().length > 0 && ((c.conclusion ?? '').toLowerCase() === 'startup_failure' || steps.some((s) => s.check === c.name && s.step !== null && s.step.conclusion === 'failure' && transientSteps.includes(s.step.name)));
  // A scan check that failed installing its scanner did not scan (cards T0-SCAN-SETUP-STEP and -2). Fails closed: every red and
  // step gate line of the text is in the form the ship path prints and none is a timeout line, so no identity is read from a
  // line it does not print; no red line is unresolved; the check has at most one job record and one gate record, counted
  // before they are matched, which agree on its conclusion, and is one red check; and exactly one step line names it, at a
  // failed listed step.
  const setupStep = (check: string): string | undefined => {
    if (foreignGate || unresolvedRed) return undefined;
    const jobRecords = independent.filter((j) => j.name === check);
    const gateRecordsOf = gateRecords.filter((c) => c.name === check);
    if (jobRecords.length > 1 || gateRecordsOf.length > 1 || red.filter((c) => c.name === check).length !== 1) return undefined;
    if (new Set([...jobRecords, ...gateRecordsOf].map((c) => c.conclusion?.toLowerCase())).size !== 1) return undefined;
    const placed = steps.filter((s) => s.check === check);
    if (placed.length !== 1) return undefined;
    const step = placed[0]!.step;
    return step !== null && step.conclusion === 'failure' && scanSetupSteps.includes(step.name) ? step.name : undefined;
  };
  const setupFailures = new Map<string, string>();
  const findings = securityHits.filter(({ check }) => {
    const step = check === undefined ? undefined : setupStep(check);
    if (step === undefined) return true;
    setupFailures.set(check!, step);
    return false;
  });
  let cls: CiFailureClass;
  if (findings.length > 0) cls = 'security'; // a red secret or security scan is never rerun and never repaired blind
  else if (codeHits > 0) cls = 'code-defect'; // any deterministic failure evidence wins; repair first
  else if (!unresolvedRed && identitiesAgree && red.length > 0 && new Set(independent.map((j) => j.name)).size === independent.length && new Set(red.map((c) => c.name)).size === red.length && red.every(evidenced)) cls = 'transient';
  else cls = 'unknown';
  const setupNotes = [...setupFailures].map(([check, step]) => `scan-setup: ${JSON.stringify(check)} failed at ${JSON.stringify(step)} before its scan`);
  return { class: cls, failedJobs: failed.map((j) => j.name), evidence: [...new Set(findings.map((f) => f.hit)).values()].map((s) => `security: ${s}`).concat(evidence, setupNotes) };
}

/** A red or timed-out CI gate as the GitHub ship path read it from GitHub, no line of its output (card T0-CI-OBSERVATION-CONTRACT): its red
 * or pending checks, and each red check verified as an Actions job, with run and job ids, first failed step or null, and step lines. */
export interface CiObservation {
  gate: 'red' | 'timeout';
  checks: Array<{ name: string; status: string; conclusion: string | null }>;
  jobs: Array<{ check: string; run: string; job: string; step: { number: number; name: string; conclusion: string } | null; excerpt?: string[] }>;
}
/** The class and evidence `classifyCiFailure` gives the printed lines of an observation, read from its records (card T0-CI-OBSERVATION-CONTRACT):
 * security, then code, then `transient` (card T0-CI-OBSERVATION-POLICY), else `unknown`. Only excerpt lines are log text, each job's apart, so
 * no printed job header completes a match. A step counts only for a check of a unique name with one job, and an unresolved record denies `transient`.
 * A failed scan check at a listed setup step of a `red` gate in the printed form is no security hit (card T0-CI-OBSERVATION-SCAN). */
export function classifyCiObservation(obs: CiObservation, options: { transientSteps?: readonly string[]; scanSetupSteps?: readonly string[] } = {}): CiClassification {
  const red = obs.checks.filter((c) => obs.gate === 'red' || isFailure(c.conclusion));
  const logs = obs.jobs.map((j) => (j.excerpt ?? []).join('\n'));
  const found = (patterns: RegExp[], kind: string) => patterns.flatMap((p) => [logs.map((l) => l.match(p)?.[0]).find((m) => m !== undefined)].flatMap((m) => (m === undefined ? [] : [`${kind}: ${m.trim().slice(0, 80)}`])));
  const single = (name: string) => obs.checks.filter((c) => c.name === name).length === 1;
  const failedAt = (name: string, listed: readonly string[]): string | undefined => {
    const jobs = obs.jobs.filter((j) => j.check === name);
    const step = single(name) && jobs.length === 1 ? jobs[0]!.step : null;
    return step?.conclusion === 'failure' && listed.includes(step.name) ? step.name : undefined;
  };
  // A blank name, or a check of a red gate with no conclusion, is unresolved, as on a printed red line.
  const unresolved = obs.checks.some((c) => !c.name.trim() || (obs.gate === 'red' && c.conclusion === null));
  // A record the ship path does not print denies every scan setup exemption, as a gate line in another form does (card T0-SCAN-SETUP-STEP-2).
  const printedStep = (s: { number: number; name: string; conclusion: string } | null) => s === null || (Number.isSafeInteger(s.number) && s.number > 0 && s.name.trim() !== '' && s.conclusion === 'failure');
  const printed = obs.gate === 'red' && !unresolved && obs.checks.every((c) => c.status === 'completed' && c.conclusion?.toLowerCase() !== 'success') && obs.jobs.every((j) => j.check.trim() !== '' && /^[1-9]\d*$/.test(j.job) && printedStep(j.step));
  const scans = obs.checks.filter((c) => isFailure(c.conclusion) && SECURITY_CHECK_NAME.test(c.name));
  const setup = new Map(printed ? scans.flatMap((c) => [failedAt(c.name, options.scanSetupSteps ?? DEFAULT_SCAN_SETUP_STEPS)].flatMap((step) => (step === undefined ? [] : [[c.name, step] as const]))) : []);
  const security = [...new Set([...scans.filter((c) => !setup.has(c.name)).map((c) => `security: ${c.name}`), ...found(SECURITY_PATTERNS, 'security')])];
  const code = found(CODE_DEFECT_PATTERNS, 'code');
  const evidenced = (c: { name: string; conclusion: string | null }) => single(c.name) && (c.conclusion?.toLowerCase() === 'startup_failure' || failedAt(c.name, options.transientSteps ?? DEFAULT_TRANSIENT_STEPS) !== undefined);
  const cls: CiFailureClass = security.length > 0 ? 'security' : code.length > 0 ? 'code-defect' : !unresolved && red.length > 0 && red.every(evidenced) ? 'transient' : 'unknown';
  const notes = [...setup].map(([check, step]) => `scan-setup: ${JSON.stringify(check)} failed at ${JSON.stringify(step)} before its scan`);
  return { class: cls, failedJobs: red.map((c) => c.name), evidence: [...security, ...code, ...found(TRANSIENT_PATTERNS, 'transient'), ...notes] };
}

export interface RerunDecision {
  allowed: boolean;
  reason: string;
}

/** Whether a same-origin rerun for (runId, attempt, candidate) is still within allowance. */
export function canRerun(ledger: CiLedger, runId: string, attempt: number, candidate: string, classification: CiFailureClass): RerunDecision {
  if (classification !== 'transient') {
    const reason =
      classification === 'code-defect'
        ? 'code defect: repair in BUILD and ship a new candidate'
        : classification === 'security'
          ? 'security gate: a red secret or security scan is never rerun; remove the finding and ship a new candidate'
          : 'unclassified failure: diagnose before any rerun';
    return { allowed: false, reason };
  }
  const used = ledger.reruns.filter((r) => r.candidate === candidate && r.outcome !== 'cancelled');
  if (used.length >= MAX_CI_TRANSIENT_RERUNS) {
    return { allowed: false, reason: `rerun allowance (${MAX_CI_TRANSIENT_RERUNS}) already consumed for candidate ${candidate.slice(0, 12)} (run ${used[0]?.runId} attempt ${used[0]?.attempt})` };
  }
  if (used.some((r) => r.runId === runId && r.attempt === attempt)) {
    return { allowed: false, reason: 'a rerun for this run/attempt is already persisted; reconcile its outcome first' };
  }
  return { allowed: true, reason: 'justified transient failure; one same-origin rerun permitted' };
}

/** Persist the rerun intent BEFORE issuing the request. */
export function recordRerunIntent(ledger: CiLedger, runId: string, attempt: number, candidate: string, requestedAt: string): CiLedger {
  return { ...ledger, reruns: [...ledger.reruns, { runId, attempt, candidate, requestedAt, outcome: 'requested' }] };
}

export function reconcileRerun(ledger: CiLedger, runId: string, attempt: number, outcome: 'queued' | 'in_progress' | 'success' | 'failure' | 'lost' | 'cancelled', reconciledAt: string): CiLedger {
  return {
    ...ledger,
    reruns: ledger.reruns.map((r) => (r.runId === runId && r.attempt === attempt ? { ...r, outcome, reconciledAt } : r)),
  };
}

/** Whether a lost rerun response must be looked up before any further CI action. */
export function hasUnreconciledRerun(ledger: CiLedger): boolean {
  return ledger.reruns.some((r) => r.outcome === 'requested' || r.outcome === 'lost' || r.outcome === 'queued' || r.outcome === 'in_progress');
}
