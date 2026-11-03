import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAuditReport, fixForContrast, clusterColors, letterFor } from './agency/report.js';
import { renderReportHtml, pdfFooterHtml, renderGateHtml, esc } from './agency/render.js';
import { contrastRatio } from './agency/brand.js';

function snap(over = {}) {
  return {
    v: 1,
    roles: { primary: '#7b3fe3', secondary: null, accent: '#d4f56b', text: '#1c1f3b', background: '#ffffff' },
    colors: [
      { hex: '#ffffff', share: 0.5, count: 100 }, { hex: '#f5f5f5', share: 0.1, count: 20 }, { hex: '#f6f6f6', share: 0.05, count: 12 },
      { hex: '#f4f4f4', share: 0.04, count: 10 }, { hex: '#1c1f3b', share: 0.1, count: 40 }, { hex: '#7b3fe3', share: 0.05, count: 9 },
      { hex: '#d4f56b', share: 0.02, count: 5 },
    ],
    fonts: [{ family: 'Inter', share: 0.8 }, { family: 'Georgia', share: 0.15 }, { family: 'Menlo', share: 0.05 }],
    sizes: [11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 56],
    spacing: { base: 8, scale: [4, 8, 12, 16, 20, 24, 32] },
    radii: [2, 4, 6, 8, 12, 999],
    shadows: [1, 2, 3, 4, 5].map((n) => ({ layers: [{ x: 0, y: n, blur: n * 2, spread: 0, color: '#000000' }] })),
    motion: { durations: [150], easings: [] },
    components: { buttons: 4 },
    componentStyles: { buttons: { radius: 8 } },
    scores: { overall: 82, a11y: 74 },
    ...over,
  };
}

const project = { id: 'p1', name: 'Acme', root_url: 'https://acme.com' };
const row = (url, at, data) => ({ url, created_at: at, data });

function sample() {
  return buildAuditReport({
    project,
    now: new Date('2026-11-03T10:00:00Z'),
    snapshots: [
      row('https://acme.com', '2026-10-01T00:00:00Z', snap({ scores: { overall: 78, a11y: 70 } })),
      row('https://acme.com', '2026-11-01T00:00:00Z', snap({ colors: [...snap().colors, { hex: '#ff0000', share: 0.01, count: 4 }] })),
      row('https://acme.com/pricing', '2026-11-01T00:00:00Z', snap({ fonts: [{ family: 'Inter', share: 0.7 }, { family: 'Comic Sans MS', share: 0.3 }], componentStyles: { buttons: { radius: 20 } } })),
    ],
  });
}

test('the report has all five sections', () => {
  const r = sample();
  assert.equal(r.project.host, 'acme.com');
  assert.ok(r.grade && /^[A-F]$/.test(r.grade.letter));
  assert.ok(r.overview.palette.length > 3);
  assert.ok(r.a11y.checks.length > 0);
  assert.equal(r.consistency.pages_compared, 2);
  assert.ok(r.consistency.score >= 0 && r.consistency.score <= 100);
  assert.ok(r.drift.entries.length >= 1, 'two versions of the home page differ');
  assert.ok(r.cleanup.steps.length >= 3);
  assert.deepEqual(r.pages.map((p) => p.path), ['/', '/pricing']);
});

test('the cleanup plan merges near-duplicate greys and orders by priority', () => {
  const r = sample();
  const merge = r.cleanup.steps.find((s) => s.id === 'merge-colors');
  assert.ok(merge, 'merge step');
  assert.ok(merge.after < merge.before);
  assert.ok(merge.swatches.some((w) => w.from.length >= 1));
  const order = { high: 0, medium: 1, low: 2 };
  const ranks = r.cleanup.steps.map((s) => order[s.priority]);
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
  assert.ok(r.cleanup.steps.find((s) => s.id === 'limit-fonts'), 'three families trimmed to two');
  assert.ok(r.cleanup.steps.find((s) => s.id === 'button-radius'), 'buttons differ between pages');
});

test('failing contrast comes with a passing replacement', () => {
  const r = sample();
  const fail = r.a11y.checks.find((c) => !c.pass);
  assert.ok(fail, 'accent lime on white fails');
  assert.ok(fail.fix_ratio >= fail.need);
  assert.ok(r.a11y.issues.length >= 1);
  const fixed = fixForContrast('#aaaaaa', '#ffffff', 4.5);
  assert.ok(contrastRatio(fixed, '#ffffff') >= 4.5);
  assert.equal(fixForContrast('#000000', '#ffffff', 4.5), '#000000');
  assert.equal(fixForContrast('nope', '#fff', 4.5), null);
});

test('one page cannot be compared with itself', () => {
  const r = buildAuditReport({ project, snapshots: [row('https://acme.com', '2026-11-01T00:00:00Z', snap())] });
  assert.equal(r.consistency.score, null);
  assert.equal(r.drift.entries.length, 0);
});

test('a project with no snapshots has no report', () => {
  assert.throws(() => buildAuditReport({ project, snapshots: [] }), /no snapshots/);
});

test('clustering groups close colours under the one with most area', () => {
  const k = clusterColors([{ hex: '#f5f5f5', share: 0.1 }, { hex: '#f6f6f6', share: 0.05 }, { hex: '#000000', share: 0.2 }]);
  assert.equal(k.length, 2);
  assert.deepEqual(k.find((c) => c.head === '#f5f5f5').members, ['#f6f6f6']);
  assert.equal(letterFor(91), 'A');
  assert.equal(letterFor(59), 'F');
});

const brand = { name: 'Pixel & Co', logo: null, primary_color: '#112233', accent_color: '#ffcc00', footer: 'Confidential, for Acme only', show_credit: false };

test('the page carries the agency brand and no designlang branding', () => {
  const html = renderReportHtml(sample(), brand, { title: 'Acme design audit', clientName: 'Acme Inc.', expiresAt: '2026-12-01T00:00:00Z' });
  assert.match(html, /Pixel &amp; Co/);
  assert.match(html, /Confidential, for Acme only/);
  assert.match(html, /--primary:#112233/);
  assert.match(html, /--accent:#ffcc00/);
  assert.match(html, /Prepared for Acme Inc\./);
  assert.match(html, /Link valid until 2026-12-01/);
  assert.doesNotMatch(html, /designlang/i);
  for (const section of ['Design system overview', 'Accessibility', 'Consistency across pages', 'Drift history', 'Recommended cleanup plan']) {
    assert.ok(html.includes(section), section);
  }
});

test('the credit line appears only when the agency asks for it', () => {
  assert.match(renderReportHtml(sample(), { ...brand, show_credit: true }), /Made with designlang/);
  assert.match(pdfFooterHtml({ ...brand, show_credit: true }), /Made with designlang/);
  assert.doesNotMatch(pdfFooterHtml(brand), /designlang/i);
  assert.match(pdfFooterHtml(brand), /Pixel &amp; Co/);
});

test('nothing from the brand or the site can inject markup', () => {
  const evil = { name: '<script>alert(1)</script>', footer: '"><img src=x onerror=alert(1)>', primary_color: 'red;}</style><script>x</script>', accent_color: 'javascript:1', logo: 'https://evil.test/x.png', show_credit: false };
  const report = sample();
  report.project.root_url = 'https://acme.com/<script>';
  report.pages[0].path = '/"><svg onload=alert(1)>';
  report.cleanup.steps[0].title = '<b onmouseover=x>hi</b>';
  const html = renderReportHtml(report, evil, { title: '</title><script>1</script>', clientName: '<i>c</i>' });
  assert.doesNotMatch(html, /<script>/i);
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<[^>]*onerror=/);
  assert.doesNotMatch(html, /<svg onload/);
  assert.doesNotMatch(html, /<b onmouseover/);
  assert.doesNotMatch(html, /evil\.test/, 'a URL logo is dropped');
  assert.match(html, /--primary:#1b1d3a/, 'a bad colour falls back');
  assert.equal(esc('<>&"\''), '&lt;&gt;&amp;&quot;&#39;');
});

test('the report page makes no network requests', () => {
  const html = renderReportHtml(sample(), brand);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /https?:\/\/[^\s"<]*\.(css|js|woff2?)/i);
  assert.doesNotMatch(html, /<link /i);
  assert.doesNotMatch(html, /@import/);
});

test('the password page shows nothing about the report', () => {
  const html = renderGateHtml({ error: 'Wrong password.' });
  assert.match(html, /type="password"/);
  assert.match(html, /Wrong password\./);
  assert.doesNotMatch(html, /Acme|Pixel/);
  assert.match(renderGateHtml({ locked: true }), /disabled/);
});
