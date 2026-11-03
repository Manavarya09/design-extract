// POST /api/extension/save  { url }
// The extension's "Save to my projects": reads the page for real, spends one
// credit and saves a Vault project (or a new snapshot of the site's existing one).

import { handleSave } from '../../../../lib/extension/service.js';
import { defaultDeps, unavailable } from '../../../../lib/extension/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(request) {
  const deps = defaultDeps();
  return deps ? handleSave(request, deps) : unavailable();
}
