import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GhProbe } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecOptions, type ExecReceipt } from '../../src/probes/exec.ts';

/** The form `gh api -i` prints: a status line with LF, the headers and a blank line with CRLF, then the body. Every value is invented. */
const DATE = 'Fri, 01 Jan 2027 09:00:00 GMT';
const LIMITS = { date: DATE, 'retry-after': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798794000' };
const HEADERS = ['Content-Type: application/json; charset=utf-8', `Date: ${DATE}`, 'Retry-After: 60', 'Set-Cookie: sid=invented-cookie', 'X-Bare:', 'X-Empty: ', 'X-Ratelimit-Remaining: 0', 'X-Ratelimit-Reset: 1798794000', 'X-Unknown: invented-unknown'];
const output = ({ status = 'HTTP/2.0 200 OK', headers = HEADERS, body = 'alice\n' } = {}) => `${status}\n${headers.map((h) => `${h}\r\n`).join('')}\r\n${body}`;
const SECOND = [/* line start */ 'alice\n', /* after a brace */ 'alice\n{}', /* after text */ 'alice\ntext', /* in a header-like line */ 'alice\nX-Trace: {}'].flatMap((before) => ['\n', '\r\n'].map((end) => [`${before}HTTP/2.0 403 Forbidden${end}`, `Retry-After: 9${end}`, end] as const));
const OK = { login: 'alice', http: { status: 200, headers: LIMITS } };
const NO_LOGIN = { login: undefined, unavailable: 'gh api user exit 0 with no login' };
const STDERR = '< Set-Cookie: sid=invented-cookie\n< X-Unknown: invented-unknown\ngh: invented-message (HTTP 403)';
const FAILED = { login: undefined, unavailable: 'gh api user exit 1' };

function probe(answer: Partial<ExecReceipt>) {
  const calls: Array<{ key: string; options?: ExecOptions }> = [];
  return { calls, gh: new GhProbe((command, args, options) => {
    calls.push({ key: [command, ...args].join(' '), options });
    return scriptedRunner({ gh: answer })(command, args, options);
  }) };
}
const read = (stdout: string, rest: Partial<ExecReceipt> = {}) => probe({ stdout, ...rest }).gh.account('wt', true);

test('acceptance 1: a request for headers is one call with the directory, the 60 s limit and the two emptied token variables', () => {
  const { gh, calls } = probe({ stdout: output() });
  assert.deepEqual(gh.account('wt', true), OK);
  assert.deepEqual(calls, [{ key: 'gh api user -q .login -i', options: { cwd: 'wt', timeoutMs: 60_000, env: { ...process.env, GH_TOKEN: '', GITHUB_TOKEN: '' } } }]);
});

test('acceptance 2: each form of one response gives the login alone, the status and the four values', () => {
  const forms = [
    output(), output().replaceAll('\r\n', '\n'), output().replace(/\r?\n/g, '\r\n'), output({ status: 'HTTP/1.1 200 OK' }), output({ status: 'HTTP/2.0 200' }), output({ body: 'alice' }), output({ headers: HEADERS.map((h) => h.replace(/^[^:]+/, (name) => name.toUpperCase())) }), output({ headers: [...HEADERS, 'retry-after: 60'] }), ...[1, 2].map((more) => output({ headers: HEADERS.map((h) => (/^(Date|Retry|X-R)/.test(h) ? h + `, ${h.slice(h.indexOf(':') + 2)}`.repeat(more) : h)) })), output({ headers: [...HEADERS, 'retry-after:60 \t'] }), output({ body: 'alice\nRetry-After: 9\nX-Ratelimit-Remaining: 9\n\nDate: 9\n' }), output({ body: 'alice\nX-Protocol: HTTP/2.0\nX-Via: HTTP/2.0 403 Forbidden\nHTTP/2.0: 9\n' }), ...SECOND.flatMap(([line, header]) => [line, line + header].map((body) => output({ body }))),
    ...['HTTP/2.0 4030\nDate: 9', 'X-Trace: HTTP/2.0 000', 'X-Trace: HTTP/2.0 099', 'X-Trace: HTTP/2.0 600', 'HTTP/2.0 40\nDate: 9', 'HTTP/x 403\nDate: 9', 'X-Trace: HTTP/... 403\nVia: proxy', 'HTTP/2.0 403\nbad(name: 9', 'HTTP/2.0 403\nplain text'].map((near) => output({ body: `alice\n${near}\n\n` })),
    ...['X-Unknown: a\u2028b', 'X-Unknown: a\u2029b'].map((line) => output({ headers: [...HEADERS, line] })),
  ];
  for (const stdout of forms) assert.deepEqual([read(stdout), read(stdout, { exitCode: 1 })], [OK, { ...FAILED, http: OK.http }], JSON.stringify(stdout));
  for (const value of [DATE, `${DATE}, ${DATE}`]) assert.deepEqual(read(output({ headers: [`Retry-After: ${value}`] })), { login: 'alice', http: { status: 200, headers: { 'retry-after': DATE } } });
  for (const body of ['{"message":"invented-message"}', 'alice\n', '']) assert.deepEqual(read(output({ status: 'HTTP/2.0 403 Forbidden', body }), { exitCode: 1, stderr: STDERR }), { ...FAILED, http: { status: 403, headers: LIMITS } }, body);
});

test('acceptance 3: a second block, a contradicting or malformed value, a broken block and a blank login give no login and no header value', () => {
  const other = (line: string) => output({ headers: [...HEADERS.filter((h) => !h.startsWith(line.split(':')[0]!)), line] });
  const refused = [
    output() + output(), output({ body: '{}' }) + output(), output() + output({ status: 'HTTP/3 200' }), output({ body: 'alice' }) + output(), ...SECOND.flatMap(([line, header, end]) => [line + header + end, line + end, line + end + header].map((body) => output({ body }))), ...['HTTP/2.0 100', 'HTTP/2.0 599'].map((line) => output({ body: `alice\n${line}\n\n` })), `HTTP/1.1 100 Continue\r\n\r\n${output()}`, 'HTTP/1.1 100 Continue\r\n\r\nalice\n', output({ headers: [...HEADERS, 'HTTP/2.0 403 Forbidden'] }),
    ...['Date: Sat, 02 Jan 2027 09:00:00 GMT', 'retry-after: 61', 'x-ratelimit-remaining: 1', 'X-RATELIMIT-RESET: 1798794001'].map((line) => output({ headers: [...HEADERS, line] })),
    ...['Date: 2027-01-01', 'Date: Invalid Date', 'Date: Sat, 01 Jan 2027 09:00:00 GMT', 'Date: Sat, 01 Jan 10000 00:00:00 GMT', 'Retry-After: Sat, 01 Jan 10000 00:00:00 GMT', 'Retry-After: 60, 61', 'Retry-After: 60, 60, 61', 'Retry-After: 60, ', 'Retry-After: 60,60', 'Retry-After: 60 60', 'Retry-After: 60,  60', 'Retry-After: 60,\t60', 'Retry-After: 60 , 60', 'Retry-After: 60\t, 60', 'Retry-After: 60,, 60', 'Retry-After: 60; 60', `Retry-After: 60, ${DATE}`, 'X-Ratelimit-Remaining: 0, 1', 'X-Ratelimit-Reset: 1798794000, 1798794001', `Date: ${DATE}, Sat, 02 Jan 2027 09:00:00 GMT`, 'Retry-After: -1', 'Retry-After:', 'X-Ratelimit-Remaining: 0x', 'X-Ratelimit-Reset: 1e9', 'X-Ratelimit-Reset: 1234567890123456', 'X-Ratelimit-Reset: 5\rX-Other: 1'].map(other),
    ...['no header', '\u001b[1;34mDate\u001b[m: x', ' folded: 1'].map(other), output().replace('\r\n\r\n', '\r\n  \r\n'), output().replace(/\r?\n/g, '\r'), output({ body: '' }).slice(0, -2),
    output({ status: 'HTTP/2.0 2000 OK' }), `gh: text\n${output()}`, 'alice\n', '',
  ];
  for (const stdout of refused) assert.deepEqual([read(stdout), read(stdout, { exitCode: 1 })], [NO_LOGIN, FAILED], JSON.stringify(stdout));
  for (const body of ['', '\n', '  \n', '\nalice\n', 'alice extra\n', 'alice\rextra\n', 'Retry-After: 9\n']) assert.deepEqual(read(output({ body })), NO_LOGIN, JSON.stringify(body));
  assert.deepEqual(read(output(), { timedOut: true }), { login: undefined, unavailable: 'gh api user timed out after 60000 ms' });
});

test('acceptance 4: only the request for headers changes the command and the result', () => {
  const { gh, calls } = probe({ stdout: ' alice b \n' });
  assert.deepEqual([gh.login('wt'), gh.account('wt'), gh.account('wt', true)], ['alice b', { login: 'alice b' }, NO_LOGIN]);
  assert.deepEqual(calls.map((c) => c.key), ['gh api user -q .login', 'gh api user -q .login', 'gh api user -q .login -i']);
  assert.deepEqual(probe({ exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' }).gh.account('wt'), { login: undefined, unavailable: 'gh api user exit 1: gh: Server Error (HTTP 502)' });
});

test('acceptance 5: no returned field holds another header, a cookie or text of the response', () => {
  const results = [read(output()), read(output({ status: 'HTTP/2.0 403 Forbidden', body: 'invented-message' }), { exitCode: 1, stderr: STDERR }), read(output() + output(), { stderr: STDERR })];
  assert.deepEqual(results.map((r) => r.http?.status), [200, 403, undefined]);
  assert.doesNotMatch(JSON.stringify(results), /invented|cookie|unknown|content-type|x-bare|x-empty/i);
});

/** A failed lookup as gh 2.87.0 prints it: the response on stdout and, on stderr, `gh: <message> (HTTP <status>)`, or `gh: HTTP <status>` without a message. */
const fail = (status: number, message: string | undefined, headers: string[], rest: Partial<ExecReceipt> = {}) =>
  read(output({ status: `HTTP/2.0 ${status} X`, headers, body: '{}' }), { exitCode: 1, stderr: message === undefined ? `gh: HTTP ${status}\n` : `gh: ${message} (HTTP ${status})\n`, ...rest });
const PRIMARY = 'API rate limit exceeded for user ID 1. If you reach out to GitHub Support for help, please include the request ID A:1';
const SECONDARY = 'You have exceeded a secondary rate limit. Please wait a few minutes before you try again.';
const DENIED = 'Resource not accessible by personal access token';
const [NONE, LEFT, RETRY, RESET] = ['X-Ratelimit-Remaining: 0', 'X-Ratelimit-Remaining: 4896', 'Retry-After: 60', 'X-Ratelimit-Reset: 1798794000'];

test('T0-GH-ACCOUNT-LIMIT acceptance 1: only the three listed forms of the gh line and a 429 name a request limit', () => {
  const rows: Array<[limit: string | undefined, status: number, message: string | undefined, headers: string[]]> = [
    ['primary', 403, PRIMARY, [NONE, RESET]], ['primary', 403, PRIMARY, []], ['primary', 429, PRIMARY, [NONE]], ['primary', 403, undefined, [NONE]], ['primary', 429, undefined, [NONE, RETRY]],
    ['secondary', 403, SECONDARY, [LEFT, RETRY]], ['secondary', 403, SECONDARY, [LEFT, RESET]], ['secondary', 429, SECONDARY, [NONE]],
    ['unspecified', 403, undefined, [LEFT, RETRY]], ['unspecified', 403, undefined, [`Retry-After: ${DATE}`]], ['unspecified', 429, undefined, []], ['unspecified', 429, 'Slow down', [NONE]],
    [undefined, 403, DENIED, [LEFT, RESET]], [undefined, 403, DENIED, [NONE, RETRY]], [undefined, 403, undefined, [LEFT, RESET]], [undefined, 403, undefined, ['Retry-After: 0']], [undefined, 403, undefined, []],
    [undefined, 403, `${DENIED}: ${PRIMARY}`, [NONE]], [undefined, 403, 'see HTTP 429', [RETRY]], [undefined, 502, PRIMARY, [NONE, RETRY]], [undefined, 503, undefined, [RETRY]], [undefined, 529, undefined, [NONE, RETRY]],
  ];
  for (const [limit, status, message, headers] of rows) {
    const r = fail(status, message, headers);
    assert.deepEqual([r.limit, 'limit' in r, r.unavailable, r.http?.status], [limit, limit !== undefined, 'gh api user exit 1', status], JSON.stringify([status, message, headers]));
  }
  const lines: Array<[string | undefined, string]> = [['primary', `* Request\r\ngh: ${PRIMARY} (HTTP 403)\r\ngh: a second line\r\n`], [undefined, `gh: ${DENIED} (HTTP 403)\ngh: ${PRIMARY} (HTTP 403)\n`], [undefined, `gh: ${PRIMARY} (HTTP 429)\n`], [undefined, `gh: ${PRIMARY}\nmore (HTTP 403)\n`], ['primary', `x gh: ${DENIED} (HTTP 403)\ngh: ${PRIMARY} (HTTP 403)\n`], [undefined, ''],
    ['primary', `gh:x\ngh: ${PRIMARY} (HTTP 403)\n`], ['primary', `gh: ${PRIMARY}\u2028more\u2029(HTTP 1) (HTTP 403)\n`], [undefined, `gh: ${PRIMARY} (HTTP 403) more\n`], [undefined, `gh: ${PRIMARY}(HTTP 403)\n`], [undefined, `gh: ${PRIMARY.toLowerCase()} (HTTP 403)\n`], [undefined, `gh: ${SECONDARY} (HTTP 403)\u2028\n`],
    ...['gh: HTTP 429', 'gh: HTTP 403 ', 'gh: HTTP 403 more', 'gh: (HTTP 403)', 'HTTP 403', 'gh:HTTP 403', 'gh: http 403'].map((line): [undefined, string] => [undefined, `${line}\n`])];
  for (const [limit, stderr] of lines) assert.equal(fail(403, '', [NONE, RETRY], { stderr }).limit, limit, JSON.stringify(stderr));
  for (const [limit, status, line] of [['primary', 403, PRIMARY], ['secondary', 403, SECONDARY], ['unspecified', 429, 'Slow down'], [undefined, 403, DENIED]] as const) assert.deepEqual(fail(status, '', [], { stderr: `gh: ${line} (HTTP ${status})\ngh: Bad credentials (HTTP 401)\n` }), { ...FAILED, http: { status, headers: {} }, ...(limit && { limit }) });
  assert.deepEqual(fail(429, '', [], { stderr: 'gh: Bad credentials (HTTP 401)\n' }), { login: undefined, http: { status: 429, headers: {} }, limit: 'unspecified' });
});

test('T0-GH-ACCOUNT-LIMIT acceptance 2: a rejected token, a timeout, an unread response and a call without headers name no limit', () => {
  for (const r of [fail(403, PRIMARY, [NONE], { exitCode: 4 }), fail(403, PRIMARY, [NONE], { exitCode: 4, timedOut: true }), fail(401, 'Bad credentials', [RETRY]), fail(401, undefined, [NONE]), read('', { exitCode: 1, stderr: 'gh: a\ngh: Bad credentials (HTTP 401)' }), fail(403, '', [NONE, RETRY], { stderr: 'gh: Bad credentials (HTTP 401)\n' })]) assert.deepEqual([r.login, 'unavailable' in r, 'limit' in r], [undefined, false, false]);
  const stderr = `gh: ${PRIMARY} (HTTP 403)`, refused = output({ status: 'HTTP/2.0 403 X', headers: [NONE] });
  for (const r of [fail(403, PRIMARY, [NONE], { timedOut: true }), fail(403, PRIMARY, [NONE], { exitCode: null }), fail(403, PRIMARY, [NONE], { exitCode: 2 }), fail(401, 'Bad credentials', [NONE], { exitCode: 2 }), read(refused + refused, { exitCode: 1, stderr }), probe({ exitCode: 1, stderr }).gh.account('wt')]) assert.deepEqual([typeof r.unavailable, 'limit' in r], ['string', false]);
  assert.doesNotMatch(JSON.stringify(fail(403, PRIMARY, [NONE])), /exceeded|Support/);
});
