// The in-page half of the asset collector. `scanDom` is evaluated inside the
// page (Playwright serialises it), so it must not use anything from outside its
// own body. It only reads the DOM and computed styles; it never fetches, so
// every network request the collector makes is made by collect.js through the
// guarded page network and counted against the caps.
//
// Returns plain JSON: inline icons (with their paint written onto them so the
// exported file looks like the page), logo candidates, images with their
// treatment, favicon/manifest/OG links, and the references that need a fetch.

export function scanDom(opts) {
  const {
    maxIcons = 600, maxSvgBytes = 24 * 1024, iconMaxPx = 96, maxLogos = 12, maxImages = 80,
    logosOnly = false, maxLogoSvgBytes = 80 * 1024,
  } = opts || {};

  const out = {
    icons: [], uses: [], svgImgs: [], cssRefs: [], logos: [], images: [], links: [], metas: {}, themeColors: [],
    page: {}, counts: { svgTotal: 0, tooBig: 0, tooLarge: 0, hidden: 0 },
  };

  const q = (sel, root = document) => { try { return Array.from(root.querySelectorAll(sel)); } catch { return []; } };
  const abs = (u) => { try { return new URL(u, document.baseURI).toString(); } catch { return null; } };
  const r1 = (n) => Math.round(n * 10) / 10;

  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r1(r.x + window.scrollX), y: r1(r.y + window.scrollY), w: r1(r.width), h: r1(r.height) };
  };

  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    let n = el;
    for (let i = 0; n && n.nodeType === 1 && i < 14; i++, n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    }
    return true;
  };

  const domPath = (el) => {
    const parts = [];
    for (let n = el, i = 0; n && n.nodeType === 1 && n !== document.body && i < 7; n = n.parentElement, i++) {
      let nth = 1;
      for (let s = n.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === n.tagName) nth++;
      parts.unshift(`${n.tagName.toLowerCase()}:${nth}`);
    }
    return parts.join('>');
  };

  const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const toHex = (value) => {
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.%]+))?\s*\)$/.exec(String(value || '').trim());
    if (!m) return value;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return 'none';
    return `#${hex2(+m[1])}${hex2(+m[2])}${hex2(+m[3])}`;
  };

  const SHAPES = new Set(['path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);

  // Copy an svg and write the computed paint onto it, so the file does not
  // depend on the page's CSS. A paint equal to the element's text colour becomes
  // currentColor, which is what an icon should do.
  const paintClone = (svg) => {
    const clone = svg.cloneNode(true);
    const srcEls = [svg, ...svg.querySelectorAll('*')];
    const dstEls = [clone, ...clone.querySelectorAll('*')];
    const refs = new Set();
    srcEls.forEach((o, i) => {
      const c = dstEls[i];
      if (!c) return;
      const tag = o.tagName.toLowerCase();
      if (tag === 'svg' || tag === 'g' || SHAPES.has(tag)) {
        const cs = getComputedStyle(o);
        const set = (attr, value) => { if (!c.hasAttribute(attr) && value !== undefined && value !== '') c.setAttribute(attr, value); };
        const paint = (attr, value) => {
          if (c.hasAttribute(attr)) return;
          if (/^url\(/.test(value)) {
            const id = /#([^")]+)/.exec(value)?.[1];
            if (id) { c.setAttribute(attr, `url(#${id})`); refs.add(id); }
            return;
          }
          if (value === 'none') { c.setAttribute(attr, 'none'); return; }
          c.setAttribute(attr, value === cs.color ? 'currentColor' : toHex(value));
        };
        if (tag === 'svg' || SHAPES.has(tag)) {
          paint('fill', cs.fill);
          paint('stroke', cs.stroke);
          if (cs.stroke !== 'none') {
            set('stroke-width', parseFloat(cs.strokeWidth) ? String(parseFloat(cs.strokeWidth)) : undefined);
            set('stroke-linecap', cs.strokeLinecap !== 'butt' ? cs.strokeLinecap : undefined);
            set('stroke-linejoin', cs.strokeLinejoin !== 'miter' ? cs.strokeLinejoin : undefined);
          }
          if (cs.fillRule === 'evenodd') set('fill-rule', 'evenodd');
          if (Number(cs.opacity) < 1) set('opacity', cs.opacity);
        }
      }
      for (const a of ['clip-path', 'mask', 'filter']) {
        const v = c.getAttribute?.(a);
        const id = v && /url\(#([^)]+)\)/.exec(v)?.[1];
        if (id) refs.add(id);
      }
    });
    for (const el of [clone, ...clone.querySelectorAll('*')]) {
      el.removeAttribute('class');
      el.removeAttribute('style');
    }
    // Definitions the icon points at but that live elsewhere in the page.
    const have = new Set([...clone.querySelectorAll('[id]')].map((e) => e.id));
    const need = [...refs].filter((id) => !have.has(id)).slice(0, 8);
    if (need.length) {
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      for (const id of need) {
        const target = document.getElementById(id);
        if (target) defs.appendChild(target.cloneNode(true));
      }
      if (defs.childNodes.length) clone.insertBefore(defs, clone.firstChild);
    }
    clone.removeAttribute('class');
    clone.removeAttribute('style');
    return clone;
  };

  const viewBoxOf = (svg) => {
    const vb = svg.getAttribute('viewBox');
    if (vb) return vb;
    const w = parseFloat(svg.getAttribute('width'));
    const h = parseFloat(svg.getAttribute('height'));
    return w > 0 && h > 0 ? `0 0 ${w} ${h}` : null;
  };

  const tokens = (el) => {
    const bits = [];
    for (let n = el, i = 0; n && n.nodeType === 1 && i < 4; n = n.parentElement, i++) {
      const c = typeof n.className === 'string' ? n.className : (n.getAttribute('class') || '');
      bits.push(`${c} ${n.id || ''}`);
    }
    return bits.join(' ').replace(/\s+/g, ' ').trim().slice(0, 240);
  };

  // What the control an icon sits in is called, for naming the icon: its
  // aria-label or title, or its text when that is short ("Search", "Close menu"),
  // and where a link goes (a footer icon linking to x.com is the X icon).
  const labelOf = (svg) => {
    const own = svg.getAttribute('aria-label') || svg.querySelector('title')?.textContent || '';
    if (own.trim()) return own.trim().slice(0, 60);
    const ctl = svg.closest('a, button, [role="button"], label, summary');
    if (!ctl) return '';
    // Only an icon-only control is named after its icon: next to text ("GitHub
    // Universe recap  ->") the label describes the link, not the arrow.
    if ((ctl.textContent || '').replace(/\s+/g, '').length) return '';
    const named = ctl.getAttribute('aria-label') || ctl.getAttribute('title') || '';
    return named.trim().slice(0, 60);
  };
  const hrefOf = (svg) => {
    const a = svg.closest('a[href]');
    if (!a) return '';
    try { const u = new URL(a.href, document.baseURI); return u.origin === location.origin ? '' : `${u.hostname}${u.pathname}`.slice(0, 120); } catch { return ''; }
  };

  const zoneOf = (el) => {
    if (el.closest('footer')) return 'footer';
    if (el.closest('header')) return 'header';
    if (el.closest('nav')) return 'nav';
    if (el.closest('main')) return 'main';
    return 'other';
  };

  const isHomeLink = (a) => {
    if (!a) return false;
    try {
      const u = new URL(a.href, document.baseURI);
      return u.origin === location.origin && (u.pathname === '/' || /^\/index\.\w+$/.test(u.pathname)) && !u.search;
    } catch { return false; }
  };

  const siteWord = (location.hostname.replace(/^www\./, '').split('.')[0] || '').toLowerCase();

  const bgBehind = (el) => {
    for (let n = el.parentElement, i = 0; n && i < 12; n = n.parentElement, i++) {
      const c = getComputedStyle(n).backgroundColor;
      const m = /^rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:[,\s/]+([\d.]+))?\s*\)$/.exec(c);
      if (m && (m[1] === undefined || parseFloat(m[1]) > 0.5)) return toHex(c);
    }
    return null;
  };

  // ---------- logos ----------
  const logoEls = new Set();
  const logoSel = [
    'header svg, header img, header picture img, nav svg, nav img, footer svg, footer img',
    'a[href] svg, a[href] img',
    '[class*="logo" i] svg, [class*="logo" i] img, [id*="logo" i] svg, [id*="logo" i] img',
    'svg[aria-label*="logo" i], svg[class*="logo" i], img[alt*="logo" i], img[src*="logo" i], img[class*="logo" i]',
  ].join(',');
  const logoCands = [];
  for (const el of q(logoSel).slice(0, 1500)) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (el.parentElement?.closest('svg')) continue;
    const tag = el.tagName.toLowerCase();
    const r = el.getBoundingClientRect();
    const a = el.closest('a');
    const home = isHomeLink(a);
    // A mark in the home link can be narrow (apple.com's apple is 14px wide).
    if ((r.width < 18 && !(home && r.width >= 10)) || r.height < 10 || r.width > 520 || r.height > 220) continue;
    const hint = `${tokens(el)} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('alt') || ''} ${el.getAttribute('src') || ''} ${el.getAttribute('title') || ''} ${a?.getAttribute('aria-label') || ''} ${a?.getAttribute('title') || ''}`.toLowerCase();
    const zone = zoneOf(el);
    let score = 0;
    if (home) score += 3;
    if (zone === 'header' || zone === 'nav') score += 2; else if (zone === 'footer') score += 1;
    if (/logo|wordmark|logotype/.test(hint)) score += 3;
    if (/brand/.test(hint)) score += 1;
    if (siteWord.length > 2 && hint.includes(siteWord)) score += 2;
    if (r.top + window.scrollY < 180) score += 1;
    if (r.width >= 40 && r.width <= 320 && r.height >= 14 && r.height <= 140) score += 1;
    if (score < 4) continue;
    logoCands.push({ el, tag, score, hint, zone });
  }
  logoCands.sort((a, b) => b.score - a.score);
  const seenPaths = new Set();
  for (const c of logoCands) {
    if (out.logos.length >= maxLogos) break;
    const path = domPath(c.el);
    if (seenPaths.has(path)) continue;
    seenPaths.add(path);
    logoEls.add(c.el);
    const rect = rectOf(c.el);
    const pic = c.el.closest('picture');
    const item = {
      kind: c.tag, domPath: path, score: c.score, zone: c.zone, rect, visible: isVisible(c.el),
      inHomeLink: isHomeLink(c.el.closest('a')), hint: c.hint.slice(0, 240), classChain: tokens(c.el),
      alt: c.el.getAttribute('alt') || c.el.getAttribute('aria-label') || '', bg: bgBehind(c.el),
    };
    if (c.tag === 'svg') {
      const clone = paintClone(c.el);
      const vb = viewBoxOf(c.el);
      if (vb && !clone.getAttribute('viewBox')) clone.setAttribute('viewBox', vb);
      let markup = clone.outerHTML;
      // A <use> of a symbol elsewhere in the page: inline the symbol.
      const use = clone.querySelector('use');
      if (use) {
        const href = use.getAttribute('href') || use.getAttribute('xlink:href') || '';
        if (href.startsWith('#')) {
          const sym = document.getElementById(href.slice(1));
          if (sym) {
            const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            wrap.setAttribute('viewBox', sym.getAttribute('viewBox') || vb || '0 0 100 100');
            for (const kid of sym.childNodes) wrap.appendChild(kid.cloneNode(true));
            markup = wrap.outerHTML;
          }
        } else {
          item.useRef = abs(href);
        }
      }
      item.svg = markup.length <= maxLogoSvgBytes ? markup : null;
      if (!item.svg) item.tooBig = true;
    } else {
      item.src = c.el.currentSrc || c.el.src || null;
      item.natural = { w: c.el.naturalWidth || 0, h: c.el.naturalHeight || 0 };
      if (pic) {
        item.sources = q('source', pic).map((s) => ({
          media: s.getAttribute('media') || '', type: s.getAttribute('type') || '',
          url: abs((s.getAttribute('srcset') || '').split(',')[0].trim().split(/\s+/)[0]),
        })).filter((s) => s.url).slice(0, 4);
      }
    }
    out.logos.push(item);
  }

  // Neighbouring content around the best few logos, for the clear space the page gives them.
  for (const item of out.logos.slice(0, 3)) {
    const el = logoEls.size ? [...logoEls].find((e) => domPath(e) === item.domPath) : null;
    if (!el) continue;
    const box = item.rect;
    const pad = 220;
    const near = [];
    for (const n of q('body *').slice(0, 3500)) {
      if (n === el || el.contains(n) || n.contains(el)) continue;
      const tag = n.tagName.toLowerCase();
      const leaf = ['img', 'svg', 'button', 'input', 'video', 'canvas', 'select', 'textarea'].includes(tag)
        || [...n.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim());
      if (!leaf) continue;
      const rr = n.getBoundingClientRect();
      if (rr.width <= 0 || rr.height <= 0) continue;
      const x = rr.x + window.scrollX, y = rr.y + window.scrollY;
      if (x > box.x + box.w + pad || x + rr.width < box.x - pad || y > box.y + box.h + pad || y + rr.height < box.y - pad) continue;
      if (n.parentElement?.closest('svg')) continue;
      near.push({ x: r1(x), y: r1(y), w: r1(rr.width), h: r1(rr.height) });
      if (near.length >= 80) break;
    }
    item.neighbours = near;
  }

  if (logosOnly) return out;

  // ---------- page, metas, links ----------
  out.page = {
    title: document.title || '', lang: document.documentElement.lang || '', url: location.href, host: location.hostname,
    siteName: document.querySelector('meta[property="og:site_name"]')?.content || '',
    bodyBg: toHex(getComputedStyle(document.body).backgroundColor), htmlBg: toHex(getComputedStyle(document.documentElement).backgroundColor),
    textColor: toHex(getComputedStyle(document.body).color),
  };
  // Filter before capping: big pages carry dozens of preload and stylesheet
  // links (github.com has over a hundred) ahead of their icons.
  for (const m of q('meta[name], meta[property]').filter((el) => /^(og:|twitter:|theme-color|msapplication|application-name|apple-mobile-web-app)/i.test(el.getAttribute('name') || el.getAttribute('property') || '')).slice(0, 80)) {
    const k = (m.getAttribute('name') || m.getAttribute('property') || '').toLowerCase();
    if (k && m.content && !(k in out.metas)) out.metas[k] = m.content.slice(0, 500);
    if (k === 'theme-color') out.themeColors.push({ content: m.content, media: m.getAttribute('media') || '' });
  }
  for (const l of q('link[rel]').filter((el) => /icon|manifest/i.test(el.getAttribute('rel') || '')).slice(0, 40)) {
    const rel = (l.getAttribute('rel') || '').toLowerCase();
    out.links.push({
      rel, href: abs(l.getAttribute('href')), sizes: l.getAttribute('sizes') || '', type: l.getAttribute('type') || '',
      color: l.getAttribute('color') || null, media: l.getAttribute('media') || '',
    });
  }

  // ---------- inline icons and sprites ----------
  const svgs = q('svg');
  out.counts.svgTotal = svgs.length;
  const seenUse = new Set();
  for (const svg of svgs) {
    if (out.icons.length >= maxIcons) break;
    if (svg.parentElement?.closest('svg') || logoEls.has(svg)) continue;
    const symbols = svg.querySelectorAll(':scope > symbol, :scope > defs > symbol');
    if (symbols.length >= 1 && !svg.querySelector(':scope > path, :scope > g, :scope > circle, :scope > rect')) {
      // A sprite sheet: each symbol is an icon.
      for (const sym of symbols) {
        if (out.icons.length >= maxIcons) break;
        const inner = sym.innerHTML;
        if (inner.length > maxSvgBytes) { out.counts.tooBig++; continue; }
        const host = getComputedStyle(svg);
        out.icons.push({
          source: 'sprite', id: sym.id || null,
          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox') || viewBoxOf(svg) || '0 0 24 24'}" fill="${sym.getAttribute('fill') || (host.fill !== 'none' ? 'currentColor' : 'none')}">${inner}</svg>`,
          name: sym.id || '', aria: sym.getAttribute('aria-label') || '', classes: '', rect: null, ctx: 'sprite',
        });
      }
      continue;
    }
    const r = svg.getBoundingClientRect();
    const shown = r.width > 0 && r.height > 0;
    if (!shown) { out.counts.hidden++; continue; }
    if (r.width > iconMaxPx || r.height > iconMaxPx) { out.counts.tooLarge++; continue; }
    const use = svg.querySelector(':scope > use');
    if (use && !svg.querySelector(':scope > path, :scope > g, :scope > circle, :scope > rect')) {
      const href = use.getAttribute('href') || use.getAttribute('xlink:href') || '';
      const host = getComputedStyle(svg);
      const base = { rect: { w: r1(r.width), h: r1(r.height) }, classes: tokens(svg).slice(0, 160), aria: svg.getAttribute('aria-label') || svg.querySelector('title')?.textContent || '', label: labelOf(svg), href: hrefOf(svg) };
      if (href.startsWith('#')) {
        const sym = document.getElementById(href.slice(1));
        if (sym) {
          const body = sym.tagName.toLowerCase() === 'symbol' ? sym.innerHTML : sym.outerHTML;
          if (body.length <= maxSvgBytes) {
            const fill = host.fill === host.color ? 'currentColor' : toHex(host.fill);
            const stroke = host.stroke === host.color ? 'currentColor' : toHex(host.stroke);
            out.icons.push({
              source: 'sprite', id: sym.id, name: sym.id,
              svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox') || viewBoxOf(svg) || '0 0 24 24'}" fill="${fill}" stroke="${stroke}"${parseFloat(host.strokeWidth) ? ` stroke-width="${parseFloat(host.strokeWidth)}"` : ''}>${body}</svg>`,
              ctx: svg.closest('button') ? 'button' : svg.closest('a') ? 'link' : 'other', ...base,
            });
          }
        }
      } else {
        const full = abs(href);
        if (full && !seenUse.has(full) && out.uses.length < 80) {
          seenUse.add(full);
          out.uses.push({
            ref: full, fill: host.fill === host.color ? 'currentColor' : toHex(host.fill),
            stroke: host.stroke === host.color ? 'currentColor' : toHex(host.stroke),
            strokeWidth: parseFloat(host.strokeWidth) || null, viewBox: viewBoxOf(svg), ...base,
          });
        }
      }
      continue;
    }
    const clone = paintClone(svg);
    const vb = viewBoxOf(svg);
    if (vb && !clone.getAttribute('viewBox')) clone.setAttribute('viewBox', vb);
    const markup = clone.outerHTML;
    if (markup.length > maxSvgBytes) { out.counts.tooBig++; continue; }
    out.icons.push({
      source: 'inline', svg: markup, name: '', aria: svg.getAttribute('aria-label') || svg.querySelector('title')?.textContent || '',
      classes: tokens(svg).slice(0, 160), rect: { w: r1(r.width), h: r1(r.height) }, label: labelOf(svg), href: hrefOf(svg),
      ctx: svg.closest('button') ? 'button' : svg.closest('a') ? 'link' : svg.closest('nav') ? 'nav' : svg.closest('li') ? 'list' : 'other',
    });
  }

  // ---------- svg files used as images and CSS icons ----------
  const seenImg = new Set();
  for (const img of q('img')) {
    if (out.svgImgs.length >= 80) break;
    if (logoEls.has(img)) continue;
    const src = img.currentSrc || img.src || '';
    if (!/\.svg(\?|#|$)|^data:image\/svg\+xml/i.test(src)) continue;
    const r = img.getBoundingClientRect();
    if (r.width > iconMaxPx || r.height > iconMaxPx || r.width <= 0) continue;
    if (seenImg.has(src)) continue;
    seenImg.add(src);
    out.svgImgs.push({ url: src.startsWith('data:') ? src : abs(src), rect: { w: r1(r.width), h: r1(r.height) }, alt: img.alt || '', classes: tokens(img).slice(0, 120) });
  }
  let scanned = 0;
  for (const el of q('body *')) {
    if (scanned++ > 3500 || out.cssRefs.length >= 60) break;
    if (['svg', 'img', 'script', 'style', 'path'].includes(el.tagName.toLowerCase())) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || r.width > iconMaxPx || r.height > iconMaxPx) continue;
    const cs = getComputedStyle(el);
    for (const [prop, mask] of [['backgroundImage', false], ['maskImage', true], ['webkitMaskImage', true]]) {
      const v = cs[prop];
      const m = v && /url\((['"]?)([^'")]+)\1\)/.exec(v);
      if (m && /\.svg(\?|#|$)|^data:image\/svg\+xml/i.test(m[2])) {
        const url = m[2].startsWith('data:') ? m[2] : abs(m[2]);
        if (url && !out.cssRefs.some((x) => x.url === url)) {
          out.cssRefs.push({ url, mask, rect: { w: r1(r.width), h: r1(r.height) }, classes: tokens(el).slice(0, 120), color: toHex(cs.color) });
        }
        break;
      }
    }
  }

  // ---------- the colours the page paints its controls in ----------
  // Saturated backgrounds of buttons and links, and link text colours, weighted
  // by area: the brand colour when the site declares none (stripe.com has no
  // theme-color and a currentColor logo, but every primary button is #533afd).
  const accents = new Map();
  let accentScanned = 0;
  for (const el of q('a, button, [role="button"], input[type="submit"]')) {
    if (accentScanned++ > 600) break;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const cs = getComputedStyle(el);
    const add = (value, weight) => {
      const hex = toHex(value);
      if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
      accents.set(hex, (accents.get(hex) || 0) + weight);
    };
    add(cs.backgroundColor, r.width * r.height);
    if (el.tagName === 'A') add(cs.color, Math.min(r.width * r.height, 2000) * 0.3);
  }
  out.accents = [...accents.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([hex, weight]) => ({ hex, weight: Math.round(weight) }));

  // ---------- images and how they are treated ----------
  const imgSeen = new Set();
  const pieces = [];
  for (const img of q('img')) {
    if (logoEls.has(img)) continue;
    const r = img.getBoundingClientRect();
    if (r.width < 32 || r.height < 32 || !isVisible(img)) continue;
    pieces.push({ el: img, tag: 'img' });
  }
  let bgScanned = 0;
  for (const el of q('body *')) {
    if (bgScanned++ > 2500) break;
    if (['img', 'svg', 'script', 'style'].includes(el.tagName.toLowerCase())) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 80) continue;
    const bi = getComputedStyle(el).backgroundImage;
    if (bi && /url\(/.test(bi) && !/\.svg(\?|#|$)/i.test(bi)) pieces.push({ el, tag: 'background' });
  }
  pieces.sort((a, b) => {
    const ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
    return rb.width * rb.height - ra.width * ra.height;
  });
  const radiusPx = (cs, w, h) => {
    const one = (v) => {
      const t = String(v || '0').trim().split(/\s+/)[0];
      if (t.endsWith('%')) return (parseFloat(t) / 100) * Math.min(w, h);
      return parseFloat(t) || 0;
    };
    return r1(Math.max(one(cs.borderTopLeftRadius), one(cs.borderTopRightRadius), one(cs.borderBottomLeftRadius), one(cs.borderBottomRightRadius)));
  };
  const overlayOf = (el) => {
    const holders = [el.parentElement, el.parentElement?.parentElement].filter(Boolean);
    for (const h of holders) {
      for (const pseudo of ['::after', '::before']) {
        const ps = getComputedStyle(h, pseudo);
        if (ps.content && ps.content !== 'none' && ps.content !== 'normal' && /gradient|rgba?\(/.test(ps.backgroundImage + ps.backgroundColor) && ps.backgroundColor !== 'rgba(0, 0, 0, 0)' || (ps.content && ps.content !== 'none' && /gradient/.test(ps.backgroundImage))) {
          return { kind: 'pseudo', background: (ps.backgroundImage !== 'none' ? ps.backgroundImage : ps.backgroundColor).slice(0, 200), blend: ps.mixBlendMode };
        }
      }
      for (const s of h.children) {
        if (s === el || s.contains(el)) continue;
        const cs = getComputedStyle(s);
        if (cs.position !== 'absolute') continue;
        const sr = s.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        if (Math.abs(sr.width - er.width) > 12 || Math.abs(sr.height - er.height) > 12) continue;
        const bg = cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor;
        if (bg && bg !== 'rgba(0, 0, 0, 0)') return { kind: 'element', background: bg.slice(0, 200), blend: cs.mixBlendMode };
      }
    }
    return null;
  };
  const svgFilterOf = (filter) => {
    const id = /url\(["']?#([^"')]+)["']?\)/.exec(filter || '')?.[1];
    if (!id) return null;
    const f = document.getElementById(id);
    if (!f) return { id, found: false };
    const kinds = [...f.children].map((c) => c.tagName.toLowerCase());
    const table = f.querySelector('feFuncR[tableValues], feFuncG[tableValues], feFuncB[tableValues]');
    return {
      id, found: true, kinds: kinds.slice(0, 8), duotone: !!table || (kinds.includes('fecolormatrix') && kinds.includes('fecomponenttransfer')),
      tableR: f.querySelector('feFuncR')?.getAttribute('tableValues') || null,
      tableB: f.querySelector('feFuncB')?.getAttribute('tableValues') || null,
    };
  };
  for (const { el, tag } of pieces) {
    if (out.images.length >= maxImages) break;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const src = tag === 'img' ? (el.currentSrc || el.src || '') : ((/url\((['"]?)([^'")]+)\1\)/.exec(cs.backgroundImage) || [])[2] || '');
    const key = `${src}|${Math.round(r.width)}x${Math.round(r.height)}`;
    if (imgSeen.has(key)) continue;
    imgSeen.add(key);
    out.images.push({
      tag, src: src.startsWith('data:') ? 'data:' : (abs(src) || '').slice(0, 300),
      w: r1(r.width), h: r1(r.height), nw: tag === 'img' ? el.naturalWidth || 0 : 0, nh: tag === 'img' ? el.naturalHeight || 0 : 0,
      radius: radiusPx(cs, r.width, r.height), fit: tag === 'img' ? cs.objectFit : cs.backgroundSize,
      filter: cs.filter, blend: cs.mixBlendMode, opacity: Number(cs.opacity),
      overlay: overlayOf(el), svgFilter: svgFilterOf(cs.filter),
      top: r1(r.top + window.scrollY), inHeader: !!el.closest('header, nav'),
    });
  }
  return out;
}
