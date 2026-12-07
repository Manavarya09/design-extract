# designlang.app SEO audit and fixes (7 December 2026)

Three audits ran in parallel: technical SEO, content and keywords, and AI-search
readiness. Their full notes are in the session notes folder, outside the repo. This
page has what they found, what the `claude/seo-push-43b6da` branch changed, and what
is left.

## What the audits found

The site is crawlable and clean underneath:

- one-hop https and www redirects
- self canonicals
- a valid robots.txt that names 16 AI crawlers
- a sitemap with real lastmod dates that already lists all 281 library items

Almost everything search engines and AI answer engines read, though, still described
the old product: a design-verification tool and the Slop Score.

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | 193 of 281 item pages had no crawlable link from `/library`: only the default tab (effects) is in the server HTML | High | Fixed on this branch with `/library/all`, linked from the footer and homepage. The gallery fix is in `pending-edits.md` §2 |
| 2 | No JSON-LD on library pages; the site-wide SoftwareApplication described only the CLI | High | Fixed: SoftwareSourceCode, WebPage and BreadcrumbList on every item page, CollectionPage and ItemList on `/library/all`; `/library` itself in `pending-edits.md` §1 |
| 3 | Site title "Design Verification for AI-made UI", description, definition, keywords and all 8 FAQs were about the CLI only | High | Fixed in `app/seo-config.js` |
| 4 | `/library` title 115 characters, description 375 | High | In `pending-edits.md` §1, because the sound-library session owns that file |
| 5 | Item titles over 60 characters on 180 of 281 pages; every description over 160 (up to 517); none said "free" | High | Fixed: 0 over 60, 0 over 160, every one unique (tested); every description and 264 of 281 titles say free (long names drop the word from the title) |
| 6 | Sound pages would be missing from the sitemap and llms.txt after the merge | High | Fixed: read from `registry/sounds/meta`, so they appear as soon as the files land |
| 7 | No security headers on the static site | High (hygiene) | Fixed: HSTS, nosniff and Referrer-Policy in `_headers` |
| 8 | llms.txt led with the CLI; the library got one line | High (AI search) | Fixed: the library comes first, with an install line and all 281 items linked (sounds added on merge) |
| 9 | `/library-prompt/*.md` (281 build briefs) indexable and competing with item pages | Medium | Fixed: `X-Robots-Tag: noindex` |
| 10 | No markdown copy of item pages for AI readers | Medium | Fixed: `/library-md/<slug>.md` for every item and sound, linked as each page's `text/markdown` alternate |
| 11 | Related links never crossed kinds | Medium | Fixed: a "Goes with" block links a component to its motion (and back) and to the sounds that suit it |
| 12 | The homepage had no library content, so it could not rank for library terms | High | Partly fixed: a "free component library" section after the hero, with counts, links and a lime install button. The hero still leads with the extractor (see below) |
| 13 | Item pages share the generic OG image | Medium | Open. Posters are 720×540 webp; a PNG OG per item is a follow-up |
| 14 | Item preview iframe starts at 560px, then resizes (layout shift); `/library` has no LCP preload and all posters are lazy | Medium | Open. `LibraryPreview.js` belongs to the other session (`pending-edits.md` §2) |
| 15 | Every page ships about 380 KB of HTML, 148 KB of it inline CSS (`experimental.inlineCss`) | Medium | Open: needs a measured trade-off, not a blind switch |
| 16 | llms.txt pointed at the paused app (app.designlang.app) | Low | Fixed |

## Measured

Item pages:

| | Before | After |
|---|---|---|
| Titles over 60 characters | 180 of 281 | 0 |
| Descriptions over 160 characters | 281 of 281 | 0 (longest 155) |
| Titles that say "free" | 0 | 264 (every description does) |

On the 34 sounds from the sound-library worktree, read through the new reader: titles
are at most 60 characters and descriptions at most 160.

Site-wide:

| | Before | After |
|---|---|---|
| Site title | 46 characters, old product | 56 characters |
| Site description | old product | 151 characters |
| `/library/*` URLs in the sitemap | 283 | 284 now (adds `/library/all`); 318 once the 34 sound pages merge |
| llms.txt | 12.8 KB, library on one line | 63.7 KB, library section first, 281 items linked |

`/library/all` has 282 crawlable links to item pages in the server HTML, against 88 on
`/library` today.

All 69 tests pass in `lib/seo` and `lib/library` (one skipped, which needs `out/`). That
includes 9 new tests in `lib/seo/library.test.js`: lengths, uniqueness, no offers or
ratings in JSON-LD, sitemap coverage, slug collisions with library pages, the sound
reader, cross-kind links, the llms.txt library section and the markdown copies.

Dev-server check: these pages return 200 with the expected title, canonical, markdown
alternate and JSON-LD, and no console errors:

- `/`
- `/library/all`
- `/library/dialog`
- `/library/motion-fill-button`

`next build` and `build:static` were not run, because the disk had about 7 GB free.

## Positioning used

- **Definition** (in `app/seo-config.js`, reused in llms.txt and the JSON-LD): designlang
  is a free, open-source library of animated effects, interface motions, React and
  Tailwind components, website sections, React Native screens and Web Audio interface
  sounds, each installed with one shadcn command and fitted to your brand, plus a CLI
  that reads any website's design system into tokens.
- **Homepage**: "free animated react components", plus "shadcn components free" and
  "ui sounds".
- **`/library`**: "free react component library" and "free shadcn components".
- **Sounds**: the biggest open space. soundcn, the closest rival, ships audio files;
  designlang's sounds are synthesised live, with no files.

## Not done on this branch, and why

- **Homepage hero.** It still says "Read any site's design system". The new title and
  the library section say what the product is, but the h1 is the strongest on-page
  signal. Rewriting the hero is a product and design decision for the owner.
- **Kind hub pages** (`/library/effects`, `/library/motions`, `/library/components`,
  `/library/mobile`, `/library/sounds`). The keyword map suggests one page per kind;
  `pending-edits.md` §4 sketches the sounds hub.
- **New content pages**: `/vs/magic-ui`, `/vs/aceternity-ui`, `/vs/react-bits`, a UI
  sound design guide, a Web Audio UI sounds tutorial, CSS spring animation, shader
  backgrounds in React, NativeWind screens.
- **`/motion`** is titled "extract a website's motion language" and will compete with
  the motions in the library. Retitle it, or point it at the library.
- **Footer colours.** The band under the footer ("designlang, read by designlang")
  still shows Violet `#8a4fe0` and Lilac `#c9a8f5` swatches.
- **The GitHub and npm descriptions and topics** mention only the extractor. These are
  entity signals AI search reads. Changing them is an outward action for the owner.
- **A bug in `lib/library/prompt.js` `headNote()`**: 8 build briefs start their "How it
  works" section mid-sentence (found by the AI-search audit).

Off-site work is in `backlinks.md`.
