// The search index for the whole marketing and docs surface, built once.
import cli from '../docs/cli-reference.json';
import { DOCS, EXTERNAL_DOCS } from './docs.js';
import { featureList } from './features.js';
import { compareList } from './compare.js';
import { buildIndex } from './search.js';

export const SITE_INDEX = buildIndex({
  docs: DOCS,
  features: featureList(),
  comparisons: compareList(),
  cli,
  external: EXTERNAL_DOCS,
});
