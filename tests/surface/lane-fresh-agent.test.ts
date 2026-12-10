import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
const flat = (text: string) => text.replace(/\s+/g, ' ');
const both = (rel: string) => [`.claude/${rel}`, `templates/claude/${rel}`];
/** The section headed `## heading`, up to the next `## ` heading, white space made one space; empty when absent. */
const sectionOf = (text: string, heading: string) => ((at) => (at < 0 ? '' : flat(text.slice(at + 1).split(/\n## /)[0]!)))(text.indexOf(`\n## ${heading}\n`));
const once = (hay: string, needle: string) => hay.split(needle).length - 1 === 1;

const ORCH = both('skills/orch/SKILL.md');
const R1 = "On agree (exit 0), start a fresh implementer subagent for the first member card of the item, at the item's `model` and `effort`, with the lane procedure, ITEM, that card as CARD, the claim `generation` as N, and this session's id as `AIDLC_SESSION`.";
const R2 = 'When a lane ends with the goal of its CARD terminal and the item has a later member card, start a fresh implementer subagent for the next member card with the same ITEM, N, `model`, `effort` and session id.';
const R3 = [
  'For CARD only: `aidlc goal new CARD --card CARD`, then `aidlc orch bind ITEM --card CARD --goal GOAL --generation N`, then `aidlc next --goal GOAL` until the goal is terminal.',
  'On any stop before the goal of CARD is terminal, run `aidlc orch release ITEM --generation N`.',
  'When the goal of CARD is terminal, report and end. Take no other card.',
];
const R4 = [
  'Every lane is a fresh agent: never a fork of this session, and never an agent that has worked on another card.',
  'A message to a lane concerns only its own CARD, such as an owner ruling or an unhold of that card. Send another card\'s work to a new lane.',
];
const R6 = 'You start fresh on this card. When its goal is terminal or stopped, report and end; take no other card, also when a message asks for it.';
const R7 = [
  '`aidlc orch` lets one session keep several lanes busy, each lane one fresh implementer subagent on one member card of an item (goal orchestrator, cards T1-ORCH-*).',
  'A group item runs its member cards in order, one fresh lane each, under one claim (card T0-LANE-FRESH-AGENT).',
];

describe('a fresh implementer subagent per card (T0-LANE-FRESH-AGENT)', () => {
  test('acceptance 1: the orch steps of R1 to R3 lie once each, numbered and in order, in their sections, and the R4 bullets in Rules [R1] [R2] [R3] [R4]', () => {
    for (const file of ORCH) {
      const text = read(file);
      for (const [heading, steps] of [['Orchestrator loop', [[4, R1], [5, R2]]], ['Lane procedure', [[2, R3[0]], [3, R3[1]], [4, R3[2]]]]] as const) {
        const section = sectionOf(text, heading);
        const at = steps.map(([n, s]) => section.indexOf(`${n}. ${s}`));
        for (const [, s] of steps) assert.ok(once(flat(text), s), `${file}: once: ${s}`);
        assert.ok(at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1]!)), `${file}: ${heading} holds steps ${steps.map(([n]) => n).join(',')} in order: ${at.join(',')}`);
      }
      const rules = sectionOf(text, 'Rules');
      for (const b of R4) assert.ok(once(flat(text), b) && rules.includes(`- ${b}`), `${file}: one Rules bullet: ${b}`);
    }
  });

  test('acceptance 2: Lane procedure no longer runs each member card or waits for every member goal [R3]', () => {
    for (const file of ORCH) {
      const lane = sectionOf(read(file), 'Lane procedure');
      assert.ok(lane.length > 0, `${file}: Lane procedure`);
      for (const old of ['For each member card', 'every member goal']) assert.ok(!lane.includes(old), `${file}: Lane procedure holds ${old}`);
    }
  });

  test('acceptance 3: arc.md starts the implementer fresh per card, and implementer.md holds the R6 line after its first line of ownership [R5] [R6]', () => {
    for (const file of both('skills/aidlc-loop/arc.md')) {
      assert.ok(once(flat(read(file)), 'as its effort, fresh per card (no fork, no reuse); its agent file names its model.'), `${file}: fresh per card once`);
    }
    for (const file of both('agents/implementer.md')) {
      const lines = read(file).split('\n');
      const own = lines.findIndex((l) => l.startsWith('You own one card:'));
      assert.ok(own >= 0 && lines[own + 1] === R6, `${file}: line after "You own one card:" is ${JSON.stringify(lines[own + 1])}`);
      assert.equal(lines.filter((l) => l === R6).length, 1, `${file}: the R6 line once`);
    }
  });

  test('acceptance 4: docs/OPERATIONS.md holds the two orch sentences of R7 once each and not the old lane sentence [R7]', () => {
    const text = flat(read('docs/OPERATIONS.md'));
    for (const s of R7) assert.ok(once(text, s), `once: ${s}`);
    assert.ok(text.indexOf(R7[0]!) >= 0 && text.indexOf(`${R7[0]!} ${R7[1]!}`) === text.indexOf(R7[0]!), 'the second sentence follows the first');
    assert.ok(!text.includes('each lane one implementer subagent on one item'), 'the old lane sentence');
  });
});
