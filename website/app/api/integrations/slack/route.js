// GET | POST | PATCH | DELETE /api/integrations/slack
// Connect, test, configure and disconnect a Slack incoming webhook.

import { handleSlack } from '../../../../lib/integrations/api.js';
import { integrationsDeps, unavailable } from '../../../../lib/integrations/store.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function run(request) {
  const deps = integrationsDeps();
  return deps ? handleSlack(request, deps) : unavailable();
}

export const GET = run;
export const POST = run;
export const PATCH = run;
export const DELETE = run;
