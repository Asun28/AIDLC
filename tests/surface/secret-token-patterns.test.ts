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

test('T0-SECRET-PLACEHOLDER-READ acceptance 5: an Anthropic token that starts inside an Anthropic placeholder match is denied as an Anthropic API key [R1] [R3]', () => {
  assertDenied('sk-' + 'ant-xxxx-' + 'sk-' + 'ant-' + alnum(24), reasonFor('Anthropic API key'));
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 5: a Slack token that starts inside a Slack placeholder match is denied as a Slack token [R1] [R3]', () => {
  assertDenied('xo' + 'xb-xxxx-' + 'xo' + 'xp-' + alnum(12), reasonFor('Slack token'));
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

// Card T0-SECRET-PLACEHOLDER-READ (issue 649): every entry reads on after a placeholder match, and the ghp_ and
// github_pat_ forms are two entries.

/** `n` characters of `0-9A-Z`, with no placeholder word in them. */
function upper(n: number): string {
  return 'B2C3D4E5F6'.repeat(10).slice(0, n);
}

const QUOTE = '"';
const KW_PASS = 'pass' + 'word';
const P649 = { antS: 'sk-' + 'ant-', antR: 'rk-' + 'ant-', oai: 's' + 'k-', proj: 'sk-' + 'proj-', aws: 'AK' + 'IA', ghp: 'gh' + 'p_', pat: 'github' + '_pat_', gho: 'gh' + 'o_', slackB: 'xo' + 'xb-', slackP: 'xo' + 'xp-' };
const ANTHROPIC_REASON = reasonFor('Anthropic API key');
const AWS_REASON = reasonFor('AWS access key id');
const SLACK_REASON = reasonFor('Slack token');
const INLINE_REASON = reasonFor('inline credential assignment');

/** One token of each form the guard denies: a label, the text and the reason of its entry. */
const TOKENS_649: Array<[string, string, string]> = [
  ['an sk-ant- token', P649.antS + alnum(24), ANTHROPIC_REASON],
  ['an rk-ant- token', P649.antR + alnum(24), ANTHROPIC_REASON],
  ['an sk- token', P649.oai + alnum(32), OPENAI_REASON],
  ['an sk-proj- token', P649.proj + withMarks(40), OPENAI_REASON],
  ['an AKIA token', P649.aws + upper(16), AWS_REASON],
  ['a ghp_ token', P649.ghp + alnum(36), GITHUB_REASON],
  ['a github_pat_ token', P649.pat + alnum(22), GITHUB_REASON],
  ['a gho_ token', P649.gho + alnum(36), GITHUB_REASON],
  ['a private key header', '-----BEGIN ' + 'PRIVATE KEY-----', reasonFor('private key')],
  ['an xoxp- token', P649.slackP + alnum(12), SLACK_REASON],
  ['an inline assignment', 'to' + 'ken=' + QUOTE + alnum(14) + QUOTE, INLINE_REASON],
];
const token649 = (label: string): string => TOKENS_649.find(([l]) => l === label)![1];

/** Placeholder matches of an entry on their own, which the tokens follow directly. */
const HEADS_649: Array<[string, string]> = [
  ['Anthropic', P649.antS + 'xxxx-' + alnum(20)],
  ['sk-', P649.oai + 'xxxx' + alnum(30)],
  ['Slack', P649.slackB + 'xxxx-' + alnum(8)],
  ['github_pat_', P649.pat + 'xxxx' + alnum(18)],
];
const head649 = (label: string): string => HEADS_649.find(([l]) => l === label)![1];

/** The pairs of acceptance 1 whose token is of the head's entry: main allows them. */
const RED_PAIRS = new Set([
  'Anthropic|an sk-ant- token',
  'Anthropic|an rk-ant- token',
  'sk-|an sk- token',
  'Slack|an xoxp- token',
  'github_pat_|a ghp_ token',
  'github_pat_|a github_pat_ token',
]);

for (const [headLabel, head] of HEADS_649) {
  for (const [tokenLabel, tok, expected] of TOKENS_649) {
    const onMain = RED_PAIRS.has(`${headLabel}|${tokenLabel}`) ? 'allowed on main' : 'denied on main too';
    test(`T0-SECRET-PLACEHOLDER-READ acceptance 1: the ${headLabel} placeholder head directly followed by ${tokenLabel} is denied with the reason of the token's entry (${onMain}) [R1] [R2] [R3]`, () => {
      assertDenied(head + tok, expected);
    });
  }
}

test('T0-SECRET-PLACEHOLDER-READ acceptance 2 (a): an AWS token whose prefix ends an AWS placeholder match is denied as an AWS access key id [R1]', () => {
  assertDenied(P649.aws + 'XXXX' + upper(9) + token649('an AKIA token'), AWS_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 2 (b): a ghp_ token whose prefix ends a ghp_ placeholder match is denied as a GitHub token [R1]', () => {
  assertDenied(P649.ghp + 'xxxx' + alnum(29) + token649('a ghp_ token'), GITHUB_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 2 (c): a github_pat_ token that starts inside a ghp_ placeholder match is denied as a GitHub token [R1] [R2]', () => {
  assertDenied(P649.ghp + 'xxxx' + alnum(26) + token649('a github_pat_ token'), GITHUB_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 2 (d): a ghp_ token inside a github_pat_ placeholder match, before its last placeholder word, is denied as a GitHub token [R2]', () => {
  assertDenied(P649.pat + token649('a ghp_ token') + '_xxxx', GITHUB_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 2 (e): an inline assignment inside the quoted placeholder of another is denied as an inline credential assignment [R1]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + 'x'.repeat(12) + token649('an inline assignment'), INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 2 (f): an AWS token, then an Anthropic token inside an Anthropic placeholder match, is denied as an Anthropic API key [R1] [R3]', () => {
  assertDenied(token649('an AKIA token') + ' ' + head649('Anthropic') + token649('an sk-ant- token'), ANTHROPIC_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 3 (a): a ghp_ token inside a github_pat_ placeholder match that starts inside a ghp_ placeholder match is denied as a GitHub token [R2] [R3]', () => {
  assertDenied(P649.ghp + 'xxxx' + alnum(26) + P649.pat + token649('a ghp_ token') + '_xxxx', GITHUB_REASON);
});

for (const [headLabel, head] of HEADS_649) {
  test(`T0-SECRET-PLACEHOLDER-READ acceptance 3 (b): the ${headLabel} placeholder head alone is allowed [R3]`, () => {
    assertAllowed(head);
  });
}

test('T0-SECRET-PLACEHOLDER-READ acceptance 3 (b): an Anthropic placeholder head followed by an Anthropic-form text that holds xxxx is allowed [R3]', () => {
  assertAllowed(head649('Anthropic') + P649.antS + alnum(20) + 'xxxx');
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 3 (b): AKIA, nine characters and EXAMPLE is allowed [R3]', () => {
  assertAllowed(P649.aws + upper(9) + 'EXAMPLE');
});

test('T0-SECRET-PLACEHOLDER-READ acceptance 3 (b): an inline assignment whose quoted value starts with ${ is allowed [R3]', () => {
  assertAllowed(KW_PASS + '=' + QUOTE + '${' + 'API_VALUE_FROM_ENV}' + QUOTE);
});

/** For each entry that can hold a placeholder word: its name, a placeholder match of it, a token of it and its reason. */
const SAME_ENTRY: Array<[string, string, string, string]> = [
  ['Anthropic', head649('Anthropic'), token649('an sk-ant- token'), ANTHROPIC_REASON],
  ['older OpenAI-style', head649('sk-'), token649('an sk- token'), OPENAI_REASON],
  ['newer OpenAI-style', P649.proj + 'xxxx-' + withMarks(30), token649('an sk-proj- token'), OPENAI_REASON],
  ['AWS', P649.aws + 'XXXX' + upper(12), token649('an AKIA token'), AWS_REASON],
  ['ghp_', P649.ghp + 'xxxx' + alnum(32), token649('a ghp_ token'), GITHUB_REASON],
  ['github_pat_', head649('github_pat_'), token649('a github_pat_ token'), GITHUB_REASON],
  ['newer GitHub', P649.gho + 'xxxx' + alnum(32), token649('a gho_ token'), GITHUB_REASON],
  ['Slack', head649('Slack'), token649('an xoxp- token'), SLACK_REASON],
  ['inline-assignment', KW_PASS + '=' + QUOTE + 'x'.repeat(12) + QUOTE, token649('an inline assignment'), INLINE_REASON],
];

for (const [entry, placeholder, tok, expected] of SAME_ENTRY) {
  test(`T0-SECRET-PLACEHOLDER-READ acceptance 3 (c): a placeholder match of the ${entry} entry, a space and a token of that entry are denied with its reason [R3]`, () => {
    assertDenied(placeholder + ' ' + tok, expected);
  });
}

for (const [tokenLabel, tok, expected] of TOKENS_649) {
  test(`T0-SECRET-PLACEHOLDER-READ acceptance 3 (d): ${tokenLabel} alone is denied with the reason of its entry [R3]`, () => {
    assertDenied(tok, expected);
  });
}

/** For each entry that can hold a placeholder word other than the sk-proj- entry: the unit a long text repeats. */
const UNITS_649: Array<[string, string]> = [
  ['Anthropic', P649.antS + 'xxxx-'],
  ['older OpenAI-style', P649.oai + 'xxxx' + alnum(28)],
  ['AWS', P649.aws + 'XXXX' + upper(9) + 'AKI'],
  ['ghp_', P649.ghp + 'xxxx' + alnum(29) + 'ghp'],
  ['github_pat_', P649.pat + 'xxxx_'],
  ['newer GitHub', P649.gho + 'xxxx' + alnum(30) + 'gh'],
  ['Slack', P649.slackB + 'xxxx-'],
  ['inline-assignment', KW_PASS + '=' + QUOTE + 'x'.repeat(12) + KW_PASS + '='],
];

for (const [entry, unit] of UNITS_649) {
  test(`T0-SECRET-PLACEHOLDER-READ acceptance 4: repeated ${entry} placeholders of 200000 and then one million characters are allowed within 1 and 5 seconds [R4]`, () => {
    // Real time bounds the scan; the short text first makes a reading that scans each match again fail within seconds.
    for (const [size, limit] of [[200_000, 1_000], [1_000_000, 5_000]] as const) {
      const text = unit.repeat(Math.ceil(size / unit.length));
      const started = performance.now();
      assert.deepEqual(secretsGuard({ tool_name: 'Write', tool_input: { file_path: 'a.txt', content: text } }), { exitCode: 0 });
      const took = performance.now() - started;
      assert.ok(took < limit, `${size} characters took ${Math.round(took)} ms`);
    }
  });
}

// R3 decision 1, finding F1: the scan resumes at an index into the original text. U+0130 is the one code point whose
// lower case has another length (two UTF-16 units); the inline-assignment value class is the only class that takes it.

const DOTTED_I = 'İ';
const ASTRAL = '\u{1F600}';
const INLINE_TOKEN = 'to' + 'ken=' + QUOTE + alnum(14) + QUOTE;

test('T0-SECRET-PLACEHOLDER-READ F1 (a): an assignment after a placeholder assignment whose value holds U+0130 before xxxx is denied [R1] [R3]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + DOTTED_I.repeat(40) + 'xxxx' + QUOTE + ' ' + INLINE_TOKEN, INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ F1 (b): an assignment inside a placeholder value, after U+0130 and xxxx, is denied [R1]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + DOTTED_I.repeat(40) + 'xxxx' + INLINE_TOKEN, INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ F1 (c): an assignment inside a placeholder value, after xxxx and U+0130, is denied [R1]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + 'xxxx' + DOTTED_I.repeat(40) + INLINE_TOKEN, INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ F1 (d): an assignment inside a placeholder value, after an astral character and xxxx, is denied [R1]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + ASTRAL.repeat(20) + 'xxxx' + INLINE_TOKEN, INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ F1 (e): an assignment inside a placeholder value whose word is in mixed case is denied [R1]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + 'XxXxXxXx' + INLINE_TOKEN, INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ F1 (f): a quoted value of U+0130 characters with no placeholder word is denied [R3]', () => {
  assertDenied(KW_PASS + '=' + QUOTE + DOTTED_I.repeat(12) + QUOTE, INLINE_REASON);
});

test('T0-SECRET-PLACEHOLDER-READ F1 (g): repeated placeholder assignments with U+0130 of 200000 and then one million characters are allowed within 1 and 5 seconds [R4]', () => {
  const unit = KW_PASS + '=' + QUOTE + DOTTED_I.repeat(12) + 'xxxx' + KW_PASS + '=';
  for (const [size, limit] of [[200_000, 1_000], [1_000_000, 5_000]] as const) {
    const text = unit.repeat(Math.ceil(size / unit.length));
    const started = performance.now();
    assert.deepEqual(secretsGuard({ tool_name: 'Write', tool_input: { file_path: 'a.txt', content: text } }), { exitCode: 0 });
    const took = performance.now() - started;
    assert.ok(took < limit, `${size} characters took ${Math.round(took)} ms`);
  }
});

test('T0-SECRET-PLACEHOLDER-READ F1 (h): one github_pat_ placeholder match of 200000 and then one million characters, its word at the start, is allowed within 1 and 5 seconds [R4]', () => {
  // The search for the last placeholder word reads the match from its end; a search that reads on to the end from each index fails here.
  for (const [size, limit] of [[200_000, 1_000], [1_000_000, 5_000]] as const) {
    const text = P649.pat + 'xxxx' + alnum(10).repeat(size / 10);
    const started = performance.now();
    assert.deepEqual(secretsGuard({ tool_name: 'Write', tool_input: { file_path: 'a.txt', content: text } }), { exitCode: 0 });
    const took = performance.now() - started;
    assert.ok(took < limit, `${size} characters took ${Math.round(took)} ms`);
  }
});
