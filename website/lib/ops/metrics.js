// A small in-process metrics registry: counters, gauges and histograms, with
// Prometheus text and JSON output. No dependencies, no network.
//
// Histograms keep fixed buckets (for Prometheus) and a ring of the last
// RESERVOIR samples per series (for p50/p95 on the status page). Each metric
// is capped at MAX_SERIES label combinations; further ones fold into a single
// {overflow="true"} series, so a stream of odd URLs can never grow memory.
// Windowed counters also keep 24 hourly buckets (runs and failures per hour).

import { shared } from './context.js';

export const DEFAULT_BUCKETS = [50, 100, 250, 500, 1000, 2500, 5000, 10_000, 30_000, 60_000, 120_000];
const RESERVOIR = 500;
const MAX_SERIES = 200;
const HOUR = 3_600_000;

function labelKey(labels) {
  const keys = Object.keys(labels || {}).sort();
  return keys.map((k) => `${k}=${String(labels[k])}`).join(',');
}

export function quantile(sorted, q) {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[idx];
}

export function createMetrics({ now = Date.now } = {}) {
  const metrics = new Map(); // name -> { type, help, buckets, series: Map<key, entry> }

  function metric(name, type, help, buckets) {
    let m = metrics.get(name);
    if (!m) {
      m = { type, help: help || '', buckets, series: new Map() };
      metrics.set(name, m);
    }
    return m;
  }

  function seriesFor(m, labels, init) {
    const key = labelKey(labels);
    let s = m.series.get(key);
    if (s) return s;
    if (m.series.size >= MAX_SERIES) {
      const ok = 'overflow=true';
      s = m.series.get(ok);
      if (!s) { s = init({ overflow: 'true' }); m.series.set(ok, s); }
      return s;
    }
    s = init({ ...labels });
    m.series.set(key, s);
    return s;
  }

  const registry = {
    inc(name, labels = {}, n = 1, help) {
      const m = metric(name, 'counter', help);
      const s = seriesFor(m, labels, (l) => ({ labels: l, value: 0, hours: new Map() }));
      s.value += n;
    },
    // Counter that also keeps hourly buckets for the last 24 hours.
    incWindowed(name, labels = {}, n = 1, help) {
      const m = metric(name, 'counter', help);
      const s = seriesFor(m, labels, (l) => ({ labels: l, value: 0, hours: new Map() }));
      s.value += n;
      const h = Math.floor(now() / HOUR) * HOUR;
      s.hours.set(h, (s.hours.get(h) || 0) + n);
      for (const k of s.hours.keys()) if (k < h - 24 * HOUR) s.hours.delete(k);
    },
    set(name, value, labels = {}, help) {
      const m = metric(name, 'gauge', help);
      const s = seriesFor(m, labels, (l) => ({ labels: l, value: 0 }));
      s.value = value;
    },
    observe(name, value, labels = {}, { buckets = DEFAULT_BUCKETS, help } = {}) {
      if (!Number.isFinite(value)) return;
      const m = metric(name, 'histogram', help, buckets);
      const s = seriesFor(m, labels, (l) => ({
        labels: l, count: 0, sum: 0, counts: new Array(m.buckets.length).fill(0), ring: [], at: 0,
      }));
      s.count += 1;
      s.sum += value;
      for (let i = 0; i < m.buckets.length; i++) if (value <= m.buckets[i]) { s.counts[i] += 1; break; }
      if (s.ring.length < RESERVOIR) s.ring.push(value);
      else s.ring[s.at++ % RESERVOIR] = value;
    },

    counterValue(name, labels = {}) {
      return metrics.get(name)?.series.get(labelKey(labels))?.value ?? 0;
    },
    // Sum of a counter across every label combination.
    counterTotal(name) {
      let t = 0;
      for (const s of metrics.get(name)?.series.values() || []) t += s.value;
      return t;
    },
    gaugeValue(name, labels = {}) {
      return metrics.get(name)?.series.get(labelKey(labels))?.value ?? null;
    },
    // Last 24 hours of a windowed counter, oldest first, summed over labels.
    hourly(name, hours = 24) {
      const end = Math.floor(now() / HOUR) * HOUR;
      const out = [];
      for (let i = hours - 1; i >= 0; i--) {
        const h = end - i * HOUR;
        let v = 0;
        for (const s of metrics.get(name)?.series.values() || []) v += s.hours?.get(h) || 0;
        out.push({ hour: new Date(h).toISOString(), value: v });
      }
      return out;
    },
    // Samples for a histogram, merged over all series (or one label set).
    samples(name, labels) {
      const m = metrics.get(name);
      if (!m) return [];
      if (labels) return [...(m.series.get(labelKey(labels))?.ring || [])];
      return [...m.series.values()].flatMap((s) => s.ring);
    },
    quantiles(name, labels) {
      const sorted = registry.samples(name, labels).sort((a, b) => a - b);
      return { count: sorted.length, p50: quantile(sorted, 0.5), p95: quantile(sorted, 0.95) };
    },

    snapshot() {
      const out = {};
      for (const [name, m] of metrics) {
        out[name] = {
          type: m.type,
          series: [...m.series.values()].map((s) => (m.type === 'histogram'
            ? { labels: s.labels, count: s.count, sum: s.sum, ...quantiles(s.ring) }
            : { labels: s.labels, value: s.value })),
        };
      }
      return out;
    },

    // Prometheus text exposition format.
    render() {
      const lines = [];
      const fmt = (labels, extra) => {
        const all = { ...labels, ...extra };
        const keys = Object.keys(all);
        if (!keys.length) return '';
        return `{${keys.map((k) => `${k}="${String(all[k]).replace(/[\\"\n]/g, (c) => (c === '\n' ? '\\n' : `\\${c}`))}"`).join(',')}}`;
      };
      for (const [name, m] of [...metrics].sort((a, b) => a[0].localeCompare(b[0]))) {
        if (m.help) lines.push(`# HELP ${name} ${m.help}`);
        lines.push(`# TYPE ${name} ${m.type}`);
        for (const s of m.series.values()) {
          if (m.type !== 'histogram') { lines.push(`${name}${fmt(s.labels)} ${s.value}`); continue; }
          let cum = 0;
          m.buckets.forEach((b, i) => { cum += s.counts[i]; lines.push(`${name}_bucket${fmt(s.labels, { le: b })} ${cum}`); });
          lines.push(`${name}_bucket${fmt(s.labels, { le: '+Inf' })} ${s.count}`);
          lines.push(`${name}_sum${fmt(s.labels)} ${s.sum}`);
          lines.push(`${name}_count${fmt(s.labels)} ${s.count}`);
        }
      }
      return `${lines.join('\n')}\n`;
    },

    reset() { metrics.clear(); },
  };

  function quantiles(ring) {
    const sorted = [...ring].sort((a, b) => a - b);
    return { p50: quantile(sorted, 0.5), p95: quantile(sorted, 0.95) };
  }

  return registry;
}

// The N slowest runs seen, by host only (never a full URL or a user).
export function createSlowest(n = 20) {
  let items = [];
  return {
    add(host, ms, at = Date.now()) {
      if (!host || !Number.isFinite(ms)) return;
      items.push({ host: String(host).slice(0, 100), ms: Math.round(ms), at });
      items.sort((a, b) => b.ms - a.ms);
      if (items.length > n) items = items.slice(0, n);
    },
    list: () => items.map((i) => ({ ...i })),
    // Entries older than a day drop off, so one bad afternoon is not shown forever.
    prune(now = Date.now(), maxAgeMs = 24 * HOUR) { items = items.filter((i) => now - i.at <= maxAgeMs); },
  };
}

export function getMetrics() {
  return shared('metrics', () => createMetrics());
}

export function getSlowest() {
  return shared('slowest', () => createSlowest());
}
