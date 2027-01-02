import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium } from '../src/browser.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BIN = join(ROOT, 'bin', 'design-extract.js');
const FIXTURES = join(ROOT, 'tests', 'fixtures', 'robustness');
const page = (name) => readFileSync(join(FIXTURES, `${name}.html`));
const PAGES = { '/fragile': page('fragile'), '/solid': page('solid') };

let server, base, browserOk = false;
before(async () => {
  try { (await launchChromium({ headless: true })).close(); browserOk = true; } catch { browserOk = false; }
  server = http.createServer((req, res) => {
    // Only these two pages: Chrome also asks for /favicon.ico, which has to be a clean 404.
    const html = PAGES[req.url];
    if (html) res.writeHead(200, { 'content-type': 'text/html' }).end(html);
    else res.writeHead(404).end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server?.close());

const run = (args) => new Promise((resolve) => {
  execFile(process.execPath, [BIN, ...args], { timeout: 90_000, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
    resolve({ code: err ? (err.code ?? 1) : 0, stdout, stderr });
  });
});

describe('designlang robustness (free pack)', () => {
  it('writes the colour-vision screenshots, the 320px shot and the JSON, and only runs the free checks', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const out = await mkdtemp(join(tmpdir(), 'dl-rob-cli-'));
    try {
      const r = await run(['robustness', `${base}/fragile`, '-o', out, '--json']);
      assert.equal(r.code, 0, r.stderr);
      const json = JSON.parse(r.stdout);
      assert.equal(json.tier, 'free');
      assert.deepEqual(json.conditions.map((c) => c.id), ['reflow320']);
      assert.equal(json.conditions[0].status, 'fail');
      assert.equal(json.wcag22.targetSize.pass, false);
      assert.ok(json.cvd.findings.length > 0);
      const dirs = await readdir(out);
      assert.equal(dirs.length, 1);
      const dir = join(out, dirs[0]);
      assert.deepEqual((await readdir(join(dir, 'cvd'))).sort(), ['achromatopsia.png', 'deuteranopia.png', 'protanopia.png', 'tritanopia.png']);
      assert.deepEqual((await readdir(join(dir, 'shots'))).sort(), ['baseline.jpg', 'reflow320.jpg']);
      assert.ok((await readdir(dir)).includes('robustness.json'));
    } finally { await rm(out, { recursive: true, force: true }); }
  });

  it('--strict exits 1 on a fragile page and 0 on a solid one', async (t) => {
    if (!browserOk) return t.skip('no browser');
    const out = await mkdtemp(join(tmpdir(), 'dl-rob-cli-'));
    try {
      const bad = await run(['robustness', `${base}/fragile`, '-o', out, '-q', '--strict']);
      assert.equal(bad.code, 1, bad.stderr);
      const good = await run(['robustness', `${base}/solid`, '-o', out, '-q', '--strict']);
      assert.equal(good.code, 0, good.stderr);
      assert.match(good.stdout.trim(), /robustness\.json$/);
    } finally { await rm(out, { recursive: true, force: true }); }
  });
});
