// Output hygiene. Anything derived from user code or a design system can carry
// terminal escape sequences (ESC [ ... to move the cursor, rewrite earlier
// lines, set the title) or direction overrides that make text read differently
// than it is. Strip them before the text reaches a terminal, a PR comment or
// an agent.
//
// Built with the RegExp constructor and escaped strings so no raw line
// separator ever sits inside a regex literal.

const COMMON = '\\u007f-\\u009f\\u2028\\u2029\\u202a-\\u202e\\u2066-\\u2069';
// C0 controls except TAB and LF, DEL, C1 controls (8-bit CSI, OSC...), line and
// paragraph separators, and the bidi embedding / override / isolate marks.
const UNSAFE = new RegExp(`[\\u0000-\\u0008\\u000b-\\u001f${COMMON}]`, 'g');
// For code returned as data, carriage returns are kept so CRLF files survive.
const UNSAFE_KEEP_CR = new RegExp(`[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f${COMMON}]`, 'g');

export function stripControl(value, { keepCR = false } = {}) {
  return String(value ?? '').replace(keepCR ? UNSAFE_KEEP_CR : UNSAFE, '');
}

// Strip every string in a JSON-like value. Keys are cleaned too.
export function cleanDeep(value, opts) {
  if (typeof value === 'string') return stripControl(value, opts);
  if (Array.isArray(value)) return value.map((v) => cleanDeep(v, opts));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[stripControl(k)] = cleanDeep(v, opts);
    return out;
  }
  return value;
}
