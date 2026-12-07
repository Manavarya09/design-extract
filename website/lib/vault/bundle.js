// The export files stored with a snapshot (plan section 5.4): DTCG tokens,
// CSS variables, Tailwind v4 and DESIGN.md, a few KB gzipped.

import { formatDtcgTokens } from '../../../src/formatters/dtcg-tokens.js';
import { formatCssVars } from '../../../src/formatters/css-vars.js';
import { formatTailwindV4 } from '../../../src/formatters/tailwind-v4.js';
import { formatDesignMd } from '../../../src/formatters/design-md.js';
import { buildExtras, EXTRAS_FILE } from '../../../src/guidelines/extras.js';

export { BUNDLE_FILES } from './bundle-names.js';

export function buildBundle(design) {
  const files = {};
  const add = (name, make) => {
    try {
      const out = make();
      files[name] = typeof out === 'string' ? out : JSON.stringify(out, null, 2);
    } catch (err) {
      console.error('[vault] bundle file failed', name, err?.message);
    }
  };
  add('design-tokens.json', () => formatDtcgTokens(design));
  add('variables.css', () => formatCssVars(design));
  add('tailwind-v4.css', () => formatTailwindV4(design));
  add('DESIGN.md', () => formatDesignMd(design));
  // Validated facts the guidelines writer needs (logo, voice, weights, motion, layout). Not offered as a download.
  add(EXTRAS_FILE, () => buildExtras(design));
  return { files };
}
