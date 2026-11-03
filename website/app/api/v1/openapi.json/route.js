// GET /api/v1/openapi.json   the API description, open to anyone

import { openApiSpec } from '../../../../lib/agency/openapi.js';

export const runtime = 'nodejs';

export async function GET(request) {
  const base = (process.env.NEXT_PUBLIC_API_BASE || new URL(request.url).origin).replace(/\/$/, '');
  return Response.json(openApiSpec(base), { headers: { 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' } });
}
