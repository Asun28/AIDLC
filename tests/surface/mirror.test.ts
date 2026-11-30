import { test, describe, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initProject, resolveHookCommand, type InitReport } from '../../src/scaffold/init.ts';
import { cleanup, tmpDir } from '../infra/helpers.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const tpl = path.join(root, 'templates', 'claude');
const live = path.join(root, '.claude');

/** Relative paths (posix separators) of every file under `dir`, sorted. */
function walk(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(abs, base));
    else out.push(path.relative(base, abs).split(path.sep).join('/'));
  }
  return out.sort();
}

// A project verify skill (`.claude/skills/verify-*/`) names this repository's code, so the templates never ship it (CLAUDE.md, Conventions).
const projectVerifySkill = (rel: string): boolean => /^skills\/verify-[^/]+\//.test(rel);

/**
 * `.claude/` is the live copy of what `aidlc init` installs from `templates/claude/`
 * (CLAUDE.md, Conventions). Nothing else keeps the two trees equal, so this test does.
 */
describe('mirror (templates/claude == .claude)', () => {
  test('every template skill and agent file has a byte-identical live copy', () => {
    const files = walk(tpl).filter((rel) => rel !== 'settings.json');
    assert.ok(files.length > 0, 'templates/claude is empty');
    for (const rel of files) {
      const liveFile = path.join(live, rel);
      assert.ok(existsSync(liveFile), `.claude/${rel} missing: copy templates/claude/${rel}`);
      assert.ok(readFileSync(path.join(tpl, rel)).equals(readFileSync(liveFile)), `.claude/${rel} differs from templates/claude/${rel}`);
    }
  });

  test('every live skill and agent file is shipped by the templates', () => {
    for (const sub of ['skills', 'agents']) {
      for (const rel of walk(path.join(live, sub), live)) {
        if (projectVerifySkill(rel)) continue;
        assert.ok(existsSync(path.join(tpl, rel)), `templates/claude/${rel} missing: .claude/${rel} would not be installed by aidlc init`);
      }
    }
  });

  test('project verify skills live only under .claude/skills/verify-*/, each with a SKILL.md, and templates/claude/skills/ has none (T1-VERIFY-SKILL)', () => {
    for (const rel of ['skills/verify-x/SKILL.md', 'skills/verify-card-run-writes/notes/a.md']) assert.equal(projectVerifySkill(rel), true, rel);
    for (const rel of ['skills/verifyx/SKILL.md', 'skills/tdd/verify-x/SKILL.md', 'agents/verify-x/a.md', 'skills/verify-x', 'skills/aidlc-loop/verify-x.md']) assert.equal(projectVerifySkill(rel), false, rel);
    const shipped = readdirSync(path.join(tpl, 'skills')).filter((name) => name.startsWith('verify-'));
    assert.deepEqual(shipped, [], 'a project verify skill under templates/claude/skills/ would be installed downstream by aidlc init');
    const verify = readdirSync(path.join(live, 'skills'), { withFileTypes: true }).filter((e) => e.name.startsWith('verify-'));
    assert.ok(verify.length > 0, 'this repository carries its verify skill under .claude/skills/verify-*/');
    for (const e of verify) {
      assert.ok(e.isDirectory(), `.claude/skills/${e.name} is a directory`);
      assert.ok(existsSync(path.join(live, 'skills', e.name, 'SKILL.md')), `.claude/skills/${e.name}/SKILL.md missing`);
    }
  });

  test('settings.json differs from its template only by the hook command', () => {
    const template = readFileSync(path.join(tpl, 'settings.json'), 'utf8');
    const expected: unknown = JSON.parse(template.split('npx --no-install aidlc hook auto').join(JSON.stringify(resolveHookCommand(root)).slice(1, -1)));
    const actual: unknown = JSON.parse(readFileSync(path.join(live, 'settings.json'), 'utf8'));
    assert.deepEqual(actual, expected);
  });

  test('REVIEW.md and the CLAUDE.md aidlc section match their templates', () => {
    assert.ok(readFileSync(path.join(root, 'REVIEW.md')).equals(readFileSync(path.join(root, 'templates', 'REVIEW.md'))), 'REVIEW.md differs from templates/REVIEW.md');
    const section = readFileSync(path.join(root, 'templates', 'CLAUDE.aidlc.md'), 'utf8').trim();
    const claude = readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
    assert.ok(claude.endsWith(section + '\n'), 'CLAUDE.md must end with templates/CLAUDE.aidlc.md verbatim (aidlc init appends it)');
  });
});

/** Each path `aidlc init` writes that differs on purpose from the repository file at the same path, with its reason. */
type Exceptions = Readonly<Record<string, string>>;

/**
 * Card T0-TEMPLATE-MIRROR-ALL [R1] [R3]: one finding for each created path (posix separators) whose file under `outDir`
 * differs from the file at the same path under `repoRoot`, or has no file there, unless the path is in `exceptions`.
 */
function mirrorFindings(outDir: string, repoRoot: string, created: readonly string[], exceptions: Exceptions): string[] {
  const findings: string[] = [];
  for (const rel of created) {
    if (Object.hasOwn(exceptions, rel)) continue;
    const repoFile = path.join(repoRoot, rel);
    if (!existsSync(repoFile)) findings.push(`${rel}: no repository copy`);
    else if (!readFileSync(path.join(outDir, rel)).equals(readFileSync(repoFile))) findings.push(`${rel}: differs from the repository copy`);
  }
  return findings;
}

/** Card T0-TEMPLATE-MIRROR-ALL [R2]: the five files `aidlc init` writes that differ on purpose from this repository's copy. */
const MIRROR_EXCEPTIONS: Exceptions = {
  '.claude/settings.json': 'init writes the npx hook command; this repository runs its own bin/aidlc-hook.js (checked above by the hook command test)',
  'aidlc.config.json': 'init writes the template configuration; this repository sets its own reviewers, base and paths',
  'docs/LESSONS.md': 'init writes an empty lessons file; this repository records its own lessons',
  'specs/tasks/_TEMPLATE.md': 'init writes the generic card template; this repository names its own worktree root and DoD note',
  'CLAUDE.md': 'init writes a title and the aidlc section only; this repository adds its own sections before that section (checked above)',
};

describe('mirror (aidlc init output == repository) (T0-TEMPLATE-MIRROR-ALL)', () => {
  /** A fixture with an init output directory and a repository root under one temporary directory, removed after the test. */
  const fixture = (t: { after: (fn: () => void) => void }, out: Record<string, string>, repo: Record<string, string>): { outDir: string; repoRoot: string } => {
    const dir = tmpDir('aidlc-mirror-');
    t.after(() => cleanup(dir));
    const put = (base: string, files: Record<string, string>) => {
      for (const [rel, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(base, rel)), { recursive: true });
        writeFileSync(path.join(base, rel), text);
      }
    };
    const outDir = path.join(dir, 'out');
    const repoRoot = path.join(dir, 'repo');
    put(outDir, out);
    put(repoRoot, repo);
    return { outDir, repoRoot };
  };

  test('a created file whose bytes differ from its repository copy gives one finding naming its path [R1] [R3]', (t) => {
    const { outDir, repoRoot } = fixture(t, { 'docs/a.md': 'one\n', 'same.md': 'x' }, { 'docs/a.md': 'one\r\n', 'same.md': 'x' });
    assert.deepEqual(mirrorFindings(outDir, repoRoot, ['docs/a.md', 'same.md'], {}), ['docs/a.md: differs from the repository copy']);
  });

  test('a created file with no repository copy gives one finding naming its path [R1] [R3]', (t) => {
    const { outDir, repoRoot } = fixture(t, { 'intent/x.md': 'x', 'same.md': 'x' }, { 'same.md': 'x' });
    assert.deepEqual(mirrorFindings(outDir, repoRoot, ['intent/x.md', 'same.md'], {}), ['intent/x.md: no repository copy']);
  });

  test('a differing file whose path is in the exception table gives no finding [R1] [R3]', (t) => {
    const { outDir, repoRoot } = fixture(t, { 'CLAUDE.md': 'init\n' }, { 'CLAUDE.md': 'repository\n' });
    assert.deepEqual(mirrorFindings(outDir, repoRoot, ['CLAUDE.md'], { 'CLAUDE.md': 'reason' }), []);
  });

  test('only an own key of the exception table excepts a path, not an inherited object member [R1]', (t) => {
    const { outDir, repoRoot } = fixture(t, { toString: 'x' }, {});
    assert.deepEqual(mirrorFindings(outDir, repoRoot, ['toString'], {}), ['toString: no repository copy']);
  });

  describe('the real aidlc init output', () => {
    const outDir = tmpDir('aidlc-mirror-init-');
    after(() => cleanup(outDir));
    let report: InitReport;
    before(() => {
      report = initProject({ target: outDir });
    });

    test('every file aidlc init writes equals the repository file at the same path, apart from the exception table [R1]', () => {
      assert.ok(report.created.length > 0, 'aidlc init created no file');
      assert.deepEqual(mirrorFindings(outDir, root, report.created, MIRROR_EXCEPTIONS), []);
    });

    test('the exception table holds exactly the five paths of R2, each created by aidlc init [R2]', () => {
      assert.deepEqual(Object.keys(MIRROR_EXCEPTIONS).sort(), ['.claude/settings.json', 'CLAUDE.md', 'aidlc.config.json', 'docs/LESSONS.md', 'specs/tasks/_TEMPLATE.md']);
      for (const rel of Object.keys(MIRROR_EXCEPTIONS)) assert.ok(report.created.includes(rel), `${rel} is in the exception table but aidlc init did not create it`);
    });
  });
});
