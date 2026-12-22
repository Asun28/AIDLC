// The list items and block quotes of Markdown lines, read in order (issue 1418).
// Pure: reads no file, clock, environment or state.

/** A block quote, or a list item as the columns its content starts after the content of its parent. */
type Container = 'quote' | number;

/** A block quote marker after up to three spaces, with one space after it. */
const QUOTE = /^ {0,3}> ?/;
/** A list marker after up to three spaces (`-`, `+`, `*`, or one to nine digits and `.` or `)`), then spaces or the line end. */
const ITEM = /^ {0,3}(?:[-+*]|\d{1,9}[.)])(?: +|$)/;
/** A thematic break, which opens no list item: three or more of one of `-`, `*` and `_`, spaces between and after. */
const BREAK = /^ {0,3}([-*_])(?: *\1){2,} *$/;

/**
 * A reader of the lines of a Markdown text in order, each without its line end, after CommonMark 0.31.2 sections 5.1 and 5.2.
 * Each tab goes to the next multiple of four columns. A line continues a block quote with its marker, and a list item when
 * it is blank or starts with the item's width in spaces. The first container it does not continue ends, with each one inside.
 * The line then opens block quotes and list items, unless `literal` is set and it continued every container.
 * `content` is the line after the prefixes of its containers; `continued` is whether it continued every open container.
 * A line takes time linear in its length plus the number of containers open before it (issue 1437).
 */
export function markdownContainers(): (bare: string, literal: boolean) => { content: string; continued: boolean } {
  let open: Container[] = [];
  return (bare, literal) => {
    // A tab ends at a multiple of four columns, so its width counts the code points since the previous tab; `y` stops after the last tab.
    let rest = bare.replace(/[^\t]*\t/gy, (run) => run.slice(0, -1) + ' '.repeat(4 - ([...run].length - 1) % 4));
    // Each rest below is an end of this line, so one walk back from the line end replaces a rescan for each container (issue 1437):
    // a blank rest fits in the trailing spaces, and a thematic break in the last run of spaces and one of `-`, `*` and `_`.
    let start = rest.length;
    while (rest[start - 1] === ' ') start -= 1;
    const spaces = rest.length - start;
    const mark = rest[start - 1];
    if (mark === '-' || mark === '*' || mark === '_') while (rest[start - 1] === ' ' || rest[start - 1] === mark) start -= 1;
    const tail = rest.length - start;
    let kept = 0;
    for (const c of open) {
      const prefix = c === 'quote' ? QUOTE.exec(rest)?.[0] : rest.length <= spaces || rest.startsWith(' '.repeat(c)) ? rest.slice(0, c) : undefined;
      if (prefix === undefined) break;
      rest = rest.slice(prefix.length);
      kept += 1;
    }
    const continued = kept === open.length;
    open = open.slice(0, kept);
    while (!(literal && continued)) {
      const quote = QUOTE.exec(rest)?.[0];
      const item = quote === undefined && !(rest.length <= tail && BREAK.test(rest)) ? ITEM.exec(rest)?.[0] : undefined;
      if (item === undefined && quote === undefined) break;
      // An empty item, or one whose text follows more than four spaces, takes the marker and one space.
      const marker = item?.trimEnd().length ?? 0;
      const width = quote?.length ?? (rest.length === item!.length || item!.length - marker > 4 ? marker + 1 : item!.length);
      open.push(quote === undefined ? width : 'quote');
      rest = rest.slice(width);
    }
    return { content: rest, continued };
  };
}
