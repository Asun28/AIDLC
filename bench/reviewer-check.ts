// node bench/reviewer-check.ts <before.json> <after.json>: the offline screen of two saved reports of `aidlc review bench run`, for a worse result or runs that are not comparable.
import { isUtf8 } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { compareBenchReports, type ReviewBenchReport } from '../src/review/bench.ts';

/** `compareBenchReports` refuses no report for its `inputs`: a missing or malformed field or case entry reads as null, which holds the screen. */
const Inputs = z.object({
  checkoutCommit: z.string().regex(/^[0-9a-f]{40}$/).nullable().catch(null),
  checkoutClean: z.boolean().nullable().catch(null),
  cases: z.array(z.object({ id: z.string(), sha256: z.string().regex(/^[0-9a-f]{64}$/) }).nullable().catch(null)).nullable().catch(null),
}).catch({ checkoutCommit: null, checkoutClean: null, cases: null });

function read(file: string) {
  const bytes = readFileSync(file);
  if (!isUtf8(bytes)) throw new Error(`${file}: not UTF-8`);
  const report = JSON.parse(bytes.toString('utf8')) as ReviewBenchReport;
  return { ...report, inputs: Inputs.parse(report.inputs), sha256: createHash('sha256').update(bytes).digest('hex') };
}

function screen(beforeFile: string, afterFile: string) {
  const { verdict, reason } = compareBenchReports(beforeFile, afterFile);
  const [before, after] = [read(beforeFile), read(afterFile)];
  const causes: string[] = [];
  const hold = (when: unknown, cause: string) => void (when && causes.push(cause));
  hold(verdict === 'worse' || verdict === 'inconclusive', `the verdict is ${verdict}`);
  for (const [name, r] of [['before', before], ['after', after]] as const) {
    hold(r.stage !== 'formal', `${name}: the stage is not formal`);
    hold(!r.summary.recall, `${name}: the recall is null`);
    hold(!r.summary.falseBlockRate, `${name}: the false-block rate is null`);
    hold(r.cases.some((c) => !c.confirmed), `${name}: a case is not confirmed`);
    hold(r.leftCheckouts.length, `${name}: leftCheckouts is not empty`);
    hold(!r.inputs.checkoutClean, `${name}: the checkout is not known to be clean`);
    hold(!r.inputs.checkoutCommit, `${name}: the checkout commit is unknown`);
    hold(!isDeepStrictEqual(r.inputs.cases?.map((c) => c?.id).sort(), r.cases.map((c) => c.id).sort()), `${name}: inputs.cases does not list each scored case once with a lower-case SHA-256`);
  }
  hold(before.summary.trials !== after.summary.trials, 'the trial counts differ');
  hold(before.rules !== after.rules, 'the rules differ');
  hold(before.policyHash !== after.policyHash, 'the policy hashes differ');
  hold(before.inputs.checkoutCommit !== after.inputs.checkoutCommit, 'the checkout commits differ');
  hold(before.inputs.cases?.some((b) => after.inputs.cases?.some((a) => a?.id === b?.id && a?.sha256 !== b?.sha256)), 'the case file hashes differ');
  const increased = (outcome: 'miss' | 'false-block') => {
    const count = (r: typeof before, id: string) => r.trialResults.filter((t) => t.cases.some((c) => c.id === id && c.outcome === outcome)).length;
    return after.cases.map((c) => c.id).filter((id) => count(after, id) > count(before, id)).sort();
  };
  const [increasedMisses, increasedFalseBlocks] = [increased('miss'), increased('false-block')];
  hold(increasedMisses.length, 'a case has more misses');
  hold(increasedFalseBlocks.length, 'a case has more false blocks');
  // 1e-9 is above the float error of a median and below the step between two rates.
  const higher = (x: { median: number } | null, y: { median: number } | null) => x && y && x.median > y.median + 1e-9;
  hold(higher(before.summary.recall, after.summary.recall), 'the median recall is lower');
  hold(higher(after.summary.falseBlockRate, before.summary.falseBlockRate), 'the median false-block rate is higher');
  return { verdict, reason, screen: causes.length ? 'hold' : 'inspect', causes, sha256: { before: before.sha256, after: after.sha256 }, summary: { before: before.summary, after: after.summary }, increasedMisses, increasedFalseBlocks };
}

try {
  if (process.argv.length !== 4) throw new Error('usage: node bench/reviewer-check.ts <before.json> <after.json>');
  const result = screen(process.argv[2]!, process.argv[3]!);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  process.exitCode = result.causes.length ? 2 : 0;
} catch (err) {
  process.stderr.write(`reviewer-check: ${(err as Error).message}\n`);
  process.exitCode = 1;
}
