// Rebuilds the fixtures in tests/snapshot/fixtures from live captures.
//
//   node tests/snapshot/capture-fixtures.mjs --live         capture bench sites twice (needs Playwright + network)
//   node tests/snapshot/capture-fixtures.mjs <dir-of-full-designs>
//
// A full design is 5-9 MB, so the repo keeps only the snapshots (8-13 KB each),
// named <site>-a / <site>-b (two captures of the same site, taken minutes
// apart), plus one trimmed design (the fields toSnapshot reads) to test the
// builder itself.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toSnapshot } from '../../src/snapshot/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'fixtures');
mkdirSync(out, { recursive: true });

const SITES = { stripe: 'https://stripe.com', gov: 'https://www.gov.uk', linear: 'https://linear.app', vercel: 'https://vercel.com', github: 'https://github.com' };

function trim(d) {
  const pick = (o, keys) => Object.fromEntries(keys.filter(k => o?.[k] !== undefined).map(k => [k, o[k]]));
  return {
    meta: pick(d.meta, ['url', 'timestamp']),
    colors: {
      ...pick(d.colors, ['primary', 'secondary', 'accent', 'neutrals', 'backgrounds', 'text', 'all', 'pairs', 'ramps']),
      dominance: (d.colors?.dominance || []).slice(0, 3),
    },
    typography: pick(d.typography, ['families', 'scale', 'roleScale', 'body', 'headings']),
    spacing: pick(d.spacing, ['base', 'scale']),
    borders: pick(d.borders, ['radii']),
    shadows: { values: d.shadows?.values || [] },
    motion: pick(d.motion, ['durations', 'easings']),
    animations: pick(d.animations, ['durations', 'easings']),
    components: Object.fromEntries(Object.entries(d.components || {}).map(([k, c]) => [k, { count: c.count, baseStyle: pick(c.baseStyle, ['borderRadius']) }])),
    score: pick(d.score, ['overall']),
    accessibility: pick(d.accessibility, ['score']),
  };
}

async function capture(dir) {
  const { extractDesignLanguage } = await import('../../src/index.js');
  for (const [site, url] of Object.entries(SITES)) {
    for (const tag of ['a', 'b']) {
      const design = await extractDesignLanguage(url, {});
      writeFileSync(join(dir, `${site}-${tag}.json`), JSON.stringify(design));
      console.log('captured', site, tag);
    }
  }
}

const arg = process.argv[2];
if (!arg) { console.error('usage: capture-fixtures.mjs --live | <dir>'); process.exit(1); }
let dir = arg;
if (arg === '--live') {
  dir = join(here, '.captures');
  mkdirSync(dir, { recursive: true });
  await capture(dir);
}
for (const site of Object.keys(SITES)) {
  for (const tag of ['a', 'b']) {
    const file = join(dir, `${site}-${tag}.json`);
    if (!existsSync(file)) continue;
    const design = JSON.parse(readFileSync(file, 'utf8'));
    const snap = toSnapshot(design, { url: SITES[site] });
    writeFileSync(join(out, `${site}-${tag}.snapshot.json`), JSON.stringify(snap, null, 1) + '\n');
    if (site === 'stripe' && tag === 'a') {
      writeFileSync(join(out, 'stripe-design.trimmed.json'), JSON.stringify(trim(design)) + '\n');
    }
    console.log('wrote', site, tag);
  }
}
process.exit(0);
