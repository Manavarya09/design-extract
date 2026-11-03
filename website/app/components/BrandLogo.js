import { BRAND_LOGOS } from './brand-logos';

const LIGHT = '#ffffff';
const DARK = '#0b0c10';

function luminance(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// White or near-black, whichever reads better on the card's brand colour.
export function logoInk(background) {
  try {
    return contrast(background, LIGHT) >= contrast(background, DARK) ? LIGHT : DARK;
  } catch {
    return LIGHT;
  }
}

// Large, centred vector mark for a gallery card. Brands simple-icons does not
// carry get their name set in type instead, so nothing falls back to a raster.
// `className` swaps the card layout for another one, e.g. the brand-book hero.
export default function BrandLogo({ host, background, className = 'gal-logo' }) {
  const logo = BRAND_LOGOS[host];
  const ink = logoInk(background);
  if (!logo) {
    const name = host.replace(/\.[a-z]+$/, '');
    return (
      <div className={`${className} gal-logo-type`} style={{ color: ink }} aria-hidden>
        <span>{name}</span>
      </div>
    );
  }
  return (
    <div className={className} aria-hidden>
      <svg viewBox="0 0 24 24" fill={ink} focusable="false">
        <path d={logo.path} />
      </svg>
    </div>
  );
}
