// GET /api/vault/systems/:id/export?file=css/system.css
//   no `file`: the list of files. With `file`: that file's contents.
// Files: tokens/system.dtcg.json, tokens/system.light.dtcg.json, tokens/system.dark.dtcg.json,
// css/system.css, tailwind/theme.css, figma/variables.json, figma/plugin-payload.json,
// EXPLAIN.md, CONTRAST.md, system.json

import { fail, readLimits, requireUser } from '../../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../../lib/workspace/access.js';
import { isUuid } from '../../../../../../lib/vault/files.js';
import { SYSTEM_COLUMNS, contentTypeFor, exportFiles, systemsAllowed } from '../../../../../../lib/systems/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return fail(404, 'not_found', 'System not found.');
  const { data: row } = await auth.db.from('systems').select(SYSTEM_COLUMNS).eq('id', id).maybeSingle();
  if (!row) return fail(404, 'not_found', 'System not found.');
  const access = await projectAccess(auth.db, auth.user, row.project_id);
  if (access instanceof Response) return access;
  if (!systemsAllowed(await readLimits(auth.db, auth.user))) return fail(402, 'pro_required', 'Token systems are part of Pro.');

  const files = exportFiles(row);
  const file = new URL(request.url).searchParams.get('file');
  if (!file) return Response.json({ files: Object.keys(files) });
  if (!Object.hasOwn(files, file)) return fail(404, 'not_found', 'No such file.');
  return new Response(files[file], { headers: { 'content-type': contentTypeFor(file), 'cache-control': 'no-store' } });
}
