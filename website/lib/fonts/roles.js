// Which family does which job on the page: headings, body, UI and code.
//
// Input is design.typography.families, where each family has a use count and a
// usage the typography extractor derived from the tags it was seen on:
// 'headings', 'body', 'all' (both), 'mono', or 'other' (buttons, inputs, labels).
//
//   typeRoles(families, { classOf }) -> {
//     heading, body, ui, mono: { family, count, inherited? } | null,
//     pairing: { kind, note }
//   }

const top = (list) => [...list].sort((a, b) => (b.count || 0) - (a.count || 0))[0] || null;
const pick = (f, extra) => (f ? { family: f.name, count: f.count || 0, ...extra } : null);

/**
 * @param {Array<{name, count, usage}>} families
 * @param {{ classOf?: (family: string) => string }} [opts]  returns sans|serif|slab|mono|display|hand|unknown
 */
export function typeRoles(families, { classOf = () => 'unknown' } = {}) {
  const list = (families || []).filter((f) => f && f.name);
  const text = list.filter((f) => f.usage !== 'mono');
  const mono = top(list.filter((f) => f.usage === 'mono'));

  const heading = top(text.filter((f) => f.usage === 'headings' || f.usage === 'all'));
  const body = top(text.filter((f) => f.usage === 'body' || f.usage === 'all'));
  const ui = top(text.filter((f) => f.usage === 'other'));
  const lead = top(text);

  const roles = {
    heading: pick(heading || body || lead, heading ? {} : { inherited: true }),
    body: pick(body || heading || lead, body ? {} : { inherited: true }),
    ui: pick(ui || body || heading || lead, ui ? {} : { inherited: true }),
    mono: pick(mono),
  };
  roles.pairing = pairing(roles, text.length, classOf);
  return roles;
}

function pairing(roles, textFamilies, classOf) {
  const h = roles.heading?.family;
  const b = roles.body?.family;
  if (!h || !b) return { kind: 'none', note: 'No text families were found.' };
  const extra = textFamilies > 3 ? ` The page loads ${textFamilies} text families, which is a lot to keep consistent.` : '';
  if (h === b) return { kind: 'single', note: `One family, ${h}, sets headings and body.${extra}` };
  const ch = classOf(h);
  const cb = classOf(b);
  const serifLike = (c) => c === 'serif' || c === 'slab';
  if (ch === 'unknown' || cb === 'unknown') return { kind: 'pair', note: `${h} for headings with ${b} for body.${extra}` };
  if (ch === cb && ch === 'sans') return { kind: 'sans-sans', note: `Two sans families (${h}, ${b}). Pairs of similar sans faces read as a mistake unless the contrast is deliberate.${extra}` };
  if (ch === cb) return { kind: 'same-class', note: `${h} and ${b} are both ${ch}.${extra}` };
  if (serifLike(ch) !== serifLike(cb)) {
    return { kind: 'contrast', note: `${serifLike(ch) ? 'Serif' : 'Sans'} headings (${h}) over ${serifLike(cb) ? 'serif' : 'sans'} body (${b}): a classic contrast pairing.${extra}` };
  }
  return { kind: 'pair', note: `${h} for headings with ${b} for body.${extra}` };
}
