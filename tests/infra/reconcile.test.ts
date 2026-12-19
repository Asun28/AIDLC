import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { OperationLedger, type OperationIntent } from '../../src/coordination/reconcile.ts';
import { OperationRecord } from '../../src/core/types.ts';
import { StoreError } from '../../src/state/store.ts';
import { cleanup, iso, tmpDir } from './helpers.ts';

function intent(overrides: Partial<OperationIntent> = {}): OperationIntent {
  return {
    kind: 'deploy',
    goalId: 'goal-1',
    cardId: 'T1-A',
    target: 'staging',
    candidateDigest: 'cand-1',
    ownerGeneration: 3,
    timeoutMs: 60_000,
    effects: ['deploys staging'],
    ...overrides,
  };
}

describe('coordination/reconcile (Q18 operation recovery)', () => {
  const dir = tmpDir();
  const ledger = new OperationLedger(path.join(dir, 'operations'));
  after(() => cleanup(dir));

  it('records intent durably before anything is issued', () => {
    const rec = ledger.recordIntent(intent(), iso(0));
    assert.match(rec.id, /^op-\d{14}-[a-f0-9]{8}$/);
    assert.equal(rec.status, 'intended');
    assert.equal(rec.intentRecordedAt, iso(0));
    assert.equal(rec.issuedAt, undefined);
    assert.equal(rec.ownerGeneration, 3);
    assert.equal(rec.externallyVisible, true);
    // undefined-valued keys are dropped on disk; compare the durable shape
    assert.deepEqual(ledger.get(rec.id), JSON.parse(JSON.stringify(rec)));
    assert.deepEqual(ledger.unresolved('goal-1').map((r) => r.id), [rec.id]);
    const issued = ledger.markIssued(rec.id, 'provider-op-9', iso(1));
    assert.equal(issued.status, 'issued');
    assert.equal(issued.providerOperationId, 'provider-op-9');
    assert.equal(issued.issuedAt, iso(1));
    const running = ledger.markRunning(rec.id, iso(2));
    assert.equal(running.status, 'running');
    assert.equal(running.issuedAt, iso(1));
    const done = ledger.markResult(rec.id, 'succeeded', { evidenceRef: 'ev-1' }, iso(3));
    assert.equal(done.status, 'succeeded');
    assert.equal(done.finishedAt, iso(3));
    assert.equal(done.evidenceRef, 'ev-1');
    assert.deepEqual(ledger.unresolved('goal-1'), []);
  });

  it('reconcile keeps UNKNOWN explicit when the provider cannot resolve the outcome', () => {
    const rec = ledger.recordIntent(intent({ candidateDigest: 'cand-unknown' }), iso(10));
    ledger.markIssued(rec.id, undefined, iso(11));
    const unknown = ledger.reconcile(rec.id, () => ({ status: 'UNKNOWN', detail: 'provider status endpoint timed out' }), iso(12));
    assert.equal(unknown.status, 'UNKNOWN');
    assert.equal(unknown.reconciledAt, iso(12));
    assert.equal(unknown.error, 'provider status endpoint timed out');
    assert.equal(unknown.finishedAt, undefined);
    // still unresolved: blocks new mutations until resolved
    assert.ok(ledger.unresolved('goal-1').some((r) => r.id === rec.id));
    // a later lookup that finds the result resolves it
    const found = ledger.reconcile(rec.id, () => ({ status: 'succeeded', providerOperationId: 'late-42', evidenceRef: 'ev-late' }), iso(13));
    assert.equal(found.status, 'succeeded');
    assert.equal(found.providerOperationId, 'late-42');
    assert.equal(found.finishedAt, iso(13));
    // terminal records are returned unchanged without calling lookup
    let called = false;
    const same = ledger.reconcile(rec.id, () => {
      called = true;
      return { status: 'failed' };
    });
    assert.equal(called, false);
    assert.equal(same.status, 'succeeded');
  });

  it('reconcile reports running with the provider id and keeps it unresolved', () => {
    const rec = ledger.recordIntent(intent({ candidateDigest: 'cand-running' }), iso(20));
    const running = ledger.reconcile(rec.id, () => ({ status: 'running', providerOperationId: 'p-1' }), iso(21));
    assert.equal(running.status, 'running');
    assert.equal(running.providerOperationId, 'p-1');
    assert.ok(ledger.unresolved('goal-1', 'T1-A').some((r) => r.id === rec.id));
    assert.equal(ledger.unresolved('goal-1', 'T9-NOPE').length, 0);
  });

  for (const stale of [{ status: 'running' }, { status: 'UNKNOWN', detail: 'lookup timed out' }, { status: 'failed', error: 'stale' }] as const) {
    it(`T0-RECONCILE-KEEP-TERMINAL acceptance 1: a ${stale.status} lookup after another ledger saved succeeded returns and keeps that record`, () => {
      const [a, b] = [new OperationLedger(path.join(dir, `keep-${stale.status}`)), new OperationLedger(path.join(dir, `keep-${stale.status}`))];
      const id = a.recordIntent(intent({ goalId: 'goal-keep' }), iso(0)).id;
      a.markIssued(id, 'p-1', iso(1));
      let settled: unknown;
      const got = a.reconcile(id, () => ((settled = b.markResult(id, 'succeeded', { evidenceRef: 'confirmed' }, iso(2))), stale), iso(3));
      const want = JSON.parse(JSON.stringify(settled));
      assert.deepEqual([got, a.get(id), a.unresolved('goal-keep')], [want, want, []]);
    });
  }

  it('unresolved() lists intended/issued/running/UNKNOWN and nothing terminal', () => {
    const l = new OperationLedger(path.join(dir, 'ops2'));
    const a = l.recordIntent(intent({ candidateDigest: 'a' }), iso(0));
    const b = l.recordIntent(intent({ candidateDigest: 'b' }), iso(1));
    const c = l.recordIntent(intent({ candidateDigest: 'c' }), iso(2));
    const d = l.recordIntent(intent({ candidateDigest: 'd' }), iso(3));
    const e = l.recordIntent(intent({ candidateDigest: 'e' }), iso(4));
    const f = l.recordIntent(intent({ candidateDigest: 'f' }), iso(5));
    l.markIssued(b.id, 'x', iso(6));
    l.markRunning(c.id, iso(7));
    l.reconcile(d.id, () => ({ status: 'UNKNOWN', detail: '?' }), iso(8));
    l.markResult(e.id, 'failed', { error: 'boom' }, iso(9));
    l.markResult(f.id, 'cancelled', {}, iso(10));
    assert.deepEqual(
      l.unresolved('goal-1').map((r) => r.status),
      ['intended', 'issued', 'running', 'UNKNOWN'],
    );
    assert.deepEqual(l.unresolved('goal-1').map((r) => r.id), [a.id, b.id, c.id, d.id]);
    assert.equal(l.list({ status: 'failed' })[0]?.error, 'boom');
    assert.equal(l.list({ goalId: 'other' }).length, 0);
  });

  it('findDuplicate detects an equivalent in-flight operation (same target + candidate, honouring idempotency keys)', () => {
    const l = new OperationLedger(path.join(dir, 'ops3'));
    const first = l.recordIntent(intent({ idempotencyKey: 'k1' }), iso(0));
    assert.equal(l.findDuplicate(intent())?.id, first.id);
    assert.equal(l.findDuplicate(intent({ idempotencyKey: 'k1' }))?.id, first.id);
    assert.equal(l.findDuplicate(intent({ idempotencyKey: 'k2' })), undefined);
    assert.equal(l.findDuplicate(intent({ candidateDigest: 'cand-2' })), undefined);
    assert.equal(l.findDuplicate(intent({ target: 'production' })), undefined);
    assert.equal(l.findDuplicate(intent({ kind: 'rollback' })), undefined);
    // a failed or cancelled operation is not a duplicate; a succeeded one still is (no double deploy)
    l.markResult(first.id, 'failed', {}, iso(1));
    assert.equal(l.findDuplicate(intent()), undefined);
    const second = l.recordIntent(intent(), iso(2));
    l.markResult(second.id, 'succeeded', {}, iso(3));
    assert.equal(l.findDuplicate(intent())?.id, second.id);
  });

  it('unknown operation ids throw', () => {
    assert.throws(() => ledger.markIssued('op-missing', 'x'), /unknown operation/);
    assert.throws(() => ledger.reconcile('op-missing', () => ({ status: 'failed' })), /unknown operation/);
    assert.equal(ledger.get('op-missing'), undefined);
  });
});

describe('recordIntent refuses a record the ledger cannot read (T0-OPS-INTENT-KIND)', () => {
  const dir = tmpDir();
  const ledger = new OperationLedger(path.join(dir, 'operations'));
  after(() => cleanup(dir));

  it('writes no file for an unsupported kind, and the existing record stays readable', () => {
    const kept = ledger.recordIntent(intent(), iso(0));
    assert.throws(() => ledger.recordIntent(intent({ kind: 'cleanup' as never }), iso(1)));
    assert.deepEqual(readdirSync(ledger.dir), [`${kept.id}.json`]);
    assert.deepEqual(ledger.list().map((r) => r.id), [kept.id]);
  });
});

// Card T0-LEDGER-READS-STRICT: OperationLedger.listStrict reads every listed `.json` entry, and one that cannot be read fails the read.
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (err) {
    return err;
  }
  return undefined;
}

describe('T0-LEDGER-READS-STRICT', () => {
  const root = tmpDir();
  after(() => cleanup(root));

  it('T0-LEDGER-READS-STRICT acceptance 1, R1: listStrict returns each .json record, sorted by intentRecordedAt then id', () => {
    const dir = path.join(root, 'a1');
    mkdirSync(dir);
    for (const [id, at] of [['op-z', iso(0)], ['op-a', iso(1)], ['op-a-b', iso(1)]]) writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ ...intent(), id, intentRecordedAt: at, status: 'intended' }));
    for (const name of ['op-c.json.tmp-1-0123abcd', 'op-d.JSON']) writeFileSync(path.join(dir, name), '{');
    assert.deepEqual(new OperationLedger(dir).listStrict().map((r) => r.id), ['op-z', 'op-a', 'op-a-b']);
  });

  it('T0-LEDGER-READS-STRICT acceptance 2, R2: listStrict of a ledger whose directory does not exist is empty', () => {
    assert.deepEqual(new OperationLedger(path.join(root, 'absent')).listStrict(), []);
  });

  const rows: Array<[string, (dir: string) => { code: string; file: string; detail: string }]> = [
    ['R3: a listed link to a missing target throws READ_FAILED with its path', (dir) => {
      mkdirSync(dir);
      const file = path.join(dir, 'op-gone.json');
      symlinkSync(path.join(root, 'missing-target'), file, 'junction');
      return { code: 'READ_FAILED', file, detail: (thrown(() => readFileSync(file, 'utf8')) as Error).message };
    }],
    ['R4: an entry that is not JSON throws MALFORMED_JSON', (dir) => {
      mkdirSync(dir);
      writeFileSync(path.join(dir, 'op-x.json'), '{');
      return { code: 'MALFORMED_JSON', file: path.join(dir, 'op-x.json'), detail: (thrown(() => JSON.parse('{')) as Error).message };
    }],
    ['R4: an entry that fails the OperationRecord schema throws SCHEMA_VIOLATION', (dir) => {
      mkdirSync(dir);
      writeFileSync(path.join(dir, 'op-x.json'), '{}');
      const issues = OperationRecord.safeParse({}).error?.issues ?? [];
      return { code: 'SCHEMA_VIOLATION', file: path.join(dir, 'op-x.json'), detail: issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
    }],
    ['R9: a regular file at the ledger path throws READ_FAILED with that path', (dir) => {
      writeFileSync(dir, '');
      return { code: 'READ_FAILED', file: dir, detail: (thrown(() => readdirSync(dir)) as Error).message };
    }],
  ];
  for (const [i, [name, setup]] of rows.entries()) {
    it(`T0-LEDGER-READS-STRICT acceptance 3, ${name}`, () => {
      const dir = path.join(root, `a3-${i}`);
      const want = setup(dir);
      const err = thrown(() => new OperationLedger(dir).listStrict());
      assert.ok(err instanceof StoreError, String(err));
      assert.deepEqual({ code: err.code, file: err.file, message: err.message }, { code: want.code, file: want.file, message: `${want.code}: ${want.detail} (${want.file})` });
    });
  }
});
