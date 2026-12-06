// node bench/outcome/arms.ts assemble --commit <sha> [--dir <arms run directory>] (card T1-ARMS-REPORT-2): bench/outcome/arms.json from
// the saved reports of the arms run of goal review-recall (rounds, verdict field order, DeepSeek R2): the cases of the run, the reduced
// reports, the spend of each batch as a difference of balance readings (no balance is written), the measures and the keep verdicts of
// the owner's rules of intent/review-recall.md (Decisions, 2026-11-16).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { FindingSeverity, RunStatus } from '../../src/core/types.ts';
import { runSync } from '../../src/probes/exec.ts';

/** A case of the run: its id, its kind and its candidate/base/card triple. */
export interface RunCase { id: string; kind: 'bug' | 'clean'; candidate: string; base: string; card: string }
export interface Round { outcome: string; durationMs: number; cited: number }
export interface CaseResult { id: string; kind: string; confirmed?: boolean; outcome: string; runStatus?: string; detail?: string; durationMs?: number; rounds?: Round[]; matched?: { severity: string } }
/** A report as arms.json keeps it (R6). */
export interface Report { stage: string; reviewer: string; rules: string; options: Record<string, unknown>; policyHash: string; cases: CaseResult[] }
/** The spend as arms.json keeps it (R7): differences of balance readings, never a balance. */
export interface Spend { currency: string; batches: Array<{ report: string; exit: number | null; aborted: boolean; spentCny: number }>; probe: { reviews: string[]; spentCny: number; settledReadings: { reviews: number; spentCny: number }; stop: string } }
export interface Interval { level: number; low: number; high: number; seed: number; draws: number }
export interface Measures {
  rounds: { missCases: number; cleanCases: number; hitsAfterRound: number[]; addedByRounds2And3: number; addedByRound3: number; blockedGroups: number; medianSummedMs: number | null; medianRound1Ms: number | null; wallTimeRatio: number | null; falseBlocksAfterRound1: number; falseBlocksAfterLast: number };
  order: { hits: number; gainOverRound1: number; falseBlocks: number; falseBlockChange: number };
  r2: { reviewedReplay: number; reviewedClean: number; totalBugCases: number; totalClean: number; bugCases: number; cleanCases: number; hits: number; recall: number | null; recallInterval: Interval | null; falseBlocks: number; noVerdict: number; billedCny: number; billedUsd: number; abortedCny: number; spentCny: number; rate: number; cnyPerReview: number | null; usdPerReview: number | null; settledReviews: number; cnyPerReviewPerReviewReadings: number | null; perReviewSettledReviews: number };
  p2: { hits: number; p2Hits: number; share: number | null };
  codexReviews: { rounds: number; order: number; total: number };
}
export type Verdict = 'keep' | 'drop';
export interface Keep { rounds: Verdict; round3: Verdict; order: Verdict; r2: Verdict | 'not determined'; p2NonBlocking: Verdict }
export interface AssembleInput {
  /** The arms run directory: the reports, spend.json and deepseek-r2.json. */
  dir: string;
  commit: string | undefined;
  hasCommit: (sha: string) => boolean;
  /** The text of bench/outcome/replay-main.json; undefined when the file is absent. */
  replay: string | undefined;
  /** The text of the case file `<id>.json` of a case of the run; undefined when there is none. No other case file is asked for. */
  caseFile: (kind: 'bug' | 'clean', id: string) => string | undefined;
  batch0?: string;
}

/** The triple of R2 batch 0, reviewed before the run order was fixed (R2). */
export const BATCH0 = '056e609d09320e002b6a3c477fe8eaf58f2d6911 01d915070bf9c12b5a42d9cc2866a57a1d058547 specs/tasks/T1-VERIFY-MUTANTS.md';
/** CNY per USD (X-Rates, 2026-11-10 08:03 UTC). */
export const RATE = 6.669;
export const BOOTSTRAP = { seed: 20261116, draws: 2000 };
/** The owner's keep rules (intent/review-recall.md, Decisions, 2026-11-16), written to arms.json beside the verdicts. */
export const RULES = { roundsMinAdded: 6, roundsMaxWallTimeRatio: 2, round3MinAdded: 2, orderMinGain: 3, orderMaxAddedFalseBlocks: 0, r2MinRecall: 0.2, r2MaxFalseBlocks: 2, r2DropFalseBlocks: 3, r2MaxUsdPerReview: 0.3, r2MinSettledReviews: 3, p2MaxShare: 0.15 };
const REPLAY_FILE = 'bench/outcome/replay-main.json';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const keyOf = (c: RunCase): string => `${c.candidate} ${c.base} ${c.card}`;
const byId = <T extends { id: string }>(xs: T[]): T[] => [...xs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
/** The same ids, element by element after sorting. */
const sameIds = (a: string[], b: string[]): boolean => { const [x, y] = [[...a].sort(), [...b].sort()]; return x.length === y.length && x.every((id, i) => id === y[i]); };
/** An amount in CNY rounded to 0.01, with no negative zero. */
const cny = (x: number): number => Math.round(x * 100) / 100 + 0;
const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** R1: the ids of the bug cases whose triple holds a case whose id is in `misses`, sorted. */
export function missTriples(cases: RunCase[], misses: Iterable<string>): string[] {
  const missed = new Set(misses);
  const triples = new Set(cases.filter((c) => missed.has(c.id)).map(keyOf));
  return cases.filter((c) => c.kind === 'bug' && triples.has(keyOf(c))).map((c) => c.id).sort();
}

/** R2: the batch-0 triple, then the clean triples, then the other bug triples, each list by the sha256 of its seeded key. */
export function r2RunOrder(cases: RunCase[], batch0: string = BATCH0): Array<{ key: string; kind: 'bug' | 'clean' }> {
  const seeded = (key: string): string => sha256(`review-recall-r2:${key}`);
  const sorted = (keys: string[]): string[] => [...new Set(keys)].map((key) => ({ key, h: seeded(key) })).sort((a, b) => (a.h < b.h ? -1 : a.h > b.h ? 1 : 0)).map((x) => x.key);
  const of = (kind: 'bug' | 'clean'): string[] => sorted(cases.filter((c) => c.kind === kind).map(keyOf).filter((k) => k !== batch0));
  return [{ key: batch0, kind: 'bug' }, ...of('clean').map((key) => ({ key, kind: 'clean' as const })), ...of('bug').map((key) => ({ key, kind: 'bug' as const }))];
}

/** A seeded 32-bit generator (mulberry32), uniform on [0, 1). */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The 95% percentile interval of recall (summed hits over summed cases) over candidates drawn with replacement. */
export function bootstrapRecall(groups: Array<{ hits: number; cases: number }>, seed = BOOTSTRAP.seed, draws = BOOTSTRAP.draws): Interval | null {
  if (!groups.length || groups.every((g) => g.cases === 0)) return null;
  const next = prng(seed), values: number[] = [];
  while (values.length < draws) {
    let [h, n] = [0, 0];
    for (let i = 0; i < groups.length; i += 1) { const g = groups[Math.floor(next() * groups.length)]!; h += g.hits; n += g.cases; }
    if (n > 0) values.push(h / n);
  }
  values.sort((a, b) => a - b);
  return { level: 0.95, low: values[Math.floor(0.025 * draws)]!, high: values[Math.ceil(0.975 * draws) - 1]!, seed, draws };
}

/**
 * R9, the R2 cost. Billed is the probe plus the batches with `aborted` false and `exit` 0; every other batch, a null exit included, is
 * aborted spend. The baseline and the final reading of the probe are settled (R4 k), so the probe spend spans every probe review.
 */
export function spendMeasures(spend: Spend): Pick<Measures['r2'], 'billedCny' | 'billedUsd' | 'abortedCny' | 'spentCny' | 'rate' | 'cnyPerReview' | 'usdPerReview' | 'settledReviews' | 'cnyPerReviewPerReviewReadings' | 'perReviewSettledReviews'> {
  const sum = (billed: boolean): number => spend.batches.filter((b) => (!b.aborted && b.exit === 0) === billed).reduce((s, b) => s + b.spentCny, 0);
  const { reviews, spentCny, settledReadings } = spend.probe;
  const [billedCny, abortedCny] = [cny(sum(true) + spentCny), cny(sum(false))];
  const cnyPerReview = reviews.length ? spentCny / reviews.length : null;
  return { billedCny, billedUsd: billedCny / RATE, abortedCny, spentCny: cny(billedCny + abortedCny), rate: RATE, cnyPerReview, usdPerReview: cnyPerReview === null ? null : cnyPerReview / RATE, settledReviews: reviews.length, cnyPerReviewPerReviewReadings: settledReadings.reviews ? settledReadings.spentCny / settledReadings.reviews : null, perReviewSettledReviews: settledReadings.reviews };
}

/** R9: every measure, from the cases of the run, the reduced reports (keyed by file name) and the spend of arms.json. */
export function armsMeasures(reports: Record<string, Report>, cases: RunCase[], spend: Spend): Measures {
  const caseOf = new Map(cases.map((c) => [c.id, c]));
  const key = (id: string): string => { const c = caseOf.get(id); return c ? keyOf(c) : `?${id}`; };
  const groups = (cs: CaseResult[]): CaseResult[][] => [...cs.reduce((m, c) => m.set(key(c.id), [...(m.get(key(c.id)) ?? []), c]), new Map<string, CaseResult[]>()).values()];
  const after = (c: CaseResult, r: number): string => (c.rounds?.length ? c.rounds[Math.min(r, c.rounds.length) - 1]!.outcome : c.outcome);
  const count = (cs: CaseResult[], outcome: string, r?: number): number => cs.filter((c) => (r === undefined ? c.outcome : after(c, r)) === outcome).length;
  const get = (name: string): CaseResult[] => reports[name]?.cases ?? [];
  const [rMiss, rClean, oMiss, oClean] = ['rounds-miss.json', 'rounds-clean.json', 'order-miss.json', 'order-clean.json'].map(get) as [CaseResult[], CaseResult[], CaseResult[], CaseResult[]];

  const hitsAfterRound = [1, 2, 3].map((r) => count(rMiss, 'hit', r));
  // The cases of one triple come from one review, so the rounds of a triple are those of its first case in id order.
  const roundsOf = (g: CaseResult[]): Round[] => g[0]?.rounds ?? [];
  const rGroups = [...groups(rMiss), ...groups(rClean)];
  const blocked = rGroups.filter((g) => g.some((c) => { const r1 = c.rounds?.[0]; return r1 !== undefined && (r1.outcome === 'hit' || r1.outcome === 'false-block' || r1.cited > 0); })).map(roundsOf).filter((rs) => rs.length > 0);
  const [medianSummedMs, medianRound1Ms] = [median(blocked.map((rs) => rs.reduce((s, r) => s + r.durationMs, 0))), median(blocked.map((rs) => rs[0]!.durationMs))];
  const fb1 = count(rClean, 'false-block', 1);
  const rounds = { missCases: rMiss.length, cleanCases: rClean.length, hitsAfterRound, addedByRounds2And3: hitsAfterRound[2]! - hitsAfterRound[0]!, addedByRound3: hitsAfterRound[2]! - hitsAfterRound[1]!, blockedGroups: blocked.length, medianSummedMs, medianRound1Ms, wallTimeRatio: medianSummedMs !== null && medianRound1Ms ? medianSummedMs / medianRound1Ms : null, falseBlocksAfterRound1: fb1, falseBlocksAfterLast: count(rClean, 'false-block', 3) };
  const order = { hits: count(oMiss, 'hit'), gainOverRound1: count(oMiss, 'hit') - hitsAfterRound[0]!, falseBlocks: count(oClean, 'false-block'), falseBlockChange: count(oClean, 'false-block') - fb1 };

  const r2Cases = Object.keys(reports).filter((n) => n.startsWith('r2-')).sort().flatMap(get);
  const kindOf = (c: CaseResult): string | undefined => caseOf.get(c.id)?.kind;
  const r2Bug = r2Cases.filter((c) => kindOf(c) === 'bug'), r2Clean = r2Cases.filter((c) => kindOf(c) === 'clean');
  const bugGroups = groups(r2Bug).map((g) => ({ hits: count(g, 'hit'), cases: g.length }));
  // A reviewed clean candidate is one triple, whatever number of clean cases it holds: a block of it is one false block,
  // and the coverage of every clean case of the run counts its cases.
  const cleanGroups = groups(r2Clean);
  const r2 = { reviewedReplay: bugGroups.length, reviewedClean: cleanGroups.length, totalBugCases: cases.filter((c) => c.kind === 'bug').length, totalClean: cases.filter((c) => c.kind === 'clean').length, bugCases: r2Bug.length, cleanCases: r2Clean.length, hits: count(r2Bug, 'hit'), recall: r2Bug.length ? count(r2Bug, 'hit') / r2Bug.length : null, recallInterval: bootstrapRecall(bugGroups), falseBlocks: cleanGroups.filter((g) => count(g, 'false-block') > 0).length, noVerdict: count(r2Cases, 'no-verdict'), ...spendMeasures(spend) };

  const hits = rMiss.filter((c) => c.outcome === 'hit'), p2Hits = hits.filter((c) => c.matched?.severity === 'P2').length;
  const codex = { rounds: rGroups.reduce((s, g) => s + roundsOf(g).length, 0), order: groups(oMiss).length + groups(oClean).length };
  return { rounds, order, r2, p2: { hits: hits.length, p2Hits, share: hits.length ? p2Hits / hits.length : null }, codexReviews: { ...codex, total: codex.rounds + codex.order } };
}

/** R10: the owner's keep rules applied to the measures. */
export function keepVerdicts(m: Measures): Keep {
  const [v, R] = [(ok: boolean): Verdict => (ok ? 'keep' : 'drop'), RULES];
  const rounds = v(m.rounds.addedByRounds2And3 >= R.roundsMinAdded && m.rounds.wallTimeRatio !== null && m.rounds.wallTimeRatio <= R.roundsMaxWallTimeRatio);
  const r = m.r2, full = r.bugCases === r.totalBugCases && r.cleanCases === r.totalClean;
  const cheap = r.usdPerReview !== null && r.usdPerReview <= R.r2MaxUsdPerReview, costly = r.usdPerReview !== null && r.usdPerReview > R.r2MaxUsdPerReview && r.settledReviews >= R.r2MinSettledReviews;
  const best = r.totalBugCases ? (r.hits + r.totalBugCases - r.bugCases) / r.totalBugCases : 0;
  const r2 = full && r.recall !== null && r.recall >= R.r2MinRecall && r.falseBlocks <= R.r2MaxFalseBlocks && cheap ? 'keep' : costly || r.falseBlocks >= R.r2DropFalseBlocks || best < R.r2MinRecall ? 'drop' : 'not determined';
  return { rounds, round3: v(rounds === 'keep' && m.rounds.addedByRound3 >= R.round3MinAdded), order: v(m.order.gainOverRound1 >= R.orderMinGain && m.order.falseBlockChange <= R.orderMaxAddedFalseBlocks), r2, p2NonBlocking: v(m.p2.share !== null && m.p2.share <= R.p2MaxShare) };
}

// The inputs (R4 c): each schema names the fields assemble reads, with their types; a field it does not read is ignored.
/** The bench's outcomes (src/review/bench.ts `BenchOutcome`). */
const Outcome = z.enum(['hit', 'miss', 'pass', 'false-block', 'no-verdict', 'error']);
const CaseSchema = z.looseObject({
  id: z.string(), kind: z.enum(['bug', 'clean']), outcome: Outcome, confirmed: z.boolean().optional(), runStatus: RunStatus.optional(), detail: z.string().optional(), durationMs: z.number().optional(),
  rounds: z.array(z.looseObject({ outcome: Outcome, durationMs: z.number(), cited: z.number() })).optional(), matched: z.looseObject({ severity: FindingSeverity.optional() }).optional(),
});
const ReportSchema = z.looseObject({
  stage: z.enum(['pre', 'formal']), reviewer: z.string(), rules: z.string(),
  options: z.looseObject({ rounds: z.number().int().min(1).max(3), order: z.enum(['verdict-first', 'analysis-first']).optional(), preCommand: z.array(z.string()).nullable().optional() }),
  policyHash: z.string(), leftCheckouts: z.array(z.unknown()), trialResults: z.array(z.unknown()), cases: z.array(CaseSchema),
});
type ParsedReport = z.infer<typeof ReportSchema>;
const ReadingSchema = z.looseObject({ cny: z.number(), settled: z.boolean() });
const SpendSchema = z.looseObject({
  currency: z.literal('CNY'),
  batches: z.array(z.looseObject({ report: z.string(), exit: z.number().int().nullable(), aborted: z.boolean().optional(), before: z.number(), after: z.number() })),
  probe: z.looseObject({ baseline: ReadingSchema, final: ReadingSchema, reviews: z.array(z.looseObject({ name: z.string(), balanceAfter: ReadingSchema })), stop: z.string() }),
});
type ParsedSpend = z.infer<typeof SpendSchema>;
const PreCommandSchema = z.looseObject({ command: z.array(z.string()), reviewer: z.string() });
const ReplaySchema = z.looseObject({ run: z.looseObject({ cases: z.array(z.looseObject({ id: z.string(), outcome: Outcome })), totals: z.looseObject({ recall: z.number() }) }) });
const CaseFileSchema = z.looseObject({ candidate: z.string(), base: z.string(), card: z.looseObject({ path: z.string() }) });
const issue = (e: z.ZodError): string => { const i = e.issues[0]!; return `${i.path.join('.') || '(root)'}: ${i.message}`; };
const json = (text: string): { ok: true; value: unknown } | { ok: false; why: string } => { try { return { ok: true, value: JSON.parse(text) }; } catch (err) { return { ok: false, why: (err as Error).message }; } };

/** The arm of a report, by its file name (section Inputs of the card). */
const FORMAL_ARMS: Record<string, { stage: 'formal'; rounds: number; order: string }> = {
  'rounds-miss.json': { stage: 'formal', rounds: 3, order: 'verdict-first' },
  'rounds-clean.json': { stage: 'formal', rounds: 3, order: 'verdict-first' },
  'order-miss.json': { stage: 'formal', rounds: 1, order: 'analysis-first' },
  'order-clean.json': { stage: 'formal', rounds: 1, order: 'analysis-first' },
};
const R2_ARM = { stage: 'pre', rounds: 1, order: 'verdict-first' } as const;

/** R6: the fields of a report that arms.json keeps, the cases in id order. */
function reduce(r: ParsedReport): Report {
  const cases = byId(r.cases).map((c): CaseResult => ({
    id: c.id, kind: c.kind,
    ...(c.confirmed !== undefined ? { confirmed: c.confirmed } : {}),
    outcome: c.outcome,
    ...(c.runStatus !== undefined ? { runStatus: c.runStatus } : {}),
    ...(c.detail !== undefined ? { detail: c.detail } : {}),
    ...(c.durationMs !== undefined ? { durationMs: c.durationMs } : {}),
    ...(c.rounds !== undefined ? { rounds: c.rounds.map((x) => ({ outcome: x.outcome, durationMs: x.durationMs, cited: x.cited })) } : {}),
    ...(c.matched?.severity !== undefined ? { matched: { severity: c.matched.severity } } : {}),
  }));
  return { stage: r.stage, reviewer: r.reviewer, rules: r.rules, options: r.options, policyHash: r.policyHash, cases };
}

/** R7: the spend of each batch and of the probe as differences of the balance readings. No reading, cap or floor is copied. */
export function spendDifferences(s: ParsedSpend): Spend {
  const { baseline, final, reviews, stop } = s.probe;
  let last = -1;
  reviews.forEach((r, i) => { if (r.balanceAfter.settled) last = i; });
  return {
    currency: s.currency,
    batches: s.batches.map((b) => ({ report: b.report, exit: b.exit, aborted: b.aborted === true, spentCny: cny(b.before - b.after) })),
    probe: { reviews: reviews.map((r) => r.name), spentCny: cny(baseline.cny - final.cny), settledReadings: { reviews: last + 1, spentCny: last < 0 ? 0 : cny(baseline.cny - reviews[last]!.balanceAfter.cny) }, stop: stop.split(':')[0]! },
  };
}

/** R3 to R10: refuse in the cases (a) to (k) of R4, writing nothing; else write arms.json. */
export function assembleArms(input: AssembleInput, write: (text: string) => void): { refusal: string } | undefined {
  const refuse = (refusal: string) => ({ refusal });
  // (a) A commit is named by its sha, so a value shaped as an option never reaches git; git decides which abbreviation names a commit.
  if (input.commit === undefined || !/^[0-9a-f]+$/i.test(input.commit) || !input.hasCommit(input.commit)) return refuse(`--commit ${input.commit ?? '(missing)'} is not a commit of this repository`);
  // (b) The input files.
  const r2Names = existsSync(input.dir) ? readdirSync(input.dir).filter((n) => /^r2-c\d\d\.json$/.test(n)).sort() : [];
  const reportNames = [...Object.keys(FORMAL_ARMS), 'r2-batch-0.json', ...r2Names], names = [...reportNames, 'deepseek-r2.json', 'spend.json'];
  const [texts, docs] = [{} as Record<string, string>, {} as Record<string, unknown>];
  for (const name of names) {
    const file = path.join(input.dir, name);
    if (!existsSync(file)) return refuse(`${name} is missing`);
    const parsed = json((texts[name] = readFileSync(file, 'utf8')));
    if (!parsed.ok) return refuse(`${name} is not JSON: ${parsed.why}`);
    docs[name] = parsed.value;
  }
  if (input.replay === undefined) return refuse(`${REPLAY_FILE} is missing`);
  const replayDoc = json(input.replay);
  if (!replayDoc.ok) return refuse(`${REPLAY_FILE} is not JSON: ${replayDoc.why}`);
  // (c) The fields assemble reads.
  const pre = PreCommandSchema.safeParse(docs['deepseek-r2.json']);
  if (!pre.success) return refuse(`deepseek-r2.json: ${issue(pre.error)}`);
  const replay = ReplaySchema.safeParse(replayDoc.value);
  if (!replay.success) return refuse(`${REPLAY_FILE}: ${issue(replay.error)}`);
  const spendDoc = SpendSchema.safeParse(docs['spend.json']);
  if (!spendDoc.success) return refuse(`spend.json: ${issue(spendDoc.error)}`);
  const reports: Record<string, ParsedReport> = {};
  for (const name of reportNames) {
    const shape = ReportSchema.safeParse(docs[name]);
    if (!shape.success) return refuse(`${name}: ${issue(shape.error)}`);
    reports[name] = shape.data;
  }
  const ids = (name: string): string[] => reports[name]!.cases.map((c) => c.id);
  // R3: the cases of the run are the cases of the baseline run and of rounds-clean.json; only their case files are opened (b, c, g).
  const cases: RunCase[] = [];
  for (const [kind, runIds] of [['bug', replay.data.run.cases.map((c) => c.id)], ['clean', ids('rounds-clean.json')]] as const) {
    for (const id of [...new Set(runIds)]) {
      const text = input.caseFile(kind, id);
      if (text === undefined) return refuse(`case ${id} of the run has no case file`);
      const parsed = json(text);
      if (!parsed.ok) return refuse(`case file of ${id} is not JSON: ${parsed.why}`);
      const file = CaseFileSchema.safeParse(parsed.value);
      if (!file.success) return refuse(`case file of ${id}: ${issue(file.error)}`);
      cases.push({ id, kind, candidate: file.data.candidate, base: file.data.base, card: file.data.card.path });
    }
  }
  // (d), (e) Each report is of its arm, ran once and left no checkout.
  for (const name of reportNames) {
    const r = reports[name]!, arm = FORMAL_ARMS[name] ?? R2_ARM;
    if (r.stage !== arm.stage) return refuse(`${name}: stage ${r.stage} is not ${arm.stage}`);
    const o = r.options;
    if (o.rounds !== arm.rounds || (o.order ?? 'verdict-first') !== arm.order || (arm.stage === 'formal' && (o.preCommand ?? null) !== null)) return refuse(`${name}: options ${JSON.stringify(o)} differ from those of its arm (${arm.rounds} rounds, ${arm.order}, ${arm.stage === 'formal' ? 'no pre-command' : 'the pre-command of deepseek-r2.json'})`);
    if (r.trialResults.length !== 1) return refuse(`${name} holds ${r.trialResults.length} trials; every arm ran once`);
    if (r.leftCheckouts.length) return refuse(`${name} has leftCheckouts`);
  }
  // (f) One policy, one formal reviewer, and the R2 reviewer and pre-command of deepseek-r2.json.
  if (new Set(reportNames.map((n) => reports[n]!.policyHash)).size !== 1) return refuse('the reports differ in policyHash');
  if (new Set(Object.keys(FORMAL_ARMS).map((n) => reports[n]!.reviewer)).size !== 1) return refuse('the formal reports differ in reviewer');
  const r2Reports = ['r2-batch-0.json', ...r2Names];
  for (const name of r2Reports) {
    const r = reports[name]!;
    if (r.reviewer !== pre.data.reviewer) return refuse(`${name}: reviewer ${r.reviewer} is not that of deepseek-r2.json`);
    if (JSON.stringify(r.options.preCommand ?? null) !== JSON.stringify(pre.data.command)) return refuse(`${name}: options.preCommand is not the command of deepseek-r2.json`);
  }
  // (h) The miss reports hold the miss subset, and the two clean reports the same cases.
  const misses = [...new Set(replay.data.run.cases.filter((c) => c.outcome === 'miss').map((c) => c.id))].sort();
  const miss = missTriples(cases, misses);
  for (const name of ['rounds-miss.json', 'order-miss.json']) if (!sameIds(ids(name), miss)) return refuse(`${name}: the cases are not those of missTriples`);
  if (!sameIds(ids('order-clean.json'), ids('rounds-clean.json'))) return refuse('order-clean.json: the cases are not those of rounds-clean.json');
  // (i) Each R2 report holds the cases of the triple at its position of the run order: 0 for batch 0, NN for r2-c<NN>.json.
  const order = r2RunOrder(cases, input.batch0 ?? BATCH0);
  for (const name of r2Reports) {
    const position = name === 'r2-batch-0.json' ? 0 : Number(name.slice(4, 6));
    const at = position === 0 && name !== 'r2-batch-0.json' ? undefined : order[position];
    if (!at) return refuse(`${name} is at no position of the run order`);
    if (!sameIds(ids(name), cases.filter((c) => keyOf(c) === at.key).map((c) => c.id))) return refuse(`${name} does not hold exactly the cases of ${at.key}, the triple at position ${position} of the run order`);
  }
  // Taken in order, the reports are a prefix of the run order: the k-th probe report is r2-c<k>.json, so no triple is skipped.
  const gap = r2Names.findIndex((name, i) => Number(name.slice(4, 6)) !== i + 1);
  if (gap >= 0) return refuse(`${r2Names[gap]} does not hold exactly the cases of ${order[gap + 1]!.key}, the triple at position ${gap + 1} of the run order (r2-c${String(gap + 1).padStart(2, '0')}.json is missing)`);
  // (j), (k) The probe of spend.json is the probe of the reports, its end readings are settled and no spend is negative.
  const reviewNames = spendDoc.data.probe.reviews.map((r) => `${r.name}.json`);
  if (new Set(reviewNames).size !== reviewNames.length || !sameIds(reviewNames, r2Names)) return refuse(`spend.json: the probe reviews ${reviewNames.join(', ') || '(none)'} are not the R2 reports ${r2Names.join(', ') || '(none)'}`);
  if (!spendDoc.data.probe.baseline.settled || !spendDoc.data.probe.final.settled) return refuse('spend.json: the probe baseline or final reading is not settled');
  const spend = spendDifferences(spendDoc.data);
  if ([...spend.batches.map((b) => b.spentCny), spend.probe.spentCny, spend.probe.settledReadings.spentCny].some((x) => x < 0)) return refuse('spend.json: a spend would be below zero (a reading is above the one before it)');

  const reduced = Object.fromEntries(reportNames.map((n) => [n, reduce(reports[n]!)]));
  const sorted = byId(cases), measures = armsMeasures(reduced, sorted, spend);
  const inputs = Object.fromEntries(names.map((n) => [n, sha256(texts[n]!)]));
  const baseline = { file: REPLAY_FILE, recall: replay.data.run.totals.recall, misses };
  write(`${JSON.stringify({ commit: input.commit, policyHash: reports['rounds-miss.json']!.policyHash, baseline, rules: RULES, inputs, cases: sorted, reports: reduced, spend, measures, keep: keepVerdicts(measures) }, null, 2)}\n`);
  return undefined;
}

const USAGE = 'usage: node bench/outcome/arms.ts assemble --commit <sha> [--dir <arms run directory>]';
function main(argv: string[]): number {
  const fail = (message: string): number => (process.stderr.write(`arms: ${message}\n`), 1);
  if (argv[0] !== 'assemble') return fail(USAGE);
  const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..');
  const arg = (flag: string): string | undefined => { const at = argv.indexOf(flag); return at > 0 ? argv[at + 1] : undefined; };
  const read = (file: string): string | undefined => (existsSync(file) ? readFileSync(file, 'utf8') : undefined);
  // A case id names its file `<id>.json`; an id that is no plain file name has no case file.
  const caseFile = (kind: 'bug' | 'clean', id: string): string | undefined => (/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) ? read(path.join(root, 'evals', 'review', kind === 'bug' ? 'replay' : 'clean', `${id}.json`)) : undefined);
  const hasCommit = (sha: string): boolean => runSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd: root }).exitCode === 0;
  const result = assembleArms({ dir: arg('--dir') ?? path.join(root, '_local', 'arms'), commit: arg('--commit'), hasCommit, replay: read(path.join(root, REPLAY_FILE)), caseFile }, (text) => writeFileSync(path.join(here, 'arms.json'), text));
  return result ? fail(result.refusal) : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (err) { process.stderr.write(`arms: ${(err as Error).message}\n`); process.exitCode = 1; }
}
