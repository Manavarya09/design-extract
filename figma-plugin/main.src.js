// designlang Figma plugin: main thread (the part that talks to Figma).
//
// Flow: the UI holds the context key(s), fetches GET /api/context/figma and
// sends the payload here. mapping.cjs turns it into a plan; this file creates
// or updates Variable collections (Primitives, Semantic) with light/dark
// modes, aliases from semantic to primitive variables, and text and effect
// styles. Re-running updates everything in place by name.
//
// code.js is generated: scripts/sync-figma-plugin.mjs = mapping.cjs + this file.

figma.showUI(__html__, { width: 400, height: 600, themeColors: true });

var PLUGIN_KEY = 'designlang';

figma.ui.onmessage = async function (msg) {
  try {
    if (msg.type === 'cancel') { figma.closePlugin(); return; }
    if (msg.type === 'storage-get') {
      var projects = (await figma.clientStorage.getAsync('projects')) || [];
      var last = (await figma.clientStorage.getAsync('lastSync')) || {};
      figma.ui.postMessage({ type: 'storage', projects: projects, lastSync: last });
      return;
    }
    if (msg.type === 'storage-set') {
      await figma.clientStorage.setAsync('projects', msg.projects || []);
      if (msg.lastSync) await figma.clientStorage.setAsync('lastSync', msg.lastSync);
      return;
    }
    if (msg.type === 'sync') {
      var plan = DesignlangMapping.planFromDto(msg.dto);
      if (!plan.collections.length) throw new Error('This snapshot has no tokens Figma can use.');
      var result = await applyPlan(plan, { removeStale: !!msg.removeStale });
      figma.notify('designlang: ' + DesignlangMapping.summarize(result));
      figma.ui.postMessage({ type: 'done', summary: DesignlangMapping.summarize(result), warnings: plan.warnings.concat(result.warnings), result: result });
      return;
    }
    if (msg.type === 'import') {
      var counts = legacyImport(msg.data);
      figma.ui.postMessage({ type: 'done', summary: 'Imported ' + counts.varCount + ' variables across ' + counts.colCount + ' collections.', warnings: [] });
    }
  } catch (err) {
    figma.ui.postMessage({ type: 'error', message: String(err && err.message ? err.message : err) });
  }
};

function sameValue(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

async function applyPlan(plan, opts) {
  var stats = { created: 0, updated: 0, removed: 0, textStyles: 0, effectStyles: 0, fontFallbacks: 0, warnings: [] };
  var existing = await figma.variables.getLocalVariableCollectionsAsync();
  var byPath = {};
  var pending = [];
  var skippedModes = {};
  var createdIds = {};

  for (var ci = 0; ci < plan.collections.length; ci++) {
    var c = plan.collections[ci];
    var col = existing.filter(function (x) { return x.name === c.name; })[0];
    if (!col) {
      col = figma.variables.createVariableCollection(c.name);
      col.renameMode(col.modes[0].modeId, plan.modes[0]);
    }
    // Make sure each planned mode exists. Figma's free plan has a single mode.
    for (var mi = 0; mi < plan.modes.length; mi++) {
      var modeName = plan.modes[mi];
      if (col.modes.some(function (m) { return m.name === modeName; })) continue;
      try { col.addMode(modeName); } catch (e) { skippedModes[modeName] = true; }
    }
    col.setPluginData(PLUGIN_KEY, 'owned');

    var have = {};
    for (var i = 0; i < col.variableIds.length; i++) {
      var ev = await figma.variables.getVariableByIdAsync(col.variableIds[i]);
      if (ev) have[ev.name] = ev;
    }
    var planned = {};
    for (var vi = 0; vi < c.variables.length; vi++) {
      var v = c.variables[vi];
      planned[v.name] = true;
      var fv = have[v.name];
      if (fv && fv.resolvedType !== v.type) { fv.remove(); fv = null; }
      if (!fv) { fv = figma.variables.createVariable(v.name, col, v.type); stats.created++; createdIds[fv.id] = true; }
      fv.setPluginData(PLUGIN_KEY, v.path);
      byPath[v.path] = fv;
      pending.push({ fv: fv, col: col, v: v });
    }
    if (opts.removeStale) {
      var stale = DesignlangMapping.staleNames(Object.keys(have), Object.keys(planned));
      stale.forEach(function (name) {
        if (have[name].getPluginData(PLUGIN_KEY)) { have[name].remove(); stats.removed++; }
      });
    }
  }

  // Values second, so an alias can point at any variable made above.
  pending.forEach(function (p) {
    var changed = !!createdIds[p.fv.id];
    plan.modes.forEach(function (modeName) {
      if (skippedModes[modeName]) return;
      var mode = p.col.modes.filter(function (m) { return m.name === modeName; })[0];
      var spec = p.v.values[modeName];
      if (!mode || !spec) return;
      var value;
      if (spec.kind === 'alias') {
        var target = byPath[spec.path];
        if (!target) return;
        value = { type: 'VARIABLE_ALIAS', id: target.id };
      } else {
        value = spec.value;
      }
      if (!sameValue(p.fv.valuesByMode[mode.modeId], value)) {
        p.fv.setValueForMode(mode.modeId, spec.kind === 'alias' ? figma.variables.createVariableAlias(byPath[spec.path]) : value);
        changed = true;
      }
    });
    if (changed && !createdIds[p.fv.id]) stats.updated++;
  });
  Object.keys(skippedModes).forEach(function (m) {
    stats.warnings.push('Your Figma plan allows one mode per collection, so the "' + m + '" values were skipped.');
  });

  // Text styles
  var textStyles = await figma.getLocalTextStylesAsync();
  for (var ti = 0; ti < plan.textStyles.length; ti++) {
    var t = plan.textStyles[ti];
    var font = await pickFont(t.fontFamily, t.fontStyle, stats);
    var ts = textStyles.filter(function (s) { return s.name === t.name; })[0] || figma.createTextStyle();
    ts.name = t.name;
    ts.fontName = font;
    ts.fontSize = t.fontSize;
    ts.lineHeight = t.lineHeight;
    if (t.letterSpacing) ts.letterSpacing = t.letterSpacing;
    stats.textStyles++;
  }

  // Effect styles
  var effectStyles = await figma.getLocalEffectStylesAsync();
  plan.effectStyles.forEach(function (e) {
    var es = effectStyles.filter(function (s) { return s.name === e.name; })[0] || figma.createEffectStyle();
    es.name = e.name;
    es.effects = e.effects;
    stats.effectStyles++;
  });

  return stats;
}

async function pickFont(family, style, stats) {
  var tries = [{ family: family, style: style }, { family: family, style: 'Regular' }];
  for (var i = 0; i < tries.length; i++) {
    try { await figma.loadFontAsync(tries[i]); return tries[i]; } catch (e) { /* not installed */ }
  }
  stats.fontFallbacks++;
  var fallback = { family: 'Inter', style: 'Regular' };
  await figma.loadFontAsync(fallback);
  return fallback;
}

// ---- the earlier "paste a *-figma-variables.json" import, unchanged ----

function legacyImport(data) {
  var collections = Array.isArray(data && data.collections) ? data.collections : [];
  if (collections.length === 0) throw new Error('No `collections` array found in payload.');
  var varCount = 0;
  var colCount = 0;
  collections.forEach(function (c) {
    var collection = figma.variables.createVariableCollection(c.name || 'designlang');
    colCount++;
    var modes = Array.isArray(c.modes) && c.modes.length > 0 ? c.modes : [{ name: 'Default', variables: c.variables || [] }];
    collection.renameMode(collection.modes[0].modeId, modes[0].name || 'Default');
    var modeIds = [collection.modes[0].modeId];
    for (var i = 1; i < modes.length; i++) modeIds.push(collection.addMode(modes[i].name || 'Mode ' + (i + 1)));
    var byName = {};
    modes.forEach(function (mode, m) {
      (Array.isArray(mode.variables) ? mode.variables : []).forEach(function (v) {
        if (!v || !v.name) return;
        var variable = byName[v.name];
        if (!variable) {
          variable = figma.variables.createVariable(v.name, collection, legacyType(v.type));
          byName[v.name] = variable;
          varCount++;
        }
        var value = legacyValue(v.type, v.value);
        if (value !== undefined) variable.setValueForMode(modeIds[m], value);
      });
    });
  });
  return { varCount: varCount, colCount: colCount };
}

function legacyType(t) {
  switch ((t || '').toLowerCase()) {
    case 'color': return 'COLOR';
    case 'number': case 'float': case 'size': case 'spacing': case 'radius': return 'FLOAT';
    case 'boolean': return 'BOOLEAN';
    default: return 'STRING';
  }
}

function legacyValue(type, v) {
  if (v === undefined || v === null) return undefined;
  var t = (type || '').toLowerCase();
  if (t === 'color') {
    if (typeof v === 'string') return DesignlangMapping.hexToRgba(v.length === 4 ? '#' + v.slice(1).split('').map(function (x) { return x + x; }).join('') : v) || undefined;
    if (typeof v === 'object' && 'r' in v) {
      var ch = function (c) { return typeof c !== 'number' ? 0 : c > 1 ? c / 255 : c; };
      return { r: ch(v.r), g: ch(v.g), b: ch(v.b), a: typeof v.a === 'number' ? (v.a > 1 ? v.a / 255 : v.a) : 1 };
    }
  }
  if (['number', 'float', 'size', 'spacing', 'radius'].indexOf(t) >= 0) {
    var n = typeof v === 'string' ? parseFloat(v) : v;
    return typeof n === 'number' && !isNaN(n) ? n : undefined;
  }
  if (t === 'boolean') return Boolean(v);
  return String(v);
}
