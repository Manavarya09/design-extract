// MUI createTheme() rewrites: palette colours, shape.borderRadius and the
// typography font stack. String literals and the one radius number only.

import { literals } from './jsconfig.js';
import { applyEdits } from './css.js';
import { colorFormat, formatLike, sameValue } from './color.js';

const PALETTE = {
  'primary.main': 'primary', 'primary.contrastText': 'primary-foreground', 'primary.dark': 'primary-hover',
  'secondary.main': 'secondary', 'secondary.contrastText': 'secondary-foreground',
  'error.main': 'destructive', 'success.main': 'success', 'warning.main': 'warning',
  'background.default': 'background', 'background.paper': 'card',
  'text.primary': 'foreground', 'text.secondary': 'muted-foreground', divider: 'border',
};

export function rewriteMuiTheme(text, theme) {
  const edits = [];
  const changes = [];
  for (const lit of literals(text)) {
    const i = lit.path.lastIndexOf('palette');
    if (i >= 0) {
      const key = lit.path.slice(i + 1).join('.');
      const role = PALETTE[key];
      if (!role || !colorFormat(lit.value)) continue;
      const scheme = lit.path.slice(0, i).includes('dark') ? theme.dark : theme.root;
      const next = formatLike(scheme[role], lit.value);
      if (!next || sameValue(next, lit.value)) continue;
      edits.push({ start: lit.start, end: lit.end, text: next });
      changes.push({ name: `palette.${key}`, from: lit.value, to: next, via: 'mui' });
      continue;
    }
    if (lit.path[lit.path.length - 1] === 'fontFamily' && lit.path.includes('typography') && theme.fonts?.sans) {
      const first = lit.value.split(',')[0].trim().replace(/^["']|["']$/g, '');
      if (first.toLowerCase() === theme.fonts.sans.toLowerCase()) continue;
      const rest = lit.value.split(',').slice(1).join(',').trim();
      const q = lit.value.trim().startsWith('"') ? '"' : '';
      const next = `${q}${theme.fonts.sans}${q}${rest ? `, ${rest}` : ', sans-serif'}`;
      edits.push({ start: lit.start, end: lit.end, text: next });
      changes.push({ name: 'typography.fontFamily', from: first, to: theme.fonts.sans, via: 'mui' });
    }
  }
  const r = /(shape\s*:\s*\{[^}]*?borderRadius\s*:\s*)(\d+(?:\.\d+)?)/.exec(text);
  if (r && Number(r[2]) !== theme.radius) {
    const start = r.index + r[1].length;
    edits.push({ start, end: start + r[2].length, text: String(theme.radius) });
    changes.push({ name: 'shape.borderRadius', from: r[2], to: String(theme.radius), via: 'radius' });
  }
  return { after: applyEdits(text, edits), changes, kept: [] };
}
