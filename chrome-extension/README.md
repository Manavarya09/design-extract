# designlang Chrome extension

Preview any site's palette, fonts and tokens from the toolbar, then save it to
your designlang projects. Manifest V3, no build step, no dependencies.

- **Preview (local).** The popup injects one function (`content/collect.js`)
  into the active tab, reads computed styles, and `lib/analyze.js` turns them
  into a palette, fonts and a few tokens. It follows the engine's heuristics
  where that fits in a popup: area-weighted colours merged by OKLab distance,
  translucent colours composited onto the page background, chromatic brand
  colours with buttons counted extra, first-family font names, natural-break
  spacing clusters with the engine's base-unit candidates. Nothing leaves the
  browser for the preview.
- **Save to my projects.** Sends the page URL to `POST /api/extension/save`.
  The server reads the page with the real engine, spends one credit, and saves
  a Vault project (or a new snapshot of the site's existing project). The popup
  shows a link to the result. A failed read or an unchanged page costs nothing.
- **Sign-in.** Make a key on <https://designlang.app/extension> (it starts with
  `dlx_`, is shown once, and can only save sites to your projects). Paste it in
  the popup; it is kept in `chrome.storage.local`.

## Load it unpacked

1. Open `chrome://extensions` (Chrome, Edge, Brave, Arc).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this `chrome-extension/` folder.
4. Pin designlang from the puzzle-piece menu.

## Permissions

| Permission | Why |
| --- | --- |
| `activeTab` | Read the tab you opened the popup on, only then. |
| `scripting` | Run the page reader in that tab. Shows no install warning. |
| `storage` | Keep your key in this browser. |
| host `https://api.designlang.app/*` | The only server it talks to. |

No background worker, no always-on content scripts, no remote code.

## Layout

```
manifest.json
popup.html / popup.css / popup.js   the toolbar popup
content/collect.js                  injected into the tab; returns raw samples
lib/color.js                        colour maths (OKLab, contrast, normalising)
lib/analyze.js                      samples -> palette, fonts, tokens
lib/format.js                       CSS variables, urls, labels
lib/api.js                          key storage and the API client
lib/config.js                       API and site addresses
```

The pure modules are covered by `website/lib/extension.test.js`
(`node --test website/lib/*.test.js`).

To point a build at another API host (for local work), change `API_BASE` in
`lib/config.js` and `host_permissions` in `manifest.json` together.
