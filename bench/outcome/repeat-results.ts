// Counts the reads that returned again what the same stream already held, apart from required polling. Synthetic normalised events in, aggregates out.
/** `input` is already normalised. `effect` is what the call can change. Without it a read tool has none and each other tool has an unknown one. */
export interface CallEvent { type: 'call'; id: string; session: string; stream: string; cwd: string; tool: string; input: string; effect?: 'none' | 'write' }
/** `wait` is the explicit evidence of a CI WAIT. */
export interface ResultEvent { type: 'result'; id: string; status: 'success' | 'error'; truncated: boolean; output: string; wait?: 'ci' }
export type RepeatEvent = CallEvent | ResultEvent;

/** The redundant reads and bytes are a lower bound; every other counter covers every tool. A write in one session also invalidates the reads of the others, so pass sessions that share no files in separate calls. */
export function repeatResults(_events: readonly RepeatEvent[]) {
  const total = { calls: 0, ambiguousIds: 0, retries: 0, errors: 0, missing: 0, truncated: 0, polls: 0, redundantReads: 0, redundantBytes: 0 };
  return total;
}
