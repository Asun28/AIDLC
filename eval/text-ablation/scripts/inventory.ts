// Card T1-TEXT-INVENTORY-FRAME: discovery, claim-unit count and validator of the agent-text audit (plans/agent-text-audit.md).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const GROUPS = ['instruction', 'skill', 'agent', 'generated', 'template', 'referenced', 'doc', 'record'] as const;
export type Group = (typeof GROUPS)[number];
export const REACHES = ['start', 'listing', 'on-demand', 'generated', 'opened', 'other-tool', 'never'] as const;
export const CLASSES = ['restates', 'stale', 'enforceable', 'old-model', 'judgment', 'markup'] as const;
export const ACTIONS = ['delete', 'fix', 'convert', 'rewrite', 'keep', 'none'] as const;
export const FILES_HEADER = ['file', 'bytes', 'group', 'reach', 'evidence', 'copy_of', 'units'] as const;
export const INVENTORY_HEADER = ['file', 'lines', 'start', 'end', 'claim', 'class', 'evidence', 'action'] as const;
/** The producer patterns of the scope table, in its order. */
export const PRODUCERS = [/additionalContext|permissionDecisionReason/, /\[route\]/, /narration/, /buildReviewPrompt|PERSPECTIVES/, /readLessons\(/];
const URL_BY_GROUP = {
  instruction: 'url:https://code.claude.com/docs/en/memory.md',
  skill: 'url:https://code.claude.com/docs/en/skills.md',
  agent: 'url:https://code.claude.com/docs/en/sub-agents.md',
} as const;
const INSTRUCTION_NAMES = new Set(['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'GEMINI.md']);
const INSTRUCTION_DIRS = ['.claude/rules/', '.claude/commands/', '.claude/output-styles/', '.cursor/rules/'];

export interface TreeFile { path: string; data: Buffer }
export interface FileRow { file: string; bytes: number; group: Group; reach: string; evidence: string; copy_of: string; units: string }

const base = (p: string) => p.slice(p.lastIndexOf('/') + 1);
const under = (p: string, dir: string) => p.startsWith(dir);
const directlyIn = (p: string, dir: string) => under(p, dir) && !p.slice(dir.length).includes('/');
const md = (p: string) => p.endsWith('.md');
const byteOrder = (a: string, b: string) => Buffer.compare(Buffer.from(a), Buffer.from(b));
const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length;

/** The group of `p` by path alone (rules 1-3, 5, 7, 8); content rules 4 and 6 come from the caller's sets. */
export function groupOf(p: string, generated: ReadonlySet<string>, referenced: ReadonlySet<string>): Group | undefined {
  if (INSTRUCTION_NAMES.has(base(p)) || INSTRUCTION_DIRS.some((d) => under(p, d)) || p === '.github/copilot-instructions.md' || p === '.cursorrules') return 'instruction';
  if (under(p, '.claude/skills/')) return 'skill';
  if (under(p, '.claude/agents/')) return 'agent';
  if (generated.has(p)) return 'generated';
  if (md(p) && under(p, 'templates/')) return 'template';
  if (md(p) && referenced.has(p)) return 'referenced';
  if (p === 'docs/ARCHITECTURE.md' || p === 'docs/OPERATIONS.md' || (md(p) && (under(p, 'docs/adr/') || directlyIn(p, 'specs/')))) return 'doc';
  if (md(p) && (under(p, 'specs/tasks/') || directlyIn(p, 'plans/') || directlyIn(p, 'intent/') || under(p, 'docs/'))) return 'record';
  return undefined;
}

/** `path:<file>:<line>` at the first matching line, one per producer pattern `text` meets; empty when none. */
export function producerEvidence(file: string, text: string): string {
  const lines = text.split('\n');
  const hits: string[] = [];
  for (const pattern of PRODUCERS) {
    const i = lines.findIndex((l) => pattern.test(l));
    if (i >= 0) hits.push(`path:${file}:${i + 1}`);
  }
  return hits.join(' ');
}

/** The first `index` of `name` in `text` that no letter, digit, `_`, `.`, `/` or `-` precedes, or -1. */
function namedAt(text: string, name: string): number {
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    if (i === 0 || !/[A-Za-z0-9_./-]/.test(text[i - 1]!)) return i;
  }
  return -1;
}

/** The frontmatter lines of `text`, between a first line `---` and the next line `---`; none without both. */
function frontmatter(lines: readonly string[]): string[] {
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  return end > 0 ? lines.slice(1, end) : [];
}

function instructionReach(p: string, text: string): string {
  if (p === 'CLAUDE.md' || p === 'CLAUDE.local.md' || p === '.claude/CLAUDE.md') return 'start';
  if (base(p) === 'AGENTS.md' || base(p) === 'GEMINI.md') return 'other-tool';
  if (under(p, '.claude/rules/')) return frontmatter(text.split('\n')).some((l) => /^paths\s*:/.test(l)) ? 'on-demand' : 'start';
  if (base(p) === 'CLAUDE.md' || base(p) === 'CLAUDE.local.md' || under(p, '.claude/')) return 'on-demand';
  return 'other-tool';
}

/** The rows of every in-scope file of `tree`, in byte order of path. */
export function discover(tree: readonly TreeFile[]): FileRow[] {
  const files = [...tree].sort((a, b) => byteOrder(a.path, b.path));
  const data = new Map(files.map((f) => [f.path, f.data]));
  const text = new Map(files.map((f) => [f.path, f.data.toString('utf8').replace(/\r\n/g, '\n')]));
  const evidence = new Map<string, string>();
  for (const f of files) {
    if (!under(f.path, 'src/') || !f.path.endsWith('.ts')) continue;
    const e = producerEvidence(f.path, text.get(f.path)!);
    if (e) evidence.set(f.path, e);
  }
  const generated = new Set(evidence.keys());
  const none = new Set<string>();
  const rank = (p: string) => GROUPS.indexOf(groupOf(p, generated, none) ?? 'record');
  const naming = files.filter((f) => rank(f.path) < 3);
  const referenced = new Set<string>();
  for (const f of files) {
    if (!md(f.path)) continue;
    for (const n of naming) {
      const at = namedAt(text.get(n.path)!, f.path);
      if (at < 0) continue;
      referenced.add(f.path);
      evidence.set(f.path, `path:${n.path}:${lineAt(text.get(n.path)!, at)}`);
      break;
    }
  }
  const rows: FileRow[] = [];
  for (const f of files) {
    const group = groupOf(f.path, generated, referenced);
    if (!group) continue;
    const t = text.get(f.path)!;
    let reach = 'opened';
    let ev = 'none';
    if (group === 'instruction') reach = instructionReach(f.path, t);
    else if (group === 'skill') reach = base(f.path) === 'SKILL.md' ? 'listing' : 'on-demand';
    else if (group === 'agent') reach = 'listing';
    else if (group === 'generated') reach = 'generated';
    if (group === 'instruction' || group === 'skill' || group === 'agent') ev = URL_BY_GROUP[group];
    else if (group === 'generated' || group === 'referenced') ev = evidence.get(f.path)!;
    rows.push({ file: f.path, bytes: f.data.length, group, reach, evidence: ev, copy_of: '', units: group === 'generated' ? '' : String(segment(t)) });
  }
  const source = new Map<string, string>();
  const tmpl = (p: string) => under(p, 'templates/');
  for (const row of [...rows].sort((a, b) => Number(tmpl(a.file)) - Number(tmpl(b.file)) || byteOrder(a.file, b.file))) {
    const key = data.get(row.file)!.toString('base64');
    const first = source.get(key);
    if (first === undefined) source.set(key, row.file);
    else Object.assign(row, { copy_of: first, units: '' });
  }
  return rows;
}

/** The count of claim units of a markdown text (section Segment of the card); the count of a nested construct no test fixture names is approximate, and it sizes batches only. */
export function segment(input: string): number {
  const raw = input.replace(/\r\n/g, '\n').split('\n');
  /** Line `k` without `max` blockquote markers at most, with the count removed; past the end, depth -1. */
  const quote = (k: number, max = Infinity) => {
    let rest = raw[k];
    if (rest === undefined) return { depth: -1, line: '' };
    let depth = 0;
    for (let m; depth < max && (m = /^ {0,3}>\s?/.exec(rest)); depth++) rest = rest.slice(m[0].length);
    return { depth, line: rest };
  };
  const THEMATIC = /^\s*([-*_])(\s*\1){2,}\s*$/;
  const startsBlock = (l: string) => THEMATIC.test(l) || /^\s*(#{1,6}(\s|$)|`{3}|~{3}|([-*+]|\d+[.)])\s)/.test(l);
  const front = frontmatter(raw);
  let units = front.filter((l) => /^[^\s#-][^:]*:/.test(l)).length;
  const close = raw[0] === '---' ? raw.indexOf('---', 1) : -1;
  let i = close > 0 ? close + 1 : 0;
  const delimiter = (l: string) => l.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l);
  const cells = (l: string) => l.replace(/\\\|/g, '').trim().replace(/^\|/, '').replace(/\|$/, '').split('|').length;
  const indented = (l: string) => /^( {4}|\t)/.test(l) && l.trim() !== '';
  const LIST = /^\s*([-*+]|\d+[.)])\s/;
  const sentences = (block: string) => (block.trim() ? block.split(/[.!?]\s+(?=[A-Z`([])/).length : 0);
  let para: string[] = [];
  let item = false;
  const col = (s: string) => [...s].reduce((c, ch) => (ch === '\t' ? c + 4 - (c % 4) : c + 1), 0); // the column after `s`; a tab goes to the next multiple of 4
  const ind = (l: string) => col(/^\s*/.exec(l)![0]);
  let content = 0; // the content indentation of the last list item
  let list = false; // inside a list, where an indented line continues an item and opens no code block
  let level = 0;
  const flush = () => {
    units += sentences(para.join(' '));
    para = [];
    item = false;
  };
  for (; i < raw.length; i++) {
    const { depth, line } = quote(i);
    const lazy = depth < level && para.length > 0 && line.trim() !== '' && !startsBlock(line); // a paragraph continues past the end of its quote
    if (depth !== level && !lazy) {
      flush();
      level = depth;
      list = false;
    }
    if (ind(line) < content && line.trim() && (!para.length || startsBlock(line))) list = false; // a block below the item content ends the list; a list item sets it again below
    if (!list && !para.length && indented(line)) { // an indented code block, with its blank lines
      units += 1;
      for (let k = i + 1; k < raw.length; k++) {
        const nx = quote(k);
        if (nx.depth !== depth || (nx.line.trim() && !indented(nx.line))) break;
        if (indented(nx.line)) i = k;
      }
      continue;
    }
    const marker = /^\s*([-*+]|\d+[.)])\s+/.exec(line)?.[0];
    const fence = /^\s*(`{3,}|~{3,})/.exec(marker ? line.slice(marker.length) : line)?.[1];
    if (fence) {
      if (marker) [content, list] = [col(marker), true]; // the fence opens a list item
      const indent = marker ? content : list && ind(line) >= content ? content : 0; // a fence in a list item ends with the item
      if (!indent) list = false; // a fence below the content indentation ends the list
      flush();
      units += 1;
      const closing = new RegExp(`^\\s*${fence[0]}{${fence.length},}\\s*$`);
      for (i++; i < raw.length; i++) {
        const inner = quote(i, depth); // markers past the fence's own level are literal text
        if (inner.depth < depth || (inner.line.trim() && ind(inner.line) < indent)) { [i, list] = [i - 1, false]; break; } // the blockquote or list item that holds the fence ended
        if (closing.test(inner.line)) break;
      }
      continue;
    }
    if (!line.trim() || /^\s*#{1,6}(\s|$)/.test(line)) { flush(); continue; }
    if (para.length && !item && !lazy && /^\s*(=+|-+)\s*$/.test(line)) { para = []; continue; } // the underline of a setext heading
    if (THEMATIC.test(line)) { flush(); continue; }
    const next = quote(i + 1);
    if (line.includes('|') && next.depth === depth && delimiter(next.line) && cells(line) === cells(next.line)) {
      flush(); list &&= ind(line) >= content && ind(next.line) >= content; // a table below the item content ends the list
      for (i++; ; i++) {
        const row = quote(i + 1);
        if (row.depth !== depth || !row.line.trim() || startsBlock(row.line)) break;
        units += 1; list &&= ind(row.line) >= content; // a row below the item content ends the list
      }
      continue;
    }
    if (LIST.test(line)) {
      content = col(/^\s*([-*+]|\d+[.)])\s+/.exec(line)![0]);
      flush();
      item = true;
      list = true;
    }
    para.push(line.replace(/^\s*([-*+]|\d+[.)])\s+/, ''));
  }
  flush();
  return units;
}

/** RFC 4180 fields: a field holding a comma, a quote or a line break is quoted, its quotes doubled. */
export function toCsv(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const field = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [header, ...rows].map((r) => r.map(field).join(',')).join('\n') + '\n';
}

/** The records of a CSV text; throws on an unclosed quote. */
export function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { record.push(field); field = ''; }
    else if (c === '\n') { record.push(field.replace(/\r$/, '')); records.push(record); record = []; field = ''; }
    else field += c;
  }
  if (quoted) throw new Error('unclosed quote');
  if (field || record.length) records.push([...record, field]);
  return records;
}

/** The records of CSV file `name`; no record and one problem line under `rule` when it does not parse. */
export function readCsv(name: string, rule: number, text: string): { records: string[][]; problems: string[] } {
  try {
    return { records: parseCsv(text), problems: [] };
  } catch (e) {
    return { records: [], problems: [`${name}: rule ${rule}: does not parse: ${(e as Error).message}`] };
  }
}

export const filesCsv = (rows: readonly FileRow[]) => toCsv(FILES_HEADER, rows.map((r) => FILES_HEADER.map((k) => String(r[k]))));

/** The files of the base commit, as the validator sees them. */
export interface BaseView { blob(p: string): Buffer | undefined; isPath(p: string): boolean }

/** One problem line for each invalid typed value of `evidence`. */
export function evidenceProblems(file: string, evidence: string, view: BaseView): string[] {
  const bad = (why: string) => `${file}: rule 6: evidence ${why}`;
  if (evidence.startsWith('proposed:')) return evidence.slice(9).trim() ? [] : [bad('proposed: holds no text')];
  const tokens = evidence.split(' ');
  if (tokens.includes('none')) return tokens.length === 1 ? [] : [bad('none does not stand alone')];
  const out: string[] = [];
  for (const t of tokens) {
    const p = /^path:(.+?)(?::(\d+))?$/.exec(t);
    if (p) {
      const blob = view.blob(p[1]!);
      if (!blob) out.push(bad(`${t} names no file at the base`));
      else if (p[2] !== undefined && (Number(p[2]) < 1 || Number(p[2]) > lineOf(blob, blob.length - 1))) out.push(bad(`${t} names no line of the file`));
    } else if (t.startsWith('absent:')) {
      if (view.isPath(t.slice(7))) out.push(bad(`${t} names a path that exists at the base`));
    } else if (t.startsWith('check:')) {
      if (!view.blob(t.slice(6))) out.push(bad(`${t} names no file at the base`));
    } else if (t.startsWith('url:')) {
      if (!t.startsWith('url:https://')) out.push(bad(`${t} does not start with https://`));
    } else out.push(bad(`"${t}" is of no evidence type`));
  }
  return out;
}

/** Rules 2 and 6 for one inventory row. */
function fieldProblems(r: readonly string[], view: BaseView): string[] {
  const [file = '', , , , , cls = '', evidence = '', action = ''] = r;
  const out: string[] = [];
  if (r.length !== INVENTORY_HEADER.length) out.push(`${file}: rule 2: row has ${r.length} fields, not ${INVENTORY_HEADER.length}`);
  if (!(CLASSES as readonly string[]).includes(cls)) out.push(`${file}: rule 2: class "${cls}" is not of its set`);
  if (!(ACTIONS as readonly string[]).includes(action)) out.push(`${file}: rule 2: action "${action}" is not of its set`);
  return [...out, ...evidenceProblems(file, evidence, view)];
}

/** Problem lines of section Validator rules 2 to 6 for `inventory.csv` records against `files.csv` rows. */
export function inventoryProblems(records: readonly string[][], files: readonly FileRow[], view: BaseView): string[] {
  const out: string[] = [];
  const byFile = new Map<string, { start: number; end: number; lines: string }[]>();
  for (const r of records) {
    const [file = '', lines = '', start = '', end = ''] = r;
    out.push(...fieldProblems(r, view));
    if (!/^\d+$/.test(start) || !/^\d+$/.test(end) || Number(start) >= Number(end)) {
      out.push(`${file}: rule 3: span ${start}-${end} is not two offsets with start before end`);
      continue;
    }
    byFile.set(file, [...(byFile.get(file) ?? []), { start: Number(start), end: Number(end), lines }]);
  }
  for (const [file, spans] of byFile) {
    const row = files.find((f) => f.file === file);
    if (!row || row.copy_of) out.push(`${file}: rule 5: no files.csv row with an empty copy_of`);
    spans.sort((a, b) => a.start - b.start);
    let at = 0;
    for (const s of spans) {
      if (s === spans[0] && s.start > 0) out.push(`${file}: rule 3: first row starts at ${s.start}, not at 0`);
      else if (s.start > at) out.push(`${file}: rule 3: gap from ${at} to ${s.start}`);
      if (s.start < at) out.push(`${file}: rule 3: overlap from ${s.start} to ${at}`);
      at = s.end;
    }
    const size = view.blob(file)?.length ?? row?.bytes;
    if (size !== undefined && at !== size) out.push(`${file}: rule 3: last row ends at ${at}, not at the file's ${size} bytes`);
    const blob = view.blob(file);
    if (!blob) continue;
    for (const s of spans) {
      const want = `${lineOf(blob, s.start)}-${lineOf(blob, s.end - 1)}`;
      if (s.lines !== want) out.push(`${file}: rule 4: lines "${s.lines}" do not hold span ${s.start}-${s.end}, which is lines ${want}`);
    }
  }
  return out;
}

/** The 1-based line of byte `offset` of `blob`. */
function lineOf(blob: Buffer, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < blob.length; i++) if (blob[i] === 0x0a) line++;
  return line;
}

/** Rule 2 for `files.csv` rows: each `group` and `reach` is of its set. */
export function fileRowProblems(rows: readonly FileRow[], view: BaseView): string[] {
  const out: string[] = [];
  for (const r of rows) {
    if (!(GROUPS as readonly string[]).includes(r.group)) out.push(`${r.file}: rule 2: group "${r.group}" is not of its set`);
    if (!(REACHES as readonly string[]).includes(r.reach)) out.push(`${r.file}: rule 2: reach "${r.reach}" is not of its set`);
    out.push(...evidenceProblems(r.file, r.evidence, view));
  }
  return out;
}

const CHECKLIST = [4, 7, 6, 4].flatMap((n, p) => Array.from({ length: n }, (_, s) => `P${p + 1}.${s + 1}`));
export const BASELINE_COMMANDS = ['npm run check', 'npm run build', 'npm run bench -- --check'];

/** Rule 7 without the ancestor test: the base SHA, the three baseline lines and the 21 checklist lines; `base` is the SHA or undefined. */
export function stateProblems(text: string): { base: string | undefined; problems: string[] } {
  const out: string[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const bases = lines.flatMap((l) => /^Base: ([0-9a-f]{40})$/.exec(l)?.[1] ?? []);
  if (bases.length !== 1) out.push(`STATE.md: rule 7: ${bases.length} lines "Base: <40 hex>", not 1`);
  for (const c of BASELINE_COMMANDS) {
    if (!lines.some((l) => l.startsWith(`Baseline: ${c} | exit `) && /\| exit \d+ \| \S/.test(l))) out.push(`STATE.md: rule 7: no line "Baseline: ${c} | exit <n> | <result line>"`);
  }
  const ids = lines.flatMap((l) => /^- \[[ x]\] (P\d+\.\d+) \S/.exec(l)?.[1] ?? []);
  if (ids.join(' ') !== CHECKLIST.join(' ')) out.push(`STATE.md: rule 7: checklist is ${ids.join(' ') || 'empty'}, not ${CHECKLIST.join(' ')}`);
  return { base: bases.length === 1 ? bases[0] : undefined, problems: out };
}

function git(root: string, args: string[], input?: string): { status: number | null; out: Buffer } {
  const r = spawnSync('git', args, { cwd: root, input, maxBuffer: 512 * 1024 * 1024 });
  return { status: r.status, out: r.stdout ?? Buffer.alloc(0) };
}

/** The candidate files of commit `sha` (every path a group rule can select) with their bytes. */
export function readTree(root: string, sha: string): TreeFile[] {
  const listing = git(root, ['ls-tree', '-r', '-z', sha]);
  if (listing.status !== 0) throw new Error(`git ls-tree ${sha} failed`);
  const entries = listing.out.toString('utf8').split('\0').filter(Boolean).map((e) => {
    const [meta = '', p = ''] = e.split('\t');
    return { id: meta.split(' ')[2] ?? '', type: meta.split(' ')[1], path: p };
  });
  const wanted = entries.filter((e) => e.type === 'blob' && (md(e.path) || (under(e.path, 'src/') && e.path.endsWith('.ts')) || groupOf(e.path, new Set(), new Set()) !== undefined));
  const batch = git(root, ['cat-file', '--batch'], wanted.map((e) => e.id).join('\n') + '\n');
  if (batch.status !== 0) throw new Error('git cat-file --batch failed');
  const files: TreeFile[] = [];
  let at = 0;
  for (const e of wanted) {
    const nl = batch.out.indexOf(0x0a, at);
    const size = Number(batch.out.subarray(at, nl).toString('utf8').split(' ')[2]);
    files.push({ path: e.path, data: Buffer.from(batch.out.subarray(nl + 1, nl + 1 + size)) });
    at = nl + 1 + size + 1;
  }
  return files;
}

/** A view of commit `sha` that asks git for each path. */
function gitView(root: string, sha: string): BaseView {
  const cache = new Map<string, Buffer | undefined>();
  return {
    blob(p) {
      if (!cache.has(p)) {
        const r = git(root, ['cat-file', 'blob', `${sha}:${p}`]);
        cache.set(p, r.status === 0 ? r.out : undefined);
      }
      return cache.get(p);
    },
    isPath: (p) => git(root, ['cat-file', '-e', `${sha}:${p.replace(/\/$/, '')}`]).status === 0,
  };
}

const rowOf = (r: string[]): FileRow => Object.fromEntries(FILES_HEADER.map((k, i) => [k, k === 'bytes' ? Number(r[i]) : (r[i] ?? '')])) as unknown as FileRow;

const HEADER_LINE = INVENTORY_HEADER.join(',');
const isHeader = (h: readonly string[] | undefined) => h?.length === INVENTORY_HEADER.length && h.every((v, i) => v === INVENTORY_HEADER[i]);
interface Span { start: number; end: number }

/** Rule 14 for `rows`: each files.csv row with an empty `copy_of` and a group other than `record` has a row there. */
const unrowed = (files: readonly FileRow[], rows: readonly string[][], where: string) => files.filter((f) => !f.copy_of && f.group !== 'record' && !rows.some((r) => r[0] === f.file)).map((f) => `${f.file}: rule 14: no row ${where}`);

/** Rules 8 and 10 to 13 for the entries of `inventory.d` of `dir`: the fragment names, their rows, the rows that pass rule 11 and the problem lines. */
function fragments(dir: string, files: readonly FileRow[], view: BaseView): { names: string[]; rows: string[][]; valid: string[][]; problems: string[] } {
  const fragDir = path.join(dir, 'inventory.d');
  const [out, names, rows, valid]: [string[], string[], string[][], string[][]] = [[], [], [], []];
  const spans = new Map<string, Map<string, Span[]>>();
  const entries = existsSync(fragDir) ? readdirSync(fragDir, { withFileTypes: true }).sort((a, b) => byteOrder(a.name, b.name)) : [];
  for (const e of entries) {
    const name = `inventory.d/${e.name}`;
    if (!e.isFile() || e.name.length <= 4 || !e.name.endsWith('.csv')) { out.push(`${name}: rule 8: is not a regular file named <name>.csv`); continue; }
    names.push(e.name);
    const csv = readCsv(name, 8, readFileSync(path.join(fragDir, e.name), 'utf8'));
    const [header, ...records] = csv.records;
    if (csv.problems.length || !isHeader(header)) { out.push(...csv.problems, ...(csv.problems.length ? [] : [`${name}: rule 8: header is not ${HEADER_LINE}`])); continue; }
    rows.push(...records);
    const own = new Map<string, Span[]>();
    for (const r of records) {
      const [file = '', lines = '', start = '', end = ''] = r;
      const bad = fieldProblems(r, view);
      const row = files.find((f) => f.file === file);
      if (!row || row.copy_of) bad.push(`${file}: rule 5: no files.csv row with an empty copy_of`);
      const blob = view.blob(file);
      const [s, t] = [Number(start), Number(end)];
      if (!blob || !/^\d+$/.test(start) || !/^\d+$/.test(end) || s >= t || t > blob.length) {
        bad.push(`${file}: rule 11: span ${start}-${end} is not two safe integers with 0 <= start < end <= ${blob ? blob.length : 'the bytes of a file at the base'}`);
      } else {
        const want = `${lineOf(blob, s)}-${lineOf(blob, t - 1)}`;
        if (lines !== want) bad.push(`${file}: rule 4: lines "${lines}" do not hold span ${s}-${t}, which is lines ${want}`);
        own.set(file, [...(own.get(file) ?? []), { start: s, end: t }]);
        valid.push(r);
      }
      out.push(...bad.map((l) => `${name}: ${l}`));
    }
    for (const [file, list] of own) {
      list.sort((a, b) => a.start - b.start);
      for (let i = 1; i < list.length; i++) {
        const [{ end }, { start }] = [list[i - 1]!, list[i]!];
        if (start > end) out.push(`${name}: ${file}: rule 12: gap from ${end} to ${start}`);
        else if (start < end) out.push(`${name}: ${file}: rule 12: overlap from ${start} to ${end}`);
      }
      spans.set(file, (spans.get(file) ?? new Map<string, Span[]>()).set(e.name, list));
    }
  }
  for (const [file, byFragment] of spans) {
    const list = [...byFragment];
    list.forEach(([a, as], i) => list.slice(i + 1).forEach(([b, bs]) => {
      if (as.some((x) => bs.some((y) => x.start < y.end && y.start < x.end))) out.push(`${file}: rule 13: rows of inventory.d/${a} and inventory.d/${b} overlap`);
    }));
  }
  return { names, rows, valid, problems: out };
}

/** Problem lines of rules 2 to 6 for `inventory.csv` and of rules 8 to 14 for `inventory.d` of audit directory `dir`; rule 14 only when `complete`. */
export function auditProblems(dir: string, files: readonly FileRow[], view: BaseView, complete = false): string[] {
  const inventory = readCsv('inventory.csv', 2, readFileSync(path.join(dir, 'inventory.csv'), 'utf8'));
  const [header, ...records] = inventory.records;
  const out = [...inventory.problems];
  if (!inventory.problems.length && !isHeader(header)) out.push(`inventory.csv: rule 2: header is not ${HEADER_LINE}`);
  out.push(...inventoryProblems(records, files, view));
  const frag = fragments(dir, files, view);
  out.push(...frag.problems);
  if (frag.names.length && records.length) out.push(`inventory.csv: rule 9: holds ${records.length} rows while inventory.d holds a fragment`);
  if (complete) out.push(...frag.names.map((n) => `inventory.d/${n}: rule 14: a fragment exists`), ...unrowed(files, records, 'in inventory.csv'));
  return out;
}

/** Writes the fragment rows of `dir` to `inventory.csv` by files.csv row and start and deletes `inventory.d`; else, on a problem or one in `prior`, returns the lines and writes nothing. */
export function joinInventory(dir: string, files: readonly FileRow[], view: BaseView, prior: readonly string[] = []): string[] {
  const { names, rows, valid } = fragments(dir, files, view);
  if (!names.length) return [...auditProblems(dir, files, view), 'inventory.d: holds no fragment to join'];
  const tiling = inventoryProblems(valid, files, view).filter((l) => /: rule 3: (first|gap|last) /.test(l)); // rules 11 to 13 report the other spans
  const problems = [...auditProblems(dir, files, view), ...tiling, ...unrowed(files, rows, 'in a fragment')];
  if (problems.length || prior.length) return problems;
  const order = (file = '') => files.findIndex((f) => f.file === file);
  rows.sort((a, b) => order(a[0]) - order(b[0]) || Number(a[2]) - Number(b[2]));
  writeFileSync(path.join(dir, 'inventory.csv'), toCsv(INVENTORY_HEADER, rows));
  rmSync(path.join(dir, 'inventory.d'), { recursive: true });
  return [];
}

/** All problem lines of section Validator for the audit directory `dir` of checkout `root`; rule 14 only when `complete`; with `join`, those of `joinInventory`. */
export function check(root: string, dir: string, complete = false, join = false): string[] {
  const read = (name: string) => readFileSync(path.join(dir, name), 'utf8');
  const state = stateProblems(read('STATE.md'));
  const out = [...state.problems];
  if (!state.base) return out;
  if (git(root, ['merge-base', '--is-ancestor', state.base, 'HEAD']).status !== 0) return [...out, `STATE.md: rule 7: base ${state.base} is not an ancestor of HEAD`];
  const view = gitView(root, state.base);
  const filesText = read('files.csv');
  const expected = filesCsv(discover(readTree(root, state.base)));
  if (filesText !== expected) {
    const keyed = (t: string) => new Map(t.split(/\r?\n/).filter(Boolean).map((l) => [readCsv('', 1, l).records[0]?.[0] ?? l, l]));
    const have = keyed(filesText);
    const want = keyed(expected);
    const before = out.length;
    for (const [k, l] of want) if (have.get(k) !== l) out.push(`files.csv: rule 1: ${k}: ${have.has(k) ? `row is "${have.get(k)}"` : 'no row'}, the discovery gives "${l}"`);
    for (const [k, l] of have) if (!want.has(k)) out.push(`files.csv: rule 1: ${k}: row "${l}" is not in the discovery`);
    if (out.length === before) out.push('files.csv: rule 1: rows equal the discovery but not byte for byte');
  }
  const filesRead = readCsv('files.csv', 1, filesText);
  const files = filesRead.records.slice(1).map(rowOf);
  out.push(...filesRead.problems, ...fileRowProblems(files, view));
  return [...out, ...(join ? joinInventory(dir, files, view, out) : auditProblems(dir, files, view, complete))];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const root = path.resolve(dir, '..', '..');
  const command = process.argv[2];
  if (command === 'check' || command === 'join') {
    const problems = check(root, dir, process.argv[3] === '--complete', command === 'join');
    if (problems.length) process.stdout.write(`${problems.join('\n')}\n`);
    process.exitCode = problems.length ? 1 : 0;
  } else if (command === 'write' && process.argv[3]) {
    writeFileSync(path.join(dir, 'files.csv'), filesCsv(discover(readTree(root, process.argv[3]))));
  } else {
    process.stderr.write('usage: node eval/text-ablation/scripts/inventory.ts check [--complete] | join | write <base sha>\n');
    process.exitCode = 2;
  }
}
