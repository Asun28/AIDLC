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
  readToken: 'AIDLC_READ_TOKEN',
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

/** A variable name that says the value is a secret, and a text that holds a URL with a password. White space ends a URL, and no other sign does: a password can hold a quote, a comma or a bracket. As in the URL parser of Node, a web URL needs no `//` and a backslash is a slash in it, and a `file` URL has no password. */
const SECRET_NAME = /TOKEN|SECRET|PASSW|PASSPHRASE|CREDENTIAL|API_?KEY|DATABASE_URL|CONNECTION_?STRING|(?:^|_)(?:KEY|PAT|PASS|JWT|DSN)(?:_|$)|_(?:PWD|AUTH)$/i;
const WEB_URL_PASSWORD = /(?<![a-z\d+.-])(?:https?|wss?|ftp):[\\/]*[^\\/?#\s:]*:[^\\/?#\s]+@/i;
const URL_PASSWORD = /(?<!(?<![a-z\d+.-])(?:https?|wss?|ftp|file)):\/\/[^/?#\s:]*:[^/?#\s]+@/i;
/** The names a reviewer keeps whatever they say: the logins of its model provider, the token limits of Claude Code, the keys of git settings and a proxy. */
const REVIEWER_KEEPS = /^(?:OPENAI|AZURE_OPENAI|CODEX|ANTHROPIC|CLAUDE|DEEPSEEK|GEMINI)_|^MAX_\w+_TOKENS$|^GIT_CONFIG_KEY_\d+$|PROXY$/i;

/** Whether the value holds a URL with a password. Each string of JSON is a value of its own, so a field does not run into the next one. */
function holdsUrlPassword(value: string): boolean {
  try {
    JSON.parse(value);
  } catch {
    return WEB_URL_PASSWORD.test(value) || URL_PASSWORD.test(value);
  }
  return (value.match(/"(?:\\.|[^"\\])*"/g) ?? []).some((s) => holdsUrlPassword(JSON.parse(s) as string));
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

/**
 * The environment of the implementer that `aidlc run` starts. `withoutSecrets` takes out the tokens, git gets no credential helper, askpass
 * program, prompt or SSH, and `gh` reads `emptyDir`. With a value in `AIDLC_READ_TOKEN`, a token with read access alone, `gh` and git over
 * HTTPS use that one. Without it git gets no `gh` helper: with an empty directory that helper still finds the login in the key ring of the
 * system, and so does `gh` when `GH_HOST` is set, so that variable goes. The empty `extraHeader` takes away each header that a setting gives for
 * every address or for https://github.com. `GIT_CONFIG_PARAMETERS` (`git -c`) outranks the numbered settings, so it is emptied. No sandbox:
 * docs/OPERATIONS.md names the limits.
 */
export function implementerEnv(emptyDir: string, base: NodeJS.ProcessEnv = process.env, platform: NodeJS.Platform = process.platform): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(withoutSecrets(base, platform)).filter(([k]) => !/^GH_HOST$/i.test(k)));
  const token = envValue(base, ENV_NAMES.readToken, platform);
  const first = Math.max(0, Number(envValue(env, 'GIT_CONFIG_COUNT', platform) ?? 0)); // from a count below 0, git would miss settings added here
  const settings = [['credential.helper', ''], ...(token ? [['credential.https://github.com.helper', '!gh auth git-credential']] : []), ['http.https://github.com/.extraHeader', '']];
  settings.forEach(([key, value], i) => Object.assign(env, { [`GIT_CONFIG_KEY_${first + i}`]: key, [`GIT_CONFIG_VALUE_${first + i}`]: value }));
  return { ...env, GIT_CONFIG_COUNT: String(first + settings.length), GIT_CONFIG_PARAMETERS: '', GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: 'false', GIT_SSH_COMMAND: 'false', GH_CONFIG_DIR: emptyDir, ...(token ? { GH_TOKEN: token } : {}) };
}
