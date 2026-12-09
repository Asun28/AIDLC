// Card T1-RUNNER-SPLIT-FAMILY: the files of the card runner, their imports, the host object and the 2000-line limit (rules A1 to A8).
// Each move card adds its file and its names to the lists below; the card that brings card-runner.ts to 2000 lines or fewer
// removes it from OVER_LIMIT.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { familyProblems, type FamilyLists } from '../infra/card-family.ts';

const FAMILY = ['src/loop/card-runner.ts'];
const EXPORTS = ['CardRunner', 'CardRunnerDeps', 'LOOP_DOD_TIMEOUT_MS', 'CardDirective', 'ReviewPoolWaitError', 'shipPathFor', 'webSkillsFor', 'quotedList', 'hasConflictDiagnostic', 'clearsPendingRepair', 'reopenEpisode'];
const MOVED: Record<string, string[]> = {};
const DELEGATES: string[] = [];
const BY_REFERENCE = ['paths', 'repo', 'config', 'store', 'leases', 'queue', 'ops', 'git', 'gh', 'shipPath', 'allowShip', 'runner', 'asyncRunner'];
const CALL_ALIAS: Record<string, string> = { callRunner: 'runner', callAsyncRunner: 'asyncRunner' };
const FORBIDDEN = ['stateOwed', 'storedState', 'dodTimeoutMs'];
const OVER_LIMIT = ['src/loop/card-runner.ts'];

const root = path.resolve(import.meta.dirname, '..', '..');

test('acceptance 1: the card runner family holds its rules [R1] [R2]', () => {
  const dir = path.join(root, 'src', 'loop');
  const files = new Map(
    readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
      .map((entry) => [`src/loop/${entry.name}`, readFileSync(path.join(dir, entry.name), 'utf8')] as const),
  );
  assert.deepEqual(familyProblems(files, { family: FAMILY, exports: EXPORTS, moved: MOVED, delegates: DELEGATES, byReference: BY_REFERENCE, callAlias: CALL_ALIAS, forbidden: FORBIDDEN, overLimit: OVER_LIMIT }), []);
});

// An inline family after a move: the host exists, two files hold moved functions, and every rule holds.
const R = 'src/loop/card-runner.ts';
const H = 'src/loop/card-host.ts';
const C = 'src/loop/card-common.ts';
const S = 'src/loop/card-ship.ts';
const BASE: Record<string, string> = {
  [R]: [
    "import { ship as shipOf } from './card-ship.ts';",
    "import type { CardHost } from './card-host.ts';",
    'export class CardRunner {',
    '  readonly store: unknown;',
    '  readonly runner: (...args: string[]) => string;',
    '  private readonly clock: () => string;',
    '  private readonly host: CardHost;',
    '  constructor(store: unknown, runner: (...args: string[]) => string) {',
    '    this.store = store;',
    '    this.runner = runner;',
    "    this.clock = () => '';",
    '    this.host = { store: this.store, clock: () => this.clock(), save: (run) => this.save(run), callRunner: (...args) => this.runner(...args) };',
    '  }',
    '  save(run: string): string {',
    '    return run;',
    '  }',
    '  ship(run: string): string {',
    '    return shipOf(this.host, run);',
    '  }',
    '}',
    'export function quotedList(values: string[]): string {',
    "  return values.join(' | ');",
    '}',
    '',
  ].join('\n'),
  [H]: ["import type { Goal } from '../core/types.ts';", 'export interface CardHost {', '  store: unknown;', '  clock: () => string;', '  save(run: string): string;', '  callRunner(...args: string[]): string;', '  goal?: Goal;', '}', ''].join('\n'),
  [C]: [
    "import type { CardHost } from './card-host.ts';",
    "import type { ShipDeps } from './card-ship.ts';",
    "export type CommonDeps = Pick<CardHost, 'save' | 'store'>;",
    'export function record(deps: CommonDeps, run: string): string {',
    '  void deps.store;',
    '  return deps.save(run);',
    '}',
    'export function again(deps: CommonDeps, run: string): string {',
    '  return record(deps, run);',
    '}',
    'export function label(text: string): string {',
    '  return text;',
    '}',
    'export type Unused = ShipDeps;',
    '',
  ].join('\n'),
  [S]: [
    "import type { CardHost } from './card-host.ts';",
    "import { label, record } from './card-common.ts';",
    "import type { CommonDeps } from './card-common.ts';",
    "export type ShipDeps = Pick<CardHost, 'clock'> & CommonDeps;",
    'export function ship(deps: ShipDeps, run: string): string {',
    "  deps.clock(label('x'));",
    '  return record(deps, run);',
    '}',
    'export function forward(deps: ShipDeps, run: string): string {',
    '  return record(deps, run);',
    '}',
    '',
  ].join('\n'),
  'src/loop/controller.ts': 'export const controller = 1;\n',
};
const LISTS: FamilyLists = {
  family: [R, H, C, S],
  exports: ['CardRunner', 'quotedList'],
  moved: { [C]: ['record', 'again', 'label'], [S]: ['ship', 'forward'] },
  delegates: ['ship'],
  byReference: ['store'],
  callAlias: { callRunner: 'runner' },
  forbidden: ['storedState'],
  overLimit: [],
};

/** BASE with each `[file, from, to]` replaced once; a `from` that is not in the file fails the case, so no case is a silent copy of BASE. */
function edit(...changes: Array<[string, string, string]>): Map<string, string> {
  const files = new Map(Object.entries(BASE));
  for (const [file, from, to] of changes) {
    const text = files.get(file) ?? '';
    assert.ok(text.includes(from), `${file} holds ${JSON.stringify(from)}`);
    files.set(file, text.replace(from, to));
  }
  return files;
}
const without = (file: string, files = new Map(Object.entries(BASE))) => (files.delete(file), files);
const withFile = (file: string, text: string, files = new Map(Object.entries(BASE))) => files.set(file, text);
const HOST_LINE = '    this.host = { store: this.store, clock: () => this.clock(), save: (run) => this.save(run), callRunner: (...args) => this.runner(...args) };\n';
const entry = (to: string) => edit([R, 'save: (run) => this.save(run)', to]);
const BIG = 'src/loop/big.ts';

const CASES: Array<[string, Map<string, string>, Partial<FamilyLists>, string[]]> = [
  ['the inline family', edit(), {}, []],
  ['X1 a family file FAMILY does not name', withFile('src/loop/card-extra.ts', 'export const extra = 1;\n'), {}, ['A1 src/loop/card-extra.ts: a family file that FAMILY does not name']],
  ['X1 a FAMILY name with no file', edit(), { family: [...LISTS.family, 'src/loop/card-gone.ts'] }, ['A1 src/loop/card-gone.ts: named by FAMILY, but no such file']],
  ['X2 one more export', edit([R, 'export function quotedList', 'export const EXTRA = 1;\nexport function quotedList']), {}, [`A2 ${R}: exports EXTRA, which EXPORTS does not name`]],
  ['X2 one more type export', edit([R, 'export function quotedList', 'export type Extra = string;\nexport function quotedList']), {}, [`A2 ${R}: exports Extra, which EXPORTS does not name`]],
  ['X2 one more re-export', edit([R, 'export function quotedList', "export { label } from './card-common.ts';\nexport function quotedList"]), {}, [`A2 ${R}: exports label, which EXPORTS does not name`]],
  ['X2 one fewer export', edit([R, 'export function quotedList', 'function quotedList']), {}, [`A2 ${R}: does not export quotedList`]],
  ['X3 a MOVED name the class still declares', edit([R, '  save(run: string)', "  label(text: string): string {\n    return text;\n  }\n  save(run: string)"]), {}, [`A3 ${R}: the class still declares label, which DELEGATES does not name`]],
  ['X3 a MOVED name with no function', edit(), { moved: { ...LISTS.moved, [C]: [...LISTS.moved[C]!, 'gone'] } }, [`A3 ${C}: gone is not a top-level function of the file`]],
  ['X4 an entry save: this.save', entry('save: this.save'), {}, [`A4 ${R}: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save`]],
  ['X4 an entry that calls another member', entry('save: (run) => this.store.saveCardRun(run)'), {}, [`A4 ${R}: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save`]],
  ['X4 an entry that reorders its parameters', entry('save: (a, b) => this.save(b, a)'), {}, [`A4 ${R}: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save`]],
  ['X4 an alias entry that does not spread its rest parameter', edit([R, 'callRunner: (...args) => this.runner(...args)', 'callRunner: (...args) => this.runner(args)']), {}, [`A4 ${R}: host entry callRunner is neither callRunner: this.callRunner for a key of BY_REFERENCE nor an arrow that passes its parameters to this.runner`]],
  ['X4 an alias entry that calls the key', edit([R, 'callRunner: (...args) => this.runner(...args)', 'callRunner: (...args) => this.callRunner(...args)']), {}, []],
  ['X4 two host assignments', edit([R, HOST_LINE, HOST_LINE + HOST_LINE]), {}, [`A4 ${R}: host is assigned 2 times`]],
  ['X4 a statement after the assignment', edit([R, HOST_LINE, `${HOST_LINE}    this.clock();\n`]), {}, [`A4 ${R}: the host assignment is not the last statement of the constructor`]],
  ['X4 storedState in CardHost', edit([H, '  store: unknown;', '  store: unknown;\n  storedState: unknown;']), {}, [`A4 ${H}: CardHost declares storedState, which FORBIDDEN names`]],
  ['X4 a host file and a constructor that assigns no host', edit([R, HOST_LINE, '']), {}, [`A4 ${R}: the constructor assigns no host`]],
  ['X4 a field host without private readonly', edit([R, 'private readonly host', 'readonly host']), {}, [`A4 ${R}: host is not declared private readonly host: CardHost`]],
  ['X4 a field host of another type', edit([R, 'private readonly host: CardHost', 'private readonly host: unknown']), {}, [`A4 ${R}: host is not declared private readonly host: CardHost`]],
  ['X4 no host file and a field host', without(C, without(S, without(H, edit([R, HOST_LINE, ''])))), { family: [R], moved: {}, delegates: [] }, [`A4 ${R}: the class declares a field host while ${H} is absent`]],
  ['X4 no host file and an assignment of this.host', without(C, without(S, without(H, edit([R, '  private readonly host: CardHost;\n', ''])))), { family: [R], moved: {}, delegates: [] }, [`A4 ${R}: the class assigns this.host while ${H} is absent`]],
  ['X5 a host file with a const', edit([H, 'export interface CardHost', 'export const host = 1;\nexport interface CardHost']), {}, [`A5 ${H}: holds a statement that is not an import type, an interface or a type alias: export const host = 1;`]],
  ['X5 an import { type CardHost }', edit([S, "import type { CardHost } from './card-host.ts';", "import { type CardHost } from './card-host.ts';"]), {}, [`A5 ${S}: imports ${H} without import type`]],
  ['X6 a Pick key the file never reads', edit([C, "'save' | 'store'", "'save' | 'store' | 'clock'"]), {}, [`A6 ${C}: CommonDeps picks clock, which the file never reads as deps.clock`]],
  ['X6 a member the file reads that the Pick lacks', edit([C, '  void deps.store;', '  void deps.store;\n  void deps.clock;']), {}, [`A6 ${C}: the file reads deps.clock, which CommonDeps does not pick`]],
  ['X6 a missing intersection', edit([S, "Pick<CardHost, 'clock'> & CommonDeps", "Pick<CardHost, 'clock'>"]), {}, [`A6 ${S}: ShipDeps lacks the intersection with CommonDeps, the Deps type of record that the file calls with deps`]],
  ['X6 an intersection with CardHost itself', edit([S, '& CommonDeps;', '& CommonDeps & CardHost;']), {}, [`A6 ${S}: ShipDeps intersects CardHost, which is not a Deps type of the family`]],
  ['X6 an intersection with a type that is not a Deps type of the family', edit([S, '& CommonDeps;', '& CommonDeps & ReviewDeps;']), {}, [`A6 ${S}: ShipDeps intersects ReviewDeps, which is not a Deps type of the family`]],
  ['X6 an intersection with a Deps type the file does not call', edit([C, "'save' | 'store'>;", "'save' | 'store'> & ShipDeps;"]), {}, [`A6 ${C}: CommonDeps intersects ShipDeps, the Deps type of no function the file calls with deps`]],
  ['X6 an intersection of a type with itself', edit([S, '& CommonDeps;', '& CommonDeps & CommonDeps;']), {}, [`A6 ${S}: ShipDeps intersects CommonDeps twice`]],
  ['X6 a Deps type that is not a Pick of CardHost', edit([S, "Pick<CardHost, 'clock'> & CommonDeps", "Pick<Other, 'clock'> & CommonDeps"]), {}, [`A6 ${S}: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types`]],
  ['X6 a MOVED function that takes deps and reaches no read', edit([C, 'export function label(text: string)', 'export function label(deps: CommonDeps, text: string)'], [S, "label('x')", "label('x' as never, 'x')"]), {}, [`A6 ${C}: label takes deps and reaches no read of deps.<k>`]],
  ['X6 a function without deps that calls a function taking deps', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  return record(run as never, run);']), {}, [`A6 ${S}: forward takes no deps and reads deps.<k> or calls a family function that does`]],
  ['X7 a value import of card-runner.ts', edit([R, "import { ship as shipOf } from './card-ship.ts';\n", ''], [R, 'return shipOf(this.host, run);', 'return run;'], [C, "import type { ShipDeps } from './card-ship.ts';", "import type { ShipDeps } from './card-ship.ts';\nimport { quotedList } from './card-runner.ts';"]), {}, [`A7 ${C}: imports a value from ${R}`]],
  ['X7 two family files that import a value from each other', edit([C, "import type { ShipDeps } from './card-ship.ts';", "import { forward } from './card-ship.ts';\nimport type { ShipDeps } from './card-ship.ts';"]), {}, [`A7 ${C}, ${S}: the value imports of these files form a cycle`]],
  ['X8 a file of 2001 lines', withFile(BIG, 'x\n'.repeat(2001)), {}, [`A8 ${BIG}: 2001 lines, above 2000, and OVER_LIMIT does not name it`]],
  ['X8 a file of 2001 lines with no final line feed', withFile(BIG, `${'x\n'.repeat(2000)}x`), {}, [`A8 ${BIG}: 2001 lines, above 2000, and OVER_LIMIT does not name it`]],
  ['X8 a file of 2000 lines that OVER_LIMIT names', withFile(BIG, 'x\n'.repeat(2000)), { overLimit: [BIG] }, [`A8 ${BIG}: named by OVER_LIMIT, but 2000 lines, not above 2000`]],
  ['X8 a file of 2000 lines with no final line feed that OVER_LIMIT names', withFile(BIG, `${'x\n'.repeat(1999)}x`), { overLimit: [BIG] }, [`A8 ${BIG}: named by OVER_LIMIT, but 2000 lines, not above 2000`]],
  ['X8 a file of 2000 lines', withFile(BIG, 'x\n'.repeat(2000)), {}, []],
  ['X8 a file of 2001 lines that OVER_LIMIT names', withFile(BIG, `${'x\n'.repeat(2000)}x`), { overLimit: [BIG] }, []],
  // Rows of the guard sweep: each one fails when one guard of familyProblems is loosened.
  ['a file in a subdirectory and a .tsx file are neither family files nor checked for lines', withFile('src/loop/sub/card-deep.ts', 'x\n'.repeat(2001), withFile('src/loop/card-dir/inner.ts', 'x\n'.repeat(2001), withFile('src/loop/card-note.tsx', 'x\n'.repeat(2001)))), {}, []],
  ['X8 an empty file that OVER_LIMIT names', withFile(BIG, ''), { overLimit: [BIG] }, [`A8 ${BIG}: named by OVER_LIMIT, but 0 lines, not above 2000`]],
  ['X4 an entry that forwards to another member', entry('save: (run) => this.clock(run)'), {}, [`A4 ${R}: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save`]],
  ['X4 a host that is no object literal', edit([R, HOST_LINE, '    this.host = hostOf(this);\n']), {}, [`A4 ${R}: host is not assigned an object literal`]],
  ['X2 an export *', edit([R, 'export function quotedList', "export * from './card-common.ts';\nexport function quotedList"]), {}, [`A2 ${R}: exports *, which EXPORTS does not name`]],
  ['X2 an export default', edit([R, 'export function quotedList', 'export default class Other {}\nexport function quotedList']), {}, [`A2 ${R}: exports default, which EXPORTS does not name`]],
  ['X4 a BY_REFERENCE entry that reads another member', edit([R, 'store: this.store', 'store: this.clock']), {}, [`A4 ${R}: host entry store is neither store: this.store for a key of BY_REFERENCE nor an arrow that passes its parameters to this.store`]],
  ['X4 an entry that passes an extra argument', entry('save: (run) => this.save(run, run)'), {}, [`A4 ${R}: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save`]],
  ['X4 an entry with a parameter default', entry("save: (run = '') => this.save(run)"), {}, [`A4 ${R}: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save`]],
  ['X4 a field host without readonly', edit([R, 'private readonly host', 'private host']), {}, [`A4 ${R}: host is not declared private readonly host: CardHost`]],
  ['X4 another type of the host file with a FORBIDDEN name', edit([H, 'export interface CardHost', 'export interface Other {\n  storedState: unknown;\n}\nexport interface CardHost']), {}, []],
  ['X5 a host file with a value import', edit([H, "import type { Goal } from '../core/types.ts';", "import type { Goal } from '../core/types.ts';\nimport { now } from '../core/clock.ts';"]), {}, [`A5 ${H}: holds a statement that is not an import type, an interface or a type alias: import { now } from '../core/clock.ts';`]],
  ['X6 a Pick key that is not a string literal', edit([C, "'save' | 'store'", "'save' | 'store' | Keys"]), {}, [`A6 ${C}: CommonDeps is not Pick<CardHost, K>, alone or intersected with other Deps types`]],
  ['X6 a call that does not pass deps adds no intersection', edit([S, '& CommonDeps;', ';'], [S, 'return record(deps, run);', 'return record(run as never, run);'], [S, 'return record(deps, run);', 'return record(run as never, run);']), {}, []],
  ['X7 an import of type elements is no value import', edit([C, "import type { ShipDeps } from './card-ship.ts';", "import { type ShipDeps } from './card-ship.ts';"]), {}, []],
  ['X7 a namespace import that closes a cycle', edit([C, "import type { ShipDeps } from './card-ship.ts';", "import type { ShipDeps } from './card-ship.ts';\nimport * as shipping from './card-ship.ts';"]), {}, [`A7 ${C}, ${S}: the value imports of these files form a cycle`]],
  // Rows of R3 decision 1: each input form the first candidate missed.
  ['X2 destructured exports', edit([R, 'export function quotedList', 'export const { extra } = { extra: 1 };\nexport const [first] = [1];\nexport function quotedList']), {}, [`A2 ${R}: exports extra, which EXPORTS does not name`, `A2 ${R}: exports first, which EXPORTS does not name`]],
  ['X3 a MOVED name the class declares under a computed name', edit([R, '  save(run: string)', "  ['label'](): string {\n    return '';\n  }\n  save(run: string)"]), {}, [`A3 ${R}: the class still declares label, which DELEGATES does not name`]],
  ['X4 storedState in CardHost under a computed name', edit([H, '  store: unknown;', "  store: unknown;\n  ['storedState']: unknown;"]), {}, [`A4 ${H}: CardHost declares storedState, which FORBIDDEN names`]],
  ['X4 a field host with an initializer', edit([R, 'private readonly host: CardHost;', 'private readonly host: CardHost = {} as CardHost;']), {}, [`A4 ${R}: the field host has an initializer`]],
  ['X4 a CardHost composed of two types', edit([H, 'export interface CardHost {', 'export type Composed = { storedState?: unknown };\nexport interface Base {\n  goal?: Goal;\n}\nexport type CardHost = Base & Composed;\nexport interface Old {']), {}, [`A4 ${H}: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked`]],
  ['X4 a CardHost that extends another interface', edit([H, 'export interface CardHost {', 'export interface Base {\n  storedState?: unknown;\n}\nexport interface CardHost extends Base {']), {}, [`A4 ${H}: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked`]],
  ['X5 an import() of the host file', edit([S, 'export function forward', "export async function load(): Promise<unknown> {\n  return import('./card-host.ts');\n}\nexport function forward"]), {}, [`A5 ${S}: imports ${H} without import type`]],
  ['X6 a function without deps that calls a deps reader through a namespace', edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps } from './card-common.ts';\nimport * as common from './card-common.ts';"], [S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  return common.record(run as never, run);']), {}, [`A6 ${S}: forward takes no deps and reads deps.<k> or calls a family function that does`]],
  ['X6 a local function that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  const record = (r: string) => r;\n  return record(run);']), {}, []],
  ['X6 a parameter that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string, record: (r: string) => string): string {\n  return record(run);']), {}, []],
  ['X6 a nested function that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  function record(r: string): string {\n    return r;\n  }\n  return record(run);']), {}, []],
  ['X6 a parameter that hides a namespace import', edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps } from './card-common.ts';\nimport * as common from './card-common.ts';"], [S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string, common: { record(r: string): string }): string {\n  return common.record(run);']), {}, []],
  ['X6 an intersection with a Deps type of a file outside the family', withFile('src/loop/controller.ts', "export type ControllerDeps = Pick<CardHost, 'store'>;\n", edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps } from './card-common.ts';\nimport type { ControllerDeps } from './controller.ts';"], [S, '& CommonDeps;', '& CommonDeps & ControllerDeps;'])), {}, [`A6 ${S}: ShipDeps intersects ControllerDeps, which is not a Deps type of the family`]],
  ['X6 an intersection with a Deps name its file does not declare', edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps, GhostDeps } from './card-common.ts';"], [S, '& CommonDeps;', '& CommonDeps & GhostDeps;']), {}, [`A6 ${S}: ShipDeps intersects GhostDeps, which is not a Deps type of the family`]],
  ['X6 a deps parameter of type CardHost', edit([C, 'export function record(deps: CommonDeps', 'export function record(deps: CardHost']), {}, [`A6 ${C}: record takes deps of type CardHost, which is not a Deps type of the family`, `A6 ${S}: ShipDeps intersects CommonDeps, the Deps type of no function the file calls with deps`]],
  ['X6 an intersection with a family type whose name does not end in Deps', edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps, Unused } from './card-common.ts';"], [S, '& CommonDeps;', '& CommonDeps & Unused;']), {}, [`A6 ${S}: ShipDeps intersects Unused, which is not a Deps type of the family`]],
  ['X6 an interface CardRunnerDeps outside card-runner.ts', edit([C, 'export type Unused = ShipDeps;', 'export type Unused = ShipDeps;\nexport interface CardRunnerDeps {\n  store: unknown;\n}']), {}, [`A6 ${C}: CardRunnerDeps is an interface, not Pick<CardHost, K>`]],
  ['X6 a Deps type imported under another name', edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps as OtherDeps } from './card-common.ts';"], [S, '& CommonDeps;', '& OtherDeps;']), {}, []],
  ['X6 a deps parameter of a type that is not a Deps type', edit([C, 'export function record(deps: CommonDeps', 'export function record(deps: Other'], [S, '& CommonDeps;', '& Other;']), {}, [`A6 ${C}: record takes deps of type Other, which is not a Deps type of the family`, `A6 ${S}: ShipDeps intersects Other, which is not a Deps type of the family`]],
  ['X6 a Deps interface', edit([C, 'export type Unused = ShipDeps;', 'export type Unused = ShipDeps;\nexport interface ExtraDeps {\n  store: unknown;\n}']), {}, [`A6 ${C}: ExtraDeps is an interface, not Pick<CardHost, K>`]],
  ['X6 a file that reads no member picks never', edit([S, "Pick<CardHost, 'clock'>", 'Pick<CardHost, never>'], [S, "  deps.clock(label('x'));", "  label('x');"]), {}, []],
  // Rows of R3 decision 2.
  ['X3 a MOVED name the class declares under a constant key', edit([R, 'export class CardRunner {', "const key = 'label' as const;\nexport class CardRunner {"], [R, '  save(run: string)', "  [key](): string {\n    return '';\n  }\n  save(run: string)"]), {}, [`A3 ${R}: the class still declares label, which DELEGATES does not name`]],
  ['X3 a class member whose computed name has no known text', edit([R, '  save(run: string)', "  [keyOf()](): string {\n    return '';\n  }\n  save(run: string)"]), {}, [`A3 ${R}: the class declares a member whose computed name has no known text: [keyOf()]`]],
  ['X4 a CardHost member whose computed name has no known text', edit([H, '  store: unknown;', '  store: unknown;\n  [KEY]: unknown;']), {}, [`A4 ${H}: CardHost declares a member whose computed name has no known text: [KEY]`]],
  ["X4 an assignment of this['host'] before the host assignment", edit([R, HOST_LINE, `    this['host'] = {};\n${HOST_LINE}`]), {}, [`A4 ${R}: host is assigned 2 times`]],
  ['X4 an assignment this.host ??= before the host assignment', edit([R, HOST_LINE, `    this.host ??= {};\n${HOST_LINE}`]), {}, [`A4 ${R}: host is assigned 2 times`]],
  ['X4 an assignment of a member of this whose key has no known text', edit([R, "    this.clock = () => '';", "    this.clock = () => '';\n    this[keyOf()] = 1;"]), {}, [`A4 ${R}: the class assigns a member of this whose key has no known text: this[keyOf()]`]],
  ['X5 a type import() of the host file', edit([S, "import type { CardHost } from './card-host.ts';", "type CardHost = import('./card-host.ts').CardHost;"]), {}, [`A5 ${S}: imports ${H} without import type`, `A6 ${S}: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types`]],
  ['X6 a Pick the file declares', edit([S, 'export type ShipDeps', 'type Pick<T, K extends keyof T> = T & { [P in K]: T[P] };\nexport type ShipDeps']), {}, [`A6 ${S}: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types`]],
  ['X6 a destructuring of deps', edit([S, "  deps.clock(label('x'));", "  deps.clock(label('x'));\n  const { store } = deps;\n  void store;"]), {}, [`A6 ${S}: deps is used other than as deps.<k> or as a call argument: { store } = deps`]],
  ['X6 a key of deps with no known text', edit([S, "  deps.clock(label('x'));", "  deps.clock(label('x'));\n  void deps[keyOf()];"]), {}, [`A6 ${S}: deps is used other than as deps.<k> or as a call argument: deps[keyOf()]`]],
  ["X6 a read deps['clock'] counts as a read", edit([S, "  deps.clock(label('x'));", "  deps['clock'](label('x'));"]), {}, []],
  ["X6 a call ns['f'] of a deps reader from a function without deps", edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps } from './card-common.ts';\nimport * as common from './card-common.ts';"], [S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', "export function forward(run: string): string {\n  return common['record'](run as never, run);"]), {}, [`A6 ${S}: forward takes no deps and reads deps.<k> or calls a family function that does`]],
  ['X6 a default import of a deps reader', edit([C, 'export function record(', 'export default function record('], [S, "import { label, record } from './card-common.ts';", "import record, { label } from './card-common.ts';"]), {}, []],
  ['X6 a function and a Deps type imported through re-exports', withFile('src/loop/card-relay.ts', "export { record } from './card-common.ts';\nexport type { CommonDeps } from './card-common.ts';\n", edit([S, "import { label, record } from './card-common.ts';\nimport type { CommonDeps } from './card-common.ts';", "import { label } from './card-common.ts';\nimport { record } from './card-relay.ts';\nimport type { CommonDeps } from './card-relay.ts';"])), { family: [...LISTS.family, 'src/loop/card-relay.ts'] }, []],
  ['X6 a call through export * and a namespace from a function without deps', withFile('src/loop/card-relay.ts', "export * from './card-common.ts';\n", edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps } from './card-common.ts';\nimport * as relay from './card-relay.ts';"], [S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  return relay.record(run as never, run);'])), { family: [...LISTS.family, 'src/loop/card-relay.ts'] }, [`A6 ${S}: forward takes no deps and reads deps.<k> or calls a family function that does`]],
  ['X6 a loop variable that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  for (const record of [(r: string) => r]) return record(run);\n  return run;']), {}, []],
  ['X6 a catch variable that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  try {\n    return run;\n  } catch (record: any) {\n    return record(run);\n  }']), {}, []],
  ['X6 a function expression name that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  const f = function record(r: string): string {\n    return r ? r : record(r);\n  };\n  return f(run);']), {}, []],
  ['X6 a case clause declaration that hides a family function', edit([S, 'export function forward(deps: ShipDeps, run: string): string {\n  return record(deps, run);', 'export function forward(run: string): string {\n  switch (run) {\n    default:\n      const record = (r: string) => r;\n      return record(run);\n  }']), {}, []],
  // Rows of the guard sweep after R3 decision 2.
  ['X3 a class member under a let key has no known text', edit([R, 'export class CardRunner {', "let key = 'label';\nexport class CardRunner {"], [R, '  save(run: string)', "  [key](): string {\n    return '';\n  }\n  save(run: string)"]), {}, [`A3 ${R}: the class declares a member whose computed name has no known text: [key]`]],
  ['X6 an intersection with a Deps interface', edit([C, 'export type Unused = ShipDeps;', 'export type Unused = ShipDeps;\nexport interface ExtraDeps {\n  store: unknown;\n}'], [S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps, ExtraDeps } from './card-common.ts';"], [S, '& CommonDeps;', '& CommonDeps & ExtraDeps;']), {}, [`A6 ${C}: ExtraDeps is an interface, not Pick<CardHost, K>`, `A6 ${S}: ShipDeps intersects ExtraDeps, which is not a Deps type of the family`]],
  ['X6 a function exported under another name by an export list', withFile('src/loop/card-relay.ts', "import { record } from './card-common.ts';\nexport { record as relayed };\n", edit([S, "import { label, record } from './card-common.ts';", "import { label } from './card-common.ts';\nimport { relayed as record } from './card-relay.ts';"])), { family: [...LISTS.family, 'src/loop/card-relay.ts'] }, []],
  ['X6 a name of a module that exports * from itself', withFile('src/loop/card-relay.ts', "export * from './card-relay.ts';\n", edit([S, "import type { CommonDeps } from './card-common.ts';", "import type { CommonDeps } from './card-common.ts';\nimport { ghost } from './card-relay.ts';"], [S, "  deps.clock(label('x'));", "  deps.clock(label('x'));\n  ghost();"])), { family: [...LISTS.family, 'src/loop/card-relay.ts'] }, ['A7 src/loop/card-relay.ts: the value imports of these files form a cycle']],
  ['X6 a key named deps is not the parameter', edit([S, "  deps.clock(label('x'));", "  deps.clock(label('x'));\n  const o = { deps: 1 };\n  void o.deps;"]), {}, []],
  ['X7 an export {} from that closes a cycle', edit([C, "import type { ShipDeps } from './card-ship.ts';", "import type { ShipDeps } from './card-ship.ts';\nexport {} from './card-ship.ts';"]), {}, [`A7 ${C}, ${S}: the value imports of these files form a cycle`]],
  ['X7 an import {} that closes a cycle', edit([C, "import type { ShipDeps } from './card-ship.ts';", "import type { ShipDeps } from './card-ship.ts';\nimport {} from './card-ship.ts';"]), {}, [`A7 ${C}, ${S}: the value imports of these files form a cycle`]],
  ['X7 a re-export that closes a cycle', edit([C, "import type { ShipDeps } from './card-ship.ts';", "import type { ShipDeps } from './card-ship.ts';\nexport { ship } from './card-ship.ts';"]), {}, [`A7 ${C}, ${S}: the value imports of these files form a cycle`]],
];

test('acceptance 2: each rule names its counterexample [R1] [R3]', async (t) => {
  for (const [name, files, lists, expected] of CASES) await t.test(name, () => assert.deepEqual(familyProblems(files, { ...LISTS, ...lists }), expected));
});
