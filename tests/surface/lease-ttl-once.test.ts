import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { DEFAULT_LEASE_TTL_MS as coreTtl } from '../../src/core/types.ts';
import { DEFAULT_LEASE_TTL_MS as leaseTtl } from '../../src/coordination/lease.ts';
import { DEFAULT_LEASE_TTL_MS as libTtl } from '../../src/index.ts';
import { cardFamily } from '../infra/card-family.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** Every `.ts` file under src/, as a posix path from the repository root. */
function sourceFiles(): string[] {
  return (readdirSync(path.join(root, 'src'), { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts'))
    .map((f) => `src/${f.split(path.sep).join('/')}`)
    .sort();
}

/** The variable declarations of one source file whose name ends in `TTL_MS`, read from its syntax tree, as `<file>:<name>`. */
function ttlDeclarations(file: string): string[] {
  const out: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text.endsWith('TTL_MS')) out.push(`${file}:${n.name.text}`);
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(file, readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, false, ts.ScriptKind.TS));
  return out;
}

describe('the default lease TTL is defined once (card T0-LEASE-TTL-ONCE)', () => {
  test('the only TTL_MS variable declared under src/ is DEFAULT_LEASE_TTL_MS in src/core/types.ts [R1] [R3]', () => {
    assert.deepEqual(sourceFiles().flatMap(ttlDeclarations), ['src/core/types.ts:DEFAULT_LEASE_TTL_MS']);
  });

  test('src/hooks/index.ts declares no TTL_MS variable [R3]', () => {
    assert.deepEqual(ttlDeclarations('src/hooks/index.ts'), []);
  });

  test('DEFAULT_LEASE_TTL_MS is 600000 from src/core/types.ts, src/coordination/lease.ts and src/index.ts [R1] [R2]', () => {
    assert.deepEqual({ core: coreTtl, lease: leaseTtl, lib: libTtl }, { core: 600000, lease: 600000, lib: 600000 });
  });
});

test('T0-LEASE-RULES-CORE acceptance 4: no owner session comparison in the four call sites and no sameOwner in the lease store [R5] [R6]', () => {
  const files = ['src/coordination/lease.ts', 'src/state/board.ts', 'src/hooks/index.ts', 'src/cli/main.ts'];
  const matches = (file: string, re: RegExp): string[] => [...readFileSync(path.join(root, file), 'utf8').matchAll(re)].map((m) => `${file}:${m[0]}`);
  assert.deepEqual(files.flatMap((f) => matches(f, /\bowner\??\.session\s*[!=]==/g)), []);
  assert.deepEqual(matches('src/coordination/lease.ts', /\bsameOwner\b/g), []);
});

test('T0-LEASE-RULES-LOOP acceptance 1: owner session comparisons only at the five named sites and no foreignLive in card-runner.ts [R2] [R3]', () => {
  const ownerSession = /\bowner\??\.session\s*[!=]==/g;
  const foreignLive = /\bforeignLive\b/g;
  assert.deepEqual([ownerSession.source, foreignLive.source], [String.raw`\bowner\??\.session\s*[!=]==`, String.raw`\bforeignLive\b`]);
  const counts: Record<string, number> = {};
  for (const file of sourceFiles()) {
    const n = [...readFileSync(path.join(root, file), 'utf8').matchAll(ownerSession)].length;
    if (n > 0) counts[file] = n;
  }
  assert.deepEqual(counts, { 'src/core/types.ts': 1, 'src/delivery/worktree.ts': 1, 'src/loop/card-runner.ts': 2, 'src/loop/controller.ts': 1 });
  // No foreignLive in any file of the card runner (src/loop/card-*.ts).
  assert.deepEqual(cardFamily(root).flatMap((file) => [...readFileSync(path.join(root, file), 'utf8').matchAll(foreignLive)].map((m) => `${file}:${m[0]}`)), []);
});
