import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const COPIES = ['.claude/skills/aidlc-loop/card-loop.md', 'templates/claude/skills/aidlc-loop/card-loop.md'];

/** The numbered items of the `## Precedence` section, each with its continuation lines joined by one space. */
function precedence(copy: string): Array<{ n: number; text: string }> {
  const text = readFileSync(copy, 'utf8').replace(/\r\n/g, '\n');
  const start = text.indexOf('\n## Precedence');
  assert.ok(start >= 0, `${copy} has a Precedence section`);
  const body = text.slice(start + 1).split('\n## ')[0]!.split('\n').slice(1);
  const items: Array<{ n: number; text: string }> = [];
  for (const line of body) {
    const m = /^(\d+)\. (.*)$/.exec(line);
    if (m) items.push({ n: Number(m[1]), text: m[2]! });
    else if (line.trim() && items.length) items.at(-1)!.text += ` ${line.trim()}`;
  }
  return items;
}

test('T0-CARD-LOOP-CI-WAIT acceptance 1: both copies list the CI WAIT between BUILD and SHIP, naming card next and the deadline item [R1] [R2] [R3]', () => {
  for (const copy of COPIES) {
    const items = precedence(copy);
    assert.deepEqual(items.map((i) => i.n), Array.from({ length: 12 }, (_, i) => i + 1), `${copy}: items 1 to 12`);
    const build = items.findIndex((i) => /=> BUILD\.?$/.test(i.text));
    const ship = items.findIndex((i) => /=> SHIP\.?$/.test(i.text));
    const deadline = items.find((i) => /Deadline reached => STOP\/time/.test(i.text));
    assert.ok(deadline, `${copy}: the deadline item`);
    const wait = items[build + 1]!;
    assert.equal(ship, build + 2, `${copy}: one item between BUILD and SHIP`);
    assert.match(wait.text, /CI wait[^]*=> WAIT/, `${copy}: the CI wait maps to WAIT`);
    assert.match(wait.text, /`card next`/, `${copy}: the item names card next`);
    assert.match(wait.text, new RegExp(`\\b${deadline.n}\\b`), `${copy}: the item names the deadline item`);
  }
});
