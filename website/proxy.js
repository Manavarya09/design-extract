// CORS for the API server. The site is static on Cloudflare (designlang.app)
// and calls the live tools on api.designlang.app, with the Supabase token in
// the Authorization header, so browsers send a preflight first.

import { NextResponse } from 'next/server';

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://designlang.app,https://www.designlang.app')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const CORS = {
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
};

export function proxy(request) {
  const origin = request.headers.get('origin') ?? '';
  const allowed = ALLOWED_ORIGINS.includes(origin);

  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: { ...(allowed && { 'Access-Control-Allow-Origin': origin }), ...CORS },
    });
  }

  const response = NextResponse.next();
  if (allowed) response.headers.set('Access-Control-Allow-Origin', origin);
  for (const [k, v] of Object.entries(CORS)) response.headers.set(k, v);
  return response;
}

export const config = {
  matcher: '/api/:path*',
};
