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

  // Text boxes: the rectangle each element's own text occupies.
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
      const range = document.createRange();
      for (const node of nodes) {
        range.selectNodeContents(node);
        for (const q of range.getClientRects()) {
          if (q.width < 1 || q.height < 1) continue;
          l = Math.min(l, q.left); t = Math.min(t, q.top); rr = Math.max(rr, q.right); b = Math.max(b, q.bottom);
        }
      }
      if (l === Infinity) continue;
      boxes.push({ el, left: l, top: t, right: rr, bottom: b, text: nodes.map((x) => x.data).join(' ') });
      if (boxes.length >= 2500) break;
    }
    return boxes;
  };

  // ---- layout ----
  if (checks.has('layout')) {
    const issues = [];
    const doc = Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0);
    const horizontal = doc > vw + 1;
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
        detail: wide ? `extends ${amount}px past the ${rtl ? 'left' : 'right'} edge` : `starts ${amount}px past the ${rtl ? 'right' : 'left'} edge, where a page cannot scroll`,
        amount,
        key,
      });
      if (issues.length >= 12) break;
    }
    if (horizontal && !issues.some((i) => i.type === 'overflow-x')) {
      issues.push({
        type: 'overflow-x', severity: 'error', selector: 'html', text: '', amount: doc - vw,
        detail: `the page scrolls sideways by ${doc - vw}px`, key: 'overflow-x:html',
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
      issues.push({
        type: ellipsis ? 'truncated' : 'clipped',
        severity: ellipsis ? 'warn' : 'error',
        selector: selectorOf(el),
        text: snip(cut.text, 50),
        detail: ellipsis ? 'text is cut off with an ellipsis, so part of it cannot be read' : 'text is cut off by its container',
        key,
      });
    }

    // Overlapping text.
    // Only what can be seen counts: clip each box to the clipping ancestors that
    // hide part of it (scrollers, overflow: hidden), and drop what is hidden whole.
    const shown = [];
    for (const b of tb) {
      let l = b.left, t = b.top, r = b.right, bt = b.bottom;
      for (let p = b.el; p && p !== document.body && p !== root; p = p.parentElement) {
        const pcs = styleOf(p);
        if (pcs.overflowX === 'visible' && pcs.overflowY === 'visible') continue;
        const pr = rectOf(p);
        if (pcs.overflowX !== 'visible') { l = Math.max(l, pr.left); r = Math.min(r, pr.right); }
        if (pcs.overflowY !== 'visible') { t = Math.max(t, pr.top); bt = Math.min(bt, pr.bottom); }
        if (r - l < 1 || bt - t < 1) break;
      }
      if (r - l >= 1 && bt - t >= 1) shown.push({ el: b.el, left: l, top: t, right: r, bottom: bt, text: b.text });
    }
    const list = shown.sort((a, b) => a.left - b.left);
    let overlaps = 0;
    for (let i = 0; i < list.length && overlaps < 8; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.left >= a.right) break;
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w <= 1 || h <= 1) continue;
        const minArea = Math.min((a.right - a.left) * (a.bottom - a.top), (b.right - b.left) * (b.bottom - b.top));
        const minH = Math.min(a.bottom - a.top, b.bottom - b.top);
        if (w * h < 0.3 * minArea || h < 0.4 * minH) continue;
        const key = `overlap:${selectorOf(a.el)}|${selectorOf(b.el)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        overlaps++;
        issues.push({
          type: 'overlap', severity: 'error', selector: selectorOf(a.el), other: selectorOf(b.el),
          text: `${snip(a.text, 24)} / ${snip(b.text, 24)}`, detail: 'two pieces of text sit on top of each other', key,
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
    const groups = new Map();
    let uncertain = 0, measured = 0;
    for (const b of textBoxes()) {
      const el = b.el;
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
      if (!grp) { grp = { fg: f, bg: g, large, count: 0, selector: selectorOf(el), text: snip(b.text, 40), size }; groups.set(key, grp); }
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
      const before = getComputedStyle(el, '::before').content, after = getComputedStyle(el, '::after').content;
      const pseudoIcon = [before, after].some((c) => c && c !== 'none' && c !== 'normal' && c !== '""' && c !== "''");
      if (!snip(el.innerText) && !el.value && !hasGlyph && (bgImage || pseudoIcon)) {
        issues.push({
          type: 'icon-hidden', severity: 'error', selector: selectorOf(el), text: el.getAttribute('aria-label') || '(icon only)',
          detail: 'an icon-only control drawn with a background image or generated content; it can vanish when the system replaces colours', key: `icon-hidden:${selectorOf(el)}`,
        });
        continue;
      }
      if (el.tagName === 'A') continue;
      const bw = ['Top', 'Right', 'Bottom', 'Left'].map((s) => (cs[`border${s}Style`] === 'none' ? 0 : parseFloat(cs[`border${s}Width`]) || 0));
      const noBorder = bw.every((w) => w === 0);
      const noOutline = cs.outlineStyle === 'none' || (parseFloat(cs.outlineWidth) || 0) === 0;
      if (noBorder && noOutline && cs.textDecorationLine.indexOf('underline') < 0) {
        issues.push({
          type: 'boundary-lost', severity: 'warn', selector: selectorOf(el), text,
          detail: 'no border or outline, so the control relies on a background or shadow that forced colours remove', key: `boundary-lost:${selectorOf(el)}`,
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
      issues.push({
        type: 'motion-running', severity: infinite ? 'error' : 'warn', selector: selectorOf(target),
        text: a.animationName || a.transitionProperty || kind,
        detail: infinite ? 'loops forever even though the visitor asked for reduced motion' : `a ${Math.round(Number(timing.duration))}ms ${kind === 'CSSTransition' ? 'transition' : 'animation'} still plays`,
        key: `motion-running:${selectorOf(target)}:${a.animationName || a.transitionProperty || kind}`,
      });
      if (issues.length >= 10) break;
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
    out.motion = { issues, matches: matchMedia('(prefers-reduced-motion: reduce)').matches, animations: s0.length };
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
  const focused = cs0();
  const r = el.getBoundingClientRect();
  // What covers the middle of the focused element (sticky headers, banners)?
  let obscured = false;
  const inView = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  if (inView) {
    const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
    const cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const top = document.elementFromPoint(cx, cy);
    obscured = !!top && top !== el && !el.contains(top) && !top.contains(el);
  }
  // Unfocused styles, then put the focus back.
  let unfocused = null;
  try { el.blur(); unfocused = cs0(); el.focus({ focusVisible: true, preventScroll: true }); } catch { /* keep going */ }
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
    focused, unfocused, adjacentBackground: bg || 'rgb(255, 255, 255)', obscured, inView, width: r.width, height: r.height,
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
