/**
 * Stage 3 artifact: plan.md — produced in plan mode before implementation.
 *
 * Playbook shape: Files that change / Order of work / Risks / Proof. Scaffold shape adds the
 * ten PLAN-TEMPLATE sections for T1/T2 goals (goal & boundaries, minimal loop, stack,
 * structure, module design, data model & state machine, contracts, task split with
 * dependencies and parallel windows, acceptance, risks, after-merge). Definition-of-Ready
 * gates (borrowed from ai-sdlc DoR) decide `admit` vs `needs-clarification`.
 */
import { quotedText } from '../core/quoted-text.ts';
import { CARD_ID_REGEX } from '../core/types.ts';
import { splitFrontMatter } from './frontmatter.ts';
import { sectionMap } from './intent.ts';

export interface PlanCardRow {
  id: string;
  priority: 'MUST' | 'SHOULD' | 'COULD';
  output: string;
  dependsOn: string[];
  parallelWindow?: string;
  freezePoint?: boolean;
}

export interface Plan {
  slug: string;
  title: string;
  specRef: string;
  size: 'T0-bugfix' | 'T0' | 'T1' | 'T2';
  status: 'draft' | 'approved';
  createdAt: string;
  approvedBy?: string;
  filesThatChange: string[];
  orderOfWork: string[];
  risks: string[];
  proof: string[];
  /** T1/T2 extended sections. */
  goalAndBoundaries?: string;
  minimalLoop?: string;
  stack?: string;
  structure?: string;
  moduleDesign?: string;
  dataModel?: string;
  contracts?: string;
  cards?: PlanCardRow[];
  afterMerge?: string;
}

export interface DorGate {
  gateId: number;
  name: string;
  verdict: 'pass' | 'fail' | 'skip';
  severity: 'block' | 'warn';
  finding?: string;
  clarificationQuestion?: string;
}

export interface PlanReadiness {
  overall: 'admit' | 'needs-clarification';
  gates: DorGate[];
  questions: string[];
}

/** `???` stands outside the word group: `\b` needs a word character beside it, which a punctuation marker does not have. */
const MARKERS = /\b(TBD|TODO|XXX|FIXME|not sure|decide later|to be determined|placeholder)\b|\?\?\?/i;
/** A closed question, `[TBD: which backend?]`: the one marker a ready plan may carry. Its text is on one line, holds no bracket and is not blank. */
const CLOSED_TBD = /\[TBD:([^[\]\n\r\u2028\u2029]*)\]/g;
/** The list prompts and example task rows of templates/plans/_TEMPLATE.md, which count as no content. Each is matched whole: an item without its `-` or `1.` mark, a row without the spaces around its pipes. */
const SHIPPED_DEFAULTS = new Set(['<path/to/file.ts>', '<path/to/new-file.ts> (new)', '<first bounded step; freeze/interface work first>', '<next step>', '<what could break: shared resources, rate limits, data contracts>',
  '<test / screenshot / measurement per outcome>', '|T1-EXAMPLE-CONTRACT|MUST|<one-line output>|-|-|yes|', '|T1-EXAMPLE-IMPL|MUST|<one-line output>|T1-EXAMPLE-CONTRACT|W1|-|']);

/** Definition-of-Ready for a plan: pure gates, block on fail. */
export function evaluatePlanReadiness(text: string, options: { fileExists?: (p: string) => boolean; light?: boolean } = {}): PlanReadiness {
  const doc = splitFrontMatter(text);
  const body = doc?.body ?? text;
  const sections = sectionMap(body);
  const gates: DorGate[] = [];
  // Removed text leaves a line break: with no gap the words on its two sides would join, hiding a marker or making one,
  // and no marker contains a line break.
  const stripped = body.replace(/```[\s\S]*?```/g, '\n');

  const files = (sections.get('files that change') ?? '').split('\n').map((l) => l.replace(/^\s*-\s*/, '').trim()).filter((l) => l && !l.startsWith('(') && !SHIPPED_DEFAULTS.has(l));
  gates.push({ gateId: 1, name: 'files named', verdict: files.length ? 'pass' : 'fail', severity: 'block', finding: files.length ? undefined : 'no files listed under "Files that change"', clarificationQuestion: files.length ? undefined : 'Which files change?' });

  const order = (sections.get('order of work') ?? '').split('\n').filter((l) => /^\s*\d+\./.test(l) && !/\(first bounded step\)/.test(l) && !SHIPPED_DEFAULTS.has(l.replace(/^\s*\d+\.\s*/, '').trim()));
  gates.push({ gateId: 2, name: 'order of work', verdict: order.length >= 1 && order.length <= 20 ? 'pass' : 'fail', severity: 'block', finding: order.length ? (order.length > 20 ? 'more than 20 steps; split the plan' : undefined) : 'no ordered steps', clarificationQuestion: order.length ? undefined : 'What is the order of work?' });

  // Each closed question is removed before the search, so it exempts itself and no other marker of the plan. It leaves a
  // line break, as a fence does: a space would join `not` and `sure` on its two sides into the marker `not sure`.
  const marker = stripped.replace(CLOSED_TBD, (span, q: string) => (q.trim() ? '\n' : span)).match(MARKERS);
  gates.push({ gateId: 3, name: 'no open markers', verdict: marker ? 'fail' : 'pass', severity: 'block', finding: marker ? `open marker "${marker[0]}"` : undefined, clarificationQuestion: marker ? `Resolve "${marker[0]}" or convert it to a closed [TBD: question]` : undefined });

  const proof = (sections.get('proof') ?? '').split('\n').map((l) => l.replace(/^\s*-\s*/, '').trim()).filter((l) => l && !l.startsWith('(') && !SHIPPED_DEFAULTS.has(l));
  gates.push({ gateId: 4, name: 'proof stated', verdict: proof.length ? 'pass' : 'fail', severity: 'block', finding: proof.length ? undefined : 'no proof (tests/screenshots/measurements) declared', clarificationQuestion: proof.length ? undefined : 'What proves the change works?' });

  const risks = (sections.get('risks') ?? '').split('\n').map((l) => l.replace(/^\s*-\s*/, '').trim()).filter((l) => l && !l.startsWith('(') && !SHIPPED_DEFAULTS.has(l));
  gates.push({ gateId: 5, name: 'risks considered', verdict: risks.length ? 'pass' : 'skip', severity: 'warn', finding: risks.length ? undefined : 'no risks listed (soft)' });

  if (options.fileExists) {
    const missing = files.filter((f) => !/\(new\)/i.test(f)).map((f) => f.replace(/\s+\(.*\)$/, '')).filter((f) => !options.fileExists!(f));
    gates.push({ gateId: 6, name: 'existing files resolve', verdict: missing.length ? 'fail' : 'pass', severity: 'block', finding: missing.length ? `files not found: ${missing.slice(0, 5).join(', ')}` : undefined, clarificationQuestion: missing.length ? 'Are these files new? Mark them (new) or fix the paths.' : undefined });
  } else {
    gates.push({ gateId: 6, name: 'existing files resolve', verdict: 'skip', severity: 'warn', finding: 'no file resolver supplied' });
  }

  if (!options.light) {
    const table = sections.get('7. task split (dependencies and parallel windows)') ?? '';
    const rows = table.split('\n').filter((l) => /^\|\s*T\d+-/.test(l) && !SHIPPED_DEFAULTS.has(l.trim().replace(/\s*\|\s*/g, '|')));
    // `aidlc cards project` writes the id and the dependencies of these rows into cards, and a card with another text there does not load.
    const wrong = parsePlanCards(text).flatMap(({ id, dependsOn }) => [
      ...(CARD_ID_REGEX.test(id) ? [] : [`card ${quotedText(id, Infinity)}`]),
      ...dependsOn.filter((d) => !CARD_ID_REGEX.test(d)).map((d) => `depends_on ${quotedText(d, Infinity)} of ${quotedText(id, Infinity)}`),
    ]);
    const [finding, clarificationQuestion] = !rows.length ? ['T1/T2 plan has no card rows in the task split table', 'How is the work split into cards?']
      : wrong.length ? [`not a card id in the task split table: ${wrong.slice(0, 5).join(', ')}${wrong.length > 5 ? ` and ${wrong.length - 5} more` : ''}`, 'Which cards does the task split name? Write each card and each dependency as a card id of the form T<number>-<NAME> in capitals, such as T1-STATUS-API, with commas between several dependencies and "-" for no dependency.']
      : [];
    gates.push({ gateId: 7, name: 'task split present', verdict: finding ? 'fail' : 'pass', severity: 'block', finding, clarificationQuestion });
  }

  const overall = gates.some((g) => g.verdict === 'fail' && g.severity === 'block') ? 'needs-clarification' : 'admit';
  return { overall, gates, questions: gates.map((g) => g.clarificationQuestion).filter((q): q is string => Boolean(q)) };
}

/**
 * The cells of a task-table row. A pipe after an odd run of backslashes is text and loses the backslash before it; other
 * backslashes stay. The text after the last unescaped pipe is a cell unless it is blank, as after a closing pipe.
 */
function tableCells(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let run = 0; // backslashes directly before ch
  for (const ch of line) {
    if (ch === '|' && run % 2 === 0) {
      cells.push(cell.trim());
      cell = '';
    } else cell = ch === '|' ? cell.slice(0, -1) + ch : cell + ch;
    run = ch === '\\' ? run + 1 : 0;
  }
  return cell.trim() ? [...cells.slice(1), cell.trim()] : cells.slice(1);
}

/** Parse the task-split table rows into card rows (for projection). */
export function parsePlanCards(text: string): PlanCardRow[] {
  const doc = splitFrontMatter(text);
  const sections = sectionMap(doc?.body ?? text);
  const table = sections.get('7. task split (dependencies and parallel windows)') ?? '';
  const rows: PlanCardRow[] = [];
  for (const line of table.split('\n')) {
    if (!/^\|\s*T\d+-/.test(line)) continue;
    const cells = tableCells(line);
    const [id, priority, output, deps, window, freeze] = cells;
    if (!id) continue;
    rows.push({
      id,
      priority: (['MUST', 'SHOULD', 'COULD'].includes(priority ?? '') ? priority : 'MUST') as PlanCardRow['priority'],
      output: output ?? '',
      dependsOn: (deps ?? '').split(',').map((d) => d.trim()).filter((d) => d && d !== '-'),
      parallelWindow: window && window !== '-' ? window : undefined,
      freezePoint: /yes|true|freeze/i.test(freeze ?? ''),
    });
  }
  return rows;
}
