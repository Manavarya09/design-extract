// Labels and formatting for the /intel pages and /brief/<id>. Pure.

export const CATEGORY_LABEL = { pricing: 'Pricing', launch: 'Launch', content: 'Positioning', design: 'Design', tech: 'Tech' };
export const SEVERITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
export const STATUS_LABEL = {
  active: { label: 'Watching', tone: 'ok' },
  failing: { label: "Can't reach", tone: 'bad' },
  paused: { label: 'Paused', tone: 'idle' },
  blocked: { label: 'Blocked', tone: 'bad' },
};
export const KIND_LABEL = {
  price_changed: 'Price change', price_model_changed: 'Pricing model', tier_added: 'New plan', tier_removed: 'Plan removed', tier_renamed: 'Plan renamed',
  features_changed: 'Plan features', new_hero: 'New hero', headline_changed: 'Headline', value_prop_changed: 'Value proposition', cta_changed: 'Call to action',
  hero_theme: 'Hero theme', launch_announcement: 'Announcement', new_badge: '"New" badge', nav_added: 'New in nav', nav_removed: 'Left the nav',
  changelog_post: 'Changelog', blog_post: 'Blog', page_added: 'New page', page_removed: 'Page removed', rebrand: 'Rebrand', brand_color: 'Brand colour',
  type_change: 'Typography', site_theme: 'Site theme', shape_change: 'Shapes', layout_change: 'Layout', stack_added: 'Stack', stack_removed: 'Stack', stack_changed: 'Stack',
};

export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return String(url || ''); } };

export function ago(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 90) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 14) return `${d} days ago`;
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export const dayMonth = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const weekRange = (p) => (p ? `${dayMonth(p.from)} – ${dayMonth(p.to)}` : '');

/** Two letters for a competitor's monogram. */
export function monogram(name) {
  const w = String(name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/);
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase();
}

/** The id at the end of /brief/<id>, or ?id=. */
export function briefIdFromLocation(loc) {
  const m = /\/brief\/([A-Za-z0-9_-]{22})\/?$/.exec(loc?.pathname || '');
  if (m) return m[1];
  const q = new URLSearchParams(loc?.search || '').get('id');
  return q && /^[A-Za-z0-9_-]{22}$/.test(q) ? q : null;
}

export const pct = (n) => `${Math.round((n || 0) * 100)}%`;
