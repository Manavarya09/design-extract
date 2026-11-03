// GET /api/guard/agent-file?workspace=<id>&kind=agents|cursor|claude
// The brand section as a file to drop into a repo. Any member may download it.

import { guardContext } from '../../../../lib/guard/http.js';
import { fail, siteUrl } from '../../../../lib/guard/service.js';
import { sanitizeRules } from '../../../../lib/guard/rules.js';
import { renderAgentFile, AGENT_FILES } from '../../../../lib/guard/agent-files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const kind = new URL(request.url).searchParams.get('kind');
  if (!Object.hasOwn(AGENT_FILES, kind || '')) return fail(400, 'bad_kind', 'kind is agents, cursor or claude.');
  const ctx = await guardContext(request);
  if (ctx instanceof Response) return ctx;
  const brand = await ctx.store.brandFor(ctx.workspaceId);
  if (!brand?.rules) return fail(409, 'no_brand', 'Choose the brand first.');
  const text = renderAgentFile(sanitizeRules(brand.rules), kind, { strictness: brand.strictness, mcpUrl: `${siteUrl()}/api/mcp` });
  return new Response(text, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="${AGENT_FILES[kind].filename}"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
