// GET /api/log/[ref]/shot/[entry]/[side]   side = before | after
//
// A screenshot of one published change, read from the Vault's files on the
// VM disk. Served only when the owner turned screenshots on for this log, and
// only for an entry of this log. The ids come from our own row, never from
// the URL, so the path can't be steered.

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { db, notFound, unavailable } from '../../../../../../../lib/changelog/http.js';
import { getPublicEntry } from '../../../../../../../lib/changelog/publish.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request, { params }) {
  const { ref, entry, side } = await params;
  const client = db();
  if (!client) return unavailable();
  if (!UUID.test(entry) || (side !== 'before' && side !== 'after') || !process.env.DATA_DIR) return notFound();

  const found = await getPublicEntry(client, ref, entry);
  if (!found || !found.log.show_screenshots) return notFound();
  const id = found.entry.payload?.shots?.[side === 'before' ? 'from' : 'to'];
  if (!id || !UUID.test(id)) return notFound();

  const file = join(process.env.DATA_DIR, 'vault', id, 'shot.webp');
  try {
    const s = await stat(file);
    return new Response(Readable.toWeb(createReadStream(file)), {
      headers: {
        'content-type': 'image/webp',
        'content-length': String(s.size),
        'cache-control': 'public, max-age=86400',
        'x-robots-tag': 'noindex',
        'access-control-allow-origin': '*',
      },
    });
  } catch {
    // Past screenshot retention, or the disk was lost: the page shows "expired".
    return notFound();
  }
}
