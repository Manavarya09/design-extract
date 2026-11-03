import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

export function fixture(name) {
  return JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8'));
}

// A small hand-built snapshot with every section filled in. Tests clone it and
// change one thing, so each assertion points at one rule.
export function base() {
  return {
    v: 1,
    url: 'https://example.test',
    finalUrl: 'https://example.test/',
    capturedAt: '2026-11-03T10:00:00.000Z',
    engine: 'designlang@test',
    viewport: { w: 1440, h: 900 },
    roles: {
      primary: '#533afd', secondary: '#ff6118', accent: null,
      text: '#061b31', background: '#ffffff', surface: '#e5edf5',
      fontHeading: 'sohne', fontBody: 'sohne',
    },
    colors: [
      { hex: '#ffffff', share: 0.7, count: 900 },
      { hex: '#e5edf5', share: 0.12, count: 120 },
      { hex: '#061b31', share: 0.1, count: 700 },
      { hex: '#533afd', share: 0.02, count: 150 },
      { hex: '#ff6118', share: 0.01, count: 30 },
      { hex: '#64748d', share: 0.01, count: 200 },
      { hex: '#808080', share: 0.01, count: 50 },
    ],
    fonts: [{ family: 'sohne', share: 0.9 }, { family: 'berkeley mono', share: 0.1 }],
    sizes: [12, 14, 16, 20, 24, 32, 48],
    spacing: { base: 4, scale: [4, 8, 12, 16, 24, 32, 48, 64] },
    radii: [4, 8, 16],
    shadows: [
      { layers: [{ x: 0, y: 3, blur: 6, spread: 0, color: '#171717', a: 0.06 }] },
      { layers: [{ x: 0, y: 4, blur: 24, spread: 0, color: '#000000', a: 0.06 }, { x: 0, y: 1, blur: 2, spread: 0, color: '#000000', a: 0.03 }] },
    ],
    motion: { durations: [100, 200, 300], easings: ['ease', 'cubic-bezier(0.4, 0, 0.2, 1)'] },
    components: { buttons: 20, cards: 30, inputs: 6, links: 100 },
    componentStyles: { buttons: { radius: 8 }, cards: { radius: 8 }, inputs: { radius: 4 } },
    scores: { overall: 88, a11y: 90 },
    tokens: {
      'primitive.fontSize.h1': { type: 'dimension', value: '48px' },
      'primitive.fontSize.body': { type: 'dimension', value: '16px' },
      'semantic.color.surface.page': { type: 'color', value: '#ffffff' },
      'semantic.color.surface.raised': { type: 'color', value: '#e5edf5' },
      'semantic.color.action.primary': { type: 'color', value: '{primitive.color.brand.primary}' },
    },
  };
}

export function clone(o) { return JSON.parse(JSON.stringify(o)); }

export function with_(mutate) {
  const s = clone(base());
  mutate(s);
  return s;
}

export function keys(diff) { return diff.changes.map(c => c.key); }
export function find(diff, key) { return diff.changes.find(c => c.key === key); }
export function suppressedKeys(diff) { return diff.suppressed.map(s => s.key); }
