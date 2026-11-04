// Page-level facts for the Slop Score detectors that the design extraction
// does not keep: gradient-filled headlines, the pill above the hero headline,
// blurred decoration, icon tiles and so on. Runs inside the page (it is passed
// to page.evaluate, so it must not close over anything) and returns plain
// data. Each list is capped; the detectors decide what counts as a tell.
export function collectSlopSignals() {
  const MAX = 12;
  const vw = innerWidth;
  const vh = innerHeight;
  const cs = (el) => getComputedStyle(el);
  const rect = (el) => el.getBoundingClientRect();
  const visible = (el) => {
    const r = rect(el);
    const s = cs(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const text = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const px = (v) => parseFloat(v) || 0;
  const rgba = (v) => {
    const m = String(v).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const hsl = ({ r, g, b }) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: s * 100, l: l * 100 };
  };
  const all = [...document.querySelectorAll('body *')].slice(0, 6000);
  const bodySize = px(cs(document.body).fontSize) || 16;
  const out = {};

  // Headings whose text is painted with a gradient.
  out.gradientText = [];
  for (const el of document.querySelectorAll('h1, h2, h3, h1 *, h2 *, h3 *')) {
    if (out.gradientText.length >= MAX) break;
    const s = cs(el);
    const clip = s.backgroundClip || s.webkitBackgroundClip;
    const fill = rgba(s.webkitTextFillColor || s.color);
    if (clip === 'text' && /gradient\(/.test(s.backgroundImage) && fill && fill.a === 0 && px(s.fontSize) >= 24 && visible(el)) {
      out.gradientText.push({ text: text(el).slice(0, 80), value: s.backgroundImage.slice(0, 160) });
    }
  }

  // The first visible h1, and a short pill-shaped element just above it.
  const h1 = [...document.querySelectorAll('h1')].find(visible);
  out.eyebrowPill = null;
  out.accentWord = [];
  if (h1) {
    const top = rect(h1).top;
    const near = all.filter((el) => {
      if (el === h1 || el.contains(h1) || h1.contains(el) || !visible(el)) return false;
      const r = rect(el);
      return r.bottom <= top + 2 && top - r.bottom <= 120 && r.height < 40 && r.height >= 14 && r.width < vw * 0.6;
    });
    for (const el of near) {
      const s = cs(el);
      const r = rect(el);
      const t = text(el);
      const words = t.split(' ').filter(Boolean).length;
      const filled = (rgba(s.backgroundColor)?.a || 0) > 0 || px(s.borderTopWidth) >= 1;
      if (t && words < 8 && filled && px(s.borderTopLeftRadius) >= r.height / 2 - 1) {
        out.eyebrowPill = { text: t.slice(0, 60), radius: s.borderTopLeftRadius, href: el.closest('a')?.getAttribute('href') || null };
        break;
      }
    }
  }

  // One or two words in a headline set apart by colour, typeface or italics.
  for (const hd of document.querySelectorAll('h1, h2')) {
    if (out.accentWord.length >= MAX) break;
    const full = text(hd);
    if (full.split(' ').length < 4 || !visible(hd)) continue;
    const hs = cs(hd);
    const hc = rgba(hs.color);
    for (const child of hd.querySelectorAll('span, em, i, strong, b, mark')) {
      if (child.closest('a')) continue;
      const t = text(child);
      const words = t.split(' ').filter(Boolean).length;
      if (!words || words > 3 || t === full) continue;
      const s = cs(child);
      const c = rgba(s.webkitTextFillColor || s.color);
      const colourDiff = hc && c && (Math.abs(hc.r - c.r) + Math.abs(hc.g - c.g) + Math.abs(hc.b - c.b) > 90 || c.a === 0);
      const faceDiff = s.fontFamily !== hs.fontFamily;
      const italic = s.fontStyle === 'italic' && hs.fontStyle !== 'italic';
      if (colourDiff || faceDiff || italic) {
        out.accentWord.push({ heading: full.slice(0, 90), word: t, how: colourDiff ? 'colour' : faceDiff ? 'typeface' : 'italic' });
        break;
      }
    }
  }

  // Square tiles of a pale or translucent tint around one small svg icon.
  out.iconTiles = [];
  for (const el of all) {
    if (out.iconTiles.length >= 40) break;
    const r = rect(el);
    if (r.width < 32 || r.width > 64 || Math.abs(r.width - r.height) > r.width * 0.1) continue;
    if (el.children.length !== 1 || el.firstElementChild.tagName.toLowerCase() !== 'svg') continue;
    const svg = rect(el.firstElementChild);
    if (svg.width < 14 || svg.width > 34) continue;
    const s = cs(el);
    const bg = rgba(s.backgroundColor);
    if (!bg || bg.a === 0 || px(s.borderTopLeftRadius) < 6) continue;
    const { s: sat, l } = hsl(bg);
    if ((sat >= 40 && bg.a <= 0.25) || (l >= 88 && sat >= 30)) out.iconTiles.push({ size: Math.round(r.width), color: s.backgroundColor });
  }

  // Small tracked capitals sitting right before a section heading.
  out.capsLabels = [];
  for (const hd of document.querySelectorAll('h2, h3')) {
    if (out.capsLabels.length >= MAX) break;
    const prev = hd.previousElementSibling;
    if (!prev || !visible(prev)) continue;
    const s = cs(prev);
    const t = text(prev);
    const size = px(s.fontSize);
    const caps = s.textTransform === 'uppercase' || (/[A-Z]{2}/.test(t) && t === t.toUpperCase());
    if (t && t.length < 40 && caps && size >= 9 && size <= 15 && px(s.letterSpacing) >= 0.05 * size) out.capsLabels.push(t);
  }

  // Large, blurred, empty decoration near the top of the page.
  out.orbs = [];
  for (const el of all) {
    if (out.orbs.length >= MAX) break;
    const s = cs(el);
    if (s.position !== 'absolute' && s.position !== 'fixed') continue;
    if (/^(img|canvas|video|svg|picture)$/i.test(el.tagName) || text(el)) continue;
    const r = rect(el);
    if (r.width < 150 || r.top > vh * 1.5) continue;
    const blur = (s.filter.match(/blur\(([\d.]+)px\)/) || [])[1];
    const radial = /radial-gradient\(/.test(s.backgroundImage);
    if ((blur && +blur >= 40) || (radial && px(s.borderTopLeftRadius) >= r.width / 2 - 1)) {
      out.orbs.push({ size: `${Math.round(r.width)}×${Math.round(r.height)}`, value: blur ? `blur(${blur}px)` : 'radial gradient' });
    }
  }

  // Frosted glass on ordinary content blocks (not navs, menus or dialogs).
  out.glass = [];
  for (const el of all) {
    if (out.glass.length >= MAX) break;
    const s = cs(el);
    const bf = s.backdropFilter || s.webkitBackdropFilter || '';
    if (!/blur\(/.test(bf) || s.position === 'fixed' || s.position === 'sticky') continue;
    if (el.closest('nav, header, [role=dialog], [role=menu], dialog')) continue;
    const r = rect(el);
    const bg = rgba(s.backgroundColor);
    if (r.width * r.height >= 10000 && (!bg || bg.a <= 0.6)) out.glass.push({ size: `${Math.round(r.width)}×${Math.round(r.height)}`, value: bf });
  }

  // The headline face and its tracking.
  if (h1) {
    const s = cs(h1);
    out.headline = { family: s.fontFamily, letterSpacing: px(s.letterSpacing), fontSize: px(s.fontSize) };
  }

  // Rows of big round numbers with short labels ("10K+", "99.9%", "4.9★").
  out.statStrips = [];
  const STAT = /^[$€£]?\d[\d,.]*\s?(k|m|b|\+|%|★|x)\+?$/i;
  const parents = new Set();
  for (const el of all) {
    if (el.children.length) continue;
    const t = text(el);
    if (!STAT.test(t) || px(cs(el).fontSize) < bodySize * 1.5 || !visible(el)) continue;
    let p = el.parentElement;
    for (let i = 0; i < 3 && p; i++, p = p.parentElement) {
      if (p.parentElement && p.parentElement.children.length >= 3) { parents.add(p.parentElement); break; }
    }
  }
  for (const row of parents) {
    const stats = [...row.children].map((c) => [...c.querySelectorAll('*')].concat(c).map(text).find((t) => STAT.test(t))).filter(Boolean);
    if (stats.length >= 3) out.statStrips.push(stats.slice(0, 6));
    if (out.statStrips.length >= 4) break;
  }

  // Three priced cards, the middle one singled out as "most popular".
  out.popularTier = null;
  const PRICE = /[$€£]\s?\d/;
  for (const el of all) {
    const kids = [...el.children].filter(visible);
    if (kids.length !== 3 || !kids.every((k) => PRICE.test(text(k)))) continue;
    const w = kids.map((k) => rect(k).width);
    if (Math.max(...w) - Math.min(...w) > 6 || w[0] < 160) continue;
    if (/most popular|recommended|best value/i.test(text(kids[1]))) {
      out.popularTier = { labels: kids.map((k) => text(k).slice(0, 30)) };
      break;
    }
  }

  // Before any scrolling: sections below the fold waiting, invisible, to fade up.
  const sections = [...document.querySelectorAll('main > *, body > section, main section, [data-aos]')].filter((el) => rect(el).top > vh);
  const hidden = sections.filter((el) => {
    const s = cs(el);
    return +s.opacity < 0.1 && /matrix|translate/.test(s.transform) && s.transform !== 'none';
  });
  out.fadeUp = { below: sections.length, hidden: hidden.length, aos: document.querySelectorAll('[data-aos]').length };

  // Decorative step numbers: "01", "2.", set large or in a circle.
  out.stepMarkers = [];
  for (const el of all) {
    if (out.stepMarkers.length >= MAX) break;
    if (el.children.length) continue;
    const t = text(el);
    if (!/^0?[1-9]\.?$/.test(t) || !visible(el)) continue;
    const s = cs(el);
    const r = rect(el);
    const circle = (rgba(s.backgroundColor)?.a || 0) > 0 && px(s.borderTopLeftRadius) >= r.height / 2 - 1;
    if ((px(s.fontSize) >= bodySize * 1.5 || circle) && !el.closest('ol')) out.stepMarkers.push(t);
  }

  // Buttons and button-styled links, and how many end in an arrow.
  out.ctas = { total: 0, arrows: 0, samples: [] };
  for (const el of document.querySelectorAll('a, button')) {
    if (!visible(el)) continue;
    const s = cs(el);
    const styled = (rgba(s.backgroundColor)?.a || 0) > 0 || px(s.borderTopWidth) >= 1;
    const r = rect(el);
    if (!styled || r.height < 28 || r.height > 80 || r.width > 420) continue;
    out.ctas.total++;
    const t = text(el);
    const last = el.lastElementChild;
    const arrowSvg = last && last.tagName.toLowerCase() === 'svg' && /arrow|chevron-right/i.test(last.getAttribute('class') || '');
    if (/[→↗⟶➜›»]\s*$/.test(t) || arrowSvg) {
      out.ctas.arrows++;
      if (out.ctas.samples.length < 4) out.ctas.samples.push(t.slice(0, 40));
    }
  }

  // Lucide's "AI" glyphs: sparkles, zap, rocket, brain, wand, bot.
  out.aiGlyphs = [];
  for (const svg of document.querySelectorAll('svg[class*="lucide-"]')) {
    const m = (svg.getAttribute('class') || '').match(/lucide-(sparkles?|zap|rocket|brain|wand[\w-]*|bot|shield-check|bar-chart[\w-]*)/);
    if (m) out.aiGlyphs.push(m[1]);
  }

  // Fake window chrome: three traffic-light dots.
  out.trafficLights = 0;
  const near = (c, hex) => {
    const n = parseInt(hex.slice(1), 16);
    return Math.abs(c.r - (n >> 16)) + Math.abs(c.g - ((n >> 8) & 255)) + Math.abs(c.b - (n & 255)) < 40;
  };
  for (const el of all) {
    const kids = [...el.children];
    if (kids.length < 3) continue;
    const cols = kids.slice(0, 3).map((k) => {
      const r = rect(k);
      if (r.width < 6 || r.width > 16) return null;
      return rgba(cs(k).backgroundColor);
    });
    if (cols.every(Boolean) && near(cols[0], '#ff5f57') && near(cols[1], '#febc2e') && near(cols[2], '#28c840')) out.trafficLights++;
  }

  // Generator-default design tokens on :root (shadcn/ui).
  const root = cs(document.documentElement);
  out.rootTokens = {};
  for (const name of ['--radius', '--background', '--foreground', '--muted-foreground', '--border', '--ring', '--primary']) {
    const v = root.getPropertyValue(name).trim();
    if (v) out.rootTokens[name] = v;
  }

  return out;
}
