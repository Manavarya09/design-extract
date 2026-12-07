import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP_IDS, STEPS, normalizeOnboarding, stepsDoneFromFacts, onboardingView, applyOnboarding, syncFromFacts } from './onboarding.js';

const NOW = new Date('2026-11-12T10:00:00Z');

test('the three choices are the three jobs, each routing into its setup', () => {
  assert.deepEqual(STEP_IDS, ['retheme', 'guard', 'intel']);
  assert.deepEqual(STEPS.map((s) => s.href), ['/retheme', '/connect', '/intel']);
  for (const s of STEPS) assert.ok(s.title && s.blurb && s.cta, s.id);
});

test('normalize drops junk, old steps and unknown goals, and keeps valid timestamps', () => {
  assert.deepEqual(normalizeOnboarding(null), { steps: {} });
  assert.deepEqual(normalizeOnboarding([1, 2]), { steps: {} });
  const out = normalizeOnboarding({ goal: 'nope', steps: { read: '2026-11-01T00:00:00Z', guard: '2026-11-01T00:00:00Z', intel: 'not a date' }, dismissed_at: 5, completed_at: '2026-11-02T00:00:00Z' });
  assert.deepEqual(out, { steps: { guard: '2026-11-01T00:00:00Z' }, completed_at: '2026-11-02T00:00:00Z' });
  assert.equal(normalizeOnboarding({ goal: 'intel' }).goal, 'intel');
});

test('a new account is active, asks the question, and has nothing set up', () => {
  const v = onboardingView({}, {});
  assert.equal(v.status, 'active');
  assert.equal(v.showWelcome, true);
  assert.equal(v.showChecklist, true);
  assert.equal(v.goal, null);
  assert.equal(v.done, 0);
  assert.equal(v.next, 'retheme');
});

test('picking a job saves the goal, closes the welcome and puts that job next', () => {
  const s = applyOnboarding({}, { goal: 'intel' }, NOW);
  assert.equal(s.goal, 'intel');
  assert.equal(s.chosen_at, NOW.toISOString());
  const v = onboardingView(s, {});
  assert.equal(v.showWelcome, false);
  assert.equal(v.next, 'intel');
  assert.deepEqual(v.steps.map((x) => x.chosen), [false, false, true]);
  assert.equal(v.status, 'active');
  assert.deepEqual(applyOnboarding(s, { goal: 'bogus' }, NOW), s);
});

test('jobs count as set up from saved progress or from what the account already has', () => {
  assert.deepEqual(stepsDoneFromFacts({ agentKeys: 1 }), { retheme: false, guard: true, intel: false });
  assert.deepEqual(stepsDoneFromFacts({ competeGroups: 1, rethemes: 2 }), { retheme: true, guard: false, intel: true });
  const v = onboardingView({ goal: 'guard' }, { rethemes: 1 });
  assert.equal(v.status, 'active', 'the chosen job is not set up yet');
  assert.equal(v.next, 'guard');
  assert.equal(v.showWelcome, false);
  assert.equal(onboardingView({ goal: 'guard' }, { guardRepos: 1 }).status, 'complete');
  assert.equal(onboardingView({}, { rethemes: 1 }).status, 'complete', 'with no goal, any job set up completes it');
});

test('the finished card shows once, then hides after finish', () => {
  const facts = { guardRepos: 1 };
  const v = onboardingView({ goal: 'guard' }, facts);
  assert.equal(v.showChecklist, true);
  const after = applyOnboarding({ goal: 'guard' }, { finish: true }, NOW);
  assert.equal(onboardingView(after, facts).showChecklist, false);
});

test('dismiss hides everything and restart asks the question again', () => {
  const dismissed = applyOnboarding({ goal: 'retheme' }, { dismiss: true }, NOW);
  const v = onboardingView(dismissed, {});
  assert.equal(v.status, 'dismissed');
  assert.equal(v.showWelcome, false);
  assert.equal(v.showChecklist, false);
  const back = applyOnboarding(dismissed, { restart: true }, NOW);
  assert.equal(back.goal, undefined);
  assert.equal(onboardingView(back, {}).showWelcome, true);
});

test('applyOnboarding is idempotent and never loses progress', () => {
  const a = applyOnboarding({}, { step: 'retheme' }, NOW);
  const b = applyOnboarding(a, { step: 'retheme' }, new Date('2026-12-01T00:00:00Z'));
  assert.equal(b.steps.retheme, NOW.toISOString(), 'first completion time is kept');
  assert.deepEqual(applyOnboarding(a, { step: 'read' }, NOW), a, 'old step ids are ignored');
  assert.ok(applyOnboarding({}, { welcomeEmailed: true }, NOW).welcome_emailed_at);
});

test('closing the welcome without picking hides it but keeps the invitations', () => {
  const seen = applyOnboarding({}, { seen: true }, NOW);
  const v = onboardingView(seen, {});
  assert.equal(v.showWelcome, false);
  assert.equal(v.showChecklist, true);
});

test('syncFromFacts saves set-up jobs and keeps earlier times', () => {
  const first = syncFromFacts({}, { rethemes: 2 }, NOW);
  assert.deepEqual(Object.keys(first.steps), ['retheme']);
  const later = syncFromFacts(first, { rethemes: 2, agentKeys: 1, competeGroups: 1 }, new Date('2026-12-01T00:00:00Z'));
  assert.deepEqual(Object.keys(later.steps), ['retheme', 'guard', 'intel']);
  assert.equal(later.steps.retheme, NOW.toISOString());
  assert.equal(onboardingView(later, {}).done, 3, 'deleting things later does not undo a step');
  assert.deepEqual(syncFromFacts(first, {}, NOW), first);
});
