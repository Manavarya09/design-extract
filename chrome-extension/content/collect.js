// The content script. The popup injects this one function into the active tab
// with chrome.scripting.executeScript({ func }), so it must stay completely
// self-contained: no imports, no references to anything outside its body.
// It reads computed styles and returns plain JSON. Nothing leaves the tab
// from here; lib/analyze.js turns the samples into the preview in the popup.

export function collectPage() {
  const MAX_SAMPLES = 1800;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'META', 'LINK', 'HEAD', 'TITLE', 'BR', 'TEMPLATE', 'SVG', 'PATH', 'DEFS', 'G', 'USE']);
  const INTERACTIVE = new Set(['A', 'BUTTON', 'SUMMARY']);
  const HEADINGS = new Set(['H1', 'H2', 'H3']);

  // Anything the browser can paint -> an "rgb()" string the analyser parses.
  // Modern colour spaces (oklch, color-mix, display-p3) come back from
  // getComputedStyle as written, so they are drawn onto a pixel instead.
  let ctx = null;
  const colorCache = new Map();
  function toRgb(value) {
    if (!value || value === 'transparent') return null;
    if (value.startsWith('rgb')) return value;
    if (colorCache.has(value)) return colorCache.get(value);
    let out = null;
    try {
      if (!ctx) {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        ctx = canvas.getContext('2d', { willReadFrequently: true });
      }
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      out = `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 100) / 100})`;
    } catch {
      out = null;
    }
    colorCache.set(value, out);
    return out;
  }

  const px = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };

  const doc = document.documentElement;
  const view = { w: Math.max(doc.clientWidth, 1), h: Math.max(window.innerHeight, 1) };

  function ownTextLength(el) {
    let n = 0;
    for (const node of el.childNodes) {
      if (node.nodeType === 3) n += node.nodeValue.trim().length;
    }
    return n;
  }

  const all = Array.from(document.body ? document.body.querySelectorAll('*') : []);
  const step = Math.max(1, Math.ceil(all.length / MAX_SAMPLES));
  const samples = [];

  for (let i = 0; i < all.length; i += step) {
    const el = all[i];
    if (SKIP.has(el.tagName.toUpperCase())) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;

    // Painted area counts only where the page is first seen: the top three
    // screens, clipped to the viewport width.
    const top = Math.max(0, rect.top + window.scrollY);
    const bottom = Math.min(rect.bottom + window.scrollY, view.h * 3);
    const width = Math.min(rect.width, view.w);
    const area = Math.max(0, bottom - top) * width;

    const tag = el.tagName.toUpperCase();
    const interactive = INTERACTIVE.has(tag) || el.getAttribute('role') === 'button' ? 1 : 0;
    const spacing = [
      cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft,
      cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft, cs.rowGap, cs.columnGap,
    ].map(px).filter((v) => v > 0);

    samples.push({
      bg: toRgb(cs.backgroundColor),
      c: toRgb(cs.color),
      ff: cs.fontFamily,
      fs: px(cs.fontSize),
      fw: Number(cs.fontWeight) || 400,
      br: px(cs.borderTopLeftRadius),
      a: Math.round(area),
      k: ownTextLength(el),
      sp: spacing,
      i: interactive,
      h: HEADINGS.has(tag) ? 1 : 0,
    });
  }

  const rootBg = toRgb(getComputedStyle(document.body || doc).backgroundColor);
  const htmlBg = toRgb(getComputedStyle(doc).backgroundColor);
  const opaque = (v) => v && !/,\s*0\)$/.test(v) && !/\/\s*0\)$/.test(v);

  return {
    url: location.href,
    title: document.title || '',
    rootBackground: opaque(rootBg) ? rootBg : opaque(htmlBg) ? htmlBg : null,
    rootColor: toRgb(getComputedStyle(document.body || doc).color),
    total: all.length,
    samples,
  };
}
