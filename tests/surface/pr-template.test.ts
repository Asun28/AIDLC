import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prBody } from '../../src/delivery/github-ship.ts';

// Card T0-PR-TEMPLATE: the author's pull request template and its GitHub copy.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string): Buffer => readFileSync(path.join(ROOT, rel));
const text = (rel: string): string => read(rel).toString('utf8').replace(/\r\n/g, '\n');

/** The nine headings of a PR summary, in order (card T0-PR-SUMMARY). */
const HEADINGS = ['What', 'Why / Intent', 'How / Behaviour', 'System impact', 'Security', 'Tests and review', 'Risk', 'Ownership', 'Docs'].map((h) => `### ${h}`);
/** The eleven labels of the card's section Exact text, under their four headings. */
const LABELS: Array<[string, string[]]> = [
  ['### System impact', ['CLI/API/state compatibility', 'Performance and resource lifetime', 'Concurrency and locking']],
  ['### Security', ['Permissions and trust boundaries', 'Untrusted input', 'Secrets and personal data', 'Dependency changes']],
  ['### Tests and review', ['Failure cases', 'Evidence and verification limits']],
  ['### Risk', ['Failure and detection', 'Rollback and state recovery']],
];

/** The `### ` headings of `body` in order, each with the labels of the lines under it that `label` names. */
function outline(body: string, label: (line: string) => string | undefined): Array<[string, string[]]> {
  const out: Array<[string, string[]]> = [];
  for (const line of body.split('\n')) {
    if (line.startsWith('### ')) out.push([line, []]);
    else if (out.length) {
      const name = label(line);
      if (name !== undefined) out[out.length - 1]![1].push(name);
    }
  }
  return out;
}

/** Text B labels: a line that ends with a colon. */
const bLabel = (line: string): string | undefined => (/^[^:]+:$/.test(line) ? line.slice(0, -1) : undefined);
/** Text A labels: a line that starts with one of the labels text B names, then a colon and a space. */
const aLabel =
  (known: string[]) =>
  (line: string): string | undefined =>
    known.find((l) => line.startsWith(`${l}: `));
const withLabels = (o: Array<[string, string[]]>) => o.filter(([, labels]) => labels.length > 0);

describe('T0-PR-TEMPLATE: PR-TEMPLATE.md and the GitHub pull request template', () => {
  test('acceptance 1: each template has a byte-identical copy under templates/ [R1] [R3]', () => {
    assert.ok(read('PR-TEMPLATE.md').equals(read('templates/PR-TEMPLATE.md')), 'PR-TEMPLATE.md differs from templates/PR-TEMPLATE.md');
    assert.ok(read('.github/pull_request_template.md').equals(read('templates/github/pull_request_template.md')), '.github/pull_request_template.md differs from templates/github/pull_request_template.md');
  });

  test('acceptance 1: the PR summary section of PR-TEMPLATE.md, read as a card section, is a pull request text with no reason [R2]', () => {
    const a = text('templates/PR-TEMPLATE.md');
    const at = a.indexOf('\n## PR summary\n');
    assert.ok(at >= 0, 'PR-TEMPLATE.md holds a `## PR summary` line');
    const section = a.slice(at + 1);
    const content = section.slice('## PR summary\n'.length).trim();
    const card = `---\nid: T1-X\n---\n\n# T1-X\n\n${section}`;
    assert.deepEqual(prBody(card, 'T1-X', true), { body: `${content}\n\n---\nCard: specs/tasks/T1-X.md. Formal review: pass.` });
  });

  test('acceptance 1: PR-TEMPLATE.md has the nine headings and the eleven labels under four of them, and text B the same headings and labels in order [R1] [R3]', () => {
    const b = text('templates/github/pull_request_template.md');
    const bOutline = outline(b, bLabel);
    assert.deepEqual(withLabels(bOutline), LABELS, 'text B: the eleven labels under their four headings');
    const a = text('templates/PR-TEMPLATE.md');
    const summary = a.slice(a.indexOf('\n## PR summary\n'));
    const aOutline = outline(summary, aLabel(LABELS.flatMap(([, l]) => l)));
    assert.deepEqual(aOutline.map(([h]) => h), HEADINGS, 'text A: the nine headings in order');
    assert.deepEqual(withLabels(aOutline), LABELS, 'text A: the eleven labels under their four headings');
    assert.deepEqual(bOutline, aOutline, 'text B: the headings and labels of text A in order');
  });
});
