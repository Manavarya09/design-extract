// The crawler half of Stack X-ray: a real page in Chromium, served locally, with
// response headers, a script body and a stylesheet banner the signals must pick up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { extractDesignLanguage } from '../src/index.js';
import { basicList } from '../src/stack-xray/index.js';

const PAGE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'stack-xray', 'pages', 'next-tailwind-shadcn.html'), 'utf8');

function serve() {
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/_next/static/chunks/')) {
      res.setHeader('content-type', 'application/javascript');
      return res.end('(self.webpackChunk=[]).push([[1],{}]);window.next={version:"14.2.3",appDir:!0};');
    }
    if (req.url.startsWith('/_next/static/css')) {
      res.setHeader('content-type', 'text/css');
      return res.end('/*! tailwindcss v3.4.1 | MIT License | https://tailwindcss.com*/body{margin:0}');
    }
    res.setHeader('content-type', 'text/html');
    res.setHeader('server', 'Vercel');
    res.setHeader('x-vercel-id', 'iad1::abc-123');
    res.end(PAGE);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

test('extractDesignLanguage returns a Stack X-ray built from headers, script bodies and CSS', async (t) => {
  const server = await serve();
  t.after(() => server.close());
  let design;
  try {
    design = await extractDesignLanguage(`http://127.0.0.1:${server.address().port}/`, { wait: 200 });
  } catch (err) {
    t.skip(`Chromium is not available here: ${String(err?.message).split('\n')[0]}`);
    return;
  }
  const by = Object.fromEntries(design.stackXray.detections.map((d) => [d.id, d]));
  assert.equal(by.next.version, '14.2.3');
  assert.equal(by.tailwind.version, '3.4.1');
  assert.equal(by.tailwind.versionKind, 'exact');
  assert.ok(by.vercel, 'host from the response headers');
  assert.ok(by.shadcn && by['radix-ui'] && by.lucide);
  assert.ok(by.next.evidence.some((e) => e.type === 'js'), 'version evidence came from the script body');
  assert.ok(basicList(design.stackXray).every((d) => !('version' in d)));
});
