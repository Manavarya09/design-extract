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

const controlLine = (c) => {
  const range = c.type === 'range' ? `a number from ${c.min} to ${c.max} in steps of ${c.step}` : c.type === 'select' ? `one of ${c.options.slice(0, 8).map((o) => JSON.stringify(o.value)).join(', ')}${c.options.length > 8 ? ', or any other valid value' : ''}` : c.type === 'toggle' ? 'true or false' : c.type === 'colour' ? 'a CSS colour, by default a theme variable' : 'text';
  return `- \`${c.prop}\` (${c.label}): ${range}. Default ${JSON.stringify(c.default)}.`;
};

const TRIGGER = { click: 'a press or click', hover: 'pointing at it, and equally by keyboard focus', press: 'holding it down', drag: 'dragging', scroll: 'scrolling', key: 'a key', auto: 'nothing: it runs while it is shown', load: 'arriving on the page' };

/** The brief for one item. `src` is the text of its component file. */
export function promptFor(item, src = '') {
  const kind = KIND[item.kind] || KIND.ui;
  const native = kind.stack === 'native';
  const note = headNote(src);
  const types = exportedTypes(src);
  const p = [];
  const add = (...lines) => p.push(...lines);

  add(`Build a ${native ? 'React Native' : 'React'} ${kind.one} called \`${item.component}\`: "${item.name}".`, '');
  add('Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.', '');

  add('## What it is', '', item.summary, '');
  if (note) add('## How it works', '', note, '');

  add('## Stack and conventions', '');
  if (native) {
    add('- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).');
    if (item.svg) add('- `react-native-svg` for the drawn parts. No other packages.');
    else add('- No other packages.');
    add('- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.');
  } else {
    add('- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.');
    add(item.client ? '- It is a client component: the file starts with `"use client"`.' : '- It is a server component: it sends no script. Do not add state or effects.');
    if (item.radix) add('- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.');
    else if (item.kind === 'ui' || item.kind === 'section') add('- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.');
    const deps = (item.deps || []).filter(Boolean);
    if (item.kind === 'fx') add(deps.length ? `- It may use ${deps.map((d) => `\`${d}\``).join(', ')}. No other packages.` : '- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.');
    if (item.kind === 'motion') add('- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.');
  }
  add('- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.');
  add('- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.', '');

  if (types.length) {
    add('## Props', '', 'Keep this public shape, including the names and the defaults the comments give:', '', '```ts', types.join('\n\n'), '```', '');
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

  add(native ? '## Screen readers and touch' : '## Keyboard and screen readers', '', item.access, '');

  add('## Done when', '');
  add(`- The file exports \`${item.component}\` and nothing else that a caller needs to know about, besides its types.`);
  add('- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.');
  if (!native) add('- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.');
  if (!native) add('- Everything a pointer can do, the keyboard can do, with a visible focus ring.');
  if (item.kind === 'motion' || item.kind === 'fx') add('- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.');
  add('- No literal colours, no new dependencies beyond those named, no leftover console output.', '');
  add('Then show a short example of it in use, with believable content.');
  return p.join('\n').replace(/—/g, ',');
}
