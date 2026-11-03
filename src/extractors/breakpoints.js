import { parseWidthConditions } from './responsive-tokens.js';

export function extractBreakpoints(mediaQueries) {
  const bpSet = new Map(); // px value -> type

  for (const query of mediaQueries) {
    // Also reads em/rem and the modern range syntax: (width >= 768px).
    for (const c of parseWidthConditions(query)) {
      bpSet.set(Math.round(c.px), `${c.kind}-width`);
    }
  }

  const sorted = [...bpSet.entries()].sort((a, b) => a[0] - b[0]);

  const labels = { 320: 'xs', 480: 'sm', 640: 'sm', 768: 'md', 1024: 'lg', 1280: 'xl', 1536: '2xl' };

  return sorted.map(([value, type]) => {
    // Find closest standard label
    let label = `${value}px`;
    let minDist = Infinity;
    for (const [std, name] of Object.entries(labels)) {
      const dist = Math.abs(value - parseInt(std));
      if (dist < minDist && dist <= 64) { minDist = dist; label = name; }
    }
    return { value, label, type };
  });
}
