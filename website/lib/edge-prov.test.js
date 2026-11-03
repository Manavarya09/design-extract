import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  PRO_COSTS, PRO_OPTIONS, parsePro, anyPro, anyCapture, proUnits, totalUnits, totalLabel, proAllowed, proDelivered,
} from './pro-capture.js';
import { DEEP_OPTIONS } from './deep.js';
import {
  fileLabel, originalLabel, specificityLabel, chainNodes, winnerSummary, tokenTitle, swatchOf, notFoundKind,
  colorChips, typeLine, shapeLine, changeRows, edgeSections, notFoundNote, validationSource, changeHint, sheetLine,
} from './edge-view.js';
import { isSafeDeepFile, manifestFiles, storeDeep, readDeepManifest, readDeepFile } from './vault/deep-files.js';

const ID = '123e4567-e89b-42d3-a456-426614174001';

test('costs: edge +1, provenance +1, on top of the deep options', () => {
  assert.deepEqual({ ...PRO_COSTS }, { edge: 1, provenance: 1 });
  assert.equal(totalUnits({}), 1);
  assert.equal(totalUnits({ edge: true }), 2);
  assert.equal(totalUnits({ provenance: true }), 2);
  assert.equal(totalUnits({ edge: true, provenance: true }), 3);
  assert.equal(totalUnits({ responsive: true, interactions: true, edge: true, provenance: true }), 7);
  assert.equal(proUnits(null), 0);
  assert.equal(totalLabel({ edge: true }), 'Read again (2 credits)');
  assert.equal(totalLabel({}), 'Read again (1 credit)');
});

test('only an explicit true turns a Pro option on', () => {
  assert.deepEqual(parsePro({ deep: { edge: true, provenance: 'yes' } }), { edge: true, provenance: false });
  assert.deepEqual(parsePro({}), { edge: false, provenance: false });
  assert.deepEqual(parsePro(null), { edge: false, provenance: false });
  assert.equal(anyPro({ provenance: true }), true);
  assert.equal(anyCapture({ interactions: true }), true);
  assert.equal(anyCapture({ edge: true }), true);
  assert.equal(anyCapture({}), false);
});

test('the Pro options are Pro only and listed with their price', () => {
  assert.equal(proAllowed({ plan: 'pro' }), true);
  assert.equal(proAllowed({ plan: 'free' }), false);
  assert.equal(proAllowed(null), false);
  assert.deepEqual(PRO_OPTIONS.map((o) => [o.key, o.cost]), [['edge', 1], ['provenance', 1]]);
  assert.ok(!DEEP_OPTIONS.some((o) => o.key === 'edge'));
});

test('a part that found nothing is not delivered, so its credit goes back', () => {
  assert.equal(proDelivered('edge', null), false);
  assert.equal(proDelivered('edge', { counts: { notFound: 0, validation: 0, toasts: 0 } }), false);
  assert.equal(proDelivered('edge', { counts: { notFound: 0, validation: 2 } }), true);
  assert.equal(proDelivered('provenance', { tokens: [] }), false);
  assert.equal(proDelivered('provenance', { tokens: [{ id: 'x' }] }), true);
});

test('edge screenshots are plain files in the edge folder and nothing else', () => {
  assert.equal(isSafeDeepFile('edge/validation-1-email.jpg'), true);
  assert.equal(isSafeDeepFile('edge/not-found.jpg'), true);
  for (const bad of ['edge/../x.jpg', 'edge/a/b.jpg', 'edge/x.png', 'edgy/x.jpg', 'edge/.jpg']) assert.equal(isSafeDeepFile(bad), false, bad);
});

const manifest = {
  version: 1,
  edgeStates: {
    notFound: { shot: 'edge/not-found.jpg' },
    loading: { shot: 'edge/loading.jpg' },
    validation: { fields: [{ shot: 'edge/validation-1-email.jpg' }, {}, { shot: '../evil.jpg' }] },
    empty: [{ shot: 'edge/empty-1.jpg' }],
    toasts: [{ shot: 'edge/toast-1.jpg' }],
  },
  provenance: { tokens: [{ id: 'colors.primary' }] },
};

test('manifestFiles lists the edge screenshots and drops unsafe ones', () => {
  assert.deepEqual(manifestFiles(manifest).sort(), ['edge/empty-1.jpg', 'edge/loading.jpg', 'edge/not-found.jpg', 'edge/toast-1.jpg', 'edge/validation-1-email.jpg']);
});

test('edge states and provenance are stored with the snapshot and read back', async () => {
  const data = await mkdtemp(join(tmpdir(), 'dl-edge-store-'));
  const src = await mkdtemp(join(tmpdir(), 'dl-edge-src-'));
  const old = process.env.DATA_DIR;
  process.env.DATA_DIR = data;
  try {
    await mkdir(join(src, 'edge'), { recursive: true });
    await writeFile(join(src, 'edge/not-found.jpg'), 'jpg');
    const r = await storeDeep(ID, { srcDir: src, manifest });
    assert.equal(r.stored, true);
    assert.equal(r.files, 1);
    const read = await readDeepManifest(ID);
    assert.equal(read.provenance.tokens[0].id, 'colors.primary');
    assert.equal(read.available['edge/not-found.jpg'], true);
    assert.equal(read.available['edge/loading.jpg'], false);
    assert.equal((await readDeepFile(ID, 'edge/not-found.jpg')).type, 'image/jpeg');
    assert.equal(await readDeepFile(ID, 'edge/loading.jpg'), null);
  } finally {
    if (old === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = old;
    await rm(data, { recursive: true, force: true });
    await rm(src, { recursive: true, force: true });
  }
});

test('provenance labels: file and line, source map hit, specificity, chain', () => {
  assert.equal(fileLabel({ url: 'https://x.test/assets/app.css', line: 42 }), 'app.css:42');
  assert.equal(fileLabel({ url: 'https://x.test/pricing', line: 8, inline: true }), 'x.test/pricing, line 8 (inline <style>)');
  assert.equal(fileLabel(null), 'unknown location');
  assert.equal(originalLabel({ original: { source: 'scss/_button.scss', line: 41 } }), 'scss/_button.scss:41');
  assert.equal(originalLabel({}), '');
  assert.equal(specificityLabel([0, 1, 0]), '(0,1,0)');
  assert.equal(specificityLabel(null), '');
  const nodes = chainNodes({ chain: ['--btn-bg', '--color-primary'], value: '#533afd' });
  assert.deepEqual(nodes.map((n) => n.text), ['--btn-bg', '--color-primary', '#533afd']);
  assert.equal(nodes[2].kind, 'value');
  assert.deepEqual(chainNodes(null), []);
  assert.equal(winnerSummary({ winner: { selector: '.note', important: true, media: '(min-width: 600px)' }, inherited: true }), '.note !important in (min-width: 600px) inherited');
});

test('token titles and swatches', () => {
  assert.equal(tokenTitle({ id: 'colors.primary' }), 'colors.primary');
  assert.equal(tokenTitle({ id: 'page.background.1', role: 'background', kind: 'color' }), 'Background 1');
  assert.equal(swatchOf({ kind: 'color', value: '#533afd' }), '#533afd');
  assert.equal(swatchOf({ kind: 'color', value: 'rgb(83, 58, 253)' }), '#533afd');
  assert.equal(swatchOf({ kind: 'font', value: 'Inter' }), null);
});

test('edge gallery helpers', () => {
  assert.equal(notFoundKind({ kind: 'soft-404' }), 'Says not found, but answers 200');
  assert.equal(notFoundKind({}), '');
  const t = { colors: { text: 'rgb(217, 45, 74)', background: 'rgb(255, 255, 255)' }, type: { family: 'Inter', size: '13px', weight: '600' }, shape: { radius: '12px', shadow: 'none', borderWidth: '0px' } };
  assert.deepEqual(colorChips(t), [{ role: 'text', hex: '#d92d4a' }, { role: 'background', hex: '#ffffff' }]);
  assert.equal(typeLine(t), 'Inter 13px / 600');
  assert.equal(shapeLine(t), '12px radius');
  const rows = changeRows([{ path: 'colors.background', from: '#6c47ff', to: '#d8d4f3' }, { path: 'shape.cursor', from: 'default', to: 'not-allowed' }]);
  assert.equal(rows[0].label, 'Background');
  assert.equal(rows[0].fromHex, '#6c47ff');
  assert.equal(rows[1].fromHex, null);
  const sections = edgeSections({ counts: { notFound: 1, validation: 3, loading: 0, empty: 1, toasts: 0, disabled: 2, readonly: 1 } });
  assert.deepEqual(sections.map((s) => s.count), [1, 3, 0, 1, 0, 3]);
});

// From real runs: vercel.com's root sends unknown paths to sign-in, its docs
// answer a real 404; airbnb.com redirects every unknown path to /404.
test('notFoundNote says where the 404 page was found, or every address tried', () => {
  assert.equal(notFoundNote({
    captured: true, status: 404, url: 'https://vercel.com/docs/designlang-404-x',
    probes: [{ url: 'https://vercel.com/designlang-404-x', reason: 'unknown paths redirect to a sign-in page' }],
  }), 'Found at /docs/designlang-404-x (404) after 1 address that was not a 404 page.');
  assert.equal(notFoundNote({ captured: true, status: 404, url: 'https://www.airbnb.com/designlang-404-x', finalUrl: 'https://www.airbnb.com/404' }), 'Found at /404 (404).');
  assert.match(notFoundNote({ captured: false, probes: [{ url: 'https://x.test/designlang-404-x', reason: 'unknown paths show a sign-in page' }, { url: 'https://x.test/docs/designlang-404-x', reason: 'unknown paths redirect to the home page' }] }),
    /^Not captured\. Tried 2 addresses: \/designlang-404-x \(unknown paths show a sign-in page\); \/docs\/designlang-404-x/);
  assert.equal(notFoundNote({ captured: false, reason: 'x' }), 'Not captured: x.');
});

// github.com's primary button, as the capture explained it.
test('provenance lines point at the column of a minified sheet and say what to edit', () => {
  const file = { url: 'https://github.githubassets.com/assets/primer-react-brand-css.786214fc545ca1a7.module.css', line: 1, column: 204020 };
  assert.equal(fileLabel(file), 'primer-react-brand-css.786214fc545ca1a7.module.css:1:204020');
  const token = {
    prop: 'background-color', value: '#08872b',
    winner: { selector: '.Button--primary', file },
    chain: { steps: [
      { name: '--brand-button-primary-bgColor-rest', declared: 'var(--base-color-scale-green-6)', source: { selector: ':root', file: { url: 'https://x.test/brand.css', line: 1, column: 50 } } },
      { name: '--base-color-scale-green-6', declared: '#08872b', source: { selector: '[data-color-mode]', file: { url: 'https://x.test/primitives.css', line: 1, column: 900, original: { source: 'src/base/color.scss', line: 12 } } } },
    ] },
  };
  assert.equal(changeHint(token), 'Change --base-color-scale-green-6 where [data-color-mode] sets it, in src/base/color.scss:12 (served as primitives.css:1:900): every rule that reads --brand-button-primary-bgColor-rest follows.');
  assert.match(changeHint({ ...token, chain: null }), /^Change background-color in \.Button--primary, in primer-react-brand-css\.786214fc545ca1a7\.module\.css:1:204020\. It is a literal value/);
  assert.equal(sheetLine({ url: 'https://vercel.com/a/2-ns0.css', sourceMap: 'unavailable', mapProblem: 'the map is declared but the server answers 403' }), '2-ns0.css: the map is declared but the server answers 403');
  assert.equal(sheetLine({ url: 'https://x.test/app.css', sourceMap: 'none' }), 'app.css: no source map');
});

test('validationSource names the contact page validation was read on', () => {
  assert.equal(validationSource({ page: 'https://stripe.com/contact/sales' }, 'https://stripe.com/'), 'Read on /contact/sales: the page itself has no form with rules.');
  assert.equal(validationSource({ page: 'https://stripe.com/' }, 'https://stripe.com/'), '');
  assert.equal(validationSource({}, 'https://stripe.com/'), '');
});
