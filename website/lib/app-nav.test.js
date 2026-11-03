import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NAV, NAV_ITEMS, activeItem, navActions, pricingAction, forProjectHref, isLocked, itemHref, matchScore, navItem, paletteResults, planState, showUpgrade,
} from './app-nav.js';
import { FEATURES } from './paywall.js';

test('the sidebar has the five groups in order, and every item is unique', () => {
  assert.deepEqual(NAV.map((g) => g.label), [null, 'Jobs', 'Library', 'Tools', 'Workspace']);
  assert.deepEqual(NAV[1].items.map((i) => i.label), ['Re-theme', 'Brand Guard', 'Competitor intel']);
  assert.deepEqual(NAV[2].items.map((i) => i.label), ['Projects', 'Search tokens', 'History']);
  const tools = NAV[3].items.map((i) => i.label);
  for (const t of ['Design Debt', 'Token system', 'Fonts', 'Assets', 'Stack', 'Robustness', 'Docs sites', 'Guidelines', 'UI kit', 'Time Machine', 'Deep Crawl', 'Monitors']) {
    assert.ok(tools.includes(t), t);
  }
  const ws = NAV[4].items.map((i) => i.label);
  for (const t of ['Team', 'Integrations', 'Connect editor', 'Chrome extension', 'Usage & billing', 'Settings']) assert.ok(ws.includes(t), t);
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

test('locks: Pro tools for free, Agency tools below Agency', () => {
  const free = planState();
  const pro = planState({ profilePaid: true });
  const agency = planState({ workspacePlan: 'agency' });
  assert.equal(isLocked(navItem('retheme'), free), true);
  assert.equal(isLocked(navItem('retheme'), pro), false);
  assert.equal(isLocked(navItem('projects'), free), false);
  assert.equal(isLocked(navItem('agency'), pro), true);
  assert.equal(isLocked(navItem('agency'), agency), false);
  assert.equal(NAV_ITEMS.filter((i) => isLocked(i, agency)).length, 0);
});

test('project tools open the remembered project, or ask which one', () => {
  assert.equal(itemHref(navItem('system'), 'p1'), '/projects/system?project=p1');
  assert.equal(itemHref(navItem('assets'), 'p1'), '/projects/view?id=p1&tab=assets');
  assert.equal(itemHref(navItem('kit'), 'p 2'), '/projects/kit?id=p+2');
  assert.equal(itemHref(navItem('kit'), null), '/projects?for=kit');
  assert.equal(itemHref(navItem('fonts'), 'p1'), '/fonts');
  assert.equal(forProjectHref('deep', 'p9'), '/projects/deep?id=p9');
  assert.equal(forProjectHref('fonts', 'p9'), null);
  assert.equal(forProjectHref('nope', 'p9'), null);
});

test('the current item follows the path and the project tab', () => {
  assert.equal(activeItem('/dashboard/'), 'home');
  assert.equal(activeItem('/projects/view', '?id=1&tab=stack'), 'stack');
  assert.equal(activeItem('/projects/view', '?id=1'), 'projects');
  assert.equal(activeItem('/projects/diff', '?id=1'), 'projects');
  assert.equal(activeItem('/account/usage'), 'usage');
  assert.equal(activeItem('/account'), 'settings');
  assert.equal(activeItem('/debt/report'), 'debt');
  assert.equal(activeItem('/pricing'), null);
});

test('the command palette finds tools, projects and actions', () => {
  assert.equal(matchScore('', 'Anything'), 1);
  assert.equal(matchScore('guard', 'Brand Guard'), 3);
  assert.equal(matchScore('bra', 'Brand Guard'), 4);
  assert.equal(matchScore('mcp', 'Connect editor', 'mcp keys'), 1);
  assert.equal(matchScore('zzz', 'Brand Guard'), 0);
  assert.equal(matchScore('st', 'Re-theme a repo', 'pull request'), 0, 'matches word starts only');
  assert.ok(matchScore('st', 'Stack') > 0);
  const r = paletteResults('stripe', { projects: [{ id: 'a', name: 'Stripe', root_url: 'https://stripe.com' }, { id: 'b', name: 'Linear', root_url: 'https://linear.app' }] });
  assert.deepEqual(r.map((g) => g.group), ['Projects']);
  assert.equal(r[0].items[0].href, '/projects/view?id=a');
  const t = paletteResults('time', { state: planState() });
  const tm = t.find((g) => g.group === 'Tools').items.find((i) => i.id === 'timemachine');
  assert.equal(tm.locked, true);
  assert.equal(tm.feature, 'timemachine');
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
