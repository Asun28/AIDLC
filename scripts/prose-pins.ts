// Card T0-PROSE-PIN-FINDER: lists the candidate prose pins of the test audit (docs/reliability/test-audit.md, Prose pins).
//
// Usage: node scripts/prose-pins.ts [--summary]
// The root is the top level of the git work tree of the working directory; the repository paths are `git ls-files`.
// Prints one line per candidate, fields separated by tabs: kind, file:line, test name, prose paths, other paths, code reached.
// With --summary, prints the pin and mixed counts of each directory under tests/ that holds a test file, and the total.
// Exit 0: printed; 2: a usage or git error.
//
// The list is a candidate list: complete and precise only for the forms that card T0-PROSE-PIN-FINDER R2, R4 and R5 name.
// A test is a call `it(...)` or `test(...)` in a tracked `tests/**/*.test.ts` file, also inside another test; its reach is what
// its arguments after the name reach. A reach walks the syntax tree, skipping type nodes, interfaces, type aliases and
// `implements` clauses. The TypeScript checker, on a program of the tracked `.ts` files under tests/, resolves each referenced
// identifier to its symbol. The reach follows the symbol's declarations (a loop variable to its iterated expression), each
// assignment to it, and imports and re-exports into those files. A path text is a string
// literal, a template or a `+` concatenation with each other part as `*`, or a run of two or more arguments of one call or
// elements of one array that have path text, joined with `/`; in a `join` or `resolve` call, once an argument has path text,
// each later argument adds its path text, or `*` when it has none. Normalised, a path text names a tracked file, a directory that
// holds one, or with `*` (any text within one segment) a pattern that matches a tracked file; a pattern of only `*`, `.` and `/`
// names nothing (the wildcard rule: `classify`). Prose is `README.md`, `CHANGELOG.md` and what lies under `changelog.d/`, `docs/`,
// `specs/`, `intent/` and `plans/`, and a pattern whose every match is prose; every other named path is other. A prose directory
// alone is neither. A path found in a helper file carries that file
// in parentheses. An import of a `.ts` or `.js` file outside tests/ is code reached. A test that reaches a prose file or pattern
// is a candidate: `pin` when it reaches no other path and no code, else `mixed`. A test name that is not a literal is printed as
// `(computed) <source text>`.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export interface Candidate { file: string; line: number; test: string; kind: 'pin' | 'mixed'; prose: string[]; other: string[]; code: string[] }

const PROSE = /^(README\.md|CHANGELOG\.md)$|^(changelog\.d|docs|specs|intent|plans)(\/|$)/;
const TEST_FILE = /^tests\/.+\.test\.ts$/;
interface Reach { home: string; prose: Set<string>; other: Set<string>; code: Set<string>; seen: Set<unknown> }

const literal = (n: ts.Node): string | undefined => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : undefined);
const isPlus = (n: ts.Node): n is ts.BinaryExpression => ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken;
const fileOf = (n: ts.Node): string => n.getSourceFile().fileName.slice(1);
const isAssignment = (n: ts.Node): n is ts.BinaryExpression => ts.isBinaryExpression(n)
  && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment;

/** The node that gives a declaration its value: a loop variable's iterated expression, else the whole declaration. */
function valueOf(d: ts.Node): ts.Node {
  while (ts.isBindingElement(d) || ts.isObjectBindingPattern(d) || ts.isArrayBindingPattern(d)) d = d.parent;
  const loop = d.parent.parent;
  return ts.isVariableDeclaration(d) && (ts.isForOfStatement(loop) || ts.isForInStatement(loop)) ? loop.expression : d;
}

/** A type node, except an expression with type arguments (a class `extends`); a declaration or clause that only types; an import or export. */
const skipped = (n: ts.Node): boolean => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isImportDeclaration(n) || ts.isExportDeclaration(n)
  || (ts.isHeritageClause(n) && n.token === ts.SyntaxKind.ImplementsKeyword)
  || (ts.isTypeNode(n) && !ts.isExpressionWithTypeArguments(n));

/** An identifier other than the name of its parent, such as a property or a declared name; a shorthand property is a reference. */
const memberName = (e: ts.Node): string | undefined => (ts.isPropertyAccessExpression(e) ? e.name.text : ts.isElementAccessExpression(e) ? literal(e.argumentExpression) : undefined);
const isReference = (id: ts.Identifier): boolean => ts.isShorthandPropertyAssignment(id.parent) || (id.parent as ts.Node & { name?: ts.Node }).name !== id;

/** The candidate prose pins of the tracked `tests/**\/*.test.ts` files among `paths`, read with `read`, by file and line. */
export function proseCandidates(paths: readonly string[], read: (file: string) => string): Candidate[] {
  const tracked = new Set(paths);
  const dirs = new Set(paths.flatMap((p) => p.split('/').slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join('/'))));
  const sources = new Set(paths.filter((p) => /^tests\/.+\.ts$/.test(p)));
  const host: ts.CompilerHost = {
    getSourceFile: (f, options) => (sources.has(f.slice(1)) ? ts.createSourceFile(f, read(f.slice(1)), options, true) : undefined),
    getDefaultLibFileName: () => '/lib.d.ts', writeFile: () => undefined, getCurrentDirectory: () => '/', getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true, getNewLine: () => '\n', fileExists: (f) => sources.has(f.slice(1)), readFile: () => undefined,
    resolveModuleNameLiterals: (specs, from) => specs.map((s) => {
      const target = path.posix.join(path.posix.dirname(from), s.text);
      return { resolvedModule: s.text.startsWith('.') && sources.has(target.slice(1)) ? { resolvedFileName: target, extension: ts.Extension.Ts } : undefined };
    }),
  };
  const program = ts.createProgram([...sources].sort().map((f) => `/${f}`), { noLib: true, types: [], allowImportingTsExtensions: true, noEmit: true, moduleDetection: ts.ModuleDetectionKind.Force }, host);
  const checker = program.getTypeChecker();

  const matches = new Map<string, string[]>();
  /**
   * Classifies a path, or a pattern whose `*` stands for any text within one segment, as prose by its text or when each tracked file
   * it matches is prose; answers whether it names a tracked path. A leading `*` is read first as the checkout root; a leading `*`
   * segment then as one segment, when a later segment holds no `*`.
   */
  const classify = (raw: string, file: string, r: Reach): boolean => {
    const norm = path.posix.normalize(raw.replace(/\\/g, '/')).replace(/\/$/, '');
    const lead = norm.replace(/^(\.\.\/|\/)+/, '');
    const segment = lead.startsWith('*/') && lead.split('/').slice(1).some((s) => /^[^*]*[^*.][^*]*$/.test(s));
    for (const p of [norm.replace(/^(\.\.\/|\/|\*)+/, ''), ...(segment ? [lead] : [])]) {
      if (!/[^*./]/.test(p)) continue;
      let hits = matches.get(p);
      if (hits === undefined) {
        const glob = new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);
        matches.set(p, (hits = p.includes('*') ? paths.filter((f) => glob.test(f)) : tracked.has(p) ? [p] : []));
      }
      if (hits.length === 0 && !dirs.has(p)) continue;
      const tag = file === r.home ? p : `${p} (${file})`;
      const prose = PROSE.test(p) || (hits.length > 0 && hits.every((h) => PROSE.test(h)));
      if (!prose) r.other.add(tag);
      else if (hits.length > 0) r.prose.add(tag);
      return true;
    }
    return false;
  };
  /** The path text of a literal, a template or a `+` concatenation, each other part as `*`; undefined for any other node. */
  const pathText = (n: ts.Node): string | undefined => {
    if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => `*${s.literal.text}`).join('');
    if (!isPlus(n)) return literal(n);
    const [l, r] = [pathText(n.left), pathText(n.right)];
    return l === undefined && r === undefined ? undefined : (l ?? '*') + (r ?? '*');
  };

  /** Records a module specifier of `file` that leaves tests/; answers whether it names a tracked `.ts` file under tests/ to follow. */
  const followSpec = (file: string, spec: string, name: string, r: Reach): boolean => {
    if (!spec.startsWith('.')) return false;
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
    if (target.startsWith('../')) return false;
    if (!target.startsWith('tests/') && /\.[cm]?[jt]s$/.test(target)) { r.code.add(`${name} (${target})`); return false; }
    if (!target.startsWith('tests/') || !target.endsWith('.ts')) { classify(target, file, r); return false; }
    return sources.has(target);
  };

  /** Follows an alias through its imports and re-exports; the symbol it names, or undefined where it leaves the program. */
  const unalias = (sym: ts.Symbol, r: Reach, member?: string): ts.Symbol | undefined => {
    for (let s = sym, visited = new Set<ts.Symbol>(); !visited.has(s);) {
      if (!(s.flags & ts.SymbolFlags.Alias)) return s;
      visited.add(s);
      const d = s.declarations?.[0];
      if (d && ts.findAncestor(d, (x) => (x as { isTypeOnly?: boolean }).isTypeOnly === true)) return undefined;
      const owner = d && ts.findAncestor(d, (x) => ts.isImportDeclaration(x) || ts.isExportDeclaration(x));
      const spec = owner && (owner as ts.ImportDeclaration | ts.ExportDeclaration).moduleSpecifier;
      const name = d && (ts.isImportSpecifier(d) || ts.isExportSpecifier(d)) ? (d.propertyName ?? d.name).text : member ?? '*';
      if (d && spec && ts.isStringLiteral(spec) && !followSpec(fileOf(d), spec.text, name, r)) return undefined;
      const next = checker.getImmediateAliasedSymbol(s);
      if (!next) return undefined;
      s = next;
    }
    return undefined;
  };

  /** The assignments in a file by the symbol they assign: each target of a plain, compound, destructuring or `for` assignment. */
  const assignIndex = new Map<ts.SourceFile, Map<ts.Symbol, ts.Node[]>>();
  const assignmentsTo = (sym: ts.Symbol): ts.Node[] => [...new Set(sym.declarations?.map((d) => d.getSourceFile()))].flatMap((sf) => {
    let m = assignIndex.get(sf);
    if (!m) {
      const idx = new Map<ts.Symbol, ts.Node[]>();
      const add = (target: ts.Node, value: ts.Node): void => {
        if (ts.isIdentifier(target)) {
          const s = ts.isShorthandPropertyAssignment(target.parent) ? checker.getShorthandAssignmentValueSymbol(target.parent) : checker.getSymbolAtLocation(target);
          if (s) idx.set(s, [...(idx.get(s) ?? []), value]);
        } else if (ts.isArrayLiteralExpression(target) || ts.isObjectLiteralExpression(target) || ts.isParenthesizedExpression(target) || ts.isAsExpression(target)
          || ts.isTypeAssertionExpression(target) || ts.isNonNullExpression(target) || ts.isSatisfiesExpression(target)
          || ts.isSpreadElement(target) || ts.isSpreadAssignment(target) || ts.isShorthandPropertyAssignment(target) || ts.isPropertyAssignment(target)
          || (ts.isBinaryExpression(target) && target.operatorToken.kind === ts.SyntaxKind.EqualsToken)) {
          const parts = ts.isPropertyAssignment(target) ? [target.initializer] : ts.isShorthandPropertyAssignment(target) ? [target.name]
            : ts.isBinaryExpression(target) ? [target.left] : ts.isArrayLiteralExpression(target) ? target.elements
              : ts.isObjectLiteralExpression(target) ? target.properties : [target.expression];
          parts.forEach((x) => add(x, value));
        }
      };
      const visit = (n: ts.Node): void => {
        if (isAssignment(n)) add(n.left, n);
        if ((ts.isForOfStatement(n) || ts.isForInStatement(n)) && !ts.isVariableDeclarationList(n.initializer)) add(n.initializer, n.expression);
        ts.forEachChild(n, visit);
      };
      visit(sf);
      assignIndex.set(sf, (m = idx));
    }
    return m.get(sym) ?? [];
  });

  /** Follows a symbol: through its aliases, then each module export, or its declarations and assignments. */
  const reach = (sym: ts.Symbol, r: Reach): void => {
    const s = unalias(sym, r);
    if (!s || r.seen.has(s)) return;
    r.seen.add(s);
    if (s.flags & ts.SymbolFlags.ValueModule) { stars(s, '*', r); return checker.getExportsOfModule(s).forEach((e) => reach(e, r)); }
    for (const d of s.declarations ?? []) walk(valueOf(d), r);
    assignmentsTo(s).forEach((a) => walk(a, r));
  };

  /** Records the code of each `export * from` of a module outside tests/, through the star exports of its helpers. */
  const stars = (m: ts.Symbol, name: string, r: Reach): void => m.declarations?.filter(ts.isSourceFile).forEach((sf) => {
    if (r.seen.has(`${sf.fileName}#${name}`)) return;
    r.seen.add(`${sf.fileName}#${name}`);
    for (const st of sf.statements) {
      if (!ts.isExportDeclaration(st) || st.isTypeOnly || st.exportClause || !st.moduleSpecifier || !ts.isStringLiteral(st.moduleSpecifier)) continue;
      const target = path.posix.join(path.posix.dirname(sf.fileName), st.moduleSpecifier.text);
      if (followSpec(fileOf(st), st.moduleSpecifier.text, name, r)) stars(checker.getSymbolAtLocation(program.getSourceFile(target)!)!, name, r);
    }
  });

  /** The module an expression names: an imported namespace or a module member of one; null where it leaves the program. */
  const moduleOf = (e: ts.Expression, member: string, r: Reach): ts.Symbol | null | undefined => {
    const inner = memberName(e);
    const outer = inner === undefined ? undefined : moduleOf((e as ts.PropertyAccessExpression).expression, inner, r);
    if (outer === null) return null;
    const sym = ts.isIdentifier(e) ? checker.getSymbolAtLocation(e) : outer && checker.tryGetMemberInModuleExports(inner!, outer);
    if (!sym || !(sym.flags & ts.SymbolFlags.Alias)) return undefined;
    const target = unalias(sym, r, member);
    return target === undefined ? null : target.flags & ts.SymbolFlags.ValueModule ? target : undefined;
  };

  const walk = (root: ts.Node, r: Reach): void => {
    if (r.seen.has(root)) return;
    r.seen.add(root);
    const file = fileOf(root);
    const consumed = new Set<ts.Node>();
    const visit = (n: ts.Node): void => {
      if (skipped(n)) return;
      const call = ts.isCallExpression(n) ? n : undefined;
      const callee = call && (ts.isPropertyAccessExpression(call.expression) ? call.expression.name.text : ts.isIdentifier(call.expression) ? call.expression.text : '');
      const spec = call?.arguments[0];
      if (call?.expression.kind === ts.SyntaxKind.ImportKeyword && spec && literal(spec) !== undefined) {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), literal(spec)!));
        if (followSpec(file, literal(spec)!, '*', r)) walk(program.getSourceFile(`/${target}`)!, r);
        consumed.add(spec);
      } else if (call || ts.isArrayLiteralExpression(n)) {
        // A run of arguments or elements with path text; in a join or resolve call a later one without path text adds `*`.
        let run: ts.Node[] = [];
        for (const a of [...(call ? call.arguments : (n as ts.ArrayLiteralExpression).elements), undefined]) {
          const t = a && pathText(a);
          if (a && (t !== undefined || (run.length > 0 && (callee === 'join' || callee === 'resolve')))) { run.push(a); continue; }
          // The parts of a join or resolve run count only as the whole path.
          const named = run.length > 1 && classify(run.map((x) => pathText(x) ?? '*').join('/'), file, r);
          if (named || (call && run.length > 1 && (callee === 'join' || callee === 'resolve'))) run.forEach((x) => consumed.add(x));
          run = [];
        }
      }
      const s = pathText(n);
      if (s !== undefined && !consumed.has(n) && !isPlus(n.parent)) classify(s, file, r);
      const member = memberName(n);
      if (member !== undefined) {
        // A member of an imported module reaches that export alone; a key in brackets is path text first (card T0-PROSE-PIN-BRACKET-KEY).
        if (ts.isElementAccessExpression(n)) classify(member, file, r);
        const m = moduleOf((n as ts.PropertyAccessExpression).expression, member, r);
        if (m === null) return;
        const one = m && checker.tryGetMemberInModuleExports(member, m);
        if (one) return reach(one, r);
        if (m) return stars(m, member, r);
      }
      if (ts.isIdentifier(n) && isReference(n)) {
        const sym = ts.isShorthandPropertyAssignment(n.parent) ? checker.getShorthandAssignmentValueSymbol(n.parent) : checker.getSymbolAtLocation(n);
        if (sym) reach(sym, r);
      }
      ts.forEachChild(n, visit);
    };
    visit(root);
  };

  const out: Candidate[] = [];
  for (const file of [...sources].filter((p) => TEST_FILE.test(p)).sort()) {
    const sf = program.getSourceFile(`/${file}`)!;
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['it', 'test'].includes(n.expression.text) && n.arguments.length > 1) {
        const first = n.arguments[0]!;
        const r: Reach = { home: file, prose: new Set(), other: new Set(), code: new Set(), seen: new Set() };
        n.arguments.slice(1).forEach((a) => walk(a, r));
        if (r.prose.size > 0) {
          // The line counts U+000A only; U+2028 and U+2029 are no line breaks (R14).
          out.push({ file, line: sf.text.slice(0, n.getStart()).split('\n').length, test: literal(first) ?? `(computed) ${first.getText()}`,
            kind: r.other.size === 0 && r.code.size === 0 ? 'pin' : 'mixed', prose: [...r.prose].sort(), other: [...r.other].sort(), code: [...r.code].sort() });
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return out;
}

/** One tab-separated line per candidate; a tab or line break in a test name prints as a space. */
export const renderList = (all: readonly Candidate[]): string =>
  all.map((c) => [c.kind, `${c.file}:${c.line}`, c.test.replace(/[\t\r\n]/g, ' '), c.prose.join(','), c.other.join(','), c.code.join(',')].join('\t') + '\n').join('');

/** The pin and mixed counts of each directory under tests/ that holds one of `testFiles`, in code-unit order, then the total. */
export function renderSummary(all: readonly Candidate[], testFiles: readonly string[] = []): string {
  const group = (file: string) => { const parts = file.split('/'); return parts.length > 2 ? parts.slice(0, 2).join('/') : 'tests'; };
  const by = new Map<string, { pin: number; mixed: number }>([['total', { pin: 0, mixed: 0 }]]);
  for (const f of testFiles.filter((p) => TEST_FILE.test(p))) if (!by.has(group(f))) by.set(group(f), { pin: 0, mixed: 0 });
  for (const c of all) {
    for (const k of [group(c.file), 'total']) {
      const v = by.get(k) ?? { pin: 0, mixed: 0 };
      v[c.kind]++;
      by.set(k, v);
    }
  }
  const keys = [...by.keys()].filter((k) => k !== 'total').sort();
  return [...keys, 'total'].map((k) => `${k}\tpin ${by.get(k)!.pin}\tmixed ${by.get(k)!.mixed}\n`).join('');
}

const git = (cwd: string, args: string[]): string => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true, timeout: 300_000, maxBuffer: 64 * 1024 * 1024 });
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
  process.stdout.write(argv[0] === '--summary' ? renderSummary(all, paths) : renderList(all));
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
