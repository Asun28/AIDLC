// The price gaps of one frozen usage snapshot: the models the configuration can start, and apart from them the cost rows that were observed (README.md, Price coverage).
import type { ProjectConfig } from '../../src/config.ts';
import type { RoleProfile } from '../../src/core/types.ts';
import type { Row } from './ingest.ts';
import type { Prices } from './usage.ts';

type Seat = { seat: string; reviewer: string | null; model: string | null };
type Command = { command: string[]; reviewer?: string };

/** The seats of one stage, its primary first. The model is the one the argv names with -m or --model, never the reviewer name; null when it names none. */
const seatsOf = (stage: string, primary: Command, others: Record<string, Command | undefined> = {}): Seat[] =>
  Object.entries({ [stage]: primary, ...others }).flatMap(([seat, cmd]) => {
    if (!cmd) return [];
    const at = cmd.command.findLastIndex((arg) => /^(-m|--model)(=|$)/.test(arg));
    const [, ...inline] = (cmd.command[at] ?? '').split('=');
    return [{ seat, reviewer: cmd.reviewer ?? null, model: at === -1 ? null : inline.length > 0 ? inline.join('=') : (cmd.command[at + 1] ?? null) }];
  });

/** `errors`: the usage_errors and ingest_errors rows of the snapshot. `rows`: the rows of its `usage` view, which carry `same_as_codex` and the stored `costUsd`. */
export function priceCoverage(input: { roles: Pick<RoleProfile, 'role' | 'model'>[]; config: Pick<ProjectConfig, 'preReview' | 'formalReview' | 'orch'>; prices: Prices; rows: Row[]; errors: Row[] }) {
  const { preReview: r2, formalReview: r3, orch } = input.config;
  const stages = [seatsOf('preReview', r2, { 'preReview.fallback': r2.fallback }), seatsOf('formalReview', r3, { 'formalReview.fallback': r3.fallback, 'formalReview.baseSync': r3.baseSync }), seatsOf('orch.agree', orch.agree)];
  // An empty primary command disables its whole stage.
  const on = [r2, r3, orch.agree].map((primary) => primary.command.length > 0);
  const active = [...input.roles.map(({ role, model }): Seat => ({ seat: role, reviewer: null, model })), ...stages.filter((_, i) => on[i]).flat()];
  const models = [...new Set(active.map((seat) => seat.model))].map((model) => ({ model, priced: model !== null && Object.hasOwn(input.prices, model), seats: active.filter((seat) => seat.model === model) }));

  if (input.rows.some((row) => typeof row['same_as_codex'] !== 'boolean')) throw new Error('a row has no same_as_codex: read the rows from the usage view, not from usage.jsonl');
  const eligible = input.rows.filter((row) => row['same_as_codex'] === false);
  const costs = eligible.map((row) => row['costUsd']).filter((cost) => typeof cost === 'number');
  const unpriced = eligible.filter((row) => typeof row['costUsd'] !== 'number');
  // Summed in units of 1e-12 USD, so the order of the rows does not change the subtotal.
  const subtotalUsd = costs.length === 0 ? null : Number(costs.reduce((sum, cost) => sum + BigInt(Math.round(cost * 1e12)), 0n)) / 1e12;
  const totalUsd = unpriced.length + input.errors.length === 0 ? subtotalUsd : null;
  return {
    configured: { models, disabled: stages.filter((_, i) => !on[i]).flat() },
    observed: { eligible: eligible.length, excluded: input.rows.length - eligible.length, priced: costs.length, unpriced: unpriced.length, unpricedRowModels: [...new Set(unpriced.map((row) => row['model'] ?? null))], errors: input.errors.length, subtotalUsd, totalUsd, coverage: eligible.length === 0 ? null : costs.length / eligible.length },
    comparable: totalUsd !== null && models.every((model) => model.priced),
  };
}
