# Chrome Web Store listing checklist

## Required assets

- [ ] 128×128 icon (`icons/icon-128.png`)
- [ ] 48×48 icon (`icons/icon-48.png`)
- [ ] 16×16 icon (`icons/icon-16.png`)
- [ ] At least one 1280×800 or 640×400 screenshot of the popup on a real tab
- [ ] (Optional) 440×280 small promo tile
- [ ] (Optional) 920×680 or 1400×560 marquee promo tile

## Listing copy

### Short (132 chars)

> See any site's palette, fonts and tokens from the toolbar, then save it to your designlang projects in one click.

### Detailed

> Click the designlang icon on any website and get an instant local preview: its palette, fonts, spacing base, radii and text contrast, read from the page. Tap a swatch to copy it, or copy everything as CSS variables.
>
> Press "Save to my projects" and designlang reads the page properly on its servers, spends one credit and adds it to your projects, where every future version is kept and compared.
>
> - Preview runs in your browser and sends nothing
> - Permissions: activeTab, scripting, storage, and api.designlang.app only
> - No analytics, no tracking, no background scripts
> - Open source: https://github.com/Manavarya09/design-extract

### Category

Developer Tools → Developer Tools

### Language

English

## Privacy section

- **Purpose:** Previews the active tab locally and, on request, sends its URL to designlang to be saved to the user's projects.
- **Data collection:** The tab URL, only when the user presses Save. A user-pasted key is stored locally.
- **Privacy policy URL:** `https://raw.githubusercontent.com/Manavarya09/design-extract/main/chrome-extension/PRIVACY.md` (or a hosted page once added to the website).

## Publish

1. Zip `chrome-extension/` (no `node_modules`, no `.DS_Store`).
2. `chrome.google.com/webstore/devconsole` → *New item* → upload zip.
3. Fill listing using the copy above.
4. Submit for review (1–3 business days on first submission).

## Cross-store

- **Firefox (AMO):** Upload the same zip at `addons.mozilla.org/developers/addon/submit/upload-listing`. MV3 is accepted; expect a question about the `scripting` permission on review.
- **Edge:** Upload at `partner.microsoft.com/dashboard/microsoftedge/overview`. Same zip.
