/**
 * Lessons (`docs/LESSONS.md`): the frozen line format, an append-only writer and the reader
 * PREPARE uses. One dated line per lesson, written at CLOSE only when a review block or an
 * incident taught a rule the playbook did not state. Existing bytes are never rewritten: the
 * file is created by one exclusive append of the embedded header and the first line, and every
 * lesson is one literal appended line. The `- (none yet)` placeholder of a fresh file is not a lesson; it stays.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** The repository copy PREPARE reads and CLOSE appends to. */
export function lessonsPath(mainRoot: string): string {
  return path.join(mainRoot, 'docs', 'LESSONS.md');
}
export const LESSON_KINDS = ['NEVER', 'ALWAYS', 'NOTE'] as const;
export type LessonKind = (typeof LESSON_KINDS)[number];

/** `- YYYY-MM-DD <card or incident>: NEVER|ALWAYS|NOTE <rule> (source: <ref>)` on one line. */
export const LESSON_LINE = /^- (\d{4}-\d{2}-\d{2}) (\S+): (NEVER|ALWAYS|NOTE) (.+) \(source: ([^()]+)\)$/;
/** The disposition text `aidlc card close --lesson` accepts: the kind, the rule and the source. */
export const LESSON_TEXT = /^(NEVER|ALWAYS|NOTE) (.+) \(source: ([^()]+)\)$/;
const ONE_LINE = /^[^\r\n\u2028\u2029]+$/;

export interface LessonEntry {
  date: string;
  ref: string;
  kind: LessonKind;
  rule: string;
  source: string;
}

export interface LessonsContext {
  file: string;
  count: number;
  recent: string[];
}

const HEADER = [
  '# Lessons',
  '',
  'Durable rules this repository learned from its own review blocks and',
  'incidents. Append-only: one dated line per lesson, written at CLOSE of the',
  'card that learned it, only when a review block or an incident taught a',
  'rule the playbook did not already state. Past lines are never rewritten;',
  'a superseded lesson gets a new line that names it. PREPARE reads this',
  'file once per card.',
  '',
  'Format: `- YYYY-MM-DD <card or incident>: NEVER|ALWAYS|NOTE <rule> (source: <verdict, PR or incident ref>)` For a new entry, aim for one rule sentence of at most 25 words that keeps its necessary condition, then at most two evidence sentences of at most 25 words each, all on the one line.',
  '',
  '## Lessons',
  '',
].join('\n');

/** A calendar date in YYYY-MM-DD that round-trips through UTC, so 2026-02-30 is rejected. */
function isCalendarDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const t = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === date;
}

export function formatLesson(entry: LessonEntry): string {
  return `- ${entry.date} ${entry.ref}: ${entry.kind} ${entry.rule} (source: ${entry.source})`;
}

/** Why an entry does not format to a valid line, or undefined when it does. The same rule governs parsing, reading and writing. */
export function lessonProblem(entry: LessonEntry): string | undefined {
  if (!isCalendarDate(entry.date)) return `date ${entry.date} is not a calendar date in YYYY-MM-DD`;
  if (!entry.ref || !ONE_LINE.test(entry.ref) || /\s/.test(entry.ref)) return 'the card or incident ref must be one token';
  if (!(LESSON_KINDS as readonly string[]).includes(entry.kind)) return `kind ${entry.kind} is not NEVER, ALWAYS or NOTE`;
  if (!entry.rule.trim() || entry.rule !== entry.rule.trim() || !ONE_LINE.test(entry.rule)) return 'the rule must be one non-empty line without leading or trailing whitespace';
  if (!entry.source.trim() || entry.source !== entry.source.trim() || !ONE_LINE.test(entry.source) || /[()]/.test(entry.source)) return 'the source must be one non-empty line without parentheses';
  const line = formatLesson(entry);
  return LESSON_LINE.test(line) ? undefined : `line does not match the frozen format: ${line}`;
}

/** A line in the frozen format whose fields pass the validation a written lesson passes; anything else is not a lesson. */
export function parseLessonLine(line: string): LessonEntry | undefined {
  const m = line.match(LESSON_LINE);
  if (!m) return undefined;
  const entry: LessonEntry = { date: m[1]!, ref: m[2]!, kind: m[3] as LessonKind, rule: m[4]!, source: m[5]! };
  return lessonProblem(entry) ? undefined : entry;
}

/** Parse the `--lesson` text into an entry for the card on the given date. */
export function lessonFromText(text: string, ref: string, date: string): LessonEntry {
  const m = text.trim().match(LESSON_TEXT);
  if (!m) throw new Error(`lesson text must read "NEVER|ALWAYS|NOTE <rule> (source: <ref>)", got: ${text}`);
  const entry: LessonEntry = { date, ref, kind: m[1] as LessonKind, rule: m[2]!.trim(), source: m[3]!.trim() };
  const problem = lessonProblem(entry);
  if (problem) throw new Error(problem);
  return entry;
}

/** True when the file already holds this exact line: an earlier append that completed. */
export function hasLesson(file: string, line: string): boolean {
  if (!existsSync(file)) return false;
  return readFileSync(file, 'utf8').split(/\r?\n/).includes(line);
}

/** The first valid line of the file for the same card, kind, rule and source as `entry`, under any date: a lesson already written, by hand or by an earlier close. */
export function findLesson(file: string, entry: LessonEntry): string | undefined {
  if (!existsSync(file)) return undefined;
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((l) => {
      const p = parseLessonLine(l);
      return p !== undefined && p.ref === entry.ref && p.kind === entry.kind && p.rule === entry.rule && p.source === entry.source;
    });
}

/**
 * Append one line. Every write opens the file in append mode, so no writer can overwrite another: a missing
 * file gets its header and first line in one exclusive append (a concurrent creator loses the race and appends
 * its line instead), an existing file gets one literal appended line, and the only race left is the newline
 * placed before a line, worth at most one blank line.
 */
export function appendLesson(file: string, entry: LessonEntry): string {
  const problem = lessonProblem(entry);
  if (problem) throw new Error(problem);
  const line = formatLesson(entry);
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    appendFileSync(file, `${HEADER}${line}\n`, { flag: 'ax' });
    return line;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
  }
  const current = readFileSync(file, 'utf8');
  appendFileSync(file, `${current.length > 0 && !current.endsWith('\n') ? '\n' : ''}${line}\n`, { flag: 'a' });
  return line;
}

/** `- <date> RETIRE <old date> <old ref> <old sha256> BY <new date> <new ref> <new sha256>: <reason>`, one line of `LESSONS-RETIRED.md`. */
export const RETIRED_LINE = /^- (\d{4}-\d{2}-\d{2}) RETIRE (\d{4}-\d{2}-\d{2}) (\S+) ([0-9a-f]{64}) BY (\d{4}-\d{2}-\d{2}) (\S+) ([0-9a-f]{64}): (.+)$/;
export type RetirementCheck = 'format' | 'old line' | 'replacement' | 'date or ref' | 'order';
export interface LessonRetirements {
  /** The texts of the retired lesson lines. */
  retired: Set<string>;
  /** One per resolving entry line, in file order; line numbers are 1-based. */
  entries: { line: number; old: number[]; by: number }[];
  /** One per non-resolving entry line: the first check it failed. */
  problems: { line: number; check: RetirementCheck }[];
}

/**
 * The lesson lines that the entries of the retired text retire. An entry resolves only when its old hash is that of one
 * or more valid lesson lines, its new hash that of a valid lesson line after the last of them, and each side's date and
 * ref equal those of the lines it names; any other entry retires nothing and is a problem.
 */
export function lessonRetirements(lessonsText: string, retiredText: string): LessonRetirements {
  const byHash = new Map<string, { at: number; entry: LessonEntry }[]>();
  const lessonLines = lessonsText.split(/\r?\n/);
  lessonLines.forEach((text, i) => {
    const entry = parseLessonLine(text);
    if (!entry) return;
    const hash = createHash('sha256').update(text, 'utf8').digest('hex');
    byHash.set(hash, [...(byHash.get(hash) ?? []), { at: i + 1, entry }]);
  });
  const result: LessonRetirements = { retired: new Set(), entries: [], problems: [] };
  retiredText.split(/\r?\n/).forEach((text, i) => {
    if (!text.startsWith('- ')) return;
    const line = i + 1;
    const check = (): RetirementCheck | undefined => {
      const m = text.match(RETIRED_LINE);
      if (!m) return 'format';
      const old = byHash.get(m[4]!);
      if (!old) return 'old line';
      const next = byHash.get(m[7]!);
      if (!next) return 'replacement';
      if (old[0]!.entry.date !== m[2] || old[0]!.entry.ref !== m[3] || next[0]!.entry.date !== m[5] || next[0]!.entry.ref !== m[6]) return 'date or ref';
      const last = old[old.length - 1]!.at;
      const by = next.find((n) => n.at > last);
      if (!by) return 'order';
      result.retired.add(lessonLines[last - 1]!);
      result.entries.push({ line, old: old.map((o) => o.at), by: by.at });
      return undefined;
    };
    const failed = check();
    if (failed) result.problems.push({ line, check: failed });
  });
  return result;
}

const RETIRED_HEADER = [
  '# Retired lessons',
  '',
  'Append-only: one entry per retirement of a line of LESSONS.md beside this file,',
  'written by `aidlc lessons retire`. An entry that does not resolve retires nothing.',
  '',
  'Format: `- <date> RETIRE <old date> <old ref> <old sha256> BY <new date> <new ref> <new sha256>: <reason>`',
  '',
  '## Entries',
  '',
].join('\n');

/** The retired file beside a lessons file. */
export function retiredPath(lessonsFile: string): string {
  return path.join(path.dirname(lessonsFile), 'LESSONS-RETIRED.md');
}

/** Append one entry line as `appendLesson` appends a lesson: the header and the entry in one exclusive append, else one literal line. */
export function appendRetirement(file: string, entryLine: string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    appendFileSync(file, `${RETIRED_HEADER}${entryLine}\n`, { flag: 'ax' });
    return;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
  }
  const current = readFileSync(file, 'utf8');
  appendFileSync(file, `${current.length > 0 && !current.endsWith('\n') ? '\n' : ''}${entryLine}\n`, { flag: 'a' });
}

export type RetireResult = { ok: true; entry: string; file: string } | { ok: false; check: string };

/**
 * Retire lesson line `line` by lesson line `by` (1-based) of the lessons file: the entry carries the date, ref and SHA-256 of
 * each line as the file holds it, and is appended to the retired file beside it only when both are lesson lines, the reason
 * is one non-empty line, `line` is not retired already, and the validator resolves the entry; otherwise nothing is written.
 */
export function retireLesson(lessonsFile: string, o: { line: number; by: number; reason: string; date: string }): RetireResult {
  const file = path.resolve(retiredPath(lessonsFile));
  const lessonsText = existsSync(lessonsFile) ? readFileSync(lessonsFile, 'utf8') : '';
  const retiredText = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  const lines = lessonsText.split(/\r?\n/);
  const lessonAt = (n: number) => parseLessonLine(lines[n - 1] ?? '');
  const old = lessonAt(o.line);
  if (!old) return { ok: false, check: `line ${o.line} is not a lesson line` };
  const next = lessonAt(o.by);
  if (!next) return { ok: false, check: `line ${o.by} is not a lesson line` };
  if (!o.reason.trim() || !ONE_LINE.test(o.reason)) return { ok: false, check: 'the reason must be one non-empty line' };
  if (lessonRetirements(lessonsText, retiredText ?? '').entries.some((e) => e.old.includes(o.line))) return { ok: false, check: `line ${o.line} is already retired` };
  const hash = (n: number) => createHash('sha256').update(lines[n - 1]!, 'utf8').digest('hex');
  const entry = `- ${o.date} RETIRE ${old.date} ${old.ref} ${hash(o.line)} BY ${next.date} ${next.ref} ${hash(o.by)}: ${o.reason}`;
  const before = retiredText === undefined ? RETIRED_HEADER : retiredText.length > 0 && !retiredText.endsWith('\n') ? `${retiredText}\n` : retiredText;
  const at = before.split(/\r?\n/).length;
  const problem = lessonRetirements(lessonsText, `${before}${entry}\n`).problems.find((p) => p.line === at);
  if (problem) return { ok: false, check: `the entry does not resolve: ${problem.check}` };
  appendRetirement(file, entry);
  return { ok: true, entry, file };
}

/** The doctor view of the retired file beside a lessons file: absent, or its entry lines and the validator's problems. */
export function retirementsReport(lessonsFile: string): { present: boolean; entries: number; problems: LessonRetirements['problems'] } {
  const file = retiredPath(lessonsFile);
  if (!existsSync(file)) return { present: false, entries: 0, problems: [] };
  const r = lessonRetirements(existsSync(lessonsFile) ? readFileSync(lessonsFile, 'utf8') : '', readFileSync(file, 'utf8'));
  return { present: true, entries: r.entries.length + r.problems.length, problems: r.problems };
}

/** The lines of a lessons file without those that `LESSONS-RETIRED.md` beside it retires; an absent file has none. */
function activeLines(file: string): string[] {
  if (!existsSync(file)) return [];
  const lines = readFileSync(file, 'utf8');
  const retiredFile = path.join(path.dirname(file), 'LESSONS-RETIRED.md');
  return withoutRetired(lines, existsSync(retiredFile) ? readFileSync(retiredFile, 'utf8') : '');
}

/** The lines of the lessons text that no resolving entry of the retired text retires. */
export function withoutRetired(lessonsText: string, retiredText: string): string[] {
  const { retired } = lessonRetirements(lessonsText, retiredText);
  return lessonsText.split(/\r?\n/).filter((l) => !retired.has(l));
}

/** The context PREPARE hands the card: the file, the number of valid lessons and the most recent lines, retired lines left out. */
export function readLessons(file: string, recent = 5): LessonsContext {
  if (!existsSync(file)) return { file, count: 0, recent: [] };
  const lines = activeLines(file).filter((l) => parseLessonLine(l) !== undefined);
  return { file, count: lines.length, recent: lines.slice(-recent) };
}

/** The learned invariants a review prompt carries: the rules under the cap, newest first, and how many the cap left out. */
export interface ReviewLessons {
  lines: string[];
  omitted: number;
  /** Set when `matchedLessons` chose the rules, so the prompt says how they were chosen. */
  matched?: boolean;
}

/** The cap of the learned-invariants section, counted over the lesson lines themselves (about 3 KB, a dozen rules). */
export const REVIEW_LESSONS_MAX_BYTES = 3000;

/**
 * The NEVER and ALWAYS lines for a review prompt, newest (last written) first, filling `maxBytes` of lesson text
 * and no more: the section stops at the first rule that does not fit, and `omitted` counts every rule left out, so
 * the prompt can state what the reviewer is not seeing. NOTE lines are process notes, not invariants, and are
 * never sent; an absent file carries no rules.
 */
/** What `matchedLessons` scores a rule against: the candidate's changed paths and diff, and the commits `GitProbe.commitFiles` lists. */
export interface LessonMatchInput {
  changedPaths: readonly string[];
  diff: string;
  history: readonly { subject: string; files: readonly string[] }[];
}

/** The active NEVER and ALWAYS lines of the file, newest (last written) first; an absent file carries none. */
function ruleLines(file: string): string[] {
  const rules: string[] = [];
  for (const line of activeLines(file)) {
    const entry = parseLessonLine(line);
    if (entry && entry.kind !== 'NOTE') rules.unshift(line);
  }
  return rules;
}

/** The rules that fit `maxBytes` of lesson text, in the given order: stops at the first that does not fit and counts the rest. */
function fillCap(rules: readonly string[], maxBytes: number): ReviewLessons {
  const lines: string[] = [];
  let bytes = 0;
  for (const line of rules) {
    const size = Buffer.byteLength(line, 'utf8') + 1; // the line and the newline the prompt writes after it
    if (bytes + size > maxBytes) break;
    bytes += size;
    lines.push(line);
  }
  return { lines, omitted: rules.length - lines.length };
}

/**
 * The terms of a rule: its backticked spans and, outside them, the words with a capital right after a lowercase letter or
 * digit, or with an underscore, dot or dash that is neither their first nor their last character. An all-capitals word is
 * not a term: `CI` or `PR` names no code.
 */
export function lessonTerms(rule: string): string[] {
  const found = new Set<string>();
  for (const span of rule.matchAll(/`([^`]+)`/g)) found.add(span[1]!);
  for (const word of rule.replace(/`[^`]+`/g, ' ').matchAll(/[A-Za-z0-9_][A-Za-z0-9_.-]*[A-Za-z0-9_]/g)) {
    if (/[a-z0-9][A-Z]/.test(word[0]) || /[_.-]/.test(word[0].slice(1, -1))) found.add(word[0]);
  }
  return [...found];
}

/**
 * The NEVER and ALWAYS lines that best match a candidate, highest score first, under the cap of `reviewLessons`. The
 * score of a rule is idf(p) summed over its paths the candidate changes plus idf(t) summed over its terms found in the
 * diff text, with idf(x) = ln(1 + rules / rules holding x). The paths of a rule are the files of the commits whose subject
 * names its card as a whole token. Equal scores keep newest first, so a rule scoring 0 fills the cap as `reviewLessons` does.
 */
export function matchedLessons(file: string, input: LessonMatchInput, maxBytes = REVIEW_LESSONS_MAX_BYTES): ReviewLessons {
  const entries = ruleLines(file).map((line) => ({ line, entry: parseLessonLine(line)! }));
  const refs = new Set(entries.map((e) => e.entry.ref));
  const filesOf = new Map<string, Set<string>>();
  for (const commit of input.history) {
    for (const token of commit.subject.split(/[^A-Za-z0-9-]+/)) {
      if (!refs.has(token)) continue;
      const files = filesOf.get(token) ?? new Set<string>();
      for (const f of commit.files) files.add(f);
      filesOf.set(token, files);
    }
  }
  const rules = entries.map(({ line, entry }) => ({ line, paths: [...(filesOf.get(entry.ref) ?? [])], terms: lessonTerms(entry.rule) }));
  const held = new Map<string, number>();
  const count = (key: string) => held.set(key, (held.get(key) ?? 0) + 1);
  for (const rule of rules) {
    rule.paths.forEach((p) => count(`path:${p}`));
    rule.terms.forEach((t) => count(`term:${t}`));
  }
  const idf = (key: string) => Math.log(1 + rules.length / held.get(key)!);
  const changed = new Set(input.changedPaths);
  const scored = rules.map((rule) => {
    const paths = rule.paths.filter((p) => changed.has(p)).reduce((sum, p) => sum + idf(`path:${p}`), 0);
    const terms = rule.terms.filter((t) => input.diff.includes(t)).reduce((sum, t) => sum + idf(`term:${t}`), 0);
    return { line: rule.line, score: paths + terms };
  });
  // Array.prototype.sort is stable, so equal scores stay newest first.
  return { ...fillCap(scored.sort((a, b) => b.score - a.score).map((r) => r.line), maxBytes), matched: true };
}

export function reviewLessons(file: string, maxBytes = REVIEW_LESSONS_MAX_BYTES): ReviewLessons {
  return fillCap(ruleLines(file), maxBytes);
}
