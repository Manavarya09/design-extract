// /api/guidelines — the AI brand guidelines writer. GET returns the project's
// document and what writing costs, POST writes (or returns the cached) one.
// See lib/guidelines/service.js.

import { handleCurrent, handleGenerate } from '../../../lib/guidelines/service.js';
import { defaultDeps, unavailable } from '../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const wrap = (fn) => async (request) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps) : unavailable();
};

export const GET = wrap(handleCurrent);
export const POST = wrap(handleGenerate);
