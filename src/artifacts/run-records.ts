// Card T0-RUN-RECORDS-MODULE: the run-record rule of card T0-RUN-RECORDS-STRIP, moved from scripts/strip-run-records.ts.
// Pure: reads no file, clock, environment or state.
import { scalar, splitFrontMatter } from './frontmatter.ts';
import { markdownContainers } from './markdown-containers.ts';

/** The body lines that start a removed section, trailing white space ignored. */
const STARTS = new Set(['## Attempt evidence', '## PR summary']);
/** A level 1 or 2 ATX heading: up to three spaces, one or two hashes, then a space, a tab or the end of the line. */
const HEADING = /^ {0,3}#{1,2}(?:[ \t]|$)/;
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/s;
const FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;

/** A reader of the lines of a Markdown text in order, each without its line end: `fence` in a fenced code block, fence lines included, `heading` for a level 1 or 2 heading outside one, else `text` (card T0-PR-SUMMARY-FENCES). */
export function lineKinds(): (bare: string) => 'fence' | 'heading' | 'text' {
  // Each line is read after the prefixes of its list items and block quotes; a fence ends with its container (issue 1418).
  const containers = markdownContainers();
  let fence: string | undefined;
  return (bare) => {
    const { content, continued } = containers(bare, fence !== undefined);
    if (fence !== undefined && continued) {
      const close = FENCE_CLOSE.exec(content)?.[1];
      if (close !== undefined && close[0] === fence[0] && close.length >= fence.length) fence = undefined;
      return 'fence';
    }
    const open = FENCE_OPEN.exec(content);
    fence = open && !(open[1]![0] === '`' && open[2]!.includes('`')) ? open[1] : undefined;
    return fence !== undefined ? 'fence' : HEADING.test(content) ? 'heading' : 'text';
  };
}

/**
 * The text with each `## Attempt evidence` and `## PR summary` section removed when its front matter `status` reads `merged`;
 * any other text unchanged. A section runs to the next level 1 or 2 heading outside a fenced code block, or to the end of the
 * text; when it ends the text, the blank lines directly before it go too. Every other line is kept byte for byte.
 */
export function stripRunRecords(text: string): string {
  const doc = splitFrontMatter(text);
  if (!doc || scalar(doc.frontMatter, 'status') !== 'merged') return text;
  const kept: string[] = [];
  const kind = lineKinds();
  let removing = false;
  for (const line of doc.body.match(/[^\n]*\n|[^\n]+/g) ?? []) {
    const bare = line.replace(/\r?\n?$/, '');
    if (kind(bare) === 'heading') removing = STARTS.has(bare.trimEnd());
    if (!removing) kept.push(line);
  }
  if (removing) while (kept.length > 0 && /^[ \t]*\r?\n?$/.test(kept.at(-1)!)) kept.pop();
  return text.slice(0, text.length - doc.body.length) + kept.join('');
}
