// `designlang check <paths...>`: run Brand Check over files against a design
// system. The system comes from a local token file (free, offline) or from a
// saved project on the Brand Context Server; either way the source code is
// checked here and never leaves the machine.

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { stripControl, cleanDeep, checkSource, mergeResults, applyFixes, unifiedDiff, loadSystem, sanitizeSystem, systemIsEmpty, formatText, formatMarkdown, formatGithub } from './index.js';

const SCAN_EXT = new Set(['css', 'scss', 'sass', 'less', 'pcss', 'html', 'htm', 'vue', 'svelte', 'astro', 'mdx', 'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'out', 'coverage', '.turbo', '.cache', '.vercel', '.svelte-kit']);
const MAX_FILES = 5000;
const MAX_FILE_BYTES = 1024 * 1024;

function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        i++;
        if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*';
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '{') re += '(?:';
    else if (c === '}') re += ')';
    else if (c === ',') re += '|';
    else re += c.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

function walk(dir, visit) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(join(dir, e.name), visit); }
    else if (e.isFile()) visit(join(dir, e.name));
  }
}

const scannable = (file) => {
  const name = file.split(sep).pop();
  const ext = name.split('.').pop().toLowerCase();
  return SCAN_EXT.has(ext) && !/\.min\./.test(name) && !/\.d\.ts$/.test(name);
};

// Files, directories and glob patterns -> a sorted list of file paths.
export function expandPaths(inputs, cwd = process.cwd()) {
  const found = new Set();
  const add = (f) => { if (found.size < MAX_FILES) found.add(f); };
  for (const input of inputs) {
    if (/[*?{]/.test(input)) {
      const parts = input.split('/');
      const fixed = [];
      for (const p of parts) { if (/[*?{]/.test(p)) break; fixed.push(p); }
      const base = resolve(cwd, fixed.join('/') || '.');
      const re = globToRegExp(input.startsWith('./') ? input.slice(2) : input);
      walk(base, (f) => {
        const rel = relative(cwd, f).split(sep).join('/');
        if (re.test(rel) && scannable(f)) add(f);
      });
      continue;
    }
    const p = resolve(cwd, input);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, (f) => { if (scannable(f)) add(f); });
    else if (st.isFile()) add(p);
  }
  return [...found].sort();
}

async function fetchRemoteSystem(base, key) {
  const root = String(base).replace(/\/+$/, '');
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(root);
  if (!local && !root.startsWith('https://')) throw new Error('--context must be an https:// URL');
  if (!/^dlk_[A-Za-z0-9_-]{20,}$/.test(key || '')) throw new Error('A context key is required: set DESIGNLANG_KEY or pass --key.');
  const res = await fetch(`${root}/api/context/system`, {
    headers: { authorization: `Bearer ${key}`, accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 401) throw new Error('The context key was rejected. It may have been revoked.');
  if (res.status === 429) throw new Error('Rate limited by the Brand Context Server. Try again in a minute.');
  if (!res.ok) throw new Error(`Brand Context Server returned ${res.status}.`);
  const body = await res.json();
  return sanitizeSystem(body.system);
}

export async function resolveSystem(opts) {
  if (opts.context) return fetchRemoteSystem(opts.context, opts.key || process.env.DESIGNLANG_KEY);
  if (!opts.tokens) throw new Error('Pass --tokens <file> (designlang tokens, a snapshot, or a CSS variables file) or --context <url>.');
  const raw = readFileSync(resolve(opts.tokens), 'utf8');
  return loadSystem(raw);
}

// Returns { output, exitCode, report }. The caller prints and exits.
export async function runCheck(inputs, opts = {}) {
  const system = await resolveSystem(opts);
  if (systemIsEmpty(system)) throw new Error('No colours, scales or fonts found in the design system. Is this the right file?');

  const files = expandPaths(inputs?.length ? inputs : ['.']);
  if (!files.length) throw new Error('No files to check. Pass files, a directory or a glob such as "src/**/*.tsx".');

  const options = {
    tolerance: Number.isFinite(opts.tolerance) ? opts.tolerance : undefined,
    allow: opts.allow || [],
    contrast: opts.contrast !== false,
  };
  Object.keys(options).forEach((k) => options[k] === undefined && delete options[k]);

  const results = [];
  const diffs = [];
  let written = 0;
  for (const file of files) {
    let text;
    try {
      if (statSync(file).size > MAX_FILE_BYTES) continue;
      text = readFileSync(file, 'utf8');
    } catch { continue; }
    const rel = relative(process.cwd(), file).split(sep).join('/');
    const r = checkSource(text, { path: rel }, system, options);
    results.push(r);

    if (opts.fix || opts.fixAll || opts.diff) {
      const fixed = applyFixes(text, r.violations, { upTo: opts.fixAll ? 'far' : 'near' });
      if (fixed.applied) {
        if (opts.diff) diffs.push(unifiedDiff(rel, text, fixed.text));
        else { writeFileSync(file, fixed.text); written += fixed.applied; }
      }
    }
  }

  const report = mergeResults(results);
  const format = opts.format || (opts.annotations === 'github' ? 'github' : 'text');
  let output;
  if (opts.diff) output = stripControl(diffs.join('\n')) || 'Nothing to fix automatically.\n';
  else if (format === 'json') output = JSON.stringify(cleanDeep({ summary: report.summary, files: results.map(({ path, lang, violations, summary }) => ({ path, lang, summary, violations: violations.map(({ fix, ...v }) => ({ ...v, fixable: !!fix })) })) }), null, 2);
  else if (format === 'markdown') output = formatMarkdown(report);
  else if (format === 'github') output = formatGithub(report);
  else output = formatText(report, { color: !!opts.color });
  if (written) output += `\nApplied ${written} fix(es).`;

  const failOn = opts.failOn || 'error';
  const failed = failOn === 'none' ? false
    : failOn === 'warn' ? report.summary.errors + report.summary.warnings > 0
      : report.summary.errors > 0;
  return { output, exitCode: failed ? 1 : 0, report };
}
