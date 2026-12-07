// The measuring itself, shared by measure-library.mjs and check-ui.mjs.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';

export async function launch() {
  try { return await chromium.launch(); } catch { /* fall through to whatever is installed */ }
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const shells = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().reverse() : [];
  for (const dir of shells) {
    for (const rel of ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-linux/chrome']) {
      const executablePath = join(cache, dir, rel);
      if (existsSync(executablePath)) return chromium.launch({ executablePath });
    }
  }
  return chromium.launch({ channel: 'chrome' });
}

// Runs in the page.
export function measure() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const seen = new Map();
  const rgba = (css) => {
    if (seen.has(css)) return seen.get(css);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    // Canvas stores colour premultiplied; undo that for see-through colours.
    const out = a === 0 ? [0, 0, 0, 0] : [r, g, b, a / 255];
    seen.set(css, out);
    return out;
  };
  const over = (top, under) => {
    const a = top[3];
    return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
  };
  const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

  // The colour painted behind an element: every ancestor's background, from
  // the page down, blended in order.
  const backdrop = (el, includeSelf) => {
    const chain = [];
    for (let n = includeSelf ? el : el.parentElement; n; n = n.parentElement) chain.unshift(n);
    let bg = [255, 255, 255, 1];
    let image = false;
    for (const n of chain) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== 'none') image = true;
      bg = over(rgba(cs.backgroundColor), bg);
    }
    return { bg, image };
  };
  const shown = (el) => {
    if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.clipPath === 'none' && cs.clip === 'auto';
  };

  const text = [];
  const buttons = [];
  const fields = [];
  let images = 0;
  for (const el of document.querySelectorAll('#root *')) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (own) {
      const { bg, image } = backdrop(el, true);
      if (image) images += 1;
      const fg = over(rgba(cs.color), bg);
      const px = parseFloat(cs.fontSize);
      const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      text.push({ ratio: ratio(fg, bg), large, fg: hex(fg), bg: hex(bg), sample: own.slice(0, 48), px });
    }
    const fill = rgba(cs.backgroundColor);
    if (el.matches('a, button, label') && fill[3] > 0.5 && el.textContent.trim()) {
      const bg = over(fill, backdrop(el, false).bg);
      // A React Native Pressable does not pass its colour down: its label's own colour counts.
      const label = el.matches('.rn-press') ? el.querySelector('.rn-text') : null;
      const fg = over(rgba(getComputedStyle(label || el).color), bg);
      buttons.push({ ratio: ratio(fg, bg), fg: hex(fg), bg: hex(bg), sample: el.textContent.trim().slice(0, 48) });
    }
    if (el.matches('input, textarea, select')) {
      // A React Native field's edge is drawn by the View around the input.
      let frame = el;
      if (el.matches('.rn-input')) for (let n = el; n && n.id !== 'root'; n = n.parentElement) if (parseFloat(getComputedStyle(n).borderBottomWidth) > 0) { frame = n; break; }
      const around = backdrop(frame, false).bg;
      const inside = over(fill, backdrop(el, false).bg);
      const edge = over(rgba(getComputedStyle(frame).borderBottomColor), around);
      fields.push({ ratio: ratio(edge, around), fg: hex(edge), bg: hex(around), sample: 'field edge' });
      const ph = getComputedStyle(el, '::placeholder');
      if (el.placeholder) text.push({ ratio: ratio(over(rgba(ph.color), inside), inside), large: false, fg: hex(over(rgba(ph.color), inside)), bg: hex(inside), sample: `placeholder: ${el.placeholder}`, px: parseFloat(cs.fontSize) });
    }
  }
  return { text, buttons, fields, images, overflow: document.documentElement.scrollWidth - window.innerWidth };
}

export const worst = (list) => list.reduce((low, item) => (!low || item.ratio < low.ratio ? item : low), null);
export const round = (item) => (item ? { ratio: Math.floor(item.ratio * 100) / 100, fg: item.fg, bg: item.bg, sample: item.sample } : null);


// all: the pieces gathered at every width. overflow360: how far the page is
// wider than a 360px screen.
export function verdict(all, overflow360) {
  const body = worst(all.text.filter((t) => !t.large));
  const large = worst(all.text.filter((t) => t.large));
  const button = worst(all.buttons);
  const field = worst(all.fields);
  const pass = (!body || body.ratio >= 4.5) && (!large || large.ratio >= 3) && (!button || button.ratio >= 4.5) && (!field || field.ratio >= 3) && overflow360 <= 0 && all.images === 0;
  return { text: round(body), largeText: round(large), button: round(button), field: round(field), pieces: all.text.length, fits360: overflow360 <= 0, pass };
}
