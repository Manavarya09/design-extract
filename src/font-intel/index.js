// Font intelligence, the part that ships in the free CLI: read what fonts a page
// loads and what each font file says about itself. Licence checks, free
// alternatives, specimens and saved reports are the Pro tier in website/lib/fonts.

export { parseFont, FontParseError } from './sfnt.js';
export { parseSrc, describeFontUrl, providerFor } from './source.js';
export { fetchFontBytes, defaultHostChecker, basicHostChecker, DEFAULT_MAX_BYTES } from './fetch.js';
export { identifyFonts, LIMITS } from './identify.js';
