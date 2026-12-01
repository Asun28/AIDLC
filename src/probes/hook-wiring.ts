/**
 * Doctor's `hookCommand` (cards T1-INIT-HOOK-PATH, T1-HOOK-WIRING-LOCAL): reports whether the file the dispatcher wired in
 * `.claude/settings.json` or in `.claude/settings.local.json` starts exists. A hook that exits 1 does not stop a tool call
 * and says nothing, so this line is where a broken command shows. A settings file may come from a cloned repository, so this
 * line starts no process: it reads the two settings files and checks at most one file for each. A hook file that exists and
 * fails to start is not detected.
 */
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { isDispatcherCommand } from '../scaffold/init.ts';

/** The file the npx text starts in a repository with a local package. */
const LOCAL_ENTRY = 'node_modules/aidlc/bin/aidlc-hook.js';

/** The settings files whose dispatcher is a candidate, the shared one first. */
const SETTINGS_FILES = ['settings.json', 'settings.local.json'] as const;

/** The first `PreToolUse` dispatcher of the settings file `name`; none when the file is absent, does not parse or holds none. */
function wiredDispatcher(root: string, name: string): string | undefined {
  try {
    const settings = JSON.parse(readFileSync(path.join(root, '.claude', name), 'utf8')) as { hooks: { PreToolUse: Array<{ hooks: Array<{ command: string }> }> } };
    return settings.hooks.PreToolUse.flatMap((e) => e.hooks).find((h) => isDispatcherCommand(h.command))?.command;
  } catch {
    return undefined;
  }
}

function isFile(file: string): boolean {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

/** The prefix of a rooted spelling (card T0-HOOK-COMMAND-ROOT): Claude Code sets it to the project root, the root doctor inspects. */
const PROJECT_DIR = '${CLAUDE_PROJECT_DIR}/';

/** Whether the file `command` starts exists. A relative or rooted spelling and the npx text resolve under `root`; the absolute spelling names its own file. */
function startsFile(root: string, command: string): boolean {
  const named = command.startsWith('node ') ? command.slice('node '.length).replace(/^"|"$/g, '') : LOCAL_ENTRY;
  const file = named.startsWith(PROJECT_DIR) ? named.slice(PROJECT_DIR.length) : named;
  return isFile(path.resolve(root, file));
}

/** `ok: <command>` for the first candidate whose file exists, `FAILED: ...` for the first candidate when none does, or `not wired` with no candidate. */
export function hookWiringReport(root: string): string {
  const candidates = SETTINGS_FILES.map((name) => wiredDispatcher(root, name)).filter((command) => command !== undefined);
  if (candidates.length === 0) return 'not wired';
  const working = candidates.find((command) => startsFile(root, command));
  return working === undefined ? `FAILED: every guard is off until this command runs: ${candidates[0]}` : `ok: ${working}`;
}

/** The heartbeat marker of a session as doctor read it: its text, `null` when absent, or the code of a read error. */
export type HookMarker = { text: string } | { code: string } | null;

/**
 * Doctor's `hookActivity` (card T0-DOCTOR-HOOK-ACTIVITY): whether a hook event of `session` reached the hook entry in the
 * current or the previous minute window, from the heartbeat marker the hook entry writes before it chooses the guards.
 * It is evidence that an event arrived, not that a guard ran; the caller reads the marker, so this module reads no state.
 */
export function hookActivityReport(o: { session: string | undefined; hasLeases: boolean; marker: HookMarker; now: string; windowMs: number }): string {
  if (!o.session) return 'unavailable: not a Claude Code session';
  if (!o.hasLeases) return 'unavailable: no lease directory yet';
  if (o.marker === null) return 'none: no hook event recorded for this session';
  if ('code' in o.marker) return `unreadable: ${o.marker.code}`;
  const w = Number(o.marker.text);
  if (!/^\d+$/.test(o.marker.text) || w > Number.MAX_SAFE_INTEGER) return 'invalid: the marker holds no minute window';
  const c = Math.floor(Date.parse(o.now) / o.windowMs);
  if (w > c) return 'invalid: the marker is later than now';
  if (w >= c - 1) return 'recent: a hook event of this session reached the hook entry in the current or the previous minute; whether a guard ran for this call is not shown';
  return `older: the recorded window of this session is ${c - w} minute windows behind the current one`;
}
