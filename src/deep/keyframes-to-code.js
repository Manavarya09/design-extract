// Pure conversion of observed animation keyframes into code.
//
// A keyframe here is what the Web Animations API reports for an effect:
// { offset, easing?, opacity?, transform?, ...cssProps }. The converters turn
// a list of them, plus timing ({ durationMs, delayMs, easing, iterations,
// fill }), into a CSS @keyframes block and a Framer Motion snippet. No
// browser, no network: the capture step feeds them plain data.

const NAMED_EASINGS = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

// Properties that are timing metadata, not styles.
const META_KEYS = new Set(['offset', 'computedOffset', 'easing', 'composite']);

const kebab = (s) => String(s).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

/** "cubic-bezier(.2,.8,.2,1)" or a keyword -> [x1,y1,x2,y2], else null. */
export function parseBezier(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (NAMED_EASINGS[s]) return NAMED_EASINGS[s];
  const m = s.match(/^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/);
  return m ? m.slice(1, 5).map(Number) : null;
}

/** Style entries of a keyframe, without timing metadata or empty values. */
export function styleEntries(frame) {
  return Object.entries(frame || {}).filter(([k, v]) => !META_KEYS.has(k) && v != null && v !== '' && typeof v !== 'object');
}

/** Order by offset; fill missing offsets evenly (0 first, 1 last). */
export function normalizeKeyframes(frames) {
  const list = (Array.isArray(frames) ? frames : []).filter((f) => f && typeof f === 'object');
  if (!list.length) return [];
  const n = list.length;
  const withOffsets = list.map((f, i) => {
    const raw = f.offset ?? f.computedOffset;
    const offset = raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? Number(raw) : (n === 1 ? 1 : i / (n - 1));
    return { ...f, offset: Math.min(1, Math.max(0, offset)) };
  });
  return withOffsets.sort((a, b) => a.offset - b.offset);
}

const pct = (offset) => `${round(offset * 100, 2)}%`;

/** A CSS identifier safe to use as an animation name. */
export function safeName(name, fallback = 'dl-anim') {
  const s = String(name || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').replace(/^(\d)/, '_$1');
  return s || fallback;
}

function cssTime(ms) {
  const n = Math.max(0, Math.round(Number(ms) || 0));
  return n >= 1000 && n % 100 === 0 ? `${n / 1000}s` : `${n}ms`;
}

/** @keyframes block for the frames. */
export function keyframesToCss(name, frames) {
  const list = normalizeKeyframes(frames);
  if (!list.length) return '';
  const body = list.map((f) => {
    const decls = styleEntries(f).map(([k, v]) => `    ${kebab(k)}: ${v};`);
    if (f.easing && f.easing !== 'linear') decls.push(`    animation-timing-function: ${f.easing};`);
    return `  ${pct(f.offset)} {\n${decls.join('\n')}\n  }`;
  }).join('\n');
  return `@keyframes ${safeName(name)} {\n${body}\n}`;
}

/** The rule that applies the animation to a selector. */
export function animationRule(name, timing = {}, selector = '.animated') {
  const dur = cssTime(timing.durationMs ?? 600);
  const ease = timing.easing || 'ease';
  const delay = timing.delayMs ? ` ${cssTime(timing.delayMs)}` : '';
  const infinite = timing.iterations === 'infinite' || timing.iterations === Infinity;
  const iter = infinite ? ' infinite' : (timing.iterations > 1 ? ` ${timing.iterations}` : '');
  const fill = timing.fill && timing.fill !== 'none' ? ` ${timing.fill}` : ' both';
  return `${selector} {\n  animation: ${safeName(name)} ${dur} ${ease}${delay}${iter}${fill};\n}`;
}

/** Complete CSS for one animation: keyframes plus the rule that uses them. */
export function toCss(name, frames, timing = {}, selector = '.animated') {
  const kf = keyframesToCss(name, frames);
  if (!kf) return '';
  return `${kf}\n\n${animationRule(name, timing, selector)}`;
}

// ---- Framer Motion ----------------------------------------------------

const unitless = (s) => Number(String(s).replace(/(px|deg|rad)$/i, ''));

/**
 * A CSS transform string -> Framer Motion transform props.
 * Handles translate/translateX/Y/3d, scale/scaleX/Y, rotate and matrix().
 * Anything else comes back as `leftover` so it can be kept as a string.
 */
export function transformToMotion(transform) {
  const out = {};
  const t = String(transform || '').trim();
  if (!t || t === 'none') return { props: { x: 0, y: 0, scale: 1, rotate: 0 }, leftover: null };
  let leftover = false;
  const fnRe = /([a-zA-Z0-9]+)\(([^)]*)\)/g;
  let m;
  while ((m = fnRe.exec(t))) {
    const fn = m[1];
    const args = m[2].split(',').map((a) => a.trim()).filter(Boolean);
    const num = (a) => (a === undefined ? 0 : unitless(a));
    if (fn === 'translateX') out.x = num(args[0]);
    else if (fn === 'translateY') out.y = num(args[0]);
    else if (fn === 'translate' || fn === 'translate3d') { out.x = num(args[0]); out.y = num(args[1]); }
    else if (fn === 'scale') {
      if (args[1] !== undefined && num(args[1]) !== num(args[0])) { out.scaleX = num(args[0]); out.scaleY = num(args[1]); } else out.scale = num(args[0]);
    } else if (fn === 'scaleX') out.scaleX = num(args[0]);
    else if (fn === 'scaleY') out.scaleY = num(args[0]);
    else if (fn === 'rotate' || fn === 'rotateZ') out.rotate = /rad$/i.test(args[0] || '') ? round(num(args[0]) * 180 / Math.PI, 2) : num(args[0]);
    else if (fn === 'matrix' && args.length === 6) {
      const [a, b, , , e, f] = args.map(Number);
      const scale = Math.hypot(a, b);
      if (Number.isFinite(scale) && Number.isFinite(e) && Number.isFinite(f)) {
        out.x = round(e, 2);
        out.y = round(f, 2);
        out.scale = round(scale, 3);
        out.rotate = round(Math.atan2(b, a) * 180 / Math.PI, 2);
      } else leftover = true;
    } else leftover = true;
  }
  if (!/\(/.test(t)) leftover = true;
  return { props: out, leftover: leftover ? t : null };
}

/** One keyframe -> a Framer Motion target object (opacity, x, y, scale, ...). */
export function frameToMotion(frame) {
  const props = {};
  for (const [k, v] of styleEntries(frame)) {
    if (k === 'transform') {
      const { props: tp, leftover } = transformToMotion(v);
      Object.assign(props, tp);
      if (leftover) props.transform = leftover;
    } else if (k === 'opacity') {
      props.opacity = Number(v);
    } else if (['filter', 'clipPath', 'backgroundColor', 'color', 'borderRadius', 'boxShadow'].includes(k)) {
      props[k] = String(v);
    }
  }
  return props;
}

/** Easing for Framer Motion's `ease`: a name, a bezier array, or null. */
export function easingToMotion(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'linear') return 'linear';
  if (s === 'ease-in') return 'easeIn';
  if (s === 'ease-out') return 'easeOut';
  if (s === 'ease-in-out') return 'easeInOut';
  const b = parseBezier(s);
  return b ? b.map((n) => round(n, 3)) : null;
}

const fmtVal = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
const fmtList = (a) => `[${a.map(fmtVal).join(', ')}]`;
const fmtObj = (o) => `{ ${Object.entries(o).map(([k, v]) => `${k}: ${Array.isArray(v) ? fmtList(v) : fmtVal(v)}`).join(', ')} }`;

/**
 * Framer Motion props for a reveal or loop. Two frames become
 * initial + whileInView (or animate); more become per-property keyframe arrays
 * with `times`. Returns { props, jsx }.
 */
export function toFramerMotion(frames, timing = {}, { element = 'motion.div', inView = true } = {}) {
  const list = normalizeKeyframes(frames);
  if (!list.length) return { props: null, jsx: '' };
  const targets = list.map(frameToMotion);
  const ease = easingToMotion(timing.easing);
  const transition = { duration: round((timing.durationMs ?? 600) / 1000, 3) };
  if (timing.delayMs) transition.delay = round(timing.delayMs / 1000, 3);
  if (ease) transition.ease = ease;
  const infinite = timing.iterations === 'infinite' || timing.iterations === Infinity;
  const to = inView ? 'whileInView' : 'animate';

  let props;
  if (list.length <= 2) {
    const [from, end] = targets.length === 1 ? [{}, targets[0]] : targets;
    props = { initial: from, [to]: end, transition };
  } else {
    const keys = [...new Set(targets.flatMap((t) => Object.keys(t)))];
    const arrays = {};
    for (const k of keys) {
      // A property a middle frame leaves out holds its previous value.
      let last = targets.find((t) => t[k] !== undefined)[k];
      arrays[k] = targets.map((t) => { if (t[k] !== undefined) last = t[k]; return last; });
    }
    transition.times = list.map((f) => round(f.offset, 3));
    props = { initial: Object.fromEntries(keys.map((k) => [k, arrays[k][0]])), [to]: arrays, transition };
  }
  if (inView) props.viewport = { once: !infinite, amount: 0.3 };

  const lines = Object.entries(props).map(([k, v]) => {
    if (k !== 'transition') return `  ${k}={${fmtObj(v)}}`;
    const parts = Object.entries(v).map(([tk, tv]) => `${tk}: ${Array.isArray(tv) ? fmtList(tv) : fmtVal(tv)}`);
    if (infinite) parts.push('repeat: Infinity');
    return `  transition={{ ${parts.join(', ')} }}`;
  });
  return { props, jsx: `<${element}\n${lines.join('\n')}\n/>` };
}

/** Both outputs for one observed animation. */
export function animationToCode(anim, { selector } = {}) {
  const name = safeName(anim.name || `dl-${anim.kind || 'motion'}`);
  const timing = {
    durationMs: anim.durationMs, delayMs: anim.delayMs, easing: anim.easing,
    iterations: anim.iterations, fill: anim.fill,
  };
  return {
    css: toCss(name, anim.keyframes, timing, selector || '.animated'),
    framer: toFramerMotion(anim.keyframes, timing, { inView: anim.trigger !== 'load' }).jsx,
  };
}
