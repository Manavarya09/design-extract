// Citation validation and the hallucination stripper.
//
// The writer may only state a value by naming a fact: {{color.primary}} in the
// text becomes a chip showing the measured value. Anything it types by hand
// (a hex, a px or ms value, a ratio, a percentage, a weight, a count, a score,
// a font name) must also exist in the ledger. A sentence with a value the
// data does not contain, or a marker that is not a fact, is removed. A block
// left with no citation is removed. Nothing is repaired or guessed.

export const MARKER = /\{\{\s*([a-z0-9._-]{1,48})\s*\}\}/gi;
const MAX_BLOCKS = 8;
const MAX_TEXT = 420;

const COUNT_NOUNS = 'buttons?|inputs?|cards?|links?|navs?|badges?|tables?|modals?|tabs?|forms?|colou?rs?|fonts?|columns?|keyframes?';
const KNOWN_FONTS = [
  'Inter', 'Roboto', 'Arial', 'Helvetica', 'Helvetica Neue', 'Georgia', 'Times New Roman', 'Garamond', 'Futura', 'Optima', 'Gill Sans',
  'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Raleway', 'Nunito', 'Work Sans', 'DM Sans', 'DM Serif', 'Space Grotesk', 'Space Mono',
  'Source Sans', 'Source Serif', 'Source Code Pro', 'Playfair Display', 'Merriweather', 'Lora', 'Oswald', 'Rubik', 'Manrope', 'Geist',
  'IBM Plex Sans', 'IBM Plex Serif', 'IBM Plex Mono', 'JetBrains Mono', 'Fira Sans', 'Fira Code', 'Menlo', 'Monaco', 'Consolas', 'Courier',
  'Courier New', 'Verdana', 'Tahoma', 'Trebuchet', 'Palatino', 'Baskerville', 'Didot', 'Bodoni', 'Avenir', 'Gotham', 'Proxima Nova',
  'Sohne', 'Sf Pro', 'San Francisco', 'Segoe UI', 'Calibri', 'Cambria', 'Univers', 'Frutiger', 'Barlow', 'Karla',
  'Mulish', 'Quicksand', 'Crimson', 'Cormorant', 'Libre Baskerville', 'Noto Sans', 'Noto Serif', 'Plus Jakarta Sans',
  'Figtree', 'Sora', 'Lexend', 'Syne', 'Satoshi', 'General Sans', 'Clash Display',
];

const norm = (s) => String(s).toLowerCase().replace(/["'`]/g, '').replace(/\s+(variable|vf)$/i, '').replace(/\s+/g, ' ').trim();
const num = (s) => String(Number(s));

// The comparable keys of every checked value in a string.
export function literalKeys(text, fontNames = null) {
  const s = String(text).replace(MARKER, ' ');
  const keys = new Set();
  for (const m of s.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi)) {
    const h = m[1].toLowerCase();
    keys.add(`hex:#${h.length === 3 ? [...h].map((c) => c + c).join('') : h}`);
  }
  for (const m of s.matchAll(/(?<![\w.#-])(-?\d+(?:\.\d+)?)\s?px\b/gi)) keys.add(`px:${num(m[1])}`);
  for (const m of s.matchAll(/(?<![\w.#-])(\d+(?:\.\d+)?)\s?ms\b/gi)) keys.add(`ms:${num(m[1])}`);
  for (const m of s.matchAll(/(?<![\w.#-])(\d+(?:\.\d+)?)\s?s\b(?![\w-])/g)) keys.add(`ms:${num(Math.round(Number(m[1]) * 1000))}`);
  for (const m of s.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)\s?:\s?1\b/g)) keys.add(`ratio:${num(m[1])}`);
  for (const m of s.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)\s?%/g)) keys.add(`pct:${num(m[1])}`);
  for (const m of s.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)\s?[×x](?![\w])/g)) keys.add(`mult:${num(m[1])}`);
  for (const m of s.matchAll(/\b(?:font[- ])?weights?:?\s+(\d{3})\b/gi)) keys.add(`wt:${m[1]}`);
  for (const m of s.matchAll(/(?<![\w.])(\d+)\s+characters?\b/gi)) keys.add(`cpl:${m[1]}`);
  for (const m of s.matchAll(/(?<![\w.])(\d+)\s*\/\s*100\b/g)) keys.add(`score:${m[1]}`);
  for (const m of s.matchAll(new RegExp(`(?<![\\w.])(\\d+)\\s+(${COUNT_NOUNS})\\b`, 'gi'))) {
    const noun = m[2].toLowerCase().replace(/^colors?$/, 'colours').replace(/s$/, '');
    keys.add(`cnt:${noun === 'colour' ? 'colour' : noun}:${m[1]}`);
  }
  for (const f of fontMentions(s, fontNames)) keys.add(`font:${norm(f)}`);
  return keys;
}

// Font names a sentence appears to use: any family from the list above, plus
// names introduced by words like "font", "typeface" or "set in".
function fontMentions(s, known) {
  const found = new Set();
  for (const f of [...KNOWN_FONTS, ...(known || [])]) {
    const re = new RegExp(`(?<![A-Za-z0-9])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9])`);
    if (re.test(s)) found.add(f);
  }
  const cap = '([A-Z][A-Za-z0-9]*(?:[ -][A-Z][A-Za-z0-9]*){0,2})';
  const patterns = [
    new RegExp(`\\b(?:typeface|typefaces|font family|font|fonts)\\s+(?:called\\s+|named\\s+)?["“'\`]?${cap}`, 'g'),
    new RegExp(`["“'\`]${cap}["”'\`]\\s+(?:font|typeface)`, 'g'),
    new RegExp(`\\b(?:set in|typeset in|paired with|pairs with|pairing of|pairs)\\s+["“'\`]?${cap}`, 'g'),
  ];
  const stop = new Set(['the', 'a', 'an', 'its', 'their', 'this', 'that', 'sans', 'serif', 'mono', 'monospace', 'bold', 'regular', 'light', 'medium', 'heading', 'headings', 'body', 'display', 'text', 'type']);
  for (const re of patterns) {
    for (const m of s.matchAll(re)) {
      const name = m[1].trim();
      if (!stop.has(name.toLowerCase())) found.add(name);
    }
  }
  return found;
}

// The keys a fact's own text provides.
export function factKeys(fact) {
  const keys = literalKeys(fact.text);
  if (fact.kind === 'font') keys.add(`font:${norm(fact.text)}`);
  return keys;
}

export function buildAllowed(ledger) {
  const allowed = new Map();
  const fonts = [];
  for (const id of ledger.order) {
    const f = ledger.facts[id];
    if (f.kind === 'font') fonts.push(f.text);
    for (const k of factKeys(f)) {
      if (!allowed.has(k)) allowed.set(k, []);
      allowed.get(k).push(id);
    }
  }
  return { allowed, fonts };
}

const URLISH = /(https?:|www\.|\]\(|<|>|`{3})/i;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

function splitSentences(text) {
  return text.split(/(?<=[.!?])\s+(?=[A-Z{])/).map((x) => x.trim()).filter(Boolean);
}

// Validate one block. Returns { block, dropped } where block is null when
// nothing citable is left.
export function validateBlock(raw, ledger, allow, { chapter = null } = {}) {
  const dropped = [];
  const kind = ['lead', 'p', 'rule'].includes(raw?.kind) ? raw.kind : 'p';
  let text = typeof raw?.text === 'string' ? raw.text.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim() : '';
  if (!text) return { block: null, dropped: [{ reason: 'empty' }] };
  if (text.length > MAX_TEXT) text = text.slice(0, MAX_TEXT);
  const kept = [];
  const cites = new Set();
  const chapterIds = chapter ? new Set(ledger.byChapter[chapter] || []) : null;

  for (const sentence of splitSentences(text)) {
    if (URLISH.test(sentence)) { dropped.push({ reason: 'link', sentence }); continue; }
    const markers = [...sentence.matchAll(MARKER)].map((m) => m[1].toLowerCase());
    const unknown = markers.find((id) => !Object.hasOwn(ledger.facts, id));
    if (unknown) { dropped.push({ reason: 'unknown_citation', sentence, id: unknown }); continue; }
    // A fact from another chapter is still real data, so it stays.
    const bad = [...literalKeys(sentence, allow.fonts)].filter((k) => !allow.allowed.has(k));
    if (bad.length) { dropped.push({ reason: 'hallucinated_value', sentence, values: bad.map((k) => k.slice(k.indexOf(':') + 1)) }); continue; }
    // Real values typed by hand get their fact attached as a citation.
    const owners = [];
    for (const k of literalKeys(sentence, allow.fonts)) {
      const ids = allow.allowed.get(k) || [];
      const pick = (chapterIds && ids.find((id) => chapterIds.has(id))) || ids[0];
      if (pick) owners.push(pick);
    }
    const ids = new Set([...markers, ...owners]);
    if (!ids.size) { dropped.push({ reason: 'uncited', sentence }); continue; }
    for (const id of ids) cites.add(id);
    kept.push(sentence);
  }
  if (!kept.length) return { block: null, dropped };
  return { block: { kind, text: kept.join(' '), cites: [...cites] }, dropped };
}

// Validate everything a chapter submission contains.
export function validateChapter(rawBlocks, ledger, { chapter = null, allow = buildAllowed(ledger) } = {}) {
  const blocks = [];
  const dropped = [];
  for (const raw of (Array.isArray(rawBlocks) ? rawBlocks : []).slice(0, MAX_BLOCKS)) {
    const r = validateBlock(raw, ledger, allow, { chapter });
    dropped.push(...r.dropped);
    if (r.block) blocks.push(r.block);
  }
  return { blocks, dropped };
}

// Text for a plain reader: markers replaced by the measured value.
export function plainText(text, ledger) {
  return String(text).replace(MARKER, (_, id) => ledger.facts[id.toLowerCase()]?.text ?? '');
}

// Split text into runs for rendering: { t: 'text', v } | { t: 'chip', id }.
export function runsOf(text, ledger) {
  const runs = [];
  let last = 0;
  const s = String(text);
  for (const m of s.matchAll(MARKER)) {
    if (m.index > last) runs.push({ t: 'text', v: s.slice(last, m.index) });
    const id = m[1].toLowerCase();
    runs.push(Object.hasOwn(ledger.facts, id) ? { t: 'chip', id } : { t: 'text', v: '' });
    last = m.index + m[0].length;
  }
  if (last < s.length) runs.push({ t: 'text', v: s.slice(last) });
  return runs;
}

// Same checks for text a person typed: nothing is removed, problems are listed.
export function flagText(text, ledger, allow = buildAllowed(ledger)) {
  const flags = [];
  for (const m of String(text).matchAll(MARKER)) {
    if (!Object.hasOwn(ledger.facts, m[1].toLowerCase())) flags.push({ reason: 'unknown_citation', id: m[1] });
  }
  const bad = [...literalKeys(text, allow.fonts)].filter((k) => !allow.allowed.has(k));
  if (bad.length) flags.push({ reason: 'value_not_in_data', values: bad.map((k) => k.slice(k.indexOf(':') + 1)) });
  return flags;
}
