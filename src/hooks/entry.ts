/**
 * One-process hook entry (`bin/aidlc-hook.js`, `aidlc hook auto`).
 *
 * Claude Code runs one hook command per event; this module runs every guard that applies to the
 * event (by `hook_event_name` + `tool_name`) inside that single process, so a tool call costs one
 * node start instead of one `npx` start per guard. Guard semantics are unchanged (`./index.ts`).
 *
 * Merge rule: the first block wins (exit 2, or `permissionDecision: "deny"`); otherwise the first
 * advisory output (frozen-path note, Stop context, routing line) is returned unchanged; otherwise
 * exit 0 with no output. One JSON document per process keeps the hook protocol intact.
 *
 * Two passes (card T0-HOOK-CLASSIFIER-3): every guard first decides in order with the Bash command
 * classification before that card, so wherever that dispatch blocked, the same guard blocks with the
 * same result, except for a command whose production phrase the first pass tests and whose approval
 * `production-gate` admitted before card T0-PROD-GATE-GENERATION and now refuses (a goal that is
 * terminal, DONE or STOP; a matched record of another generation than the goal's; a goal file that
 * fails the schema on `goalGeneration`; a state directory without a `goals/`
 * directory): `production-gate` denies it in the first pass, where another
 * denial was returned before (a later guard's, or, under an unusable `aidlc.config.json`, the gate's
 * own config denial), and both deny; only when none blocked do `production-gate` and `protect-paths`
 * decide again with the card's forms, which can add a block and never replace another guard's.
 *
 * `stdin-script` (issue 463) and then `protect-git` (issue 498) decide last, in the second pass only, so they never replace
 * another guard's block either. A shell call of a subagent that no guard blocks is then refused when it starts late
 * (`./late-call.ts`).
 *
 * Every guard runs as the session of the event (`hookSession` in `./index.ts`): the Stop guard asks
 * only about the cards this session owns.
 */
import { deny, isBlock, loadHookConfig, readStdinJson, renewSessionCardLeases, runHook, type HookEvent, type HookName, type HookResult, type LoadedHookConfig } from './index.ts';
import { lateCall } from './late-call.ts';
import type { LeaseStore } from '../coordination/lease.ts';
import { settleRepoIdentity } from '../state/paths.ts';

const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
/** Bash and PowerShell commands run the same guards; in the second pass production-gate and protect-paths also read a PowerShell command's own segments and write forms (card T1-PS-GUARD-READ). */
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);

/** The guards whose Bash command classification card T0-HOOK-CLASSIFIER-3 changed decide again in the second pass; `stdin-script` decides in it alone. */
const SECOND_PASS = new Set<HookName>(['production-gate', 'protect-paths', 'stdin-script', 'protect-git']);
/** The guards that decide in the second pass alone, after every other guard, so they never replace another guard's block. */
const SECOND_PASS_ONLY = new Set<HookName>(['stdin-script', 'protect-git']);

/** Guards that apply to an event, in the order the per-guard wiring used to run them. */
export function hookNamesFor(event: HookEvent): HookName[] {
  switch (event.hook_event_name) {
    case 'PreToolUse': {
      const tool = String(event.tool_name ?? '');
      if (SHELL_TOOLS.has(tool)) return ['production-gate', 'protect-paths', 'secrets-guard', 'stdin-script', 'protect-git'];
      if (EDIT_TOOLS.has(tool)) return ['protect-paths', 'secrets-guard', 'protect-tests'];
      return [];
    }
    case 'Stop':
      return ['verify-before-done'];
    case 'UserPromptSubmit':
      return ['route-new-work'];
    default:
      return [];
  }
}

/**
 * `now` and `openLeases` replace the clock and the lease store of the card lease heartbeat (tests). Every `PreToolUse`
 * or `UserPromptSubmit` event, whichever guards apply, first renews the expiring card leases of its session (card
 * T0-CARD-LEASE-HEARTBEAT, `renewSessionCardLeases`), which never changes the result. `loadConfig` replaces the config load (tests).
 *
 * A throw outside a guard on a `PreToolUse` event (the guard list, the config load) blocks the tool call
 * (card T0-HOOK-ENTRY-FAIL-CLOSED, `entryBlock`); on any other event it reaches the caller as before.
 */
export function dispatchHook(event: HookEvent, options: DispatchOptions = {}): HookResult {
  try {
    return dispatch(event, options);
  } catch (err) {
    if (event.hook_event_name !== 'PreToolUse') throw err;
    return entryBlock(err);
  }
}

type DispatchOptions = { cwd?: string; env?: NodeJS.ProcessEnv; now?: string; openLeases?: (dir: string) => LeaseStore; loadConfig?: (cwd: string) => LoadedHookConfig };

/** The form of `runHook`'s block (card T0-HOOK-FAIL-CLOSED) for a throw no guard owns: the message's line breaks joined by ` | `. */
function entryBlock(err: unknown): HookResult {
  const message = (err instanceof Error ? err.message : String(err)).split(/\r\n|\r|\n/).join(' | ');
  return { exitCode: 2, stderr: `[aidlc hook] the hook could not decide; the tool call is blocked: ${message}` };
}

function dispatch(event: HookEvent, options: DispatchOptions): HookResult {
  const cwd = options.cwd ?? event.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  if (event.hook_event_name === 'PreToolUse' || event.hook_event_name === 'UserPromptSubmit') renewSessionCardLeases(event, cwd, env, options.now, options.openLeases);
  const names = hookNamesFor(event);
  if (!names.length) return { exitCode: 0 };
  const config = (options.loadConfig ?? loadHookConfig)(cwd);
  let advisory: HookResult | undefined;
  for (const name of names) {
    if (SECOND_PASS_ONLY.has(name)) continue;
    const r = runHook(name, event, { cwd, env, config, classic: true });
    if (isBlock(r)) return r;
    if (!advisory && (r.stdout || r.stderr)) advisory = r;
  }
  for (const name of names) {
    if (!SECOND_PASS.has(name)) continue;
    const r = runHook(name, event, { cwd, env, config });
    if (isBlock(r)) return r;
  }
  const late = SHELL_TOOLS.has(String(event.tool_name)) ? lateCall(event, options.now ? Date.parse(options.now) : Date.now()) : undefined;
  return late ? deny('PreToolUse', late) : (advisory ?? { exitCode: 0 });
}

/**
 * The whole hook event, read to the end of `stream` with no time limit (card T0-HOOK-STDIN-EOF): a timer that cut a
 * `PreToolUse` event short made it unparsable, so no guard ran and the tool call went ahead. A read error gives what
 * arrived before it; an interactive terminal gives `{}` at once. Claude Code closes stdin after the event.
 */
export function readStdin(stream: NodeJS.ReadableStream & { isTTY?: boolean } = process.stdin): Promise<string> {
  return new Promise<string>((resolve) => {
    if (stream.isTTY) return resolve('{}');
    const chunks: Buffer[] = [];
    const done = () => resolve(Buffer.concat(chunks).toString('utf8'));
    stream.on('data', (d: Buffer) => chunks.push(d));
    stream.on('end', done);
    stream.on('error', done);
  });
}

/** Process entry used by `bin/aidlc-hook.js`, which passes the event it read (card T0-HOOK-GIT-ONCE): never throws, exit code carries the decision. */
export async function main(text?: string): Promise<void> {
  let result: HookResult;
  let event: HookEvent | undefined;
  try {
    event = readStdinJson(text ?? (await readStdin()));
    // The repository lookup the bin entry started (card T0-HOOK-GIT-PREFETCH); the guards of an event no guard handles and
    // no lease heartbeat reads (card T0-CARD-LEASE-HEARTBEAT) do not wait for its answer, but the process still ends only
    // when the lookup has ended, since `main` sets the exit code and returns (card T0-HOOK-EXIT-AFTER-LOOKUP).
    if (hookNamesFor(event).length || event.hook_event_name === 'PreToolUse' || event.hook_event_name === 'UserPromptSubmit') {
      try {
        await settleRepoIdentity(event.cwd ?? process.cwd());
      } catch (err) {
        // Only a malformed cwd throws here (the lookup itself never rejects); on PreToolUse it is blocked below (card T0-HOOK-ENTRY-FAIL-CLOSED).
        if (event.hook_event_name === 'PreToolUse') throw err;
        /* nothing cached: the guards ask git when they need the root */
      }
    }
    result = dispatchHook(event);
  } catch (err) {
    // `hookNamesFor` above runs outside `dispatchHook`; a PreToolUse event it throws on is blocked too (card T0-HOOK-ENTRY-FAIL-CLOSED).
    // With no event, `readStdinJson` threw: the text may stand for a tool call.
    if (!event || event.hook_event_name === 'PreToolUse') result = entryBlock(err);
    else {
      process.stderr.write(`[aidlc hook] ${(err as Error).message}\n`);
      result = { exitCode: 0 };
    }
  }
  if (result.stdout) process.stdout.write(result.stdout + '\n');
  if (result.stderr) process.stderr.write(result.stderr + '\n');
  process.exitCode = result.exitCode;
}
