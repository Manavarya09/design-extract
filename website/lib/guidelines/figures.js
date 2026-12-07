// What each chapter shows besides its text, as plain data computed from the
// stored ledger. The web page, the shared page and the PDF all draw these.
// Every item carries the id of the fact it comes from, so each figure is as
// citable as a sentence.

const HEX = /^#[0-9a-f]{6}$/;
const hexOf = (f) => (f && HEX.test(f.swatch || f.text) ? f.swatch || f.text : null);

export function figuresFor(doc, chapterId) {
  const L = doc.ledger;
  const F = (id) => L.facts[id];
  const ids = (prefix) => L.order.filter((id) => id.startsWith(prefix));
  const item = (id) => ({ id, label: F(id).label, text: F(id).text });
  const out = [];

  if (chapterId === 'overview') {
    const stats = ['score.overall', 'score.a11y', 'count.colors', 'count.fonts', 'comp.buttons'].filter((id) => F(id)).map(item);
    if (stats.length) out.push({ type: 'stats', items: stats });
    const roles = ['color.primary', 'color.secondary', 'color.accent', 'color.text', 'color.background'].filter((id) => hexOf(F(id)));
    if (roles.length) out.push({ type: 'swatches', items: roles.map((id) => ({ ...item(id), hex: hexOf(F(id)) })) });
  }

  if (chapterId === 'logo') {
    const w = F('logo.width');
    const h = F('logo.height');
    if (w && h) {
      const sides = ['top', 'right', 'bottom', 'left'].filter((s) => F(`logo.clear.${s}`)).map((s) => ({ side: s, ...item(`logo.clear.${s}`), px: F(`logo.clear.${s}`).meta.px }));
      out.push({ type: 'clearspace', width: { ...item('logo.width'), px: w.meta.px }, height: { ...item('logo.height'), px: h.meta.px }, sides });
    }
    const icons = ids('icon.').map(item);
    if (icons.length) out.push({ type: 'stats', title: 'Icon sizes', items: icons });
    const hints = ids('logo.hint.').filter((id) => hexOf(F(id))).map((id) => ({ ...item(id), hex: hexOf(F(id)) }));
    if (hints.length) out.push({ type: 'swatches', title: 'Brand colours the site declares', items: hints });
  }

  if (chapterId === 'color') {
    const roles = ['primary', 'secondary', 'accent', 'text', 'background', 'surface'].map((r) => `color.${r}`).filter((id) => hexOf(F(id)));
    if (roles.length) out.push({ type: 'swatches', title: 'Roles', items: roles.map((id) => ({ ...item(id), hex: hexOf(F(id)) })) });
    const shares = ids('share.p').map((id) => ({ id, pct: Number(F(id).text.replace('%', '')), hex: F(id).meta.hex, text: F(id).text, label: F(id).label })).slice(0, 10);
    if (shares.length) out.push({ type: 'palette', title: 'Palette by share of painted area', items: shares });
    const ratio = ['ratio.neutral', 'ratio.brand', 'ratio.accent'].filter((id) => F(id)).map((id) => ({ ...item(id), pct: Number(F(id).text.replace('%', '')) }));
    if (ratio.length) out.push({ type: 'ratio', title: 'Colour ratio', items: ratio });
  }

  if (chapterId === 'type') {
    const heading = F('font.heading');
    const body = F('font.body');
    const sizes = ids('size.').map((id) => ({ ...item(id), px: F(id).meta.px }));
    if (heading || body || sizes.length) {
      out.push({ type: 'specimen', heading: heading ? { ...item('font.heading') } : null, body: body ? { ...item('font.body') } : null, sizes });
    }
    const extra = [...ids('weight.'), ...['type.ratio', 'type.measure'].filter((id) => F(id))].map(item);
    if (extra.length) out.push({ type: 'stats', items: extra });
  }

  if (chapterId === 'space') {
    const steps = ids('space.').filter((id) => id !== 'space.base').map((id) => ({ ...item(id), px: F(id).meta.px }));
    if (steps.length) out.push({ type: 'scale', title: F('space.base') ? `Spacing scale (base ${F('space.base').text})` : 'Spacing scale', items: steps });
    const radii = ids('radius.').map((id) => ({ ...item(id), px: F(id).meta.px }));
    if (radii.length) out.push({ type: 'radii', items: radii });
    const layout = [...ids('layout.container.'), ...ids('layout.cols.'), ...ids('layout.gap.')].map(item);
    if (layout.length) out.push({ type: 'stats', title: 'Layout', items: layout });
  }

  if (chapterId === 'components') {
    const counts = ids('comp.').filter((id) => !id.endsWith('.radius')).map(item);
    if (counts.length) out.push({ type: 'stats', items: counts });
    const radii = ids('comp.').filter((id) => id.endsWith('.radius')).map((id) => ({ ...item(id), px: F(id).meta.px }));
    if (radii.length) out.push({ type: 'radii', items: radii });
  }

  if (chapterId === 'motion') {
    const durs = ids('motion.dur.').map((id) => ({ ...item(id), ms: F(id).meta.ms }));
    if (durs.length) out.push({ type: 'durations', items: durs });
    const eases = [...ids('motion.ease.'), ...ids('motion.family.')].map(item);
    if (eases.length) out.push({ type: 'stats', title: 'Easings', items: eases });
  }

  if (chapterId === 'voice') {
    const items = [...ids('voice.')].filter((id) => !id.startsWith('voice.cta.')).map(item);
    const verbs = ids('voice.cta.').map(item);
    if (items.length) out.push({ type: 'stats', items });
    if (verbs.length) out.push({ type: 'stats', title: 'Button verbs', items: verbs });
  }

  if (chapterId === 'a11y') {
    const pairs = [...ids('contrast.'), ...ids('fail.')].map((id) => ({ ...item(id), ...F(id).meta }));
    if (pairs.length) out.push({ type: 'pairs', items: pairs.map((p) => ({ id: p.id, label: p.label, text: p.text, fg: p.fg, bg: p.bg, pass: p.passesAA })) });
  }
  return out;
}

// A block's example (do and don't), reduced to drawable numbers and colours.
export function exampleOf(example) {
  if (!example || typeof example !== 'object') return null;
  if (example.type === 'contrast' && HEX.test(example.fg) && HEX.test(example.bg)) return example;
  if (example.type === 'font' && /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/.test(example.heading || '') && /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/.test(example.body || '')) return example;
  if (example.type === 'space' && Array.isArray(example.px)) return { type: 'space', px: example.px.filter((n) => Number.isFinite(n) && n > 0 && n <= 200).slice(0, 6) };
  if (example.type === 'radius' && Number.isFinite(example.px)) return { type: 'radius', px: Math.max(0, Math.min(example.px, 60)) };
  if (example.type === 'motion' && Number.isFinite(example.ms)) return { type: 'motion', ms: Math.max(0, Math.min(example.ms, 5000)) };
  return null;
}
