// Cross-page component consistency.
//
// For each component family (buttons, inputs, cards, links, navigation, ...),
// compare the base style each crawled page reports and measure, per property,
// how many pages agree on the most common value. A button radius that is 8px
// on four pages and 999px on one is a finding; so is a site where every page
// styles its primary button differently.
//
// Idea: Dembrandt tags merged values with how many pages carry them
// (pageCount / scope). This goes one step further and scores agreement per
// component property and lists the outlier pages. Pure.

const FAMILIES = ['buttons', 'inputs', 'cards', 'links', 'navigation', 'footer', 'modals', 'dropdowns'];

export function computeComponentConsistency(pages = []) {
  const valid = pages.filter((p) => p?.design?.components);
  const families = {};
  if (valid.length < 2) return { pages: valid.length, families, score: null, outliers: [] };

  const outlierCount = new Map();
  let agreeSum = 0;
  let agreeN = 0;

  for (const fam of FAMILIES) {
    const withFam = valid.filter((p) => p.design.components[fam]?.baseStyle);
    if (withFam.length < 2) continue;
    const props = {};
    const keys = new Set(withFam.flatMap((p) => Object.keys(p.design.components[fam].baseStyle)));
    for (const key of keys) {
      const tally = new Map();
      for (const p of withFam) {
        const v = p.design.components[fam].baseStyle[key];
        if (v === undefined || v === null || v === '') continue;
        const k = String(v);
        const cur = tally.get(k) || { value: k, pages: [] };
        cur.pages.push(p.url);
        tally.set(k, cur);
      }
      const total = [...tally.values()].reduce((s, t) => s + t.pages.length, 0);
      if (total < 2) continue;
      const ranked = [...tally.values()].sort((a, b) => b.pages.length - a.pages.length);
      const agreement = ranked[0].pages.length / total;
      const outliers = ranked.slice(1).flatMap((t) => t.pages);
      for (const url of outliers) outlierCount.set(url, (outlierCount.get(url) || 0) + 1);
      props[key] = {
        consensus: ranked[0].value,
        agreement: Math.round(agreement * 100) / 100,
        ...(ranked.length > 1 ? { variants: ranked.slice(1, 4).map((t) => ({ value: t.value, pages: t.pages.length })) } : {}),
      };
      agreeSum += agreement;
      agreeN++;
    }
    if (Object.keys(props).length) {
      const vals = Object.values(props);
      families[fam] = {
        pages: withFam.length,
        agreement: Math.round((vals.reduce((s, v) => s + v.agreement, 0) / vals.length) * 100) / 100,
        properties: props,
      };
    }
  }

  const outliers = [...outlierCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([url, properties]) => ({ url, properties }));
  return { pages: valid.length, families, score: agreeN ? Math.round((agreeSum / agreeN) * 100) : null, outliers };
}
