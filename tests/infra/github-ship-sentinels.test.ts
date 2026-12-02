// Card T0-SHIP-SENTINEL-UNION (issue 554): every failure sentinel the GitHub ship path prints is a member of one list, and
// classifyShipOutput classifies each member in the receipt that `fail` writes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GITHUB_SHIP_FAILURES, type GitHubShipFailure, type GitHubShipPath } from '../../src/delivery/github-ship.ts';
import { classifyShipOutput } from '../../src/delivery/ship.ts';
import type { ExecReceipt } from '../../src/probes/exec.ts';

const AT = '2026-12-02T00:00:00.000Z';
/** The R4 receipt for a name: the name and a detail, [SAGA-FAIL], a resume line, exit code 1, no timeout. */
const printed = (name: string): ExecReceipt => ({
  command: 'github-ship', args: [], cwd: '', exitCode: 1, signal: null, timedOut: false,
  stdout: [`${name} the detail`, '[SAGA-FAIL]', '[SAGA-RESUME] aidlc card next T0-X'].join('\n'),
  stderr: '', startedAt: AT, finishedAt: AT, durationMs: 0, outputSha256: '',
});

test('acceptance 1: each member of GITHUB_SHIP_FAILURES gives a class, and a name outside it gives unclassified [R1] [R4]', () => {
  assert.equal(classifyShipOutput(printed('[SHIP-TYPO]')).outcome, 'unclassified');
  for (const name of GITHUB_SHIP_FAILURES) assert.notEqual(classifyShipOutput(printed(name)).outcome, 'unclassified', name);
});

test('acceptance 2: a name outside the list is no GitHubShipFailure, for fail and for the base-sync returns [R2] [R3]', () => {
  const name = (s: GitHubShipFailure): string => s;
  const sync = (s: NonNullable<ReturnType<GitHubShipPath['baseSync']>>['sentinel']): string => s;
  const changelog = (s: NonNullable<ReturnType<GitHubShipPath['mergeChangelog']>>['sentinel']): string => s;
  // @ts-expect-error '[SHIP-TYPO]' is not a GitHubShipFailure
  assert.equal(name('[SHIP-TYPO]'), '[SHIP-TYPO]');
  // @ts-expect-error '[SHIP-TYPO]' is not a baseSync sentinel
  assert.equal(sync('[SHIP-TYPO]'), '[SHIP-TYPO]');
  // @ts-expect-error '[SHIP-TYPO]' is not a mergeChangelog sentinel
  assert.equal(changelog('[SHIP-TYPO]'), '[SHIP-TYPO]');
});
