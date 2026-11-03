// Plain-text output of identifyFonts() for the CLI.

const KIND_TEXT = {
  open: 'open source host',
  adobe: 'Adobe Fonts',
  commercial: 'paid font service',
  cdn: 'font CDN',
  'self-hosted': 'self-hosted',
  local: 'installed on the visitor\'s device',
  unknown: 'unknown',
};

const REASONS = {
  blocked: 'not fetched (address not allowed)',
  too_large: 'file over the size cap',
  timeout: 'timed out',
  network: 'download failed',
  unreadable: 'not a readable font file',
  not_sampled: 'not sampled',
};

export function describeFailure(reason) {
  if (!reason) return 'not read';
  return REASONS[reason] || (reason.startsWith('http_') ? `server answered ${reason.slice(5)}` : reason);
}

/** Lines to print for one identified family. */
export function formatFontLines(font) {
  const lines = [];
  const where = font.provider?.label || KIND_TEXT[font.kind] || 'unknown';
  lines.push(`${font.family}  (${where})`);
  const nt = font.nameTable;
  if (nt) {
    const bits = [];
    if (nt.family && nt.family !== font.family) bits.push(`file name: ${nt.family}${nt.subfamily ? ` ${nt.subfamily}` : ''}`);
    else if (nt.subfamily) bits.push(`style: ${nt.subfamily}`);
    if (nt.version) bits.push(nt.version.replace(/^Version\s*/i, 'v'));
    if (nt.foundry) bits.push(`foundry: ${nt.foundry}`);
    if (nt.designer && nt.designer !== nt.foundry) bits.push(`designer: ${nt.designer}`);
    if (font.variable) bits.push(`variable (${(font.axes || []).map((a) => a.tag).join(', ')})`);
    if (bits.length) lines.push(`  ${bits.join(' / ')}`);
  } else {
    const failed = font.files.find((f) => f.analysed === false);
    lines.push(`  ${font.files.length ? describeFailure(failed?.reason) : 'no font file URL found'}`);
  }
  const formats = [...new Set(font.files.map((f) => f.format).filter((f) => f && f !== 'unknown'))];
  if (formats.length) lines.push(`  files: ${font.files.length} (${formats.join(', ')})`);
  return lines;
}
