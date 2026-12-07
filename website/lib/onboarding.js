// First-run onboarding: "What do you want to do?", answered with one of the
// three jobs (lib/marketing/jobs.js), and the setup state of each job. Saved on
// the profile (profiles.onboarding). Pure, so the rules are tested without a
// database (onboarding.test.js).
//
// Stored shape (all keys optional):
//   { goal: 'retheme' | 'guard' | 'intel', chosen_at,
//     steps: { retheme: iso, guard: iso, intel: iso },
//     welcome_seen_at, dismissed_at, completed_at, welcome_emailed_at }
//
// A job also counts as set up when the account already shows it (a re-theme
// pull request, a guarded repo or an agent key, a competitor group), so nobody
// is asked to redo something. Older rows with the read/project/connect steps
// are read as nothing done, which only means the new question is asked once.

import { JOBS, JOB_ORDER } from './marketing/jobs.js';

export const STEPS = JOB_ORDER.map((key) => {
  const j = JOBS[key];
  return { id: key, title: j.onboard.title, blurb: j.onboard.blurb, job: j.title, cta: j.cta, href: j.setup };
});

export const STEP_IDS = STEPS.map((s) => s.id);

const isIso = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));

// Whatever is in the column, as a clean state object.
export function normalizeOnboarding(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const steps = {};
  for (const id of STEP_IDS) if (isIso(src.steps?.[id])) steps[id] = src.steps[id];
  const out = { steps };
  if (STEP_IDS.includes(src.goal)) out.goal = src.goal;
  for (const k of ['chosen_at', 'welcome_seen_at', 'dismissed_at', 'completed_at', 'welcome_emailed_at']) if (isIso(src[k])) out[k] = src[k];
  return out;
}

// What the account already shows, from counts:
//   { rethemes, guardRepos, agentKeys, competeGroups, intelSites }
export function stepsDoneFromFacts(facts = {}) {
  return {
    retheme: (facts.rethemes || 0) > 0,
    guard: (facts.guardRepos || 0) > 0 || (facts.agentKeys || 0) > 0,
    intel: (facts.competeGroups || 0) > 0 || (facts.intelSites || 0) > 0,
  };
}

// The view the UI draws.
//   goal:          the job picked in the welcome, or null
//   status:        'complete' (the chosen job, or any job, is set up) | 'dismissed' | 'active'
//   showWelcome:   the first time, before a job is picked, set up or the dialog closed
//   showChecklist: the dashboard's setup invitations (not dismissed, and not
//                  a finished card that was already acknowledged)
export function onboardingView(raw, facts = {}) {
  const state = normalizeOnboarding(raw);
  const seen = stepsDoneFromFacts(facts);
  const goal = state.goal || null;
  const steps = STEPS.map((s) => ({ ...s, done: !!state.steps[s.id] || seen[s.id], chosen: s.id === goal }));
  const done = steps.filter((s) => s.done).length;
  const complete = goal ? steps.find((s) => s.id === goal).done : done > 0;
  const dismissed = !!state.dismissed_at;
  const status = dismissed ? 'dismissed' : complete ? 'complete' : 'active';
  // The chosen job first, then the rest in order.
  const next = steps.find((s) => s.id === goal && !s.done) || steps.find((s) => !s.done) || null;
  return {
    steps,
    goal,
    done,
    total: steps.length,
    pct: Math.round((done / steps.length) * 100),
    next: next && next.id,
    status,
    showWelcome: status === 'active' && done === 0 && !goal && !state.welcome_seen_at,
    showChecklist: status === 'active' || (status === 'complete' && !state.completed_at),
    welcomeEmailed: !!state.welcome_emailed_at,
  };
}

// Apply one change and return the new state. Unknown changes are ignored.
//   { goal: 'guard' }  the job picked in the welcome (also counts as seen)
//   { step: 'intel' }  mark a job set up (kept if already set)
//   { seen: true }     the welcome dialog was closed (never shown again)
//   { dismiss: true }  hide the setup invitations for good (until restart)
//   { restart: true }  bring them back and ask the question again
//   { finish: true }   the user has seen the finished card
//   { welcomeEmailed: true }
export function applyOnboarding(raw, change = {}, now = new Date()) {
  const state = normalizeOnboarding(raw);
  const at = now.toISOString();
  if (STEP_IDS.includes(change.goal)) {
    if (state.goal !== change.goal) state.chosen_at = at;
    state.goal = change.goal;
    if (!state.welcome_seen_at) state.welcome_seen_at = at;
  }
  if (STEP_IDS.includes(change.step) && !state.steps[change.step]) state.steps[change.step] = at;
  if (change.seen && !state.welcome_seen_at) state.welcome_seen_at = at;
  if (change.dismiss) state.dismissed_at = at;
  if (change.restart) { delete state.dismissed_at; delete state.completed_at; delete state.welcome_seen_at; delete state.goal; delete state.chosen_at; }
  if (change.finish && !state.completed_at) state.completed_at = at;
  if (change.welcomeEmailed && !state.welcome_emailed_at) state.welcome_emailed_at = at;
  return state;
}

// Save what the account already shows as set-up jobs, so progress survives
// deleting a repo or a group later. Returns the (possibly unchanged) state.
export function syncFromFacts(raw, facts, now = new Date()) {
  const seen = stepsDoneFromFacts(facts);
  let state = normalizeOnboarding(raw);
  for (const id of STEP_IDS) if (seen[id]) state = applyOnboarding(state, { step: id }, now);
  return state;
}
