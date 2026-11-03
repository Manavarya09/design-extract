// SVG geometry: path data parsing, one canonical form for it, shapes turned
// into paths, and flattening to points. Everything icon-related (de-duping,
// style, the library match) is built on these.
//
// Canonical form: every command absolute, H/V become L, S becomes C, T becomes
// Q, numbers rounded and written without trailing zeros. Two icons that draw
// the same shape but were exported by different tools (relative vs absolute,
// 3 decimals vs 5, a <circle> vs two arcs of a path) get different markup but
// the same canonical path only when their commands agree; the library match
// (see icon-signature.js) is what compares shapes that differ more than that.

import { walk } from './svg-parse.js';

const ARITY = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/**
 * Parse path data into absolute segments:
 * { c: 'M'|'L'|'C'|'Q'|'A'|'Z', ...numbers }.
 * Bad data stops the parse at the error and returns what came before.
 */
export function parsePath(d) {
  const s = String(d || '');
  const out = [];
  let i = 0;
  let cmd = null;
  let x = 0, y = 0, sx = 0, sy = 0;
  let lastC = null; // last cubic control point (absolute), for S
  let lastQ = null; // last quadratic control point, for T
  const num = /^[+-]?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?/;

  const skip = () => { while (i < s.length && /[\s,]/.test(s[i])) i++; };
  const readNum = () => {
    skip();
    const m = num.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const readFlag = () => {
    skip();
    if (s[i] === '0' || s[i] === '1') return Number(s[i++]);
    return null;
  };

  while (true) {
    skip();
    if (i >= s.length) break;
    if (/[A-Za-z]/.test(s[i])) {
      if (!(s[i].toUpperCase() in ARITY)) break;
      cmd = s[i++];
    } else if (cmd === null) break;
    else if (cmd === 'Z' || cmd === 'z') break;

    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    if (up === 'Z') {
      out.push({ c: 'Z' });
      x = sx; y = sy; lastC = lastQ = null;
      continue;
    }
    const args = [];
    let bad = false;
    for (let k = 0; k < ARITY[up]; k++) {
      const v = up === 'A' && (k === 3 || k === 4) ? readFlag() : readNum();
      if (v === null) { bad = true; break; }
      args.push(v);
    }
    if (bad) break;

    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    switch (up) {
      case 'M':
        x = args[0] + ox; y = args[1] + oy; sx = x; sy = y;
        out.push({ c: 'M', x, y });
        cmd = rel ? 'l' : 'L'; // further pairs are implicit lineto
        lastC = lastQ = null;
        break;
      case 'L':
        x = args[0] + ox; y = args[1] + oy;
        out.push({ c: 'L', x, y }); lastC = lastQ = null;
        break;
      case 'H':
        x = args[0] + ox;
        out.push({ c: 'L', x, y }); lastC = lastQ = null;
        break;
      case 'V':
        y = args[0] + oy;
        out.push({ c: 'L', x, y }); lastC = lastQ = null;
        break;
      case 'C': {
        const seg = { c: 'C', x1: args[0] + ox, y1: args[1] + oy, x2: args[2] + ox, y2: args[3] + oy, x: args[4] + ox, y: args[5] + oy };
        out.push(seg); lastC = [seg.x2, seg.y2]; lastQ = null; x = seg.x; y = seg.y;
        break;
      }
      case 'S': {
        const [rx, ry] = lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y];
        const seg = { c: 'C', x1: rx, y1: ry, x2: args[0] + ox, y2: args[1] + oy, x: args[2] + ox, y: args[3] + oy };
        out.push(seg); lastC = [seg.x2, seg.y2]; lastQ = null; x = seg.x; y = seg.y;
        break;
      }
      case 'Q': {
        const seg = { c: 'Q', x1: args[0] + ox, y1: args[1] + oy, x: args[2] + ox, y: args[3] + oy };
        out.push(seg); lastQ = [seg.x1, seg.y1]; lastC = null; x = seg.x; y = seg.y;
        break;
      }
      case 'T': {
        const [qx, qy] = lastQ ? [2 * x - lastQ[0], 2 * y - lastQ[1]] : [x, y];
        const seg = { c: 'Q', x1: qx, y1: qy, x: args[0] + ox, y: args[1] + oy };
        out.push(seg); lastQ = [qx, qy]; lastC = null; x = seg.x; y = seg.y;
        break;
      }
      case 'A': {
        const seg = { c: 'A', rx: args[0], ry: args[1], rot: args[2], large: args[3], sweep: args[4], x: args[5] + ox, y: args[6] + oy };
        out.push(seg); lastC = lastQ = null; x = seg.x; y = seg.y;
        break;
      }
      default: break;
    }
  }
  // A path has to start with a moveto to mean anything.
  return out.length && out[0].c === 'M' ? out : [];
}

function fmt(n, precision) {
  const f = 10 ** precision;
  let v = Math.round(n * f) / f;
  if (Object.is(v, -0) || v === 0) v = 0;
  return String(v);
}

/** One canonical string for a path, "M 1 2 L 3 4 C ... Z". */
export function canonicalPath(d, precision = 2) {
  const segs = typeof d === 'string' ? parsePath(d) : d;
  const f = (n) => fmt(n, precision);
  return segs.map((s) => {
    switch (s.c) {
      case 'M': case 'L': return `${s.c}${f(s.x)} ${f(s.y)}`;
      case 'C': return `C${f(s.x1)} ${f(s.y1)} ${f(s.x2)} ${f(s.y2)} ${f(s.x)} ${f(s.y)}`;
      case 'Q': return `Q${f(s.x1)} ${f(s.y1)} ${f(s.x)} ${f(s.y)}`;
      case 'A': return `A${f(s.rx)} ${f(s.ry)} ${f(s.rot)} ${s.large} ${s.sweep} ${f(s.x)} ${f(s.y)}`;
      default: return 'Z';
    }
  }).join('');
}

// ---------- shapes to paths ----------

const n = (v, d = 0) => {
  const x = parseFloat(v);
  return Number.isFinite(x) ? x : d;
};

function points(str) {
  const nums = String(str || '').match(/[+-]?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?/g)?.map(Number) || [];
  const out = [];
  for (let i = 0; i + 1 < nums.length; i += 2) out.push([nums[i], nums[i + 1]]);
  return out;
}

/** Path data for a drawable SVG element, or null. */
export function shapeToPath(el) {
  const a = el.attrs || {};
  switch (String(el.tag).toLowerCase()) {
    case 'path': return a.d || null;
    case 'line': return `M${n(a.x1)} ${n(a.y1)}L${n(a.x2)} ${n(a.y2)}`;
    case 'polyline': case 'polygon': {
      const pts = points(a.points);
      if (pts.length < 2) return null;
      return `M${pts.map((p) => p.join(' ')).join('L')}${String(el.tag).toLowerCase() === 'polygon' ? 'Z' : ''}`;
    }
    case 'circle': {
      const r = n(a.r);
      if (r <= 0) return null;
      const cx = n(a.cx), cy = n(a.cy);
      return `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;
    }
    case 'ellipse': {
      const rx = n(a.rx), ry = n(a.ry);
      if (rx <= 0 || ry <= 0) return null;
      const cx = n(a.cx), cy = n(a.cy);
      return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
    }
    case 'rect': {
      const x = n(a.x), y = n(a.y), w = n(a.width), h = n(a.height);
      if (w <= 0 || h <= 0) return null;
      let rx = a.rx !== undefined ? n(a.rx) : (a.ry !== undefined ? n(a.ry) : 0);
      let ry = a.ry !== undefined ? n(a.ry) : rx;
      rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
      if (rx <= 0 || ry <= 0) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
      return `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`;
    }
    default: return null;
  }
}

// ---------- transforms ----------

const IDENTITY = [1, 0, 0, 1, 0, 0];

export function multiply(m, k) {
  return [
    m[0] * k[0] + m[2] * k[1], m[1] * k[0] + m[3] * k[1],
    m[0] * k[2] + m[2] * k[3], m[1] * k[2] + m[3] * k[3],
    m[0] * k[4] + m[2] * k[5] + m[4], m[1] * k[4] + m[3] * k[5] + m[5],
  ];
}

export function parseTransform(str) {
  let m = IDENTITY;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let t;
  while ((t = re.exec(String(str || '')))) {
    const a = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
    if (a.some((v) => !Number.isFinite(v))) continue;
    let k = null;
    switch (t[1]) {
      case 'matrix': if (a.length === 6) k = a; break;
      case 'translate': k = [1, 0, 0, 1, a[0] || 0, a[1] || 0]; break;
      case 'scale': k = [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0]; break;
      case 'rotate': {
        const r = ((a[0] || 0) * Math.PI) / 180;
        const c = Math.cos(r), s = Math.sin(r);
        k = [c, s, -s, c, 0, 0];
        if (a.length >= 3) k = multiply(multiply([1, 0, 0, 1, a[1], a[2]], k), [1, 0, 0, 1, -a[1], -a[2]]);
        break;
      }
      case 'skewX': k = [1, 0, Math.tan(((a[0] || 0) * Math.PI) / 180), 1, 0, 0]; break;
      case 'skewY': k = [1, Math.tan(((a[0] || 0) * Math.PI) / 180), 0, 1, 0, 0]; break;
      default: break;
    }
    if (k) m = multiply(m, k);
  }
  return m;
}

const isIdentity = (m) => m.every((v, i) => Math.abs(v - IDENTITY[i]) < 1e-9);

// ---------- paint and shapes ----------

const INHERITED = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule'];

function styleDecls(el) {
  const out = {};
  for (const part of String(el.attrs?.style || '').split(';')) {
    const i = part.indexOf(':');
    if (i > 0) out[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
  }
  return out;
}

// Simple <style> rules (.class, tag, *) as { selector: {prop: value} }, enough for
// the class-based fills that vector editors export.
export function styleRules(root) {
  const rules = [];
  for (const el of walk(root)) {
    if (String(el.tag).toLowerCase() !== 'style') continue;
    const css = (el.children || []).map((c) => c.text || '').join('').replace(/\/\*[\s\S]*?\*\//g, '');
    const re = /([^{}@]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(css))) {
      const decls = {};
      for (const part of m[2].split(';')) {
        const i = part.indexOf(':');
        if (i > 0) decls[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
      }
      for (const sel of m[1].split(',')) {
        const t = sel.trim();
        if (/^(\.[\w-]+|[a-z][\w-]*|\*)$/i.test(t)) rules.push({ sel: t, decls });
      }
    }
  }
  return rules;
}

function ruleDecls(el, rules) {
  if (!rules.length) return {};
  const classes = new Set(String(el.attrs?.class || '').split(/\s+/).filter(Boolean));
  const tag = String(el.tag).toLowerCase();
  const out = {};
  for (const r of rules) {
    if (r.sel === '*' || r.sel.toLowerCase() === tag || (r.sel[0] === '.' && classes.has(r.sel.slice(1)))) Object.assign(out, r.decls);
  }
  return out;
}

const NON_RENDERED = new Set(['defs', 'clippath', 'mask', 'pattern', 'marker', 'symbol', 'lineargradient', 'radialgradient', 'filter', 'style', 'title', 'desc']);

/**
 * The drawable shapes of an svg tree, in order, with the paint they inherit and
 * the transform that applies: [{ d, matrix, fill, stroke, strokeWidth, linecap,
 * linejoin, tag }]. Uses `<use>` of local ids. Shapes that paint nothing (the
 * invisible bounding path some icon sets include) are left out.
 */
export function collectShapes(root, { computed = {} } = {}) {
  const ids = new Map();
  for (const el of walk(root)) if (el.attrs?.id) ids.set(el.attrs.id, el);
  const out = [];
  const rules = styleRules(root);

  const visit = (el, matrix, paint, depth) => {
    if (depth > 24 || el.text !== undefined) return;
    const tag = String(el.tag).toLowerCase();
    if (NON_RENDERED.has(tag)) return;
    const decl = { ...ruleDecls(el, rules), ...styleDecls(el) };
    if ((decl.display || el.attrs.display) === 'none') return;
    if ((decl.visibility || el.attrs.visibility) === 'hidden') return;

    const next = { ...paint };
    for (const k of INHERITED) {
      const v = decl[k] ?? el.attrs[k];
      if (v !== undefined && v !== 'inherit') next[k] = v;
    }
    const m = el.attrs.transform ? multiply(matrix, parseTransform(el.attrs.transform)) : matrix;

    if (tag === 'use') {
      const ref = String(el.attrs['xlink:href'] || el.attrs.href || '').replace(/^#/, '');
      const target = ids.get(ref);
      if (target && target !== el) {
        const um = multiply(m, [1, 0, 0, 1, n(el.attrs.x), n(el.attrs.y)]);
        if (String(target.tag).toLowerCase() === 'symbol') {
          for (const c of target.children) visit(c, um, next, depth + 1);
        } else {
          visit(target, um, next, depth + 1);
        }
      }
      return;
    }

    const d = shapeToPath(el);
    if (d) {
      const fill = next.fill ?? computed.fill ?? 'black';
      const stroke = next.stroke ?? computed.stroke ?? 'none';
      // An element that paints neither fill nor stroke is a bounding box helper.
      if (!(fill === 'none' && stroke === 'none')) {
        out.push({
          d, matrix: m, tag, fill, stroke,
          strokeWidth: next['stroke-width'] !== undefined ? n(next['stroke-width'], 1) : (computed.strokeWidth ?? 1),
          linecap: next['stroke-linecap'] ?? computed.linecap ?? 'butt',
          linejoin: next['stroke-linejoin'] ?? computed.linejoin ?? 'miter',
        });
      }
      return;
    }
    for (const c of el.children || []) visit(c, m, next, depth + 1);
  };

  visit(root, IDENTITY, {}, 0);
  return out;
}

/** Canonical key text for a list of shapes (what two icons are compared on to be "the same path"). */
export function shapesKey(shapes, precision = 2) {
  return shapes.map((s) => {
    const t = isIdentity(s.matrix) ? '' : `@${s.matrix.map((v) => fmt(v, 3)).join(',')}`;
    return canonicalPath(s.d, precision) + t;
  }).join('|');
}

// ---------- flattening ----------

function arcPoints(x0, y0, a, steps = 16) {
  let { rx, ry } = a;
  const { x, y, large, sweep } = a;
  rx = Math.abs(rx); ry = Math.abs(ry);
  if (rx === 0 || ry === 0 || (x0 === x && y0 === y)) return [[x, y]];
  const phi = ((a.rot || 0) * Math.PI) / 180;
  const cp = Math.cos(phi), sp = Math.sin(phi);
  const dx = (x0 - x) / 2, dy = (y0 - y) / 2;
  const x1 = cp * dx + sp * dy;
  const y1 = -sp * dx + cp * dy;
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) { const s = Math.sqrt(lam); rx *= s; ry *= s; }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  let co = den === 0 ? 0 : Math.sqrt(Math.max(0, num / den));
  if (large === sweep) co = -co;
  const cxp = (co * rx * y1) / ry;
  const cyp = (-co * ry * x1) / rx;
  const cx = cp * cxp - sp * cyp + (x0 + x) / 2;
  const cy = sp * cxp + cp * cyp + (y0 + y) / 2;
  const ang = (ux, uy, vx, vy) => {
    const a2 = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a2;
  };
  const th1 = ang(1, 0, (x1 - cxp) / rx, (y1 - cyp) / ry);
  let dth = ang((x1 - cxp) / rx, (y1 - cyp) / ry, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
  if (!sweep && dth > 0) dth -= 2 * Math.PI;
  else if (sweep && dth < 0) dth += 2 * Math.PI;
  const count = Math.max(2, Math.ceil(Math.abs(dth) / (Math.PI / 2) * (steps / 4)));
  const out = [];
  for (let i = 1; i <= count; i++) {
    const t = th1 + (dth * i) / count;
    out.push([cp * rx * Math.cos(t) - sp * ry * Math.sin(t) + cx, sp * rx * Math.cos(t) + cp * ry * Math.sin(t) + cy]);
  }
  out[out.length - 1] = [x, y];
  return out;
}

/**
 * Flatten path segments into polylines: [{ pts: [[x,y]...], closed }].
 * `matrix` is applied to every point.
 */
export function flattenPath(segs, matrix = IDENTITY) {
  const subs = [];
  let cur = null;
  let x = 0, y = 0, sx = 0, sy = 0;
  const T = (px, py) => [matrix[0] * px + matrix[2] * py + matrix[4], matrix[1] * px + matrix[3] * py + matrix[5]];
  const push = (px, py) => { cur.pts.push(T(px, py)); };
  for (const s of segs) {
    if (s.c === 'M') {
      cur = { pts: [], closed: false };
      subs.push(cur);
      x = sx = s.x; y = sy = s.y; push(x, y);
    } else if (!cur) {
      continue;
    } else if (s.c === 'L') {
      x = s.x; y = s.y; push(x, y);
    } else if (s.c === 'C') {
      for (let i = 1; i <= 14; i++) {
        const t = i / 14, u = 1 - t;
        push(
          u * u * u * x + 3 * u * u * t * s.x1 + 3 * u * t * t * s.x2 + t * t * t * s.x,
          u * u * u * y + 3 * u * u * t * s.y1 + 3 * u * t * t * s.y2 + t * t * t * s.y,
        );
      }
      x = s.x; y = s.y;
    } else if (s.c === 'Q') {
      for (let i = 1; i <= 10; i++) {
        const t = i / 10, u = 1 - t;
        push(u * u * x + 2 * u * t * s.x1 + t * t * s.x, u * u * y + 2 * u * t * s.y1 + t * t * s.y);
      }
      x = s.x; y = s.y;
    } else if (s.c === 'A') {
      for (const [px, py] of arcPoints(x, y, s)) push(px, py);
      x = s.x; y = s.y;
    } else if (s.c === 'Z') {
      cur.closed = true;
      x = sx; y = sy;
      // A following command without a moveto starts a new subpath at the start point.
      cur = { pts: [T(x, y)], closed: false, implicit: true };
      subs.push(cur);
    }
  }
  return subs.filter((p) => p.pts.length > (p.implicit ? 1 : 0));
}

/** Polylines of every shape in an svg tree. */
export function flattenShapes(shapes) {
  const out = [];
  for (const s of shapes) out.push(...flattenPath(parsePath(s.d), s.matrix));
  return out;
}

/** Bounding box of a set of polylines, or null. */
export function bboxOf(polys) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) {
    for (const [x, y] of p.pts) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}
