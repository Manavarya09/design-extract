// Cross-project token search: read a query like "#533afd or Inter" and shape
// the rows search_tokens() (SQL) returns. Pure functions.

const MAX_TERMS = 10;

// How far a colour may be from the one you typed (OKLab deltaE, see
// src/snapshot/color.js). 0 is the exact colour.
export const SIMILARITY = [
  { id: 'exact', label: 'Exact', maxDe: 0 },
  { id: 'same', label: 'Looks the same', maxDe: 2 },
  { id: 'family', label: 'Same family', maxDe: 6 },
  { id: 'loose', label: 'Loose', maxDe: 12 },
];

export function maxDeFor(id) {
  return (SIMILARITY.find((s) => s.id === id) || SIMILARITY[0]).maxDe;
}

function hexFrom(token) {
  const t = token.trim().toLowerCase();
  const h = t.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (h) {
    const v = h[1];
    return `#${v.length === 3 ? v.split('').map((c) => c + c).join('') : v}`;
  }
  const rgb = t.match(/^rgb\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)$/);
  if (rgb) {
    const parts = rgb.slice(1, 4).map(Number);
    if (parts.every((n) => n <= 255)) return `#${parts.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  }
  return null;
}

// Split on commas, semicolons, pipes and " or ", but not inside parentheses.
function splitTerms(text) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (!depth && /[,;|]/.test(ch)) { out.push(cur); cur = ''; continue; }
    if (!depth && /\s/.test(ch)) {
      const m = text.slice(i).match(/^\s+or\s+/i);
      if (m) { out.push(cur); cur = ''; i += m[0].length - 1; continue; }
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

// "#533afd or Inter, IBM Plex Sans" -> { hexes: ['#533afd'], fonts: ['inter', 'ibm plex sans'] }
// Terms are split on commas, semicolons, pipes and the word "or". Anything
// that is not a colour is treated as a font family name.
export function parseQuery(q) {
  const hexes = [];
  const fonts = [];
  const terms = splitTerms(String(q || '')).map((t) => t.trim().replace(/^["']+|["']+$/g, '').trim()).filter(Boolean);
  for (const term of terms.slice(0, MAX_TERMS)) {
    const hex = hexFrom(term);
    if (hex) {
      if (!hexes.includes(hex)) hexes.push(hex);
    } else {
      const font = term.toLowerCase().replace(/\s+/g, ' ').replace(/\s+(variable|vf)$/, '');
      if (font.length <= 80 && !fonts.includes(font)) fonts.push(font);
    }
  }
  return { hexes, fonts };
}

export function hasTerms(parsed) {
  return !!(parsed && (parsed.hexes.length || parsed.fonts.length));
}

// Group rows by project, projects with the closest match first:
// [{ projectId, projectName, best, pages: [{ url, snapshotId, snapshotAt, hits: [...] }] }]
export function groupResults(rows = []) {
  const projects = new Map();
  for (const r of rows) {
    let p = projects.get(r.project_id);
    if (!p) {
      p = { projectId: r.project_id, projectName: r.project_name, best: Infinity, pages: new Map() };
      projects.set(r.project_id, p);
    }
    const d = r.distance ?? 0;
    if (d < p.best) p.best = d;
    let page = p.pages.get(r.snapshot_id);
    if (!page) {
      page = { url: r.url, snapshotId: r.snapshot_id, snapshotAt: r.snapshot_at, hits: [] };
      p.pages.set(r.snapshot_id, page);
    }
    page.hits.push({ kind: r.kind, term: r.term, value: r.value, distance: d, share: r.share ?? null });
  }
  return [...projects.values()]
    .map((p) => ({ ...p, pages: [...p.pages.values()] }))
    .sort((a, b) => a.best - b.best || String(a.projectName).localeCompare(String(b.projectName)));
}

// "exact", "very close (1.2)", "close (4.8)" ... for a distance.
export function describeDistance(d) {
  if (!d) return 'exact';
  if (d <= 2) return `very close (${d.toFixed(1)})`;
  if (d <= 6) return `close (${d.toFixed(1)})`;
  return `loosely similar (${d.toFixed(1)})`;
}
