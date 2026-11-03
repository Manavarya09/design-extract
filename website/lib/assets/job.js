// One asset pack run: collect through the guarded browser, build, store.
// The collector, builder and store are injected so the flow (and in particular
// when credits must be handed back) is tested without a browser or a disk.

import { collectAssets } from '../../../src/assets/collect.js';
import { buildPack } from './pack.js';
import { writePack } from './store.js';
import { packDelivered } from './cost.js';

/**
 * Returns { delivered, stored, manifest }. `delivered: false` means nothing was
 * found worth the credits (the caller hands them back). Throws when the site
 * could not be read at all, or when a pack was built but could not be kept
 * (an error with `.code === 'store_failed'`), both of which also refund.
 */
export async function runPackJob({
  url, projectId, host, projectPrimary = null, browserOpts = {}, guard = {},
  collect = collectAssets, build = buildPack, store = writePack, now = Date.now(),
}) {
  const collection = await collect(url, { ...browserOpts, ...guard });
  const { manifest, zip } = await build(collection, { host, projectPrimary, now });
  if (!packDelivered(manifest)) return { delivered: false, stored: false, manifest };
  let stored;
  try {
    stored = await store(projectId, { manifest, zip });
  } catch (err) {
    const e = new Error(`Could not keep the pack: ${err?.message}`);
    e.code = 'store_failed';
    throw e;
  }
  return { delivered: true, stored: !!stored?.stored, manifest };
}

/** The manifest without the heavy bits, for the POST response. */
export function summaryOf(manifest) {
  return {
    generatedAt: manifest.generatedAt, host: manifest.host, counts: manifest.counts,
    library: manifest.library?.verdict || null, zip: manifest.zip,
  };
}
