// Which plan gets what. The values live in public.plans (the columns added by
// 20261111000500_agency.sql) and come back from agency_features(); this file
// only turns a refusal into the same answer everywhere.

export const FEATURES = {
  white_label: { label: 'White-label reports', plan: 'Agency' },
  bulk_access: { label: 'Bulk extraction', plan: 'Agency' },
  auth_crawl: { label: 'Authenticated crawling', plan: 'Agency' },
  api_access: { label: 'The API', plan: 'Pro' },
};

// Whatever the database sent, as a closed set of values. Missing means no.
export function normalizeFeatures(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    plan: typeof r.plan === 'string' ? r.plan : 'free',
    white_label: r.white_label === true,
    bulk_access: r.bulk_access === true,
    auth_crawl: r.auth_crawl === true,
    api_access: r.api_access === true,
    api_rate_per_min: Math.max(0, Math.floor(Number(r.api_rate_per_min) || 0)),
    bulk_max_urls: Math.max(0, Math.floor(Number(r.bulk_max_urls) || 0)),
    // The workspace whose plan grants these features (and is billed for them).
    workspace_id: typeof r.workspace_id === 'string' ? r.workspace_id : null,
  };
}

// null when allowed, else { status, code, error } for a 403.
export function gate(features, feature) {
  const info = FEATURES[feature];
  if (!info) throw new Error(`unknown feature ${feature}`);
  if (features && features[feature] === true) return null;
  return {
    status: 403,
    code: 'plan_required',
    error: `${info.label} ${info.label.endsWith('s') ? 'are' : 'is'} on the ${info.plan} plan${info.plan === 'Pro' ? ' and above' : ''}.`,
    feature,
  };
}
