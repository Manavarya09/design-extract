// /api/retheme: "your app in any site's design". GET ?project= returns the
// monthly allowance, the connected repos and a preview of the new theme; POST
// { project, connection_id, options } re-themes the repo and streams progress
// (SSE), ending in a draft pull request. See lib/retheme/service.js.

import { handleInfo, handleRun } from '../../../lib/retheme/service.js';
import { defaultDeps, unavailable } from '../../../lib/retheme/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 800;

const wrap = (fn) => async (request) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps) : unavailable();
};

export const GET = wrap(handleInfo);
export const POST = wrap(handleRun);
