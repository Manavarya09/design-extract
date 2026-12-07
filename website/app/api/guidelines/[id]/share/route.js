// /api/guidelines/:id/share — public links to a document: create (the token is
// shown once), list, and revoke.

import { handleShareCreate, handleShareList, handleShareRevoke } from '../../../../../lib/guidelines/service.js';
import { defaultDeps, unavailable } from '../../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const wrap = (fn) => async (request, { params }) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps, (await params).id) : unavailable();
};

export const GET = wrap(handleShareList);
export const POST = wrap(handleShareCreate);
export const DELETE = wrap(handleShareRevoke);
