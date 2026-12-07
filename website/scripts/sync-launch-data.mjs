#!/usr/bin/env node
// Copies the measured launch data into the site before a build:
//   bench/results/*.json            -> data/launch/bench.json (+ history)
//   leaderboard/results/*.json      -> data/launch/leaderboard.json
//   bench/results/slop-*.json       -> data/launch/slop-calibration.json
//   index-data/*.json               -> public/index-data/ (fetched by the browser)
// Sources are read from the repo root, or from the paths in LAUNCH_DATA_ROOT.
// Missing sources leave the page's empty state in place; nothing is invented.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const site = resolve(new URL('..', import.meta.url).pathname);
const root = resolve(process.env.LAUNCH_DATA_ROOT || join(site, '..'));
const out = join(site, 'data', 'launch');
mkdirSync(out, { recursive: true });

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const latest = (dir, re) => (existsSync(dir) ? readdirSync(dir).filter((f) => re.test(f)).sort() : []);

// DesignBench: newest public run, newest holdout run, and a summary of every run.
const benchDir = join(root, 'bench', 'results');
const runs = latest(benchDir, /^\d{4}-\d{2}-\d{2}(-after)?\.json$/);
const holdouts = latest(benchDir, /^\d{4}-\d{2}-\d{2}-holdout\.json$/);
const slim = (r) => ({
  date: r.date, tools: r.tools, colorTolerance: r.colorTolerance, summary: r.summary,
  sites: r.sites.map((s) => ({
    site: s.site, primary: s.primary, font: s.font, sources: s.sources, evidence: s.evidence,
    designlang: s.designlang && { ok: s.designlang.ok, seconds: s.designlang.seconds, predicted: s.designlang.predicted, score: s.designlang.score },
    dembrandt: s.dembrandt && { ok: s.dembrandt.ok, seconds: s.dembrandt.seconds, predicted: s.dembrandt.predicted, score: s.dembrandt.score },
  })),
});
if (runs.length) {
  writeFileSync(join(out, 'bench.json'), JSON.stringify(slim(read(join(benchDir, runs.at(-1))))));
  const history = runs.map((f) => { const r = read(join(benchDir, f)); return { file: f, date: r.date, tools: r.tools, summary: r.summary, n: r.sites.length }; });
  writeFileSync(join(out, 'bench-history.json'), JSON.stringify(history));
}
if (holdouts.length) writeFileSync(join(out, 'bench-holdout.json'), JSON.stringify(slim(read(join(benchDir, holdouts.at(-1))))));

const slop = latest(benchDir, /^slop-\d{4}-\d{2}-\d{2}\.json$/);
if (slop.length) {
  const c = read(join(benchDir, slop.at(-1)));
  writeFileSync(join(out, 'slop-calibration.json'), JSON.stringify({ date: c.date, falseAlarmRate: c.falseAlarmRate, catchRate: c.catchRate, flaggedRate: c.flaggedRate, n: c.n }));
}

const lbDir = join(root, 'leaderboard', 'results');
const lb = latest(lbDir, /^\d{4}-\d{2}-\d{2}\.json$/);
if (lb.length) {
  const r = read(join(lbDir, lb.at(-1)));
  writeFileSync(join(out, 'leaderboard.json'), JSON.stringify({ date: r.date, spentUsd: r.spentUsd, models: r.models, briefs: r.briefs, prompts: r.prompts, table: r.table, runs: r.runs.map(({ model, brief, prompt, ok, failure, onBrand, generic }) => ({ model, brief, prompt, ok, failure, onBrand, generic })) }));
}

// The index: one JSON per site for the browser, plus the list for the build.
const indexDir = join(root, 'index-data');
const pubIndex = join(site, 'public', 'index-data');
if (existsSync(join(indexDir, '_list.json'))) {
  rmSync(pubIndex, { recursive: true, force: true });
  mkdirSync(pubIndex, { recursive: true });
  const list = read(join(indexDir, '_list.json'));
  for (const { domain } of list) {
    if (/^[a-z0-9.-]+$/.test(domain) && existsSync(join(indexDir, `${domain}.json`))) copyFileSync(join(indexDir, `${domain}.json`), join(pubIndex, `${domain}.json`));
  }
  writeFileSync(join(pubIndex, '_list.json'), JSON.stringify(list));
  writeFileSync(join(out, 'index-list.json'), JSON.stringify(list));
}

console.log(`launch data: bench ${runs.length ? runs.at(-1) : 'none'}, holdout ${holdouts.at(-1) || 'none'}, leaderboard ${lb.at(-1) || 'none'}, slop ${slop.at(-1) || 'none'}, index ${existsSync(join(out, 'index-list.json')) ? read(join(out, 'index-list.json')).length : 0} sites`);
