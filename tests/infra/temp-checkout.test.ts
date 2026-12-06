// Card T0-TEMP-CHECKOUT-BENCH: samePath, addTemporaryCheckout and removeTemporaryCheckout of src/probes/git.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import * as git from '../../src/probes/git.ts';
import type { ExecReceipt } from '../../src/probes/exec.ts';
import { tmpDir } from './helpers.ts';

const receipt = (args: string[], exitCode: number, stdout = ''): ExecReceipt => ({ command: 'git', args, cwd: '.', exitCode, signal: null, timedOut: false, stdout, stderr: '', startedAt: '2026-12-07T00:00:00.000Z', finishedAt: '2026-12-07T00:00:01.000Z', durationMs: 1000, outputSha256: '' });

test('acceptance 1: samePath compares resolved paths, without letter case on Windows [R1]', () => {
  assert.equal(git.samePath('x/../y', path.resolve('y')), true);
  assert.equal(git.samePath('a', 'b'), false);
  assert.equal(git.samePath('A', 'a'), process.platform === 'win32');
});

test('acceptance 2: addTemporaryCheckout runs one detached worktree add and returns what the step returns [R2]', () => {
  const calls: string[][] = [];
  const own = receipt([], 0);
  const result = git.addTemporaryCheckout((args) => (calls.push(args), own), String.raw`C:\h\checkout`, 'abc123');
  assert.deepEqual(calls, [['worktree', 'add', '--detach', String.raw`C:\h\checkout`, 'abc123']]);
  assert.equal(result, own);
  const boom = new Error('runner threw');
  assert.throws(() => git.addTemporaryCheckout(() => { throw boom; }, 'c', 'r'), (err) => err === boom);
});

type Answer = number | 'undefined' | 'throw' | 'names';
type Deleter = 'delete' | 'throw' | 'reject-later' | 'delete-later' | 'leave';
interface Row { remove?: Answer; prune?: Answer; list?: Answer; deleteDir?: Deleter; pruneRuns: boolean; result: boolean }

const rows: Record<string, Row> = {
  '(a) remove exits 0, deleteDir deletes, the listing omits the checkout: true, no prune': { pruneRuns: false, result: true },
  '(b) remove exits 1, prune exits 0: true': { remove: 1, pruneRuns: true, result: true },
  '(c) remove and prune exit 1: false': { remove: 1, prune: 1, pruneRuns: true, result: false },
  '(d) remove exits 1, prune returns undefined: false': { remove: 1, prune: 'undefined', pruneRuns: true, result: false },
  '(e) the remove step throws, prune exits 0: true': { remove: 'throw', pruneRuns: true, result: true },
  '(f) the listing names the checkout: false': { list: 'names', pruneRuns: false, result: false },
  '(g) the listing exits 1: false': { list: 1, pruneRuns: false, result: false },
  '(h) the listing step throws: false': { list: 'throw', pruneRuns: false, result: false },
  '(i) deleteDir throws and leaves the holder: false, the listing runs': { deleteDir: 'throw', pruneRuns: false, result: false },
  '(j) deleteDir rejects after an awaited timer and leaves the holder: false, the listing runs after the rejection': { deleteDir: 'reject-later', pruneRuns: false, result: false },
  '(k) deleteDir deletes after an awaited timer: true': { deleteDir: 'delete-later', pruneRuns: false, result: true },
  '(l) deleteDir returns and leaves the holder: false': { deleteDir: 'leave', pruneRuns: false, result: false },
};

test('acceptance 3: removeTemporaryCheckout runs its steps in order and is true only when every step is confirmed [R3] [R4] [R5]', async (t) => {
  for (const [name, row] of Object.entries(rows)) {
    await t.test(name, async () => {
      const holder = tmpDir('aidlc-temp-checkout-');
      const checkout = path.join(holder, 'checkout');
      mkdirSync(checkout);
      const events: string[] = [];
      const answer = (args: string[], a: Answer | undefined): ExecReceipt | undefined => {
        if (a === 'throw') throw new Error(`${args[1]} threw`);
        if (a === 'undefined') return undefined;
        // The listing that names the checkout spells it another way, so only a path comparison finds it.
        if (a === 'names') return receipt(args, 0, `worktree /main\nHEAD ${'a'.repeat(40)}\n\nworktree ${checkout}${path.sep}x${path.sep}..\nHEAD ${'b'.repeat(40)}\ndetached\n\n`);
        return receipt(args, a ?? 0, `worktree /main\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/main\n\n`);
      };
      const step = (args: string[]) => {
        events.push(args.join(' '));
        return answer(args, args[1] === 'remove' ? row.remove : args[1] === 'prune' ? row.prune : row.list);
      };
      // A synchronous deleter for delete, throw and leave; an async one that awaits a timer for the two later kinds.
      const deleteDir = (dir: string): void | Promise<void> => {
        events.push(`deleteDir ${dir}`);
        const kind = row.deleteDir ?? 'delete';
        if (kind === 'delete') rmSync(dir, { recursive: true, force: true });
        if (kind === 'throw') throw new Error('delete threw');
        if (kind === 'reject-later') return delay(20).then(() => (events.push('deleteDir rejected'), Promise.reject(new Error('delete rejected'))));
        if (kind === 'delete-later') return delay(20).then(() => (rmSync(dir, { recursive: true, force: true }), void events.push('deleteDir deleted')));
      };
      const result = await git.removeTemporaryCheckout(step, holder, deleteDir);
      const expected = [
        `worktree remove --force ${checkout}`,
        `deleteDir ${holder}`,
        ...(row.deleteDir === 'reject-later' ? ['deleteDir rejected'] : row.deleteDir === 'delete-later' ? ['deleteDir deleted'] : []),
        ...(row.pruneRuns ? ['worktree prune'] : []),
        'worktree list --porcelain',
      ];
      assert.deepEqual(events, expected);
      assert.equal(result, row.result);
      assert.equal(existsSync(holder), row.deleteDir === 'throw' || row.deleteDir === 'reject-later' || row.deleteDir === 'leave');
    });
  }
});
