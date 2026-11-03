// Wait for web fonts, but not forever.
//
// `document.fonts.ready` resolves only when every pending font load settles.
// A font request that hangs (a slow CDN, a request the guard dropped, a font
// the page keeps re-requesting) held github.com's extraction for 29.6 s of a
// 57 s run. Fonts that have not arrived after a few seconds will not change
// what we read: the computed font-family is the same either way.

export const FONTS_READY_MS = 3000;

// The limit is kept on our side, not inside the page: a page whose main
// thread is busy runs an in-page timer late (github.com: a 3 s in-page race
// still took 16.5 s).
export async function waitForFonts(page, ms = FONTS_READY_MS) {
  let timer;
  const ready = page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => false);
  const out = await Promise.race([ready, new Promise((resolve) => { timer = setTimeout(() => resolve(false), ms); })]);
  clearTimeout(timer);
  return out;
}
