// /api/assistant/key — the user's own OpenAI or Anthropic key. GET says whether one is
// saved (masked, never the key), POST saves it encrypted, DELETE removes it.
// (CORS allows POST and DELETE but not PUT, so saving is a POST.)

import { handleKeyStatus, handleKeySave, handleKeyDelete } from '../../../../lib/assistant/service.js';
import { defaultDeps, unavailable } from '../../../../lib/assistant/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const wrap = (fn) => async (request) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps) : unavailable();
};

export const GET = wrap(handleKeyStatus);
export const POST = wrap(handleKeySave);
export const DELETE = wrap(handleKeyDelete);
