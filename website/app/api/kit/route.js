// /api/kit — Verified Clone. GET ?project= returns the cost, the credits and the
// project's kits; POST { project } builds a kit and streams progress (SSE).
// See lib/kit/service.js.

import { handleList, handleRun } from '../../../lib/kit/service.js';
import { defaultDeps, unavailable } from '../../../lib/kit/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const wrap = (fn) => async (request) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps) : unavailable();
};

export const GET = wrap(handleList);
export const POST = wrap(handleRun);
