/**
 * The effort level a formal (R3) reviewer runs at, chosen per candidate from that reviewer's `effort` policy.
 * Pure: the glob matcher defaults to `pathAllowed` (`path-match.ts`), the matcher of the scope gate.
 */
import type { ReviewEffortLevel, ReviewEffortPolicy } from './types.ts';
import { pathAllowed } from './path-match.ts';

export interface ReviewEffortInput {
  /** Added plus deleted lines of the candidate against the base the decision is bound to. */
  changedLines: number;
  changedPaths: string[];
}

/** Whether a changed path matches one of the globs. */
export type PathMatcher = (changedPath: string, globs: string[]) => boolean;

/**
 * `medium` without a policy; `xhigh` when the changed lines reach `xhigh.minChangedLines` or a changed path matches
 * `xhigh.paths`; else `high` on the same test of the `high` rule; the policy's `default` otherwise.
 */
export function selectReviewEffort(policy: ReviewEffortPolicy | undefined, input: ReviewEffortInput, matches: PathMatcher = pathAllowed): ReviewEffortLevel {
  if (!policy) return 'medium';
  const reached = (rule: { minChangedLines: number; paths: string[] }) => input.changedLines >= rule.minChangedLines || input.changedPaths.some((p) => matches(p, rule.paths));
  if (policy.xhigh && reached(policy.xhigh)) return 'xhigh';
  if (policy.high && reached(policy.high)) return 'high';
  return policy.default;
}

/**
 * Added plus deleted lines of a unified diff, counted from the pinned --text diff collected for the review: inside a hunk (from an
 * `@@ ` line to the next `diff --git ` line) every line starting with `+` or `-`, so an added line whose content begins
 * with `++` counts; the file headers before a section's first hunk (`---`, `+++`, rename, mode, `Binary files`) and
 * `\ No newline at end of file` never do.
 */
export function countDiffLines(diff: string): number {
  let inHunk = false;
  let lines = 0;
  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith('diff --git ')) inHunk = false;
    else if (line.startsWith('@@ ')) inHunk = true;
    else if (inHunk && (line.startsWith('+') || line.startsWith('-'))) lines += 1;
  }
  return lines;
}

/**
 * The level for the collected candidate diff: its hunk lines counted, and the path rule matched against the changed paths
 * alone, which name a renamed file by its source and its destination (`collectCandidateDiff` lists them with `--no-renames`).
 * Fail closed: a non-empty diff with no `diff --git ` section (coloured, or written by an external driver) is not a count of
 * zero and selects `high`, `xhigh` under an `xhigh` rule, or the policy's `xhigh` or `max` default when that is higher.
 */
export function selectReviewEffortFromDiff(policy: ReviewEffortPolicy | undefined, diff: string, changedPaths: string[], matches: PathMatcher = pathAllowed): ReviewEffortLevel {
  const lines = diff.split(/\r?\n/);
  if (diff.trim() && !lines.some((l) => l.startsWith('diff --git '))) return policy?.default === 'xhigh' || policy?.default === 'max' ? policy.default : policy?.xhigh ? 'xhigh' : 'high';
  return selectReviewEffort(policy, { changedLines: countDiffLines(diff), changedPaths }, matches);
}
