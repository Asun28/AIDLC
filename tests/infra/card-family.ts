// Card T1-RUNNER-SPLIT-PINS: the card runner may be split over several src/loop/card-*.ts files. A test that reads the
// source text of the card runner reads every one of them, so its assertion follows code that moves between them.
// Card T1-RUNNER-SPLIT-FAMILY: familyProblems checks the rules A1 to A8 of the family on the source text of src/loop/.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

/** The repository paths (`src/loop/<name>`) of the files directly under `<root>/src/loop/` named `card-*.ts`, sorted; a directory is left out. */
export function cardFamily(root: string): string[] {
  return readdirSync(path.join(root, 'src', 'loop'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.startsWith('card-') && entry.name.endsWith('.ts'))
    .map((entry) => `src/loop/${entry.name}`)
    .sort();
}

/** The expected lists of the family test (card T1-RUNNER-SPLIT-FAMILY, section Lists). Paths are repository paths. */
export interface FamilyLists {
  family: readonly string[];
  exports: readonly string[];
  /** File to the names that file holds as top-level functions, moved out of the class. */
  moved: Readonly<Record<string, readonly string[]>>;
  delegates: readonly string[];
  byReference: readonly string[];
  /** Host key to the class member its arrow calls, where the two differ. */
  callAlias: Readonly<Record<string, string>>;
  forbidden: readonly string[];
  overLimit: readonly string[];
}

const RUNNER = 'src/loop/card-runner.ts';
const HOST = 'src/loop/card-host.ts';
const LIMIT = 2000;
const familyFile = (file: string) => /^src\/loop\/card-[^/]*\.ts$/.test(file);
const loopFile = (file: string) => /^src\/loop\/[^/]*\.ts$/.test(file);

/** Line feeds, plus one when a file that is not empty does not end in a line feed. */
export function lineCount(text: string): number {
  return text.split('\n').length - 1 + (text.length > 0 && !text.endsWith('\n') ? 1 : 0);
}

function walk(node: ts.Node, visit: (n: ts.Node) => void): void {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
}

const modifiers = (node: ts.Node): ts.SyntaxKind[] => (ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []).map((m) => m.kind) : []);
const isThis = (node: ts.Node) => node.kind === ts.SyntaxKind.ThisKeyword;
/**
 * The text a key expression stands for: a string literal, or an identifier of a top-level `const` of its file whose value is
 * a string literal (`as const` included). Undefined for any other expression.
 */
function staticText(expr: ts.Expression): string | undefined {
  let e: ts.Expression = expr;
  while (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e)) e = e.expression;
  if (ts.isStringLiteralLike(e)) return e.text;
  if (!ts.isIdentifier(e)) return undefined;
  const name = e.text;
  for (const stmt of e.getSourceFile().statements) {
    if (!ts.isVariableStatement(stmt) || !(stmt.declarationList.flags & ts.NodeFlags.Const)) continue;
    const decl = stmt.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === name);
    if (decl?.initializer) return staticText(decl.initializer);
  }
  return undefined;
}
/** The member of `this` that `node` names: `this.k`, or `this[<key>]` with a key of known text. */
const thisMember = (node: ts.Node): string | undefined =>
  ts.isPropertyAccessExpression(node) && isThis(node.expression) ? node.name.text : ts.isElementAccessExpression(node) && isThis(node.expression) ? staticText(node.argumentExpression) : undefined;
/** The name of a declaration or member; a computed name gives the text of its key, or undefined when the key has no known text. */
const nameOf = (node: { name?: ts.Node }): string | undefined => {
  const name = node.name;
  if (name && ts.isComputedPropertyName(name)) return staticText(name.expression);
  return name && (ts.isIdentifier(name) || ts.isPrivateIdentifier(name) || ts.isStringLiteral(name) || ts.isNoSubstitutionTemplateLiteral(name)) ? name.text : undefined;
};
const unreadName = (node: { name?: ts.Node }): boolean => node.name !== undefined && ts.isComputedPropertyName(node.name) && nameOf(node) === undefined;
/** The names a binding declares, through object and array patterns. */
const bindingNames = (name: ts.BindingName): string[] => (ts.isIdentifier(name) ? [name.text] : name.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : bindingNames(e.name))));
const declares = (stmt: ts.Statement, name: string): boolean =>
  (ts.isVariableStatement(stmt) && stmt.declarationList.declarations.some((d) => bindingNames(d.name).includes(name))) || ((ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt)) && stmt.name?.text === name);

/**
 * Whether a scope between `node` and its source file binds `name`, so that `name` at `node` is not the top-level binding: a
 * parameter, the name of a function or class expression, a declaration of a block or a case clause, a loop variable or a catch variable.
 */
function shadowed(node: ts.Node, name: string): boolean {
  for (let at = node.parent; at !== undefined && !ts.isSourceFile(at); at = at.parent) {
    if (ts.isFunctionLike(at) && at.parameters.some((p) => bindingNames(p.name).includes(name))) return true;
    if ((ts.isFunctionExpression(at) || ts.isClassExpression(at)) && at.name?.text === name) return true;
    if ((ts.isBlock(at) || ts.isCaseClause(at) || ts.isDefaultClause(at)) && at.statements.some((s) => declares(s, name))) return true;
    if ((ts.isForStatement(at) || ts.isForOfStatement(at) || ts.isForInStatement(at)) && at.initializer && ts.isVariableDeclarationList(at.initializer) && at.initializer.declarations.some((d) => bindingNames(d.name).includes(name))) return true;
    if (ts.isCatchClause(at) && at.variableDeclaration && bindingNames(at.variableDeclaration.name).includes(name)) return true;
  }
  return false;
}

/** The names a module exports: declarations, `export { }` lists and re-exports, type exports included; `export *` gives `*`. */
function exportedNames(sf: ts.SourceFile): string[] {
  const names: string[] = [];
  for (const stmt of sf.statements) {
    if (ts.isExportDeclaration(stmt)) {
      if (!stmt.exportClause) names.push('*');
      else if (ts.isNamedExports(stmt.exportClause)) names.push(...stmt.exportClause.elements.map((e) => e.name.text));
      else names.push(stmt.exportClause.name.text);
    } else if (ts.isExportAssignment(stmt)) names.push('default');
    else if (modifiers(stmt).includes(ts.SyntaxKind.ExportKeyword)) {
      if (modifiers(stmt).includes(ts.SyntaxKind.DefaultKeyword)) names.push('default');
      else if (ts.isVariableStatement(stmt)) names.push(...stmt.declarationList.declarations.flatMap((d) => bindingNames(d.name)));
      else {
        const name = nameOf(stmt as { name?: ts.Node });
        if (name) names.push(name);
      }
    }
  }
  return names;
}

interface ImportEdge {
  target: string;
  value: boolean;
  typeOnly: boolean;
  /** Local name to the name the target exports, for every named binding, type bindings included. */
  names: Map<string, string>;
  /** The local name of a namespace value import. */
  namespace?: string;
}

/** The imports, re-exports and `import()` calls of a module with a relative specifier, resolved to repository paths. */
function importsOf(file: string, sf: ts.SourceFile): ImportEdge[] {
  const edges: ImportEdge[] = [];
  const resolve = (spec: string) => path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
  for (const stmt of sf.statements) {
    if (!(ts.isImportDeclaration(stmt) || ts.isExportDeclaration(stmt)) || !stmt.moduleSpecifier || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const spec = stmt.moduleSpecifier.text;
    if (!spec.startsWith('.')) continue;
    const target = resolve(spec);
    const names = new Map<string, string>();
    if (ts.isImportDeclaration(stmt)) {
      const clause = stmt.importClause;
      const named = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings.elements : [];
      if (clause?.name) names.set(clause.name.text, 'default');
      for (const e of named) names.set(e.name.text, (e.propertyName ?? e.name).text);
      const namespace = clause && !clause.isTypeOnly && clause.namedBindings && ts.isNamespaceImport(clause.namedBindings) ? clause.namedBindings.name.text : undefined;
      // Under verbatimModuleSyntax an import that is not `import type` stays at run time, `import {} from` included.
      const value = !clause || (!clause.isTypeOnly && (Boolean(clause.name) || named.length === 0 || named.some((e) => !e.isTypeOnly)));
      edges.push({ target, value, typeOnly: clause?.isTypeOnly ?? false, names, ...(namespace !== undefined ? { namespace } : {}) });
    } else {
      const named = stmt.exportClause && ts.isNamedExports(stmt.exportClause) ? stmt.exportClause.elements : undefined;
      edges.push({ target, value: !stmt.isTypeOnly && (!named || named.length === 0 || named.some((e) => !e.isTypeOnly)), typeOnly: stmt.isTypeOnly, names });
    }
  }
  walk(sf, (n) => {
    // A call import('./x.ts') loads the module at run time: a value import.
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const spec = n.arguments[0];
      if (spec && ts.isStringLiteralLike(spec) && spec.text.startsWith('.')) edges.push({ target: resolve(spec.text), value: true, typeOnly: false, names: new Map() });
    }
    // A type import('./x.ts').T is an import, but not an `import type` statement; it loads nothing at run time.
    if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal) && n.argument.literal.text.startsWith('.')) edges.push({ target: resolve(n.argument.literal.text), value: false, typeOnly: false, names: new Map() });
  });
  return edges;
}

const topFunctions = (sf: ts.SourceFile): Map<string, ts.FunctionDeclaration> => {
  const map = new Map<string, ts.FunctionDeclaration>();
  for (const stmt of sf.statements) if (ts.isFunctionDeclaration(stmt) && stmt.name && stmt.body) map.set(stmt.name.text, stmt);
  return map;
};

const isDeps = (node: ts.Node) => ts.isIdentifier(node) && node.text === 'deps';
/** The members read as `deps.<k>` or `deps[<key>]` under `node`. */
function depsReads(node: ts.Node): Set<string> {
  const reads = new Set<string>();
  walk(node, (n) => {
    if (ts.isPropertyAccessExpression(n) && isDeps(n.expression)) reads.add(n.name.text);
    const key = ts.isElementAccessExpression(n) && isDeps(n.expression) ? staticText(n.argumentExpression) : undefined;
    if (key !== undefined) reads.add(key);
  });
  return reads;
}

/** The uses of `deps` under `node` that read no named member and pass it to no call: a spread, a destructuring, an alias, a key of unknown text. */
function otherDepsUses(node: ts.Node): ts.Node[] {
  const uses: ts.Node[] = [];
  walk(node, (n) => {
    if (!isDeps(n)) return;
    const parent = n.parent;
    if (ts.isParameter(parent) && parent.name === n) return;
    // A member or key named deps is not the parameter.
    if ((ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent) || ts.isPropertyDeclaration(parent) || ts.isMethodDeclaration(parent)) && parent.name === n) return;
    if (ts.isPropertyAccessExpression(parent) && parent.expression === n) return;
    if (ts.isElementAccessExpression(parent) && parent.expression === n && staticText(parent.argumentExpression) !== undefined) return;
    if (ts.isCallExpression(parent) && parent.arguments.some((a) => a === n)) return;
    uses.push(parent);
  });
  return uses;
}

const takesDeps = (fn: ts.FunctionDeclaration) => {
  const first = fn.parameters[0];
  return first !== undefined && ts.isIdentifier(first.name) && first.name.text === 'deps';
};

/** Whether `init` is an arrow `(p...) => this.<m>(p...)` that passes its own parameters in order. */
function forwardsTo(init: ts.Expression): string | undefined {
  if (!ts.isArrowFunction(init) || !ts.isCallExpression(init.body)) return undefined;
  const member = thisMember(init.body.expression);
  const params = init.parameters;
  const args = init.body.arguments;
  if (member === undefined || params.length !== args.length) return undefined;
  const passed = params.every((p, i) => {
    const arg = args[i]!;
    if (!ts.isIdentifier(p.name) || p.initializer) return false;
    const inner = p.dotDotDotToken ? (ts.isSpreadElement(arg) ? arg.expression : undefined) : arg;
    return inner !== undefined && ts.isIdentifier(inner) && inner.text === p.name.text;
  });
  return passed ? member : undefined;
}

/** One problem text for each broken rule A1 to A8 of card T1-RUNNER-SPLIT-FAMILY, for the files of `files` (repository path to source text). */
export function familyProblems(files: ReadonlyMap<string, string>, expected: FamilyLists): string[] {
  const problems: string[] = [];
  const parsed = new Map<string, ts.SourceFile>();
  const sourceOf = (file: string): ts.SourceFile | undefined => {
    const text = files.get(file);
    if (text === undefined) return undefined;
    if (!parsed.has(file)) parsed.set(file, ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
    return parsed.get(file);
  };
  const family = [...files.keys()].filter(familyFile).sort();

  // A1: the family is the list.
  for (const file of family) if (!expected.family.includes(file)) problems.push(`A1 ${file}: a family file that FAMILY does not name`);
  for (const file of expected.family) if (!files.has(file)) problems.push(`A1 ${file}: named by FAMILY, but no such file`);

  const runner = sourceOf(RUNNER);
  const cls = runner?.statements.find((s): s is ts.ClassDeclaration => ts.isClassDeclaration(s) && s.name?.text === 'CardRunner');

  // A2: the exports of card-runner.ts are the list.
  if (runner) {
    const names = exportedNames(runner);
    for (const name of names) if (!expected.exports.includes(name)) problems.push(`A2 ${RUNNER}: exports ${name}, which EXPORTS does not name`);
    for (const name of expected.exports) if (!names.includes(name)) problems.push(`A2 ${RUNNER}: does not export ${name}`);
  }

  // A3: each moved name is a top-level function of its file, and no member of the class but a delegate.
  const members = new Set((cls?.members ?? []).map((m) => (ts.isConstructorDeclaration(m) ? 'constructor' : nameOf(m))).filter((n): n is string => n !== undefined));
  for (const m of cls?.members ?? []) if (unreadName(m)) problems.push(`A3 ${RUNNER}: the class declares a member whose computed name has no known text: ${m.name!.getText(runner)}`);
  for (const [file, names] of Object.entries(expected.moved)) {
    const sf = sourceOf(file);
    const fns = sf ? topFunctions(sf) : new Map<string, ts.FunctionDeclaration>();
    for (const name of names) {
      if (!fns.has(name)) problems.push(`A3 ${file}: ${name} is not a top-level function of the file`);
      if (members.has(name) && !expected.delegates.includes(name)) problems.push(`A3 ${RUNNER}: the class still declares ${name}, which DELEGATES does not name`);
    }
  }

  // A4: the host field, its one assignment and its entries; the forbidden keys of CardHost.
  if (cls) {
    const field = cls.members.find((m): m is ts.PropertyDeclaration => ts.isPropertyDeclaration(m) && nameOf(m) === 'host');
    // Every assignment operator counts (`=`, `??=` and the others), on this.host and on this['host'].
    const assignments: ts.BinaryExpression[] = [];
    const isAssignment = (n: ts.Node): n is ts.BinaryExpression => ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
    walk(cls, (n) => {
      if (!isAssignment(n)) return;
      if (thisMember(n.left) === 'host') assignments.push(n);
      else if (ts.isElementAccessExpression(n.left) && isThis(n.left.expression) && thisMember(n.left) === undefined) problems.push(`A4 ${RUNNER}: the class assigns a member of this whose key has no known text: ${n.left.getText(runner)}`);
    });
    if (!files.has(HOST)) {
      if (field) problems.push(`A4 ${RUNNER}: the class declares a field host while ${HOST} is absent`);
      if (assignments.length > 0) problems.push(`A4 ${RUNNER}: the class assigns this.host while ${HOST} is absent`);
    } else {
      const mods = field ? modifiers(field) : [];
      if (!field || !mods.includes(ts.SyntaxKind.PrivateKeyword) || !mods.includes(ts.SyntaxKind.ReadonlyKeyword) || field.type?.getText(runner) !== 'CardHost') problems.push(`A4 ${RUNNER}: host is not declared private readonly host: CardHost`);
      // An initializer of the field is a second assignment, before the constructor's.
      if (field?.initializer) problems.push(`A4 ${RUNNER}: the field host has an initializer`);
      const ctor = cls.members.find((m): m is ts.ConstructorDeclaration => ts.isConstructorDeclaration(m) && m.body !== undefined);
      const last = ctor?.body?.statements.at(-1);
      if (assignments.length === 0) problems.push(`A4 ${RUNNER}: the constructor assigns no host`);
      if (assignments.length > 1) problems.push(`A4 ${RUNNER}: host is assigned ${assignments.length} times`);
      if (assignments.length === 1 && !(last && ts.isExpressionStatement(last) && last.expression === assignments[0])) problems.push(`A4 ${RUNNER}: the host assignment is not the last statement of the constructor`);
      for (const assignment of assignments) {
        const entries = ts.isObjectLiteralExpression(assignment.right) ? assignment.right.properties : undefined;
        if (!entries) problems.push(`A4 ${RUNNER}: host is not assigned an object literal`);
        for (const entry of entries ?? []) {
          const key = nameOf(entry) ?? entry.getText(runner);
          const init = ts.isPropertyAssignment(entry) ? entry.initializer : undefined;
          const byReference = init !== undefined && thisMember(init) === key && expected.byReference.includes(key);
          const forwarded = init !== undefined ? forwardsTo(init) : undefined;
          if (!byReference && !(forwarded !== undefined && (forwarded === key || expected.callAlias[key] === forwarded))) problems.push(`A4 ${RUNNER}: host entry ${key} is neither ${key}: this.${key} for a key of BY_REFERENCE nor an arrow that passes its parameters to this.${expected.callAlias[key] ?? key}`);
        }
      }
    }
  }
  const host = sourceOf(HOST);
  if (host) {
    for (const stmt of host.statements) {
      if ((ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt)) && stmt.name.text === 'CardHost') {
        // Only the members written in CardHost can be checked: a heritage clause or a composed type is refused.
        const literal = ts.isInterfaceDeclaration(stmt) ? (stmt.heritageClauses ?? []).length === 0 : ts.isTypeLiteralNode(stmt.type);
        if (!literal) problems.push(`A4 ${HOST}: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked`);
        const typeMembers = ts.isInterfaceDeclaration(stmt) ? stmt.members : ts.isTypeLiteralNode(stmt.type) ? stmt.type.members : ts.factory.createNodeArray<ts.TypeElement>();
        for (const m of typeMembers) {
          if (unreadName(m)) problems.push(`A4 ${HOST}: CardHost declares a member whose computed name has no known text: ${m.name!.getText(host)}`);
          const name = nameOf(m);
          if (name !== undefined && expected.forbidden.includes(name)) problems.push(`A4 ${HOST}: CardHost declares ${name}, which FORBIDDEN names`);
        }
      }
      // A5: the host file holds only types.
      const typeOnly = (ts.isImportDeclaration(stmt) && stmt.importClause?.isTypeOnly === true) || ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt);
      if (!typeOnly) problems.push(`A5 ${HOST}: holds a statement that is not an import type, an interface or a type alias: ${stmt.getText(host).split('\n')[0]}`);
    }
  }

  const imports = new Map<string, ImportEdge[]>();
  for (const file of files.keys()) imports.set(file, importsOf(file, sourceOf(file)!));
  // A5: every import of the host file is an import type statement.
  for (const [file, edges] of imports) for (const edge of edges) if (edge.target === HOST && !edge.typeOnly) problems.push(`A5 ${file}: imports ${HOST} without import type`);

  // A6: the Deps types and the deps parameters.
  const fnsOf = new Map(family.map((file) => [file, topFunctions(sourceOf(file)!)] as const));
  /** Whether `file` declares `name` at its top level: a function, class, variable, type alias, interface or enum. */
  const declaredIn = (file: string, name: string): boolean =>
    sourceOf(file)?.statements.some((s) => declares(s, name) || ((ts.isTypeAliasDeclaration(s) || ts.isInterfaceDeclaration(s) || ts.isEnumDeclaration(s)) && s.name.text === name)) ?? false;
  /** The declaration, as `file#name`, that `file` exports as `name`, through export lists, re-exports and `export *`. */
  const resolveExport = (file: string, name: string, seen: Set<string> = new Set()): string | undefined => {
    if (seen.has(`${file}#${name}`)) return undefined;
    seen.add(`${file}#${name}`);
    const sf = sourceOf(file);
    if (!sf) return undefined;
    if (name === 'default') {
      for (const stmt of sf.statements) {
        const mods = modifiers(stmt);
        const declared = nameOf(stmt as { name?: ts.Node });
        if (mods.includes(ts.SyntaxKind.ExportKeyword) && mods.includes(ts.SyntaxKind.DefaultKeyword) && declared !== undefined) return `${file}#${declared}`;
        if (ts.isExportAssignment(stmt) && !stmt.isExportEquals && ts.isIdentifier(stmt.expression)) return resolveLocal(file, stmt.expression.text, seen);
      }
    } else if (declaredIn(file, name)) return `${file}#${name}`;
    for (const stmt of sf.statements) {
      if (!ts.isExportDeclaration(stmt)) continue;
      const spec = stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier) && stmt.moduleSpecifier.text.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(file), stmt.moduleSpecifier.text)) : undefined;
      const named = stmt.exportClause && ts.isNamedExports(stmt.exportClause) ? stmt.exportClause.elements : undefined;
      const hit = named?.find((e) => e.name.text === name);
      if (hit) return spec ? resolveExport(spec, (hit.propertyName ?? hit.name).text, seen) : stmt.moduleSpecifier ? undefined : resolveLocal(file, (hit.propertyName ?? hit.name).text, seen);
      if (!stmt.exportClause && spec) {
        const star = resolveExport(spec, name, seen);
        if (star) return star;
      }
    }
    return undefined;
  };
  /** The declaration, as `file#name`, that the top-level name `name` of `file` means: its own declaration, or an import followed to its declaration. */
  const resolveLocal = (file: string, name: string, seen: Set<string> = new Set()): string | undefined => {
    if (declaredIn(file, name)) return `${file}#${name}`;
    for (const edge of imports.get(file) ?? []) {
      const imported = edge.names.get(name);
      if (imported !== undefined) return resolveExport(edge.target, imported, seen);
    }
    return undefined;
  };
  const fnById = new Map<string, { file: string; name: string }>();
  for (const [file, fns] of fnsOf) for (const name of fns.keys()) fnById.set(`${file}#${name}`, { file, name });
  /**
   * The family function a call in `file` names: directly, through an import (default and re-exports followed) or through a
   * namespace import (`ns.f` or `ns['f']`). A local binding of the name hides the top-level one.
   */
  const callee = (file: string, call: ts.CallExpression): { file: string; name: string } | undefined => {
    const expr = call.expression;
    if ((ts.isPropertyAccessExpression(expr) || ts.isElementAccessExpression(expr)) && ts.isIdentifier(expr.expression)) {
      const ns = expr.expression.text;
      const member = ts.isPropertyAccessExpression(expr) ? expr.name.text : staticText(expr.argumentExpression);
      const edge = shadowed(call, ns) ? undefined : (imports.get(file) ?? []).find((e) => e.namespace === ns);
      const id = edge && member !== undefined ? resolveExport(edge.target, member) : undefined;
      return id === undefined ? undefined : fnById.get(id);
    }
    if (!ts.isIdentifier(expr) || shadowed(call, expr.text)) return undefined;
    const id = resolveLocal(file, expr.text);
    return id === undefined ? undefined : fnById.get(id);
  };
  const typeId = (file: string, name: string): string | undefined => resolveLocal(file, name);
  /** Whether `id` is a type alias `<Name>Deps` of a family file. */
  const depsType = (id: string | undefined): boolean => {
    if (id === undefined) return false;
    const [file, name] = id.split('#') as [string, string];
    return familyFile(file) && name.endsWith('Deps') && (sourceOf(file)?.statements.some((s) => ts.isTypeAliasDeclaration(s) && s.name.text === name) ?? false);
  };
  /** The Deps type the deps parameter of `fn` in `file` names, as `file#name`, when it is a plain type reference. */
  const paramType = (file: string, fn: ts.FunctionDeclaration): string | undefined => {
    const type = fn.parameters[0]?.type;
    return type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName) ? typeId(file, type.typeName.text) : undefined;
  };
  for (const [file, fns] of fnsOf) {
    for (const [name, fn] of fns) {
      if (takesDeps(fn) && !depsType(paramType(file, fn))) problems.push(`A6 ${file}: ${name} takes deps of type ${fn.parameters[0]?.type?.getText(sourceOf(file)) ?? 'none'}, which is not a Deps type of the family`);
    }
  }
  const needs = new Map<string, boolean>();
  for (const [file, fns] of fnsOf) for (const [name, fn] of fns) needs.set(`${file}#${name}`, depsReads(fn).size > 0);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [file, fns] of fnsOf) {
      for (const [name, fn] of fns) {
        if (needs.get(`${file}#${name}`)) continue;
        let reaches = false;
        walk(fn, (n) => {
          const target = ts.isCallExpression(n) ? callee(file, n) : undefined;
          if (target && needs.get(`${target.file}#${target.name}`)) reaches = true;
        });
        if (!reaches) continue;
        needs.set(`${file}#${name}`, true);
        changed = true;
      }
    }
  }
  for (const [file, names] of Object.entries(expected.moved)) {
    for (const name of names) {
      const fn = fnsOf.get(file)?.get(name);
      if (!fn) continue;
      const need = needs.get(`${file}#${name}`) ?? false;
      if (takesDeps(fn) && !need) problems.push(`A6 ${file}: ${name} takes deps and reaches no read of deps.<k>`);
      if (!takesDeps(fn) && need) problems.push(`A6 ${file}: ${name} takes no deps and reads deps.<k> or calls a family function that does`);
    }
  }
  for (const file of family) {
    const sf = sourceOf(file)!;
    const reads = depsReads(sf);
    // A read the rule cannot name (a spread, a destructuring, an alias, a key of unknown text) is refused.
    for (const use of otherDepsUses(sf)) problems.push(`A6 ${file}: deps is used other than as deps.<k> or as a call argument: ${use.getText(sf).split('\n')[0]}`);
    // The Deps types of the functions of other family files that this file calls with deps.
    const called = new Map<string, { fn: string; name: string }>();
    walk(sf, (n) => {
      if (!ts.isCallExpression(n)) return;
      const target = callee(file, n);
      const first = n.arguments[0];
      if (!target || target.file === file || !first || !ts.isIdentifier(first) || first.text !== 'deps') return;
      const id = paramType(target.file, fnsOf.get(target.file)!.get(target.name)!);
      if (id !== undefined && depsType(id)) called.set(id, { fn: target.name, name: id.split('#')[1]! });
    });
    for (const stmt of sf.statements) {
      // CardRunnerDeps is the constructor's configuration, not a Deps type of a moved function.
      if (ts.isInterfaceDeclaration(stmt) && stmt.name.text.endsWith('Deps') && !(file === RUNNER && stmt.name.text === 'CardRunnerDeps')) problems.push(`A6 ${file}: ${stmt.name.text} is an interface, not Pick<CardHost, K>`);
      if (!ts.isTypeAliasDeclaration(stmt) || !stmt.name.text.endsWith('Deps')) continue;
      const type = stmt.name.text;
      const parts = ts.isIntersectionTypeNode(stmt.type) ? [...stmt.type.types] : [stmt.type];
      // Pick is the standard utility type only when the file neither declares nor imports the name; CardHost is the host file's type.
      const hostArg = (t: ts.TypeNode | undefined) => t !== undefined && ts.isTypeReferenceNode(t) && ts.isIdentifier(t.typeName) && typeId(file, t.typeName.text) === `${HOST}#CardHost`;
      const isPick = (p: ts.TypeNode): p is ts.TypeReferenceNode => ts.isTypeReferenceNode(p) && ts.isIdentifier(p.typeName) && p.typeName.text === 'Pick' && resolveLocal(file, 'Pick') === undefined && hostArg(p.typeArguments?.[0]);
      const picks = parts.filter(isPick);
      const keyNode = picks[0]?.typeArguments?.[1];
      // `never` is the empty key set of a file that reads no member itself.
      const keyParts = keyNode === undefined || keyNode.kind === ts.SyntaxKind.NeverKeyword ? [] : ts.isUnionTypeNode(keyNode) ? [...keyNode.types] : [keyNode];
      const keys = keyParts.flatMap((k) => (ts.isLiteralTypeNode(k) && ts.isStringLiteral(k.literal) ? [k.literal.text] : []));
      if (picks.length !== 1 || keys.length !== keyParts.length) {
        problems.push(`A6 ${file}: ${type} is not Pick<CardHost, K>, alone or intersected with other Deps types`);
        continue;
      }
      for (const key of keys) if (!reads.has(key)) problems.push(`A6 ${file}: ${type} picks ${key}, which the file never reads as deps.${key}`);
      for (const key of reads) if (!keys.includes(key)) problems.push(`A6 ${file}: the file reads deps.${key}, which ${type} does not pick`);
      // Intersected types compare by the declaration they name, so an import under another name is the same type.
      const seen = new Set<string>();
      for (const part of parts) {
        if (isPick(part)) continue;
        const name = part.getText(sf);
        const id = ts.isTypeReferenceNode(part) && ts.isIdentifier(part.typeName) ? typeId(file, part.typeName.text) : undefined;
        if (!depsType(id)) problems.push(`A6 ${file}: ${type} intersects ${name}, which is not a Deps type of the family`);
        else if (seen.has(id!)) problems.push(`A6 ${file}: ${type} intersects ${name} twice`);
        else if (!called.has(id!)) problems.push(`A6 ${file}: ${type} intersects ${name}, the Deps type of no function the file calls with deps`);
        if (id !== undefined) seen.add(id);
      }
      for (const [id, { fn, name }] of called) if (!seen.has(id)) problems.push(`A6 ${file}: ${type} lacks the intersection with ${name}, the Deps type of ${fn} that the file calls with deps`);
    }
  }

  // A7: no value import of card-runner.ts but its own, and no cycle of value imports in the family.
  const graph = new Map(family.map((file) => [file, [...new Set((imports.get(file) ?? []).filter((e) => e.value && familyFile(e.target) && files.has(e.target)).map((e) => e.target))]] as const));
  for (const [file, targets] of graph) if (file !== RUNNER && targets.includes(RUNNER)) problems.push(`A7 ${file}: imports a value from ${RUNNER}`);
  const reach = (from: string, to: string): boolean => {
    const seen = new Set<string>();
    const stack = [...(graph.get(from) ?? [])];
    while (stack.length > 0) {
      const at = stack.pop()!;
      if (at === to) return true;
      if (seen.has(at)) continue;
      seen.add(at);
      stack.push(...(graph.get(at) ?? []));
    }
    return false;
  };
  const cycles = new Set<string>();
  for (const file of family) {
    if (!reach(file, file)) continue;
    const members = family.filter((other) => reach(file, other) && reach(other, file));
    cycles.add(members.join(', '));
  }
  for (const cycle of cycles) problems.push(`A7 ${cycle}: the value imports of these files form a cycle`);

  // A8: the line limit of the files directly under src/loop/.
  for (const file of [...files.keys()].filter(loopFile).sort()) {
    const lines = lineCount(files.get(file)!);
    if (lines > LIMIT && !expected.overLimit.includes(file)) problems.push(`A8 ${file}: ${lines} lines, above ${LIMIT}, and OVER_LIMIT does not name it`);
  }
  for (const file of expected.overLimit) {
    const lines = lineCount(files.get(file) ?? '');
    if (lines <= LIMIT) problems.push(`A8 ${file}: named by OVER_LIMIT, but ${lines} lines, not above ${LIMIT}`);
  }
  return problems;
}
