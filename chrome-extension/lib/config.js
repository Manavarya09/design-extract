// Where the extension talks to. The API host must match host_permissions in
// manifest.json; the site host is only ever opened as a link.

export const API_BASE = 'https://api.designlang.app';
export const SITE_BASE = 'https://designlang.app';
export const KEY_PAGE = `${SITE_BASE}/extension#key`;
export const KEY_PATTERN = /^dlx_[A-Za-z0-9_-]{43}$/;
