// The arithmetic behind the motion pages: easing curves and springs as plain
// functions, so the graph, the "Copy as" output and the tests all work from
// the same numbers. Pure; runs in the browser and in Node.
//
// The spring is the textbook damped oscillator, the same one the kit in
// registry/motion/lib/motion.ts solves (the tests hold the two together).

// cubic-bezier(x1, y1, x2, y2) as a function of time, 0 to 1.
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1; const bx = 3 * (x2 - x1) - cx; const ax = 1 - cx - bx;
  const cy = 3 * y1; const by = 3 * (y2 - y1) - cy; const ay = 1 - cy - by;
  const xAt = (t) => ((ax * t + bx) * t + cx) * t;
  const yAt = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0; let hi = 1; let t = x;
    for (let i = 0; i < 40; i++) { const at = xAt(t); if (Math.abs(at - x) < 1e-6) break; if (at < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return yAt(t);
  };
}

const KEYWORDS = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] };

// The four numbers of a cubic-bezier or keyword easing, or null.
export function bezierPoints(easing) {
  const text = String(easing || '').trim();
  if (KEYWORDS[text]) return KEYWORDS[text];
  const m = text.match(/^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/);
  return m ? m.slice(1).map(Number) : null;
}

// Any easing a browser reports, as a function: keywords, cubic-bezier(),
// linear() with or without percentages, and steps(). Unknown text is linear.
export function easingFn(easing) {
  const text = String(easing || 'linear').trim();
  const pts = bezierPoints(text);
  if (pts) return text === 'linear' ? (x) => Math.min(1, Math.max(0, x)) : bezier(...pts);
  const lin = text.match(/^linear\((.+)\)$/);
  if (lin) {
    const stops = lin[1].split(',').map((part) => { const [v, at] = part.trim().split(/\s+/); return { v: Number(v), at: at ? parseFloat(at) / 100 : null }; });
    stops[0].at ??= 0; stops[stops.length - 1].at ??= 1;
    for (let i = 1; i < stops.length - 1; i++) if (stops[i].at === null) { let j = i; while (stops[j].at === null) j++; const from = stops[i - 1].at; for (let k = i; k < j; k++) stops[k].at = from + ((stops[j].at - from) * (k - i + 1)) / (j - i + 1); }
    return (x) => {
      if (x <= 0) return stops[0].v;
      if (x >= 1) return stops[stops.length - 1].v;
      const i = stops.findIndex((s) => s.at >= x);
      const a = stops[Math.max(i - 1, 0)]; const b = stops[i];
      return b.at === a.at ? b.v : a.v + ((b.v - a.v) * (x - a.at)) / (b.at - a.at);
    };
  }
  const steps = text.match(/^steps\(\s*(\d+)/);
  if (steps) return (x) => Math.min(1, Math.floor(Math.max(0, x) * Number(steps[1])) / Number(steps[1]));
  return (x) => Math.min(1, Math.max(0, x));
}

export const isEasing = (text) => /^(?:linear|ease|ease-in|ease-out|ease-in-out|cubic-bezier\(\s*-?[\d.]+\s*(?:,\s*-?[\d.]+\s*){3}\)|linear\([\d.,\s%-]+\))$/.test(String(text || '').trim());

// Value and velocity of a spring t seconds after leaving `from` for `to`.
export function springAt({ stiffness, damping, mass = 1 }, from, to, velocity, t) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const d0 = from - to;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const b = (velocity + zeta * w0 * d0) / wd;
    const e = Math.exp(-zeta * w0 * t);
    const cos = Math.cos(wd * t); const sin = Math.sin(wd * t);
    return [to + e * (d0 * cos + b * sin), e * ((b * wd - zeta * w0 * d0) * cos - (d0 * wd + zeta * w0 * b) * sin)];
  }
  if (zeta === 1) {
    const b = velocity + w0 * d0;
    const e = Math.exp(-w0 * t);
    return [to + e * (d0 + b * t), e * (b - w0 * (d0 + b * t))];
  }
  const s = w0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * w0 + s; const r2 = -zeta * w0 - s;
  const a = (velocity - r2 * d0) / (r1 - r2); const b = d0 - a;
  return [to + a * Math.exp(r1 * t) + b * Math.exp(r2 * t), a * r1 * Math.exp(r1 * t) + b * r2 * Math.exp(r2 * t)];
}

// Seconds until a spring over a distance of 1 stays within a thousandth of its end.
export function springRest(spring) {
  let rest = 0;
  for (let t = 0; t <= 6; t += 1 / 120) if (Math.abs(springAt(spring, 0, 1, 0, t)[0] - 1) > 0.001) rest = t;
  return Math.min(rest + 1 / 120, 6);
}

export const dampingRatio = ({ stiffness, damping, mass = 1 }) => damping / (2 * Math.sqrt(stiffness * mass));

// How far past its end a spring goes, as a fraction of the distance.
export function overshoot(spring) {
  let peak = 1;
  const rest = springRest(spring);
  for (let t = 0; t <= rest; t += 1 / 240) peak = Math.max(peak, springAt(spring, 0, 1, 0, t)[0]);
  return peak - 1;
}

// A spring as a CSS linear() easing and the duration that goes with it.
export function springEasing(spring) {
  const rest = springRest(spring);
  const steps = Math.min(64, Math.max(12, Math.round(rest * 50)));
  const points = [];
  for (let i = 0; i <= steps; i++) points.push(i === steps ? '1' : String(Math.round(springAt(spring, 0, 1, 0, (rest * i) / steps)[0] * 1000) / 1000));
  return { easing: `linear(${points.join(', ')})`, duration: Math.round(rest * 1000) };
}

// A spring from seconds and bounce, the way SwiftUI describes one.
export function springFrom(duration, bounce = 0) {
  const root = (2 * Math.PI) / Math.max(duration, 0.01);
  return { stiffness: root * root, damping: 2 * Math.min(1, Math.max(0.05, 1 - bounce)) * root, mass: 1 };
}

// The easings a control may offer, with where each comes from. Values read
// from the sources named (Material's token file; the others are standard).
export const EASINGS = [
  { value: 'cubic-bezier(0, 0, 0, 1)', label: 'Decelerate (Material standard)', from: 'Material 3 standard decelerate' },
  { value: 'cubic-bezier(0.2, 0, 0, 1)', label: 'Standard (Material)', from: 'Material 3 standard' },
  { value: 'cubic-bezier(0.3, 0, 1, 1)', label: 'Accelerate (Material standard)', from: 'Material 3 standard accelerate' },
  { value: 'cubic-bezier(0.05, 0.7, 0.1, 1)', label: 'Emphasized decelerate (Material)', from: 'Material 3 emphasized decelerate' },
  { value: 'cubic-bezier(0.3, 0, 0.8, 0.15)', label: 'Emphasized accelerate (Material)', from: 'Material 3 emphasized accelerate' },
  { value: 'cubic-bezier(0.4, 0, 0.2, 1)', label: 'In and out (Material legacy)', from: 'Material legacy' },
  { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'Out expo', from: 'the standard exponential ease-out' },
  { value: 'cubic-bezier(0.22, 1, 0.36, 1)', label: 'Out quint, soft', from: 'a quintic ease-out with a gentler start' },
  { value: 'cubic-bezier(0.76, 0, 0.24, 1)', label: 'In and out quart', from: 'the standard quartic ease-in-out' },
  { value: 'cubic-bezier(0.65, 0, 0.35, 1)', label: 'In and out cubic', from: 'the standard cubic ease-in-out' },
  { value: 'cubic-bezier(0.23, 1, 0.32, 1)', label: 'Out quint', from: 'the standard quintic ease-out' },
  { value: 'cubic-bezier(0.32, 0.72, 0, 1)', label: 'Sheet curve', from: 'the curve iOS sheets are usually matched with' },
  { value: 'ease-out', label: 'ease-out (CSS)', from: 'the CSS keyword' },
  { value: 'ease-in', label: 'ease-in (CSS)', from: 'the CSS keyword' },
  { value: 'ease-in-out', label: 'ease-in-out (CSS)', from: 'the CSS keyword' },
  { value: 'ease', label: 'ease (CSS default)', from: 'the CSS default' },
  { value: 'linear', label: 'Linear', from: 'no easing' },
];

// Springs people know by name. Apple's are duration and bounce (shortened
// from Apple's 0.5s for web UI); Material's are stiffness and damping ratio;
// the rest are stiffness and damping as their libraries give them.
const ratio = (stiffness, zeta) => ({ stiffness, damping: Math.round(2 * zeta * Math.sqrt(stiffness) * 10) / 10 });
const apple = (duration, bounce) => { const s = springFrom(duration, bounce); return { stiffness: Math.round(s.stiffness), damping: Math.round(s.damping * 10) / 10 }; };
export const SPRINGS = [
  { name: 'Snappy', from: 'Apple snappy: bounce 0.15, at 0.3s', ...apple(0.3, 0.15) },
  { name: 'Smooth', from: 'Apple smooth: no bounce, at 0.3s', ...apple(0.3, 0) },
  { name: 'Bouncy', from: 'Apple bouncy: bounce 0.3, at 0.3s', ...apple(0.3, 0.3) },
  { name: 'Material fast', from: 'Material 3 fast spatial: 1400, ratio 0.9', ...ratio(1400, 0.9) },
  { name: 'Material default', from: 'Material 3 default spatial: 700, ratio 0.9', ...ratio(700, 0.9) },
  { name: 'Material slow', from: 'Material 3 slow spatial: 300, ratio 0.9', ...ratio(300, 0.9) },
  { name: 'Motion default', from: 'Motion’s default for transforms: 500 and 25', stiffness: 500, damping: 25 },
  { name: 'Gentle', from: 'react-spring gentle: 120 and 14', stiffness: 120, damping: 14 },
  { name: 'Wobbly', from: 'react-spring wobbly: 180 and 12', stiffness: 180, damping: 12 },
  { name: 'Stiff', from: 'react-spring stiff: 210 and 20', stiffness: 210, damping: 20 },
];
