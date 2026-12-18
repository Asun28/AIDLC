// The pilot's InstructionsLoaded hook (prereg.md, Common hooks): appends the hook input as one line to <run>/instructions.jsonl.
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
const input = readFileSync(0, 'utf8').replace(/\s+$/, '');
if (process.env.PILOT_RUN_DIR && input) appendFileSync(path.join(process.env.PILOT_RUN_DIR, 'instructions.jsonl'), `${JSON.stringify(JSON.parse(input))}\n`);
