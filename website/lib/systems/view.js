// Pure helpers for the token system page: what the controls show, how the
// sample UI is themed, and how the export panel's formats are built.
// No React, no network, so they are unit tested.

import { STEPS } from '../../../src/rebuild/ramp.js';
import {
  toCss, toTailwindV4, toDtcg, toFigmaVariables, toFigmaDto, toExplainer, toContrastMarkdown,
} from '../../../src/rebuild/export.js';

export const RAMP_GROUPS = [
  ['brand', 'Brand'], ['accent', 'Accent'], ['neutral', 'Neutral'],
  ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger'],
];

export const CONTROLS = [
  { key: 'hue', label: 'Brand hue', min: 0, max: 360, step: 1, unit: ' deg', help: 'Rotates the brand ramp and the grey tint. Dark mode follows.' },
  { key: 'curve', label: 'Ramp curve', min: 0.6, max: 1.8, step: 0.05, unit: '', help: 'Above 1 keeps mid steps lighter; below 1 darkens them sooner.' },
  { key: 'chroma', label: 'Colour strength', min: 0.2, max: 1.6, step: 0.05, unit: 'x', help: 'Multiplies chroma on every colour ramp.' },
  { key: 'neutralTint', label: 'Grey tint', min: 0, max: 3, step: 0.1, unit: 'x', help: 'How much brand hue the greys carry. 0 is pure grey.' },
  { key: 'contrast', label: 'Text contrast target', min: 3, max: 7, step: 0.1, unit: ':1', help: '4.5 is WCAG AA for body text; 7 is AAA.' },
];

export const EXPORT_FORMATS = [
  { id: 'css', label: 'CSS variables', ext: 'css', make: (s) => toCss(s) },
  { id: 'tailwind', label: 'Tailwind v4', ext: 'css', make: (s) => toTailwindV4(s) },
  { id: 'dtcg', label: 'DTCG', ext: 'json', make: (s) => `${JSON.stringify(toDtcg(s), null, 2)}\n` },
  { id: 'figma', label: 'Figma variables', ext: 'json', make: (s) => `${JSON.stringify(toFigmaVariables(s), null, 2)}\n` },
  { id: 'plugin', label: 'Figma plugin payload', ext: 'json', make: (s) => `${JSON.stringify(toFigmaDto(s), null, 2)}\n` },
  { id: 'explain', label: 'Explainer', ext: 'md', make: (s) => toExplainer(s) },
  { id: 'contrast', label: 'Contrast report', ext: 'md', make: (s) => toContrastMarkdown(s) },
];

/** The value a slider shows: the saved setting, or what the extraction gave. */
export function controlValue(params, base, key) {
  if (params[key] != null) return params[key];
  if (key === 'hue') return Math.round(base.checks.darkHue[0].rampHue);
  return base.params[key];
}

export function paramsChanged(a, b) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) if ((a?.[k] ?? null) !== (b?.[k] ?? null)) return true;
  return false;
}

/** Custom properties for the sample UI, prefixed so they cannot touch the site's own. */
export function previewVars(system, mode) {
  const r = system.resolved[mode];
  const vars = {};
  for (const [k, v] of Object.entries(r)) vars[`--s-${k}`] = v;
  vars['--s-radius-btn'] = system.primitives.radius[system.components.button.primary.radius.ref.split('.').pop()];
  vars['--s-radius-input'] = system.primitives.radius[system.components.input.radius.ref.split('.').pop()];
  vars['--s-radius-card'] = system.primitives.radius[system.components.card.radius.ref.split('.').pop()];
  vars['--s-pad-x'] = system.primitives.space.lg;
  vars['--s-pad-y'] = system.primitives.space.sm;
  vars['--s-card-pad'] = system.primitives.space.xl;
  vars['--s-gap'] = system.primitives.space.lg;
  vars['--s-font-body'] = `"${system.primitives.fontFamily.body}", system-ui, sans-serif`;
  vars['--s-font-heading'] = `"${system.primitives.fontFamily.heading}", system-ui, sans-serif`;
  vars['--s-fs-base'] = system.primitives.fontSize.base;
  vars['--s-fs-sm'] = system.primitives.fontSize.sm;
  vars['--s-fs-h1'] = system.primitives.fontSize['3xl'];
  vars['--s-fs-h2'] = system.primitives.fontSize.xl;
  return vars;
}

/** Matrix rows with both modes side by side (the two lists are built in the same order). */
export function matrixRows(system) {
  return system.matrix.light.map((l, i) => {
    const d = system.matrix.dark[i];
    return { id: `${l.group}:${l.fg}:${l.bg}:${l.note}`, group: l.group, fg: l.fg, bg: l.bg, note: l.note, required: l.required, light: l, dark: d };
  });
}

export function failingCount(system) {
  return [...system.matrix.light, ...system.matrix.dark].filter((p) => !p.pass).length;
}

export function stepsOf(system, group) {
  return STEPS.map((s) => ({ step: s, hex: system.primitives.color[group][String(s)] }));
}

export function fileName(host, format) {
  const f = EXPORT_FORMATS.find((x) => x.id === format);
  return `${host || 'tokens'}-system-${format}.${f?.ext || 'txt'}`;
}
