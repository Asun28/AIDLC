// Card T0-RELEASE-DIGEST: `prepare <YYYY-MM-DD>` writes the next version and its digest `docs/releases/<version>.md` into the checkout and prints
// the version, or prints nothing when no card is new; `notes` prints the digest of the current version as the text of its GitHub release.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHOWN = 8;
const RELEASES = 'docs/releases';
/** The README sections that describe code, each with the files whose change can make the section wrong. */
const README_SOURCES: Record<string, RegExp> = {
  Status: /^src\/delivery\//,
  Requirements: /^(package\.json|src\/probes\/)/,
  Install: /^(bin\/|src\/scaffold\/|docs\/QUICKSTART\.md)/,
  'First goal': /^src\/(cli|loop)\//,
  'What aidlc init writes': /^(templates\/|src\/(scaffold|hooks)\/)/,
  Limits: /^src\/core\/(arc|ci-policy|deadlines|effort|review-policy)\.ts/,
};
interface Change { id: string; title: string; fix: boolean; files: string[] }

export function prepare(root: string, date: string): string | undefined {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' }, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120_000, stdio: ['ignore', 'pipe', 'pipe'] });
  const read = (file: string) => readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
  const show = (commit: string, file: string) => { try { return git('show', `${commit}:${file}`); } catch { return ''; } };
  const old = (JSON.parse(read('package.json')) as { version: string }).version;
  const head = git('rev-parse', 'HEAD').trim();
  /** The last commit a release covers: its digest names it; a release from before the digests ends at the commit that set its version. */
  const end = (version: string) => /^Changes: `[0-9a-f]{40}` to `([0-9a-f]{40})`/m.exec(digest(root, version))?.[1] ?? git('log', '--format=%H', '--reverse', `-S"version": "${version}"`, '--', 'package.json').split('\n')[0]!;
  const from = end(old);

  const added = git('diff', '--no-ext-diff', '-U0', from, head, '--', 'changelog.d', 'CHANGELOG.md').matchAll(/^\+- (T\d+-[A-Z0-9-]+)(?: \(([^()]*)\))?: /gm);
  const files = new Map<string, string[]>();
  for (const block of git('log', '--format=%x00%s', '--name-only', '--no-renames', `${from}..${head}`).split('\0').slice(1)) {
    const [subject = '', ...names] = block.split('\n').filter(Boolean);
    const id = /^\w+: \[(T\d+-[A-Z0-9-]+)\]/.exec(subject)?.[1];
    if (id) files.set(id, [...(files.get(id) ?? []), ...names]);
  }
  const changes: Change[] = [...new Map([...added].map((m) => [m[1]!, m[2] ?? ''])).entries()].map(([id, qualifier]) => {
    const card = ['specs/tasks', 'specs/archive/tasks'].map((dir) => `${dir}/${id}.md`).find((file) => existsSync(path.join(root, file)));
    const front = card ? read(card).split('\n---\n')[0]! : '';
    const raw = /^title: (.+)$/m.exec(front)?.[1] ?? id;
    const title = (raw.startsWith('"') ? (JSON.parse(raw) as string) : raw).replace(`${id}: `, '');
    return { id, title: title.length > 220 ? `${title.slice(0, 217)}...` : title, fix: /^diagnosis:/m.test(front) || /\b(bug)?fix\b/.test(qualifier), files: files.get(id) ?? [] };
  });
  if (changes.length === 0) return undefined;

  const [major, minor] = old.split('.').map(Number) as [number, number];
  const version = `${major}.${minor + 1}.0`;
  const past = releases(root);
  const full = past.filter((v) => digest(root, v).includes('\nKind: release\n')).at(-1);
  // The last full release; while there is none, the state before the first digest, which is release 0.2.0.
  const measured = full ? end(full) : (past[0] && /^Changes: `([0-9a-f]{40})`/m.exec(digest(root, past[0]))?.[1]) || from;
  const review = reviewChanges((file) => show(measured, file), read);
  const order = [...changes].sort((a, b) => Number(b.files.some((f) => f.startsWith('templates/'))) - Number(a.files.some((f) => f.startsWith('templates/'))));
  // A zero-width space keeps a title from being read as a mention or an HTML tag.
  const line = (c: Change) => `- ${c.title.replace(/[@<]/g, '$&\u200b')} (${c.id})`;
  const part = (heading: string, list: Change[]) => list.length === 0 ? [] : [`## ${heading} (${list.length})`, '', ...list.slice(0, SHOWN).map(line), ...(list.length > SHOWN ? [`- ${list.length - SHOWN} more in the full list below.`] : []), ''];
  const fixes = order.filter((c) => c.fix), others = order.filter((c) => !c.fix);
  const installed = git('diff', '--name-only', '--no-renames', from, head, '--', 'templates').split('\n').filter(Boolean);
  const ids = (list: Change[]) => list.slice(-20).map((c) => c.id).join(', ') + (list.length > 20 ? ` and ${list.length - 20} more` : '');
  const boxes = Object.entries(README_SOURCES).flatMap(([section, sources]) => {
    const touched = changes.filter((c) => !c.files.includes('README.md') && c.files.some((f) => sources.test(f)));
    return touched.length > 0 ? [`README.md, ${section}: these cards changed what it describes and not README.md: ${ids(touched)}.`] : [];
  });
  const commands = (text: string) => [...text.matchAll(/\bprogram\s*\.command\('([\w-]+)/g)].map((m) => m[1]!);
  const before = new Set(commands(show(from, 'src/cli/main.ts')));
  for (const name of commands(read('src/cli/main.ts'))) if (!before.has(name) && !read('README.md').includes(`aidlc ${name}`)) boxes.push(`README.md names no \`aidlc ${name}\`, a new command.`);
  const undocumented = changes.filter((c) => c.files.some((f) => f.startsWith('src/')) && !c.files.some((f) => f.startsWith('docs/') || f === 'README.md'));
  if (undocumented.length > 0) boxes.push(`docs/: these cards changed src/ and no guide: ${ids(undocumented)}.`);

  const places: Array<[string, string, number]> = [['package.json', `"version": "${old}"`, 1], ['package-lock.json', `"version": "${old}"`, 2], ['README.md', `\nVersion ${old}.\n`, 1], ['src/cli/main.ts', `'${old}'`, 2]];
  for (const [file, text, count] of places) {
    const parts = readFileSync(path.join(root, file), 'utf8').split(text);
    // The first places of the lockfile are the package itself; a dependency can have the same version.
    if (file === 'package-lock.json' ? parts.length <= count : parts.length !== count + 1) throw new Error(`${file} holds ${JSON.stringify(text)} ${parts.length - 1} times, not ${count}`);
    const next = text.replace(old, version);
    writeFileSync(path.join(root, file), parts.slice(0, count + 1).join(next) + parts.slice(count + 1).map((p) => text + p).join(''));
  }
  mkdirSync(path.join(root, RELEASES), { recursive: true });
  writeFileSync(path.join(root, RELEASES, `${version}.md`), [
    `# aidlc ${version}`, '', `Date: ${date}`, `Kind: ${review.length > 0 ? 'pre-release' : 'release'}`, `Changes: \`${from}\` to \`${head}\``, '',
    '## For a downstream repository', '',
    ...(review.length > 0 ? review.map((r) => `- Review setup: ${r}`) : ['- The review setup is unchanged.']),
    `- ${installed.length} files that \`aidlc init\` installs changed. \`aidlc init\` adds a new file and keeps an existing one, so copy a changed file by hand ([Upgrading a downstream repository](https://github.com/Asun28/AIDLC/blob/main/docs/OPERATIONS.md#upgrading-a-downstream-repository)).`, '',
    ...part('Bugs fixed', fixes), ...part('Other changes', others),
    'A change counts as a bug fix when its card records a root cause. Other changes can hold more fixes.', '',
    '<details><summary>Full list</summary>', '', '**Bugs fixed**', '', ...fixes.map(line), '', '**Other changes**', '', ...others.map(line), '',
    '**Installed files**', '', ...installed.map((f) => `- \`${f}\``), '', '</details>', '', CHECK, '', 'Correct the text, then tick the box. CI fails while a box is open.', '', ...boxes.map((b) => `- [ ] ${b}`), '',
  ].join('\n'));
  return version;
}

const CHECK = '## README and guides checked';
const digest = (root: string, version: string): string => { const file = path.join(root, RELEASES, `${version}.md`); return existsSync(file) ? readFileSync(file, 'utf8').replaceAll('\r\n', '\n') : ''; };
/** The versions with a digest, oldest first. */
const releases = (root: string): string[] => (existsSync(path.join(root, RELEASES)) ? readdirSync(path.join(root, RELEASES)) : []).flatMap((f) => /^(\d+\.\d+\.\d+)\.md$/.exec(f)?.[1] ?? []).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

/** What changed in the formal review between two states of the repository: its commands, the policy text and the prompt. */
function reviewChanges(before: (file: string) => string, now: (file: string) => string): string[] {
  type Command = { command?: string[]; effort?: unknown; fallback?: Command };
  const model = (c?: Command) => c?.command?.[c.command.findIndex((x) => x === '-m' || x === '--model') + 1] ?? 'none';
  const setup = (read: typeof now): Record<string, string> => {
    const { formalReview: r, reviewPolicyVersion } = JSON.parse(read('aidlc.config.json') || '{}') as { formalReview?: Command; reviewPolicyVersion?: string };
    return { 'R3 model': model(r), 'R3 fallback model': model(r?.fallback), 'R3 effort': JSON.stringify(r?.effort ?? 'none'), 'review policy': reviewPolicyVersion ?? 'none' };
  };
  const [a, b] = [setup(before), setup(now)];
  const out = Object.keys(a).filter((k) => a[k] !== b[k]).map((k) => `${k} ${a[k]} is now ${b[k]}.`);
  const prompt = (read: typeof now) => /export function buildReviewPrompt[\s\S]*?\n}\n/.exec(read('src/review/pre-review.ts'))?.[0];
  if (!prompt(now)) throw new Error('src/review/pre-review.ts holds no buildReviewPrompt');
  if (prompt(before) !== prompt(now)) out.push('the R3 prompt changed.');
  if (before('REVIEW.md') !== now('REVIEW.md')) out.push('the text of REVIEW.md changed.');
  return out;
}

/** The digest of the version of package.json without its title and its check list; the full list gives way to a link where GitHub would refuse the length. */
export function notes(root: string): string {
  const version = (JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as { version: string }).version;
  const text = digest(root, version);
  if (text === '') throw new Error(`no digest ${RELEASES}/${version}.md`);
  if (text.includes('\n- [ ] ')) throw new Error(`${RELEASES}/${version}.md has an open box`);
  const body = text.split(`\n${CHECK}\n`)[0]!.replace(/^# .*\n+/, '');
  return Buffer.byteLength(body) <= 100_000 ? body : `${body.split('<details>')[0]}Full list: https://github.com/Asun28/AIDLC/blob/v${version}/${RELEASES}/${version}.md\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, date] = process.argv.slice(2);
  if (command === 'prepare' && /^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) process.stdout.write(prepare(process.cwd(), date!) ?? '');
  else if (command === 'notes') process.stdout.write(notes(process.cwd()));
  else { process.stderr.write('usage: node scripts/release.ts prepare <YYYY-MM-DD> | notes\n'); process.exitCode = 2; }
}
