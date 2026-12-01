/**
 * Card T0-REVIEW-R3-AREAS: `aidlc review r3` groups the reasons of a decided review under the seven review areas of
 * REVIEW.md; its JSON holds `areas`, each area with the number of its reasons, and its line form lists each area with its
 * reasons or `No findings reported`. Every other outcome prints as before, with no `areas` member and no area entry.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { makeFixture, writeCard } from './_harness.ts';
import { git, tmpDir } from '../infra/helpers.ts';
import { runCliInProcess } from '../infra/cli-inprocess.ts';

const CARD = 'T0-RA';
const FILE = 'src/t0-ra.ts';
/** The fake reviewer: reads the prompt from stdin, prints the text of the file named by argv[2] as its last line. */
const REVIEWER = `import { readFileSync } from 'node:fs';
process.stdin.resume();
process.stdin.on('end', () => process.stdout.write(readFileSync(process.argv[2], 'utf8') + '\\n'));
`;
const AREAS = ['Security and data privacy', 'Code quality and maintainability', 'Architecture and system design', 'Testing and verification', 'Performance and scalability', 'Reliability and observability', 'PR hygiene and documentation (including scope)'];
/** The members of the `review r3` JSON on main. */
const MAIN_MEMBERS = ['outcome', 'mergeBlocking', 'runStatus', 'decisions', 'blocks', 'reviewer', 'durationMs', 'reasons', 'advisory', 'verdictRef', 'logRef', 'state'];
const R6A = `[spec] [P0] 6 tests (class: no-red) @ ${FILE}:1: no failing test first -> add one`;
const R6B = `[spec] [P1] 6 tests (class: fake-red) @ ${FILE}:1: the test recomputes the value -> use a literal`;
const R14 = `[spec] [P2] 14 scope (class: extra-flag) @ ${FILE}:1: a flag the card does not name -> remove it`;
const NODIM = `[standards] [P2] @ ${FILE}:1: a name the code does not use -> rename it`;
const UNCITED ='[spec] [P0] 6 tests: a reason with no location -> cite it';
const block = (reasons: string[]) => JSON.stringify({ verdict: 'block', reasons, axes: { spec: { verdict: 'block', reasons }, standards: { verdict: 'pass', reasons: [] } } });
const PASS = JSON.stringify({ verdict: 'pass', reasons: [], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'pass', reasons: [] } } });

/**
 * A git repository with card T0-RA at BUILD and a successful attempt, its formal reviewer printing `verdict`, and a goal;
 * every `aidlc` call runs in this process; runs `aidlc review r3` once, in its JSON or line form, and returns its result
 * with the result envelope that invocation published under `.review/` and whether each file it names exists, both read
 * before the repository is removed.
 */
async function reviewed(verdict: string, json: boolean): Promise<{ status: number | null; stdout: string; stderr: string; envelope: Record<string, any>; present: Record<string, boolean> }> {
  const [repo, state] = [tmpDir('aidlc-areas-repo-'), tmpDir('aidlc-areas-state-')];
  try {
    const local = path.join(repo, '_local');
    for (const d of [path.join(repo, 'specs', 'tasks'), path.join(repo, 'src'), local]) mkdirSync(d, { recursive: true });
    writeFileSync(path.join(local, 'reviewer.mjs'), REVIEWER);
    writeFileSync(path.join(local, 'verdict.txt'), verdict);
    const formalReview = { command: [process.execPath, path.join(local, 'reviewer.mjs'), path.join(local, 'verdict.txt')], reviewer: 'r3', timeoutMs: 60_000, shell: false };
    writeFileSync(path.join(repo, 'aidlc.config.json'), JSON.stringify({ shipPath: 'dry-run', cardsDir: 'specs/tasks', worktreeRoot: path.join(state, 'wt'), base: 'main', mode: 'remote', formalReview }));
    writeFileSync(path.join(repo, '.gitignore'), '_local/\n.review/\n');
    writeFileSync(path.join(repo, FILE), 'export const ra = 0;\n');
    const fx = makeFixture();
    try {
      writeCard(fx, { id: CARD, title: 'review areas', allowPaths: [FILE] });
      copyFileSync(path.join(fx.cardsDir, `${CARD}.md`), path.join(repo, 'specs', 'tasks', `${CARD}.md`));
    } finally {
      fx.cleanup();
    }
    git(repo, ['init', '-q', '-b', 'main']);
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-q', '-m', 'base']);
    git(repo, ['checkout', '-q', '-b', CARD]);
    writeFileSync(path.join(repo, FILE), 'export const ra = 1;\n');
    git(repo, ['commit', '-q', '-am', 'candidate']);
    const sha = git(repo, ['rev-parse', 'HEAD']);
    const env = { ...process.env, AIDLC_STATE_DIR: state };
    const run = (...args: string[]) => runCliInProcess(['-C', repo, ...args], { cwd: repo, env });
    const cli = async (...args: string[]) => {
      const r = await run(...args, '--json');
      assert.equal(r.status, 0, `${args.join(' ')}: ${r.stderr}\n${r.stdout}`);
      return JSON.parse(r.stdout) as Record<string, any>;
    };
    const created = await cli('goal', 'new', `implement ${CARD}`, '--card', CARD);
    const goalId = typeof created['goal'] === 'string' ? (created['goal'] as string) : (created['goal']?.id as string);
    await cli('report', '--goal', goalId, '--result', 'cards-projected', '--cards', CARD);
    for (const kind of ['prepare', 'build']) assert.equal((await cli('card', 'next', CARD, '--goal', goalId))['directive']['kind'], kind);
    await cli('card', 'attempt', CARD, '--goal', goalId, '--outcome', 'success', '--dod-receipt', 'dod:cli', '--red-receipt', 'red:cli', '--candidate-sha', sha);
    const r = await run('review', 'r3', CARD, '--goal', goalId, json ? '--json' : '--no-json');
    assert.equal(r.status, 0, `review r3: ${r.stderr}\n${r.stdout}`);
    const envelopes = readdirSync(path.join(repo, '.review')).filter((f) => f.endsWith('.result.json'));
    assert.equal(envelopes.length, 1, envelopes.join(', '));
    const envelope = JSON.parse(readFileSync(path.join(repo, '.review', envelopes[0]!), 'utf8')) as Record<string, any>;
    const present = Object.fromEntries(['verdictRef', 'logRef'].map((k) => [k, typeof envelope[k] === 'string' && existsSync(envelope[k])]));
    return { ...r, envelope, present };
  } finally {
    for (const d of [repo, state]) rmSync(d, { recursive: true, force: true });
  }
}

/** The JSON of one review with the variable members checked against that invocation's result envelope. */
const json = async (verdict: string) => {
  const { stdout, envelope, present } = await reviewed(verdict, true);
  const r = JSON.parse(stdout) as Record<string, any>;
  assert.deepEqual({ durationMs: r['durationMs'], verdictRef: r['verdictRef'], logRef: r['logRef'] }, { durationMs: envelope['durationMs'], verdictRef: envelope['verdictRef'], logRef: envelope['logRef'] });
  assert.deepEqual(present, { verdictRef: true, logRef: true });
  return r;
};
/** The line form of one review; its first line's duration is checked against that invocation's result envelope. */
const lineForm = async (verdict: string, first: string) => {
  const { stdout, envelope } = await reviewed(verdict, false);
  assert.equal(stdout.split(/\r?\n/)[0], first.replace('<ms>', String(envelope['durationMs'])));
  return stdout;
};
/** The lines of the line form between its first line and its `state=` line. */
const body = (stdout: string) => {
  const lines = stdout.split(/\r?\n/).filter((l) => l !== '');
  const end = lines.findIndex((l) => l.startsWith('state='));
  assert.ok(end > 0, `a state= line: ${stdout}`);
  return lines.slice(1, end);
};
/** The JSON members of main with their literal values (`json` checks the variable ones against the invocation's envelope). */
function mainMembers(r: Record<string, any>, expected: { outcome: string; mergeBlocking: boolean; blocks: number; reasons: string[]; advisory: string[]; state: string; runStatus?: string; decisions?: number }): void {
  assert.deepEqual(Object.keys(r).filter((k) => k !== 'areas').sort(), [...MAIN_MEMBERS].sort(), JSON.stringify(r));
  const { outcome, mergeBlocking, runStatus, decisions, blocks, reviewer, reasons, advisory, state } = r;
  assert.deepEqual({ outcome, mergeBlocking, runStatus, decisions, blocks, reviewer, reasons, advisory, state }, { runStatus: 'success', decisions: 1, ...expected, reviewer: 'r3' });
}

describe('T0-REVIEW-R3-AREAS: review r3 reports a decided review by area [R1] [R2]', () => {
  it('acceptance 2: a block on dimensions 6, 6 and 14 gives areas with 2 under testing, 1 under PR hygiene, 0 elsewhere [R1]', async () => {
    const r = await json(block([R6A, R6B, R14]));
    assert.deepEqual(r['areas'], [...AREAS, 'unclassified'].map((area, i) => ({ area, findings: i === 3 ? 2 : i === 6 ? 1 : 0 })));
    mainMembers(r, { outcome: 'block-defect', mergeBlocking: true, blocks: 1, reasons: [R6A, R6B, R14], advisory: [], state: 'REVIEW_FIX' });
  });

  it('acceptance 3: the line form of that block lists the seven areas with their reasons and no unclassified entry [R2]', async () => {
    const stdout = await lineForm(block([R6A, R6B, R14]), 'formal review r3: block-defect (success, <ms> ms); decisions 1/2, blocks 1');
    assert.deepEqual(body(stdout), [
      ...AREAS.slice(0, 3).map((a) => `  ${a}: No findings reported`),
      '  Testing and verification: 2', `    - ${R6A}`, `    - ${R6B}`,
      ...AREAS.slice(4, 6).map((a) => `  ${a}: No findings reported`),
      '  PR hygiene and documentation (including scope): 1', `    - ${R14}`,
    ]);
  });

  it('acceptance 3: a pass prints seven No findings reported entries and its JSON counts 0 in each area [R1] [R2]', async () => {
    assert.deepEqual(body(await lineForm(PASS, 'formal review r3: pass (success, <ms> ms); decisions 1/2, blocks 0')), AREAS.map((a) => `  ${a}: No findings reported`));
    const r = await json(PASS);
    assert.deepEqual(r['areas'], [...AREAS, 'unclassified'].map((area) => ({ area, findings: 0 })));
    mainMembers(r, { outcome: 'pass', mergeBlocking: false, blocks: 0, reasons: [], advisory: [], state: 'SHIP' });
  });

  it('acceptance 2 and 3: an advisory block counts its reason with no dimension under unclassified, which the line form then lists [R1] [R2]', async () => {
    const verdict = JSON.stringify({ verdict: 'block', reasons: [NODIM], axes: { spec: { verdict: 'pass', reasons: [] }, standards: { verdict: 'block', reasons: [NODIM] } } });
    const r = await json(verdict);
    assert.deepEqual(r['areas'], [...AREAS, 'unclassified'].map((area, i) => ({ area, findings: i === 7 ? 1 : 0 })));
    mainMembers(r, { outcome: 'block-advisory', mergeBlocking: false, blocks: 0, reasons: [NODIM], advisory: [], state: 'SHIP' });
    assert.deepEqual(body(await lineForm(verdict, 'formal review r3: block-advisory (success, <ms> ms); decisions 1/2, blocks 0')), [...AREAS.map((a) => `  ${a}: No findings reported`), '  unclassified: 1', `    - ${NODIM}`]);
  });

  it('acceptance 4: an uncited reason stays in advisory as written and is in no area count or area entry [R1] [R2]', async () => {
    const verdict = block([R6A, UNCITED]);
    const r = await json(verdict);
    assert.deepEqual(r['areas'], [...AREAS, 'unclassified'].map((area, i) => ({ area, findings: i === 3 ? 1 : 0 })));
    mainMembers(r, { outcome: 'block-defect', mergeBlocking: true, blocks: 1, reasons: [R6A], advisory: [UNCITED], state: 'REVIEW_FIX' });
    const lines = body(await lineForm(verdict, 'formal review r3: block-defect (success, <ms> ms); decisions 1/2, blocks 1'));
    assert.deepEqual(lines.slice(3, 5), ['  Testing and verification: 1', `    - ${R6A}`]);
    assert.equal(lines.at(-1), `  advisory: ${UNCITED}`);
    assert.equal(lines.filter((l) => l.includes(UNCITED)).length, 1, lines.join('\n'));
  });
});

describe('T0-REVIEW-R3-AREAS: other outcomes print as on main [R3]', () => {
  it('acceptance 5: a review with no verdict prints its reason list and the JSON of main, with no areas member and no area entry [R3]', async () => {
    // The values main prints for a reviewer whose last line is no verdict (`classifyVerdict`, missing verdict).
    const r = await json('no verdict here');
    assert.deepEqual(Object.keys(r).sort(), [...MAIN_MEMBERS].sort(), 'no areas member');
    mainMembers(r, { outcome: 'no-verdict', mergeBlocking: false, runStatus: 'malformed', decisions: 0, blocks: 0, reasons: ['missing or malformed verdict; never pass'], advisory: [], state: 'SHIP' });
    const stdout = await lineForm('no verdict here', 'formal review r3: no-verdict (malformed, <ms> ms); decisions 0/2, blocks 0');
    assert.deepEqual(stdout.split(/\r?\n/).slice(1), ['  - missing or malformed verdict; never pass', `state=SHIP; next: \`aidlc card next ${CARD}\``, '']);
  });
});
