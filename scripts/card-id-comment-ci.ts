// Usage: node scripts/card-id-comment-ci.ts [<ref>]. With <ref>, HEAD is compared with its merge base with <ref>, so each commit of a branch counts.
// Card T0-CARD-ID-COMMENT-CI (issue 1385): in a checkout of HEAD and its first parent, prints `<file>:<line>: <id>` for each reference
// that HEAD adds to a comment of a `src/**/*.ts` file, on a line of the zero-context diff, and exits 1 on one; a git error exits 2.
import { execFileSync } from 'node:child_process';
import { findCardIdComments } from './card-id-comments.ts';
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_DIFF_OPTS$/i.test(k))); // its --unified would override -U0
const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 30, stdio: 'pipe', timeout: 300_000, env: { ...env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' } }); // no fetch of a missing object
try {
  const found: string[] = [], ref = process.argv[2];
  const base = git(...(ref === undefined ? ['rev-parse', '--verify', '--end-of-options', 'HEAD^1^{commit}'] : ['merge-base', '--end-of-options', ref, 'HEAD'])).trim();
  // Records `:<old mode> <new mode> <old blob> <new blob> <status>`, then the path, or the old and the new path of a rename; -z keeps paths as stored.
  const fields = git('diff', '-z', '--raw', '--no-abbrev', '--no-relative', '-M', '--diff-filter=AMR', base, 'HEAD').split('\0');
  for (let i = 0; i + 1 < fields.length;) {
    const [, mode, from, to, status] = fields[i]!.split(' ') as [string, string, string, string, string];
    const file = fields[(i += status.startsWith('R') ? 3 : 2) - 1]!;
    if (mode === '160000') continue; // a gitlink (issue 1416) names a commit of a submodule, not a blob
    if (!file.startsWith('src/') || !file.endsWith('.ts')) continue; // a path may hold any character but NUL
    const hunks = /^0+$/.test(from) ? null : git('diff', '-U0', '--no-relative', '--inter-hunk-context=0', '--text', '--no-textconv', '--no-color', '--no-ext-diff', from, to).matchAll(/\n@@ -\S+ \+(\d+)(?:,(\d+))? @@/g);
    const added = hunks && new Set([...hunks].flatMap(([, start, count = '1']) => Array.from({ length: Number(count) }, (_, n) => Number(start) + n)));
    for (const { line, id } of findCardIdComments(git('cat-file', 'blob', to))) if (!added || added.has(line)) found.push(`${file}:${line}: ${id}\n`);
  }
  process.stdout.write(found.join(''));
  process.exitCode = found.length > 0 ? 1 : 0;
} catch (error) {
  process.stderr.write(`card-id comment check error: ${(error as Error).message}\n`);
  process.exitCode = 2;
}
