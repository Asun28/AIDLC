import { test } from 'node:test';
import assert from 'node:assert/strict';
import { secretsGuard, type HookEvent, type HookResult } from '../../src/hooks/index.ts';

// Every token-shaped value is built here from a prefix and a filler, so the text of this file holds none.

/** `n` characters of `A-Za-z0-9`, with no placeholder word in them. */
function alnum(n: number): string {
  return 'A1b2C3d4E5'.repeat(10).slice(0, n);
}

/** `n` characters of `A-Za-z0-9_-` that hold both `_` and `-`. */
function withMarks(n: number): string {
  return 'Ab1_-'.repeat(20).slice(0, n);
}

const GITHUB_PREFIXES = ['gh' + 'o_', 'gh' + 'u_', 'gh' + 's_', 'gh' + 'r_'];
const OPENAI_PREFIXES = ['sk-' + 'proj-', 'sk-' + 'svcacct-', 'sk-' + 'admin-'];

const reasonFor = (name: string) => `Blocked: content looks like a ${name}. Credentials never enter a diff; use environment variables or a placeholder.`;
const GITHUB_REASON = reasonFor('GitHub token');
const OPENAI_REASON = reasonFor('OpenAI-style secret key');

/** The four places a text reaches the guard: a Write, an Edit, a Bash command and a MultiEdit entry. */
function events(text: string): Array<[string, HookEvent]> {
  return [
    ['content', { tool_name: 'Write', tool_input: { file_path: 'src/a.ts', content: `const v = ${text};\n` } }],
    ['new_string', { tool_name: 'Edit', tool_input: { file_path: 'src/a.ts', old_string: 'x', new_string: `const v = ${text};` } }],
    ['command', { tool_name: 'Bash', tool_input: { command: `echo ${text}` } }],
    ['edits', { tool_name: 'MultiEdit', tool_input: { file_path: 'src/a.ts', edits: [{ old_string: 'a', new_string: 'b' }, { old_string: 'x', new_string: `const v = ${text};` }] } }],
  ];
}

function decision(r: HookResult): string | undefined {
  if (!r.stdout) return undefined;
  return (JSON.parse(r.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision;
}

function reason(r: HookResult): string | undefined {
  if (!r.stdout) return undefined;
  return (JSON.parse(r.stdout) as { hookSpecificOutput?: { permissionDecisionReason?: string } }).hookSpecificOutput?.permissionDecisionReason;
}

function assertDenied(text: string, expected: string): void {
  for (const [where, ev] of events(text)) {
    const r = secretsGuard(ev);
    assert.equal(decision(r), 'deny', `${where}: ${text}`);
    assert.equal(reason(r), expected, `${where}: ${text}`);
  }
}

function assertAllowed(text: string): void {
  for (const [where, ev] of events(text)) {
    assert.deepEqual(secretsGuard(ev), { exitCode: 0 }, `${where}: ${text}`);
  }
}

test('acceptance 1: a gho_, ghu_, ghs_ or ghr_ token of 36 characters is denied as a GitHub token in every position [R1]', () => {
  for (const p of GITHUB_PREFIXES) assertDenied(p + alnum(36), GITHUB_REASON);
});

test('acceptance 2: an sk-proj-, sk-svcacct- or sk-admin- key of 40 characters with _ and - is denied as an OpenAI-style secret key in every position [R2]', () => {
  for (const p of OPENAI_PREFIXES) assertDenied(p + withMarks(40), OPENAI_REASON);
});

test('acceptance 3: a GitHub token needs 36 characters and an OpenAI-style key 32; one character less is allowed [R1] [R2]', () => {
  for (const p of GITHUB_PREFIXES) {
    assertDenied(p + alnum(36), GITHUB_REASON);
    assertAllowed(p + alnum(35));
  }
  for (const p of OPENAI_PREFIXES) {
    assertDenied(p + withMarks(32), OPENAI_REASON);
    assertAllowed(p + withMarks(31));
  }
});

test('acceptance 3: the word ghost_ and an Anthropic placeholder line are allowed, as on main [R3]', () => {
  assertAllowed('gh' + 'ost_' + alnum(36));
  assertAllowed('ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxxexample');
});

test('acceptance 3: a near form that is none of the new prefixes is allowed, as on main [R3]', () => {
  for (const near of ['gh' + 'a_', 'gh' + 'z_', 'gh' + 'o', 'gh' + 'o-']) assertAllowed(near + alnum(36));
  for (const near of ['sk-' + 'live-', 'sk-' + 'proj_', 'sk-' + 'projx-', 'sk-' + 'admin']) assertAllowed(near + withMarks(40));
});

test('acceptance 3: a new-form token that holds example or xxxx is a placeholder; one after a placeholder without one is denied [R1] [R2] [R3]', () => {
  for (const p of GITHUB_PREFIXES) {
    assertAllowed(p + 'xxxx' + alnum(32));
    assertAllowed(p + 'example' + alnum(29));
  }
  for (const p of OPENAI_PREFIXES) {
    assertAllowed(p + 'xxxx' + withMarks(36));
    assertAllowed(p + 'example' + withMarks(33));
  }
  const placeholder = 'ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxxexample';
  assertDenied(`${placeholder} ${GITHUB_PREFIXES[0]}${alnum(36)}`, GITHUB_REASON);
  assertDenied(`${placeholder} ${OPENAI_PREFIXES[0]}${withMarks(40)}`, OPENAI_REASON);
});

test('acceptance 3: a new-form placeholder does not hide a token of the form main denies that starts inside it [R3]', () => {
  // The placeholder run is followed by text the new form's class also takes, so a match of the new form ends past the start of the other token.
  for (const p of OPENAI_PREFIXES) assertDenied(p + 'xxxx-' + 'sk-' + alnum(32), OPENAI_REASON);
  for (const p of GITHUB_PREFIXES) {
    assertDenied(p + 'xxxx' + alnum(30) + 'gh' + 'p_' + alnum(36), GITHUB_REASON);
    assertDenied(p + 'xxxx' + alnum(26) + 'github' + '_pat_' + alnum(22), GITHUB_REASON);
  }
});

test('acceptance 3: a new-form placeholder does not hide a new-form token that starts inside it [R1] [R2] [R3]', () => {
  for (const p of OPENAI_PREFIXES) assertDenied(p + 'xxxx-' + OPENAI_PREFIXES[2] + withMarks(40), OPENAI_REASON);
  for (const p of GITHUB_PREFIXES) assertDenied(p + 'xxxx' + alnum(30) + 'gh' + 'u_' + alnum(36), GITHUB_REASON);
});

test('acceptance 3: the entries main has keep its placeholder reading: a token inside one of their placeholder matches is allowed, as on main [R3]', () => {
  assertAllowed('sk-' + 'ant-xxxx-' + 'sk-' + 'ant-' + alnum(24));
  assertAllowed('xo' + 'xb-xxxx-' + 'xo' + 'xp-' + alnum(12));
});

test('acceptance 3: a text of one million characters of repeated new-form placeholders is decided within 5 seconds [R2] [R3]', () => {
  // Real time bounds the scan: reading a placeholder match again from each start it holds takes minutes on this text.
  const text = ('sk-' + 'proj-xxxx-').repeat(77_000);
  const started = performance.now();
  assert.deepEqual(secretsGuard({ tool_name: 'Write', tool_input: { file_path: 'a.txt', content: text } }), { exitCode: 0 });
  assert.ok(performance.now() - started < 5_000, `took ${Math.round(performance.now() - started)} ms`);
});

test('acceptance 3: a key of a form main denies, alone or after a new-form key, is denied with the reason of its pattern [R2] [R3]', () => {
  assertDenied('sk-' + alnum(32), OPENAI_REASON);
  assertDenied('gh' + 'p_' + alnum(36), GITHUB_REASON);
  for (const p of OPENAI_PREFIXES) assertDenied(`${p}${withMarks(40)} sk-${alnum(32)}`, OPENAI_REASON);
});

test('acceptance 3: a write to a .env file is denied by the secret-file rule whatever its text [R3]', () => {
  for (const content of ['PORT=3000\n', `KEY=${OPENAI_PREFIXES[0]}${withMarks(40)}\n`]) {
    const r = secretsGuard({ tool_name: 'Write', tool_input: { file_path: 'app/.env', content } });
    assert.equal(decision(r), 'deny');
    assert.equal(reason(r), 'Writing to "app/.env" is blocked: secret-bearing files are never edited by the agent. Use .env.example placeholders.');
  }
});

test('acceptance 3: a text with an AWS key id and then an sk-proj- key is denied with the reason of the pattern first in the list [R3]', () => {
  assertDenied(`AKIA${'ABCDEFGHIJ234567'} ${OPENAI_PREFIXES[0]}${withMarks(40)}`, OPENAI_REASON);
});
