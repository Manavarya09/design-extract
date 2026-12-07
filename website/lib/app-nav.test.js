import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NAV, NAV_ITEMS, activeItem, navActions, pricingAction, forProjectHref, isLocked, itemHref, matchScore, navItem, paletteResults, planState, showUpgrade,
} from './app-nav.js';
import { FEATURES } from './paywall.js';

test('the sidebar tells one story: your sites, put them to work, the market, account', () => {
  assert.deepEqual(NAV.map((g) => g.label), [null, 'Your sites', 'Put it to work', 'Market', 'Account']);
  assert.deepEqual(NAV_ITEMS.map((i) => i.label), ['Home', 'Projects', 'Changes', 'Re-theme a repo', 'AI editors', 'Competitors', 'Team', 'Usage & billing', 'Settings']);
  assert.ok(NAV_ITEMS.length <= 10, 'the sidebar stays short');
  assert.equal(new Set(NAV_ITEMS.map((i) => i.id)).size, NAV_ITEMS.length);
});

test('every lock opens paywall copy that exists', () => {
  for (const i of NAV_ITEMS.filter((x) => x.min)) assert.ok(FEATURES[i.feature], `${i.id}: ${i.feature}`);
});

test('paid plans never see an upgrade prompt', () => {
  assert.equal(showUpgrade(planState({ profilePaid: true })), false);
  assert.equal(showUpgrade(planState({ creditPlan: 'pro' })), false);
  assert.equal(showUpgrade(planState({ workspacePlan: 'team' })), false);
  assert.equal(showUpgrade(planState({ workspacePlan: 'agency', creditPlan: 'free' })), false);
  // Straight back from checkout, before the webhook has landed.
  assert.equal(showUpgrade(planState({ welcomePlan: 'pro' })), false);
  assert.equal(showUpgrade(planState({})), true);
  assert.equal(showUpgrade(planState({ creditPlan: 'free', workspacePlan: 'free' })), true);
  assert.equal(showUpgrade(planState({ welcomePlan: 'gold' })), true, 'an unknown plan in the URL is ignored');
  assert.equal(showUpgrade(null), true);
});

test('the highest plan wins and names itself', () => {
  assert.deepEqual(planState({ profilePaid: true, workspacePlan: 'agency' }), { plan: 'agency', paid: true, name: 'Agency' });
  assert.deepEqual(planState({ creditPlan: 'pro' }), { plan: 'pro', paid: true, name: 'Pro' });
  assert.deepEqual(planState(), { plan: 'free', paid: false, name: 'Free' });
});

test('locks: Pro tools for free, nothing locked on Pro', () => {
  const free = planState();
  const pro = planState({ profilePaid: true });
  assert.equal(isLocked(navItem('retheme'), free), true);
  assert.equal(isLocked(navItem('retheme'), pro), false);
  assert.equal(isLocked(navItem('projects'), free), false);
  assert.equal(isLocked(navItem('monitors'), free), true);
  assert.equal(NAV_ITEMS.filter((i) => isLocked(i, pro)).length, 0);
});

test('items without a project open their page directly', () => {
  for (const i of NAV_ITEMS) assert.equal(itemHref(i, 'p1'), i.path);
  assert.equal(forProjectHref('projects', 'p9'), null);
  assert.equal(forProjectHref('nope', 'p9'), null);
});

test('the current item follows the path', () => {
  assert.equal(activeItem('/dashboard/'), 'home');
  assert.equal(activeItem('/projects/view', '?id=1&tab=stack'), 'projects');
  assert.equal(activeItem('/projects/view', '?id=1'), 'projects');
  assert.equal(activeItem('/projects/diff', '?id=1'), 'projects');
  assert.equal(activeItem('/intel/competitor', '?id=1'), 'intel');
  assert.equal(activeItem('/account/usage'), 'usage');
  assert.equal(activeItem('/account'), 'settings');
  assert.equal(activeItem('/pricing'), null);
});

test('the command palette finds tools, projects and actions', () => {
  assert.equal(matchScore('', 'Anything'), 1);
  assert.equal(matchScore('comp', 'Competitors'), 4);
  assert.equal(matchScore('mcp', 'AI editors', 'mcp keys'), 1);
  assert.equal(matchScore('zzz', 'Competitors'), 0);
  assert.equal(matchScore('st', 'Re-theme a repo', 'pull request'), 0, 'matches word starts only');
  const r = paletteResults('stripe', { projects: [{ id: 'a', name: 'Stripe', root_url: 'https://stripe.com' }, { id: 'b', name: 'Linear', root_url: 'https://linear.app' }] });
  assert.deepEqual(r.map((g) => g.group), ['Projects']);
  assert.equal(r[0].items[0].href, '/projects/view?id=a');
  const c = paletteResults('changes', { state: planState() });
  const ch = c.find((g) => g.group === 'Tools').items.find((i) => i.id === 'monitors');
  assert.equal(ch.locked, true);
  const a = paletteResults('competitor');
  assert.ok(a.find((g) => g.group === 'Actions').items.some((i) => i.id === 'act-competitor'));
});

test('the marketing nav: Open app for signed-in accounts, no plans link for paid ones', () => {
  assert.deepEqual(navActions({ user: null }), { signIn: true, openApp: false, plans: true });
  assert.deepEqual(navActions({ user: { id: 'u' }, paid: false }), { signIn: false, openApp: true, plans: true });
  assert.deepEqual(navActions({ user: { id: 'u' }, paid: true }), { signIn: false, openApp: true, plans: false });
  assert.deepEqual(navActions({ loading: true, user: { id: 'u' }, paid: true }), { signIn: false, openApp: false, plans: false });
  assert.deepEqual(navActions({ enabled: false }), { signIn: false, openApp: false, plans: true });
});

test('pricing cards say Open the app for the plan you are on', () => {
  assert.equal(pricingAction({ user: { id: 'u' }, plan: 'pro', card: 'pro' }), 'open_app');
  assert.equal(pricingAction({ user: { id: 'u' }, plan: 'pro', card: 'team' }), 'default');
  assert.equal(pricingAction({ user: null, plan: 'pro', card: 'pro' }), 'default');
  assert.equal(pricingAction({ user: { id: 'u' }, plan: 'free', card: 'free' }), 'default');
});
