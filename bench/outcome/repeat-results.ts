// Counts the reads that returned again what the same stream already held, apart from required polling. Synthetic normalised events in, aggregates out.
import { isDeepStrictEqual } from 'node:util';

/** `input` is already normalised. `effect` is what the call can change. Without it a read tool has none and each other tool has an unknown one. */
export interface CallEvent { type: 'call'; id: string; session: string; stream: string; cwd: string; tool: string; input: string; effect?: 'none' | 'write' }
/** `wait` is the explicit evidence of a CI WAIT. */
export interface ResultEvent { type: 'result'; id: string; status: 'success' | 'error'; truncated: boolean; output: string; wait?: 'ci' }
export type RepeatEvent = CallEvent | ResultEvent;
interface Prior { call: CallEvent; starts: number; ends: number; kind: string; output: string }

const READS = new Set(['Read', 'Grep', 'Glob']);
const WINDOW = 20;

/** The redundant reads and bytes are a lower bound; every other counter covers every tool. A write in one session also invalidates the reads of the others, so pass sessions that share no files in separate calls. */
export function repeatResults(events: readonly RepeatEvent[]) {
  const total = { calls: 0, ambiguousIds: 0, retries: 0, errors: 0, missing: 0, truncated: 0, polls: 0, redundantReads: 0, redundantBytes: 0 };
  const distinct = events.filter((event, i) => events.findIndex((other) => isDeepStrictEqual(other, event)) === i);
  const ids = new Map<string, { ends: number; ambiguous: boolean; result?: ResultEvent }>();
  const effects: { from: number; to: number }[] = [];
  for (const id of new Set(distinct.map((event) => event.id))) {
    const own = distinct.filter((event) => event.id === id);
    const [first, second] = own as [RepeatEvent, RepeatEvent?];
    // One call, then at most one result. Any other set of events does not say which result belongs to which call, or what ran.
    const ambiguous = first.type !== 'call' || second?.type === 'call' || own.length > 2;
    const result = ambiguous ? undefined : (second as ResultEvent | undefined);
    const ends = result ? distinct.indexOf(result) : Infinity;
    ids.set(id, { ends, ambiguous, result });
    total.ambiguousIds += Number(ambiguous);
    if (ambiguous || (first.effect ?? (READS.has(first.tool) ? 'none' : 'unknown')) !== 'none') {
      effects.push({ from: first.type === 'call' ? distinct.indexOf(first) : 0, to: own.some((event) => event.type === 'call') ? ends : distinct.indexOf(own.at(-1)!) });
    }
  }
  const streams = new Map<string, Prior[]>();
  distinct.forEach((call, starts) => {
    if (call.type !== 'call') return;
    const key = JSON.stringify([call.session, call.stream, call.cwd]);
    const earlier = streams.get(key) ?? [];
    const { ends, ambiguous, result } = ids.get(call.id)!;
    const kind = ambiguous ? 'ambiguous' : !result ? 'missing' : result.status === 'error' ? 'errors' : result.truncated ? 'truncated' : result.wait === 'ci' ? 'polls' : 'success';
    const output = result?.output ?? '';
    const same = earlier.slice(-WINDOW).filter((prior) => prior.call.tool === call.tool && prior.call.input === call.input);
    const lastEnded = same.filter((prior) => prior.ends < starts).sort((a, b) => a.ends - b.ends).at(-1);
    const repeats = (prior?: Prior) => prior?.kind === 'success' && prior.ends < starts && prior.output === output && !effects.some(({ from, to }) => from < ends && to > prior.starts);
    total.calls++;
    total.retries += Number(!ambiguous && lastEnded?.kind === 'errors');
    if (kind === 'missing' || kind === 'errors' || kind === 'truncated' || kind === 'polls') total[kind]++;
    if (kind === 'success' && READS.has(call.tool) && repeats(same.at(-1)) && repeats(lastEnded)) {
      total.redundantReads++;
      total.redundantBytes += Buffer.byteLength(output, 'utf8');
    }
    streams.set(key, [...earlier, { call, starts, ends, kind, output }]);
  });
  return total;
}
