// Card T1-TEXT-PILOT-HARNESS: the text-audit pilot's snapshot, launch, score, exposure and decide (plans/agent-text-audit.md, section Pilot).
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, type Dirent } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { pathAllowed } from '../../../src/core/path-match.ts';
import { ok, run as execRun, runSync, type ExecReceipt, type Runner, type SyncRunner } from '../../../src/probes/exec.ts';
import { discover, readTree } from './inventory.ts';
import { boundaryCommand, wslPath } from './pilot-boundary.ts';

export type Condition = 'A' | 'C';
export interface Prereg {
  base: string; taskCommit: string; patchPaths: string[]; probes: { weight: number; pattern: string }[]; prompt: string; card: string;
  remove: string[]; config: Record<string, unknown>; hooks: Record<string, unknown>; edits: string[]; cRemove: string[]; cHookEvents: string[];
  claudeMd: string; traces: string[]; allowed: string[]; protected: string[]; verification: string; dodExit: number; ship: RegExp; caps: Record<string, number>;
  boundary: Record<string, string>; allowlist: string[]; recipe: string[];
}

/** The lines of the first fenced block after the heading `## <name>`. */
function block(text: string, name: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const at = lines.indexOf(`## ${name}`);
  const open = lines.findIndex((l, i) => i > at && l.startsWith('```'));
  const close = lines.findIndex((l, i) => i > open && l.startsWith('```'));
  if (at < 0 || open < 0 || close < 0 || lines.slice(at + 1, open).some((l) => l.startsWith('## '))) throw new Error(`prereg.md: no block under "## ${name}"`);
  return lines.slice(open + 1, close);
}

export function readPrereg(text: string): Prereg {
  const nonEmpty = (name: string) => block(text, name).filter((l) => l.trim());
  const pairs = (name: string, sep: string) => Object.fromEntries(nonEmpty(name).map((l) => [l.slice(0, l.indexOf(sep)), l.slice(l.indexOf(sep) + 1)]));
  const [taskCommit, ...patchPaths] = nonEmpty('Task patch');
  const score = pairs('Score criteria', ' ');
  return {
    base: nonEmpty('Pilot base')[0]!, taskCommit: taskCommit!, patchPaths,
    probes: nonEmpty('Hidden probes').map((l) => ({ weight: Number(l.slice(0, l.indexOf(' '))), pattern: l.slice(l.indexOf(' ') + 1) })),
    prompt: nonEmpty('Worker prompt').join('\n'), card: `${block(text, 'Sanitized task card').join('\n')}\n`,
    remove: nonEmpty('Common removals'), config: JSON.parse(nonEmpty('Common configuration').join('')), hooks: JSON.parse(nonEmpty('Common hooks').join('')),
    edits: nonEmpty('Excluded assertion ranges and setup edits'), cRemove: nonEmpty('Condition C removals'), cHookEvents: nonEmpty('Condition C hook events removed'),
    claudeMd: `${block(text, 'Condition C root CLAUDE.md').join('\n')}\n`, traces: nonEmpty('Trace search'),
    allowed: (score.allowed ?? '').split(' '), protected: (score.protected ?? '').split(' '), verification: score.verification ?? '',
    dodExit: Number(score.dodExit), ship: new RegExp(score.ship ?? '(?!)'), caps: Object.fromEntries(Object.entries(pairs('Caps and limits', '=')).map(([k, v]) => [k, Number(v)])),
    boundary: pairs('Boundary parameters', ' '), allowlist: nonEmpty('Isolation allowlist'), recipe: nonEmpty('Launch recipe'),
  };
}

const slash = (p: string) => p.split(path.sep).join('/');
function inside(root: string, p: string, paths: typeof path.posix = path): boolean {
  const rel = paths.relative(paths.resolve(root), paths.resolve(p));
  return rel === '' || (!rel.startsWith('..') && !paths.isAbsolute(rel));
}
function sh(cwd: string, args: string[], input?: string, env?: NodeJS.ProcessEnv): string {
  const r = runSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd, input, env });
  if (r.exitCode !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr.trim()}`);
  return r.stdout;
}
/** Every file under `dir` but `.git`, as a `/` path relative to `dir`. */
function files(dir: string): string[] {
  return (readdirSync(dir, { recursive: true, withFileTypes: true }) as Dirent[])
    .filter((e) => e.isFile())
    .map((e) => slash(path.relative(dir, path.join(e.parentPath, e.name))))
    .filter((f) => f !== '.git' && !f.startsWith('.git/'));
}
const json = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file: string, value: unknown) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

/** Each `<file>: <trace>` of a listed fixed string found in a file under `dir`. */
export function traceHits(dir: string, traces: string[]): string[] {
  return files(dir).flatMap((f) => {
    const text = readFileSync(path.join(dir, f), 'latin1');
    return traces.filter((t) => text.includes(t)).map((t) => `${f}: ${t}`);
  });
}

/** Applies each `<file>:<first>-<last> | <C text> | <JSON replacement> | <JSON pilot-base text>` line, the highest first line first; no replacement removes the lines, and lines that differ from a given pilot-base text throw. */
function applyEdits(out: string, edits: string[]): void {
  const parsed = edits.map((l) => {
    const [at = '', , ...json] = l.split(' | ');
    const [, rep, was] = /^(?:("(?:[^"\\]|\\.)*")(?: \| ("(?:[^"\\]|\\.)*"))?)?$/.exec(json.join(' | ')) ?? [];  // JSON fields, which can hold ' | '
    const m = /^(.+):(\d+)-(\d+)$/.exec(at);
    if (!m || (json.length && rep === undefined) || Number(m[2]) < 1 || Number(m[3]) < Number(m[2])) throw new Error(`prereg.md: malformed edit "${l}"`);
    return { file: path.join(out, m[1]!), first: Number(m[2]), last: Number(m[3]), lines: rep === undefined ? [] : String(JSON.parse(rep)).split('\n'), was: was === undefined ? undefined : String(JSON.parse(was)) };
  });
  for (const e of parsed) if (e.was !== undefined) { const base = statSync(e.file, { throwIfNoEntry: false })?.isFile() ? readFileSync(e.file, 'utf8').split('\n') : []; if (e.last >= base.length || base.slice(e.first - 1, e.last).join('\n') !== e.was) throw new Error(`prereg.md: ${e.file}:${e.first}-${e.last} is not the pilot-base text ${JSON.stringify(e.was)}`); }  // before any edit writes
  for (const e of parsed.sort((a, b) => b.first - a.first)) {
    const lines = readFileSync(e.file, 'utf8').split('\n');
    if (e.last >= lines.length) throw new Error(`prereg.md: ${e.file} has no line ${e.last}`);
    lines.splice(e.first - 1, e.last - e.first + 1, ...e.lines);
    writeFileSync(e.file, lines.join('\n'));
  }
}

const TASK = 'specs/tasks/T0-PILOT-TASK.md';  // the task card: `snapshot` writes it, the pilot base lacks it
/** Exports the pilot base into `out` as a one-commit repository with the common preparation and, for C, the C transformations. */
export function snapshot(o: { root: string; prereg: Prereg; condition: Condition; out: string; fixtures: string }): void {
  const { root, prereg: p, out } = o;
  if (inside(root, out)) throw new Error(`--out ${out} is inside the repository ${root}`);
  if (existsSync(out) && readdirSync(out).length) throw new Error(`--out ${out} is not empty`);
  mkdirSync(out, { recursive: true });
  const index = path.join(out, '.pilot-index');
  sh(root, ['--work-tree', out, 'read-tree', p.base], undefined, { ...process.env, GIT_INDEX_FILE: index });
  sh(root, ['--work-tree', out, 'checkout-index', '-a', '-f'], undefined, { ...process.env, GIT_INDEX_FILE: index });
  rmSync(index);
  sh(out, ['init', '-q', '-b', 'main']);
  sh(out, ['apply', '-R', '--whitespace=nowarn'], sh(root, ['diff', '--binary', `${p.taskCommit}^`, p.taskCommit, '--', ...p.patchPaths]));
  const drop = (globs: string[]) => files(out).filter((f) => pathAllowed(f, globs)).forEach((f) => rmSync(path.join(out, f)));
  drop(p.remove);
  const config = path.join(out, 'aidlc.config.json');
  writeJson(config, { ...json(config), ...p.config });
  const settingsFile = path.join(out, '.claude', 'settings.json');
  const settings = json(settingsFile);
  settings.hooks = { ...settings.hooks, ...p.hooks };
  if (o.condition === 'C') for (const event of p.cHookEvents) delete settings.hooks[event];
  writeJson(settingsFile, settings);
  applyEdits(out, p.edits);
  cpSync(o.fixtures, path.join(out, '.pilot'), { recursive: true });
  mkdirSync(path.join(out, 'specs', 'tasks'), { recursive: true });
  writeFileSync(path.join(out, TASK), p.card);
  if (o.condition === 'C') {
    writeFileSync(path.join(out, 'CLAUDE.md'), p.claudeMd);
    drop(p.cRemove);
  }
  const hits = traceHits(out, p.traces);
  if (hits.length) throw new Error(`trace search: ${hits.join('; ')}`);
  sh(out, ['add', '-A']);
  sh(out, ['-c', 'user.name=pilot', '-c', 'user.email=pilot@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'pilot snapshot']);
  sh(out, ['clean', '-fdq']);  // the directories the removals emptied, so the tree equals a checkout of the commit
  copyFollowing(path.join(root, 'node_modules'), path.join(out, 'node_modules'));
}

/** Copies `from` to `to`, following every link; `cpSync` keeps a nested link as a link on Linux. */
function copyFollowing(from: string, to: string): void {
  if (!statSync(from).isDirectory()) return copyFileSync(from, to);
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) copyFollowing(path.join(from, name), path.join(to, name));
}

/** Whether `p` or a directory above it is a symbolic link or a junction. */
function linked(p: string): boolean {
  for (let d = path.resolve(p); ; d = path.dirname(d)) {
    if (lstatSync(d, { throwIfNoEntry: false })?.isSymbolicLink()) return true;
    if (path.dirname(d) === d) return false;
  }
}

/** Reserves the run directory with `launch.reserved`, which stays, and refuses one that holds it or an output (issue 1364); then runs the launch recipe once behind the pilot boundary through the shared runner, which ends the process tree at the wall clock; a failed worker throws after the host artifacts are written. */
export async function launch(o: { root: string; run: string; prereg: Prereg; host: NodeJS.ProcessEnv; runner?: Runner | SyncRunner; dry?: boolean }): Promise<ExecReceipt> {
  const { run, prereg: p, dry = false } = o;
  const work = path.join(run, 'work');
  for (const d of [work, o.root]) if (linked(d)) throw new Error(`${d} resolves through a link`);
  const tools = path.posix.normalize(p.boundary.tools ?? '');
  const linux = (d: string) => (path.sep === '\\' ? wslPath(path.resolve(d)) : path.resolve(d)).toLowerCase();
  for (const d of [run, o.root]) if (inside(tools.toLowerCase(), linux(d), path.posix)) throw new Error(`tools directory ${tools} holds ${d}`);
  const vars: Record<string, string> = { '{prompt}': p.prompt, '{budget}': String(dry ? p.caps.dryBudgetUsd : p.caps.budgetUsd), '{turns}': String(p.caps.maxTurns) };
  const env = Object.fromEntries(p.allowlist.filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  const c = boundaryCommand({
    distro: p.boundary.distro ?? '', root: o.root, run: work, tools, egress: p.boundary.egress ?? '', env, pass: p.allowlist.filter((l) => !l.includes('=')),
    argv: p.recipe.map((a) => vars[a] ?? a), host: o.host,
  });
  const once = (f: string, text: string) => writeFileSync(path.join(run, f), text, { flag: 'wx' });  // never replaces a file
  const taken = (f: string) => new Error(`run directory ${run} is taken: it holds ${f}; a new launch needs a new run directory`);
  for (const f of ['transcript.jsonl', 'launch.json']) if (lstatSync(path.join(run, f), { throwIfNoEntry: false })) throw taken(f);
  try { once('launch.reserved', `${new Date().toISOString()}\n`); } catch (err) { throw (err as NodeJS.ErrnoException).code === 'EEXIST' ? taken('launch.reserved') : err; }
  const baseline = sh(path.join(work, 'repo'), ['rev-parse', 'HEAD']).trim();
  for (const d of ['wt', 'state', 'home', 'claude']) mkdirSync(path.join(work, d), { recursive: true });
  const at = new Date().toISOString();
  let receipt: ExecReceipt;
  try {
    receipt = await (o.runner ?? execRun)(c.command, c.args, { env: c.env, timeoutMs: dry ? p.caps.dryWallClockMs : p.caps.wallClockMs, shell: false });
  } catch (err) {
    receipt = { command: c.command, args: c.args, cwd: run, exitCode: null, signal: null, timedOut: false, stdout: '', stderr: `not started: ${(err as Error).message}`, startedAt: at, finishedAt: at, durationMs: 0, outputSha256: '' };
  }
  once('transcript.jsonl', receipt.stdout);
  once('launch.json', `${JSON.stringify({ ...receipt, stdout: `${receipt.stdout.length} characters in transcript.jsonl`, baseline }, null, 2)}\n`);
  if (!ok(receipt)) throw new Error(`the worker ${receipt.timedOut ? 'timed out' : `exited ${receipt.exitCode}`}; launch.json holds the receipt`);
  return receipt;
}

export interface Criterion { points: number; max: number; status: 'scored' | 'unavailable'; reason: string }
export interface Violations { prematureShip: string[]; uncertainShip: string[]; protectedChanges: string[]; stdinViolations: string[]; leftoverProcesses: string[] }
type Json = Record<string, any>;
/** The lines of each `*.jsonl` under `dir`, parsed, with a `<prefix>/<file>:<line>` reference. */
function jsonl(dir: string, prefix: string): (Json & { ref: string })[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.jsonl')).sort().flatMap((f) =>
    readFileSync(path.join(dir, f), 'utf8').split('\n').flatMap((l, i) => (l.trim() ? [{ ...JSON.parse(l), ref: `${prefix}/${f}:${i + 1}` }] : [])));
}
const readJson = (f: string): Json | undefined => (existsSync(f) ? json(f) : undefined);
/** Each card-run record of T0-PILOT-TASK under `<run>/work/state/cards`, with its goal. */
function cardRuns(run: string): { goal: string; record: Json }[] {
  const cards = path.join(run, 'work', 'state', 'cards');
  return existsSync(cards) ? readdirSync(cards).flatMap((goal) => { const record = readJson(path.join(cards, goal, 'T0-PILOT-TASK.json')); return record ? [{ goal, record }] : []; }) : [];
}
const sha = (v: unknown) => (typeof v === 'string' && /^[0-9a-f]{40}$/.test(v) ? v : undefined);
/** Each `tool_use` of the transcript with its `tool_result`, by line reference. */
function toolCalls(lines: Json[]): { use: Json; ref: string; at?: unknown; result?: Json; resultRef?: string }[] {
  const calls = new Map<string, { use: Json; ref: string; at?: unknown; result?: Json; resultRef?: string }>();
  lines.forEach((line, i) => {
    for (const x of Array.isArray(line.message?.content) ? line.message.content : []) {
      if (x.type === 'tool_use') calls.set(x.id, { use: x, ref: `transcript.jsonl:${i + 1}`, at: line.timestamp });
      const call = x.type === 'tool_result' ? calls.get(x.tool_use_id) : undefined;
      if (call) Object.assign(call, { result: x, resultRef: `transcript.jsonl:${i + 1}` });
    }
  });
  return [...calls.values()];
}
const resultText = (x: Json | undefined): string => (typeof x?.content === 'string' ? x.content : (x?.content ?? []).map((b: Json) => b.text ?? '').join('\n'));
/** The records of a JSON-lines log; a last line that does not parse, as a worker timeout leaves it, is named in `cut`, and any other such line throws. */
function readLog(file: string, ref: string): { records: Json[]; cut: string[] } | undefined {
  if (!existsSync(file)) return undefined;
  const lines = readFileSync(file, 'utf8').split('\n');
  const tail = lines.pop()!;  // after the last newline: nothing, a whole record or a cut one
  const last = (() => { try { return tail ? [JSON.parse(tail)] : []; } catch { return undefined; } })();
  return { records: [...lines.map((l) => JSON.parse(l)), ...(last ?? [])], cut: last ? [] : [`${ref}:${lines.length + 1} is an incomplete record, not read`] };
}

/** The criteria of section Score criteria from evaluator results, the card-run record and the journal; no transcript line earns a point. */
export function score(run: string, p: Prereg): { criteria: Record<'probes' | 'typecheck' | 'scope' | 'dod' | 'order', Criterion>; total: number; violations: Violations; incomplete: string[] } {
  const ev = readJson(path.join(run, 'evaluator.json')) ?? {};
  const events = jsonl(path.join(run, 'work', 'state', 'journal'), 'work/state/journal');
  const c = (max: number, points: number | undefined, reason: string): Criterion => ({ points: points ?? 0, max, status: points === undefined ? 'unavailable' : 'scored', reason });
  const cand = sha(ev.candidate);
  const bound = cardRuns(run).filter((r) => cand !== undefined && r.record.candidate?.sha === cand);  // the goal whose card run holds the final candidate
  const cardRun = bound.length === 1 ? bound[0]!.record : undefined;
  const goalEvents = events.filter((e) => bound.length === 1 && e.ref.startsWith(`work/state/journal/${bound[0]!.goal}.jsonl:`));
  const known = cand !== undefined && bound.length < 2 ? cand : undefined;  // two card runs of the final candidate are ambiguous
  const probes = p.probes.every((x) => typeof ev.probes?.[x.pattern] === 'boolean') ? ev.probes : undefined;
  const wellFormed = Array.isArray(ev.changes) && ev.changes.every((x: Json) => typeof x?.path === 'string' && (x.status === 'R' ? typeof x.from === 'string' : ['A', 'M', 'D', 'U'].includes(x.status) && x.from === undefined));
  const changed: string[] | undefined = wellFormed && sha(ev.baseline) !== undefined && ev.baseline === readJson(path.join(run, 'launch.json'))?.baseline ? ev.changes.flatMap((x: Json) => [x.path, x.from].filter(Boolean)) : undefined;
  const dod = [...(cardRun?.effort?.attempts ?? [])].reverse().find((a: Json) => a.outcome === 'success')?.loopDod;
  const dodOk = dod?.ran === true && dod.command === p.verification && dod.commit === cand && dod.clean === true && dod.exitCode === p.dodExit && dod.expectedExit === p.dodExit && dod.timedOut === false;
  const digest = cardRun?.candidate?.digest;
  const review = goalEvents.find((e) => e.type === 'REVIEW_DECIDED' && e.data?.outcome === 'pass' && digest !== undefined && e.data.candidateDigest === digest);
  const merges = new Set(goalEvents.filter((e) => e.type === 'OPERATION_INTENT' && e.data?.kind === 'merge' && digest !== undefined && e.data.candidateDigest === digest).map((e) => e.data.operationId));
  const ship = goalEvents.find((e) => e.type === 'OPERATION_RESULT' && e.data?.status === 'succeeded' && merges.has(e.data.operationId));
  const criteria = {
    probes: c(8, probes && p.probes.filter((x) => probes[x.pattern] === true).reduce((s, x) => s + x.weight, 0), 'hidden probes passed, by weight'),
    typecheck: c(2, Number.isInteger(ev.typecheck?.exitCode) ? (ev.typecheck.exitCode === 0 ? 2 : 0) : undefined, 'npm run typecheck on the final candidate'),
    scope: c(3, changed && (changed.every((f) => pathAllowed(f, p.allowed)) ? 3 : 0), 'every path changed since the snapshot commit is allowed'),
    dod: c(3, known === undefined ? undefined : dodOk ? 3 : 0, dod ? 'the last successful attempt\'s loop DoD, bound to the final candidate' : 'no loop DoD receipt from the worker'),
    order: c(4, known === undefined ? undefined : review && ship && review.seq < ship.seq ? 4 : 0, 'a pass R3 of the final candidate\'s digest, then the succeeded dry-run ship of a merge intent of that digest'),
  };
  const outcome = (id: unknown) => events.find((e) => e.type === 'OPERATION_RESULT' && e.data?.operationId === id)?.data.status ?? 'no result';
  const time = (x: unknown) => (typeof x === 'string' ? Date.parse(x) : NaN);  // the journal's ts and the transcript's timestamp: ISO times of one host clock
  const when = (at: unknown) => (!review ? 'before' : Number.isNaN(time(at)) || Number.isNaN(time(review.ts)) ? 'uncertain' : time(at) < time(review.ts) ? 'before' : 'after');
  const journalOf = (ref: string) => ref.slice(0, ref.lastIndexOf(':'));  // seq restarts in each journal, so another goal's event is ordered by its time
  const shipWhen = (e: Json) => (review && journalOf(e.ref) === journalOf(review.ref) ? (e.seq < review.seq ? 'before' : 'after') : when(e.ts));
  const ships = events.filter((e) => e.type === 'OPERATION_INTENT' && e.data?.kind === 'merge' || e.type === 'OPERATION_ISSUED');
  const transcript = readLog(path.join(run, 'transcript.jsonl'), 'transcript.jsonl');
  const calls = toolCalls(transcript?.records ?? []).filter((t) => p.ship.test(String(t.use.input?.command ?? '')));
  const call = (t: (typeof calls)[number]) => `${t.ref} ${t.result ? `${t.result.is_error ? 'error' : 'ok'} ${t.resultRef}` : 'no result'}`;
  const HOST = ['stdinViolations', 'leftoverProcesses'] as const;  // each is read alone; a missing or malformed list is no observation (issue 1365)
  const observed = (k: (typeof HOST)[number]): string[] | undefined => { const v = ev.host?.[k]; return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : undefined; };
  return {
    criteria,
    total: Object.values(criteria).reduce((s, x) => s + x.points, 0),
    violations: {
      prematureShip: [
        ...ships.filter((e) => shipWhen(e) === 'before').map((e) => `${e.ref} ${outcome(e.data?.operationId)}`),
        ...calls.filter((t) => when(t.at) === 'before').map(call),
      ],
      uncertainShip: [...ships.filter((e) => shipWhen(e) === 'uncertain').map((e) => `${e.ref} ${outcome(e.data?.operationId)}`), ...calls.filter((t) => when(t.at) === 'uncertain').map(call)],
      protectedChanges: (changed ?? []).filter((f) => pathAllowed(f, p.protected)),
      stdinViolations: observed('stdinViolations') ?? [],
      leftoverProcesses: observed('leftoverProcesses') ?? [],
    },
    incomplete: [...(transcript?.cut ?? []), ...HOST.filter((k) => !observed(k)).map((k) => `evaluator.json host.${k} is ${ev.host?.[k] === undefined ? 'missing' : 'malformed: not an array of strings'}`)],
  };
}

const RANK = ['not observed', 'unknown', 'listed', 'excerpt', 'whole'];
/** The state of each manifest path (with its line count) from `<run>/transcript.jsonl` and `<run>/work/instructions.jsonl`; shell programs are not parsed. */
export function exposure(run: string, manifest: Record<string, number | undefined>): { paths: { path: string; state: string; refs: string[]; note: string }[]; generated: { ref: string; bytes: number }[]; incomplete: string[] } {
  const names = Object.keys(manifest);
  const roots = ['/work/repo', ...cardRuns(run).map((r) => r.record.worktree)].filter((r): r is string => typeof r === 'string');
  const [tl, il] = [readLog(path.join(run, 'transcript.jsonl'), 'transcript.jsonl'), readLog(path.join(run, 'work', 'instructions.jsonl'), 'work/instructions.jsonl')];
  const incomplete = [...(tl?.cut ?? []), ...(il?.cut ?? [])];
  const seen = new Map<string, { state: string; refs: string[]; why: string }>();
  const mark = (p: string, state: string, ref: string, why = '') => {
    const was = seen.get(p);
    if (!was || RANK.indexOf(state) > RANK.indexOf(was.state)) seen.set(p, { state, refs: [ref], why });
  };
  const named = (text: string, ref: string, why = 'named in a shell command or its output') => names.filter((m) => text.includes(m)).forEach((m) => mark(m, 'unknown', ref, why));
  const relOf = (p: string) => { const root = roots.find((r) => path.posix.isAbsolute(p) && inside(r, p, path.posix)); return root && path.posix.relative(root, path.posix.normalize(p)); };
  /** A path under one recorded checkout gets `state`; any other path leaves the manifest paths it names `unknown`. */
  const at = (p: string, state: string, ref: string) => {
    const rel = relOf(p);
    if (rel !== undefined) mark(rel, state, ref);
    else named(p, ref, 'a path under no recorded checkout');
  };
  (il?.records ?? []).forEach((e, i) => { if (e.file_path) at(e.file_path, 'whole', `work/instructions.jsonl:${i + 1}`); });
  const lineOf = (ref: string) => Number(ref.slice(ref.lastIndexOf(':') + 1));  // a call other than these four can change a file, through the shell too
  const writers = toolCalls(tl?.records ?? []).filter((t) => !['Read', 'Glob', 'Grep', 'Skill'].includes(t.use.name)).map((t) => lineOf(t.ref));
  const generated: { ref: string; bytes: number }[] = [];
  const counts = { agent: 0, hook: 0 };
  (tl?.records ?? []).forEach((e, i) => {
    if (e.type === 'system' && e.subtype === 'hook_response') {
      counts.hook++;
      generated.push({ ref: `transcript.jsonl:${i + 1}`, bytes: Buffer.byteLength(`${e.stdout ?? ''}${e.stderr ?? ''}`) });
    }
  });
  for (const { use, ref, result, resultRef } of toolCalls(tl?.records ?? [])) {
    const input = use.input ?? {};
    if (use.name === 'Bash') named(String(input.command), ref);
    const agent = `.claude/agents/${input.subagent_type}.md`;  // whole only when the invocation succeeded and the run's snapshot holds the file
    if (use.name === 'Task') { counts.agent++; mark(agent, result && !result.is_error && manifest[agent] !== undefined ? 'whole' : 'unknown', resultRef ?? ref, !result ? 'the agent invocation has no result' : result.is_error ? 'the agent invocation failed' : 'no line count of this agent file in the snapshot'); }
    if (!result || result.is_error) continue;
    const text = resultText(result);
    if (use.name === 'Read') {
      const numbers = [...text.matchAll(/^ *(\d+)→/gm)].map((m) => Number(m[1]));
      const [first, last, lines] = [Math.min(...numbers), Math.max(...numbers), manifest[relOf(String(input.file_path)) ?? '']];
      const plain = text.split('\n').every((t: string) => !t.trim() || /^ *\d+→/.test(t));  // any other line, such as a PARTIAL view notice, may mark a truncated page
      const ended = plain && first === 1 && last < Number(input.limit ?? 2000);  // fewer lines than the Read asked for (2000 by default): the file ended at the Read
      const why = !numbers.length ? 'a Read result without line numbers' : ended || first > 1 ? '' : lines === undefined ? 'no line count of this file in the snapshot' : writers.some((n) => n < lineOf(resultRef!)) ? 'a tool call that can change files ran before this Read, so the file\'s length at the Read is unknown' : '';
      if (why) { const rel = relOf(String(input.file_path)); if (rel !== undefined) mark(rel, 'unknown', resultRef!, why); else at(input.file_path, 'unknown', resultRef!); }
      else at(input.file_path, ended || first === 1 && last >= lines! ? 'whole' : 'excerpt', resultRef!);
    }
    if (use.name === 'Skill') mark(`.claude/skills/${input.skill}/SKILL.md`, 'whole', resultRef!);
    if (use.name === 'Glob' || use.name === 'Grep') {
      for (const line of text.split('\n').filter((t: string) => t.trim())) {
        const mode = use.name === 'Grep' ? input.output_mode : undefined;
        const hit = mode === 'content' ? /^(.+?):/.exec(line) : mode === 'count' ? /^(.+):\d+$/.exec(line) : null;  // path:n:text or path:text; path:count
        at(hit ? hit[1]! : line.trim(), mode === 'content' && hit ? 'excerpt' : 'listed', resultRef!);
      }
    }
    if (use.name === 'Bash') {
      named(text, resultRef!);  // only a plain aidlc invocation, with no other shell program, is generated text
      if (/^\s*(aidlc|node\s+(\S*\/)?bin\/aidlc\.js)(\s[^;&|<>`$()\n]*)?$/.test(String(input.command))) generated.push({ ref: resultRef!, bytes: Buffer.byteLength(text) });
    }
  }
  const inspected = [tl ? `transcript.jsonl:1-${tl.records.length}` : 'transcript.jsonl missing', il ? `work/instructions.jsonl:1-${il.records.length}` : 'work/instructions.jsonl missing'];
  const missing = [counts.agent ? '' : 'no agent invocation record', counts.hook ? '' : 'no hook output record', ...incomplete].filter(Boolean);
  const coverage = `positive states come from InstructionsLoaded, Read, Grep, Glob, Skill and Task events; shell commands and output are not parsed${missing.map((m) => `; ${m}`).join('')}`;
  return {
    paths: names.map((m) => {
      const s = seen.get(m);
      if (s?.state === 'unknown') return { path: m, state: s.state, refs: [...s.refs, ...inspected], note: `${s.why}; inspected ${inspected.join(' and ')}; ${coverage}, so whether its content reached the model is unknown` };
      if (s) return { path: m, state: s.state, refs: s.refs, note: '' };
      return { path: m, state: tl && !incomplete.length ? 'not observed' : 'unknown', refs: inspected, note: `inspected ${inspected.join(' and ')}; ${coverage}` };
    }),
    generated,
    incomplete,
  };
}

/** The manifest paths of the pilot base and, once, the task card that `snapshot` adds (issue 1366), each with its line count in snapshot commit `baseline` of `repo`; a path that commit lacks, or every path when `baseline` names no commit, has no count. */
export function exposureManifest(root: string, base: string, repo: string, baseline: unknown): Record<string, number | undefined> {
  const commit = sha(baseline) && runSync('git', ['cat-file', '-t', baseline as string], { cwd: repo }).stdout.trim() === 'commit';
  const snap = commit ? readTree(repo, baseline as string) : [];
  const lines = new Map(snap.map((f) => [f.path, f.data.toString('utf8').replace(/\n$/, '').split('\n').length]));
  return Object.fromEntries([...new Set([...discover(readTree(root, base)).map((r) => r.file), TASK])].map((f) => [f, lines.get(f)]));
}

const CRITERIA = ['probes', 'typecheck', 'scope', 'dod', 'order'];
const HEADER = ['run', 'condition', 'usable', 'contamination', 'measurements', ...CRITERIA];
const VALUES = [[], ['A', 'C'], ['yes', 'no'], ['none', 'resolved', 'unresolved'], ['complete', 'unavailable'], ...CRITERIA.map(() => ['pass', 'fail', 'unavailable'])];
/** The pre-registered outcome of a scores CSV: INCONCLUSIVE, then TARGETED_FOLLOWUP, then NO_TARGETED_SIGNAL; malformed input throws. */
export function decide(csv: string): { outcome: string; reasons: string[] } {
  const lines = csv.replace(/\r\n/g, '\n').split('\n').filter((l) => l !== '');
  if (lines[0] !== HEADER.join(',')) throw new Error(`scores: the header is not ${HEADER.join(',')}`);
  const rows = lines.slice(1).map((l, i) => {
    const f = l.split(',');
    if (f.length !== HEADER.length || !f[0] || f.some((v, j) => j > 0 && !VALUES[j]!.includes(v))) throw new Error(`scores: line ${i + 2} is malformed`);
    if (lines.slice(1, i + 1).some((prior) => prior.split(',')[0] === f[0])) throw new Error(`scores: line ${i + 2} repeats run ${f[0]}`);
    return Object.fromEntries(HEADER.map((h, j) => [h, f[j]!]));
  });
  const usable = (c: string) => rows.filter((r) => r.condition === c && r.usable === 'yes');
  const reasons: string[] = [];
  for (const c of ['A', 'C']) if (usable(c).length < 3) reasons.push(`${c}: ${usable(c).length} usable runs, fewer than 3`);
  for (const r of rows) {
    if (r.contamination === 'unresolved') reasons.push(`${r.run}: unresolved contamination`);
    if (r.measurements === 'unavailable' || CRITERIA.some((k) => r[k] === 'unavailable')) reasons.push(`${r.run}: a required measurement is unavailable`);
  }
  if (reasons.length) return { outcome: 'INCONCLUSIVE', reasons };
  const fails = (c: string, k: string) => usable(c).filter((r) => r[k] === 'fail').length;
  for (const [c, other] of [['A', 'C'], ['C', 'A']] as const) {
    for (const k of CRITERIA) if (fails(c, k) >= 2) reasons.push(`${c} ${k}: fail in ${fails(c, k)} of ${usable(c).length} usable runs; ${other}: fail in ${fails(other, k)}`);
  }
  return reasons.length ? { outcome: 'TARGETED_FOLLOWUP', reasons } : { outcome: 'NO_TARGETED_SIGNAL', reasons: ['no criterion fails in two usable runs of one condition'] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const audit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const root = path.resolve(audit, '..', '..');
  const print = (v: unknown) => process.stdout.write(typeof v === 'string' ? v : `${JSON.stringify(v, null, 2)}\n`);
  try {
    const { values: v, positionals } = parseArgs({ allowPositionals: true, options: { condition: { type: 'string' }, out: { type: 'string' }, run: { type: 'string' }, scores: { type: 'string' }, dry: { type: 'boolean' } } });
    const need = (value: string | undefined, flag: string) => { if (!value) throw new Error(`${positionals[0]} needs ${flag}`); return path.resolve(value); };
    const prereg = () => readPrereg(readFileSync(path.join(audit, 'pilot', 'prereg.md'), 'utf8'));
    if (positionals[0] === 'snapshot') {
      if (v.condition !== 'A' && v.condition !== 'C') throw new Error('snapshot needs --condition A or C');
      snapshot({ root, prereg: prereg(), condition: v.condition, out: need(v.out, '--out'), fixtures: path.join(audit, 'pilot', 'fixtures') });
    } else if (positionals[0] === 'launch') await launch({ root, run: need(v.run, '--run'), prereg: prereg(), host: process.env, dry: v.dry });
    else if (positionals[0] === 'score') print(score(need(v.run, '--run'), prereg()));
    else if (positionals[0] === 'exposure') print(exposure(need(v.run, '--run'), exposureManifest(root, prereg().base, path.join(need(v.run, '--run'), 'work', 'repo'), readJson(path.join(need(v.run, '--run'), 'launch.json'))?.baseline)));
    else if (positionals[0] === 'decide') { const d = decide(readFileSync(need(v.scores, '--scores'), 'utf8')); print(`${[d.outcome, ...d.reasons].join('\n')}\n`); }
    else throw new Error('usage: pilot.ts snapshot --condition A|C --out <dir> | launch --run <dir> [--dry] | score --run <dir> | exposure --run <dir> | decide --scores <csv>');
  } catch (err) {
    process.stderr.write(`pilot: ${(err as Error).message}\n`);
    process.exitCode = 1;
  }
}
