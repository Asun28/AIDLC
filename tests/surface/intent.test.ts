import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseIntent, renderIntent, sectionMap, slugify, type Intent } from '../../src/artifacts/intent.ts';
import { cleanup, git, tmpDir } from '../infra/helpers.ts';

const intent: Intent = {
  slug: 'claims-status',
  title: 'Claims status self-service',
  author: 'J. Ortiz',
  status: 'draft',
  createdAt: '2026-09-11T00:00:00.000Z',
  problem: 'Customers phone the contact center for claim status.',
  proposedOutcome: 'Customers see claim status in the portal.',
  affected: 'Claims handlers, portal team, claims-core API.',
  constraints: 'No new PII in portal session.',
  openQuestions: ['Do third-party loss adjusters need access too?'],
  trackerRef: 'JIRA-123',
};

test('renderIntent produces a parseable intent with all sections', () => {
  const text = renderIntent(intent);
  assert.ok(text.includes('# Intent: Claims status self-service'));
  const parsed = parseIntent(text);
  assert.equal(parsed.ok, true, parsed.problems.join('; '));
  assert.equal(parsed.intent?.title, 'Claims status self-service');
  assert.equal(parsed.intent?.slug, 'claims-status');
  assert.equal(parsed.intent?.status, 'draft');
  assert.equal(parsed.intent?.trackerRef, 'JIRA-123');
  assert.deepEqual(parsed.intent?.openQuestions, ['Do third-party loss adjusters need access too?']);
  assert.equal(parsed.intent?.problem, 'Customers phone the contact center for claim status.');
});

test('missing section and placeholder content are reported', () => {
  const text = renderIntent({ ...intent, problem: '' }).replace('## Constraints', '## Limits');
  const parsed = parseIntent(text);
  assert.equal(parsed.ok, false);
  assert.ok(parsed.problems.some((p) => p.includes('missing section "## Constraints"')));
  assert.ok(parsed.problems.some((p) => p.includes('"## Problem" is empty or still a placeholder')));
});

test('bad status and missing front matter are reported', () => {
  const text = renderIntent(intent).replace('status: draft', 'status: maybe');
  const parsed = parseIntent(text);
  assert.ok(parsed.problems.some((p) => p.includes('status must be')));
  assert.equal(parseIntent('# no fm').ok, false);
});

test('sectionMap keys sections by lowercased heading', () => {
  const m = sectionMap('intro\n## A\nfoo\nbar\n## B Two\nbaz\n');
  assert.equal(m.get('a'), 'foo\nbar');
  assert.equal(m.get('b two'), 'baz');
  assert.equal(m.has('intro'), false);
});

test('slugify normalises text', () => {
  assert.equal(slugify('Hello, World! 2026'), 'hello-world-2026');
  assert.equal(slugify('!!!'), 'intent');
});

const LOGIN = 'intent-31022ecf6c69';

test('T0-INTENT-UNICODE-SLUG acceptance 1: a title with a letter or a number and no ASCII slug gets intent- and 12 hex digits of the SHA-256 of its trimmed NFC form; any other title keeps its slug [R1] [R2]', () => {
  const nfd = 'ログインが遅い'.normalize('NFD');
  assert.notEqual(nfd, 'ログインが遅い');
  const rows = [['登录超时', LOGIN], ['同步失败', 'intent-336e8460fd28'], ['  登录超时  ', LOGIN], ['ログインが遅い', 'intent-35b2837e09a3'], [nfd, 'intent-35b2837e09a3'], ['２０２６', 'intent-2382dba4eda8'], ['Σύνδεση', 'intent-71f0f92570b3'], ['σύνδεση', 'intent-8d15679c22e5'], ['Login timeout', 'login-timeout'], ['Login 登录超时', 'login'], ['Café'.normalize('NFD'), 'cafe'], ['!!!', 'intent'], ['。！？', 'intent'], ['', 'intent']];
  assert.deepEqual(rows.map(([title]) => slugify(title!)), rows.map(([, slug]) => slug));
});

test('T0-INTENT-UNICODE-SLUG acceptance 2: intent new writes each title to the file its slug names, with that slug in the front matter, and refuses a repeated title with the file unchanged [R3]', () => {
  const dir = tmpDir('aidlc-intent-slug-');
  try {
    git(dir, ['init', '-q']);
    const cli = (title: string) => spawnSync(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'src', 'cli', 'main.ts'), 'intent', 'new', '--title', title], { cwd: dir, encoding: 'utf8', env: { ...process.env, AIDLC_SESSION: 'slug', AIDLC_STATE_DIR: path.join(dir, 'state') } });
    const file = (name: string) => path.join(dir, 'intent', name);
    for (const title of ['登录超时', '同步失败', 'Login timeout']) assert.equal(cli(title).status, 0, title);
    assert.deepEqual(readdirSync(path.join(dir, 'intent')).sort().map((name) => [name, parseIntent(readFileSync(file(name), 'utf8')).intent?.slug]), [[`${LOGIN}.md`, LOGIN], ['intent-336e8460fd28.md', 'intent-336e8460fd28'], ['login-timeout.md', 'login-timeout']]);
    const before = readFileSync(file(`${LOGIN}.md`), 'utf8');
    const again = cli('登录超时');
    assert.equal(again.status, 1);
    assert.match(again.stderr, /exists/);
    assert.equal(readFileSync(file(`${LOGIN}.md`), 'utf8'), before);
  } finally {
    cleanup(dir);
  }
});

test('empty open questions render as (none) and parse to []', () => {
  const parsed = parseIntent(renderIntent({ ...intent, openQuestions: [] }));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.intent?.openQuestions, []);
});

const withQuestions = (section: string) => parseIntent(renderIntent({ ...intent, openQuestions: ['SECTION'] }).replace('- SECTION', () => section)).intent!.openQuestions;

test('T0-SMALL-ISSUES-410-411-465 acceptance 4: one open question per list item or paragraph, a wrapped line joined with one space, and parse then render keeps the list [R4]', () => {
  const rows: Array<[string, string[]]> = [
    ['- one?\n- two, wrapped\n  over two\n  lines?\n- three?', ['one?', 'two, wrapped over two lines?', 'three?']],
    ['- one\nunindented?', ['one unindented?']],
    ['- one\r\n  wrapped?\r\n- two?', ['one wrapped?', 'two?']],
    ['* one?\n+ two?\n1. three?\n2) four\n   wrapped?', ['one?', 'two?', 'three?', 'four wrapped?']],
    ['- one?\n  - nested?', ['one?', 'nested?']],
    ['- one\n  --flag wrapped?', ['one --flag wrapped?']],
    ['- one?\n\n  a paragraph after a blank line?', ['one?', 'a paragraph after a blank line?']],
    ['one paragraph\nover two lines?\n\na second?', ['one paragraph over two lines?', 'a second?']],
    ['- one?\n-\n- two?', ['one?', 'two?']],
  ];
  for (const [section, questions] of rows) {
    const parsed = withQuestions(section);
    assert.deepEqual(parsed, questions, section);
    assert.deepEqual(parseIntent(renderIntent({ ...intent, openQuestions: parsed })).intent?.openQuestions, questions, section);
  }
});

test('T0-SMALL-ISSUES-410-411-465 acceptance 5: an item that is (none), or (none followed by a colon or a semicolon and a text with no parenthesis inside, is no question; every other text that begins with (none is one [R5]', () => {
  for (const note of ['(none)', '- (none)', '(none; settled by the owner decisions above)', '- (none: the engineer chose medium,\n  raised dynamically)']) assert.deepEqual(withQuestions(note), [], note);
  for (const question of ['(none of the vendors answered; whom do we ask?)', '(none: settled) except which region?', '(none: x) and who pays (the owner?)', '(nonessential)', 'none']) assert.deepEqual(withQuestions(`- ${question}`), [question], question);
});
