import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { latestVersion } from './changelog-version.js';

test('the newest release is the highest ## [x.y.z] heading', () => {
  assert.equal(latestVersion('# Changelog\n\n## [13.4.0] — 2026-11-06\n\n## [13.3.2]\n'), '13.4.0');
  assert.equal(latestVersion('## [9.0.0]\n## [10.1.0]\n## [10.0.9]\n'), '10.1.0');
  assert.equal(latestVersion('## Unreleased\n'), null);
});

test('the repo CHANGELOG.md, when present, has a release heading', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'CHANGELOG.md');
  if (!existsSync(root)) return;
  assert.match(latestVersion(readFileSync(root, 'utf8')) || '', /^\d+\.\d+\.\d+$/);
});
