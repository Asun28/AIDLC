// Card T0-CARD-ID-COMMENT-DETECTOR (issue 1384): the card, requirement and acceptance references in TypeScript comments.
import ts from 'typescript';
import { CARD_ID_REGEX } from '../src/core/types.ts';

/** One reference in a comment: the line it starts on, one plus the LF characters before it as git counts, and its id. */
export type CardIdComment = { line: number; id: string };

/**
 * Each reference in a comment of `text`, in text order, from the compiler's comment ranges, so no string, template or regex literal
 * is read. A token is a whole run of word characters and `-`. A reference is a card id; `R<n>`, except a bare `R2` or `R3`, the
 * review stages, which count only as `[R2]` or after `requirement`; or `acceptance <n>` in any letter case, as `acceptance <n>`.
 */
export function findCardIdComments(text: string): CardIdComment[] {
  const sf = ts.createSourceFile('input.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const ranges = new Map<number, number>(); // start -> end: nodes that share a boundary give the same range, read once
  const add = (pos: number, end: number): void => { ranges.set(pos, end); };
  const stack: ts.Node[] = [sf]; // a work list, not recursion: a deep tree would overflow the call stack
  const visit = (n: ts.Node): void => {
    if (n.kind === ts.SyntaxKind.JSDoc) return; // a leading range of its node; its children lie inside the comment
    ts.forEachLeadingCommentRange(text, n.getFullStart(), add);
    ts.forEachTrailingCommentRange(text, n.getEnd(), add);
    n.getChildren(sf).forEach((c) => stack.push(c));
  };
  while (stack.length > 0) visit(stack.pop()!);
  return [...ranges].sort(([a], [b]) => a - b).flatMap(([pos, end]) => [...text.slice(pos, end).matchAll(/[\w-]+/g)].flatMap(({ 0: t, index }) => {
    const at = pos + index, n = /^acceptance$/i.test(t) ? /^[ \t]+(\d+)(?![\w-])/.exec(text.slice(at + t.length, end)) : null;
    const stage = /^R[23]$/.test(t) && !(text[at - 1] === '[' && text[at + 2] === ']') && !/(?<![\w-])requirements?\s+$/i.test(text.slice(pos, at));
    const id = CARD_ID_REGEX.test(t) || (/^R\d+$/.test(t) && !stage) ? t : n ? `acceptance ${n[1]}` : undefined;
    return id === undefined ? [] : [{ line: text.slice(0, at).split('\n').length, id }];
  }));
}
