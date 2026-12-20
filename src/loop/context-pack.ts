import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { Card } from '../core/types.ts';
import { withoutRetired } from '../artifacts/lessons.ts';
import { CONTEXT_PACK_BUDGET, isPlanSource, mandatoryContextPack } from '../artifacts/card.ts';

export interface ContextSources { planSection: string; lessons: string; modules?: string[]; missingSources?: string[] }

// Windows exposes the opened path through a native handle, not Node's numeric fd.
const windowsRead = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Text;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class ContextFile {
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  static extern uint GetFinalPathNameByHandle(SafeFileHandle handle, StringBuilder name, uint size, uint flags);
  public static string Read(string expected) {
    using (var file = File.Open(expected, FileMode.Open, FileAccess.Read, FileShare.Read)) {
      const uint size = 32768;
      var name = new StringBuilder((int)size);
      uint length = GetFinalPathNameByHandle(file.SafeFileHandle, name, size, 0);
      if (length == 0 || length >= size) throw new IOException("Handle path unavailable");
      string actual = name.ToString();
      actual = actual.StartsWith(@"\\?\UNC\") ? @"\\" + actual.Substring(8) : actual.StartsWith(@"\\?\") ? actual.Substring(4) : actual;
      if (!String.Equals(actual, expected, StringComparison.OrdinalIgnoreCase)) throw new IOException("Opened path changed");
      using (var bytes = new MemoryStream()) {
        file.CopyTo(bytes);
        return Convert.ToBase64String(bytes.ToArray());
      }
    }
  }
}
'@
try { foreach ($source in ([Console]::In.ReadToEnd() | ConvertFrom-Json)) { [ContextFile]::Read($source) } }
catch {
  if ($_.Exception.GetBaseException().Message -eq 'Opened path changed') { exit 42 }
  exit 43
}
`;

/** Reads the sources in order; on Windows one helper process reads all of them and prints one base64 line for each. */
function readOpenedSources(resolved: string[]): string[] {
  if (process.platform === 'win32' && resolved.length) {
    try {
      const shell = path.join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe');
      const encoded = execFileSync(shell, ['-NoProfile', '-NonInteractive', '-Command', windowsRead], { input: JSON.stringify(resolved), encoding: 'utf8', windowsHide: true, timeout: 60000, maxBuffer: 16 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] });
      const lines = encoded.split(/\r?\n/);
      if (lines.pop() !== '' || lines.length !== resolved.length) throw new Error('one line per source');
      return lines.map((line) => Buffer.from(line, 'base64').toString('utf8'));
    } catch (error) {
      const failure = error as { status?: number; code?: string; stderr?: unknown };
      if (failure.status === 42) throw new Error('Opened context source path changed');
      const detail = failure.code === 'ETIMEDOUT' ? 'timeout' : failure.code === 'ENOBUFS' ? 'output limit' : typeof failure.status === 'number' ? `exit ${failure.status}` : 'unavailable';
      // stderr holds PowerShell's diagnostic, never source text (the script writes sources to stdout only); stdout stays out.
      const stderr = typeof failure.stderr === 'string' ? failure.stderr.replace(/\s+/g, ' ').trim() : '';
      throw new Error(`Opened context source helper failed (${detail})${stderr ? `: ${stderr}` : ''}`);
    }
  }
  return resolved.map(readOpenedSource);
}

function readOpenedSource(resolved: string): string {
  if (process.platform !== 'linux') {
    const fd = openSync(resolved, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      // The second resolution refuses a swapped parent directory, which lstat follows; the device and inode refuse another file at the path.
      if (realpathSync.native(resolved) !== resolved) throw new Error('Opened context source path changed');
      const opened = fstatSync(fd, { bigint: true });
      const named = lstatSync(resolved, { bigint: true });
      if (opened.dev !== named.dev || opened.ino !== named.ino) throw new Error('Opened context source path changed');
      return readFileSync(fd, 'utf8');
    } finally { closeSync(fd); }
  }
  const fd = openSync(resolved, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    if (realpathSync(`/proc/self/fd/${fd}`) !== resolved) throw new Error('Opened context source path changed');
    return readFileSync(fd, 'utf8');
  } finally { closeSync(fd); }
}

/** Repository text stays JSON data; a byte is a conservative upper bound on a tokenizer token. */
export function contextPack(card: Card, sources: ContextSources, tokenBudget = CONTEXT_PACK_BUDGET): string {
  if (!Number.isSafeInteger(tokenBudget) || tokenBudget <= 0) throw new Error('Context token budget must be a positive safe integer');
  const modules = [...card.allow_paths.flatMap((p) => p.match(/^src\/([^/]+)\//)?.[1] ?? []), ...(sources.modules ?? [])];
  const names = [...card.allow_paths, ...modules.flatMap((m) => m.startsWith('src/') ? [m, m.slice(4)] : [m, `src/${m}`])].filter(Boolean);
  const relevant = (line: string) => names.some((name) => {
    const descendants = card.allow_paths.includes(name) && name.endsWith('/') ? '|/' : '';
    return new RegExp(`(^|[^\\p{L}\\p{N}\\p{M}\\p{Pc}/.-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\/$/, '')}(?=$|[^\\p{L}\\p{N}\\p{M}\\p{Pc}/.-]|\\.(?=$|\\s)${descendants})`, 'u').test(line);
  });
  const pack = { ...mandatoryContextPack(card, tokenBudget), planSection: sources.planSection, lessons: sources.lessons.split(/\r?\n/).filter((l) => l.startsWith('- ') && relevant(l)), missingSources: sources.missingSources ?? [], truncated: { lessons: 0, plan: false } };
  const fits = () => Buffer.byteLength(JSON.stringify(pack), 'utf8') <= tokenBudget;
  while (!fits() && pack.lessons.length) { pack.lessons.shift(); pack.truncated.lessons++; }
  if (!fits()) {
    const points = Array.from(pack.planSection);
    pack.planSection = '';
    pack.truncated.plan = points.length > 0;
    if (!fits()) throw new Error('Context mandatory fields exceed token budget; acceptance was not truncated');
    // Cards T0-CONTEXT-KEEP-CARD-ROW and T0-CONTEXT-KEEP-EXTENDED-ROW: when the prefix would cut the one unfenced row of an Order of work section that starts `<n>. <card id>` or `<n>a. <card id>`, then `:` or ` (`, keep the heading, the next lines that fit, a marker and the row.
    const lines = sources.planSection.split('\n');
    let fence = '';
    const rows = /^[^#]*#order-of-work$/.test(card.plan_ref ?? '') ? lines.flatMap((line, i) => { const delimiter = line.match(FENCE_DELIMITER); if (delimiter) fence = fenceAfter(fence, delimiter); return !fence && line.match(/^\d+[a-z]?\. ([^\s:]+)(?::| \()/)?.[1] === card.id ? [i] : []; }) : [];
    const row = rows.length === 1 ? rows[0]! : 0;
    const keep = (n: number) => [...lines.slice(0, n + 1), '[...]', lines[row]].join('\n');
    const fitting = (text: string) => { pack.planSection = text; return fits(); };
    const kept = row > 0 && !fitting(lines.slice(0, row + 1).join('\n')) && fitting(keep(0));
    const at = kept ? keep : (n: number) => points.slice(0, n).join('');
    let low = 0, high = kept ? row - 2 : points.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      pack.planSection = at(mid);
      if (fits()) low = mid; else high = mid - 1;
    }
    pack.planSection = at(low);
  }
  return JSON.stringify(pack);
}

const FENCE_DELIMITER = /^ {0,3}(`{3,}|~{3,})(.*)$/;
/** The fence open after a delimiter line: the line's run opens one, a bare run as long and of its character closes it, any other keeps it. */
const fenceAfter = (fence: string, [, run, info]: RegExpMatchArray) => !fence ? run! : run![0] === fence[0] && run!.length >= fence.length && !info!.trim() ? '' : fence;
/** True when two paths differ at most in letter case: on a case-insensitive filesystem they name the same file. */
function sameIgnoringCase(a: string, b: string): boolean { return a.toLowerCase() === b.toLowerCase(); }
/** True when a component of the `/`-separated `ref` below `root` is a link; lstat reports a Windows junction as a link. */
function linkBelow(root: string, ref: string): boolean { const parts = ref.split('/'); return parts.some((_, i) => lstatSync(path.join(root, ...parts.slice(0, i + 1))).isSymbolicLink()); }

/** Read only local repository sources; missing files/anchors are explicit in the projection. */
export function loadContextPack(card: Card, root: string, modules: string[], plansDir = 'plans'): string {
  root = realpathSync.native(root);
  const missingSources: string[] = [];
  const within = (file: string, dir: string) => { const rel = path.relative(dir, file); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
  const isPlan = (file: string) => isPlanSource(file, root, plansDir);
  // A lesson source (docs/LESSONS.md or docs/LESSONS-RETIRED.md) must resolve to its own path; a missing optional one is not reported.
  const resolve = (ref: string, plan = false, optional = false): string | undefined => {
    const target = path.resolve(root, ref);
    if (!within(target, root)) throw new Error('Context source outside repository');
    if (plan && !isPlan(target)) throw new Error('Context plan source must be Markdown in plansDir or docs/plans');
    let resolved: string;
    try { resolved = realpathSync.native(target); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      if (!optional) missingSources.push(ref);
      return undefined;
    }
    if (!within(resolved, root)) throw new Error('Context source outside repository');
    // A case-insensitive filesystem may return another letter case; that real path is accepted only when no component of `target` below the root is a link.
    const caseVariant = () => sameIgnoringCase(resolved, target) && !linkBelow(root, path.relative(root, target).split(path.sep).join('/'));
    if (plan ? !isPlan(resolved) && !caseVariant() : path.relative(resolved, target) !== '' && !caseVariant()) throw new Error(`Context ${plan ? 'plan' : 'lesson'} source resolves outside its allowed location`);
    return resolved;
  };
  const [, file, anchor] = (card.plan_ref ?? '').match(/^([^#]*)(?:#([\s\S]*))?$/)!;
  // Every path check runs before the one read; a missing docs/LESSONS.md is listed after the plan entries.
  const paths = [file ? resolve(file, true) : undefined, resolve('docs/LESSONS.md', false, true), resolve('docs/LESSONS-RETIRED.md', false, true)];
  const texts = readOpenedSources(paths.filter((p) => p !== undefined));
  const [planText, lessonsText, retiredText] = paths.map((p) => p === undefined ? '' : texts.shift()!);
  let planSection = planText!;
  if (!file) missingSources.push('plan_ref');
  if (file && anchor !== undefined && !missingSources.includes(file)) {
    const lines = planSection.split(/\r?\n/);
    let fence = '';
    const headings = lines.map((line) => {
      const delimiter = line.match(FENCE_DELIMITER);
      if (delimiter) {
        fence = fenceAfter(fence, delimiter);
        return null;
      }
      return fence ? null : line.match(/^ {0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
    });
    const slug = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s/g, '-');
    const start = anchor ? headings.findIndex((h) => h && slug(h[2]!) === anchor) : -1;
    const level = headings[start]?.[1]?.length ?? 0;
    const end = headings.findIndex((h, i) => i > start && h && h[1]!.length <= level);
    planSection = start < 0 ? '' : lines.slice(start, end < 0 ? undefined : end).join('\n').trim();
    if (start < 0) missingSources.push(card.plan_ref!);
  }
  if (paths[1] === undefined) missingSources.push('docs/LESSONS.md');
  const lessons = withoutRetired(lessonsText!, retiredText!).join('\n');
  return contextPack(card, { planSection, lessons, modules, missingSources });
}
