// What a fetched file is, from its first bytes: type and pixel size for the
// image formats a site's logos, favicons and social images come in. Never
// trusts the Content-Type header, since the bytes are what get stored.

const u16be = (b, o) => (b[o] << 8) | b[o + 1];
const u16le = (b, o) => b[o] | (b[o + 1] << 8);
const u32be = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u32le = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

function jpegSize(b) {
  let o = 2;
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) { o++; continue; }
    const m = b[o + 1];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { o += 2; continue; }
    const len = u16be(b, o + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: u16be(b, o + 5), w: u16be(b, o + 7) };
    o += 2 + len;
  }
  return null;
}

function webpSize(b) {
  const tag = b.toString('latin1', 12, 16);
  if (tag === 'VP8 ') return { w: u16le(b, 26) & 0x3fff, h: u16le(b, 28) & 0x3fff };
  if (tag === 'VP8L') {
    const v = u32le(b, 21);
    return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 };
  }
  if (tag === 'VP8X') return { w: (b[24] | (b[25] << 8) | (b[26] << 16)) + 1, h: (b[27] | (b[28] << 8) | (b[29] << 16)) + 1 };
  return null;
}

/** { type, ext, width, height } or null when the bytes are not a known image. */
export function imageInfo(buffer) {
  const b = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG') return { type: 'image/png', ext: 'png', width: u32be(b, 16), height: u32be(b, 20) };
  if (b[0] === 0xff && b[1] === 0xd8) { const s = jpegSize(b); return { type: 'image/jpeg', ext: 'jpg', width: s?.w || null, height: s?.h || null }; }
  if (b.toString('latin1', 0, 3) === 'GIF') return { type: 'image/gif', ext: 'gif', width: u16le(b, 6), height: u16le(b, 8) };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') { const s = webpSize(b); return { type: 'image/webp', ext: 'webp', width: s?.w || null, height: s?.h || null }; }
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) {
    // ICO: the largest entry in the directory.
    const n = u16le(b, 4);
    let w = 0, h = 0;
    for (let i = 0; i < n && 6 + i * 16 + 2 <= b.length; i++) {
      const ew = b[6 + i * 16] || 256, eh = b[7 + i * 16] || 256;
      if (ew > w) { w = ew; h = eh; }
    }
    return { type: 'image/x-icon', ext: 'ico', width: w || null, height: h || null };
  }
  if (b.toString('latin1', 4, 8) === 'ftyp' && /avif|avis/.test(b.toString('latin1', 8, 16))) return { type: 'image/avif', ext: 'avif', width: null, height: null };
  const head = b.toString('utf8', 0, Math.min(b.length, 600)).trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)?(<!doctype svg[^>]*>\s*)?<svg[\s>]/i.test(head)) {
    const vb = /viewBox\s*=\s*["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(head);
    const w = /\swidth\s*=\s*["']([\d.]+)(?:px)?["']/i.exec(head);
    const h = /\sheight\s*=\s*["']([\d.]+)(?:px)?["']/i.exec(head);
    return {
      type: 'image/svg+xml', ext: 'svg',
      width: vb ? Number(vb[1]) : w ? Number(w[1]) : null, height: vb ? Number(vb[2]) : h ? Number(h[1]) : null,
    };
  }
  return null;
}
