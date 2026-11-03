import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, utimes, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DEEP_COSTS, parseDeep, deepUnits, rerunUnits, rerunLabel, deepAllowed, anyDeep, videoExpiry,
} from './deep.js';
import {
  isSafeDeepFile, manifestFiles, storeDeep, readDeepManifest, readDeepFile, sweepDeep,
} from './vault/deep-files.js';
import { cssColorToHex, stateRows, chipsFor, panelFacts, deltasFor, metricsFor, formatBytes, keptUntil } from './deep-view.js';

const ID = '123e4567-e89b-42d3-a456-426614174000';

test('costs: responsive +2, interactions +2, shown as the total', () => {
  assert.deepEqual(DEEP_COSTS, { responsive: 2, interactions: 2 });
  assert.equal(rerunUnits({}), 1);
  assert.equal(rerunUnits({ responsive: true }), 3);
  assert.equal(rerunUnits({ interactions: true }), 3);
  assert.equal(rerunUnits({ responsive: true, interactions: true }), 5);
  assert.equal(deepUnits(null), 0);
  assert.equal(rerunLabel({ responsive: true, interactions: true }), 'Read again (5 credits)');
  assert.equal(rerunLabel({}), 'Read again (1 credit)');
});

test('only an explicit true turns a deep option on', () => {
  assert.deepEqual(parseDeep({ deep: { responsive: true, interactions: 'yes' } }), { responsive: true, interactions: false });
  assert.deepEqual(parseDeep({}), { responsive: false, interactions: false });
  assert.deepEqual(parseDeep(null), { responsive: false, interactions: false });
  assert.equal(anyDeep(parseDeep({ deep: { interactions: true } })), true);
});

test('deep options are Pro only', () => {
  assert.equal(deepAllowed({ plan: 'pro' }), true);
  assert.equal(deepAllowed({ plan: 'pro_legacy' }), true);
  assert.equal(deepAllowed({ plan: 'free' }), false);
  assert.equal(deepAllowed(null), false);
});

test('only plain files in the three deep folders can be read back', () => {
  assert.equal(isSafeDeepFile('responsive/mobile.jpg'), true);
  assert.equal(isSafeDeepFile('interactions/menu-1.jpg'), true);
  assert.equal(isSafeDeepFile('motion/scroll.webm'), true);
  for (const bad of ['../x.jpg', 'responsive/../../x.jpg', '/etc/passwd', 'responsive/a/b.jpg', 'motion/scroll.mp4', 'deep.json.gz', 'responsive/.jpg', '', null]) {
    assert.equal(isSafeDeepFile(bad), false, String(bad));
  }
});

const manifest = {
  version: 1,
  responsive: { screenshots: { mobile: 'responsive/mobile.jpg', desktop: 'responsive/desktop.jpg' } },
  interactions: { opened: [{ shot: 'interactions/menu-1.jpg' }, { shot: '../evil.jpg' }, {}], scroll: { video: { file: 'motion/scroll.webm' } } },
};

test('manifestFiles lists only safe files the manifest names', () => {
  assert.deepEqual(manifestFiles(manifest).sort(), ['interactions/menu-1.jpg', 'motion/scroll.webm', 'responsive/desktop.jpg', 'responsive/mobile.jpg']);
});

test('store, read back, expire', async () => {
  const data = await mkdtemp(join(tmpdir(), 'dl-vault-'));
  const src = await mkdtemp(join(tmpdir(), 'dl-src-'));
  const prev = process.env.DATA_DIR;
  process.env.DATA_DIR = data;
  try {
    for (const f of manifestFiles(manifest)) {
      await mkdir(join(src, f, '..'), { recursive: true });
      await writeFile(join(src, f), 'x');
    }
    const now = Date.parse('2026-11-03T00:00:00Z');
    const res = await storeDeep(ID, { srcDir: src, manifest, now });
    assert.deepEqual(res, { stored: true, files: 4 });

    const read = await readDeepManifest(ID);
    assert.equal(read.interactions.scroll.video.expiresAt, videoExpiry(now));
    assert.equal(read.available['motion/scroll.webm'], true);
    assert.equal((await readDeepFile(ID, 'responsive/mobile.jpg')).type, 'image/jpeg');
    assert.equal((await readDeepFile(ID, 'motion/scroll.webm')).type, 'video/webm');
    assert.equal(await readDeepFile(ID, '../deep.json.gz'), null);

    // 15 days on: the video goes, the screenshots stay.
    const manifestPath = join(data, 'vault', ID, 'deep', 'deep.json.gz');
    const day = 24 * 3600 * 1000;
    const stored = (await stat(manifestPath)).mtimeMs;
    const swept = await sweepDeep(data, { now: stored + 15 * day });
    assert.deepEqual(swept, { videos: 1, folders: 0 });
    assert.equal(await readDeepFile(ID, 'motion/scroll.webm'), null);
    assert.ok(await readDeepFile(ID, 'responsive/mobile.jpg'));
    assert.equal((await readDeepManifest(ID)).available['motion/scroll.webm'], false);

    // 91 days on: the whole deep folder goes.
    const swept2 = await sweepDeep(data, { now: stored + 91 * day });
    assert.deepEqual(swept2, { videos: 0, folders: 1 });
    assert.equal(await readDeepManifest(ID), null);
  } finally {
    if (prev === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = prev;
    await rm(data, { recursive: true, force: true });
    await rm(src, { recursive: true, force: true });
  }
});

test('without DATA_DIR nothing is stored and nothing reads back', async () => {
  const prev = process.env.DATA_DIR;
  delete process.env.DATA_DIR;
  try {
    assert.deepEqual(await storeDeep(ID, { srcDir: '/nowhere', manifest }), { stored: false, files: 0 });
    assert.equal(await readDeepManifest(ID), null);
    assert.equal(await readDeepFile(ID, 'responsive/mobile.jpg'), null);
  } finally {
    if (prev !== undefined) process.env.DATA_DIR = prev;
  }
});

test('an unfinished sweep is harmless on an empty data dir', async () => {
  const data = await mkdtemp(join(tmpdir(), 'dl-empty-'));
  assert.deepEqual(await sweepDeep(data), { videos: 0, folders: 0 });
  assert.deepEqual(await sweepDeep(null), { videos: 0, folders: 0 });
  await rm(data, { recursive: true, force: true });
  void utimes;
});

test('colours, state rows and chips for the gallery', () => {
  assert.equal(cssColorToHex('rgb(108, 71, 255)'), '#6c47ff');
  assert.equal(cssColorToHex('rgba(0, 0, 0, 0)'), null);
  assert.equal(cssColorToHex('none'), null);
  const rows = stateRows({ changes: { backgroundColor: { from: 'rgb(0, 0, 0)', to: 'rgb(255, 255, 255)' }, cursor: { from: 'auto', to: 'pointer' } } });
  assert.equal(rows[0].label, 'Background');
  assert.equal(rows[0].toHex, '#ffffff');
  assert.equal(rows[1].toHex, null);
  assert.deepEqual(chipsFor({ chips: ['hover', 'disabled'] }), [
    { name: 'hover', present: true }, { name: 'focus', present: false }, { name: 'active', present: false }, { name: 'disabled', present: true },
  ]);
});

test('panel facts, deltas per width, metrics, sizes', () => {
  assert.equal(panelFacts({ opened: true, panel: { role: 'menu', items: 6, styles: { borderRadius: '14px', boxShadow: '0 1px #000' }, backdrop: null } }), 'menu, 6 items, 14px radius, shadow');
  assert.equal(panelFacts({ opened: false }), 'Nothing visible opened.');
  const deltas = [{ mode: 'tablet', text: 'a' }, { mode: 'mobile', text: 'b' }];
  assert.deepEqual(deltasFor(deltas, 'mobile').map((d) => d.text), ['b']);
  assert.equal(deltasFor(deltas, 'all').length, 2);
  assert.equal(deltasFor(deltas, 'desktop').length, 0);
  assert.deepEqual(metricsFor({ type: { h1: { px: 36 } }, layout: { columns: 2 }, nav: { state: 'burger' } }), [
    { label: 'h1', value: '36px' }, { label: 'Columns', value: '2' }, { label: 'Nav', value: 'burger' },
  ]);
  assert.equal(formatBytes(1536 * 1024), '1.5 MB');
  assert.equal(keptUntil('2026-11-17T00:00:00Z', 'en-GB'), 'Kept until 17 Nov');
  assert.equal(keptUntil('nope'), '');
});
