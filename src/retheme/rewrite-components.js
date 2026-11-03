// Component-level tweaks for shadcn/ui files, where the source site's shape
// differs from what --radius alone gives: pill buttons, inputs and cards
// whose radius is far from the shadcn ratio, and button weight.
//
// Only class names inside string literals of the component file change, one
// utility for another. A file that has been customised past recognition
// (no rounded-* utility where shadcn puts one) is left alone.

const CLASS_STRING = /(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1/g;

function swapClasses(text, from, to) {
  let count = 0;
  const after = text.replace(CLASS_STRING, (whole, q, body) => {
    if (!new RegExp(`(^|\\s)${from}(\\s|$)`).test(body)) return whole;
    const next = body.split(/(\s+)/).map((tok) => {
      if (tok === from) { count++; return to; }
      return tok;
    }).join('');
    return `${q}${next}${q}`;
  });
  return { after, count };
}

const nameOf = (path) => (/([a-z-]+)\.(tsx|jsx)$/.exec(path)?.[1] || '');

/**
 * rewriteComponent(path, text, theme, { buttonWeight }) -> { after, changes: [{ what, from, to }] }
 */
export function rewriteComponent(path, text, theme, { buttonWeight = null } = {}) {
  const kind = nameOf(path);
  const r = theme.radius;
  const cr = theme.componentRadius || {};
  let after = text;
  const changes = [];
  const swap = (from, to, what) => {
    const res = swapClasses(after, from, to);
    if (res.count) { after = res.after; changes.push({ what, from, to, count: res.count }); }
  };

  if (kind === 'button') {
    if (cr.pill) swap('rounded-md', 'rounded-full', 'Pill-shaped buttons, as on the site');
    const weights = { 400: 'font-normal', 500: 'font-medium', 600: 'font-semibold', 700: 'font-bold' };
    const want = weights[buttonWeight];
    if (want) for (const w of Object.values(weights)) if (w !== want) swap(w, want, `Button weight ${buttonWeight}, as on the site`);
  } else if (kind === 'input' || kind === 'textarea' || kind === 'select') {
    const want = cr.input;
    if (want != null && want < 999 && Math.abs(want - (r - 2)) > 3) swap('rounded-md', `rounded-[${want}px]`, `Field radius ${want}px, as on the site`);
    else if (want != null && want >= 999) swap('rounded-md', 'rounded-full', 'Pill-shaped fields, as on the site');
  } else if (kind === 'card') {
    const want = cr.card;
    if (want != null && want < 999 && Math.abs(want - (r + 4)) > 4) swap('rounded-xl', `rounded-[${want}px]`, `Card radius ${want}px, as on the site`);
  } else if (kind === 'badge') {
    if (cr.pill) swap('rounded-md', 'rounded-full', 'Pill-shaped badges, to match the buttons');
  }
  return { after, changes };
}
