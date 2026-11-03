import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, FREE_RUNS, creditsLeft, nextResetAt, creditLine } from './plan.js';

test('plan copy matches the decisions', () => {
  assert.equal(PLAN.price, '$9');
  assert.equal(PLAN.yearlyPrice, '$90');
  assert.equal(PLAN.credits, 200);
  assert.equal(PLAN.projects, 10);
  assert.equal(PLAN.monitors, 10);
  assert.equal(FREE_RUNS, 3);
});

test('credits left never goes below zero', () => {
  assert.equal(creditsLeft({ credits_used: 58, credits_limit: 200 }), 142);
  assert.equal(creditsLeft({ credits_used: 205, credits_limit: 200 }), 0);
  assert.equal(creditsLeft(null), null);
});

test('credits reset on the first of next month, UTC', () => {
  assert.equal(nextResetAt(new Date('2026-11-30T23:59:00Z')).toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(nextResetAt(new Date('2026-12-31T12:00:00Z')).toISOString(), '2027-01-01T00:00:00.000Z');
});

test('credit lines for Pro and Free', () => {
  const pro = creditLine({ monthly: true, credits_used: 58, credits_limit: 200, resets_at: '2026-12-01T00:00:00Z' }, 'en-GB');
  assert.equal(pro, '142 of 200 credits left, resets 1 Dec');
  assert.equal(creditLine({ monthly: false, credits_used: 1, credits_limit: 3 }), '2 of 3 free runs left');
});

import { PLANS, WORKSPACE_PLAN_KEYS, planPrice, enterpriseMailto } from './plan.js';

test('Team and Agency copy matches the decisions', () => {
  assert.deepEqual([PLANS.team.price, PLANS.team.yearlyPrice, PLANS.team.seats, PLANS.team.projects, PLANS.team.credits, PLANS.team.monitors],
    ['$29', '$290', 5, 50, 1000, 25]);
  assert.deepEqual([PLANS.agency.price, PLANS.agency.yearlyPrice, PLANS.agency.seats, PLANS.agency.projects, PLANS.agency.credits, PLANS.agency.monitors],
    ['$79', '$790', 15, 200, 3500, 100]);
  assert.deepEqual(WORKSPACE_PLAN_KEYS, ['team', 'agency']);
  assert.equal(planPrice('team', 'year'), '$290/year');
  assert.equal(planPrice('agency'), '$79/month');
  assert.equal(planPrice('nope'), null);
});

test('enterprise is a mailto', () => {
  assert.match(enterpriseMailto(), /^mailto:[^?]+\?subject=designlang%20Enterprise$/);
});

import { JOB_LIMITS, jobLines, CREDITS_EXPLAINED } from './plan.js';

test('each paid plan leads with the three jobs and the limits that matter', () => {
  assert.equal(JOB_LIMITS.pro.competitors, 5);
  assert.equal(JOB_LIMITS.team.competitors, 20);
  assert.equal(JOB_LIMITS.agency.competitors, 100);
  for (const key of ['pro', 'team', 'agency']) {
    assert.deepEqual(jobLines(key).map((l) => l.job), ['retheme', 'guard', 'intel'], key);
  }
  assert.deepEqual(jobLines('free'), []);
  assert.match(jobLines('agency')[2].label, /^100 competitors/);
  assert.match(CREDITS_EXPLAINED, /1 credit/);
});
