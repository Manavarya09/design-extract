// The agency's white-label identity: name, logo, two colours and a footer.
// Everything is validated here, because it ends up inside HTML and a PDF.
// The logo is a small raster image kept as a data URI, so a report never
// fetches anything and a PDF render has no network to reach.

export const DEFAULT_BRAND = {
  name: '',
  logo: null,
  primary_color: '#1b1d3a',
  accent_color: '#8a4fe0',
  footer: '',
  show_credit: false,
};

export const MAX_LOGO_CHARS = 220_000;
const HEX = /^#[0-9a-f]{6}$/i;

// png, jpeg and webp by their first bytes; svg is refused (it can carry script).
export function sniffImage(buf) {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length > 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

export function logoProblem(logo) {
  if (logo == null || logo === '') return null;
  if (typeof logo !== 'string' || logo.length > MAX_LOGO_CHARS) return 'The logo is too large. Use an image under 150 KB.';
  const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(logo);
  if (!m) return 'Use a PNG, JPEG or WebP logo.';
  const kind = sniffImage(Buffer.from(m[2], 'base64'));
  if (kind !== m[1]) return 'That file is not a valid PNG, JPEG or WebP image.';
  return null;
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

// { ok: true, value } | { ok: false, error }
export function normalizeBrand(input) {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Send the brand as JSON.' };
  const name = clean(input.name, 60);
  if (!name) return { ok: false, error: 'Give your agency a name.' };
  const primary = String(input.primary_color || DEFAULT_BRAND.primary_color).toLowerCase();
  const accent = String(input.accent_color || DEFAULT_BRAND.accent_color).toLowerCase();
  if (!HEX.test(primary) || !HEX.test(accent)) return { ok: false, error: 'Colours must look like #1b1d3a.' };
  const footer = clean(input.footer, 200);
  const logo = input.logo || null;
  const lp = logoProblem(logo);
  if (lp) return { ok: false, error: lp };
  return {
    ok: true,
    value: { name, logo, primary_color: primary, accent_color: accent, footer, show_credit: input.show_credit === true },
  };
}

// WCAG relative luminance of a #rrggbb colour.
export function luminance(hex) {
  const v = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

export function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Black or white, whichever reads better on `hex`.
export const inkOn = (hex) => (contrastRatio(hex, '#ffffff') >= contrastRatio(hex, '#111111') ? '#ffffff' : '#111111');
