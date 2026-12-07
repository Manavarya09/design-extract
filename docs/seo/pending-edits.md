# SEO edits waiting for the sound-library merge

These files were changed by the sound-library session, so the SEO branch
(`claude/seo-push-43b6da`) leaves them alone. Apply these after both branches are
merged. Everything they import is already on the SEO branch, in `lib/seo/library.js`.

Nothing here is needed for the sounds to be found: once `registry/sounds/meta/*.json`
is in the tree, the SEO branch already does these things for the sounds:

- lists every `/library/sounds/<id>` in the sitemap
- adds them to llms.txt and to `/library/all`
- puts them in the `/library/all` ItemList JSON-LD
- links to them from component and motion pages ("Sounds that fit")
- writes `/library-md/sounds/<id>.md`

The edits below fix the pages themselves.

## 1. `app/library/page.js`: title, description, JSON-LD, a link to the A to Z page

At 115 to 130 characters, the live title is about twice the length search shows. The
description is 375 to 450 characters. The page also has no structured data.

```js
// imports
import { libraryCollectionLd } from '../../lib/seo/library.js';
import JsonLd from '../components/marketing/JsonLd';

export const metadata = pageMeta({
  title: 'Free React and shadcn Component Library | designlang', // 52 characters
  description: 'Free React, Tailwind and shadcn/ui components, website sections, animated effects, motions, mobile screens and UI sounds. One npx shadcn add command each.', // 154
  path: '/library',
});
```

At the top of the `<main>`, use the same `listed` list the page builds, with sounds after it. `SOUND_ITEMS` items have `slug: 'sounds/<id>'`:

```jsx
<JsonLd data={libraryCollectionLd({ items: listed, sounds: SOUND_ITEMS, description: 'Every item in the designlang library: free components, effects, motions, mobile screens and sounds, each installable with one shadcn command.' })} />
```

Two more changes:

- Give the h1 a searchable name. "Component library" could be "Free component library", which keeps it short.
- Add a link under the lede: `<a href="/library/all">Every item, A to Z</a>`.

## 2. `app/library/LibraryPreview.js` (`Gallery`): put every tab's cards in the server HTML

The technical audit measured that the server HTML of `/library` links only the 88
effects, which are the default tab. Components, sections, motions, mobile screens and
sounds are drawn only after a tab click, so crawlers never see links to 193+ item pages
from the library page itself.

The fix: render every tab's grid on the server, and hide the inactive ones with the
`hidden` attribute, or `display:none` driven by the tab state, instead of not
rendering them. Cards already mount their iframes only near the viewport, so the extra
markup is links and poster `<img loading="lazy">` only.

`/library/all` (new on the SEO branch) gives every item a crawlable link meanwhile. The
footer links to it from every page.

While in there, give the first row of posters on the default tab `loading="eager"` and
`fetchpriority="high"`. Today all 88 are lazy, which delays LCP on `/library`.

## 3. `app/library/sounds/[id]/page.js`: title, description, JSON-LD, markdown alternate, related items

```js
import { libraryItemLd, itemTitle, itemDescription, markdownPath, itemsForSound } from '../../../../lib/seo/library.js';
import { ALL_ITEMS } from '../../../../lib/library/catalog.js';
import JsonLd from '../../../components/marketing/JsonLd';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const s = getSound(id);
  if (!s) return {};
  const item = { ...s, kind: 'sound' };
  // e.g. "Clack: free UI sound, Web Audio code | designlang"; description under 160
  return pageMeta({ title: itemTitle(item), description: itemDescription(item), path: `/library/${s.slug}`, markdown: markdownPath(s.slug) });
}
```

In the page, first inside `<main>`:

```jsx
<JsonLd data={libraryItemLd({ ...s, kind: 'sound' })} />
```

Before "More in …", the reverse of the "Sounds that fit" links on component pages:

```jsx
{(() => { const fits = itemsForSound(s, ALL_ITEMS); return fits.length ? (
  <section className="lb-block" aria-labelledby="sd-with-h">
    <div className="lb-block-head"><h2 id="sd-with-h">Goes with</h2></div>
    <p className="lb-prose lb-block-body">Controls this sound suits: {fits.map((x, i) => <span key={x.slug}>{i ? ', ' : ''}<a href={`/library/${x.slug}`}>{x.name}</a></span>)}.</p>
  </section>
) : null; })()}
```

## 4. A `/library/sounds` hub page (new file, no conflict)

The keyword research found that UI sounds are the biggest gap: soundcn is the only close
rival, and it uses audio files. A hub page at `/library/sounds` would target "ui sounds
for web" and "web audio ui sounds". It needs:

- an intro that answers "what are these" in two sentences
- the sound cards, by group
- one install example
- `libraryCollectionLd({ items: [], sounds: SOUND_ITEMS, ... })`
- a line in `lib/seo/routes.js` STATIC: `['/library/sounds', 'app/library/sounds/page.js', 0.85]`

Suggested title: "Free UI Sounds for the Web, Made with Web Audio | designlang" (60 characters).

## 5. `lib/library/sounds.js`: optional

`lib/seo/library.js` reads `registry/sounds/meta/*.json` itself, so the SEO branch does
not import `sounds.js`. That keeps the branch buildable without the sounds. After the
merge, `librarySounds()` could return `SOUND_ITEMS` with `kind: 'sound'`, so there is
one source of truth. Keep the `slug`, `name`, `group`, `summary`, `use`, `avoid`,
`file` and `recipe` fields.
