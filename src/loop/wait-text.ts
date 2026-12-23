/** What a wait on another process's work says: the operation, the command that records its outcome, and whether that process has ended. */
import { operationIdOf, type ActorIdentity, type JournalEvent, type OperationRecord } from '../core/types.ts';
import { hostName } from '../state/paths.ts';

/** One unresolved operation by id, kind, status and card, as stored; the class is the stored status alone. */
export function unresolvedSentence(o: OperationRecord): string {
  const card = o.cardId ? `, card ${o.cardId}` : '';
  const state = o.status === 'issued' || o.status === 'running' ? 'may still be running' : 'has no recorded outcome';
  return `Operation ${o.id} (${o.kind}, ${o.status}${card}) ${state}; check the issuing command and provider before recording its current outcome with \`aidlc ops reconcile ${o.id} --status <succeeded|failed|running|cancelled|UNKNOWN>\`.`;
}

/** Whether `owner` is proved to be a process of this host that has ended: signal 0 to a pid that can name one process answers ESRCH. Any other answer proves nothing, and neither does `unknown-host`, which `hostName` gives for every host it cannot name. */
export function ownerEnded(owner: ActorIdentity | undefined): owner is ActorIdentity {
  if (owner === undefined || owner.host === 'unknown-host' || owner.host !== hostName() || owner.pid < 1 || owner.pid >= 2 ** 31) return false;
  try { process.kill(owner.pid, 0); } catch (err) { return (err as NodeJS.ErrnoException).code === 'ESRCH'; }
  return false;
}

/** The narration of a card's WAIT on `operations`: the reason, each operation, and the process that issued it once that process has ended. `issued` reads the `OPERATION_ISSUED` events, best effort: a read that fails names no process. */
export function operationWait(reason: string, operations: OperationRecord[], issued: () => JournalEvent[]): string {
  let events: JournalEvent[] = [];
  try {
    events = issued();
  } catch {
    /* the wait stands */
  }
  const sentences = operations.map((o) => {
    const by = events.find((e) => operationIdOf(e.data) === o.id)?.actor;
    return `${unresolvedSentence(o)}${ownerEnded(by) ? ` The process that issued it (pid ${by.pid}) has ended, so waiting records no outcome.` : ''}`;
  });
  return [`${reason}.`, ...sentences].join(' ');
}
