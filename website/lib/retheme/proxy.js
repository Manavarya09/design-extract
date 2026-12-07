// An allowlist HTTPS proxy for the sandboxed install and build steps.
//
// The sandbox lets the repo's processes connect to this one local port and
// nothing else. The proxy then only opens CONNECT tunnels to a fixed list of
// hosts (the npm registry for install, Google Fonts for a next/font build),
// on port 443, after checking that the name resolves to public addresses.
// Plain HTTP requests are refused. Every refusal is counted for the report.

import http from 'node:http';
import net from 'node:net';
import { createHostChecker } from '../net-guard.js';

export const ALLOW = {
  install: ['registry.npmjs.org'],
  build: ['fonts.googleapis.com', 'fonts.gstatic.com'],
};

/**
 * startAllowlistProxy({ hosts }) -> { port, url, blocked: [host], close() }
 */
export async function startAllowlistProxy({ hosts, checker = createHostChecker({ cacheMs: 60_000 }), connectImpl = net.connect } = {}) {
  const allow = new Set((hosts || []).map((h) => h.toLowerCase()));
  const blocked = [];
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    blocked.push(String(req.headers.host || req.url).slice(0, 80));
    res.writeHead(403).end('designlang retheme sandbox: plain HTTP is not allowed');
  });
  server.on('connect', async (req, client, head) => {
    sockets.add(client);
    client.on('close', () => sockets.delete(client));
    client.on('error', () => {});
    const m = /^([a-z0-9.-]+):(\d+)$/i.exec(String(req.url));
    const host = m?.[1]?.toLowerCase();
    if (!m || m[2] !== '443' || !allow.has(host)) {
      blocked.push(String(req.url).slice(0, 80));
      client.end('HTTP/1.1 403 Forbidden\r\n\r\n');
      return;
    }
    const r = await checker.check(host).catch(() => ({ ok: false }));
    if (!r.ok || !r.addresses?.length) { blocked.push(host); client.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    const upstream = connectImpl({ host: r.addresses[0], port: 443 });
    sockets.add(upstream);
    upstream.on('close', () => sockets.delete(upstream));
    upstream.on('error', () => client.destroy());
    upstream.on('connect', () => {
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head?.length) upstream.write(head);
      upstream.pipe(client);
      client.pipe(upstream);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    port,
    url: `http://127.0.0.1:${port}`,
    blocked,
    close: () => new Promise((resolve) => {
      for (const s of sockets) s.destroy();
      server.close(() => resolve());
    }),
  };
}
