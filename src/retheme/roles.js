// Which role of the new theme a repo's own token stands for, from its name.
//
//   roleFromName('--color-brand')        -> 'primary'
//   roleFromName('--text-muted')         -> 'muted-foreground'
//   roleFromName('--blue-500')           -> null  (a palette step; see rampFor)
//
// Deterministic. The optional model step (website/lib/retheme/assist.js) may
// fill in names these rules leave null, and its answers are checked against
// ROLES and the names the repo actually has before they are used.

import { ROLES } from './theme.js';

const strip = (name) => String(name).toLowerCase().replace(/^--/, '').replace(/^(color|colour|clr|c|theme|ds|app)-/, '');

const FG = /(^|-)(fg|foreground|text|ink|on|contrast|label|copy)(-|$)/;

export function roleFromName(name) {
  const n = strip(name);
  if (!n || /\d{2,3}$/.test(n) && /-(50|[1-9]00|950)$/.test(n)) return null;  // palette steps
  const fg = FG.test(n);
  const hover = /(hover|active|pressed|dark|strong)$/.test(n);

  if (/(danger|error|destructive|negative|^red$)/.test(n)) return fg && !/^(text|fg)-/.test(n) ? 'destructive-foreground' : 'destructive';
  if (/(success|positive|^green$|^ok$)/.test(n)) return 'success';
  if (/(warning|warn|caution|^amber$|^yellow$)/.test(n)) return 'warning';
  if (/(ring|focus)/.test(n)) return 'ring';
  if (/(border|line|divider|stroke|outline|separator|hairline)/.test(n)) return /strong|control|input/.test(n) ? 'border-strong' : 'border';
  if (/(primary|brand|accent|highlight|key|cta)/.test(n)) {
    if (/^(on|text-on)-|(-fg|-foreground|-contrast|-text-on|-on)$/.test(n)) return 'primary-foreground';
    if (hover) return 'primary-hover';
    if (/(^text-|^link|-text$)/.test(n)) return 'brand-text';
    if (/(subtle|soft|tint|light|weak|bg$)/.test(n)) return 'subtle';
    return 'primary';
  }
  if (/link/.test(n)) return 'brand-text';
  if (/secondary/.test(n)) return fg ? 'secondary-foreground' : 'secondary';
  if (/(muted|subtle|soft|faint|quiet|secondary-text|text-2|text-3|tertiary|placeholder|caption|gray|grey)/.test(n)) return fg || /text|copy|caption|placeholder/.test(n) ? 'muted-foreground' : 'muted';
  if (/(surface|card|panel|elevated|paper|raised|sheet|popover|overlay|well)/.test(n)) return fg ? 'card-foreground' : 'card';
  if (/^(bg|background|page|canvas|body-bg|base|app-bg|backdrop)$|(-bg|-background)$|^bg-/.test(n)) return 'background';
  if (/^(fg|text|foreground|ink|body|body-color|text-color|copy|heading|title|default)$|^text-(primary|default|base|body|main)$/.test(n)) return 'foreground';
  if (/(white|light)$/.test(n)) return null;
  return null;
}

/** For a palette step (--brand-500, colors.gray.200): the rebuild ramp it should come from. */
export function rampFor(name) {
  const n = strip(name);
  if (/(primary|brand|accent-primary|indigo|violet|purple|blue)/.test(n)) return 'brand';
  if (/(accent|secondary|pink|teal|cyan|sky)/.test(n)) return 'accent';
  if (/(gray|grey|neutral|slate|zinc|stone|mono|ink)/.test(n)) return 'neutral';
  if (/(red|danger|error|rose)/.test(n)) return 'danger';
  if (/(green|success|emerald|lime)/.test(n)) return 'success';
  if (/(yellow|amber|warning|orange)/.test(n)) return 'warning';
  return null;
}

export const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

/**
 * Names like "muted" mean a quiet surface in shadcn and quiet text almost
 * everywhere else. The value the repo gave it decides: a mid-tone is text.
 */
export function refineRole(role, oldHex, lum) {
  if (!oldHex || lum == null) return role;
  const L = lum(oldHex);
  if (L == null) return role;
  if (role === 'muted' && L > 0.05 && L < 0.6) return 'muted-foreground';
  if (role === 'muted-foreground' && L >= 0.75) return 'muted';
  return role;
}

export const isRole = (r) => ROLES.includes(r);
