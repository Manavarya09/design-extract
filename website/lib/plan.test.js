import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, FREE_RUNS, creditsLeft, nextResetAt, creditLine } from './plan.js';

test('plan copy matches the decisions', () => {
  assert.equal(PLAN.price, '$19');
  assert.equal(PLAN.yearlyPrice, '$180');
  assert.equal(PLAN.credits, 300);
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

import { FOUNDING, FREE_VERIFY_RUNS_COPY, foundingOpen } from './plan.js';

test('launch prices: Free, Pro $19, Team $59 for 5 seats, Agency from $149', () => {
  assert.deepEqual([PLANS.free.price, PLANS.free.verifyRuns, PLANS.free.brandFiles], ['$0', 5, 1]);
  assert.deepEqual([PLANS.pro.price, PLANS.pro.yearlyPrice, PLANS.pro.credits, PLANS.pro.repos], ['$19', '$180', 300, 3]);
  assert.deepEqual([PLANS.team.price, PLANS.team.seats, PLANS.team.extraSeat, PLANS.team.credits], ['$59', 5, '$10', 1500]);
  assert.deepEqual([PLANS.agency.price, PLANS.agency.from], ['$149', true]);
  assert.deepEqual(WORKSPACE_PLAN_KEYS, ['team', 'agency']);
  assert.equal(planPrice('pro', 'year'), '$180/year');
  assert.equal(planPrice('team'), '$59/month');
  assert.equal(planPrice('agency'), 'from $149/month');
  assert.equal(planPrice('nope'), null);
  assert.match(FREE_VERIFY_RUNS_COPY, /5 hosted checks/);
});

test('the founding offer: Pro at $99 a year for the first 100 buyers', () => {
  assert.deepEqual(FOUNDING, { price: '$99', interval: 'year', limit: 100 });
  assert.equal(foundingOpen(0), true);
  assert.equal(foundingOpen(99), true);
  assert.equal(foundingOpen(100), false);
  assert.equal(foundingOpen(null), false, 'an unknown count closes the offer');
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
