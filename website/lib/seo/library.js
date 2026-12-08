// Search and answer-engine facts for the component library: the JSON-LD of
// /library and of each item's page, the sound pages' routes, and the words
// titles and descriptions are built from. Pure (apart from reading the sound
// meta files), so it is tested.
//
// Sounds are not in ALL_ITEMS (that list is for things you look at). Their
// facts are read here straight from registry/sounds/meta/*.json, so the
// sitemap and llms.txt list them on any checkout that has them, and on one
// that does not they are simply absent.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_URL } from '../../app/seo-config.js';
import { breadcrumbLd } from '../marketing/schema.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const REPO = 'https://github.com/Manavarya09/design-extract';
const ORG_ID = `${SITE_URL}/#org`;
export const LIBRARY_ID = `${SITE_URL}/library#collection`;

// The sound groups in the order the gallery shows them.
const SOUND_GROUP_ORDER = ['Taps and clicks', 'Toggles and controls', 'Feedback', 'Notifications', 'Transitions', 'Moments'];

/** The sounds, from their meta files: id, slug (sounds/<id>), name, group,
 * summary, use and file. Empty when the checkout has no sounds. */
export function librarySounds(web = WEB) {
  const dir = join(web, 'registry', 'sounds', 'meta');
  if (!existsSync(dir)) return [];
  const out = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let m;
    try { m = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
    if (!m?.name || !m?.summary) continue;
    const id = f.replace(/\.json$/, '');
    out.push({ id, slug: `sounds/${id}`, kind: 'sound', name: m.name, group: m.group, summary: m.summary, use: m.use, avoid: m.avoid, no: typeof m.no === 'number' ? m.no : 999, file: `registry/sounds/meta/${f}`, recipe: `registry/sounds/${id}.ts` });
  }
  const g = (s) => { const i = SOUND_GROUP_ORDER.indexOf(s.group); return i === -1 ? 99 : i; };
  return out.sort((a, b) => g(a) - g(b) || a.no - b.no);
}

// How each kind is named on its page, in its title and in JSON-LD.
export const KIND_WORDS = {
  section: { one: 'website section', tab: 'Components', tabHash: 'ui', platform: 'React, Tailwind CSS 4, shadcn/ui', lang: 'TypeScript (TSX)' },
  ui: { one: 'UI component', tab: 'Components', tabHash: 'ui', platform: 'React, Tailwind CSS 4, shadcn/ui', lang: 'TypeScript (TSX)' },
  fx: { one: 'animated effect', tab: 'Effects', tabHash: 'fx', platform: 'React, Tailwind CSS 4', lang: 'TypeScript (TSX)' },
  motion: { one: 'interface motion', tab: 'Motion', tabHash: 'motion', platform: 'React, CSS, Motion', lang: 'TypeScript (TSX)' },
  app: { one: 'React Native screen', tab: 'Mobile', tabHash: 'app', platform: 'React Native, NativeWind', lang: 'TypeScript (TSX)' },
  sound: { one: 'interface sound', tab: 'Sounds', tabHash: 'sound', platform: 'Web Audio API (browser)', lang: 'TypeScript' },
  gradient: { one: 'CSS gradient', tab: 'Gradients', tabHash: 'gradient', platform: 'CSS, React, Tailwind CSS 4', lang: 'CSS and TypeScript (TSX)' },
};

export const itemUrl = (slug) => `${SITE_URL}/library/${slug}`;
export const installOf = (slug) => `npx shadcn@latest add ${SITE_URL}/r/${slug.replace(/^sounds\//, 'sound-').replace(/^gradients\//, 'gradient-')}.json`;

// One library item's page: the page, the source code it offers, and its
// crumbs. `item` is a catalog item or a sound from librarySounds() (with
// kind 'sound'). Free, so no offers; no ratings.
// `published` false (an effect held back from the registry): the page only,
// with no source-code claim.
export function libraryItemLd(item, { published = true } = {}) {
  const kind = item.kind === 'sound' || String(item.slug).startsWith('sounds/') ? 'sound' : item.kind;
  const w = KIND_WORDS[kind] || KIND_WORDS.ui;
  const url = itemUrl(item.slug);
  const licence = item.source?.licence === 'MIT' || !item.source ? 'https://opensource.org/licenses/MIT' : item.source.licence;
  const code = {
    '@type': 'SoftwareSourceCode',
    '@id': `${url}#code`,
    name: item.name,
    description: item.summary,
    url,
    codeRepository: REPO,
    programmingLanguage: w.lang,
    runtimePlatform: w.platform,
    license: licence,
    isAccessibleForFree: true,
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isPartOf: { '@id': LIBRARY_ID },
    keywords: [w.one, item.group, 'free', 'shadcn registry', 'open source'].filter(Boolean).join(', '),
    ...(item.source?.url ? { isBasedOn: item.source.url } : {}),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: `${item.name}: ${w.one}`, description: item.summary, inLanguage: 'en', isPartOf: { '@id': LIBRARY_ID }, ...(published ? { mainEntity: { '@id': `${url}#code` } } : {}) },
      ...(published ? [code] : []),
      breadcrumbLd([['designlang', '/'], ['Library', '/library'], [item.name, `/library/${item.slug}`]]),
    ],
  };
}

// /library: a collection page listing every item (and every sound, when the
// checkout has them) in gallery order.
export function libraryCollectionLd({ items, sounds = [], description }) {
  const all = [...items, ...sounds];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': LIBRARY_ID,
        url: `${SITE_URL}/library`,
        name: 'designlang component library',
        description,
        inLanguage: 'en',
        isAccessibleForFree: true,
        license: 'https://opensource.org/licenses/MIT',
        publisher: { '@id': ORG_ID },
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: all.length,
          itemListElement: all.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: itemUrl(s.slug), name: s.name })),
        },
      },
      breadcrumbLd([['designlang', '/'], ['Library', '/library']]),
    ],
  };
}

// Search-length title and description for an item page. Titles stay at or
// under 60 characters where the name allows; descriptions under 160.
// Built as "{core} | designlang"; over 60 characters the suffix goes, then
// the core shortens to the name and the kind. Each kind uses the noun people
// search with ("animation", not "interface motion").
export function itemTitle(item) {
  const kind = item.kind === 'sound' || String(item.slug).startsWith('sounds/') ? 'sound' : item.kind;
  const name = item.name;
  const anim = /animation$/i.test(name) ? name : `${name} animation`;
  const cores = {
    section: [`${name}: free React and Tailwind section`, `${name}: React section`],
    ui: [`${name}: free React and shadcn/ui component`, `${name}: free React component`, `${name}: React component`],
    fx: [`${name}: free animated React effect`, `${name}: React effect`],
    motion: [`${anim}: free CSS and Motion code`, `${anim}, free`, anim],
    app: [`${name}: free React Native screen`, `${name}: React Native screen`],
    sound: [`${name}: free UI sound, Web Audio code`, `${name}: free UI sound`],
    gradient: item.render === 'webgl' ? [`${name}: free WebGL gradient for React`, `${name}: free WebGL gradient`, `${name} gradient`] : [`${name}: free CSS gradient, customisable`, `${name}: free CSS gradient`, `${name} gradient`],
  }[kind] || [`${name}: free React component`];
  for (const c of cores) if (`${c} | designlang`.length <= 60) return `${c} | designlang`;
  for (const c of cores) if (c.length <= 60) return c;
  return name.slice(0, 60);
}

const cut = (text, max) => {
  if (text.length <= max) return text;
  const s = text.slice(0, max - 1);
  return `${s.slice(0, s.lastIndexOf(' '))}…`;
};

export function itemDescription(item) {
  const after = {
    section: 'Free React and Tailwind section; install it with one shadcn command.',
    ui: 'Free React and Tailwind component; install it with one shadcn command.',
    fx: 'Free React effect; change it live, then install with one shadcn command.',
    motion: 'Free; copy it as CSS or for Motion, or install with one shadcn command.',
    app: 'Free React Native screen with NativeWind; install with one shadcn command.',
    sound: 'Free, made live with the Web Audio API, no audio file. One shadcn command.',
    gradient: 'Free; change every colour, then copy CSS, Tailwind or React.',
    webgl: 'Free live WebGL shader; change every colour, then copy the React component.',
  }[item.render === 'webgl' ? 'webgl' : item.kind === 'sound' ? 'sound' : item.kind] || 'Free; install it with one shadcn command.';
  const room = 155 - after.length - 1;
  return `${cut(item.summary, room)} ${after}`;
}

// ---------- links between kinds ----------
// Which sounds suit which controls, by a word in the item's slug. Used for the
// "Sounds that fit" line on an item's page and, the other way, for the items
// a sound's page can point to. Only sounds the checkout has are returned.
const SOUND_FIT = [
  [['button', 'press', 'fill', 'hold', 'roll'], ['tap', 'press']],
  [['switch', 'toggle'], ['toggle-on', 'toggle-off', 'clack']],
  [['checkbox', 'check'], ['check']],
  [['radio', 'segmented', 'select', 'combobox', 'dropdown', 'date'], ['select', 'tick']],
  [['slider'], ['slider']],
  [['dialog', 'drawer', 'sheet', 'popover', 'lightbox', 'overlay', 'palette', 'hover'], ['open', 'close']],
  [['toast', 'notification', 'banner', 'inline', 'message'], ['notification', 'info']],
  [['error', 'shake'], ['error']],
  [['success', 'confirmed', 'complete'], ['success', 'complete']],
  [['copy'], ['copy']],
  [['input', 'otp', 'kbd', 'textarea', 'prompt', 'label'], ['key']],
  [['swipe', 'throw'], ['swipe', 'whoosh']],
  [['insert', 'add', 'pull'], ['pop']],
  [['remove', 'trash'], ['trash']],
  [['upload'], ['drop']],
  [['progress', 'steps', 'step', 'onboarding'], ['complete']],
  [['thread', 'streaming'], ['message', 'sent']],
  [['tabs', 'tab', 'nav', 'pagination'], ['tick']],
  [['sign'], ['unlock']],
];

const words = (slug) => String(slug).replace(/^motion-/, '').split('-');

/** Sounds (from `sounds`, as librarySounds() gives them) that suit `item`. */
export function soundsFor(item, sounds) {
  if (!sounds.length || item.kind === 'fx' || item.kind === 'app') return [];
  const w = words(item.slug);
  const ids = [];
  for (const [keys, list] of SOUND_FIT) if (keys.some((k) => w.includes(k))) for (const id of list) if (!ids.includes(id)) ids.push(id);
  return ids.map((id) => sounds.find((s) => s.id === id)).filter(Boolean).slice(0, 3);
}

/** Components and motions (from `items`) a sound suits: the reverse of soundsFor. */
export function itemsForSound(sound, items) {
  return items.filter((x) => soundsFor(x, [sound]).length).slice(0, 6);
}

const STOP = new Set(['with', 'list', 'card', 'page', 'state', 'text', 'item', 'menu']);
/** Components and motions that show the same part: a dialog component and
 * the dialog's motion, the switch and its motion. Up to three. */
export function relatedAcross(item, items) {
  const other = { ui: 'motion', motion: 'ui' }[item.kind];
  if (!other) return [];
  const mine = words(item.slug).filter((w) => w.length > 3 && !STOP.has(w));
  return items.filter((x) => x.kind === other && words(x.slug).some((w) => mine.includes(w))).slice(0, 3);
}

// ---------- markdown alternates ----------
// A plain-text copy of an item's page for AI readers, served at
// /library-md/<slug>.md and linked from the page as its text/markdown
// alternate. Facts only: what it is, how to install it, what it needs, its
// licence, how it behaves for keyboards and screen readers, and its settings.
export const markdownPath = (slug) => `/library-md/${slug}.md`;

export function itemMarkdown(item, { published = true, related = [], sounds = [] } = {}) {
  const kind = item.kind === 'sound' || String(item.slug).startsWith('sounds/') ? 'sound' : item.kind;
  const w = KIND_WORDS[kind] || KIND_WORDS.ui;
  const needs = kind === 'sound' ? 'A browser with the Web Audio API; no audio files'
    : kind === 'app' ? `React Native, NativeWind${item.svg ? ', react-native-svg' : ''}`
    : ['React', 'Tailwind CSS 4', ...(kind === 'ui' || kind === 'section' ? ['shadcn/ui'] : []), ...(item.radix ? ['radix-ui'] : []), ...(kind === 'fx' && item.deps?.length ? item.deps : [])].join(', ');
  const L = [`# ${item.name}`, '', `> ${item.summary}`, ''];
  L.push(`A free ${w.one} from the designlang library${item.group ? `, in ${item.group}` : ''}. Page with a live preview and the source: ${itemUrl(item.slug)}`, '');
  if (published) L.push('## Install', '', '```bash', installOf(item.slug), '```', '', 'The shadcn CLI copies the source into your project, where you can edit it like any other file.', '');
  else L.push('This item is shown in the gallery but is not in the install registry yet.', '');
  L.push('## Facts', '');
  L.push(`- Needs: ${needs}`);
  if (kind !== 'sound') L.push(`- Runs: ${kind === 'app' ? 'on iOS and Android' : item.client ? 'in the browser (client component)' : 'on the server; sends no script'}`);
  L.push(`- Licence: ${item.source ? `${item.source.licence}, adapted from ${item.source.library} (${item.source.url})` : 'MIT, written for designlang'}`);
  if (item.use) L.push(`- Use it for: ${item.use}`);
  if (item.avoid) L.push(`- Not for: ${item.avoid}`);
  L.push('');
  if (item.access) L.push(kind === 'app' ? '## Screen readers and touch' : '## Keyboard and screen readers', '', item.access, '');
  if (item.reduced) L.push('## With reduced motion', '', item.reduced, '');
  if (item.controls?.length) {
    L.push('## Props', '', '| Property | Default | What it sets |', '|---|---|---|');
    for (const c of item.controls) L.push(`| \`${c.prop}\` | \`${typeof c.default === 'string' ? JSON.stringify(c.default) : String(c.default)}\` | ${String(c.note || c.label).replace(/\|/g, '\\|')} |`);
    L.push('');
  }
  const links = [...related, ...sounds];
  if (links.length) L.push('## Related', '', ...links.map((x) => `- [${x.name}](${itemUrl(x.slug)})`), '');
  L.push(`Every item: ${SITE_URL}/library/all`, '');
  return L.join('\n');
}
