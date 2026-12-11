// Card T0-RUN-RECORDS-STRIP: counts the sections `Attempt evidence` and `PR summary` of the merged cards of a checkout,
// and removes them with `--write`. The loop does not run it. Rule, output and exit codes: docs/OPERATIONS.md (Run records).
// Usage: node scripts/strip-run-records.ts [--write]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scalar, splitFrontMatter } from '../src/artifacts/frontmatter.ts';
import { loadProjectConfig } from '../src/config.ts';

/** The body lines that start a removed section, trailing white space ignored. */
const STARTS = new Set(['## Attempt evidence', '## PR summary']);
/** A level 1 or 2 ATX heading: up to three spaces, one or two hashes, then a space, a tab or the end of the line. */
const HEADING = /^ {0,3}#{1,2}(?:[ \t]|$)/;
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/s;
const FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;

/**
 * The text with each `## Attempt evidence` and `## PR summary` section removed when its front matter `status` reads `merged`;
 * any other text unchanged. A section runs to the next level 1 or 2 heading outside a fenced code block, or to the end of the
 * text; when it ends the text, the blank lines directly before it go too. Every other line is kept byte for byte.
 */
export function stripRunRecords(text: string): string {
  const doc = splitFrontMatter(text);
  if (!doc || scalar(doc.frontMatter, 'status') !== 'merged') return text;
  const kept: string[] = [];
  let fence: string | undefined;
  let removing = false;
  for (const line of doc.body.match(/[^\n]*\n|[^\n]+/g) ?? []) {
    const bare = line.replace(/\r?\n?$/, '');
    if (fence !== undefined) {
      const close = FENCE_CLOSE.exec(bare)?.[1];
      if (close !== undefined && close[0] === fence[0] && close.length >= fence.length) fence = undefined;
    } else {
      const open = FENCE_OPEN.exec(bare);
      if (open && !(open[1]![0] === '`' && open[2]!.includes('`'))) fence = open[1];
      else if (HEADING.test(bare)) removing = STARTS.has(bare.trimEnd());
    }
    if (!removing) kept.push(line);
  }
  if (removing) while (kept.length > 0 && /^[ \t]*\r?\n?$/.test(kept.at(-1)!)) kept.pop();
  return text.slice(0, text.length - doc.body.length) + kept.join('');
}

/** The number of lines of `text`; an unterminated last line counts. */
const lineCount = (text: string): number => text.split('\n').length - (text === '' || text.endsWith('\n') ? 1 : 0);

/** Runs git in `cwd` and returns its standard output; throws on a process that cannot start or exits non-zero. */
function git(cwd: string, args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });
  if (r.error) throw new Error(`git could not start: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} exited ${r.status}: ${r.stderr}`);
  return r.stdout;
}

export function main(argv: readonly string[], cwd = process.cwd()): number {
  try {
    if (argv.length > 1 || (argv.length === 1 && argv[0] !== '--write')) throw new Error('usage: node scripts/strip-run-records.ts [--write]');
    const root = git(cwd, ['rev-parse', '--show-toplevel']).trim();
    const { config } = loadProjectConfig(root);
    const files = git(root, ['--literal-pathspecs', 'ls-files', '-z', '--', config.cardsDir, config.archiveDir]).split('\0').filter((f) => f.endsWith('.md'));
    const counts = { cards: files.length, changed: 0, lines: 0, bytes: 0, written: argv.length === 1 };
    const writes: Array<[string, string]> = [];
    for (const file of files.map((f) => path.join(root, f))) {
      const text = readFileSync(file, 'utf8');
      const out = stripRunRecords(text);
      if (out === text) continue;
      counts.changed += 1;
      counts.lines += lineCount(text) - lineCount(out);
      counts.bytes += Buffer.byteLength(text) - Buffer.byteLength(out);
      writes.push([file, out]);
    }
    if (counts.written) for (const [file, out] of writes) writeFileSync(file, out);
    process.stdout.write(`${JSON.stringify(counts)}\n`);
    return 0;
  } catch (err) {
    process.stderr.write(`strip-run-records: ${(err as Error).message.replace(/\s+/g, ' ').trim()}\n`);
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
