// Card T0-REVIEWER-ENV-NAMES: which variables of the process environment a reviewer process receives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewerEnv } from '../../src/review/pre-review.ts';

const kept = (base: NodeJS.ProcessEnv, platform: NodeJS.Platform = 'linux') => Object.keys(reviewerEnv(base, platform)).filter((k) => Object.hasOwn(base, k)).sort();
const all = (names: string[], value = 'v') => Object.fromEntries(names.map((n) => [n, value]));

test('T0-REVIEWER-ENV-NAMES acceptance 1: a variable whose name says it holds a secret, or whose value is a URL with a password, does not reach a reviewer [R1]', () => {
  const secret = ['GITHUB_TOKEN', 'gh_token', 'GITHUB_PAT', 'NPM_CONFIG__AUTH', 'npm_config_//registry.example/:_authToken', 'DEPLOY_SECRET', 'PGPASSWORD', 'MYSQL_PWD', 'DB_PASS', 'SSH_PASSPHRASE',
    'STRIPE_KEY', 'SERVICE_APIKEY', 'SERVICE_API_KEYS', 'DB_CONNECTIONSTRING', 'SSH_PRIVATE_KEY', 'DATABASE_URL', 'AZURE_STORAGE_CONNECTION_STRING', 'SENTRY_DSN', 'CI_JOB_JWT', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'GOOGLE_APPLICATION_CREDENTIALS',
    'MY_OPENAI_API_KEY', 'OPENAIX_API_KEY', 'MY_MAX_OUTPUT_TOKENS', 'MAX_OUTPUT_TOKENS_KEY', 'MY_GIT_CONFIG_KEY_0', 'GIT_CONFIG_KEY_0_OLD', 'PROXY_TOKEN'];
  for (const names of [secret, secret.map((n) => n.toUpperCase()), secret.map((n) => n.toLowerCase())]) assert.deepEqual(kept(all(names)), []);
  assert.deepEqual(kept({ REDIS_URL: 'redis://:made-up@host/0', MIRROR: 'https://me@mail.example:made-up@host/', MIRRORS: 'https://a/ https://u:made-up@host/', HOME: '/h' }), ['HOME']);
  const holds = ['{"url":"https://u:made-up@host/"}', '{"a":"https://u:made-up@host/","a":""}', String.raw`{"url":"https://u:made\"up@host/"}`, JSON.stringify({ a: JSON.stringify(['https://u:made"up@host/']) }), 'https://a:80,https://u:made-up@host/',
    'https://u:made"up@host/', "https://u:made',up@host/", "https://u':made-up@host/", '[mirror](https://u:made(-)up@host/)', 'https://:made-up@host/', 'https://me@x:made-up@host/',
    // The URL parser of Node reads these as a URL with a password too: http, https, ws, wss and ftp need no `//`, and take a backslash for a slash.
    'https:/u:made-up@host/', 'http:u:made-up@host/', 'HTTPS:///u:made-up@host/', String.raw`ws:\\u:made-up@host/`, String.raw`wss:\/u:made-up@host/`, 'ftp:/u:made-up@host/', String.raw`postgres://DOMAIN\u:made-up@host/`, ...['git+', 'a-', 'a.', 'a1', 'x'].map((p) => `${p}https://u:made\\up@host/`),
    // In a plain text only white space ends a URL, so these two read as a URL with a password.
    '<https://host:80><mailto:me@mail.example>', '"see https://host:80","c@d"'];
  for (const value of holds.flatMap((v) => [v, v.replaceAll('https://', 'redis://')])) assert.deepEqual(kept({ SETTINGS: value }), [], value);
  const git = { GIT_CONFIG_COUNT: '2', GIT_CONFIG_KEY_0: 'a.b', GIT_CONFIG_VALUE_0: 'c', GIT_CONFIG_KEY_1: 'remote.origin.url', GIT_CONFIG_VALUE_1: 'https://u:made-up@host/', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_VALUE_9_OLD: 'd', MY_GIT_CONFIG_COUNT: '1' };
  assert.deepEqual(kept(git), ['GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_VALUE_9_OLD', 'MY_GIT_CONFIG_COUNT'], 'git reads the numbered settings as a whole');
  assert.deepEqual(kept(Object.fromEntries(Object.entries(git).map(([k, v]) => [k.toLowerCase(), v])), 'win32'), ['git_config_nosystem', 'git_config_value_9_old', 'my_git_config_count']);
  const near = { ...git, GIT_CONFIG_VALUE_1: 'd', MY_GIT_CONFIG_VALUE_0: git.GIT_CONFIG_VALUE_1, GIT_CONFIG_VALUE_0_OLD: git.GIT_CONFIG_VALUE_1 };
  assert.deepEqual(kept(near), Object.keys(git).sort(), 'only a numbered setting takes the others with it');
});

test('T0-REVIEWER-ENV-NAMES acceptance 2: every other variable, the login of a reviewer and a proxy reach it [R2]', () => {
  const plain = ['PATH', 'PWD', 'OLDPWD', 'MY_PWD_DIR', 'HOME', 'APPDATA', 'SystemRoot', 'MONKEY', 'PATTERN', 'AUTHOR', 'COMPASS', 'SSH_AUTH_SOCK', 'AWS_PROFILE', 'MAX_THINKING_TOKENS', 'MAX_MCP_OUTPUT_TOKENS', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0'];
  const login = ['OPENAI_API_KEY', 'AZURE_OPENAI_API_KEY', 'CODEX_API_KEY', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN', 'DEEPSEEK_API_KEY', 'GEMINI_API_KEY'];
  assert.deepEqual(kept(all([...plain, ...login])), [...plain, ...login].sort());
  const urls = { HTTPS_PROXY: 'http://u:made-up@proxy:8080', npm_config_proxy: 'http://u:made-up@proxy:8080', OPENAI_BASE_URL: 'https://u:made-up@host/v1', HOME_PAGE: 'https://host:8080/a@b' };
  ['https://host/a:b@c', 'https://host?a:b@c', 'https://host#a:b@c', 'https://host a:b@c', 'https://host:80?a@b', 'https://host:80#a@b', 'https://host:80 a@b', 'https://u:@host/', 'https://u@host/'].flatMap((url) => [url, url.replace('https', 'redis')]).forEach((url, n) => Object.assign(urls, { [`PAGE_${n}`]: url }));
  assert.deepEqual(kept({ HOME: undefined }), ['HOME']);
  assert.deepEqual(kept(urls), Object.keys(urls).sort());
  const fields = ['{"url":"https://host:8080","email":"me@mail.example"}', '{"text":"see https://host:80","email":"me@mail.example"}', '{"https://host:80":"me@mail.example"}', JSON.stringify({ a: '["see https://host:80","c@d"]' }), '80', '80 https://host:80 c@d',
    'https:/host:80/a@b', 'redis://host:80/a@b', String.raw`https:\\host:80/a@b`, ...['http', 'https', 'ws', 'wss', 'ftp', 'file'].map((p) => `${p}://host:80\\@a\\b`), String.raw`HTTPS://host\a:b@c`, String.raw`file://C:\a\@b`, ...['git+', 'a-', 'a.', 'a1', 'x'].map((p) => `${p}https:/a:b@c`), 'https:me@host', 'mailto:a:b@host', 'git@host:me/a.git', String.raw`C:\Program Files\a@b;D:\https\bin;C:\c@d`, '/bin:/opt/https:/home/a@b'];
  for (const value of fields) assert.deepEqual(kept({ SETTINGS: value }), ['SETTINGS'], value);
});

test('T0-REVIEWER-ENV-NAMES acceptance 3: the AWS, Google and Azure variables stay only when Claude Code uses Bedrock, Vertex or Foundry [R3]', () => {
  const [aws, google, azure] = [['AWS_ACCESS_KEY_ID', 'AWS_BEARER_TOKEN_BEDROCK', 'AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN'], ['GOOGLE_APPLICATION_CREDENTIALS'], ['AZURE_CLIENT_SECRET']];
  const base = all([...aws, ...google, ...azure, 'MY_AWS_SECRET', 'MY_GOOGLE_SECRET', 'MY_AZURE_SECRET']);
  assert.deepEqual(kept({ ...base, CLAUDE_CODE_USE_BEDROCK: '1' }), [...aws, 'CLAUDE_CODE_USE_BEDROCK']);
  assert.deepEqual(kept({ ...base, CLAUDE_CODE_USE_VERTEX: '1' }), ['CLAUDE_CODE_USE_VERTEX', ...google]);
  assert.deepEqual(kept({ ...base, CLAUDE_CODE_USE_FOUNDRY: '1' }), [...azure, 'CLAUDE_CODE_USE_FOUNDRY']);
  assert.deepEqual(kept({ ...base, CLAUDE_CODE_USE_BEDROCK: '' }), ['CLAUDE_CODE_USE_BEDROCK']);
  assert.deepEqual(kept({ ...base, claude_code_use_bedrock: '1', aws_token: 'v' }, 'win32'), [...aws, 'aws_token', 'claude_code_use_bedrock']);
});
