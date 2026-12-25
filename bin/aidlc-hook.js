#!/usr/bin/env node
// One-process Claude Code hook entry: reads the event JSON from stdin and runs every aidlc guard that
// applies to it (see src/hooks/entry.ts). Loads the compiled build when it is at least as new as every
// source file, else the TypeScript sources on Node >= 22.18 (type stripping). Loads only the hook
// modules, never the whole CLI. `AIDLC_ENTRY_DEBUG=1` prints the choice.
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { resolveEntry } from './resolve-entry.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist', 'hooks', 'entry.js');
const src = path.join(here, '..', 'src', 'hooks', 'entry.ts');
const chosen = resolveEntry({ dist, src, srcRoot: path.join(here, '..', 'src') });
if (process.env['AIDLC_ENTRY_DEBUG']) process.stderr.write(`[aidlc entry] target=${chosen.target} reason=${chosen.reason}\n`);
// The event, read to its end by the rule of readStdin in src/hooks/entry.ts; main and failHookLoad take it, so neither reads stdin again.
const text = await new Promise((resolve) => {
  if (process.stdin.isTTY) return resolve('{}');
  const chunks = [];
  const done = () => resolve(Buffer.concat(chunks).toString('utf8'));
  process.stdin.on('data', (d) => chunks.push(d));
  process.stdin.on('end', done);
  process.stdin.on('error', done);
});
// The guards' repository lookup starts now, in the event's string cwd else the process directory, while the entry modules
// load (cards T0-HOOK-GIT-PREFETCH, T0-HOOK-GIT-ONCE). A state/paths that cannot be imported, or a gone directory, starts none.
try {
  const cwd = (() => { try { return JSON.parse(text)?.cwd; } catch { return undefined; } })();
  const paths = await import(pathToFileURL(path.join(path.dirname(chosen.target), '..', 'state', `paths${path.extname(chosen.target)}`)).href);
  paths.prefetchRepoIdentity(typeof cwd === 'string' ? cwd : process.cwd());
} catch {
  /* no lookup started: the guards ask git when they need the root */
}
// An error thrown from this file ends the process at once, while that lookup's git still runs in the event's directory. So it waits
// for `beforeExit`, when the lookup has ended, and then ends the process as before, exit 1 (card T0-HOOK-LOAD-FAILURE-EXIT).
const throwAtExit = async (err) => {
  await new Promise((resolve) => process.once('beforeExit', resolve));
  throw err;
};
// Modules that fail to load, or an entry module with no callable `main`, block a PreToolUse call (exit 2) and end as
// before on any other event (cards T0-HOOK-LOAD-FAIL-CLOSED, T0-HOOK-MAIN-FAIL-CLOSED). `main` runs outside that catch.
let mod;
try {
  const entry = await import(pathToFileURL(chosen.target).href);
  if (typeof entry.main !== 'function') throw new TypeError('mod.main is not a function');
  mod = entry;
} catch (err) {
  await (await import('./hook-load-failure.js')).failHookLoad(err, text).catch(throwAtExit);
}
try {
  if (mod) await mod.main(text);
} catch (err) {
  await throwAtExit(err);
}
