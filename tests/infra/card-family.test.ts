// Card T1-RUNNER-SPLIT-PINS: cardFamily lists the files of the card runner, the card-*.ts files directly under src/loop/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cardFamily } from './card-family.ts';
import { cleanup, tmpDir } from './helpers.ts';

test('acceptance 1: cardFamily lists the card-*.ts files of src/loop, sorted [R1]', () => {
  const dir = tmpDir('aidlc-card-family-');
  try {
    mkdirSync(path.join(dir, 'src', 'loop', 'sub'), { recursive: true });
    for (const rel of ['src/loop/card-b.ts', 'src/loop/card-a.ts', 'src/loop/controller.ts', 'src/loop/card-x.md', 'src/loop/sub/card-c.ts']) writeFileSync(path.join(dir, rel), '', 'utf8');
    // A directory whose name matches is not a source file (R3 decision 1, F3).
    mkdirSync(path.join(dir, 'src', 'loop', 'card-dir.ts'));
    assert.deepEqual(cardFamily(dir), ['src/loop/card-a.ts', 'src/loop/card-b.ts']);
    // Sorted by code unit, not in the order of the directory listing: NTFS lists card-Z.ts last, the sort puts it first.
    writeFileSync(path.join(dir, 'src/loop/card-Z.ts'), '', 'utf8');
    assert.deepEqual(cardFamily(dir), ['src/loop/card-Z.ts', 'src/loop/card-a.ts', 'src/loop/card-b.ts']);
  } finally {
    cleanup(dir);
  }
  const repo = cardFamily(path.resolve(import.meta.dirname, '..', '..'));
  assert.ok(repo.includes('src/loop/card-runner.ts'), `the repository family holds src/loop/card-runner.ts: ${repo.join(', ')}`);
});
