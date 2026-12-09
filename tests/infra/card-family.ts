// Card T1-RUNNER-SPLIT-PINS: the card runner may be split over several src/loop/card-*.ts files. A test that reads the
// source text of the card runner reads every one of them, so its assertion follows code that moves between them.
import { readdirSync } from 'node:fs';
import path from 'node:path';

/** The repository paths (`src/loop/<name>`) of the files directly under `<root>/src/loop/` named `card-*.ts`, sorted; a directory is left out. */
export function cardFamily(root: string): string[] {
  return readdirSync(path.join(root, 'src', 'loop'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.startsWith('card-') && entry.name.endsWith('.ts'))
    .map((entry) => `src/loop/${entry.name}`)
    .sort();
}
