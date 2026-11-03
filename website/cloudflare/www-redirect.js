// www.designlang.app -> designlang.app, one permanent redirect that keeps the
// path and query. A separate tiny Worker so the apex site stays pure static
// assets (no Worker invocation per request). Deployed with
// `npx wrangler deploy -c wrangler.www.jsonc`.
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.hostname = 'designlang.app';
    url.protocol = 'https:';
    url.port = '';
    return new Response(null, {
      status: 301,
      headers: { Location: url.toString(), 'Cache-Control': 'public, max-age=86400' },
    });
  },
};
