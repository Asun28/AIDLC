/**
 * Whether a shell command runs a git command that cannot be taken back (card T0-PROTECT-GIT, issue 498): the operations the
 * git deny rules of `.claude/settings.json` name (card T0-DENY-IRREVERSIBLE-GIT), read where a deny rule, which matches the
 * command text, cannot: after `git -C <dir>` or `git -c <key>=<value>`, with options in another order, after a path or a
 * wrapper word, inside `bash -c '...'`, `pwsh -Command "..."` or `cmd /c ...`, and as a `+<ref>` push. The forms read are the
 * closed list of `docs/OPERATIONS.md`, Hooks. The guard is a reminder of a written rule, not a security boundary, so a form it
 * does not read is let through. Quotes are read, so a commit message or a heredoc body that mentions a refused command is data.
 * It also refuses `push --mirror`, `checkout --force`, `switch --force` and `switch --discard-changes`, which no deny rule names.
 */
import type { HookEvent, HookResult } from './index.ts';

/** Words that may stand before the command name; no option of a wrapper is read. */
const WRAPPERS = new Set(['sudo', 'env', 'command', 'exec', 'nohup', 'time', '!', '{', 'if', 'then', 'do', 'else', 'elif', 'while', 'until']);
/** The git options before the subcommand that take the next word as their value when written without `=`. */
const GIT_VALUES = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env', '--exec-path', '--attr-source']);
/** The `git commit` options that take the next word as their value when written without `=`, and the short ones. */
const COMMIT_VALUES = new Set(['--message', '--file', '--author', '--date', '--reuse-message', '--reedit-message', '--template', '--fixup', '--squash', '--trailer', '--cleanup']);
const COMMIT_SHORT_VALUES = 'mFCct';
const BASH_SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
/** The PowerShell host parameters (and their aliases) that take the next word as their value. */
const PWSH_VALUES = new Set(['-executionpolicy', '-ep', '-ex', '-workingdirectory', '-wd', '-windowstyle', '-w', '-configurationname', '-config', '-outputformat', '-o', '-of', '-inputformat', '-in', '-if', '-encodedcommand', '-e', '-ec', '-encodedarguments', '-encodeda', '-ea', '-version', '-v', '-custompipename', '-settingsfile', '-settings']);

interface Heredoc {
  delimiter: string;
  tabs: boolean;
  quoted: boolean; // a quote or backslash in the delimiter word: no body line is joined at a backslash-newline
}

const ANSI_C: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };

/** PowerShell's backtick escapes; any other backtick keeps the character after it. */
const PS_ESCAPES: Record<string, string> = { '0': '\0', a: '\x07', b: '\b', e: '\x1b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' };

/** The text of a Bash `$'...'` quote with its escapes decoded, cut at a decoded NUL as Bash cuts it; an incomplete escape stays. */
function ansiC(raw: string): string {
  const decoded = raw.replace(/\\(x[0-9A-Fa-f]{1,2}|u[0-9A-Fa-f]{1,4}|U[0-9A-Fa-f]{1,8}|[0-7]{1,3}|c.|.)/gs, (_, e: string) => {
    if (/^[xuU]./.test(e)) {
      const code = parseInt(e.slice(1), 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : `\\${e}`;
    }
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8) & 0xff);
    if (/^c./s.test(e)) return String.fromCharCode(e.charCodeAt(1) & 0x1f);
    return ANSI_C[e] ?? `\\${e}`;
  });
  const nul = decoded.indexOf('\0');
  return nul < 0 ? decoded : decoded.slice(0, nul);
}

/** For a result of `scan`, the number of commands before the end of the first process substitution, or before the first operator that Bash reads on over a continued line up to a `&`, `|` or `<<`. */
const JOINED = new WeakMap<string[][], number>();

/** A reader of `scan` that yields the reader of each command list in it, which runs to its end before this one goes on. */
type Reader<T = void> = Generator<Reader, T, void>;

/**
 * The words of each command of `text`, in order: one reader from left to right that keeps quotes, comments, heredocs and
 * brackets in step, so a substitution ends at its own closing parenthesis. The commands of a substitution, of a Bash backtick
 * span, both also inside double quotes, and of a bracketed group are listed as commands of their own. The text of `cmd` is read as Bash
 * without process substitutions and continued operators, which `cmd` does not have.
 */
function scan(text: string, powershell: boolean, redirections = true, cmd = false): string[][] {
  const commands: string[][] = [];
  const join = (at = commands.length): unknown => JOINED.has(commands) || JOINED.set(commands, at);
  const escape = powershell ? '`' : '\\';
  let i = 0;
  const at = (s: string): boolean => text.startsWith(s, i);
  /** Reads the PowerShell escape at the backtick `text[i]` and moves past it; `u{<hex>}` up to 10FFFF is a code point. */
  const psEscape = (): string => {
    const u = /^`u\{([0-9A-Fa-f]{1,6})\}/.exec(text.slice(i, i + 10));
    const code = u ? parseInt(u[1]!, 16) : NaN;
    const next = text[i + 1] ?? '';
    i += code <= 0x10ffff ? u![0].length : 2;
    return code <= 0x10ffff ? String.fromCodePoint(code) : (PS_ESCAPES[next] ?? next);
  };

  /** Moves past the bodies of the heredocs a command list opened on the line that just ended. */
  const readHeredocs = (heredocs: Heredoc[]): void => {
    for (const { delimiter, tabs, quoted } of heredocs.splice(0)) {
      while (i < text.length) {
        // With an unquoted delimiter, a line that ends in an odd number of backslashes loses the last one and joins the next.
        let line = '';
        for (let join = true; join && i < text.length; ) {
          const end = text.indexOf('\n', i);
          line += text.slice(i, end < 0 ? text.length : end).replace(/\r$/, '');
          i = end < 0 ? text.length : end + 1;
          join = !quoted && /(?<!\\)\\*$/.exec(line)![0].length % 2 === 1;
          if (join) line = line.slice(0, -1);
        }
        if (tabs) line = line.replace(/^\t+/, '');
        if (line === delimiter) break;
      }
    }
  };

  /** Lists the commands of the Bash backtick span at `text[i]` and moves past it; `escaped` matches what a backslash escapes in it. */
  const backticks = (escaped: RegExp): string => {
    let j = i + 1;
    while (j < text.length && text[j] !== '`') j += text[j] === '\\' ? 2 : 1;
    const inner = scan(text.slice(i + 1, j).replace(escaped, '$1'), false, redirections, cmd);
    if (JOINED.has(inner)) join(commands.length + JOINED.get(inner)!);
    for (const words of inner) commands.push(words);
    i = j + 1;
    return '``';
  };

  /** A double-quoted text from after its opening quote; the commands of its substitutions are listed. */
  const doubleQuoted = function* (): Reader<string> {
    let raw = '';
    while (i < text.length) {
      if (powershell && at('""')) {
        raw += '"';
        i += 2;
      } else if (text[i] === '"') break;
      else if (powershell && text[i] === '`') raw += psEscape();
      else if (text[i] === escape) {
        const next = text[i + 1] ?? '';
        raw += /[$`"\\\n]/.test(next) ? (next === '\n' ? '' : next) : `\\${next}`;
        i += 2;
      } else if (at('$(')) {
        i += 2;
        yield list(')');
        raw += '$()';
      } else if (!powershell && text[i] === '`') raw += backticks(/\\([`\\$"])/g);
      else raw += text[i++];
    }
    i += 1;
    return raw;
  };

  /** Reads commands up to an unquoted `close` (the end of the text when it is empty) and moves past it. */
  const list = function* (close: string): Reader {
    // The heredocs of this list: a substitution reads its own at its own line ends, and the outer list reads its own after.
    const heredocs: Heredoc[] = [];
    let words: string[] = [];
    let word: string | undefined;
    let redirected = false; // the word belongs to a redirection
    let bare = true; // no quote, escape or substitution is in the word
    let joint = false; // nothing is in the word behind its last process substitution
    const add = (s: string, plain = false): void => {
      bare = plain && (word === undefined || bare);
      word = (word ?? '') + s;
      joint = false;
    };
    const endWord = (): void => {
      if (word === undefined) return;
      // A process substitution alone is no subcommand, so it is listed as an option.
      if (redirections || !redirected) words.push(joint && word.length === 3 ? `-${word}` : word);
      word = undefined;
      redirected = false;
    };
    /** Ends the word before a redirection; an unquoted number (or `*` of PowerShell) that touches the operator belongs to it. */
    const endOperand = (): void => {
      redirected ||= bare && (powershell ? /^(?:\d+|\*)$/ : /^\d+$/).test(word ?? '');
      endWord();
    };
    const endCommand = (): void => {
      endWord();
      if (words.length) commands.push(words);
      words = [];
    };
    while (i < text.length) {
      const c = text[i]!;
      if (close && c === close) {
        i += 1;
        break;
      }
      if (c === '\n' || c === '\r') {
        endCommand();
        i += c === '\r' && text[i + 1] === '\n' ? 2 : 1;
        if (!powershell) readHeredocs(heredocs);
      } else if (c === ' ' || c === '\t') {
        endWord();
        i += 1;
      } else if (c === escape) {
        const next = text[i + 1];
        if (next === '\n' || next === '\r') i += text.startsWith('\r\n', i + 1) ? 3 : 2;
        else if (powershell) add(psEscape());
        else {
          add(next ?? '');
          i += 2;
        }
      } else if (powershell && word === undefined && at('<#')) {
        const end = text.indexOf('#>', i + 2);
        i = end < 0 ? text.length : end + 2;
      } else if (c === '#' && word === undefined) {
        while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i += 1;
      } else if (powershell && word === undefined && /^@(['"])[ \t]*\r?\n/.test(text.slice(i, i + 64))) {
        // A here-string: its body runs from after the opening line to a line that starts with its quote and `@`.
        const quote = text[i + 1]!;
        const open = text.indexOf('\n', i);
        const end = text.indexOf(`\n${quote}@`, open);
        const stop = end > open ? end - (text[end - 1] === '\r' ? 1 : 0) : text.length;
        // An `@"` body reads its backtick escapes as double quotes do.
        let body = '';
        for (i = open + 1; i < stop; ) body += quote === '"' && text[i] === '`' ? psEscape() : text[i++];
        add(body);
        i = end < 0 ? text.length : end + 3;
      } else if (c === "'" && powershell) {
        let raw = '';
        for (i += 1; i < text.length && !(text[i] === "'" && text[i + 1] !== "'"); i += 1) {
          raw += text[i];
          if (text[i] === "'") i += 1;
        }
        add(raw);
        i += 1;
      } else if (c === "'") {
        const end = text.indexOf("'", i + 1);
        add(text.slice(i + 1, end < 0 ? text.length : end));
        i = end < 0 ? text.length : end + 1;
      } else if (!powershell && at("$'")) {
        let j = i + 2;
        while (j < text.length && text[j] !== "'") j += text[j] === '\\' ? 2 : 1;
        add(ansiC(text.slice(i + 2, j)));
        i = j + 1;
      } else if (c === '"') {
        i += 1;
        add(yield* doubleQuoted());
      } else if (!powershell && !cmd && /^[<>]\(/.test(text.slice(i, i + 2))) {
        i += 2;
        yield list(')');
        join();
        add(`${c}()`);
        joint = true;
      } else if (!powershell && c === '`') add(backticks(/\\([`\\$])/g));
      else if (!powershell && (at('<<-') || (at('<<') && !at('<<<')))) {
        endOperand();
        const tabs = at('<<-');
        i += tabs ? 3 : 2;
        while (text[i] === ' ' || text[i] === '\t') i += 1;
        let delimiter = '';
        const start = i;
        while (i < text.length && !/[\s;&|<>()]/.test(text[i]!)) {
          if (at("$'")) {
            let j = i + 2;
            while (j < text.length && text[j] !== "'") j += text[j] === '\\' ? 2 : 1;
            delimiter += ansiC(text.slice(i + 2, j));
            i = j + 1;
          } else if (at('$"')) i += 1;
          else if (text[i] === '"') {
            // A double-quoted part drops a backslash before `$`, a backtick, `"`, `\` or a line feed, and that line feed too.
            for (i += 1; i < text.length && text[i] !== '"'; i += 1) {
              const escaped = text[i] === '\\' && /[$`"\\\n]/.test(text[i + 1] ?? '');
              if (escaped) i += 1;
              if (!escaped || text[i] !== '\n') delimiter += text[i];
            }
            i += 1;
          } else if (text[i] === "'") {
            const end = text.indexOf(text[i]!, i + 1);
            const stop = end < 0 ? text.length : end;
            delimiter += text.slice(i + 1, stop);
            i = stop + 1;
          } else if (text[i] === '\\') {
            delimiter += text[i + 1] ?? '';
            i += 2;
          } else delimiter += text[i++];
        }
        heredocs.push({ delimiter, tabs, quoted: /['"\\]/.test(text.slice(start, i)) });
      } else if (c === '>' || c === '<' || (c === '&' && text[i + 1] === '>')) {
        const substitution = !powershell && c !== '&' && text[i + 1] === '('; // `2<(...)` is two words
        if (c === '&' || substitution) endWord(); else endOperand();
        // Bash drops a continued line inside the operator and before the `-` of `>&-`.
        const operator = powershell || cmd ? /[<>&|]+/y : /(?:(?:\\\r?\n)*(?:[&|]|[<>](?!\()))+/y;
        operator.lastIndex = i;
        const read = operator.exec(text)![0];
        i += read.length;
        if (/\n(?:[&|]|<<)/.test(read)) join();
        // `>&-` of Bash and `>&1` of PowerShell are whole: text directly after them is a word.
        const whole = powershell ? /1/y : cmd ? /[ \t]{0,63}-/y : /(?:[ \t]|\\\r?\n)*-/y;
        whole.lastIndex = i;
        const closed = !redirections && read.endsWith('&') ? whole.exec(text) : null;
        i += closed?.[0].length ?? 0;
        redirected ||= !substitution && !closed;
      } else if (c === '(' || (powershell && c === '{')) {
        // A bracketed group: its commands are listed on their own, and the command around it goes on after it.
        const outer = words;
        const pending: string | undefined = word ?? (redirected && !redirections ? '' : undefined);
        words = [];
        word = undefined;
        i += 1;
        yield list(c === '(' ? ')' : '}');
        words = outer;
        word = pending === undefined ? undefined : `${pending}()`;
      } else if (c === ';' || c === '&' || c === '|' || c === ')' || (powershell && c === '}')) {
        endCommand();
        i += 1;
      } else {
        add(c, true);
        i += 1;
      }
    }
    endCommand();
  };

  // The open readers are kept here and not on the call stack, so brackets of any depth can be read.
  const open = [list('')];
  while (open.length) {
    const { done, value } = open.at(-1)!.next();
    if (done) open.pop();
    else open.push(value);
  }
  return commands;
}

/** Whether the `git commit` arguments hold `-n` (`--no-verify`) in a short option cluster, before an option whose value follows. */
function commitSkipsHooks(args: string[]): boolean {
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    if (COMMIT_VALUES.has(arg)) i += 1;
    else if (/^-[^-]/.test(arg)) {
      for (let k = 1; k < arg.length; k += 1) {
        if (arg[k] === 'n') return true;
        if (COMMIT_SHORT_VALUES.includes(arg[k]!)) {
          // The value is the rest of the cluster, or the next word when the cluster ends here.
          if (k === arg.length - 1) i += 1;
          break;
        }
      }
    }
  }
  return false;
}

/** Whether a single-dash option cluster such as `-xdf` holds `letter`. */
function cluster(arg: string, letter: string): boolean {
  return /^-[A-Za-z]+$/.test(arg) && arg.includes(letter);
}

/** The place of the subcommand of a git command, after the options of git itself. */
function subcommandAt(words: string[]): number {
  let at = 1;
  while (at < words.length && words[at]!.startsWith('-')) at += GIT_VALUES.has(words[at]!) ? 2 : 1;
  return at;
}

/** Settings that turn the git hooks off, give a command another name, read another file of settings, or add to a push. A refusal names one in this form, without the text of the command, which can hold a secret. */
const GUARDED_SETTINGS = ['core.hooksPath', 'alias.<name>', 'include.path', 'includeIf.<condition>.path', 'remote.<name>.push', 'remote.<name>.mirror']
  .map((name) => ({ name, pattern: new RegExp(`^${name.replace(/\./g, '\\.').replace(/<\w+>/, '.+')}$`, 'is') }));
const guardedName = (setting: string): string | undefined => GUARDED_SETTINGS.find(({ pattern }) => pattern.test(setting))?.name;
/** The assignment of a variable that holds settings of git. */
const SETTING_VARIABLE = /^(GIT_CONFIG_(?:COUNT|PARAMETERS|KEY_\d+))=/i;
/** The options of `git config` whose value is the next word. */
const CONFIG_VALUES = new Set(['-f', '--file', '--blob', '--type', '--default', '--comment', '--value', '--url']);

/** The guarded setting that a git command sets, for itself with `-c` or `--config-env`, or for later commands with `git config`. */
function guardedSetting(words: string[]): string | undefined {
  const at = subcommandAt(words);
  for (let k = 1; k < at; k += GIT_VALUES.has(words[k]!) ? 2 : 1) {
    const next = words[k + 1] ?? '';
    // git ends the name at the first `=` of `-c`, and at the last one of `--config-env`.
    const name = words[k] === '-c' ? next.replace(/=.*$/s, '') : /^--config-env=(.*)=/s.exec(words[k] === '--config-env' ? `--config-env=${next}` : words[k]!)?.[1];
    if (name && guardedName(name)) return guardedName(name);
  }
  let unset = false;
  let verb = false;
  for (let k = at + 1; words[at] === 'config' && k < words.length; k += 1) {
    const word = words[k]!;
    // The first word that is no option is the name, or the name follows `set` or `unset`. Any other subcommand reads.
    if (word.startsWith('--get')) return undefined;
    if (word === '--unset' || word === '--unset-all') unset = true;
    else if (CONFIG_VALUES.has(word)) k += 1;
    else if (!verb && (word === 'set' || word === 'unset')) {
      verb = true;
      unset ||= word === 'unset';
    } else if (!word.startsWith('-')) return unset || k < words.length - 1 ? guardedName(word) : undefined;
  }
  return undefined;
}

/** Whether the words of a git command (`words[0]` is its name) run an operation that cannot be taken back. */
function irreversible(words: string[]): boolean {
  const at = subcommandAt(words);
  const sub = words[at];
  const args = words.slice(at + 1);
  if (sub === undefined) return false;
  if (args.includes('--no-verify')) return true;
  switch (sub) {
    case 'reset':
      return args.includes('--hard');
    case 'push':
      return args.some((a) => a === '--force' || a === '--mirror' || a.startsWith('--force-with-lease') || cluster(a, 'f') || /^\+./.test(a));
    case 'clean':
      return args.some((a) => a === '--force' || cluster(a, 'f'));
    // The branch name may be attached to `-b` or `-B` of checkout and to `-c` or `-C` of switch, so a cluster is read up to that letter.
    case 'checkout':
      return args.some((a) => a === '--force' || cluster(a.replace(/^(-[^bB]*)[bB].*$/, '$1'), 'f')) || (args[0] === '--' && args.length > 1) || (args.length === 1 && args[0] === '.');
    case 'switch':
      return args.some((a) => a === '--force' || a === '--discard-changes' || cluster(a.replace(/^(-[^cC]*)[cC].*$/, '$1'), 'f'));
    case 'commit':
      return commitSkipsHooks(args);
    default:
      return false;
  }
}

/** The `gh` subcommands that change the repository, a secret, a variable or the state of a workflow. */
const GH_CHANGES = new Set(['repo archive', 'repo delete', 'repo edit', 'repo rename', 'repo unarchive', 'secret delete', 'secret remove', 'secret set', 'variable delete', 'variable remove', 'variable set', 'workflow disable', 'workflow enable']);
/** The options of `gh api` and of `gh pr merge` that take a value; a field or an input makes a request without a method a POST. */
const GH_API_VALUES = new Set(['-X', '--method', '-f', '--raw-field', '-F', '--field', '--input', '-H', '--header', '-q', '--jq', '-t', '--template', '-p', '--preview', '--cache', '--hostname']);
const GH_MERGE_VALUES = new Set(['-R', '--repo', '-b', '--body', '-F', '--body-file', '-t', '--subject', '-A', '--author-email', '--match-head-commit']);
/** The repository itself, or its rulesets, branch protection, environments, or Actions permissions, secrets, variables and workflow states. */
const GH_ENDPOINT = /^(?:https:\/\/api\.github\.com\/|\/?)repos\/(?:(?:[^/$][^/]*\/[^/]+|\$[^/]*(?:\/\$[^/]*)?)$|(?:\$[^/]*|[^/]+\/[^/]+)\/(?:rulesets|branches\/[^/]+(?:\/[^/]+)*\/protection|environments|actions\/(?:permissions|secrets|variables|workflows\/[^/]+\/(?:enable|disable)))(?:\/|$))/;
const GH_MUTATION = /\b(?:(?:create|update|delete)(?:BranchProtectionRule|RepositoryRuleset|Environment)|updateRepository|(?:un)?archiveRepository)\b/;

/** The options, each with its value, and the operands, as `gh` reads them; `takes` names the options with a value. */
function ghArguments(args: string[], takes: Set<string>): { options: Array<[string, string?]>; operands: string[] } {
  const options: Array<[string, string?]> = [];
  const operands: string[] = [];
  for (let k = 0; k < args.length; k += 1) {
    const word = args[k]!;
    if (word === '--') return { options, operands: [...operands, ...args.slice(k + 1)] };
    if (!/^-./.test(word)) {
      operands.push(word);
      continue;
    }
    // A cluster of short options ends at `=` or at the first one that takes a value, attached or as the next word.
    const names = word.startsWith('--') ? [word.replace(/=.*$/s, '')] : [...word.slice(1).replace(/=.*$/s, '')].map((c) => `-${c}`);
    const last = names.findIndex((n) => takes.has(n));
    const rest = word.startsWith('--') ? /=(.*)$/s.exec(word)?.[1] : word.slice(last + 2).replace(/^=(?=.)/s, '') || undefined;
    names.slice(0, last < 0 ? undefined : last).forEach((n) => options.push([n, rest]));
    if (last >= 0) options.push([names[last]!, rest ?? args[(k += 1)]]);
  }
  return { options, operands };
}

/** The `gh` command, without its values, when it passes over or changes what GitHub holds for the repository, or undefined. */
function guardedGh(words: string[]): string | undefined {
  // Before a subcommand, `gh` takes the next word as the value of each `--<name>` and `-<letter>` without `=`.
  const path: number[] = [];
  for (let k = 1; k < words.length && words[k] !== '--' && path.length < (words[path[0] ?? 0] === 'api' ? 1 : 2); k += 1) {
    if (/^[^-]/.test(words[k]!)) path.push(k);
    else if (/^(?:--[^=]+|-[^=])$/.test(words[k]!)) k += 1;
  }
  const name = path.length === 2 || words[path[0] ?? 0] === 'api' ? path.map((k) => words[k]).join(' ') : '';
  const args = words.filter((_, k) => k > 0 && !path.includes(k));
  if (GH_CHANGES.has(name)) return `gh ${name}`;
  if (name === 'pr merge') return ghArguments(args, GH_MERGE_VALUES).options.some(([n, v]) => n === '--admin' && /^(?:1|t|true)$/i.test(v ?? 'true')) ? 'gh pr merge --admin' : undefined;
  if (name !== 'api') return undefined;
  const { options, operands: [endpoint = ''] } = ghArguments(args, GH_API_VALUES);
  const fields = options.filter(([n]) => /^(?:-[fF]|--(?:raw-)?field|--input)$/.test(n));
  if (endpoint === 'graphql') return fields.some(([n, v = '']) => n !== '--input' && /^query=(?!@)[^]*\bmutation\b/.test(v) && GH_MUTATION.test(v)) ? 'gh api graphql' : undefined;
  const method = options.filter(([n]) => n === '-X' || n === '--method').at(-1)?.[1] ?? (fields.length ? 'POST' : 'GET');
  return method.toUpperCase() !== 'GET' && GH_ENDPOINT.test(endpoint.replace(/[?#].*$/s, '')) ? 'gh api' : undefined;
}

/** The commands that `find` runs: the words from `-exec`, `-execdir`, `-ok` or `-okdir` to the next `;` or `{} +`, and none without that end. */
function findCommands(words: string[]): string[][] {
  const commands: string[][] = [];
  let from = 0;
  words.forEach((word, k) => {
    if (from && (word === ';' || (word === '+' && words[k - 1] === '{}'))) {
      commands.push(words.slice(from, k));
      from = 0;
    } else if (!from && /^-(?:exec|ok)(?:dir)?$/.test(word)) from = k + 1;
  });
  return commands;
}

/** The text that `eval` or `trap` of Bash runs, or undefined. A chain of `eval` is read at once, so that a long one costs no more: `wait` counts the readings it leaves out. */
function builtinText(words: string[], cmd = false): { text: string; wait?: number } | undefined {
  const trap = words[0] === 'trap' && words.slice(1).find((w) => !w.startsWith('-'));
  if (trap) return { text: trap };
  if (words[0] !== 'eval') return undefined;
  const text = words.slice(words[1] === '--' ? 2 : 1).join(' ');
  const chain = /^(?:eval +(?:-- +)?)*/.exec(text)![0];
  if (!/[^\w ./:=+-]/.test(text)) return { text: text.slice(chain.length) };
  // Another reading of a text without these characters gives the same words. `$()`, `<()`, `a()` and two backticks stand for what was read.
  if (cmd || /['"\\`;&|()<>\t\r\n]|(?:^| )#/.test(text.replace(/[^\s'"\\`;&|()](?:\(\))+|``/g, 'x'))) return { text };
  return { text: text.slice(chain.length), wait: chain.split('eval').length - 1 };
}

/** The command text a shell runs from its arguments (`bash -c`, `pwsh -Command`, `cmd /c`), or undefined when it runs a script. */
function innerCommand(name: string, words: string[]): { text: string; powershell: boolean; cmd?: boolean } | undefined {
  if (BASH_SHELLS.has(name)) {
    // The command string is the first operand when an option cluster before it holds `c`; a script operand ends the options.
    let command = false;
    for (let k = 1; k < words.length; k += 1) {
      const w = words[k]!;
      if (w === '--' || w === '-') return command ? (words[k + 1] === undefined ? undefined : { text: words[k + 1]!, powershell: false }) : undefined;
      if (/^[-+][oO]$/.test(w) || w === '--rcfile' || w === '--init-file') k += 1;
      else if (/^-[A-Za-z]+$/.test(w)) {
        command ||= w.includes('c');
        if (name === 'bash') k += w.replace(/[^oO]/g, '').length; // each `o` or `O` of a `bash` cluster takes the next word
      }
      else if (!/^(?:--|\+)/.test(w)) return command ? { text: w, powershell: false } : undefined;
    }
    return undefined;
  }
  if (name === 'pwsh' || name === 'powershell') {
    for (let k = 1; k < words.length; k += 1) {
      const w = words[k]!.toLowerCase();
      if (!w.startsWith('-')) return undefined; // a positional word is the script file
      const key = w.replace(/^--?/, '').replace(/:.*$/, '');
      if (key && 'command'.startsWith(key)) return { text: words.slice(k + 1).join(' '), powershell: true };
      if (key && 'file'.startsWith(key)) return undefined;
      if (PWSH_VALUES.has(`-${key}`)) k += 1;
    }
    return undefined;
  }
  if (name === 'cmd') {
    for (let k = 1; k < words.length; k += 1) {
      const w = words[k]!;
      if (/^\/[ck]$/i.test(w)) return { text: words.slice(k + 1).join(' '), powershell: false, cmd: true };
      if (!/^(?:\/|-[<>]\(\)$)/.test(w)) return undefined; // Bash names a process substitution `/dev/fd/<n>`
    }
  }
  return undefined;
}

/**
 * A command of `text` that is refused, the outer ones before the texts in them: git that cannot be taken back, as its words, or, with `settings`,
 * the same read without the redirections, named by its subcommand, and so also a guarded setting or variable that it sets, the commands of `find`,
 * `eval` and `trap`, and after these a guarded `gh` command;
 * a shell's own command is read again, at any depth.
 */
function refusedGit(text: string, powershell: boolean, settings: boolean): { git: string; lost: boolean } | undefined {
  const work: Array<{ text: string; powershell: boolean; cmd?: boolean; wait?: number }> = [{ text, powershell }];
  // A git command later in the text keeps its refusal, so this one waits.
  let gh: string | undefined;
  let joined = false;
  for (const item of work) {
    if (item.wait) work.push({ ...item, wait: item.wait - 1 });
    const commands = item.wait ? [] : scan(item.text, item.powershell, !settings, item.cmd);
    for (const [k, all] of commands.entries()) {
      joined ||= k >= (JOINED.get(commands) ?? Infinity);
      let at = 0;
      while (at < all.length && (WRAPPERS.has(all[at]!) || /^[A-Za-z_]\w*=/.test(all[at]!))) at += 1;
      const words = all.slice(at);
      const name = (words[0] ?? '').toLowerCase().replace(/^.*[\\/]/, '').replace(/\.exe$/, '');
      if (settings) {
        const setting = name === 'git' && guardedSetting(words);
        if (setting) return { git: `git ... ${setting} ...`, lost: false };
        if (name === 'gh') gh ??= guardedGh(words);
        // The value of `$env:<variable> =` of PowerShell can look like the path of a program, so it is read before the name.
        const env = /^\$env:(.*)/is.exec(words[1]?.startsWith('=') ? `${words[0]}=` : (words[0] ?? ''))?.[1];
        const set = item.powershell && env ? [env] : name === 'git' ? all.slice(0, at) : words[0] === 'export' ? words : [];
        const variable = set.map((w) => SETTING_VARIABLE.exec(w)?.[1]?.toUpperCase().replace(/\d+/, '<n>')).find(Boolean);
        if (variable) return { git: item.powershell && env ? `$env:${variable}=...` : name === 'git' ? `${variable}=... git ...` : `export ${variable}=...`, lost: false };
        if (name === 'find') for (const command of findCommands(words)) commands.push(command);
      }
      // A setting comes first, as on its own. The second pass, an input from its first joined text on, and a command that holds `<()` name no other word, which can hold a secret; `--no-verify` refuses any subcommand.
      const short = settings || joined || (!item.powershell && !item.cmd && words.some((w) => /[<>]\(\)/.test(w)));
      if (name === 'git' && irreversible(words)) return { git: short ? `git ... ${/^(?:reset|push|clean|checkout|switch|commit)$/.exec(words[subcommandAt(words)]!)?.[0] ?? '--no-verify'} ...` : words.join(' '), lost: true };
      const own = settings && !item.powershell ? builtinText(words, item.cmd) : undefined;
      const inner = own === undefined ? innerCommand(name, words) : { ...own, powershell: false, cmd: item.cmd };
      // Each inner text is shorter than the text it came from, so the work list ends.
      if (inner && inner.text.length < item.text.length) work.push(inner);
    }
  }
  return gh ? { git: `${gh} ...`, lost: false } : undefined;
}

/** Decides on the `command` of a Bash or PowerShell event, from the dispatcher and from `aidlc hook protect-git`; reads no config. */
export function protectGit(event: HookEvent): HookResult {
  const command = event.tool_input?.['command'];
  if ((event.tool_name !== 'Bash' && event.tool_name !== 'PowerShell') || typeof command !== 'string') return { exitCode: 0 };
  const powershell = event.tool_name === 'PowerShell';
  const refused = refusedGit(command, powershell, false) ?? refusedGit(command, powershell, true);
  if (!refused) return { exitCode: 0 };
  const { git, lost } = refused;
  if (!lost && git.startsWith('gh ')) return { exitCode: 2, stderr: `Blocked: the command ${JSON.stringify(git)} passes over or changes the rules, the secrets, the workflows or the settings of the repository on GitHub. The owner runs it by hand if it is needed.` };
  const reason = lost ? 'discards work or history that cannot be taken back (CLAUDE.md, Hard limits)' : 'sets what can turn the git hooks off, or give a refused command another form';
  return { exitCode: 2, stderr: `Blocked: the git command ${JSON.stringify(git)} ${reason}. The owner runs it by hand if it is needed.` };
}
