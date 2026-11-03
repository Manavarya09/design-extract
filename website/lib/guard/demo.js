// The example workspace /guard shows to people who are not signed in, so they
// can see the product before setting it up. Fixed sample data, clearly
// labelled on the page; nothing here is a real customer.

const day = (n) => new Date(Date.UTC(2026, 10, 3) - n * 86400000).toISOString();

const palette = [
  ['primary', '#533afd'], ['primary-hover', '#410dd9'], ['primary-subtle', '#d4dbff'], ['on-primary', '#ffffff'],
  ['accent', '#00954b'], ['bg', '#f9fafe'], ['surface', '#ffffff'], ['text', '#1d1d20'], ['text-muted', '#5d5e65'],
  ['border', '#c2c3ca'], ['danger', '#e24947'],
].map(([role, hex]) => ({ hex, role, cssVar: `--${role}` }));

export const DEMO_RULES = {
  v: 1,
  source: { host: 'acme.example', capturedAt: day(2), snapshotId: null, systemId: null, tuned: true },
  palette,
  typography: { families: [{ family: 'Inter', role: 'body', cssVar: '--font-body' }, { family: 'Sohne', role: 'heading', cssVar: '--font-heading' }], sizes: [12, 14, 16, 19, 23, 28, 33, 40].map((px) => ({ px, cssVar: null })) },
  spacing: [['2xs', 2], ['xs', 4], ['sm', 8], ['md', 12], ['lg', 16], ['xl', 24], ['2xl', 32], ['3xl', 48]].map(([k, px]) => ({ px, cssVar: `--space-${k}` })),
  radii: [['sm', 4], ['md', 8], ['lg', 16], ['full', 999]].map(([k, px]) => ({ px, cssVar: `--radius-${k}` })),
  durations: [{ ms: 150, cssVar: null }, { ms: 300, cssVar: null }],
  banned: [{ value: '#6366f1', kind: 'color', reason: 'framework default indigo, too close to primary' }, { value: 'Comic Sans MS', kind: 'font', reason: '' }],
  tolerance: 10,
  logo: { minWidthPx: 24, clearSpace: 'Keep clear space equal to the height of the mark.', colors: ['#533afd', '#ffffff'], notes: ['Do not stretch, rotate or recolour the logo.'] },
  generatedAt: day(2),
  editedAt: day(1),
};

const series = [];
for (let i = 29; i >= 0; i--) {
  const wobble = Math.round(Math.sin(i / 3) * 4);
  series.push({ day: day(i).slice(0, 10), repos: i % 3 === 1 ? null : Math.min(100, 78 + Math.round((29 - i) / 2) + wobble), site: i % 4 === 0 ? Math.max(70, 94 - (i < 6 ? 12 : 0) + wobble) : null });
}

export const DEMO_PAYLOAD = {
  demo: true,
  workspace: { id: null, role: 'viewer', plan: 'pro' },
  brand: {
    projectId: null, snapshotId: null, systemId: null, strictness: 'block', alertThreshold: 85, alertSlack: true, alertEmail: true,
    siteScore: 86, rules: DEMO_RULES,
    counts: { colors: palette.length, fonts: 2, fontSizes: 8, spacing: 8, radii: 4, durations: 2, banned: 2 },
  },
  projects: [], snapshots: [], systems: [],
  keys: [{ id: 'k1', label: 'Cursor (Maya)', key_prefix: 'dlk_q3Xa', created_at: day(9), last_used_at: day(0) }, { id: 'k2', label: 'Claude Code (CI)', key_prefix: 'dlk_8Lw2', created_at: day(20), last_used_at: day(1) }],
  repos: [{ id: 'r1', full_name: 'acme/web', enabled: true, strictness: null }, { id: 'r2', full_name: 'acme/marketing-site', enabled: true, strictness: 'warn' }, { id: 'r3', full_name: 'acme/design-system', enabled: false, strictness: null }],
  installations: [{ installation_id: 1, account_login: 'acme', account_type: 'Organization' }],
  github: { configured: true, slug: 'designlang-brand-guard' },
  usage: { used: 142, limit: 300, plan: 'pro', line: '142 of 300 PR checks used this month, 158 left. Re-runs on the same commit are free.' },
  scores: { repos: 91, site: 86, checks30: 142 },
  series,
  offBrand: [
    { kind: 'color', value: '#5b3dff', count: 23, files: ['acme/web:src/components/Button.tsx', 'acme/web:src/pages/pricing.css'], pages: ['https://acme.example/pricing'], use: '--primary' },
    { kind: 'color', value: '#6366f1', count: 11, files: ['acme/marketing-site:app/hero.tsx'], pages: [], use: '--primary' },
    { kind: 'spacing', value: '13px', count: 9, files: ['acme/web:src/components/Card.tsx'], pages: [], use: '--space-md' },
    { kind: 'radius', value: '6px', count: 6, files: ['acme/web:src/ui/input.css'], pages: [], use: '--radius-md' },
    { kind: 'font-family', value: 'Comic Sans MS', count: 2, files: ['acme/marketing-site:app/promo.css'], pages: [], use: '--font-body' },
  ],
  activity: [
    { id: 'a1', repo: 'acme/web', pr_number: 482, kind: 'fix', conclusion: null, score: null, errors: 0, warnings: 0, fixable: 7, files: 3, created_at: day(0) },
    { id: 'a2', repo: 'acme/web', pr_number: 482, kind: 'check', conclusion: 'failure', score: 71, errors: 4, warnings: 3, fixable: 7, files: 3, created_at: day(0) },
    { id: 'a3', repo: 'acme/marketing-site', pr_number: 97, kind: 'check', conclusion: 'success', score: 100, errors: 0, warnings: 0, fixable: 0, files: 5, created_at: day(1) },
    { id: 'a4', repo: 'acme/web', pr_number: 479, kind: 'check', conclusion: 'neutral', score: 88, errors: 0, warnings: 2, fixable: 2, files: 2, created_at: day(2) },
  ],
  steps: [
    { id: 'brand', done: true, label: 'Choose the brand' },
    { id: 'editor', done: true, label: 'Connect your AI editor' },
    { id: 'github', done: true, label: 'Guard pull requests' },
    { id: 'site', done: true, label: 'Watch the live site' },
  ],
  mcpUrl: 'https://designlang.app/api/mcp',
  siteUrl: 'https://designlang.app',
};
