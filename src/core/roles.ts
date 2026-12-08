/**
 * Role/model profiles (plan v5 MA1, MA3).
 *
 * Assign by role and supported capability. Model names, prices and numeric effort labels do
 * not establish equivalence; a role check records what actually worked. A formal reviewer is
 * read-only with independent context and must satisfy the installed review contract; a
 * fallback that changes independence or evidence validity needs a new policy decision.
 */
import { EFFORT_LADDERS } from './effort.ts';
import { EffortLevel, type Card, type Role, type RoleProfile } from './types.ts';

export interface ProfileRequest {
  role: Role;
  /** 'gpt' or 'claude' main workflow family; the counterpart rule is symmetric. */
  family: 'gpt' | 'claude';
  /** Configured models per family, if the host exposes them. */
  configured?: Partial<Record<Role, { provider: string; model: string; pool?: string; tools?: string[]; contextLimit?: number }>>;
  /** Independence requirement for reviewers (cross-family reviewer required). */
  crossFamilyReviewer?: boolean;
}

export const DEFAULT_MODELS: Record<'gpt' | 'claude', Record<Role, { provider: string; model: string }>> = {
  claude: {
    // Opus 5.5 is the default for consequential roles; a project may pin `claude-fable-5-2` for the
    // planner/reviewer seats once its availability and retention requirements are verified (MA1).
    planner: { provider: 'anthropic', model: 'claude-opus-5-5' },
    implementer: { provider: 'anthropic', model: 'claude-opus-5-5' },
    investigator: { provider: 'anthropic', model: 'claude-sonnet-5-5' },
    reviewer: { provider: 'anthropic', model: 'claude-opus-5-5' },
    'release-specialist': { provider: 'anthropic', model: 'claude-opus-5-5' },
  },
  gpt: {
    planner: { provider: 'openai', model: 'gpt-6.2-sol' },
    implementer: { provider: 'openai', model: 'gpt-6.2-sol' },
    investigator: { provider: 'openai', model: 'gpt-6.2-sol' },
    reviewer: { provider: 'openai', model: 'gpt-6.2-sol' },
    'release-specialist': { provider: 'openai', model: 'gpt-6.2-sol' },
  },
};

/** The effort ladder of a family or role that names none. */
const FALLBACK_LADDER: readonly EffortLevel[] = ['low', 'medium', 'high'];

/** The implementer's effort ladder: the first implementer profile's own, else a new copy of the fallback ladder. */
export function implementerLadder(profiles: readonly RoleProfile[]): EffortLevel[] {
  return profiles.find((p) => p.role === 'implementer')?.supportedEfforts ?? [...FALLBACK_LADDER];
}

export function resolveRoleProfile(req: ProfileRequest): RoleProfile {
  const family = req.role === 'reviewer' && req.crossFamilyReviewer ? (req.family === 'gpt' ? 'claude' : 'gpt') : req.family;
  const configured = req.configured?.[req.role];
  const base = configured ?? DEFAULT_MODELS[family][req.role];
  const ladder: EffortLevel[] = EFFORT_LADDERS[family] ?? [...FALLBACK_LADDER];
  return {
    role: req.role,
    provider: base.provider,
    model: base.model,
    supportedEfforts: ladder,
    tools: configured?.tools ?? defaultTools(req.role),
    contextLimit: configured?.contextLimit,
    pool: configured?.pool ?? `${base.provider}:default`,
    readOnly: req.role === 'reviewer' || req.role === 'investigator',
    roleCheck: 'not-run',
  };
}

function defaultTools(role: Role): string[] {
  switch (role) {
    case 'reviewer':
      return ['Read', 'Grep', 'Glob'];
    case 'investigator':
      return ['Read', 'Grep', 'Glob', 'Bash(git *)', 'Bash(gh run view *)'];
    case 'planner':
      return ['Read', 'Grep', 'Glob'];
    case 'implementer':
      return ['Read', 'Edit', 'Write', 'Bash'];
    case 'release-specialist':
      return ['Read', 'Bash'];
    default:
      return ['Read'];
  }
}

type EffortTask = { uncertainty: 'low' | 'medium' | 'high'; scope: 'narrow' | 'moderate' | 'wide'; risk: 'low' | 'medium' | 'high'; verificationBurden: 'light' | 'moderate' | 'heavy' };

/** The sum of the axis indexes, 0 to 8: the one score expression (card T0-EFFORT-ASSESS-KIND R5). */
function effortScore(task: EffortTask): number {
  return ['low', 'medium', 'high'].indexOf(task.uncertainty) + ['narrow', 'moderate', 'wide'].indexOf(task.scope) + ['low', 'medium', 'high'].indexOf(task.risk) + ['light', 'moderate', 'heavy'].indexOf(task.verificationBurden);
}

/** Assess a task's baseline effort from its own uncertainty/scope/risk, never from the coordinator's. */
export function assessTaskEffort(task: EffortTask, ladder: EffortLevel[]): EffortLevel {
  const score = effortScore(task);
  // score 0..8 -> pick from ladder excluding the top (escalation headroom) when possible
  const usable = ladder.length > 1 ? ladder.slice(0, ladder.length - 1) : ladder;
  const idx = Math.min(usable.length - 1, Math.floor((score / 8) * usable.length));
  return usable[Math.max(0, idx)] ?? ladder[0]!;
}

/** The four axes of a card and one reason text for each, in axis order (card T0-EFFORT-ASSESS-KIND R1, R2, R4). */
export function cardAssessment(card: Card): { task: EffortTask; reasons: string[] } {
  const src = card.allow_paths.filter((p) => p.startsWith('src/'));
  // The layer of a src/ entry is its text after src/ up to the next '/', else empty; a glob is not expanded.
  const layers = new Set(src.map((p) => (p.indexOf('/', 4) < 0 ? '' : p.slice(4, p.indexOf('/', 4))))).size;
  const b = card.budget;
  const scope = b === undefined ? (card.allow_paths.length > 3 ? 'moderate' : 'narrow') : b > 200 || layers >= 3 ? 'wide' : b > 100 || layers === 2 ? 'moderate' : 'narrow';
  const task: EffortTask = { uncertainty: card.diagnosis ? 'medium' : 'low', scope, risk: card.tier === 'S' ? 'high' : src.length ? 'medium' : 'low', verificationBurden: !card.tdd ? 'light' : card.dod_command.includes('fault-points.test.ts') ? 'heavy' : 'moderate' };
  const risk = { high: 'tier S', medium: 'src path', low: 'no src path' }[task.risk];
  const verification = { light: 'tdd false', heavy: 'fault-points in dod_command', moderate: 'tdd' }[task.verificationBurden];
  return { task, reasons: [`uncertainty ${task.uncertainty}: ${card.diagnosis ? '' : 'no '}diagnosis`, `scope ${scope}: ${b === undefined ? `no budget, allow_paths ${card.allow_paths.length}` : `budget ${b}, src layers ${layers}`}`, `risk ${task.risk}: ${risk}`, `verification ${task.verificationBurden}: ${verification}`] };
}

/**
 * The baseline effort `GoalController` gives a card with no stored baseline (spec R15). The score of `cardAssessment`
 * picks the band low (0 or 1), medium (2 to 5) or high (6 to 8); the result is the highest ladder level at or below
 * the band, else the lowest ladder level (card T0-EFFORT-ASSESS-KIND R3).
 */
export function baselineEffort(card: Card, ladder: EffortLevel[]): EffortLevel {
  const score = effortScore(cardAssessment(card).task);
  const rank = (level: EffortLevel) => EffortLevel.options.indexOf(level);
  const ranked = [...ladder].sort((x, y) => rank(x) - rank(y));
  return ranked.filter((level) => rank(level) <= (score <= 1 ? 0 : score <= 5 ? 1 : 2)).at(-1) ?? ranked[0]!;
}
