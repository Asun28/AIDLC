// Card T0-LOCK-ORDER-HARNESS: child of lock-order-harness.test.ts. Each test nests locks; the harness judges the order after it.
import { after, test } from 'node:test';
import path from 'node:path';
import * as harness from './_harness.ts';
import { withLock } from '../../src/state/store.ts';
import { GoalStore } from '../../src/state/goal-store.ts';
import { statePathsFromRoot } from '../../src/state/paths.ts';
import { cleanup, ensureStatePaths, tmpDir } from '../infra/helpers.ts';

const dir = tmpDir('aidlc-lock-order-harness-');
after(() => cleanup(dir));
const store = new GoalStore(ensureStatePaths(statePathsFromRoot(path.join(dir, '.aidlc'))));
const [log, other, plain] = ['log', 'other-log', 'plain'].map((n) => path.join(dir, n)) as [string, string, string];
const cardRun = (): void => void store.updateCardRun('g', 'T0-A', (r) => r!);
const journal = (body: () => void, file = log): void => withLock(file, body, { rank: 'journal' });

test('1 a ranked lock inside a section of a later rank fails', () => journal(cardRun));

test('2 the same locks in order pass after a failed test', () => void store.updateCardRun('g', 'T0-A', (r) => { journal(() => 0); return r!; }));

test('3 an unranked lock and a lock of the same rank pass', () => journal(() => { withLock(plain, () => 0); journal(() => 0, other); }));

test('4 an unranked section between the two ranks does not hide the later rank', () => journal(() => withLock(plain, cardRun)));

test('5 another window inside the section is judged apart', () => journal(() => harness.asAnotherProcess(cardRun)));

test('6 both sections inside another window are judged', () => harness.asAnotherProcess(() => journal(cardRun)));

test('7 the caller is judged again after another window throws', () => journal(() => {
  try { harness.asAnotherProcess(() => { throw new Error('window failed'); }); } catch { /* the window's error is not the subject */ }
  cardRun();
}));

test('8 the caller is judged again after another window returns', () => journal(() => {
  harness.asAnotherProcess(() => 0);
  cardRun();
}));
