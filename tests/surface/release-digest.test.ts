// Card T0-RELEASE-DIGEST: scripts/release.ts writes the next version and its digest, and a digest of this repository has no open box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { git, tmpDir } from '../infra/helpers.ts';
import { notes, prepare } from '../../scripts/release.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const config = (model: string) => JSON.stringify({ reviewPolicyVersion: 'REVIEW.md@1', formalReview: { command: ['codex', '-m', model] } });

/** A repository at version 0.2.0. `write` sets files; `card` commits a card with its fragment and `files`; `digest` reads the digest of a version. */
function repository() {
  const root = tmpDir('aidlc-release-');
  const write = (files: Record<string, string>) => {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    }
  };
  const commit = (subject: string) => { git(root, ['add', '-A']); git(root, ['commit', '-q', '-m', subject]); };
  const card = (id: string, front: string, files: Record<string, string> = {}) => {
    write({ [`specs/tasks/${id}.md`]: `---\nid: ${id}\n${front}\n---\n`, [`changelog.d/${id}.md`]: `- ${id}: text\n`, ...files });
    commit(`feat: [${id}] text`);
  };
  git(root, ['init', '-q']);
  write({
    'package.json': '{\n  "version": "0.2.0"\n}\n', 'package-lock.json': '{\n  "version": "0.2.0",\n  "packages": { "": { "version": "0.2.0" }, "x": { "version": "0.2.0" } }\n}\n',
    'README.md': '# aidlc\n\n## Status\n\nVersion 0.2.0.\n', 'src/cli/main.ts': "program.command('next'); v('0.2.0'); m('0.2.0');\n", 'aidlc.config.json': config('gpt-a'), 'REVIEW.md': 'rules\n', 'src/review/pre-review.ts': 'export function buildReviewPrompt() {\n}\n',
  });
  commit('feat: [T0-FIRST] release');
  const digest = (version: string) => readFileSync(path.join(root, `docs/releases/${version}.md`), 'utf8');
  const settle = (version: string) => { write({ [`docs/releases/${version}.md`]: digest(version).replaceAll('- [ ]', '- [x]') }); commit(`release: ${version}`); };
  return { root, write, commit, card, digest, settle };
}

test('T0-RELEASE-DIGEST acceptance 1: with no new card, prepare prints no version and writes nothing', () => {
  const r = repository();
  r.write({ 'docs/a.md': 'a\n' });
  r.commit('docs: a');
  assert.equal(prepare(r.root, '2027-01-04'), undefined);
  assert.equal(git(r.root, ['status', '--porcelain']).trim(), '');
});

test('T0-RELEASE-DIGEST acceptance 2: prepare sets the version in its five places and writes a digest that separates recorded bug fixes and names the README sections to check', () => {
  const r = repository();
  r.card('T0-NEW', 'title: "A `x` for @someone <b>"', { 'src/cli/main.ts': "program.command('next'); program\n  .command('web'); v('0.2.0'); m('0.2.0');\n", 'templates/a.md': 'a\n' });
  r.card('T0-BUG', 'title: A cut write\ndiagnosis:\n  root_cause: x', { 'docs/a.md': 'a\n' });
  assert.equal(prepare(r.root, '2027-01-04'), '0.3.0');
  const file = (name: string) => readFileSync(path.join(r.root, name), 'utf8');
  assert.deepEqual(['package.json', 'package-lock.json', 'README.md', 'src/cli/main.ts'].map((f) => [file(f).split('0.3.0').length - 1, file(f).split('0.2.0').length - 1]), [[1, 0], [2, 1], [1, 0], [2, 0]]);
  const text = r.digest('0.3.0');
  for (const part of ['\nKind: release\n', '\n- 1 files that ', '\n## Bugs fixed (1)\n\n- A cut write (T0-BUG)\n', '\n## Other changes (1)\n\n- A `x` for @\u200bsomeone <\u200bb> (T0-NEW)\n',
    '\n- [ ] README.md, First goal: ', '\n- [ ] README.md, What aidlc init writes: ', '\n- [ ] README.md names no `aidlc web`, a new command.\n', '\n- [ ] docs/: these cards changed src/ and no guide: T0-NEW.\n']) assert.ok(text.includes(part), part);
  assert.throws(() => notes(r.root), /has an open box/);
  r.settle('0.3.0');
  assert.match(notes(r.root), /^Date: 2027-01-04\n[\s\S]*<\/details>\n$/);
  assert.equal(prepare(r.root, '2027-01-11'), undefined, 'a second run after the release finds no new card');
});

test('T0-RELEASE-DIGEST acceptance 3: a change of the review setup since the last full release makes a pre-release, and stays one until a full release', () => {
  const r = repository();
  r.card('T0-MODEL', 'title: Another reviewer', { 'aidlc.config.json': config('gpt-b') });
  prepare(r.root, '2027-01-04');
  assert.match(r.digest('0.3.0'), /\nKind: pre-release\n[\s\S]*\n- Review setup: R3 model gpt-a is now gpt-b\.\n/);
  r.settle('0.3.0');
  r.card('T0-NEXT', 'title: More');
  assert.equal(prepare(r.root, '2027-01-11'), '0.4.0');
  assert.match(r.digest('0.4.0'), /\nKind: pre-release\n/);
  assert.ok(!r.digest('0.4.0').includes('T0-MODEL'), 'the digest starts where the last one ended');
  r.write({ 'docs/releases/0.4.0.md': r.digest('0.4.0').replace('Kind: pre-release', 'Kind: release') });
  r.settle('0.4.0');
  r.card('T0-LAST', 'title: Last');
  prepare(r.root, '2027-01-18');
  assert.match(r.digest('0.5.0'), /\nKind: release\n[\s\S]*\n- The review setup is unchanged\.\n/);
});

test('T0-RELEASE-DIGEST acceptance 4: a digest too long for a GitHub release gives a link in place of its full list', () => {
  const r = repository();
  r.card('T0-NEW', 'title: New');
  prepare(r.root, '2027-01-04');
  r.write({ 'docs/releases/0.3.0.md': r.digest('0.3.0').replace('<details>', `<details>${'x'.repeat(100_000)}`) });
  assert.match(notes(r.root), /- New \(T0-NEW\)[\s\S]*\nFull list: https:\/\/github\.com\/Asun28\/AIDLC\/blob\/v0\.3\.0\/docs\/releases\/0\.3\.0\.md\n$/);
  assert.ok(!notes(r.root).includes('<details>'));
});

test('T0-RELEASE-DIGEST acceptance 5: this repository has a digest without an open box for a version after 0.2.0, and README.md and CLAUDE.md name no model that aidlc.config.json does not', () => {
  const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8');
  const dir = path.join(ROOT, 'docs', 'releases'), { version } = JSON.parse(read('package.json')) as { version: string };
  assert.ok(version === '0.2.0' || existsSync(path.join(dir, `${version}.md`)), `docs/releases/${version}.md`);
  for (const name of existsSync(dir) ? readdirSync(dir) : []) assert.ok(!read(`docs/releases/${name}`).includes('\n- [ ] '), `${name} has an open box`);
  const models = (text: string) => text.match(/\b(?:gpt-\d[\w.]*-\w+|claude-(?:opus|sonnet|haiku|fable)-[\w-]+)/g) ?? [];
  assert.deepEqual([...models(read('README.md')), ...models(read('CLAUDE.md'))].filter((m) => !read('aidlc.config.json').includes(`"${m}"`)), []);
});
