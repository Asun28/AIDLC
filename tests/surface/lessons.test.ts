import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { closeSync, existsSync, openSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { appendLesson, formatLesson, hasLesson, lessonFromText, lessonProblem, parseLessonLine, readLessons, reviewLessons, LESSON_LINE, REVIEW_LESSONS_MAX_BYTES } from '../../src/artifacts/lessons.ts';
import { tmpDir } from '../infra/helpers.ts';
import { changelogSince010 } from '../infra/changelog.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

const ENTRY = { date: '2026-09-14', ref: 'T1-LOOP-LESSONS', kind: 'NEVER' as const, rule: 'skip the lesson step at CLOSE', source: 'PR #11' };
const LINE = '- 2026-09-14 T1-LOOP-LESSONS: NEVER skip the lesson step at CLOSE (source: PR #11)';

describe('lessons artifact (T1-LOOP-LESSONS R6)', () => {
  const dirs: string[] = [];
  const dir = () => {
    const d = tmpDir('aidlc-lessons-');
    dirs.push(d);
    return d;
  };
  after(() => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
  });

  test('the frozen line format round-trips and rejects everything else', () => {
    assert.equal(formatLesson(ENTRY), LINE);
    assert.deepEqual(parseLessonLine(LINE), ENTRY);
    assert.ok(LESSON_LINE.test(LINE));
    for (const bad of ['- 2026-09-14 T1: MAYBE do it (source: x)', '2026-09-14 T1: NEVER do it (source: x)', '- 2026-9-14 T1: NEVER do it (source: x)', '- 2026-09-14 T1: NEVER do it', '- 2026-09-14 T1 NEVER do it (source: x)']) {
      assert.equal(parseLessonLine(bad), undefined, bad);
    }
    assert.equal(lessonProblem(ENTRY), undefined);
    assert.match(lessonProblem({ ...ENTRY, kind: 'MAYBE' as never }) ?? '', /kind/);
    assert.match(lessonProblem({ ...ENTRY, source: 'PR (#11)' }) ?? '', /parentheses/);
    assert.match(lessonProblem({ ...ENTRY, ref: 'two words' }) ?? '', /one token/);
    assert.match(lessonProblem({ ...ENTRY, date: '2026-13-40' }) ?? '', /YYYY-MM-DD/);
  });

  test('the --lesson text parses into an entry for the card and the date; malformed text throws', () => {
    assert.deepEqual(lessonFromText('NEVER skip the lesson step at CLOSE (source: PR #11)', 'T1-LOOP-LESSONS', '2026-09-14'), ENTRY);
    assert.throws(() => lessonFromText('skip the lesson step (source: PR #11)', 'T1', '2026-09-14'), /NEVER\|ALWAYS\|NOTE/);
    assert.throws(() => lessonFromText('NOTE something', 'T1', '2026-09-14'));
  });

  test('append creates the file from the embedded header when missing and never rewrites past lines', () => {
    const file = path.join(dir(), 'docs', 'LESSONS.md');
    assert.equal(appendLesson(file, ENTRY), LINE);
    const created = readFileSync(file, 'utf8');
    assert.ok(created.startsWith('# Lessons\n'));
    assert.ok(created.includes('## Lessons\n' + LINE + '\n'), created);
    const second = { ...ENTRY, kind: 'NOTE' as const, rule: 'read the file at PREPARE', source: 'spec R5' };
    appendLesson(file, second);
    const after2 = readFileSync(file, 'utf8');
    assert.ok(after2.startsWith(created), 'the earlier content is untouched');
    assert.ok(after2.endsWith(formatLesson(second) + '\n'));
    assert.deepEqual(readLessons(file), { file, count: 2, recent: [LINE, formatLesson(second)] });
    assert.throws(() => appendLesson(file, { ...ENTRY, source: '' }), /source/);
    assert.equal(readLessons(file).count, 2, 'a rejected entry writes nothing');
  });

  test('the Format line of a created file, docs/LESSONS.md and templates/docs/LESSONS.md asks for one rule sentence and at most two evidence sentences (T0-STE-LESSON-LINE)', () => {
    const ask = ' For a new entry, aim for one rule sentence of at most 25 words that keeps its necessary condition, then at most two evidence sentences of at most 25 words each, all on the one line.';
    const formatLine = (text: string) => text.split('\n').find((l) => l.startsWith('Format: '));
    const file = path.join(dir(), 'docs', 'LESSONS.md');
    appendLesson(file, ENTRY);
    assert.ok(formatLine(readFileSync(file, 'utf8'))?.endsWith('incident ref>)`' + ask), 'created file');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    for (const rel of ['docs/LESSONS.md', 'templates/docs/LESSONS.md']) {
      const line10 = readFileSync(path.join(root, rel), 'utf8').split('\n')[9] ?? '';
      assert.ok(line10.startsWith('Format: ') && line10.endsWith('incident ref>)`' + ask), `${rel} line 10: ${line10}`);
    }
  });

  test('existing bytes are never rewritten: the template placeholder stays above the first lesson and is not counted', () => {
    const file = path.join(dir(), 'LESSONS.md');
    const original = '# Lessons\n\nintro\n\n## Lessons\n- (none yet)\n';
    writeFileSync(file, original, 'utf8');
    appendLesson(file, ENTRY);
    assert.equal(readFileSync(file, 'utf8'), original + LINE + '\n', 'the original bytes are a prefix of the result');
    assert.deepEqual(readLessons(file), { file, count: 1, recent: [LINE] }, 'the placeholder is not a lesson');
    const noTrailingNewline = path.join(dir(), 'LESSONS.md');
    writeFileSync(noTrailingNewline, '## Lessons\n' + LINE, 'utf8');
    appendLesson(noTrailingNewline, { ...ENTRY, rule: 'second' });
    assert.equal(readFileSync(noTrailingNewline, 'utf8'), '## Lessons\n' + LINE + '\n' + formatLesson({ ...ENTRY, rule: 'second' }) + '\n');
  });

  test('a rule is appended literally: dollar sequences and percent signs survive, and the header is written exactly once', () => {
    const file = path.join(dir(), 'docs', 'LESSONS.md');
    const odd = { ...ENTRY, rule: 'quote $& and $1 and 100% literally' };
    appendLesson(file, odd);
    appendLesson(file, { ...ENTRY, rule: 'second' });
    const text = readFileSync(file, 'utf8');
    assert.equal(text.split('\n').filter((l) => l === '# Lessons').length, 1, 'one header');
    assert.ok(text.includes('quote $& and $1 and 100% literally'), text);
    assert.equal(readLessons(file).count, 2);
    assert.equal(hasLesson(file, formatLesson(odd)), true);
    assert.equal(hasLesson(file, formatLesson({ ...ENTRY, rule: 'third' })), false);
    assert.equal(hasLesson(path.join(dir(), 'none.md'), LINE), false);
  });

  test('validation is shared by parsing, reading and writing: impossible dates, blank fields and line terminators are never lessons', () => {
    assert.match(lessonProblem({ ...ENTRY, date: '2026-02-30' }) ?? '', /calendar/);
    assert.equal(parseLessonLine('- 2026-02-30 T1: NEVER do it (source: x)'), undefined, 'an impossible date is not a lesson');
    assert.equal(parseLessonLine('- 2026-09-14 T1: NEVER    (source: x)'), undefined, 'a blank rule is not a lesson');
    assert.equal(parseLessonLine('- 2026-09-14 T1: NEVER do it (source:  )'), undefined, 'a blank source is not a lesson');
    assert.match(lessonProblem({ ...ENTRY, rule: 'two\nlines' }) ?? '', /one non-empty line/);
    assert.match(lessonProblem({ ...ENTRY, source: 'a\u2028b' }) ?? '', /one non-empty line/);
    assert.throws(() => lessonFromText('NEVER    (source: x)', 'T1', '2026-09-14'));
    assert.throws(() => appendLesson(path.join(dir(), 'x.md'), { ...ENTRY, date: '2026-02-30' }), /calendar/);
    const file = path.join(dir(), 'LESSONS.md');
    writeFileSync(file, '## Lessons\n- 2026-02-30 T1: NEVER impossible (source: x)\n- 2026-09-14 T1: NEVER    (source: x)\n' + LINE + '\n', 'utf8');
    assert.deepEqual(readLessons(file), { file, count: 1, recent: [LINE] }, 'malformed lines are neither counted nor recent');
  });

  test('a concurrent creator that has not written yet loses nothing: every write is an append', () => {
    const file = path.join(dir(), 'LESSONS.md');
    closeSync(openSync(file, 'wx')); // another closer created the file and has not written its header yet
    appendLesson(file, ENTRY);
    appendLesson(file, { ...ENTRY, rule: 'second' });
    const text = readFileSync(file, 'utf8');
    assert.ok(text.startsWith(LINE + '\n'), text);
    assert.equal(readLessons(file).count, 2, 'both lines survive');
  });

  test('reading a missing file is an empty context; recent is capped', () => {
    const file = path.join(dir(), 'missing.md');
    assert.deepEqual(readLessons(file), { file, count: 0, recent: [] });
    assert.equal(existsSync(file), false, 'reading never creates the file');
    const many = path.join(dir(), 'many.md');
    mkdirSync(path.dirname(many), { recursive: true });
    writeFileSync(many, '## Lessons\n' + [1, 2, 3, 4, 5, 6, 7].map((n) => formatLesson({ ...ENTRY, rule: `rule ${n}` })).join('\n') + '\n', 'utf8');
    const ctx = readLessons(many, 3);
    assert.equal(ctx.count, 7);
    assert.deepEqual(ctx.recent.map((l) => parseLessonLine(l)?.rule), ['rule 5', 'rule 6', 'rule 7']);
  });

  test('T1-REVIEW-INVARIANTS: reviewLessons carries the NEVER and ALWAYS rules newest first, no NOTE line, stops at the byte cap and counts what it left out', () => {
    const file = path.join(dir(), 'docs', 'LESSONS.md');
    const never = { ...ENTRY, rule: 'skip the lesson step at CLOSE' };
    const always = { ...ENTRY, date: '2026-09-15', ref: 'T0-SHIP-BASE-SYNC-2', kind: 'ALWAYS' as const, rule: 'encode every failure detail once at the failure helper', source: 'PR #18' };
    const note = { ...ENTRY, date: '2026-09-16', ref: 'T1-LOOP-RESUME', kind: 'NOTE' as const, rule: 'amend the card on main before the next round', source: 'PR #13' };
    for (const entry of [never, always, note]) appendLesson(file, entry);
    assert.deepEqual(reviewLessons(file), { lines: [formatLesson(always), formatLesson(never)], omitted: 0 }, 'newest first, and a NOTE line is not an invariant');
    const newest = formatLesson(always);
    assert.deepEqual(reviewLessons(file, Buffer.byteLength(newest, 'utf8') + 1), { lines: [newest], omitted: 1 }, 'the cap keeps the newest rules and counts the rest as omitted');
    assert.deepEqual(reviewLessons(file, 1), { lines: [], omitted: 2 }, 'a cap below the newest line leaves every rule out');
    assert.deepEqual(reviewLessons(path.join(dir(), 'missing.md')), { lines: [], omitted: 0 }, 'an absent file carries no invariants');
    assert.ok(REVIEW_LESSONS_MAX_BYTES >= 1000, 'the default cap holds several rules');
  });
});

const CARD = ['---', 'id: T0-LESSON', 'title: a card that closes with a lesson', 'status: todo', 'branch: T0-LESSON', 'worktree: wt/T0-LESSON', 'allow_paths:', '  - src/x.ts', 'dod_command: node -e 0', 'dod_exit: 0', 'acceptance:', '  - 1. x. [dod arm 1]', 'plan_ref: plans/x.md#1', 'budget: 10', 'tdd: false', '---', '', '# T0-LESSON', ''].join('\n');

describe('aidlc card close --lesson / --skip-lesson / --all through the CLI (T1-LOOP-LESSONS R6)', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const bin = path.join(root, 'bin', 'aidlc.js');
  const repos: string[] = [];
  // R2 of T0-TEST-INPROC-608-REST: the first call of each command in this file runs bin/aidlc.js as a child; the others run in-process.
  const childRun = new Set<string>();
  // The variable `aidlc run` gives its provider is set for every run of this block, so a plain `npm test` proves the fixture removes it.
  let earlierNoShip: string | undefined;
  before(() => {
    earlierNoShip = process.env['AIDLC_RUN_NO_SHIP'];
    process.env['AIDLC_RUN_NO_SHIP'] = '1';
  });
  after(() => {
    if (earlierNoShip === undefined) delete process.env['AIDLC_RUN_NO_SHIP'];
    else process.env['AIDLC_RUN_NO_SHIP'] = earlierNoShip;
    for (const d of repos) rmSync(d, { recursive: true, force: true });
  });

  /** A temp repository on the dry-run ship path with one card driven to CLOSE through the CLI. */
  async function repoAtClose() {
    const tmp = tmpDir('aidlc-lessons-cli-');
    repos.push(tmp);
    mkdirSync(path.join(tmp, 'specs', 'tasks'), { recursive: true });
    writeFileSync(path.join(tmp, 'aidlc.config.json'), JSON.stringify({ shipPath: 'dry-run', cardsDir: 'specs/tasks', worktreeRoot: path.join(tmp, 'wt') }));
    writeFileSync(path.join(tmp, 'specs', 'tasks', 'T0-LESSON.md'), CARD);
    // Every letter case goes: Windows looks variables up case-insensitively and this copy does not.
    const inherited = Object.entries(process.env).filter(([name]) => name.toUpperCase() !== 'AIDLC_RUN_NO_SHIP');
    const env = { ...Object.fromEntries(inherited), AIDLC_STATE_DIR: path.join(tmp, 'state') };
    const cli = async (...args: string[]) => {
      const command = args.slice(0, 2).filter((a) => !a.startsWith('--')).join(' ');
      const child = !childRun.has(command);
      childRun.add(command);
      const r = child ? spawnSync(process.execPath, [bin, ...args, '--json'], { cwd: tmp, env, encoding: 'utf8', timeout: 60_000 }) : await runCliInProcess([...args, '--json'], { cwd: tmp, env });
      assert.equal(r.status, 0, `${args.join(' ')}: ${r.stderr}\n${r.stdout}`);
      return JSON.parse(r.stdout) as Record<string, any>;
    };
    const created = await cli('goal', 'new', 'implement T0-LESSON', '--card', 'T0-LESSON');
    const goal = typeof created['goal'] === 'string' ? (created['goal'] as string) : (created['goal']?.id as string);
    for (let i = 0; i < 4; i += 1) {
      const d = (await cli('next', '--goal', goal))['directive'] ?? (await cli('next', '--goal', goal));
      const kind = String(d['kind']);
      if (kind === 'run-card') break;
      if (kind === 'plan') await cli('report', '--goal', goal, '--result', 'plan-produced', '--plan-ref', 'plans/x.md');
      else if (kind.startsWith('cards') || kind.startsWith('project')) await cli('report', '--goal', goal, '--result', 'cards-projected', '--cards', 'T0-LESSON');
      else assert.fail(`unexpected goal directive ${kind}: ${String(d['narration'])}`);
    }
    assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind'], 'prepare');
    assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind'], 'build');
    await cli('card', 'attempt', 'T0-LESSON', '--goal', goal, '--outcome', 'success', '--dod-receipt', 'dod:cli', '--candidate-sha', 'sha-cli');
    const close = (await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive'];
    assert.equal(close['kind'], 'close', String(close['narration']));
    assert.deepEqual(close['missing'], ['metadata', 'docSync', 'findings', 'evidence', 'cleanup', 'lessons', 'followups']);
    return { tmp, goal, cli, env };
  }

  test('T0-LESSON-DEFAULT-NONE acceptance 1: --all records the lesson step with no lesson, or with the --lesson or --skip-lesson given on the same call [R1] [R2]', async () => {
    const TEXT = 'NEVER close a card without its lesson step (source: T1-LOOP-LESSONS R6)';
    for (const [extra, lines] of [[[], 0], [['--lesson', TEXT], 1], [['--skip-lesson', 'the reviews taught no new rule'], 0]] as const) {
      const { tmp, goal, cli } = await repoAtClose();
      assert.equal((await cli('card', 'close', 'T0-LESSON', '--goal', goal, '--all', ...extra))['lessons'], true, `--all ${extra.join(' ')} records the lesson step`);
      const file = path.join(tmp, 'docs', 'LESSONS.md');
      assert.equal(existsSync(file), lines === 1, `--all ${extra.join(' ')} writes the lessons file only for a lesson`);
      if (lines === 1) assert.deepEqual(readFileSync(file, 'utf8').split('\n').filter((l) => LESSON_LINE.test(l)).map((l) => l.slice(13)), [`T0-LESSON: ${TEXT}`]);
      assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind'], 'done');
    }
  });

  test('--skip-lesson records the reason and closes the step without touching the file; malformed --lesson text is refused', async () => {
    const { tmp, goal, cli, env } = await repoAtClose();
    await cli('card', 'close', 'T0-LESSON', '--goal', goal, '--metadata', '--doc-sync', '--findings', '--evidence', '--cleanup', '--followups');
    const bad = await runCliInProcess(['card', 'close', 'T0-LESSON', '--goal', goal, '--lesson', 'do it later', '--json'], { cwd: tmp, env });
    assert.notEqual(bad.status, 0, 'malformed lesson text is refused');
    assert.ok(!existsSync(path.join(tmp, 'docs', 'LESSONS.md')), 'nothing is written for a refused lesson');
    // T0-LESSON-DEFAULT-NONE acceptance 2: blank text, a blank reason and both flags are refused, with and without --all [R3].
    for (const extra of [['--lesson', ''], ['--lesson', ' '], ['--skip-lesson', ''], ['--skip-lesson', ' '], ['--lesson', 'NEVER do it twice (source: x)', '--skip-lesson', 'no rule'], ['--lesson', '', '--skip-lesson', 'no rule']]) {
      for (const all of [[], ['--all']]) {
        const refused = await runCliInProcess(['card', 'close', 'T0-LESSON', '--goal', goal, ...all, ...extra, '--json'], { cwd: tmp, env });
        assert.notEqual(refused.status, 0, `${[...all, ...extra].join(' ')} is refused`);
        assert.deepEqual((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['missing'], ['lessons'], 'the lesson step stays unrecorded');
        assert.ok(!existsSync(path.join(tmp, 'docs', 'LESSONS.md')), 'a refusal writes no lessons file');
      }
    }
    const skipped = await cli('card', 'close', 'T0-LESSON', '--goal', goal, '--skip-lesson', 'the reviews taught no new rule');
    assert.equal(skipped['lessons'], true);
    assert.ok(!existsSync(path.join(tmp, 'docs', 'LESSONS.md')), 'a skip writes no file');
    assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind'], 'done');
  });
});

describe('the lessons module carries no unread path constant (T0-LESSONS-FILE-CONST)', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

  test('acceptance 1: the module exports no LESSONS_FILE, and lessonsPath names <root>/docs/LESSONS.md [R1]', async () => {
    const mod: Record<string, unknown> = await import('../../src/artifacts/lessons.ts');
    assert.equal(Object.hasOwn(mod, 'LESSONS_FILE'), false);
    const lessonsPath = mod['lessonsPath'] as (mainRoot: string) => string;
    assert.equal(lessonsPath(root), path.join(root, 'docs', 'LESSONS.md'));
  });

  test('acceptance 4: the CHANGELOG Unreleased section names the card [R2]', () => {
    const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
    const unreleased = changelogSince010(changelog);
    assert.match(unreleased, /^- T0-LESSONS-FILE-CONST: .*`LESSONS_FILE`/m);
  });
});
