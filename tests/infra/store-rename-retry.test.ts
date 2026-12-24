import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { z } from 'zod';
import { StoreError, atomicWriteText, createExclusive, setRenameRetryForTests, updateJson, withLock } from '../../src/state/store.ts';
import { cleanup, tmpDir } from './helpers.ts';

const root = tmpDir('aidlc-rename-retry-');
after(() => cleanup(root));
let seq = 0;
const scratch = (): string => {
  const dir = path.join(root, `d${seq++}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
const temps = (dir: string): string[] => readdirSync(dir).filter((name) => name.includes('.tmp-'));
const errno = (code: string | undefined, n: number): Error => Object.assign(new Error(`${code ?? 'no code'}: injected ${n}`), code === undefined ? {} : { code });

const CEILING = 30;
const START = Date.parse('2026-01-01T00:00:00.000Z');
// The retry delays of R1: 5, 10, 20, 40, 80, then 100 ms each.
const LADDER = [5, 10, 20, 40, 80, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];

type FsName = 'readFileSync' | 'renameSync' | 'writeSync' | 'fsyncSync' | 'closeSync' | 'unlinkSync' | 'fstatSync' | 'lstatSync';
const fsRecord = fs as unknown as Record<string, unknown>;
/** Route `node:fs` functions through replacements for the length of `body` (the ESM binding of a builtin follows the CJS export after a sync). */
function withFs<T>(patch: Partial<Record<FsName, (real: (...a: unknown[]) => unknown) => (...a: unknown[]) => unknown>>, body: () => T): T {
  const reals = new Map<FsName, unknown>();
  for (const [name, make] of Object.entries(patch) as [FsName, (real: (...a: unknown[]) => unknown) => (...a: unknown[]) => unknown][]) {
    const real = fsRecord[name] as (...a: unknown[]) => unknown;
    reals.set(name, real);
    fsRecord[name] = make(real);
  }
  syncBuiltinESMExports();
  try {
    return body();
  } finally {
    for (const [name, real] of reals) fsRecord[name] = real;
    syncBuiltinESMExports();
  }
}

interface Harness {
  renames: number;
  waits: number[];
  errors: Error[];
}

/**
 * Run `body` under the retry seam with a fake clock that each wait moves (by `advance(ms, index)`, default its length) and a
 * rename onto `target` that throws `refuse(n)` for the n-th call (1-based) while it returns an error. Both throw past 30 calls.
 */
function underSeam<T>(target: string, refuse: (n: number) => Error | undefined, body: (h: Harness) => T, opts: { advance?: (ms: number, index: number) => number; onWait?: (h: Harness) => void } = {}): T {
  const h: Harness = { renames: 0, waits: [], errors: [] };
  let clock = START;
  setRenameRetryForTests({
    now: () => clock,
    wait: (ms) => {
      if (h.waits.length >= CEILING) throw new Error('wait called past the ceiling');
      clock += opts.advance ? opts.advance(ms, h.waits.length) : ms;
      h.waits.push(ms);
      opts.onWait?.(h);
    },
  });
  try {
    return withFs({
      renameSync: (real) => (from, to, ...rest) => {
        if (String(to) === target) {
          h.renames += 1;
          if (h.renames > CEILING) throw new Error('rename called past the ceiling');
          const err = refuse(h.renames);
          if (err) {
            h.errors.push(err);
            throw err;
          }
        }
        return real(from, to, ...rest);
      },
    }, () => body(h));
  } finally {
    setRenameRetryForTests(undefined);
  }
}

describe('a refused rename is repeated [R1] [R4]', () => {
  for (const code of ['EPERM', 'EACCES', 'EBUSY']) {
    it(`${code} refused once: written after one 5 ms wait`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      writeFileSync(file, 'old\n');
      underSeam(file, (n) => (n <= 1 ? errno(code, n) : undefined), (h) => {
        assert.equal(atomicWriteText(file, 'new text\n'), 9);
        assert.equal(h.renames, 2);
        assert.deepEqual(h.waits, [5]);
      });
      assert.equal(readFileSync(file, 'utf8'), 'new text\n');
      assert.deepEqual(temps(dir), []);
    });

    it(`${code} refused 23 times: written after the waits 5, 10, 20, 40, 80, then 100s`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      writeFileSync(file, 'old\n');
      underSeam(file, (n) => (n <= 23 ? errno(code, n) : undefined), (h) => {
        assert.equal(atomicWriteText(file, 'new text\n'), 9);
        assert.equal(h.renames, 24);
        assert.deepEqual(h.waits, LADDER);
      });
      assert.equal(readFileSync(file, 'utf8'), 'new text\n');
      assert.deepEqual(temps(dir), []);
    });
  }
});

describe('a refusal that outlasts 2 s is thrown [R1] [R3]', () => {
  for (const code of ['EPERM', 'EACCES', 'EBUSY']) {
    it(`${code} refused for good: 24 renames, 23 waits of 1,955 ms, the 24th error thrown`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      writeFileSync(file, 'old\n');
      underSeam(file, (n) => errno(code, n), (h) => {
        let thrown: unknown;
        assert.throws(() => atomicWriteText(file, 'new text\n'), (err) => ((thrown = err), true));
        assert.equal(h.renames, 24);
        assert.deepEqual(h.waits, LADDER);
        assert.equal(h.waits.reduce((a, b) => a + b, 0), 1955);
        assert.equal(thrown, h.errors[23]);
      });
      assert.equal(readFileSync(file, 'utf8'), 'old\n');
      assert.deepEqual(temps(dir), []);
    });

    it(`${code}: a first wait that moves the clock 1995 ms leaves two renames`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      writeFileSync(file, 'old\n');
      underSeam(file, (n) => errno(code, n), (h) => {
        let thrown: unknown;
        assert.throws(() => atomicWriteText(file, 'new text\n'), (err) => ((thrown = err), true));
        assert.equal(h.renames, 2);
        assert.deepEqual(h.waits, [5]);
        assert.equal(thrown, h.errors[1]);
      }, { advance: (ms, index) => (index === 0 ? 1995 : ms) });
      assert.equal(readFileSync(file, 'utf8'), 'old\n');
      assert.deepEqual(temps(dir), []);
    });

    it(`${code}: a wait that ends at 2 s exactly is still made`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      writeFileSync(file, 'old\n');
      underSeam(file, (n) => errno(code, n), (h) => {
        assert.throws(() => atomicWriteText(file, 'new text\n'));
        assert.equal(h.renames, 3);
        assert.deepEqual(h.waits, [5, 10]);
      }, { advance: (ms, index) => (index === 0 ? 1990 : ms) });
    });
  }
});

describe('other failures are not repeated [R2]', () => {
  for (const code of ['EIO', 'EXDEV', undefined]) {
    it(`a rename throwing ${code ?? 'a code-less Error'} is made once and thrown as is`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      writeFileSync(file, 'old\n');
      underSeam(file, (n) => errno(code, n), (h) => {
        let thrown: unknown;
        assert.throws(() => atomicWriteText(file, 'new text\n'), (err) => ((thrown = err), true));
        assert.equal(h.renames, 1);
        assert.deepEqual(h.waits, []);
        assert.equal(thrown, h.errors[0]);
      });
      assert.equal(readFileSync(file, 'utf8'), 'old\n');
      assert.deepEqual(temps(dir), []);
    });
  }

  it('a write throwing ENOSPC reaches no rename', () => {
    const dir = scratch();
    const file = path.join(dir, 'rec.json');
    writeFileSync(file, 'old\n');
    const enospc = errno('ENOSPC', 0);
    underSeam(file, () => undefined, (h) => {
      withFs({ writeSync: () => () => { throw enospc; } }, () => {
        assert.throws(() => atomicWriteText(file, 'new text\n'), (err) => err === enospc);
      });
      assert.equal(h.renames, 0);
      assert.deepEqual(h.waits, []);
    });
    assert.equal(readFileSync(file, 'utf8'), 'old\n');
    assert.deepEqual(temps(dir), []);
  });

  it('T0-STORE-SHORT-WRITE acceptance 1: a write of fewer bytes than the UTF-8 text throws SHORT_WRITE before the rename, keeps the record and removes the temporary file; a full write lands [R1] [R2] [R3] [R4]', () => {
    const dir = scratch();
    const file = path.join(dir, 'rec.json');
    writeFileSync(file, 'old\n');
    const text = 'naïve 證據\n';
    const bytes = Buffer.from(text);
    assert.deepEqual([text.length, bytes.length], [9, 14]);
    underSeam(file, () => undefined, (h) => {
      const writing = (n: number, body: () => void) => withFs({ writeSync: (real) => (fd) => real(fd, bytes.subarray(0, n)) }, body);
      for (const n of [0, 9, 13]) {
        writing(n, () => assert.throws(() => atomicWriteText(file, text), (err) => err instanceof StoreError && err.message === `SHORT_WRITE: short write, ${n} of 14 bytes, so the file was not replaced; check the free disk space (${file})`, String(n)));
        assert.deepEqual([h.renames, readFileSync(file, 'utf8'), temps(dir)], [0, 'old\n', []], String(n));
      }
      writing(14, () => assert.equal(atomicWriteText(file, text), 14));
      assert.deepEqual([h.renames, readFileSync(file, 'utf8'), temps(dir)], [1, text, []]);
    });
  });

  it('T0-LOCK-SHORT-WRITE acceptance 1: a lock whose text is cut or refused runs no section and is removed or named, and a file that replaced it stays [R1] [R2] [R3] [R4] [R5] [R6] [R8] [R9]', () => {
    const file = path.join(scratch(), 'rec.json');
    const lock = `${file}.lock`;
    const Rec = z.object({ n: z.number() });
    const refuse = (code: string) => (real: (...a: unknown[]) => unknown) => (...a: unknown[]) => { if (code !== 'EACCES') real(...a); throw errno(code, 0); };
    const stat = (over: object) => (real: (...a: unknown[]) => unknown) => (...a: unknown[]) => Object.assign(real(...a) as object, over);
    const other = 'it may be the file of another writer';
    let closed = 0;
    writeFileSync(file, '{"n":1}\n');
    // The bytes stored, the end of the write, a fault of the cleanup, the lock file after it ('pid=': the cut one) and the cause that names it.
    for (const [cut, end, fault, left, cause] of [
      [0, 'short', {}, undefined, undefined],
      [5, 'short', {}, undefined, undefined],
      [30, 'short', {}, undefined, undefined],
      [5, 'ENOSPC', {}, undefined, undefined],
      [5, 'ENOSPC', { closeSync: (real: (fd: unknown) => unknown) => (fd: unknown) => { closed++; real(fd); throw errno('EIO', 0); } }, undefined, undefined],
      [5, 'ENOSPC', { unlinkSync: refuse('ENOENT') }, undefined, undefined],
      [5, 'ENOSPC', { lstatSync: () => () => { fs.unlinkSync(lock); throw errno('ENOENT', 0); } }, undefined, undefined],
      [5, 'ENOSPC', { unlinkSync: refuse('EACCES') }, 'pid=', 'EACCES: injected 0'],
      [5, 'ENOSPC', { fstatSync: refuse('ENOENT') }, 'pid=', 'ENOENT: injected 0'],
      [5, 'ENOSPC', {}, '', other],
      [0, 'short', {}, 'pid=1 other', other],
      [0, 'short', { fstatSync: stat({ ino: 0n }), lstatSync: stat({ ino: 0n }) }, 'pid=1 other', other],
      [0, 'short', { fstatSync: stat({ ino: 7n }), lstatSync: stat({ ino: 7n, dev: -1n }) }, 'pid=1 other', other],
    ] as const) {
      let all = 0;
      const writeSync = (real: (...a: unknown[]) => unknown) => (fd: unknown, text: unknown) => {
        all = Buffer.byteLength(String(text));
        if (cut > 0) real(fd, Buffer.from(String(text)).subarray(0, cut));
        if (left !== undefined && left !== 'pid=') {
          fs.rmSync(lock);
          fs.appendFileSync(lock, left);
        }
        if (end === 'ENOSPC') throw errno(end, 0);
        return cut;
      };
      let ran = false;
      let thrown: unknown;
      try {
        withFs({ writeSync, ...fault }, () => updateJson(file, Rec, () => { ran = true; return { n: 2 }; }));
      } catch (error) {
        thrown = error;
      }
      const row = JSON.stringify([cut, end, Object.keys(fault), left, cause]);
      const write = end === 'short' ? `SHORT_WRITE: short write, ${cut} of ${all} bytes; check the free disk space (${lock})` : 'ENOSPC: injected 0';
      const message = cause === undefined ? write : `CREATE_CLEANUP_FAILED: ${write}; the cut file may stay (${cause}); delete it only once no aidlc command is running on this state directory (${lock})`;
      const store = message !== 'ENOSPC: injected 0';
      const { code, file: named } = thrown as StoreError;
      assert.deepEqual([(thrown as Error).message, code, thrown instanceof StoreError, named], [message, message.slice(0, message.indexOf(':')), store, store ? lock : undefined], row);
      const stays = existsSync(lock) ? readFileSync(lock, 'utf8') : undefined;
      assert.deepEqual([ran, readFileSync(file, 'utf8'), left === 'pid=' ? stays?.slice(0, 4) : stays], [false, '{"n":1}\n', left], row);
      fs.rmSync(lock, { force: true });
    }
    assert.equal(closed, 1, 'a failed write closes the descriptor');
    assert.deepEqual(updateJson(file, Rec, () => ({ n: 2 })), { n: 2 });
    let synced = 0;
    assert.equal(withFs({ fsyncSync: () => () => { synced++; throw errno('EIO', 0); } }, () => createExclusive(lock, 'naïve 證據')), true);
    assert.deepEqual([synced, readFileSync(lock, 'utf8')], [1, 'naïve 證據']);
  });

  it('T0-LOCK-SHORT-WRITE acceptance 7: a cut write of a file that is not a lock is refused, and the file stays with its bytes and its name taken [R1] [R2] [R10]', () => {
    const file = path.join(scratch(), 'intent.md');
    let closed = 0;
    const writeSync = (real: (...a: unknown[]) => unknown) => (fd: unknown, text: unknown) => real(fd, Buffer.from(String(text)).subarray(0, 5));
    const closeSync = (real: (...a: unknown[]) => unknown) => (fd: unknown) => { closed++; return real(fd); };
    assert.throws(() => withFs({ writeSync, closeSync }, () => createExclusive(file, 'naïve 證據')), (err) => err instanceof StoreError && err.code === 'SHORT_WRITE' && err.file === file && err.message === `SHORT_WRITE: short write, 5 of 13 bytes; check the free disk space (${file})`);
    assert.deepEqual([closed, createExclusive(file, 'whole'), readFileSync(file, 'utf8')], [1, false, 'naïv']);
  });

  it('an fsync throwing EIO still writes with one rename', () => {
    const dir = scratch();
    const file = path.join(dir, 'rec.json');
    writeFileSync(file, 'old\n');
    underSeam(file, () => undefined, (h) => {
      withFs({ fsyncSync: () => () => { throw errno('EIO', 0); } }, () => {
        assert.equal(atomicWriteText(file, 'new text\n'), 9);
      });
      assert.equal(h.renames, 1);
      assert.deepEqual(h.waits, []);
    });
    assert.equal(readFileSync(file, 'utf8'), 'new text\n');
    assert.deepEqual(temps(dir), []);
  });
});

describe('updateJson holds its lock through the retries [R1] [R5]', () => {
  const Rec = z.object({ n: z.number().int() });
  for (const within of [false, true]) {
    it(`${within ? 'with' : 'without'} within: each wait sees this writer's lock and a second writer gets LOCKED`, () => {
      const dir = scratch();
      const file = path.join(dir, 'rec.json');
      const lock = `${file}.lock`;
      writeFileSync(file, '{"n":1}\n');
      let inSection = false;
      const owners: string[] = [];
      const competitors: unknown[] = [];
      underSeam(file, (n) => (n <= 2 ? errno('EPERM', n) : undefined), (h) => {
        const opts = within ? { within: (write: () => void) => { inSection = true; try { write(); } finally { inSection = false; } } } : {};
        const result = updateJson(file, Rec, (current) => ({ n: current!.n + 1 }), opts);
        assert.deepEqual(result, { n: 2 });
        assert.equal(h.renames, 3);
        assert.deepEqual(h.waits, [5, 10]);
      }, {
        onWait: () => {
          if (within) assert.equal(inSection, true, 'the wait runs inside the caller section');
          owners.push(readFileSync(lock, 'utf8'));
          try {
            updateJson(file, Rec, () => ({ n: 99 }), { timeoutMs: 0 });
            competitors.push('wrote');
          } catch (err) {
            competitors.push(err);
          }
        },
      });
      assert.equal(owners.length, 2);
      assert.match(owners[0]!, new RegExp(`^pid=${process.pid} at=\\S+ nonce=[a-f0-9]{8}$`));
      assert.equal(owners[1], owners[0]);
      assert.equal(competitors.length, 2);
      for (const err of competitors) assert.ok(err instanceof StoreError && err.code === 'LOCKED', String(err));
      assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { n: 2 });
      assert.equal(existsSync(lock), false);
      assert.deepEqual(temps(dir), []);
    });
  }
});

describe('T0-LOCK-RELEASE-RETRY: a refused release of a lock is repeated', () => {
  const STEPS = ['readFileSync', 'unlinkSync'] as const;
  type Refuse = (step: (typeof STEPS)[number], n: number) => Error | undefined;
  const CODES = ['EPERM', 'EACCES', 'EBUSY'] as const;
  /** One section of a new lock. `refuse` can refuse the read or the removal of the n-th try; the seam's clock moves by each wait, and `onWait` runs after it. */
  function release(refuse: Refuse, onWait: (n: number, lock: string) => void = () => {}, body: (lock: string) => number = () => 7) {
    const file = path.join(scratch(), 'rec');
    const lock = `${file}.lock`;
    const calls = { readFileSync: 0, unlinkSync: 0 };
    let outcome: { value: number } | { error: unknown };
    let own = '';
    const patch = (step: (typeof STEPS)[number]) => (real: (...a: unknown[]) => unknown) => (...a: unknown[]) => {
      calls[step]++;
      const err = calls.readFileSync > CEILING ? new Error('a try past the ceiling') : refuse(step, calls.readFileSync);
      if (err) throw err;
      return real(...a);
    };
    const waits = underSeam(file, () => undefined, (h) => withFs({ readFileSync: patch('readFileSync'), unlinkSync: patch('unlinkSync') }, () => {
      try { outcome = { value: withLock(file, (owner) => { own = owner; return body(lock); }) }; } catch (error) { outcome = { error }; }
      return h.waits;
    }), { onWait: (h) => onWait(h.waits.length, lock) });
    return { file, own, waits, tries: calls.readFileSync, removals: calls.unlinkSync, outcome: outcome!, get left() { return existsSync(lock) ? readFileSync(lock, 'utf8') : undefined; } };
  }

  it('acceptance 1: a lock file that another handle holds open is removed once the handle is closed, and the next section takes the lock [R1] [R3]', () => {
    // On Windows a real handle with no sharing (libuv's UV_FS_O_EXLOCK) refuses the read; elsewhere no open handle does, so the read is refused by hand.
    const windows = process.platform === 'win32';
    let fd: number | undefined;
    const close = () => { if (fd !== undefined) fs.closeSync(fd); fd = undefined; };
    try {
      const r = release((_step, n) => (!windows && n <= 2 ? errno('EBUSY', n) : undefined), (n) => { if (n === 2) close(); }, (lock) => { if (windows) fd = fs.openSync(lock, 0x10000000); return 7; });
      close();
      assert.deepEqual([r.outcome, r.waits, r.tries, r.removals, r.left], [{ value: 7 }, [5, 10], 3, 1, undefined]);
      assert.equal(withLock(r.file, () => 8), 8);
    } finally {
      close();
    }
  });

  for (const step of STEPS) for (const code of CODES) {
    it(`acceptance 2: ${code} of ${step} 23 times, then the lock is removed; for good, then it stays after 24 tries and 1,955 ms of waits, and the result or the error of the section stands [R1] [R3] [R4]`, () => {
      const until = (last: number): Refuse => (s, n) => (s === step && n <= last ? errno(code, n) : undefined);
      const late = release(until(23));
      assert.deepEqual([late.outcome, late.waits, late.tries, late.left], [{ value: 7 }, LADDER, 24, undefined]);
      const failure = new Error('the section');
      for (const [body, outcome] of [[() => 7, { value: 7 }], [() => { throw failure; }, { error: failure }]] as const) {
        const r = release(until(24), undefined, body);
        assert.deepEqual([r.outcome, r.waits, r.tries, r.left], [outcome, LADDER, 24, r.own]);
      }
    });
  }

  it('acceptance 3: each try reads the lock again, whatever the code of the last refusal: a lock replaced or gone between two tries is not removed [R1] [R2]', () => {
    const mixed: Refuse = (step, n) => (step === 'unlinkSync' && n <= 23 ? errno(CODES[n % 3]!, n) : undefined);
    const replaced = release(mixed, (n, lock) => { if (n === 23) writeFileSync(lock, 'pid=1 other'); });
    assert.deepEqual([replaced.outcome, replaced.waits, replaced.removals, replaced.left], [{ value: 7 }, LADDER, 23, 'pid=1 other']);
    const padded = release(mixed, (n, lock) => { if (n === 23) fs.appendFileSync(lock, '\n'); });
    assert.deepEqual([padded.outcome, padded.waits, padded.removals, padded.left], [{ value: 7 }, LADDER, 23, `${padded.own}\n`]);
    const gone = release(mixed, (_n, lock) => fs.renameSync(lock, `${lock}.gone`));
    assert.deepEqual([gone.outcome, gone.waits, gone.removals, gone.left], [{ value: 7 }, [5], 1, undefined]);
  });

  it('acceptance 4: another error is not repeated, and each nested lock has its own bound [R1] [R3] [R4]', () => {
    for (const step of STEPS) {
      const other = release((s, n) => (s === step ? errno('EIO', n) : undefined));
      assert.deepEqual([other.outcome, other.waits, other.tries, other.left], [{ value: 7 }, [], 1, other.own]);
    }
    // Tries 1 to 24 are those of the inner lock, 25 to 29 those of the outer one, whose waits end 2,030 ms after the first try of the inner one.
    const nested = release((step, n) => (step === 'unlinkSync' && n <= 28 ? errno('EBUSY', n) : undefined), undefined, (lock) => withLock(`${lock}.inner`, () => 7));
    assert.deepEqual([nested.outcome, nested.waits, nested.tries, nested.left], [{ value: 7 }, [...LADDER, 5, 10, 20, 40], 29, undefined]);
  });
});
