// Runs before `npm publish`. The public package carries only the ten classic
// Slop tells; the other detectors are private and live on the private branch.
// Publishing from a checkout that has them is refused.
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/slop/detectors.js', import.meta.url), 'utf8');
const ids = src.match(/^\s*id: '/gm)?.length || 0;
if (ids > 10) {
  console.error(`Refusing to publish: src/slop/detectors.js has ${ids} detectors (the public package has 10). Publish from a release branch that has the ten.`);
  process.exit(1);
}

// The code that measures the private tells stays out too, and so does anything
// that is not the tool: the package once nearly went from 2 MB to 23 MB.
import { existsSync } from 'node:fs';
if (existsSync(new URL('../src/slop/signals.js', import.meta.url))) {
  console.error('Refusing to publish: src/slop/signals.js measures the private tells. Publish from a release branch without it.');
  process.exit(1);
}
