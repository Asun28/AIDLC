/**
 * The two pure checks of a DevTools session (spec web-platform-tools, R16 R18): `refuseToolArgs` refuses a lifecycle
 * command or a launch option in a tool call, and `parseStatus` with `verifyLaunch` reads the `status` output of a daemon
 * back against the session id and the fixed launch settings. No runner, no clock, no file, no environment.
 */
import { WebError } from './web.ts';

/**
 * The launch option names of chrome-devtools-mcp 1.14.0 (`config/mcp-options.js`, read 2026-11-30), with `sessionId`.
 * The list goes stale when a release adds an option; the read-back of `verifyLaunch` still catches such a launch.
 */
export const LAUNCH_OPTIONS = [
  'categoryInput', 'categoryNavigation', 'categoryEmulation', 'categoryPerformance', 'categoryNetwork', 'categoryNetworkMocks', 'categoryDebugging',
  'categoryExtensions', 'categoryExperimentalThirdParty', 'categoryMemory', 'categoryExperimentalWebmcp', 'categoryPwa', 'categoryWebauthn', 'autoConnect',
  'browserUrl', 'wsEndpoint', 'wsHeaders', 'headless', 'executablePath', 'isolated', 'userDataDir', 'channel', 'proxyServer', 'chromeArg',
  'ignoreDefaultChromeArg', 'acceptInsecureCerts', 'blockedUrlPattern', 'allowedUrlPattern', 'screenshotFormat', 'screenshotQuality', 'screenshotMaxWidth',
  'screenshotMaxHeight', 'logFile', 'pageIdRouting', 'devtoolsComments', 'experimentalDevtools', 'experimentalVision', 'memoryDebugging', 'experimentalMemory',
  'experimentalStructuredContent', 'experimentalToonFormat', 'experimentalDataFormat', 'experimentalIncludeAllPages', 'experimentalInteropTools',
  'experimentalScreencast', 'experimentalFfmpegPath', 'screencastFps', 'experimentalScreencastFps', 'performanceCrux', 'usageStatistics', 'javascriptEvaluation',
  'fileNavigations', 'backgroundNewPages', 'sourceMaps', 'maxNavigationSaved', 'clearcutEndpoint', 'clearcutForceFlushIntervalMs', 'clearcutIncludePidHeader',
  'slim', 'viaCli', 'redactNetworkHeaders', 'allowUnrestrictedPaths', 'filesystemRoot', 'workspace', 'config', 'watchConfig', 'sessionId',
] as const;
/** The short aliases of 1.14.0 (`config/browser-options.js`). */
export const LAUNCH_ALIASES = ['u', 'w', 'e'] as const;
export const LIFECYCLE_TOOLS = ['start', 'stop', 'status'] as const;

/** Normalised name to the name the detail gives: an alias or option name, never text of the argument. */
const NAMES = new Map<string, string>([...LAUNCH_OPTIONS, ...LAUNCH_ALIASES].map((n) => [n.toLowerCase(), n]));
const refused = (detail: string) => new WebError('refused', detail);

/** The launch option an argument that starts with a dash names, if any; `no` before a name is a negation. */
function optionOf(arg: string): string | undefined {
  const body = arg.replace(/^-+/, '');
  const name = body.split(/[=.]/, 1)[0]!.replace(/[\s-]/g, '').toLowerCase();
  const found = NAMES.get(name) ?? (name.startsWith('no') ? NAMES.get(name.slice(2)) : undefined);
  if (found) return found;
  // One dash before letters is a group of short flags (`-xu=v` sets `u`), so each letter is compared with the aliases.
  if (/^-[^-]/.test(arg)) return /^[a-z]*/i.exec(body)![0].toLowerCase().split('').map((c) => NAMES.get(c)).find((n) => n !== undefined);
  return undefined;
}

/**
 * Refuses, with class `refused`, a tool name that is a lifecycle command (`start`, `stop`, `status`, in any case) or not a
 * plain name, `--`, and every argument that starts with a dash (after leading white space) and names a launch option or
 * alias. `--` is refused because the tool reads what follows it as values whose use the check cannot see. The detail
 * names the tool, the option or alias from the fixed lists, or `--`; never the text of an argument.
 */
export function refuseToolArgs(tool: string, args: readonly string[]): void {
  const lower = tool.toLowerCase();
  const lifecycle = LIFECYCLE_TOOLS.find((t) => t === lower);
  if (lifecycle) throw refused(`the lifecycle tool ${lifecycle} is refused; aidlc runs it`);
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(tool)) throw refused('the tool name is not a plain name');
  for (const raw of args) {
    const arg = raw.trimStart();
    if (arg === '--') throw refused('the argument -- ends option parsing and is refused');
    const option = arg.startsWith('-') ? optionOf(arg) : undefined;
    if (option) throw refused(`the argument names the launch option ${option}, which aidlc fixes`);
  }
}

/** The `status` output: not running, running with its fields, or output that could not be read (a mismatch). */
export type DaemonStatus =
  | { running: false }
  | { running: true; pid: number; socket: string; startDate: string; version: string; args: string[] }
  | { running: 'unknown'; problem: string };

const RUNNING = 'chrome-devtools-mcp daemon is running.';
const NOT_RUNNING = 'chrome-devtools-mcp daemon is not running.';

/** Reads the `status` output of chrome-devtools 1.14.0; it never throws, and a problem is a `running: 'unknown'` result. */
export function parseStatus(text: string): DaemonStatus {
  const lines = text.split(/\r\n|\r|\n/).map((l) => l.trim()).filter((l) => l !== '');
  const unknown = (problem: string): DaemonStatus => ({ running: 'unknown', problem });
  const up = lines.includes(RUNNING);
  if (lines.includes(NOT_RUNNING)) return up ? unknown('it says both running and not running') : { running: false };
  if (!up) return unknown('it holds no running line');
  const pids = lines.filter((l) => l.startsWith('pid='));
  const argLines = lines.filter((l) => l.startsWith('args='));
  if (pids.length !== 1 || argLines.length !== 1) return unknown('it does not hold one pid= line and one args= line');
  const line = pids[0]!;
  const s = line.indexOf(' socket=');
  const d = line.lastIndexOf(' start-date=');
  const v = line.lastIndexOf(' version=');
  if (s < 0 || d <= s || v <= d) return unknown('the pid= line lacks a field');
  const pidText = line.slice(4, s);
  const pid = Number(pidText);
  if (!/^[1-9][0-9]*$/.test(pidText) || !Number.isSafeInteger(pid)) return unknown('the pid is not a positive integer');
  const socket = line.slice(s + 8, d);
  const startDate = line.slice(d + 12, v);
  const version = line.slice(v + 9);
  if (socket === '' || !/^\S+$/.test(startDate) || !/^\S+$/.test(version)) return unknown('the pid= line has an empty field');
  let args: unknown;
  try {
    args = JSON.parse(argLines[0]!.slice(5));
  } catch {
    return unknown('the args= line is not JSON');
  }
  if (!Array.isArray(args) || !args.every((a) => typeof a === 'string')) return unknown('the args= line is not an array of strings');
  return { running: true, pid, socket, startDate, version, args };
}

export interface LaunchSettings { sessionId: string; workspaces: readonly string[]; allowedUrlPatterns: readonly string[] }
export type LaunchCheck = { match: true } | { match: false; reason: string };

const FLAGS = ['--viaCli', '--headless', '--isolated', '--no-performance-crux', '--no-usage-statistics'];
const ROOT = '--filesystem-root=';
const PATTERN = '--allowed-url-pattern=';
const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);

/**
 * Whether a daemon's status matches the session and its fixed launch settings: running; the directory of its `server.sock`
 * is `chrome-devtools-mcp-<session id>`, optionally followed by `-<user>` with no dash; each of the five flags exactly once;
 * the `--filesystem-root=` and `--allowed-url-pattern=` entries exactly the expected ones, compared as given with no path
 * normalisation (the tool reports the path it was given); and no other entry. Empty expected settings are refused.
 */
export function verifyLaunch(status: DaemonStatus, expected: LaunchSettings): LaunchCheck {
  const { sessionId, workspaces, allowedUrlPatterns } = expected;
  if (sessionId === '' || workspaces.length === 0 || allowedUrlPatterns.length === 0 || [...workspaces, ...allowedUrlPatterns].includes('')) {
    throw refused('the expected launch settings hold an empty session id, workspace list, pattern list or entry');
  }
  const no = (reason: string): LaunchCheck => ({ match: false, reason });
  if (status.running === false) return no('the daemon is not running');
  if (status.running !== true) return no(`the status output could not be read: ${status.problem}`);
  const parts = status.socket.split(/[\\/]/);
  const dir = parts.at(-2) ?? '';
  const prefix = `chrome-devtools-mcp-${sessionId}`;
  const rest = dir.startsWith(prefix) ? dir.slice(prefix.length) : undefined;
  if (parts.at(-1) !== 'server.sock' || (rest !== '' && !/^-[^-]+$/.test(rest ?? ''))) return no('the socket= value does not name the session');
  for (const flag of FLAGS) {
    const n = status.args.filter((a) => a === flag).length;
    if (n !== 1) return no(`the argument array holds ${flag} ${n} times, not once`);
  }
  const roots = status.args.filter((a) => a.startsWith(ROOT)).map((a) => a.slice(ROOT.length));
  if (!sameList(roots, workspaces)) return no('the --filesystem-root entries differ from the expected workspaces');
  const patterns = status.args.filter((a) => a.startsWith(PATTERN)).map((a) => a.slice(PATTERN.length));
  if (!sameList(patterns, allowedUrlPatterns)) return no('the --allowed-url-pattern entries differ from the expected patterns');
  const other = status.args.find((a) => !FLAGS.includes(a) && !a.startsWith(ROOT) && !a.startsWith(PATTERN));
  if (other !== undefined) {
    const option = other.startsWith('-') ? optionOf(other) : undefined;
    return no(`the argument array holds an entry outside the fixed launch settings${option ? ` (launch option ${option})` : ''}`);
  }
  return { match: true };
}
