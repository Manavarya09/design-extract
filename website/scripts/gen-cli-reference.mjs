// Generate the CLI reference data from bin/design-extract.js.
//
//   node scripts/gen-cli-reference.mjs           write lib/docs/cli-reference.json
//   node scripts/gen-cli-reference.mjs --check   exit 1 if the file is out of date
//
// The reference page reads the JSON, so the website build never needs the
// repo root (the website deploys on its own). A test fails when the committed
// JSON no longer matches the CLI source.
//
// The parser reads the commander chain statically: calls that start a line at
// two-space indent (.command, .argument, .option, .requiredOption,
// .description, .alias). It does not run the CLI, so there are no side effects.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const BIN_PATH = join(here, '..', '..', 'bin', 'design-extract.js');
export const PKG_PATH = join(here, '..', '..', 'package.json');
export const OUT_PATH = join(here, '..', 'lib', 'docs', 'cli-reference.json');

const CALL = /^ {2}\.(command|argument|option|requiredOption|description|alias)\(/gm;

// The text between the parenthesis at `open` and its match, skipping strings.
function balanced(src, open) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (ch === '\'' || ch === '"' || ch === '`') {
      for (i++; i < src.length && src[i] !== ch; i++) if (src[i] === '\\') i++;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') { depth--; if (depth === 0) return src.slice(open + 1, i); }
  }
  throw new Error('unbalanced parenthesis in CLI source');
}

// Split on top-level commas.
function splitArgs(text) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\'' || ch === '"' || ch === '`') {
      for (i++; i < text.length && text[i] !== ch; i++) if (text[i] === '\\') i++;
      continue;
    }
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth--;
    else if (ch === ',' && depth === 0) { out.push(text.slice(start, i).trim()); start = i + 1; }
  }
  const last = text.slice(start).trim();
  if (last) out.push(last);
  return out;
}

const STRING_EXPR = /^(?:\s*(?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`$\\]*`)\s*(?:\+|$))+$/;

// A string literal, or several joined with +. Null for anything else.
function str(raw) {
  if (raw == null || !STRING_EXPR.test(raw)) return null;
  // Only quoted literals and + are allowed by the check above, so this
  // evaluates a constant string expression and nothing else.
  return Function(`"use strict"; return (${raw});`)();
}

function literal(raw) {
  if (raw == null) return undefined;
  const s = str(raw);
  if (s !== null) return s;
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return undefined;
}

export function parseFlags(flags) {
  const out = { flags, short: null, long: null, arg: null, required: false, variadic: false, negated: false };
  for (const part of flags.split(/[ ,|]+/).filter(Boolean)) {
    if (/^-[a-zA-Z]$/.test(part)) out.short = part;
    else if (/^--[\w-]+$/.test(part)) out.long = part;
    else if (/^<.+>$/.test(part)) { out.arg = part.slice(1, -1); out.required = true; }
    else if (/^\[.+\]$/.test(part)) { out.arg = part.slice(1, -1); }
  }
  if (out.arg && out.arg.endsWith('...')) { out.variadic = true; out.arg = out.arg.slice(0, -3); }
  out.negated = !!out.long && out.long.startsWith('--no-');
  return out;
}

function parseOption(args, mandatory) {
  const flags = str(args[0]);
  if (flags == null) throw new Error(`option flags are not a string: ${args[0]}`);
  const o = parseFlags(flags);
  o.description = str(args[1]) ?? '';
  // option(flags, description, default) or option(flags, description, parser, default)
  const dflt = args.length >= 4 ? literal(args[3]) : literal(args[2]);
  if (dflt !== undefined) o.default = dflt;
  if (mandatory) o.mandatory = true;
  return o;
}

function parseUsage(spec) {
  const [name, ...rest] = spec.trim().split(/\s+/);
  const args = rest.map((a) => {
    const required = a.startsWith('<');
    const inner = a.slice(1, -1);
    return { name: inner.replace(/\.\.\.$/, ''), required, variadic: inner.endsWith('...') };
  });
  return { name, args };
}

/**
 * @param {string} src contents of bin/design-extract.js
 * @returns {{ root: object, commands: object[] }}
 */
export function parseCliSource(src) {
  const root = { name: 'designlang', description: '', arguments: [], options: [] };
  const commands = [];
  let cur = root;
  for (const m of src.matchAll(CALL)) {
    const method = m[1];
    const open = m.index + m[0].length - 1;
    const args = splitArgs(balanced(src, open));
    if (method === 'command') {
      const { name, args: a } = parseUsage(str(args[0]));
      cur = { name, description: '', arguments: a, options: [] };
      commands.push(cur);
    } else if (method === 'argument') {
      const spec = str(args[0]);
      cur.arguments.push({ name: spec.slice(1, -1).replace(/\.\.\.$/, ''), required: spec.startsWith('<'), variadic: spec.endsWith('...>') || spec.endsWith('...]'), description: str(args[1]) ?? '' });
    } else if (method === 'option') {
      cur.options.push(parseOption(args, false));
    } else if (method === 'requiredOption') {
      cur.options.push(parseOption(args, true));
    } else if (method === 'description') {
      cur.description = str(args[0]) ?? '';
    } else if (method === 'alias') {
      cur.alias = str(args[0]);
    }
  }
  return { root, commands };
}

export function usageLine(cmd, isRoot = false) {
  const parts = ['designlang'];
  if (!isRoot) parts.push(cmd.name);
  for (const a of cmd.arguments) {
    const n = a.name + (a.variadic ? '...' : '');
    parts.push(a.required ? `<${n}>` : `[${n}]`);
  }
  if (cmd.options.length) parts.push('[options]');
  return parts.join(' ');
}

export function buildReference(src, version) {
  const { root, commands } = parseCliSource(src);
  return {
    source: 'bin/design-extract.js',
    version,
    root: { ...root, usage: usageLine(root, true) },
    commands: commands.map((c) => ({ ...c, usage: usageLine(c) })),
  };
}

export function render() {
  const src = readFileSync(BIN_PATH, 'utf8');
  const version = JSON.parse(readFileSync(PKG_PATH, 'utf8')).version;
  return `${JSON.stringify(buildReference(src, version), null, 2)}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const next = render();
  if (process.argv.includes('--check')) {
    let current = '';
    try { current = readFileSync(OUT_PATH, 'utf8'); } catch { /* missing */ }
    if (current !== next) {
      console.error('lib/docs/cli-reference.json is out of date. Run: node scripts/gen-cli-reference.mjs');
      process.exit(1);
    }
    console.log('cli-reference.json is up to date');
  } else {
    mkdirSync(dirname(OUT_PATH), { recursive: true });
    writeFileSync(OUT_PATH, next);
    const j = JSON.parse(next);
    console.log(`wrote ${OUT_PATH} (${j.commands.length} commands, ${j.root.options.length} root options)`);
  }
}
