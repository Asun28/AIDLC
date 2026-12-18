/**
 * Deterministic scope gate (REVIEW.md dimension 1, no model call): a changed path is allowed when an
 * `allow_paths` entry equals it, is a directory prefix (`dir/` or `dir/...`) or a glob (`*`, `**`, `?`).
 */
/** An `allow_paths` entry as the scope gate reads it: `\` as `/`, no `./` prefix, `/...` as `/`, no outer spaces. */
const scopeEntry = (entry: string): string => entry.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/\.\.\.$/, '/').trim();

/**
 * The first pair of overlapping entries, one from each `allow_paths` list. Each entry is read as the scope gate reads it,
 * without letter case, as its starting text: a glob (`*`, `?` or `[`) gives its text before the first of them, any other
 * entry gives itself without trailing slashes and one `/`. Two entries overlap when one starting text starts with the other.
 */
export function overlappingEntries(a: string[], b: string[]): [string, string] | undefined {
  const start = (p: string) => {
    const e = scopeEntry(p).toLowerCase();
    const glob = e.search(/[*?[]/);
    return glob < 0 ? e.replace(/\/+$/, '') + '/' : e.slice(0, glob);
  };
  for (const x of a) {
    for (const y of b) {
      const [sx, sy] = [start(x), start(y)];
      if (sx.startsWith(sy) || sy.startsWith(sx)) return [x, y];
    }
  }
  return undefined;
}

export function pathAllowed(changedPath: string, allowPaths: string[]): boolean {
  const norm = changedPath.replace(/\\/g, '/').replace(/^\.\//, '');
  return allowPaths.some((entry) => {
    const e = scopeEntry(entry);
    if (!e) return false;
    if (e === norm) return true;
    if (e.endsWith('/')) return norm.startsWith(e);
    if (/[*?]/.test(e)) {
      const escaped = e.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      // The entry is split at its own `**/` and `**`, so no text of an entry stands for a glob token.
      const segment = (s: string) => s.replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]');
      const source = escaped
        .split('**/') // any directories, possibly none
        .map((part) => part.split('**').map(segment).join('.*')) // terminal **: anything, slashes included
        .join('(?:.*/)?');
      return new RegExp('^' + source + '$').test(norm);
    }
    return false;
  });
}
