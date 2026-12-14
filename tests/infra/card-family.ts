// Card T1-RUNNER-SPLIT-PINS: the card runner may be split over several src/loop/card-*.ts files. A test that reads the
// source text of the card runner reads every one of them, so its assertion follows code that moves between them.
// Card T1-RUNNER-SPLIT-FAMILY: familyProblems checks the rules A1 to A9 of the family on the source text of src/loop/. The
// rules A2 to A7 hold on the supported syntax S1 to S8 only; each construct of a family file outside it is refused (A0).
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
/** Rule A9 (card T1-RUNNER-SPLIT-BYTES): the UTF-8 bytes a family file may hold, a measured guard against the Read tool's cap of 25000 tokens a call. */
const BYTE_LIMIT = 53000;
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
/** The member of `this` that `node` names: `this.k` (S6 refuses every other form). */
const thisMember = (node: ts.Node): string | undefined => (ts.isPropertyAccessExpression(node) && isThis(node.expression) ? node.name.text : undefined);
/** The name of a declaration or member written as an identifier, a string or a number; S7 refuses a computed name. */
const nameOf = (node: { name?: ts.Node }): string | undefined => {
  const name = node.name;
  return name && (ts.isIdentifier(name) || ts.isPrivateIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) ? name.text : undefined;
};
/** The names a binding declares, through object and array patterns. */
const bindingNames = (name: ts.BindingName): string[] => (ts.isIdentifier(name) ? [name.text] : name.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : bindingNames(e.name))));
const specifierOf = (stmt: ts.Statement): string | undefined =>
  (ts.isImportDeclaration(stmt) || ts.isExportDeclaration(stmt)) && stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : undefined;
const resolveSpec = (file: string, spec: string) => path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));

/** The names a file declares at its top level: functions, classes, variables, type aliases, interfaces and enums. */
function topDeclared(sf: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const stmt of sf.statements) {
    if (ts.isVariableStatement(stmt)) for (const d of stmt.declarationList.declarations) bindingNames(d.name).forEach((n) => names.add(n));
    else if ((ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt) || ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt) || ts.isEnumDeclaration(stmt)) && stmt.name) names.add(stmt.name.text);
  }
  return names;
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
  /** False only for an `import type` or `export type` statement: under verbatimModuleSyntax every other one loads the target. */
  value: boolean;
  /** Local name to the name the target declares, for each named element (S2: no default or namespace binding). */
  names: Map<string, string>;
}

/** The import and export-from declarations of a module with a relative specifier (S1: the only links between modules). */
function importsOf(file: string, sf: ts.SourceFile): ImportEdge[] {
  const edges: ImportEdge[] = [];
  for (const stmt of sf.statements) {
    const spec = specifierOf(stmt);
    if (spec === undefined || !spec.startsWith('.')) continue;
    const names = new Map<string, string>();
    if (ts.isImportDeclaration(stmt)) {
      const bindings = stmt.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) for (const e of bindings.elements) names.set(e.name.text, (e.propertyName ?? e.name).text);
      edges.push({ target: resolveSpec(file, spec), value: !stmt.importClause?.isTypeOnly, names });
    } else if (ts.isExportDeclaration(stmt)) edges.push({ target: resolveSpec(file, spec), value: !stmt.isTypeOnly, names });
  }
  return edges;
}

/** Whether `node` is an identifier in the position of a member or key name, not a reference to a binding. */
function memberName(node: ts.Identifier): boolean {
  const p = node.parent;
  if (ts.isPropertyAccessExpression(p)) return p.name === node;
  if (ts.isQualifiedName(p)) return p.right === node;
  if (ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p) || ts.isMethodSignature(p) || ts.isGetAccessor(p) || ts.isSetAccessor(p) || ts.isEnumMember(p)) return p.name === node;
  if (ts.isImportSpecifier(p) || ts.isExportSpecifier(p) || ts.isBindingElement(p)) return p.propertyName === node;
  return false;
}

/** The declarations below the top level of a file that bind a name: variables, parameters, functions, classes, type parameters, types. */
function innerBinding(node: ts.Node): ts.Identifier | undefined {
  if (!node.parent || ts.isSourceFile(node.parent)) return undefined;
  if ((ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) && ts.isIdentifier(node.name)) return ts.isVariableStatement(node.parent.parent) && ts.isSourceFile(node.parent.parent.parent) ? undefined : node.name;
  if ((ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isClassLike(node) || ts.isTypeParameterDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isEnumDeclaration(node)) && node.name && ts.isIdentifier(node.name)) return node.name;
  return undefined;
}

/** Whether `node` declares at the top level of its file a name with the `export` modifier. */
const exportsDeclared = (sf: ts.SourceFile, name: string): boolean => sf.statements.some((s) => modifiers(s).includes(ts.SyntaxKind.ExportKeyword) && topDeclared({ statements: [s] } as unknown as ts.SourceFile).has(name));
const isDepsName = (name: string) => name.endsWith('Deps') && name !== 'CardRunnerDeps';
const isDepsAlias = (node: ts.Node): node is ts.TypeAliasDeclaration => ts.isTypeAliasDeclaration(node) && isDepsName(node.name.text) && ts.isSourceFile(node.parent);

/**
 * The constructs of a family file outside the supported syntax S1 to S8 of card T1-RUNNER-SPLIT-FAMILY, one text each. `fns` maps
 * each name the file binds to a family function (its top-level functions and named imports of one) to that function.
 */
function unsupported(file: string, sf: ts.SourceFile, sources: ReadonlyMap<string, ts.SourceFile>, fns: ReadonlyMap<string, ts.FunctionDeclaration>): string[] {
  const out: string[] = [];
  const refuse = (node: ts.Node, what: string) => out.push(`A0 ${file}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}: ${what} is outside the supported syntax: ${node.getText(sf).split('\n')[0]!.slice(0, 80)}`);
  /** Whether `call` calls by its name a family function whose first parameter is deps (S5, S6). */
  const callsDepsTaker = (call: ts.Node): boolean => ts.isCallExpression(call) && ts.isIdentifier(call.expression) && fns.get(call.expression.text)?.parameters[0]?.name.getText() === 'deps';
  for (const stmt of sf.statements) {
    // S1: modules link only through import and export declarations with a string specifier.
    if (ts.isImportEqualsDeclaration(stmt) || ts.isExportAssignment(stmt) || ts.isModuleDeclaration(stmt) || ts.isNamespaceExportDeclaration(stmt)) refuse(stmt, 'an import =, export =, export default or a namespace, module or global declaration');
    if (modifiers(stmt).includes(ts.SyntaxKind.DefaultKeyword)) refuse(stmt, 'a default export');
    // S4: a top-level function declaration has a body.
    if (ts.isFunctionDeclaration(stmt) && !stmt.body) refuse(stmt, 'a function declaration without a body (an overload signature or declare function)');
    if (ts.isExportDeclaration(stmt) && (!stmt.exportClause || ts.isNamespaceExport(stmt.exportClause))) refuse(stmt, 'an export *');
    // S1: a specifier is node:<name>, or a relative path to a .ts file; one directly under src/loop/ names a file of the map, case included.
    const spec = specifierOf(stmt);
    const relative = spec !== undefined && /^\.\.?\/[^?#\\:]*\.ts$/.test(spec) && !spec.includes('//');
    const target = relative ? resolveSpec(file, spec!) : undefined;
    if (spec !== undefined && !relative && !/^node:[a-z_/]+$/.test(spec)) refuse(stmt, 'a module specifier that is neither node:<name> nor a relative path to a .ts file');
    if (target !== undefined && loopFile(target) && !sources.has(target)) refuse(stmt, `a specifier of ${target}, which is not a file of src/loop/`);
    // S2: an import of a family file is a list of named elements, each a declaration that file exports with the export modifier.
    if (target === undefined || !familyFile(target)) continue;
    const clause = ts.isImportDeclaration(stmt) ? stmt.importClause : undefined;
    if (ts.isImportDeclaration(stmt) && (!clause || clause.name || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings) || clause.namedBindings.elements.length === 0)) refuse(stmt, 'an import of a family file that is not a list of named elements');
    const elements = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings.elements : ts.isExportDeclaration(stmt) && stmt.exportClause && ts.isNamedExports(stmt.exportClause) ? stmt.exportClause.elements : [];
    const targetSf = sources.get(target);
    for (const e of elements) if (targetSf && !exportsDeclared(targetSf, (e.propertyName ?? e.name).text)) refuse(e, `a name that ${target} does not declare with export`);
  }
  const cls = file !== RUNNER ? undefined : sf.statements.find((s): s is ts.ClassDeclaration => ts.isClassDeclaration(s) && s.name?.text === 'CardRunner');
  // S6: card-runner.ts declares CardRunner once, as a class declaration with no heritage clause.
  if (file === RUNNER && !cls) refuse(sf.statements.find((s) => topDeclared({ statements: [s] } as unknown as ts.SourceFile).has('CardRunner')) ?? sf, 'a card-runner.ts with no class declaration CardRunner');
  if (cls?.heritageClauses?.length) refuse(cls, 'a heritage clause of CardRunner');
  for (const s of sf.statements) if (cls && s !== cls && topDeclared({ statements: [s] } as unknown as ts.SourceFile).has('CardRunner')) refuse(s, 'a second declaration of CardRunner');
  const ctor = cls?.members.find((m): m is ts.ConstructorDeclaration => ts.isConstructorDeclaration(m) && m.body !== undefined);
  const hostStatement = ctor?.body?.statements.at(-1);
  walk(sf, (n) => {
    // S1: no import(), import('...') type, import.meta or require.
    if ((ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) || ts.isImportTypeNode(n) || (ts.isMetaProperty(n) && n.keywordToken === ts.SyntaxKind.ImportKeyword) || (ts.isIdentifier(n) && n.text === 'require' && !memberName(n))) refuse(n, 'an import(), import type node, import.meta or require');
    // S1: a namespace or module declaration below the top level, each one (the statement loop refuses the top-level one).
    if (ts.isModuleDeclaration(n) && !ts.isSourceFile(n.parent)) refuse(n, 'an import =, export =, export default or a namespace, module or global declaration');
    // S7: no computed property name.
    if (ts.isComputedPropertyName(n)) refuse(n, 'a computed property name');
    // S3: no declaration below the top level binds the name of a family function the file binds.
    const inner = innerBinding(n);
    if (inner && fns.has(inner.text)) refuse(n, `a nested declaration of ${inner.text}`);
    if (!ts.isIdentifier(n)) return;
    const p = n.parent;
    // S8: Pick, CardHost and the Deps types appear only in the places of rule S8.
    if (n.text === 'Pick' || n.text === 'CardHost' || isDepsName(n.text)) {
      const ref = ts.isTypeReferenceNode(p) && p.typeName === n && !(n.text !== 'Pick' && p.typeArguments);
      const inAlias = ref && (isDepsAlias(p.parent) || (ts.isIntersectionTypeNode(p.parent) && isDepsAlias(p.parent.parent)));
      const element = (ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) && !p.propertyName;
      const places =
        n.text === 'Pick' ? inAlias && (p as ts.TypeReferenceNode).typeArguments?.length === 2 && hostRef((p as ts.TypeReferenceNode).typeArguments![0]!)
        : n.text === 'CardHost' ? (ref && ts.isTypeReferenceNode(p.parent) && p.parent.typeArguments?.[0] === p && inAliasPick(p.parent)) || (ref && ts.isPropertyDeclaration(p.parent) && p.parent.parent === cls && nameOf(p.parent) === 'host') || (element && ts.isImportSpecifier(p) && ts.isStringLiteral(p.parent.parent.parent.moduleSpecifier) && resolveSpec(file, p.parent.parent.parent.moduleSpecifier.text) === HOST) || (file === HOST && ts.isInterfaceDeclaration(p) && p.name === n)
        : (isDepsAlias(p) && p.name === n) || element || (inAlias && ts.isIntersectionTypeNode(p.parent)) || (ref && ts.isParameter(p.parent) && p.parent.type === p && p.parent.name.getText() === 'deps');
      if (!places) refuse(p, `a use of ${n.text} outside the places of rule S8`);
    }
    if (memberName(n) || (innerBinding(p) === n && fns.has(n.text))) return;
    // S4: a family function is named only by its declaration, an import or export element, a call without ?. or typeof.
    if (fns.has(n.text)) {
      const allowed = ((ts.isFunctionDeclaration(p) && ts.isSourceFile(p.parent)) || ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) ? p.name === n : (ts.isCallExpression(p) && p.expression === n && !p.questionDotToken) || ts.isTypeQueryNode(p);
      if (!allowed) refuse(p, `a use of the family function ${n.text} other than a call`);
    }
    // S5: deps is the first parameter of a top-level function or of the constructor, deps.<k>, or the first argument of a call of a family function that takes deps.
    if (n.text === 'deps') {
      const fn = ts.isParameter(p) && p.name === n ? p.parent : undefined;
      const param = fn !== undefined && fn.parameters[0] === p && ((ts.isFunctionDeclaration(fn) && ts.isSourceFile(fn.parent)) || (ts.isConstructorDeclaration(fn) && fn.parent === cls));
      const read = ts.isPropertyAccessExpression(p) && p.expression === n && !p.questionDotToken && !written(p);
      if (!param && !read && !(callsDepsTaker(p) && (p as ts.CallExpression).arguments[0] === n)) refuse(p, 'a use of deps other than a read deps.<k> or the first argument of a call of a family function that takes deps');
    }
  });
  // S6: in CardRunner, this is only this.<k>; no function or class of its own this; this.host is assigned last in the constructor or passed first.
  if (cls) walk(cls, (n) => {
    if (n !== cls && (ts.isFunctionExpression(n) || ts.isFunctionDeclaration(n) || ts.isClassLike(n) || ts.isClassStaticBlockDeclaration(n) || ((ts.isMethodDeclaration(n) || ts.isAccessor(n)) && ts.isObjectLiteralExpression(n.parent)))) refuse(n, 'a function, class, static block or object literal method with its own this in CardRunner');
    if (ts.isParameter(n) && ts.isConstructorDeclaration(n.parent) && modifiers(n).length > 0) refuse(n, 'a parameter property of CardRunner');
    if (ts.isThisTypeNode(n) || (ts.isParameter(n) && ts.isIdentifier(n.name) && n.name.text === 'this')) refuse(n, 'a use of this other than this.<k>');
    if (!isThis(n)) return;
    const p = n.parent;
    if (!(ts.isPropertyAccessExpression(p) && p.expression === n && !p.questionDotToken)) return refuse(p, 'a use of this other than this.<k>');
    if (p.name.text !== 'host') return;
    const assigned = ts.isBinaryExpression(p.parent) && p.parent.left === p && p.parent.operatorToken.kind === ts.SyntaxKind.EqualsToken && hostStatement !== undefined && ts.isExpressionStatement(hostStatement) && hostStatement.expression === p.parent;
    const passed = callsDepsTaker(p.parent) && (p.parent as ts.CallExpression).arguments[0] === p;
    if (!assigned && !passed) refuse(p.parent, 'a use of this.host other than the last statement of the constructor or the first argument of a call of a family function that takes deps');
  });
  return out;
}
/** Whether `node` is written: an assignment target, also through `!`, `as`, `<T>`, `satisfies`, parentheses or a destructuring pattern, an operand of ++, -- or delete, or a for-in or for-of target. */
function written(node: ts.Node): boolean {
  let n = node;
  while (ts.isParenthesizedExpression(n.parent) || ts.isNonNullExpression(n.parent) || ts.isAsExpression(n.parent) || ts.isTypeAssertionExpression(n.parent) || ts.isSatisfiesExpression(n.parent) || ts.isArrayLiteralExpression(n.parent) || ts.isObjectLiteralExpression(n.parent) || ts.isSpreadElement(n.parent) || ts.isSpreadAssignment(n.parent) || (ts.isPropertyAssignment(n.parent) && n.parent.initializer === n)) n = n.parent;
  const p = n.parent;
  if (ts.isBinaryExpression(p)) return p.left === n && p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
  if (ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) return p.operator === ts.SyntaxKind.PlusPlusToken || p.operator === ts.SyntaxKind.MinusMinusToken;
  return ts.isDeleteExpression(p) || ((ts.isForOfStatement(p) || ts.isForInStatement(p)) && p.initializer === n);
}
/** Whether `node` is the type reference `CardHost` (S8: the first type argument of each Pick). */
const hostRef = (node: ts.TypeNode): boolean => ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName) && node.typeName.text === 'CardHost' && !node.typeArguments;
/** Whether `ref` is a `Pick<...>` in the body or the intersection of a top-level Deps type alias. */
function inAliasPick(ref: ts.TypeReferenceNode): boolean {
  return ts.isIdentifier(ref.typeName) && ref.typeName.text === 'Pick' && (isDepsAlias(ref.parent) || (ts.isIntersectionTypeNode(ref.parent) && isDepsAlias(ref.parent.parent)));
}

const topFunctions = (sf: ts.SourceFile): Map<string, ts.FunctionDeclaration> => {
  const map = new Map<string, ts.FunctionDeclaration>();
  for (const stmt of sf.statements) if (ts.isFunctionDeclaration(stmt) && stmt.name && stmt.body) map.set(stmt.name.text, stmt);
  return map;
};

/** The members read as `deps.<k>` under `node` (S5: the only read of deps). */
function depsReads(node: ts.Node): Set<string> {
  const reads = new Set<string>();
  walk(node, (n) => {
    if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'deps') reads.add(n.name.text);
  });
  return reads;
}

const takesDeps = (fn: ts.FunctionDeclaration) => {
  const first = fn.parameters[0];
  return first !== undefined && ts.isIdentifier(first.name) && first.name.text === 'deps';
};

/** Whether `init` is an arrow `(p...) => this.<m>(p...)` that passes its own parameters in order. */
function forwardsTo(init: ts.Expression): string | undefined {
  if (!ts.isArrowFunction(init) || !ts.isCallExpression(init.body) || init.modifiers?.length || init.body.questionDotToken) return undefined;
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

/** One problem text for each broken rule A0 to A9 of card T1-RUNNER-SPLIT-FAMILY (A9: card T1-RUNNER-SPLIT-BYTES), for the files of `files` (repository path to source text). */
export function familyProblems(files: ReadonlyMap<string, string>, expected: FamilyLists): string[] {
  const problems: string[] = [];
  const sources = new Map([...files].map(([file, text]) => [file, ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)] as const));
  const sourceOf = (file: string) => sources.get(file);
  const family = [...files.keys()].filter(familyFile).sort();
  const imports = new Map([...sources].map(([file, sf]) => [file, importsOf(file, sf)] as const));
  const fnsOf = new Map(family.map((file) => [file, topFunctions(sourceOf(file)!)] as const));
  /** The family function a name of `file` is bound to at the top level, as `file#name`: its own function or a named import of one. */
  const fnBinding = (file: string, name: string): string | undefined => {
    if (fnsOf.get(file)?.has(name)) return `${file}#${name}`;
    for (const edge of imports.get(file) ?? []) {
      const imported = edge.names.get(name);
      if (imported !== undefined && fnsOf.get(edge.target)?.has(imported)) return `${edge.target}#${imported}`;
    }
    return undefined;
  };
  /** The declaration a type name of `file` means, as `file#name`: its own top-level declaration or a named import of a family file. */
  const typeBinding = (file: string, name: string): string | undefined => {
    if (sourceOf(file) && topDeclared(sourceOf(file)!).has(name)) return `${file}#${name}`;
    for (const edge of imports.get(file) ?? []) {
      const imported = edge.names.get(name);
      if (imported !== undefined) return `${edge.target}#${imported}`;
    }
    return undefined;
  };
  const depsAliases = (file: string): ts.TypeAliasDeclaration[] => [...(sourceOf(file)?.statements ?? [])].filter(isDepsAlias);
  const isDepsType = (id: string | undefined): boolean => {
    if (id === undefined) return false;
    const [file, name] = id.split('#') as [string, string];
    return familyFile(file) && depsAliases(file).some((s) => s.name.text === name);
  };

  // A0: each family file holds only the supported syntax.
  for (const file of family) {
    const sf = sourceOf(file)!;
    const fns = new Map<string, ts.FunctionDeclaration>([...(fnsOf.get(file) ?? [])]);
    for (const edge of imports.get(file) ?? []) for (const [local, name] of edge.names) if (fnsOf.get(edge.target)?.has(name)) fns.set(local, fnsOf.get(edge.target)!.get(name)!);
    problems.push(...unsupported(file, sf, sources, fns));
  }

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
  for (const [file, names] of Object.entries(expected.moved)) {
    for (const name of names) {
      if (!fnsOf.get(file)?.has(name)) problems.push(`A3 ${file}: ${name} is not a top-level function of the file`);
      if (members.has(name) && !expected.delegates.includes(name)) problems.push(`A3 ${RUNNER}: the class still declares ${name}, which DELEGATES does not name`);
    }
  }

  // A4: the host field, its one assignment and its entries; the members of CardHost. S6 leaves this.host = in one place only.
  if (cls) {
    const hostMembers = cls.members.filter((m) => nameOf(m) === 'host');
    const field = hostMembers.find((m): m is ts.PropertyDeclaration => ts.isPropertyDeclaration(m));
    const ctor = cls.members.find((m): m is ts.ConstructorDeclaration => ts.isConstructorDeclaration(m) && m.body !== undefined);
    const last = ctor?.body?.statements.at(-1);
    const assignment = last && ts.isExpressionStatement(last) && ts.isBinaryExpression(last.expression) && thisMember(last.expression.left) === 'host' ? last.expression : undefined;
    if (!files.has(HOST)) {
      if (hostMembers.length > 0) problems.push(`A4 ${RUNNER}: the class declares a member host while ${HOST} is absent`);
      if (assignment) problems.push(`A4 ${RUNNER}: the class assigns this.host while ${HOST} is absent`);
    } else {
      const mods = field ? modifiers(field) : [];
      if (hostMembers.length !== 1 || !field || !mods.includes(ts.SyntaxKind.PrivateKeyword) || !mods.includes(ts.SyntaxKind.ReadonlyKeyword) || field.type?.getText(runner) !== 'CardHost') problems.push(`A4 ${RUNNER}: host is not declared once, as private readonly host: CardHost`);
      if (field?.initializer) problems.push(`A4 ${RUNNER}: the field host has an initializer`);
      if (!assignment) problems.push(`A4 ${RUNNER}: the last statement of the constructor does not assign this.host`);
      const entries = assignment && ts.isObjectLiteralExpression(assignment.right) ? assignment.right.properties : undefined;
      if (assignment && !entries) problems.push(`A4 ${RUNNER}: host is not assigned an object literal`);
      for (const entry of entries ?? []) {
        const key = nameOf(entry) ?? entry.getText(runner);
        const init = ts.isPropertyAssignment(entry) ? entry.initializer : undefined;
        const byReference = init !== undefined && thisMember(init) === key && expected.byReference.includes(key);
        const forwarded = init !== undefined ? forwardsTo(init) : undefined;
        if (!byReference && !(forwarded !== undefined && (forwarded === key || expected.callAlias[key] === forwarded))) problems.push(`A4 ${RUNNER}: host entry ${key} is neither ${key}: this.${key} for a key of BY_REFERENCE nor an arrow that passes its parameters to this.${expected.callAlias[key] ?? key}`);
      }
    }
  }
  const host = sourceOf(HOST);
  if (host) {
    const cardHosts = host.statements.filter((s) => (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) && s.name.text === 'CardHost');
    if (cardHosts.length !== 1) problems.push(`A4 ${HOST}: declares CardHost ${cardHosts.length} times, not once`);
    for (const stmt of host.statements) {
      if (cardHosts.includes(stmt)) {
        // Only the members written in CardHost can be checked: an interface with heritage clauses or type parameters, or a type alias, is refused.
        const literal = ts.isInterfaceDeclaration(stmt) && !stmt.heritageClauses?.length && !stmt.typeParameters?.length ? stmt : undefined;
        if (!literal) problems.push(`A4 ${HOST}: CardHost is not an interface without heritage clauses or type parameters, so its keys cannot be checked`);
        for (const m of literal?.members ?? []) {
          const name = ts.isPropertySignature(m) || ts.isMethodSignature(m) ? nameOf(m) : undefined;
          if (name === undefined) problems.push(`A4 ${HOST}: CardHost holds a member that is not a property or method with a name: ${m.getText(host).split('\n')[0]}`);
          else if (expected.forbidden.includes(name)) problems.push(`A4 ${HOST}: CardHost declares ${name}, which FORBIDDEN names`);
        }
      }
      // A5: the host file holds only types.
      const typeOnly = (ts.isImportDeclaration(stmt) && stmt.importClause?.isTypeOnly === true) || ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt);
      if (!typeOnly) problems.push(`A5 ${HOST}: holds a statement that is not an import type, an interface or a type alias: ${stmt.getText(host).split('\n')[0]}`);
    }
  }

  // A5: every import of the host file is an import type statement.
  for (const [file, edges] of imports) for (const edge of edges) if (edge.target === HOST && edge.value) problems.push(`A5 ${file}: imports or re-exports ${HOST} without import type or export type`);
  // A5: no file outside the family imports the host file by import() or an import type node (A0 refuses both in a family file).
  const unwrap = (e: ts.Node): ts.Node => (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isNonNullExpression(e) || ts.isTypeAssertionExpression(e) ? unwrap(e.expression) : e);
  for (const [file, sf] of sources) {
    if (familyFile(file)) continue;
    walk(sf, (n) => {
      const arg = ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword ? n.arguments[0] : ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) ? n.argument.literal : undefined;
      const spec = arg && unwrap(arg);
      // A relative specifier only, as importsOf reads: a bare one names a package.
      if (spec && ts.isStringLiteralLike(spec) && spec.text.startsWith('.') && resolveSpec(file, spec.text) === HOST) problems.push(`A5 ${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}: imports ${HOST} by import(), not by an import type statement: ${n.getText(sf).slice(0, 80)}`);
    });
  }

  // A6: the Deps types and the deps parameters. S2 to S5 make each name below one top-level binding, so no scope is read.
  const paramType = (file: string, fn: ts.FunctionDeclaration): string | undefined => {
    const type = fn.parameters[0]?.type;
    return type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName) && !type.typeArguments ? typeBinding(file, type.typeName.text) : undefined;
  };
  for (const [file, fns] of fnsOf) {
    const own = depsAliases(file);
    if (own.length > 1) problems.push(`A6 ${file}: declares ${own.length} Deps types, not one`);
    for (const [name, fn] of fns) {
      if (takesDeps(fn) && !(own.length === 1 && paramType(file, fn) === `${file}#${own[0]!.name.text}`)) problems.push(`A6 ${file}: ${name} takes deps of type ${fn.parameters[0]?.type?.getText(sourceOf(file)) ?? 'none'}, which is not the Deps type of its file`);
    }
  }
  const calls = (file: string, node: ts.Node, visit: (target: string, call: ts.CallExpression) => void) =>
    walk(node, (n) => {
      const target = ts.isCallExpression(n) && ts.isIdentifier(n.expression) ? fnBinding(file, n.expression.text) : undefined;
      if (target) visit(target, n as ts.CallExpression);
    });
  const needs = new Map<string, boolean>();
  for (const [file, fns] of fnsOf) for (const [name, fn] of fns) needs.set(`${file}#${name}`, depsReads(fn).size > 0);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [file, fns] of fnsOf) {
      for (const [name, fn] of fns) {
        if (needs.get(`${file}#${name}`)) continue;
        let reaches = false;
        calls(file, fn, (target) => (reaches ||= needs.get(target) === true));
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
    // The Deps types of the functions of other family files that this file calls with deps.
    const called = new Map<string, string>();
    calls(file, sf, (target, call) => {
      const [targetFile, targetName] = target.split('#') as [string, string];
      const first = call.arguments[0];
      if (targetFile === file || !first || !ts.isIdentifier(first) || first.text !== 'deps') return;
      const id = paramType(targetFile, fnsOf.get(targetFile)!.get(targetName)!);
      if (isDepsType(id)) called.set(id!, targetName);
    });
    for (const stmt of sf.statements) {
      // CardRunnerDeps is the constructor's configuration, not a Deps name, in any file.
      if (ts.isInterfaceDeclaration(stmt) && isDepsName(stmt.name.text)) problems.push(`A6 ${file}: ${stmt.name.text} is an interface, not Pick<CardHost, K>`);
    }
    for (const stmt of depsAliases(file)) {
      const type = stmt.name.text;
      const parts = ts.isIntersectionTypeNode(stmt.type) ? [...stmt.type.types] : [stmt.type];
      // S3 leaves Pick the standard utility type; CardHost is the host file's type.
      const isPick = (p: ts.TypeNode): p is ts.TypeReferenceNode =>
        ts.isTypeReferenceNode(p) && ts.isIdentifier(p.typeName) && p.typeName.text === 'Pick' && p.typeArguments?.length === 2 && ts.isTypeReferenceNode(p.typeArguments[0]!) && ts.isIdentifier(p.typeArguments[0].typeName) && typeBinding(file, p.typeArguments[0].typeName.text) === `${HOST}#CardHost`;
      const picks = parts.filter(isPick);
      const keyNode = picks[0]?.typeArguments?.[1];
      // `never` is the empty key set of a file that reads no member itself.
      const keyParts = keyNode === undefined || keyNode.kind === ts.SyntaxKind.NeverKeyword ? [] : ts.isUnionTypeNode(keyNode) ? [...keyNode.types] : [keyNode];
      const keys = keyParts.flatMap((k) => (ts.isLiteralTypeNode(k) && ts.isStringLiteral(k.literal) ? [k.literal.text] : []));
      if (stmt.typeParameters?.length || picks.length !== 1 || keys.length !== keyParts.length) {
        problems.push(`A6 ${file}: ${type} is not Pick<CardHost, K>, alone or intersected with other Deps types`);
        continue;
      }
      for (const key of keys) if (!reads.has(key)) problems.push(`A6 ${file}: ${type} picks ${key}, which the file never reads as deps.${key}`);
      for (const key of reads) if (!keys.includes(key)) problems.push(`A6 ${file}: the file reads deps.${key}, which ${type} does not pick`);
      const seen = new Set<string>();
      for (const part of parts) {
        if (isPick(part)) continue;
        const name = part.getText(sf);
        const id = ts.isTypeReferenceNode(part) && ts.isIdentifier(part.typeName) && !part.typeArguments ? typeBinding(file, part.typeName.text) : undefined;
        if (!isDepsType(id) || id === `${file}#${type}`) problems.push(`A6 ${file}: ${type} intersects ${name}, which is not a Deps type of another family file`);
        else if (seen.has(id!)) problems.push(`A6 ${file}: ${type} intersects ${name} twice`);
        else if (!called.has(id!)) problems.push(`A6 ${file}: ${type} intersects ${name}, the Deps type of no function the file calls with deps`);
        if (id !== undefined) seen.add(id);
      }
      for (const [id, fn] of called) if (!seen.has(id)) problems.push(`A6 ${file}: ${type} lacks the intersection with ${id.split('#')[1]}, the Deps type of ${fn} that the file calls with deps`);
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
    cycles.add(family.filter((other) => reach(file, other) && reach(other, file)).join(', '));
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

  // A9: the byte limit of the family files, with no exception list.
  for (const file of family) {
    const bytes = Buffer.byteLength(files.get(file)!, 'utf8');
    if (bytes > BYTE_LIMIT) problems.push(`A9 ${file}: ${bytes} bytes, above ${BYTE_LIMIT}`);
  }
  return problems;
}
