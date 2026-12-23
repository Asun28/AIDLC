/**
 * Card impact (card T0-CARDS-IMPACT-CORE): for each literal file of a card's `allow_paths`, the test files with a relative
 * `.ts` string that resolves to it, the other test files that hold its path as text and the other todo cards that list it.
 * The lists are candidates read from text, not an import graph. It reads only through the injected readers and writes nothing.
 */
import path from 'node:path';
import type { Card } from '../core/types.ts';

export type ImpactCard = Pick<Card, 'id' | 'status' | 'allow_paths' | 'superseded_by'>;
export type PathKind = 'file' | 'directory' | 'missing';

export interface ImpactReaders {
  /** The names of the files under `tests/`, relative to the repository root with `/` separators. */
  testFiles: () => readonly string[];
  /** The text of one of those files. */
  text: (file: string) => string;
  /** The kind of one `allow_paths` path. */
  kind: (path: string) => PathKind;
}

export interface ImpactEntry {
  path: string;
  kind: 'file' | 'missing' | 'not-expanded';
  references: string[];
  mentions: string[];
  cards: string[];
  /** The number of test files that `countWide` took out of `references` and `mentions`. */
  omitted?: number;
}

const slashed = (item: string): string => item.replace(/\\/g, '/');
/** An item with backslashes read as slashes and one leading `./` removed. */
const readItem = (item: string): string => slashed(item).replace(/^\.\//, '');

/**
 * An item that is absolute, holds a `..` segment, ends in `/` or holds a pattern character: not searched. It reads the item
 * before the leading `./` is removed, so `./` stays an item that ends in `/` (R3 decision 1, F1).
 */
const lexicallyExcluded = (item: string): boolean => {
  const p = slashed(item);
  return path.win32.isAbsolute(p) || p.split('/').includes('..') || p.endsWith('/') || /[*?[]/.test(p);
};

/** Quoted strings on one line that start with `./` or `../`; the closing quote is the opening one. */
const RELATIVE_STRING = /'(\.\.?\/[^'\r\n]*)'|"(\.\.?\/[^"\r\n]*)"|`(\.\.?\/[^`\r\n]*)`/g;

/** Whether `text`, the text of `file`, holds a relative `.ts` string with no `${` that resolves to `target`. */
function refersTo(file: string, text: string, target: string): boolean {
  for (const m of text.matchAll(RELATIVE_STRING)) {
    const s = m[1] ?? m[2] ?? m[3]!;
    if (!s.endsWith('.ts') || s.includes('${')) continue;
    if (path.posix.normalize(path.posix.join(path.posix.dirname(file), s)) === target) return true;
  }
  return false;
}

const uniqSorted = (xs: Iterable<string>): string[] => [...new Set(xs)].sort();

export function cardImpact(card: ImpactCard, cards: readonly ImpactCard[], readers: ImpactReaders): ImpactEntry[] {
  const files = uniqSorted(readers.testFiles()).filter((f) => f.endsWith('.ts'));
  const texts = new Map<string, string>();
  const textOf = (f: string): string => {
    if (!texts.has(f)) texts.set(f, readers.text(f));
    return texts.get(f)!;
  };
  const open = cards.filter((c) => c.id !== card.id && c.status === 'todo' && c.superseded_by === undefined);
  return card.allow_paths.map((item) => {
    const p = readItem(item);
    const read = lexicallyExcluded(item) ? 'directory' : readers.kind(p);
    const kind = read === 'directory' ? 'not-expanded' : read;
    const listing = uniqSorted(open.filter((c) => c.allow_paths.some((a) => readItem(a) === p)).map((c) => c.id));
    if (kind !== 'file') return { path: p, kind, references: [], mentions: [], cards: listing };
    const references = files.filter((f) => refersTo(f, textOf(f), p));
    const mentions = files.filter((f) => !references.includes(f) && textOf(f).includes(p));
    return { path: p, kind, references, mentions, cards: listing };
  });
}

/** A path that more test files than this name is widely read. */
export const MAX_NAMED_TESTS = 30;

/** `entries` with the number of test files in place of their names for each widely read path. */
export const countWide = (entries: readonly ImpactEntry[]): ImpactEntry[] =>
  entries.map((e) => {
    const omitted = e.references.length + e.mentions.length;
    return omitted > MAX_NAMED_TESTS ? { ...e, references: [], mentions: [], omitted } : e;
  });

/** The two git reads of `cardDrift` (`GitProbe.lastCommitOf` and `changedBetween` bound to a checkout); undefined is no answer. */
export interface DriftReader {
  lastCommitOf: (tip: string, file: string) => string | undefined;
  changedBetween: (from: string, to: string, files: readonly string[]) => string[] | undefined;
}

export type CardDrift = { status: 'unknown'; reason: 'base' | 'card' | 'compare' } | { status: 'compared'; base: string; basis: string; changed: string[]; notCompared: string[] };

/** Card T0-CARD-DRIFT-CORE: the literal `allow_paths` items changed between the last commit of `cardFile` (`/` separators) on `base` and `base`. */
export function cardDrift(cardFile: string, allowPaths: readonly string[], base: string | undefined, reader: DriftReader): CardDrift {
  if (base === undefined) return { status: 'unknown', reason: 'base' };
  const basis = reader.lastCommitOf(base, cardFile);
  if (basis === undefined) return { status: 'unknown', reason: 'card' };
  const notCompared = allowPaths.filter(lexicallyExcluded).map(readItem);
  const changed = reader.changedBetween(basis, base, allowPaths.filter((item) => !lexicallyExcluded(item)).map(readItem));
  if (changed === undefined) return { status: 'unknown', reason: 'compare' };
  return { status: 'compared', base, basis, changed: uniqSorted(changed).filter((name) => name !== cardFile), notCompared };
}
