// The known tells of AI-generated web design, as deterministic checks over a
// designlang extraction. Each one says what it measured and where, so a flag
// can always be explained. No model is involved.

import { toHex, deltaE, hexToHsl } from './color.js';

export const DEFAULT_FACES = ['inter', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'roboto', 'arial', 'helvetica', 'helvetica neue', 'sans-serif', 'ui-sans-serif'];

// Tailwind's default 500/600 swatches: what a generator reaches for when no
// brand was given.
export const DEFAULT_SWATCHES = {
  'indigo-500': '#6366f1', 'indigo-600': '#4f46e5', 'violet-500': '#8b5cf6', 'violet-600': '#7c3aed',
  'purple-500': '#a855f7', 'purple-600': '#9333ea', 'blue-500': '#3b82f6', 'blue-600': '#2563eb',
  'emerald-500': '#10b981', 'sky-500': '#0ea5e9', 'pink-500': '#ec4899', 'fuchsia-500': '#d946ef',
};

export const STOCK_PHRASES = [
  /\bbuild faster\b/i, /\bsupercharge (your|the)\b/i, /\ball[- ]in[- ]one\b/i, /\bunlock the power\b/i,
  /\bseamless(ly)?\b/i, /\brevolutioni[sz]e\b/i, /\bnext[- ]generation\b/i, /\bstreamline your\b/i,
  /\belevate your\b/i, /\bempower(s|ing)? (your|teams)\b/i, /\bunleash\b/i, /\btake .{1,20} to the next level\b/i,
  /\bat lightning speed\b/i, /\bgame[- ]chang(er|ing)\b/i,
];

const EMOJI = /\p{Extended_Pictographic}/u;

function isIndigo(hex) {
  const { h, s, l } = hexToHsl(hex);
  return h >= 230 && h <= 280 && s >= 45 && l > 15 && l < 85;
}

// next/font renames families ("__Inter_d65c78", "__Inter_Fallback_d65c78").
export function plainFamily(name) {
  return String(name || '').replace(/["']/g, '').replace(/^__(.+?)(_Fallback)?_[0-9a-f]{4,}$/i, '$1').replace(/_/g, ' ').replace(/\s+(variable|fallback)$/i, '').trim();
}

function bodyFamilies(design) {
  return (design.typography?.families || []).filter((f) => f.usage !== 'mono' && f.name).map((f) => ({ ...f, name: plainFamily(f.name) }));
}

function headings(design) {
  const out = new Set(design.voice?.sampleHeadings || []);
  for (const s of design.sectionRoles?.sections || []) {
    if (s.heading) out.add(s.heading);
    for (const h of s.slots?.subheadings || []) out.add(h);
  }
  return [...out].filter(Boolean);
}

function radiusCounts(design) {
  return (design.borders?.radii || []).filter((r) => r.value > 0 && r.value < 100);
}


// Page-level facts read in the browser (src/slop/signals.js). Older reads
// have none, and then these detectors stay quiet rather than guess.
const sig = (design) => design.slopSignals || {};

// Faces generators reach for when told to avoid Inter.
export const TEMPLATED_FACES = ['geist', 'space grotesk', 'instrument serif', 'syne', 'sora', 'cal sans', 'clash display', 'satoshi'];

const ORIGIN_PILL = /^(new|introducing|now|beta|announcing|✨|✦|🎉|🚀)/i;

export const DETECTORS = [
  {
    id: 'indigo-gradient',
    label: 'Indigo or violet gradient',
    weight: 2,
    why: 'Default indigo-to-purple gradients are the most common look of generated pages.',
    test(design) {
      const evidence = [];
      (design.gradients?.gradients || []).forEach((g, i) => {
        // One indigo stop is a brand colour fading out (stripe.com, slack.com);
        // the tell is indigo running into violet.
        const hits = (g.stops || []).map((s) => toHex(s.color)).filter((h) => h && isIndigo(h));
        if (hits.length >= 2) evidence.push({ where: `gradient ${i + 1}`, value: g.raw || hits.join(', ') });
      });
      return { hit: evidence.length > 0, evidence };
    },
  },
  {
    id: 'default-face-only',
    label: 'Only a default typeface',
    weight: 2,
    why: 'Every text style uses Inter or the system font, with no type of its own.',
    test(design) {
      const fams = bodyFamilies(design);
      const hit = fams.length > 0 && fams.every((f) => DEFAULT_FACES.includes(f.name.toLowerCase()));
      return { hit, evidence: hit ? fams.map((f) => ({ where: `font family (${f.usage || 'text'})`, value: f.name })) : [] };
    },
  },
  {
    id: 'hero-three-cards',
    label: 'Hero, then three equal cards',
    weight: 2,
    why: 'A centred hero followed by a row of three identical feature cards is the default generated layout.',
    test(design) {
      // Navigation bars and banners often come first, so the hero only has to
      // open the content; the card row has to follow it closely.
      const sections = (design.sectionRoles?.sections || []).filter((s) => s.role !== 'nav');
      const heroAt = sections.findIndex((s) => s.role === 'hero');
      if (heroAt < 0 || heroAt > 2) return { hit: false, evidence: [] };
      const next = sections.slice(heroAt + 1, heroAt + 4).find((s) => s.cardCount === 3 || s.cardCount === 6);
      const threeCols = (design.layout?.gridColumns || []).some((g) => g.columns === 3);
      const hit = !!next && threeCols;
      return {
        hit,
        evidence: hit ? [
          { where: `section ${heroAt + 1} (hero)`, value: sections[heroAt].heading || 'hero' },
          { where: `section ${next.index + 1}`, value: `${next.cardCount} cards in a 3-column grid${next.heading ? `: ${next.heading}` : ''}` },
        ] : [],
      };
    },
  },
  {
    id: 'glow-shadows',
    label: 'Coloured glow shadows',
    weight: 1,
    why: 'Zero-offset, wide-blur coloured shadows ("glows") are a generator favourite.',
    test(design) {
      const evidence = (design.shadows?.values || [])
        .filter((s) => !s.inset && Math.abs(s.offsetX || 0) <= 2 && Math.abs(s.offsetY || 0) <= 4 && (s.blur || 0) >= 16 && s.tint?.kind === 'colored')
        .map((s) => ({ where: `shadow used ${s.count || 1}×`, value: s.raw }));
      return { hit: evidence.length > 0, evidence };
    },
  },
  {
    id: 'left-border-accent',
    label: 'Coloured side-border accents',
    weight: 2,
    why: 'Cards with a thick coloured bar down one side are a common generated decoration.',
    test(design) {
      const accents = design.surface?.accents || [];
      const hit = (design.surface?.accentCount || 0) >= 2;
      const groups = new Map();
      for (const a of accents) {
        const where = `${a.tag}${a.className ? '.' + a.className.split(' ')[0] : ''} (${a.side} border)`;
        const key = `${where}|${a.width}|${a.color}`;
        groups.set(key, { where, value: `${a.width}px ${a.color}`, n: (groups.get(key)?.n || 0) + 1 });
      }
      const evidence = [...groups.values()].slice(0, 3).map((g) => ({ where: g.n > 1 ? `${g.where}, ${g.n}×` : g.where, value: g.value }));
      return { hit, evidence: hit ? evidence : [] };
    },
  },
  {
    id: 'emoji-icons',
    label: 'Emoji used as icons',
    weight: 2,
    why: 'Emoji standing in for icons at the top of feature cards.',
    test(design) {
      const seen = new Map();
      const scan = (text, where) => {
        for (const line of String(text || '').split('\n')) {
          const t = line.trim();
          // An emoji that opens a line or stands alone is acting as an icon.
          if (t && EMOJI.test([...t][0]) && !seen.has(t)) seen.set(t, where);
        }
      };
      for (const s of design.sectionRoles?.sections || []) {
        scan(s.slots?.lede, `section ${s.index + 1}`);
        scan(s.heading, `section ${s.index + 1} heading`);
      }
      for (const h of design.voice?.sampleHeadings || []) scan(h, 'heading');
      (Array.isArray(design.componentAnatomy) ? design.componentAnatomy : []).forEach((c) => {
        for (const v of c.variants || []) for (const t of v.sampleText || []) scan(t, c.kind || c.name || 'component');
      });
      const evidence = [...seen].slice(0, 4).map(([value, where]) => ({ where, value: [...value][0] }));
      return { hit: seen.size >= 2, evidence: seen.size >= 2 ? evidence : [] };
    },
  },
  {
    id: 'uniform-radius',
    label: 'One radius on everything',
    weight: 1,
    why: 'The same rounded corner on buttons, cards and inputs, regardless of hierarchy.',
    test(design) {
      const radii = radiusCounts(design);
      const total = radii.reduce((n, r) => n + (r.count || 1), 0);
      const top = [...radii].sort((a, b) => (b.count || 1) - (a.count || 1))[0];
      const hit = !!top && total >= 5 && (top.count || 1) / total >= 0.8 && top.value >= 6 && top.value <= 24;
      return { hit, evidence: hit ? [{ where: `${top.count} of ${total} rounded elements`, value: `${top.value}px` }] : [] };
    },
  },
  {
    id: 'stock-copy',
    label: 'Stock marketing copy',
    weight: 2,
    why: 'Headlines built from stock phrases such as "Supercharge your" or "Seamless".',
    test(design) {
      const evidence = headings(design)
        .filter((h) => STOCK_PHRASES.some((re) => re.test(h)))
        .slice(0, 4)
        .map((h) => ({ where: 'heading', value: h }));
      return { hit: evidence.length >= 2, evidence: evidence.length >= 2 ? evidence : [] };
    },
  },
  {
    id: 'default-palette',
    label: 'Framework default colours',
    weight: 3,
    why: 'The brand colours are stock framework swatches (Tailwind indigo-500 and friends), not chosen ones.',
    test(design) {
      const evidence = [];
      for (const role of ['primary', 'secondary', 'accent']) {
        const hex = toHex(design.colors?.[role]);
        if (!hex) continue;
        for (const [name, swatch] of Object.entries(DEFAULT_SWATCHES)) {
          if (deltaE(hex, swatch) <= 3) { evidence.push({ where: `${role} colour`, value: `${hex} (${name})` }); break; }
        }
      }
      return { hit: evidence.length > 0, evidence };
    },
  },
  {
    id: 'centered-everything',
    label: 'Everything centred',
    weight: 1,
    why: 'Nearly all text on the page is centred, section after section.',
    test(design) {
      const share = design.surface?.centredTextShare;
      const hit = typeof share === 'number' && share >= 0.7;
      return { hit, evidence: hit ? [{ where: 'text blocks', value: `${Math.round(share * 100)}% of text area centred` }] : [] };
    },
  },
  {
    id: 'gradient-text',
    pageLevel: true,
    label: 'Gradient-filled headline',
    weight: 3,
    why: 'Headline text painted with a gradient is the most cited colour tell of generated pages, and it is harder to read than solid type.',
    test(design) {
      const evidence = (sig(design).gradientText || []).slice(0, 3).map((g) => ({ where: 'heading', value: g.text || g.value }));
      return { hit: evidence.length > 0, evidence };
    },
  },
  {
    id: 'hero-eyebrow-pill',
    pageLevel: true,
    label: 'Pill badge above the headline',
    weight: 2,
    why: 'A small rounded "New" or "Introducing" badge over the hero headline is the stock opening of generated landing pages.',
    test(design) {
      const p = sig(design).eyebrowPill;
      // A badge that links to a changelog is usually a real release note.
      const releaseNote = p?.href && /changelog|blog|release|news/i.test(p.href);
      const hit = !!p && !releaseNote && (ORIGIN_PILL.test(p.text) || p.text.split(' ').length <= 6);
      return { hit, evidence: hit ? [{ where: 'above the main headline', value: p.text }] : [] };
    },
  },
  {
    id: 'accent-word-headline',
    pageLevel: true,
    label: 'One headline word picked out',
    weight: 2,
    why: 'One or two words of the headline set in an accent colour, another typeface or italics is a formula, not a decision.',
    test(design) {
      const list = sig(design).accentWord || [];
      const evidence = list.slice(0, 3).map((a) => ({ where: `"${a.heading}"`, value: `"${a.word}" in a different ${a.how}` }));
      return { hit: list.length >= 1, evidence };
    },
  },
  {
    id: 'tinted-icon-tiles',
    pageLevel: true,
    label: 'Icons in tinted squares',
    weight: 3,
    why: 'A line icon inside a pale, tinted rounded square tops nearly every generated feature card.',
    test(design) {
      const tiles = sig(design).iconTiles || [];
      const hit = tiles.length >= 3;
      return { hit, evidence: hit ? [{ where: `${tiles.length} icon tiles`, value: `${tiles[0].size}px, ${tiles[0].color}` }] : [] };
    },
  },
  {
    id: 'tracked-caps-labels',
    pageLevel: true,
    label: 'Tracked capitals over every heading',
    weight: 3,
    why: 'A tiny letter-spaced uppercase label above each section heading is a reflex of generated pages.',
    test(design) {
      const labels = sig(design).capsLabels || [];
      const hit = labels.length >= 3;
      return { hit, evidence: hit ? labels.slice(0, 4).map((t) => ({ where: 'label over a heading', value: t })) : [] };
    },
  },
  {
    id: 'blurred-orbs',
    pageLevel: true,
    label: 'Blurred orbs behind the content',
    weight: 2,
    why: 'Large, empty, heavily blurred blobs behind the hero are the default way generators "add depth".',
    test(design) {
      const orbs = sig(design).orbs || [];
      return { hit: orbs.length > 0, evidence: orbs.slice(0, 3).map((o) => ({ where: `decoration ${o.size}px`, value: o.value })) };
    },
  },
  {
    id: 'glass-cards',
    pageLevel: true,
    label: 'Frosted glass on ordinary cards',
    weight: 1,
    why: 'Backdrop blur on static cards lowers contrast and layers nothing; menus and dialogs are left out.',
    test(design) {
      const glass = sig(design).glass || [];
      const hit = glass.length >= 3;
      return { hit, evidence: hit ? [{ where: `${glass.length} blocks`, value: glass[0].value }] : [] };
    },
  },
  {
    id: 'templated-display-face',
    pageLevel: true,
    label: 'The usual "tasteful" display face',
    weight: 1,
    why: 'Geist, Space Grotesk, Instrument Serif and friends, tightly tracked, are what a generator picks when told not to use Inter.',
    test(design) {
      const h = sig(design).headline;
      if (!h) return { hit: false, evidence: [] };
      const face = plainFamily(String(h.family).split(',')[0]).toLowerCase();
      const host = String(design.meta?.url || '');
      const own = face === 'geist' && /(^|\.)vercel\.com/.test(host.replace(/^https?:\/\//, '').split('/')[0]);
      const tight = h.fontSize > 0 && h.letterSpacing <= -0.02 * h.fontSize;
      const hit = TEMPLATED_FACES.includes(face) && tight && !own;
      return { hit, evidence: hit ? [{ where: 'main headline', value: `${plainFamily(String(h.family).split(',')[0])}, ${(h.letterSpacing / h.fontSize).toFixed(3)}em tracking` }] : [] };
    },
  },
  {
    id: 'stat-strip',
    pageLevel: true,
    label: 'A row of round-number stats',
    weight: 1,
    why: '"10K+ users · 99.9% uptime · 4.9★" with nothing behind the numbers is filler.',
    test(design) {
      const strips = sig(design).statStrips || [];
      return { hit: strips.length > 0, evidence: strips.slice(0, 2).map((s) => ({ where: 'stat row', value: s.join(' · ') })) };
    },
  },
  {
    id: 'most-popular-tier',
    pageLevel: true,
    label: 'Three plans, the middle one "most popular"',
    weight: 1,
    why: 'Three equal pricing cards with the middle one singled out is the template layout, whatever the plans are.',
    test(design) {
      const t = sig(design).popularTier;
      return { hit: !!t, evidence: t ? [{ where: 'pricing', value: t.labels.join(' | ') }] : [] };
    },
  },
  {
    id: 'fade-up-everything',
    pageLevel: true,
    label: 'Every section fades up on scroll',
    weight: 2,
    why: 'Sections hidden until they slide up into view are decoration, and if the script fails the content stays invisible.',
    test(design) {
      const f = sig(design).fadeUp;
      if (!f) return { hit: false, evidence: [] };
      const hit = (f.below >= 3 && f.hidden / f.below >= 0.6) || f.aos >= 4;
      return { hit, evidence: hit ? [{ where: 'sections below the fold', value: f.aos >= 4 ? `${f.aos} elements with data-aos` : `${f.hidden} of ${f.below} hidden until scrolled to` }] : [] };
    },
  },
  {
    id: 'numbered-steps',
    pageLevel: true,
    label: 'Decorative 01 / 02 / 03 markers',
    weight: 1,
    why: 'Big step numbers on content that is not a sequence stand in for real structure.',
    test(design) {
      // Scattered digits (ratings, dates, counts) are not steps: look for 1, 2, 3 in order.
      const m = sig(design).stepMarkers || [];
      const n = m.map((t) => parseInt(t, 10));
      const hit = n.some((v, i) => v === 1 && n.indexOf(2, i) > i && n.indexOf(3, n.indexOf(2, i)) > n.indexOf(2, i));
      return { hit, evidence: hit ? [{ where: `${m.length} markers`, value: m.slice(0, 4).join(' ') }] : [] };
    },
  },
  {
    id: 'arrow-ctas',
    pageLevel: true,
    label: 'An arrow on every button',
    weight: 1,
    why: 'When most buttons end in an arrow, the arrow stops meaning anything.',
    test(design) {
      const c = sig(design).ctas;
      const hit = !!c && c.arrows >= 3 && c.arrows / Math.max(1, c.total) >= 0.5;
      return { hit, evidence: hit ? [{ where: `${c.arrows} of ${c.total} buttons`, value: c.samples.join(' | ') }] : [] };
    },
  },
  {
    id: 'ai-glyphs',
    pageLevel: true,
    label: 'Sparkle, zap and rocket icons',
    weight: 3,
    why: 'Sparkles, lightning bolts and rockets are the icon version of "AI-powered".',
    test(design) {
      const g = sig(design).aiGlyphs || [];
      const hit = g.length >= 2;
      return { hit, evidence: hit ? [{ where: `${g.length} icons`, value: [...new Set(g)].join(', ') }] : [] };
    },
  },
  {
    id: 'fake-window-chrome',
    pageLevel: true,
    label: 'Fake window dots',
    weight: 1,
    why: 'Red, amber and green dots on a mock frame stand in for showing the real product.',
    test(design) {
      const n = sig(design).trafficLights || 0;
      return { hit: n > 0, evidence: n ? [{ where: `${n} mock window${n > 1 ? 's' : ''}`, value: 'traffic-light dots' }] : [] };
    },
  },
  {
    id: 'stock-theme-tokens',
    pageLevel: true,
    label: 'Untouched component-library theme',
    weight: 2,
    why: 'The stock shadcn/ui radius and neutrals with nothing changed: the theme nobody chose.',
    test(design) {
      const t = sig(design).rootTokens || {};
      const radius = /^0\.(5|625)rem$/.test(t['--radius'] || '');
      const STOCK = /^(0 0% (3\.9|9|100|45\.1|89\.8|98)%|240 (10|5\.9|5\.3|4\.8|3\.7)% \d+(\.\d+)?%|oklch\((0\.145|0\.205|0\.556|0\.922|0\.985|1) 0 0\))$/;
      const stock = ['--background', '--foreground', '--muted-foreground', '--border', '--ring'].filter((k) => STOCK.test((t[k] || '').trim()));
      const hit = radius && stock.length >= 3;
      return { hit, evidence: hit ? [{ where: ':root', value: `--radius ${t['--radius']}; stock ${stock.join(', ')}` }] : [] };
    },
  },
];
