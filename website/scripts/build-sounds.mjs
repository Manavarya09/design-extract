// Bundles the sound recipes and their kit into one small browser module,
// public/library-sound/sounds.js, which the library pages load when someone
// first plays a sound. Writes the version (a hash of the file) to
// lib/library/sounds-bundle.json so the pages can cache it for a year.
//
// It exports everything the kit does (play, render, toWav, soundOn, ...) and
// SOUNDS, every recipe by its id.
//
// Run from website/:  node scripts/build-sounds.mjs   (build-library runs it too)

import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { build } from 'esbuild';

const WEB = process.cwd();
const DIR = join(WEB, 'registry/sounds');
const OUT = join(WEB, 'public/library-sound');
const ids = readdirSync(join(DIR, 'meta')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();
const metas = ids.map((id) => [id, JSON.parse(readFileSync(join(DIR, 'meta', `${id}.json`), 'utf8'))]);

const entry = [
  `export * from "./lib/sound"`,
  ...metas.map(([id, m]) => `import { ${m.sound} } from "./${id}"`),
  `export const SOUNDS = { ${metas.map(([id, m]) => `${JSON.stringify(id)}: ${m.sound}`).join(', ')} }`,
].join('\n');

mkdirSync(OUT, { recursive: true });
await build({
  stdin: { contents: entry, resolveDir: DIR, sourcefile: 'sounds-entry.ts', loader: 'ts' },
  bundle: true, format: 'esm', minify: true, target: 'es2020', outfile: join(OUT, 'sounds.js'), logLevel: 'warning',
});
const v = createHash('sha256').update(readFileSync(join(OUT, 'sounds.js'))).digest('hex').slice(0, 10);
writeFileSync(join(WEB, 'lib/library/sounds-bundle.json'), `${JSON.stringify({ v }, null, 2)}\n`);
console.log(`sounds: ${ids.length} recipes, ${readFileSync(join(OUT, 'sounds.js')).length} bytes, v=${v}`);
