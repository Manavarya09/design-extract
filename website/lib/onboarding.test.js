import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP_IDS, normalizeOnboarding, stepsDoneFromFacts, onboardingView, applyOnboarding, syncFromFacts } from './onboarding.js';

const NOW = new Date('2026-11-12T10:00:00Z');

test('normalize drops junk and keeps valid timestamps', () => {
  assert.deepEqual(normalizeOnboarding(null), { steps: {} });
  assert.deepEqual(normalizeOnboarding([1, 2]), { steps: {} });
  const out = normalizeOnboarding({ steps: { read: '2026-11-01T00:00:00Z', nope: 'x', project: 'not a date' }, dismissed_at: 5, completed_at: '2026-11-02T00:00:00Z' });
  assert.deepEqual(out, { steps: { read: '2026-11-01T00:00:00Z' }, completed_at: '2026-11-02T00:00:00Z' });
});

test('a new account is active, shows the welcome and a 0 of 3 checklist', () => {
  const v = onboardingView({}, {});
  assert.equal(v.status, 'active');
  assert.equal(v.showWelcome, true);
  assert.equal(v.showChecklist, true);
  assert.equal(v.done, 0);
  assert.equal(v.next, 'read');
  assert.deepEqual(v.steps.map((s) => s.id), STEP_IDS);
});

test('steps count as done from saved progress or from what the account already has', () => {
  const v = onboardingView({ steps: { read: NOW.toISOString() } }, { projects: 2 });
  assert.deepEqual(v.steps.map((s) => s.done), [true, true, false]);
  assert.equal(v.pct, 67);
  assert.equal(v.next, 'connect');
  assert.equal(v.showWelcome, false, 'no welcome once something is done');
  assert.deepEqual(stepsDoneFromFacts({ monitors: 1 }), { read: false, project: false, connect: true });
  assert.equal(stepsDoneFromFacts({ agentKeys: 1 }).connect, true);
});

test('finishing all three completes it; the card shows once, then hides after finish', () => {
  const facts = { runs: 1, projects: 1, agentKeys: 1 };
  const v = onboardingView({}, facts);
  assert.equal(v.status, 'complete');
  assert.equal(v.showChecklist, true);
  const after = applyOnboarding({}, { finish: true }, NOW);
  assert.equal(onboardingView(after, facts).showChecklist, false);
});

test('dismiss hides everything and restart brings it back', () => {
  const dismissed = applyOnboarding({}, { dismiss: true }, NOW);
  const v = onboardingView(dismissed, {});
  assert.equal(v.status, 'dismissed');
  assert.equal(v.showWelcome, false);
  assert.equal(v.showChecklist, false);
  const back = applyOnboarding(dismissed, { restart: true }, NOW);
  assert.equal(onboardingView(back, {}).showChecklist, true);
});

test('applyOnboarding is idempotent, ignores unknown steps and never loses progress', () => {
  const a = applyOnboarding({}, { step: 'read' }, NOW);
  const b = applyOnboarding(a, { step: 'read' }, new Date('2026-12-01T00:00:00Z'));
  assert.equal(b.steps.read, NOW.toISOString(), 'first completion time is kept');
  assert.deepEqual(applyOnboarding(a, { step: 'bogus' }, NOW), a);
  const c = applyOnboarding(b, { step: 'project' }, NOW);
  assert.deepEqual(Object.keys(c.steps), ['read', 'project']);
  assert.ok(applyOnboarding({}, { welcomeEmailed: true }, NOW).welcome_emailed_at);
});

test('closing the welcome once hides it but keeps the checklist; restart brings the welcome back', () => {
  const seen = applyOnboarding({}, { seen: true }, NOW);
  const v = onboardingView(seen, {});
  assert.equal(v.showWelcome, false);
  assert.equal(v.showChecklist, true);
  assert.equal(onboardingView(applyOnboarding(seen, { restart: true }, NOW), {}).showWelcome, true);
});

test('syncFromFacts saves finished work as steps and keeps earlier times', () => {
  const first = syncFromFacts({}, { runs: 2 }, NOW);
  assert.deepEqual(Object.keys(first.steps), ['read']);
  const later = syncFromFacts(first, { runs: 2, projects: 1, monitors: 1 }, new Date('2026-12-01T00:00:00Z'));
  assert.deepEqual(Object.keys(later.steps), ['read', 'project', 'connect']);
  assert.equal(later.steps.read, NOW.toISOString());
  // Deleting the project afterwards does not undo the step.
  assert.equal(onboardingView(later, { runs: 0, projects: 0 }).done, 3);
  assert.deepEqual(syncFromFacts(first, {}, NOW), first);
});
