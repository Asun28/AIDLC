import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { GENESIS_HASH, Journal, currentActor, resolveSessionId, setActorForTests, sha256 } from '../../src/state/journal.ts';
import { StoreError, setLockObserverForTests } from '../../src/state/store.ts';
import type { JournalEvent } from '../../src/core/types.ts';
import { verifyAudit } from '../../src/audit/verifier.ts';
import { actor, cleanup, failingFs, fsError, skipHostContract, tmpDir } from './helpers.ts';

describe('state/journal (Q12 evidence chain)', () => {
  const dir = tmpDir();
  after(() => {
    cleanup(dir);
    setActorForTests(undefined);
  });

  it('head() on an empty journal is the genesis hash', () => {
    const j = Journal.forGoal(dir, 'empty');
    assert.equal(j.exists(), false);
    assert.deepEqual(j.head(), { seq: -1, hash: GENESIS_HASH });
    assert.deepEqual(j.readAll(), []);
    const v = j.verify();
    assert.equal(v.ok, true);
    assert.equal(v.events, 0);
    assert.equal(v.head, GENESIS_HASH);
  });

  it('append builds a hash chain and verify() passes', () => {
    const j = Journal.forGoal(dir, 'g1');
    const a = actor('session-a', 11);
    const e0 = j.append({ type: 'GOAL_CREATED', goalId: 'g1', generation: 0, actor: a, data: { size: 'T1' } });
    const e1 = j.append({ type: 'CARD_DISPATCHED', goalId: 'g1', cardId: 'T1-FOO', actor: a, data: { childRef: 'c1' } });
    const e2 = j.append({ type: 'NOTE', goalId: 'g1', actor: a });
    assert.equal(e0.seq, 0);
    assert.equal(e0.prevHash, GENESIS_HASH);
    assert.equal(e1.seq, 1);
    assert.equal(e1.prevHash, e0.hash);
    assert.equal(e2.prevHash, e1.hash);
    assert.match(e2.hash, /^[a-f0-9]{64}$/);
    assert.deepEqual(j.head(), { seq: 2, hash: e2.hash });
    const v = j.verify();
    assert.equal(v.ok, true);
    assert.equal(v.events, 3);
    assert.equal(v.head, e2.hash);
    assert.deepEqual(v.problems, []);
    assert.deepEqual(
      j.readAll().map((e) => e.type),
      ['GOAL_CREATED', 'CARD_DISPATCHED', 'NOTE'],
    );
    assert.deepEqual(j.filter((e) => e.cardId === 'T1-FOO').map((e) => e.seq), [1]);
  });

  it('tampering with a middle line is reported at that line as an altered hash', () => {
    const j = Journal.forGoal(dir, 'tamper');
    const a = actor('session-a');
    j.append({ type: 'NOTE', actor: a, data: { i: 0 } });
    j.append({ type: 'NOTE', actor: a, data: { i: 1 } });
    j.append({ type: 'NOTE', actor: a, data: { i: 2 } });
    const lines = readFileSync(j.file, 'utf8').split('\n').filter((l) => l.trim());
    const middle = JSON.parse(lines[1]!) as { data: { i: number } };
    middle.data.i = 99; // alter content, keep the stored hash
    lines[1] = JSON.stringify(middle);
    writeFileSync(j.file, lines.join('\n') + '\n', 'utf8');
    const v = j.verify();
    assert.equal(v.ok, false);
    assert.equal(v.events, 3);
    assert.deepEqual(
      v.problems.map((p) => [p.line, p.problem]),
      [[2, 'event hash mismatch (altered content)']],
    );
  });

  it('deleting a line is reported as a sequence gap and broken previous hash', () => {
    const j = Journal.forGoal(dir, 'gap');
    const a = actor('session-a');
    j.append({ type: 'NOTE', actor: a, data: { i: 0 } });
    j.append({ type: 'NOTE', actor: a, data: { i: 1 } });
    j.append({ type: 'NOTE', actor: a, data: { i: 2 } });
    const lines = readFileSync(j.file, 'utf8').split('\n').filter((l) => l.trim());
    lines.splice(1, 1);
    writeFileSync(j.file, lines.join('\n') + '\n', 'utf8');
    const v = j.verify();
    assert.equal(v.ok, false);
    const problems = v.problems.filter((p) => p.line === 2).map((p) => p.problem);
    assert.ok(problems.includes('sequence gap: expected 1, found 2'), JSON.stringify(v.problems));
    assert.ok(problems.includes('previous hash mismatch'), JSON.stringify(v.problems));
  });

  it('a malformed line and a schema-violating line are reported without throwing', () => {
    const j = Journal.forGoal(dir, 'malformed');
    j.append({ type: 'NOTE', actor: actor('s') });
    writeFileSync(j.file, readFileSync(j.file, 'utf8') + 'not json\n' + JSON.stringify({ seq: 1 }) + '\n', 'utf8');
    const v = j.verify();
    assert.equal(v.ok, false);
    assert.equal(v.problems.find((p) => p.line === 2)?.problem, 'malformed JSON');
    assert.match(v.problems.find((p) => p.line === 3)?.problem ?? '', /^schema:/);
  });

  it('currentActor is cached and can be replaced for tests; append uses it by default', () => {
    const a = actor('injected', 7);
    setActorForTests(a);
    assert.deepEqual(currentActor(), a);
    const j = Journal.host(dir);
    const e = j.append({ type: 'LEASE_ACQUIRED' });
    assert.deepEqual(e.actor, a);
    setActorForTests(undefined);
    const real = currentActor();
    assert.equal(real.pid, process.pid);
    assert.match(real.processStart, /Z$/);
  });

  it('sha256 helper produces lowercase hex', () => {
    assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('state/journal session identity (T0-SESSION-IDENTITY)', () => {
  const state = tmpDir();
  after(() => {
    cleanup(state);
    setActorForTests(undefined);
  });

  it('session precedence: AIDLC_SESSION, then the Claude Code session, then the persisted default token', () => {
    const base: NodeJS.ProcessEnv = { AIDLC_STATE_DIR: state };
    // Claude Code exports its session to every Bash and PowerShell subprocess as CLAUDE_CODE_SESSION_ID.
    assert.deepEqual(resolveSessionId({ ...base, CLAUDE_CODE_SESSION_ID: 'cc-1' }, state), { session: 'cc-1', source: 'claude' });
    // the explicit override wins over both Claude variables
    assert.deepEqual(resolveSessionId({ ...base, AIDLC_SESSION: 'win-A', CLAUDE_CODE_SESSION_ID: 'cc-1', CLAUDE_SESSION_ID: 'legacy-1' }, state), { session: 'win-A', source: 'env' });
    assert.deepEqual(resolveSessionId({ ...base, CLAUDE_CODE_SESSION_ID: 'cc-1', CLAUDE_SESSION_ID: 'legacy-1' }, state), { session: 'cc-1', source: 'claude' });
    // none set: the persisted default token, unchanged
    writeFileSync(path.join(state, 'session-default'), 'default-abcd1234\n', 'utf8');
    assert.deepEqual(resolveSessionId(base, state), { session: 'default-abcd1234', source: 'default' });
    // T1-SWEEP2-FLAGS acceptance 1: the older CLAUDE_SESSION_ID, which Claude Code never exported, is not read; an empty CLAUDE_CODE_SESSION_ID is unset
    assert.deepEqual(resolveSessionId({ ...base, CLAUDE_SESSION_ID: 'legacy-1' }, state), { session: 'default-abcd1234', source: 'default' });
    assert.deepEqual(resolveSessionId({ ...base, CLAUDE_CODE_SESSION_ID: '', CLAUDE_SESSION_ID: 'legacy-1' }, state), { session: 'default-abcd1234', source: 'default' });
    // currentActor carries the resolved value
    setActorForTests(undefined);
    assert.equal(currentActor({ ...base, CLAUDE_CODE_SESSION_ID: 'cc-1' }).session, 'cc-1');
    setActorForTests(undefined);
  });
});

describe('state/journal reads a journal as empty only on ENOENT (T0-JOURNAL-READ-ENOENT)', () => {
  const dir = tmpDir();
  after(() => cleanup(dir));
  /** The four public readers of `j`, each with what it answers for a journal file that is not there. */
  const readers = (j: Journal): Array<[string, () => unknown, unknown]> => [
    ['readAll', () => j.readAll(), []],
    ['head', () => j.head(), { seq: -1, hash: GENESIS_HASH }],
    ['verify', () => j.verify(), { ok: true, events: 0, head: GENESIS_HASH, problems: [] }],
    ['filter', () => j.filter(() => true), []],
  ];
  /** Asserts that `err` is the READ_FAILED store error of `file` with the message of `message`, field by field. */
  const isReadFailed = (err: unknown, file: string, message: string): boolean => {
    assert.ok(err instanceof StoreError, String(err));
    assert.deepEqual({ code: err.code, file: err.file, message: err.message }, { code: 'READ_FAILED', file, message: `READ_FAILED: ${message} (${file})` });
    return true;
  };
  /** The READ_FAILED store error of `file` whose message carries `code`. */
  const refusedWith = (file: string, code: string) => (err: unknown): boolean => err instanceof StoreError && err.code === 'READ_FAILED' && err.file === file && err.message.includes(code);

  it('T0-JOURNAL-READ-ENOENT acceptance 1 - only a read error with the code ENOENT is an empty journal', () => {
    const j = Journal.forGoal(path.join(dir, 'unseen'), 'g-1');
    assert.equal(existsSync(j.file), false);
    const empty: Array<[string, string]> = [
      ['ENOENT', 'ENOENT: no such file or directory, open'],
      ['ENOENT', 'a message that names no code'],
    ];
    const refused: Array<[string | undefined, string]> = [
      ['EACCES', 'EACCES: permission denied, open'],
      ['ENOTDIR', 'ENOTDIR: not a directory, open'],
      ['ELOOP', 'ELOOP: too many symbolic links encountered, open'],
      ['EPERM', 'EPERM: operation not permitted, open'],
      ['EISDIR', 'EISDIR: illegal operation on a directory, read'],
      ['EIO', 'EIO: i/o error, read'],
      ['EACCES', 'a denied read of ENOENT.jsonl'],
      ['enoent', 'a code in another letter case'],
      [undefined, 'an error with no code'],
    ];
    for (const [name, read, missing] of readers(j)) {
      for (const [code, message] of empty) {
        assert.deepEqual(failingFs('readFileSync', j.file, fsError(code, message), read), missing, `${name} ${code}: ${message}`);
      }
      for (const [code, message] of refused) {
        assert.throws(() => failingFs('readFileSync', j.file, fsError(code, message), read), (err: unknown) => isReadFailed(err, j.file, message), `${name} ${code}: ${message}`);
      }
    }
  });

  it('T0-JOURNAL-READ-ENOENT acceptance 2 - a directory at the journal path is READ_FAILED, and a journal under a regular file is READ_FAILED on POSIX and empty on Windows', () => {
    const real = path.join(dir, 'real');
    const directory = path.join(real, 'g-dir.jsonl');
    mkdirSync(directory, { recursive: true });
    for (const [name, read] of readers(new Journal(directory))) assert.throws(read, refusedWith(directory, 'EISDIR'), `${name} a directory`);

    const plain = path.join(real, 'plain');
    writeFileSync(plain, 'text', 'utf8');
    const under = new Journal(path.join(plain, 'g.jsonl'));
    // Under a regular file POSIX answers ENOTDIR and Windows answers that there is no entry, which no reader can tell from a missing file.
    for (const [name, read, missing] of readers(under)) {
      if (process.platform === 'win32') assert.deepEqual(read(), missing, `${name} under a regular file`);
      else assert.throws(read, refusedWith(under.file, 'ENOTDIR'), `${name} under a regular file`);
    }
    for (const [name, read, missing] of readers(new Journal(path.join(real, 'none', 'g.jsonl')))) assert.deepEqual(read(), missing, `${name} missing`);
  });

  const noModes = process.platform === 'win32' ? 'Windows has no POSIX mode bits, so a directory mode cannot hide a journal' : process.getuid?.() === 0 ? 'root reads through any directory mode' : false;
  it('T0-JOURNAL-READ-ENOENT acceptance 3 - a journal in a directory without search permission is READ_FAILED (EACCES), read directly or through verifyAudit', (t) => {
    if (noModes) return skipHostContract(t, noModes);
    const journalDir = path.join(dir, 'locked', 'journal');
    const j = Journal.forGoal(journalDir, 'g-locked');
    const a = actor('session-locked', 21);
    j.append({ type: 'GOAL_CREATED', goalId: 'g-locked', actor: a, ts: '2026-09-11T10:00:00.000Z' });
    j.append({ type: 'NOTE', goalId: 'g-locked', actor: a, ts: '2026-09-11T10:00:01.000Z' });
    const denied = refusedWith(j.file, 'EACCES');
    try {
      chmodSync(journalDir, 0o600);
      for (const [name, read] of readers(j)) assert.throws(read, denied, name);
      assert.throws(() => verifyAudit({ goalId: 'g-locked', journal: j, now: '2026-09-11T10:00:02.000Z' }), denied, 'verifyAudit');
    } finally {
      chmodSync(journalDir, 0o755);
    }
    assert.equal(j.readAll().length, 2);
  });
});

describe('state/journal seals one verified snapshot (T0-JOURNAL-SEAL-SNAPSHOT)', () => {
  const dir = tmpDir();
  const a = actor('session-seal', 31);
  after(() => cleanup(dir));
  /** The bytes of `j`, and whether its append lock is there. */
  const stored = (j: Journal): [string | undefined, boolean] => [j.exists() ? readFileSync(j.file, 'utf8') : undefined, existsSync(`${j.file}.append.lock`)];
  /** A new journal with a valid chain of one event for each of `goals`, its lines then passed through `edit`. */
  const history = (name: string, goals: Array<string | undefined>, edit?: (lines: string[]) => string[]): Journal => {
    const j = Journal.forGoal(dir, name);
    for (const goalId of goals) j.append({ type: 'NOTE', goalId, actor: a });
    if (edit) writeFileSync(j.file, edit(readFileSync(j.file, 'utf8').trimEnd().split('\n')).map((l) => `${l}\n`).join(''), 'utf8');
    return j;
  };

  it('acceptance 1 - only a verified history for one goal reaches the predicate [R1]', () => {
    const ggg = ['g', 'g', 'g'];
    const rows: Array<[string, Array<string | undefined>, ((lines: string[]) => string[])?, string?, string?]> = [
      ['an empty goal id', ['', ''], undefined, '', ''],
      ['a blank goal id', [' ', ' '], undefined, ' ', ' '],
      ['an event of another goal', ggg, undefined, 'g', 'h'],
      ['a missing journal', []],
      ['an empty journal', ggg, () => []],
      ['blank lines only', ggg, () => ['', ' ']],
      ['a malformed earlier line', ggg, ([, ...rest]) => ['not json', ...rest]],
      ['an earlier edit under an unchanged tail', ggg, ([x, ...rest]) => [x!.replace('"data":{}', '"data":{"i":9}'), ...rest]],
      ['an earlier line with a field outside the schema', ggg, ([x, ...rest]) => [x!.replace('{', '{"extra":1,'), ...rest]],
      ['an added __proto__ field', ggg, ([x, ...rest]) => [x!.replace('{', '{"__proto__":{"i":1},'), ...rest]],
      ['a blank line between two events', ggg, ([x, ...rest]) => [x!, '', ...rest]],
      ['a second goal id in one line', ggg, ([x, ...rest]) => [x!.replace('{', '{"goalId":"h",'), ...rest]],
      ['a removed earlier line', ggg, ([x, , z]) => [x!, z!]],
      ['a history of another goal', ['h', 'h']],
      ['one earlier event of another goal', ['g', 'h', 'g']],
      ['one earlier event with no goal', ['g', undefined, 'g']],
    ];
    for (const [name, goals, edit, goalId = 'g', eventGoal = 'g'] of rows) {
      const j = history(name.replaceAll(' ', '-'), goals, edit);
      const before = stored(j);
      let calls = 0;
      assert.throws(() => j.seal(goalId, { goalId: eventGoal, actor: a }, () => ++calls > 0), { code: 'SEAL_REFUSED', file: j.file }, name);
      assert.deepEqual([calls, stored(j)], [0, before], name);
    }
  });

  it('acceptance 1 - number, byte and nested __proto__ edits that decode to the hashed event [R1]', () => {
    for (const [name, data, from, to] of [['1e400', null, 'null', '1e400'], ['invalid-utf8', '\uFFFD', '\uFFFD', '\xff'], ['nested-proto', {}, '{}', '{"__proto__":{"i":1}}']] as const) {
      const j = Journal.forGoal(dir, name);
      j.append({ type: 'NOTE', goalId: 'g', actor: a, data: { v: data } });
      const [head, tail] = readFileSync(j.file, 'utf8').split(from) as [string, string];
      writeFileSync(j.file, Buffer.concat([Buffer.from(head), Buffer.from(to, 'latin1'), Buffer.from(tail)]));
      assert.equal(j.verify().ok, true, name);
      assert.throws(() => j.seal('g', { goalId: 'g', actor: a }, () => assert.fail('called')), { code: 'SEAL_REFUSED' }, name);
    }
  });

  it('acceptance 1 - a seal event with a __proto__ key, which its hash leaves out, is refused [R1]', () => {
    const j = history('proto-input', ['g']);
    assert.throws(() => j.seal('g', { goalId: 'g', actor: a, data: { x: JSON.parse('{"__proto__":{"i":1}}') } }, () => true), { code: 'SEAL_REFUSED' });
    // Names and texts that only hold the key name are hashed: they are sealed, and sealed over, with an ordinary event that holds them.
    const data = { 'example"__proto__': 1, list: [null, { v: '{"__proto__":1}' }] };
    j.append({ type: 'NOTE', goalId: 'g', actor: a, data });
    assert.deepEqual(j.seal('g', { goalId: 'g', actor: a, data }, () => true).data, data);
    // A failed append can leave a whole event without its line feed (removePart); that history is sealed.
    writeFileSync(j.file, readFileSync(j.file, 'utf8').trimEnd());
    assert.equal(j.seal('g', { goalId: 'g', actor: a }, () => true).seq, 3);
    assert.deepEqual(j.verify().problems, []);
  });

  it('acceptance 2 - seal decisions use one locked snapshot [R2]', async () => {
    const fail = () => { throw new Error('refused by the caller'); };
    for (const [name, verdict] of Object.entries<() => unknown>({ true: () => true, false: () => false, throw: fail, promise: () => Promise.resolve(true), rejection: () => Promise.reject(new Error('late')), truthy: () => 1 })) {
      const j = history(name, ['g', 'g']);
      // One more event lands after the call of the seal and before its lock.
      setLockObserverForTests(() => {
        setLockObserverForTests(undefined);
        j.append({ type: 'GOAL_STATE', goalId: 'g', actor: a });
      });
      let between: JournalEvent[] = [];
      let bytes: string | undefined;
      // Inherited fields, which a spread of the input drops, and values that the stored line holds in another form.
      const sealer = { ...a, role: 'not in the schema', toJSON: () => undefined };
      const input = Object.create({ goalId: 'g', cardId: 'T0-A', generation: 2, actor: sealer, data: { entries: 1, at: new Date(0), none: undefined }, ts: '2026-09-11T10:00:00.000Z' }) as Parameters<Journal['seal']>[1];
      const seal = () => j.seal('g', input, (events) => {
        [between, bytes] = [j.readAll(), stored(j)[0]];
        assert.deepEqual([events, events[2]?.type, stored(j)[1]], [between, 'GOAL_STATE', true], name);
        events.length = 0;
        return verdict() as boolean;
      });
      if (name === 'true') {
        const event = seal();
        const { hash, ...body } = event;
        assert.deepEqual(body, { seq: 3, ts: '2026-09-11T10:00:00.000Z', type: 'MANIFEST_SEALED', goalId: 'g', cardId: 'T0-A', generation: 2, actor: a, data: { entries: 1, at: '1970-01-01T00:00:00.000Z' }, prevHash: between[2]!.hash });
        assert.deepEqual(stored(j), [`${bytes}${JSON.stringify(event)}\n`, false]);
        assert.deepEqual(j.verify(), { ok: true, events: 4, head: hash, problems: [] });
        setActorForTests(sealer); // the actor of a seal whose input names none
        j.seal('g', { goalId: 'g' }, () => true);
        setActorForTests(undefined);
        assert.deepEqual(j.verify().problems, []);
      } else {
        assert.throws(seal, name === 'throw' ? /^Error: refused by the caller$/ : { code: 'SEAL_REFUSED' }, name);
        assert.deepEqual(stored(j), [bytes, false], name);
      }
    }
    // A rejection that nobody handles fails this test here.
    await new Promise((resolve) => setImmediate(resolve));
  });
});

describe('state/journal hashes an event as its line stores it (T0-JOURNAL-STORED-HASH)', () => {
  const dir = tmpDir();
  const a = { session: 's', pid: 7, processStart: '2026-09-11T00:00:00.000Z', host: 'h' };
  const ts = '2026-09-11T10:00:00.000Z';
  after(() => cleanup(dir));

  it('acceptance 1 - an event whose input is not the stored form verifies, and so does the next append [R1] [R2]', () => {
    const at = '1970-01-01T00:00:00.000Z';
    const raw = (JSON as unknown as { rawJSON: (text: string) => unknown }).rawJSON;
    const rows: Array<[string, Record<string, unknown>, Record<string, unknown>, typeof a?]> = [
      ['a Date', { at: new Date(0) }, { at }],
      ['a nested Date', { list: [{ at: new Date(0) }] }, { list: [{ at }] }],
      ['a URL', { url: new URL('https://example.test/a') }, { url: 'https://example.test/a' }],
      ['a Buffer', { bytes: Buffer.from('hi') }, { bytes: { type: 'Buffer', data: [104, 105] } }],
      ['raw JSON numbers that decode to values JSON stores in another form', { big: raw('1e400'), zero: raw('-0') }, { big: null, zero: 0 }],
      ['an actor key outside the schema', {}, {}, { ...a, role: 'x' } as typeof a],
    ];
    for (const [name, data, storedData, actorInput = a] of rows) {
      const j = Journal.forGoal(dir, name.replaceAll(' ', '-'));
      const event = j.append({ type: 'NOTE', actor: actorInput, data });
      assert.deepEqual([event.data, event.actor], [storedData, a], name);
      const next = j.append({ type: 'NOTE', actor: a });
      assert.deepEqual(j.verify().problems, [], name);
      assert.deepEqual(j.readAll(), [event, next], name);
    }
  });

  it('acceptance 2 - plain events keep the lines that main wrote before this card [R3]', () => {
    const j = Journal.forGoal(dir, 'plain');
    j.append({ type: 'GOAL_CREATED', goalId: 'g', generation: 0, ts, actor: a, data: { b: [1.5, null, { z: true, a: 'é"\\\n' }], 2: -3, a: {}, 1: '' } });
    j.append({ type: 'CARD_DISPATCHED', goalId: 'g', cardId: 'T0-A', generation: 2, ts, actor: a, data: { n: 1e21, list: [] } });
    j.append({ type: 'NOTE', ts, actor: a });
    assert.deepEqual(readFileSync(j.file, 'utf8').split('\n'), [
      String.raw`{"seq":0,"ts":"2026-09-11T10:00:00.000Z","type":"GOAL_CREATED","goalId":"g","generation":0,"actor":{"session":"s","pid":7,"processStart":"2026-09-11T00:00:00.000Z","host":"h"},"data":{"1":"","2":-3,"b":[1.5,null,{"z":true,"a":"é\"\\\n"}],"a":{}},"prevHash":"0000000000000000000000000000000000000000000000000000000000000000","hash":"47d1667e6df9653c23126397899b3ba80dc85de8567a5f1a6dc531e3c899e640"}`,
      String.raw`{"seq":1,"ts":"2026-09-11T10:00:00.000Z","type":"CARD_DISPATCHED","goalId":"g","cardId":"T0-A","generation":2,"actor":{"session":"s","pid":7,"processStart":"2026-09-11T00:00:00.000Z","host":"h"},"data":{"n":1e+21,"list":[]},"prevHash":"47d1667e6df9653c23126397899b3ba80dc85de8567a5f1a6dc531e3c899e640","hash":"cf5802904b544a7846b945105c8edbb9e579cafa426eb3773671140ab5eab9db"}`,
      String.raw`{"seq":2,"ts":"2026-09-11T10:00:00.000Z","type":"NOTE","actor":{"session":"s","pid":7,"processStart":"2026-09-11T00:00:00.000Z","host":"h"},"data":{},"prevHash":"cf5802904b544a7846b945105c8edbb9e579cafa426eb3773671140ab5eab9db","hash":"db2d4d14dce2992668c93352783518618a33147c377f14655379553bda49bef5"}`,
      '',
    ]);
  });

  it('acceptance 3 - a BigInt, a cycle and an event the schema refuses throw, write nothing and leave no lock [R4]', () => {
    const cycle: Record<string, unknown> = {};
    cycle['self'] = cycle;
    for (const [name, input, error] of [['bigint', { data: { n: 1n } }, TypeError], ['cycle', { data: cycle }, /./], ['schema', { generation: -1 }, { name: 'ZodError' }]] as const) {
      const j = Journal.forGoal(dir, name);
      const refused = () => assert.throws(() => j.append({ type: 'NOTE', actor: a, ...input }), error, name);
      refused();
      assert.equal(j.exists(), false, name);
      j.append({ type: 'NOTE', actor: a });
      const before = readFileSync(j.file);
      refused();
      assert.deepEqual([readFileSync(j.file), existsSync(`${j.file}.append.lock`)], [before, false], name);
    }
  });
});
