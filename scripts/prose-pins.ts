// Card T0-PROSE-PIN-FINDER: lists the candidate prose pins of the test audit (docs/reliability/test-audit.md, Prose pins).
//
// Usage: node scripts/prose-pins.ts [--summary]
// The root is the top level of the git work tree of the working directory; the repository paths are `git ls-files`.
// Prints one line per candidate, fields separated by tabs: kind, file:line, test name, prose paths, other paths, code reached.
// With --summary, prints the pin and mixed counts of each directory under tests/ and the total. Exit 0: printed; 2: a usage or git error.
//
// A test is a call `it(...)` or `test(...)` in a tracked `tests/**/*.test.ts` file; its reach is what its arguments after the name
// reach. A reach walks the syntax tree, skipping type nodes, and follows each identifier to the declaration its scope sees: in an
// enclosing block, function (a `var` in a nested block counts) or loop (to the iterated expression), else at module level, with
// the assignments that bind to that declaration, and through relative imports and re-exports into the other `.ts` files under
// tests/. A path text is a string literal, a template or a `+` concatenation with each other part as `*`, or a run of two or more
// arguments of one call or elements of one array that have path text, joined with `/`; in a `join` or `resolve` call, once an
// argument has path text, each later argument adds its path text, or `*` when it has none. Normalised, a path text names a tracked
// file, a directory that holds one, or with `*` (any text within one segment) a pattern that matches a tracked file. Prose is
// `README.md`, `CHANGELOG.md` and what lies under `changelog.d/`, `docs/`, `specs/`, `intent/` and `plans/`; every other named
// path is other. A prose directory alone is neither. A path found in a helper file carries that file in parentheses. An import
// of a `.ts` or `.js` file outside tests/ is code reached. A test that reaches a prose file or pattern is a candidate: `pin` when
// it reaches no other path and no code, else `mixed`. A test name that is not a literal is printed as `(computed) <source text>`.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export interface Candidate { file: string; line: number; test: string; kind: 'pin' | 'mixed'; prose: string[]; other: string[]; code: string[] }

const PROSE = /^(README\.md|CHANGELOG\.md)$|^(changelog\.d|docs|specs|intent|plans)(\/|$)/;
interface Link { spec: string; name: string }
interface Mod { file: string; sf: ts.SourceFile; decls: Map<string, ts.Node>; imports: Map<string, Link>; exports: Map<string, Link | string>; stars: string[] }
interface Reach { home: string; prose: Set<string>; other: Set<string>; code: Set<string>; seen: Set<string> }

const bound = (name: ts.BindingName): string[] =>
  ts.isIdentifier(name) ? [name.text] : name.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : bound(e.name)));
const literal = (n: ts.Node): string | undefined => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : undefined);
const isPlus = (n: ts.Node): n is ts.BinaryExpression => ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken;

/** The assignments `name = ...` anywhere inside a container, by name; cached per container. */
const assignCache = new WeakMap<ts.Node, Map<string, ts.BinaryExpression[]>>();
function assignments(container: ts.Node, name: string): ts.BinaryExpression[] {
  let map = assignCache.get(container);
  if (!map) {
    const m = new Map<string, ts.BinaryExpression[]>();
    const visit = (n: ts.Node): void => {
      if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isIdentifier(n.left)) m.set(n.left.text, [...(m.get(n.left.text) ?? []), n]);
      ts.forEachChild(n, visit);
    };
    visit(container);
    assignCache.set(container, (map = m));
  }
  return map.get(name) ?? [];
}

/** The node that gives a declared variable its value: the iterated expression of a `for...of` or `for...in`, else the declaration. */
const valueOf = (d: ts.VariableDeclaration): ts.Node =>
  ts.isForOfStatement(d.parent.parent) || ts.isForInStatement(d.parent.parent) ? d.parent.parent.expression : d;

/** The `var` declarations of a function or a source file, outside nested functions and classes. */
function hoisted(scope: ts.Node): ts.VariableDeclaration[] {
  const out: ts.VariableDeclaration[] = [];
  const visit = (n: ts.Node): void => {
    if (n !== scope && (ts.isFunctionLike(n) || ts.isClassLike(n))) return;
    if (ts.isVariableDeclarationList(n) && !(n.flags & ts.NodeFlags.BlockScoped)) out.push(...n.declarations);
    ts.forEachChild(n, visit);
  };
  visit(scope);
  return out;
}

/**
 * The declaration that binds `name` at `start`, from the nearest scope below the module level that declares it, with the nodes
 * that give its value and the scope whose assignments to it count; undefined when no such scope declares it. A parameter, a
 * caught error and the name of a function expression bind with no value.
 */
function binding(start: ts.Node, name: string): { decl: ts.Node; value: ts.Node[]; scope?: ts.Node } | undefined {
  for (let a = start.parent; a && !ts.isSourceFile(a); a = a.parent) {
    if ((ts.isForOfStatement(a) || ts.isForInStatement(a) || ts.isForStatement(a)) && a.initializer && ts.isVariableDeclarationList(a.initializer)) {
      const d = a.initializer.declarations.find((x) => bound(x.name).includes(name));
      if (d) return { decl: d, value: [valueOf(d)], scope: a };
    }
    if (ts.isCatchClause(a) && a.variableDeclaration && bound(a.variableDeclaration.name).includes(name)) return { decl: a, value: [] };
    if (ts.isBlock(a)) {
      for (const st of a.statements) {
        const d = ts.isVariableStatement(st) && st.declarationList.flags & ts.NodeFlags.BlockScoped
          ? st.declarationList.declarations.find((x) => bound(x.name).includes(name)) : undefined;
        if (d) return { decl: d, value: [d], scope: a };
        if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name?.text === name) return { decl: st, value: [st] };
      }
    }
    if (ts.isFunctionLike(a)) {
      if (a.parameters.some((p) => bound(p.name).includes(name)) || (ts.isFunctionExpression(a) && a.name?.text === name)) return { decl: a, value: [] };
      const d = hoisted(a).find((x) => bound(x.name).includes(name));
      if (d) return { decl: d, value: [valueOf(d)], scope: a };
    }
  }
  return undefined;
}

/** The nodes that give `name` its value at `start`: its binding's value and the assignments in its scope that bind to it. */
function declared(start: ts.Node, name: string): ts.Node[] | undefined {
  const b = binding(start, name);
  return b && [...b.value, ...(b.scope ? assignments(b.scope, name).filter((x) => binding(x.left, name)?.decl === b.decl) : [])];
}

function isReference(id: ts.Identifier): boolean {
  const p = id.parent;
  if ((ts.isPropertyAccessExpression(p) || ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p)) && p.name === id) return false;
  return !(ts.isImportSpecifier(p) || ts.isImportClause(p) || ts.isExportSpecifier(p) || ts.isNamespaceImport(p));
}

/** The candidate prose pins of the tracked `tests/**\/*.test.ts` files among `paths`, read with `read`, by file and line. */
export function proseCandidates(paths: readonly string[], read: (file: string) => string): Candidate[] {
  const tracked = new Set(paths);
  const dirs = new Set(paths.flatMap((p) => p.split('/').slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join('/'))));
  const mods = new Map<string, Mod>();

  const load = (file: string): Mod => {
    const hit = mods.get(file);
    if (hit) return hit;
    const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
    const mod: Mod = { file, sf, decls: new Map(), imports: new Map(), exports: new Map(), stars: [] };
    mods.set(file, mod);
    for (const st of sf.statements) {
      if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && st.importClause) {
        const spec = st.moduleSpecifier.text, c = st.importClause;
        if (c.name) mod.imports.set(c.name.text, { spec, name: '*' });
        if (c.namedBindings && ts.isNamespaceImport(c.namedBindings)) mod.imports.set(c.namedBindings.name.text, { spec, name: '*' });
        if (c.namedBindings && ts.isNamedImports(c.namedBindings)) {
          for (const e of c.namedBindings.elements) mod.imports.set(e.name.text, { spec, name: (e.propertyName ?? e.name).text });
        }
      }
      if (ts.isExportDeclaration(st)) {
        const spec = st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier) ? st.moduleSpecifier.text : undefined;
        if (!st.exportClause && spec) mod.stars.push(spec);
        if (st.exportClause && ts.isNamedExports(st.exportClause)) {
          for (const e of st.exportClause.elements) {
            const from = (e.propertyName ?? e.name).text;
            mod.exports.set(e.name.text, spec ? { spec, name: from } : from);
          }
        }
      }
      if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name) mod.decls.set(st.name.text, st);
      if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) bound(d.name).forEach((n) => mod.decls.set(n, d));
    }
    for (const d of hoisted(sf)) bound(d.name).forEach((n) => mod.decls.has(n) || mod.decls.set(n, valueOf(d)));
    return mod;
  };

  const matches = new Map<string, number>();
  /** Classifies a path, or a pattern whose `*` stands for any text within one segment; answers whether it names a tracked path. */
  const classify = (raw: string, mod: Mod, r: Reach): boolean => {
    const p = path.posix.normalize(raw.replace(/\\/g, '/')).replace(/^(\.\.\/|\/|\*)+/, '').replace(/\/$/, '');
    if (!/[^*./]/.test(p)) return false;
    let files = matches.get(p);
    if (files === undefined) {
      const glob = new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);
      matches.set(p, (files = p.includes('*') ? paths.filter((f) => glob.test(f)).length : Number(tracked.has(p))));
    }
    if (files === 0 && !dirs.has(p)) return false;
    const tag = mod.file === r.home ? p : `${p} (${mod.file})`;
    if (!PROSE.test(p)) r.other.add(tag);
    else if (files > 0) r.prose.add(tag);
    return true;
  };
  /** The path text of a literal, a template or a `+` concatenation, each other part as `*`; undefined for any other node. */
  const pathText = (n: ts.Node): string | undefined => {
    if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => `*${s.literal.text}`).join('');
    if (!isPlus(n)) return literal(n);
    const [l, r] = [pathText(n.left), pathText(n.right)];
    return l === undefined && r === undefined ? undefined : (l ?? '*') + (r ?? '*');
  };

  /** Follows an import of `name` (`*` for the whole module) from `mod` by its specifier. */
  const reachModule = (mod: Mod, spec: string, name: string, r: Reach): void => {
    if (!spec.startsWith('.')) return;
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(mod.file), spec));
    if (target.startsWith('../')) return;
    if (!target.startsWith('tests/') && /\.[cm]?[jt]s$/.test(target)) { r.code.add(`${name} (${target})`); return; }
    if (!target.startsWith('tests/') || !target.endsWith('.ts')) { classify(target, mod, r); return; }
    if (!tracked.has(target)) return;
    const m = load(target);
    if (name === '*') for (const n of m.decls.keys()) resolve(m, n, r);
    else reachExport(m, name, r);
  };

  const reachExport = (m: Mod, name: string, r: Reach): void => {
    const key = `${m.file}#export:${name}`;
    if (r.seen.has(key)) return;
    r.seen.add(key);
    const e = m.exports.get(name);
    if (typeof e === 'object') reachModule(m, e.spec, e.name, r);
    else if (typeof e === 'string' || m.decls.has(name) || m.imports.has(name)) resolve(m, e ?? name, r);
    else for (const spec of m.stars) reachModule(m, spec, name, r);
  };

  /** Follows a module-level name of `mod`: its import, its declaration and the assignments that bind to it. */
  const resolve = (mod: Mod, name: string, r: Reach): void => {
    const key = `${mod.file}#${name}`;
    if (r.seen.has(key)) return;
    r.seen.add(key);
    const imp = mod.imports.get(name);
    if (imp) return reachModule(mod, imp.spec, imp.name, r);
    const decl = mod.decls.get(name);
    if (decl) walk(mod, decl, r);
    for (const a of assignments(mod.sf, name)) if (!binding(a.left, name)) walk(mod, a, r);
  };

  const walk = (mod: Mod, root: ts.Node, r: Reach): void => {
    const key = `${mod.file}@${root.pos}:${root.end}`;
    if (r.seen.has(key)) return;
    r.seen.add(key);
    const consumed = new Set<ts.Node>();
    const visit = (n: ts.Node): void => {
      if (ts.isTypeNode(n) && !ts.isExpressionWithTypeArguments(n)) return;
      const call = ts.isCallExpression(n) ? n : undefined;
      const callee = call && (ts.isPropertyAccessExpression(call.expression) ? call.expression.name.text : ts.isIdentifier(call.expression) ? call.expression.text : '');
      const spec = call?.arguments[0];
      if (call?.expression.kind === ts.SyntaxKind.ImportKeyword && spec && literal(spec) !== undefined) { reachModule(mod, literal(spec)!, '*', r); consumed.add(spec); }
      else if (call || ts.isArrayLiteralExpression(n)) {
        // A run of arguments or elements with path text; in a join or resolve call a later one without path text adds `*`.
        let run: ts.Node[] = [];
        for (const a of [...(call ? call.arguments : (n as ts.ArrayLiteralExpression).elements), undefined]) {
          const t = a && pathText(a);
          if (a && (t !== undefined || (run.length > 0 && (callee === 'join' || callee === 'resolve')))) { run.push(a); continue; }
          if (run.length > 1 && classify(run.map((x) => pathText(x) ?? '*').join('/'), mod, r)) run.forEach((x) => consumed.add(x));
          run = [];
        }
      }
      const s = pathText(n);
      if (s !== undefined && !consumed.has(n) && !(isPlus(n) && isPlus(n.parent))) classify(s, mod, r);
      if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && !binding(n.expression, n.expression.text)) {
        const imp = mod.imports.get(n.expression.text);
        if (imp?.name === '*') return reachModule(mod, imp.spec, n.name.text, r);
      }
      if (ts.isIdentifier(n) && isReference(n)) {
        // A name declared inside the root is walked with the root; one declared above it is walked on its own.
        const found = declared(n, n.text);
        if (!found) resolve(mod, n.text, r);
        else found.filter((x) => x.pos < root.pos || x.end > root.end).forEach((x) => walk(mod, x, r));
      }
      ts.forEachChild(n, visit);
    };
    visit(root);
  };

  const out: Candidate[] = [];
  for (const file of paths.filter((p) => /^tests\/.+\.test\.ts$/.test(p)).sort()) {
    const mod = load(file);
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['it', 'test'].includes(n.expression.text) && n.arguments.length > 1) {
        const first = n.arguments[0]!;
        const r: Reach = { home: file, prose: new Set(), other: new Set(), code: new Set(), seen: new Set() };
        n.arguments.slice(1).forEach((a) => walk(mod, a, r));
        if (r.prose.size > 0) {
          out.push({ file, line: mod.sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, test: literal(first) ?? `(computed) ${first.getText()}`,
            kind: r.other.size === 0 && r.code.size === 0 ? 'pin' : 'mixed', prose: [...r.prose].sort(), other: [...r.other].sort(), code: [...r.code].sort() });
        }
        return;
      }
      ts.forEachChild(n, visit);
    };
    visit(mod.sf);
  }
  return out;
}

/** One tab-separated line per candidate; a tab or line break in a test name prints as a space. */
export const renderList = (all: readonly Candidate[]): string =>
  all.map((c) => [c.kind, `${c.file}:${c.line}`, c.test.replace(/[\t\r\n]/g, ' '), c.prose.join(','), c.other.join(','), c.code.join(',')].join('\t') + '\n').join('');

/** The pin and mixed counts of each directory under tests/, in code-unit order, then the total. */
export function renderSummary(all: readonly Candidate[]): string {
  const by = new Map<string, { pin: number; mixed: number }>([['total', { pin: 0, mixed: 0 }]]);
  for (const c of all) {
    const parts = c.file.split('/');
    for (const k of [parts.length > 2 ? parts.slice(0, 2).join('/') : 'tests', 'total']) {
      const v = by.get(k) ?? { pin: 0, mixed: 0 };
      v[c.kind]++;
      by.set(k, v);
    }
  }
  const keys = [...by.keys()].filter((k) => k !== 'total').sort();
  return [...keys, 'total'].map((k) => `${k}\tpin ${by.get(k)!.pin}\tmixed ${by.get(k)!.mixed}\n`).join('');
}

const git = (cwd: string, args: string[]): string => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.error?.message ?? r.stderr.trim()}`);
  return r.stdout;
};

export function main(argv: readonly string[], cwd = process.cwd()): number {
  if (argv.length > 1 || (argv.length === 1 && argv[0] !== '--summary')) {
    process.stderr.write(`prose-pins: unexpected arguments ${argv.join(' ')}; usage: node scripts/prose-pins.ts [--summary]\n`);
    return 2;
  }
  let root: string, paths: string[];
  try {
    root = git(cwd, ['rev-parse', '--show-toplevel']).trim();
    paths = git(root, ['ls-files', '-z']).split('\0').filter(Boolean);
  } catch (e) {
    process.stderr.write(`prose-pins: ${(e as Error).message}\n`);
    return 2;
  }
  const all = proseCandidates(paths, (file) => readFileSync(path.join(root, file), 'utf8'));
  process.stdout.write(argv[0] === '--summary' ? renderSummary(all) : renderList(all));
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
