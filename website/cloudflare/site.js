// The Worker in front of the static export, on both hosts (wrangler.jsonc for
// designlang.app, wrangler.app.jsonc for app.designlang.app). It only decides
// which host a page belongs on (lib/app-routes.js) and otherwise hands the
// request to the static assets untouched.
//
// It runs only where a redirect or rewrite can happen ("run_worker_first" in
// each config): on designlang.app just for the app routes and the shells
// (/log/*, /ds/*, /brief/*), on app.designlang.app
// for everything except /_next/. Every other request is a plain static asset
// request, which Cloudflare does not bill.
import { routeRequest, absolutizeNext, staticShare } from '../lib/app-routes.js';

export function respond(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const route = routeRequest(request.url);
  if (route.action !== 'redirect') return null;
  return new Response(null, {
    status: route.status,
    headers: {
      Location: route.location,
      // The app's "/" is per visit (?welcome=); the host moves are stable.
      'Cache-Control': route.status === 301 ? 'public, max-age=3600' : 'no-store',
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'GET' || request.method === 'HEAD') {
      const route = routeRequest(request.url);
      // Share pages live on the API server; pass them through under this host.
      if (route.action === 'proxy') {
        const res = await fetch(route.location, { method: request.method, headers: { accept: request.headers.get('accept') || 'text/html' } });
        if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
        const headers = new Headers(res.headers);
        headers.delete('content-length');
        return new Response(absolutizeNext(staticShare(await res.text())), { status: res.status, headers });
      }
      // /log/<ref>, /ds/<ref> and /brief/<id>: the one shell page, under this URL.
      if (route.action === 'rewrite') {
        const url = new URL(request.url);
        url.pathname = route.location;
        return env.ASSETS.fetch(new Request(url, request));
      }
    }
    return respond(request) || env.ASSETS.fetch(request);
  },
};
