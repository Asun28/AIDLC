// `node scripts/install-smoke.ts` (card T1-INSTALL-GIT-DEP): packs this checkout, installs the tarball and a `git+file:`
// URL of the checkout at HEAD into two temporary directories, and starts each installed `aidlc --version`. It prints one
// line for each install and exits 1 when either does not print the version of package.json. The installs need the npm
// registry, so `npm test` does not run this script; the `install-smoke` job of ci.yml runs it on pushes.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runSync, type ExecReceipt, type SyncRunner } from '../src/probes/exec.ts';

/** The time the six commands get together, from the first clock read. */
const DEADLINE_MS = 420000;
/** A full commit id: SHA-1 or SHA-256, lower-case hexadecimal. */
const COMMIT_ID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const SMOKE_PACKAGE = '{"name":"aidlc-smoke","private":true}';

export interface SmokeDeps {
  checkout: string;
  version: string;
  runner: SyncRunner;
  tmpRoot: string;
  now: () => number;
}

export interface SmokeResult {
  ok: boolean;
  lines: string[];
}

/** The npm install spec of `checkout` at commit `sha`: `git+`, the `file:` URL of the path, `#` and the commit. */
export function gitInstallSpec(checkout: string, sha: string, windows: boolean): string {
  return `git+${pathToFileURL(checkout, { windows }).href}#${sha}`;
}

/** A step that failed: its name and how. */
class Failed {
  readonly step: string;
  readonly how: string;
  constructor(step: string, how: string) {
    this.step = step;
    this.how = how;
  }
}

/** How a receipt failed, else none. */
function failure(r: ExecReceipt): string | undefined {
  if (r.timedOut) return 'timeout';
  if (r.exitCode === null) return 'no exit code';
  if (r.exitCode !== 0) return `exit ${r.exitCode}`;
  return undefined;
}

export function smoke(deps: SmokeDeps): SmokeResult {
  const deadline = deps.now() + DEADLINE_MS;
  const dir = mkdtempSync(path.join(deps.tmpRoot, 'aidlc-smoke-'));
  try {
    /** Runs one command with the time left, or throws `Failed` when its turn comes at the deadline or it fails. */
    const call = (step: string, command: string, args: string[], cwd: string): ExecReceipt => {
      const timeoutMs = Math.floor(deadline - deps.now());
      if (timeoutMs < 1) throw new Failed(step, 'deadline');
      const receipt = deps.runner(command, args, { cwd, timeoutMs, killTree: true });
      const how = failure(receipt);
      if (how !== undefined) throw new Failed(step, how);
      return receipt;
    };
    /** Installs `spec` into the directory `name` and starts its `aidlc --version`; the `ok` text, else the `FAILED` text. */
    const install = (name: string, spec: () => string): { ok: boolean; text: string } => {
      const cwd = path.join(dir, name);
      try {
        const target = spec();
        call('install', 'npm', ['install', '--no-audit', '--no-fund', target], cwd);
        const printed = call('start', 'npx', ['--no-install', 'aidlc', '--version'], cwd).stdout.trim();
        if (printed !== deps.version) throw new Failed('version', `printed ${JSON.stringify(printed.slice(0, 80))}`);
        return { ok: true, text: `ok ${deps.version}` };
      } catch (err) {
        if (err instanceof Failed) return { ok: false, text: `FAILED ${err.step} (${err.how})` };
        throw err;
      }
    };
    const packDir = path.join(dir, 'pack');
    for (const name of ['pack', 'tarball', 'git']) mkdirSync(path.join(dir, name));
    for (const name of ['tarball', 'git']) writeFileSync(path.join(dir, name, 'package.json'), SMOKE_PACKAGE);

    let sha: string | undefined;
    let shaFailure: string | undefined;
    try {
      sha = call('sha', 'git', ['rev-parse', 'HEAD'], deps.checkout).stdout.trim();
      if (!COMMIT_ID.test(sha)) throw new Failed('sha', 'not a commit id');
    } catch (err) {
      if (!(err instanceof Failed)) throw err;
      sha = undefined;
      shaFailure = err.how;
    }
    const tarball = install('tarball', () => {
      call('pack', 'npm', ['pack', '--pack-destination', packDir], deps.checkout);
      const tgz = readdirSync(packDir).filter((f) => f.endsWith('.tgz'));
      if (tgz.length !== 1) throw new Failed('pack', `${tgz.length} .tgz files`);
      return path.join(packDir, tgz[0]!);
    });
    const commit = sha;
    const git = commit === undefined ? { ok: false, text: '' } : install('git', () => gitInstallSpec(deps.checkout, commit, process.platform === 'win32'));
    const gitLine = commit === undefined ? `git: FAILED sha (${shaFailure})` : `git ${commit}: ${git.text}`;
    return { ok: tarball.ok && git.ok, lines: [`tarball: ${tarball.text}`, gitLine] };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkout = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { version } = JSON.parse(readFileSync(path.join(checkout, 'package.json'), 'utf8')) as { version: string };
  const result = smoke({ checkout, version, runner: runSync, tmpRoot: os.tmpdir(), now: Date.now });
  process.stdout.write(`${result.lines.join('\n')}\n`);
  process.exitCode = result.ok ? 0 : 1;
}
