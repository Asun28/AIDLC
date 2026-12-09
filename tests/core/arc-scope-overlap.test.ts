import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resourcesDisjoint, selectArc } from '../../src/core/arc.ts';
import { pathAllowed } from '../../src/core/path-match.ts';
import { card } from './_fixtures.ts';

const pair = (a: string, b: string) => [card('T1-A', { allow_paths: [a] }), card('T1-B', { allow_paths: [b] })] as const;

test('acceptance 1: two cards whose entries allow one path are not disjoint and are not dispatched together', () => {
  for (const spelling of ['src/?.ts', './src/a.ts', 'src/...', ' src/a.ts', 'src/a.ts ', String.raw`.\src\a.ts`, 'src/a.t?']) {
    const [a, b] = pair(spelling, 'src/a.ts');
    assert.ok(pathAllowed('src/a.ts', a.allow_paths) && pathAllowed('src/a.ts', b.allow_paths), `both allow src/a.ts: ${spelling}`);
    assert.equal(resourcesDisjoint(a, b), false, spelling);
    assert.equal(resourcesDisjoint(b, a), false, spelling);
    const s = selectArc({ cards: [a, b], outcomes: {}, maxWorkers: 2 });
    assert.deepEqual(s.wave, ['T1-A'], spelling);
    assert.ok(s.reasons.some((r) => r.includes('T1-B serialised')), s.reasons.join(' | '));
  }
});

test('acceptance 2: entries that allow no common path stay disjoint', () => {
  for (const [x, y] of [['src/a.ts', 'src/b.ts'], ['src/a/', 'src/b/'], ['./src/a.ts', 'src/b.ts'], ['src/a/...', 'src/b/...'], ['src/a/...', 'docs/'], [' src/a.ts', 'src/b.ts']] as const) {
    const [a, b] = pair(x, y);
    assert.equal(resourcesDisjoint(a, b), true, `${x} | ${y}`);
  }
  // As on main: letter case does not separate two entries, and a file entry overlaps a path below it.
  for (const [x, y] of [['src/A.ts', 'src/a.ts'], ['src/a.ts', 'src/a.ts/b']] as const) {
    const [a, b] = pair(x, y);
    assert.deepEqual([resourcesDisjoint(a, b), resourcesDisjoint(b, a)], [false, false], `${x} | ${y}`);
  }
});

test('acceptance 3: no pair of entries that share an allowed path is disjoint', () => {
  const strings = (alphabet: string[], max: number): string[] => {
    const out: string[] = [];
    let layer = [''];
    for (let n = 0; n < max; n += 1) { layer = layer.flatMap((s) => alphabet.map((c) => s + c)); out.push(...layer); }
    return out;
  };
  const entries = [...strings(['a', '/', '?', '*', '.'], 4), 'a/...', './a/', ' a/', 'a/ ', 'A/', './a/b', 'a/b/...', String.raw`a\b`, String.raw`.\a`, ' a', 'a ', './?', '?/...'];
  const paths = strings(['a', 'b', '/', '.'], 4).filter((p) => !p.startsWith('/') && !p.endsWith('/') && !p.includes('//') && !p.split('/').some((s) => s === '.' || s === '..'));
  const allowed = new Map<string, Set<string>>();
  for (const e of entries) {
    const hits = paths.filter((p) => pathAllowed(p, [e]));
    if (hits.length) allowed.set(e, new Set(hits));
  }
  const live = [...allowed.keys()];
  let sharing = 0;
  for (let i = 0; i < live.length; i += 1) for (let j = i; j < live.length; j += 1) {
    const shared = [...allowed.get(live[i]!)!].find((p) => allowed.get(live[j]!)!.has(p));
    if (shared === undefined) continue;
    sharing += 1;
    const [a, b] = pair(live[i]!, live[j]!);
    if (resourcesDisjoint(a, b) || resourcesDisjoint(b, a)) assert.fail(`${JSON.stringify(live[i])} and ${JSON.stringify(live[j])} both allow ${JSON.stringify(shared)} and are disjoint`);
  }
  assert.deepEqual([entries.length, paths.length, live.length, sharing], [793, 154, 468, 45_139]);
});

test('acceptance 4: pathAllowed reads an entry as on main: with letter case, with no slash collapsed and no segment resolved', () => {
  for (const [changed, entry] of [['SRC/a.ts', 'src/a.ts'], ['src/a.ts', 'SRC/a.ts'], ['src//a.ts', 'src/a.ts'], ['src/a.ts', 'src//a.ts'], ['src/b/../a.ts', 'src/a.ts'], ['src/a.ts', 'src/b/../a.ts'], ['src/a.ts', '././src/a.ts'], ['src/a.ts', 'src/a.ts/...'], ['a.ts', '']] as const) {
    assert.equal(pathAllowed(changed, [entry]), false, `${changed} against ${JSON.stringify(entry)}`);
  }
  for (const [changed, entry] of [['src/a.ts', './src/a.ts'], ['src/a.ts', 'src/...'], ['src/a.ts', ' src/a.ts '], ['src/a.ts', '.\\src\\a.ts'], ['./src/a.ts', 'src/a.ts'], ['src\\a.ts', 'src/a.ts'], ['src/a.ts/b', 'src/a.ts/...']] as const) {
    assert.equal(pathAllowed(changed, [entry]), true, `${changed} against ${JSON.stringify(entry)}`);
  }
});
