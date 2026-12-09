// Card T0-FM-COMMENT-FAST-PATH: text that holds no hash is read without a run of the yaml lexer, and every result is as on main.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { CST, Lexer } from 'yaml';
import { parseCardText } from '../../src/artifacts/card.ts';
import { commentStart, referenceCuts, stripComment } from '../../src/artifacts/frontmatter.ts';

/** The number of yaml lexer runs made from now on; each run still lexes, and node:test restores the method when `t` ends. */
function lexerRuns(t: TestContext): () => number {
  const spy = t.mock.method(Lexer.prototype, 'lex');
  return () => spy.mock.callCount();
}

/** Where main reads a comment in a one-line value: the first comment token of `k: <value>` after the value's start, else -1. */
function mainCommentStart(value: string): number {
  let at = -'k: '.length;
  let scalar = false;
  for (const source of new Lexer().lex(`k: ${value}`)) {
    if (source === CST.SCALAR) scalar = true;
    else if (source !== CST.DOCUMENT && source !== CST.FLOW_END) {
      if (!scalar && CST.tokenType(source) === 'comment' && at > 0) return at;
      scalar = false;
      at += source.length;
    }
  }
  return -1;
}

const CARD = ['---', 'id: T1-A', 'title: one deliverable', 'status: todo', 'branch: T1-A', 'worktree: C:/wt/T1-A', 'allow_paths:', '  - src/foo.ts', '  - tests/foo.test.ts', 'dod_command: node --test tests/foo.test.ts', 'dod_exit: 0', 'acceptance:', '  - 1. foo returns bar. [dod arm 1]', 'budget: 40', '---', '', '# T1-A', '', '## Deliverable', 'One deliverable.', '', '## Acceptance', '```powershell', 'node --test tests/foo.test.ts', '```', '- Expected exit code: 0', ''].join('\n');

test('acceptance 1: a value and a front matter with no hash are read with no lexer run', (t) => {
  const runs = lexerRuns(t);
  for (const value of ['', 'src/foo.ts', 'node --test tests/foo.test.ts', '"a: b"', "it's", '1. foo returns bar. [dod arm 1]']) {
    assert.equal(commentStart(value), -1, value);
    assert.equal(stripComment(` ${value} `), value.trim(), value);
  }
  assert.deepEqual(referenceCuts('id: T1-A\ntitle: a # an annotation\nallow_paths:\n  - src/a.ts # note\nnote: |\n  text\n'), []);
  assert.deepEqual(referenceCuts('title: a #\tan annotation\nnote: b #\n'), []); // a hash before a tab or a line end starts no cut
  assert.equal(runs(), 0);
});

test('acceptance 2: a card with no hash and no flow list is parsed with no lexer run', (t) => {
  const runs = lexerRuns(t);
  const r = parseCardText(CARD, 'D:/x/T1-A.md');
  assert.ok(!('error' in r), JSON.stringify(r));
  assert.deepEqual([r.card.id, r.card.allow_paths, r.card.budget], ['T1-A', ['src/foo.ts', 'tests/foo.test.ts'], 40]);
  assert.equal(runs(), 0);
});

test('acceptance 3: commentStart equals the reading of main for every value over ten characters up to length 5', () => {
  const chars = ['a', '#', ' ', '\t', '"', "'", ':', '[', ']', ','];
  let values = [''];
  let checked = 0;
  let comments = 0;
  for (let length = 1; length <= 5; length += 1) {
    values = values.flatMap((v) => chars.map((c) => v + c));
    for (const value of values) {
      const expected = mainCommentStart(value);
      assert.equal(commentStart(value), expected, JSON.stringify(value));
      checked += 1;
      if (expected > 0) comments += 1;
    }
  }
  assert.equal(checked, 111_110);
  assert.ok(comments > 1000, `${comments} values hold a comment`);
});

test('acceptance 4: a hash directly followed by text is still cut and listed, also after a tab and with no key space', () => {
  assert.equal(commentStart('a #12'), 2);
  assert.equal(commentStart('a\t#12'), 2);
  assert.equal(commentStart('a#12'), -1);
  assert.equal(commentStart('#12'), -1);
  assert.deepEqual(referenceCuts('depends_on:\n  - T1-B #12\ntitle: a\t#34 b\n').map((c) => [c.key, c.kept, c.comment]), [['depends_on item 1', 'T1-B', '#12'], ['title', 'a', '#34 b']]);
  assert.deepEqual(referenceCuts('title: a # an annotation\n'), []);
  assert.deepEqual(['title: a\t#34 b\n', 'see: a #-12\n'].map((fm) => referenceCuts(fm).map((c) => [c.key, c.kept, c.comment])), [[['title', 'a', '#34 b']], [['see', 'a', '#-12']]]);
});
