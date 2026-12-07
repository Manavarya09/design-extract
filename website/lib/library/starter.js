// "Build my library": a few questions about what someone is making, and from
// the answers a short list of library items that fit it, each with the reason
// it was picked. Pure: the questions, the recipes and the brief that goes at
// the head of the combined prompt. The dialog on /library asks; this decides.
//
// The recipes are hand-written lists, not a score: a marketing site needs a
// navigation bar whatever anyone types. The one loose part is the free-text
// answer, which goes through the describe-it search.

import { search } from './search.js';

export const QUESTIONS = [
  {
    key: 'building', ask: 'What are you building?', many: false,
    options: [
      { key: 'site', label: 'A marketing site', hint: 'Landing page, pricing, sign-up' },
      { key: 'product', label: 'A web app or dashboard', hint: 'Signed-in screens, tables, settings' },
      { key: 'shop', label: 'An online shop', hint: 'Products, bag, checkout' },
      { key: 'app', label: 'A mobile app', hint: 'React Native screens' },
      { key: 'studio', label: 'A portfolio or studio site', hint: 'Big pictures, slow motion' },
    ],
  },
  {
    key: 'field', ask: 'What is it for?', many: false,
    options: [
      { key: 'health', label: 'Health and clinics' },
      { key: 'finance', label: 'Money and banking' },
      { key: 'retail', label: 'Shopping and fashion' },
      { key: 'food', label: 'Food and delivery' },
      { key: 'travel', label: 'Travel' },
      { key: 'fitness', label: 'Fitness and habits' },
      { key: 'media', label: 'Music, reading and media' },
      { key: 'tools', label: 'Software and developer tools' },
      { key: 'learning', label: 'Learning' },
      { key: 'other', label: 'Something else' },
    ],
  },
  {
    key: 'feel', ask: 'How should it move?', many: false,
    options: [
      { key: 'quick', label: 'Quick and quiet', hint: 'Product motion: 150 to 300ms, never in the way' },
      { key: 'cinematic', label: 'Slow and cinematic', hint: 'Long eases, masks and scroll scenes' },
      { key: 'playful', label: 'Playful', hint: 'Springs, pops and a little bounce' },
      { key: 'still', label: 'Hardly at all', hint: 'Fades and focus only' },
    ],
  },
  {
    key: 'needs', ask: 'What do you need first?', many: true,
    options: [
      { key: 'accounts', label: 'Sign in and accounts' },
      { key: 'payments', label: 'Pricing and payments' },
      { key: 'data', label: 'Charts and figures' },
      { key: 'forms', label: 'Forms' },
      { key: 'navigation', label: 'Navigation' },
      { key: 'feedback', label: 'Loading and messages' },
      { key: 'lists', label: 'Lists and search' },
      { key: 'landing', label: 'A landing page' },
    ],
  },
];

const BUILDING = {
  site: ['navbar', 'hero-product', 'logo-row', 'feature-grid', 'feature-split', 'testimonial-wall', 'faq', 'cta-band', 'footer'],
  product: ['sidebar-shell', 'stat-cards', 'data-table', 'command-palette', 'dialog', 'dropdown-menu', 'toast', 'tabs', 'settings-page', 'empty-state'],
  shop: ['announcement-bar', 'navbar', 'hero-product', 'motion-zoom-card', 'card-carousel', 'drawer', 'toast', 'testimonial-quote', 'newsletter', 'footer'],
  app: ['mobile-welcome', 'mobile-sign-in', 'mobile-settings', 'mobile-profile', 'mobile-empty-state', 'mobile-loading-skeleton', 'mobile-no-connection', 'motion-bottom-sheet'],
  studio: ['navbar', 'motion-line-reveal', 'motion-slow-settle', 'motion-menu-overlay', 'hover-image-list', 'sideways-gallery', 'motion-gallery-swap', 'footer-reveal', 'footer'],
};

// By field: screens for an app, pieces for the web.
const FIELD = {
  health: { app: ['mobile-calendar-day', 'mobile-habit-tracker', 'mobile-sleep-report', 'mobile-notifications'], web: ['date-picker', 'input', 'onboarding-steps', 'how-it-works'] },
  finance: { app: ['mobile-money-home', 'mobile-wallet-cards', 'mobile-send-money', 'mobile-verify-code'], web: ['stat-cards', 'chart-card', 'data-table', 'counting-number'] },
  retail: { app: ['mobile-product-detail', 'mobile-cart', 'mobile-checkout', 'mobile-payment-success'], web: ['motion-zoom-card', 'card-carousel', 'motion-image-reveal', 'drawer'] },
  food: { app: ['mobile-food-home', 'mobile-meal-detail', 'mobile-cart', 'mobile-order-tracking'], web: ['card-carousel', 'motion-image-reveal', 'motion-zoom-card', 'testimonial-quote'] },
  travel: { app: ['mobile-boarding-pass', 'mobile-trip-summary', 'mobile-place-detail', 'mobile-search'], web: ['date-picker', 'combobox', 'motion-parallax', 'sideways-gallery'] },
  fitness: { app: ['mobile-fitness-today', 'mobile-habit-tracker', 'mobile-sleep-report', 'mobile-plans'], web: ['stat-cards', 'chart-card', 'liquid-gauge', 'counting-number'] },
  media: { app: ['mobile-now-playing', 'mobile-reading-home', 'mobile-article', 'mobile-search'], web: ['card-carousel', 'hover-image-list', 'motion-lightbox', 'newsletter'] },
  tools: { app: ['mobile-inbox', 'mobile-notifications', 'mobile-search', 'mobile-chat-thread'], web: ['command-palette', 'kbd', 'typed-line', 'comparison-table'] },
  learning: { app: ['mobile-reading-home', 'mobile-article', 'mobile-habit-tracker', 'mobile-search'], web: ['accordion', 'onboarding-steps', 'how-it-works', 'motion-step-progress'] },
  other: { app: [], web: [] },
};

const FEEL = {
  quick: ['motion-ease-out', 'motion-press-scale', 'motion-dialog', 'motion-toast', 'motion-height-auto', 'motion-exit-faster'],
  cinematic: ['motion-line-reveal', 'motion-image-reveal', 'motion-rise-in', 'motion-parallax', 'motion-smooth-scroll', 'motion-roll-link', 'motion-fill-button'],
  playful: ['motion-bouncy-spring', 'motion-pop', 'motion-switch', 'motion-success-state', 'magnetic-pull', 'click-burst'],
  still: ['motion-fade', 'motion-focus-ring'],
};

const NEEDS = {
  accounts: { app: ['mobile-sign-in', 'mobile-create-account', 'mobile-verify-code'], web: ['sign-in', 'sign-up', 'onboarding-steps'] },
  payments: { app: ['mobile-plans', 'mobile-checkout', 'mobile-payment-success'], web: ['pricing-table', 'billing-card'] },
  data: { app: ['mobile-money-home', 'mobile-fitness-today'], web: ['stat-cards', 'chart-card', 'data-table'] },
  forms: { app: ['mobile-edit-profile', 'motion-error-shake', 'motion-floating-label'], web: ['input', 'select', 'combobox', 'date-picker', 'file-upload', 'motion-error-shake'] },
  navigation: { app: ['motion-segmented-pill', 'motion-card-to-page'], web: ['navbar', 'tabs', 'breadcrumb', 'command-palette', 'motion-nav-marker'] },
  feedback: { app: ['mobile-loading-skeleton', 'mobile-notifications', 'motion-pull-to-refresh', 'motion-success-state'], web: ['toast', 'skeleton', 'empty-state', 'motion-button-loading', 'motion-success-state'] },
  lists: { app: ['mobile-search', 'mobile-inbox', 'motion-swipe-actions'], web: ['data-table', 'pagination', 'motion-list-insert', 'motion-drag-reorder'] },
  landing: { app: ['mobile-welcome'], web: ['hero-signup', 'feature-grid', 'testimonial-wall', 'cta-band'] },
};

/** Every slug a recipe names, for the test that checks they all exist. */
export const RECIPE_SLUGS = [...new Set([
  ...Object.values(BUILDING).flat(), ...Object.values(FEEL).flat(),
  ...Object.values(FIELD).flatMap((f) => [...f.app, ...f.web]), ...Object.values(NEEDS).flatMap((f) => [...f.app, ...f.web]),
])];

const option = (key, value) => QUESTIONS.find((q) => q.key === key)?.options.find((o) => o.key === value);
const lower = (label) => label[0].toLowerCase() + label.slice(1);

export const LIMIT = 30;

/**
 * The library for a set of answers: { building, field, feel, needs: [], words }.
 * Returns the picks in build order, each { slug, why }. `index` is the search
 * index, used for the free-text answer only.
 */
export function pickLibrary(answers, index) {
  const side = answers.building === 'app' ? 'app' : 'web';
  const picks = [];
  const seen = new Set();
  const add = (slugs, why) => { for (const slug of slugs || []) if (!seen.has(slug)) { seen.add(slug); picks.push({ slug, why }); } };
  const building = option('building', answers.building);
  const field = option('field', answers.field);
  const feel = option('feel', answers.feel);
  if (building) add(BUILDING[answers.building], `The frame of ${lower(building.label)}`);
  if (field && answers.field !== 'other') add(FIELD[answers.field][side], `For ${lower(field.label)}`);
  for (const need of answers.needs || []) { const o = option('needs', need); if (o) add(NEEDS[need][side], `You asked for ${lower(o.label)}`); }
  if (feel) add(FEEL[answers.feel], `Motion: ${lower(feel.label)}`);
  const words = String(answers.words || '').trim().slice(0, 300);
  if (words && index) {
    // Only the close ones: a weak fourth result is noise in a short list.
    const found = search(index, words, 4);
    add(found.filter((r) => r.score >= found[0].score * 0.6).map((r) => r.item.slug), 'Matches what you described');
  }
  return picks.slice(0, LIMIT);
}

/** The head of the combined prompt: the project, the order, the shared rules. */
export function projectBrief(answers, items) {
  const building = option('building', answers.building);
  const field = option('field', answers.field);
  const feel = option('feel', answers.feel);
  const native = items.filter((s) => s.kind === 'app').length;
  const p = [];
  p.push(`You are building the interface for ${building ? lower(building.label) : 'a product'}${field && answers.field !== 'other' ? `, in ${lower(field.label)}` : ''}.`);
  const words = String(answers.words || '').trim().slice(0, 300);
  if (words) p.push('', `In the owner's words: "${words.replace(/"/g, "'")}"`);
  p.push('', `Below are ${items.length} briefs, one per piece. Build them in the order given: the first ones are the frame the others sit in. Each brief is complete by itself; where two disagree, the later, more specific one wins.`);
  p.push('', '## Shared rules', '');
  p.push('- One theme for everything. Define the colour variables once (background, foreground, card, popover, primary, secondary, muted, accent, border, input, ring, each with its foreground) and take every colour from them. A light theme and a dark one.');
  p.push('- One type scale, one spacing scale and one corner radius, set once and reused.');
  if (feel) p.push(`- Motion is ${lower(feel.label)}${feel.hint ? ` (${lower(feel.hint)})` : ''}. With \`prefers-reduced-motion: reduce\` nothing travels: states change with a short fade or at once.`);
  if (native) p.push(`- ${native === items.length ? 'Everything' : `${native} of the pieces`} ${native === 1 ? 'is a' : 'are'} React Native screen${native === 1 ? '' : 's'} (TypeScript, NativeWind). ${native === items.length ? '' : 'The rest is React 19 with Tailwind CSS 4. '}Keep shared parts (buttons, fields, list rows) in one place and reuse them across screens.`);
  else p.push('- React 19 with TypeScript and Tailwind CSS 4. Shared parts (buttons, fields, cards) are built once and reused by the larger pieces.');
  p.push('- Plain, direct copy. No emoji. People are shown as initials. Use believable content for the field, not lorem ipsum.');
  p.push('- After each piece, check it against the "Done when" list in its brief before starting the next.');
  p.push('', '## The pieces, in order', '', ...items.map((s, i) => `${i + 1}. ${s.name} (\`${s.component || s.slug}\`)`), '');
  return p.join('\n');
}

/** A name for the library, from the answers. */
export function libraryName(answers) {
  const building = option('building', answers.building);
  const field = option('field', answers.field);
  const what = { site: 'marketing site', product: 'web app', shop: 'shop', app: 'mobile app', studio: 'studio site' }[answers.building] || 'project';
  return `${field && answers.field !== 'other' ? `${field.label}: ` : ''}${building ? what : 'project'} library`.replace(/^./, (c) => c.toUpperCase());
}
