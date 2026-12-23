import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { ZodError } from 'zod';
import { cleanup, tmpDir } from '../infra/helpers.ts';
import { ConfigError, FormalReviewConfig, FormalReviewFallback, loadProjectConfig, PreReviewConfig, PreReviewFallback, preReviewFallbackSettings, ProjectConfig, resolveWorktreeRoot } from '../../src/config.ts';
import { changelogSince010 } from '../infra/changelog.ts';

const explicit = ProjectConfig.parse({ worktreeRoot: 'D:\\wt\\AIDLC' });
const empty = ProjectConfig.parse({});

describe('resolveWorktreeRoot (T0-WORKTREE-ROOT-DEFAULT)', () => {
  test('an explicit worktreeRoot is returned as given on either platform [R1]', () => {
    assert.equal(resolveWorktreeRoot(explicit, 'D:\\Projects\\AIDLC', { SystemDrive: 'C:' }, 'win32'), 'D:\\wt\\AIDLC');
    assert.equal(resolveWorktreeRoot(explicit, '/home/u/src/AIDLC', { HOME: '/home/u' }, 'linux'), 'D:\\wt\\AIDLC');
  });

  test('an empty worktreeRoot resolves to the platform root joined with the main checkout name [R2]', () => {
    assert.equal(resolveWorktreeRoot(empty, 'D:\\Projects\\AIDLC', { SystemDrive: 'D:' }, 'win32'), 'D:\\wt\\AIDLC');
    assert.equal(resolveWorktreeRoot(empty, '/home/u/src/AIDLC', { HOME: '/home/u' }, 'linux'), '/home/u/.wt/AIDLC');
    assert.equal(resolveWorktreeRoot(empty, '/Users/u/src/AIDLC', { HOME: '/Users/u' }, 'darwin'), '/Users/u/.wt/AIDLC');
  });

  test('two repositories with the same card id resolve to different directories [R2]', () => {
    const a = resolveWorktreeRoot(empty, 'D:\\Projects\\AIDLC', { SystemDrive: 'C:' }, 'win32');
    const b = resolveWorktreeRoot(empty, 'D:\\Projects\\MyInspection', { SystemDrive: 'C:' }, 'win32');
    assert.equal(a, 'C:\\wt\\AIDLC');
    assert.equal(b, 'C:\\wt\\MyInspection');
    assert.notEqual(path.win32.join(a, 'T0-CI-CARD1-MIN'), path.win32.join(b, 'T0-CI-CARD1-MIN'));
  });

  test('the checkout name is read after a trailing separator is dropped [R2]', () => {
    const plain = resolveWorktreeRoot(empty, 'D:\\Projects\\AIDLC', { SystemDrive: 'C:' }, 'win32');
    assert.equal(resolveWorktreeRoot(empty, 'D:\\Projects\\AIDLC\\', { SystemDrive: 'C:' }, 'win32'), plain);
    assert.equal(resolveWorktreeRoot(empty, '/home/u/src/AIDLC/', { HOME: '/home/u' }, 'linux'), resolveWorktreeRoot(empty, '/home/u/src/AIDLC', { HOME: '/home/u' }, 'linux'));
  });

  test('a missing or empty SystemDrive falls back to C: and a missing or empty HOME to /tmp [R2] [T0-WORKTREE-ROOT-EDGE R2]', () => {
    assert.equal(resolveWorktreeRoot(empty, 'D:\\Projects\\AIDLC', {}, 'win32'), 'C:\\wt\\AIDLC');
    assert.equal(resolveWorktreeRoot(empty, 'D:\\Projects\\AIDLC', { SystemDrive: '' }, 'win32'), 'C:\\wt\\AIDLC', 'an empty SystemDrive is missing, not a relative root');
    assert.equal(resolveWorktreeRoot(empty, '/srv/AIDLC', {}, 'linux'), '/tmp/.wt/AIDLC');
    assert.equal(resolveWorktreeRoot(empty, '/srv/AIDLC', { HOME: '' }, 'linux'), '/tmp/.wt/AIDLC', 'an empty HOME is missing, not a relative root');
  });

  test('a main checkout with no directory name (a filesystem root) is refused with an error naming worktreeRoot and the checkout [T0-WORKTREE-ROOT-EDGE R1]', () => {
    assert.throws(() => resolveWorktreeRoot(empty, 'D:\\', { SystemDrive: 'C:' }, 'win32'), (err: unknown) => err instanceof Error && /worktreeRoot/.test(err.message) && err.message.includes("'D:\\'"));
    assert.throws(() => resolveWorktreeRoot(empty, '/', { HOME: '/home/u' }, 'linux'), (err: unknown) => err instanceof Error && /worktreeRoot/.test(err.message) && err.message.includes("'/'"));
  });

  test('an explicit worktreeRoot is returned for a nameless checkout too [T0-WORKTREE-ROOT-EDGE R3]', () => {
    assert.equal(resolveWorktreeRoot(explicit, 'D:\\', { SystemDrive: 'C:' }, 'win32'), 'D:\\wt\\AIDLC');
    assert.equal(resolveWorktreeRoot(explicit, '/', { HOME: '/home/u' }, 'linux'), 'D:\\wt\\AIDLC');
  });

  test('env and platform default to the process (the resolved root ends with the checkout name) [R2]', () => {
    const resolved = resolveWorktreeRoot(empty, path.join('some', 'where', 'REPO-X'));
    assert.equal(path.basename(resolved), 'REPO-X');
    assert.equal(path.basename(path.dirname(resolved)), process.platform === 'win32' ? 'wt' : '.wt');
  });
});

/** A ZodError, not a crash, whose issue names the given path. */
const issueAt = (at: string) => (err: unknown): boolean => err instanceof ZodError && err.issues.some((i) => i.path.join('.') === at);

describe('formalReview.fallback (T0-R3-FALLBACK-2)', () => {
  test('a fallback with only command and reviewer is accepted and defaulted like formalReview [R1]', () => {
    const c = ProjectConfig.parse({ formalReview: { command: ['primary'], reviewer: 'p', fallback: { command: ['backup', '-p'], reviewer: 'b' } } });
    assert.deepEqual(c.formalReview.fallback?.command, ['backup', '-p']);
    assert.equal(c.formalReview.fallback?.reviewer, 'b');
    assert.equal(c.formalReview.fallback?.timeoutMs, 20 * 60 * 1000);
    assert.equal(c.formalReview.fallback?.maxDiffBytes, 300_000);
  });

  test('a fallback with an empty command is rejected with an issue naming formalReview.fallback.command, not a crash [R1]', () => {
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['primary'], fallback: { command: [], reviewer: 'b' } } }), issueAt('formalReview.fallback.command'));
  });

  test('a config without a fallback parses to fallback undefined [R1]', () => {
    assert.equal(empty.formalReview.fallback, undefined);
    assert.equal(ProjectConfig.parse({ formalReview: { command: ['primary'] } }).formalReview.fallback, undefined);
  });
});

describe('formalReview.fallback validation and this repository config (T0-R3-FALLBACK-2)', () => {
  test('a fallback with an empty argument anywhere (the Windows shell drops it), an empty reviewer, or the primary name is rejected [R1]', () => {
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: [''], reviewer: 'b' } } }), issueAt('formalReview.fallback.command'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b', '--setting-sources', ''], reviewer: 'b' } } }), issueAt('formalReview.fallback.command'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b'], reviewer: '' } } }), (err: unknown) => err instanceof ZodError && err.issues.some((i) => i.path.join('.') === 'formalReview.fallback.reviewer'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'same', fallback: { command: ['b'], reviewer: 'same' } } }), /must differ/);
    // Request keys and pool files fold case and surrounding blanks, so a case or blank variant is the same reviewer.
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'codex', fallback: { command: ['b'], reviewer: 'Codex ' } } }), /must differ/);
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b'], reviewer: '   ' } } }), (err: unknown) => err instanceof ZodError && err.issues.some((i) => i.path.join('.') === 'formalReview.fallback.reviewer'));
    assert.deepEqual(ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b', '--setting-sources='], reviewer: 'b' } } }).formalReview.fallback?.command, ['b', '--setting-sources=']);
  });

  test('aidlc.config.json runs R3 on a read-only Codex gpt-6.3-astra at medium effort [T0-R3-ASTRA63-CONFIG R1]', () => {
    const repoConfig = ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'aidlc.config.json'), 'utf8')));
    const r3 = repoConfig.formalReview;
    assert.deepEqual(r3.command, ['codex', 'exec', '-m', 'gpt-6.3-astra', '-c', 'model_reasoning_effort={effort}', '--sandbox', 'read-only', '--output-schema', '{schema}']);
    assert.equal(r3.reviewer, 'codex');
    assert.equal(r3.timeoutMs, 1_200_000);
    assert.equal(r3.maxDiffBytes, 800_000);
    assert.deepEqual(r3.effort, { default: 'medium' }, 'medium for every candidate: no high rule');
    assert.equal(r3.command[r3.command.indexOf('--sandbox') + 1], 'read-only', 'the reviewer can only read');
    assert.equal(r3.command[r3.command.indexOf('--output-schema') + 1], '{schema}', 'the verdict schema reaches Codex');
    assert.ok(r3.command.every((a) => a.length > 0), 'no empty argument for the Windows shell to drop');
  });

  test('aidlc.config.json runs the read-only Claude Opus 5.6 as the fallback, on the arguments and effort policy R3 ran on before [T0-R3-CODEX-ASTRA R2] [T1-OPUS56-REVIEW-FALLBACKS R1]', () => {
    const repoConfig = ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'aidlc.config.json'), 'utf8')));
    const fallback = repoConfig.formalReview.fallback;
    assert.ok(fallback, 'Opus 5.6 runs while Codex is held on quota');
    assert.deepEqual(fallback.command, ['claude', '-p', '--model', 'claude-opus-5-6', '--effort', '{effort}', '--tools', 'Read,Grep,Glob', '--setting-sources=', '--strict-mcp-config', '--no-session-persistence'], 'the arguments R3 ran on before, unchanged');
    assert.equal(fallback.reviewer, 'claude-opus-5-6');
    assert.equal(fallback.timeoutMs, 1_200_000);
    assert.equal(fallback.maxDiffBytes, 800_000);
    assert.deepEqual(fallback.effort, { default: 'medium', high: { minChangedLines: 500, paths: ['src/core/**', 'src/coordination/**', 'src/state/**'] } });
    assert.equal(fallback.command[fallback.command.indexOf('--tools') + 1], 'Read,Grep,Glob', 'the reviewer can only read');
    assert.ok(fallback.command.includes('--setting-sources='), 'no setting sources: no hooks or plugins in the reviewer session');
    assert.ok(fallback.command.includes('--strict-mcp-config'), 'no MCP servers, the account connectors included');
    assert.ok(fallback.command.every((a) => a.length > 0), 'no empty argument for the Windows shell to drop');
  });

  test('docs/OPERATIONS.md, CLAUDE.md and the pre-review header name Codex gpt-6.3-astra as the R3 reviewer and Opus 5.6 as its fallback; CHANGELOG.md keeps the gpt-6-astra entry [T0-R3-ASTRA63-CONFIG R3] [T1-OPUS56-REVIEW-FALLBACKS R3]', () => {
    const read = (...parts: string[]) => readFileSync(path.join(import.meta.dirname, '..', '..', ...parts), 'utf8').replace(/\r\n/g, '\n');
    const flat = (text: string) => text.replace(/\n \* /g, ' ').replace(/\s+/g, ' ');
    const ops = read('docs', 'OPERATIONS.md');
    const opsSentences = [
      'In this repository R3 is Codex `gpt-6.3-astra` in a read-only sandbox at `medium` for every candidate (cards T0-R3-CODEX-ASTRA and T0-R3-ASTRA63-CONFIG); it receives the effort level `{effort}` expands to as `-c model_reasoning_effort=<level>` and the verdict schema through `--output-schema`.',
      'Its fallback, which runs while Codex is held on quota, is headless Claude Opus 5.6 on the arguments R3 ran on before (card T0-R3-OPUS-PRIMARY), limited to the Read, Grep and Glob tools, with no setting sources (no hooks or plugins) and no MCP servers (`--strict-mcp-config`, which also drops the account connectors); it receives the level as `--effort <level>` and keeps its effort policy, `high` from 500 changed lines or a change under `src/core`, `src/coordination` or `src/state`:',
      '"command": ["codex", "exec", "-m", "gpt-6.3-astra", "-c", "model_reasoning_effort={effort}", "--sandbox", "read-only", "--output-schema", "{schema}"], "reviewer": "codex", "timeoutMs": 1200000,',
      '"command": ["claude", "-p", "--model", "claude-opus-5-6", "--effort", "{effort}", "--tools", "Read,Grep,Glob", "--setting-sources=", "--strict-mcp-config", "--no-session-persistence"], "reviewer": "claude-opus-5-6", "timeoutMs": 1200000,',
      'Codex `gpt-6-sol`, the primary until Codex became unavailable, is refused for a Codex login with a ChatGPT account ("The \'gpt-6-sol\' model is not supported when using Codex with a ChatGPT account"), so R3 ran on `gpt-6-astra` and runs on `gpt-6.3-astra` from card T0-R3-ASTRA63-CONFIG.',
      'To run R3 without Codex again, move the fallback\'s `command`, `reviewer` and `effort` up to `formalReview` and remove `formalReview.fallback`, as card T0-R3-OPUS-PRIMARY did, since a Codex fallback would be dispatched on an Opus quota hold and fail as well.',
      'The base-sync reviewer, `codex-base-sync`, runs the same Codex command on the same login, so it shares the primary\'s quota but not its review pool (`<reviewPool>/codex-base-sync` against `<reviewPool>/codex`), and a hold on one pool does not hold the other.',
    ];
    for (const sentence of opsSentences) assert.ok(ops.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    assert.ok(!ops.includes('In this repository R3 is a headless Claude Opus 5.5 with no fallback'), 'docs/OPERATIONS.md no longer names Opus 5.5 as the R3 reviewer');
    assert.ok(flat(read('CLAUDE.md')).includes('this repo uses Codex gpt-6.3-astra for R3, with Claude Opus 5.6 as the fallback)'), 'CLAUDE.md names the R3 reviewer');
    assert.ok(flat(read('src', 'review', 'pre-review.ts')).includes('as its last line: Codex `gpt-6.3-astra` in a read-only sandbox for R3, with a read-only headless `claude -p` (Opus 5.6) as its fallback, in this repository.'), 'the pre-review header names the R3 reviewer');
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    const changelogSentences = [
      '- Formal review on Codex gpt-6-astra, card T0-R3-CODEX-ASTRA: this repository runs R3 on Codex `gpt-6-astra` in a read-only sandbox at `medium` for every candidate, with the headless Claude Opus 5.5 reviewer, its read-only flags and its effort policy moved to `formalReview.fallback`, which runs while Codex is held on quota.',
      '`gpt-6-sol` is refused for a Codex login with a ChatGPT account.',
      'The base-sync reviewer keeps its command under the name `codex-base-sync`, since the configuration refuses a base-sync reviewer named like the primary.',
    ];
    for (const sentence of changelogSentences) assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });

  test('templates/aidlc.config.json gains only formalReview.effort medium; its command and reviewer are unchanged [T1-OPUS55-R3 acceptance 5]', () => {
    const raw = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', 'templates', 'aidlc.config.json'), 'utf8')) as { formalReview: Record<string, unknown> };
    assert.deepEqual(raw.formalReview, { secondPass: false, command: [], reviewer: 'codex', timeoutMs: 1200000, effort: { default: 'medium' } });
  });
});

describe('formalReview effort (T1-OPUS55-R3 acceptance 2)', () => {
  const effort = { default: 'high', high: { minChangedLines: 500, paths: ['src/core/**'] } };

  test('the primary and the fallback parse an effort object [R1]', () => {
    assert.deepEqual(FormalReviewConfig.parse({ command: ['p'], effort }).effort, effort);
    assert.deepEqual(FormalReviewFallback.parse({ command: ['b'], reviewer: 'b', effort }).effort, effort);
  });

  test('an effort object without default or high paths is defaulted to medium and no paths [R1]', () => {
    assert.deepEqual(FormalReviewConfig.parse({ command: ['p'], effort: { high: { minChangedLines: 10 } } }).effort, { default: 'medium', high: { minChangedLines: 10, paths: [] } });
  });

  test('a reviewer without an effort object parses with none [R1]', () => {
    assert.equal(FormalReviewConfig.parse({ command: ['p'] }).effort, undefined);
    assert.equal(FormalReviewFallback.parse({ command: ['b'], reviewer: 'b' }).effort, undefined);
  });

  test('a level of low or an unknown level is rejected with an issue naming effort.default [R1]', () => {
    assert.throws(() => FormalReviewConfig.parse({ command: ['p'], effort: { default: 'low' } }), issueAt('effort.default'));
    assert.throws(() => FormalReviewFallback.parse({ command: ['b'], reviewer: 'b', effort: { default: 'extreme' } }), issueAt('effort.default'));
  });

  test('a negative or fractional minChangedLines is rejected with an issue naming effort.high.minChangedLines [R1]', () => {
    assert.throws(() => FormalReviewConfig.parse({ command: ['p'], effort: { high: { minChangedLines: -1 } } }), issueAt('effort.high.minChangedLines'));
    assert.throws(() => FormalReviewFallback.parse({ command: ['b'], reviewer: 'b', effort: { high: { minChangedLines: 1.5 } } }), issueAt('effort.high.minChangedLines'));
  });

  test('inside the project config the issue names formalReview.fallback.effort.default [R1]', () => {
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b'], reviewer: 'b', effort: { default: 'low' } } } }), issueAt('formalReview.fallback.effort.default'));
  });

  test('a default of xhigh or max with a high rule is rejected with an issue naming effort.high: the rule would lower the level [R1]', () => {
    const high = { minChangedLines: 500 };
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', effort: { default: 'xhigh', high } } }), issueAt('formalReview.effort.high'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b'], reviewer: 'b', effort: { default: 'max', high } } } }), issueAt('formalReview.fallback.effort.high'));
    assert.deepEqual(FormalReviewConfig.parse({ command: ['p'], effort: { default: 'max' } }).effort, { default: 'max' }, 'max without a high rule parses');
  });
});

describe('review effort documentation (T1-OPUS55-R3 acceptance 6)', () => {
  const read = (...parts: string[]) => readFileSync(path.join(import.meta.dirname, '..', '..', ...parts), 'utf8');

  test('docs/OPERATIONS.md documents the effort object, the placeholder and the flag each reviewer receives [R1] [R4]', () => {
    const ops = read('docs', 'OPERATIONS.md');
    assert.match(ops, /`formalReview\.effort`/);
    assert.match(ops, /`\{effort\}`/);
    assert.ok(ops.includes('"model_reasoning_effort={effort}"'), 'the Codex primary flag');
    assert.ok(ops.includes('"--effort", "{effort}"'), 'the Claude fallback flag');
  });

  test('docs/OPERATIONS.md says the level is counted from the pinned --text diff collected for the review, which an {instructions} reviewer does not receive [T1-OPUS55-R3-2 acceptance 10]', () => {
    const ops = read('docs', 'OPERATIONS.md');
    assert.match(ops, /counted from the pinned `--text` diff collected for the review/);
    assert.match(ops, /argv carries `\{instructions\}` receives a diff command/);
  });

  test('docs/ARCHITECTURE.md names src/core/review-effort.ts [R1]', () => {
    assert.match(read('docs', 'ARCHITECTURE.md'), /review-effort\.ts/);
  });

  test('CHANGELOG.md carries the entry under Unreleased [R1] [R4]', () => {
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    assert.match(unreleased, /T1-OPUS55-R3/);
  });
});

describe('preReview.answerMarker (T0-R2-ANSWER-MARKER)', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const configOf = (file: string) => JSON.parse(readFileSync(path.join(root, file), 'utf8')) as { preReview: Record<string, unknown>; formalReview?: Record<string, unknown> };
  test('acceptance 3: the setting is a string that defaults to empty, and a non-string is refused [R1] [R3]', () => {
    assert.equal(empty.preReview.answerMarker, '');
    assert.equal(ProjectConfig.parse({ preReview: { answerMarker: '=== answer ===' } }).preReview.answerMarker, '=== answer ===');
    assert.throws(() => ProjectConfig.parse({ preReview: { answerMarker: 1 } }), (err: unknown) => err instanceof ZodError && err.issues.some((i) => i.path.join('.') === 'preReview.answerMarker'));
  });
  test('acceptance 3: this repository sets the DeepSeek answer line, the installed template leaves it empty, and the formal review has no such setting [R1] [R3]', () => {
    assert.equal(configOf('aidlc.config.json').preReview['answerMarker'], '=== answer ===');
    assert.equal(ProjectConfig.parse(configOf('aidlc.config.json')).preReview.answerMarker, '=== answer ===');
    assert.equal(configOf('templates/aidlc.config.json').preReview['answerMarker'], '');
    assert.equal(ProjectConfig.parse(configOf('templates/aidlc.config.json')).preReview.answerMarker, '');
    assert.equal('answerMarker' in ProjectConfig.parse({ formalReview: { command: ['r3'], answerMarker: '=== answer ===' } }).formalReview, false, 'the formal review keeps no marker');
  });
});

describe('formalReview.baseSync (T0-BASE-SYNC-REVIEW acceptance 5)', () => {
  const read = (file: string) => JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', file), 'utf8')) as { formalReview: Record<string, unknown> };
  test('a base-sync reviewer with only command and reviewer is accepted, defaulted like formalReview and its effort defaults to medium [R1]', () => {
    const c = ProjectConfig.parse({ formalReview: { command: ['primary'], reviewer: 'p', baseSync: { command: ['cx', '{effort}'], reviewer: 'codex' } } });
    const bs = (c.formalReview as { baseSync?: { command: string[]; reviewer: string; timeoutMs: number; maxDiffBytes: number; effort?: { default: string } } }).baseSync;
    assert.deepEqual(bs?.command, ['cx', '{effort}']);
    assert.equal(bs?.reviewer, 'codex');
    assert.equal(bs?.timeoutMs, 20 * 60 * 1000);
    assert.equal(bs?.maxDiffBytes, 300_000);
    assert.equal(bs?.effort?.default, 'medium');
    assert.equal((ProjectConfig.parse({ formalReview: { command: ['primary'] } }).formalReview as { baseSync?: unknown }).baseSync, undefined);
  });
  test('an empty argument, a blank reviewer and a reviewer named like the primary or the fallback in any spelling are refused at formalReview.baseSync [R1]', () => {
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['primary'], baseSync: { command: [], reviewer: 'codex' } } }), issueAt('formalReview.baseSync.command'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['primary'], baseSync: { command: ['cx', ''], reviewer: 'codex' } } }), issueAt('formalReview.baseSync.command'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['primary'], baseSync: { command: ['cx'], reviewer: '  ' } } }), issueAt('formalReview.baseSync.reviewer'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['primary'], reviewer: 'Opus', baseSync: { command: ['cx'], reviewer: ' opus ' } } }), issueAt('formalReview.baseSync.reviewer'));
    assert.throws(() => ProjectConfig.parse({ formalReview: { command: ['primary'], reviewer: 'p', fallback: { command: ['b'], reviewer: 'Backup' }, baseSync: { command: ['cx'], reviewer: 'BACKUP' } } }), issueAt('formalReview.baseSync.reviewer'));
  });
  test('aidlc.config.json names Codex gpt-6.3-astra at {effort} with effort default medium as the base-sync reviewer codex-base-sync; the template has none [R1] [T0-R3-ASTRA63-CONFIG R1]', () => {
    const repo = ProjectConfig.parse(read('aidlc.config.json')).formalReview as { reviewer: string; fallback?: { reviewer: string }; baseSync?: { command: string[]; reviewer: string; effort?: { default: string; high?: unknown } } };
    assert.deepEqual(repo.baseSync?.command, ['codex', 'exec', '-m', 'gpt-6.3-astra', '-c', 'model_reasoning_effort={effort}', '--sandbox', 'read-only', '--output-schema', '{schema}']);
    assert.equal(repo.baseSync?.reviewer, 'codex-base-sync', 'a name of its own: the configuration refuses a base-sync reviewer named like the primary codex');
    assert.equal(new Set([repo.reviewer, repo.fallback?.reviewer, repo.baseSync?.reviewer]).size, 3, 'the primary, the fallback and the base-sync reviewer are three names');
    assert.equal(repo.baseSync?.effort?.default, 'medium');
    assert.equal(repo.baseSync?.effort?.high, undefined, 'medium for every base-sync candidate');
    assert.equal(read('templates/aidlc.config.json').formalReview['baseSync'], undefined);
  });
});

describe('blank values of the keys that gate behaviour (T1-PARSE-GUARD acceptance 1, 2 and 10)', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  /** A ZodError with an issue at `at` or at one of its elements. */
  const issueUnder = (at: string) => (err: unknown): boolean => err instanceof ZodError && err.issues.some((i) => i.path.join('.') === at || i.path.join('.').startsWith(`${at}.`));
  /** A config that parses, with `value` at the dotted path `at`. */
  const withValue = (at: string, value: unknown): Record<string, unknown> => {
    const config: Record<string, any> = { preReview: { fallback: { command: ['f'], reviewer: 'f' } }, formalReview: { command: ['p'], reviewer: 'p', fallback: { command: ['b'], reviewer: 'b' }, baseSync: { command: ['cx'], reviewer: 'cx' } } };
    const keys = at.split('.');
    let node = config;
    for (const key of keys.slice(0, -1)) node = node[key] ??= {};
    node[keys.at(-1)!] = value;
    return config;
  };
  const SCALARS = ['base', 'reviewPool', 'reviewPolicyVersion', 'reviewer', 'repository', 'cardsDir', 'archiveDir', 'intentDir', 'specsDir', 'plansDir', 'evalsDir', 'preReview.reviewer', 'formalReview.reviewer', 'formalReview.fallback.reviewer', 'formalReview.baseSync.reviewer', 'preReview.fallback.reviewer'];
  const EMPTY_ALLOWED = ['preReview.answerMarker', 'worktreeRoot'];
  const LISTS = ['preReview.command', 'preReview.fallback.command', 'formalReview.command', 'formalReview.fallback.command', 'formalReview.baseSync.command', 'preReview.perspectives', 'github.requiredChecks', 'hooks.frozenPaths', 'hooks.testPathPatterns', 'hooks.productionPatterns', 'tierPaths.tierS', 'tierPaths.tier0', 'tierPaths.frozen'];
  test('the base config of these cases parses, so each refusal below is the blank value [R1]', () => {
    assert.doesNotThrow(() => ProjectConfig.parse(withValue('base', 'main')));
    for (const at of LISTS) assert.doesNotThrow(() => ProjectConfig.parse(withValue(at, ['ok'])), at);
  });
  test('a whitespace-only value is refused with an issue at its path, in every key and every list element that gates behaviour [R1]', () => {
    for (const at of [...SCALARS, ...EMPTY_ALLOWED]) assert.throws(() => ProjectConfig.parse(withValue(at, '   ')), issueUnder(at), `${at}: "   "`);
    for (const at of [...SCALARS, ...EMPTY_ALLOWED]) assert.throws(() => ProjectConfig.parse(withValue(at, '\t\n')), issueUnder(at), `${at}: a tab and a newline`);
    for (const at of LISTS) assert.throws(() => ProjectConfig.parse(withValue(at, ['ok', '   '])), issueUnder(at), `${at}: ["ok", "   "]`);
  });
  test('an empty value is refused everywhere but preReview.answerMarker and worktreeRoot, which accept it as off and as the default [R1]', () => {
    for (const at of SCALARS) assert.throws(() => ProjectConfig.parse(withValue(at, '')), issueUnder(at), `${at}: ""`);
    for (const at of LISTS) assert.throws(() => ProjectConfig.parse(withValue(at, ['ok', ''])), issueUnder(at), `${at}: ["ok", ""]`);
    const parsed = ProjectConfig.parse({ worktreeRoot: '', preReview: { answerMarker: '' } });
    assert.equal(parsed.worktreeRoot, '');
    assert.equal(parsed.preReview.answerMarker, '');
  });
  test('a value with a non-blank character still parses, surrounding blanks included, and both shipped configs parse [R1]', () => {
    assert.equal(ProjectConfig.parse({ preReview: { answerMarker: ' === answer === ' } }).preReview.answerMarker, ' === answer === ');
    assert.deepEqual(ProjectConfig.parse({ preReview: { command: ['r2', '--flag='] } }).preReview.command, ['r2', '--flag=']);
    for (const file of ['aidlc.config.json', path.join('templates', 'aidlc.config.json')]) assert.doesNotThrow(() => ProjectConfig.parse(JSON.parse(readFileSync(path.join(root, file), 'utf8'))), file);
  });
  test('aidlc doctor on a whitespace-only preReview.answerMarker prints config: ERROR naming the path and exits 1, with no stack trace [R2]', () => {
    const dir = tmpDir('aidlc-config-error-');
    try {
      const doctor = (config: string) => {
        writeFileSync(path.join(dir, 'aidlc.config.json'), config, 'utf8');
        const r = spawnSync(process.execPath, [path.join(root, 'bin', 'aidlc.js'), 'doctor'], { cwd: dir, env: { ...process.env, AIDLC_STATE_DIR: path.join(dir, 'state') }, encoding: 'utf8', timeout: 60_000, windowsHide: true });
        return { status: r.status, output: `${r.stdout}${r.stderr}` };
      };
      const blank = doctor(JSON.stringify({ preReview: { answerMarker: '   ' } }));
      assert.equal(blank.status, 1, blank.output);
      assert.match(blank.output, /config: ERROR aidlc\.config\.json: preReview\.answerMarker: must be empty or not blank/);
      assert.doesNotMatch(blank.output, /^\s+at /m, 'no stack trace');
      const unparsable = doctor('{ not json');
      assert.equal(unparsable.status, 1, unparsable.output);
      assert.match(unparsable.output, /config: ERROR/);
      assert.doesNotMatch(unparsable.output, /^\s+at /m, 'no stack trace');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('docs/OPERATIONS.md and the CHANGELOG Unreleased section state the refused blank values and the doctor config error [R1] [R2]', () => {
    const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
    const operations = read('docs', 'OPERATIONS.md');
    const opsSentences = [
      'A key that gates behaviour refuses a value that is only whitespace, and every such key but `worktreeRoot` and `preReview.answerMarker`, where empty is the default or off, refuses an empty value as well (card T1-PARSE-GUARD): `cardsDir`, `archiveDir`, `intentDir`, `specsDir`, `plansDir`, `evalsDir`, `base`, `reviewPool`, `reviewPolicyVersion`, `reviewer`, `repository`, the reviewer names of `preReview` and `formalReview`, each element of the `command` arrays, of `preReview.perspectives`, of `github.requiredChecks`, of the three `hooks` lists and of the three `tierPaths` lists, and the `successPattern`, `failurePattern` and `operationIdPattern` of an `aidlc.ops.json` binding.',
      'A whitespace-only `preReview.answerMarker` used to read the whole stdout as if no marker were set.',
      '`aidlc doctor` on an `aidlc.config.json` that does not parse prints `config: ERROR` with the failing path and exits 1, with no stack trace.',
    ];
    assert.ok(operations.includes(`${opsSentences[0]} ${opsSentences[2]}`), 'docs/OPERATIONS.md states the rule without the answerMarker history');
    assert.ok(read('docs', 'archive', 'operations-setup-history.md').includes(opsSentences[1]!), `docs/archive/operations-setup-history.md holds: ${opsSentences[1]}`);
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    const sentence = 'A blank value of a configuration key that gates behaviour is refused, and `aidlc doctor` reports a configuration that does not parse as `config: ERROR` with exit 1 instead of a stack trace.';
    assert.ok(unreleased.includes(sentence), `CHANGELOG.md Unreleased states: ${sentence}`);
  });
});

describe('ConfigError and the doctor catch (T0-PARSE-GUARD-FOLLOWUPS)', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  /** A temporary main checkout with `write` applied to its aidlc.config.json path. */
  const inCheckout = (write: (file: string) => void, check: (dir: string) => void): void => {
    const dir = tmpDir('aidlc-config-error-');
    try {
      write(path.join(dir, 'aidlc.config.json'));
      check(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const thrownBy = (dir: string): unknown => {
    try {
      loadProjectConfig(dir);
    } catch (err) {
      return err;
    }
    return assert.fail('loadProjectConfig did not throw');
  };
  const notJson = '{ not json';
  const syntaxMessage = ((): string => {
    try {
      JSON.parse(notJson);
    } catch (err) {
      return (err as Error).message;
    }
    return assert.fail('the text parsed');
  })();
  const doctor = (dir: string) => {
    const r = spawnSync(process.execPath, [path.join(root, 'bin', 'aidlc.js'), 'doctor'], { cwd: dir, env: { ...process.env, AIDLC_STATE_DIR: path.join(dir, 'state') }, encoding: 'utf8', timeout: 60_000, windowsHide: true });
    return { status: r.status, output: `${r.stdout}${r.stderr}` };
  };

  test('loadProjectConfig throws a ConfigError for a file that fails the schema or is not JSON, and Node\'s own error for a file it cannot read [R2]', () => {
    inCheckout((file) => writeFileSync(file, JSON.stringify({ preReview: { answerMarker: '   ' } }), 'utf8'), (dir) => {
      const err = thrownBy(dir);
      assert.ok(err instanceof ConfigError, `a ConfigError: ${String(err)}`);
      assert.equal(err.name, 'ConfigError');
      assert.equal(err.message, 'aidlc.config.json: preReview.answerMarker: must be empty or not blank');
    });
    inCheckout((file) => writeFileSync(file, notJson, 'utf8'), (dir) => {
      const err = thrownBy(dir);
      assert.ok(err instanceof ConfigError, `a ConfigError: ${String(err)}`);
      assert.equal(err.name, 'ConfigError');
      assert.equal(err.message, `aidlc.config.json: ${syntaxMessage}`);
    });
    inCheckout((file) => mkdirSync(file), (dir) => {
      const err = thrownBy(dir);
      assert.ok(err instanceof Error && !(err instanceof ConfigError), `not a ConfigError: ${String(err)}`);
      assert.notEqual(err.name, 'ConfigError');
      assert.equal((err as NodeJS.ErrnoException).code, 'EISDIR');
    });
  });

  test('aidlc doctor prints config: ERROR for a ConfigError alone; a file it cannot read ends it with its own message [R3]', () => {
    inCheckout((file) => writeFileSync(file, JSON.stringify({ preReview: { answerMarker: '   ' } }), 'utf8'), (dir) => {
      const r = doctor(dir);
      assert.equal(r.status, 1, r.output);
      assert.ok(r.output.includes('aidlc: config: ERROR aidlc.config.json: preReview.answerMarker: must be empty or not blank\n'), r.output);
      assert.doesNotMatch(r.output, /^\s+at /m, 'no stack trace');
    });
    inCheckout((file) => writeFileSync(file, notJson, 'utf8'), (dir) => {
      const r = doctor(dir);
      assert.equal(r.status, 1, r.output);
      assert.ok(r.output.includes(`aidlc: config: ERROR aidlc.config.json: ${syntaxMessage}\n`), r.output);
      assert.doesNotMatch(r.output, /^\s+at /m, 'no stack trace');
    });
    inCheckout((file) => mkdirSync(file), (dir) => {
      const r = doctor(dir);
      assert.equal(r.status, 1, r.output);
      assert.match(r.output, /EISDIR/);
      assert.doesNotMatch(r.output, /config: ERROR/, 'a read failure is not a configuration error');
    });
  });

  test('docs/OPERATIONS.md and the CHANGELOG Unreleased section state the ConfigError and the doctor catch [R6]', () => {
    const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
    const opsSentence = 'Only a `ConfigError`, which `loadProjectConfig` throws for an `aidlc.config.json` that is not JSON or fails the schema, is reported as `config: ERROR` (card T0-PARSE-GUARD-FOLLOWUPS); a failure to read the file, such as a directory at that path, ends `aidlc doctor` with its own message, as it ends every other command.';
    assert.ok(read('docs', 'OPERATIONS.md').includes(opsSentence), `docs/OPERATIONS.md states: ${opsSentence}`);
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    const entry = '- Parse guard follow-ups, card T0-PARSE-GUARD-FOLLOWUPS (issue #79): a `retry after <n>` in a quota message reads its unit as a whole word, so `retry after 30 milliseconds` waits 30 ms instead of 30 minutes; `loadProjectConfig` throws a `ConfigError` for an `aidlc.config.json` that is not JSON or fails the schema, and `aidlc doctor` reports only that error as `config: ERROR`, while a failure to read the file ends it with its own message; the blank-refusal test covers `formalReview.baseSync.reviewer`, and the `-z` scan finds a single-quoted, double-quoted or template `-z` in code.';
    assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
  });
});

describe('preReview.fallback (T0-R2-FALLBACK, part 2 of issue #92)', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const configOf = (file: string) => JSON.parse(readFileSync(path.join(root, file), 'utf8')) as { preReview: Record<string, unknown> };
  /** This repository's fallback, as R4 of the card states it, on Claude Sonnet 5.6 since T1-OPUS56-REVIEW-FALLBACKS (R2). */
  const SONNET = {
    command: ['claude', '-p', '--model', 'claude-sonnet-5-6', '--effort', '{effort}', '--tools', 'Read,Grep,Glob', '--setting-sources=', '--strict-mcp-config', '--no-session-persistence'],
    reviewer: 'claude-sonnet-5-6',
    timeoutMs: 1_200_000,
    maxDiffBytes: 800_000,
    answerMarker: '',
    effort: { default: 'high', xhigh: { minChangedLines: 500, paths: ['src/core/**', 'src/coordination/**', 'src/state/**'] } },
  };
  test('a fallback with only command and reviewer parses with the primary defaults, and shares the primary rounds and angles [R1]', () => {
    const defaults = ProjectConfig.parse({}).preReview;
    const parsed = ProjectConfig.parse({ preReview: { command: ['p'], reviewer: 'p', rounds: 3, perspectives: ['a', 'b'], fallback: { command: ['f'], reviewer: 'f' } } }).preReview;
    assert.deepEqual(parsed.fallback, { command: ['f'], reviewer: 'f', timeoutMs: defaults.timeoutMs, maxDiffBytes: defaults.maxDiffBytes, answerMarker: defaults.answerMarker });
    assert.equal('rounds' in parsed.fallback!, false, 'the fallback has no rounds of its own');
    assert.equal('perspectives' in parsed.fallback!, false, 'nor angles');
    assert.equal(ProjectConfig.parse({}).preReview.fallback, undefined, 'no fallback by default');
  });
  test('an empty or blank argument, a blank reviewer and a reviewer named like the primary in any spelling are refused at their paths [R1]', () => {
    const withFallback = (fallback: Record<string, unknown>, reviewer = 'deepseek-v4-pro') => () => ProjectConfig.parse({ preReview: { command: ['p'], reviewer, fallback } });
    assert.throws(withFallback({ command: [], reviewer: 'f' }), issueAt('preReview.fallback.command'));
    assert.throws(withFallback({ command: ['claude', ''], reviewer: 'f' }), issueAt('preReview.fallback.command'));
    assert.throws(withFallback({ command: ['claude', '  '], reviewer: 'f' }), issueAt('preReview.fallback.command'));
    assert.throws(withFallback({ command: ['claude'], reviewer: '  ' }), issueAt('preReview.fallback.reviewer'));
    assert.throws(withFallback({ command: ['claude'], reviewer: ' DeepSeek-V4-Pro ' }), issueAt('preReview.fallback.reviewer'));
    assert.throws(withFallback({ command: ['claude'], reviewer: 'SONNET' }, 'sonnet'), issueAt('preReview.fallback.reviewer'));
    assert.throws(withFallback({ command: ['claude'], reviewer: 'f', effort: { default: 'max', xhigh: { minChangedLines: 1 } } }), issueAt('preReview.fallback.effort.xhigh'));
    assert.doesNotThrow(withFallback({ command: ['claude', '--effort', '{effort}'], reviewer: 'claude-sonnet-5-5', effort: SONNET.effort }));
  });
  test('this repository runs no R2 panel: its primary command is empty and the rest of the block stays, one round per R3 cycle with coverage off, with Claude Sonnet 5.6 as the fallback; the template has no fallback [R4] [T1-EFF-REVIEW-CONFIG R1 R2] [T0-R2-OFF R1] [T1-OPUS56-REVIEW-FALLBACKS R2]', () => {
    const raw = configOf('aidlc.config.json').preReview;
    assert.deepEqual(raw['command'], []);
    assert.equal(raw['reviewer'], 'deepseek-v4-pro');
    assert.equal(raw['answerMarker'], '=== answer ===');
    assert.deepEqual(raw['fallback'], SONNET);
    assert.equal(raw['rounds'], 1, 'one R2 round per R3 cycle');
    assert.equal('coverage' in raw, false, 'no coverage key, so the schema default off applies');
    const doc = (file: string) => readFileSync(path.join(import.meta.dirname, '..', '..', file), 'utf8').replace(/\s+/g, ' ');
    assert.ok(doc('CLAUDE.md').includes('only when `preReview.command` is set'), 'CLAUDE.md states when R2 is required');
    assert.ok(doc('docs/OPERATIONS.md').includes('setting `"command": ["deepseek", "--model", "deepseek-v4-pro"]` restores R2'), 'docs/OPERATIONS.md states the value that restores R2');
    const parsed = ProjectConfig.parse(configOf('aidlc.config.json')).preReview;
    assert.deepEqual(parsed.command, [], 'the parsed primary command is empty, so a candidate goes from the DoD to R3');
    assert.equal(parsed.reviewer, 'deepseek-v4-pro', 'the parsed primary reviewer');
    assert.equal(parsed.answerMarker, '=== answer ===', 'the parsed primary marker');
    assert.deepEqual(parsed.fallback, SONNET, 'the parsed fallback is the configured one, nothing added');
    assert.equal(parsed.rounds, 1);
    assert.deepEqual(parsed.perspectives, ['ac-coverage', 'spec-deviations', 'edge-cases']);
    assert.equal(parsed.onExhausted, 'ship');
    assert.equal(parsed.coverage, 'off');
    assert.equal('fallback' in configOf('templates/aidlc.config.json').preReview, false);
    const template = ProjectConfig.parse(configOf('templates/aidlc.config.json')).preReview;
    assert.deepEqual(template.command, [], 'the installed R2 command is empty, so a fallback has nothing to fall back from');
    assert.equal(template.fallback, undefined);
  });
  test('docs/OPERATIONS.md and the CHANGELOG Unreleased section state the fallback, and the temporary swap of a8293d7 is gone from both [R4] [R5]', () => {
    const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
    const operations = read('docs', 'OPERATIONS.md');
    const opsSentences = [
      "Pre-review fallback (card T0-R2-FALLBACK-3, the third attempt after T0-R2-FALLBACK and T0-R2-FALLBACK-2; part 2 of issue #92). `preReview.fallback` (optional: `command`, non-empty with no empty or blank argument, and a `reviewer` that is not blank and differs from `preReview.reviewer` after trimming and case folding, required; `timeoutMs`, `shell`, `maxDiffBytes` and `answerMarker` defaulted as for the primary; `effort` a review effort policy) names a second pre-reviewer that shares the primary's `rounds`, `perspectives`, `coverage`, `onExhausted` and single no-verdict retry.",
      'The pre-reviewer is resolved per dispatch as the R3 fallback is: the primary unless its latest round of the card, on any candidate, holds an unexpired quota or billing hold, then the fallback unless it holds one too; with both held, `card next` is `wait` on `pre-review-quota` until the earlier hold clears and names both reviewers.',
      "The fallback runs a whole round only while the primary holds, and a block or a no-verdict never switches the reviewer of the next round; `review pre` runs the resolved reviewer, expands `{effort}` in the fallback's argv from its policy over the collected diff (the primary has no effort policy, and its argv is dispatched as before), records the round, its `PRE_REVIEW_DECIDED` event and its evidence note under that reviewer's name with the level (the `effort` of the round and of the event, `(effort <level>)` in the note), and re-checks the reviewer on the record locked at reservation, at the clock of the lock (a hold recorded meanwhile, or one that expired while the diff was collected, refuses: run the command again).",
      "With a fallback configured, the reservation records the timeout the round is dispatched with (`timeoutMs` on the round, the fallback's or the primary's), and a round in flight expires on that recorded timeout plus the reconciliation grace, its WAIT text giving those minutes, whatever the configuration says later: renaming or removing the fallback, or changing a timeout, while the round runs never shortens or lengthens it; a round with no recorded timeout expires on the primary's timeout plus the grace, as before.",
      "A second no-verdict in the cycle stops the card naming the reviewer of the last round.",
      "The fallback is dispatched with settings built from its own fields and the fallback schema's defaults only (`preReviewFallbackSettings`, `src/config.ts`): a `timeoutMs`, `shell`, `maxDiffBytes`, `answerMarker` or `effort` the fallback omits is the fallback default, never the primary's value, so a fallback without `shell` runs with the platform default under a primary that sets `shell`, and one without `answerMarker` reads its verdict without the primary's marker; only `rounds`, `perspectives`, `coverage` and `onExhausted` are the primary's.",
      'Without `preReview.fallback` every gate decision, directive, round and hold is as before.',
      'A review effort policy also takes an optional `xhigh` rule of the same shape as `high`, checked before it: a candidate whose added plus deleted lines reach its `minChangedLines` or that changes a path matching its `paths` runs at `xhigh`, an `xhigh` rule with a `max` default is refused, and a collected diff with no `diff --git ` section selects `xhigh` under such a rule.',
      'This repository runs DeepSeek as the R2 primary, one round per R3 cycle (`rounds: 1`) with coverage off (card T1-EFF-REVIEW-CONFIG), with Claude Sonnet 5.6 as the fallback (`claude -p --model claude-sonnet-5-6 --effort {effort}` with the read-only tools of the R3 fallback, reviewer `claude-sonnet-5-6`, `answerMarker` empty since `claude -p` prints no marker line), at `high`, or `xhigh` from 500 changed lines or a change under `src/core/**`, `src/coordination/**` or `src/state/**`; the installed template configures no fallback, since its R2 command is empty.',
    ];
    for (const sentence of opsSentences) assert.ok(operations.includes(sentence), `docs/OPERATIONS.md states: ${sentence}`);
    assert.ok(!operations.includes('Until the DeepSeek account has balance again (issue #92)'), 'the temporary sentence of a8293d7 is removed');
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    const entry = "- Pre-review fallback, card T0-R2-FALLBACK-3, the third attempt after T0-R2-FALLBACK and T0-R2-FALLBACK-2 (part 2 of issue #92): `preReview.fallback` names a second R2 reviewer that runs while the primary holds a quota or billing hold, resolved per dispatch as the R3 fallback is, dispatched with its own settings and defaults and never the primary's, and sharing the primary's rounds, angles and no-verdict retry; a round in flight keeps the timeout it was dispatched with, and every round, event and evidence note names the reviewer that ran and its effort level; a review effort policy takes an `xhigh` rule; this repository runs DeepSeek as the R2 primary again with Claude Sonnet 5 as the fallback at `high`, or `xhigh` from 500 changed lines or a change under `src/core/**`, `src/coordination/**` or `src/state/**`, replacing the temporary swap of a8293d7.";
    assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
    assert.ok(!unreleased.includes('- R2 reviewer swap, temporary (issue #92)'), 'the temporary CHANGELOG line of a8293d7 is removed');
  });
  test('T1-EFF-REVIEW-CONFIG acceptance 4: OPERATIONS says this repository runs coverage off and names claude-sonnet-5-6 for the investigator, and the CHANGELOG Unreleased section names the card [R4] [R5]', () => {
    const read = (...parts: string[]) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
    const operations = read('docs', 'OPERATIONS.md');
    assert.ok(operations.includes('`preReview.coverage` is `off` (the default, and what `aidlc init` installs) or `shadow`; this repository runs `off`'), 'the coverage paragraph says this repository runs off');
    assert.ok(operations.includes('with `claude-sonnet-5-6` for the investigator'), 'the family line names the Sonnet 5.6 investigator default');
    assert.ok(!/claude-sonnet-5(?!-[56]\b)/.test(operations), 'no claude-sonnet-5 without the .5 or .6 is left in OPERATIONS');
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    assert.match(unreleased, /^- .*T1-EFF-REVIEW-CONFIG.*$/m, 'CHANGELOG.md Unreleased has a T1-EFF-REVIEW-CONFIG entry');
  });
});

describe('the fallback dispatch settings are its own (T0-R2-FALLBACK-2, part 2 of issue #92)', () => {
  /** A primary that sets every field it shares with the fallback schema to a value that is not that schema's default. */
  const PRIMARY = { command: ['p'], reviewer: 'p', rounds: 3, perspectives: ['a'], coverage: 'shadow', onExhausted: 'ship', timeoutMs: 999_000, maxDiffBytes: 111_111, answerMarker: '=== answer ===' };
  const settingsOf = (primary: Record<string, unknown>, fallback: Record<string, unknown>) => preReviewFallbackSettings(ProjectConfig.parse({ preReview: { ...PRIMARY, ...primary, fallback: { command: ['f'], reviewer: 'f', ...fallback } } }).preReview)! as unknown as Record<string, unknown>;
  const DEFAULTS = PreReviewFallback.parse({ command: ['f'], reviewer: 'f' }) as unknown as Record<string, unknown>;
  const CASES: Array<{ field: string; primary: Record<string, unknown>; own: unknown }> = [
    { field: 'timeoutMs', primary: {}, own: 42_000 },
    { field: 'maxDiffBytes', primary: {}, own: 222 },
    { field: 'answerMarker', primary: {}, own: '>>> answer' },
    { field: 'shell', primary: { shell: true }, own: false },
    { field: 'shell', primary: { shell: false }, own: true },
    { field: 'effort', primary: {}, own: { default: 'high' } },
  ];
  test('a field the fallback omits takes the fallback schema default and one it sets takes its own value, never the primary value, field by field [R4]', () => {
    for (const c of CASES) {
      const label = `${c.field} (primary ${JSON.stringify({ ...PRIMARY, ...c.primary }[c.field as keyof typeof PRIMARY] ?? null)})`;
      const omitted = settingsOf(c.primary, {});
      assert.deepEqual(omitted[c.field], DEFAULTS[c.field], `${label}, omitted: the fallback schema default`);
      assert.equal(c.field in omitted, c.field in DEFAULTS, `${label}, omitted: present exactly when the schema defaults it`);
      assert.deepEqual(settingsOf(c.primary, { [c.field]: c.own })[c.field], c.own, `${label}, set: the fallback value`);
    }
    // Every case differs from the primary, so the default is never the primary value by coincidence.
    for (const c of CASES.filter((x) => x.field !== 'effort')) assert.notDeepEqual(DEFAULTS[c.field], { ...PRIMARY, ...c.primary }[c.field as keyof typeof PRIMARY], c.field);
  });
  test('the command and reviewer are the fallback, the four shared fields are the primary, and nothing else is set [R4]', () => {
    assert.deepEqual(settingsOf({}, {}), { command: ['f'], reviewer: 'f', timeoutMs: 600_000, maxDiffBytes: 300_000, answerMarker: '', rounds: 3, perspectives: ['a'], coverage: 'shadow', onExhausted: 'ship' });
    assert.equal(preReviewFallbackSettings(ProjectConfig.parse({ preReview: PRIMARY }).preReview), undefined, 'no fallback configured, no settings');
  });
  test('an unparsed fallback (a caller that skips the parse) still takes the fallback schema defaults, never the primary values [R4]', () => {
    const parsed = ProjectConfig.parse({ preReview: PRIMARY }).preReview;
    const raw = preReviewFallbackSettings({ ...parsed, fallback: { command: ['f'], reviewer: 'f' } } as unknown as typeof parsed)!;
    assert.equal(raw.timeoutMs, 600_000);
    assert.equal(raw.maxDiffBytes, 300_000);
    assert.equal(raw.answerMarker, '');
    assert.equal('shell' in raw, false);
  });
  test('the keys of PreReviewConfig are the fallback schema keys but effort, the four shared keys and fallback: a new field must be placed on one side [R4]', () => {
    const own = Object.keys(PreReviewFallback.shape).sort();
    assert.deepEqual(own, ['answerMarker', 'command', 'effort', 'maxDiffBytes', 'reviewer', 'shell', 'timeoutMs']);
    const shared = ['coverage', 'onExhausted', 'perspectives', 'rounds'];
    assert.deepEqual(Object.keys(PreReviewConfig.shape).sort(), [...own.filter((k) => k !== 'effort'), ...shared, 'fallback'].sort());
  });
});

describe('the shipped configs hold only keys the schema keeps (T0-AUDIT-DOC-TRUTH)', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
  const keyPaths = (value: unknown, prefix: string[] = []): string[][] =>
    isObject(value) ? Object.keys(value).flatMap((k) => [[...prefix, k], ...keyPaths(value[k], [...prefix, k])]) : [];
  const present = (parsed: unknown, keys: string[]): boolean => {
    let at: unknown = parsed;
    for (const k of keys) {
      if (!isObject(at) || !Object.hasOwn(at, k)) return false;
      at = at[k];
    }
    return true;
  };
  const dropped = (raw: unknown): string[] => {
    const parsed = ProjectConfig.parse(raw);
    return keyPaths(raw).filter((p) => !present(parsed, p)).map((p) => p.join('.'));
  };
  const rawOf = (file: string) => JSON.parse(readFileSync(path.join(root, file), 'utf8')) as Record<string, unknown>;

  test('every key path of both shipped configs is present in the parsed config, and a key the schema drops is reported [T0-AUDIT-DOC-TRUTH R2]', () => {
    for (const file of ['aidlc.config.json', 'templates/aidlc.config.json']) {
      const raw = rawOf(file);
      assert.ok(keyPaths(raw).length > 0, `${file}: found key paths`);
      assert.deepEqual(dropped(raw), [], file);
    }
    const template = rawOf('templates/aidlc.config.json');
    const a = { ...template, preReview: { ...(template.preReview as object), rouns: 2 }, cardPolicy: {} };
    assert.deepEqual(dropped(a).sort(), ['cardPolicy', 'preReview.rouns']);
    const b = Object.defineProperty({ ...template }, 'toString', { value: 1, enumerable: true, configurable: true, writable: true });
    assert.deepEqual(dropped(b), ['toString']);
  });
});

test('T0-CLAUDE-EFFORT-OPT-IN: claudeCode.forwardEffort is a boolean that defaults to false', (t) => {
  assert.deepEqual(ProjectConfig.parse({}).claudeCode, { forwardEffort: false });
  assert.deepEqual(ProjectConfig.parse({ claudeCode: {} }).claudeCode, { forwardEffort: false });
  assert.deepEqual(ProjectConfig.parse({ claudeCode: { forwardEffort: true } }).claudeCode, { forwardEffort: true });
  assert.deepEqual(ProjectConfig.parse({ claudeCode: { forwardEffort: false } }).claudeCode, { forwardEffort: false });
  for (const bad of ['true', 1, null, 'yes']) {
    const r = ProjectConfig.safeParse({ claudeCode: { forwardEffort: bad } });
    assert.equal(r.success, false, String(bad));
    assert.deepEqual(r.error?.issues.map((i) => i.path), [['claudeCode', 'forwardEffort']], String(bad));
  }
  for (const bad of [null, true, 'x', []]) {
    const r = ProjectConfig.safeParse({ claudeCode: bad });
    assert.equal(r.success, false, JSON.stringify(bad));
    assert.deepEqual(r.error?.issues.map((i) => i.path), [['claudeCode']], JSON.stringify(bad));
  }
  assert.deepEqual(ProjectConfig.parse({ claudeCode: { ForwardEffort: true } }).claudeCode, { forwardEffort: false });
  assert.deepEqual(ProjectConfig.parse({ claudeCode: { forwardEffort: true, ForwardEffort: false } }).claudeCode, { forwardEffort: true });
  for (const file of ['aidlc.config.json', 'templates/aidlc.config.json']) {
    const raw = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', file), 'utf8')) as Record<string, unknown>;
    assert.equal('claudeCode' in raw, false, file);
    assert.deepEqual(ProjectConfig.parse(raw).claudeCode, { forwardEffort: false }, file);
  }
  const dir = tmpDir();
  t.after(() => cleanup(dir));
  for (const [body, expected] of [[{ claudeCode: null }, 'claudeCode:'], [{ claudeCode: { forwardEffort: 'yes' } }, 'claudeCode.forwardEffort:']] as const) {
    writeFileSync(path.join(dir, 'aidlc.config.json'), JSON.stringify(body));
    assert.throws(() => loadProjectConfig(dir), (err: unknown) => err instanceof ConfigError && err.message.includes(expected), expected);
  }
});

test('T0-LOOP-DOD-TIMEOUT-KEY acceptance 8: this repository sets loopDod.timeoutMs to 2700000 and the template sets no loopDod [R7]', () => {
  const parsed = (file: string) => ProjectConfig.parse(JSON.parse(readFileSync(path.join(import.meta.dirname, '..', '..', file), 'utf8')));
  assert.equal(parsed('aidlc.config.json').loopDod?.timeoutMs, 2700000);
  assert.equal('loopDod' in parsed('templates/aidlc.config.json'), false);
});

describe('codePaths (T0-CARD-SIZE-PATHS)', () => {
  test('defaults to src/ alone, keeps a given list and refuses a blank entry or a value that is no list [R1]', () => {
    assert.deepEqual(ProjectConfig.parse({}).codePaths, ['src/']);
    assert.deepEqual(ProjectConfig.parse({ codePaths: ['android/', 'shared/'] }).codePaths, ['android/', 'shared/']);
    assert.deepEqual(ProjectConfig.parse({ codePaths: [] }).codePaths, []);
    assert.throws(() => ProjectConfig.parse({ codePaths: ['android/', '  '] }), issueAt('codePaths.1'));
    assert.throws(() => ProjectConfig.parse({ codePaths: 'android/' }), issueAt('codePaths'));
  });
});
