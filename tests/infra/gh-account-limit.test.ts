import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GhProbe } from '../../src/probes/gh.ts';
import { scriptedRunner, type ExecOptions, type ExecReceipt } from '../../src/probes/exec.ts';

/** The form `gh api -i` prints: a status line with LF, sorted headers and a blank line with CRLF, then the body. Every value is invented. */
const DATE = 'Fri, 01 Jan 2027 09:00:00 GMT';
const LIMITS = { date: DATE, 'retry-after': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798794000' };
const HEADERS = ['Content-Type: application/json; charset=utf-8', `Date: ${DATE}`, 'Retry-After: 60', 'Set-Cookie: sid=invented-cookie', 'X-Empty: ', 'X-Ratelimit-Remaining: 0', 'X-Ratelimit-Reset: 1798794000', 'X-Unknown: invented-unknown'];
const output = ({ status = 'HTTP/2.0 200 OK', headers = HEADERS, body = 'alice\n' } = {}) => `${status}\n${headers.map((h) => `${h}\r\n`).join('')}\r\n${body}`;
const OK = { login: 'alice', http: { status: 200, headers: LIMITS } };

function probe(answer: Partial<ExecReceipt>) {
  const calls: Array<{ key: string; options: ExecOptions }> = [];
  const gh = new GhProbe((command, args, options = {}) => {
    const key = [command, ...args].join(' ');
    calls.push({ key, options });
    return scriptedRunner({ [key]: answer })(command, args, options);
  });
  return { gh, calls };
}
const read = (stdout: string, rest: Partial<ExecReceipt> = {}) => probe({ stdout, ...rest }).gh.account('wt', true);

test('acceptance 1: a request for headers is one call with the directory, the 60 s limit and the two emptied token variables', () => {
  const { gh, calls } = probe({ stdout: output() });
  assert.deepEqual(gh.account('wt', true), OK);
  assert.deepEqual(calls, [{ key: 'gh api user -q .login -i', options: { cwd: 'wt', timeoutMs: 60_000, env: { ...process.env, GH_TOKEN: '', GITHUB_TOKEN: '' } } }]);
});

test('acceptance 2: each form of one response gives the login alone, the status and the four values', () => {
  const forms = {
    LF: output().replaceAll('\r\n', '\n'),
    CRLF: output().replace(/\r?\n/g, '\r\n'),
    'HTTP/1.1': output({ status: 'HTTP/1.1 200 OK' }),
    'no reason phrase': output({ status: 'HTTP/2.0 200' }),
    'other letter cases': output({ headers: HEADERS.map((h) => h.replace(/^[^:]+/, (name) => name.toUpperCase())) }),
    'a header again with the same value': output({ headers: [...HEADERS, 'retry-after: 60'] }),
    'no final line feed': output({ body: 'alice' }),
    'header lines in the body': output({ body: 'alice\nRetry-After: 9\nX-Ratelimit-Remaining: 9\n\nDate: 9\n' }),
  };
  for (const [name, stdout] of Object.entries(forms)) assert.deepEqual(read(stdout), OK, name);
  assert.deepEqual(read(output({ headers: [`Retry-After: ${DATE}`] })), { login: 'alice', http: { status: 200, headers: { 'retry-after': DATE } } });
  const failed = { exitCode: 1, stderr: 'gh: invented-message (HTTP 403)' };
  const limited = { login: undefined, unavailable: 'gh api user exit 1', http: { status: 403, headers: LIMITS } };
  for (const body of ['{"message":"invented-message"}', 'alice\n', '']) assert.deepEqual(read(output({ status: 'HTTP/2.0 403 Forbidden', body }), failed), limited, body);
});

test('acceptance 3: a second block, a contradicting or malformed value, a broken block and a blank login give no login and no header value', () => {
  assert.deepEqual(read(output()), OK);
  const other = (line: string) => output({ headers: [...HEADERS.filter((h) => !h.startsWith(line.split(':')[0]!)), line] });
  const refused = [
    output() + output(), `HTTP/1.1 100 Continue\r\n\r\n${output()}`, 'HTTP/1.1 100 Continue\r\n\r\nalice\n', output({ headers: [...HEADERS, 'HTTP/2.0 403 Forbidden'] }),
    ...['Date: Sat, 02 Jan 2027 09:00:00 GMT', 'retry-after: 61', 'x-ratelimit-remaining: 1', 'X-RATELIMIT-RESET: 1798794001'].map((line) => output({ headers: [...HEADERS, line] })),
    ...['Date: 2027-01-01', 'Date: Invalid Date', 'Date: Sat, 01 Jan 2027 09:00:00 GMT', 'Retry-After: 60, 61', 'Retry-After: -1', 'Retry-After:', 'X-Ratelimit-Remaining: 0x', 'X-Ratelimit-Reset: 1e9', 'X-Ratelimit-Reset: 1234567890123456', 'X-Ratelimit-Reset: 5\rX-Other: 1'].map(other),
    other('no header'), other('\u001b[1;34mDate\u001b[m: x'), other(' folded: 1'), output().replace('\r\n\r\n', '\r\n  \r\n'), output().replace(/\r?\n/g, '\r'), output({ body: '' }).slice(0, -2),
    output({ status: 'HTTP/2.0 2000 OK' }), `gh: text\n${output()}`, 'alice\n', '',
  ];
  for (const stdout of refused) for (const exitCode of [0, 1]) {
    const unavailable = exitCode === 0 ? 'gh api user exit 0 with no login' : 'gh api user exit 1';
    assert.deepEqual(read(stdout, { exitCode }), { login: undefined, unavailable }, JSON.stringify({ stdout, exitCode }));
  }
  for (const body of ['', '\n', '  \n', '\nalice\n', 'alice extra\n', 'alice\rextra\n', 'Retry-After: 9\n']) assert.deepEqual(read(output({ body })), { login: undefined, unavailable: 'gh api user exit 0 with no login' }, JSON.stringify(body));
  assert.deepEqual(read(output(), { timedOut: true }), { login: undefined, unavailable: 'gh api user timed out after 60000 ms' });
});

test('acceptance 4: only the request for headers changes the command and the result', () => {
  const { gh, calls } = probe({ stdout: ' alice b \n' });
  assert.deepEqual([gh.login('wt'), gh.account('wt'), gh.account('wt', true).login], ['alice b', { login: 'alice b' }, undefined]);
  assert.deepEqual(calls.map((c) => c.key), ['gh api user -q .login', 'gh api user -q .login', 'gh api user -q .login -i']);
  const failed = { exitCode: 1, stderr: 'gh: Server Error (HTTP 502)' };
  assert.deepEqual(probe(failed).gh.account('wt'), { login: undefined, unavailable: 'gh api user exit 1: gh: Server Error (HTTP 502)' });
});

test('acceptance 5: no returned field holds another header, a cookie or text of the response', () => {
  const stderr = '< Set-Cookie: sid=invented-cookie\n< X-Unknown: invented-unknown\ngh: invented-message (HTTP 403)';
  const results = [read(output()), read(output({ status: 'HTTP/2.0 403 Forbidden', body: 'invented-message' }), { exitCode: 1, stderr }), read(output() + output(), { stderr })];
  assert.deepEqual(results.map((r) => r.http?.status), [200, 403, undefined]);
  assert.doesNotMatch(JSON.stringify(results), /invented|cookie|unknown|content-type|x-empty/i);
});
