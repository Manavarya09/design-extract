// The Design Debt score. A pure function of a small `stats` object so the same
// maths scores the current state and a projected state after the plan.
//
//   coverage    45%  share of declared colour, spacing, radius and type values
//                    that are tokens (var(), $sass, @less) instead of literals
//   duplication 25%  hardcoded values that a cleaner scale would merge away
//   specificity 20%  !important and heavy selectors
//   variables   10%  custom properties that nothing reads

export const WEIGHTS = { coverage: 0.45, duplication: 0.25, specificity: 0.2, variables: 0.1 };

export function gradeFor(score) {
  if (score == null) return '–';
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 55) return 'D';
  return 'F';
}

export function emptyStats() {
  const cat = () => ({ tokenised: 0, hardcoded: 0, distinct: 0, ideal: 0 });
  return {
    cats: { color: cat(), spacing: cat(), radius: cat(), type: cat() },
    spec: { decls: 0, important: 0, utilityImportant: 0, selectors: 0, high: 0, ids: 0 },
    vars: { defined: 0, unused: 0, pageOnly: false },
  };
}

export function cloneStats(s) {
  return JSON.parse(JSON.stringify(s));
}

const clamp = (n, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const pct = (n) => Math.round(n * 10) / 10;

export function categoryCoverage(c) {
  const total = c.tokenised + c.hardcoded;
  return total ? pct((100 * c.tokenised) / total) : null;
}

export function scoreStats(stats) {
  const cats = Object.values(stats.cats);
  const tokenised = cats.reduce((n, c) => n + c.tokenised, 0);
  const total = cats.reduce((n, c) => n + c.tokenised + c.hardcoded, 0);
  const distinct = cats.reduce((n, c) => n + c.distinct, 0);
  const redundant = cats.reduce((n, c) => n + Math.max(0, c.distinct - c.ideal), 0);

  const coverage = total ? (100 * tokenised) / total : null;
  const duplication = distinct ? 100 * (1 - redundant / distinct) : 100;

  const sp = stats.spec;
  let specificity = 100;
  if (sp.decls) {
    const importantPenalty = Math.min(50, (sp.important / sp.decls) * 1000);
    const heavyPenalty = sp.selectors ? Math.min(30, (sp.high / sp.selectors) * 150) : 0;
    const idPenalty = sp.selectors ? Math.min(20, (sp.ids / sp.selectors) * 200) : 0;
    specificity = clamp(100 - importantPenalty - heavyPenalty - idPenalty);
  }
  const variables = stats.vars.defined && !stats.vars.pageOnly ? clamp(100 * (1 - stats.vars.unused / stats.vars.defined)) : null;

  const parts = { coverage, duplication, specificity, variables };
  if (coverage == null) return { score: null, grade: '–', parts: roundParts(parts) };

  let sum = 0;
  let weight = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) {
    if (parts[k] == null) continue;
    sum += parts[k] * w;
    weight += w;
  }
  const score = Math.round(sum / weight);
  return { score, grade: gradeFor(score), parts: roundParts(parts) };
}

function roundParts(p) {
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v == null ? null : Math.round(v)]));
}

/** Apply one plan effect to a copy of the stats. */
export function applyEffect(stats, effect) {
  const s = cloneStats(stats);
  if (effect.type === 'tokenise') {
    const c = s.cats[effect.category];
    c.hardcoded = Math.max(0, c.hardcoded - effect.uses);
    c.tokenised += effect.uses;
    c.distinct = Math.max(0, c.distinct - effect.values);
    c.ideal = Math.max(0, c.ideal - effect.groups);
  } else if (effect.type === 'unused-vars') {
    s.vars.unused = Math.max(0, s.vars.unused - effect.count);
  } else if (effect.type === 'important') {
    s.spec.important = Math.max(0, s.spec.important - effect.count);
  } else if (effect.type === 'flatten') {
    s.spec.high = Math.max(0, s.spec.high - effect.count);
    s.spec.ids = Math.max(0, s.spec.ids - (effect.ids || 0));
  }
  return s;
}

export function applyEffects(stats, effects) {
  return effects.reduce((s, e) => applyEffect(s, e), stats);
}
