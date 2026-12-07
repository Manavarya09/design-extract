// In-page measurements for the robustness matrix.
//
// Everything exported here is serialised into the browser by Playwright
// (page.evaluate(fn, arg)), so each function is self-contained: no imports, no
// outside references. The tests run them on fixture pages in a real Chromium.
//
// inspectPage(opts) takes { checks: [...] } and returns one result per check:
//   layout    horizontal overflow, unreachable content, clipped or truncated
//             text, overlapping text
//   contrast  text colour pairs with the effective background
//   targets   interactive targets and their sizes (WCAG 2.5.8)
//   signals   colour-only candidates (inline links, status elements)
//   controls  controls that lose their boundary or icon in forced colours
//   motion    animations still running, autoplaying media, smooth scrolling

export async function inspectPage(opts) {
  const checks = new Set((opts && opts.checks) || []);
  const out = {};
  const root = document.documentElement;
  const vw = root.clientWidth;
  const rtl = getComputedStyle(root).direction === 'rtl';

  // ---- helpers ----
  const cssIdent = (s) => /^[a-zA-Z_][\w-]*$/.test(s);
  const part = (el, leaf) => {
    let s = el.tagName.toLowerCase();
    if (el.id && cssIdent(el.id)) return `${s}#${el.id}`;
    const cls = [...el.classList].filter((c) => cssIdent(c) && c.length < 28).slice(0, 2);
    if (cls.length) s += `.${cls.join('.')}`;
    if (leaf && el.parentElement) s += `:nth-child(${[...el.parentElement.children].indexOf(el) + 1})`;
    return s;
  };
  const selectorOf = (el) => {
    const parts = [part(el, true)];
    let p = el.parentElement;
    for (let i = 0; p && i < 2 && p !== document.body && p !== root; i++, p = p.parentElement) parts.unshift(part(p, false));
    return parts.join(' > ');
  };
  const rectOf = (el) => el.getBoundingClientRect();
  const sy = window.scrollY, sx = window.scrollX;
  // Where an issue is on the full-page screenshot (page coordinates).
  const boxOf = (r) => ({ x: Math.round(r.left + sx), y: Math.round(r.top + sy), w: Math.round(r.right - r.left), h: Math.round(r.bottom - r.top) });
  const styleOf = (el) => getComputedStyle(el);
  const hidden = (el, cs) => {
    cs = cs || styleOf(el);
    return cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' || parseFloat(cs.opacity) === 0;
  };
  const inertOrHidden = (el) => !!el.closest('[hidden],[aria-hidden="true"],[inert],template');
  const srOnly = (el, r) => {
    const cs = styleOf(el);
    return (r.width <= 2 && r.height <= 2) || (cs.clip && /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(cs.clip)) || cs.clipPath === 'inset(50%)';
  };
  const visible = (el) => {
    const cs = styleOf(el);
    if (hidden(el, cs)) return false;
    const r = rectOf(el);
    return r.width > 0 && r.height > 0 && !inertOrHidden(el);
  };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'META', 'LINK', 'TITLE', 'OPTION']);
  const snip = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n || 60);
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const parseRgba = (s) => {
    const m = /rgba?\(([^)]+)\)/.exec(s || '');
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length < 3 || p.some((n) => Number.isNaN(n))) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (top, bottom) => {
    const a = top.a + bottom.a * (1 - top.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    return {
      r: (top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / a,
      g: (top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / a,
      b: (top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / a,
      a,
    };
  };

  // Visually hidden on purpose: the .sr-only / .visually-hidden patterns (a 1px
  // box that hides its overflow, clip: rect(0 0 0 0), clip-path: inset(50%)), on
  // the element or a close ancestor.
  const srHidden = (el) => {
    for (let p = el, i = 0; p && p !== document.body && p !== root && i < 6; p = p.parentElement, i++) {
      const cs = styleOf(p);
      const r = rectOf(p);
      if ((r.width <= 2 || r.height <= 2) && cs.overflow !== 'visible') return true;
      if (cs.clip && /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(cs.clip)) return true;
      if (/^inset\((50|100)%\)$/.test(cs.clipPath)) return true;
    }
    return false;
  };

  // Text boxes: the rectangle each element's own text occupies, and its line
  // rectangles. Two inline runs that share a line have overlapping outer boxes
  // (one ends mid-line, the next starts there), so overlap is judged on lines.
  // `shown` is each line cut to the clipping ancestors around it (scrollers,
  // overflow: hidden, a text-indent pushed off the box); text with nothing
  // shown cannot be seen, so contrast and overlap skip it.
  let boxes = null;
  const textBoxes = () => {
    if (boxes) return boxes;
    boxes = [];
    const walker = document.createTreeWalker(document.body || root, NodeFilter.SHOW_TEXT);
    const byEl = new Map();
    let n;
    while ((n = walker.nextNode())) {
      if (!n.data.trim()) continue;
      const el = n.parentElement;
      if (!el || SKIP.has(el.tagName)) continue;
      let list = byEl.get(el);
      if (!list) { list = []; byEl.set(el, list); }
      list.push(n);
    }
    for (const [el, nodes] of byEl) {
      if (!visible(el)) continue;
      let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
      const lines = [];
      const range = document.createRange();
      for (const node of nodes) {
        range.selectNodeContents(node);
        for (const q of range.getClientRects()) {
          if (q.width < 1 || q.height < 1) continue;
          l = Math.min(l, q.left); t = Math.min(t, q.top); rr = Math.max(rr, q.right); b = Math.max(b, q.bottom);
          if (lines.length < 60) lines.push({ left: q.left, top: q.top, right: q.right, bottom: q.bottom });
        }
      }
      if (l === Infinity) continue;
      // Cut each line to the clipping ancestors.
      const clips = [];
      for (let p = el; p && p !== document.body && p !== root; p = p.parentElement) {
        const pcs = styleOf(p);
        if (pcs.overflowX === 'visible' && pcs.overflowY === 'visible') continue;
        clips.push({ r: rectOf(p), x: pcs.overflowX !== 'visible', y: pcs.overflowY !== 'visible' });
      }
      const shown = [];
      for (const q of lines) {
        let ql = q.left, qt = q.top, qr = q.right, qb = q.bottom;
        for (const c of clips) {
          if (c.x) { ql = Math.max(ql, c.r.left); qr = Math.min(qr, c.r.right); }
          if (c.y) { qt = Math.max(qt, c.r.top); qb = Math.min(qb, c.r.bottom); }
        }
        if (qr - ql >= 1 && qb - qt >= 1) shown.push({ left: ql, top: qt, right: qr, bottom: qb });
      }
      boxes.push({
        el, left: l, top: t, right: rr, bottom: b, lines, shown, hiddenText: !shown.length || srHidden(el),
        text: nodes.map((x) => x.data).join(' '),
      });
      if (boxes.length >= 2500) break;
    }
    return boxes;
  };

  // ---- layout ----
  if (checks.has('layout')) {
    const issues = [];
    const doc = Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0);
    // Wider than the window is not the same as scrolling sideways: with
    // overflow-x hidden on html or body the extra width is cut off instead.
    // Try to scroll and see.
    const canScroll = (() => {
      const x0 = window.scrollX, y0 = window.scrollY;
      window.scrollTo(rtl ? -1e6 : 1e6, y0);
      const moved = Math.abs(window.scrollX - x0) > 1;
      window.scrollTo(x0, y0);
      return moved;
    })();
    const horizontal = doc > vw + 1 && canScroll;
    const clipsX = (cs) => cs.overflowX !== 'visible';
    const contained = (el) => {
      for (let p = el.parentElement; p && p !== document.body && p !== root; p = p.parentElement) {
        const cs = styleOf(p);
        if (clipsX(cs)) return true;
        if (cs.position === 'fixed') return true;
      }
      return false;
    };
    const crosses = (r) => (rtl ? r.left < -1 : r.right > vw + 1);
    const crossesStart = (r) => (rtl ? r.right > vw + 1 : r.left < -1);
    const seen = new Set();
    const all = document.body ? document.body.querySelectorAll('*') : [];
    let scanned = 0;
    for (const el of all) {
      if (++scanned > 6000) break;
      if (SKIP.has(el.tagName) || (el.tagName.toLowerCase() !== 'svg' && el.closest('svg'))) continue;
      const r = rectOf(el);
      if (r.width < 2 || r.height < 2) continue;
      const wide = crosses(r), start = crossesStart(r);
      if (!wide && !start) continue;
      const cs = styleOf(el);
      if (hidden(el, cs) || cs.position === 'fixed' || inertOrHidden(el) || srOnly(el, r) || contained(el)) continue;
      if (!horizontal) {
        // The page does not scroll sideways, so this box is either parked off
        // screen on purpose (bbc.co.uk's survey sits at -100000px) or the track
        // of a ticker that slides through the window (notion.so's marquee).
        if (r.right <= 0 || r.left >= vw || r.bottom + sy <= 0) continue;
        const moving = (() => { try { return el.getAnimations({ subtree: true }).some((a) => a.playState === 'running'); } catch { return false; } })();
        if (moving || /marquee|ticker/i.test(`${el.className} ${el.parentElement ? el.parentElement.className : ''}`)) continue;
      }
      const parent = el.parentElement;
      if (parent && parent !== document.body && parent !== root) {
        const pr = rectOf(parent);
        if ((wide && crosses(pr)) || (start && crossesStart(pr))) continue; // the parent is the boundary
      }
      const text = snip(el.innerText || el.getAttribute('alt') || el.getAttribute('aria-label'), 50);
      const key = `${wide ? 'overflow-x' : 'offscreen-start'}:${selectorOf(el)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const amount = Math.round(wide ? (rtl ? -r.left : r.right - vw) : (rtl ? r.right - vw : -r.left));
      issues.push({
        type: wide ? 'overflow-x' : 'offscreen-start',
        severity: 'error',
        selector: selectorOf(el),
        text,
        detail: wide
          ? (horizontal ? `extends ${amount}px past the ${rtl ? 'left' : 'right'} edge` : `extends ${amount}px past the ${rtl ? 'left' : 'right'} edge and the page cannot scroll there, so that part is cut off`)
          : `starts ${amount}px past the ${rtl ? 'right' : 'left'} edge, where a page cannot scroll`,
        amount,
        box: boxOf(r),
        key,
      });
      if (issues.length >= 12) break;
    }
    if (horizontal && !issues.some((i) => i.type === 'overflow-x')) {
      // Nothing visible sticks out, so name what does: usually an off-screen
      // "hidden" box (left: -10000px) that a flipped page can now scroll to.
      let worst = null;
      let k = 0;
      for (const el of all) {
        if (++k > 8000) break;
        if (SKIP.has(el.tagName)) continue;
        const r = rectOf(el);
        if (r.width < 1 && r.height < 1) continue;
        const past = rtl ? -r.left : r.right - vw;
        if (past > 1 && (!worst || past > worst.past)) worst = { el, past };
      }
      const who = worst ? selectorOf(worst.el) : 'html';
      issues.push({
        type: 'overflow-x', severity: 'error', selector: who, text: worst ? snip(worst.el.innerText || worst.el.getAttribute('aria-label'), 50) : '', amount: doc - vw,
        detail: worst
          ? `the page scrolls sideways by ${doc - vw}px because ${who} sits ${Math.round(worst.past)}px past the ${rtl ? 'left' : 'right'} edge${hidden(worst.el) || srOnly(worst.el, rectOf(worst.el)) ? ' (a box hidden off-screen by position, which a flipped page can scroll to; hide it with clip instead)' : ''}`
          : `the page scrolls sideways by ${doc - vw}px`,
        ...(worst && { box: boxOf(rectOf(worst.el)) }),
        key: 'overflow-x:html',
      });
    }

    // Clipped and truncated text.
    const tb = textBoxes();
    let clippers = 0;
    for (const el of (document.body ? document.body.querySelectorAll('*') : [])) {
      if (clippers > 400) break;
      if (SKIP.has(el.tagName)) continue;
      const cs = styleOf(el);
      const clipX = cs.overflowX !== 'visible', clipY = cs.overflowY !== 'visible';
      if (!clipX && !clipY) continue;
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') { if (!clipY || cs.overflowY === 'auto' || cs.overflowY === 'scroll') continue; }
      if (el.clientWidth < 4 || el.clientHeight < 4) continue;
      clippers++;
      const cutX = clipX && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && el.scrollWidth > el.clientWidth + 1;
      const cutY = clipY && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll' && el.scrollHeight > el.clientHeight + 1;
      if (!cutX && !cutY) continue;
      if (!visible(el)) continue;
      const er = rectOf(el);
      let cut = null;
      for (const b of tb) {
        if (!el.contains(b.el)) continue;
        const inside = b.right > er.left + 1 && b.left < er.right - 1 && b.bottom > er.top + 1 && b.top < er.bottom - 1;
        if (!inside) continue; // wholly out of view (an off-screen slide), not a cut
        const x = cutX && (b.right > er.right + 1 || b.left < er.left - 1);
        const y = cutY && (b.bottom > er.bottom + 1 || b.top < er.top - 1);
        if (x || y) { cut = b; break; }
      }
      if (!cut) continue;
      const clamp = cs.getPropertyValue('-webkit-line-clamp');
      const ellipsis = cs.textOverflow === 'ellipsis' || (!!clamp && clamp !== 'none');
      const key = `${ellipsis ? 'truncated' : 'clipped'}:${selectorOf(el)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const hiddenPx = Math.round(Math.max(cut.right - er.right, er.left - cut.left, cut.bottom - er.bottom, er.top - cut.top, 0));
      issues.push({
        type: ellipsis ? 'truncated' : 'clipped',
        severity: ellipsis ? 'warn' : 'error',
        selector: selectorOf(el),
        text: snip(cut.text, 50),
        detail: ellipsis ? 'text is cut off with an ellipsis, so part of it cannot be read' : `text is cut off by its container (${hiddenPx}px of it is hidden)`,
        amount: hiddenPx,
        box: boxOf(er),
        key,
      });
    }

    // Overlapping text, judged line by line on what can be seen.
    const outer = (rs) => rs.reduce((o, q) => ({
      left: Math.min(o.left, q.left), top: Math.min(o.top, q.top), right: Math.max(o.right, q.right), bottom: Math.max(o.bottom, q.bottom),
    }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
    const lineHit = (a, b) => {
      for (const p of a.shown) {
        for (const q of b.shown) {
          const w = Math.min(p.right, q.right) - Math.max(p.left, q.left);
          const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
          if (w <= 1 || h <= 1) continue;
          const minArea = Math.min((p.right - p.left) * (p.bottom - p.top), (q.right - q.left) * (q.bottom - q.top));
          const minH = Math.min(p.bottom - p.top, q.bottom - q.top);
          if (w * h >= 0.3 * minArea && h >= 0.4 * minH) return { x: Math.max(p.left, q.left) + w / 2, y: Math.max(p.top, q.top) + h / 2 };
        }
      }
      return null;
    };
    const opaque = (el) => {
      const cs = styleOf(el);
      const bg = parseRgba(cs.backgroundColor);
      return (bg && bg.a > 0.9) || (cs.backgroundImage && cs.backgroundImage !== 'none');
    };
    // Both texts can be seen at the point only if whatever is on top there is
    // one of them and nothing opaque between it and the other one covers it
    // (a card stacked over another card hides the text behind it).
    const bothSeen = (a, b, pt) => {
      const y0 = window.scrollY;
      let x = pt.x, y = pt.y;
      if (y < 0 || y >= innerHeight) { window.scrollTo(window.scrollX, y0 + y - innerHeight / 2); y -= window.scrollY - y0; }
      let top = null;
      try { top = document.elementFromPoint(Math.max(0, Math.min(innerWidth - 1, x)), Math.max(0, Math.min(innerHeight - 1, y))); } finally { if (window.scrollY !== y0) window.scrollTo(window.scrollX, y0); }
      if (!top) return true; // cannot tell: keep it
      const over = a.el.contains(top) || top.contains(a.el) ? a : (b.el.contains(top) || top.contains(b.el) ? b : null);
      if (!over) return false; // something else covers both
      const under = over === a ? b : a;
      for (let p = over.el; p && !p.contains(under.el); p = p.parentElement) if (opaque(p)) return false;
      return true;
    };
    const list = tb.filter((b) => !b.hiddenText).map((b) => ({ ...b, box: outer(b.shown) })).sort((a, b) => a.box.left - b.box.left);
    let overlaps = 0;
    for (let i = 0; i < list.length && overlaps < 8; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.box.left >= a.box.right) break;
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (b.box.top >= a.box.bottom || a.box.top >= b.box.bottom) continue;
        const pt = lineHit(a, b);
        if (!pt) continue;
        const key = `overlap:${selectorOf(a.el)}|${selectorOf(b.el)}`;
        if (seen.has(key)) continue;
        if (!bothSeen(a, b, pt)) continue;
        seen.add(key);
        overlaps++;
        issues.push({
          type: 'overlap', severity: 'error', selector: selectorOf(a.el), other: selectorOf(b.el),
          text: `${snip(a.text, 24)} / ${snip(b.text, 24)}`, detail: 'two pieces of text sit on top of each other', key,
          at: { x: Math.round(pt.x + sx), y: Math.round(pt.y + sy) },
          box: boxOf({ left: Math.min(a.box.left, b.box.left), top: Math.min(a.box.top, b.box.top), right: Math.max(a.box.right, b.box.right), bottom: Math.max(a.box.bottom, b.box.bottom) }),
        });
        if (overlaps >= 8) break;
      }
    }
    out.layout = { issues, viewport: vw, documentWidth: doc, horizontal, textBoxes: tb.length };
  }

  // ---- contrast ----
  if (checks.has('contrast')) {
    const canvas = (() => {
      const own = parseRgba(styleOf(root).backgroundColor) || parseRgba(document.body ? styleOf(document.body).backgroundColor : '');
      if (own && own.a > 0.01) return own;
      const dark = styleOf(root).colorScheme && styleOf(root).colorScheme.indexOf('dark') >= 0 && styleOf(root).colorScheme.indexOf('light') < 0;
      return dark ? { r: 18, g: 18, b: 18, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
    })();
    const backdropCache = new Map();
    const paintsBackdrop = (p) => {
      if (backdropCache.has(p)) return backdropCache.get(p);
      let v = false;
      for (const which of ['::before', '::after']) {
        const ps = getComputedStyle(p, which);
        if (!ps.content || ps.content === 'none' || ps.content === 'normal') continue;
        if (ps.position !== 'absolute' && ps.position !== 'fixed') continue;
        const bg = parseRgba(ps.backgroundColor);
        if ((bg && bg.a > 0.3) || (ps.backgroundImage && ps.backgroundImage !== 'none')) { v = true; break; }
      }
      backdropCache.set(p, v);
      return v;
    };
    const groups = new Map();
    let uncertain = 0, measured = 0;
    for (const b of textBoxes()) {
      const el = b.el;
      if (b.hiddenText) continue; // clipped away, pushed off its box, or visually hidden
      if (el.closest(':disabled,[aria-disabled="true"]')) continue;
      const cs = styleOf(el);
      let fg = parseRgba(cs.color);
      if (!fg) continue;
      let opacity = 1;
      const layers = [];
      let unknown = false;
      for (let p = el; p; p = p.parentElement) {
        const pcs = styleOf(p);
        opacity *= parseFloat(pcs.opacity) || 0;
        if (pcs.backgroundImage && pcs.backgroundImage !== 'none') unknown = true;
        // A backdrop painted by ::before / ::after (a common way to draw a pill
        // or a hover plate) is not in backgroundColor.
        if (paintsBackdrop(p)) unknown = true;
        const bg = parseRgba(pcs.backgroundColor);
        if (bg && bg.a > 0) { layers.push(bg); if (bg.a >= 0.99 && !unknown) break; }
        if (unknown) break;
      }
      if (unknown) { uncertain++; continue; }
      let bg = canvas;
      for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
      fg = over({ ...fg, a: fg.a * opacity }, bg);
      const size = parseFloat(cs.fontSize);
      const weight = parseInt(cs.fontWeight, 10) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const f = hex(fg.r, fg.g, fg.b), g = hex(bg.r, bg.g, bg.b);
      const key = `${f}|${g}|${large ? 1 : 0}`;
      measured++;
      let grp = groups.get(key);
      if (!grp) { grp = { fg: f, bg: g, large, count: 0, selector: selectorOf(el), text: snip(b.text, 40), size, box: boxOf(b) }; groups.set(key, grp); }
      grp.count++;
    }
    out.contrast = { groups: [...groups.values()].slice(0, 400), measured, uncertain };
  }

  // ---- targets (WCAG 2.5.8) ----
  if (checks.has('targets')) {
    const sel = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="tab"],[role="menuitem"],[role="switch"],[tabindex]:not([tabindex="-1"])';
    const items = [];
    for (const el of document.querySelectorAll(sel)) {
      if (items.length >= 600) break;
      if (el.matches(':disabled,[aria-disabled="true"]') || el.tagName === 'BODY') continue;
      let r = rectOf(el);
      const cs = styleOf(el);
      if (hidden(el, cs) || inertOrHidden(el)) continue;
      // A native checkbox hidden behind a styled label: the label is the target.
      if ((el.type === 'checkbox' || el.type === 'radio') && (r.width < 2 || parseFloat(cs.opacity) < 0.05)) {
        const lab = el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`));
        if (!lab) continue;
        r = rectOf(lab);
      }
      if (r.width < 1 || r.height < 1) continue;
      let inline = false;
      if (el.tagName === 'A' && cs.display === 'inline') {
        const p = el.parentElement;
        if (p) {
          for (const c of p.childNodes) { if (c.nodeType === 3 && c.data.trim().length > 2) { inline = true; break; } }
        }
      }
      items.push({
        selector: selectorOf(el), text: snip(el.innerText || el.getAttribute('aria-label') || el.value || el.getAttribute('title'), 36),
        x: r.left + sx, y: r.top + sy, w: r.width, h: r.height, inline,
      });
    }
    out.targets = { items };
  }

  // ---- colour-only signals ----
  if (checks.has('signals')) {
    const links = [];
    for (const a of document.querySelectorAll('p a[href], li a[href], td a[href], dd a[href], blockquote a[href]')) {
      if (links.length >= 40) break;
      if (!visible(a)) continue;
      const cs = styleOf(a), p = a.parentElement, pcs = styleOf(p);
      if (cs.display !== 'inline') continue;
      let hasText = false;
      for (const c of p.childNodes) { if (c.nodeType === 3 && c.data.trim().length > 2) { hasText = true; break; } }
      if (!hasText) continue;
      const fg = parseRgba(cs.color), around = parseRgba(pcs.color);
      if (!fg || !around) continue;
      const bw = parseFloat(cs.borderBottomWidth) || 0;
      const cue = cs.textDecorationLine.indexOf('underline') >= 0
        || (parseInt(cs.fontWeight, 10) || 400) >= (parseInt(pcs.fontWeight, 10) || 400) + 200
        || (bw > 0 && cs.borderBottomStyle !== 'none')
        || cs.fontStyle !== pcs.fontStyle
        || !!a.querySelector('svg,img')
        || (parseRgba(cs.backgroundColor) || { a: 0 }).a > 0.2;
      links.push({ selector: selectorOf(a), text: snip(a.textContent, 30), color: hex(fg.r, fg.g, fg.b), surround: hex(around.r, around.g, around.b), cue });
    }
    const signals = [];
    const sigSel = '[role="alert"],[role="status"],[aria-invalid="true"],.alert,.error,.success,.warning,.danger,.badge,.tag,.chip,.status,[class*="error"],[class*="success"],[class*="warning"],[class*="danger"],[class*="invalid"]';
    for (const el of document.querySelectorAll(sigSel)) {
      if (signals.length >= 40) break;
      if (!visible(el) || el.children.length > 12) continue;
      const cs = styleOf(el);
      const bg = parseRgba(cs.backgroundColor), bd = parseRgba(cs.borderTopColor), fgc = parseRgba(cs.color);
      const c = bg && bg.a > 0.5 ? bg : (bd && bd.a > 0.5 && parseFloat(cs.borderTopWidth) > 0 ? bd : fgc);
      if (!c) continue;
      const text = snip(el.textContent, 40);
      const cue = !!el.querySelector('svg,img,[class*="icon"],i')
        || /^[^\p{L}\p{N}\s]/u.test(text)
        || /(error|warning|success|fail|invalid|required|caution|danger|saved|done|info|note|sorry|please)/i.test(text)
        || (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') && !!document.querySelector(`[id="${el.getAttribute('aria-describedby')}"]`);
      signals.push({ selector: selectorOf(el), label: text || el.className, color: hex(c.r, c.g, c.b), cue });
    }
    out.signals = { links, signals };
  }

  // ---- forced colours ----
  if (checks.has('controls')) {
    const issues = [];
    const sel = 'button,[role="button"],a[href],input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]),select,textarea,[role="tab"],summary';
    let n = 0;
    for (const el of document.querySelectorAll(sel)) {
      if (n >= 300 || issues.length >= 14) break;
      if (!visible(el) || el.matches(':disabled')) continue;
      n++;
      const cs = styleOf(el);
      const text = snip(el.innerText || el.value || el.getAttribute('aria-label'), 36);
      const hasGlyph = !!el.querySelector('svg,img,canvas');
      const bgImage = cs.backgroundImage && cs.backgroundImage !== 'none';
      // A ::before / ::after icon only vanishes when it is painted (an empty box
      // with a background or a mask); a text glyph takes the system text colour.
      const pseudoIcon = ['::before', '::after'].some((w) => {
        const ps = getComputedStyle(el, w);
        const c = ps.content;
        if (!c || c === 'none' || c === 'normal') return false;
        const painted = (ps.backgroundImage && ps.backgroundImage !== 'none') || (ps.maskImage && ps.maskImage !== 'none') || (ps.webkitMaskImage && ps.webkitMaskImage !== 'none');
        return painted && (c === '""' || c === "''");
      });
      // What the author drew, read with forced colours switched off for this
      // one element (forced-color-adjust: none), then put back.
      const authored = (() => {
        const prev = el.style.getPropertyValue('forced-color-adjust');
        const prio = el.style.getPropertyPriority('forced-color-adjust');
        el.style.setProperty('forced-color-adjust', 'none', 'important');
        const a = styleOf(el);
        const out = { bg: a.backgroundColor, shadow: a.boxShadow, bgImage: a.backgroundImage };
        if (prev) el.style.setProperty('forced-color-adjust', prev, prio); else el.style.removeProperty('forced-color-adjust');
        return out;
      })();
      const gradientOnly = /gradient\(/.test(authored.bgImage || '') && !/url\(/.test(authored.bgImage || '');
      if (!snip(el.innerText) && !el.value && !hasGlyph && (bgImage || pseudoIcon || gradientOnly)) {
        // Forced colours drop gradients and colours but keep url() images, so
        // an icon in a url() image survives but keeps its own colours: it can
        // disappear on a theme whose background matches it.
        const urlImage = /url\(/.test(cs.backgroundImage || '') || /url\(/.test(authored.bgImage || '');
        issues.push({
          type: 'icon-hidden', severity: urlImage ? 'warn' : 'error', selector: selectorOf(el), text: el.getAttribute('aria-label') || '(icon only)',
          detail: urlImage
            ? 'an icon-only control drawn as a background image; forced colours keep the image in its own colours, so it can vanish against a theme background of the same colour'
            : 'an icon-only control drawn with CSS colours or a gradient; forced colours remove them, so the icon disappears',
          key: `icon-hidden:${selectorOf(el)}`,
        });
        continue;
      }
      if (el.tagName === 'A') continue;
      const bw = ['Top', 'Right', 'Bottom', 'Left'].map((s) => (cs[`border${s}Style`] === 'none' ? 0 : parseFloat(cs[`border${s}Width`]) || 0));
      const noBorder = bw.every((w) => w === 0);
      const noOutline = cs.outlineStyle === 'none' || (parseFloat(cs.outlineWidth) || 0) === 0;
      if (noBorder && noOutline && cs.textDecorationLine.indexOf('underline') < 0) {
        // Only a control whose edge came from a fill or a shadow loses it. A
        // text-style button (a nav item, a menu toggle) never had an edge.
        const fill = parseRgba(authored.bg);
        let around = null;
        for (let p = el.parentElement; p && !around; p = p.parentElement) {
          const prev = p.style.getPropertyValue('forced-color-adjust');
          p.style.setProperty('forced-color-adjust', 'none', 'important');
          const c = parseRgba(styleOf(p).backgroundColor);
          if (prev) p.style.setProperty('forced-color-adjust', prev); else p.style.removeProperty('forced-color-adjust');
          if (c && c.a > 0.9) around = c;
        }
        around = around || { r: 255, g: 255, b: 255, a: 1 };
        const filled = fill && fill.a > 0.3 && (Math.abs(fill.r - around.r) + Math.abs(fill.g - around.g) + Math.abs(fill.b - around.b)) > 24;
        const shadowed = authored.shadow && authored.shadow !== 'none';
        if (!filled && !shadowed && !gradientOnly) continue;
        issues.push({
          type: 'boundary-lost', severity: 'warn', selector: selectorOf(el), text,
          detail: `its edge is drawn by a ${filled ? 'background fill' : shadowed ? 'shadow' : 'gradient'} with no border or outline, so forced colours leave it as bare text`, key: `boundary-lost:${selectorOf(el)}`,
        });
      }
    }
    let adjustNone = 0;
    for (const el of (document.body ? document.body.querySelectorAll('*') : [])) {
      if (adjustNone > 200) break;
      if (styleOf(el).forcedColorAdjust === 'none') adjustNone++;
    }
    out.controls = { issues, checked: n, forcedColorAdjustNone: adjustNone, forcedColors: matchMedia('(forced-colors: active)').matches };
  }

  // ---- motion ----
  if (checks.has('motion')) {
    const snapshot = () => document.getAnimations().map((a) => ({ a, t: Number(a.currentTime) || 0, state: a.playState }));
    const s0 = snapshot();
    await new Promise((r) => setTimeout(r, 300));
    const issues = [];
    // One finding per thing that moves: the 25 dots of one loader animate on
    // their own, but they are one loader. Group by the parent and the name with
    // its numbers taken out.
    const groupsM = new Map();
    const MOVING = /^(transform|translate|rotate|scale|left|top|right|bottom|inset|offset|margin|background-position|width|height|d|cx|cy|x|y|r)/;
    let running = 0;
    for (const s of s0) {
      const a = s.a;
      if (a.playState !== 'running' || (Number(a.currentTime) || 0) <= s.t) continue;
      const eff = a.effect;
      const target = eff && eff.target;
      if (!target || !visible(target)) continue;
      const timing = eff.getComputedTiming();
      const kind = a.constructor && a.constructor.name || 'Animation';
      const infinite = timing.iterations === Infinity;
      if (!infinite && Number(timing.duration) < 200) continue;
      let props = [];
      try { props = [...new Set((eff.getKeyframes ? eff.getKeyframes() : []).flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)))]; } catch { props = []; }
      const cssProps = props.map((k) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));
      if (kind === 'CSSTransition' && a.transitionProperty) cssProps.push(a.transitionProperty);
      // Fades and colour shifts are not movement (what reduced motion is for),
      // so a one-off fade is fine. One that pulses forever is still reported,
      // as a warning: WCAG 2.2.2 asks that anything blinking past 5 seconds can
      // be paused.
      const fadeOnly = cssProps.length > 0 && !cssProps.some((k) => MOVING.test(k));
      if (fadeOnly && !infinite) continue;
      running++;
      const name = String(a.animationName || a.transitionProperty || kind);
      const parent = target.parentElement && target.parentElement !== document.body ? target.parentElement : target;
      const gk = `${selectorOf(parent)}|${name.replace(/\d+/g, '#')}`;
      const loader = !!target.closest('[role="progressbar"],[aria-busy="true"],[class*="spinner" i],[class*="loader" i],[class*="loading" i]');
      let g = groupsM.get(gk);
      if (!g) { g = { target, parent, name, kind, infinite, duration: Number(timing.duration), loader, fadeOnly, count: 0, props: cssProps }; groupsM.set(gk, g); }
      g.count++;
    }
    for (const g of groupsM.values()) {
      if (issues.length >= 10) break;
      const sel = selectorOf(g.count > 1 ? g.parent : g.target);
      const what = g.loader ? 'a loading indicator' : g.count > 1 ? `${g.count} elements` : `a ${g.props.filter((k) => MOVING.test(k)).slice(0, 2).join('/') || 'motion'} animation`;
      issues.push({
        type: g.fadeOnly ? 'pulse-running' : 'motion-running', severity: g.infinite && !g.loader && !g.fadeOnly ? 'error' : 'warn', selector: sel,
        text: g.name, count: g.count,
        detail: g.fadeOnly
          ? `${g.count > 1 ? `${g.count} elements pulse` : 'pulses'} forever (${g.props.join(', ')}); not movement, but WCAG 2.2.2 asks for a way to pause anything that blinks for more than 5 seconds`
          : g.infinite
          ? `${what} ${g.count > 1 ? 'loop' : 'loops'} forever (${g.name}) even though the visitor asked for reduced motion`
          : `${what}: a ${Math.round(g.duration)}ms ${g.kind === 'CSSTransition' ? 'transition' : 'animation'} still plays`,
        key: `motion-running:${sel}:${g.name.replace(/\d+/g, '#')}`,
      });
    }
    for (const v of document.querySelectorAll('video')) {
      if (!visible(v)) continue;
      if (!v.paused && !v.ended && (v.autoplay || v.loop) && v.currentTime > 0) {
        issues.push({
          type: 'media-autoplay', severity: 'warn', selector: selectorOf(v), text: 'video',
          detail: 'a video keeps playing without being asked to', key: `media-autoplay:${selectorOf(v)}`,
        });
      }
    }
    for (const m of document.querySelectorAll('marquee,blink')) {
      issues.push({
        type: 'motion-running', severity: 'error', selector: selectorOf(m), text: m.tagName.toLowerCase(),
        detail: 'a marquee ignores the reduced-motion preference', key: `motion-running:${selectorOf(m)}`,
      });
    }
    if (styleOf(root).scrollBehavior === 'smooth') {
      issues.push({
        type: 'smooth-scroll', severity: 'warn', selector: 'html', text: '',
        detail: 'smooth scrolling stays on under reduced motion', key: 'smooth-scroll:html',
      });
    }
    out.motion = { issues, matches: matchMedia('(prefers-reduced-motion: reduce)').matches, animations: s0.length, running };
  }

  return out;
}

/**
 * Walk the keyboard focus order and describe each focus stop. Run it after
 * pressing Tab; call once per stop. Transitions are switched off by the caller
 * so the styles read are the settled ones.
 */
export function sampleFocus() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const cs0 = () => {
    const s = getComputedStyle(el);
    return {
      outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, outlineOffset: s.outlineOffset,
      boxShadow: s.boxShadow, borderColor: s.borderTopColor, borderWidth: s.borderTopWidth, borderStyle: s.borderTopStyle,
      backgroundColor: s.backgroundColor, color: s.color, textDecorationLine: s.textDecorationLine,
    };
  };
  // Many indicators are drawn on a wrapper (.field:focus-within, a card
  // around a link): read the three nearest ancestors as well.
  const ups = [];
  for (let p = el.parentElement; p && ups.length < 3 && p !== document.body; p = p.parentElement) ups.push(p);
  // ...or on its content: vercel.com draws the ring on a span inside the
  // button (group-focus-visible). The first few descendants that cover most of
  // the element are read too.
  const er = el.getBoundingClientRect();
  const downs = [];
  for (const d of el.querySelectorAll('*')) {
    if (downs.length >= 4) break;
    const dr = d.getBoundingClientRect();
    if (dr.width * dr.height >= 0.5 * er.width * er.height && dr.width > 0) downs.push(d);
  }
  // Where it is and whether it can be seen: a skip link that is off-screen
  // until focused shows itself, and that is its indicator.
  const seen = () => {
    const q = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const clipped = (st.clip && /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(st.clip)) || /^inset\((50|100)%\)$/.test(st.clipPath);
    return q.width > 2 && q.height > 2 && !clipped && q.right > 0 && q.bottom > 0 && q.left < innerWidth && parseFloat(st.opacity) > 0.1 && st.visibility !== 'hidden';
  };
  const read = (n) => {
    const s = getComputedStyle(n);
    return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, boxShadow: s.boxShadow, borderColor: s.borderTopColor, borderWidth: s.borderTopWidth, borderStyle: s.borderTopStyle, backgroundColor: s.backgroundColor };
  };
  const focused = cs0();
  const focusedUps = ups.map(read);
  const focusedDowns = downs.map(read);
  const shownFocused = seen();
  const r = el.getBoundingClientRect();
  // What covers the middle of the focused element? Only something pinned to
  // the window (a sticky header, a cookie bar) obscures focus (2.4.11). A
  // transparent native control under its own styled label is not covered.
  let obscured = false;
  let obscuredBy = '';
  const inView = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  if (inView) {
    const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
    const cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const top = document.elementFromPoint(cx, cy);
    if (top && top !== el && !el.contains(top) && !top.contains(el)) {
      for (let p = top; p && p !== document.documentElement; p = p.parentElement) {
        if (p.contains(el)) break;
        const pos = getComputedStyle(p).position;
        if (pos === 'fixed' || pos === 'sticky') {
          obscured = true;
          obscuredBy = p.tagName.toLowerCase() + (p.id ? `#${p.id}` : '') + (p.classList.length ? `.${[...p.classList].slice(0, 2).join('.')}` : '');
          break;
        }
      }
    }
  }
  // Unfocused styles, then put the focus back.
  let unfocused = null;
  let unfocusedUps = [];
  let unfocusedDowns = [];
  let shownUnfocused = true;
  try { el.blur(); unfocused = cs0(); unfocusedUps = ups.map(read); unfocusedDowns = downs.map(read); shownUnfocused = seen(); el.focus({ focusVisible: true, preventScroll: true }); } catch { /* keep going */ }
  // Adjacent background: nearest opaque ancestor background.
  let bg = null;
  for (let p = el; p; p = p.parentElement) {
    const b = getComputedStyle(p).backgroundColor;
    const m = /rgba?\(([^)]+)\)/.exec(b);
    if (m) {
      const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      if (parts.length < 4 || parts[3] > 0.95) { bg = b; break; }
    }
  }
  const sel = el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (el.classList.length ? `.${[...el.classList].slice(0, 2).join('.')}` : '');
  return {
    selector: sel, text: (el.innerText || el.getAttribute('aria-label') || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 36),
    focused, unfocused, ancestors: focusedUps.map((f, i) => ({ focused: f, unfocused: unfocusedUps[i] || null })),
    descendants: focusedDowns.map((f, i) => ({ focused: f, unfocused: unfocusedDowns[i] || null })),
    appears: shownFocused && !shownUnfocused,
    adjacentBackground: bg || 'rgb(255, 255, 255)', obscured, obscuredBy, inView, width: r.width, height: r.height,
  };
}

/**
 * Jump every finite animation and transition to its end, so text caught
 * mid-fade or mid-slide (entrance effects) is measured where it comes to rest.
 * Endless animations are left alone. Returns how many were finished.
 */
export function settleAnimations() {
  let n = 0;
  for (const a of document.getAnimations()) {
    try {
      const t = a.effect && a.effect.getComputedTiming();
      if (!t || t.iterations === Infinity || !Number.isFinite(Number(t.endTime))) continue;
      if (a.playState === 'finished') continue;
      a.finish();
      n++;
    } catch { /* scroll-driven or detached */ }
  }
  return n;
}

/**
 * What a condition actually changed, so a run can say when one did not take
 * effect: the root direction, the median text size, and the media queries.
 */
export function conditionProbe() {
  const sizes = [];
  const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode()) && sizes.length < 400) {
    if (!n.data.trim() || !n.parentElement) continue;
    const r = n.parentElement.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    sizes.push(parseFloat(getComputedStyle(n.parentElement).fontSize) || 0);
  }
  sizes.sort((a, b) => a - b);
  return {
    direction: getComputedStyle(document.documentElement).direction,
    medianFont: sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0,
    forcedColors: matchMedia('(forced-colors: active)').matches,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    contrastMore: matchMedia('(prefers-contrast: more)').matches,
    text: (document.body ? document.body.innerText : '').slice(0, 2000),
  };
}

/** Disable transitions and animations so styles can be read settled. */
export function freezeMotion() {
  const s = document.createElement('style');
  s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}';
  document.head.appendChild(s);
}

/** Text zoom: scale every text size (and fixed line height) by `factor`. */
export function applyTextZoom(factor) {
  const els = [];
  const all = document.body ? document.body.querySelectorAll('*') : [];
  for (const el of all) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH'].includes(el.tagName.toUpperCase())) continue;
    let hasText = el.matches('input,button,select,textarea');
    if (!hasText) for (const c of el.childNodes) { if (c.nodeType === 3 && c.data.trim()) { hasText = true; break; } }
    if (!hasText) continue;
    const cs = getComputedStyle(el);
    els.push([el, parseFloat(cs.fontSize), cs.lineHeight]);
  }
  for (const [el, size, lh] of els) {
    el.style.setProperty('font-size', `${size * factor}px`, 'important');
    const px = /^([\d.]+)px$/.exec(lh);
    if (px) el.style.setProperty('line-height', `${parseFloat(px[1]) * factor}px`, 'important');
  }
  return els.length;
}

/** Right-to-left: flip the document (and a body that pins its own direction). */
export function applyRtl() {
  document.documentElement.setAttribute('dir', 'rtl');
  if (document.body) document.body.setAttribute('dir', 'rtl');
}

/**
 * Replace every visible string with its pseudo-localised version. `pseudo` is
 * pseudoLocalize; the runner sends it as source text in the expression, so the
 * page's own content-security-policy (which may forbid eval) never matters.
 */
export function applyPseudoLoc(pseudo, expansion) {
  const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE', 'OPTION']);
  const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let n;
  while ((n = walker.nextNode())) {
    if (!n.data.trim() || !n.parentElement || skip.has(n.parentElement.tagName)) continue;
    nodes.push(n);
  }
  let changed = 0;
  for (const node of nodes) {
    const next = pseudo(node.data, { expansion });
    if (next !== node.data) { node.data = next; changed++; }
  }
  for (const el of document.querySelectorAll('input[placeholder],input[type="submit"],input[type="button"]')) {
    if (el.placeholder) el.placeholder = pseudo(el.placeholder, { expansion });
    if (el.type === 'submit' || el.type === 'button') el.value = pseudo(el.value, { expansion });
  }
  return changed;
}
