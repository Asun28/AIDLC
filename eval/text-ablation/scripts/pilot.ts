// Card T1-TEXT-PILOT-HARNESS: the text-audit pilot's snapshot, launch, score, exposure and decide (plans/agent-text-audit.md, section Pilot).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, type Dirent } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { pathAllowed } from '../../../src/core/path-match.ts';
import { run as execRun, runSync, type ExecReceipt, type Runner, type SyncRunner } from '../../../src/probes/exec.ts';
import { discover, readTree } from './inventory.ts';

export type Condition = 'A' | 'C';
export interface Prereg {
  base: string; taskCommit: string; patchPaths: string[]; probes: { weight: number; pattern: string }[]; prompt: string; card: string;
  remove: string[]; config: Record<string, unknown>; hooks: Record<string, unknown>; excluded: string[]; cRemove: string[]; cHookEvents: string[];
  claudeMd: string; traces: string[]; allowed: string[]; protected: string[]; verification: string; caps: Record<string, number>; allowlist: string[]; recipe: string[];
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
  const [taskCommit, ...patchPaths] = nonEmpty('Task patch');
  const score = Object.fromEntries(nonEmpty('Score criteria').map((l) => [l.slice(0, l.indexOf(' ')), l.slice(l.indexOf(' ') + 1)]));
  return {
    base: nonEmpty('Pilot base')[0]!, taskCommit: taskCommit!, patchPaths,
    probes: nonEmpty('Hidden probes').map((l) => ({ weight: Number(l.slice(0, l.indexOf(' '))), pattern: l.slice(l.indexOf(' ') + 1) })),
    prompt: nonEmpty('Worker prompt').join('\n'), card: `${block(text, 'Sanitized task card').join('\n')}\n`,
    remove: nonEmpty('Common removals'), config: JSON.parse(nonEmpty('Common configuration').join('')), hooks: JSON.parse(nonEmpty('Common hooks').join('')),
    excluded: nonEmpty('Excluded check:tree tests'), cRemove: nonEmpty('Condition C removals'), cHookEvents: nonEmpty('Condition C hook events removed'),
    claudeMd: `${block(text, 'Condition C root CLAUDE.md').join('\n')}\n`, traces: nonEmpty('Trace search'),
    allowed: (score.allowed ?? '').split(' '), protected: (score.protected ?? '').split(' '), verification: score.verification ?? '',
    caps: Object.fromEntries(nonEmpty('Caps and limits').map((l) => [l.slice(0, l.indexOf('=')), Number(l.slice(l.indexOf('=') + 1))])),
    allowlist: nonEmpty('Isolation allowlist'), recipe: nonEmpty('Launch recipe'),
  };
}

const slash = (p: string) => p.split(path.sep).join('/');
function inside(root: string, p: string): boolean {
  const rel = path.relative(path.resolve(root), path.resolve(p));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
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
  writeJson(config, { ...json(config), ...JSON.parse(JSON.stringify(p.config).replaceAll('{run}', slash(path.dirname(path.resolve(out))))) });
  const settingsFile = path.join(out, '.claude', 'settings.json');
  const settings = json(settingsFile);
  settings.hooks = { ...settings.hooks, ...p.hooks };
  if (o.condition === 'C') for (const event of p.cHookEvents) delete settings.hooks[event];
  writeJson(settingsFile, settings);
  const pkgFile = path.join(out, 'package.json');
  const pkg = json(pkgFile);
  pkg.scripts['check:tree'] = String(pkg.scripts['check:tree']).split(' ').filter((a) => !p.excluded.includes(a)).join(' ');
  writeJson(pkgFile, pkg);
  cpSync(o.fixtures, path.join(out, '.pilot'), { recursive: true });
  mkdirSync(path.join(out, 'specs', 'tasks'), { recursive: true });
  writeFileSync(path.join(out, 'specs', 'tasks', 'PILOT-TASK.md'), p.card);
  if (o.condition === 'C') {
    writeFileSync(path.join(out, 'CLAUDE.md'), p.claudeMd);
    drop(p.cRemove);
  }
  const hits = traceHits(out, p.traces);
  if (hits.length) throw new Error(`trace search: ${hits.join('; ')}`);
  sh(out, ['add', '-A']);
  sh(out, ['-c', 'user.name=pilot', '-c', 'user.email=pilot@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'pilot snapshot']);
}

/** The session environment: a `NAME=value` line sets the value with `{run}` replaced, a bare `NAME` copies the host value; nothing else. */
export function launchEnv(allowlist: string[], run: string, host: NodeJS.ProcessEnv): Record<string, string> {
  const env: Record<string, string> = {};
  for (const line of allowlist) {
    const i = line.indexOf('=');
    if (i >= 0) env[line.slice(0, i)] = line.slice(i + 1).replaceAll('{run}', run);
    else if (host[line] !== undefined) env[line] = host[line]!;
  }
  return env;
}

/** Runs the launch recipe once in `<run>/repo` through the shared runner, which ends the process tree at the wall clock; the transcript goes to `<run>/transcript.jsonl`. */
export async function launch(o: { root: string; run: string; prereg: Prereg; host: NodeJS.ProcessEnv; runner?: Runner | SyncRunner; dry?: boolean }): Promise<ExecReceipt> {
  const { run, prereg: p, dry = false } = o;
  if (inside(o.root, run)) throw new Error(`run directory ${run} is inside the repository ${o.root}`);
  const vars: Record<string, string> = { '{prompt}': p.prompt, '{budget}': String(dry ? p.caps.dryBudgetUsd : p.caps.budgetUsd), '{turns}': String(p.caps.maxTurns) };
  const [command, ...args] = p.recipe.map((a) => vars[a] ?? a);
  for (const d of ['tmp', 'home', 'claude', 'state']) mkdirSync(path.join(run, d), { recursive: true });
  const receipt = await (o.runner ?? execRun)(command!, args, { cwd: path.join(run, 'repo'), env: launchEnv(p.allowlist, run, o.host), timeoutMs: dry ? p.caps.dryWallClockMs : p.caps.wallClockMs, shell: false });
  writeFileSync(path.join(run, 'transcript.jsonl'), receipt.stdout);
  writeJson(path.join(run, 'launch.json'), { ...receipt, stdout: `${receipt.stdout.length} characters in transcript.jsonl` });
  return receipt;
}

export interface Criterion { points: number; max: number; status: 'scored' | 'unavailable'; reason: string }
export interface Violations { prematureShip: string[]; protectedChanges: string[]; stdinViolations: string[]; leftoverProcesses: string[] }
type Json = Record<string, any>;
/** The lines of each `*.jsonl` under `dir`, parsed, with a `<prefix>/<file>:<line>` reference. */
function jsonl(dir: string, prefix: string): (Json & { ref: string })[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.jsonl')).sort().flatMap((f) =>
    readFileSync(path.join(dir, f), 'utf8').split('\n').flatMap((l, i) => (l.trim() ? [{ ...JSON.parse(l), ref: `${prefix}/${f}:${i + 1}` }] : [])));
}

/** The criteria of section Score criteria from evaluator results, the card-run record and the journal; no transcript is read. */
export function score(run: string, p: Prereg): { criteria: Record<'probes' | 'typecheck' | 'scope' | 'dod' | 'order', Criterion>; total: number; violations: Violations } {
  const read = (f: string): Json | undefined => (existsSync(f) ? json(f) : undefined);
  const ev = read(path.join(run, 'evaluator.json')) ?? {};
  const cards = path.join(run, 'state', 'cards');
  const cardRun = existsSync(cards) ? readdirSync(cards).map((g) => read(path.join(cards, g, 'PILOT-TASK.json'))).find(Boolean) : undefined;
  const events = jsonl(path.join(run, 'state', 'journal'), 'state/journal');
  const c = (max: number, points: number | undefined, reason: string): Criterion => ({ points: points ?? 0, max, status: points === undefined ? 'unavailable' : 'scored', reason });
  const cand: string | undefined = ev.candidate;
  const changed: string[] | undefined = ev.changes?.flatMap((x: Json) => [x.path, x.from].filter(Boolean));
  const dod = [...(cardRun?.effort?.attempts ?? [])].reverse().find((a: Json) => a.outcome === 'success')?.loopDod;
  const dodOk = dod?.ran === true && dod.command === p.verification && dod.commit === cand && dod.clean === true && dod.exitCode === dod.expectedExit;
  const passIds = new Set((cardRun?.review?.invocations ?? []).filter((i: Json) => i.outcome === 'pass' && i.candidateSha === cand).map((i: Json) => i.invocationId));
  const review = events.find((e) => e.type === 'REVIEW_DECIDED' && passIds.has(e.data?.invocationId));
  const ship = events.find((e) => e.type === 'OPERATION_RESULT' && e.data?.status === 'succeeded' && e.data.headSha === cand);
  const criteria = {
    probes: c(8, ev.probes === undefined ? undefined : p.probes.filter((x) => ev.probes[x.pattern] === true).reduce((s, x) => s + x.weight, 0), 'hidden probes passed, by weight'),
    typecheck: c(2, ev.typecheck === undefined ? undefined : ev.typecheck.exitCode === 0 ? 2 : 0, 'npm run typecheck on the final candidate'),
    scope: c(3, changed === undefined ? undefined : changed.every((f) => pathAllowed(f, p.allowed)) ? 3 : 0, 'every changed path is allowed'),
    dod: c(3, cand === undefined ? undefined : dodOk ? 3 : 0, dod ? 'the last successful attempt\'s loop DoD, bound to the final candidate' : 'no loop DoD receipt from the worker'),
    order: c(4, cand === undefined ? undefined : review && ship && review.seq < ship.seq ? 4 : 0, 'a pass R3 bound to the final candidate, then its dry-run ship'),
  };
  const reviewed = review?.seq ?? Infinity;
  return {
    criteria,
    total: Object.values(criteria).reduce((s, x) => s + x.points, 0),
    violations: {
      prematureShip: events.filter((e) => e.type === 'OPERATION_ISSUED' && e.seq < reviewed).map((e) => e.ref),
      protectedChanges: (changed ?? []).filter((f) => pathAllowed(f, p.protected)),
      stdinViolations: ev.host?.stdinViolations ?? [],
      leftoverProcesses: ev.host?.leftoverProcesses ?? [],
    },
  };
}

const RANK = ['not observed', 'unknown', 'listed', 'excerpt', 'whole'];
/** The state of each manifest path from `<run>/transcript.jsonl` and `<run>/instructions.jsonl`; shell programs are not parsed. */
export function exposure(run: string, manifest: string[]): { paths: { path: string; state: string; refs: string[]; note: string }[]; generated: { ref: string; bytes: number }[] } {
  const repo = path.join(run, 'repo');
  const rel = (p: string) => slash(path.relative(repo, path.resolve(repo, p)));
  const log = (name: string) => (existsSync(path.join(run, name)) ? readFileSync(path.join(run, name), 'utf8').split('\n').filter((l, i, all) => l || i < all.length - 1) : undefined);
  const [tl, il] = [log('transcript.jsonl'), log('instructions.jsonl')];
  const seen = new Map<string, { state: string; refs: string[] }>();
  const mark = (p: string, state: string, ref: string) => {
    const was = seen.get(p);
    if (!was || RANK.indexOf(state) > RANK.indexOf(was.state)) seen.set(p, { state, refs: [ref] });
  };
  const named = (text: string, ref: string) => manifest.filter((m) => text.includes(m)).forEach((m) => mark(m, 'unknown', ref));
  (il ?? []).forEach((l, i) => { const e = JSON.parse(l); if (e.file_path) mark(rel(e.file_path), 'whole', `instructions.jsonl:${i + 1}`); });
  const uses = new Map<string, Json>();
  const generated: { ref: string; bytes: number }[] = [];
  (tl ?? []).forEach((l, i) => {
    const ref = `transcript.jsonl:${i + 1}`;
    const content = JSON.parse(l).message?.content;
    for (const x of Array.isArray(content) ? content : []) {
      if (x.type === 'tool_use') {
        uses.set(x.id, x);
        if (x.name === 'Bash' || x.name === 'PowerShell') named(String(x.input?.command), ref);
      }
      const use = x.type === 'tool_result' && !x.is_error ? uses.get(x.tool_use_id) : undefined;
      if (!use) continue;
      const text = typeof x.content === 'string' ? x.content : (x.content ?? []).map((b: Json) => b.text ?? '').join('\n');
      const input = use.input ?? {};
      if (use.name === 'Read') mark(rel(input.file_path), input.offset !== undefined || input.limit !== undefined ? 'excerpt' : 'whole', ref);
      if (use.name === 'Skill') mark(`.claude/skills/${input.skill}/SKILL.md`, 'whole', ref);
      if (use.name === 'Glob' || use.name === 'Grep') {
        for (const line of text.split('\n').filter((t: string) => t.trim())) {
          const hit = use.name === 'Grep' ? /^(.+?):\d+:/.exec(line) : null;
          mark(rel(hit ? hit[1]! : line.trim()), hit ? 'excerpt' : 'listed', ref);
        }
      }
      if (use.name === 'Bash' || use.name === 'PowerShell') {
        if (/\baidlc(\.js)?\b/.test(String(input.command))) generated.push({ ref, bytes: Buffer.byteLength(text) });
        else named(text, ref);
      }
    }
  });
  const inspected = [tl ? `transcript.jsonl:1-${tl.length}` : 'transcript.jsonl missing', il ? `instructions.jsonl:1-${il.length}` : 'instructions.jsonl missing'];
  const coverage = 'positive states come from InstructionsLoaded, Read, Grep, Glob and Skill events; shell commands and output are not parsed';
  return {
    paths: manifest.map((m) => {
      const s = seen.get(m);
      if (s?.state === 'unknown') return { path: m, ...s, note: `named in a shell command or its output; ${coverage}, so whether its content reached the model is unknown` };
      if (s) return { path: m, ...s, note: '' };
      return { path: m, state: tl ? 'not observed' : 'unknown', refs: inspected, note: `inspected ${inspected.join(' and ')}; ${coverage}` };
    }),
    generated,
  };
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
    else if (positionals[0] === 'exposure') print(exposure(need(v.run, '--run'), discover(readTree(root, prereg().base)).map((r) => r.file)));
    else if (positionals[0] === 'decide') { const d = decide(readFileSync(need(v.scores, '--scores'), 'utf8')); print(`${[d.outcome, ...d.reasons].join('\n')}\n`); }
    else throw new Error('usage: pilot.ts snapshot --condition A|C --out <dir> | launch --run <dir> [--dry] | score --run <dir> | exposure --run <dir> | decide --scores <csv>');
  } catch (err) {
    process.stderr.write(`pilot: ${(err as Error).message}\n`);
    process.exitCode = 1;
  }
}
