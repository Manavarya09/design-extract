// GET /api/context/figma — validated DTCG for the key's project, for the Figma
// plugin and the Preview Gate baseline. Bearer context token; see
// lib/integrations/figma-api.js. (CORS for the plugin's null origin: proxy.js.)

import { handleFigma } from '../../../../lib/integrations/figma-api.js';
import { defaultDeps, unavailable } from '../../../../lib/context/deps.js';
import { contextExtras } from '../../../../lib/integrations/store.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const deps = defaultDeps();
  return deps ? handleFigma(request, { ...deps, store: { ...deps.store, ...contextExtras } }) : unavailable();
}
