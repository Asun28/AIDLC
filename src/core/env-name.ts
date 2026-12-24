/**
 * Card T0-ENV-CASE (issue 307): one variable of a caller-supplied environment object. Windows reads a variable in any letter
 * case, but a plain copy of an environment keeps each name as the environment block spells it (Git Bash spells SYSTEMROOT,
 * WINDIR and SYSTEMDRIVE), so on win32 every spelling counts. Pure: no I/O.
 */

/** The environment variables aidlc reads and sets, by key (card T0-ENV-NAMES-ONE); each site keeps its own precedence. */
export const ENV_NAMES = {
  session: 'AIDLC_SESSION',
  claudeSession: 'CLAUDE_CODE_SESSION_ID',
  stateDir: 'AIDLC_STATE_DIR',
  fixTask: 'AIDLC_FIX_TASK',
  releaseApproval: 'RELEASE_APPROVAL',
  releaseApprovalAlias: 'AIDLC_RELEASE_APPROVAL',
  targetEnv: 'AIDLC_TARGET_ENV',
  runNoShip: 'AIDLC_RUN_NO_SHIP',
} as const;

/**
 * The value of `name` in `env`, or undefined. On win32 every own key, enumerable or not, whose upper-case form equals the upper-case name is
 * considered, the exact spelling first and then the others in key order, and the first non-empty value wins; elsewhere only
 * the exact name is the variable. An empty value counts as missing on every platform.
 */
export function envValue(env: NodeJS.ProcessEnv, name: string, platform: NodeJS.Platform): string | undefined {
  if (platform !== 'win32') return env[name] || undefined;
  const upper = name.toUpperCase();
  const others = Object.getOwnPropertyNames(env).filter((k) => k !== name && k.toUpperCase() === upper);
  for (const k of Object.hasOwn(env, name) ? [name, ...others] : others) {
    if (env[k]) return env[k];
  }
  return undefined;
}

/** A variable name that says the value is a secret. */
const SECRET_NAME = /TOKEN|SECRET|PASSW|PASSPHRASE|CREDENTIAL|API_?KEY|DATABASE_URL|CONNECTION_?STRING|(?:^|_)(?:KEY|PAT|PASS|JWT|DSN)(?:_|$)|_(?:PWD|AUTH)$/i;
const CLOSING: Record<string, string> = { '"': '"', "'": "'", '`': '`', '<': '>', '(': ')', '[': ']', '{': '}' };
/** The names a reviewer keeps whatever they say: the logins of its model provider, the token limits of Claude Code, the keys of git settings and a proxy. */
const REVIEWER_KEEPS = /^(?:OPENAI|AZURE_OPENAI|CODEX|ANTHROPIC|CLAUDE|DEEPSEEK|GEMINI)_|^MAX_\w+_TOKENS$|^GIT_CONFIG_KEY_\d+$|PROXY$/i;

/** Whether the text holds a URL with a password. Each string of JSON is a text of its own. A URL right after a quote or a bracket ends at the closing one. */
function holdsUrlPassword(text: string): boolean {
  let strings: string[] | undefined;
  try {
    JSON.parse(text);
    strings = (text.match(/"(?:\\.|[^"\\])*"/g) ?? []).map((s) => JSON.parse(s) as string);
  } catch { /* not JSON: one text */ }
  if (strings) return strings.some(holdsUrlPassword);
  return [...text.matchAll(/(^|[^\w+.-])[\w+.-]*:\/\/(?=([^/?#\s]*))/g)].some(([, before, authority]) => /:.+@/.test(authority!.split(CLOSING[before!] ?? ' ')[0]!));
}

/**
 * A copy of `base` without the variables SECRET_NAME or holdsUrlPassword finds and REVIEWER_KEEPS does not. The AWS, Google
 * and Azure variables stay while the `CLAUDE_CODE_USE_` setting of that cloud has a value: they are then the login of Claude Code.
 * Git refuses a numbered setting with no value, so when one such value is left out, every numbered setting and their count go too.
 */
export function withoutSecrets(base: NodeJS.ProcessEnv = process.env, platform: NodeJS.Platform = process.platform): NodeJS.ProcessEnv {
  const cloud = [['AWS_', 'CLAUDE_CODE_USE_BEDROCK'], ['GOOGLE_', 'CLAUDE_CODE_USE_VERTEX'], ['AZURE_', 'CLAUDE_CODE_USE_FOUNDRY']].flatMap(([prefix, use]) => (envValue(base, use!, platform) ? [prefix!] : []));
  const keeps = (k: string): boolean => REVIEWER_KEEPS.test(k) || cloud.some((prefix) => k.toUpperCase().startsWith(prefix));
  const kept = Object.entries(base).filter(([k, v]) => keeps(k) || !(SECRET_NAME.test(k) || holdsUrlPassword(v ?? '')));
  const gitWhole = Object.keys(base).every((k) => !/^GIT_CONFIG_VALUE_\d+$/i.test(k) || kept.some(([name]) => name === k));
  return Object.fromEntries(kept.filter(([k]) => gitWhole || !/^GIT_CONFIG_(?:COUNT|(?:KEY|VALUE)_\d+)$/i.test(k)));
}
