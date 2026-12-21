/**
 * Stage 2 artifact: spec.md — requirements and design written once with organisational
 * skills applied (brand, security, UX, compliance). Requirements use the scaffold's EARS
 * five patterns and are cited by acceptance items with `[R<n>]`.
 */
import { splitFrontMatter } from './frontmatter.ts';
import { sectionMap } from './intent.ts';

export interface Spec {
  slug: string;
  title: string;
  intentRef: string;
  status: 'draft' | 'review' | 'accepted';
  createdAt: string;
  skillsApplied: string[];
  requirements: string[]; // EARS lines, "R1. The <system> shall ..."
  design: string;
  interfaces: string;
  dataModel: string;
  flaggedConcerns: Array<{ policy: string; concern: string; owner?: string }>;
  nonGoals: string[];
  acceptance: string[]; // Given/When/Then or fact lines citing [R<n>]
}

const EARS_PATTERNS: Array<{ name: string; re: RegExp }> = [
  { name: 'Ubiquitous', re: /^R\d+\.\s+The\s+.+?\s+shall\s+.+\.$/ },
  { name: 'Event-Driven', re: /^R\d+\.\s+WHEN\s+.+?,\s*the\s+.+?\s+shall\s+.+\.$/ },
  { name: 'State-Driven', re: /^R\d+\.\s+WHILE\s+.+?,\s*the\s+.+?\s+shall\s+.+\.$/ },
  { name: 'Unwanted', re: /^R\d+\.\s+IF\s+.+?,\s*THEN\s+the\s+.+?\s+shall\s+.+\.$/ },
  { name: 'Optional', re: /^R\d+\.\s+WHERE\s+.+?,\s*the\s+.+?\s+shall\s+.+\.$/ },
];

/** The Design text of templates/specs/_TEMPLATE.md, which counts as no design. */
const DESIGN_PROMPT = '<architecture, module boundaries, sequence of the main flow>';
const BANNED_WORDS = /\b(should|could|might|appropriately|quickly|robust|seamless|world-class|user-friendly|easy|fast|as needed|etc\.?)\b/i;

export function classifyEars(line: string): { pattern?: string; problems: string[] } {
  const problems: string[] = [];
  const shallCount = (line.match(/\bshall\b/g) ?? []).length;
  if (shallCount !== 1) problems.push(`expected exactly one "shall", found ${shallCount}`);
  if (BANNED_WORDS.test(line)) problems.push(`vague wording: ${line.match(BANNED_WORDS)?.[0]}`);
  const pattern = EARS_PATTERNS.find((p) => p.re.test(line.trim()))?.name;
  if (!pattern) problems.push('does not match an EARS pattern (Ubiquitous / WHEN / WHILE / IF…THEN / WHERE)');
  if (/\[TBD:[^\]]*\]/.test(line) === false && /\b\d+\s*(?:(?:ms|s|seconds|minutes|rps|qps)\b|%)/.test(line) && /\[SOURCE:/.test(line) === false) {
    problems.push('numeric limit without [SOURCE:…] evidence or [TBD: closed question]');
  }
  return { pattern, problems };
}

export interface SpecValidation {
  ok: boolean;
  problems: string[];
  requirements: Array<{ id: string; line: string; pattern?: string; problems: string[] }>;
}

export function parseSpec(text: string): SpecValidation {
  const doc = splitFrontMatter(text);
  const problems: string[] = [];
  if (!doc) return { ok: false, problems: ['missing front matter'], requirements: [] };
  const sections = sectionMap(doc.body);
  for (const s of ['requirements (ears)', 'design', 'acceptance']) if (!sections.has(s)) problems.push(`missing section "## ${s}"`);
  const design = sections.get('design');
  if (design === '' || design === DESIGN_PROMPT) problems.push('section "## design" is empty or still a placeholder');
  const reqLines = (sections.get('requirements (ears)') ?? '')
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*+]|\d+[.)])\s*/, '').trim())
    .filter((l) => /^R\d+\./.test(l));
  const requirements = reqLines.map((line) => {
    const id = line.match(/^(R\d+)\./)![1]!;
    const c = classifyEars(line);
    return { id, line, pattern: c.pattern, problems: c.problems };
  });
  // An entry (a line at a list mark `-`, `*`, `+`, `1.` or `1)`, or with no indent) whose id ends in a mark other than `.`, not before another id, declares nothing.
  for (const l of (sections.get('requirements (ears)') ?? '').split('\n')) {
    const id = /^(?:\s*(?:[-*+]|\d+[.)])\s*)?(R\d+)\s*[:;,)\-\u2013\u2014](?!\s*R\d)/.exec(l)?.[1];
    if (id) problems.push(`requirement ${id} is not declared: write "${id}." before its text`);
  }
  if (requirements.length === 0) problems.push('no EARS requirements (R<n>. ... shall ...)');
  const ids = new Set<string>();
  const repeated = new Set<string>();
  for (const r of requirements) (ids.has(r.id) ? repeated : ids).add(r.id);
  for (const id of repeated) problems.push(`requirement ${id} is declared more than once`);
  // An item starts at a list marker or after a blank line; any other nonblank line continues the item before it.
  const acc: string[] = [];
  let prev = '';
  for (const line of (sections.get('acceptance') ?? '').split('\n')) {
    if (line.trim()) acc.push(!prev.trim() || /^\s*(?:[-*+]|\d+[.)])\s/.test(line) ? line : `${acc.pop()}\n${line}`);
    prev = line;
  }
  for (const [i, a] of acc.entries()) {
    if (!/\[R\d+\]/.test(a)) problems.push(`acceptance item ${i + 1} cites no requirement; cite one as [R<n>]`);
    for (const m of a.matchAll(/\[(R\d+)\]/g)) if (!ids.has(m[1]!)) problems.push(`acceptance cites ${m[1]} which is not declared`);
  }
  if (acc.length === 0) problems.push('no acceptance items');
  // A closed question is a nonblank `[TBD: ...]` on one line. Its removal leaves a line break, which keeps the words beside it apart.
  const open = doc.body.replace(/\[TBD:([^[\]\n\r\u2028\u2029]*)\]/g, (span, q: string) => (q.trim() ? '\n' : span));
  if (/\b(TBD|TODO|FIXME|XXX)\b/.test(open)) problems.push('unresolved TBD/TODO marker without a closed question');
  if (/<(?:system|observable response|fact that means done|trigger|state|condition|feature)>/i.test(doc.body)) problems.push('template placeholders (<system>, <observable response>, <fact that means done>) still present');
  for (const r of requirements) for (const p of r.problems) problems.push(`${r.id}: ${p}`);
  return { ok: problems.length === 0, problems, requirements };
}
