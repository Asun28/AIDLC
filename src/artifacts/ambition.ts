/** The ambition assessment of plans/ambition-step.md, section 6: its shape rules V1, V3, V4, V7 and V8 and its relation rules V2, V5, V6, V9, V10 and V11.
 * Pure: reads no file, clock, environment or state. A problem is `<rule> <path>`, such as `V3 targets[0].aim`. */
import { createHash } from 'node:crypto';
import { z } from 'zod';

const TYPES = ['altitude', 'depth', 'range'] as const;
/** A text field of the contract: a string with a non-blank character (V3). */
const text = z.string({ error: 'V3' }).regex(/\S/, { error: 'V3' });
const count = z.number().int().min(0);
/** Runs the access checks whenever `available` is a boolean, also when another access field failed. */
const knownAvailable = { when: (payload: z.core.ParsePayload) => typeof (payload.value as { available?: unknown } | null)?.available === 'boolean' };

const target = z.strictObject({
  id: text,
  type: z.enum(TYPES, { error: 'V4' }),
  rung: z.number({ error: 'V7' }).int({ error: 'V7' }).min(1, { error: 'V7' }),
  aim: text, gap: text, rawInput: text, method: text,
  judge: z.strictObject({ kind: z.enum(['test', 'measurement', 'external-check', 'owner-check'], { error: 'V8' }), inputs: text, procedure: text, pass: text }),
  access: z.strictObject({ available: z.boolean(), missing: text.optional(), fallback: z.string().optional() }).superRefine((a, ctx) => {
    for (const key of a.available ? (['missing', 'fallback'] as const) : []) if (key in a) ctx.addIssue({ code: 'custom', message: 'V1', path: [key] });
    if (!a.available && a.missing === undefined) ctx.addIssue({ code: 'custom', message: 'V3', path: ['missing'] });
  }, knownAvailable),
  disposition: z.enum(['within-scope', 'deferred', 'owner-decision']),
  acceptance: z.array(z.string().regex(/^T\d+-[A-Z0-9]+(-[A-Z0-9]+)*#[1-9]\d*$/, { error: 'entry' })),
});

/** Reports each item whose string value, or string `key`, an earlier item holds; it runs on any array, also one whose items failed. */
const unique = (rule: string, key?: string) => (list: readonly unknown[], ctx: z.RefinementCtx) => {
  const seen = new Set<unknown>();
  list.forEach((item, i) => {
    const value = key === undefined ? item : (item as Record<string, unknown> | null)?.[key];
    if (typeof value === 'string' && seen.has(value)) ctx.addIssue({ code: 'custom', message: rule, path: key === undefined ? [i] : [i, key] });
    seen.add(value);
  });
};
const anyArray = { when: (payload: z.core.ParsePayload) => Array.isArray(payload.value) };

const AmbitionAssessment = z.strictObject({
  binding: z.strictObject({ goalId: z.string(), generation: count, revision: count, requestHash: z.string() }),
  outcome: text,
  types: z.array(z.enum(TYPES, { error: 'V4' })).superRefine(unique('V4'), anyArray),
  noneReason: text.optional(),
  targets: z.array(target).superRefine(unique('V7', 'id'), anyArray),
  preserved: z.array(z.strictObject({ requirement: text, kept: text })),
});
export type AmbitionAssessment = z.infer<typeof AmbitionAssessment>;

/** `a.b[0].c` from a zod path; the whole value is `value`. */
const pathText = (path: readonly PropertyKey[]): string =>
  path.reduce<string>((s, k) => (typeof k === 'number' ? `${s}[${k}]` : s ? `${s}.${String(k)}` : String(k)), '') || 'value';

/** The goal the assessment binds to, and the projected cards: card id to its acceptance item numbers. */
export type AmbitionContext = { goalId: string; generation: number; revision: number; requestText: string; cards?: Record<string, readonly number[]> };

/** Each breach of V2, V5, V6, V9, V10 and V11 in an assessment of a valid shape. */
function relationProblems(a: AmbitionAssessment, context: AmbitionContext): string[] {
  const problems: string[] = [], { binding, targets } = a, cards = context.cards;
  for (const key of ['goalId', 'generation', 'revision'] as const) if (binding[key] !== context[key]) problems.push(`V2 binding.${key}`);
  if (binding.requestHash !== createHash('sha256').update(context.requestText, 'utf8').digest('hex')) problems.push('V2 binding.requestHash');
  if (a.types.length === 0 && a.noneReason === undefined) problems.push('V5 types');
  if (a.types.length > 0 && a.noneReason !== undefined) problems.push('V5 noneReason');
  a.types.forEach((type, i) => { if (!targets.some((t) => t.type === type)) problems.push(`V5 types[${i}]`); });
  if (targets.length > 3) problems.push('V6 targets');
  let proposals = 0;
  targets.forEach((t, i) => {
    const at = `targets[${i}]`, fallback = t.access.fallback;
    if (!a.types.includes(t.type)) problems.push(`V5 ${at}.type`);
    if (t.disposition !== 'within-scope' && ++proposals > 1) problems.push(`V6 ${at}.disposition`);
    if (fallback === undefined ? t.disposition === 'within-scope' && !t.access.available : !targets.some((o) => o.id === fallback && o.rung < t.rung)) problems.push(`V9 ${at}.access.fallback`);
    if (t.disposition === 'within-scope' ? cards !== undefined && t.acceptance.length === 0 : t.acceptance.length > 0) problems.push(`V10 ${at}.acceptance`);
    if (cards) t.acceptance.forEach((entry, j) => { const [card, n] = entry.split('#'); if (!cards[card!]?.includes(Number(n))) problems.push(`V10 ${at}.acceptance[${j}]`); });
  });
  const fold = (s: string) => s.replace(/\s+/g, ' ');
  if (a.preserved.length === 0) problems.push('V11 preserved');
  a.preserved.forEach((p, i) => { if (!fold(context.requestText).includes(fold(p.requirement))) problems.push(`V11 preserved[${i}].requirement`); });
  return problems;
}

/** Validates the shape rules, then, on a valid shape, the relation rules against `context`. Each problem names its rule and its path:
 * V1 when no other rule names the breach, and V10 for an acceptance entry of a wrong form when `context.cards` is given. */
export function validateAmbitionAssessment(value: unknown, context: AmbitionContext): { ok: true; assessment: AmbitionAssessment } | { ok: false; problems: string[] } {
  const parsed = AmbitionAssessment.safeParse(value);
  if (parsed.success) {
    const problems = relationProblems(parsed.data, context);
    return problems.length === 0 ? { ok: true, assessment: parsed.data } : { ok: false, problems };
  }
  return { ok: false, problems: parsed.error.issues.flatMap((issue) => {
    const rule = issue.message === 'entry' ? (context.cards ? 'V10' : 'V1') : /^V\d+$/.test(issue.message) ? issue.message : 'V1';
    const keys = issue.code === 'unrecognized_keys' ? issue.keys.map((k) => [...issue.path, k]) : [issue.path];
    return keys.map((p) => `${rule} ${pathText(p)}`);
  }) };
}
