// The component library's search facts: titles and descriptions, JSON-LD,
// sitemap coverage, the sound pages and the links between kinds.
// Run: node --test lib/seo/library.test.js (from website/).

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sitemap from '../../app/sitemap.js';
import { ALL_ITEMS, ALL_GROUPS } from '../library/catalog.js';
import { isPublished } from '../library/registry.js';
import { librarySounds, libraryItemLd, libraryCollectionLd, itemTitle, itemDescription, soundsFor, itemsForSound, relatedAcross, installOf } from './library.js';
import { libraryLines } from './llms.js';
import { SITE_TITLE, SITE_DESCRIPTION, DEFINITION, FAQ } from '../../app/seo-config.js';

const SITE = 'https://designlang.app';

// A checkout with two sounds, as the sound library lays them out.
function withSounds(fn) {
  const web = mkdtempSync(join(tmpdir(), 'dl-sounds-'));
  try {
    mkdirSync(join(web, 'registry', 'sounds', 'meta'), { recursive: true });
    writeFileSync(join(web, 'registry/sounds/meta/toggle-on.json'), JSON.stringify({ name: 'Toggle on', group: 'Toggles and controls', no: 7, summary: 'A switch flipped on.' }));
    writeFileSync(join(web, 'registry/sounds/meta/tap.json'), JSON.stringify({ name: 'Tap', group: 'Taps and clicks', no: 1, summary: 'A wooden button.' }));
    writeFileSync(join(web, 'registry/sounds/meta/broken.json'), '{ not json');
    return fn(web);
  } finally {
    rmSync(web, { recursive: true, force: true });
  }
}

test('site-wide copy says what designlang is now, at search lengths, with no price', () => {
  assert.ok(SITE_TITLE.length <= 60, SITE_TITLE);
  assert.ok(SITE_DESCRIPTION.length <= 160, SITE_DESCRIPTION);
  assert.match(SITE_TITLE, /free/i);
  assert.match(DEFINITION, /^designlang is a free, open-source library/);
  assert.match(DEFINITION, /shadcn/);
  assert.ok(FAQ.length >= 6);
  for (const { q, a } of FAQ) {
    assert.doesNotMatch(`${q} ${a}`, /\$\d|pricing|\bplan\b|per month|a month/i, q);
    assert.ok(a.startsWith('designlang') || a.startsWith('Yes') || a.startsWith('Open') || a.startsWith('An ') || a.startsWith('Running'), q);
  }
});

test('item pages: unique titles at most 60 characters and descriptions at most 160, each saying free', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const s of ALL_ITEMS) {
    const t = itemTitle(s);
    const d = itemDescription(s);
    assert.ok(t.length <= 60, `${s.slug}: ${t.length} ${t}`);
    assert.ok(d.length <= 160, `${s.slug}: ${d.length}`);
    assert.match(d, /free/i, s.slug);
    assert.ok(t.startsWith(s.name) || t.startsWith(`${s.name} animation`), s.slug);
    titles.add(t);
    descriptions.add(d);
  }
  assert.equal(titles.size, ALL_ITEMS.length, 'duplicate item titles');
  assert.equal(descriptions.size, ALL_ITEMS.length, 'duplicate item descriptions');
});

test('item JSON-LD: page, source code and crumbs; nothing sold, nothing rated', () => {
  for (const s of ALL_ITEMS) {
    const ld = libraryItemLd(s, { published: isPublished(s.slug) });
    const json = JSON.stringify(ld);
    assert.doesNotMatch(json, /"offers"|Offer|"price|aggregateRating|"review"/, s.slug);
    const types = ld['@graph'].map((n) => n['@type']);
    assert.ok(types.includes('WebPage') && types.includes('BreadcrumbList'), s.slug);
    assert.equal(types.includes('SoftwareSourceCode'), isPublished(s.slug), s.slug);
    const page = ld['@graph'][0];
    assert.equal(page.url, `${SITE}/library/${s.slug}`);
    const crumbs = ld['@graph'].find((n) => n['@type'] === 'BreadcrumbList').itemListElement;
    assert.equal(crumbs.at(-1).item, `${SITE}/library/${s.slug}`);
  }
  const code = libraryItemLd(ALL_ITEMS.find((s) => s.source))['@graph'].find((n) => n['@type'] === 'SoftwareSourceCode');
  assert.ok(code.isBasedOn.startsWith('https://'), 'an adapted item names its source');
});

test('collection JSON-LD lists every item once, with sounds after', () => withSounds((web) => {
  const sounds = librarySounds(web);
  const ld = libraryCollectionLd({ items: ALL_ITEMS, sounds, description: 'x' });
  const list = ld['@graph'][0].mainEntity;
  assert.equal(list.numberOfItems, ALL_ITEMS.length + 2);
  assert.equal(new Set(list.itemListElement.map((x) => x.url)).size, list.numberOfItems);
  assert.equal(list.itemListElement.at(-1).url, `${SITE}/library/sounds/toggle-on`);
  assert.doesNotMatch(JSON.stringify(ld), /"offers"|"price/);
}));

test('sounds: read from their meta files in gallery order; none on a checkout without them', () => withSounds((web) => {
  const sounds = librarySounds(web);
  assert.deepEqual(sounds.map((s) => s.slug), ['sounds/tap', 'sounds/toggle-on']);
  assert.deepEqual(librarySounds(join(web, 'nowhere')), []);
  const tap = { ...sounds[0], kind: 'sound' };
  assert.ok(itemTitle(tap).length <= 60 && /sound/i.test(itemTitle(tap)));
  assert.match(itemDescription(tap), /Web Audio/);
  assert.equal(installOf('sounds/tap'), `npx shadcn@latest add ${SITE}/r/sound-tap.json`);
  // A sound's page names its own address and sits in the library.
  const ld = libraryItemLd(tap);
  assert.equal(ld['@graph'][0].url, `${SITE}/library/sounds/tap`);
  assert.equal(ld['@graph'].find((n) => n['@type'] === 'SoftwareSourceCode').runtimePlatform, 'Web Audio API (browser)');
}));

test('sitemap: the library, its A to Z page and every item page are listed', () => {
  const urls = new Set(sitemap().map((u) => u.url));
  for (const p of ['/library', '/library/all', '/library/credits']) assert.ok(urls.has(`${SITE}${p}`), p);
  for (const s of ALL_ITEMS) assert.ok(urls.has(`${SITE}/library/${s.slug}`), s.slug);
  for (const s of librarySounds()) assert.ok(urls.has(`${SITE}/library/${s.slug}`), s.slug);
  assert.ok(!ALL_ITEMS.some((s) => s.slug === 'all' || s.slug === 'credits' || s.slug === 'sounds'), 'an item slug would collide with a library page');
});

test('links between kinds: same part across components and motions, sounds that fit', () => withSounds((web) => {
  const sounds = librarySounds(web);
  const sw = ALL_ITEMS.find((s) => s.slug === 'motion-switch');
  if (sw) assert.deepEqual(soundsFor(sw, sounds).map((s) => s.id), ['toggle-on']);
  const dialog = ALL_ITEMS.find((s) => s.slug === 'dialog');
  if (dialog) assert.ok(relatedAcross(dialog, ALL_ITEMS).some((x) => x.slug === 'motion-dialog'));
  for (const s of ALL_ITEMS) for (const x of relatedAcross(s, ALL_ITEMS)) assert.notEqual(x.kind, s.kind);
  assert.ok(itemsForSound(sounds[1], ALL_ITEMS).every((x) => soundsFor(x, [sounds[1]]).length));
  assert.deepEqual(soundsFor(ALL_ITEMS.find((s) => s.kind === 'fx'), sounds), [], 'effects get no sounds');
}));

test('llms.txt library section: install command and every item, linked', () => withSounds((web) => {
  const lines = libraryLines({ groups: ALL_GROUPS, sounds: librarySounds(web) }).join('\n');
  assert.ok(lines.includes('npx shadcn@latest add https://designlang.app/r/<name>.json'));
  assert.ok(lines.includes(`${SITE}/library/all`));
  for (const s of ALL_ITEMS) assert.ok(lines.includes(`(${SITE}/library/${s.slug})`), s.slug);
  assert.ok(lines.includes(`(${SITE}/library/sounds/tap)`));
  assert.ok(lines.includes(`${ALL_ITEMS.length + 2} free, open-source items`));
}));

test('markdown copies: install command for published items, licence, page link', async () => {
  const { itemMarkdown, markdownPath } = await import('./library.js');
  for (const s of ALL_ITEMS) {
    const md = itemMarkdown(s, { published: isPublished(s.slug) });
    assert.ok(md.startsWith(`# ${s.name}\n`), s.slug);
    assert.ok(md.includes(`${SITE}/library/${s.slug}`), s.slug);
    assert.ok(md.includes('- Licence: '), s.slug);
    assert.equal(md.includes(installOf(s.slug)), isPublished(s.slug), s.slug);
    assert.doesNotMatch(md, /\$\d|pricing plan|per month/i, s.slug);
  }
  assert.equal(markdownPath('sounds/tap'), '/library-md/sounds/tap.md');
});
