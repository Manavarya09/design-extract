// What an asset pack costs and who may make one. Pure, so the route and the
// project page read the same numbers.

/** Credits for one pack (the read of the site plus the icon match and logo kit). */
export const ASSET_PACK_CREDITS = 2;

/** How long a stored pack is kept on the server disk. */
export const ASSET_TTL_DAYS = 90;

/** Pro (or legacy Pro) plans can build packs. */
export function assetsAllowed(limits) {
  const plan = limits?.plan;
  return !!plan && plan !== 'free';
}

export function packLabel() {
  return `Build asset pack (${ASSET_PACK_CREDITS} credits)`;
}

/** Did the pack find anything worth the credits? Otherwise they are handed back. */
export function packDelivered(manifest) {
  if (!manifest) return false;
  const c = manifest.counts || {};
  return (c.icons || 0) > 0 || (c.logos || 0) > 0 || (c.files || 0) > 0;
}
