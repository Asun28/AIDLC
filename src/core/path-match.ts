/**
 * Deterministic scope gate (REVIEW.md dimension 1, no model call): a changed path is allowed when an
 * `allow_paths` entry equals it, is a directory prefix (`dir/` or `dir/...`) or a glob (`*`, `**`, `?`).
 */
/** An `allow_paths` entry as the scope gate reads it: `\` as `/`, no `./` prefix, `/...` as `/`, no outer spaces. */
export const scopeEntry = (entry: string): string => entry.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/\.\.\.$/, '/').trim();

export function pathAllowed(changedPath: string, allowPaths: string[]): boolean {
  const norm = changedPath.replace(/\\/g, '/').replace(/^\.\//, '');
  return allowPaths.some((entry) => {
    const e = scopeEntry(entry);
    if (!e) return false;
    if (e === norm) return true;
    if (e.endsWith('/')) return norm.startsWith(e);
    if (/[*?]/.test(e)) {
      const escaped = e.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      const source = escaped
        .replace(/\*\*\//g, '<<DIRS>>') // any directories, possibly none
        .replace(/\*\*/g, '<<ANY>>') // terminal **: anything, slashes included
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]')
        .replace(/<<DIRS>>/g, '(?:.*/)?')
        .replace(/<<ANY>>/g, '.*');
      return new RegExp('^' + source + '$').test(norm);
    }
    return false;
  });
}
