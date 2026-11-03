// /api/guidelines/:id — read a document, or change one block of it.

import { handleGet, handleEdit } from '../../../../lib/guidelines/service.js';
import { defaultDeps, unavailable } from '../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const wrap = (fn) => async (request, { params }) => {
  const deps = defaultDeps();
  return deps ? fn(request, deps, (await params).id) : unavailable();
};

export const GET = wrap(handleGet);
export const PATCH = wrap(handleEdit);
