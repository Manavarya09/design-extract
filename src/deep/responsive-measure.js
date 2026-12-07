// In-page measurement of type, spacing, layout and navigation at the current
// viewport. `measureLayout` is serialised into the page by page.evaluate, so it
// must stay self-contained (no imports, no outer variables). Everything it
// returns is plain JSON.

/* eslint-disable no-undef */
export function measureLayout() {
  const MAX_SCAN = 2500;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const px = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };
  const round1 = (n) => Math.round(n * 10) / 10;
  const median = (a) => {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const mode = (a) => {
    const c = new Map();
    for (const v of a) c.set(v, (c.get(v) || 0) + 1);
    let best = null;
    let n = 0;
    for (const [v, k] of c) if (k > n || (k === n && v > best)) { best = v; n = k; }
    return best;
  };
  const top = (a, n) => {
    const c = new Map();
    for (const v of a) c.set(v, (c.get(v) || 0) + 1);
    return [...c.entries()].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, n);
  };
  const percentile = (a, p) => {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    return s[Math.min(s.length - 1, Math.floor(s.length * p))];
  };

  const visible = (el, cs = getComputedStyle(el)) => {
    // Opacity is ignored on purpose: a section waiting for its reveal animation still takes up space.
    if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    return r;
  };

  const all = Array.from(document.querySelectorAll('body *')).slice(0, MAX_SCAN);
  const info = [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    const r = visible(el, cs);
    if (r) info.push({ el, cs, r });
  }

  // ---- type ----
  const firstVisible = (sel) => info.find((i) => i.el.matches(sel) && (i.el.textContent || '').trim().length > 0);
  const typeOf = (i) => (i ? {
    px: round1(px(i.cs.fontSize)),
    lineHeight: i.cs.lineHeight === 'normal' ? round1(px(i.cs.fontSize) * 1.2) : round1(px(i.cs.lineHeight)),
    letterSpacing: i.cs.letterSpacing === 'normal' ? 0 : round1(px(i.cs.letterSpacing)),
    weight: Number(i.cs.fontWeight) || 400,
    family: (i.cs.fontFamily.split(',')[0] || '').replace(/["']/g, '').trim(),
  } : null);
  const paragraphs = info.filter((i) => i.el.matches('p') && (i.el.textContent || '').trim().length > 40);
  const bodyMode = mode(paragraphs.map((i) => round1(px(i.cs.fontSize))));
  const bodyEl = paragraphs.find((i) => round1(px(i.cs.fontSize)) === bodyMode) || null;
  const type = {
    h1: typeOf(firstVisible('h1')),
    h2: typeOf(firstVisible('h2')),
    h3: typeOf(firstVisible('h3')),
    h4: typeOf(firstVisible('h4')),
    body: typeOf(bodyEl),
    small: typeOf(info.find((i) => i.el.matches('small, figcaption, [class*="caption" i]') && (i.el.textContent || '').trim())),
    button: typeOf(info.find((i) => i.el.matches('button, a[class*="btn" i], a[class*="button" i], [role="button"]') && (i.el.textContent || '').trim())),
  };
  // The scale in use: every font size that carries text, by how many elements use it.
  const textSizes = [];
  for (const i of info) {
    let own = false;
    for (const n of i.el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { own = true; break; }
    if (own) textSizes.push(round1(px(i.cs.fontSize)));
  }
  type.scale = top(textSizes, 10).map(([size, count]) => ({ px: size, count })).sort((a, b) => b.px - a.px);

  // ---- layout ----
  const inChrome = (el) => !!el.closest('nav, header, [role="navigation"], [role="banner"]');
  // Centred blocks narrower than the viewport reveal the container width.
  const widths = [];
  for (const i of info) {
    if (!i.el.matches('div, section, main, article, header, footer, nav, ul')) continue;
    const { left, right, width } = i.r;
    if (width < 200 || width >= vw - 1) continue;
    if (Math.abs(left - (vw - right)) > 2) continue;
    if (i.r.height < 40) continue;
    widths.push(Math.round(width));
  }
  const counted = top(widths, 3);
  const fixed = counted.find(([, n]) => n >= 2) || counted[0] || null;
  const containerWidth = fixed ? fixed[0] : null;
  // maxWidth the site declares on the container, when we can find one at that width.
  const containerEl = fixed ? info.find((i) => Math.round(i.r.width) === fixed[0] && i.cs.maxWidth !== 'none') : null;
  const maxWidth = containerEl ? round1(px(containerEl.cs.maxWidth)) : null;

  // Side gutter: how far in from the edge the text starts.
  const lefts = info
    .filter((i) => i.el.matches('h1, h2, h3, p, li') && (i.el.textContent || '').trim().length > 20 && i.r.width > vw * 0.25)
    .map((i) => Math.round(i.r.left));
  const gutter = lefts.length ? percentile(lefts, 0.25) : null;

  // Columns: the widest real multi-column grid or wrapped flex row in the page body.
  const grids = [];
  for (const i of info) {
    if (inChrome(i.el) || i.r.width < vw * 0.45) continue;
    const kids = Array.from(i.el.children).filter((k) => visible(k));
    if (kids.length < 2) continue;
    if (i.cs.display === 'grid' || i.cs.display === 'inline-grid') {
      const cols = i.cs.gridTemplateColumns.split(/\s+/).filter((t) => t && t !== 'none').length;
      if (cols >= 1) grids.push({ kind: 'grid', cols, gap: round1(px(i.cs.columnGap)), kids: kids.length, width: Math.round(i.r.width), tag: i.el.tagName.toLowerCase() });
    } else if (i.cs.display === 'flex' && i.cs.flexDirection.startsWith('row')) {
      const t0 = kids[0].getBoundingClientRect().top;
      const rowCount = kids.filter((k) => Math.abs(k.getBoundingClientRect().top - t0) < 8).length;
      const rects = kids.map((k) => k.getBoundingClientRect());
      // Card-sized children only: button groups and tab lists are not columns.
      const narrowKids = rects.every((r) => r.width < i.r.width * 0.9 && r.width >= 120 && r.height >= 60);
      if (kids.length >= 3 && narrowKids) grids.push({ kind: 'flex', cols: rowCount, gap: round1(px(i.cs.columnGap)), kids: kids.length, width: Math.round(i.r.width), tag: i.el.tagName.toLowerCase() });
    }
  }
  // Content grids have at least three children; fall back to any.
  const content = grids.filter((g) => g.kids >= 3);
  const pool = content.length ? content : grids;
  const columns = pool.length ? Math.max(...pool.map((g) => g.cols)) : 1;
  const sample = pool.slice().sort((a, b) => b.cols - a.cols || b.width - a.width).slice(0, 5);

  // ---- spacing ----
  const sections = info.filter((i) => i.el.matches('section, main > div, [class*="section" i]') && i.r.height > 120 && i.r.width > vw * 0.6);
  const sectionY = median(sections.map((i) => (px(i.cs.paddingTop) + px(i.cs.paddingBottom)) / 2).filter((n) => n > 0));
  const gaps = [];
  const spaceVals = [];
  for (const i of info) {
    const g = px(i.cs.rowGap) || px(i.cs.columnGap);
    if (g > 0 && (i.cs.display.includes('grid') || i.cs.display.includes('flex'))) gaps.push(round1(g));
    for (const p of [i.cs.paddingTop, i.cs.paddingBottom, i.cs.paddingLeft, i.cs.paddingRight, i.cs.marginTop, i.cs.marginBottom, i.cs.rowGap, i.cs.columnGap]) {
      const n = px(p);
      if (n >= 2 && n <= 200) spaceVals.push(Math.round(n));
    }
  }
  const spacing = {
    sectionPaddingY: sectionY == null ? null : round1(sectionY),
    gap: mode(gaps),
    gaps: top(gaps, 5).map(([v, count]) => ({ px: v, count })),
    scale: top(spaceVals, 12).map(([v]) => v).sort((a, b) => a - b),
  };

  // ---- navigation ----
  const BURGER = /menu|burger|hamburger|nav-?toggle|navbar-?toggler|toggle-?nav|drawer|offcanvas/i;
  const headerZone = info.filter((i) => i.r.top < 160 && i.r.top > -40);
  const inHeader = (i) => i.el.closest('nav, header, [role="navigation"], [role="banner"]');
  const isLogo = (i) => !!i.el.querySelector('img, svg') || ['/', './', location.origin, location.origin + '/'].includes(i.el.getAttribute('href') || '') || /logo|brand/i.test(`${i.el.id} ${typeof i.el.className === 'string' ? i.el.className : ''}`);
  const links = headerZone.filter((i) => i.el.matches('a[href]') && i.r.height < 90 && (i.el.textContent || '').trim().length > 0 && inHeader(i) && !isLogo(i));
  // Dropdown triggers ("Products v") are nav items too.
  const triggers = headerZone.filter((i) => i.el.matches('button[aria-haspopup], button[aria-expanded]') && (i.el.textContent || '').trim().length > 1 && i.r.width > 40 && inHeader(i));
  const navLinks = links.length + triggers.length;
  const burger = headerZone.find((i) => {
    if (i.r.width < 18 || i.r.width > 96 || i.r.height < 18 || i.r.height > 96) return false;
    if (!i.el.matches('button, [role="button"], a, div, span, label, summary')) return false;
    const hay = `${i.el.getAttribute('aria-label') || ''} ${i.el.getAttribute('aria-controls') || ''} ${i.el.id} ${typeof i.el.className === 'string' ? i.el.className : ''} ${i.el.getAttribute('data-testid') || ''}`;
    if (BURGER.test(hay)) return true;
    return /^\s*menu\s*$/i.test(i.el.textContent || '');
  });
  const nav = {
    state: navLinks >= 3 ? 'inline' : (burger ? 'burger' : 'minimal'),
    visibleLinks: navLinks,
    burger: !!burger,
  };

  const overflowX = document.documentElement.scrollWidth > vw + 1;

  return {
    viewport: { w: vw, h: vh, dpr: window.devicePixelRatio },
    docHeight: Math.round(document.documentElement.scrollHeight),
    type,
    layout: {
      containerWidth,
      maxWidth,
      containerMode: containerWidth ? 'fixed' : 'fluid',
      gutter,
      columns,
      grids: sample,
      overflowX,
    },
    spacing,
    nav,
  };
}

/** The handful of readings used to scan widths for a change. */
export function signatureOf(m) {
  return {
    'type.h1': m?.type?.h1?.px,
    'type.h2': m?.type?.h2?.px,
    'type.body': m?.type?.body?.px,
    'layout.columns': m?.layout?.columns,
    'layout.container': m?.layout?.containerWidth ?? undefined,
    'nav.state': m?.nav?.state,
  };
}
