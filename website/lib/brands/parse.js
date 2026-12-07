// Parsing a designlang read (its design-language markdown and DTCG tokens)
// into the structured brand the specimen pages render. Pure: no file system,
// so the live results screen can run it in the browser on a fresh read.

// Gallery slug -> the page name and the brand's own spelling.
export const BRANDS = {
  'airbnb-com': ['airbnb', 'Airbnb'],
  'anthropic-com': ['anthropic', 'Anthropic'],
  'apple-com': ['apple', 'Apple'],
  'arc-net': ['arc', 'Arc'],
  'cal-com': ['cal', 'Cal.com'],
  'clerk-com': ['clerk', 'Clerk'],
  'coinbase-com': ['coinbase', 'Coinbase'],
  'discord-com': ['discord', 'Discord'],
  'duolingo-com': ['duolingo', 'Duolingo'],
  'figma-com': ['figma', 'Figma'],
  'framer-com': ['framer', 'Framer'],
  'github-com': ['github', 'GitHub'],
  'linear-app': ['linear', 'Linear'],
  'loom-com': ['loom', 'Loom'],
  'mintlify-com': ['mintlify', 'Mintlify'],
  'netflix-com': ['netflix', 'Netflix'],
  'notion-so': ['notion', 'Notion'],
  'openai-com': ['openai', 'OpenAI'],
  'perplexity-ai': ['perplexity', 'Perplexity'],
  'planetscale-com': ['planetscale', 'PlanetScale'],
  'posthog-com': ['posthog', 'PostHog'],
  'postman-com': ['postman', 'Postman'],
  'railway-app': ['railway', 'Railway'],
  'ramp-com': ['ramp', 'Ramp'],
  'raycast-com': ['raycast', 'Raycast'],
  'render-com': ['render', 'Render'],
  'replit-com': ['replit', 'Replit'],
  'resend-com': ['resend', 'Resend'],
  'retool-com': ['retool', 'Retool'],
  'sentry-io': ['sentry', 'Sentry'],
  'spotify-com': ['spotify', 'Spotify'],
  'stripe-com': ['stripe', 'Stripe'],
  'supabase-com': ['supabase', 'Supabase'],
  'tailwindcss-com': ['tailwind', 'Tailwind CSS'],
  'v0-dev': ['v0', 'v0'],
  'vercel-com': ['vercel', 'Vercel'],
  'webflow-com': ['webflow', 'Webflow'],
};


// ---------- markdown helpers ----------

// The body of a "## Title" (or "### Title") section, up to the next heading of the same level or higher.
export function section(md, title, level = 2) {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => l.trim() === `${'#'.repeat(level)} ${title}` || l.startsWith(`${'#'.repeat(level)} ${title} `));
  if (start < 0) return '';
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    const m = lines[i].match(/^(#+) /);
    if (m && m[1].length <= level) break;
    out.push(lines[i]);
  }
  return out.join('\n');
}

// Rows of the first markdown table in a block, as arrays of trimmed cells.
export function tableRows(block) {
  const rows = block.split('\n').filter((l) => l.trim().startsWith('|'));
  return rows.slice(2).map((r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim().replace(/^`|`$/g, '')));
}

const hexes = (s) => [...new Set((s.match(/#[0-9a-fA-F]{6}\b/g) || []).map((h) => h.toLowerCase()))];
const num = (s) => { const n = parseFloat(String(s).replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : null; };

// ---------- colour helpers ----------

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
}
export function hsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), s, l];
}
// A plain-language hue family for a colour, used for filtering and copy.
export function hueName(hex) {
  const [h, s, l] = hsl(hex);
  if (s < 0.12 || l < 0.08 || l > 0.96) return l < 0.5 ? 'black' : l > 0.9 ? 'white' : 'grey';
  if (h < 15 || h >= 345) return 'red';
  if (h < 40) return 'orange';
  if (h < 70) return 'yellow';
  if (h < 160) return 'green';
  if (h < 200) return 'teal';
  if (h < 240) return 'blue';
  if (h < 290) return 'violet';
  return 'pink';
}

// ---------- font helpers ----------

const FALLBACK = /^(times( new roman)?|arial|helvetica( neue)?|sans-serif|serif|system-ui)$/i;
const SERIF = /serif|garamond|georgia|tiempos|times|copernicus|lyon|freight|playfair|recoleta|signifier|editorial|canela|domaine/i;
const MONO = /mono|code|courier|consolas|menlo|monaco/i;
export function fontKind(name) {
  if (MONO.test(name)) return 'mono';
  if (/sans/i.test(name)) return 'sans';
  if (SERIF.test(name)) return 'serif';
  return 'sans';
}

// ---------- parsing ----------

function nameOf(slug) {
  const first = String(slug).split(/[-.]/)[0] || slug;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function parseBrand(slug, md, tokens) {
  // Any site can be read; only the gallery brands have a page and a spelling on file.
  const [page, name] = BRANDS[slug] || [slug, nameOf(slug)];
  const host = (md.match(/^> Extracted from `https?:\/\/([^`/]+)/m) || [])[1] || slug.replace(/-(\w+)$/, '.$1');
  const dateText = (md.match(/^> Extracted from `[^`]+` on (.+)$/m) || [])[1] || null;
  const generatedAt = tokens?.$metadata?.generatedAt || (dateText ? new Date(`${dateText} UTC`).toISOString() : null);
  const elements = num((md.match(/^> (\d+) elements analyzed/m) || [])[1]);
  const siteTitle = ((md.match(/^# Design Language: (.+)$/m) || [])[1] || '').trim();

  const colorSec = section(md, 'Color Palette');
  const roles = tableRows(section(colorSec, 'Primary Colors', 3))
    .map(([role, hex, , , count]) => ({ role, hex: (hex || '').toLowerCase(), count: num(count) }))
    .filter((r) => /^#[0-9a-f]{6}$/.test(r.hex));
  const neutrals = tableRows(section(colorSec, 'Neutral Colors', 3))
    .map(([hex, , count]) => ({ hex: (hex || '').toLowerCase(), count: num(count) }))
    .filter((r) => /^#[0-9a-f]{6}$/.test(r.hex));
  const backgrounds = hexes(section(colorSec, 'Background Colors', 3));
  const text = hexes(section(colorSec, 'Text Colors', 3));

  const typo = section(md, 'Typography');
  const fonts = [...section(typo, 'Font Families', 3).matchAll(/^- \*\*(.+?)\*\* — used for (\w+) \((\d+) elements\)/gm)]
    .map(([, family, use, count]) => ({ family, use, count: Number(count), kind: fontKind(family) }))
    // Browser fallbacks (Times, Arial, Helvetica) show up when a web font is
    // still loading; they are not part of the brand unless they lead.
    .filter((f, i) => i === 0 || !FALLBACK.test(f.family));
  const typeScale = tableRows(section(typo, 'Type Scale', 3))
    .map(([px, rem, weight, lineHeight, letterSpacing, usedOn]) => ({ px: num(px), rem, weight, lineHeight, letterSpacing, usedOn }))
    .filter((r) => r.px);
  const weights = [...section(typo, 'Font Weights in Use', 3).matchAll(/`(\d+)` \((\d+)x\)/g)].map(([, w, c]) => ({ weight: Number(w), count: Number(c) }));
  const body = (section(typo, 'Body Text', 3).match(/body \{ font-size: ([\d.]+px); font-weight: (\d+); line-height: ([^;]+);/) || []).slice(1);

  const spacing = tableRows(section(md, 'Spacing')).map(([, value]) => num(value)).filter((v) => v !== null);
  const radii = tableRows(section(md, 'Border Radii')).map(([label, value, count]) => ({ label, value: num(value), count: num(count) })).filter((r) => r.value !== null);
  const shadowCount = (section(md, 'Box Shadows').match(/^### /gm) || []).length || (section(md, 'Box Shadows').match(/box-shadow:/g) || []).length;
  const breakpoints = [...new Set(tableRows(section(md, 'Breakpoints')).map(([, v]) => num(v)).filter(Boolean))].sort((a, b) => a - b);

  const a11ySec = section(md, 'Accessibility (WCAG 2.1)');
  const a11yScore = num((a11ySec.match(/\*\*Overall Score: (\d+)%/) || [])[1]);
  const failing = tableRows(section(a11ySec, 'Failing Color Pairs', 3)).map(([fg, bg, ratio]) => ({ fg, bg, ratio })).filter((p) => p.fg?.startsWith('#'));
  const passing = tableRows(section(a11ySec, 'Passing Color Pairs', 3)).map(([fg, bg, ratio, level]) => ({ fg, bg, ratio, level })).filter((p) => p.fg?.startsWith('#'));

  const scoreSec = section(md, 'Design System Score');
  const scoreM = scoreSec.match(/\*\*Overall: (\d+)\/100 \(Grade: (\w)\)\*\*/);
  const score = scoreM ? {
    overall: Number(scoreM[1]),
    grade: scoreM[2],
    categories: tableRows(scoreSec).map(([cat, v]) => ({ name: cat, score: num(String(v).split('/')[0]) })).filter((c) => c.score !== null),
    issues: [...(scoreSec.split('**Issues:**')[1] || '').matchAll(/^- (.+)$/gm)].map((m) => m[1]),
  } : null;

  const motionSec = section(md, 'Motion Language');
  const feel = (motionSec.match(/\*\*Feel:\*\* (\w+)/) || [])[1] || null;
  const durations = tableRows(section(motionSec, 'Duration Tokens', 3)).map(([n, v, ms]) => ({ name: n.replace(/`/g, ''), ms: num(ms) })).filter((d) => d.ms !== null);
  const easings = [...section(motionSec, 'Easing Families', 3).matchAll(/^- \*\*(.+?)\*\* \((\d+) uses\) — `([^`]+)`/gm)].map(([, fam, uses, value]) => ({ family: fam, uses: Number(uses), value }));

  const components = [...section(md, 'Component Patterns').matchAll(/^### (\w+) \((\d+) instances\)/gm)].map(([, kind, count]) => ({ kind, count: Number(count) }));
  const material = (section(md, 'Material Language').match(/\*\*Label:\*\* `([^`]+)`/) || [])[1] || null;
  const intent = (section(md, 'Page Intent').match(/\*\*Description:\*\* (.+)$/m) || [])[1] || null;

  const primary = roles.find((r) => r.role === 'Primary')?.hex || null;
  const bg = backgrounds[0] || null;
  const theme = bg ? (luminance(bg) < 0.2 ? 'dark' : 'light') : 'light';
  const maxRadius = Math.max(0, ...radii.map((r) => r.value));
  const pillShare = radii.filter((r) => r.value >= 999).reduce((a, r) => a + (r.count || 0), 0) / Math.max(1, radii.reduce((a, r) => a + (r.count || 0), 0));
  const roundness = maxRadius >= 999 && pillShare >= 0.2 ? 'pill' : radii.some((r) => r.value >= 12 && (r.count || 0) > 2) ? 'rounded' : 'sharp';
  const headingFont = fonts[0] || null;

  // A capture of a bot-check page, or one too thin to describe, gets no page.
  const blocked = /just a moment|attention required|unknown site|access denied|verify you are human/i.test(siteTitle);
  const valid = !blocked && fonts.length > 0 && typeScale.length >= 4 && (roles.length + neutrals.length) >= 3;

  return {
    slug, page, name, host, siteTitle, valid, blocked, generatedAt, elements, intent,
    colors: { roles, neutrals, backgrounds, text, primary, bg },
    theme,
    accent: primary ? hueName(primary) : null,
    fonts, typeScale, weights, body: body.length ? { size: body[0], weight: body[1], lineHeight: body[2].trim() } : null,
    typeKind: headingFont ? headingFont.kind : 'sans',
    spacing, radii, roundness, shadowCount, breakpoints,
    a11y: { score: a11yScore, failing, passing },
    score, motion: { feel, durations, easings },
    components, material,
  };
}

