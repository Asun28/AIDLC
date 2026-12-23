import type { CiObservation } from './ci-policy.ts';
import { quotedText } from './quoted-text.ts';

const MAX_NAMED = 5;
/** The checks of a `red` gate for the reader of a stop, in gate order: at most five, then the count of the others. A check gets its
 * failed step and job only when no other check has its name and exactly one job record names it. */
export function redChecks(obs: CiObservation): string[] {
  if (obs.gate !== 'red') return [];
  const named = obs.checks.slice(0, MAX_NAMED).map(({ name }) => {
    const [job, ...others] = obs.jobs.filter((j) => j.check === name);
    if (!job || others.length || obs.checks.filter((c) => c.name === name).length > 1) return quotedText(name);
    const step = job.step?.name.trim() ? `step ${quotedText(job.step.name)}` : 'an unknown step';
    return `${quotedText(name)} at ${step} (actions/runs/${job.run}/job/${job.job})`;
  });
  return obs.checks.length > MAX_NAMED ? [...named, `${obs.checks.length - MAX_NAMED} more`] : named;
}
