// Card T0-FRONTMATTER-LAZY-YAML: splitFrontMatter runs the strict YAML parse at the first read of `yaml` or `yamlError`, once.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { loadCardRegistry, parseCardText } from '../../src/artifacts/card.ts';
import { splitFrontMatter, type FrontMatterDoc } from '../../src/artifacts/frontmatter.ts';
import { tmpDir } from '../infra/helpers.ts';

/** The number of `YAML.parse` calls made from now on; each call still runs the parser, and node:test restores the method when `t` ends. */
function parseCalls(t: TestContext): () => number {
  const spy = t.mock.method(YAML, 'parse');
  return () => spy.mock.callCount();
}

/** The message `YAML.parse` throws for `text`. */
function parserMessage(text: string): string {
  try {
    YAML.parse(text);
  } catch (err) {
    return (err as Error).message;
  }
  throw new Error('YAML.parse accepted the text');
}

function split(text: string): FrontMatterDoc {
  const doc = splitFrontMatter(text);
  assert.ok(doc);
  return doc;
}

function card(id: string): string {
  const fm = [`id: ${id}`, 'title: one deliverable', 'status: todo', `branch: ${id}`, `worktree: C:/wt/${id}`, 'allow_paths:', '  - src/foo.ts', 'dod_command: node --test tests/foo.test.ts', 'dod_exit: 0', 'acceptance:', '  - 1. foo returns bar. [dod arm 1]'];
  return ['---', ...fm, '---', '', `# ${id}`, '', '## Deliverable', 'One deliverable.', '', '## Acceptance', '```powershell', 'node --test tests/foo.test.ts', '```', '- Expected exit code: 0', ''].join('\n');
}

const MAPPING = '---\nid: T1-A\ntags: [a, b]\n---\n# body\n';

test('parseCardText on a valid card makes no strict YAML parse (T0-FRONTMATTER-LAZY-YAML acceptance 1) [R1]', (t) => {
  const calls = parseCalls(t);
  const r = parseCardText(card('T1-A'), 'T1-A.md');
  assert.ok(!('error' in r), JSON.stringify(r));
  assert.deepEqual(r.findings.filter((f) => f.severity === 'block'), []);
  assert.equal(calls(), 0);
});

test('loadCardRegistry over three card files makes no strict YAML parse (acceptance 1) [R1]', (t) => {
  const dir = tmpDir('aidlc-fm-lazy-');
  for (const id of ['T1-A', 'T1-B', 'T1-C']) writeFileSync(path.join(dir, `${id}.md`), card(id));
  const calls = parseCalls(t);
  const registry = loadCardRegistry(dir);
  assert.deepEqual([registry.cards.map((c) => c.card.id), registry.errors], [['T1-A', 'T1-B', 'T1-C'], []]);
  assert.equal(calls(), 0);
});

test('splitFrontMatter makes no strict YAML parse before a field is read (acceptance 2) [R1]', (t) => {
  const calls = parseCalls(t);
  split(MAPPING);
  assert.equal(calls(), 0);
});

test('two reads of yaml make one parse and a read of yamlError after them none, with the mapping and no error (acceptance 2) [R1] [R2]', (t) => {
  const calls = parseCalls(t);
  const doc = split(MAPPING);
  assert.deepEqual([doc.yaml, doc.yaml, calls(), doc.yamlError, calls()], [{ id: 'T1-A', tags: ['a', 'b'] }, { id: 'T1-A', tags: ['a', 'b'] }, 1, undefined, 1]);
});

test('a document whose yamlError is read first makes one parse, and the read of yaml after it none (acceptance 2) [R1] [R2]', (t) => {
  const calls = parseCalls(t);
  const doc = split(MAPPING);
  assert.deepEqual([doc.yamlError, calls(), doc.yaml?.['id'], calls()], [undefined, 1, 'T1-A', 1]);
});

test('a front matter the strict parser refuses gives the message YAML.parse throws and no mapping, in one parse (acceptance 2) [R1] [R2]', (t) => {
  const refused = 'id: T1-A\nid: T1-B';
  const message = parserMessage(refused);
  const calls = parseCalls(t);
  const doc = split(`---\n${refused}\n---\nbody`);
  assert.deepEqual([doc.yamlError, doc.yaml, doc.yamlError, calls()], [message, undefined, message, 1]);
});

test('a front matter that is a list gives "front matter is not a mapping" and no mapping (acceptance 2) [R2]', () => {
  const doc = split('---\n- a\n- b\n---\n');
  assert.deepEqual([doc.yamlError, doc.yaml], ['front matter is not a mapping', undefined]);
});

test('an empty front matter gives neither field, and repeated reads of either make one parse (acceptance 2) [R1] [R2]', (t) => {
  const calls = parseCalls(t);
  const doc = split('---\n\n---\nbody');
  assert.deepEqual([doc.yaml, doc.yamlError, doc.yaml, doc.yamlError, calls()], [undefined, undefined, undefined, undefined, 1]);
});

test('raw is the input text, frontMatter the text between the fences and body the text after them (acceptance 2) [R2]', () => {
  const text = '\uFEFF---\r\nid: T1-A\r\n--- \t\r\n\r\n# body\r\n';
  const doc = split(text);
  assert.deepEqual([doc.raw, doc.frontMatter, doc.body], [text, 'id: T1-A', '\r\n# body\r\n']);
});
