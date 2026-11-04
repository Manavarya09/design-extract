// Measured launch data copied in by scripts/sync-launch-data.mjs. Read at
// build time; a missing file means "not measured yet" and the page says so.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function launchData(name) {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), 'data', 'launch', `${name}.json`), 'utf8'));
  } catch {
    return null;
  }
}
