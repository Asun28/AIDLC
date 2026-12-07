// Card T0-GOAL-READMIT-FINISHED (issue 541): one finished-goal test in src/core/types.ts, and no inline copy of it under src/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as types from '../../src/core/types.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const B = String.fromCharCode(92);
/** The R3 regex: two `goal.state` comparisons with DONE or STOP joined by `||` or `&&`. */
const STATE = `goal${B}.state [!=]== '(?:DONE|STOP)'`;
const INLINE = new RegExp(`${STATE} (?:${B}|${B}||&&) ${STATE}`, 'g');

test('T0-GOAL-READMIT-FINISHED acceptance 1: goalFinished is true for a terminal goal and for DONE and STOP, and false for each other state [R1]', () => {
  const live = Object.fromEntries(types.GoalState.options.map((state) => [state, types.goalFinished({ terminal: false, state })]));
  assert.deepEqual(live, { PLAN: false, CARDS: false, RUN: false, WAIT: false, VERIFY_ARC: false, DELIVER: false, CLOSE: false, DONE: true, STOP: true });
  const ended = Object.fromEntries((['RUN', 'CARDS'] as const).map((state) => [state, types.goalFinished({ terminal: true, state })]));
  assert.deepEqual(ended, { RUN: true, CARDS: true });
});

test('T0-GOAL-READMIT-FINISHED acceptance 2: no .ts file under src/ holds an inline DONE-and-STOP check of goal.state [R3]', () => {
  const files = readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).sort();
  const matches = files.flatMap((f) => [...readFileSync(path.join(root, 'src', f), 'utf8').matchAll(INLINE)].map((m) => m[0]));
  assert.deepEqual(matches, []);
});
