// The words on a site's awards page: what it does well, then three fixes.
// Every sentence is built from the reading's own measurements; a site with
// nothing to say about a craft gets no sentence for it. Pure.

import { CRAFTS, craftById, UI_DURATION_MAX_MS } from './score.js';

const list = (items, n = 3) => {
  if (items.length > n) return `${items.slice(0, n).join(', ')} and ${items.length - n} more`;
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items.join('');
};
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const cat = (reading, name) => reading.score?.categories.find((c) => c.name === name)?.score ?? null;

const STRENGTH = {
  type(site) {
    const r = site.reading;
    return `${plural(r.fonts.length, 'font family', 'font families')} (${list(r.fonts.map((f) => f.family))}), ${plural(r.typeScale.length, 'size')} and ${plural(r.weights.length, 'weight')}. The type system is tight.`;
  },
  colour(site) {
    const r = site.reading;
    const n = r.measured.colourCount;
    return `${n ? `${plural(n, 'distinct colour')} on the page` : 'A small palette'}${r.colors.primary ? `, led by one clear primary, ${r.colors.primary}` : ''}.`;
  },
  system(site) {
    const full = ['Spacing System', 'Border Radius Consistency', 'Shadow Consistency', 'CSS Tokenization'].filter((n) => cat(site.reading, n) === 100);
    const names = { 'Spacing System': 'spacing', 'Border Radius Consistency': 'corner radii', 'Shadow Consistency': 'shadows', 'CSS Tokenization': 'CSS variables' };
    const r = site.reading;
    return full.length
      ? `Full marks for ${list(full.map((n) => names[n]), 4)}: ${plural(r.spacing.length, 'spacing value')}, ${plural(r.radii.length, 'corner radius', 'corner radii')}, ${plural(r.shadowCount, 'shadow')}.`
      : `${plural(r.spacing.length, 'spacing value')}, ${plural(r.radii.length, 'corner radius', 'corner radii')} and ${plural(r.shadowCount, 'shadow')}, used consistently.`;
  },
  accessibility(site) {
    const { passing, failing } = site.reading.measured.pairs;
    return failing === 0
      ? `Every colour pair tested passes WCAG contrast: ${passing} of ${passing}.`
      : `${passing} of ${passing + failing} colour pairs tested pass WCAG contrast.`;
  },
  motion(site) {
    const m = site.reading.motion;
    const durations = m.durations.filter((d) => d.ms > 0 && d.ms <= UI_DURATION_MAX_MS);
    const top = [...m.easings].sort((a, b) => b.uses - a.uses)[0];
    const uses = m.easings.reduce((n, e) => n + e.uses, 0);
    return `${plural(durations.length, 'duration')} (${list(durations.map((d) => `${d.ms}ms`), 5)})${top ? `, and ${Math.round((top.uses / uses) * 100)}% of easing is one family, ${top.family}` : ''}.`;
  },
  originality(site) {
    const s = site.result.crafts.originality.slop;
    return s.flags.length === 0
      ? `None of the ${s.checks} generic tells checked were found.`
      : `Only ${plural(s.flags.length, 'generic tell')} found in ${s.checks} checks.`;
  },
};

// Up to three strengths: the highest craft scores, heavier crafts first on a
// tie. Scores under 85 are not called strengths unless nothing reaches 85.
export function strengths(site, n = 3) {
  const rows = CRAFTS
    .map((c) => ({ craft: c, score: site.result.crafts[c.id].score }))
    .filter((r) => r.score !== null)
    .sort((a, b) => b.score - a.score || b.craft.weight - a.craft.weight);
  const strong = rows.filter((r) => r.score >= 85);
  return (strong.length ? strong : rows.slice(0, 1)).slice(0, n).map((r) => ({ craft: r.craft.id, label: r.craft.label, score: r.score, text: STRENGTH[r.craft.id](site) }));
}

const FIXES = {
  accessibility(site) {
    return site.reading.measured.failingDetail.map((p) => ({
      title: `Raise the contrast of ${p.fg} on ${p.bg}`,
      detail: `It measures ${p.ratio}${p.usedOn ? ` and is used on ${p.usedOn}` : ''}. WCAG AA needs 4.5:1 for body text and 3:1 for large text.`,
    }));
  },
  type(site) {
    const r = site.reading;
    const out = [];
    if (r.fonts.length > 3) out.push({ title: `Cut the font families from ${r.fonts.length} to two or three`, detail: `In use: ${list(r.fonts.map((f) => f.family), 5)}. One for headings and one for body scores full marks; a third for code is fine.` });
    else if (r.fonts.length === 3) out.push({ title: 'Drop to two font families', detail: `In use: ${list(r.fonts.map((f) => f.family))}. Two families score full marks.` });
    if (r.typeScale.length > 14) out.push({ title: `Tighten the type scale from ${r.typeScale.length} sizes`, detail: 'Fourteen sizes or fewer is the next band up; eight or fewer scores full marks. Merge sizes that are a pixel or two apart.' });
    if (r.weights.length > 5) out.push({ title: `Use fewer font weights than ${r.weights.length}`, detail: `In use: ${r.weights.map((w) => w.weight).join(', ')}. Regular, medium and bold cover most pages.` });
    return out;
  },
  colour(site) {
    const r = site.reading;
    const n = r.measured.colourCount;
    const out = [];
    if (n && n > 25) out.push({ title: `Merge near-duplicate colours: ${n} are in use`, detail: `Twenty-five or fewer is the next band up for most sites; twelve or fewer scores full marks. The named palette has ${r.colors.roles.length + r.colors.neutrals.length}.` });
    else if (n && n > 12) out.push({ title: `Trim the palette from ${n} colours towards 12`, detail: 'Twelve or fewer distinct colours scores full marks.' });
    if (!r.colors.primary) out.push({ title: 'Give the page one clear primary colour', detail: 'No single brand colour stood out in the reading, which costs 15 points of colour discipline.' });
    return out;
  },
  system(site) {
    const r = site.reading;
    const out = [];
    const radius = cat(r, 'Border Radius Consistency');
    const shadow = cat(r, 'Shadow Consistency');
    const spacing = cat(r, 'Spacing System');
    const tokens = cat(r, 'CSS Tokenization');
    if (shadow !== null && shadow < 90) out.push({ score: shadow, title: `Settle on three or four shadows instead of ${r.shadowCount}`, detail: 'A small elevation scale (low, medium, high) reads as one system and scores full marks.' });
    if (radius !== null && radius < 90) out.push({ score: radius, title: `Reduce the corner radii from ${r.radii.length} to four or fewer`, detail: `In use: ${list(r.radii.map((x) => `${x.value}px`), 6)}. Four or fewer scores full marks.` });
    if (spacing !== null && spacing < 90) out.push({ score: spacing, title: 'Put spacing on one base unit', detail: `The ${r.spacing.length} spacing values do not share a 4px or 8px base. Moving them onto one grid lifts the spacing score from ${spacing}.` });
    if (tokens !== null && tokens < 100) out.push({ score: tokens, title: 'Move colours and spacing into CSS variables', detail: `CSS tokenization scored ${tokens}. Values repeated by hand drift apart; variables keep them in one place.` });
    return out.sort((a, b) => a.score - b.score).map(({ score, ...fix }) => fix);
  },
  motion(site) {
    const parts = site.result.crafts.motion.parts;
    if (!parts) return [];
    const m = site.reading.motion;
    const durations = m.durations.filter((d) => d.ms > 0 && d.ms <= UI_DURATION_MAX_MS);
    const top = [...m.easings].sort((a, b) => b.uses - a.uses)[0];
    const out = [];
    if (parts.scale < 40) out.push({ title: `Define a duration scale: the page has ${plural(durations.length, 'duration')}`, detail: 'Three or more (for example 100ms, 200ms and 400ms) give small, medium and large movements their own speed.' });
    if (top && parts.choice < 30) out.push({ title: `Use an ease-out curve instead of ${top.family}`, detail: `Most transitions (${top.uses} uses) run on ${top.family}. Ease-out starts fast and settles, which suits interface elements.` });
    if (top && parts.focus < 21) out.push({ title: 'Use one easing family for most motion', detail: `Easing is spread over ${plural(m.easings.length, 'family', 'families')}; the most used, ${top.family}, carries under 70% of uses.` });
    return out;
  },
  originality(site) {
    return site.result.crafts.originality.slop.flags.map((f) => ({
      title: `Look at a possible generic tell: ${f.label.toLowerCase()}`,
      detail: `${f.why} The check is automatic and can misread a deliberate brand choice. Found: ${f.evidence.slice(0, 2).map((e) => `${e.where}, ${e.value}`).join('; ')}.`,
    }));
  },
};

// Three fixes, most valuable first. A fix is worth what its craft still has
// to gain: (100 - craft score) x the craft's share of the overall score. At
// most two fixes come from one craft, so the list is never one topic. When
// the crafts yield fewer than three, the extractor's own CSS notes fill in.
export function fixes(site, n = 3) {
  const pool = [];
  for (const c of CRAFTS) {
    const craft = site.result.crafts[c.id];
    if (craft.score === null || craft.score >= 100) continue;
    const upTo = Math.round(((100 - craft.score) * site.result.weights[c.id]) / 100 * 10) / 10;
    FIXES[c.id](site).slice(0, 2).forEach((fix, i) => pool.push({ craft: c.id, label: c.label, upTo, order: i, ...fix }));
  }
  pool.sort((a, b) => b.upTo - a.upTo || a.order - b.order);
  const out = pool.slice(0, n).map(({ order, ...fix }) => fix);
  for (const issue of site.result.extractor.issues) {
    if (out.length >= n) break;
    if (!/CSS is unused|duplicate CSS|!important/.test(issue)) continue;
    const [title, hint] = issue.split(' — ');
    out.push({ craft: 'css', label: 'CSS health', upTo: null, title: title.replace(/^(\d+)% of CSS is unused$/, 'Remove unused CSS: $1% of it is never used').replace(/^(\d+) duplicate CSS declarations$/, 'Remove $1 duplicate CSS declarations').replace(/^(\d+) !important rules$/, 'Remove $1 !important rules'), detail: `${hint ? `${hint[0].toUpperCase()}${hint.slice(1)}. ` : ''}From the extractor's notes; it is not part of the awards score.`.replace(/consider purging\./, 'Purging it makes the stylesheet smaller and easier to keep consistent.') });
  }
  return out;
}

// One line under the site's name: rank and what it is best at.
export function headline(site, stand) {
  const best = strengths(site, 1)[0];
  const craft = craftById(best.craft);
  return `Ranked ${stand.overall.rank}${stand.overall.tied ? ' (tied)' : ''} of ${stand.overall.of} on measured design. Strongest in ${craft.label.toLowerCase()}, ${best.score} of 100.`;
}
