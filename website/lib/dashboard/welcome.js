// The one-time welcome on the overview after checkout (?welcome=<plan>):
// what the plan includes and where to start on each of the three jobs.
// Pure (dashboard-allowances.test.js).

import { PLANS, jobLines } from '../plan.js';
import { JOBS, JOB_ORDER } from '../marketing/jobs.js';

const START = {
  retheme: { label: 'Re-theme a repo', blurb: 'Paste a site you like, connect a repo, get a draft pull request.' },
  guard: { label: 'Guard a repo', blurb: 'Connect your editor and check every pull request against your brand.' },
  intel: { label: 'Watch your competitors', blurb: 'Add their key pages. Changes arrive as alerts, the brief every Monday.' },
};

export const welcomeKey = (plan) => `dl-welcomed:${plan}`;

export function welcomeContent(plan) {
  const p = PLANS[plan];
  if (!p || plan === 'free') return null;
  const jobs = jobLines(plan).map((l) => l.label);
  const extra = (p.perks || []).filter((x) => !/^Cancel/.test(x)).slice(0, plan === 'pro' ? 3 : 2);
  return {
    plan,
    title: `Welcome to ${p.name}`,
    body: plan === 'pro'
      ? 'Everything below is switched on for your account. Pick a job to start with.'
      : 'Everything below is switched on for this workspace and everyone in it. Pick a job to start with.',
    includes: [...jobs, ...extra],
    actions: JOB_ORDER.map((key) => ({ job: key, href: JOBS[key].setup, ...START[key] })),
  };
}
