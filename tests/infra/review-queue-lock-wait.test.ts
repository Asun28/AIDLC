/**
 * Card T0-QUEUE-LOCK-WAIT: a `ReviewQueue` built with `{ timeoutMs }` refuses a held lock with `LOCKED` after that wait, not
 * after the 2,000 ms default of `updateJson`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ReviewQueue } from '../../src/coordination/review-queue.ts';
import { StoreError } from '../../src/state/store.ts';
import { cleanup, tmpDir } from './helpers.ts';

const AT = '2026-11-29T07:00:00.000Z';

test('acceptance 1: a queue built with timeoutMs 30 refuses a held lock with LOCKED after fewer than 20 clock reads, writing nothing [R1]', () => {
  const dir = tmpDir();
  const realNow = Date.now;
  try {
    const lock = path.join(dir, '_queue.json.lock');
    writeFileSync(lock, `pid=${process.pid} at=${AT} nonce=00000000`);
    const names = readdirSync(dir).sort();
    const bytes = readFileSync(lock);
    const queue = new ReviewQueue(dir, { timeoutMs: 30 });

    let clock = Date.parse(AT);
    let reads = 0;
    let thrown: unknown;
    Date.now = () => {
      reads += 1;
      clock += 10;
      return clock;
    };
    try {
      queue.updatePool('default', (current) => ({ ...current, maxConcurrent: 2 }), AT);
    } catch (err) {
      thrown = err;
    } finally {
      Date.now = realNow;
    }

    assert.ok(thrown instanceof StoreError && thrown.code === 'LOCKED', `expected a LOCKED StoreError, got ${String(thrown)}`);
    assert.ok(reads < 20, `the refusal came after ${reads} reads of the clock`);
    assert.deepEqual(readdirSync(dir).sort(), names);
    assert.deepEqual(readFileSync(lock), bytes);
  } finally {
    Date.now = realNow;
    cleanup(dir);
  }
});

test('T0-LOCK-DUMMY-READ-DROP: a lock record that is not JSON refuses no queue mutation, stays as it was and leaves no lock [R2]', () => {
  const dir = tmpDir();
  try {
    const record = path.join(dir, '_queue.json');
    writeFileSync(record, '{');
    const queue = new ReviewQueue(dir);
    assert.equal(queue.updatePool('default', (current) => ({ ...current, maxConcurrent: 2 }), AT).maxConcurrent, 2);
    assert.equal(readFileSync(record, 'utf8'), '{', 'the lock record keeps its bytes');
    const poolRecord = readdirSync(dir).filter((name) => name !== '_queue.json');
    assert.equal(poolRecord.length, 1, `the pool record and no lock file: ${poolRecord.join(', ')}`);
    assert.equal(queue.pool('default').maxConcurrent, 2, `${poolRecord[0]} is the stored pool record`);
  } finally {
    cleanup(dir);
  }
});
