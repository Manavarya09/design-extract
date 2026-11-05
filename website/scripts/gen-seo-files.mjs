// Writes the generated SEO files from the site's own data:
//   public/llms.txt                      (committed; served by both builds)
//   <outDir>/guides/<slug>.md            markdown alternates of the guides
//   <outDir>/docs/<slug>.md              ... of the docs
//   <outDir>/design-system/<brand>.md    ... of the design-system pages
// Usage: node scripts/gen-seo-files.mjs [outDir]
// Without outDir only llms.txt is written. build-static.mjs runs it with out/.

import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(WEB);

const imp = (p) => import(pathToFileURL(join(WEB, p)).href);
const { buildLlms, FALLBACK_JOBS } = await imp('lib/seo/llms.js');
const { guideMarkdown, docMarkdown } = await imp('lib/seo/markdown.js');
const { brandMarkdown } = await imp('lib/brands/copy.js');
const { publishedBrands } = await imp('lib/brands/brands.js');
const { GUIDES } = await imp('lib/marketing/guides.js');
const { DOCS } = await imp('lib/marketing/docs.js');
const { featureList } = await imp('lib/marketing/features.js');
const { compareList, BENCH } = await imp('lib/marketing/compare.js');
const plan = await imp('lib/plan.js');
const { DEFINITION } = await imp('app/seo-config.js');

// The paid jobs copy lives in lib/marketing/jobs.js once that work lands.
let jobs = FALLBACK_JOBS;
if (existsSync(join(WEB, 'lib/marketing/jobs.js'))) {
  const j = await imp('lib/marketing/jobs.js');
  if (typeof j.jobList === 'function') jobs = j.jobList();
}

let version;
try { version = JSON.parse(readFileSync(join(WEB, '..', 'package.json'), 'utf8')).version; } catch { version = undefined; }

const brands = publishedBrands(join(WEB, 'public', 'gallery'));
const llms = buildLlms({
  version,
  definition: DEFINITION,
  plans: plan.PLANS,
  freeRuns: plan.FREE_RUNS,
  jobs: [],
  jobLimits: plan.JOB_LIMITS,
  guides: GUIDES,
  docs: DOCS.filter((d) => d.blocks.length || d.special),
  features: [],
  brands,
  comparisons: compareList(),
  bench: BENCH,
  indexCount: (() => { try { return JSON.parse(readFileSync(join(WEB, 'data', 'launch', 'index-list.json'), 'utf8')).length; } catch { return 0; } })(),
});
writeFileSync(join(WEB, 'public', 'llms.txt'), llms);
console.log(`llms.txt: ${llms.length} bytes`);

const outDir = process.argv[2];
if (outDir) {
  const write = (rel, body) => {
    const p = join(outDir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, body);
  };
  for (const g of GUIDES) write(`guides/${g.slug}.md`, guideMarkdown(g));
  for (const d of DOCS) if (d.blocks.length) write(`docs/${d.slug}.md`, docMarkdown(d));
  for (const b of brands) write(`design-system/${b.page}.md`, brandMarkdown(b));
  if (existsSync(join(outDir, 'llms.txt'))) write('llms.txt', llms);
  console.log(`markdown alternates: ${GUIDES.length} guides, ${DOCS.filter((d) => d.blocks.length).length} docs, ${brands.length} design systems`);
}
