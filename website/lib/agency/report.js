// The client audit, built from what is already in the Vault: the newest
// snapshot of each page, plus the history of the main page. Pure, so the same
// snapshots always give the same report and a report costs no credits.
//
// Sections: overview (the design system), accessibility, consistency across
// pages, drift history, and a cleanup plan.

import { deltaE, hexToOklab } from '../../../src/snapshot/color.js';
import { diffSnapshots, summarizeDiff } from '../../../src/snapshot/index.js';
import { contrastRatio } from './brand.js';

export const REPORT_VERSION = 1;
const MAX_PAGES = 10;
const MERGE_DE = 5;      // OKLab deltaE under which two colours read as one
const SAME_DE = 4;       // under which a colour "appears" on another page

const HEX = /^#[0-9a-f]{6}$/i;
const isHex = (v) => typeof v === 'string' && HEX.test(v);
const round = (n, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };
const pathOf = (url) => { try { const u = new URL(url); return (u.pathname + u.search) || '/'; } catch { return String(url); } };
const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return String(url); } };

export function letterFor(score) {
  if (score == null) return null;
  return score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
}

// Latest snapshot per page, the main page first. `snapshots` is any order.
export function pickPages(snapshots, rootUrl) {
  const byUrl = new Map();
  for (const s of snapshots) {
    if (!s?.data) continue;
    const list = byUrl.get(s.url) || [];
    list.push(s);
    byUrl.set(s.url, list);
  }
  const root = String(rootUrl || '').replace(/\/$/, '');
  const pages = [...byUrl.entries()].map(([url, list]) => {
    list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return { url, latest: list[0], history: list };
  });
  pages.sort((a, b) => {
    const am = a.url.replace(/\/$/, '') === root ? 0 : 1;
    const bm = b.url.replace(/\/$/, '') === root ? 0 : 1;
    return am - bm || b.history.length - a.history.length || (a.url < b.url ? -1 : 1);
  });
  return pages.slice(0, MAX_PAGES);
}

// Move `fg` toward black or white until it meets `target` against `bg`.
export function fixForContrast(fg, bg, target) {
  if (!isHex(fg) || !isHex(bg)) return null;
  if (contrastRatio(fg, bg) >= target) return fg;
  const toward = contrastRatio('#000000', bg) >= contrastRatio('#ffffff', bg) ? 0 : 255;
  const c = [1, 3, 5].map((i) => parseInt(fg.slice(i, i + 2), 16));
  for (let t = 0.02; t <= 1.0001; t += 0.02) {
    const hex = '#' + c.map((v) => Math.round(v + (toward - v) * t).toString(16).padStart(2, '0')).join('');
    if (contrastRatio(hex, bg) >= target) return hex;
  }
  return toward === 0 ? '#000000' : '#ffffff';
}

function a11yChecks(pages) {
  const checks = [];
  for (const p of pages) {
    const r = p.latest.data.roles || {};
    const bg = isHex(r.background) ? r.background : '#ffffff';
    const want = [
      ['Body text on background', r.text, bg, 4.5],
      ['Primary colour on background', r.primary, bg, 3],
      ['Accent colour on background', r.accent, bg, 3],
      ['White label on primary buttons', '#ffffff', r.primary, 4.5],
    ];
    for (const [name, fg, back, need] of want) {
      if (!isHex(fg) || !isHex(back)) continue;
      const ratio = contrastRatio(fg, back);
      const pass = ratio >= need;
      const fixed = pass ? null : name.startsWith('White label') ? fixForContrast(back, fg, need) : fixForContrast(fg, back, need);
      checks.push({
        page: pathOf(p.url), name, fg, bg: back, ratio: round(ratio, 2), need, pass,
        fix: fixed, fix_ratio: fixed ? round(name.startsWith('White label') ? contrastRatio(fixed, fg) : contrastRatio(fixed, back), 2) : null,
        fix_target: name.startsWith('White label') ? 'background' : 'foreground',
      });
    }
  }
  return checks;
}

function buildA11y(pages) {
  const checks = a11yChecks(pages);
  const scores = pages.map((p) => p.latest.data.scores?.a11y).filter((n) => Number.isFinite(n));
  const score = scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const issues = [];
  const seen = new Map();
  for (const c of checks.filter((x) => !x.pass)) {
    const key = `${c.name}|${c.fg}|${c.bg}`;
    if (seen.has(key)) { seen.get(key).pages.push(c.page); continue; }
    const issue = {
      severity: c.ratio < c.need * 0.67 ? 'high' : 'medium',
      title: `${c.name} fails contrast`,
      detail: `${c.fg} on ${c.bg} is ${c.ratio}:1; ${c.need}:1 is needed.`,
      fix: c.fix ? `Use ${c.fix} (${c.fix_ratio}:1) for the ${c.fix_target}.` : null,
      pages: [c.page],
    };
    seen.set(key, issue);
    issues.push(issue);
  }
  if (score != null && score < 80) {
    issues.push({
      severity: score < 60 ? 'high' : 'medium',
      title: 'Accessibility score is below 80',
      detail: `The pages score ${score}/100 on average in the automated checks.`,
      fix: 'Work through the failing contrast pairs, then re-run the audit.', pages: [],
    });
  }
  issues.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'high' ? -1 : 1));
  return { score, checks, issues, passed: checks.filter((c) => c.pass).length, failed: checks.filter((c) => !c.pass).length };
}

function topColors(data, n = 12) {
  return (data.colors || []).filter((c) => isHex(c.hex)).slice(0, n);
}

const jaccard = (a, b) => {
  const A = new Set(a), B = new Set(b);
  if (!A.size && !B.size) return 1;
  let both = 0;
  for (const x of A) if (B.has(x)) both++;
  return both / (A.size + B.size - both);
};

function pairwise(pages, pick) {
  let sum = 0, n = 0;
  for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) { sum += jaccard(pick(pages[i]), pick(pages[j])); n++; }
  }
  return n ? sum / n : null;
}

function buildConsistency(pages) {
  if (pages.length < 2) return { score: null, pages_compared: pages.length, categories: [], outliers: [] };
  const palettes = pages.map((p) => topColors(p.latest.data));
  // A colour is shared when every other page has one within SAME_DE of it.
  let shared = 0, total = 0;
  const outliers = [];
  palettes.forEach((pal, i) => {
    for (const c of pal) {
      total++;
      const elsewhere = palettes.some((other, j) => j !== i && other.some((o) => deltaE(c.hex, o.hex) < SAME_DE));
      if (elsewhere) shared++;
      else outliers.push({ kind: 'colour', value: c.hex, page: pathOf(pages[i].url) });
    }
  });
  const fonts = pages.map((p) => (p.latest.data.fonts || []).filter((f) => f.share >= 0.05).map((f) => f.family));
  const fontOutliers = [];
  fonts.forEach((fs, i) => fs.forEach((f) => {
    if (!fonts.some((o, j) => j !== i && o.includes(f))) fontOutliers.push({ kind: 'font', value: f, page: pathOf(pages[i].url) });
  }));
  const cats = [
    { id: 'colors', label: 'Colour', score: total ? shared / total : 1 },
    { id: 'type', label: 'Fonts', score: pairwise(pages, (p) => (p.latest.data.fonts || []).filter((f) => f.share >= 0.05).map((f) => f.family)) },
    { id: 'sizes', label: 'Type sizes', score: pairwise(pages, (p) => p.latest.data.sizes || []) },
    { id: 'spacing', label: 'Spacing', score: pairwise(pages, (p) => p.latest.data.spacing?.scale || []) },
    { id: 'radii', label: 'Corner radii', score: pairwise(pages, (p) => p.latest.data.radii || []) },
  ].filter((c) => c.score != null).map((c) => ({ ...c, score: round(c.score * 100) }));
  const score = cats.length ? round(cats.reduce((a, c) => a + c.score, 0) / cats.length) : null;
  return {
    score, pages_compared: pages.length, categories: cats,
    outliers: [...fontOutliers, ...outliers].slice(0, 12),
  };
}

function buildDrift(pages, snapshots) {
  const main = pages[0];
  if (!main) return { series: [], entries: [], snapshots: 0 };
  const asc = [...main.history].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const entries = [];
  for (let i = 1; i < asc.length; i++) {
    try {
      const d = diffSnapshots(asc[i - 1].data, asc[i].data);
      if (!d.changes.length) continue;
      entries.push({ from: asc[i - 1].created_at, to: asc[i].created_at, score: d.score, severity: d.severity, lines: summarizeDiff(d).slice(0, 4), count: d.changes.length });
    } catch { /* an older snapshot the differ cannot read is skipped */ }
  }
  return {
    series: asc.map((s) => ({ at: s.created_at, overall: s.data.scores?.overall ?? null })).slice(-24),
    entries: entries.reverse().slice(0, 8),
    snapshots: snapshots.length,
  };
}

// Greedy clusters in OKLab: the colour with the most area leads, anything within
// `de` of a leader joins it.
export function clusterColors(colors, de = MERGE_DE) {
  const sorted = [...colors].sort((a, b) => (b.share - a.share) || (a.hex < b.hex ? -1 : 1));
  const clusters = [];
  for (const c of sorted) {
    const hit = clusters.find((k) => deltaE(k.head, c.hex) < de);
    if (hit) hit.members.push(c.hex);
    else clusters.push({ head: c.hex, members: [] });
  }
  return clusters;
}

const isGrey = (hex) => { const o = hexToOklab(hex); return !!o && Math.hypot(o.a, o.b) < 0.025; };

function clusterNumbers(list, gap) {
  const sorted = [...new Set(list)].sort((a, b) => a - b);
  const out = [];
  for (const n of sorted) {
    const last = out[out.length - 1];
    if (last && n - last[last.length - 1] <= gap) last.push(n); else out.push([n]);
  }
  return out;
}

export function buildCleanupPlan(pages, a11y) {
  const steps = [];
  const add = (s) => steps.push(s);

  // Colours across every page, keeping the largest area seen for each.
  const merged = new Map();
  for (const p of pages) for (const c of topColors(p.latest.data, 40)) {
    const prev = merged.get(c.hex);
    merged.set(c.hex, { hex: c.hex, share: Math.max(prev?.share || 0, c.share || 0) });
  }
  const colors = [...merged.values()];
  const clusters = clusterColors(colors);
  const removed = colors.length - clusters.length;
  if (removed >= 2) {
    const greys = colors.filter((c) => isGrey(c.hex)).length;
    const greyClusters = clusters.filter((k) => isGrey(k.head)).length;
    add({
      id: 'merge-colors', priority: removed >= 6 ? 'high' : 'medium', effort: 'M',
      title: `Merge ${colors.length} colours into ${clusters.length}`,
      detail: greys > greyClusters
        ? `${greys} of them are greys that can become ${greyClusters}. Near-identical values drift apart as the site grows.`
        : 'Near-identical values read as the same colour and can share one token.',
      before: colors.length, after: clusters.length,
      swatches: clusters.filter((k) => k.members.length).slice(0, 6).map((k) => ({ from: k.members.slice(0, 4), to: k.head })),
    });
  }

  const fails = (a11y.checks || []).filter((c) => !c.pass && c.fix);
  if (fails.length) {
    const uniq = new Map(fails.map((c) => [`${c.fg}|${c.bg}|${c.name}`, c]));
    add({
      id: 'fix-contrast', priority: 'high', effort: 'S',
      title: `Fix ${uniq.size} failing contrast pair${uniq.size === 1 ? '' : 's'}`,
      detail: 'Each has a nearby replacement that passes WCAG AA.',
      before: uniq.size, after: 0,
      swatches: [...uniq.values()].slice(0, 6).map((c) => ({ from: [c.fix_target === 'background' ? c.bg : c.fg], to: c.fix })),
    });
  }

  const fontTotals = new Map();
  for (const p of pages) for (const f of p.latest.data.fonts || []) fontTotals.set(f.family, (fontTotals.get(f.family) || 0) + f.share);
  const families = [...fontTotals.entries()].filter(([, s]) => s >= 0.05).sort((a, b) => b[1] - a[1]);
  if (families.length > 2) {
    add({
      id: 'limit-fonts', priority: families.length > 3 ? 'high' : 'medium', effort: 'M',
      title: `Cut ${families.length} font families to 2`,
      detail: `Keep ${families.slice(0, 2).map(([f]) => f).join(' and ')}; ${families.slice(2).map(([f]) => f).join(', ')} take${families.length === 3 ? 's' : ''} very little of the text.`,
      before: families.length, after: 2,
    });
  }

  const sizes = [...new Set(pages.flatMap((p) => p.latest.data.sizes || []))];
  if (sizes.length > 8) {
    const groups = clusterNumbers(sizes, 1);
    const target = Math.min(8, Math.max(groups.length, 6));
    add({
      id: 'type-scale', priority: sizes.length > 12 ? 'high' : 'medium', effort: 'M',
      title: `Pull ${sizes.length} text sizes onto a scale of ${target}`,
      detail: 'A small modular scale makes headings and body text predictable across pages.',
      before: sizes.length, after: target,
    });
  }

  const radii = [...new Set(pages.flatMap((p) => p.latest.data.radii || []))];
  const radiusGroups = clusterNumbers(radii, 2);
  if (radii.length > 4 && radiusGroups.length < radii.length) {
    add({
      id: 'radii', priority: 'low', effort: 'S',
      title: `Reduce ${radii.length} corner radii to ${Math.max(radiusGroups.length, 3)}`,
      detail: 'Values within 2px of each other look the same and can share a token.',
      before: radii.length, after: Math.max(radiusGroups.length, 3),
    });
  }

  const main = pages[0]?.latest.data;
  const base = main?.spacing?.base;
  if (base > 0) {
    const all = [...new Set(pages.flatMap((p) => p.latest.data.spacing?.scale || []))];
    const off = all.filter((v) => v > 0 && v % base !== 0);
    if (off.length >= 3) {
      add({
        id: 'spacing-grid', priority: 'low', effort: 'M',
        title: `Snap ${off.length} spacing values to the ${base}px grid`,
        detail: `${off.slice(0, 6).join(', ')}px do not sit on the grid the rest of the site uses.`,
        before: all.length, after: all.length - off.length,
      });
    }
  }

  const shadows = Math.max(0, ...pages.map((p) => (p.latest.data.shadows || []).length));
  if (shadows > 4) {
    add({
      id: 'shadows', priority: 'low', effort: 'S',
      title: `Consolidate ${shadows} shadows into 3 elevations`,
      detail: 'Small, medium and large cover almost every card, menu and dialog.',
      before: shadows, after: 3,
    });
  }

  const btnRadii = [...new Set(pages.map((p) => p.latest.data.componentStyles?.buttons?.radius).filter((n) => n != null))];
  if (btnRadii.length > 1) {
    add({
      id: 'button-radius', priority: 'medium', effort: 'S',
      title: 'Make buttons share one corner radius',
      detail: `Buttons use ${btnRadii.join(', ')}px depending on the page.`,
      before: btnRadii.length, after: 1,
    });
  }

  const order = { high: 0, medium: 1, low: 2 };
  steps.sort((a, b) => order[a.priority] - order[b.priority]);
  const tokensSaved = steps.reduce((n, s) => n + Math.max(0, (s.before || 0) - (s.after || 0)), 0);
  return {
    steps, tokens_saved: tokensSaved,
    summary: steps.length
      ? `${steps.length} step${steps.length === 1 ? '' : 's'} that remove about ${tokensSaved} redundant values.`
      : 'Nothing to clean up: the design system is already tight.',
  };
}

function overview(pages) {
  const d = pages[0]?.latest.data;
  if (!d) return null;
  return {
    roles: d.roles || {},
    palette: topColors(d, 12).map((c) => ({ hex: c.hex, share: c.share })),
    fonts: (d.fonts || []).slice(0, 4),
    sizes: (d.sizes || []).slice(0, 12),
    spacing: d.spacing || { base: null, scale: [] },
    radii: (d.radii || []).slice(0, 8),
    shadows: (d.shadows || []).length,
    components: d.components || {},
    motion: d.motion || { durations: [], easings: [] },
    scores: d.scores || {},
  };
}

/**
 * @param {{ project: {name, root_url}, snapshots: Array<{url, created_at, data}>, now?: Date }} input
 */
export function buildAuditReport({ project, snapshots, now = new Date() }) {
  const pages = pickPages(snapshots || [], project.root_url);
  if (!pages.length) throw new Error('This project has no snapshots yet. Read the site first.');
  const a11y = buildA11y(pages);
  const consistency = buildConsistency(pages);
  const overall = pages.map((p) => p.latest.data.scores?.overall).filter(Number.isFinite);
  const base = overall.length ? overall.reduce((a, b) => a + b, 0) / overall.length : null;
  // The grade is the site's own score, pulled down a little by inconsistency.
  const score = base == null ? null : round(consistency.score == null ? base : base * 0.8 + consistency.score * 0.2);
  return {
    v: REPORT_VERSION,
    generated_at: now.toISOString(),
    project: { name: project.name, root_url: project.root_url, host: hostOf(project.root_url) },
    grade: score == null ? null : { score, letter: letterFor(score) },
    pages: pages.map((p) => ({
      url: p.url, path: pathOf(p.url), captured_at: p.latest.created_at,
      overall: p.latest.data.scores?.overall ?? null, a11y: p.latest.data.scores?.a11y ?? null,
    })),
    overview: overview(pages),
    a11y,
    consistency,
    drift: buildDrift(pages, snapshots),
    cleanup: buildCleanupPlan(pages, a11y),
  };
}
