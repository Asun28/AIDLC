import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { detectQuotaHold, nulList, quotaOutput } from '../../src/core/parse-guard.ts';
import { classifyPreReview } from '../../src/review/pre-review.ts';
import { changelogSince010 } from '../infra/changelog.ts';

const SRC = path.join(import.meta.dirname, '..', '..', 'src');
/** Every TypeScript source under src/, as a path relative to src/ with forward slashes. */
const SOURCES = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => f.split(path.sep).join('/'));
const source = (file: string) => readFileSync(path.join(SRC, file), 'utf8');
const holds = (text: string) => detectQuotaHold(text).hold;
/** The quota history that card T0-OPS-ARCHIVE-QUOTA moved out of docs/OPERATIONS.md, read when a test asks for it. */
const archive = () => readFileSync(path.join(import.meta.dirname, '..', '..', 'docs', 'archive', 'operations-review-history.md'), 'utf8').replace(/\r\n/g, '\n');
/** The `-z` literals in code, in any quote spelling (T0-PARSE-GUARD-FOLLOWUPS): a string or a template without substitutions, never a comment. */
const zLiterals = (text: string): number => {
  let found = 0;
  const visit = (node: ts.Node): void => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === '-z') found++;
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile('scan.ts', text, ts.ScriptTarget.Latest, true));
  return found;
};

describe('nulList (T1-PARSE-GUARD acceptance 3)', () => {
  test('splits a -z listing on NUL only: a name with a newline stays whole and empty entries are dropped [R3]', () => {
    assert.deepEqual(nulList('docs/line\nbreak.md\u0000src/a.ts\u0000'), ['docs/line\nbreak.md', 'src/a.ts']);
    assert.deepEqual(nulList(' lead.md\u0000\u0000'), [' lead.md'], 'a name is never trimmed');
    assert.deepEqual(nulList('a\u0000b'), ['a', 'b'], 'a one-character name and a last name without a NUL are kept');
    assert.deepEqual(nulList(''), []);
  });
  test('no src/ file splits a -z listing outside nulList: no split on a NUL literal, and every file that asks git for -z calls nulList [R3]', () => {
    const nulSplit = /\.split\(\s*(?:'[^'\n]*|"[^"\n]*|\/[^/\n]*)(?:\\u0000|\\0|\\x00)/;
    const splitting = SOURCES.filter((f) => f !== 'core/parse-guard.ts' && nulSplit.test(source(f)));
    assert.deepEqual(splitting, [], `a NUL split outside nulList in: ${splitting.join(', ')}`);
    const listing = SOURCES.filter((f) => zLiterals(source(f)) > 0);
    assert.ok(listing.length >= 3, `the -z listings resolved to ${listing.join(', ')}`);
    const unguarded = listing.filter((f) => !source(f).includes('nulList('));
    assert.deepEqual(unguarded, [], `a -z listing not read through nulList in: ${unguarded.join(', ')}`);
  });
  test('the -z literal finder finds a single-quoted, double-quoted or template -z in code and none in a comment (T0-PARSE-GUARD-FOLLOWUPS) [R5]', () => {
    assert.equal(zLiterals("git(['diff', '-z']);"), 1, 'single quotes');
    assert.equal(zLiterals('git(["diff", "-z"]);'), 1, 'double quotes');
    assert.equal(zLiterals('git([`diff`, `-z`]);'), 1, 'a template');
    assert.equal(zLiterals("const a = ['-z', \"-z\", `-z`];"), 3, 'each spelling counts');
    assert.equal(zLiterals("// git(['-z'])\n/* git([\"-z\", `-z`]) */\nconst a = ['-zz', '-Z', ' -z'];"), 0, 'a comment, a longer argument, another case, a leading space');
  });
});

describe('quotaOutput', () => {
  test('a process that exited 0 reports a hold on stderr alone; any other process on either stream', () => {
    assert.equal(quotaOutput({ exitCode: 0, stdout: 'answer', stderr: 'warn' }), 'warn');
    assert.equal(quotaOutput({ exitCode: 1, stdout: 'out', stderr: 'err' }), 'out\nerr');
    assert.equal(quotaOutput({ exitCode: null, stdout: 'out', stderr: 'err' }), 'out\nerr');
  });
});

describe('detectQuotaHold: a numeric status first, else the word rule (T1-PARSE-GUARD acceptance 4)', () => {
  test('status 429 and 529 hold with via structured and name the status [R4]', () => {
    assert.deepEqual(detectQuotaHold('anything', 429), { hold: true, via: 'structured', evidence: 'status 429' });
    assert.deepEqual(detectQuotaHold(undefined, 529), { hold: true, via: 'structured', evidence: 'status 529' });
  });
  test('status 500 with quota words in the text does not hold: the status decides alone [R4]', () => {
    assert.deepEqual(detectQuotaHold('quota exceeded, overloaded, 429 Too Many Requests, retry after 30 seconds', 500), { hold: false, via: 'structured', evidence: 'status 500' });
    assert.equal(detectQuotaHold('rate limit', 0).via, 'structured', 'a status of 0 is a status');
  });
  test('a structured hold carries the retry delay the provider gave, never one read from the text [R4]', () => {
    assert.deepEqual(detectQuotaHold('retry after 5 seconds', 429, 30_000), { hold: true, via: 'structured', evidence: 'status 429', retryAfterMs: 30_000 });
  });
  test('without a status the word rule decides, returns via text and the matched word [R4]', () => {
    assert.deepEqual(detectQuotaHold('Error: quota exceeded'), { hold: true, via: 'text', evidence: 'quota' });
    assert.deepEqual(detectQuotaHold('HTTP 429 Too Many Requests; retry-after: 120 s'), { hold: true, via: 'text', evidence: '429', retryAfterMs: 120_000 });
    assert.deepEqual(detectQuotaHold('all good'), { hold: false, via: 'text' });
    assert.deepEqual(detectQuotaHold(undefined), { hold: false, via: 'text' });
    assert.deepEqual(detectQuotaHold(''), { hold: false, via: 'text' });
  });
  test('the retry delay is read in milliseconds, seconds (the default) and minutes', () => {
    assert.equal(detectQuotaHold('retry after 250 ms').retryAfterMs, 250);
    assert.equal(detectQuotaHold('RETRY-AFTER: 250 MS').retryAfterMs, 250, 'the unit is read in any letter case');
    assert.equal(detectQuotaHold('retry after 30').retryAfterMs, 30_000);
    assert.equal(detectQuotaHold('retry after 30 sec').retryAfterMs, 30_000);
    assert.equal(detectQuotaHold('Retry-After: 2 min').retryAfterMs, 120_000);
    assert.equal(detectQuotaHold('retry after 3 minutes').retryAfterMs, 180_000);
    assert.equal(detectQuotaHold('quota exceeded').retryAfterMs, undefined);
  });
  test('a retry-after unit is read only as a whole word: milliseconds and minutes words, and seconds for a seconds word, no unit or any other word (T0-PARSE-GUARD-FOLLOWUPS) [R1]', () => {
    const delay = (unit: string) => detectQuotaHold(`retry after 30${unit}`).retryAfterMs;
    for (const unit of [' milliseconds', ' millisecond', ' millis', ' msecs', ' msec', ' ms', 'ms', 'milliseconds', ' MILLISECONDS', ' Msec', ' ms.', ' ms)', ' ms and more']) assert.equal(delay(unit), 30, `30${unit}`);
    for (const unit of [' m', ' min', ' mins', ' minute', ' minutes', 'min', 'm', ' Minutes', ' MIN', ' minutes;', ' m,']) assert.equal(delay(unit), 1_800_000, `30${unit}`);
    for (const unit of [' s', ' sec', ' secs', ' second', ' seconds', 's', '', ' ', ' hours', ' h', 'h', 'hours', 'x', ' msx', ' minx', ' millisecondsx', ' mins2', ' m5', ' ms5', ' secondsx', ' mé', ' msé', ' mn', ' millisec']) assert.equal(delay(unit), 30_000, `30${unit}`);
  });
  test('docs/OPERATIONS.md states how the word rule reads a retry-after unit (T0-PARSE-GUARD-FOLLOWUPS) [R6]', () => {
    const operations = readFileSync(path.join(import.meta.dirname, '..', '..', 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const sentence = 'The word rule reads the delay of a `retry after <n>` in the text with its unit as a whole word in any letter case (card T0-PARSE-GUARD-FOLLOWUPS): `ms`, `msec`, `msecs`, `millis`, `millisecond` and `milliseconds` are milliseconds, `m`, `min`, `mins`, `minute` and `minutes` are minutes, and a seconds word, no unit or any other word is seconds, so `retry after 30 milliseconds` waits 30 ms where it used to wait 30 minutes.';
    assert.ok(operations.includes(sentence.replace(' where it used to wait 30 minutes.', '.')), 'docs/OPERATIONS.md states the rule without its past clause');
    assert.ok(archive().includes(sentence), `docs/archive/operations-review-history.md keeps: ${sentence}`);
  });
});

describe('the six items of issue #45, decided (T1-PARSE-GUARD acceptance 7)', () => {
  test('#45.1: an all-capitals word with a lowercase suffix is cut before its last capital and never holds', () => {
    assert.equal(holds('QUOTAs'), false);
    assert.equal(holds('RATE LIMITed'), false);
    assert.equal(holds('QUOTAS'), true, 'the all-capitals plural still holds');
    assert.equal(holds('RATE LIMITED'), true);
  });
  test('#45.2: camelCase identifiers hold on the output of a process that did not exit 0, and not on the stdout of one that exited 0', () => {
    for (const id of ['retryAfterMs', 'usageLimit', 'tooManyRequests']) {
      assert.equal(holds(quotaOutput({ exitCode: 1, stdout: `{"${id}": 1}`, stderr: '' })), true, `${id} on a failed process`);
      assert.equal(holds(quotaOutput({ exitCode: 0, stdout: `{"${id}": 1}`, stderr: '' })), false, `${id} on the answer of a process that exited 0`);
    }
  });
  test('#45.3: a review that timed out with a quota message on stderr stays a timeout no-verdict round, never a hold', () => {
    const r = classifyPreReview(undefined, { exitCode: null, timedOut: true, stdout: '', stderr: 'Error: 429 Too Many Requests, quota exceeded' });
    assert.equal(r.outcome, 'no-verdict');
    assert.equal(r.runStatus, 'timeout');
  });
  test('#45.4: a letter or digit of any script next to the word joins it', () => {
    for (const text of ['quotaé', 'équota', 'É429', '429É', 'ÉQUOTA', 'quota²', 'Ωoverloaded', 'quota٣']) assert.equal(holds(text), false, text);
    for (const text of ['quota é', 'quotaÉxceeded', 'éQuota', 'ÉQuota', '«quota»', 'quota…']) assert.equal(holds(text), true, text);
  });
  test('#45.5: 429TooManyRequests does not hold: a digit before a capital joins the words', () => {
    assert.equal(holds('429TooManyRequests'), false);
    assert.equal(holds('429 TooManyRequests'), true);
  });
  test('#45.6: 429s holds, and names 429s as the word', () => {
    assert.deepEqual(detectQuotaHold('seeing 429s from the API'), { hold: true, via: 'text', evidence: '429s' });
  });
});

describe('the merged word rule against the rules it replaces (T1-PARSE-GUARD hygiene)', () => {
  test('against the review-policy rule: only a non-ASCII letter or digit next to the word changes the outcome', () => {
    for (const text of ['équotas', 'rate limité', 'É429S', 'usage limits²', 'ÉRETRY-AFTER', 'too_many_requestsé', 'CAPACITYÉ']) assert.equal(holds(text), false, text);
    for (const text of ['insufficient_quota', 'RATE_LIMIT_EXCEEDED', 'rateLimitExceeded', 'RateLimitError', 'APIQuotaExceeded', 'QuotaExceeded', '429s', 'rate-limited', 'overloaded_error']) assert.equal(holds(text), true, text);
  });
  test('against the claude-code substring rule: a word inside a longer word, a separator other than space, hyphen or _ and an all-capitals suffix no longer hold', () => {
    for (const text of ['Quotation', 'subquota', 'HTTP429', 'E429', 'commit 1429abf', 'quotaexceeded', 'rate limitation', 'usage limitation', 'rate.limit', 'rate/limit', 'rate:limit', 'QUOTAed', 'API429Error']) assert.equal(holds(text), false, text);
  });
  test('against the claude-code substring rule: the phrases it never had and the camelCase and _ forms of usage limit now hold', () => {
    for (const text of ['overloaded_error', 'Overloaded', 'at capacity', 'too many requests', 'TooManyRequests', 'retry after 30', 'retryAfter', 'usageLimit', 'usage_limit', 'USAGE_LIMIT']) assert.equal(holds(text), true, text);
  });
});

describe('one module owns every quota matcher (T1-PARSE-GUARD acceptance 8)', () => {
  /**
   * A quota word as a matcher would write it: in a regular expression literal, in a string that carries regular expression
   * syntax (`?`, `[`, a backslash), or as the status 429 or 529.
   */
  const QUOTA_WORD = /quota|rate.{0,6}limit|usage.{0,6}limit|429|529|too.{0,6}many|overloaded|capacity|retry.{0,6}after/i;
  const REGEX_SYNTAX = /[?[\\]/;
  /** CI log classes are out of scope (card non_goals; plan finding F5): `ci-policy.ts` reads a CI log, never a provider. */
  const EXEMPT = ['core/parse-guard.ts', 'core/ci-policy.ts'];
  function matchers(file: string): string[] {
    const sf = ts.createSourceFile(file, source(file), ts.ScriptTarget.Latest, true);
    const found: string[] = [];
    const visit = (node: ts.Node): void => {
      const at = `${file}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}`;
      if (ts.isRegularExpressionLiteral(node) && QUOTA_WORD.test(node.text)) found.push(`${at} ${node.text}`);
      else if (ts.isNumericLiteral(node) && (node.text === '429' || node.text === '529')) found.push(`${at} ${node.text}`);
      else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateLiteralToken(node)) && QUOTA_WORD.test(node.text) && REGEX_SYNTAX.test(node.text)) found.push(`${at} '${node.text}'`);
      ts.forEachChild(node, visit);
    };
    visit(sf);
    return found;
  }

  test('the scan finds the matchers of src/core/parse-guard.ts itself, so it can see one [R5]', () => {
    assert.ok(matchers('core/parse-guard.ts').length >= 2, matchers('core/parse-guard.ts').join(' | '));
  });
  test('no src/ file outside src/core/parse-guard.ts carries a quota word pattern or a quota status [R5]', () => {
    const found = SOURCES.filter((f) => !EXEMPT.includes(f)).flatMap(matchers);
    assert.deepEqual(found, [], `quota matchers outside src/core/parse-guard.ts: ${found.join(' | ')}`);
  });
  test('src/core/parse-guard.ts is at most 30 lines [R5] [R6]', () => {
    const lines = source('core/parse-guard.ts').replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').length;
    assert.ok(lines <= 30, `src/core/parse-guard.ts has ${lines} lines`);
  });
});

describe('a billing state holds (T0-R2-BILLING-HOLD, issue #92)', () => {
  /** The stderr the DeepSeek CLI printed on the three round-3 angles of issue #92, one request id each. */
  const RECEIPTS = ['1d3badb9-fdf0-4164-998c-5e841344d9ab', '85406a0c-3ea7-43fb-869c-89f032df1c09', 'e1f8c686-3ba1-4d72-bbba-204d56dbd462'].map(
    (id) => `ERROR 402: {"error":{"message":"Insufficient Balance (request_id: ${id})","type":"unknown_error","param":null,"code":"invalid_request_error"}}\n`,
  );
  test('the word rule holds on insufficient balance and payment required in every spelling the separators split, naming the word as matched [R1]', () => {
    const held: Array<[string, string]> = [
      ['Insufficient Balance', 'Insufficient Balance'],
      ['insufficient balance', 'insufficient balance'],
      ['INSUFFICIENT BALANCE', 'INSUFFICIENT BALANCE'],
      ['INSUFFICIENT_BALANCE', 'INSUFFICIENT BALANCE'],
      ['insufficientBalance', 'insufficient Balance'],
      ['InsufficientBalance', 'Insufficient Balance'],
      ['insufficient-balance', 'insufficient-balance'],
      ['insufficient balances', 'insufficient balances'],
      ['insufficientbalance', 'insufficientbalance'],
      ['INSUFFICIENTBALANCE', 'INSUFFICIENTBALANCE'],
      ['Payment Required', 'Payment Required'],
      ['payment_required', 'payment required'],
      ['PaymentRequired', 'Payment Required'],
      ['payment-required', 'payment-required'],
      ['paymentrequired', 'paymentrequired'],
      ['PAYMENTREQUIRED', 'PAYMENTREQUIRED'],
      ['HTTP 402 Payment Required', 'Payment Required'],
    ];
    for (const [text, word] of held) assert.deepEqual(detectQuotaHold(text), { hold: true, via: 'text', evidence: word }, text);
    for (const text of ['402', 'Error 402', 'sufficient balance', 'insufficient balancé', 'xinsufficient balance', 'insufficient balance2', 'payment requiredé', 'payments required', 'balance insufficient']) {
      assert.deepEqual(detectQuotaHold(text), { hold: false, via: 'text' }, text);
    }
    assert.deepEqual(detectQuotaHold('Insufficient Balance', 402), { hold: false, via: 'structured', evidence: 'status 402' }, 'a status of 402 decides alone and does not hold');
  });
  test('the three round-3 receipts of issue #92 read as a quota hold that names Insufficient Balance, with no retry delay [R2]', () => {
    assert.equal(RECEIPTS.length, 3);
    for (const stderr of RECEIPTS) {
      assert.deepEqual(classifyPreReview(undefined, { exitCode: 1, timedOut: false, stdout: '', stderr }), { outcome: 'quota-hold', runStatus: 'tool_error', reasons: ['via text: Insufficient Balance'], retryAfterMs: undefined }, stderr);
    }
  });
  test('docs/OPERATIONS.md and the CHANGELOG Unreleased section state the billing hold [R3]', () => {
    const read = (...parts: string[]) => readFileSync(path.join(import.meta.dirname, '..', '..', ...parts), 'utf8').replace(/\r\n/g, '\n');
    const sentence = 'The word rule also holds on a billing state, `insufficient balance` and `payment required` in the spellings the separators split (card T0-R2-BILLING-HOLD): a reviewer whose account has no balance, such as the DeepSeek CLI answering `ERROR 402: ... Insufficient Balance`, is a quota hold with `via text: Insufficient Balance` in its reasons, so the R2 gate waits and spends neither a round nor the no-verdict retry, where the round used to be a `tool_error` no-verdict round (issue #92); a bare `402` and a status of 402 do not hold.';
    assert.ok(read('docs', 'OPERATIONS.md').includes(sentence.replace('(card T0-R2-BILLING-HOLD)', '(card T0-R2-BILLING-HOLD, issue #92)').replace(', where the round used to be a `tool_error` no-verdict round (issue #92)', '')), 'docs/OPERATIONS.md states the rule without its past clause');
    assert.ok(archive().includes(sentence), `docs/archive/operations-review-history.md keeps: ${sentence}`);
    const changelog = read('CHANGELOG.md');
    const unreleased = changelogSince010(changelog);
    const entry = '- Billing hold, card T0-R2-BILLING-HOLD (issue #92): the quota word rule holds on `insufficient balance` and `payment required`, so a reviewer whose account has no balance (the DeepSeek CLI answering `ERROR 402: ... Insufficient Balance`) is a quota hold that names the billing word and spends neither an R2 round nor the no-verdict retry; it used to be a `tool_error` no-verdict round.';
    assert.ok(unreleased.includes(entry), `CHANGELOG.md Unreleased states: ${entry}`);
  });
});

describe('the Claude CLI model-limit message holds (T0-CLI-LIMIT-HOLD, issue 385)', () => {
  /** The stdout of the Claude CLI at its Fable limit in the stage 1 panel arm of goal review-panel, exit code 1 (issue 385). */
  const STDOUT = "You've hit your Fable limit · resets 1pm (Pacific/Auckland). Switch to another model, or manage usage credits at https://claude.ai/settings/usage?from=cc_cli_limit_message, to continue.\n";
  test('hit your <one to three words> limit holds and names the phrase; more words, a joined letter or no your does not hold [R1] [R2]', () => {
    const held: Array<[string, string]> = [
      ["You've hit your Fable limit", 'hit your Fable limit'],
      ["You've hit your Opus limit · resets 5am", 'hit your Opus limit'],
      ["you've hit your weekly limit", 'hit your weekly limit'],
      ['You have hit your session limit', 'hit your session limit'],
      ["You've hit your Claude Opus 5.5 limit", 'hit your Claude Opus 5.5 limit'],
      ['YOU HAVE HIT YOUR DAILY LIMITS', 'HIT YOUR DAILY LIMITS'],
      ['hit your Claude OpUs 5.5 limit', 'hit your Claude OpUs 5.5 limit'],
      ['hit your FaBlE limit', 'hit your FaBlE limit'],
      ['hit your usage limit', 'hit your usage limit'],
      ['hit your capacity limit', 'hit your capacity limit'],
      ['rate limited: you have hit your Fable limit', 'hit your Fable limit'],
    ];
    for (const [text, phrase] of held) assert.deepEqual(detectQuotaHold(text), { hold: true, via: 'text', evidence: phrase }, text);
    for (const text of ['you hit your one two three four limit', 'you hit your Fable limitless plan', 'you hit the limit', 'whit your Fable limit', 'hit your Fable limit2', 'hit your Fable limitLess', 'hitYour Fable limit', 'hit_your Fable limit']) {
      assert.deepEqual(detectQuotaHold(text), { hold: false, via: 'text' }, text);
    }
    assert.deepEqual(detectQuotaHold("You've hit your Fable limit", 500), { hold: false, via: 'structured', evidence: 'status 500' }, 'a status decides alone');
  });
  test('the issue 385 receipt is a quota hold via text with no retry delay, on the R2/R3 command path too; the same stdout from a process that exited 0 is not [R3]', () => {
    assert.deepEqual(detectQuotaHold(quotaOutput({ exitCode: 1, stdout: STDOUT, stderr: '' })), { hold: true, via: 'text', evidence: 'hit your Fable limit' });
    assert.deepEqual(classifyPreReview(undefined, { exitCode: 1, timedOut: false, stdout: STDOUT, stderr: '' }), { outcome: 'quota-hold', runStatus: 'tool_error', reasons: ['via text: hit your Fable limit'], retryAfterMs: undefined });
    assert.deepEqual(detectQuotaHold(quotaOutput({ exitCode: 0, stdout: STDOUT, stderr: '' })), { hold: false, via: 'text' });
  });
  test('docs/OPERATIONS.md names the hit your <name> limit phrase and issue 385 [R4]', () => {
    const ops = readFileSync(path.join(import.meta.dirname, '..', '..', 'docs', 'OPERATIONS.md'), 'utf8').replace(/\r\n/g, '\n');
    const sentence = ops.split('\n').find((line) => line.includes('`hit your <name> limit`'));
    assert.ok(sentence, 'docs/OPERATIONS.md names `hit your <name> limit`');
    assert.match(sentence, /issue 385/);
    const old = "The word rule also holds on the phrase `hit your <name> limit`, with one to three words as the name, `limit` or `limits` at its end and no letter or digit joined to either end (card T0-CLI-LIMIT-HOLD): the Claude CLI at a model limit exits 1 with `You've hit your Fable limit · resets 1pm (Pacific/Auckland). ...` on stdout, and that review is a quota hold with `via text: hit your Fable limit` in its reasons, where it was a `tool_error` no-verdict review that spent the no-verdict retry (issue 385).";
    assert.ok(sentence.includes(old.replace('(card T0-CLI-LIMIT-HOLD)', '(card T0-CLI-LIMIT-HOLD, issue 385)').replace(', where it was a `tool_error` no-verdict review that spent the no-verdict retry (issue 385).', '.')), 'docs/OPERATIONS.md states the rule without its past clause');
    assert.ok(archive().includes(old), `docs/archive/operations-review-history.md keeps: ${old}`);
  });
});
