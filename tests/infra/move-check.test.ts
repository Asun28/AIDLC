// Card T1-RUNNER-SPLIT-CHECK: scripts/move-check.ts compares the class members and top-level declarations of a file
// family at two commits and fails on any change that is not a declared move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, tmpDir } from './helpers.ts';

type Files = Record<string, string>;
type MoveCheck = typeof import('../../scripts/move-check.ts');
type Options = Parameters<MoveCheck['checkMove']>[2];
type Result = ReturnType<MoveCheck['checkMove']>;

const SCRIPT = path.resolve(import.meta.dirname, '..', '..', 'scripts', 'move-check.ts');
/** The script is loaded in each test, so each test fails on its own while the script does not exist. */
const check = async (base: Files, head: Files, options: Options): Promise<Result> => {
  const mod = (await import(pathToFileURL(SCRIPT).href)) as MoveCheck;
  return mod.checkMove(base, head, options);
};

/** Asserts no failure, and returns the result. */
const passes = (r: Result): Result => {
  assert.deepEqual(r.failures, []);
  return r;
};
/** Asserts a failure that starts with `prefix` and holds each of `parts`; the message lists every failure. */
const failsOn = (r: Result, prefix: string, ...parts: string[]): void => {
  const hits = r.failures.filter((f) => f.startsWith(prefix) && parts.every((p) => f.includes(p)));
  assert.notDeepEqual(hits, [], `no failure starts with ${JSON.stringify(prefix)} and holds ${JSON.stringify(parts)}: ${JSON.stringify(r.failures)}`);
};

const A = 'src/sample-a.ts';
const B = 'src/sample-b.ts';
const C = 'src/sample-c.ts';
const SAMPLE = { className: 'Sample' };

const CLASS_HEAD = `export function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

export const LIMIT = 10;

export class Sample {
  rate = 2;
`;
const CTOR = `
  constructor(rate: number) {
    this.rate = rate;
  }
`;
const TOTAL = `
  /**
   * The total of the items.
   * Reads the rate.
   */
  private total(items: number[]): string {
    // multiply first
    const n = sum(items) * this.rate;
    return this.label(n);
  }
`;
const LABEL = `
  private label(n: number, unit = 'pt'): string {
    return \`\${n} \${unit}\` + ' total';
  }
`;
const RUN = `
  async run(): Promise<string> {
    const items = [1, 2, LIMIT];
    return this.total(items);
  }
}
`;
const SAMPLE_C = `export function format(n: number): string {
  return String(n);
}

export function formatAll(n: number): string {
  return String(n) + '!';
}
`;
/** The fixture of section Fixture. */
const BASE: Files = {
  [A]: `export { format } from './sample-c.ts';\n\n${CLASS_HEAD}${CTOR}${TOTAL}${LABEL}${RUN}`,
  [C]: SAMPLE_C,
};
const LABEL_FN = (exported: boolean): string => `
${exported ? 'export ' : ''}function label(n: number, unit = 'pt'): string {
  return \`\${n} \${unit}\` + ' total';
}
`;
/** Step 1: `label` alone moves to sample-b, exported, since `Sample.total` calls it. */
const STEP1: Files = {
  [A]: `import { label } from './sample-b.ts';\nexport { format } from './sample-c.ts';\n\n${CLASS_HEAD}${CTOR}${TOTAL.replace('this.label(n)', 'label(n)')}${RUN}`,
  [B]: LABEL_FN(true),
  [C]: SAMPLE_C,
};
/** `total` and `label` in sample-b; `Sample.run` calls `total` through the host field. */
const BOTH: Files = {
  [A]: `import { total, type SampleDeps } from './sample-b.ts';\nexport { format } from './sample-c.ts';\n\n${CLASS_HEAD}  private readonly host: SampleDeps = this;
${CTOR}${RUN.replace('this.total(items)', 'total(this.host, items)')}`,
  [B]: `import { sum } from './sample-a.ts';

export interface SampleDeps {
  rate: number;
}

/**
 * The total of the items.
 * Reads the rate.
 */
export function total(deps: SampleDeps, items: number[]): string {
  // multiply first
  const n = sum(items) * deps.rate;
  return label(n);
}
${LABEL_FN(false)}`,
  [C]: SAMPLE_C,
};
const BOTH_OPTIONS = { ...SAMPLE, host: 'host', move: { total: B, label: B }, new: ['Sample.host', 'SampleDeps'] };
const swap = (files: Files, file: string, from: string, to: string): Files => {
  assert.ok(files[file]?.includes(from), `${file} holds ${from}`);
  return { ...files, [file]: files[file]!.replace(from, to) };
};

test('acceptance 1: equal sides and a declared move pass', async () => {
  const equal = passes(await check(BASE, BASE, SAMPLE));
  assert.deepEqual([equal.moved, equal.changed, equal.new], [[], [], []]);

  const both = passes(await check(BASE, BOTH, BOTH_OPTIONS));
  assert.deepEqual([...both.moved].sort(), ['Sample.label', 'Sample.total']);
  assert.deepEqual([...both.new].sort(), ['Sample.host', 'SampleDeps']);

  const step1 = passes(await check(BASE, STEP1, { ...SAMPLE, move: { label: B } }));
  assert.deepEqual(step1.moved, ['Sample.label']);
  const step2 = passes(await check(STEP1, BOTH, { ...SAMPLE, host: 'host', move: { total: B }, new: ['Sample.host', 'SampleDeps'] }));
  assert.deepEqual(step2.moved, ['Sample.total']);
});

/** A family of one class `Sample` in src/a.ts, with the given leading lines and members. */
const one = (lines: string, members: string, extra: Files = {}): Files => ({ 'src/a.ts': `${lines}export class Sample {\n${members}}\n`, ...extra });

test('acceptance 2: each rule of the canonical form', async () => {
  // An import reads as import:<module>#<export>, a relative module resolved against the file.
  const imports = one("import { helper } from './util.ts';\n", '  private read(p: string): string {\n    return helper(p);\n  }\n');
  const movedTo = (spec: string): Files => ({ ...one('', ''), 'src/sub/b.ts': `import { helper } from '${spec}';\n\nexport function read(p: string): string {\n  return helper(p);\n}\n` });
  passes(await check(imports, movedTo('../util.ts'), { ...SAMPLE, move: { read: 'src/sub/b.ts' } }));
  failsOn(await check(imports, movedTo('../other.ts'), { ...SAMPLE, move: { read: 'src/sub/b.ts' } }), 'Sample.read', 'import:src/util.ts#helper', 'import:src/other.ts#helper');

  // A family declaration reads as fam:<name>, through an import alias.
  const fam = one('function one(): number {\n  return 1;\n}\n\nfunction two(): number {\n  return 2;\n}\n\n', '  go(): number {\n    return one();\n  }\n');
  const famHead = (imp: string, call: string): Files => ({
    'src/a.ts': `import { ${imp} } from './b.ts';\n\nexport class Sample {\n  go(): number {\n    return ${call}();\n  }\n}\n`,
    'src/b.ts': 'export function one(): number {\n  return 1;\n}\n\nexport function two(): number {\n  return 2;\n}\n',
  });
  const famOptions = { ...SAMPLE, moveTop: { one: 'src/b.ts', two: 'src/b.ts' } };
  passes(await check(fam, famHead('one as first', 'first'), famOptions));
  failsOn(await check(fam, famHead('two as one', 'one'), famOptions), 'Sample.go', 'two');

  // A name bound inside the unit is itself: a parameter `label` stays itself, and a local `total` is not the family function.
  const LABEL_DECL = 'function label(): string {\n  return "";\n}\n\n';
  const shadow = one(LABEL_DECL, '  private go(label: string): string {\n    return label;\n  }\n');
  const shadowHead = one(LABEL_DECL, '', { 'src/b.ts': 'export function go(label: string): string {\n  return label;\n}\n' });
  passes(await check(shadow, shadowHead, { ...SAMPLE, move: { go: 'src/b.ts' } }));
  const local = one('', '  private total(): number {\n    return 1;\n  }\n\n  private go(): number {\n    const total = this.total();\n    return total;\n  }\n');
  const localHead = one('', '', { 'src/b.ts': 'function total(): number {\n  return 1;\n}\n\nfunction go(): number {\n  const total = total();\n  return total;\n}\n' });
  failsOn(await check(local, localHead, { ...SAMPLE, move: { total: 'src/b.ts', go: 'src/b.ts' } }), 'Sample.go', 'this . total');

  // `deps.<x>` reads as `this.<x>` in a function whose first parameter is `deps`.
  // A property named deps is not the parameter.
  const rate = one('', '  rate = 2;\n  opts = { deps: { n: 1 } };\n\n  private total(): number {\n    return this.rate + this.opts.deps.n;\n  }\n');
  const rateHead = (read: string): Files => ({ ...one('', '  rate = 2;\n  opts = { deps: { n: 1 } };\n'), 'src/b.ts': `export function total(deps: { rate: number; other: number; opts: { deps: { n: number } } }): number {\n  return deps.${read} + deps.opts.deps.n;\n}\n` });
  passes(await check(rate, rateHead('rate'), { ...SAMPLE, move: { total: 'src/b.ts' } }));
  failsOn(await check(rate, rateHead('other'), { ...SAMPLE, move: { total: 'src/b.ts' } }), 'Sample.total', 'rate', 'other');

  // A call of a family function, with `deps` or `this.<host>` as its first argument or neither, reads as `this.f(`.
  const calls = one('', '  private add(x: number, y: number): number {\n    return x + y;\n  }\n\n  private go(): number {\n    return this.add(1, 2);\n  }\n');
  const addFn = 'export function add(x: number, y: number): number {\n  return x + y;\n}\n';
  const callOptions = { ...SAMPLE, move: { add: 'src/b.ts' } };
  passes(await check(calls, { ...one("import { add } from './b.ts';\n", '  private go(): number {\n    return add(1, 2);\n  }\n'), 'src/b.ts': addFn }, callOptions));
  passes(await check(calls, { ...one("import { add } from './b.ts';\n", '  private readonly host = this;\n\n  private go(): number {\n    return add(this.host, 1, 2);\n  }\n'), 'src/b.ts': addFn }, { ...callOptions, host: 'host', new: ['Sample.host'] }));
  const goFn = (args: string): Files => ({ ...one('', ''), 'src/b.ts': `${addFn}\nexport function go(deps: object): number {\n  return add(${args});\n}\n` });
  passes(await check(calls, goFn('deps, 1, 2'), { ...SAMPLE, move: { add: 'src/b.ts', go: 'src/b.ts' } }));
  // A first argument that reads a member of deps is kept.
  const member = one('', '  n = 1;\n\n  private add(x: number, y: number): number {\n    return x + y;\n  }\n\n  private go(): number {\n    return this.add(this.n, 2);\n  }\n');
  const memberHead = { ...one('', '  n = 1;\n'), 'src/b.ts': `${addFn}\nexport function go(deps: { n: number }): number {\n  return add(deps.n, 2);\n}\n` };
  passes(await check(member, memberHead, { ...SAMPLE, move: { add: 'src/b.ts', go: 'src/b.ts' } }));
  failsOn(await check(calls, goFn('deps, 2, 1'), { ...SAMPLE, move: { add: 'src/b.ts', go: 'src/b.ts' } }), 'Sample.go', '2', '1');

  // The first parameter `deps` of a function is left out of the parameter list.
  const params = one('', '  private total(items: number[]): number {\n    return items.length;\n  }\n');
  const paramsHead = (list: string): Files => ({ ...one('', ''), 'src/b.ts': `export function total(${list}): number {\n  return items.length;\n}\n` });
  passes(await check(params, paramsHead('deps: object, items: number[]'), { ...SAMPLE, move: { total: 'src/b.ts' } }));
  failsOn(await check(params, paramsHead('deps: object, extra: number, items: number[]'), { ...SAMPLE, move: { total: 'src/b.ts' } }), 'Sample.total', 'parameters');
  // A method keeps a first parameter named deps, and reads deps.<x> as written.
  const method = (sig: string, read: string): Files => one('', `  rate = 1;\n\n  go(${sig}): number {\n    return ${read};\n  }\n`);
  failsOn(await check(method('deps: { rate: number }', 'deps.rate'), method('', 'this.rate'), SAMPLE), 'Sample.go', 'parameters');

  // `export`, and `private` of a method that became a function, are left out; `async` is kept.
  const mods = one('', '  private async total(): Promise<number> {\n    return 1;\n  }\n');
  const modsHead = (word: string): Files => ({ ...one('', ''), 'src/b.ts': `export ${word}function total(): Promise<number> {\n  return 1;\n}\n` });
  passes(await check(mods, modsHead('async '), { ...SAMPLE, move: { total: 'src/b.ts' } }));
  failsOn(await check(mods, modsHead(''), { ...SAMPLE, move: { total: 'src/b.ts' } }), 'Sample.total', 'async');
  // A method that stays a method keeps its modifiers in the comparison.
  failsOn(await check(mods, one('', '  public async total(): Promise<number> {\n    return 1;\n  }\n'), SAMPLE), 'Sample.total', 'modifiers', 'private', 'public');

  // Every part of a callable is kept: each overload, the generator star and a decorator.
  const file = (text: string): Files => ({ 'src/a.ts': `${text}\nexport class Sample {}\n` });
  const differs = async (unit: string, base: string, from: string, to: string, extra = ''): Promise<void> => {
    assert.ok(base.includes(from), `${unit}: ${from}`);
    failsOn(await check(file(base), file(base.replace(from, to)), SAMPLE), `${unit}:`, extra);
  };
  const overloads = 'export function f(a: string): number;\nexport function f(a: number): string;\nexport function f(a: unknown): unknown {\n  return 1;\n}\n';
  await differs('f', overloads, 'return 1', 'return 2', 'body');
  await differs('f', overloads, '(a: number): string', '(a: number): number');
  await differs('g', 'export function* g(): Generator<number> {\n  yield 1;\n}\n', 'function*', 'function');
  failsOn(await check(one('', '  @dec\n  m(): void {}\n'), one('', '  @other\n  m(): void {}\n'), SAMPLE), 'Sample.m:', 'other');
  // Every comment of a unit is kept: one at the end of a line, one in the parameters, one before the body.
  await differs('f', 'export function f(): number {\n  return 1; // one\n}\n', '// one', '// two');
  await differs('f', 'export function f(/* a */ x: number): number {\n  return x;\n}\n', '/* a */', '/* b */');
  await differs('f', 'export function f(): number /* a */ {\n  return 1;\n}\n', '/* a */', '/* b */');
  // A shorthand property keeps its key; a `var` of a block binds in its function; `infer` binds in the true branch only.
  const shorthand = "import { v } from './m.ts';\n\nexport function f(): object {\n  return { v };\n}\n";
  failsOn(await check(file(shorthand), file(shorthand.replace('{ v } from', '{ v as w } from').replace('{ v };', '{ w };')), SAMPLE), 'f:', 'w');
  const hoisted = "import { x } from './m.ts';\n\nexport function f(): number {\n  if (x) {\n    var x = 1;\n  }\n  return x;\n}\n\nexport function g(): number {\n  return x;\n}\n";
  const redirected = await check(file(hoisted), file(hoisted.replace('./m.ts', './n.ts')), { ...SAMPLE, changed: ['g'] });
  assert.deepEqual([redirected.failures, redirected.changed], [[], ['g']]);
  await differs('f', hoisted.replace('var x', 'let x'), './m.ts', './n.ts', 'import:src/n.ts#x');
  // A name a destructuring declaration binds resolves to it.
  const destructured = { 'src/a.ts': 'const { k } = { k: 1 };\n\nexport function f(): number {\n  return k;\n}\n\nexport class Sample {}\n', 'src/b.ts': 'export const z = 0;\n' };
  const destructuredHead = { 'src/a.ts': "import { k } from './b.ts';\n\nexport function f(): number {\n  return k;\n}\n\nexport class Sample {}\n", 'src/b.ts': 'export const z = 0;\n\nexport const { k } = { k: 1 };\n' };
  passes(await check(destructured, destructuredHead, { ...SAMPLE, moveTop: { k: 'src/b.ts' } }));
  await differs('T', "import type { X } from './m.ts';\n\nexport type T<S> = S extends { p: infer X } ? X : X;\n", './m.ts', './n.ts', 'import:src/n.ts#X');
  await differs('T', "import type { X } from './m.ts';\n\nexport type T<S> = S extends (S extends infer X ? X : never) ? X : never;\n", './m.ts', './n.ts', 'import:src/n.ts#X');
  await differs('T', "import type { X } from './m.ts';\n\nexport type T = { [X in keyof X]: X };\n", './m.ts', './n.ts', 'import:src/n.ts#X');
  await differs('f', "import { X } from './m.ts';\n\nexport function f(a = X): number {\n  var X = 1;\n  return a + X;\n}\n", './m.ts', './n.ts', 'import:src/n.ts#X');
  const enums = "import { A } from './m.ts';\n\nexport enum E { A = 1, B = A }\n\nexport function g(): number {\n  return A;\n}\n";
  assert.deepEqual((await check(file(enums), file(enums.replace('./m.ts', './n.ts')), { ...SAMPLE, changed: ['g'] })).failures, []);
  // An `import X = require()` binding resolves to its module and is no unit.
  await differs('f', "import X = require('./m.cjs');\n\nexport function f(): number {\n  return X.value;\n}\n", './m.cjs', './n.cjs', 'import:src/n.cjs#export=');
  // A comment beside the name or the keyword of a function, a variable or the class is kept; a computed member name is resolved.
  await differs('f', 'export function /* a */ f(): number {\n  return 1;\n}\n', '/* a */', '/* b */');
  await differs('f', 'export function f /* a */ (): number {\n  return 1;\n}\n', '/* a */', '/* b */');
  await differs('x', 'export const /* a */ x = 1;\n', '/* a */', '/* b */');
  await differs('x', 'export const x = 1; // a\n', '// a', '// b');
  failsOn(await check({ 'src/a.ts': 'export class /* one */ Sample {}\n' }, { 'src/a.ts': 'export class /* two */ Sample {}\n' }, SAMPLE), 'Sample:', 'two');
  const computed = "import { key } from './m.ts';\n\nexport class Sample {\n  [key](): number {\n    return 1;\n  }\n}\n";
  failsOn(await check({ 'src/a.ts': computed }, { 'src/a.ts': computed.replace('./m.ts', './n.ts') }, SAMPLE), 'Sample.[key]:', 'import:src/n.ts#key');
  // A call with type arguments reads as `this.f<T>(`.
  const generic = one('', '  private f<T>(x: T): T {\n    return x;\n  }\n\n  go(): number {\n    return this.f<number>(1);\n  }\n');
  const genericHead = { ...one("import { f } from './b.ts';\n\n", '  go(): number {\n    return f<number>(1);\n  }\n'), 'src/b.ts': 'export function f<T>(x: T): T {\n  return x;\n}\n' };
  passes(await check(generic, genericHead, { ...SAMPLE, move: { f: 'src/b.ts' } }));
  for (const spelling of ['f /* keep */ <number>(1)', 'f<number> /* keep */ (1)']) {
    const noted = (text: Files): Files => Object.fromEntries(Object.entries(text).map(([k, v]) => [k, v.replace('f<number>(1)', spelling)]));
    passes(await check(noted(generic), noted(genericHead), { ...SAMPLE, move: { f: 'src/b.ts' } }));
  }
  // A comment after `export` is kept; `import X = A.B` resolves through `A`; a string member name is its text.
  await differs('f', 'export /* one */ function f(): number {\n  return 1;\n}\n', '/* one */', '/* two */');
  await differs('x', 'export /* one */ const x = 1;\n', '/* one */', '/* two */');
  await differs('f', "import * as A from './m.ts';\nimport X = A.B;\n\nexport function f(): number {\n  return X.value;\n}\n", './m.ts', './n.ts', 'import:src/n.ts#*.B');
  passes(await check(one('', '  "f"(): number {\n    return 1;\n  }\n'), { ...one('', ''), 'src/b.ts': 'export function f(): number {\n  return 1;\n}\n' }, { ...SAMPLE, move: { f: 'src/b.ts' } }));
});

test('acceptance 3: each failure', async () => {
  // F1: a string literal changed in a moved body.
  failsOn(await check(BASE, swap(BOTH, B, "' total'", "' sum'"), BOTH_OPTIONS), 'Sample.label', "' total'", "' sum'");
  // F2: a comment line changed in a unit that did not move.
  failsOn(await check(BASE, swap(BASE, A, '// multiply first', '// multiply last'), SAMPLE), 'Sample.total', 'multiply first', 'multiply last');
  // F3: a parameter default changed.
  failsOn(await check(BASE, swap(BASE, A, "unit = 'pt'", "unit = 'px'"), SAMPLE), 'Sample.label', 'parameters', "'pt'", "'px'");
  // F4: a return type changed.
  const f4 = swap(BASE, A, 'Promise<string>', 'Promise<unknown>');
  failsOn(await check(BASE, f4, SAMPLE), 'Sample.run', 'return type', 'string', 'unknown');
  // F5: a unit of the base is missing.
  failsOn(await check(BASE, swap(BASE, C, SAMPLE_C.slice(SAMPLE_C.indexOf('\nexport function formatAll')), '\n'), SAMPLE), 'formatAll', C, 'missing');
  // F6: a top-level name declared in two family files.
  failsOn(await check(BASE, { ...BASE, [B]: 'export const LIMIT = 11;\n' }, { ...SAMPLE, new: ['LIMIT'] }), 'LIMIT', A, B, 'twice');
  // F7: a move that the manifest does not name.
  failsOn(await check(BASE, BOTH, { ...BOTH_OPTIONS, move: { total: B } }), 'Sample.label', B, 'not in options.move');
  const moveTop = { ...BASE, [C]: SAMPLE_C.slice(0, SAMPLE_C.indexOf('\nexport function formatAll')),'src/sample-d.ts': SAMPLE_C.slice(SAMPLE_C.indexOf('export function formatAll')) };
  failsOn(await check(BASE, moveTop, SAMPLE), 'formatAll', 'src/sample-d.ts', 'not in options.moveTop');
  // F8: the manifest names a unit that did not move, or another file.
  failsOn(await check(BASE, BOTH, { ...BOTH_OPTIONS, move: { total: B, label: B, run: B } }), 'Sample.run', 'options.move');
  failsOn(await check(BASE, BOTH, { ...BOTH_OPTIONS, move: { total: B, label: 'src/sample-x.ts' } }), 'Sample.label', 'src/sample-x.ts');
  failsOn(await check(BASE, BASE, { ...SAMPLE, moveTop: { sum: B } }), 'sum', 'options.moveTop');
  // F9: a new unit that options.new does not name.
  failsOn(await check(BASE, BOTH, { ...BOTH_OPTIONS, new: ['Sample.host'] }), 'SampleDeps', B, 'not in options.new');
  // F10: options.new names a unit the base has.
  failsOn(await check(BASE, BASE, { ...SAMPLE, new: ['sum'] }), 'sum', 'options.new', 'base');
  // F11: options.changed names a unit that is equal.
  failsOn(await check(BASE, BASE, { ...SAMPLE, changed: ['Sample.run'] }), 'Sample.run', 'options.changed');
  // F12 (a): a new exported name that the manifest neither moves into the file nor names as new.
  failsOn(await check(BASE, swap(BASE, A, 'export const LIMIT = 10;', 'export const LIMIT = 10;\nexport { LIMIT as MAX };'), SAMPLE), A, 'MAX');
  // F12 (b): a name the file still declares and another family file imports is no longer exported.
  failsOn(await check(STEP1, swap(STEP1, B, 'export function label', 'function label'), SAMPLE), B, 'label', A);
  // F12 (c): a name the file no longer declares is no longer exported: a dropped re-export.
  failsOn(await check(BASE, swap(BASE, A, "export { format } from './sample-c.ts';\n", ''), SAMPLE), A, 'format');
  // F12 (d): a kept name resolves to another declaration.
  failsOn(await check(BASE, swap(BASE, A, 'export { format }', 'export { formatAll as format }'), SAMPLE), A, 'format', 'fam:formatAll');
  // F12 (e): a kept name of a value becomes a type only.
  failsOn(await check(BASE, swap(BASE, A, 'export { format }', 'export type { format }'), SAMPLE), A, 'format', 'type only');
  // F13: a changed unit that options.changed names is no failure; the name is in the changed list.
  const f13 = passes(await check(BASE, f4, { ...SAMPLE, changed: ['Sample.run'] }));
  assert.deepEqual(f13.changed, ['Sample.run']);
  // F14: the class gains a heritage clause, or its leading comment changes.
  failsOn(await check(BASE, swap(BASE, A, 'export class Sample {', 'export class Sample extends Object {'), SAMPLE), 'Sample:', 'Object');
  failsOn(await check(BASE, swap(BASE, A, 'export class Sample {', '/** A sample. */\nexport class Sample {'), SAMPLE), 'Sample:', 'leading comment');

  // F6 counts each name a variable binds, and a bodyless function too; each declaration of a statement is its own unit.
  const files = (a: string, b: string): Files => ({ 'src/a.ts': `${a}export class Sample {}\n`, 'src/b.ts': b });
  failsOn(await check(BASE, { ...BASE, [B]: 'const { LIMIT } = { LIMIT: 1 };\n' }, { ...SAMPLE, new: ['LIMIT'] }), 'LIMIT', A, B, 'twice');
  const declared = files('export declare function f(): number;\n', 'export declare function f(): number;\n');
  failsOn(await check(declared, declared, SAMPLE), 'f', 'src/a.ts', 'src/b.ts', 'twice');
  passes(await check(files('const a = 1, b = 2;\n', 'export const k = 1;\n'), files('const a = 1;\n', 'export const k = 1;\nexport const b = 2;\n'), { ...SAMPLE, moveTop: { b: 'src/b.ts' } }));
  // F12: a default export, an `export *`, a namespace import and the declaration behind a new export are compared.
  const defaults = 'export default function f(): number {\n  return 1;\n}\n\nexport function g(): number {\n  return 2;\n}\n';
  const swapped = defaults.replace('export default function f', 'export function f').replace('export function g', 'export default function g');
  failsOn(await check(files(defaults, ''), files(swapped, ''), { ...SAMPLE, changed: ['f', 'g'] }), 'src/a.ts', 'default', 'fam:g');
  failsOn(await check(files("export * from './b.ts';\n", 'export const x = 1;\n'), files("export type * from './b.ts';\n", 'export const x = 1;\n'), SAMPLE), 'src/a.ts', 'x', 'type only');
  failsOn(await check(files("export * from './b.ts';\n", 'export const x = 1;\n'), files("export * from './b.ts';\n", 'const x = 1;\n'), SAMPLE), 'src/a.ts', 'x');
  failsOn(await check(files('export const x = 1;\n', "import * as A from './a.ts';\n\nexport const y = A;\n"), files('const x = 1;\n', "import * as A from './a.ts';\n\nexport const y = A;\n"), SAMPLE), 'src/a.ts', 'x', 'src/b.ts');
  const target = files('function f(): number {\n  return 1;\n}\n\nexport function g(): number {\n  return 2;\n}\n', 'export const k = 1;\n');
  const wrong = files('export function g(): number {\n  return 2;\n}\n', "import { g } from './a.ts';\n\nexport const k = 1;\n\nfunction f(): number {\n  return 1;\n}\n\nexport { g as f };\n");
  failsOn(await check(target, wrong, { ...SAMPLE, moveTop: { f: 'src/b.ts' } }), 'src/b.ts', 'f');
  // Each name of a destructuring declaration is a unit; an overloaded private method moves as overloaded functions.
  passes(await check(BASE, { ...BASE, [B]: 'export const { x, y } = { x: 1, y: 2 };\n' }, { ...SAMPLE, new: ['x', 'y'] }));
  const overloaded = one('', '  private m(a: string): string;\n  private m(a: number): number;\n  private m(a: unknown): unknown {\n    return a;\n  }\n');
  const overloadedHead = { ...one('', ''), 'src/b.ts': 'export function m(a: string): string;\nexport function m(a: number): number;\nexport function m(a: unknown): unknown {\n  return a;\n}\n' };
  passes(await check(overloaded, overloadedHead, { ...SAMPLE, move: { m: 'src/b.ts' } }));
  // F12 (d): `export default <name>` resolves to the name; a private declaration does not hide an `export *`; a cycle of `export *` is searched past.
  const named = 'export function f(): number {\n  return 1;\n}\n\nexport function g(): number {\n  return 2;\n}\n\nexport default f;\n';
  failsOn(await check(files(named, ''), files(named.replace('export default f;', 'export default g;'), ''), { ...SAMPLE, changed: ['default'] }), 'src/a.ts', 'default', 'fam:g');
  const stars = (to: string): Files => ({ 'src/a.ts': `const x = 1;\nexport * from './${to}.ts';\n`, 'src/b.ts': "export { y as x } from './ext.ts';\n", 'src/c.ts': "export { z as x } from './ext.ts';\n" });
  failsOn(await check(stars('b'), stars('c'), SAMPLE), 'src/a.ts', 'x', 'import:src/ext.ts#z');
  const cycle = (to: string): Files => ({ 'src/a.ts': `export * from './${to}.ts';\n`, 'src/b.ts': "export * from './a.ts';\nexport * from './c.ts';\n", 'src/c.ts': 'export const x = 1;\n' });
  passes(await check(cycle('b'), cycle('c'), SAMPLE));
  // F12 (d): `export default (g)` resolves to g; an exported `import X = require()` is compared; a value path through any `export *` wins.
  failsOn(await check(files(named, ''), files(named.replace('export default f;', 'export default (g);'), ''), { ...SAMPLE, changed: ['default'] }), 'src/a.ts', 'default', 'fam:g');
  failsOn(await check(files("export import X = require('./m.cjs');\n", ''), files("export import X = require('./n.cjs');\n", ''), SAMPLE), 'src/a.ts', 'X', 'import:src/n.cjs');
  const order = (a: string): Files => ({ 'src/a.ts': a, 'src/b.ts': "export { x } from './c.ts';\n", 'src/c.ts': 'export const x = 1;\n' });
  passes(await check(order("export type * from './b.ts';\nexport * from './c.ts';\n"), order("export * from './c.ts';\nexport type * from './b.ts';\n"), SAMPLE));
});

test('acceptance 4: the command', () => {
  const dir = tmpDir('move-check-');
  const repo = path.join(dir, 'repo');
  const temp = path.join(dir, 'temp');
  mkdirSync(path.join(repo, 'src'), { recursive: true });
  mkdirSync(temp);
  const write = (files: Files): void => { for (const [f, text] of Object.entries(files)) writeFileSync(path.join(repo, f), text); };
  git(repo, ['init', '-q']);
  write(BASE);
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'base']);
  write(BOTH);
  const run = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: repo, encoding: 'utf8', windowsHide: true, env: { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp } });
  const common = ['--base-ref', 'HEAD', '--prefix', 'src/sample-', '--class', 'Sample', '--host', 'host', '--new', 'Sample.host,SampleDeps'];

  const ok = run(...common, '--move', `${B}:total,label`);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /^moved: Sample\.label, Sample\.total$/m);

  const undeclared = run(...common, '--move', `${B}:total`);
  assert.equal(undeclared.status, 1, undeclared.stdout + undeclared.stderr);
  assert.match(undeclared.stdout, /^FAIL Sample\.label \(src\/sample-b\.ts\)/m);

  const proto = run(...common, '--move', `${B}:total,label,__proto__`);
  assert.equal(proto.status, 1, proto.stdout + proto.stderr);
  assert.match(proto.stdout, /^FAIL Sample\.__proto__: options\.move names it with src\/sample-b\.ts/m);

  const unknown = run(...common, '--move', `${B}:total,label`, '--bogus', 'x');
  assert.equal(unknown.status, 2, unknown.stdout + unknown.stderr);
  assert.match(unknown.stderr, /--bogus/);
  const noValue = run(...common, '--move');
  assert.equal(noValue.status, 2, noValue.stdout + noValue.stderr);
  assert.match(noValue.stderr, /--move/);
  const optionAsValue = run(...common, '--move', `${B}:total,label`, '--changed', '--host');
  assert.equal(optionAsValue.status, 2, optionAsValue.stdout + optionAsValue.stderr);
  assert.match(optionAsValue.stderr, /--changed/);
  const badRef = run('--base-ref', 'no-such-ref', ...common.slice(2), '--move', `${B}:total,label`);
  assert.equal(badRef.status, 2, badRef.stdout + badRef.stderr);
  assert.match(badRef.stderr, /git merge-base/);
});

// Card T1-RUNNER-SPLIT-CHECK-HOST: a public method moves with its delegate, the constructor gains the host assignment,
// and a call alias reads a forwarding callback as the member it names.
/** The fixture with `run(a, b = 2)` in place of `run()`. */
const PUBLIC = swap(BASE, A, 'async run(): Promise<string> {\n    const items = [1, 2, LIMIT];', 'async run(a: number, b = 2): Promise<string> {\n    const items = [a, b, LIMIT];');
const HOSTED = '    this.rate = rate;\n    this.host = { rate: this.rate, total: (items: number[]) => this.total(items) };\n';
const DELEGATE = '  run(a: number, b = 2): Promise<string> {\n    return run(this.host, a, b);\n  }\n';
/** `run` moves to sample-b; the class keeps its delegate and assigns the host in the constructor. */
const MOVED: Files = {
  [A]: `import { run, type SampleDeps } from './sample-b.ts';\nexport { format } from './sample-c.ts';\n\n${CLASS_HEAD}  private readonly host: SampleDeps;\n${CTOR.replace('    this.rate = rate;\n', HOSTED)}${TOTAL}${LABEL}\n${DELEGATE}}\n`,
  [B]: "import { LIMIT } from './sample-a.ts';\n\nexport interface SampleDeps {\n  rate: number;\n  total(items: number[]): string;\n}\n\nexport async function run(deps: SampleDeps, a: number, b = 2): Promise<string> {\n  const items = [a, b, LIMIT];\n  return deps.total(items);\n}\n",
  [C]: SAMPLE_C,
};
const MOVED_OPTIONS = { ...SAMPLE, host: 'host', move: { run: B }, new: ['Sample.host', 'SampleDeps'] };
const HOST = { ...SAMPLE, host: 'host' };
const OVERLOADS = '  m(a: string): string;\n  m(a: number): number;\n  m(x: unknown): unknown {\n';
/** An overloaded public method `m` moved to src/b.ts with its delegate, and the class members `extra`. */
const OVERLOADED = (extra: string): Files => ({
  ...one("import { m } from './b.ts';\n", `${OVERLOADS}    return m(this.host, x);\n  }\n${extra}`),
  'src/b.ts': 'export function m(deps: object, a: string): string;\nexport function m(deps: object, a: number): number;\nexport function m(deps: object, x: unknown): unknown {\n  return x;\n}\n',
});

test('CHECK-HOST acceptance 1: a public method moves with its delegate', async () => {
  const moved = passes(await check(PUBLIC, MOVED, MOVED_OPTIONS));
  assert.deepEqual([moved.moved, moved.delegates, moved.new], [['Sample.run'], ['Sample.run'], ['Sample.host', 'SampleDeps']]);
  passes(await check(MOVED, MOVED, HOST));
  assert.deepEqual(passes(await check(BASE, BOTH, BOTH_OPTIONS)).delegates, []);
  // A new function that options.new names is no move of the class member of its name.
  passes(await check(PUBLIC, { ...PUBLIC, [C]: `${SAMPLE_C}\nexport function run(): number {\n  return 1;\n}\n` }, { ...HOST, new: ['run'] }));
  // A rest parameter passes on spread; an overloaded method keeps its overloads and passes the names of its implementation.
  const rest = { ...one("import { go } from './b.ts';\n", '  go(...xs: number[]): number {\n    return go(this.host, ...xs);\n  }\n'), 'src/b.ts': 'export function go(deps: object, ...xs: number[]): number {\n  return xs.length;\n}\n' };
  assert.deepEqual(passes(await check(one('', '  go(...xs: number[]): number {\n    return xs.length;\n  }\n'), rest, { ...HOST, move: { go: 'src/b.ts' } })).delegates, ['Sample.go']);
  passes(await check(one('', `${OVERLOADS}    return x;\n  }\n`), OVERLOADED(''), { ...HOST, move: { m: 'src/b.ts' } }));

  // The command takes --call-alias and prints each delegate it accepted.
  const repo = path.join(tmpDir('move-check-host-'), 'repo');
  mkdirSync(path.join(repo, 'src'), { recursive: true });
  const write = (files: Files): void => { for (const [f, text] of Object.entries(files)) writeFileSync(path.join(repo, f), text); };
  git(repo, ['init', '-q']);
  write(PUBLIC);
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'base']);
  write(MOVED);
  const run = (...alias: string[]) => spawnSync(process.execPath, [SCRIPT, '--base-ref', 'HEAD', '--prefix', 'src/sample-', '--class', 'Sample', '--host', 'host', '--move', `${B}:run`, '--new', 'Sample.host,SampleDeps', '--call-alias', ...alias], { cwd: repo, encoding: 'utf8', windowsHide: true });
  const ok = run('callRate=rate,callRunner=runner');
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /^delegates: Sample\.run$/m);
  for (const value of ['callRate', ',', 'a=b=c', '=b', 'a=']) {
    const bad = run(value);
    assert.equal(bad.status, 2, bad.stdout + bad.stderr);
    assert.match(bad.stderr, /--call-alias/);
  }
});

/** MOVED with a private method `again` that calls `this.run(a)`. */
const CALLER = swap(MOVED, A, `\n${DELEGATE}`, `\n  private again(a: number): Promise<string> {\n    return this.run(a);\n  }\n\n${DELEGATE}`);
/** CALLER with `again` moved to sample-b, where it returns `call`. */
const callerMoved = (call: string): Files => ({ ...swap(CALLER, A, '\n  private again(a: number): Promise<string> {\n    return this.run(a);\n  }\n', ''), [B]: `${MOVED[B]}\nexport function again(deps: SampleDeps, a: number): Promise<string> {\n  return ${call};\n}\n` });
const AGAIN_OPTIONS = { ...HOST, move: { again: B } };

test('CHECK-HOST acceptance 2: each delegate failure', async () => {
  // D1: the delegate is async.
  failsOn(await check(PUBLIC, swap(MOVED, A, '  run(a: number', '  async run(a: number'), MOVED_OPTIONS), 'Sample.run', 'async');
  failsOn(await check(PUBLIC, swap(MOVED, A, '  run(a: number', '  protected run(a: number'), MOVED_OPTIONS), 'Sample.run', 'modifiers');
  // D2: the delegate passes its parameters in another order.
  const d2 = await check(PUBLIC, swap(MOVED, A, 'run(this.host, a, b)', 'run(this.host, b, a)'), MOVED_OPTIONS);
  failsOn(d2, 'Sample.run', 'return run(this.host, a, b);');
  assert.deepEqual(d2.delegates, []);
  // D3: the delegate holds a second statement.
  failsOn(await check(PUBLIC, swap(MOVED, A, '    return run(this.host', '    void a;\n    return run(this.host'), MOVED_OPTIONS), 'Sample.run', 'return run(this.host, a, b);');
  // D4: the delegate has another return type, or leaves out a parameter default.
  failsOn(await check(PUBLIC, swap(MOVED, A, 'b = 2): Promise<string> {\n    return run', 'b = 2): Promise<unknown> {\n    return run'), MOVED_OPTIONS), 'Sample.run', 'return type');
  failsOn(await check(PUBLIC, swap(MOVED, A, '  run(a: number, b = 2)', '  run(a: number, b: number)'), MOVED_OPTIONS), 'Sample.run', 'parameters');
  // The signature compares before the canonical form: a default `sum([a])` may not become `sum(this.host, [a])`.
  const sumBase = swap(PUBLIC, A, 'async run(a: number, b = 2)', 'async run(a: number, b = sum([a]))');
  const sumHead = (call: string): Files => swap(swap(swap(MOVED, A, '  run(a: number, b = 2)', `  run(a: number, b = ${call})`), B, 'a: number, b = 2)', 'a: number, b = sum([a]))'), B, 'import { LIMIT }', 'import { LIMIT, sum }');
  passes(await check(sumBase, sumHead('sum([a])'), MOVED_OPTIONS));
  failsOn(await check(sumBase, sumHead('sum(this.host, [a])'), MOVED_OPTIONS), 'Sample.run', 'parameters');
  // D5: the public method is gone from the class.
  failsOn(await check(PUBLIC, swap(MOVED, A, `\n${DELEGATE}`, ''), MOVED_OPTIONS), 'Sample.run', 'delegate');
  // D6: a moved private method keeps a member of its name beside its function.
  failsOn(await check(BASE, swap(BOTH, A, CTOR, `${CTOR}${TOTAL}`), BOTH_OPTIONS), 'Sample.total', 'private');
  // D7: a moved function calls `run(deps, a)`, or a class member calls `runOf(this.host, a)`, where the base called `this.run(a)`.
  passes(await check(CALLER, callerMoved('deps.run(a)'), AGAIN_OPTIONS));
  failsOn(await check(CALLER, callerMoved('run(deps, a)'), AGAIN_OPTIONS), 'again:', 'run');
  const aliased = swap(swap(CALLER, A, 'import { run,', 'import { run, run as runOf,'), A, 'return this.run(a);', 'return runOf(this.host, a);');
  failsOn(await check(CALLER, aliased, HOST), 'Sample.again:', 'run');
  const caller = (call: string): string => `  private n(a: string): unknown;\n  private n(a: unknown): unknown {\n    return ${call};\n  }\n`;
  failsOn(await check(OVERLOADED(caller('this.m(a)')), OVERLOADED(caller('m(this.host, a)')), HOST), 'Sample.n:', 'm');
  // Any other use of the function, in a unit that options.changed lets differ: in parentheses, an optional call, a value, a namespace import.
  const ns = swap(CALLER, A, 'import { run,', "import * as NS from './sample-b.ts';\nimport NSR = require('./sample-b.ts');\nimport { run,");
  const uses = ['(run)(this.host, a)', 'run?.(this.host, a)', '[run][0]!(this.host, a)', 'NS.run(this.host, a)', "NS['run'](this.host, a)", 'NS?.run(this.host, a)', "NS?.['run'](this.host, a)", 'NS[nn](this.host, a)',
    '((m) => m.run(this.host, a))(NS)', 'typeof run(this.host, a)', 'typeof run?.(this.host, a)', 'typeof NS.run(this.host, a)', "typeof NS['run'](this.host, a)", "import('./sample-b.ts').then((m) => m.run(this.host, a))", "require('./sample-b.ts').run(this.host, a)",
    'typeof run /* note */ (this.host, a)', 'typeof run!(this.host, a)', "import(/* note */ './sample-b.ts').then((m) => m.run(this.host, a))",
    "require(/* note */ './sample-b.ts').run(this.host, a)", "require(('./sample-b.ts')).run(this.host, a)", 'import(nn).then((m) => m.run(this.host, a))', 'NSR.run(this.host, a)'];
  for (const use of uses) {
    failsOn(await check(CALLER, swap(ns, A, 'return this.run(a);', `return ${use};`), { ...HOST, changed: ['Sample.again'] }), 'Sample.again:', 'uses run');
  }
  // A namespace import or a `require` of a module outside the family names none of its functions.
  const ext = swap(swap(CALLER, A, 'import { run,', "import * as EXT from './ext.ts';\nimport { run,"), A, 'return this.run(a);', "return EXT.run(a) ?? require('node:path').run(a);");
  passes(await check(ext, ext, HOST));
  // `require` and `import` that load no module use nothing.
  const bare = { 'src/a.ts': 'export const r = [import.meta, require];\n\nexport class Sample {}\n' };
  passes(await check(bare, bare, HOST));
  // Another member of a family namespace uses that member only.
  const other = swap(ns, A, 'return this.run(a);', "return NS.other ?? NS?.other ?? NS['other'] ?? NS?.['other'] ?? (NS)!.other ?? this.run(a);");
  passes(await check(other, other, HOST));
  // A namespace member or a loaded module resolves through renamed exports and an `export *` barrel.
  const barrel = (files: Files): Files => ({ ...files, [B]: `${files[B]}export { run as other };\n`, 'src/sample-d.ts': "export * from './sample-b.ts';\nexport * from './sample-e.ts';\n",
    'src/sample-e.ts': "export * from './sample-d.ts';\nexport * from 'node:path';\n", 'src/sample-f.ts': "export * as inner from './sample-b.ts';\n" });
  for (const use of ['NS.other(this.host, a)', "import('./sample-d.ts').then((m) => m.run(this.host, a))", "require('./sample-d.ts').run(this.host, a)", "require('./sample-f.ts').inner.run(this.host, a)", "import('./sample-e.ts').then((m) => m.run(this.host, a))", "import('./sample-f.ts').then((m) => m.inner.run(this.host, a))"]) {
    failsOn(await check(barrel(CALLER), barrel(swap(ns, A, 'return this.run(a);', `return ${use};`)), { ...HOST, changed: ['Sample.again'] }), 'Sample.again:', 'uses run');
  }
  passes(await check(barrel(CALLER), barrel(swap(ns, A, 'return this.run(a);', "return (require('./sample-f.ts').inner.SampleDeps, this.run(a));")), { ...HOST, changed: ['Sample.again'] }));
  // A type position uses nothing at run time.
  const queries = "typeof /* the function */ run | typeof NS.run | typeof run['length'] | typeof NS['run'] | typeof import('./sample-b.ts') | typeof import('./sample-b.ts').run";
  passes(await check(ns, { ...ns, [A]: `${ns[A]}\ntype RunType = ${queries};\n` }, { ...HOST, new: ['RunType'] }));
  passes(await check(CALLER, { ...CALLER, [A]: `${CALLER[A]}\ntype DepsType = import('./sample-b.ts').SampleDeps;\n` }, { ...HOST, new: ['DepsType'] }));
  // A module whose exports do not reach `run`, a member that resolves elsewhere, and a local `require` use no `run`.
  const probe = (body: string, sig = ''): Files => ({ ...CALLER, [A]: `${CALLER[A]}\nasync function probe(${sig}): Promise<unknown> {\n  ${body}\n}\n` });
  passes(await check(CALLER, probe("return [await import('./sample-c.ts'), import('./sample-c.ts'), require(('./sample-c.ts')), (await import('./sample-b.ts')).SampleDeps, (await (import('./sample-b.ts'))).SampleDeps];"), { ...HOST, new: ['probe'] }));
  passes(await check(CALLER, probe('return run;', 'run: number'), { ...HOST, new: ['probe'] }));
  passes(await check(CALLER, probe("return require('./sample-b.ts');", 'require: (s: string) => number'), { ...HOST, new: ['probe'] }));
  // A delegate keeps every overload signature.
  for (const [from, to, part] of [['  m(a: number): number;', '  m(a: number): string;', 'parameters'], ['  m(a: number): number;', '  protected m(a: number): number;', 'modifiers']]) {
    failsOn(await check(one('', `${OVERLOADS}    return x;\n  }\n`), swap(OVERLOADED(''), 'src/a.ts', from!, to!), { ...HOST, move: { m: 'src/b.ts' } }), 'Sample.m', part!);
  }
});

test('CHECK-HOST acceptance 3: member calls and call aliases', async () => {
  // `deps.run(a)` in a moved function equals the base `this.run(a)`.
  passes(await check(CALLER, callerMoved('deps.run(a)'), AGAIN_OPTIONS));
  const base = (body: string): Files => one('', `  rate = (x: number): number => x;\n\n  private go(x: number): number {\n    ${body}\n  }\n`);
  const head = (body: string): Files => ({ ...one('', '  rate = (x: number): number => x;\n'), 'src/b.ts': `export function go(deps: { callRate: (x: number) => number }, x: number): number {\n  ${body}\n}\n` });
  const alias = { ...SAMPLE, move: { go: 'src/b.ts' }, callAlias: { callRate: 'rate' } };
  passes(await check(base('return this.rate(x);'), head('return deps.callRate(x);'), alias));
  for (const call of ['rate /* note */ (x)', 'rate<number>(x)', 'rate?.(x)', 'rate?./* note */(x)']) {
    passes(await check(base(`return this.${call};`), head(`return deps.${call.replace('rate', 'callRate')};`), alias));
  }
  failsOn(await check(base('return this.rate?.x;'), head('return deps.callRate?.x;'), alias), 'Sample.go', 'callRate');
  // Only the call reads as the member; a key the alias map inherits is no alias.
  failsOn(await check(base('const f = this.rate;\n    return f(x);'), head('const f = deps.callRate;\n  return f(x);'), alias), 'Sample.go', 'callRate');
  failsOn(await check(base('return this.rate(x);'), head('return deps.callRate(x);'), { ...SAMPLE, move: { go: 'src/b.ts' } }), 'Sample.go', 'callRate');
  passes(await check(base('return this.toString().length;'), head('return deps.toString().length;'), alias));
});

test('CHECK-HOST acceptance 4: the constructor', async () => {
  const ctor = (to: string): Files => swap(MOVED, A, HOSTED, to);
  const host = '    this.host = { rate: this.rate, total: (items: number[]) => this.total(items) };\n';
  // K1: a base statement changed.
  failsOn(await check(PUBLIC, ctor(HOSTED.replace('= rate;', '= rate * 1;')), MOVED_OPTIONS), 'Sample.constructor', 'statement 1');
  failsOn(await check(PUBLIC, swap(MOVED, A, 'constructor(rate: number)', 'constructor(rate: number, extra = 0)'), MOVED_OPTIONS), 'Sample.constructor', 'parameters');
  failsOn(await check(PUBLIC, ctor(`${HOSTED}    // end\n`), MOVED_OPTIONS), 'Sample.constructor', 'braces');
  failsOn(await check(PUBLIC, swap(MOVED, A, '  constructor(rate', '  /** New. */\n  constructor(rate'), MOVED_OPTIONS), 'Sample.constructor', 'leading comment');
  // Statements and entries compare before the canonical form: a call `this.init()` stays, though `init` moved.
  const initBase = one('', '  constructor() {\n    this.init();\n    this.host = { a: () => this.init() };\n  }\n\n  private init(): void {}\n');
  const initHead = (st: string, entry: string): Files => ({ ...one("import { init } from './b.ts';\n", `  constructor() {\n    ${st};\n    this.host = { a: () => ${entry} };\n  }\n`), 'src/b.ts': 'export function init(deps: object): void {}\n' });
  failsOn(await check(initBase, initHead('init(this.host)', 'this.init()'), { ...HOST, move: { init: 'src/b.ts' } }), 'Sample.constructor', 'statement 1');
  failsOn(await check(initBase, initHead('this.init()', 'init(this.host)'), { ...HOST, move: { init: 'src/b.ts' } }), 'Sample.constructor', 'host entry a');
  // A base host assignment that is not the last statement is a base statement.
  const early = one('', '  constructor() {\n    this.host = { a: 1 };\n    this.x = 2;\n  }\n');
  passes(await check(early, early, HOST));
  failsOn(await check(early, one('', '  constructor() {\n    this.x = 2;\n  }\n'), HOST), 'Sample.constructor', 'statement 1');
  // An overloaded constructor keeps the rule and compares each signature.
  const overloaded = (files: Files, sig = 'a: number'): Files => swap(files, 'src/a.ts', '  constructor() {', `  constructor(${sig});\n  constructor(a?: number) {`);
  passes(await check(overloaded(initBase), overloaded(initBase), HOST));
  failsOn(await check(overloaded(initBase), overloaded(initHead('init(this.host)', 'this.init()')), { ...HOST, move: { init: 'src/b.ts' } }), 'Sample.constructor', 'statement 1');
  failsOn(await check(overloaded(initBase), overloaded(initHead('this.init()', 'init(this.host)')), { ...HOST, move: { init: 'src/b.ts' } }), 'Sample.constructor', 'host entry a');
  failsOn(await check(overloaded(initBase), overloaded(initBase, 'a: string'), HOST), 'Sample.constructor', 'parameters');
  // K2: the host assignment is not the last statement.
  failsOn(await check(PUBLIC, ctor(`${host}    this.rate = rate;\n`), MOVED_OPTIONS), 'Sample.constructor', 'last');
  // K3: a second new statement.
  failsOn(await check(PUBLIC, ctor(`    this.rate = rate;\n    void rate;\n${host}`), MOVED_OPTIONS), 'Sample.constructor', 'statement');
  failsOn(await check(PUBLIC, ctor(`${HOSTED}${host}`), MOVED_OPTIONS), 'Sample.constructor', '2 times');
  // A statement that is not the host assignment: another operator, object, field or value.
  for (const st of ['this.host ??= {}', 'that.host = {}', 'this.other = {}', 'this.host = Object.assign({})']) {
    failsOn(await check(PUBLIC, ctor(`    this.rate = rate;\n    ${st};\n`), MOVED_OPTIONS), 'Sample.constructor', 'statement');
  }
  // K4: against a base with a host, an entry removed, changed or moved before another base entry.
  failsOn(await check(MOVED, ctor(HOSTED.replace('rate: this.rate, ', '')), HOST), 'Sample.constructor', 'rate');
  failsOn(await check(ctor('    this.rate = rate;\n    this.host = {};\n'), ctor('    this.rate = rate;\n'), HOST), 'Sample.constructor', 'gone');
  failsOn(await check(MOVED, ctor(HOSTED.replace('this.total(items) }', 'this.total([...items]) }')), HOST), 'Sample.constructor', 'total');
  failsOn(await check(MOVED, ctor(HOSTED.replace('rate: this.rate, total: (items: number[]) => this.total(items)', 'total: (items: number[]) => this.total(items), rate: this.rate')), HOST), 'Sample.constructor', 'total', 'order');
  // K5: entries added, one of them before the first base entry.
  passes(await check(MOVED, ctor(HOSTED.replace('{ rate', '{ label: (n: number) => this.label(n), rate').replace('(items) }', '(items), limit: LIMIT }')), HOST));
  // K6: no host given and a constructor difference.
  failsOn(await check(BASE, swap(BASE, A, '    this.rate = rate;\n', '    this.rate = rate;\n    this.host = {};\n'), SAMPLE), 'Sample.constructor', 'body');
  const noHost = await check(PUBLIC, MOVED, { ...SAMPLE, move: { run: B }, new: ['Sample.host', 'SampleDeps'] });
  failsOn(noHost, 'Sample.constructor', 'body');
  failsOn(noHost, 'Sample.run', 'host');
});

// Card T0-MOVE-CHECK-RESOLVE (issue 975): rare forms of names, exports and run-time uses. F<n> names a finding of the issue
// text, H<n> one of its comment, from card T1-RUNNER-SPLIT-CHECK-HOST.
/** MOVED with the declarations `text` added to src/sample-a.ts, and the family files `extra`. */
const probe = (text: string, extra: Files = {}): Files => ({ ...MOVED, ...extra, [A]: `${MOVED[A]}\n${text}\n` });

test('RESOLVE F4: a default export through a non-null or type assertion resolves to the name it wraps', async () => {
  const defaults = (value: string): Files => ({ 'src/a.ts': `export function f(): number {\n  return 1;\n}\n\nexport function g(): number {\n  return 2;\n}\n\nexport default ${value};\n\nexport class Sample {}\n` });
  for (const x of ['x!', '(x)!', 'x as never', 'x satisfies object', '<never>x']) failsOn(await check(defaults(x.replace('x', 'f')), defaults(x.replace('x', 'g')), { ...SAMPLE, changed: ['default'] }), 'src/a.ts', 'default', 'fam:g');
});

test('RESOLVE F5a: `export *` and `export type *` of one module export its values, in either order', async () => {
  const star = (a: string): Files => ({ 'src/a.ts': `${a}export class Sample {}\n`, 'src/b.ts': 'export const x = 1;\n' });
  failsOn(await check(star("export * from './b.ts';\nexport type * from './b.ts';\n"), star("export type * from './b.ts';\n"), SAMPLE), 'src/a.ts', 'x', 'type only');
  passes(await check(star("export * from './b.ts';\nexport type * from './b.ts';\n"), star("export type * from './b.ts';\nexport * from './b.ts';\n"), SAMPLE));
});

test('RESOLVE F18: `import X = A . B` resolves A without the spaces and comments of the name', async () => {
  const equals = (mod: string): Files => ({ 'src/a.ts': `import * as A from './${mod}.ts';\nimport X = A /* c */ . B;\n\nexport function f(): number {\n  return X.value;\n}\n\nexport class Sample {}\n` });
  failsOn(await check(equals('m'), equals('n'), SAMPLE), 'f:', 'import:src/n.ts#*.B');
});

test('RESOLVE F21: a member reads a type parameter of its class as that parameter, not as an import of its name', async () => {
  const generic = (head: string, mod = 'm'): Files => ({ 'src/a.ts': `import type { T } from './${mod}.ts';\n\nexport function g(): T | undefined {\n  return undefined;\n}\n\nexport class ${head} {\n  f(x: T): T {\n    return x;\n  }\n}\n` });
  failsOn(await check(generic('Sample<T>'), generic('Sample<U>'), { ...SAMPLE, changed: ['Sample'] }), 'Sample.f:', 'import:src/m.ts#T');
  passes(await check(generic('Sample<T>'), generic('Sample<T>', 'n'), { ...SAMPLE, changed: ['g'] }));
});

test('RESOLVE H4a: a use of a function that has a delegate fails in a class extends expression', async () => {
  failsOn(await check(MOVED, swap(MOVED, A, 'export class Sample {', 'export class Sample extends run({} as never, 1) {'), { ...HOST, changed: ['Sample'] }), 'Sample:', 'uses run');
  // An `implements` clause is a type position.
  passes(await check(MOVED, swap(MOVED, A, 'export class Sample {', 'export class Sample implements run {'), { ...HOST, changed: ['Sample'] }));
});

test('RESOLVE H4b: a type alias or a type parameter binds no value, and a parameter binds no type', async () => {
  for (const text of ['function probe(): unknown {\n  type run = number;\n  return run({} as never, 1);\n}', 'function probe<run>(): unknown {\n  return run({} as never, 1);\n}']) failsOn(await check(MOVED, probe(text), { ...HOST, new: ['probe'] }), 'probe:', 'uses run');
  const names = (mod: string): Files => ({ 'src/a.ts': `import { X } from './${mod}.ts';\n\nexport function f<X>(): unknown {\n  return X;\n}\n\nexport function g(X: number): X {\n  return X as never;\n}\n\nexport class Sample {}\n` });
  const redirected = await check(names('m'), names('n'), SAMPLE);
  for (const unit of ['f:', 'g:']) failsOn(redirected, unit, 'import:src/n.ts#X');
  // The parameter of a type predicate is the value its function binds.
  const predicate = (mod: string): Files => ({ 'src/a.ts': `import { x } from './${mod}.ts';\n\nexport function f(x: unknown): x is string {\n  return typeof x === 'string';\n}\n\nexport class Sample {}\n` });
  passes(await check(predicate('m'), predicate('n'), SAMPLE));
  // Each value binder binds no type, and a mapped key or an `infer` binds no value.
  const scoped = (mod: string, unit: string): Files => ({ 'src/a.ts': `import { X } from './${mod}.ts';\n\n${unit}\n\nexport class Sample {}\n` });
  const body = (b: string): string => `export function f(): unknown { ${b} let y: X | undefined; return y; }`;
  for (const unit of ['export const f = function X(): X | undefined { return undefined; };', body('{ var X = 1; }'), 'export enum f { X = 1, Y = (0 as unknown as X) }', body('const X = 1;'), body('function X(): void {}'),
    'export function f(): unknown { for (const X of [1]) { let y: X | undefined; return y; } }', 'export function f(): unknown { try { return 1; } catch (X) { let y: X | undefined; return y; } }', "export type f = { [X in 'a']: typeof X };", 'export type f<T> = T extends infer X ? typeof X : never;'])
    failsOn(await check(scoped('m', unit), scoped('n', unit), SAMPLE), 'f:', 'import:src/n.ts#X');
});

test('RESOLVE H4c: require read as a value, in parentheses or through an alias, uses every family function', async () => {
  for (const use of ["(require)('./sample-b.ts').run(this.host, a)", "((load: (s: string) => { run: typeof run }) => load('./sample-b.ts').run(this.host, a))(require)"]) failsOn(await check(CALLER, swap(CALLER, A, 'return this.run(a);', `return ${use};`), { ...HOST, changed: ['Sample.again'] }), 'Sample.again:', 'uses run');
});

test('RESOLVE F5b: a value `export *` of a module outside the family keeps a name of that module a value', async () => {
  const outside = (a: string): Files => ({ 'src/a.ts': `${a}export * from 'ext';\n\nexport class Sample {}\n`, 'src/b.ts': "export { X } from 'ext';\n" });
  passes(await check(outside("export type * from './b.ts';\n"), outside("export * from './b.ts';\n"), SAMPLE));
  // A value path to another target keeps a type-only name type only.
  failsOn(await check({ ...outside("export type * from './b.ts';\n"), 'src/b.ts': 'export const X = 1;\n' }, { 'src/a.ts': "export * from './b.ts';\n\nexport class Sample {}\n", 'src/b.ts': 'export const X = 1;\n' }, SAMPLE), 'src/a.ts', 'X', 'type only');
});

test('RESOLVE H6: a module that exports a delegated function as a type only does not use it', async () => {
  for (const x of ["export type { run } from './sample-b.ts';\n", "export type * from './sample-b.ts';\n"]) passes(await check({ ...MOVED, 'src/sample-x.ts': x }, probe("function probe(): unknown {\n  return import('./sample-x.ts');\n}", { 'src/sample-x.ts': x }), { ...HOST, new: ['probe'] }));
});

test('RESOLVE H11: an `export *` of a module whose default export is a delegated function does not use it', async () => {
  const defaulted = (x: string): Files => ({ ...swap(swap(MOVED, A, 'import { run, type SampleDeps }', 'import run, { type SampleDeps }'), B, 'export async function run', 'export default async function run'), 'src/sample-x.ts': x });
  const loads = (files: Files): Files => ({ ...files, [A]: `${files[A]}\nfunction probe(): unknown {\n  return import('./sample-x.ts');\n}\n` });
  passes(await check(defaulted("export * from './sample-b.ts';\n"), loads(defaulted("export * from './sample-b.ts';\n")), { ...HOST, new: ['probe'] }));
  // A namespace re-export of the same module still carries its default export.
  const both = defaulted("export * from './sample-b.ts';\nexport * as inner from './sample-b.ts';\n");
  failsOn(await check(both, loads(both), { ...HOST, new: ['probe'] }), 'probe:', 'uses run');
});

test('RESOLVE H12: a call of a top-level function named require is no loader', async () => {
  passes(await check(MOVED, probe("function require(s: string): number {\n  return s.length;\n}\n\nfunction probe(): unknown {\n  return [require('./sample-b.ts'), (require)('./sample-b.ts')];\n}"), { ...HOST, new: ['require', 'probe'] }));
  for (const t of ['type require = string;', 'interface require {}', 'declare function require(s: string): unknown;', "import type { require } from './sample-c.ts';"]) for (const use of ["require('./sample-b.ts')", "(require)('./sample-b.ts')"]) failsOn(await check(MOVED, probe(`${t}\n\nfunction probe(): unknown {\n  return ${use};\n}`), { ...HOST, new: ['require', 'probe'] }), 'probe:', 'uses run');
});

test('T0-MOVE-CHECK-CREATE-REQUIRE acceptance 1: a top-level loader made by createRequire of node:module uses the family members read through it [R1] [R2] [R3]', async () => {
  const made = (head: string, use: string): Promise<Result> => check(MOVED, probe(`${head}\n\nfunction probe(): unknown {\n  return ${use};\n}`), { ...HOST, new: ['require', 'load', 'probe', ...(head.includes('type Make') ? ['Make'] : [])] });
  const NAMED = "import { createRequire } from 'node:module';\n";
  const REQUIRE = `${NAMED}const load = 1, require = createRequire(import.meta.url);`;
  const loaders: Array<[string, string]> = [
    [REQUIRE, 'require'],
    ["import { createRequire as make } from 'module';\nconst load = make(import.meta.url), require = 1;", 'load'],
    ["import * as M from 'node:module';\nconst load = 1, require = M.createRequire(import.meta.url);", 'require'],
    ["import M from 'module';\nconst load = 1, require = M.createRequire(import.meta.url);", 'require'],
    // Parentheses, a type assertion, a constant member name and a type with the name of the import do not hide the call.
    ["import { createRequire as Make } from 'node:module';\ntype Make = typeof Make;\nconst load = Make(import.meta.url), require = 1;", 'load'],
    [`${NAMED}const load = ((createRequire)(import.meta.url)), require = 1;`, 'load'],
    [`${NAMED}const load = createRequire(import.meta.url) as Loader, require = 1;`, 'load'],
    [`${NAMED}const load = createRequire(import.meta.url)! satisfies Loader, require = 1;`, 'load'],
    ["import * as Make from 'node:module';\ntype Make = typeof Make;\nconst load = (Make)['createRequire'](import.meta.url), require = 1;", 'load'],
  ];
  for (const [head, name] of loaders) {
    for (const use of [`${name}('./sample-b.ts').run({} as never, 1)`, `(${name})('node:path')`, name]) failsOn(await made(head, use), 'probe:', 'uses run');
    passes(await made(head, `[${name}('./sample-c.ts'), ${name}('node:path').run, 1 as unknown as typeof ${name}]`));
    // A parameter with the name of the loader is no loader.
    passes(await made(head, `((${name}: (s: string) => unknown) => ${name}('./sample-b.ts'))(String)`));
  }
  // Another module's `createRequire`, another function of `node:module` and an uncalled `createRequire` make no loader.
  const others: Array<[string, string]> = [
    ["import { createRequire } from './ext.ts';", 'createRequire(import.meta.url)'],
    ["import * as M from './ext.ts';", 'M.createRequire(import.meta.url)'],
    ["import { createRequire } from '../module';", 'createRequire(import.meta.url)'],
    ["import { findPackageJSON } from 'node:module';", 'findPackageJSON(import.meta.url)'],
    ["import * as M from 'node:module';", 'M.findPackageJSON(import.meta.url)'],
    ["import { createRequire } from 'node:module';", 'createRequire'],
  ];
  for (const [head, value] of others) passes(await made(`${head}\nconst load = 1, require = ${value};`, "require('./sample-b.ts').run({} as never, 1)"));
  // A value import named `require` binds it, also beside a type of that name.
  passes(await made("import { createRequire as require } from 'node:module';\ntype require = typeof require;\nconst load = 1;", 'require(import.meta.url)'));
  // A type hides a value import neither in a family module that exports the import nor where the import is used; a type-only import hides no value.
  const through = (x: string, value: string, use: string): Promise<Result> => {
    const extra = { 'src/sample-x.ts': `${x}\nexport { make };\n` };
    return check({ ...MOVED, ...extra }, probe(`import { make } from './sample-x.ts';\nconst load = ${value};\n\nfunction probe(): unknown {\n  return ${use};\n}`, extra), { ...HOST, new: ['load', 'probe'] });
  };
  failsOn(await through("import { createRequire as make } from 'node:module';\ntype make = typeof make;", 'make(import.meta.url)', "load('./sample-b.ts').run({} as never, 1)"), 'probe:', 'uses run');
  failsOn(await through("import * as B from './sample-b.ts';\nimport make = B;\ntype make = typeof B;", '1', 'make.run({} as never, 1)'), 'probe:', 'uses run');
  passes(await through("import type { run as make } from './sample-b.ts';\nconst make = 1;", '1', 'make'));
  const B_TYPE = "import * as Make from './sample-b.ts';\ntype Make = typeof Make;\nimport Same = Make;\nconst load = 1, require = 1;";
  for (const use of ['Make.run({} as never, 1)', 'Same.run({} as never, 1)']) failsOn(await made(B_TYPE, use), 'probe:', 'uses run');
  passes(await made("import type { run as load } from './sample-b.ts';\nconst load = 1, require = 1;", 'load'));
  // In the canonical form a value reads the import and a type reads the type.
  const typed = (mod: string, member: string): Files => one(`import { k as Make } from '${mod}';\ntype Make = string;\n`, member);
  failsOn(await check(typed('ext', '  go(): unknown {\n    return Make();\n  }\n'), typed('ext2', '  go(): unknown {\n    return Make();\n  }\n'), SAMPLE), 'Sample.go', 'body');
  passes(await check(typed('ext', '  x?: Make;\n'), typed('ext2', '  x?: Make;\n'), SAMPLE));
  // Each pair of texts differs in one meaning of a name, the type or the value; the failure starts with the last item, and '' is no failure.
  const TWO = "import { k as Make, k as Other } from 'ext';\ntype Make = string;\ntype Other = number;\n";
  const pairs: Array<[string, string, string, string, string]> = [
    [`${TWO}export type { # as X };\n`, 'Make', 'Other', '', 'src/a.ts: exports X, whose type'],
    [`${TWO}export { # as X };\n`, 'Make', 'Other', '', 'src/a.ts: exports X, whose type'],
    ["import { # as Make } from 'ext';\ntype Make = string;\nexport type { Make };\n", 'k', 'j', '', 'src/a.ts: exports Make, which'],
    ["import type { # as make } from 'ext';\nconst make = 1;\nexport { make };\n", 'K', 'J', '', 'src/a.ts: exports make, whose type'],
    ["import { # as Make } from 'ext';\nexport type Make = string;\n", 'k', 'j', '', ''],
    ["import { # as Make } from 'ext';\nexport default interface Make {}\n", 'k', 'j', '', ''],
    ["import { # as T } from './x.ts';\n", 'P', 'Q', '  x?: T;\n', 'Sample.x'],
    ["import * as Make from '#';\ntype Make = string;\nimport T = Make.T;\n", 'ext', 'ext2', '  x?: T;\n', 'Sample.x'],
  ];
  for (const [text, from, to, member, fails] of pairs) {
    const [b, h] = [from, to].map((x) => one(text.replace('#', x), member, { 'src/x.ts': "import { k as P, k as Q } from 'ext';\ntype P = string;\ntype Q = number;\nexport { P, Q };\n" }));
    const r = await check(b!, h!, SAMPLE);
    if (fails) failsOn(r, fails); else passes(r);
  }
});

// Card T0-MOVE-CHECK-CANON-TREE (issue 975): the canonical form is read from the syntax tree. F<n> and H<n> as above.
/** The class `Sample` with a field `rate` and the private method `go`, which runs `body`. */
const goBase = (body: string): Files => one('', `  rate = (x: number): number => x;\n\n  private go(x: number): number {\n    ${body}\n  }\n`);
/** `go` moved to src/b.ts as a function of `deps`, which runs `body`. */
const goHead = (body: string): Files => ({ ...one('', '  rate = (x: number): number => x;\n'), 'src/b.ts': `export function go(deps: { rate: (x: number) => number; callRate: (x: number) => number }, x: number): number {\n  ${body}\n}\n` });
const GO = { ...SAMPLE, move: { go: 'src/b.ts' }, callAlias: { callRate: 'rate' } };

test('CANON-TREE F22: only the parameter deps of the moved function reads as this, not a deps of a callback', async () => {
  failsOn(await check(goBase('return ((deps: { rate: number }) => this.rate)({ rate: x });'), goHead('return ((deps: { rate: number }) => deps.rate)({ rate: x });'), GO), 'Sample.go', 'body');
  const method = (body: string): Files => one('', `  rate = 1;\n\n  go(deps: { rate: number }): number {\n    return ${body};\n  }\n`);
  failsOn(await check(method('this.rate'), method('deps.rate'), SAMPLE), 'Sample.go', 'body');
  failsOn(await check(goBase('return this?.rate(x);'), goHead('return deps?.rate(x);'), GO), 'Sample.go', 'body');
});

test('CANON-TREE H13: a call alias reads only a call, not a comparison that looks like type arguments', async () => {
  failsOn(await check(goBase('return Number(this.rate < x + 1 > (x));'), goHead('return Number(deps.callRate < x + 1 > (x));'), GO), 'Sample.go', 'callRate');
});

test('CANON-TREE F17: an optional call with type arguments of a moved function passes', async () => {
  const optional = one('', '  private f<T>(x: T): T {\n    return x;\n  }\n\n  go(): number | undefined {\n    return this.f?.<number>(1);\n  }\n');
  const optionalHead = { ...one("import { f } from './b.ts';\n\n", '  go(): number | undefined {\n    return f?.<number>(1);\n  }\n'), 'src/b.ts': 'export function f<T>(x: T): T {\n  return x;\n}\n' };
  passes(await check(optional, optionalHead, { ...SAMPLE, move: { f: 'src/b.ts' } }));
  failsOn(await check(swap(optional, 'src/a.ts', 'this.f?.<number>(1)', 'this.f'), swap(optionalHead, 'src/a.ts', 'f?.<number>(1)', 'f'), { ...SAMPLE, move: { f: 'src/b.ts' } }), 'Sample.go', 'body');
  failsOn(await check(one('', '  K = (): number => 1;\n\n  go(): number {\n    return this.K();\n  }\n'), one('const K = (): number => 1;\n\n', '  go(): number {\n    return K();\n  }\n'), { ...SAMPLE, new: ['K'] }), 'Sample.go', 'body');
});

test('CANON-TREE F23 H10: a comment beside the dot of deps.<x> or of a call alias passes', async () => {
  for (const [base, head] of [['this /* c */ .rate(x)', 'deps /* c */ .rate(x)'], ['this /* c */ .rate(x)', 'deps /* c */ .callRate(x)'], ['this./* c */ rate(x)', 'deps./* c */ callRate(x)']]) passes(await check(goBase(`return ${base};`), goHead(`return ${head};`), GO));
});

test('CANON-TREE F24: a comment in the arguments of a call that drops the host argument passes', async () => {
  const noted = (call: string): Files => one('', `  private f(x = 1): number {\n    return x;\n  }\n\n  go(): number {\n    return ${call};\n  }\n`);
  const notedHead = (call: string): Files => ({ ...one("import { f } from './b.ts';\n\n", `  private readonly host = this;\n\n  go(): number {\n    return ${call};\n  }\n`), 'src/b.ts': 'export function f(deps: object, x = 1): number {\n  return x;\n}\n' });
  const options = { ...SAMPLE, host: 'host', move: { f: 'src/b.ts' }, new: ['Sample.host'] };
  passes(await check(noted('this.f(/* c */)'), notedHead('f(/* c */ this.host)'), options));
  // The comments of the dropped argument are kept.
  failsOn(await check(noted('this.f(2)'), notedHead('f(this.host /* c */, 2)'), options), 'Sample.go', '/* c */');
  failsOn(await check(noted('this.f(2)'), notedHead('f(this.other, 2)'), options), 'Sample.go', 'other');
});
