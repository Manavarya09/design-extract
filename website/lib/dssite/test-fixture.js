// A small but complete extraction, shared by the docs site tests.

import { toSnapshot } from '../../../src/snapshot/index.js';
import { buildDoc } from './doc.js';

export const design = (primary = '#8a4fe0', extra = {}) => ({
  colors: {
    primary: { hex: primary },
    secondary: { hex: '#d4f56b' },
    all: [
      { hex: primary, areaShare: 0.2, count: 40 },
      { hex: '#ffffff', areaShare: 0.6, count: 90 },
      { hex: '#1c1f3b', areaShare: 0.1, count: 70 },
      { hex: '#d4f56b', areaShare: 0.05, count: 12 },
    ],
    backgrounds: ['#ffffff'],
    text: ['#1c1f3b'],
  },
  typography: {
    families: [{ name: 'Inter', usage: 'all', count: 50 }, { name: 'Fraunces', usage: 'heading', count: 10 }],
    scale: [{ size: '14px' }, { size: '16px' }, { size: '20px' }, { size: '32px' }, { size: '56px' }],
  },
  spacing: { base: 4, scale: [4, 8, 12, 16, 24, 32, 48] },
  borders: { radii: [{ value: '6px' }, { value: '12px' }, { value: '9999px' }] },
  shadows: { values: [{ raw: '0 4px 12px rgba(0,0,0,0.12)', offsetX: '0px', offsetY: '4px', blur: '12px', spread: '0px', color: 'rgba(0,0,0,0.12)' }] },
  motion: { durations: ['150ms', '300ms'], easings: ['cubic-bezier(0.4, 0, 0.2, 1)', 'ease-in-out'] },
  components: { buttons: { count: 6, baseStyle: { borderRadius: '8px' } }, cards: { count: 3, baseStyle: { borderRadius: '16px' } } },
  ...extra,
});

export const snapshotOf = (primary, extra) => toSnapshot(design(primary, extra), { url: 'https://example.com/' });

export const EXTRAS = {
  voice: { tone: 'friendly', ctaVerbs: ['get', 'start'], buttonPatterns: ['Get started'], sampleHeadings: ['Build faster'] },
  icons: [{ svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14"/></svg>', style: 'outlined', size: 'md' }],
  iconLibrary: 'lucide',
};

export const docOf = (primary, { extras = EXTRAS, title = 'Example' } = {}) => buildDoc(snapshotOf(primary), { title, extras });
