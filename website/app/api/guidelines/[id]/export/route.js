// GET /api/guidelines/:id/export?format=md|html|pdf&white_label=1

import { handleExport } from '../../../../../lib/guidelines/service.js';
import { defaultDeps, unavailable } from '../../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request, { params }) {
  const deps = defaultDeps();
  return deps ? handleExport(request, deps, (await params).id) : unavailable();
}
