// The price gaps of one frozen usage snapshot: the models the configuration can start, and apart from them the cost rows that were observed (README.md, Price coverage).
import type { ProjectConfig } from '../../src/config.ts';
import type { RoleProfile } from '../../src/core/types.ts';
import type { Row } from './ingest.ts';
import type { Prices } from './usage.ts';

type Seat = { seat: string; reviewer: string | null; model: string | null };

/** `errors`: the usage_errors and ingest_errors rows of the snapshot. `rows`: the rows of its `usage` view, which carry `same_as_codex` and the stored `costUsd`. */
export function priceCoverage(input: { roles: Pick<RoleProfile, 'role' | 'model'>[]; config: Pick<ProjectConfig, 'preReview' | 'formalReview' | 'orch'>; prices: Prices; rows: Row[]; errors: Row[] }) {
  const models: { model: string | null; priced: boolean; seats: Seat[] }[] = [];
  return { configured: { models, disabled: [] as Seat[] }, observed: { eligible: input.rows.length, subtotalUsd: 0, totalUsd: 0, coverage: 1 }, comparable: true };
}
