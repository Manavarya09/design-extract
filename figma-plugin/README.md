# designlang for Figma

Sync a saved designlang project into Figma Variables, text styles and effect styles. It does not use Figma's Variables REST API (that needs an Enterprise plan); it runs as a plugin inside the file, so it works on any plan.

## What you get

- Two variable collections, **designlang Primitives** and **designlang Semantic**.
- Semantic variables are real Figma **aliases** of the primitives (`color/action/primary` points at `color/brand/primary`), so changing a primitive moves everything built on it.
- **light** and **dark** modes when you pick a dark-mode capture (Figma's free plan allows one mode per collection; the plugin says so and skips dark).
- Text styles from typography tokens and effect styles from shadows, named `designlang/...`.
- **Re-sync updates in place** by name. Nothing is duplicated. Optionally remove variables the project no longer has (only ones the plugin made).

## Use it

1. On designlang.app, open your project, go to **Connect**, and create a context key. Pro keys can follow the latest snapshot and pick snapshots; free keys are pinned to one.
2. In Figma: *Plugins > Development > Import plugin from manifest...* and choose `figma-plugin/manifest.json`.
3. Run the plugin, paste the key and click **Add project**. The key is kept in your Figma install and is only sent to `api.designlang.app`.
4. Pick the snapshot (and a dark-mode snapshot, optional) and click **Sync to Figma**.
5. Capture the site again later, then run it again and click **Sync to Figma** to update in place.

The older flow still works under *Import a figma-variables.json file instead*.

## How it works

The plugin calls `GET /api/context/figma` with your key. The server returns the snapshot's tokens as validated DTCG (colours by regex, font names by a strict pattern, aliases only when they resolve). `mapping.cjs` turns that into a plan; `main.src.js` applies it with the Figma plugin API. Reading costs one call of the key's monthly allowance; listing snapshots is free.

## Develop

`code.js` is generated. Edit `mapping.cjs` (pure, unit tested in `tests/figma-plugin.test.js`) and `main.src.js`, then:

```bash
node scripts/sync-figma-plugin.mjs
```

A test fails when `code.js` is out of date. Publishing to the Figma Community is done in the Figma UI.
