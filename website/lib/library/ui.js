// The UI components and app screens: the second half of the library. Each
// one is a file in registry/ui with a demo in registry/ui/demos and a short
// description in registry/ui/meta. They use the same theme as the website
// sections, so a fitting made for one fits the other.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');

const ORDER = [
  ['Buttons and inputs', ['button', 'input', 'textarea', 'select', 'combobox', 'switch', 'checkbox', 'radio-group', 'segmented-control', 'slider', 'otp-input', 'date-picker', 'file-upload']],
  ['Overlays', ['dialog', 'drawer', 'dropdown-menu', 'command-palette', 'tooltip', 'toast']],
  ['Navigation', ['tabs', 'accordion', 'breadcrumb', 'pagination', 'sidebar-shell']],
  ['Data display', ['data-table', 'stat-cards', 'chart-card', 'notification-list', 'avatar-group', 'badge', 'kbd', 'skeleton', 'empty-state']],
  ['AI', ['prompt-input', 'ai-thread']],
  ['App screens', ['sign-in', 'sign-up', 'onboarding-steps', 'settings-page', 'unsaved-changes-bar', 'team-members', 'billing-card']],
];

const item = (slug, group) => {
  const m = JSON.parse(readFileSync(join(WEB, `registry/ui/meta/${slug}.json`), 'utf8'));
  return { slug, name: m.name, component: m.component, client: Boolean(m.client), summary: m.summary, access: m.access, radix: Boolean(m.radix), group, kind: 'ui', file: `registry/ui/${slug}.tsx` };
};

export const UI_GROUPS = ORDER.map(([group, slugs]) => ({ group, items: slugs.filter((slug) => existsSync(join(WEB, `registry/ui/meta/${slug}.json`)) && existsSync(join(WEB, `registry/ui/${slug}.tsx`))).map((slug) => item(slug, group)) }));
export const UI_ITEMS = UI_GROUPS.flatMap((g) => g.items);
export const UI_COUNT = UI_ITEMS.length;
