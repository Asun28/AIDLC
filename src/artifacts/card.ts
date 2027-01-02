/**
 * Task cards: the machine-checkable projection of the accepted plan (scaffold specs/README).
 *
 * Parsing follows the scaffold's `_cards.ps1` rules; validation reproduces the blocking
 * sentinels that matter for the loop: id == filename, status enum, dod_command present and
 * not a no-op, allow_paths as a block list with >5 requiring `sweep`, tier value, placeholder
 * tokens, repeated `R<n>` ids, dangling `[R<n>]` citations, resolvable `depends_on`, and `acceptance` required
 * once `review_gate` is declared. Ids are immutable once a file exists.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { Card, CARD_ID_REGEX, ProjectTier } from '../core/types.ts';
import { overlappingEntries } from '../core/path-match.ts';
import { escapeMarks } from '../core/quoted-text.ts';
import { blockList, flowItems, hasKey, referenceCuts, scalar, scalarRange, splitFrontMatter, stripComment } from './frontmatter.ts';
import { lineKinds } from './run-records.ts';

export interface CardFinding {
  sentinel: string;
  severity: 'block' | 'warn';
  message: string;
}

export interface ParsedCard {
  card: Card;
  file?: string;
  findings: CardFinding[];
  body: string;
  /** Set by `loadCardRegistry`: whether the card was read from the archive directory. */
  archived?: boolean;
  /** Set with the parse option `report`: whitespace-delimited tokens, as `cardWords` counts them; no contract field. */
  words?: { requirementsAcceptance: number; other: number; total: number };
  /** Set with `words` on a `T0-` card that has a reason: the reasons of its report advisory, as `draftAdvisory` gives them; no finding. */
  advisory?: string[];
  /** Set with `words`: the numbered card-file items and the body sentences, as `cardMeasures` counts them; no finding. */
  measures?: { requirementItems: number; acceptanceItems: number; items: number; sentences: number; sentencesOver25: number; shareOver25: number | null };
}

/**
 * The largest budget a card under a configured code prefix may declare without a `size_exception` (card T0-CARD-SIZE;
 * 250 until card T0-CARD-SIZE-150). On the records of 2026-11-28, src/ cards passed their first R3 decision in 51 of 73
 * runs at a budget of 150 or less, in 50 of 108 from 151 to 250 and in 62 of 178 above.
 */
export const MAX_CODE_CARD_BUDGET = 150;

/**
 * The `size_exception` value of its own line, decoded as a YAML scalar, so a comment, an empty block scalar or an escaped
 * blank is no reason (R3 decision 1, F1). A value that does not parse alone, or is not a scalar node holding a string, is
 * none; the node is read without conversion, so an alias or a collection never throws (R3 decision 2, F2). The whole front
 * matter is not parsed, because many cards are not valid YAML as a document.
 */
function sizeExceptionOf(fm: string): string | undefined {
  const raw = scalar(fm, 'size_exception');
  if (raw === undefined) return undefined;
  const doc = YAML.parseDocument(raw, { logLevel: 'silent' });
  if (doc.errors.length > 0 || !YAML.isScalar(doc.contents)) return undefined;
  return typeof doc.contents.value === 'string' ? doc.contents.value : undefined;
}

export const CARD_RULES = {
  id: CARD_ID_REGEX,
  tokenLiteral: /\{\{[A-Z_]+\}\}/,
  placeholder: /path\/to\/|^(?:[^:\r\n]+:|[ \t]*-)[ \t]*<[^>\r\n]+>[ \t]*$/im,
  refDangling: /\bT\d+-(?!T\d+\b)[A-Z0-9]+(?:-[A-Z0-9]+)*\b/g,
  reqCitation: /\[R(\d+)\]/g,
  requirementItem: /^R(\d+)\.\s*(.+)$/,
  noopDod: /^(echo|true|exit\s+0|rem|write-host)\b|^:(\s|$)/i,
  blockScalar: /^[|>][+\-]?[0-9]*\s*(#.*)?$/,
  fmGarbage: /^[^#\s:][^:]*$/,
  quoted: /^(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*')$/,
};

function parseList(fm: string, key: string): string[] | undefined {
  const block = blockList(fm, key);
  if (block === undefined) return undefined;
  if (block.length > 0) return block;
  // Key present with no block items: accept the inline flow form `key: [a, b]` (documented by the template).
  const inline = scalar(fm, key);
  if (inline && inline.startsWith('[')) return parseInlineList(inline);
  return block;
}

function parseBool(v: string | undefined): boolean | undefined {
  if (v === undefined) return undefined;
  if (/^(true|yes)$/i.test(v)) return true;
  if (/^(false|no)$/i.test(v)) return false;
  return undefined;
}

export interface CardParseOptions {
  /** true (default) = upstream scaffold contract where missing acceptance/sweep BLOCK; false = downstream advisory contract. */
  strict?: boolean;
  /** The configured `codePaths` (card T0-CARD-SIZE-PATHS); absent = `src/` alone. */
  codePaths?: readonly string[];
  /** Count the words of the card into `ParsedCard.words`. */
  report?: boolean;
}

export function parseCardText(text: string, file?: string, options: CardParseOptions = {}): ParsedCard | { error: string; findings: CardFinding[] } {
  const strict = options.strict ?? true;
  const advisory: CardFinding['severity'] = strict ? 'block' : 'warn';
  const doc = splitFrontMatter(text);
  const findings: CardFinding[] = [];
  if (!doc) return { error: 'no front matter', findings: [{ sentinel: '[CARD-FM-MISSING]', severity: 'block', message: 'card has no front matter' }] };
  const fm = doc.frontMatter;
  for (const line of fm.split(/\r?\n/)) {
    if (CARD_RULES.fmGarbage.test(line)) findings.push({ sentinel: '[CARD-FM-GARBAGE]', severity: 'block', message: `front-matter line without a colon: "${line}"` });
  }
  const id = scalar(fm, 'id');
  const title = scalar(fm, 'title');
  const status = scalar(fm, 'status');
  const branch = scalar(fm, 'branch') ?? id;
  const worktree = scalar(fm, 'worktree') ?? (id ? `<WorktreeRoot>/${id}` : undefined);
  const allow = parseList(fm, 'allow_paths');
  const dod = scalar(fm, 'dod_command');
  const dodExit = scalar(fm, 'dod_exit');
  const budget = scalar(fm, 'budget');
  const tier = scalar(fm, 'tier');
  const rawCard = {
    id,
    title: title || (id ? `(untitled ${id})` : undefined),
    status,
    branch,
    worktree,
    allow_paths: allow,
    dod_command: dod,
    dod_exit: dodExit !== undefined ? Number(dodExit) : 0,
    review_gate: scalar(fm, 'review_gate') || undefined,
    acceptance: parseList(fm, 'acceptance') ?? [],
    requirements: parseList(fm, 'requirements'),
    depends_on: parseList(fm, 'depends_on') ?? parseInlineList(scalar(fm, 'depends_on')),
    parallelizable_with: parseList(fm, 'parallelizable_with') ?? parseInlineList(scalar(fm, 'parallelizable_with')),
    plan_ref: scalar(fm, 'plan_ref') || undefined,
    budget: budget ? Number(budget) : undefined,
    tier: tier || undefined,
    sweep: scalar(fm, 'sweep') || undefined,
    forbid: parseList(fm, 'forbid') ?? parseInlineList(scalar(fm, 'forbid')),
    non_goals: parseList(fm, 'non_goals') ?? parseInlineList(scalar(fm, 'non_goals')),
    dod_assert: scalar(fm, 'dod_assert') || undefined,
    hygiene: scalar(fm, 'hygiene') || undefined,
    doc_sync: scalar(fm, 'doc_sync') || undefined,
    superseded_by: scalar(fm, 'superseded_by') || undefined,
    size_exception: sizeExceptionOf(fm),
    tdd: parseBool(scalar(fm, 'tdd')) ?? true,
    freeze: parseBool(scalar(fm, 'freeze')) ?? false,
    migration_phase: scalar(fm, 'migration_phase') || undefined,
    resources: parseList(fm, 'resources') ?? [],
  } satisfies Record<Exclude<keyof Card, 'diagnosis'>, unknown>;
  if (rawCard.forbid && rawCard.forbid.length === 0) rawCard.forbid = undefined;
  if (rawCard.non_goals && rawCard.non_goals.length === 0) rawCard.non_goals = undefined;
  if (rawCard.tier && !ProjectTier.safeParse(rawCard.tier).success) {
    findings.push({ sentinel: '[CARD-TIER-BADVALUE]', severity: 'block', message: `tier "${rawCard.tier}" is not S, 1 or 0` });
    rawCard.tier = undefined;
  }
  const diagnosis = hasKey(fm, 'diagnosis') ? { root_cause: scalar(fm, '  root_cause') ?? extractNested(fm, 'diagnosis', 'root_cause') ?? '', same_class: extractNested(fm, 'diagnosis', 'same_class') } : undefined;
  const parsed = Card.safeParse({ ...rawCard, diagnosis: diagnosis && diagnosis.root_cause ? diagnosis : undefined });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) findings.push({ sentinel: '[CARD-SCHEMA]', severity: 'block', message: `${issue.path.join('.')}: ${issue.message}` });
  }
  // A value a comment cuts at a reference-like hash reaches every reader shortened (card T0-FM-COMMENT-CUT): blocking on a
  // card still to run, a warning on a merged or superseded one.
  const active = status !== 'merged' && !rawCard.superseded_by;
  for (const cut of referenceCuts(fm)) {
    // An annotation that leaves a quote open cuts a command short of its closing quote; a quoted dod_command keeps its quotes (issue 1450).
    const quote = /^(["']?)dod_command\1$/.test(cut.key) ? '' : ', or quote the value';
    const fix = /^#\S/.test(cut.comment) ? '; write the number without the hash sign' : ', which leaves a quote or a code span open; write the hash sign with no blank before it (pwsh: [char]35)';
    findings.push({ sentinel: '[CARD-FM-COMMENT-CUT]', severity: active ? 'block' : 'warn', message: `${cut.key}: the comment "${cut.comment}" cuts "${cut.raw}" to "${cut.kept}"${fix}${quote}` });
  }
  // `scalar` keeps the quotes of a quoted value, so the loop would run a quoted dod_command as one string; both checks run before a schema failure returns (issue 1450).
  if (CARD_RULES.quoted.test(dod ?? '')) findings.push({ sentinel: '[CARD-DOD-QUOTED]', severity: active ? 'block' : 'warn', message: 'dod_command is one quoted string, and the loop runs it with its quotes; write it unquoted' });
  // `blockList` keeps the quotes of an item too, so a quoted path equals no changed file and overlaps no other card.
  for (const key of ['allow_paths', 'resources']) {
    for (const item of blockList(fm, key) ?? []) {
      if (CARD_RULES.quoted.test(item)) findings.push({ sentinel: '[CARD-LIST-QUOTED]', severity: active ? 'block' : 'warn', message: `${key}: the item ${item} is read with its quotes; write it unquoted` });
    }
  }
  if (!parsed.success) return { error: 'card schema violation', findings };
  const card = parsed.data;
  // --- scaffold rule set ---------------------------------------------------------------
  if (file && path.basename(file, '.md') !== card.id) findings.push({ sentinel: '[CARD-ID-FILENAME]', severity: 'block', message: `id ${card.id} != file name ${path.basename(file, '.md')}` });
  if (card.branch !== card.id) findings.push({ sentinel: '[CARD-BRANCH-DRIFT]', severity: 'block', message: `branch ${card.branch} must equal id ${card.id}` });
  if (path.basename(card.worktree.replace(/\\/g, '/')) !== card.id) findings.push({ sentinel: '[CARD-WORKTREE-DRIFT]', severity: 'block', message: `worktree leaf must equal id ${card.id}` });
  if (CARD_RULES.blockScalar.test(card.dod_command)) findings.push({ sentinel: '[CARD-DOD-BLOCK-SCALAR]', severity: 'block', message: 'dod_command is a bare block-scalar indicator' });
  if (CARD_RULES.noopDod.test(card.dod_command)) findings.push({ sentinel: '[CARD-DOD-NOOP]', severity: 'block', message: 'dod_command is a no-op' });
  if (/pwsh\s+-Command[^\n]*\$[A-Za-z_]/.test(card.dod_command)) findings.push({ sentinel: '[CARD-DOD-NESTED-VAR]', severity: 'block', message: 'no `$variable` inside a nested pwsh -Command payload (L95)' });
  const slashed = (p: string) => p.replace(/\\/g, '/').replace(/^\.\//, '');
  const codePath = (options.codePaths ?? ['src/']).map(slashed).find((prefix) => card.allow_paths.some((p) => slashed(p).startsWith(prefix)));
  if (codePath !== undefined && card.budget !== undefined && card.budget > MAX_CODE_CARD_BUDGET) {
    findings.push({ sentinel: '[CARD-SIZE]', severity: active && !card.size_exception?.trim() ? 'block' : 'warn', message: `budget ${card.budget} is over ${MAX_CODE_CARD_BUDGET} on a card that changes ${codePath}: split the card, or record who approved it and why as size_exception` });
  }
  if (card.allow_paths.length > 5 && !card.sweep) findings.push({ sentinel: '[CARD-SWEEP]', severity: advisory, message: `allow_paths has ${card.allow_paths.length} entries (>5) but no sweep` });
  if (CARD_RULES.tokenLiteral.test(text)) findings.push({ sentinel: '[CARD-TOKEN-LITERAL]', severity: 'block', message: 'template token literal {{...}} left in card' });
  if (CARD_RULES.placeholder.test(fm)) findings.push({ sentinel: '[CARD-PLACEHOLDER]', severity: 'warn', message: 'placeholder text (path/to/ or <...>) left in front matter' });
  if (card.review_gate && card.acceptance.length === 0) findings.push({ sentinel: '[CARD-ACCEPTANCE]', severity: advisory, message: 'review_gate declared without a non-empty acceptance list' });
  // requirements / citations; each id declared more than once gives one finding, since a citation of it names no single requirement (card T0-CARD-UNIQUE-REQ-IDS)
  const reqIds = new Set<string>();
  const repeated = new Set<string>();
  for (const r of card.requirements ?? []) {
    const m = r.match(CARD_RULES.requirementItem);
    if (!m || !m[2]?.trim()) continue;
    if (reqIds.has(m[1]!)) repeated.add(m[1]!);
    reqIds.add(m[1]!);
  }
  for (const id of repeated) findings.push({ sentinel: '[CARD-REQ-DUPLICATE]', severity: 'block', message: `requirement R${id} is declared more than once; give each requirement its own id` });
  // An item number is read as the goal's cards-projected step reads it: the digits before the first `.`, as a number.
  const itemNumbers = new Set<number>();
  const repeatedNumbers = new Set<number>();
  for (const acc of card.acceptance) {
    const digits = /^(\d+)\./.exec(acc)?.[1];
    if (digits !== undefined && itemNumbers.has(Number(digits))) repeatedNumbers.add(Number(digits));
    if (digits !== undefined) itemNumbers.add(Number(digits));
    for (const m of acc.matchAll(CARD_RULES.reqCitation)) {
      if (!reqIds.has(m[1]!)) findings.push({ sentinel: '[CARD-REQ-DANGLING]', severity: 'block', message: `acceptance cites [R${m[1]}] but no such requirement is declared` });
    }
    const verb = /^\s*\d+\.\s*(verify|test|confirm|check|ensure)\b/i.exec(acc);
    // An arm list joins numbers by `-`, `, `, ` to `, or ` and ` or ` or ` after an optional comma (issue 1440).
    if (verb && !/^\S*(?:[\\/]|\s+::\s+(?!(?:\[(?:R\d+|dod arms? \d+(?:(?:-|, | to |,? (?:and|or) )\d+)*)\]\s*)*$)\S)/.test(acc.slice(verb[0].length))) findings.push({ sentinel: '[CARD-ACC-VERB]', severity: 'warn', message: `acceptance item is an instruction, not a fact: "${acc.slice(0, 60)}"` });
  }
  for (const n of repeatedNumbers) findings.push({ sentinel: '[CARD-ACC-DUPLICATE]', severity: active ? 'block' : 'warn', message: `acceptance number ${n} is given to more than one item; give each acceptance item its own number` });
  for (const r of card.requirements ?? []) {
    if (!/\bshall\b/.test(r)) findings.push({ sentinel: '[CARD-REQ-EARS]', severity: 'warn', message: `requirement lacks a single "shall": "${r.slice(0, 60)}"` });
  }
  const words = options.report ? cardWords(text, fm, doc.body) : undefined;
  return { card, file, findings, body: doc.body, ...(words ? { words, advisory: draftAdvisory(card.id, words.total, doc.body), measures: cardMeasures(text, doc.body) } : {}) };
}

/**
 * The card-file lines `  - R<digits>. ` and `  - <digits>. `, and the body sentences by the recipe of `intent/ste-writing.md`: fenced
 * code dropped, an inline code span or an http(s) URL one word, a break after `.`, `;`, `!` or `?` before white space, at a list
 * marker and at a blank line, and sentences under three words dropped. The share is null when no sentence is left.
 */
function cardMeasures(text: string, body: string): NonNullable<ParsedCard['measures']> {
  const [requirementItems, acceptanceItems] = [/^ {2}- R[0-9]+\. /gm, /^ {2}- [0-9]+\. /gm].map((re) => text.match(re)?.length ?? 0) as [number, number];
  const kind = lineKinds();
  const opener = '[ \\t]*(?:(?:[-*+]|[0-9]+\\.)(?=\\s|$)|(?=\\n|$))'; // a list marker or a blank line, after a newline
  const span = new RegExp('\\\\[\\\\`]|(`+)(?!`)(?:[^\\n]|\\n(?!' + opener + '))*?(?<!`)\\1(?!`)|https?://\\S+|`+', 'g'); // an escape or an unclosed run stays text
  const prose = body.split(/\r?\n/).map((l) => (kind(l) === 'fence' ? '' : l)).join('\n').replace(span, (m, ticks) => (ticks || m.startsWith('http') ? '\u0001' : m));
  const lengths = `\n${prose}`.split(new RegExp('\\n' + opener)).flatMap((p) => p.split(/(?<=[.;!?])\s+/)).map((s) => s.split(/\s+/).filter(Boolean).reduce((n, t) => n + Math.max(1, t.split('\u0001').length - 1), 0)).filter((n) => n >= 3);
  const sentencesOver25 = lengths.filter((n) => n > 25).length;
  return { requirementItems, acceptanceItems, items: requirementItems + acceptanceItems, sentences: lengths.length, sentencesOver25, shareOver25: lengths.length > 0 ? sentencesOver25 / lengths.length : null };
}

/** Tokens of each `requirements:` and `acceptance:` key line, with the indented lines after it unless it holds an inline `[` list; of the rest but the two `---` lines; of the whole file. */
function cardWords(text: string, fm: string, body: string): NonNullable<ParsedCard['words']> {
  const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
  const lines = fm.split(/\r?\n/);
  const block = (key: string) => {
    const at = lines.findIndex((l) => new RegExp(`^${key}[ \\t]*:`).test(l));
    const end = /^[^:]*:\s*\[/.test(lines[at] ?? '') ? at + 1 : lines.findIndex((l, i) => i > at && !/^\s/.test(l));
    return at < 0 ? 0 : count(lines.slice(at, end < 0 ? undefined : end).join(' '));
  };
  const requirementsAcceptance = block('requirements') + block('acceptance');
  return { requirementsAcceptance, other: count(fm) + count(body) - requirementsAcceptance, total: count(text) };
}

/** The level-two headings of draft material that the report advisory names, in reason order. */
const DRAFT_SECTIONS = ['Design', 'Mutants', 'Size estimate', 'Shared hunks', 'Draft evidence'];

/** The reasons of a `T0-` card: more than 500 words in the whole file, then each line `## <name>` of `DRAFT_SECTIONS` outside a fenced code block; undefined when none holds. */
function draftAdvisory(id: string, total: number, body: string): string[] | undefined {
  const kind = lineKinds();
  const headings = new Set(body.split(/\r?\n/).filter((l) => kind(l) === 'heading').map((l) => l.trim()));
  const reasons = [...(total > 500 ? [`words ${total} > 500`] : []), ...DRAFT_SECTIONS.map((s) => `## ${s}`).filter((h) => headings.has(h))];
  return id.startsWith('T0-') && reasons.length > 0 ? reasons : undefined;
}

function parseInlineList(v: string | undefined): string[] | undefined {
  if (v === undefined) return undefined;
  const items = flowItems(v);
  if (!items) return v ? [v] : [];
  // A quoted item loses its pair of outer quotes (escapes stay as written); a plain item is read as written.
  return items.map((s) => s.match(/^(["'])(.*)\1$/)?.[2] ?? s).filter((s) => s.length > 0);
}

function extractNested(fm: string, parent: string, child: string): string | undefined {
  const lines = fm.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^${parent}[ \\t]*:`).test(l));
  if (start < 0) return undefined;
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (!/^\s+/.test(line)) break;
    const m = line.match(new RegExp(`^\\s+${child}[ \\t]*:[ \\t]*(.*)$`));
    if (m) return stripComment(m[1] ?? '').split('·')[0]?.trim();
  }
  return undefined;
}

export interface CardRegistry {
  dir: string;
  archiveDir?: string;
  cards: ParsedCard[];
  errors: Array<{ file: string; error: string; findings: CardFinding[] }>;
}

/** The card text with the value of its front-matter `status` set; every other byte stays. */
export function withCardStatus(text: string, status: Card['status']): string {
  const doc = splitFrontMatter(text);
  const head = doc ? text.slice(0, text.length - doc.body.length) : '';
  const value = scalarRange(head, 'status');
  if (!doc || !value || value.start === value.end) throw new Error('the card has no status in its front matter');
  return `${head.slice(0, value.start)}${status}${head.slice(value.end)}${doc.body}`;
}

export function loadCardRegistry(dir: string, archiveDir?: string, options: CardParseOptions = {}): CardRegistry {
  const cards: ParsedCard[] = [];
  const errors: CardRegistry['errors'] = [];
  const read = (d: string, archived: boolean) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d).sort()) {
      if (!name.endsWith('.md') || name.startsWith('_')) continue;
      const file = path.join(d, name);
      const result = parseCardText(readFileSync(file, 'utf8'), file, options);
      if ('error' in result) {
        // The command prints only the sentinels of an error entry, so its text holds each message, with the control and format characters of the card file escaped; that of a missing front matter repeats the error.
        const messages = result.findings.filter((f) => f.sentinel !== '[CARD-FM-MISSING]').map((f) => f.message);
        if (!archived) errors.push({ file, error: escapeMarks([result.error, ...messages].join('; ')), findings: result.findings });
        continue;
      }
      if (archived) result.findings = [];
      result.archived = archived;
      cards.push(result);
    }
  };
  read(dir, false);
  if (archiveDir) read(archiveDir, true);
  return { dir, archiveDir, cards, errors };
}

/**
 * What `loadCardRegistry(dir, archiveDir).cards.find` returns for `id`, with the loader's read errors (card
 * T0-FIND-CARD-SCAN): every file the loader reads is read, but only a file whose first front-matter `id` is `id` is
 * parsed, up to the first that parses.
 */
export function findRegistryCard(dir: string, archiveDir: string | undefined, id: string): ParsedCard | undefined {
  let hit: ParsedCard | undefined;
  const read = (d: string, archived: boolean) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d).sort()) {
      if (!name.endsWith('.md') || name.startsWith('_')) continue;
      const file = path.join(d, name);
      const text = readFileSync(file, 'utf8');
      const doc = hit ? undefined : splitFrontMatter(text);
      if (!doc || scalar(doc.frontMatter, 'id') !== id) continue;
      const result = parseCardText(text, file);
      if ('error' in result) continue;
      if (archived) result.findings = [];
      result.archived = archived;
      hit = result;
    }
  };
  read(dir, false);
  if (archiveDir) read(archiveDir, true);
  return hit;
}

/** The first `(replaces <id>` of a card title; the id is the longest text there that matches CARD_ID_REGEX (card T0-REPLACES-LINK). */
const REPLACES_IN_TITLE = new RegExp(`\\(replaces (${CARD_ID_REGEX.source.replace(/^\^|\$$/g, '')})`);

/**
 * Whether `file` (absolute, or relative to `root`) is a plan source the context pack reads: a `.md` file in any letter
 * case inside `root` and inside `plansDir` or `docs/plans` there (card T0-PLAN-REF-VALIDATE). The check is lexical.
 */
export function isPlanSource(file: string, root: string, plansDir: string): boolean {
  const target = path.resolve(root, file);
  const within = (dir: string) => { const rel = path.relative(path.resolve(root, dir), target); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
  return path.extname(target).toLowerCase() === '.md' && within('.') && [plansDir, 'docs/plans'].some((dir) => within(dir));
}

/** The default context pack budget: UTF-8 bytes of the pack's JSON (card T0-CARD-CONTEXT-MINIMUM). */
export const CONTEXT_PACK_BUDGET = 8192;

/** The context pack fields a worker receives intact, every source field empty and `truncated` at its shortest: the fewest bytes the pack takes. */
export function mandatoryContextPack(card: Card, tokenBudget = CONTEXT_PACK_BUDGET) { return { tokenBudget, planRef: card.plan_ref ?? null, planSection: '', acceptance: card.acceptance, allow_paths: card.allow_paths, non_goals: card.non_goals ?? [], lessons: [] as string[], missingSources: [] as string[], truncated: { lessons: 0, plan: true } }; }

/**
 * Cross-card checks: dangling references, duplicate ids, replacement links, parallel overlap; with `planSources`, a
 * `plan_ref` the context pack refuses (card T0-PLAN-REF-VALIDATE).
 */
export function validateRegistry(registry: CardRegistry, tierPaths: { tierS?: string[]; tier0?: string[]; frozen?: string[] } = {}, planSources?: { root: string; plansDir: string }): Map<string, CardFinding[]> {
  const out = new Map<string, CardFinding[]>();
  // One index per call, id -> [registry position, card] in registry order (card T0-REGISTRY-ID-INDEX).
  const byId = new Map<string, Array<[number, ParsedCard]>>();
  registry.cards.forEach((c, i) => { const bucket = byId.get(c.card.id); if (bucket) bucket.push([i, c]); else byId.set(c.card.id, [[i, c]]); });
  for (const parsed of registry.cards) {
    const findings = [...parsed.findings];
    // A card is archived when the registry read it from the archive directory. A card with no record of that (a registry
    // built by hand) is archived when its file lies inside that directory, which a sibling whose name starts with the
    // directory's name does not.
    const isArchived = parsed.archived ?? (registry.archiveDir !== undefined && parsed.file !== undefined && liesInside(registry.archiveDir, parsed.file));
    if (!isArchived) {
      // One id, one card: a second file with the id (a copy left in the archive or beside the card) makes every lookup by id ambiguous.
      const twins = byId.get(parsed.card.id)!.map(([, other]) => other).filter((other) => other !== parsed && !sameFile(other.file, parsed.file));
      if (twins.length) findings.push({ sentinel: '[CARD-ID-DUPLICATE]', severity: 'block', message: `id ${parsed.card.id} is also the id of ${twins.map((t) => t.file ?? 'another card').join(', ')}` });
      for (const dep of parsed.card.depends_on) if (!byId.has(dep)) findings.push({ sentinel: '[CARD-REF-DANGLING]', severity: 'block', message: `depends_on ${dep} does not resolve` });
      for (const p of parsed.card.parallelizable_with) if (!byId.has(p)) findings.push({ sentinel: '[CARD-REF-DANGLING]', severity: 'block', message: `parallelizable_with ${p} does not resolve` });
      // The card a title says this card replaces must name it in superseded_by, the link the board, worktree reclaim and
      // review stats follow; without it the replaced card still reads as work to do. Only the first `(replaces <id>` is read.
      const replacedId = REPLACES_IN_TITLE.exec(parsed.card.title)?.[1];
      const replaced = replacedId === undefined ? undefined : byId.get(replacedId)?.[0]![1].card;
      if (replaced && replaced.superseded_by !== parsed.card.id) findings.push({ sentinel: '[CARD-REPLACES-UNLINKED]', severity: 'block', message: `the title of ${parsed.card.id} says it replaces ${replacedId}, but ${replacedId} has ${replaced.superseded_by ? `superseded_by ${replaced.superseded_by}` : 'no superseded_by'}; add the line \`superseded_by: ${parsed.card.id}\` to ${replacedId}` });
      const computed = computeTier(parsed.card.allow_paths, tierPaths);
      if (parsed.card.tier && rank(parsed.card.tier) < rank(computed)) findings.push({ sentinel: '[CARD-TIER-LOWER]', severity: 'block', message: `declared tier ${parsed.card.tier} is below computed ${computed}` });
      findings.push({ sentinel: '[CARD-TIER]', severity: 'warn', message: `id=${parsed.card.id} tier=${parsed.card.tier ?? computed} reason=${parsed.card.tier ? 'declared' : 'computed from allow_paths'}` });
      // The goal stops in project-cards with this finding, not at its first run-card; only the part before the first `#` names the file.
      const planFile = parsed.card.plan_ref?.split('#')[0];
      if (planSources && planFile && !isPlanSource(planFile, planSources.root, planSources.plansDir)) {
        const active = parsed.card.status !== 'merged' && !parsed.card.superseded_by;
        findings.push({ sentinel: '[CARD-PLAN-REF]', severity: active ? 'block' : 'warn', message: `plan_ref ${parsed.card.plan_ref} is not Markdown under plansDir (${planSources.plansDir}) or docs/plans, so the context pack refuses it; move the plan there or point plan_ref to a plan file there` });
      }
      // The pack refuses a card whose mandatory fields alone exceed the default budget, but only at dispatch.
      const contextBytes = Buffer.byteLength(JSON.stringify(mandatoryContextPack(parsed.card)), 'utf8');
      if (contextBytes > CONTEXT_PACK_BUDGET) findings.push({ sentinel: '[CARD-CONTEXT-SIZE]', severity: parsed.card.status !== 'merged' && !parsed.card.superseded_by ? 'block' : 'warn', message: `the context pack of ${parsed.card.id} takes at least ${contextBytes} bytes, over the limit of ${CONTEXT_PACK_BUDGET}; shorten acceptance and non_goals, keeping each required behaviour, proof id, edge case and exclusion in the card's contract fields; move only examples and supporting evidence to the card body; split the card if its binding terms still exceed the limit` });
      // Each declared id once, its cards in registry order, the declaring card left out.
      const declared = [...new Set(parsed.card.parallelizable_with)].flatMap((id) => byId.get(id) ?? []).sort((a, b) => a[0] - b[0]);
      for (const [, other] of declared) {
        if (other === parsed) continue;
        const overlap = overlappingEntries(parsed.card.allow_paths, other.card.allow_paths);
        const glob = overlap?.some((e) => /[*?[]/.test(e)) ? '; an entry with *, ? or [ is read as its text before the first of them, as the scheduler reads it' : '';
        if (overlap) findings.push({ sentinel: '[CARD-PARALLEL-OVERLAP]', severity: 'block', message: `parallelizable_with ${other.card.id} but allow_paths overlap: ${JSON.stringify(overlap[0])} and ${JSON.stringify(overlap[1])}${glob}` });
      }
    }
    // Findings are keyed by id, so two cards with one id share an entry: each adds to it and neither replaces the other's.
    out.set(parsed.card.id, [...(out.get(parsed.card.id) ?? []), ...findings]);
  }
  return out;
}

/** Whether `file` lies inside `dir`, compared as paths, so `tasks-active/x.md` is not inside `tasks`. */
function liesInside(dir: string, file: string): boolean {
  const rel = path.relative(dir, file);
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

/** Whether two cards were read from one file: a directory named as both the card and the archive directory holds each card once. */
function sameFile(a: string | undefined, b: string | undefined): boolean {
  return a !== undefined && b !== undefined && path.relative(a, b) === '';
}

function rank(t: ProjectTier): number {
  return t === 'S' ? 2 : t === '1' ? 1 : 0;
}

/** Tier is computed, never chosen: any Tier-S path => S; every entry Tier-0 => 0; else 1. Empty TierS list => every card is S. */
export function computeTier(allowPaths: string[], tierPaths: { tierS?: string[]; tier0?: string[]; frozen?: string[] }): ProjectTier {
  const tierS = tierPaths.tierS ?? [];
  if (tierS.length === 0) return 'S';
  const norm = (p: string) => p.replace(/\\/g, '/').toLowerCase();
  const matchesS = (p: string) => tierS.some((s) => norm(p).startsWith(norm(s)) || norm(s).startsWith(norm(p))) || (tierPaths.frozen ?? []).some((f) => safeRegex(f).test(norm(p)));
  if (allowPaths.some(matchesS)) return 'S';
  const tier0 = tierPaths.tier0 ?? [];
  const matches0 = (p: string) => tier0.some((z) => (z.startsWith('*.') ? norm(p).endsWith(z.slice(1).toLowerCase()) : norm(p).startsWith(norm(z))));
  if (tier0.length && allowPaths.every(matches0)) return '0';
  return '1';
}

function safeRegex(fragment: string): RegExp {
  try {
    return new RegExp(fragment, 'i');
  } catch {
    return /.^/; // unknown fragment resolves to S at the call site by never matching here; caller treats empty as S
  }
}

export interface NewCardInput {
  id: string;
  title: string;
  allowPaths: string[];
  dodCommand: string;
  acceptance: string[];
  requirements?: string[];
  dependsOn?: string[];
  planRef?: string;
  budget?: number;
  worktreeRoot?: string;
  reviewGate?: string;
  nonGoals?: string[];
  diagnosis?: { root_cause: string; same_class?: string };
  tdd?: boolean;
  freeze?: boolean;
  migrationPhase?: Card['migration_phase'];
  resources?: string[];
  deliverable: string;
  dodAssert?: string;
}

export function renderCard(input: NewCardInput): string {
  if (!CARD_ID_REGEX.test(input.id)) throw new Error(`invalid card id ${input.id}`);
  const data: Record<string, unknown> = {
    id: input.id,
    title: input.title,
    status: 'todo',
    branch: input.id,
    worktree: `${input.worktreeRoot ?? 'C:\\wt'}\\${input.id}`,
    allow_paths: input.allowPaths,
    dod_command: input.dodCommand,
    dod_exit: 0,
  };
  if (input.reviewGate) data['review_gate'] = input.reviewGate;
  data['acceptance'] = input.acceptance;
  if (input.requirements?.length) data['requirements'] = input.requirements;
  if (input.dependsOn?.length) data['depends_on'] = input.dependsOn;
  if (input.planRef) data['plan_ref'] = input.planRef;
  data['budget'] = input.budget ?? MAX_CODE_CARD_BUDGET;
  if (input.nonGoals?.length) data['non_goals'] = input.nonGoals;
  if (input.diagnosis) data['diagnosis'] = input.diagnosis;
  if (input.dodAssert) data['dod_assert'] = input.dodAssert;
  if (input.tdd === false) data['tdd'] = false;
  if (input.freeze) data['freeze'] = true;
  if (input.migrationPhase) data['migration_phase'] = input.migrationPhase;
  if (input.resources?.length) data['resources'] = input.resources;
  // The DoD is stated once, in the front matter; the body ends after the deliverable.
  const body = `\n# ${input.id}\n\n## Deliverable\n${input.deliverable}\n`;
  // A nonempty list is written one item to a line, as `blockList` reads it; `dod_command` as given, as `scalar` reads it; every other value as YAML writes it.
  const isList = (value: unknown): value is string[] => Array.isArray(value) && value.length > 0;
  const text = Object.entries(data).map(([key, value]) => (isList(value) ? `${key}:\n${value.map((item) => `  - ${item}\n`).join('')}` : key === 'dod_command' ? `${key}: ${input.dodCommand}\n` : YAML.stringify({ [key]: value }, { lineWidth: 0 }))).join('').trimEnd();
  // An item or a command the reader would return changed (a line break, a comment, an outer space) is refused, never written.
  // The command's error names the field only, so a command is never echoed (T0-CARD-DOD-ROUNDTRIP).
  if (scalar(text, 'dod_command') !== input.dodCommand) throw new Error('renderCard: dod_command cannot be written to a card unchanged');
  for (const [key, value] of Object.entries(data)) {
    if (isList(value) && JSON.stringify(blockList(text, key)) !== JSON.stringify(value)) throw new Error(`renderCard: an item of ${key} cannot be written to a card unchanged`);
  }
  return `---\n${text}\n---\n${body}`;
}
