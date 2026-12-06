// The mobile app screens: the fourth part of the library. Each is a React
// Native screen styled with NativeWind class names, in registry/mobile, with
// a demo in registry/mobile/demos and a description in registry/mobile/meta
// that names its group. They read the same theme variables as everything
// else, so a fitting made for a website fits the app too. The previews run
// in a browser through the stand-ins in registry/preview/shims.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const DIR = join(WEB, 'registry/mobile');

export const APP_KIT = 'registry/mobile/lib/icons.tsx';
export const APP_GROUP_NAMES = ['Onboarding and sign in', 'Home', 'Lists and search', 'Detail', 'Shopping and payments', 'Messaging', 'Profile and settings', 'States'];

// What a screen may import, and class names that do not work on a phone.
export const APP_IMPORTS = ['react', 'react-native', 'react-native-svg', 'nativewind'];
const TOKEN = '(?:background|foreground|card|card-foreground|popover|primary|primary-foreground|secondary|secondary-foreground|muted|muted-foreground|accent|accent-foreground|border|input|ring)';
export const APP_BAD_CLASSES = [
  [/(?<![\w-])(?:hover|focus-visible|focus-within|group-hover|peer-[\w-]+|first|last|odd|even|sm|md|lg|xl|2xl|dark|motion-safe|motion-reduce|before|after):/, 'a variant React Native does not have'],
  [/(?<![\w-])(?:grid|inline|inline-flex|inline-block|block|fixed|sticky|table|contents)(?![\w-])/, 'a display or position React Native does not have'],
  [/(?<![\w-])(?:grid-cols|col-span|backdrop|bg-gradient|bg-linear|from|via|to|transition|animate|duration|ease|cursor|select|ring|outline|divide|space-[xy]|truncate|line-clamp|blur|filter|float|clear|columns|break|whitespace|list|decoration|underline-offset|scroll|snap|touch|will-change|content|object)(?:-[\w\[\]./%-]+)?(?![\w-])/, 'a utility that does not work in React Native'],
  [new RegExp(`(?<![\\w-])(?:bg|text|border|stroke|fill)-${TOKEN}/\\d+`), 'an opacity on a theme colour (use a token such as bg-muted, or opacity-50)'],
  [/(?<![\w-])rounded(?:-[trblse]{1,2})?-(?:sm|md|xl)(?![\w-])/, 'a corner size computed from the theme (use rounded-lg, rounded-2xl, rounded-3xl or rounded-[14px])'],
  [/\b\d+(?:vh|vw|svh|dvh)\b|(?<![\w-])(?:h|w|min-h|max-h)-screen(?![\w-])/, 'a viewport unit'],
];

// The class names in a file: whole attributes, and inside an expression only
// the quoted pieces (so a variable called `selected` is not read as a class).
const classStrings = (src) => [...src.matchAll(/(?:className|contentContainerClassName)=(?:"([^"]*)"|\{((?:[^{}]|\{[^{}]*\})*)\})/g)].flatMap((m) => (m[1] !== undefined ? [m[1]] : [...m[2].matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map((q) => (q[1] ?? q[2] ?? q[3]).replace(/\$\{[^}]*\}/g, ' '))));

// The reasons a screen file would not run on a phone, if any.
export function checkScreen(id, src) {
  const demo = /\/demos\//.test(id);
  const problems = [];
  for (const m of src.matchAll(/from "([^"]+)"/g)) if (!APP_IMPORTS.includes(m[1]) && !/^\.\.?\/(?:lib\/)?[\w-]+$/.test(m[1]) && !(demo && m[1] === '../../preview/photos')) problems.push(`imports ${m[1]}`);
  // A photograph is demo content: the screen takes its address as a prop.
  if (!demo && /library-img|\.webp|\.jpg|\.png|https?:\/\//.test(src)) problems.push('names an image file or a web address (take it as a prop; the demo passes it)');
  const tag = src.match(/<(div|span|p|button|input|img|svg|path|a|ul|li|h[1-6]|section|label|form)[\s>/]/);
  if (tag) problems.push(`uses the browser element <${tag[1]}>`);
  if (/\b(?:window|document|navigator|localStorage)\./.test(src)) problems.push('uses a browser global');
  for (const cls of classStrings(src)) for (const [re, why] of APP_BAD_CLASSES) { const hit = cls.match(re); if (hit) problems.push(`"${hit[0]}": ${why}`); }
  // Accent-coloured words are unreadable in some themes; an Icon may be accent-coloured.
  if (/<Text\b[^>]*className=(?:"|\{`)[^"`]*(?<![\w-])text-primary(?![\w-])/.test(src)) problems.push('text-primary on a Text (use text-foreground, with underline for a link)');
  return [...new Set(problems)].map((p) => `${id}: ${p}`);
}

const item = (id) => {
  const m = JSON.parse(readFileSync(join(DIR, 'meta', `${id}.json`), 'utf8'));
  const file = `registry/mobile/${id}.tsx`;
  const src = readFileSync(join(WEB, file), 'utf8');
  // The address carries "mobile-", so a screen can share a name with a web component.
  return { slug: `mobile-${id}`, id, name: m.name, component: m.component, client: true, summary: m.summary, access: m.access, group: m.group, kind: 'app', file, demo: `registry/mobile/demos/${id}.tsx`, kit: /from "\.\/lib\/icons"/.test(src), svg: /react-native-svg|\.\/lib\/icons/.test(src) };
};

const ids = existsSync(join(DIR, 'meta')) ? readdirSync(join(DIR, 'meta')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).filter((id) => existsSync(join(DIR, `${id}.tsx`)) && existsSync(join(DIR, 'demos', `${id}.tsx`))).sort() : [];
const all = ids.map(item).sort((a, b) => a.name.localeCompare(b.name));
export const APP_GROUPS = APP_GROUP_NAMES.map((group) => ({ group, items: all.filter((s) => s.group === group) }));
export const APP_ITEMS = APP_GROUPS.flatMap((g) => g.items);
export const APP_COUNT = APP_ITEMS.length;
