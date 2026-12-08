// "Copy prompt": every item in the library as a brief an AI coding agent can
// build it from. The brief is a specification, not the source: what the thing
// is and how it behaves (from the item's description and the comment at the
// head of its file), its public props (the exported types, with their
// comments), its settings and timing where it has them, the rules it keeps
// for accessibility and reduced motion, and a list of checks that say when
// it is done. Pure: the page builds it on the server and hands the text to a
// button.

import { fillTemplate, resolveFeel } from './motion-code.js';

const KIND = {
  section: { one: 'website section', stack: 'web' },
  ui: { one: 'UI component', stack: 'web' },
  fx: { one: 'animated effect', stack: 'web' },
  motion: { one: 'interface motion', stack: 'web' },
  app: { one: 'mobile app screen', stack: 'native' },
};

// The comment at the head of a file, as prose: how the thing works, in the
// words of whoever wrote it. The first lines (its name, where it came from)
// are left out.
export function headNote(src) {
  const lines = String(src || '').split('\n');
  const out = [];
  let started = false;
  for (const line of lines) {
    const t = line.trim();
    if (!started) {
      if (t.startsWith('//')) started = true;
      else if (t === '' || /^["']use client["'];?$/.test(t)) continue;
      else break;
    }
    if (!t.startsWith('//')) break;
    out.push(t.replace(/^\/\/\s?/, ''));
  }
  return out
    .filter((l, i) => !(i === 0 && /^designlang /i.test(l)))
    .filter((l) => !/^(Written for the library|Built on |Adapted from |Copyright|Permission is hereby|Licensed under|Changes:)/i.test(l))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Every exported type in a file, whole: the public shape of the component.
export function exportedTypes(src) {
  const text = String(src || '');
  const out = [];
  const start = /^export type [A-Z]\w*(?:<[^=]*>)? = /gm;
  let m;
  while ((m = start.exec(text))) {
    let depth = 0;
    let i = m.index + m[0].length;
    for (; i < text.length; i++) {
      const c = text[i];
      if (c === '{' || c === '(' || c === '<' || c === '[') depth += 1;
      else if (c === '}' || c === ')' || c === ']') depth -= 1;
      else if (c === '>' && text[i - 1] !== '=') depth -= 1;
      else if (c === '\n' && depth <= 0 && !/^\s*[|&]/.test(text.slice(i + 1, i + 40))) break;
    }
    const block = text.slice(m.index, i).trim();
    if (block.length < 4000) out.push(block);
  }
  return out;
}

// The names a file exports that a caller uses: components, hooks and values,
// not types.
export function exportsOf(src) {
  const text = String(src || '');
  const names = new Set();
  for (const m of text.matchAll(/^export (?:default )?(?:async )?(?:function|const|let|class) ([A-Za-z_]\w*)/gm)) names.add(m[1]);
  for (const m of text.matchAll(/^export \{([^}]+)\}/gm)) {
    for (const part of m[1].split(',')) {
      const t = part.trim();
      if (!t || t.startsWith('type ')) continue;
      names.add(t.split(/\s+as\s+/).pop().trim());
    }
  }
  return [...names];
}

// The packages a file imports, besides React and its own files.
export function packagesOf(src) {
  const out = new Set();
  for (const m of String(src || '').matchAll(/from\s+["']([^"']+)["']/g)) {
    const p = m[1];
    if (p.startsWith('.') || p.startsWith('@/') || p === 'react' || p.startsWith('react/') || p === 'react-dom') continue;
    out.add(p.startsWith('@') ? p.split('/').slice(0, 2).join('/') : p.split('/')[0]);
  }
  return [...out];
}

const TOKENS = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'destructive-foreground', 'border', 'input', 'ring', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];

// The theme colours a file actually reads, as Tailwind classes or variables.
export function tokensOf(src) {
  const text = String(src || '');
  const used = new Set();
  const re = /(?:^|[\s"'`:(\[!-])(?:bg|text|border(?:-[trblxy])?|ring|ring-offset|fill|stroke|from|via|to|outline|shadow|decoration|divide|placeholder|caret|accent)-([a-z]+(?:-[a-z0-9]+)*)(?:\/\d+)?/g;
  for (const m of text.matchAll(re)) if (TOKENS.includes(m[1])) used.add(m[1]);
  for (const m of text.matchAll(/var\(--(?:color-)?([a-z]+(?:-[a-z0-9]+)*)\)/g)) if (TOKENS.includes(m[1])) used.add(m[1]);
  return TOKENS.filter((t) => used.has(t));
}

// The props of each exported component, for the Props table: from its
// exported XProps type (name, type, whether optional, the doc comment) and
// the defaults in its signature. `base` is what else it takes, such as every
// prop of a <button>.
export function propsOf(src) {
  const text = String(src || '');
  const given = {};
  for (const [name, { type, values }] of Object.entries(signatureDefaults(text))) {
    for (const [k, v] of Object.entries(values)) given[`${type || `${name}Props`}.${k}`] = v;
  }
  const out = [];
  for (const block of exportedTypes(text)) {
    const head = /^export type (\w+Props)(?:<[^=]*>)? = ([\s\S]*)$/.exec(block);
    if (!head) continue;
    const [, name, body] = head;
    let open = -1;
    for (let i = 0, depth = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '{' && depth === 0) open = i;
      if ('{[(<'.includes(c)) depth += 1;
      else if ('}])'.includes(c) || (c === '>' && body[i - 1] !== '=')) depth -= 1;
    }
    const base = (open >= 0 ? body.slice(0, open) : body).replace(/&\s*$/, '').replace(/\s+/g, ' ').trim();
    const rows = [];
    if (open >= 0) {
      let depth = 0;
      let cur = '';
      let doc = '';
      for (let i = open + 1; i < body.length; i++) {
        const c = body[i];
        if (depth === 0 && c === '/' && body[i + 1] === '*') {
          const end = body.indexOf('*/', i);
          doc = body.slice(i + 2, end).replace(/^\*+/, '').replace(/^\s*\*\s?/gm, '').replace(/\s+/g, ' ').trim();
          i = end + 1;
          continue;
        }
        if (depth === 0 && c === '/' && body[i + 1] === '/') { const end = body.indexOf('\n', i); doc = body.slice(i + 2, end).trim(); i = end; continue; }
        if ('{[(<'.includes(c) && !(c === '<' && body[i - 1] === ' ' && body[i + 1] === '=')) depth += 1;
        else if ('}])'.includes(c) || (c === '>' && body[i - 1] !== '=')) { if (depth === 0) break; depth -= 1; }
        if ((c === '\n' || c === ';') && depth === 0) {
          const m = /^\s*(?:readonly\s+)?["']?(\w+)["']?(\?)?\s*:\s*([\s\S]+?)\s*$/.exec(cur);
          if (m) { rows.push({ prop: m[1], optional: Boolean(m[2]), type: m[3].replace(/\s+/g, ' ').replace(/[;,]$/, ''), doc, def: given[`${name}.${m[1]}`] ?? null }); doc = ''; }
          cur = '';
          continue;
        }
        cur += c;
      }
      const m = /^\s*(?:readonly\s+)?["']?(\w+)["']?(\?)?\s*:\s*([\s\S]+?)\s*$/.exec(cur);
      if (m) rows.push({ prop: m[1], optional: Boolean(m[2]), type: m[3].replace(/\s+/g, ' ').replace(/[;,]$/, ''), doc, def: given[`${name}.${m[1]}`] ?? null });
    }
    out.push({ name, component: name.replace(/Props$/, ''), base: open >= 0 ? base : body.replace(/\s+/g, ' ').trim(), rows: rows.map((r) => ({ ...r, type: resolveKeys(r.type, text) })) });
  }
  return out;
}

// The defaults in each exported component's signature: { [component]: { type, values: { prop: source } } }.
export function signatureDefaults(src) {
  const out = {};
  for (const m of String(src || '').matchAll(/^export function ([A-Z]\w*)\(\{([\s\S]*?)\}\s*:\s*(\w+)?/gm)) {
    const pairs = [];
    let depth = 0;
    let cur = '';
    let quote = '';
    for (const c of m[2]) {
      if (quote) { if (c === quote) quote = ''; cur += c; continue; }
      if (c === '"' || c === "'" || c === '`') quote = c;
      else if ('{[('.includes(c)) depth += 1;
      else if ('}])'.includes(c)) depth -= 1;
      if (c === ',' && depth === 0) { pairs.push(cur); cur = ''; } else cur += c;
    }
    pairs.push(cur);
    const values = {};
    for (const x of pairs) {
      const d = /^\s*(\w+)\s*=\s*([\s\S]+?)\s*$/.exec(x);
      if (d) values[d[1]] = d[2].replace(/\s+/g, ' ');
    }
    out[m[1]] = { type: m[3] || null, values };
  }
  return out;
}

// The defaults each exported component gives its props, from its signature.
export function defaultsOf(src) {
  const out = [];
  for (const [name, { values }] of Object.entries(signatureDefaults(src))) {
    const set = Object.entries(values).map(([k, v]) => `${k} = ${v}`).filter((x) => x.length < 90);
    if (set.length) out.push(`- \`${name}\`: ${set.map((x) => `\`${x}\``).join(', ')}`);
  }
  return out;
}

// The keys of an object literal in a file, each with the doc comment above it.
export function keysOf(src, name) {
  const text = String(src || '');
  const at = text.search(new RegExp(`(?:const|let) ${name}\\b[^=]*=\\s*\\{`));
  if (at < 0) return [];
  let i = text.indexOf('{', at) + 1;
  let depth = 1;
  let quote = '';
  let line = true;
  let doc = '';
  const keys = [];
  for (; i < text.length && depth > 0; i++) {
    const c = text[i];
    if (quote) { if (c === quote && text[i - 1] !== '\\') quote = ''; continue; }
    if (depth === 1 && line && !/\s/.test(c)) {
      line = false;
      const rest = text.slice(i, i + 400);
      const comment = /^\/\*\*?([\s\S]*?)\*\//.exec(rest) || /^\/\/(.*)/.exec(rest);
      if (comment) {
        doc = comment[1].replace(/^\s*\*\s?/gm, '').replace(/\s+/g, ' ').trim();
        i += comment[0].length - 1;
        line = true;
        continue;
      }
      const m = /^(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*:/.exec(rest);
      if (m) { keys.push({ key: m[1] || m[2] || m[3], doc }); doc = ''; }
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{' || c === '[' || c === '(') depth += 1;
    else if (c === '}' || c === ']' || c === ')') depth -= 1;
    else if (c === '\n') line = true;
  }
  return keys;
}

// `keyof typeof looks` says nothing to someone without the file: spelled out
// as the keys of that object.
export function resolveKeys(types, src) {
  return types.replace(/keyof typeof (\w+)/g, (all, name) => {
    const keys = keysOf(src, name);
    return keys.length ? keys.map((k) => JSON.stringify(k.key)).join(' | ') : all;
  });
}

// What each of those keys means, where the file says.
export function keyNotes(types, src) {
  const out = [];
  for (const [, name] of types.join('\n').matchAll(/keyof typeof (\w+)/g)) {
    for (const k of keysOf(src, name)) if (k.doc) out.push(`- \`${JSON.stringify(k.key)}\`: ${k.doc}`);
  }
  return [...new Set(out)];
}

// What the item says about itself, without what the summary already said.
export function newSentences(note, summary) {
  const words = (x) => new Set(x.toLowerCase().match(/[a-z0-9]+/g) || []);
  const said = String(summary || '').split(/(?<=[.!?])\s+/).map(words);
  return String(note || '').split(/(?<=[.!?])\s+/).filter((sentence) => {
    const w = words(sentence);
    if (!w.size) return false;
    return !said.some((x) => [...w].filter((y) => x.has(y)).length / w.size > 0.7);
  }).join(' ');
}

// How the demo uses each part: its opening tags with their props, simple
// values kept and anything longer shown as {…}. A shape, not the source.
export function usesOf(demo, names) {
  const text = String(demo || '');
  const out = [];
  for (const name of names) {
    const seen = new Set();
    const re = new RegExp(`<${name}(?=[\\s/>])`, 'g');
    let m;
    while ((m = re.exec(text)) && seen.size < 3) {
      let i = m.index + m[0].length;
      let depth = 0;
      let quote = '';
      for (; i < text.length; i++) {
        const c = text[i];
        if (quote) { if (c === quote) quote = ''; continue; }
        if (c === '"' || c === "'" || c === '`') { if (depth === 0 || c === '`') quote = c; continue; }
        if (c === '{') depth += 1;
        else if (c === '}') depth -= 1;
        else if (c === '>' && depth === 0) break;
      }
      const raw = text.slice(m.index, i + 1);
      const tag = raw
        .replace(/=\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (all, x) => (/^\s*(?:-?[\d.]+|true|false|null|"[^"]{0,30}"|'[^']{0,30}'|[\w.]{1,24})\s*$/.test(x) ? `={${x.trim()}}` : '={…}'))
        .replace(/\s+/g, ' ')
        .replace(/ \/>$/, ' />');
      const shape = (tag.match(/\s([\w-]+)(?==|\s|\/?>)/g) || []).join(',');
      if (seen.has(shape)) continue;
      seen.add(shape);
      out.push(tag.length > 220 ? `${tag.slice(0, 217)}…>` : tag);
    }
  }
  return out.slice(0, 14);
}

const controlLine = (c) => {
  const range = c.type === 'range' ? `a number from ${c.min} to ${c.max} in steps of ${c.step}` : c.type === 'select' ? `one of ${c.options.slice(0, 8).map((o) => JSON.stringify(o.value)).join(', ')}${c.options.length > 8 ? ', or any other valid value' : ''}` : c.type === 'toggle' ? 'true or false' : c.type === 'colour' ? 'a CSS colour, by default a theme variable' : 'text';
  return `- \`${c.prop}\` (${c.label}): ${range}. Default ${JSON.stringify(c.default)}.`;
};

const TRIGGER = { click: 'a press or click', hover: 'pointing at it, and equally by keyboard focus', press: 'holding it down', drag: 'dragging', scroll: 'scrolling', key: 'a key', auto: 'nothing: it runs while it is shown', load: 'arriving on the page' };

/** The brief for one item. `src` is the text of its component file; `more`
 * may carry its demo's source, its install command and the file it installs to. */
export function promptFor(item, src = '', more = {}) {
  const kind = KIND[item.kind] || KIND.ui;
  const native = kind.stack === 'native';
  const note = newSentences(headNote(src), item.summary);
  const rawTypes = exportedTypes(src);
  const types = rawTypes.map((t) => resolveKeys(t, src));
  const variants = keyNotes(rawTypes, src);
  const names = exportsOf(src);
  const parts = names.length ? names : [item.component];
  const packages = packagesOf(src).filter((x) => !(native && ['react-native', 'nativewind'].includes(x)));
  const tokens = tokensOf(src);
  const uses = usesOf(more.demo, parts.filter((n) => /^[A-Z]/.test(n)));
  const p = [];
  const add = (...lines) => p.push(...lines);

  add(`Build a ${native ? 'React Native' : 'React'} ${kind.one} called \`${item.component}\`: "${item.name}".`, '');
  add('Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.', '');
  if (more.install) {
    add('## Quickest route', '', `If the project already uses shadcn/ui${native ? ' with NativeWind' : ''}, the finished original is one command away:`, '', '```bash', more.install, '```', '', `It writes \`${more.file}\`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.`, '');
  }

  add('## What it is', '', item.summary, '');
  if (note) add('## How it works', '', note, '');

  add('## Stack and conventions', '');
  if (native) {
    add('- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).');
    if (item.svg) add('- `react-native-svg` for the drawn parts. No other packages.');
    else add('- No other packages.');
    add('- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.');
  } else {
    add(parts.length > 1 ? '- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.' : '- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.');
    add(item.client ? '- It is a client component: the file starts with `"use client"`.' : '- It is a server component: it sends no script. Do not add state or effects.');
    if (item.radix) add('- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.');
    else if (item.kind === 'ui' || item.kind === 'section') add('- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.');
    const deps = (item.deps || []).filter(Boolean);
    if (item.kind === 'fx') add(deps.length ? `- It may use ${deps.map((d) => `\`${d}\``).join(', ')}. No other packages.` : '- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.');
    if (item.kind === 'motion') add('- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.');
  }
  if (packages.length && item.kind !== 'fx') add(`- Packages it imports: ${packages.map((d) => `\`${d}\``).join(', ')}. Nothing else.`);
  add(`- The file exports ${parts.map((n) => `\`${n}\``).join(', ')}${parts.length > 1 ? ', used together as shown under "How it is used"' : ''}.`);
  add(`- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (\`bg-primary\`, \`text-muted-foreground\`, \`border-border\`). ${tokens.length ? `The original reads ${tokens.map((t) => `\`${t}\``).join(', ')}.` : 'The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it.'} It must look right in a light theme and a dark one.`);
  add('- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.', '');

  if (types.length) {
    add('## Props', '', 'Keep this public shape, including the names and the defaults the comments give:', '', '```ts', types.join('\n\n'), '```', '');
    if (variants.length) add('What the named options look like:', '', ...variants, '');
    const given = defaultsOf(src);
    if (given.length) add('Defaults, when a prop is left out:', '', ...given, '');
  }

  if (item.controls?.length) {
    add('## Settings', '', 'Each of these is a prop, with this range and default:', '', ...item.controls.map(controlLine), '');
  }

  if (item.kind === 'motion') {
    const defaults = Object.fromEntries(item.controls.map((c) => [c.prop, c.default]));
    const feel = resolveFeel(item.feel, defaults);
    add('## The feel, in numbers', '', `It is set off by ${TRIGGER[item.trigger] || item.trigger}. Hold to these values; they are the point of the piece.`, '');
    for (const part of feel) {
      const timing = part.kind === 'spring' ? `a spring with stiffness ${part.stiffness} and damping ${part.damping}${part.mass && part.mass !== 1 ? `, mass ${part.mass}` : ''}` : part.unit === 'scroll' ? `tied to the scroll position, not to time, mapped with \`${part.easing}\`` : `${part.duration}ms with \`${part.easing}\``;
      add(`- **${part.label}**: ${timing}.${part.from ? ` Starts from: ${part.from}.` : ''} Why: ${part.authority}.`);
    }
    add('');
    if (item.code?.css) add('The same timing, written as CSS, for reference:', '', '```css', fillTemplate(item.code.css, defaults), '```', '');
    add('## Motion rules', '');
    add(item.layout ? '- This one is about layout, so it may animate size; keep everything else to transform, opacity, filter and clip-path.' : '- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.');
    if (item.reversible) add('- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.');
    add(item.trigger === 'load' || item.trigger === 'auto' ? '- It plays when it arrives; nothing else on the page moves by itself.' : '- Nothing moves on first paint. It moves only when the person acts.');
    add('- Leaving is never slower than arriving.');
    add('- An animation never moves keyboard focus.', '');
    add('## With reduced motion', '', `When the person has asked for less motion (\`prefers-reduced-motion: reduce\`): ${item.reduced}`, '');
  } else if (item.kind === 'fx') {
    add('## Motion rules', '', '- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.', '- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.', '- It never moves keyboard focus and never blocks the content it decorates.', '');
  }

  if (uses.length) {
    add('## How it is used', '', `The demo composes it like this (props as written; \`{…}\` stands for content, icons or handlers):`, '', '```tsx', ...uses, '```', '');
  }

  add(native ? '## Screen readers and touch' : '## Keyboard and screen readers', '', item.access, '');

  add('## Done when', '');
  add(`- The file exports ${parts.map((n) => `\`${n}\``).join(', ')} and its types, with the props above.`);
  add('- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.');
  if (!native) add('- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.');
  if (!native) add('- Everything a pointer can do, the keyboard can do, with a visible focus ring.');
  if (item.kind === 'motion' || item.kind === 'fx') add('- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.');
  add('- No literal colours, no new dependencies beyond those named, no leftover console output.', '');
  add(uses.length ? 'Then show it in use the way "How it is used" does, with believable content.' : 'Then show a short example of it in use, with believable content.');
  return p.join('\n').replace(/—/g, ',');
}
