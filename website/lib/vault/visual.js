// STUB: replaced by stream B. The real file decodes with sharp and compares
// with pixelmatch. This stand-in only says whether the two images are
// byte-identical, so the compare route and page can be built and run. Delete
// this file at merge.

export async function diffScreenshots(bufA, bufB) {
  const same = Buffer.compare(Buffer.from(bufA), Buffer.from(bufB)) === 0;
  return { changedPct: same ? 0 : null, cells: [], diffPng: null };
}
