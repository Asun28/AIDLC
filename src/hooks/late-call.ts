/**
 * The late call. Claude Code runs the shell calls of one message one after another, except calls
 * that only read, and calls the model again when the last one has ended. The prompt cache of a subagent ends 5 minutes after
 * its last model call, so three waits of 3 minutes in one message make the next call write the whole context again. A call
 * that starts late is refused: the model is called at once, reads its cache and sends the call again.
 *
 * This protects no data, so every event it cannot judge runs: a main session, whose cache lasts longer, and a call whose
 * message is not found in the subagent's transcript.
 */
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import path from 'node:path';
import type { HookEvent } from './index.ts';

/** A call that starts later than this after its message is refused: with the 3 minutes a shell call holds a subagent, it could end after the cache. */
const LATE_CALL_MS = 120_000;
/** The end of the transcript that is searched: it holds the message and the results of its earlier calls. */
const TAIL_BYTES = 1_048_576;

/** Why the shell call of a subagent is refused, or undefined when it runs. `now` is in milliseconds. */
export function lateCall(event: HookEvent, now: number): string | undefined {
  const { agent_id: agent, tool_use_id: id, transcript_path: session } = event;
  if (typeof agent !== 'string' || !/^[\w-]+$/.test(agent) || typeof id !== 'string' || typeof session !== 'string' || event.tool_input?.['run_in_background'] === true) return undefined;
  try {
    const waited = now - sentAt(path.join(session.slice(0, -'.jsonl'.length), 'subagents', `agent-${agent}.jsonl`), id);
    if (!(waited > LATE_CALL_MS)) return undefined;
    return `This call did not run. Its message was sent ${Math.floor(waited / 1000)} s ago: the shell calls of one message run one after another, and the prompt cache of a subagent ends 5 minutes after its last model call. Send this call again in your next message. A message that waits holds one tool call.`;
  } catch {
    return undefined;
  }
}

/** When the assistant message that holds the tool call `id` was written to `transcript`; NaN when its end does not hold it. Throws on a record or a time of another form. */
function sentAt(transcript: string, id: string): number {
  const fd = openSync(transcript, 'r');
  try {
    const size = fstatSync(fd).size;
    const tail = Buffer.alloc(Math.min(size, TAIL_BYTES));
    const read = readSync(fd, tail, 0, tail.length, size - tail.length);
    for (const line of tail.toString('utf8', 0, read).split('\n')) {
      if (!line.includes(id)) continue;
      const record = JSON.parse(line) as { type?: unknown; timestamp?: unknown; message: { content: { type?: unknown; id?: unknown }[] } };
      if (record.type !== 'assistant' || !record.message.content.some((c) => c.type === 'tool_use' && c.id === id)) continue;
      const at = Date.parse(String(record.timestamp));
      return new Date(at).toISOString() === record.timestamp ? at : NaN;
    }
    return NaN;
  } finally {
    closeSync(fd);
  }
}
