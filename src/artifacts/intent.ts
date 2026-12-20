/**
 * Stage 1 artifact: intent.md (Anthropic AI-native SDLC playbook).
 *
 * "Ideas enter as version-controlled intent." Sections: Problem, Proposed outcome, Affected
 * users and systems, Constraints, Open questions. The product owner merges or closes.
 * Findings from Stage 6 (Maintain) re-enter the loop as intent.md too.
 */
import { createHash } from 'node:crypto';
import { renderFrontMatter, splitFrontMatter } from './frontmatter.ts';

export interface Intent {
  slug: string;
  title: string;
  author: string;
  status: 'draft' | 'review' | 'accepted' | 'closed';
  createdAt: string;
  source?: 'human' | 'incident' | 'security-scan' | 'on-call';
  problem: string;
  proposedOutcome: string;
  affected: string;
  constraints: string;
  openQuestions: string[];
  /** Linkage to a legacy tracker record (playbook sidebar: "Linkage as minimum"). */
  trackerRef?: string;
  evidence?: string[];
}

/** The ASCII slug of `text`; with none, `intent-` and a digest of the title when it holds a letter or a number, else `intent`. */
export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  if (slug) return slug;
  const title = text.trim().normalize('NFC');
  return /[\p{L}\p{N}]/u.test(title) ? `intent-${createHash('sha256').update(title).digest('hex').slice(0, 12)}` : 'intent';
}

export function renderIntent(intent: Intent): string {
  const fm: Record<string, unknown> = {
    slug: intent.slug,
    title: intent.title,
    author: intent.author,
    status: intent.status,
    created: intent.createdAt,
    source: intent.source ?? 'human',
  };
  if (intent.trackerRef) fm['tracker_ref'] = intent.trackerRef;
  const body = [
    `# Intent: ${intent.title}`,
    `Author: ${intent.author}. Status: ${intent.status}.`,
    '',
    '## Problem',
    intent.problem.trim() || '(state the problem in plain language)',
    '',
    '## Proposed outcome',
    intent.proposedOutcome.trim() || '(what changes for users when this is done)',
    '',
    '## Affected users and systems',
    intent.affected.trim() || '(who and what is touched)',
    '',
    '## Constraints',
    intent.constraints.trim() || '(hard constraints: data, auth, compatibility, deadlines)',
    '',
    '## Open questions',
    ...(intent.openQuestions.length ? intent.openQuestions.map((q) => `- ${q}`) : ['- (none)']),
    ...(intent.evidence?.length ? ['', '## Evidence', ...intent.evidence.map((e) => `- ${e}`)] : []),
    '',
  ].join('\n');
  return renderFrontMatter(fm, body);
}

const REQUIRED_SECTIONS = ['Problem', 'Proposed outcome', 'Affected users and systems', 'Constraints', 'Open questions'];
/** The prompts a section holds until it is written, each compared with the whole section: the renderer's default, then the text of templates/intent/_TEMPLATE.md. */
const PROMPTS: Record<string, string[]> = {
  problem: ['(state the problem in plain language)', '<Who is hurt today, how often, what it costs. Plain language, no solution yet.>'],
  'proposed outcome': ['(what changes for users when this is done)', '<What users can do when this is done. Observable, not a design.>'],
  'affected users and systems': ['(who and what is touched)', '<Roles, teams, services, APIs, data stores touched.>'],
  constraints: ['(hard constraints: data, auth, compatibility, deadlines)', '<Hard constraints: data classification, authentication, compatibility, deadlines, budgets.>'],
};
/** The question of templates/intent/_TEMPLATE.md: a placeholder as any item of the Open questions list. */
const TEMPLATE_QUESTION = '<question the product owner must answer before spec>';

export interface IntentValidation {
  ok: boolean;
  problems: string[];
  intent?: Partial<Intent>;
}

const LIST_MARKER = /^\s*(?:[-*+]|\d+[.)])(?:\s+|$)/;

/** One item per list item or paragraph: a line with no list marker that follows a line of text continues its item. */
function openQuestionsOf(section: string): string[] {
  const items: string[] = [];
  let open = false;
  for (const line of section.split('\n')) {
    const text = line.replace(LIST_MARKER, '').trim();
    if (open && text && !LIST_MARKER.test(line)) items[items.length - 1] += ` ${text}`;
    else if (text) items.push(text);
    open = Boolean(text);
  }
  return items.filter((q) => !/^\(none(?:[:;][^()]*)?\)$/.test(q));
}

export function parseIntent(text: string): IntentValidation {
  const doc = splitFrontMatter(text);
  const problems: string[] = [];
  if (!doc) return { ok: false, problems: ['missing front matter'] };
  if (doc.yamlError) problems.push(`front matter: ${doc.yamlError}`);
  const fm = doc.yaml ?? {};
  const sections = sectionMap(doc.body);
  const questions = openQuestionsOf(sections.get('open questions') ?? '');
  for (const s of REQUIRED_SECTIONS) {
    const content = sections.get(s.toLowerCase());
    if (content === undefined) problems.push(`missing section "## ${s}"`);
    else if (!content.trim() || (PROMPTS[s.toLowerCase()] ?? []).includes(content.trim()) || (s === 'Open questions' && questions.includes(TEMPLATE_QUESTION))) problems.push(`section "## ${s}" is empty or still a placeholder`);
  }
  if (!fm['title']) problems.push('front matter needs title');
  if (!fm['status'] || !['draft', 'review', 'accepted', 'closed'].includes(String(fm['status']))) problems.push('status must be draft|review|accepted|closed');
  return {
    ok: problems.length === 0,
    problems,
    intent: {
      slug: typeof fm['slug'] === 'string' ? fm['slug'] : undefined,
      title: typeof fm['title'] === 'string' ? fm['title'] : undefined,
      author: typeof fm['author'] === 'string' ? fm['author'] : undefined,
      status: fm['status'] as Intent['status'],
      problem: sections.get('problem') ?? '',
      proposedOutcome: sections.get('proposed outcome') ?? '',
      affected: sections.get('affected users and systems') ?? '',
      constraints: sections.get('constraints') ?? '',
      openQuestions: questions,
      trackerRef: typeof fm['tracker_ref'] === 'string' ? fm['tracker_ref'] : undefined,
    },
  };
}

export function sectionMap(body: string): Map<string, string> {
  const map = new Map<string, string>();
  let current: string | undefined;
  let buf: string[] = [];
  const flush = () => {
    if (current !== undefined) map.set(current, buf.join('\n').trim());
  };
  for (const line of body.split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) {
      flush();
      current = m[1]!.toLowerCase();
      buf = [];
    } else if (current !== undefined) {
      buf.push(line);
    }
  }
  flush();
  return map;
}
