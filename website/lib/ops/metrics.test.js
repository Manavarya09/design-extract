import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMetrics, createSlowest, quantile } from './metrics.js';

test('counters and gauges', () => {
  const m = createMetrics();
  m.inc('hits', { route: '/a' });
  m.inc('hits', { route: '/a' }, 2);
  m.inc('hits', { route: '/b' });
  m.set('depth', 4);
  m.set('depth', 7);
  assert.equal(m.counterValue('hits', { route: '/a' }), 3);
  assert.equal(m.counterTotal('hits'), 4);
  assert.equal(m.gaugeValue('depth'), 7);
  assert.equal(m.counterValue('missing'), 0);
});

test('histograms give count, sum, buckets and quantiles', () => {
  const m = createMetrics();
  for (let i = 1; i <= 100; i++) m.observe('dur_ms', i * 10, { r: 'x' }, { buckets: [100, 500, 1000] });
  const q = m.quantiles('dur_ms', { r: 'x' });
  assert.equal(q.count, 100);
  assert.equal(q.p50, 500);
  assert.equal(q.p95, 950);
  const text = m.render();
  assert.match(text, /# TYPE dur_ms histogram/);
  assert.match(text, /dur_ms_bucket\{r="x",le="100"\} 10/);
  assert.match(text, /dur_ms_bucket\{r="x",le="\+Inf"\} 100/);
  assert.match(text, /dur_ms_count\{r="x"\} 100/);
  m.observe('dur_ms', NaN, { r: 'x' });
  assert.equal(m.quantiles('dur_ms', { r: 'x' }).count, 100);
});

test('quantile of nothing is null', () => {
  assert.equal(quantile([], 0.5), null);
  assert.deepEqual(createMetrics().quantiles('none'), { count: 0, p50: null, p95: null });
});

test('prometheus output escapes label values', () => {
  const m = createMetrics();
  m.inc('x_total', { path: 'a"b\\c' });
  assert.match(m.render(), /x_total\{path="a\\"b\\\\c"\} 1/);
});

test('label cardinality is bounded', () => {
  const m = createMetrics();
  for (let i = 0; i < 500; i++) m.inc('odd', { host: `h${i}.example` });
  const series = m.snapshot().odd.series;
  assert.ok(series.length <= 201);
  assert.equal(m.counterTotal('odd'), 500);
  assert.ok(series.some((s) => s.labels.overflow === 'true'));
});

test('windowed counters keep 24 hourly buckets', () => {
  let t = Date.parse('2026-11-03T10:30:00Z');
  const m = createMetrics({ now: () => t });
  m.incWindowed('runs', {}, 2);
  t += 3_600_000;
  m.incWindowed('runs', { tool: 'x' }, 5);
  const h = m.hourly('runs');
  assert.equal(h.length, 24);
  assert.equal(h[23].value, 5);
  assert.equal(h[22].value, 2);
  t += 30 * 3_600_000; // everything is now older than a day
  m.incWindowed('runs', {}, 1);
  assert.equal(m.hourly('runs').reduce((n, p) => n + p.value, 0), 1);
});

test('the slowest list keeps the top N hosts only', () => {
  const s = createSlowest(3);
  for (const [h, ms] of [['a.com', 100], ['b.com', 900], ['c.com', 500], ['d.com', 700], ['e.com', 50]]) s.add(h, ms, 1000);
  assert.deepEqual(s.list().map((i) => i.host), ['b.com', 'd.com', 'c.com']);
  s.prune(1000 + 25 * 3_600_000);
  assert.equal(s.list().length, 0);
});
