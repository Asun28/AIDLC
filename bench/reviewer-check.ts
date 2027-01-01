// node bench/reviewer-check.ts <before.json> <after.json>: the offline screen of two saved reports of `aidlc review bench run` for cases with more misses or false blocks.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { compareBenchReports, type ReviewBenchReport } from '../src/review/bench.ts';

function read(file: string) {
  const bytes = readFileSync(file);
  const report = JSON.parse(bytes.toString('utf8')) as ReviewBenchReport;
  return { ...report, sha256: createHash('sha256').update(bytes).digest('hex') };
}

function screen(beforeFile: string, afterFile: string) {
  const { verdict, reason } = compareBenchReports(beforeFile, afterFile);
  const [before, after] = [read(beforeFile), read(afterFile)];
  const causes: string[] = [];
  const hold = (when: unknown, cause: string) => void (when && causes.push(cause));
  hold(verdict === 'worse' || verdict === 'inconclusive', `the verdict is ${verdict}`);
  hold(before.summary.trials !== after.summary.trials, 'the trial counts differ');
  const increased = (outcome: 'miss' | 'false-block') => {
    const count = (r: typeof before, id: string) => r.trialResults.filter((t) => t.cases.some((c) => c.id === id && c.outcome === outcome)).length;
    return after.cases.map((c) => c.id).filter((id) => count(after, id) > count(before, id)).sort();
  };
  const [increasedMisses, increasedFalseBlocks] = [increased('miss'), increased('false-block')];
  hold(increasedMisses.length, 'a case has more misses');
  hold(increasedFalseBlocks.length, 'a case has more false blocks');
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
