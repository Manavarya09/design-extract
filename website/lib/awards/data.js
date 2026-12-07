// The awards data, read at build time from the gallery readings in
// public/gallery/<slug>/. Each reading is scored by score.js; nothing is
// entered by hand except the kind of site (categories.js).

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { galleryRoot } from '../brands/brands.js';
import { BRANDS } from '../brands/parse.js';
import { readingFrom } from './reading.js';
import { scoreReading } from './score.js';
import { kindOf, leagueOf } from './categories.js';
import { EXCLUDED_HOSTS } from './excluded.js';

const day = (iso) => (iso ? String(iso).slice(0, 10) : null);
const bareHost = (h) => String(h || '').toLowerCase().replace(/^www\./, '');

function readJson(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; }
}

// Every reading of one site in its gallery folder, oldest first. The folder
// can hold an earlier capture under a shorter file name beside the current one.
function readingsIn(dir, slug) {
  const out = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('-design-language.md'))) {
    const base = file.replace(/-design-language\.md$/, '');
    const md = readFileSync(join(dir, file), 'utf8');
    const reading = readingFrom(slug, md, readJson(join(dir, `${base}-design-tokens.json`)));
    out.push({ reading, file, current: base === slug });
  }
  return out.sort((a, b) => String(a.reading.generatedAt).localeCompare(String(b.reading.generatedAt)) || (a.current ? 1 : -1));
}

let cache = null;

// { sites: scored sites, refused: readings that got no score, removed: count }
export function loadAwards(root = galleryRoot()) {
  if (cache && cache.root === root) return cache.data;
  const hidden = new Set(EXCLUDED_HOSTS.map(bareHost));
  const sites = [];
  const refused = [];
  let removed = 0;
  for (const slug of Object.keys(BRANDS)) {
    const dir = join(root, slug);
    if (!existsSync(dir)) continue;
    const all = readingsIn(dir, slug);
    const current = all.find((r) => r.current);
    if (!current) continue;
    const { reading } = current;
    const host = bareHost(reading.host);
    if (hidden.has(host)) { removed += 1; continue; }
    const result = scoreReading(reading);
    const base = { host, slug, name: reading.name, readAt: day(reading.generatedAt), kind: kindOf(host, reading), evidence: { reading: `/gallery/${slug}/${current.file}`, tokens: `/gallery/${slug}/${slug}-design-tokens.json`, book: `/gallery/${slug}` } };
    if (!result.scored) { refused.push({ ...base, reason: result.reason, detail: result.detail }); continue; }
    const history = all
      .map((r) => ({ r, s: scoreReading(r.reading) }))
      .filter((x) => x.s.scored && bareHost(x.r.reading.host) === host)
      .map((x) => ({ readAt: day(x.r.reading.generatedAt), methodVersion: x.s.methodVersion, overall: x.s.overall }));
    sites.push({ ...base, league: leagueOf(reading), reading, result, history });
  }
  sites.sort((a, b) => a.host.localeCompare(b.host));
  const data = { sites, refused, removed };
  cache = { root, data };
  return data;
}

export function getSite(host, root) {
  return loadAwards(root).sites.find((s) => s.host === bareHost(host)) || null;
}

// The newest read date on the board: what "as of" means on every page.
export function asOf(sites) {
  return sites.map((s) => s.readAt).filter(Boolean).sort().at(-1) || null;
}
