// /api/assistant — the AI Design Assistant. POST streams an answer (SSE),
// GET returns the project's conversation, DELETE clears it. See lib/assistant/service.js.

import { handleChat, handleHistory, handleClear } from '../../../lib/assistant/service.js';
import { defaultDeps, unavailable } from '../../../lib/assistant/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const wrap = (fn) => async (request) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps) : unavailable();
};

export const POST = wrap(handleChat);
export const GET = wrap(handleHistory);
export const DELETE = wrap(handleClear);
