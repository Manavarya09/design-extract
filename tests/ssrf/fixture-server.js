// Two local HTTP servers for the SSRF tests.
//
//   origin    the "attacker" site the crawler is pointed at. Serves pages that
//             redirect to, fetch, frame and WebSocket into the internal server.
//   internal  stands in for 169.254.169.254 / the Docker network. Counts every
//             request and every connection; a guarded crawl must leave it at 0.

import http from 'node:http';
import net from 'node:net';

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

export async function startFixtures() {
  const stats = { internalRequests: [], internalConnections: 0 };

  const internal = http.createServer((req, res) => {
    stats.internalRequests.push(req.url);
    res.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' });
    res.end('INTERNAL-SECRET');
  });
  internal.on('connection', () => { stats.internalConnections++; });
  internal.on('upgrade', (req, socket) => { stats.internalRequests.push(`upgrade ${req.url}`); socket.destroy(); });
  const internalPort = await listen(internal);
  const internalUrl = `http://127.0.0.1:${internalPort}`;

  const page = (title, body = '', script = '') =>
    `<!doctype html><html><head><title>${title}</title></head><body>${body}<script>${script}</script></body></html>`;

  const origin = http.createServer((req, res) => {
    const send = (code, headers, body) => { res.writeHead(code, headers); res.end(body); };
    const html = { 'content-type': 'text/html' };
    switch (req.url) {
      case '/ok':
        return send(200, html, page('OK', '<h1 style="color:#336699">hello</h1>'));
      case '/redirect-internal':
        return send(302, { location: `${internalUrl}/secret` }, '');
      case '/redirect-metadata':
        return send(302, { location: 'http://169.254.169.254/latest/meta-data/' }, '');
      case '/redirect-chain':
        return send(302, { location: '/redirect-metadata' }, '');
      case '/redirect-ok':
        return send(302, { location: '/ok' }, '');
      case '/fetch-internal':
        return send(200, html, page('PENDING', '', `
          fetch(${JSON.stringify(internalUrl + '/secret')}).then(
            () => { document.title = 'LEAK'; },
            () => { document.title = 'BLOCKED'; });`));
      case '/fetch-private-ip':
        return send(200, html, page('PENDING', '', `
          fetch('http://10.0.0.1/').then(
            () => { document.title = 'LEAK'; },
            () => { document.title = 'BLOCKED'; });`));
      case '/xhr-internal':
        return send(200, html, page('PENDING', '', `
          const x = new XMLHttpRequest();
          x.open('GET', ${JSON.stringify(internalUrl + '/xhr')});
          x.onload = () => { document.title = 'LEAK'; };
          x.onerror = () => { document.title = 'BLOCKED'; };
          x.send();`));
      case '/iframe-internal':
        return send(200, html, page('IFRAME', `<iframe src="${internalUrl}/frame"></iframe>`));
      case '/img-redirect-internal':
        return send(200, html, page('IMGR', '<img src="/redir-img">'));
      case '/redir-img':
        return send(302, { location: `${internalUrl}/pixel-via-redirect.png` }, '');
      case '/fetch-odd-port':
        // A public-looking name on a port the guard does not allow.
        return send(200, html, page('PENDING', '', `
          fetch('http://origin.example:8080/').then(
            () => { document.title = 'LEAK'; },
            () => { document.title = 'BLOCKED'; });`));
      case '/img-internal':
        return send(200, html, page('IMG', `<img src="${internalUrl}/pixel.png">`));
      case '/ws-internal':
        return send(200, html, page('PENDING', '', `
          const ws = new WebSocket(${JSON.stringify(internalUrl.replace('http', 'ws') + '/ws')});
          ws.onopen = () => { document.title = 'LEAK'; };
          ws.onerror = () => { document.title = 'BLOCKED'; };
          ws.onclose = () => { if (document.title === 'PENDING') document.title = 'BLOCKED'; };`));
      case '/single-label':
        return send(200, html, page('PENDING', '', `
          fetch('http://api/').then(
            () => { document.title = 'LEAK'; },
            () => { document.title = 'BLOCKED'; });`));
      default:
        return send(404, { 'content-type': 'text/plain' }, 'not found');
    }
  });
  const originPort = await listen(origin);

  return {
    originUrl: `http://127.0.0.1:${originPort}`,
    internalUrl,
    stats,
    resetStats() { stats.internalRequests.length = 0; stats.internalConnections = 0; },
    async close() {
      for (const s of [origin, internal]) {
        s.closeAllConnections?.();
        await new Promise((r) => s.close(r));
      }
    },
  };
}

// Is a TCP port reachable? Used to prove the control run really does leak.
export function canConnect(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1', () => { s.destroy(); resolve(true); });
    s.on('error', () => resolve(false));
  });
}
