// The repo as a ZIP buffer (server side).

import JSZip from 'jszip';
import { buildRepoFiles } from './repo.js';

/** { filename, buffer } for a finished kit. */
export async function buildKitZip(kit) {
  const { slug, files } = buildRepoFiles(kit);
  const zip = new JSZip();
  const root = `${slug}-kit`;
  // A fixed date keeps the same kit byte-identical when downloaded twice.
  const date = new Date('2026-01-01T00:00:00Z');
  for (const [path, text] of Object.entries(files)) zip.file(`${root}/${path}`, text, { date });
  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  return { filename: `${root}.zip`, buffer };
}
