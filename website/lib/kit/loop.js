// The fidelity loop.
//
//   1. baseline   definitions straight from the measurements (no model)
//   2. generate   the model's version of all components
//   3. pick       render both, keep whichever scores higher, per component
//   4. repair     up to MAX_ROUNDS times: the components under TARGET_SCORE go
//                 back to the model with a numeric report of where the render
//                 missed; a repair is kept only if it scores higher
//   5. report     one last render of the winners, with the measured scores
//
// A component's definition only ever gets replaced by a better-scoring one, so
// the final score of a component is never below its baseline. Everything that
// touches a browser or the model is injected, so this is tested without either.

import { KIND_ORDER } from './defs.js';
import { scorePair, repairReport, thumb } from './fidelity.js';
import { MAX_ROUNDS, TARGET_SCORE, MIN_GAIN } from './config.js';

const mean = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const FAILED = { score: 0, pixel: 0, perceptual: 0, geometry: 0, changedPct: 100, meanDeltaE: 99, size: { source: { w: 0, h: 0 }, rendered: { w: 0, h: 0 } }, regions: [] };

/**
 * @param spec      buildSpec() output (crops + texts)
 * @param pngs      { [cropId]: Buffer } the source crops
 * @param baseline  { [kind]: def }
 * @param renderer  { render(job) -> PNG Buffer }
 * @param ai        { generate({ spec, baseline }), repair({ spec, items, round }) } or null
 */
export async function runLoop({ spec, pngs, baseline, renderer, ai, onProgress = () => {}, signal = null, maxRounds = MAX_ROUNDS }) {
  const check = () => { if (signal?.aborted) throw Object.assign(new Error('aborted'), { aborted: true }); };
  const aiTotals = { calls: 0, input_tokens: 0, output_tokens: 0, costUsd: 0 };
  const addAi = (r) => { aiTotals.calls++; aiTotals.input_tokens += r.usage?.input_tokens || 0; aiTotals.output_tokens += r.usage?.output_tokens || 0; aiTotals.costUsd = Math.round((aiTotals.costUsd + (r.costUsd || 0)) * 1e6) / 1e6; };

  const kindsWithCrops = (kind) => spec.crops.filter((c) => c.kind === kind && pngs[c.id]);

  // Render and score every crop of one kind against `defs`.
  async function evaluate(kind, defs) {
    const samples = [];
    for (const c of kindsWithCrops(kind)) {
      check();
      let result;
      let rendered = null;
      try {
        rendered = await renderer.render({ defs, vars: spec.vars, kind, variant: c.variant, texts: spec.texts[c.id], box: c.box, backdrop: c.backdrop });
        result = await scorePair(pngs[c.id], rendered);
      } catch (err) {
        if (err?.aborted) throw err;
        result = { ...FAILED, error: String(err?.message || err).slice(0, 120) };
      }
      samples.push({ id: c.id, variant: c.variant ?? null, result, rendered });
    }
    return { score: samples.length ? mean(samples.map((s) => s.result.score)) : null, samples };
  }

  // 1 + 2
  onProgress({ stage: 'baseline' });
  let generated = null;
  const dropped = {};
  if (ai) {
    onProgress({ stage: 'generate' });
    generated = await ai.generate({ spec, baseline });
    addAi(generated);
    Object.assign(dropped, generated.dropped || {});
  }

  // 3: per component, baseline against the model's version
  const best = {};
  const order = [...KIND_ORDER].sort((a, b) => (a === 'button' ? -1 : b === 'button' ? 1 : 0));
  const withKind = (defs, kind, def) => ({ ...defs, [kind]: def });
  let working = { ...baseline };
  onProgress({ stage: 'compare', kinds: order });
  for (const kind of order) {
    const base = await evaluate(kind, working);
    let pick = { def: baseline[kind], score: base.score, winner: 'baseline', history: [{ stage: 'baseline', score: base.score }] };
    const alt = generated?.defs?.[kind];
    if (alt) {
      const cand = await evaluate(kind, withKind(working, kind, alt));
      pick.history.push({ stage: 'model', score: cand.score });
      if (base.score == null || (cand.score != null && cand.score > base.score)) pick = { ...pick, def: alt, score: cand.score, winner: 'model' };
    }
    best[kind] = pick;
    working = withKind(working, kind, pick.def);
    onProgress({ stage: 'compared', kind, score: pick.score, winner: pick.winner });
  }

  // 4: repair rounds
  const rounds = [];
  for (let round = 1; round <= maxRounds && ai; round++) {
    check();
    const failing = order.filter((k) => best[k].score != null && best[k].score < TARGET_SCORE);
    if (!failing.length) break;
    onProgress({ stage: 'repair', round, kinds: failing });
    const items = {};
    for (const kind of failing) {
      const ev = await evaluate(kind, working);
      items[kind] = { current: best[kind].def, reports: ev.samples.filter((s) => s.result.score < TARGET_SCORE).map((s) => repairReport(s)) };
    }
    let fixed;
    try {
      fixed = await ai.repair({ spec, items, round });
    } catch (err) {
      if (err?.aborted || signal?.aborted) throw err;
      rounds.push({ round, kinds: failing, error: String(err?.kind || err?.message || 'repair failed').slice(0, 60) });
      break;
    }
    addAi(fixed);
    Object.assign(dropped, fixed.dropped || {});
    const entry = { round, kinds: failing, results: {}, costUsd: fixed.costUsd };
    let improved = false;
    for (const kind of failing) {
      const def = fixed.defs?.[kind];
      if (!def) continue;
      const cand = await evaluate(kind, withKind(working, kind, def));
      const before = best[kind].score;
      entry.results[kind] = { before, after: cand.score };
      best[kind].history.push({ stage: `repair-${round}`, score: cand.score });
      if (cand.score != null && cand.score >= before + MIN_GAIN) {
        best[kind] = { ...best[kind], def, score: cand.score, winner: `repair-${round}` };
        working = withKind(working, kind, def);
        improved = true;
      }
    }
    rounds.push(entry);
    onProgress({ stage: 'repaired', round, improved });
    if (!improved) break;
  }

  // 5: the report, from one last render of the winners
  onProgress({ stage: 'report' });
  const components = {};
  const media = {};
  const finals = [];
  for (const kind of order) {
    const ev = await evaluate(kind, working);
    const samples = [];
    for (const s of ev.samples) {
      const { diffPng, ...r } = s.result;
      samples.push({ id: s.id, variant: s.variant, ...r });
      if (s.rendered && pngs[s.id]) {
        media[s.id] = { source: await thumb(pngs[s.id]), rendered: await thumb(s.rendered), ...(diffPng && { diff: await thumb(diffPng) }) };
      }
    }
    const verified = ev.score != null;
    const sub = (key) => mean(samples.map((s) => s[key]));
    components[kind] = {
      def: working[kind],
      verified,
      score: ev.score,
      winner: best[kind].winner,
      history: best[kind].history,
      subscores: verified ? { pixel: sub('pixel'), perceptual: sub('perceptual'), geometry: sub('geometry') } : null,
      samples,
      note: verified ? null : 'Not found on the source page, so there was nothing to compare against. Built from the tokens.',
    };
    if (verified) finals.push(ev.score);
  }

  return {
    components,
    media,
    overall: mean(finals),
    rounds,
    ai: ai ? aiTotals : null,
    dropped,
  };
}
