import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathAllowed } from '../../src/core/path-match.ts';

/** The glob reading of the doc comment of `pathAllowed`, written without a regular expression. */
function refGlob(p: string, s: string): boolean {
  const memo = new Map<number, boolean>();
  const go = (i: number, j: number): boolean => {
    const key = i * 1024 + j;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let out: boolean;
    if (i === p.length) out = j === s.length;
    else if (p.startsWith('**/', i)) {
      out = go(i + 3, j);
      for (let k = j + 1; !out && k <= s.length; k += 1) if (s[k - 1] === '/') out = go(i + 3, k);
    } else if (p.startsWith('**', i)) {
      out = false;
      for (let k = j; !out && k <= s.length; k += 1) out = go(i + 2, k);
    } else if (p[i] === '*') {
      out = go(i + 1, j);
      for (let k = j + 1; !out && k <= s.length && s[k - 1] !== '/'; k += 1) out = go(i + 1, k);
    } else if (p[i] === '?') out = j < s.length && s[j] !== '/' && go(i + 1, j + 1);
    else out = j < s.length && s[j] === p[i] && go(i + 1, j + 1);
    memo.set(key, out);
    return out;
  };
  return go(0, 0);
}
function refAllowed(changed: string, entry: string): boolean {
  const norm = (x: string) => { const y = x.split('\\').join('/'); return y.startsWith('./') ? y.slice(2) : y; };
  const path = norm(changed);
  let e = norm(entry);
  if (e.endsWith('/...')) e = e.slice(0, -3);
  e = e.trim();
  if (!e) return false;
  if (e === path) return true;
  if (e.endsWith('/')) return path.startsWith(e);
  if (e.includes('*') || e.includes('?')) return refGlob(e, path);
  return false;
}
const strings = (alphabet: string[], max: number): string[] => {
  const out = [''];
  let layer = [''];
  for (let n = 0; n < max; n += 1) { layer = layer.flatMap((s) => alphabet.map((c) => s + c)); out.push(...layer); }
  return out;
};

test('acceptance 1: the text of a former placeholder in an entry is literal text', () => {
  const rows: [string, string, boolean][] = [
    ['anythingX', '<<ANY>>?', false],
    ['<<ANY>>X', '<<ANY>>?', true],
    ['docs/x/y.md', 'docs/<<ANY>>?', false],
    ['docs/<<ANY>>y', 'docs/<<ANY>>?', true],
    ['src/x/a.ts', 'src/<<DIRS>>*.ts', false],
    ['src/<<DIRS>>a.ts', 'src/<<DIRS>>*.ts', true],
    ['a/b', '<<DIRS>>*', false],
    ['<<DIRS>>b', '<<DIRS>>*', true],
  ];
  for (const [path, entry, want] of rows) assert.equal(pathAllowed(path, [entry]), want, `${path} against ${entry}`);
});

test('acceptance 2: every entry of at most 4 characters reads as the reference matcher reads it', () => {
  const paths = strings(['a', 'b', '/', '.', '<'], 4);
  const entries = strings(['a', '/', '*', '?', '.', '<'], 4).filter((e) => !e.includes('***'));
  let pairs = 0;
  for (const e of entries) for (const p of paths) {
    pairs += 1;
    if (pathAllowed(p, [e]) !== refAllowed(p, e)) assert.fail(`path ${JSON.stringify(p)} entry ${JSON.stringify(e)}: pathAllowed ${pathAllowed(p, [e])}`);
  }
  assert.deepEqual([entries.length, paths.length, pairs], [1_543, 781, 1_205_083]);
});

test('acceptance 3: entries built from the placeholder texts and the glob tokens read as the reference matcher reads them', () => {
  const parts = ['<<ANY>>', '<<DIRS>>', '*', '**', '**/', '?', 'a', '/', '.'];
  const entries = strings(parts, 3).filter((e) => !e.includes('***'));
  const paths = [...new Set(strings(['<<ANY>>', '<<DIRS>>', 'a', 'b', '/', '.'], 3))];
  let pairs = 0;
  for (const e of entries) for (const p of paths) {
    pairs += 1;
    if (pathAllowed(p, [e]) !== refAllowed(p, e)) assert.fail(`path ${JSON.stringify(p)} entry ${JSON.stringify(e)}: pathAllowed ${pathAllowed(p, [e])}`);
  }
  assert.deepEqual([entries.length, paths.length, pairs], [732, 259, 189_588]);
});
