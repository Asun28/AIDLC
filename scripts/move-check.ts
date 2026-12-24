// Card T1-RUNNER-SPLIT-CHECK: the move check. It compares the class members and top-level declarations of a file family
// at two commits and fails on any change that is not a declared move.
//
// Usage: node scripts/move-check.ts --base-ref <ref> --prefix <path prefix> --class <name> [--host <field>]
//          [--move <file>:<member>,<member>]... [--move-top <file>:<name>,<name>]... [--new <name>,<name>] [--changed <name>,<name>]
//          [--call-alias <key>=<member>,<key>=<member>]
// The base is the merge base of HEAD and <ref>; the head is the working tree. The family is each `.ts` file whose path,
// relative to the repository root, starts with the prefix. Exit 0: no failure; 1: a failure; 2: a usage or git error.
//
// A unit is a member of the class, the class header, or another top-level declaration but an import or an export
// declaration. Each unit is read from its syntax tree in a canonical form: a comment is one token with each line trimmed; a free
// identifier reads as `import:<module>#<export>` or `fam:<name>`; `deps.<x>` reads as `this.<x>` where `deps` is the first
// parameter of a function; a call of a family function, with `deps` or `this.<host>` as first argument or neither, reads as
// `this.<f>(`; the first parameter `deps` and the modifier `export` are left out; a call `deps.<key>(` of a call alias reads as
// `this.<member>(`. Card T1-RUNNER-SPLIT-CHECK-HOST: a moved member that is not `private` keeps a delegate in the class,
// and with a host the constructor may only append the host assignment.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

/** A map from file path, relative to the repository root with `/` separators, to source text. */
export type Files = Readonly<Record<string, string>>;

export interface MoveOptions {
  /** The class whose members and header are units. */
  className: string;
  /** The field `f(this.<host>, a)` passes; such a call reads as `this.f(a)`. */
  host?: string;
  /** Each class member that becomes a top-level function, and the head file that holds it. */
  move?: Readonly<Record<string, string>>;
  /** Each top-level declaration that moves to another file, and the head file that holds it. */
  moveTop?: Readonly<Record<string, string>>;
  /** The units the head adds: `<Class>.<member>` or `<name>`. */
  new?: readonly string[];
  /** The units that may differ from their base unit. */
  changed?: readonly string[];
  /** Each key `k` whose call `deps.<k>(` reads as `this.<member>(`: a forwarding callback of the host. */
  callAlias?: Readonly<Record<string, string>>;
}

export interface MoveResult {
  moved: string[];
  changed: string[];
  new: string[];
  /** The class members accepted as the delegate of a moved method. */
  delegates: string[];
  failures: string[];
}

interface Unit {
  name: string;
  file: string;
  /** A member of the class; else a top-level unit. */
  member: boolean;
  callable: boolean;
  hasDeps: boolean;
  doc: string;
  modifiers: string[];
  params: string[];
  ret: string[];
  body: string[];
  /**
   * Before the canonical form: the modifiers, parameters and return type, and the body tokens; then the parameter names
   * and the family names the unit uses.
   */
  sig: { modifiers: string[]; params: string[]; ret: string[] };
  raw: string[];
  args: string[];
  refs: Set<string>;
  /**
   * With a host, the constructor before the canonical form: its tokens but the body, its statements, its braces, the
   * statements that assign an object literal to the host, and the entries of that literal when it is the last statement.
   */
  ctor?: { pre: string[]; statements: string[][]; braces: string[]; hosts: number[]; entries?: Array<[string, string[]]> };
}

interface Target {
  target: string;
  typeOnly: boolean;
}

type Imported = { module: string; name: string; typeOnly: boolean };
type Exported = { kind: 'decl' | 'local' | 're' | 'star'; local: string; module: string; typeOnly: boolean };

interface Side {
  units: Map<string, Unit>;
  twice: string[];
  declared: Map<string, Map<string, ts.Statement>>;
  imports: Map<string, Map<string, Imported>>;
  exports: Map<string, Map<string, Exported>>;
  follow(module: string, name: string, typeOnly: boolean, seen?: Set<string>): Target;
}

const trimLines = (s: string): string => s.split('\n').map((l) => l.trim()).join('\n');
/** The module a specifier names: a relative one by its path from the root, with `./` before a path that reads as a Node built-in module. */
function resolveModule(file: string, spec: string): string {
  if (!spec.startsWith('.')) return spec;
  const p = path.posix.join(path.posix.dirname(file), spec);
  return isBuiltin(p) ? `./${p}` : p;
}
const hasModifier = (n: ts.Node, kind: ts.SyntaxKind): boolean => ts.canHaveModifiers(n) && (ts.getModifiers(n) ?? []).some((m) => m.kind === kind);
const ACCESS = new Set(['private', 'public', 'protected']);

/** The member name of an access, when it is constant. */
const memberKey = (n: ts.Node): string | undefined => (ts.isPropertyAccessExpression(n) ? n.name.text : ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) ? n.argumentExpression.text : undefined);
/** The expression inside parentheses and type assertions. */
function bare(e: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || ts.isAssertionExpression(e) || ts.isSatisfiesExpression(e)) e = e.expression;
  return e;
}

/** True when the identifier is read as a name in scope: not a property name, a member name or a declaration name. */
function isReference(n: ts.Identifier): boolean {
  const p = n.parent;
  if (ts.isPropertyAccessExpression(p)) return p.name !== n;
  if (ts.isQualifiedName(p)) return p.right !== n;
  if (ts.isBindingElement(p)) return p.initializer === n;
  if (ts.isShorthandPropertyAssignment(p)) return true;
  if ((ts.isLabeledStatement(p) || ts.isBreakOrContinueStatement(p)) && p.label === n) return false;
  if (ts.isMetaProperty(p)) return false;
  if (ts.isTypePredicateNode(p) && p.parameterName === n) return true;
  return !('name' in p && p.name === n);
}

/** The names a binding name binds, in order. */
function boundNames(nm: ts.BindingName | undefined): string[] {
  if (!nm) return [];
  if (ts.isIdentifier(nm)) return [nm.text];
  return nm.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : boundNames(e.name)));
}
const binds = (nm: ts.BindingName | undefined, name: string): boolean => boundNames(nm).includes(name);

/** True when a `var` of the function body, outside its nested functions, binds `name`. */
function varBinds(body: ts.Node | undefined, name: string): boolean {
  let found = false;
  const visit = (n: ts.Node): void => {
    if (found || ts.isFunctionLike(n) || ts.isClassLike(n)) return;
    if (ts.isVariableDeclarationList(n) && (n.flags & ts.NodeFlags.BlockScoped) === 0 && n.declarations.some((d) => binds(d.name, name))) found = true;
    ts.forEachChild(n, visit);
  };
  if (body) ts.forEachChild(body, visit);
  return found;
}

/** True when the scope node declares `name` for its child `from` in the namespace of the reference, values with `value`: a parameter, a `var`, a catch variable and a function bind a value; a type parameter, an `infer` type of the true branch, a type alias and an interface bind a type; a class and an enum bind both. */
function declares(scope: ts.Node, name: string, from: ts.Node, value: boolean): boolean {
  const typeParams = (n: { typeParameters?: ts.NodeArray<ts.TypeParameterDeclaration> }): boolean => !value && (n.typeParameters ?? []).some((t) => t.name.text === name);
  if (ts.isFunctionLike(scope)) {
    const body = (scope as { body?: ts.Node }).body;
    return typeParams(scope) || (value && (scope.parameters.some((p) => binds(p.name, name)) || (ts.isFunctionExpression(scope) && scope.name?.text === name) || (from === body && varBinds(body, name))));
  }
  if (ts.isEnumDeclaration(scope)) return value && scope.members.some((m) => (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name)) && m.name.text === name);
  const inStatements = (sts: readonly ts.Statement[]): boolean => sts.some((st) => (value && ts.isVariableStatement(st) && st.declarationList.declarations.some((d) => binds(d.name, name)))
    || (((value && ts.isFunctionDeclaration(st)) || ts.isClassDeclaration(st) || (!value && (ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st))) || ts.isEnumDeclaration(st)) && st.name?.text === name));
  if (ts.isBlock(scope) || ts.isModuleBlock(scope)) return inStatements(scope.statements);
  if (ts.isCaseBlock(scope)) return scope.clauses.some((c) => inStatements(c.statements));
  if (ts.isForStatement(scope) || ts.isForInStatement(scope) || ts.isForOfStatement(scope)) return value && !!scope.initializer && ts.isVariableDeclarationList(scope.initializer) && scope.initializer.declarations.some((d) => binds(d.name, name));
  if (ts.isCatchClause(scope)) return value && binds(scope.variableDeclaration?.name, name);
  if (ts.isMappedTypeNode(scope)) return !value && from !== scope.typeParameter && scope.typeParameter.name.text === name;
  if (ts.isConditionalTypeNode(scope)) {
    if (value || from !== scope.trueType) return false;
    let found = false;
    // An `infer` inside a nested conditional type binds in that type only.
    const visit = (n: ts.Node): void => {
      if (ts.isInferTypeNode(n) && n.typeParameter.name.text === name) found = true;
      if (!ts.isConditionalTypeNode(n)) ts.forEachChild(n, visit);
    };
    visit(scope.extendsType);
    return found;
  }
  if (ts.isClassLike(scope) || ts.isInterfaceDeclaration(scope) || ts.isTypeAliasDeclaration(scope)) return typeParams(scope) || (ts.isClassExpression(scope) && scope.name?.text === name);
  return false;
}

/** The scope between the identifier and the unit's root, the root included, that binds it in its namespace, else the class of a member root whose type parameter does. A name in a type position is a type, but in `typeof`, a class `extends` or a type predicate. */
function binder(id: ts.Identifier, root: ts.Node): ts.Node | undefined {
  const value = !ts.isPartOfTypeNode(id) || (ts.isTypePredicateNode(id.parent) && id.parent.parameterName === id);
  for (let from: ts.Node = id, n: ts.Node | undefined = id.parent; n; from = n, n = n.parent) {
    if (declares(n, id.text, from, value)) return n;
    if (n === root) return ts.isClassLike(root.parent) && declares(root.parent, id.text, root, value) ? root.parent : undefined;
  }
  return undefined;
}
const boundInside = (id: ts.Identifier, root: ts.Node): boolean => binder(id, root) !== undefined;
/** The text of an entity name without its spaces and comments. */
const entity = (e: ts.Node): string => (ts.isQualifiedName(e) ? `${entity(e.left)}.${e.right.text}` : ts.isIdentifier(e) ? e.text : e.getText());

/** The names a top-level statement declares; an anonymous default export declares `default`. */
function namesOf(st: ts.Statement): string[] {
  if (ts.isVariableStatement(st)) return st.declarationList.declarations.flatMap((d) => boundNames(d.name));
  if (ts.isExportAssignment(st)) return [st.isExportEquals ? 'export=' : 'default'];
  const name = (st as { name?: ts.Node }).name;
  if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) return [name.text];
  return hasModifier(st, ts.SyntaxKind.DefaultKeyword) ? ['default'] : [];
}

function parseSide(files: Files, options: MoveOptions): Side {
  const side: Side = { units: new Map(), twice: [], declared: new Map(), imports: new Map(), exports: new Map(), follow: () => ({ target: '', typeOnly: false }) };
  const sources = new Map<string, ts.SourceFile>();
  const topFile = new Map<string, string>();
  const topFns = new Set<string>();
  for (const [file, text] of Object.entries(files)) {
    const sf = ts.createSourceFile(file, text.replace(/\r\n/g, '\n'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    sources.set(file, sf);
    const imports = new Map<string, Imported>(), exported = new Map<string, Exported>(), declared = new Map<string, ts.Statement>();
    for (const st of sf.statements) {
      if (ts.isImportDeclaration(st)) {
        const mod = resolveModule(file, (st.moduleSpecifier as ts.StringLiteral).text), c = st.importClause;
        if (c?.name) imports.set(c.name.text, { module: mod, name: 'default', typeOnly: c.isTypeOnly });
        if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings)) imports.set(c.namedBindings.name.text, { module: mod, name: '*', typeOnly: c.isTypeOnly });
        if (c?.namedBindings && ts.isNamedImports(c.namedBindings)) for (const e of c.namedBindings.elements) imports.set(e.name.text, { module: mod, name: (e.propertyName ?? e.name).text, typeOnly: c.isTypeOnly || e.isTypeOnly });
      } else if (ts.isImportEqualsDeclaration(st)) {
        // `import X = require('<module>')` binds the module; `import X = A.B` binds the entity it names.
        const ref = st.moduleReference;
        const target = ts.isExternalModuleReference(ref) && ts.isStringLiteral(ref.expression) ? { module: resolveModule(file, ref.expression.text), name: 'export=' } : { module: '', name: entity(ref) };
        imports.set(st.name.text, { ...target, typeOnly: st.isTypeOnly });
        if (hasModifier(st, ts.SyntaxKind.ExportKeyword)) exported.set(st.name.text, { kind: 'local', local: st.name.text, module: '', typeOnly: st.isTypeOnly });
      } else if (ts.isExportDeclaration(st)) {
        const mod = st.moduleSpecifier ? resolveModule(file, (st.moduleSpecifier as ts.StringLiteral).text) : '';
        if (st.exportClause && ts.isNamedExports(st.exportClause)) {
          for (const e of st.exportClause.elements) exported.set(e.name.text, { kind: mod ? 're' : 'local', local: (e.propertyName ?? e.name).text, module: mod, typeOnly: st.isTypeOnly || e.isTypeOnly });
        } else if (st.exportClause) exported.set(st.exportClause.name.text, { kind: 're', local: '*', module: mod, typeOnly: st.isTypeOnly });
        // `export *` and `export type *` of one module export its values.
        else exported.set(`* from ${mod}`, { kind: 'star', local: '', module: mod, typeOnly: st.isTypeOnly && (exported.get(`* from ${mod}`)?.typeOnly ?? true) });
      } else {
        for (const n of namesOf(st)) {
          const first = topFile.get(n), prev = declared.get(n);
          const overload = first === file && prev !== undefined && ts.isFunctionDeclaration(prev) && !prev.body && ts.isFunctionDeclaration(st);
          if (first !== undefined && !overload) side.twice.push(`${n}: declared twice, in ${first} and ${file}`);
          topFile.set(n, file);
          declared.set(n, st);
          // `export default <name>` and `export = <name>`, in parentheses or assertions, export what the name resolves to; another expression is its own declaration.
          const value = ts.isExportAssignment(st) ? bare(st.expression) : undefined;
          if (ts.isExportAssignment(st)) exported.set(n, value && ts.isIdentifier(value) ? { kind: 'local', local: value.text, module: '', typeOnly: false } : { kind: 'decl', local: n, module: '', typeOnly: false });
          else if (hasModifier(st, ts.SyntaxKind.ExportKeyword) && hasModifier(st, ts.SyntaxKind.DefaultKeyword)) exported.set('default', { kind: 'decl', local: n, module: '', typeOnly: false });
          else if (hasModifier(st, ts.SyntaxKind.ExportKeyword)) exported.set(n, { kind: 'decl', local: n, module: '', typeOnly: ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) });
        }
        if (ts.isFunctionDeclaration(st) && st.name) topFns.add(st.name.text);
      }
    }
    side.imports.set(file, imports);
    side.exports.set(file, exported);
    side.declared.set(file, declared);
  }

  /** The declaration an imported or exported name resolves to: a family declaration, or a module and an export name. */
  side.follow = (mod, name, typeOnly, seen = new Set()) => {
    if (!(mod in files) || name === '*') return { target: `import:${mod}#${name}`, typeOnly };
    const key = `${mod}#${name}`;
    // A cycle is a dead branch of this path; each branch keeps its own path.
    if (seen.has(key)) return { target: `unresolved:${key}`, typeOnly };
    seen = new Set(seen).add(key);
    const e = side.exports.get(mod)!.get(name);
    if (e?.kind === 're') return side.follow(e.module, e.local, typeOnly || e.typeOnly, seen);
    const only = typeOnly || (e?.typeOnly ?? false);
    // A declaration or import of the file counts only through an export entry; else the name comes from an `export *`.
    if (e) {
      const decl = side.declared.get(mod)!.get(e.local), imp = side.imports.get(mod)!.get(e.local);
      // A type beside a value import of its name does not hide the value; a type-only path and an exported declaration keep the type.
      if (decl && (only || e.kind === 'decl' || !imp || imp.typeOnly)) return { target: `fam:${e.local}`, typeOnly: only || ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl) };
      if (imp) return imp.module === '' ? { target: resolve(mod, e.local, !only), typeOnly: only || imp.typeOnly } : side.follow(imp.module, imp.name, only || imp.typeOnly, seen);
    }
    // `export *` never carries `default`; a family file is searched before a module outside the family.
    const stars = e || name === 'default' ? [] : [...side.exports.get(mod)!.values()].filter((s) => s.kind === 'star');
    const found = stars.filter((s) => s.module in files).map((s) => side.follow(s.module, name, only || s.typeOnly, seen)).filter((r) => !r.target.startsWith('unresolved:'));
    const outside = stars.filter((s) => !(s.module in files)).map((s) => ({ target: `import:${s.module}#${name}`, typeOnly: only || s.typeOnly })), pick = found.find((r) => !r.typeOnly) ?? found[0] ?? outside[0];
    // Another `export *` with a value path to the same target makes it a value.
    return pick ? { target: pick.target, typeOnly: !found.concat(outside).some((r) => r.target === pick.target && !r.typeOnly) } : { target: `unresolved:${key}`, typeOnly: only };
  };
  /** What a name of the file stands for; read as a `value`, a value import comes before a type of the file with its name. */
  const resolve = (file: string, name: string, value = false): string => {
    const imp = side.imports.get(file)!.get(name);
    if (side.declared.get(file)!.has(name) && !(value && imp && !imp.typeOnly)) return `fam:${name}`;
    if (imp?.module === '') {
      // `import X = A.B` reads as what `A` resolves to, then `.B`.
      const [head, ...rest] = imp.name.split('.');
      return [resolve(file, head!, value || rest.length > 0), ...rest].join('.');
    }
    return imp ? side.follow(imp.module, imp.name, !value).target : name;
  };

  /**
   * The leaf tokens of a node in order, each comment one token, each free name resolved. A comment is taken once: the
   * comments on the line of a token follow it, the others precede the next token. Comments before `from` are left out.
   * Unless `canon` is false, the tokens are the canonical form, read from the syntax tree; see the head comment of this file.
   */
  const tokens = (node: ts.Node | undefined, sf: ts.SourceFile, file: string, root: ts.Node, from: number, canon: { deps: boolean } | false = { deps: false }): string[] => {
    const out: string[] = [];
    const comment = (pos: number, end: number): void => { if (pos >= from) out.push(trimLines(sf.text.slice(pos, end))); };
    const called = (n: ts.Node): boolean => ts.isCallExpression(n.parent) && n.parent.expression === n;
    const name = (n: ts.Identifier): string => (isReference(n) && !boundInside(n, root) ? resolve(file, n.text, !ts.isPartOfTypeNode(n)) : n.getText(sf));
    /** The family function that a free name calls. */
    const fam = (n: ts.Node): string | undefined => (canon && ts.isIdentifier(n) && called(n) && /^fam:/.test(name(n)) && topFns.has(name(n).slice(4)) ? name(n).slice(4) : undefined);
    const isDeps = (n: ts.Node): boolean => canon && canon.deps && ts.isIdentifier(n) && n.text === 'deps' && binder(n, root) === root;
    const member = (n: ts.Node): boolean => isDeps(n) && ts.isPropertyAccessExpression(n.parent) && n.parent.expression === n && !n.parent.questionDotToken;
    const word = (n: ts.Node): string[] => {
      const p = n.parent, alias = options.callAlias ?? {}, f = fam(n);
      if (!ts.isIdentifier(n)) return [n.getText(sf)];
      if (member(n)) return ['this'];
      if (ts.isPropertyAccessExpression(p) && p.name === n && member(p.expression) && called(p) && Object.hasOwn(alias, n.text)) return [alias[n.text]!];
      return f === undefined ? [name(n)] : ['this', '.', f];
    };
    const visit = (n: ts.Node, quiet: boolean): void => {
      if (n.kind === ts.SyntaxKind.JSDoc) return;
      const kids = n.getChildren(sf), first = ts.isCallExpression(n) && fam(n.expression) !== undefined ? n.arguments[0] : undefined;
      const host = first && ts.isPropertyAccessExpression(first) && first.expression.kind === ts.SyntaxKind.ThisKeyword && first.name.text === options.host;
      // A first argument `deps` or `this.<host>` of a family call, and its comma, leave only their comments.
      const drop = first && (isDeps(first) || host) ? (n as ts.CallExpression).arguments.pos : -1;
      if (kids.length) return kids.forEach((k) => (k.pos === drop && k.kind === ts.SyntaxKind.SyntaxList ? k.getChildren(sf).forEach((a, i) => visit(a, quiet || i < 2)) : visit(k, quiet)));
      if (n.kind === ts.SyntaxKind.EndOfFileToken || n.getWidth(sf) === 0) return;
      ts.forEachLeadingCommentRange(sf.text, n.getFullStart(), comment);
      if (!quiet && ts.isIdentifier(n) && ts.isShorthandPropertyAssignment(n.parent) && n.parent.name === n) out.push(n.text, ':');
      // The keyword `export` of the unit is left out; its comments stay.
      if (!quiet && (n.kind !== ts.SyntaxKind.ExportKeyword || n.parent !== root)) out.push(...word(n));
      ts.forEachTrailingCommentRange(sf.text, n.getEnd(), comment);
    };
    if (node) visit(node, false);
    return out;
  };
  /** The module a resolved name stands for as a whole: a namespace import, or `import X = require()`. */
  const moduleOf = (target: string): string | undefined => /^(?:import|unresolved):(.+)#(?:\*|export=)$/.exec(target)?.[1];
  /** The family declarations a family module exports at run time, through re-exports, `export *` and namespace re-exports; `export *` carries no `default`. */
  const reach = (mod: string, seen = new Set<string>(), star = false): string[] => {
    if (seen.has(`${star}${mod}`) || !(mod in files)) return [];
    seen.add(`${star}${mod}`);
    return [...side.exports.get(mod)!].flatMap(([name, e]) => {
      if (e.kind === 'star') return e.typeOnly ? [] : reach(e.module, seen, true);
      const t = side.follow(mod, name, false), inner = moduleOf(t.target);
      if (t.typeOnly || (star && name === 'default')) return [];
      return t.target.startsWith('fam:') ? [t.target.slice(4)] : inner === undefined ? [] : reach(inner, seen);
    });
  };
  /**
   * The family names the nodes use at run time, read from the syntax tree: a free name that resolves to a family
   * declaration, and the declaration a member chain of a family module resolves to. A module used whole, a module that
   * `import()` loads without `await`, or a member that is not a constant name, uses each declaration the module
   * exports; a loader with a computed module uses every family function. Type positions use nothing. A module outside
   * the family resolves to no family declaration, so it uses nothing.
   */
  const usesOf = (nodes: readonly ts.Node[], root: ts.Node, file: string): Set<string> => {
    const out = new Set<string>();
    // `require` is the loader unless the file binds it as a value: a type alias, an interface, an ambient `declare` or a type-only import binds none.
    const decl = side.declared.get(file)!.get('require'), imp = side.imports.get(file)!.get('require'), free = (!imp || imp.typeOnly) && (!decl || ts.isTypeAliasDeclaration(decl) || ts.isInterfaceDeclaration(decl) || hasModifier(decl, ts.SyntaxKind.DeclareKeyword));
    /** Whether the free name `name` loads modules: `require`, or a top-level name whose value is a call of `createRequire` of `node:module`. */
    const loads = (name: string): boolean => {
      const st = side.declared.get(file)!.get(name);
      const init = st && ts.isVariableStatement(st) ? st.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === name)?.initializer : undefined;
      const made = init && bare(init);
      if (!made || !ts.isCallExpression(made)) return name === 'require' && free;
      const f = bare(made.expression), of = memberKey(f) === 'createRequire' ? bare((f as ts.AccessExpression).expression) : undefined;
      return ts.isIdentifier(f) ? /^import:(?:node:)?module#createRequire$/.test(resolve(file, f.text, true)) : of !== undefined && ts.isIdentifier(of) && /^import:(?:node:)?module#(?:\*|default)$/.test(resolve(file, of.text, true));
    };
    const chain = (start: ts.Node, first: string): string[] => {
      let n = start, mod = first;
      for (;;) {
        let p = n.parent;
        while (ts.isParenthesizedExpression(p) || ts.isNonNullExpression(p) || ts.isAwaitExpression(p)) [n, p] = [p, p.parent];
        const key = memberKey(p);
        if (key === undefined) return reach(mod);
        const t = side.follow(mod, key, false).target, inner = moduleOf(t);
        if (inner === undefined) return t.startsWith('fam:') ? [t.slice(4)] : [];
        [n, mod] = [p, inner];
      }
    };
    const visit = (n: ts.Node): void => {
      // A class `extends` expression runs; its type arguments do not.
      if (ts.isExpressionWithTypeArguments(n) && !ts.isPartOfTypeNode(n)) return visit(n.expression);
      if (ts.isTypeNode(n)) return;
      if (ts.isIdentifier(n) && isReference(n) && !boundInside(n, root)) {
        const t = resolve(file, n.text, true), mod = moduleOf(t);
        if (t.startsWith('fam:')) out.add(t.slice(4));
        else if (mod !== undefined) for (const u of chain(n, mod)) out.add(u);
        // A loader read as a value, not called, can load any family file.
        if (loads(n.text) && !(ts.isCallExpression(n.parent) && n.parent.expression === n)) for (const u of topFns) out.add(u);
      }
      const loader = ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && loads(n.expression.text) && !boundInside(n.expression, root)));
      if (loader) {
        let arg: ts.Expression | undefined = n.arguments[0];
        while (arg && ts.isParenthesizedExpression(arg)) arg = arg.expression;
        const mod = arg && ts.isStringLiteralLike(arg) ? resolveModule(file, arg.text) : undefined;
        let up = n.parent;
        while (ts.isParenthesizedExpression(up)) up = up.parent;
        const used = mod === undefined ? [...topFns] : n.expression.kind === ts.SyntaxKind.ImportKeyword && !ts.isAwaitExpression(up) ? reach(mod) : chain(n, mod);
        for (const u of used) out.add(u);
      }
      ts.forEachChild(n, visit);
    };
    nodes.forEach(visit);
    return out;
  };
  const doc = (node: ts.Node, sf: ts.SourceFile): string => (ts.getLeadingCommentRanges(sf.text, node.getFullStart()) ?? []).map((r) => trimLines(sf.text.slice(r.pos, r.end))).join('\n');
  /** Adds a unit; the overload signatures of a callable of one file and its implementation form one unit. */
  const put = (key: string, u: Unit): void => {
    const had = side.units.get(key);
    if (had && had.callable && u.callable && had.file === u.file) {
      had.modifiers.push('|', ...u.modifiers);
      had.params.push('|', u.doc, ...u.params, '|', ...u.ret);
      had.body.push(...u.body);
      had.sig.modifiers.push('|', ...u.sig.modifiers);
      had.sig.params.push('|', u.doc, ...u.sig.params, '|', ...u.sig.ret);
      had.raw.push(...u.raw);
      had.args = u.args;
      for (const r of u.refs) had.refs.add(r);
      // A constructor keeps the statements of its implementation and the signatures of every declaration.
      if (had.ctor && u.ctor) had.ctor = { ...u.ctor, pre: [...had.ctor.pre, '|', u.doc, ...u.ctor.pre] };
      return;
    }
    if (had) side.twice.push(`${key}: declared twice, in ${had.file} and ${u.file}`);
    else side.units.set(key, u);
  };

  for (const [file, sf] of sources) {
    /** The tokens of nodes, with the `function` keyword and the name `named` left out but their comments kept; a computed name stays, as no token of it is its whole text. */
    const words = (nodes: ts.Node[], root: ts.Node, from: number, named?: ts.Node, canon: { deps: boolean } | false = { deps: false }): string[] => nodes.flatMap((k) => {
      const drop = k === named ? k.getText(sf) : k.kind === ts.SyntaxKind.FunctionKeyword ? 'function' : undefined;
      return tokens(k, sf, file, root, from, canon).filter((t) => t !== drop);
    });
    /** A function, method or constructor in four parts: its words before `(` but the name, the parameter list, the return type and the body. */
    const callable = (n: ts.FunctionDeclaration | ts.MethodDeclaration | ts.ConstructorDeclaration, name: string, member: boolean): Unit => {
      const hasDeps = !member && n.parameters[0]?.name.getText(sf) === 'deps';
      const from = n.getStart(sf);
      const kids = n.getChildren(sf);
      const open = kids.findIndex((k) => k.kind === ts.SyntaxKind.OpenParenToken);
      const close = kids.findIndex((k) => k.kind === ts.SyntaxKind.CloseParenToken);
      const raw = (nodes: ts.Node[]): string[] => nodes.flatMap((k) => tokens(k, sf, file, n, from, false));
      const part = (nodes: ts.Node[]): string[] => nodes.flatMap((k) => tokens(k, sf, file, n, from, { deps: hasDeps }));
      const list = kids[open + 1]!.getChildren(sf).filter((_, i) => !(hasDeps && i < 2));
      let ctor: Unit['ctor'];
      if (ts.isConstructorDeclaration(n) && options.host !== undefined) {
        const literal = (st: ts.Statement | undefined): ts.ObjectLiteralExpression | undefined => {
          const e = st && ts.isExpressionStatement(st) && ts.isBinaryExpression(st.expression) && st.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken ? st.expression : undefined;
          return e && ts.isPropertyAccessExpression(e.left) && e.left.expression.kind === ts.SyntaxKind.ThisKeyword && e.left.name.text === options.host && ts.isObjectLiteralExpression(e.right) ? e.right : undefined;
        };
        const sts = n.body?.statements ?? [], braces = n.body?.getChildren(sf) ?? [];
        ctor = {
          pre: raw(kids.filter((k) => k !== n.body)), statements: sts.map((st) => raw([st])), braces: raw(braces.filter((k) => k.kind !== ts.SyntaxKind.SyntaxList)), hosts: sts.flatMap((st, i) => (literal(st) ? [i] : [])),
          entries: literal(sts[sts.length - 1])?.properties.map((p): [string, string[]] => [ts.isSpreadAssignment(p) ? p.getText(sf) : p.name.getText(sf), raw([p])]),
        };
      }
      return {
        name, file, member, callable: true, hasDeps, doc: doc(n, sf), refs: usesOf([n], n, file), ctor,
        sig: { modifiers: words(kids.slice(0, open), n, from, n.name, false), params: raw([kids[open]!, ...list, kids[close]!]), ret: raw(kids.slice(close + 1).filter((k) => k !== n.body)) },
        raw: raw(n.body ? [n.body] : []),
        args: n.parameters.map((p) => (p.dotDotDotToken ? '...' : '') + p.name.getText(sf)),
        modifiers: words(kids.slice(0, open), n, from, n.name, { deps: hasDeps }),
        params: part([kids[open]!, ...list, kids[close]!]),
        ret: part(kids.slice(close + 1).filter((k) => k !== n.body)),
        body: part(n.body ? [n.body] : []),
      };
    };
    const plain = (n: ts.Node, name: string, member: boolean, toks = tokens(n, sf, file, n, n.getStart(sf)), scope: readonly ts.Node[] = [n]): Unit => ({ name, file, member, callable: false, hasDeps: false, doc: doc(n, sf), modifiers: [], params: [], ret: [], body: toks, sig: { modifiers: [], params: [], ret: [] }, raw: [], args: [], refs: usesOf(scope, n, file) });
    sf.statements.forEach((st, index) => {
      if (ts.isImportDeclaration(st) || ts.isImportEqualsDeclaration(st) || ts.isExportDeclaration(st)) return;
      const C = options.className;
      if (ts.isClassDeclaration(st) && st.name?.text === C) {
        const from = st.getStart(sf);
        const kids = st.getChildren(sf);
        const header = words(kids.slice(0, kids.findIndex((k) => k.kind === ts.SyntaxKind.OpenBraceToken) + 1), st, from, st.name);
        put(C, plain(st, C, false, header, [...(st.modifiers ?? []), ...(st.typeParameters ?? []), ...(st.heritageClauses ?? [])]));
        for (const m of st.members) {
          const own = m.name ? (ts.isStringLiteral(m.name) || ts.isNumericLiteral(m.name) ? m.name.text : m.name.getText(sf)) : '';
          if (ts.isMethodDeclaration(m)) put(`${C}.${own}`, callable(m, `${C}.${own}`, true));
          else if (ts.isConstructorDeclaration(m)) put(`${C}.constructor`, callable(m, `${C}.constructor`, true));
          else {
            const name = ts.isGetAccessor(m) ? `get ${own}` : ts.isSetAccessor(m) ? `set ${own}` : own || `[${m.getText(sf).split('\n')[0]}]`;
            put(`${C}.${name}`, plain(m, `${C}.${name}`, true));
          }
        }
      } else if (ts.isFunctionDeclaration(st) && st.name) put(st.name.text, callable(st, st.name.text, false));
      else if (ts.isVariableStatement(st)) {
        // Each name a declaration binds is a unit: the statement's modifiers and keyword, the declaration, and the comments of
        // its comma and, for the last declaration, of the end of the statement.
        const from = st.getStart(sf);
        const kids = st.getChildren(sf), at = kids.indexOf(st.declarationList), list = st.declarationList.getChildren(sf);
        const lead = [...kids.slice(0, at), list[0]!].flatMap((k) => tokens(k, sf, file, st, from));
        const items = list[1]!.getChildren(sf);
        items.forEach((d, j) => {
          if (!ts.isVariableDeclaration(d)) return;
          const ends = [items[j + 1], ...(j + 1 >= items.length - 1 ? kids.slice(at + 1) : [])].flatMap((k) => tokens(k, sf, file, st, from)).filter((s) => s !== ',' && s !== ';');
          const own = [...tokens(d, sf, file, d, from), ...ends];
          for (const name of boundNames(d.name)) put(name, plain(st, name, false, [...lead, ...own]));
        });
      } else {
        const name = namesOf(st).join(',') || `statement ${index + 1} of ${file}`;
        put(name, plain(st, name, false));
      }
    });
  }
  return side;
}

const same = (x: readonly string[], y: readonly string[]): boolean => x.length === y.length && x.every((t, i) => t === y[i]);
/** The first differing tokens of both sides, with five tokens of context. */
function firstDiff(x: readonly string[], y: readonly string[]): string {
  let at = 0;
  while (at < x.length && at < y.length && x[at] === y[at]) at += 1;
  const show = (s: readonly string[]): string => JSON.stringify(s.slice(Math.max(0, at - 5), at + 6).join(' '));
  return `token ${at}: base ${show(x)}, head ${show(y)}`;
}

/** The parts in which a head unit differs from its base unit. A unit that changed level drops access modifiers. */
function differences(b: Unit, h: Unit): string[] {
  const out: string[] = [];
  if (b.doc !== h.doc) out.push(`the leading comment differs: base ${JSON.stringify(b.doc)}, head ${JSON.stringify(h.doc)}`);
  const levelChanged = b.member !== h.member;
  const mods = (u: Unit): string[] => u.modifiers.filter((m) => !(levelChanged && ACCESS.has(m)));
  if (b.modifiers.includes('async') !== h.modifiers.includes('async')) out.push(`async differs: base ${b.modifiers.includes('async')}, head ${h.modifiers.includes('async')}`);
  else if (!same(mods(b), mods(h))) out.push(`the modifiers or type parameters differ: base ${JSON.stringify(mods(b).join(' '))}, head ${JSON.stringify(mods(h).join(' '))}`);
  if (b.callable !== h.callable || (!levelChanged && b.hasDeps !== h.hasDeps)) out.push('the kind of declaration differs');
  if (!same(b.params, h.params)) out.push(`the parameters differ at ${firstDiff(b.params, h.params)}`);
  if (!same(b.ret, h.ret)) out.push(`the return type differs at ${firstDiff(b.ret, h.ret)}`);
  if (!same(b.body, h.body)) out.push(`the body differs at ${firstDiff(b.body, h.body)}`);
  return out;
}

/**
 * The constructor rule with a host, on tokens before the canonical form: the base statements unchanged and in order, then
 * at most the host assignment, which keeps each base entry in order. Only a last statement is read as the host assignment.
 */
function constructorRule(bu: Unit, hu: Unit): string[] {
  const b = bu.ctor!, h = hu.ctor!, out: string[] = [];
  if (bu.doc !== hu.doc) out.push(`the leading comment differs: base ${JSON.stringify(bu.doc)}, head ${JSON.stringify(hu.doc)}`);
  if (!same(b.pre, h.pre)) out.push(`the modifiers or parameters differ at ${firstDiff(b.pre, h.pre)}`);
  const early = (c: typeof b): number => c.hosts.filter((i) => i !== c.statements.length - 1).length;
  if (h.hosts.length > Math.max(1, b.hosts.length)) out.push(`the host is assigned ${h.hosts.length} times`);
  else if (early(h) > early(b)) out.push('the host assignment is not the last statement');
  const [bs, hs] = [b, h].map((c) => (c.entries ? c.statements.slice(0, -1) : c.statements)) as [string[][], string[][]];
  const at = bs.findIndex((st, i) => !same(st, hs[i] ?? []));
  if (at >= 0) out.push(`base statement ${at + 1} differs at ${firstDiff(bs[at]!, hs[at] ?? [])}`);
  else if (hs.length > bs.length) out.push(`${hs.length - bs.length} statement(s) follow the base statements beside the host assignment`);
  if (!same(b.braces, h.braces)) out.push(`the braces differ at ${firstDiff(b.braces, h.braces)}`);
  if (b.entries && !h.entries) out.push('the host assignment is gone');
  let next = 0;
  for (const [key, toks] of b.entries ?? []) {
    const i = (h.entries ?? []).findIndex(([k], j) => j >= next && k === key);
    if (i < 0) out.push(`the host entry ${key} is missing or out of the base order`);
    else if (!same(toks, h.entries![i]![1])) out.push(`the host entry ${key} differs at ${firstDiff(toks, h.entries![i]![1])}`);
    if (i >= 0) next = i + 1;
  }
  return out;
}

/** Compares the units of a file family at the base and the head; see the head comment of this file. */
export function checkMove(base: Files, head: Files, options: MoveOptions): MoveResult {
  const b = parseSide(base, options), h = parseSide(head, options);
  const C = options.className;
  const failures = [...b.twice.map((t) => `${t} at the base`), ...h.twice.map((t) => `${t} at the head`)];
  const changed: string[] = [], movedMembers = new Map<string, string>(), movedTop = new Map<string, string>(), matched = new Set<string>();
  const wantChanged = new Set(options.changed ?? []), wantNew = new Set(options.new ?? []), delegates: string[] = [];
  /** The body of the delegate of `name`: the one statement `return <name>(this.<host>, <parameter names>);`. */
  const delegateBody = (name: string, args: string[]): string[] => ['{', 'return', `fam:${name}`, '(', 'this', '.', options.host ?? '', ...args.flatMap((a) => [',', ...(a.startsWith('...') ? ['...', a.slice(3)] : [a])]), ')', ';', '}'];
  /** What a moved member leaves in the class: nothing when it is private on the base, else its delegate. */
  const left = (bu: Unit, kept: Unit | undefined, name: string): string[] => {
    if (bu.modifiers.includes('private')) return kept ? ['a private method that moves keeps no member of its name'] : [];
    if (options.host === undefined) return kept ? ['a delegate needs options.host'] : [];
    if (!kept) return ['a public method that moves keeps a delegate in the class, and the head has none'];
    // The signature compares before the canonical form, as the delegate keeps the base text.
    const [b, k] = [bu.sig, kept.sig], out: string[] = [], mods = b.modifiers.filter((m) => m !== 'async');
    if (k.modifiers.includes('async')) out.push('the delegate is async');
    else if (!same(mods, k.modifiers)) out.push(`the delegate's modifiers differ: base without async ${JSON.stringify(mods.join(' '))}, head ${JSON.stringify(k.modifiers.join(' '))}`);
    if (!same(b.params, k.params)) out.push(`the delegate's parameters differ at ${firstDiff(b.params, k.params)}`);
    if (!same(b.ret, k.ret)) out.push(`the delegate's return type differs at ${firstDiff(b.ret, k.ret)}`);
    if (!same(kept.raw, delegateBody(name, kept.args))) out.push(`the delegate is not the one statement \`return ${name}(${[`this.${options.host}`, ...kept.args].join(', ')});\``);
    return out;
  };
  for (const [key, bu] of b.units) {
    const asFunction = bu.member && bu.callable && key !== `${C}.constructor` ? key.slice(C.length + 1) : undefined;
    const fn = asFunction !== undefined && !wantNew.has(asFunction) && !b.units.has(asFunction) && h.units.get(asFunction)?.callable && !h.units.get(asFunction)!.member ? h.units.get(asFunction) : undefined;
    const hu = fn ?? h.units.get(key);
    if (!hu) {
      failures.push(`${key} (${bu.file}): missing at the head`);
      continue;
    }
    if (fn) {
      movedMembers.set(asFunction!, fn.file);
      matched.add(asFunction!);
      const kept = h.units.get(key);
      if (kept) matched.add(key);
      const problems = left(bu, kept, asFunction!);
      if (problems.length) failures.push(`${key}: ${problems.join('; ')}`);
      else if (kept) delegates.push(key);
    } else {
      matched.add(key);
      if (hu.file !== bu.file) movedTop.set(key, hu.file);
    }
    const diffs = bu.ctor && hu.ctor ? constructorRule(bu, hu) : differences(bu, hu);
    if (!diffs.length) continue;
    changed.push(key);
    if (!wantChanged.has(key)) failures.push(`${key}: ${diffs.join('; ')}`);
  }
  const added = [...h.units].filter(([key]) => !matched.has(key)).map(([key, u]) => ({ name: key, file: u.file }));

  // The manifest: the moves, the new units and the changed units.
  for (const [flag, got, want, unit] of [['move', movedMembers, options.move ?? {}, (n: string) => `${C}.${n}`], ['moveTop', movedTop, options.moveTop ?? {}, (n: string) => n]] as const) {
    for (const [n, f] of got) if (want[n] !== f) failures.push(`${unit(n)} (${f}): moved and not in options.${flag}${want[n] ? `, which names ${want[n]}` : ''}`);
    for (const [n, f] of Object.entries(want)) if (got.get(n) !== f) failures.push(`${unit(n)}: options.${flag} names it with ${f}, but it ${got.has(n) ? `moved to ${got.get(n)}` : 'did not move there'}`);
  }
  for (const a of added) if (!wantNew.has(a.name)) failures.push(`${a.name} (${a.file}): new at the head and not in options.new`);
  for (const n of wantNew) {
    if (added.some((a) => a.name === n)) continue;
    failures.push(`${n}: options.new names it, but ${b.units.has(n) ? 'the base has it' : 'the head does not add it'}`);
  }
  for (const n of wantChanged) if (!changed.includes(n)) failures.push(`${n}: options.changed names it, but it did not change`);
  // A function that has a delegate is used directly only by its delegate, so a subclass override still applies. Without
  // a host, no body equals a delegate body, whose host token is empty.
  const hasDelegate = (f: string): boolean => same(h.units.get(`${C}.${f}`)?.raw ?? [], delegateBody(f, h.units.get(`${C}.${f}`)?.args ?? []));
  for (const [key, u] of h.units) for (const f of u.refs) if (key !== `${C}.${f}` && hasDelegate(f)) failures.push(`${key}: uses ${f} directly, which has the delegate ${C}.${f}; call it as a member`);

  // The exports of each file present on both sides, each `export *` of a family file expanded to its names.
  const names = (side: Side, file: string, seen = new Set<string>()): Map<string, Exported> => {
    const out = new Map<string, Exported>();
    if (seen.has(file)) return out;
    seen.add(file);
    for (const [n, e] of side.exports.get(file) ?? []) {
      if (e.kind !== 'star' || !side.exports.has(e.module)) out.set(n, e);
      else for (const m of names(side, e.module, seen).keys()) if (m !== 'default' && !out.has(m)) out.set(m, { kind: 're', local: m, module: e.module, typeOnly: e.typeOnly });
    }
    return out;
  };
  const manifestInto = (file: string, n: string): boolean => (options.move?.[n] === file || options.moveTop?.[n] === file || wantNew.has(n))
    && h.declared.get(file)!.has(n) && h.follow(file, n, false).target === `fam:${n}`;
  for (const file of b.exports.keys()) {
    if (!h.exports.has(file)) continue;
    const bx = names(b, file), hx = names(h, file);
    for (const n of hx.keys()) if (!bx.has(n) && !manifestInto(file, n)) failures.push(`${file}: exports ${n}, a new name that is not the declaration of the file that the manifest moves into it or names as new`);
    for (const [n, be] of bx) {
      const he = hx.get(n);
      if (!he) {
        const reads = (x: { module: string }, local: string): boolean => x.module === file && (local === n || local === '*');
        const users = [...[...h.imports].filter(([f, m]) => f !== file && [...m.values()].some((x) => reads(x, x.name))).map(([f]) => f),
          ...[...h.exports].filter(([f, m]) => f !== file && [...m.values()].some((x) => x.kind !== 'local' && reads(x, x.kind === 'star' ? '*' : x.local))).map(([f]) => f)];
        if (!h.declared.get(file)!.has(n)) failures.push(`${file}: no longer exports ${n}, which it no longer declares`);
        else if (users.length) failures.push(`${file}: no longer exports ${n}, which ${[...new Set(users)].join(', ')} imports`);
        continue;
      }
      const word = (only: boolean): string => (only ? 'a type only' : 'a value');
      const bt = be.kind === 'star' ? { target: n, typeOnly: be.typeOnly } : b.follow(file, n, false);
      const ht = he.kind === 'star' ? { target: n, typeOnly: he.typeOnly } : h.follow(file, n, false);
      // A name can be a type and a value; the type is compared by itself.
      const bType = b.follow(file, n, true).target, hType = h.follow(file, n, true).target;
      if (bt.target === ht.target && bType !== hType) failures.push(`${file}: exports ${n}, whose type resolved to ${bType} at the base and resolves to ${hType} at the head`);
      if (bt.target !== ht.target) failures.push(`${file}: exports ${n}, which resolved to ${bt.target} at the base and resolves to ${ht.target} at the head`);
      else if (bt.typeOnly !== ht.typeOnly) failures.push(`${file}: exports ${n} as ${word(ht.typeOnly)} at the head and as ${word(bt.typeOnly)} at the base`);
    }
  }
  const moved = [...[...movedMembers.keys()].map((n) => `${C}.${n}`), ...movedTop.keys()].sort();
  return { moved, changed: changed.sort(), new: added.map((a) => a.name).sort(), delegates: delegates.sort(), failures };
}

class UsageError extends Error {}

interface Cli {
  baseRef: string;
  prefix: string;
  options: MoveOptions;
}

/** The options of the command; throws UsageError on an unknown option, a missing value or a malformed list. */
function parseCli(argv: readonly string[]): Cli {
  const single = new Map<string, string>();
  const move: Record<string, string> = Object.create(null), moveTop: Record<string, string> = Object.create(null), callAlias: Record<string, string> = Object.create(null), added: string[] = [], changed: string[] = [];
  const list = (v: string): string[] => v.split(',').map((s) => s.trim()).filter(Boolean);
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i]!, value = argv[i + 1];
    if (!['--base-ref', '--prefix', '--class', '--host', '--move', '--move-top', '--new', '--changed', '--call-alias'].includes(flag)) throw new UsageError(`unknown option ${flag}`);
    if (value === undefined || value === '' || value.startsWith('--')) throw new UsageError(`${flag} needs a value`);
    if (flag === '--move' || flag === '--move-top') {
      const at = value.indexOf(':');
      if (at <= 0 || !list(value.slice(at + 1)).length) throw new UsageError(`${flag} takes <file>:<name>,<name>, not ${value}`);
      for (const n of list(value.slice(at + 1))) (flag === '--move' ? move : moveTop)[n] = value.slice(0, at);
    } else if (flag === '--call-alias') {
      const pairs = list(value);
      if (!pairs.length || pairs.some((p) => !/^[^=]+=[^=]+$/.test(p))) throw new UsageError(`--call-alias takes <key>=<member>,<key>=<member>, not ${value}`);
      for (const p of pairs) callAlias[p.split('=')[0]!] = p.split('=')[1]!;
    } else if (flag === '--new') added.push(...list(value));
    else if (flag === '--changed') changed.push(...list(value));
    else single.set(flag, value);
  }
  for (const flag of ['--base-ref', '--prefix', '--class']) if (!single.has(flag)) throw new UsageError(`${flag} is required`);
  const host = single.get('--host');
  return { baseRef: single.get('--base-ref')!, prefix: single.get('--prefix')!, options: { className: single.get('--class')!, ...(host === undefined ? {} : { host }), move, moveTop, new: added, changed, callAlias } };
}

class GitError extends Error {}

function git(cwd: string, args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true, timeout: 300_000, maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new GitError(`git ${args.join(' ')} failed (exit ${r.status ?? 'none'}): ${(r.stderr ?? String(r.error ?? '')).trim()}`);
  return r.stdout;
}

/** Runs the command; returns its exit code. */
export function main(argv: readonly string[], cwd = process.cwd()): number {
  try {
    const cli = parseCli(argv);
    const root = git(cwd, ['rev-parse', '--show-toplevel']).trim();
    const base = git(root, ['merge-base', 'HEAD', cli.baseRef]).trim();
    const inFamily = (f: string): boolean => f.startsWith(cli.prefix) && f.endsWith('.ts');
    const dir = path.posix.dirname(`${cli.prefix}x`);
    const baseFiles: Record<string, string> = {}, headFiles: Record<string, string> = {};
    for (const f of git(root, ['ls-tree', '-r', '-z', '--name-only', base, '--', dir]).split('\0').filter(inFamily)) baseFiles[f] = git(root, ['show', `${base}:${f}`]);
    if (existsSync(path.join(root, dir))) {
      for (const rel of readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' })) {
        const f = path.posix.join(dir, rel.split(path.sep).join('/'));
        if (inFamily(f)) headFiles[f] = readFileSync(path.join(root, f), 'utf8');
      }
    }
    const r = checkMove(baseFiles, headFiles, cli.options);
    const line = (xs: string[]): string => xs.join(', ') || '-';
    console.log(`base ${base}: ${Object.keys(baseFiles).length} file(s); head: working tree, ${Object.keys(headFiles).length} file(s)`);
    console.log(`moved: ${line(r.moved)}`);
    console.log(`changed: ${line(r.changed)}`);
    console.log(`new: ${line(r.new)}`);
    console.log(`delegates: ${line(r.delegates)}`);
    for (const f of r.failures) console.log(`FAIL ${f}`);
    console.log(r.failures.length ? `move check failed: ${r.failures.length} failure(s)` : 'move check passed');
    return r.failures.length ? 1 : 0;
  } catch (err) {
    if (!(err instanceof UsageError) && !(err instanceof GitError)) throw err;
    console.error(`move-check: ${err.message}`);
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
