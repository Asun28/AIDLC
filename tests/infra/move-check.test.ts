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
