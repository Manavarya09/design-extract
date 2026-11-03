// designlang Figma plugin: DTCG -> Figma plan. Pure functions, no Figma API.
//
// The plugin sandbox has no module system, so scripts/sync-figma-plugin.mjs
// copies this file into code.js between the mapping markers; a test fails if
// they drift. Everything the Figma-facing code needs to decide lives here:
// names, types, values, aliases, modes, text styles and effect styles.
//
// Input is the payload from GET /api/context/figma:
//   { modes: ['light'] or ['light','dark'], dtcg: { primitive: {...}, semantic: {...} }, dark?: { path: '#hex' } }

var DesignlangMapping = (function () {
  var COLLECTION_NAMES = { primitive: 'designlang Primitives', semantic: 'designlang Semantic' };
  var STYLE_PREFIX = 'designlang/';
  var KEY_RE = /^dlk_[A-Za-z0-9_-]{43}$/;
  var WEIGHT_STYLES = [
    [100, 'Thin'], [200, 'ExtraLight'], [300, 'Light'], [400, 'Regular'], [500, 'Medium'],
    [600, 'SemiBold'], [700, 'Bold'], [800, 'ExtraBold'], [900, 'Black'],
  ];

  function isContextKey(k) { return typeof k === 'string' && KEY_RE.test(k.trim()); }

  // "#rrggbb" or "#rrggbbaa" -> { r, g, b, a } in 0..1, or null.
  function hexToRgba(hex) {
    var m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(String(hex || ''));
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return {
      r: ((n >> 16) & 255) / 255,
      g: ((n >> 8) & 255) / 255,
      b: (n & 255) / 255,
      a: m[2] ? parseInt(m[2], 16) / 255 : 1,
    };
  }

  // "16px" / "0.5rem" -> pixels, or null.
  function dimensionToNumber(v) {
    var m = /^(-?\d+(?:\.\d+)?)(px|rem)$/i.exec(String(v || '').trim());
    if (!m) return null;
    var n = parseFloat(m[1]);
    return m[2].toLowerCase() === 'rem' ? n * 16 : n;
  }

  // "150ms" / "0.3s" -> milliseconds, or null.
  function durationToMs(v) {
    var m = /^(\d+(?:\.\d+)?)(ms|s)$/i.exec(String(v || '').trim());
    if (!m) return null;
    return m[2].toLowerCase() === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1]);
  }

  function weightToStyle(w) {
    var n = Number(w);
    if (!isFinite(n)) return 'Regular';
    var best = WEIGHT_STYLES[3];
    for (var i = 0; i < WEIGHT_STYLES.length; i++) {
      if (Math.abs(WEIGHT_STYLES[i][0] - n) < Math.abs(best[0] - n)) best = WEIGHT_STYLES[i];
    }
    return best[1];
  }

  // A unitless ratio is a percentage of the font size in Figma; "24px" is pixels.
  function lineHeightToFigma(lh) {
    if (typeof lh === 'number' && isFinite(lh)) return { unit: 'PERCENT', value: Math.round(lh * 10000) / 100 };
    var px = dimensionToNumber(lh);
    return px == null ? { unit: 'AUTO' } : { unit: 'PIXELS', value: px };
  }

  // "primitive.color.brand.primary" -> "color/brand/primary"
  function variableName(path) { return String(path).split('.').slice(1).join('/'); }

  function isLeaf(node) { return node && typeof node === 'object' && '$value' in node; }

  // Nested DTCG -> [{ path, type, value }], sorted by path.
  function flattenDtcg(tree) {
    var out = [];
    (function walk(node, path) {
      if (!node || typeof node !== 'object') return;
      if (isLeaf(node)) { out.push({ path: path, type: node.$type, value: node.$value }); return; }
      Object.keys(node).forEach(function (k) {
        if (k.charAt(0) !== '$') walk(node[k], path ? path + '.' + k : k);
      });
    })(tree, '');
    return out.sort(function (a, b) { return a.path < b.path ? -1 : a.path > b.path ? 1 : 0; });
  }

  function aliasTarget(value) {
    var m = typeof value === 'string' ? /^\{([^}]+)\}$/.exec(value) : null;
    return m ? m[1] : null;
  }

  var VARIABLE_TYPES = { color: 'COLOR', dimension: 'FLOAT', number: 'FLOAT', fontWeight: 'FLOAT', duration: 'FLOAT', fontFamily: 'STRING' };

  function literal(type, value) {
    if (type === 'color') return hexToRgba(value);
    if (type === 'dimension') return dimensionToNumber(value);
    if (type === 'duration') return durationToMs(value);
    if (type === 'number' || type === 'fontWeight') return typeof value === 'number' ? value : null;
    if (type === 'fontFamily') return typeof value === 'string' && value ? value : null;
    return null;
  }

  function effectsFrom(layers) {
    var out = [];
    (layers || []).forEach(function (l) {
      var color = hexToRgba(l.color);
      var x = dimensionToNumber(l.offsetX);
      var y = dimensionToNumber(l.offsetY);
      var blur = dimensionToNumber(l.blur);
      var spread = dimensionToNumber(l.spread);
      if (!color || x == null || y == null || blur == null) return;
      out.push({
        type: l.inset ? 'INNER_SHADOW' : 'DROP_SHADOW', color: color, offset: { x: x, y: y },
        radius: Math.max(0, blur), spread: spread == null ? 0 : spread, visible: true, blendMode: 'NORMAL',
      });
    });
    return out;
  }

  /**
   * Turn the endpoint payload into everything the Figma side has to create.
   *   plan.modes          ['light'] or ['light', 'dark']
   *   plan.collections    [{ key, name, variables: [{ path, name, type, values: { light, dark? } }] }]
   *                       a value is { kind: 'value', value } or { kind: 'alias', path }
   *   plan.textStyles     [{ name, fontFamily, fontStyle, fontSize, lineHeight, letterSpacing? }]
   *   plan.effectStyles   [{ name, effects[] }]
   *   plan.warnings       what was skipped, as readable strings
   */
  function planFromDto(dto) {
    var warnings = [];
    var modes = dto && dto.modes && dto.modes.indexOf('dark') >= 0 ? ['light', 'dark'] : ['light'];
    var dark = (dto && dto.dark) || {};
    var tokens = flattenDtcg(dto && dto.dtcg);
    var byPath = {};
    tokens.forEach(function (t) { byPath[t.path] = t; });

    // Follow aliases to the final literal token.
    function finalToken(path, depth) {
      var t = byPath[path];
      if (!t || (depth || 0) > 8) return null;
      var next = aliasTarget(t.value);
      return next ? finalToken(next, (depth || 0) + 1) : t;
    }

    var variableTokens = tokens.filter(function (t) { return VARIABLE_TYPES[t.type]; });
    var inPlan = {};
    variableTokens.forEach(function (t) { inPlan[t.path] = t; });

    var collections = [];
    ['primitive', 'semantic'].forEach(function (root) {
      var variables = [];
      variableTokens.forEach(function (t) {
        if (t.path.split('.')[0] !== root) return;
        var values = {};
        var target = aliasTarget(t.value);
        var ok = true;
        modes.forEach(function (mode) {
          if (target) {
            var dest = inPlan[target];
            if (dest && dest.type === t.type) values[mode] = { kind: 'alias', path: target };
            else {
              var end = finalToken(t.path);
              var lit = end && literal(t.type, end.value);
              if (lit == null) ok = false; else values[mode] = { kind: 'value', value: lit };
            }
          } else {
            var raw = mode === 'dark' && t.type === 'color' && dark[t.path] ? dark[t.path] : t.value;
            var v = literal(t.type, raw);
            if (v == null) ok = false; else values[mode] = { kind: 'value', value: v };
          }
        });
        if (!ok) { warnings.push('Skipped ' + t.path + ': value not usable in Figma'); return; }
        variables.push({ path: t.path, name: variableName(t.path), type: VARIABLE_TYPES[t.type], values: values });
      });
      if (variables.length) collections.push({ key: root, name: COLLECTION_NAMES[root], variables: variables });
    });

    var textStyles = [];
    var effectStyles = [];
    tokens.forEach(function (t) {
      if (t.type === 'typography') {
        var end = finalToken(t.path);
        var v = end && end.value;
        var size = v && dimensionToNumber(v.fontSize);
        if (!v || size == null || !v.fontFamily) { warnings.push('Skipped text style ' + t.path); return; }
        var style = { name: STYLE_PREFIX + variableName(t.path), fontFamily: v.fontFamily, fontStyle: weightToStyle(v.fontWeight), fontSize: size, lineHeight: lineHeightToFigma(v.lineHeight) };
        var ls = v.letterSpacing && dimensionToNumber(v.letterSpacing);
        if (ls) style.letterSpacing = { unit: 'PIXELS', value: ls };
        textStyles.push(style);
      } else if (t.type === 'shadow') {
        var e = finalToken(t.path);
        var effects = e && Array.isArray(e.value) ? effectsFrom(e.value) : [];
        if (!effects.length) { warnings.push('Skipped effect style ' + t.path); return; }
        effectStyles.push({ name: STYLE_PREFIX + variableName(t.path), effects: effects });
      }
    });

    return { modes: modes, collections: collections, textStyles: textStyles, effectStyles: effectStyles, warnings: warnings };
  }

  // Names in `existing` that the plan no longer contains.
  function staleNames(existing, plannedNames) {
    var keep = {};
    plannedNames.forEach(function (n) { keep[n] = true; });
    return existing.filter(function (n) { return !keep[n]; });
  }

  function summarize(r) {
    var parts = [];
    function add(n, word) { if (n) parts.push(n + ' ' + word); }
    add(r.created, 'created');
    add(r.updated, 'updated');
    add(r.removed, 'removed');
    add(r.textStyles, 'text styles');
    add(r.effectStyles, 'effect styles');
    var head = parts.length ? parts.join(', ') : 'Nothing to change';
    return head + (r.fontFallbacks ? ' (' + r.fontFallbacks + ' font' + (r.fontFallbacks === 1 ? '' : 's') + ' not installed, used Inter)' : '') + '.';
  }

  return {
    COLLECTION_NAMES: COLLECTION_NAMES, STYLE_PREFIX: STYLE_PREFIX,
    isContextKey: isContextKey, hexToRgba: hexToRgba, dimensionToNumber: dimensionToNumber, durationToMs: durationToMs,
    weightToStyle: weightToStyle, lineHeightToFigma: lineHeightToFigma, variableName: variableName,
    flattenDtcg: flattenDtcg, planFromDto: planFromDto, staleNames: staleNames, summarize: summarize,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = DesignlangMapping;
